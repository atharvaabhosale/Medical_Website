import { useState } from 'react';
import { Info, Plus, Tags } from 'lucide-react';
import { CategoriesTable, CategoriesTableSkeleton } from '@/components/admin/categories/CategoriesTable';
import { CategoryFormModal } from '@/components/admin/categories/CategoryFormModal';
import {
  Button,
  ConfirmationDialog,
  EmptyState,
  ErrorState,
  PageHeader,
  useToast,
} from '@/components/ui';
import { useAsyncData } from '@/hooks/useAsyncData';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import {
  archiveSampleCategory,
  insertSampleCategory,
  replaceSampleCategory,
} from '@/lib/fixtures/categoryFixtures';
import {
  buildAdminCategory,
  parseCategoryForm,
  type CategoryFormValues,
} from '@/lib/categoryForm';
import {
  loadAdminCategoriesWithCounts,
  type AdminCategoryWithCount,
} from '@/lib/services/categories';

type FormState =
  | { mode: 'create' }
  | { mode: 'edit'; category: AdminCategoryWithCount };

export default function CategoriesAdminPage() {
  useDocumentTitle('Categories');
  const [formState, setFormState] = useState<FormState | null>(null);
  const [archiving, setArchiving] = useState<AdminCategoryWithCount | null>(null);
  const toast = useToast();

  const { state, reload } = useAsyncData(loadAdminCategoriesWithCounts, []);
  const categories = state.status === 'success' ? state.data.categories : [];
  const isSampleData = state.status === 'success' && state.data.isSampleData;

  const activeCount = categories.filter((category) => !category.isArchived).length;
  const inactiveCount = categories.length - activeCount;
  const suggestedSortOrder =
    categories.reduce((max, category) => Math.max(max, category.sortOrder), 0) + 1;

  const handleSave = async (values: CategoryFormValues): Promise<string | null> => {
    if (!isSampleData) {
      return 'Saving is not connected yet. This step covers the interface only.';
    }

    const parsed = parseCategoryForm(values);

    if (formState?.mode === 'edit') {
      const updated = buildAdminCategory(parsed, formState.category);
      replaceSampleCategory(updated);
      const becameInactive = !formState.category.isArchived && !parsed.isActive;
      toast.success(
        'Category updated',
        becameInactive
          ? `${updated.name} is now inactive in this preview tab.`
          : 'The change is kept in this preview tab only.',
      );
    } else {
      const created = buildAdminCategory(parsed, null);
      insertSampleCategory(created);
      toast.success('Category added', 'The category is kept in this preview tab only.');
    }

    setFormState(null);
    reload();
    return null;
  };

  const confirmArchive = () => {
    if (!archiving) return;
    if (!isSampleData) {
      toast.info('Archiving is not connected yet', 'This step covers the interface only.');
      setArchiving(null);
      return;
    }
    const name = archiving.name;
    archiveSampleCategory(archiving.id);
    setArchiving(null);
    toast.success('Category archived', `${name} is now inactive in this preview tab.`);
    reload();
  };

  return (
    <>
      <PageHeader
        eyebrow="Catalogue"
        title="Categories"
        description="Organise products into categories for the public catalogue."
        actions={
          <Button
            leftIcon={<Plus className="h-4 w-4" />}
            onClick={() => setFormState({ mode: 'create' })}
          >
            Add category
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

        {state.status === 'loading' && <CategoriesTableSkeleton />}

        {state.status === 'error' && (
          <ErrorState
            title="Could not load categories"
            description={state.error.message}
            onRetry={reload}
          />
        )}

        {state.status === 'success' && (
          <>
            <p className="text-sm text-ink-soft" aria-live="polite">
              {categories.length} {categories.length === 1 ? 'category' : 'categories'} ·{' '}
              {activeCount} active · {inactiveCount} inactive
            </p>

            {categories.length === 0 ? (
              <EmptyState
                icon={<Tags className="h-6 w-6" aria-hidden="true" />}
                title="No categories yet"
                description="Add a category to organise your products."
                action={
                  <Button
                    leftIcon={<Plus className="h-4 w-4" />}
                    onClick={() => setFormState({ mode: 'create' })}
                  >
                    Add category
                  </Button>
                }
              />
            ) : (
              <CategoriesTable
                categories={categories}
                onEdit={(category) => setFormState({ mode: 'edit', category })}
                onArchive={(category) => setArchiving(category)}
              />
            )}
          </>
        )}
      </div>

      {formState && (
        <CategoryFormModal
          key={formState.mode === 'edit' ? formState.category.id : 'new'}
          mode={formState.mode}
          category={formState.mode === 'edit' ? formState.category : undefined}
          categories={categories}
          suggestedSortOrder={suggestedSortOrder}
          onClose={() => setFormState(null)}
          onSubmit={handleSave}
        />
      )}

      <ConfirmationDialog
        open={archiving !== null}
        onClose={() => setArchiving(null)}
        onConfirm={confirmArchive}
        title="Archive this category?"
        confirmLabel="Archive category"
        cancelLabel="Keep active"
        description={
          archiving ? (
            <>
              <p>
                <span className="font-semibold text-ink">{archiving.name}</span> will leave the
                public website.
              </p>
              {archiving.productCount > 0 && (
                <p className="mt-2">
                  This category has{' '}
                  <span className="font-semibold text-danger-700">
                    {archiving.productCount}{' '}
                    {archiving.productCount === 1 ? 'product' : 'products'}
                  </span>
                  . The products stay in the admin area and keep this category. Check them before
                  you archive the category.
                </p>
              )}
              <p className="mt-2">
                Categories are never deleted. Archived categories stay for product and stock
                history.
              </p>
            </>
          ) : undefined
        }
      />
    </>
  );
}
