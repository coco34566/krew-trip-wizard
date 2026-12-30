-- Persist the candidate destinations generated for a trip discovery brief.
-- This migration restores the schema object already present in Production and
-- recorded there as version 20260821111118, but missing from the repository.
create table if not exists public.destination_candidate_pool (
  id uuid primary key default gen_random_uuid(),
  trip_id uuid not null references public.trips(id) on delete cascade,
  brief_fingerprint text not null,
  destination_key text not null,
  name text not null,
  country text,
  region text,
  destination_type text not null
    check (destination_type in ('city', 'town_village', 'region_territory', 'outdoor_area')),
  anchor_places text[] not null default '{}'::text[],
  source text not null
    check (source in ('gemini', 'local', 'merged')),
  why text,
  budget_fit text
    check (budget_fit is null or budget_fit in ('likely_compatible', 'uncertain', 'likely_expensive')),
  budget_reason text,
  transport jsonb not null default '{}'::jsonb,
  activity_fit text[] not null default '{}'::text[],
  environment_fit text[] not null default '{}'::text[],
  accommodation_fit text[] not null default '{}'::text[],
  season_fit text
    check (season_fit is null or season_fit in ('good', 'mixed', 'poor')),
  krew_score numeric,
  score_snapshot jsonb not null default '{}'::jsonb,
  status text not null default 'available'
    check (status in ('available', 'shown', 'rejected', 'selected')),
  shown_batch integer,
  shown_at timestamptz,
  rejected_at timestamptz,
  selected_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint destination_candidate_pool_trip_fingerprint_destination_key_key
    unique (trip_id, brief_fingerprint, destination_key)
);

create index if not exists destination_candidate_pool_next_candidates_idx
  on public.destination_candidate_pool (trip_id, brief_fingerprint, status, krew_score desc nulls last);

create index if not exists destination_candidate_pool_trip_fingerprint_idx
  on public.destination_candidate_pool (trip_id, brief_fingerprint);

alter table public.destination_candidate_pool enable row level security;

create policy "destination candidate pool read member"
  on public.destination_candidate_pool
  for select
  to authenticated
  using (public.is_trip_member(trip_id, auth.uid()));

create policy "destination candidate pool write admin"
  on public.destination_candidate_pool
  for all
  to authenticated
  using (
    exists (
      select 1
      from public.trips t
      where t.id = destination_candidate_pool.trip_id
        and (t.owner_id = auth.uid() or t.co_organizer_id = auth.uid())
    )
  )
  with check (
    exists (
      select 1
      from public.trips t
      where t.id = destination_candidate_pool.trip_id
        and (t.owner_id = auth.uid() or t.co_organizer_id = auth.uid())
    )
  );

grant all on table public.destination_candidate_pool to anon, authenticated, service_role;
