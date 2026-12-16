-- ============================================================
-- 0005_product_crud_fields.sql
-- Product CRUD support.
--
-- Adds the columns the product form needs (generic_name, barcode and
-- low_stock_threshold), rebuilds the public_products view with generic_name
-- and makes sure the product audit trigger exists.
--
-- Apply after 0001 to 0004. Safe to run again.
-- ============================================================

begin;

alter table public.products add column if not exists generic_name text;
alter table public.products add column if not exists barcode text;
alter table public.products add column if not exists low_stock_threshold integer not null default 5;

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'products_barcode_check' and conrelid = 'public.products'::regclass
  ) then
    alter table public.products
      add constraint products_barcode_check
      check (barcode is null or (barcode = btrim(barcode) and barcode ~ '^[0-9]{8,14}$'));
  end if;

  if not exists (
    select 1 from pg_constraint
    where conname = 'products_low_stock_threshold_check' and conrelid = 'public.products'::regclass
  ) then
    alter table public.products
      add constraint products_low_stock_threshold_check
      check (low_stock_threshold >= 0);
  end if;
end $$;

-- Rebuild the public catalogue view with the generic_name column.
-- The old view is dropped first because the column list changes.
drop view if exists public.public_products;

create view public.public_products
with (security_barrier = true) as
select
  p.id,
  p.slug,
  p.name,
  p.brand,
  p.generic_name,
  p.pack_size,
  p.category_id,
  c.slug as category_slug,
  c.name as category_name,
  p.description,
  case when p.show_price then p.price else null end as price,
  p.show_price,
  p.stock_status,
  p.is_featured,
  p.image_url,
  p.image_alt,
  p.created_at,
  p.updated_at
from public.products p
left join public.categories c
  on c.id = p.category_id
 and not c.is_archived
where p.is_approved
  and not p.is_archived;

revoke all on public.public_products from public, anon, authenticated;
grant select on public.public_products to anon, authenticated;

-- Product changes are written to public.audit_logs by this trigger (from 0001).
-- Created again here so this file also works on its own.
drop trigger if exists products_audit on public.products;
create trigger products_audit
  after insert or update or delete on public.products
  for each row execute function public.log_audit_event();

commit;
