/**
 * Product catalogue helpers used by public pages.
 *
 * All database work lives in `src/lib/services/publicProducts.ts`. These
 * wrappers throw an ApiError on failure, so pages can use try/catch or the
 * `useAsyncData` hook.
 */
import {
  getPublicProductBySlug,
  listPublicProducts,
  listRelatedPublicProducts,
  unwrap,
  type PublicProduct,
} from '@/lib/services/publicProducts';

export { FALLBACK_PRODUCT_IMAGE } from '@/lib/services/publicProducts';

/** Public product model used by catalogue components. */
export type Product = PublicProduct;

/** Page size used when the catalogue page loads the full product list. */
const CATALOGUE_LOAD_PAGE_SIZE = 48;

/** All products approved for the public catalogue. */
export async function fetchPublicProducts(): Promise<Product[]> {
  const products: Product[] = [];
  let page = 1;

  for (;;) {
    const result = unwrap(
      await listPublicProducts({ page, pageSize: CATALOGUE_LOAD_PAGE_SIZE, sort: 'name-asc' }),
    );
    products.push(...result.items);
    if (!result.hasNextPage) break;
    page += 1;
  }

  return products;
}

/** Approved products marked as featured, for the homepage. */
export async function fetchFeaturedProducts(limit = 8): Promise<Product[]> {
  const result = unwrap(await listPublicProducts({ featured: true, pageSize: limit, sort: 'name-asc' }));
  return result.items;
}

/** One approved product by slug. Returns null when it is not public or not found. */
export async function fetchPublicProductBySlug(slug: string): Promise<Product | null> {
  return unwrap(await getPublicProductBySlug(slug));
}

/**
 * Approved products in the same category as the given product, for the
 * "Related products" section. Returns an empty list when the product has no
 * category. The current product is never included.
 */
export async function fetchRelatedProducts(
  productId: string,
  categorySlug: string | null,
  limit = 4,
): Promise<Product[]> {
  if (!categorySlug) return [];
  return unwrap(await listRelatedPublicProducts(productId, categorySlug, limit));
}

/** Path to a product detail page. */
export function getProductPath(slug: string): string {
  return `/products/${slug}`;
}

/** Format a price in Indian rupees, for example "₹285.00". */
export function formatPrice(price: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: 2,
  }).format(price);
}
