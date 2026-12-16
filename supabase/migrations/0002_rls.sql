-- ============================================================
-- 0002_rls.sql
-- Row Level Security, table grants and the public catalogue view.
--
-- Rules:
-- - Anonymous visitors read only public catalogue data:
--   the public_products view and active categories.
-- - Signed-in users get admin access only when they have an active row in
--   public.admin_users. A Supabase Auth account alone grants nothing.
-- - Internal tables (stock, batches, imports, settings, audit logs, admin
--   users) are never readable by anonymous visitors.
-- - The service-role key stays on the server and is never used in the app.
-- ============================================================

begin;

-- ---------- Admin check ----------
-- Security definer so the policy check can read admin_users without recursion.
-- Returns false for anonymous visitors and for signed-in non-admin users.
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.admin_users a
    where a.user_id = auth.uid()
      and a.is_active
  );
$$;

revoke all on function public.is_admin() from public;
revoke all on function public.is_admin() from anon;
grant execute on function public.is_admin() to authenticated;

-- ---------- Remove grants first ----------
revoke all on table public.admin_users from public, anon, authenticated;
revoke all on table public.categories from public, anon, authenticated;
revoke all on table public.products from public, anon, authenticated;
revoke all on table public.inventory_batches from public, anon, authenticated;
revoke all on table public.stock_adjustments from public, anon, authenticated;
revoke all on table public.import_history from public, anon, authenticated;
revoke all on table public.shop_settings from public, anon, authenticated;
revoke all on table public.audit_logs from public, anon, authenticated;

-- ---------- Enable RLS on every exposed table ----------
alter table public.admin_users enable row level security;
alter table public.categories enable row level security;
alter table public.products enable row level security;
alter table public.inventory_batches enable row level security;
alter table public.stock_adjustments enable row level security;
alter table public.import_history enable row level security;
alter table public.shop_settings enable row level security;
alter table public.audit_logs enable row level security;

-- ---------- Remove policies from the first schema version ----------
drop policy if exists "Categories are public" on public.categories;
drop policy if exists "Signed-in users manage categories" on public.categories;
drop policy if exists "Approved products are public" on public.products;
drop policy if exists "Signed-in users read all products" on public.products;
drop policy if exists "Signed-in users manage products" on public.products;

-- ---------- Table grants ----------
-- Anonymous: active categories only. Product data comes from public_products.
grant select on public.categories to anon, authenticated;

-- Signed-in users: base grants. RLS policies limit every row to admins.
grant select, insert, update, delete on public.admin_users to authenticated;
grant insert, update, delete on public.categories to authenticated;
grant select, insert, update, delete on public.products to authenticated;
grant select, insert, update, delete on public.inventory_batches to authenticated;
grant select, insert on public.stock_adjustments to authenticated;
grant select, insert, update on public.import_history to authenticated;
grant select, insert, update on public.shop_settings to authenticated;
grant select on public.audit_logs to authenticated;
-- audit_logs has no insert, update or delete grant: only triggers write it.
-- stock_adjustments has no update or delete grant: the ledger is append-only.

-- ---------- Policies: admin_users ----------
drop policy if exists "Admins read admin users" on public.admin_users;
create policy "Admins read admin users"
  on public.admin_users for select
  to authenticated
  using (public.is_admin());

drop policy if exists "Users read own admin record" on public.admin_users;
create policy "Users read own admin record"
  on public.admin_users for select
  to authenticated
  using (user_id = auth.uid());

drop policy if exists "Admins add admin users" on public.admin_users;
create policy "Admins add admin users"
  on public.admin_users for insert
  to authenticated
  with check (public.is_admin());

drop policy if exists "Admins update admin users" on public.admin_users;
create policy "Admins update admin users"
  on public.admin_users for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "Admins delete admin users" on public.admin_users;
create policy "Admins delete admin users"
  on public.admin_users for delete
  to authenticated
  using (public.is_admin() and user_id <> auth.uid());

-- ---------- Policies: categories ----------
drop policy if exists "Public reads active categories" on public.categories;
create policy "Public reads active categories"
  on public.categories for select
  to anon, authenticated
  using (not is_archived);

drop policy if exists "Admins read all categories" on public.categories;
create policy "Admins read all categories"
  on public.categories for select
  to authenticated
  using (public.is_admin());

drop policy if exists "Admins add categories" on public.categories;
create policy "Admins add categories"
  on public.categories for insert
  to authenticated
  with check (public.is_admin());

drop policy if exists "Admins update categories" on public.categories;
create policy "Admins update categories"
  on public.categories for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "Admins delete categories" on public.categories;
create policy "Admins delete categories"
  on public.categories for delete
  to authenticated
  using (public.is_admin());

-- ---------- Policies: products ----------
-- No anonymous policy. Anonymous reads go through public_products.
drop policy if exists "Admins read all products" on public.products;
create policy "Admins read all products"
  on public.products for select
  to authenticated
  using (public.is_admin());

drop policy if exists "Admins add products" on public.products;
create policy "Admins add products"
  on public.products for insert
  to authenticated
  with check (public.is_admin());

drop policy if exists "Admins update products" on public.products;
create policy "Admins update products"
  on public.products for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "Admins delete products" on public.products;
create policy "Admins delete products"
  on public.products for delete
  to authenticated
  using (public.is_admin());

-- ---------- Policies: inventory_batches ----------
drop policy if exists "Admins read batches" on public.inventory_batches;
create policy "Admins read batches"
  on public.inventory_batches for select
  to authenticated
  using (public.is_admin());

drop policy if exists "Admins add batches" on public.inventory_batches;
create policy "Admins add batches"
  on public.inventory_batches for insert
  to authenticated
  with check (public.is_admin());

drop policy if exists "Admins update batches" on public.inventory_batches;
create policy "Admins update batches"
  on public.inventory_batches for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "Admins delete batches" on public.inventory_batches;
create policy "Admins delete batches"
  on public.inventory_batches for delete
  to authenticated
  using (public.is_admin());

-- ---------- Policies: stock_adjustments (append-only) ----------
drop policy if exists "Admins read stock adjustments" on public.stock_adjustments;
create policy "Admins read stock adjustments"
  on public.stock_adjustments for select
  to authenticated
  using (public.is_admin());

drop policy if exists "Admins add stock adjustments" on public.stock_adjustments;
create policy "Admins add stock adjustments"
  on public.stock_adjustments for insert
  to authenticated
  with check (public.is_admin());

-- ---------- Policies: import_history ----------
drop policy if exists "Admins read import history" on public.import_history;
create policy "Admins read import history"
  on public.import_history for select
  to authenticated
  using (public.is_admin());

drop policy if exists "Admins add import history" on public.import_history;
create policy "Admins add import history"
  on public.import_history for insert
  to authenticated
  with check (public.is_admin());

drop policy if exists "Admins update import history" on public.import_history;
create policy "Admins update import history"
  on public.import_history for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- ---------- Policies: shop_settings ----------
drop policy if exists "Admins read shop settings" on public.shop_settings;
create policy "Admins read shop settings"
  on public.shop_settings for select
  to authenticated
  using (public.is_admin());

drop policy if exists "Admins add shop settings" on public.shop_settings;
create policy "Admins add shop settings"
  on public.shop_settings for insert
  to authenticated
  with check (public.is_admin());

drop policy if exists "Admins update shop settings" on public.shop_settings;
create policy "Admins update shop settings"
  on public.shop_settings for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- ---------- Policies: audit_logs (read-only for admins) ----------
drop policy if exists "Admins read audit logs" on public.audit_logs;
create policy "Admins read audit logs"
  on public.audit_logs for select
  to authenticated
  using (public.is_admin());

-- ---------- Public catalogue view ----------
-- Exposes only public catalogue columns of approved, non-archived products.
-- The view runs with the table owner's rights, so anonymous visitors can read
-- these rows without a policy on public.products. Internal columns (sku,
-- cost_price, archive fields) are not part of the view.
-- Price is hidden when show_price is false.
create or replace view public.public_products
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

commit;
