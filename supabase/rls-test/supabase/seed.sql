-- Focused, data-free projection of production questionnaire RLS policies.
-- Snapshot source: production pg_policies and helper definitions, inspected 2026-12-30.
-- Update this fixture whenever the corresponding production policies change.
create extension if not exists pgtap with schema extensions;

create type public.participant_status as enum ('invite', 'accepte', 'refuse', 'absent');

create table public.trips (
  id uuid primary key,
  owner_id uuid not null,
  co_organizer_id uuid,
  star_user_id uuid,
  group_logistics jsonb
);
create table public.trip_participants (
  id uuid primary key,
  trip_id uuid not null,
  user_id uuid,
  email text not null,
  status public.participant_status not null default 'invite'
);
create table public.trip_participant_preferences (
  trip_id uuid not null,
  user_id uuid not null,
  free_text text,
  primary key (trip_id, user_id)
);
create table public.trip_star_preferences (
  id uuid primary key,
  trip_id uuid not null unique,
  user_id uuid,
  filled_by uuid not null
);

create or replace function public.is_trip_admin(_trip_id uuid, _user_id uuid)
returns boolean language sql stable security definer set search_path to 'public'
as $function$
  select _user_id is not null
    and _user_id = (select auth.uid())
    and exists (
      select 1 from public.trips t
      where t.id = _trip_id and _user_id in (t.owner_id, t.co_organizer_id)
    );
$function$;

create or replace function public.is_trip_member(_trip_id uuid, _user_id uuid)
returns boolean language sql stable security definer set search_path to 'public'
as $function$
  select _user_id is not null
    and _user_id = (select auth.uid())
    and (
      exists (
        select 1 from public.trips t
        where t.id = _trip_id and _user_id in (t.owner_id, t.co_organizer_id)
      )
      or exists (
        select 1 from public.trip_participants p
        where p.trip_id = _trip_id
          and p.status <> 'refuse'::public.participant_status
          and (
            p.user_id = _user_id
            or lower(p.email) = lower(coalesce((select auth.jwt()) ->> 'email', ''))
          )
      )
    );
$function$;

alter table public.trips enable row level security;
alter table public.trip_participant_preferences enable row level security;
alter table public.trip_star_preferences enable row level security;

grant usage on schema public to anon, authenticated;
grant select on public.trips to anon, authenticated;
grant select, insert, update, delete on public.trip_participant_preferences to anon, authenticated;
grant select, insert, update, delete on public.trip_star_preferences to anon, authenticated;

create policy "trips select members" on public.trips for select to authenticated
using (owner_id = (select auth.uid()) or is_trip_member(id, (select auth.uid())));

create policy "participant prefs select own or admin"
on public.trip_participant_preferences for select to authenticated
using ((user_id = (select auth.uid())) or is_trip_admin(trip_id, (select auth.uid())));
create policy "participant prefs insert own"
on public.trip_participant_preferences for insert to authenticated
with check ((user_id = (select auth.uid())) and is_trip_member(trip_id, (select auth.uid())));
create policy "participant prefs update own"
on public.trip_participant_preferences for update to authenticated
using (user_id = (select auth.uid()))
with check (user_id = (select auth.uid()));
create policy "Participants delete their own answers"
on public.trip_participant_preferences for delete to authenticated
using (user_id = (select auth.uid()));

create policy "star_prefs select admin or star"
on public.trip_star_preferences for select to authenticated
using (
  is_trip_admin(trip_id, (select auth.uid()))
  or exists (select 1 from public.trips
    where trips.id = trip_star_preferences.trip_id
      and trips.star_user_id = (select auth.uid()))
);
create policy "star_prefs insert admin or star"
on public.trip_star_preferences for insert to authenticated
with check (
  is_trip_admin(trip_id, (select auth.uid()))
  or exists (select 1 from public.trips
    where trips.id = trip_star_preferences.trip_id
      and trips.star_user_id = (select auth.uid()))
);
create policy "star_prefs update admin or star"
on public.trip_star_preferences for update to authenticated
using (
  is_trip_admin(trip_id, (select auth.uid()))
  or exists (select 1 from public.trips
    where trips.id = trip_star_preferences.trip_id
      and trips.star_user_id = (select auth.uid()))
)
with check (
  is_trip_admin(trip_id, (select auth.uid()))
  or exists (select 1 from public.trips
    where trips.id = trip_star_preferences.trip_id
      and trips.star_user_id = (select auth.uid()))
);
