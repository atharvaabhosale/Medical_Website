-- ============================================================
-- 0001_schema.sql
-- Tables, constraints, indexes and triggers for the pharmacy admin area.
--
-- Apply order: 0001_schema.sql -> 0002_rls.sql -> 0003_seed.sql
-- Safe to run on a database that already has supabase/schema.sql:
-- existing tables are kept and new columns are added in place.
-- ============================================================

begin;

-- Shared trigger function: sets updated_at on every update.
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ---------- 1. admin_users ----------
-- Links a Supabase Auth user to the admin area. Only active rows grant access.
create table if not exists public.admin_users (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references auth.users (id) on delete cascade,
  email text not null,
  full_name text not null default '',
  role text not null default 'staff'
    check (role in ('owner', 'admin', 'staff')),
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint admin_users_email_check check (position('@' in email) > 1)
);

create index if not exists admin_users_email_idx on public.admin_users (email);
create index if not exists admin_users_active_idx on public.admin_users (user_id) where is_active;

drop trigger if exists admin_users_set_updated_at on public.admin_users;
create trigger admin_users_set_updated_at
  before update on public.admin_users
  for each row execute function public.set_updated_at();

-- ---------- 2. categories ----------
create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  description text not null default '',
  icon text not null default 'healthcare',
  sort_order integer not null default 0,
  is_archived boolean not null default false,
  archived_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint categories_slug_format_check check (slug = lower(btrim(slug)) and slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  constraint categories_archived_check check (not is_archived or archived_at is not null)
);

-- Columns added after the first version of the table.
alter table public.categories add column if not exists is_archived boolean not null default false;
alter table public.categories add column if not exists archived_at timestamptz;
alter table public.categories add column if not exists updated_at timestamptz not null default now();

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'categories_slug_format_check' and conrelid = 'public.categories'::regclass
  ) then
    alter table public.categories
      add constraint categories_slug_format_check
      check (slug = lower(btrim(slug)) and slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$');
  end if;

  if not exists (
    select 1 from pg_constraint
    where conname = 'categories_archived_check' and conrelid = 'public.categories'::regclass
  ) then
    alter table public.categories
      add constraint categories_archived_check
      check (not is_archived or archived_at is not null);
  end if;
end $$;

create index if not exists categories_active_sort_idx
  on public.categories (sort_order, name) where not is_archived;

drop trigger if exists categories_set_updated_at on public.categories;
create trigger categories_set_updated_at
  before update on public.categories
  for each row execute function public.set_updated_at();

-- ---------- 3. products ----------
-- Public catalogue columns and internal columns live in the same table.
-- Anonymous readers see only the public_products view (see 0002_rls.sql).
-- Internal columns: sku, cost_price, is_archived, archived_at.
create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  sku text,
  name text not null,
  brand text not null,
  generic_name text,
  barcode text,
  low_stock_threshold integer not null default 5,
  pack_size text not null,
  category_id uuid references public.categories (id) on delete set null,
  description text not null default '',
  price numeric(10, 2) check (price is null or price >= 0),
  show_price boolean not null default true,
  cost_price numeric(10, 2) check (cost_price is null or cost_price >= 0),
  stock_status text not null default 'in_stock'
    check (stock_status in ('in_stock', 'low_stock', 'out_of_stock', 'discontinued')),
  is_approved boolean not null default false,
  is_featured boolean not null default false,
  is_archived boolean not null default false,
  archived_at timestamptz,
  image_url text,
  image_alt text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint products_slug_format_check check (slug = lower(btrim(slug)) and slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  constraint products_sku_check check (sku is null or (sku = btrim(sku) and char_length(sku) between 2 and 64)),
  constraint products_archived_check check (not is_archived or archived_at is not null)
);

-- Columns added after the first version of the table.
alter table public.products add column if not exists generic_name text;
alter table public.products add column if not exists barcode text;
alter table public.products add column if not exists low_stock_threshold integer not null default 5;
alter table public.products add column if not exists sku text;
alter table public.products add column if not exists cost_price numeric(10, 2);
alter table public.products add column if not exists is_archived boolean not null default false;
alter table public.products add column if not exists archived_at timestamptz;

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'products_slug_format_check' and conrelid = 'public.products'::regclass
  ) then
    alter table public.products
      add constraint products_slug_format_check
      check (slug = lower(btrim(slug)) and slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$');
  end if;

  if not exists (
    select 1 from pg_constraint
    where conname = 'products_sku_check' and conrelid = 'public.products'::regclass
  ) then
    alter table public.products
      add constraint products_sku_check
      check (sku is null or (sku = btrim(sku) and char_length(sku) between 2 and 64));
  end if;

  if not exists (
    select 1 from pg_constraint
    where conname = 'products_cost_price_check' and conrelid = 'public.products'::regclass
  ) then
    alter table public.products
      add constraint products_cost_price_check
      check (cost_price is null or cost_price >= 0);
  end if;

  if not exists (
    select 1 from pg_constraint
    where conname = 'products_archived_check' and conrelid = 'public.products'::regclass
  ) then
    alter table public.products
      add constraint products_archived_check
      check (not is_archived or archived_at is not null);
  end if;
end $$;

-- Unique SKU, only when the product has a SKU. Case-insensitive.
create unique index if not exists products_sku_unique_idx
  on public.products (upper(sku)) where sku is not null;

create index if not exists products_public_idx
  on public.products (is_approved, is_featured) where not is_archived;
create index if not exists products_category_idx on public.products (category_id);
create index if not exists products_name_idx on public.products (name);

drop trigger if exists products_set_updated_at on public.products;
create trigger products_set_updated_at
  before update on public.products
  for each row execute function public.set_updated_at();

-- ---------- 4. inventory_batches ----------
-- Internal stock lots. One lot is identified by product, batch number and expiry date.
create table if not exists public.inventory_batches (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products (id) on delete restrict,
  batch_number text not null,
  expiry_date date not null,
  manufacturing_date date,
  quantity_received integer not null check (quantity_received >= 0),
  quantity_available integer not null check (quantity_available >= 0),
  purchase_price numeric(10, 2) check (purchase_price is null or purchase_price >= 0),
  mrp numeric(10, 2) check (mrp is null or mrp >= 0),
  supplier text not null default '',
  notes text not null default '',
  is_archived boolean not null default false,
  archived_at timestamptz,
  created_by uuid references auth.users (id) on delete set null default auth.uid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint inventory_batches_batch_number_check
    check (batch_number = btrim(batch_number) and char_length(batch_number) between 1 and 64),
  constraint inventory_batches_dates_check
    check (manufacturing_date is null or expiry_date >= manufacturing_date),
  constraint inventory_batches_archived_check
    check (not is_archived or archived_at is not null)
);

alter table public.inventory_batches add column if not exists is_archived boolean not null default false;
alter table public.inventory_batches add column if not exists archived_at timestamptz;
alter table public.inventory_batches add column if not exists notes text not null default '';

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'inventory_batches_archived_check' and conrelid = 'public.inventory_batches'::regclass
  ) then
    alter table public.inventory_batches
      add constraint inventory_batches_archived_check
      check (not is_archived or archived_at is not null);
  end if;
end $$;

-- One batch number per product and expiry date. Case-insensitive batch number.
create unique index if not exists inventory_batches_identity_idx
  on public.inventory_batches (product_id, upper(batch_number), expiry_date);

create index if not exists inventory_batches_product_idx
  on public.inventory_batches (product_id);
create index if not exists inventory_batches_expiry_idx
  on public.inventory_batches (expiry_date) where not is_archived;
create index if not exists inventory_batches_in_stock_idx
  on public.inventory_batches (product_id, expiry_date)
  where not is_archived and quantity_available > 0;

drop trigger if exists inventory_batches_set_updated_at on public.inventory_batches;
create trigger inventory_batches_set_updated_at
  before update on public.inventory_batches
  for each row execute function public.set_updated_at();

-- ---------- 5. stock_adjustments ----------
-- Append-only ledger. Each row changes one batch by quantity_change.
-- A trigger computes quantity_after and updates the batch in the same transaction.
create table if not exists public.stock_adjustments (
  id uuid primary key default gen_random_uuid(),
  batch_id uuid not null references public.inventory_batches (id) on delete restrict,
  product_id uuid not null references public.products (id) on delete restrict,
  adjustment_type text not null
    check (adjustment_type in ('opening', 'purchase', 'return', 'correction', 'damage', 'expired', 'write_off', 'other')),
  quantity_change integer not null check (quantity_change <> 0),
  quantity_after integer not null check (quantity_after >= 0),
  reason text not null,
  created_by uuid references auth.users (id) on delete set null default auth.uid(),
  created_at timestamptz not null default now(),
  constraint stock_adjustments_reason_check check (char_length(btrim(reason)) > 0)
);

create index if not exists stock_adjustments_batch_idx on public.stock_adjustments (batch_id, created_at desc);
create index if not exists stock_adjustments_product_idx on public.stock_adjustments (product_id, created_at desc);
create index if not exists stock_adjustments_created_at_idx on public.stock_adjustments (created_at desc);

-- Checks the batch, computes the new quantity and rejects negative stock.
create or replace function public.apply_stock_adjustment()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_available integer;
  v_product_id uuid;
  v_archived boolean;
begin
  select b.quantity_available, b.product_id, b.is_archived
    into v_available, v_product_id, v_archived
  from public.inventory_batches b
  where b.id = new.batch_id
  for update;

  if not found then
    raise exception 'Batch % does not exist.', new.batch_id
      using errcode = 'foreign_key_violation';
  end if;

  if v_archived then
    raise exception 'Batch % is archived. Reopen it before you add an adjustment.', new.batch_id
      using errcode = 'check_violation';
  end if;

  new.product_id := v_product_id;
  new.quantity_after := v_available + new.quantity_change;

  if new.quantity_after < 0 then
    raise exception 'Adjustment would make batch % negative (available %, change %).',
      new.batch_id, v_available, new.quantity_change
      using errcode = 'check_violation';
  end if;

  new.created_by := coalesce(auth.uid(), new.created_by);
  return new;
end;
$$;

create or replace function public.update_batch_after_adjustment()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.inventory_batches
    set quantity_available = new.quantity_after
  where id = new.batch_id;
  return new;
end;
$$;

-- Keeps the ledger append-only. Use a reversing adjustment to correct a mistake.
create or replace function public.prevent_adjustment_change()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  raise exception 'Stock adjustments cannot be changed or deleted. Add a reversing adjustment instead.'
    using errcode = 'restrict_violation';
end;
$$;

drop trigger if exists stock_adjustments_apply on public.stock_adjustments;
create trigger stock_adjustments_apply
  before insert on public.stock_adjustments
  for each row execute function public.apply_stock_adjustment();

drop trigger if exists stock_adjustments_update_batch on public.stock_adjustments;
create trigger stock_adjustments_update_batch
  after insert on public.stock_adjustments
  for each row execute function public.update_batch_after_adjustment();

drop trigger if exists stock_adjustments_immutable on public.stock_adjustments;
create trigger stock_adjustments_immutable
  before update or delete on public.stock_adjustments
  for each row execute function public.prevent_adjustment_change();

revoke all on function public.apply_stock_adjustment() from public;
revoke all on function public.update_batch_after_adjustment() from public;
revoke all on function public.prevent_adjustment_change() from public;

-- ---------- 6. import_history ----------
-- One row for each Excel or CSV import. Rows stay for traceability.
create table if not exists public.import_history (
  id uuid primary key default gen_random_uuid(),
  file_name text not null,
  import_type text not null
    check (import_type in ('products', 'categories', 'inventory_batches')),
  status text not null default 'pending'
    check (status in ('pending', 'processing', 'completed', 'partial', 'failed')),
  total_rows integer not null default 0 check (total_rows >= 0),
  inserted_rows integer not null default 0 check (inserted_rows >= 0),
  updated_rows integer not null default 0 check (updated_rows >= 0),
  skipped_rows integer not null default 0 check (skipped_rows >= 0),
  failed_rows integer not null default 0 check (failed_rows >= 0),
  error_summary text,
  imported_by uuid references auth.users (id) on delete set null default auth.uid(),
  started_at timestamptz not null default now(),
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  constraint import_history_file_name_check check (char_length(btrim(file_name)) > 0),
  constraint import_history_completed_check
    check (completed_at is null or completed_at >= started_at)
);

create index if not exists import_history_created_at_idx on public.import_history (created_at desc);
create index if not exists import_history_imported_by_idx on public.import_history (imported_by);

-- ---------- 7. shop_settings ----------
-- Internal key/value settings for the admin area and the website content.
create table if not exists public.shop_settings (
  id uuid primary key default gen_random_uuid(),
  key text not null unique,
  value jsonb not null default '{}'::jsonb,
  description text not null default '',
  updated_by uuid references auth.users (id) on delete set null default auth.uid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint shop_settings_key_check check (key ~ '^[a-z0-9]+(_[a-z0-9]+)*$')
);

drop trigger if exists shop_settings_set_updated_at on public.shop_settings;
create trigger shop_settings_set_updated_at
  before update on public.shop_settings
  for each row execute function public.set_updated_at();

-- ---------- 8. audit_logs ----------
-- Append-only record of changes to admin-managed tables.
create table if not exists public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references auth.users (id) on delete set null,
  actor_email text,
  action text not null check (action in ('INSERT', 'UPDATE', 'DELETE')),
  table_name text not null,
  record_id uuid,
  old_data jsonb,
  new_data jsonb,
  created_at timestamptz not null default now()
);

create index if not exists audit_logs_created_at_idx on public.audit_logs (created_at desc);
create index if not exists audit_logs_actor_idx on public.audit_logs (actor_id, created_at desc);
create index if not exists audit_logs_record_idx on public.audit_logs (table_name, record_id);

create or replace function public.log_audit_event()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_actor uuid := auth.uid();
  v_email text;
  v_record_id uuid;
  v_old_data jsonb;
  v_new_data jsonb;
begin
  if v_actor is not null then
    select u.email into v_email from auth.users u where u.id = v_actor;
  end if;

  -- Read OLD and NEW only in the operations where they are assigned.
  if tg_op = 'DELETE' then
    v_record_id := old.id;
    v_old_data := to_jsonb(old);
  elsif tg_op = 'UPDATE' then
    v_record_id := new.id;
    v_old_data := to_jsonb(old);
    v_new_data := to_jsonb(new);
  else
    v_record_id := new.id;
    v_new_data := to_jsonb(new);
  end if;

  insert into public.audit_logs (actor_id, actor_email, action, table_name, record_id, old_data, new_data)
  values (v_actor, v_email, tg_op, tg_table_name, v_record_id, v_old_data, v_new_data);

  if tg_op = 'DELETE' then
    return old;
  end if;
  return new;
end;
$$;

revoke all on function public.log_audit_event() from public;

drop trigger if exists admin_users_audit on public.admin_users;
create trigger admin_users_audit
  after insert or update or delete on public.admin_users
  for each row execute function public.log_audit_event();

drop trigger if exists categories_audit on public.categories;
create trigger categories_audit
  after insert or update or delete on public.categories
  for each row execute function public.log_audit_event();

drop trigger if exists products_audit on public.products;
create trigger products_audit
  after insert or update or delete on public.products
  for each row execute function public.log_audit_event();

drop trigger if exists inventory_batches_audit on public.inventory_batches;
create trigger inventory_batches_audit
  after insert or update or delete on public.inventory_batches
  for each row execute function public.log_audit_event();

drop trigger if exists shop_settings_audit on public.shop_settings;
create trigger shop_settings_audit
  after insert or update or delete on public.shop_settings
  for each row execute function public.log_audit_event();

commit;
