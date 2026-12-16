import { useCallback, useEffect, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { useSearchParams } from 'react-router-dom';
import { PackageSearch, Search, X } from 'lucide-react';
import { Button, EmptyState, ErrorState, PageHeader, Pagination, Select, Skeleton } from '@/components/ui';
import { ProductCard } from '@/components/products/ProductCard';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { useAsyncData } from '@/hooks/useAsyncData';
import { cn } from '@/lib/cn';
import { ok } from '@/lib/api';
import { listPublicProductFacets, listPublicProducts } from '@/lib/services/publicProducts';
import type { PublicProduct } from '@/lib/services/publicProducts';
import { getPublicShopSettings } from '@/lib/services/publicSettings';
import { PRODUCT_PAGE_SIZE, PRODUCT_SORT_OPTIONS, parseProductSort } from '@/lib/catalogueFilters';
import type { ProductSort } from '@/lib/catalogueFilters';

type ParamPatch = {
  q?: string;
  category?: string;
  brand?: string;
  sort?: ProductSort;
  page?: number;
};

const chipBase =
  'inline-flex h-9 items-center gap-1.5 rounded-full border px-3.5 text-sm font-medium transition-colors duration-150';

/** Delay before a search text is sent to the database. Avoids one request per key press. */
const SEARCH_DEBOUNCE_MS = 300;

function useDebouncedValue<T>(value: T, delayMs: number): T {
  const [debounced, setDebounced] = useState(value);

  useEffect(() => {
    const timer = window.setTimeout(() => setDebounced(value), delayMs);
    return () => window.clearTimeout(timer);
  }, [value, delayMs]);

  return debounced;
}

export default function ProductsPage() {
  useDocumentTitle('Products');
  const [searchParams, setSearchParams] = useSearchParams();
  const resultsRef = useRef<HTMLDivElement>(null);

  const query = searchParams.get('q') ?? '';
  const rawCategory = searchParams.get('category') ?? '';
  const rawBrand = searchParams.get('brand') ?? '';
  const sort = parseProductSort(searchParams.get('sort'));
  const requestedPage = Math.max(1, Number.parseInt(searchParams.get('page') ?? '1', 10) || 1);
  const debouncedQuery = useDebouncedValue(query, SEARCH_DEBOUNCE_MS);

  // Category and brand options. Loaded once and cached by the service.
  const meta = useAsyncData(() => listPublicProductFacets(), []);
  const facets = meta.state.status === 'success' ? meta.state.data : null;

  // Keep URL values only when they match an available option.
  const category = facets
    ? facets.categories.some((item) => item.slug === rawCategory)
      ? rawCategory
      : ''
    : rawCategory;
  const brand = facets ? (facets.brands.some((item) => item.name === rawBrand) ? rawBrand : '') : rawBrand;
  const totalProducts = facets?.total ?? 0;

  // One database request for the current page, filters, sort and page size.
  const products = useAsyncData(async () => {
    const settings = await getPublicShopSettings();
    const pageSize = settings.error ? PRODUCT_PAGE_SIZE : settings.data.cataloguePageSize;

    const result = await listPublicProducts({
      page: requestedPage,
      pageSize,
      search: debouncedQuery,
      categorySlug: category,
      brand,
      sort,
    });

    if (result.error) return result;
    return ok({ page: result.data, pageSize });
  }, [debouncedQuery, category, brand, sort, requestedPage]);

  const retry = useCallback(() => {
    products.reload();
    if (meta.state.status === 'error') meta.reload();
  }, [products, meta]);

  // If the URL page is past the last page, move to the last valid page.
  const pageData = products.state.status === 'success' ? products.state.data.page : null;
  const pageSize = products.state.status === 'success' ? products.state.data.pageSize : PRODUCT_PAGE_SIZE;
  useEffect(() => {
    if (!pageData) return;
    if (pageData.totalItems > 0 && pageData.items.length === 0 && pageData.page > pageData.totalPages) {
      setSearchParams(
        (current) => {
          const next = new URLSearchParams(current);
          if (pageData.totalPages > 1) next.set('page', String(pageData.totalPages));
          else next.delete('page');
          return next;
        },
        { replace: true },
      );
    }
  }, [pageData, setSearchParams]);

  const hasActiveFilters = query.trim() !== '' || category !== '' || brand !== '' || sort !== 'name-asc';

  const updateParams = (patch: ParamPatch, options?: { replace?: boolean }) => {
    setSearchParams(
      (current) => {
        const next = new URLSearchParams(current);
        if ('q' in patch) {
          const value = patch.q?.trim() ?? '';
          if (value) next.set('q', patch.q ?? '');
          else next.delete('q');
        }
        if ('category' in patch) {
          if (patch.category) next.set('category', patch.category);
          else next.delete('category');
        }
        if ('brand' in patch) {
          if (patch.brand) next.set('brand', patch.brand);
          else next.delete('brand');
        }
        if ('sort' in patch) {
          if (patch.sort && patch.sort !== 'name-asc') next.set('sort', patch.sort);
          else next.delete('sort');
        }
        if ('page' in patch) {
          if (patch.page && patch.page > 1) next.set('page', String(patch.page));
          else next.delete('page');
        } else {
          next.delete('page');
        }
        return next;
      },
      { replace: options?.replace },
    );
  };

  const clearFilters = () => {
    setSearchParams(new URLSearchParams());
  };

  const handleSearchInput = (value: string) => {
    updateParams({ q: value }, { replace: true });
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    // Filtering is live. Submit only moves focus off the field on small screens.
    const active = document.activeElement;
    if (active instanceof HTMLElement) active.blur();
  };

  const handlePageChange = (nextPage: number) => {
    updateParams({ page: nextPage });
    resultsRef.current?.scrollIntoView({ block: 'start' });
  };

  const loadingCards = Array.from({ length: Math.min(pageSize, 8) }, (_, index) => index);
  const isInitialLoading =
    products.state.status === 'loading' ||
    (meta.state.status === 'loading' && products.state.status !== 'success');
  const hasError = products.state.status === 'error' || meta.state.status === 'error';

  const summary = (() => {
    if (!pageData) return '';
    if (!hasActiveFilters) {
      return `${pageData.totalItems} ${pageData.totalItems === 1 ? 'product' : 'products'} in the catalogue`;
    }
    return `${pageData.totalItems} of ${totalProducts} ${totalProducts === 1 ? 'product' : 'products'} match your filters`;
  })();

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
      <PageHeader
        title="Product catalogue"
        eyebrow="Catalogue"
        description="Browse every product approved for the public catalogue. Check price and stock before you visit."
      />

      <div className="mb-6 rounded-lg border border-border bg-surface-raised p-4 shadow-soft sm:p-5">
        <form role="search" onSubmit={handleSubmit} className="flex flex-col gap-3 sm:flex-row sm:items-end">
          <div className="min-w-0 flex-1">
            <label htmlFor="products-search" className="mb-1.5 block text-sm font-medium text-ink">
              Search products
            </label>
            <div className="relative">
              <Search
                className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted"
                aria-hidden="true"
              />
              <input
                id="products-search"
                type="search"
                name="q"
                value={query}
                onChange={(event) => handleSearchInput(event.target.value)}
                placeholder="Search by name, brand or pack size"
                autoComplete="off"
                enterKeyHint="search"
                className="h-11 w-full rounded-md border border-border-strong bg-surface-raised pl-10 pr-10 text-[16px] text-ink shadow-soft placeholder:text-ink-muted focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20 sm:text-sm"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => handleSearchInput('')}
                  aria-label="Clear search"
                  className="absolute right-2 top-1/2 inline-flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-sm text-ink-muted transition-colors hover:bg-surface-muted hover:text-ink"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              )}
            </div>
          </div>

          <Select
            id="products-sort"
            label="Sort by"
            value={sort}
            onChange={(event) => updateParams({ sort: event.target.value as ProductSort })}
            options={PRODUCT_SORT_OPTIONS}
            containerClassName="sm:w-56 sm:shrink-0"
            className="h-11 text-[16px] sm:text-sm"
          />
        </form>

        {facets && totalProducts > 0 && (
          <div className="mt-5 border-t border-border pt-4">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2 className="text-sm font-medium text-ink" id="category-filter-label">
                Category
              </h2>
              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={clearFilters}
                  className="rounded-sm text-sm font-medium text-brand-700 underline-offset-2 transition-colors hover:text-brand-800 hover:underline"
                >
                  Clear all filters
                </button>
              )}
            </div>
            <ul className="mt-2 flex flex-wrap gap-2" aria-labelledby="category-filter-label">
              <li>
                <button
                  type="button"
                  aria-pressed={category === ''}
                  onClick={() => updateParams({ category: '' })}
                  className={cn(
                    chipBase,
                    category === ''
                      ? 'border-brand-600 bg-brand-600 text-white shadow-soft'
                      : 'border-border-strong bg-surface-raised text-ink-soft hover:border-brand-400 hover:bg-brand-50 hover:text-brand-800',
                  )}
                >
                  All
                  <span className="text-xs opacity-75">{totalProducts}</span>
                </button>
              </li>
              {facets.categories.map((item) => {
                const active = category === item.slug;
                return (
                  <li key={item.slug}>
                    <button
                      type="button"
                      aria-pressed={active}
                      onClick={() => updateParams({ category: active ? '' : item.slug })}
                      className={cn(
                        chipBase,
                        active
                          ? 'border-brand-600 bg-brand-600 text-white shadow-soft'
                          : 'border-border-strong bg-surface-raised text-ink-soft hover:border-brand-400 hover:bg-brand-50 hover:text-brand-800',
                      )}
                    >
                      {item.label}
                      <span className="text-xs opacity-75">{item.count}</span>
                    </button>
                  </li>
                );
              })}
            </ul>

            <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
              <Select
                id="products-brand"
                label="Brand"
                value={brand}
                onChange={(event) => updateParams({ brand: event.target.value })}
                options={[
                  { value: '', label: `All brands (${totalProducts})` },
                  ...facets.brands.map((item) => ({
                    value: item.name,
                    label: `${item.name} (${item.count})`,
                  })),
                ]}
                containerClassName="sm:w-64"
                className="h-11 text-[16px] sm:text-sm"
              />
            </div>
          </div>
        )}
      </div>

      {isInitialLoading && (
        <div aria-busy="true" aria-label="Loading products">
          <p className="sr-only" role="status">
            Loading products…
          </p>
          <ul className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {loadingCards.map((item) => (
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

      {!isInitialLoading && hasError && (
        <ErrorState
          title="Products are not available right now"
          description="We could not load the product catalogue. Check your connection and try again."
          onRetry={retry}
        />
      )}

      {!isInitialLoading && !hasError && pageData && (
        <div ref={resultsRef} className="scroll-mt-24">
          <p className="mb-4 text-sm text-ink-soft" aria-live="polite">
            {summary}
          </p>

          {pageData.totalItems === 0 ? (
            <EmptyState
              icon={<PackageSearch className="h-6 w-6" aria-hidden="true" />}
              title={
                totalProducts === 0
                  ? 'No products yet'
                  : query.trim()
                    ? 'No products match your search'
                    : 'No products match your filters'
              }
              description={
                totalProducts === 0
                  ? 'Approved products will appear here when they are added.'
                  : query.trim()
                    ? 'Try a different name, brand or pack size, or clear the filters.'
                    : 'Try another category or brand, or clear the filters.'
              }
              action={
                totalProducts > 0 && hasActiveFilters ? (
                  <Button variant="outline" onClick={clearFilters}>
                    Clear filters
                  </Button>
                ) : undefined
              }
            />
          ) : (
            <>
              <ul className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                {pageData.items.map((product: PublicProduct) => (
                  <li key={product.id} className="h-full">
                    <ProductCard product={product} />
                  </li>
                ))}
              </ul>

              <Pagination
                className="mt-8"
                page={pageData.page}
                totalPages={pageData.totalPages}
                onPageChange={handlePageChange}
                totalItems={pageData.totalItems}
                pageSize={pageSize}
              />
            </>
          )}
        </div>
      )}
    </div>
  );
}
