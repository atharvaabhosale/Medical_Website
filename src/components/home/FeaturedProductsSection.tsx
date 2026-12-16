import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { ErrorState, Skeleton } from '@/components/ui';
import { ProductCard } from '@/components/products/ProductCard';
import { featuredProductsContent } from '@/config/content';
import { useAsyncData } from '@/hooks/useAsyncData';
import { ok } from '@/lib/api';
import { listPublicProducts } from '@/lib/services/publicProducts';
import { getPublicShopSettings } from '@/lib/services/publicSettings';

/** Homepage featured products loaded from the database: a responsive grid of product cards. */
export function FeaturedProductsSection() {
  const content = featuredProductsContent;
  const { state, reload } = useAsyncData(async () => {
    const settings = await getPublicShopSettings();
    const limit = settings.error ? 8 : settings.data.featuredProductsLimit;
    const result = await listPublicProducts({ featured: true, pageSize: limit, sort: 'name-asc' });
    if (result.error) return result;
    return ok(result.data.items);
  }, []);

  // No approved featured products: hide the section.
  if (state.status === 'success' && state.data.length === 0) return null;

  return (
    <section
      aria-labelledby="featured-products-heading"
      className="border-y border-border bg-surface-raised"
    >
      <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-wider text-brand-700">{content.eyebrow}</p>
            <h2 id="featured-products-heading" className="mt-2 text-2xl sm:text-3xl">
              {content.title}
            </h2>
            <p className="mt-2 text-base text-ink-soft">{content.description}</p>
          </div>
          <Link
            to={content.viewAllTo}
            className="inline-flex h-10 shrink-0 items-center justify-center gap-1.5 self-start rounded-md border border-border-strong bg-surface-raised px-4 text-sm font-medium text-ink transition-colors duration-150 hover:border-brand-400 hover:bg-brand-50 hover:text-brand-800 sm:self-auto"
          >
            {content.viewAllLabel}
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>

        {state.status === 'loading' && (
          <div aria-busy="true" aria-label="Loading featured products" className="mt-7">
            <p className="sr-only" role="status">
              Loading featured products…
            </p>
            <ul className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {[0, 1, 2, 3].map((item) => (
                <li key={item}>
                  <Skeleton className="aspect-square w-full rounded-lg" aria-hidden />
                  <Skeleton className="mt-4 h-4 w-1/3" aria-hidden />
                  <Skeleton className="mt-2 h-5 w-3/4" aria-hidden />
                  <Skeleton className="mt-2 h-4 w-1/2" aria-hidden />
                </li>
              ))}
            </ul>
          </div>
        )}

        {state.status === 'error' && (
          <ErrorState
            className="mt-7"
            title="Products are not available right now"
            description="We could not load the featured products. Please try again."
            onRetry={reload}
          />
        )}

        {state.status === 'success' && (
          <ul className="mt-7 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {state.data.map((product) => (
              <li key={product.id} className="h-full">
                <ProductCard product={product} />
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
