/**
 * Category helpers shared by the website and the admin area.
 *
 * Category names and descriptions come from the database through the category
 * service. This file holds only icon keys, icon components and URL helpers.
 */
import {
  Baby,
  BriefcaseMedical,
  HeartPulse,
  Pill,
  ShieldCheck,
  Sparkles,
  Thermometer,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';

/** Icon keys mapped to icon components. */
export type CategoryIconName =
  | 'medicines'
  | 'vitamins'
  | 'personal-care'
  | 'baby-care'
  | 'first-aid'
  | 'equipment'
  | 'healthcare';

const CATEGORY_ICON_NAMES: CategoryIconName[] = [
  'medicines',
  'vitamins',
  'personal-care',
  'baby-care',
  'first-aid',
  'equipment',
  'healthcare',
];

/** Icon options shown in the admin category form, with plain labels. */
export const CATEGORY_ICON_OPTIONS: { value: CategoryIconName; label: string }[] = [
  { value: 'medicines', label: 'Medicines' },
  { value: 'vitamins', label: 'Vitamins' },
  { value: 'personal-care', label: 'Personal care' },
  { value: 'baby-care', label: 'Baby care' },
  { value: 'first-aid', label: 'First aid' },
  { value: 'equipment', label: 'Equipment' },
  { value: 'healthcare', label: 'Healthcare' },
];

/** Icon component for each icon key. */
export const categoryIconComponents: Record<CategoryIconName, LucideIcon> = {
  medicines: Pill,
  vitamins: HeartPulse,
  'personal-care': Sparkles,
  'baby-care': Baby,
  'first-aid': BriefcaseMedical,
  equipment: Thermometer,
  healthcare: ShieldCheck,
};

/** Return a known icon key for a stored icon value. Falls back to "healthcare". */
export function resolveCategoryIcon(value: string | null | undefined): CategoryIconName {
  return CATEGORY_ICON_NAMES.includes(value as CategoryIconName) ? (value as CategoryIconName) : 'healthcare';
}

/** Path to a category page and its product list. */
export function getCategoryPath(slug: string): string {
  return `/categories/${slug}`;
}
