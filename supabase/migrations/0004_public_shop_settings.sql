-- ============================================================
-- 0004_public_shop_settings.sql
-- Public shop settings for the website.
--
-- Only rows with is_public = true leave the database through the
-- public_shop_settings view. All other settings stay admin-only.
-- Safe to run again.
-- ============================================================

begin;

alter table public.shop_settings
  add column if not exists is_public boolean not null default false;

insert into public.shop_settings (key, value, description, is_public) values
  ('catalogue_page_size', '8'::jsonb, 'Products shown on one catalogue page. Allowed range: 4 to 24.', true),
  ('featured_products_limit', '8'::jsonb, 'Products shown in the homepage featured section. Allowed range: 1 to 12.', true)
on conflict (key) do nothing;

create or replace view public.public_shop_settings
with (security_barrier = true) as
select key, value, updated_at
from public.shop_settings
where is_public;

revoke all on public.public_shop_settings from public, anon, authenticated;
grant select on public.public_shop_settings to anon, authenticated;

commit;
