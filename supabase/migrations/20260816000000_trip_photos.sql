-- Legacy trip_photos table declaration.
-- The secure foundation migration (20260815090001) creates the table before
-- applying member/owner RLS. Keep this later migration idempotent and do not
-- recreate the old permissive "using (true)" policies after security is applied.
create table if not exists public.trip_photos (
    id uuid default gen_random_uuid() primary key,
    trip_id uuid references public.trips(id) on delete cascade not null,
    url text not null,
    author text not null,
    likes integer default 0 not null,
    created_at timestamp with time zone default timezone('utc'::text, now()) not null
);
