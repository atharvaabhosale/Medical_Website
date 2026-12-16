import { useState } from 'react';
import type { FormEvent } from 'react';
import { AlertCircle, AlertTriangle } from 'lucide-react';
import { Button, Input, Modal, Select } from '@/components/ui';
import { cn } from '@/lib/cn';
import {
  CATEGORY_FIELD_IDS,
  categoryToFormValues,
  createEmptyCategoryForm,
  firstCategoryErrorField,
  slugifyCategoryName,
  validateCategoryForm,
  type CategoryFormErrors,
  type CategoryFormValues,
} from '@/lib/categoryForm';
import type { AdminCategoryWithCount } from '@/lib/services/categories';
import { CategoryIconPicker } from './CategoryIconPicker';

export interface CategoryFormModalProps {
  mode: 'create' | 'edit';
  category?: AdminCategoryWithCount;
  categories: AdminCategoryWithCount[];
  suggestedSortOrder: number;
  onClose: () => void;
  /** Returns an error message to show in the form, or null when saved. */
  onSubmit: (values: CategoryFormValues) => Promise<string | null>;
}

const fieldClassName = 'h-10 text-[16px] sm:text-sm';

/** Add or edit category form. Validation runs before `onSubmit` is called. */
export function CategoryFormModal({
  mode,
  category,
  categories,
  suggestedSortOrder,
  onClose,
  onSubmit,
}: CategoryFormModalProps) {
  const [values, setValues] = useState<CategoryFormValues>(() =>
    category ? categoryToFormValues(category) : createEmptyCategoryForm(suggestedSortOrder),
  );
  const [slugTouched, setSlugTouched] = useState(mode === 'edit');
  const [errors, setErrors] = useState<CategoryFormErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const clearError = (fields: (keyof CategoryFormValues)[]) => {
    setErrors((prev) => {
      if (!fields.some((field) => prev[field])) return prev;
      const next = { ...prev };
      for (const field of fields) delete next[field];
      return next;
    });
  };

  const updateField = <K extends keyof CategoryFormValues>(field: K, value: CategoryFormValues[K]) => {
    setValues((prev) => ({ ...prev, [field]: value }));
    clearError([field]);
  };

  const handleNameChange = (value: string) => {
    setValues((prev) => ({
      ...prev,
      name: value,
      slug: slugTouched ? prev.slug : slugifyCategoryName(value),
    }));
    clearError(slugTouched ? ['name'] : ['name', 'slug']);
  };

  const handleSlugChange = (value: string) => {
    setSlugTouched(true);
    updateField('slug', value);
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFormError(null);

    const nextErrors = validateCategoryForm(values, categories, category?.id);
    setErrors(nextErrors);

    const firstField = firstCategoryErrorField(nextErrors);
    if (firstField) {
      setFormError('Check the highlighted fields and try again.');
      if (firstField !== 'icon') document.getElementById(CATEGORY_FIELD_IDS[firstField])?.focus();
      return;
    }

    setSubmitting(true);
    const problem = await onSubmit(values);
    setSubmitting(false);
    if (problem) setFormError(problem);
  };

  const willArchiveWithProducts =
    Boolean(category) &&
    !category?.isArchived &&
    !values.isActive &&
    (category?.productCount ?? 0) > 0;

  return (
    <Modal
      open
      onClose={onClose}
      title={mode === 'create' ? 'Add category' : 'Edit category'}
      description={
        mode === 'create'
          ? 'Enter the category details. Fields marked with * are required.'
          : category?.name
      }
      size="lg"
      dismissible={!submitting}
      footer={
        <>
          <Button variant="outline" onClick={onClose} disabled={submitting}>
            Cancel
          </Button>
          <Button type="submit" form="category-form" loading={submitting}>
            {mode === 'create' ? 'Add category' : 'Save changes'}
          </Button>
        </>
      }
    >
      <form id="category-form" onSubmit={handleSubmit} noValidate className="space-y-4">
        {formError && (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-md border border-danger-500/30 bg-danger-50 p-3 text-sm text-danger-700"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{formError}</span>
          </div>
        )}

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Input
            id={CATEGORY_FIELD_IDS.name}
            name="name"
            label="Category name"
            required
            placeholder="For example: Baby care"
            value={values.name}
            onChange={(event) => handleNameChange(event.target.value)}
            error={errors.name}
            maxLength={60}
            containerClassName="sm:col-span-2"
            className={fieldClassName}
          />

          <Input
            id={CATEGORY_FIELD_IDS.slug}
            name="slug"
            label="Slug"
            required
            placeholder="For example: baby-care"
            value={values.slug}
            onChange={(event) => handleSlugChange(event.target.value)}
            error={errors.slug}
            hint={
              mode === 'edit'
                ? 'Used in the website link. Changing the slug changes the link.'
                : 'Used in the website link. Made from the name. Use lowercase letters, numbers and hyphens.'
            }
            maxLength={64}
            autoComplete="off"
            containerClassName="sm:col-span-2"
            className={fieldClassName}
          />

          <div className="flex flex-col gap-1.5 sm:col-span-2">
            <label htmlFor={CATEGORY_FIELD_IDS.description} className="text-sm font-medium text-ink">
              Description
            </label>
            <textarea
              id={CATEGORY_FIELD_IDS.description}
              name="description"
              rows={3}
              maxLength={300}
              value={values.description}
              onChange={(event) => updateField('description', event.target.value)}
              aria-invalid={errors.description ? true : undefined}
              aria-describedby={
                errors.description ? 'category-description-error' : 'category-description-hint'
              }
              placeholder="Short description shown on the category card."
              className={cn(
                'min-h-20 w-full rounded-md border bg-surface-raised px-3 py-2 text-[16px] text-ink placeholder:text-ink-muted sm:text-sm',
                'transition-colors duration-150 hover:border-border-strong',
                'focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20',
                errors.description
                  ? 'border-danger-500 focus:ring-danger-500/20'
                  : 'border-border',
              )}
            />
            {errors.description ? (
              <p id="category-description-error" role="alert" className="text-xs text-danger-600">
                {errors.description}
              </p>
            ) : (
              <p id="category-description-hint" className="text-xs text-ink-muted">
                Optional. Keep it short and neutral. Do not add medical advice.
              </p>
            )}
          </div>

          <div className="sm:col-span-2">
            <CategoryIconPicker
              value={values.icon}
              onChange={(icon) => updateField('icon', icon)}
              error={errors.icon}
            />
          </div>

          <Input
            id={CATEGORY_FIELD_IDS.sortOrder}
            name="sortOrder"
            label="Display order"
            type="number"
            inputMode="numeric"
            min={0}
            step={1}
            required
            placeholder="1"
            value={values.sortOrder}
            onChange={(event) => updateField('sortOrder', event.target.value)}
            error={errors.sortOrder}
            hint="Lower numbers show first. For example: 1 shows before 2."
            className={fieldClassName}
          />

          <Select
            id={CATEGORY_FIELD_IDS.isActive}
            name="isActive"
            label="Status"
            value={values.isActive ? 'active' : 'inactive'}
            onChange={(event) => updateField('isActive', event.target.value === 'active')}
            error={errors.isActive}
            options={[
              { value: 'active', label: 'Active — shown on the website' },
              { value: 'inactive', label: 'Inactive — archived' },
            ]}
            hint="Inactive categories leave the website. They are never deleted."
            className={fieldClassName}
          />

          {willArchiveWithProducts && category && (
            <div
              role="status"
              className="flex items-start gap-2.5 rounded-md border border-warning-500/30 bg-warning-50 p-3 text-sm text-warning-700 sm:col-span-2"
            >
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <p>
                <span className="font-semibold">
                  This category has {category.productCount}{' '}
                  {category.productCount === 1 ? 'product' : 'products'}.
                </span>{' '}
                When you set it to inactive, the category leaves the public website. The products
                stay in the admin area and keep this category.
              </p>
            </div>
          )}
        </div>
      </form>
    </Modal>
  );
}
