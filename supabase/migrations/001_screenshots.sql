create table screenshots (
  id uuid primary key default gen_random_uuid(),
  storage_path text not null,
  public_url text not null,
  caption text,
  created_at timestamptz not null default now()
);

alter table screenshots enable row level security;

create policy "Public read"
  on screenshots
  for select
  using (true);

create policy "Public insert"
  on screenshots
  for insert
  with check (true);
