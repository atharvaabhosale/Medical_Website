/**
 * DEVELOPMENT FIXTURES for the admin category management page.
 *
 * These values are sample data only. The page uses them in development when
 * the new database schema is not applied yet, and shows a clear notice.
 * Changes made on the page stay in this browser tab until a reload.
 * Do not import this file from public pages or from production data paths.
 */
import type { AdminCategoryWithCount } from '@/lib/services/categories';

function hoursAgo(hours: number): string {
  return new Date(Date.now() - hours * 60 * 60 * 1000).toISOString();
}

interface SampleCategorySeed {
  id: string;
  slug: string;
  name: string;
  description: string;
  icon: string;
  sortOrder: number;
  isArchived?: boolean;
  productCount: number;
  updatedHoursAgo: number;
}

const SAMPLE_SEED: SampleCategorySeed[] = [
  {
    id: 'fx-cat-medicines',
    slug: 'medicines',
    name: 'Medicines',
    description: 'Everyday remedies, prescription medicines and over-the-counter products.',
    icon: 'medicines',
    sortOrder: 1,
    productCount: 3,
    updatedHoursAgo: 2,
  },
  {
    id: 'fx-cat-vitamins',
    slug: 'vitamins-supplements',
    name: 'Vitamins and supplements',
    description: 'Daily vitamins, minerals and wellness supplements for the whole family.',
    icon: 'vitamins',
    sortOrder: 2,
    productCount: 3,
    updatedHoursAgo: 6,
  },
  {
    id: 'fx-cat-personal',
    slug: 'personal-care',
    name: 'Personal care',
    description: 'Skin, hair, oral and hygiene essentials for daily routines.',
    icon: 'personal-care',
    sortOrder: 3,
    productCount: 3,
    updatedHoursAgo: 12,
  },
  {
    id: 'fx-cat-baby',
    slug: 'baby-care',
    name: 'Baby care',
    description: 'Feeding, bathing and diaper essentials for babies and toddlers.',
    icon: 'baby-care',
    sortOrder: 4,
    productCount: 2,
    updatedHoursAgo: 20,
  },
  {
    id: 'fx-cat-first-aid',
    slug: 'first-aid',
    name: 'First aid',
    description: 'Dressings, bandages and antiseptics for minor cuts and scrapes.',
    icon: 'first-aid',
    sortOrder: 5,
    productCount: 2,
    updatedHoursAgo: 28,
  },
  {
    id: 'fx-cat-equipment',
    slug: 'medical-equipment',
    name: 'Medical equipment',
    description: 'Thermometers, BP monitors and other devices for home use.',
    icon: 'equipment',
    sortOrder: 6,
    productCount: 3,
    updatedHoursAgo: 36,
  },
  {
    id: 'fx-cat-healthcare',
    slug: 'healthcare-products',
    name: 'Healthcare products',
    description: 'Everyday health essentials and seasonal care products.',
    icon: 'healthcare',
    sortOrder: 7,
    productCount: 2,
    updatedHoursAgo: 44,
  },
  {
    id: 'fx-cat-seasonal',
    slug: 'seasonal-care',
    name: 'Seasonal care',
    description: 'Seasonal essentials kept for product history.',
    icon: 'healthcare',
    sortOrder: 8,
    isArchived: true,
    productCount: 0,
    updatedHoursAgo: 120,
  },
];

function sortCategories(categories: AdminCategoryWithCount[]): AdminCategoryWithCount[] {
  return [...categories].sort(
    (a, b) => a.sortOrder - b.sortOrder || a.name.localeCompare(b.name),
  );
}

function createSampleCategories(): AdminCategoryWithCount[] {
  return sortCategories(
    SAMPLE_SEED.map((seed) => {
      const updatedAt = hoursAgo(seed.updatedHoursAgo);
      return {
        id: seed.id,
        slug: seed.slug,
        name: seed.name,
        description: seed.description,
        icon: seed.icon,
        sortOrder: seed.sortOrder,
        productCount: seed.productCount,
        isArchived: seed.isArchived ?? false,
        archivedAt: seed.isArchived ? updatedAt : null,
        createdAt: hoursAgo(seed.updatedHoursAgo + 400),
        updatedAt,
      };
    }),
  );
}

let sampleCategories: AdminCategoryWithCount[] = createSampleCategories();

/** Sample categories with product counts, in display order. */
export function getSampleCategoryList(): AdminCategoryWithCount[] {
  return sampleCategories.map((category) => ({ ...category }));
}

/** Add a category to the sample list. */
export function insertSampleCategory(category: AdminCategoryWithCount): void {
  sampleCategories = sortCategories([...sampleCategories, category]);
}

/** Replace one category in the sample list. */
export function replaceSampleCategory(category: AdminCategoryWithCount): void {
  sampleCategories = sortCategories(
    sampleCategories.map((item) => (item.id === category.id ? category : item)),
  );
}

/** Archive one category in the sample list. */
export function archiveSampleCategory(id: string): void {
  const now = new Date().toISOString();
  sampleCategories = sampleCategories.map((item) =>
    item.id === id
      ? { ...item, isArchived: true, archivedAt: now, updatedAt: now }
      : item,
  );
}
