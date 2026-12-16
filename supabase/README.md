# Supabase setup

The database files are in this folder:

| File | Purpose |
| --- | --- |
| `migrations/0001_schema.sql` | Tables, constraints, indexes, triggers |
| `migrations/0002_rls.sql` | Row Level Security, grants, `public_products` view |
| `migrations/0003_seed.sql` | Seed categories and sample products |
| `migrations/0004_public_shop_settings.sql` | Public shop settings view (`public_shop_settings`) |
| `migrations/0005_product_crud_fields.sql` | Product form columns (`generic_name`, `barcode`, `low_stock_threshold`), rebuilt `public_products` view, product audit trigger |
| `schema.sql` | First version of the catalogue. Use only for a quick start, or skip it and run the migrations. |

Apply the files in number order. Every file is safe to run again.

## Apply with the Supabase dashboard

1. Open your project at https://supabase.com/dashboard.
2. Open **SQL Editor** and click **New query**.
3. Paste `migrations/0001_schema.sql` and click **Run**.
4. Repeat for `migrations/0002_rls.sql`.
5. Repeat for `migrations/0003_seed.sql`.
6. Repeat for `migrations/0004_public_shop_settings.sql`.
7. Repeat for `migrations/0005_product_crud_fields.sql`.

If the project already has the tables from `schema.sql`, still run all five files. They keep the existing rows and add the new columns, tables and rules.

## Apply with the Supabase CLI

```bash
supabase link --project-ref <your-project-ref>
supabase db push
```

## Apply with psql

Use the direct database connection string from **Project Settings > Database**.

```bash
psql "$DATABASE_URL" -f supabase/migrations/0001_schema.sql
psql "$DATABASE_URL" -f supabase/migrations/0002_rls.sql
psql "$DATABASE_URL" -f supabase/migrations/0003_seed.sql
psql "$DATABASE_URL" -f supabase/migrations/0004_public_shop_settings.sql
```

## Create the first admin

A Supabase Auth account alone cannot enter the admin area. The account also needs an active row in `public.admin_users`.

1. Create the user in **Authentication > Users**.
2. Run this once in the SQL Editor, with the same email:

```sql
insert into public.admin_users (user_id, email, full_name, role)
select id, email, 'Shop owner', 'owner'
from auth.users
where email = 'owner@example.com'
on conflict (user_id) do nothing;
```

To give another person access, repeat the steps for their account. Set `is_active = false` to remove access without deleting the row.

## What each table holds

| Table | Contents | Who can read |
| --- | --- | --- |
| `admin_users` | Supabase Auth users with admin access | Admins, and each user reads their own row |
| `categories` | Product categories, with archive fields | Public: active rows only. Admins: all rows |
| `products` | Public product data plus internal columns (`sku`, `cost_price`, `is_archived`, `archived_at`) | Admins only |
| `public_products` (view) | Approved, non-archived products, public columns only | Public |
| `inventory_batches` | Stock lots with batch number, expiry date, quantities, prices | Admins only |
| `stock_adjustments` | Append-only stock change ledger | Admins only |
| `import_history` | One row for each Excel or CSV import | Admins only |
| `shop_settings` | Internal key/value settings | Admins only |
| `public_shop_settings` (view) | Settings marked `is_public = true` | Public |
| `audit_logs` | Append-only change history for admin-managed tables | Admins only |

## Rules to know

- **Admin access:** every `authenticated` policy calls `public.is_admin()`. It returns true only when the signed-in user has an active row in `admin_users`.
- **Public catalogue:** anonymous visitors read `public.public_products`, not `products`. The view hides `sku`, `cost_price`, `is_archived` and `archived_at`. It also returns `price = null` when `show_price` is false.
- **Public settings:** the website reads `public.public_shop_settings`. It holds `catalogue_page_size` (4 to 24) and `featured_products_limit` (1 to 12). Other settings stay private.
- **Existing frontend code:** the public catalogue code still reads the `products` table. After you review these migrations, the next step changes those queries to `public.public_products`. Until then, anonymous product reads return an error.
- **Soft deletion:** `categories`, `products` and `inventory_batches` have `is_archived` and `archived_at`. Archived rows stay in the table and leave the public view. The database check requires `archived_at` when `is_archived` is true.
- **SKU:** unique when set, compared without letter case. Empty strings are rejected.
- **Batch identity:** unique on product, batch number (without letter case) and expiry date.
- **Stock:** `quantity_received` and `quantity_available` cannot be negative. A new `stock_adjustments` row must keep the batch at zero or above, else the insert fails.
- **Append-only tables:** `stock_adjustments` rejects update and delete. Fix a mistake with an opposite adjustment. `audit_logs` accepts writes only from triggers.
- **Service-role key:** never put it in `.env` files with the `VITE_` prefix or in frontend code. The app uses only `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`.
