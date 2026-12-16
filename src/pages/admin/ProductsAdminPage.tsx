import { useEffect, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Info, PackageSearch, Plus } from 'lucide-react';
import { ProductFormModal } from '@/components/admin/products/ProductFormModal';
import { ProductsTable, ProductsTableSkeleton } from '@/components/admin/products/ProductsTable';
import {
  Button,
  ConfirmationDialog,
  EmptyState,
  ErrorState,
  PageHeader,
  Pagination,
  SearchInput,
  Select,
  useToast,
} from '@/components/ui';
import { useAsyncData } from '@/hooks/useAsyncData';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { PRODUCT_SORT_OPTIONS, parseProductSort } from '@/lib/catalogueFilters';
import {
  archiveSampleProduct,
  insertSampleProduct,
  replaceSampleProduct,
  restoreSampleProduct,
} from '@/lib/fixtures/productFixtures';
import {
  buildAdminProduct,
  parseProductForm,
  toProductServiceInput,
  type ProductFormErrors,
  type ProductFormSubmitError,
  type ProductFormValues,
} from '@/lib/productForm';
import {
  createAdminProduct,
  loadAdminCategoryOptions,
  loadAdminProductsList,
  setAdminProductArchived,
  updateAdminProduct,
  type AdminCategoryOption,
  type AdminProduct,
  type AdminProductStatus,
} from '@/lib/services/products';
import type { ProductSort } from '@/lib/services/publicProducts';

const PAGE_SIZE = 10;
const SEARCH_DEBOUNCE_MS = 300;

const STATUS_OPTIONS: { value: AdminProductStatus; label: string }[] = [
  { value: 'all', label: 'All statuses' },
  { value: 'active', label: 'Active (not archived)' },
  { value: 'approved', label: 'Public' },
  { value: 'unapproved', label: 'Hidden from public' },
  { value: 'archived', label: 'Archived' },
];

type ParamPatch = {
  q?: string;
  category?: string;
  status?: AdminProductStatus;
  sort?: ProductSort;
  page?: number;
};

function parseStatus(value: string | null): AdminProductStatus {
  return STATUS_OPTIONS.some((option) => option.value === value)
    ? (value as AdminProductStatus)
    : 'all';
}

function useDebouncedValue<T>(value: T, delayMs: number): T {
  const [debounced, setDebounced] = useState(value);

  useEffect(() => {
    const timer = window.setTimeout(() => setDebounced(value), delayMs);
    return () => window.clearTimeout(timer);
  }, [value, delayMs]);

  return debounced;
}

type FormState = { mode: 'create' } | { mode: 'edit'; product: AdminProduct };

export default function ProductsAdminPage() {
  useDocumentTitle('Products');
  const [searchParams, setSearchParams] = useSearchParams();
  const resultsRef = useRef<HTMLDivElement>(null);
  const toast = useToast();

  const query = searchParams.get('q') ?? '';
  const categoryId = searchParams.get('category') ?? '';
  const status = parseStatus(searchParams.get('status'));
  const sort = parseProductSort(searchParams.get('sort'));
  const requestedPage = Math.max(1, Number.parseInt(searchParams.get('page') ?? '1', 10) || 1);
  const debouncedQuery = useDebouncedValue(query, SEARCH_DEBOUNCE_MS);

  const [formState, setFormState] = useState<FormState | null>(null);
  const [archiving, setArchiving] = useState<AdminProduct | null>(null);
  const [restoring, setRestoring] = useState<AdminProduct | null>(null);
  const [archiveBusy, setArchiveBusy] = useState(false);
  const [restoreBusy, setRestoreBusy] = useState(false);

  const categories = useAsyncData(loadAdminCategoryOptions, []);
  const categoryOptions: AdminCategoryOption[] =
    categories.state.status === 'success' ? categories.state.data.categories : [];

  const list = useAsyncData(
    () =>
      loadAdminProductsList({
        search: debouncedQuery,
        categoryId: categoryId || undefined,
        status,
        sort,
        page: requestedPage,
        pageSize: PAGE_SIZE,
      }),
    [debouncedQuery, categoryId, status, sort, requestedPage],
  );

  const pageData = list.state.status === 'success' ? list.state.data.page : null;
  const isSampleData = list.state.status === 'success' && list.state.data.isSampleData;

  // If the URL page is past the last page, move to the last valid page.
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

  const reload = () => {
    list.reload();
    if (categories.state.status === 'error') categories.reload();
  };

  const hasActiveFilters =
    query.trim() !== '' || categoryId !== '' || status !== 'all' || sort !== 'name-asc';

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
        if ('status' in patch) {
          if (patch.status && patch.status !== 'all') next.set('status', patch.status);
          else next.delete('status');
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

  const handleSearchSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const active = document.activeElement;
    if (active instanceof HTMLElement) active.blur();
  };

  const handlePageChange = (nextPage: number) => {
    updateParams({ page: nextPage });
    resultsRef.current?.scrollIntoView({ block: 'start' });
  };

  const handleSave = async (values: ProductFormValues): Promise<ProductFormSubmitError | null> => {
    const parsed = parseProductForm(values);
    const categoryName =
      categoryOptions.find((category) => category.id === parsed.categoryId)?.name ?? null;

    // Preview mode: changes stay in this browser tab.
    if (isSampleData) {
      if (formState?.mode === 'edit') {
        const updated = buildAdminProduct(parsed, categoryName, formState.product);
        replaceSampleProduct(updated);
        toast.success('Product updated', 'The change is kept in this preview tab only.');
      } else {
        const created = buildAdminProduct(parsed, categoryName, null);
        insertSampleProduct(created);
        toast.success('Product added', 'The product is kept in this preview tab only.');
      }
      setFormState(null);
      list.reload();
      return null;
    }

    const input = toProductServiceInput(parsed);
    const result =
      formState?.mode === 'edit'
        ? await updateAdminProduct(formState.product.id, input)
        : await createAdminProduct(input);

    if (result.error) {
      const message = result.error.message;
      const fieldErrors: ProductFormErrors = {};
      if (result.error.code === 'conflict' && /sku/i.test(message)) fieldErrors.sku = message;
      if (/category/i.test(message)) fieldErrors.categoryId = message;
      if (/barcode/i.test(message)) fieldErrors.barcode = message;
      return {
        message,
        fieldErrors: Object.keys(fieldErrors).length > 0 ? fieldErrors : undefined,
      };
    }

    const saved = result.data;
    if (formState?.mode === 'edit') {
      toast.success(
        'Product updated',
        saved.isApproved && !saved.isArchived
          ? 'The change is now visible on the public website.'
          : 'The change is saved in the admin area.',
      );
    } else {
      toast.success(
        'Product added',
        saved.isApproved
          ? 'The product is now on the public website.'
          : 'The product is saved as hidden from the public website.',
      );
    }

    setFormState(null);
    list.reload();
    if (categories.state.status === 'error') categories.reload();
    return null;
  };

  const confirmArchive = async () => {
    if (!archiving || archiveBusy) return;
    const product = archiving;

    if (isSampleData) {
      archiveSampleProduct(product.id);
      setArchiving(null);
      toast.success('Product archived', `${product.name} is now archived in this preview tab.`);
      list.reload();
      return;
    }

    setArchiveBusy(true);
    const result = await setAdminProductArchived(product.id, true);
    setArchiveBusy(false);
    if (result.error) {
      toast.error('Could not archive product', result.error.message);
      return;
    }
    setArchiving(null);
    toast.success('Product archived', `${product.name} is no longer on the public website.`);
    list.reload();
  };

  const confirmRestore = async () => {
    if (!restoring || restoreBusy) return;
    const product = restoring;

    if (isSampleData) {
      restoreSampleProduct(product.id);
      setRestoring(null);
      toast.success('Product restored', `${product.name} is active again in this preview tab.`);
      list.reload();
      return;
    }

    setRestoreBusy(true);
    const result = await setAdminProductArchived(product.id, false);
    setRestoreBusy(false);
    if (result.error) {
      toast.error('Could not restore product', result.error.message);
      return;
    }
    setRestoring(null);
    toast.success(
      'Product restored',
      product.isApproved
        ? `${product.name} is back on the public website.`
        : `${product.name} is active again and stays hidden from the public website.`,
    );
    list.reload();
  };

  const categorySelectOptions = [
    { value: '', label: 'All categories' },
    ...(categoryId && !categoryOptions.some((category) => category.id === categoryId)
      ? [{ value: categoryId, label: 'Selected category' }]
      : []),
    ...categoryOptions.map((category) => ({ value: category.id, label: category.name })),
  ];

  return (
    <>
      <PageHeader
        eyebrow="Catalogue"
        title="Products"
        description="Add, edit and archive products in the catalogue."
        actions={
          <Button
            leftIcon={<Plus className="h-4 w-4" />}
            onClick={() => setFormState({ mode: 'create' })}
          >
            Add product
          </Button>
        }
      />

      <div className="space-y-5">
        {isSampleData && (
          <div
            role="status"
            className="flex items-start gap-2.5 rounded-lg border border-info-500/20 bg-info-50 px-4 py-3 text-sm text-info-700"
          >
            <Info className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <p>
              <span className="font-semibold">Sample data.</span> The new database tables are not
              applied yet. This page shows development fixtures until the SQL files in{' '}
              <code className="rounded bg-white/60 px-1 py-0.5 text-xs">supabase/migrations/</code>{' '}
              are applied. Changes stay in this browser tab until you reload.
            </p>
          </div>
        )}

        <section
          aria-label="Product filters"
          className="rounded-lg border border-border bg-surface-raised p-4 shadow-soft"
        >
          <form role="search" onSubmit={handleSearchSubmit} className="flex flex-col gap-3">
            <SearchInput
              id="admin-products-search"
              label="Search products"
              placeholder="Search by name, brand, SKU or barcode"
              value={query}
              onChange={(event) => updateParams({ q: event.target.value }, { replace: true })}
              autoComplete="off"
              containerClassName="w-full"
              className="h-11 text-[16px] sm:text-sm"
            />
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <Select
                id="admin-products-category"
                label="Category"
                value={categoryId}
                onChange={(event) => updateParams({ category: event.target.value })}
                options={categorySelectOptions}
                className="h-11 text-[16px] sm:text-sm"
              />
              <Select
                id="admin-products-status"
                label="Status"
                value={status}
                onChange={(event) =>
                  updateParams({ status: event.target.value as AdminProductStatus })
                }
                options={STATUS_OPTIONS}
                className="h-11 text-[16px] sm:text-sm"
              />
              <Select
                id="admin-products-sort"
                label="Sort by"
                value={sort}
                onChange={(event) => updateParams({ sort: event.target.value as ProductSort })}
                options={PRODUCT_SORT_OPTIONS}
                className="h-11 text-[16px] sm:text-sm"
              />
            </div>
            {hasActiveFilters && (
              <div className="flex justify-end">
                <Button variant="ghost" size="sm" onClick={clearFilters}>
                  Clear filters
                </Button>
              </div>
            )}
          </form>
        </section>

        {list.state.status === 'loading' && <ProductsTableSkeleton />}

        {list.state.status === 'error' && (
          <ErrorState
            title="Could not load products"
            description={list.state.error.message}
            onRetry={reload}
          />
        )}

        {list.state.status === 'success' && pageData && (
          <div ref={resultsRef} className="scroll-mt-24 space-y-4">
            <p className="text-sm text-ink-soft" aria-live="polite">
              {pageData.totalItems} {pageData.totalItems === 1 ? 'product' : 'products'}
              {hasActiveFilters ? ' match your filters' : ''}
            </p>

            {pageData.totalItems === 0 ? (
              <EmptyState
                icon={<PackageSearch className="h-6 w-6" aria-hidden="true" />}
                title={hasActiveFilters ? 'No products match your filters' : 'No products yet'}
                description={
                  hasActiveFilters
                    ? 'Try another search, category or status, or clear the filters.'
                    : 'Add a product to start your catalogue.'
                }
                action={
                  hasActiveFilters ? (
                    <Button variant="outline" onClick={clearFilters}>
                      Clear filters
                    </Button>
                  ) : (
                    <Button
                      leftIcon={<Plus className="h-4 w-4" />}
                      onClick={() => setFormState({ mode: 'create' })}
                    >
                      Add product
                    </Button>
                  )
                }
              />
            ) : (
              <>
                <ProductsTable
                  products={pageData.items}
                  onEdit={(product) => setFormState({ mode: 'edit', product })}
                  onArchive={(product) => setArchiving(product)}
                  onRestore={(product) => setRestoring(product)}
                />
                <Pagination
                  page={pageData.page}
                  totalPages={pageData.totalPages}
                  onPageChange={handlePageChange}
                  totalItems={pageData.totalItems}
                  pageSize={PAGE_SIZE}
                />
              </>
            )}
          </div>
        )}
      </div>

      {formState && (
        <ProductFormModal
          key={formState.mode === 'edit' ? formState.product.id : 'new'}
          mode={formState.mode}
          product={formState.mode === 'edit' ? formState.product : undefined}
          categories={categoryOptions}
          onClose={() => setFormState(null)}
          onSubmit={handleSave}
        />
      )}

      <ConfirmationDialog
        open={archiving !== null}
        onClose={() => {
          if (!archiveBusy) setArchiving(null);
        }}
        onConfirm={confirmArchive}
        title="Archive this product?"
        confirmLabel="Archive product"
        cancelLabel="Keep product"
        loading={archiveBusy}
        description={
          archiving ? (
            <>
              <p>
                <span className="font-semibold text-ink">{archiving.name}</span> will leave the
                public website. Stock records stay available in the admin area.
              </p>
              <p className="mt-2">You can find it later with the Archived status filter and restore it.</p>
            </>
          ) : undefined
        }
      />

      <ConfirmationDialog
        open={restoring !== null}
        onClose={() => {
          if (!restoreBusy) setRestoring(null);
        }}
        onConfirm={confirmRestore}
        title="Restore this product?"
        confirmLabel="Restore product"
        cancelLabel="Keep archived"
        tone="primary"
        loading={restoreBusy}
        description={
          restoring ? (
            <>
              <p>
                <span className="font-semibold text-ink">{restoring.name}</span> will be active in
                the admin area again.
              </p>
              <p className="mt-2">
                {restoring.isApproved
                  ? 'It is marked as public, so it will appear on the public website again.'
                  : 'It stays hidden from the public website until you mark it as public.'}
              </p>
            </>
          ) : undefined
        }
      />
    </>
  );
}
