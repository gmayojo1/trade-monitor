-- Run this once in the Supabase SQL Editor to create the table the app uses.
create table trades (
  id bigint generated always as identity primary key,
  created_at timestamptz default now(),
  ticker text not null,
  side text not null,
  entry_price numeric not null,
  exit_price numeric not null,
  size numeric not null,
  pnl_percent numeric not null,
  reasoning text,
  reentry_flag boolean default false
);

-- Row level security with simple class project policies (anyone with the key can read and add trades)
alter table trades enable row level security;
create policy "read trades" on trades for select using (true);
create policy "add trades" on trades for insert with check (true);
