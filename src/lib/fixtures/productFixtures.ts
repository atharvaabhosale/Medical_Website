/**
 * DEVELOPMENT FIXTURES for the admin product management page.
 *
 * These values are sample data only. The page uses them in development when
 * the new database schema is not applied yet, and shows a clear notice.
 * Changes made on the page stay in this browser tab until a reload.
 * Do not import this file from public pages or from production data paths.
 */
import { buildPage, normalizePage, type PageResult } from '@/lib/api';
import type {
  AdminCategoryOption,
  AdminProduct,
  AdminProductQuery,
} from '@/lib/services/products';
import type { StockStatusValue } from '@/types/database';

const SAMPLE_CATEGORIES: AdminCategoryOption[] = [
  { id: 'fx-cat-medicines', name: 'Medicines' },
  { id: 'fx-cat-vitamins', name: 'Vitamins and supplements' },
  { id: 'fx-cat-personal', name: 'Personal care' },
  { id: 'fx-cat-baby', name: 'Baby care' },
  { id: 'fx-cat-first-aid', name: 'First aid' },
  { id: 'fx-cat-equipment', name: 'Medical equipment' },
  { id: 'fx-cat-healthcare', name: 'Healthcare products' },
];

const FALLBACK_IMAGE = '/images/images.jpg';

function hoursAgo(hours: number): string {
  return new Date(Date.now() - hours * 60 * 60 * 1000).toISOString();
}

interface SampleSeed {
  slug: string;
  name: string;
  brand: string;
  genericName: string | null;
  sku: string | null;
  barcode: string | null;
  categoryId: string;
  packSize: string;
  price: number | null;
  showPrice?: boolean;
  stockStatus: StockStatusValue;
  isApproved: boolean;
  isArchived?: boolean;
  lowStockThreshold: number;
  description: string;
  updatedHoursAgo: number;
}

const SAMPLE_SEED: SampleSeed[] = [
  {
    slug: 'atnefix-azl-tablets',
    name: 'Atnefix-AZL Tablets',
    brand: 'Atne Healthcare',
    genericName: 'Azithromycin',
    sku: 'ATN-AZL-1010',
    barcode: '8901234567890',
    categoryId: 'fx-cat-medicines',
    packSize: '10 x 10 tablets',
    price: 285,
    stockStatus: 'in_stock',
    isApproved: true,
    lowStockThreshold: 5,
    description: 'Tablets supplied in a strip pack. Ask our staff for details before use.',
    updatedHoursAgo: 1,
  },
  {
    slug: 'paracetamol-650-tablets',
    name: 'Paracetamol 650 mg Tablets',
    brand: 'Medirel',
    genericName: 'Paracetamol',
    sku: 'MED-PCM-650-15',
    barcode: '8901234567906',
    categoryId: 'fx-cat-medicines',
    packSize: '15 tablets',
    price: 32,
    stockStatus: 'in_stock',
    isApproved: true,
    lowStockThreshold: 10,
    description: 'Paracetamol tablets in a 15-tablet strip pack.',
    updatedHoursAgo: 3,
  },
  {
    slug: 'vitamin-d3-60000-capsules',
    name: 'Vitamin D3 60,000 IU Capsules',
    brand: 'Wellness Co.',
    genericName: 'Cholecalciferol',
    sku: 'WEL-D3-60K-4',
    barcode: '8901234567913',
    categoryId: 'fx-cat-vitamins',
    packSize: '4 capsules',
    price: 95,
    stockStatus: 'low_stock',
    isApproved: true,
    lowStockThreshold: 8,
    description: 'Vitamin D3 capsules in a 4-capsule pack.',
    updatedHoursAgo: 5,
  },
  {
    slug: 'multivitamin-daily-tablets',
    name: 'Multivitamin Daily Tablets',
    brand: 'Wellness Co.',
    genericName: null,
    sku: 'WEL-MV-30',
    barcode: null,
    categoryId: 'fx-cat-vitamins',
    packSize: '30 tablets',
    price: 245,
    stockStatus: 'in_stock',
    isApproved: true,
    lowStockThreshold: 6,
    description: 'Multivitamin tablets in a 30-tablet bottle.',
    updatedHoursAgo: 8,
  },
  {
    slug: 'gentle-moisturising-lotion',
    name: 'Gentle Moisturising Lotion',
    brand: 'PureDerm',
    genericName: null,
    sku: 'PUR-LOT-250',
    barcode: '8901234567920',
    categoryId: 'fx-cat-personal',
    packSize: '250 ml',
    price: 399,
    stockStatus: 'in_stock',
    isApproved: true,
    lowStockThreshold: 4,
    description: 'Daily moisturising lotion for dry skin. 250 ml bottle.',
    updatedHoursAgo: 20,
  },
  {
    slug: 'baby-diaper-rash-cream',
    name: 'Baby Diaper Rash Cream',
    brand: 'LittleSteps',
    genericName: null,
    sku: 'LIT-RASH-50',
    barcode: '8901234567937',
    categoryId: 'fx-cat-baby',
    packSize: '50 g',
    price: 180,
    stockStatus: 'out_of_stock',
    isApproved: true,
    lowStockThreshold: 5,
    description: 'Cream for babies, in a 50 g tube.',
    updatedHoursAgo: 26,
  },
  {
    slug: 'digital-thermometer',
    name: 'Digital Thermometer',
    brand: 'SafeHome',
    genericName: null,
    sku: 'SAF-THERM-1',
    barcode: '8901234567944',
    categoryId: 'fx-cat-equipment',
    packSize: '1 unit',
    price: 249,
    stockStatus: 'low_stock',
    isApproved: true,
    lowStockThreshold: 3,
    description: 'Digital thermometer for home temperature checks.',
    updatedHoursAgo: 30,
  },
  {
    slug: 'antiseptic-liquid',
    name: 'Antiseptic Liquid',
    brand: 'CarePlus',
    genericName: 'Chlorhexidine',
    sku: 'CAR-ANTI-100',
    barcode: '8901234567951',
    categoryId: 'fx-cat-first-aid',
    packSize: '100 ml',
    price: 110,
    stockStatus: 'low_stock',
    isApproved: true,
    lowStockThreshold: 6,
    description: 'Antiseptic liquid for cleaning minor cuts and scrapes. 100 ml bottle.',
    updatedHoursAgo: 34,
  },
  {
    slug: 'hand-wash-refill',
    name: 'Hand Wash Refill',
    brand: 'CarePlus',
    genericName: null,
    sku: 'CAR-HW-500',
    barcode: '8901234567968',
    categoryId: 'fx-cat-personal',
    packSize: '500 ml',
    price: 149,
    stockStatus: 'in_stock',
    isApproved: true,
    lowStockThreshold: 4,
    description: 'Hand wash refill pouch. 500 ml.',
    updatedHoursAgo: 40,
  },
  {
    slug: 'adhesive-bandage-strips',
    name: 'Adhesive Bandage Strips',
    brand: 'CarePlus',
    genericName: null,
    sku: 'CAR-BAND-20',
    barcode: '8901234567975',
    categoryId: 'fx-cat-first-aid',
    packSize: '20 strips',
    price: 75,
    stockStatus: 'in_stock',
    isApproved: true,
    lowStockThreshold: 5,
    description: 'Adhesive bandage strips for small cuts and scrapes.',
    updatedHoursAgo: 46,
  },
  {
    slug: 'baby-feeding-bottle',
    name: 'Baby Feeding Bottle',
    brand: 'LittleSteps',
    genericName: null,
    sku: 'LIT-BTL-250',
    barcode: '8901234567982',
    categoryId: 'fx-cat-baby',
    packSize: '250 ml',
    price: 320,
    stockStatus: 'in_stock',
    isApproved: true,
    lowStockThreshold: 3,
    description: 'Feeding bottle for babies. 250 ml.',
    updatedHoursAgo: 52,
  },
  {
    slug: 'bp-monitor',
    name: 'Digital BP Monitor',
    brand: 'SafeHome',
    genericName: null,
    sku: 'SAF-BP-01',
    barcode: '8901234567999',
    categoryId: 'fx-cat-equipment',
    packSize: '1 unit',
    price: 1699,
    stockStatus: 'in_stock',
    isApproved: true,
    lowStockThreshold: 2,
    description: 'Digital blood pressure monitor for home use.',
    updatedHoursAgo: 58,
  },
  {
    slug: 'calcium-tablets',
    name: 'Calcium Tablets',
    brand: 'Wellness Co.',
    genericName: 'Calcium carbonate',
    sku: 'WEL-CAL-30',
    barcode: null,
    categoryId: 'fx-cat-vitamins',
    packSize: '30 tablets',
    price: 210,
    stockStatus: 'discontinued',
    isApproved: true,
    lowStockThreshold: 5,
    description: 'Calcium tablets in a 30-tablet bottle.',
    updatedHoursAgo: 64,
  },
  {
    slug: 'cough-syrup-100ml',
    name: 'Cough Syrup 100 ml',
    brand: 'Medirel',
    genericName: null,
    sku: 'MED-COUGH-100',
    barcode: '8901234568019',
    categoryId: 'fx-cat-medicines',
    packSize: '100 ml',
    price: 125,
    stockStatus: 'in_stock',
    isApproved: false,
    lowStockThreshold: 5,
    description: 'Cough syrup bottle. Draft entry, not yet public.',
    updatedHoursAgo: 70,
  },
  {
    slug: 'sunscreen-lotion-spf50',
    name: 'Sunscreen Lotion SPF 50',
    brand: 'PureDerm',
    genericName: null,
    sku: 'PUR-SUN-100',
    barcode: '8901234568026',
    categoryId: 'fx-cat-personal',
    packSize: '100 ml',
    price: 525,
    stockStatus: 'in_stock',
    isApproved: false,
    lowStockThreshold: 4,
    description: 'Sunscreen lotion for daily use. Draft entry.',
    updatedHoursAgo: 76,
  },
  {
    slug: 'knee-support-belt',
    name: 'Knee Support Belt',
    brand: 'SafeHome',
    genericName: null,
    sku: null,
    barcode: null,
    categoryId: 'fx-cat-healthcare',
    packSize: '1 unit',
    price: null,
    showPrice: false,
    stockStatus: 'in_stock',
    isApproved: false,
    lowStockThreshold: 3,
    description: 'Elastic knee support belt. Draft entry.',
    updatedHoursAgo: 82,
  },
  {
    slug: 'old-hand-sanitiser',
    name: 'Hand Sanitiser 100 ml',
    brand: 'CarePlus',
    genericName: null,
    sku: 'CAR-SAN-100',
    barcode: '8901234568033',
    categoryId: 'fx-cat-healthcare',
    packSize: '100 ml',
    price: 85,
    stockStatus: 'out_of_stock',
    isApproved: true,
    isArchived: true,
    lowStockThreshold: 5,
    description: 'Archived product, kept for stock history.',
    updatedHoursAgo: 120,
  },
  {
    slug: 'old-thermometer-model',
    name: 'Classic Thermometer (old model)',
    brand: 'SafeHome',
    genericName: null,
    sku: 'SAF-THERM-OLD',
    barcode: null,
    categoryId: 'fx-cat-equipment',
    packSize: '1 unit',
    price: 199,
    stockStatus: 'out_of_stock',
    isApproved: true,
    isArchived: true,
    lowStockThreshold: 2,
    description: 'Archived product, replaced by the digital thermometer.',
    updatedHoursAgo: 140,
  },
];

function createSampleProducts(): AdminProduct[] {
  return SAMPLE_SEED.map((seed, index) => {
    const category = SAMPLE_CATEGORIES.find((item) => item.id === seed.categoryId) ?? null;
    const updatedAt = hoursAgo(seed.updatedHoursAgo);
    const showPrice = seed.showPrice ?? seed.price !== null;
    return {
      id: `fx-prod-${index + 1}`,
      slug: seed.slug,
      name: seed.name,
      brand: seed.brand,
      genericName: seed.genericName,
      sku: seed.sku,
      barcode: seed.barcode,
      lowStockThreshold: seed.lowStockThreshold,
      packSize: seed.packSize,
      categoryId: seed.categoryId,
      categorySlug: null,
      categoryName: category?.name ?? null,
      description: seed.description,
      price: showPrice ? seed.price : null,
      showPrice,
      stockStatus: seed.stockStatus,
      isFeatured: false,
      image: { src: FALLBACK_IMAGE, alt: `${seed.name} pack.` },
      createdAt: hoursAgo(seed.updatedHoursAgo + 240),
      updatedAt,
      costPrice: null,
      isApproved: seed.isApproved,
      isArchived: seed.isArchived ?? false,
      archivedAt: seed.isArchived ? updatedAt : null,
    };
  });
}

let sampleProducts: AdminProduct[] = createSampleProducts();

/** Sample categories for the product filters and form. */
export function getSampleCategories(): AdminCategoryOption[] {
  return SAMPLE_CATEGORIES;
}

/** Filter, sort and page the sample products the same way the service does. */
export function querySampleProducts(query: AdminProductQuery = {}): PageResult<AdminProduct> {
  const { page, pageSize, from, to } = normalizePage(query);
  const status = query.status ?? 'all';
  const term = (query.search ?? '').trim().toLowerCase();

  const filtered = sampleProducts.filter((product) => {
    if (status === 'active' && product.isArchived) return false;
    if (status === 'approved' && (product.isArchived || !product.isApproved)) return false;
    if (status === 'unapproved' && (product.isArchived || product.isApproved)) return false;
    if (status === 'archived' && !product.isArchived) return false;
    if (query.categoryId && product.categoryId !== query.categoryId) return false;
    if (!term) return true;
    return [product.name, product.brand, product.sku, product.packSize, product.genericName, product.barcode].some(
      (value) => value?.toLowerCase().includes(term),
    );
  });

  const sort = query.sort ?? 'name-asc';
  const byName = (a: AdminProduct, b: AdminProduct) => a.name.localeCompare(b.name);
  const sorted = [...filtered].sort((a, b) => {
    if (sort === 'name-asc') return byName(a, b);
    if (sort === 'name-desc') return byName(b, a);
    if (a.price === null && b.price === null) return byName(a, b);
    if (a.price === null) return 1;
    if (b.price === null) return -1;
    if (a.price === b.price) return byName(a, b);
    return sort === 'price-asc' ? a.price - b.price : b.price - a.price;
  });

  const items = sorted.slice(from, to + 1);
  return buildPage(items, sorted.length, page, pageSize);
}

/** Add a product to the sample list. The slug stays unique. */
export function insertSampleProduct(product: AdminProduct): void {
  let slug = product.slug;
  let suffix = 2;
  while (sampleProducts.some((item) => item.slug === slug)) {
    slug = `${product.slug}-${suffix}`;
    suffix += 1;
  }
  sampleProducts = [{ ...product, slug }, ...sampleProducts];
}

/** Replace one product in the sample list. */
export function replaceSampleProduct(product: AdminProduct): void {
  sampleProducts = sampleProducts.map((item) => (item.id === product.id ? product : item));
}

/** Archive one product in the sample list. */
export function archiveSampleProduct(id: string): void {
  const now = new Date().toISOString();
  sampleProducts = sampleProducts.map((item) =>
    item.id === id
      ? { ...item, isArchived: true, archivedAt: now, updatedAt: now }
      : item,
  );
}

/** Restore one archived product in the sample list. */
export function restoreSampleProduct(id: string): void {
  const now = new Date().toISOString();
  sampleProducts = sampleProducts.map((item) =>
    item.id === id
      ? { ...item, isArchived: false, archivedAt: null, updatedAt: now }
      : item,
  );
}
