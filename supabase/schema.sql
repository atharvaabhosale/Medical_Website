-- ============================================================
-- Neighbourhood Pharmacy — catalogue schema (first version)
--
-- New installs: run the files in supabase/migrations/ in order instead:
--   0001_schema.sql, 0002_rls.sql, 0003_seed.sql
-- See supabase/README.md.
--
-- This file is kept for projects that ran it before the migrations existed.
-- Running the migrations afterwards is safe and upgrades the tables.
-- ============================================================

-- ---------- Categories ----------
create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  description text not null default '',
  icon text not null default 'healthcare',
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

-- ---------- Products ----------
create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  brand text not null,
  generic_name text,
  pack_size text not null,
  category_id uuid references public.categories(id) on delete set null,
  description text not null default '',
  price numeric(10,2) check (price is null or price >= 0),
  show_price boolean not null default true,
  stock_status text not null default 'in_stock'
    check (stock_status in ('in_stock', 'low_stock', 'out_of_stock', 'discontinued')),
  is_approved boolean not null default false,
  is_featured boolean not null default false,
  image_url text,
  image_alt text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Added later: generic name is optional for every product.
-- Safe to run on a database that already has the products table.
alter table public.products add column if not exists generic_name text;

create index if not exists products_public_idx on public.products (is_approved, is_featured);
create index if not exists products_category_idx on public.products (category_id);

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists products_set_updated_at on public.products;
create trigger products_set_updated_at
  before update on public.products
  for each row execute function public.set_updated_at();

-- ---------- Access rules (Row Level Security) ----------
alter table public.categories enable row level security;
alter table public.products enable row level security;

grant select on public.categories, public.products to anon, authenticated;
grant insert, update, delete on public.categories, public.products to authenticated;

drop policy if exists "Categories are public" on public.categories;
create policy "Categories are public"
  on public.categories for select
  using (true);

drop policy if exists "Signed-in users manage categories" on public.categories;
create policy "Signed-in users manage categories"
  on public.categories for all
  to authenticated
  using (true)
  with check (true);

drop policy if exists "Approved products are public" on public.products;
create policy "Approved products are public"
  on public.products for select
  using (is_approved = true);

drop policy if exists "Signed-in users read all products" on public.products;
create policy "Signed-in users read all products"
  on public.products for select
  to authenticated
  using (true);

drop policy if exists "Signed-in users manage products" on public.products;
create policy "Signed-in users manage products"
  on public.products for all
  to authenticated
  using (true)
  with check (true);

-- ---------- Seed categories ----------
insert into public.categories (slug, name, description, icon, sort_order) values
  ('medicines', 'Medicines', 'Everyday remedies, prescription medicines and over-the-counter products.', 'medicines', 1),
  ('vitamins-supplements', 'Vitamins and supplements', 'Daily vitamins, minerals and wellness supplements for the whole family.', 'vitamins', 2),
  ('personal-care', 'Personal care', 'Skin, hair, oral and hygiene essentials for daily routines.', 'personal-care', 3),
  ('baby-care', 'Baby care', 'Feeding, bathing and diaper essentials for babies and toddlers.', 'baby-care', 4),
  ('first-aid', 'First aid', 'Dressings, bandages and antiseptics for minor cuts and scrapes.', 'first-aid', 5),
  ('medical-equipment', 'Medical equipment', 'Thermometers, BP monitors and other devices for home use.', 'equipment', 6),
  ('healthcare-products', 'Healthcare products', 'Everyday health essentials and seasonal care products.', 'healthcare', 7)
on conflict (slug) do nothing;

-- ---------- Seed products ----------
insert into public.products
  (slug, name, brand, pack_size, category_id, description, price, show_price, stock_status, is_approved, is_featured, image_url, image_alt)
values
  ('atnefix-azl-tablets', 'Atnefix-AZL Tablets', 'Atne Healthcare', '10 x 10 tablets',
   (select id from public.categories where slug = 'medicines'),
   'Tablets supplied in a strip pack. Ask our staff for details before use.',
   285.00, true, 'in_stock', true, true, '/images/images.jpg', 'Atnefix-AZL tablets box with a blister strip.'),
  ('paracetamol-650-tablets', 'Paracetamol 650 mg Tablets', 'Medirel', '15 tablets',
   (select id from public.categories where slug = 'medicines'),
   'Paracetamol tablets in a 15-tablet strip pack.',
   32.00, true, 'in_stock', true, true, '/images/images.jpg', 'Paracetamol 650 mg tablets pack.'),
  ('vitamin-d3-60000-capsules', 'Vitamin D3 60,000 IU Capsules', 'Wellness Co.', '4 capsules',
   (select id from public.categories where slug = 'vitamins-supplements'),
   'Vitamin D3 capsules in a 4-capsule pack.',
   95.00, true, 'low_stock', true, true, '/images/images.jpg', 'Vitamin D3 60,000 IU capsules pack.'),
  ('multivitamin-daily-tablets', 'Multivitamin Daily Tablets', 'Wellness Co.', '30 tablets',
   (select id from public.categories where slug = 'vitamins-supplements'),
   'Multivitamin tablets in a 30-tablet bottle.',
   null, false, 'in_stock', true, true, '/images/images.jpg', 'Multivitamin daily tablets pack.'),
  ('gentle-moisturising-lotion', 'Gentle Moisturising Lotion', 'PureDerm', '250 ml',
   (select id from public.categories where slug = 'personal-care'),
   'Daily moisturising lotion for dry skin. 250 ml bottle.',
   399.00, true, 'in_stock', true, true, '/images/images.jpg', 'Gentle moisturising lotion bottle.'),
  ('baby-diaper-rash-cream', 'Baby Diaper Rash Cream', 'LittleSteps', '50 g',
   (select id from public.categories where slug = 'baby-care'),
   'Cream for babies, in a 50 g tube.',
   180.00, true, 'out_of_stock', true, true, '/images/images.jpg', 'Baby diaper rash cream tube.'),
  ('digital-thermometer', 'Digital Thermometer', 'SafeHome', '1 unit',
   (select id from public.categories where slug = 'medical-equipment'),
   'Digital thermometer for home temperature checks.',
   249.00, true, 'in_stock', true, true, '/images/images.jpg', 'Digital thermometer.'),
  ('antiseptic-liquid', 'Antiseptic Liquid', 'CarePlus', '100 ml',
   (select id from public.categories where slug = 'first-aid'),
   'Antiseptic liquid for cleaning minor cuts and scrapes. 100 ml bottle.',
   110.00, true, 'low_stock', true, true, '/images/images.jpg', 'Antiseptic liquid bottle.'),
  ('hand-wash-refill', 'Hand Wash Refill', 'CarePlus', '500 ml',
   (select id from public.categories where slug = 'personal-care'),
   'Hand wash refill pouch. 500 ml.',
   149.00, true, 'in_stock', true, false, '/images/images.jpg', 'Hand wash refill pouch.')
on conflict (slug) do nothing;
