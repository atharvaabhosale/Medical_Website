import type { ProductSort } from '@/lib/services/publicProducts';

/** Default products shown on one catalogue page. The shop setting can change it (4 to 24). */
export const PRODUCT_PAGE_SIZE = 8;

export type { ProductSort };

export const PRODUCT_SORT_OPTIONS: { value: ProductSort; label: string }[] = [
  { value: 'name-asc', label: 'Name: A to Z' },
  { value: 'name-desc', label: 'Name: Z to A' },
  { value: 'price-asc', label: 'Price: low to high' },
  { value: 'price-desc', label: 'Price: high to low' },
];

/** Read a sort value from a URL parameter. Falls back to name A to Z. */
export function parseProductSort(value: string | null | undefined): ProductSort {
  const match = PRODUCT_SORT_OPTIONS.find((option) => option.value === value);
  return match ? match.value : 'name-asc';
}
