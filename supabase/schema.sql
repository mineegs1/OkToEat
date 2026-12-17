-- Schema Supabase per la sincronizzazione opzionale della sola lista della spesa.
-- I profili familiari, le allergie e le foto restano esclusivamente in SQLite sul dispositivo (GDPR Art. 9).

create table if not exists public.shared_shopping_items (
  id text primary key,
  family_code text not null,
  name text not null,
  barcode text,
  checked boolean not null default false,
  updated_at timestamptz not null default now()
);

create index if not exists idx_shared_shopping_family_code
  on public.shared_shopping_items (family_code);

alter table public.shared_shopping_items enable row level security;

create policy "Allow anon shopping sync by family_code"
  on public.shared_shopping_items
  for all
  to anon
  using (family_code ~ '^OKTO-[A-Z0-9]{4,8}$')
  with check (family_code ~ '^OKTO-[A-Z0-9]{4,8}$');
