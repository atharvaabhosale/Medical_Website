/**
 * Form model, validation and conversion helpers for the admin category form.
 * Pure functions: the modal and the page share these rules.
 */
import { CATEGORY_ICON_OPTIONS, resolveCategoryIcon } from '@/config/categories';
import type { CategoryIconName } from '@/config/categories';
import type { AdminCategoryWithCount } from '@/lib/services/categories';

export interface CategoryFormValues {
  name: string;
  slug: string;
  description: string;
  icon: string;
  sortOrder: string;
  /** Active status: true shows the category on the public website. */
  isActive: boolean;
}

export type CategoryFormErrors = Partial<Record<keyof CategoryFormValues, string>>;

export type CategoryFormField = keyof CategoryFormValues;

/** ID used on the form control for a field. Used to focus the first error. */
export const CATEGORY_FIELD_IDS: Record<CategoryFormField, string> = {
  name: 'category-name',
  slug: 'category-slug',
  description: 'category-description',
  icon: 'category-icon',
  sortOrder: 'category-sort-order',
  isActive: 'category-status',
};

const SLUG_PATTERN = /^[a-z0-9]+(-[a-z0-9]+)*$/;
const MAX_SORT_ORDER = 9999;

/** Turn a category name into a URL slug, for example "Baby care" -> "baby-care". */
export function slugifyCategoryName(value: string): string {
  return value
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 64)
    .replace(/-+$/g, '');
}

export function createEmptyCategoryForm(nextSortOrder: number): CategoryFormValues {
  return {
    name: '',
    slug: '',
    description: '',
    icon: 'healthcare',
    sortOrder: String(nextSortOrder),
    isActive: true,
  };
}

export function categoryToFormValues(category: AdminCategoryWithCount): CategoryFormValues {
  return {
    name: category.name,
    slug: category.slug,
    description: category.description,
    icon: resolveCategoryIcon(category.icon),
    sortOrder: String(category.sortOrder),
    isActive: !category.isArchived,
  };
}

/** Check the form values. Returns one clear message for each bad field. */
export function validateCategoryForm(
  values: CategoryFormValues,
  categories: AdminCategoryWithCount[],
  editingId?: string,
): CategoryFormErrors {
  const errors: CategoryFormErrors = {};
  const others = categories.filter((category) => category.id !== editingId);

  const name = values.name.trim();
  if (!name) {
    errors.name = 'Enter the category name.';
  } else if (name.length < 2 || name.length > 60) {
    errors.name = 'Use 2 to 60 characters.';
  } else if (others.some((category) => category.name.trim().toLowerCase() === name.toLowerCase())) {
    errors.name = 'A category with this name already exists.';
  }

  const slug = values.slug.trim();
  if (!slug) {
    errors.slug = 'Enter the category slug.';
  } else if (slug.length > 64 || !SLUG_PATTERN.test(slug)) {
    errors.slug = 'Use lowercase letters, numbers and single hyphens.';
  } else if (others.some((category) => category.slug.toLowerCase() === slug.toLowerCase())) {
    errors.slug = 'This slug is already used by another category.';
  }

  if (values.description.trim().length > 300) {
    errors.description = 'Use 300 characters or fewer.';
  }

  if (!CATEGORY_ICON_OPTIONS.some((option) => option.value === values.icon)) {
    errors.icon = 'Choose a category icon.';
  }

  const sortOrder = values.sortOrder.trim();
  if (!sortOrder) {
    errors.sortOrder = 'Enter a display order.';
  } else if (!/^\d+$/.test(sortOrder) || Number(sortOrder) > MAX_SORT_ORDER) {
    errors.sortOrder = 'Enter a whole number from 0 to 9999.';
  }

  return errors;
}

/** First field with an error, in the same order as the form fields. */
export function firstCategoryErrorField(errors: CategoryFormErrors): CategoryFormField | null {
  const order: CategoryFormField[] = [
    'name',
    'slug',
    'description',
    'icon',
    'sortOrder',
    'isActive',
  ];
  return order.find((field) => Boolean(errors[field])) ?? null;
}

export interface ParsedCategoryForm {
  name: string;
  slug: string;
  description: string;
  icon: CategoryIconName;
  sortOrder: number;
  isActive: boolean;
}

/** Convert checked form values to clean values for saving. */
export function parseCategoryForm(values: CategoryFormValues): ParsedCategoryForm {
  return {
    name: values.name.trim(),
    slug: values.slug.trim(),
    description: values.description.trim(),
    icon: resolveCategoryIcon(values.icon),
    sortOrder: Number(values.sortOrder.trim()),
    isActive: values.isActive,
  };
}

/** Build a category record from the form values for the preview list. */
export function buildAdminCategory(
  parsed: ParsedCategoryForm,
  existing: AdminCategoryWithCount | null,
): AdminCategoryWithCount {
  const now = new Date().toISOString();
  return {
    id: existing?.id ?? `fx-cat-local-${Date.now()}`,
    slug: parsed.slug,
    name: parsed.name,
    description: parsed.description,
    icon: parsed.icon,
    sortOrder: parsed.sortOrder,
    isArchived: !parsed.isActive,
    archivedAt: parsed.isActive ? null : (existing?.archivedAt ?? now),
    createdAt: existing?.createdAt ?? now,
    updatedAt: now,
    productCount: existing?.productCount ?? 0,
  };
}
