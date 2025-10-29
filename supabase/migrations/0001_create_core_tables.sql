-- Enable required extensions
create extension if not exists "pgcrypto" with schema public;

-- Profiles table mirrors auth.users with additional metadata
create table if not exists public.profiles (
    id uuid primary key references auth.users(id) on delete cascade,
    full_name text,
    avatar_url text,
    locale text default 'en-US',
    created_at timestamptz default timezone('utc', now()) not null,
    updated_at timestamptz default timezone('utc', now()) not null
);

-- Trips table stores generated itineraries
create table if not exists public.trips (
    id uuid primary key default gen_random_uuid(),
    user_id uuid not null references auth.users(id) on delete cascade,
    title text not null,
    prompt text,
    language text default 'en',
    source text default 'planner',
    budget jsonb,
    itinerary jsonb not null,
    provider text,
    raw_payload jsonb,
    created_at timestamptz default timezone('utc', now()) not null,
    updated_at timestamptz default timezone('utc', now()) not null
);

-- Helper function to bump updated_at
create or replace function public.touch_updated_at()
returns trigger as $$
begin
  new.updated_at = timezone('utc', now());
  return new;
end;
$$ language plpgsql security definer;

-- Attach triggers
create trigger set_timestamp
before update on public.profiles
for each row
execute function public.touch_updated_at();

create trigger set_timestamp
before update on public.trips
for each row
execute function public.touch_updated_at();

-- Row level security policies
alter table public.profiles enable row level security;
alter table public.trips enable row level security;

create policy "Profiles are viewable by owner"
  on public.profiles
  for select using (auth.uid() = id);

create policy "Profiles are insertable by self"
  on public.profiles
  for insert with check (auth.uid() = id);

create policy "Profiles are updateable by owner"
  on public.profiles
  for update using (auth.uid() = id);

create policy "Trips are viewable by owner"
  on public.trips
  for select using (auth.uid() = user_id);

create policy "Trips are insertable by owner"
  on public.trips
  for insert with check (auth.uid() = user_id);

create policy "Trips are updateable by owner"
  on public.trips
  for update using (auth.uid() = user_id);

create policy "Trips are deletable by owner"
  on public.trips
  for delete using (auth.uid() = user_id);
