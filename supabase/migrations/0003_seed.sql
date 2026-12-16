-- ============================================================
-- 0003_seed.sql
-- Seed categories and sample products. Safe to run again: existing
-- categories (by slug) and products (by slug) are kept as they are.
-- ============================================================

begin;

-- ---------- Categories ----------
insert into public.categories (slug, name, description, icon, sort_order) values
  ('medicines', 'Medicines', 'Everyday remedies, prescription medicines and over-the-counter products.', 'medicines', 1),
  ('vitamins-supplements', 'Vitamins and supplements', 'Daily vitamins, minerals and wellness supplements for the whole family.', 'vitamins', 2),
  ('personal-care', 'Personal care', 'Skin, hair, oral and hygiene essentials for daily routines.', 'personal-care', 3),
  ('baby-care', 'Baby care', 'Feeding, bathing and diaper essentials for babies and toddlers.', 'baby-care', 4),
  ('first-aid', 'First aid', 'Dressings, bandages and antiseptics for minor cuts and scrapes.', 'first-aid', 5),
  ('medical-equipment', 'Medical equipment', 'Thermometers, BP monitors and other devices for home use.', 'equipment', 6),
  ('healthcare-products', 'Healthcare products', 'Everyday health essentials and seasonal care products.', 'healthcare', 7)
on conflict (slug) do nothing;

-- ---------- Sample products ----------
insert into public.products
  (slug, sku, name, brand, pack_size, category_id, description, price, show_price, stock_status, is_approved, is_featured, image_url, image_alt)
values
  ('atnefix-azl-tablets', 'ATN-AZL-1010', 'Atnefix-AZL Tablets', 'Atne Healthcare', '10 x 10 tablets',
   (select id from public.categories where slug = 'medicines'),
   'Tablets supplied in a strip pack. Ask our staff for details before use.',
   285.00, true, 'in_stock', true, true, '/images/images.jpg', 'Atnefix-AZL tablets box with a blister strip.'),
  ('paracetamol-650-tablets', 'MED-PCM-650-15', 'Paracetamol 650 mg Tablets', 'Medirel', '15 tablets',
   (select id from public.categories where slug = 'medicines'),
   'Paracetamol tablets in a 15-tablet strip pack.',
   32.00, true, 'in_stock', true, true, '/images/images.jpg', 'Paracetamol 650 mg tablets pack.'),
  ('vitamin-d3-60000-capsules', 'WEL-D3-60K-4', 'Vitamin D3 60,000 IU Capsules', 'Wellness Co.', '4 capsules',
   (select id from public.categories where slug = 'vitamins-supplements'),
   'Vitamin D3 capsules in a 4-capsule pack.',
   95.00, true, 'low_stock', true, true, '/images/images.jpg', 'Vitamin D3 60,000 IU capsules pack.'),
  ('multivitamin-daily-tablets', 'WEL-MV-30', 'Multivitamin Daily Tablets', 'Wellness Co.', '30 tablets',
   (select id from public.categories where slug = 'vitamins-supplements'),
   'Multivitamin tablets in a 30-tablet bottle.',
   null, false, 'in_stock', true, true, '/images/images.jpg', 'Multivitamin daily tablets pack.'),
  ('gentle-moisturising-lotion', 'PUR-LOT-250', 'Gentle Moisturising Lotion', 'PureDerm', '250 ml',
   (select id from public.categories where slug = 'personal-care'),
   'Daily moisturising lotion for dry skin. 250 ml bottle.',
   399.00, true, 'in_stock', true, true, '/images/images.jpg', 'Gentle moisturising lotion bottle.'),
  ('baby-diaper-rash-cream', 'LIT-RASH-50', 'Baby Diaper Rash Cream', 'LittleSteps', '50 g',
   (select id from public.categories where slug = 'baby-care'),
   'Cream for babies, in a 50 g tube.',
   180.00, true, 'out_of_stock', true, true, '/images/images.jpg', 'Baby diaper rash cream tube.'),
  ('digital-thermometer', 'SAF-THERM-1', 'Digital Thermometer', 'SafeHome', '1 unit',
   (select id from public.categories where slug = 'medical-equipment'),
   'Digital thermometer for home temperature checks.',
   249.00, true, 'in_stock', true, true, '/images/images.jpg', 'Digital thermometer.'),
  ('antiseptic-liquid', 'CAR-ANTI-100', 'Antiseptic Liquid', 'CarePlus', '100 ml',
   (select id from public.categories where slug = 'first-aid'),
   'Antiseptic liquid for cleaning minor cuts and scrapes. 100 ml bottle.',
   110.00, true, 'low_stock', true, true, '/images/images.jpg', 'Antiseptic liquid bottle.'),
  ('hand-wash-refill', 'CAR-HW-500', 'Hand Wash Refill', 'CarePlus', '500 ml',
   (select id from public.categories where slug = 'personal-care'),
   'Hand wash refill pouch. 500 ml.',
   149.00, true, 'in_stock', true, false, '/images/images.jpg', 'Hand wash refill pouch.')
on conflict (slug) do nothing;

commit;
