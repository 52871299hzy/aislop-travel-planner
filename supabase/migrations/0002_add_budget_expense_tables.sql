-- Trip budget categories extracted from AI output
create table if not exists public.trip_budgets (
    id uuid primary key default gen_random_uuid(),
    trip_id uuid not null references public.trips(id) on delete cascade,
    category text not null,
    planned_amount numeric,
    currency text default 'CNY',
    created_at timestamptz not null default timezone('utc', now()),
    updated_at timestamptz not null default timezone('utc', now()),
    constraint trip_budgets_category_check check (char_length(category) > 0),
    constraint trip_budgets_currency_check check (currency is null or char_length(currency) between 1 and 8),
    constraint trip_budgets_unique unique (trip_id, category)
);

-- Traveler-entered expense entries
create table if not exists public.trip_expenses (
    id uuid primary key default gen_random_uuid(),
    trip_id uuid not null references public.trips(id) on delete cascade,
    category text,
    amount numeric not null,
    currency text default 'CNY',
    description text,
    source text default 'manual',
    incurred_at timestamptz,
    created_at timestamptz not null default timezone('utc', now()),
    updated_at timestamptz not null default timezone('utc', now())
);

create index if not exists trip_expenses_trip_id_incurred_at_idx on public.trip_expenses (trip_id, incurred_at desc nulls last);

-- Reuse timestamp trigger helper
create trigger set_timestamp
before update on public.trip_budgets
for each row
execute function public.touch_updated_at();

create trigger set_timestamp
before update on public.trip_expenses
for each row
execute function public.touch_updated_at();

alter table public.trip_budgets enable row level security;
alter table public.trip_expenses enable row level security;

create policy "Trip budgets viewable by owner"
  on public.trip_budgets
  for select using (auth.uid() = (select user_id from public.trips where id = trip_id));

create policy "Trip budgets insertable by owner"
  on public.trip_budgets
  for insert with check (auth.uid() = (select user_id from public.trips where id = trip_id));

create policy "Trip budgets updateable by owner"
  on public.trip_budgets
  for update using (auth.uid() = (select user_id from public.trips where id = trip_id));

create policy "Trip budgets deletable by owner"
  on public.trip_budgets
  for delete using (auth.uid() = (select user_id from public.trips where id = trip_id));

create policy "Trip expenses viewable by owner"
  on public.trip_expenses
  for select using (auth.uid() = (select user_id from public.trips where id = trip_id));

create policy "Trip expenses insertable by owner"
  on public.trip_expenses
  for insert with check (auth.uid() = (select user_id from public.trips where id = trip_id));

create policy "Trip expenses updateable by owner"
  on public.trip_expenses
  for update using (auth.uid() = (select user_id from public.trips where id = trip_id));

create policy "Trip expenses deletable by owner"
  on public.trip_expenses
  for delete using (auth.uid() = (select user_id from public.trips where id = trip_id));
