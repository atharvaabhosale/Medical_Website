# Run the project

## Requirements

- Node.js 20 or newer
- npm 10 or newer

## First time setup

```bash
npm install
```

Optional: add Supabase keys for admin sign in.

```bash
cp .env.example .env
```

Open `.env` and set:

```env
VITE_SUPABASE_URL=your-project-url
VITE_SUPABASE_ANON_KEY=your-anon-key
```

The public website works without these keys. The admin area needs them.

## Database setup

The database tables live in Supabase. Run the migration files in `supabase/migrations/` in order:

1. Open your project in the Supabase dashboard.
2. Go to **SQL Editor** and click **New query**.
3. Run `0001_schema.sql`, `0002_rls.sql`, `0003_seed.sql`, `0004_public_shop_settings.sql`, then `0005_product_crud_fields.sql`.

See `supabase/README.md` for details, CLI and `psql` commands, and how to create the first admin user. Only products with `is_approved = true` and `is_archived = false` appear on the public website.

The public website reads the catalogue from the `public_products` view after admin integration. The admin area needs a Supabase Auth account with an active row in `public.admin_users`.

## Start the development server

```bash
npm run dev
```

Open the address that Vite prints, for example: http://localhost:5173

## Other commands

| Command | What it does |
| --- | --- |
| `npm run dev` | Start the development server |
| `npm run typecheck` | Check TypeScript types |
| `npm run build` | Create the production build in `dist/` |
| `npm run preview` | Preview the production build locally |

## Routes

Public pages:

- `/` — home
- `/products` — product catalogue
- `/products/:slug` — product details
- `/categories/:slug` — category
- `/about`
- `/contact`

Admin pages (Supabase sign in required):

- `/admin/login`
- `/admin/dashboard`
- `/admin/products`
- `/admin/categories`
- `/admin/inventory`
- `/admin/batches`
- `/admin/expiry`
- `/admin/import-export`
- `/admin/settings`

## Notes

- Database code lives in `src/lib/`. The Supabase client and environment checks are in `src/lib/supabase.ts`, shared result and pagination types in `src/lib/api.ts`, and all queries in `src/lib/services/` (public catalogue, categories, admin products, inventory reads, shop settings). Pages call services, not the database directly.
- Public catalogue reads use the `public_products` view, and public shop settings use the `public_shop_settings` view. Until the migrations in `supabase/migrations/` are applied, the public services fall back to a temporary read path on the `products` and `categories` tables with public columns only, and the settings use their default values.
- Shop contact details are in `src/config/shop.ts`. Edit this file to change the name, phone number, WhatsApp number or address.
- On Windows, some security policies block the Rollup native binary. `package.json` already redirects Rollup to the WebAssembly build, so keep the `overrides` entry when you install packages.
