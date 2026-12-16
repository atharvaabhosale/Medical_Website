import { useState } from 'react';
import type { FormEvent } from 'react';
import { AlertCircle } from 'lucide-react';
import { Button, Input, Modal, Select } from '@/components/ui';
import { cn } from '@/lib/cn';
import {
  PRODUCT_FIELD_IDS,
  STOCK_STATUS_OPTIONS,
  createEmptyProductForm,
  firstErrorField,
  productToFormValues,
  validateProductForm,
  type ProductFormErrors,
  type ProductFormSubmitError,
  type ProductFormValues,
} from '@/lib/productForm';
import type { AdminCategoryOption, AdminProduct } from '@/lib/services/products';
import { ProductImageUpload, type ProductImageValue } from './ProductImageUpload';

export interface ProductFormModalProps {
  mode: 'create' | 'edit';
  product?: AdminProduct;
  categories: AdminCategoryOption[];
  onClose: () => void;
  /** Returns an error to show in the form, or null when saved. */
  onSubmit: (values: ProductFormValues) => Promise<ProductFormSubmitError | null>;
}

/** Add or edit product form. Validation runs before `onSubmit` is called. */
export function ProductFormModal({
  mode,
  product,
  categories,
  onClose,
  onSubmit,
}: ProductFormModalProps) {
  const [values, setValues] = useState<ProductFormValues>(() =>
    product ? productToFormValues(product) : createEmptyProductForm(),
  );
  const [image, setImage] = useState<ProductImageValue | null>(() =>
    values.imageUrl ? { src: values.imageUrl, fileName: product ? 'Current image' : '' } : null,
  );
  const [errors, setErrors] = useState<ProductFormErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const updateField = <K extends keyof ProductFormValues>(field: K, value: ProductFormValues[K]) => {
    setValues((prev) => ({ ...prev, [field]: value }));
    setErrors((prev) => {
      if (!prev[field]) return prev;
      const next = { ...prev };
      delete next[field];
      return next;
    });
  };

  const handleImageChange = (next: ProductImageValue | null) => {
    setImage(next);
    updateField('imageUrl', next?.src ?? '');
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFormError(null);

    const nextErrors = validateProductForm(values);
    setErrors(nextErrors);

    const firstField = firstErrorField(nextErrors);
    if (firstField) {
      setFormError('Check the highlighted fields and try again.');
      const id = PRODUCT_FIELD_IDS[firstField];
      if (id !== PRODUCT_FIELD_IDS.imageUrl) document.getElementById(id)?.focus();
      return;
    }

    setSubmitting(true);
    const problem = await onSubmit(values);
    setSubmitting(false);
    if (!problem) return;

    setFormError(problem.message);
    if (problem.fieldErrors) {
      setErrors(problem.fieldErrors);
      const firstProblemField = firstErrorField(problem.fieldErrors);
      if (firstProblemField && PRODUCT_FIELD_IDS[firstProblemField] !== PRODUCT_FIELD_IDS.imageUrl) {
        document.getElementById(PRODUCT_FIELD_IDS[firstProblemField])?.focus();
      }
    }
  };

  const categoryOptions = [
    { value: '', label: 'No category' },
    ...categories.map((category) => ({ value: category.id, label: category.name })),
  ];

  const fieldClassName = 'h-10 text-[16px] sm:text-sm';

  return (
    <Modal
      open
      onClose={onClose}
      title={mode === 'create' ? 'Add product' : 'Edit product'}
      description={
        mode === 'create'
          ? 'Enter the product details. Fields marked with * are required.'
          : product?.name
      }
      size="lg"
      dismissible={!submitting}
      footer={
        <>
          <Button variant="outline" onClick={onClose} disabled={submitting}>
            Cancel
          </Button>
          <Button type="submit" form="product-form" loading={submitting}>
            {mode === 'create' ? 'Add product' : 'Save changes'}
          </Button>
        </>
      }
    >
      <form id="product-form" onSubmit={handleSubmit} noValidate className="space-y-5">
        {formError && (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-md border border-danger-500/30 bg-danger-50 p-3 text-sm text-danger-700"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{formError}</span>
          </div>
        )}

        <ProductImageUpload value={image} onChange={handleImageChange} />

        <Input
          id={PRODUCT_FIELD_IDS.imageAlt}
          name="imageAlt"
          label="Image description (alt text)"
          placeholder="For example: Paracetamol tablets pack."
          value={values.imageAlt}
          onChange={(event) => updateField('imageAlt', event.target.value)}
          error={errors.imageAlt}
          hint="Describe the image in a few words. Used by screen readers."
          maxLength={160}
          className={fieldClassName}
        />

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Input
            id={PRODUCT_FIELD_IDS.name}
            name="name"
            label="Name"
            required
            placeholder="For example: Paracetamol 650 mg Tablets"
            value={values.name}
            onChange={(event) => updateField('name', event.target.value)}
            error={errors.name}
            maxLength={120}
            containerClassName="sm:col-span-2"
            className={fieldClassName}
          />

          <Input
            id={PRODUCT_FIELD_IDS.brand}
            name="brand"
            label="Brand"
            required
            placeholder="For example: Medirel"
            value={values.brand}
            onChange={(event) => updateField('brand', event.target.value)}
            error={errors.brand}
            maxLength={80}
            className={fieldClassName}
          />

          <Input
            id={PRODUCT_FIELD_IDS.genericName}
            name="genericName"
            label="Generic name"
            placeholder="For example: Paracetamol"
            value={values.genericName}
            onChange={(event) => updateField('genericName', event.target.value)}
            error={errors.genericName}
            hint="Optional. The common name of the product."
            maxLength={120}
            className={fieldClassName}
          />

          <Input
            id={PRODUCT_FIELD_IDS.sku}
            name="sku"
            label="SKU"
            placeholder="For example: MED-PCM-650-15"
            value={values.sku}
            onChange={(event) => updateField('sku', event.target.value)}
            error={errors.sku}
            hint="Optional. Your stock keeping code for this product."
            maxLength={64}
            autoComplete="off"
            className={fieldClassName}
          />

          <Input
            id={PRODUCT_FIELD_IDS.barcode}
            name="barcode"
            label="Barcode"
            inputMode="numeric"
            placeholder="For example: 8901234567890"
            value={values.barcode}
            onChange={(event) => updateField('barcode', event.target.value)}
            error={errors.barcode}
            hint="Optional. 8 to 14 digits."
            maxLength={14}
            autoComplete="off"
            className={fieldClassName}
          />

          <Select
            id={PRODUCT_FIELD_IDS.categoryId}
            name="categoryId"
            label="Category"
            value={values.categoryId}
            onChange={(event) => updateField('categoryId', event.target.value)}
            error={errors.categoryId}
            options={categoryOptions}
            className={fieldClassName}
          />

          <Input
            id={PRODUCT_FIELD_IDS.packSize}
            name="packSize"
            label="Pack size"
            required
            placeholder="For example: 15 tablets"
            value={values.packSize}
            onChange={(event) => updateField('packSize', event.target.value)}
            error={errors.packSize}
            maxLength={60}
            className={fieldClassName}
          />

          <Input
            id={PRODUCT_FIELD_IDS.price}
            name="price"
            label="Price (₹)"
            type="number"
            inputMode="decimal"
            min={0}
            step="0.01"
            placeholder="0.00"
            value={values.price}
            onChange={(event) => updateField('price', event.target.value)}
            error={errors.price}
            hint="Optional. Leave empty to show price on request."
            className={fieldClassName}
          />

          <Input
            id={PRODUCT_FIELD_IDS.lowStockThreshold}
            name="lowStockThreshold"
            label="Low-stock threshold"
            type="number"
            inputMode="numeric"
            min={0}
            step={1}
            required
            placeholder="5"
            value={values.lowStockThreshold}
            onChange={(event) => updateField('lowStockThreshold', event.target.value)}
            error={errors.lowStockThreshold}
            hint="Show a low-stock warning at or below this many units."
            className={fieldClassName}
          />

          <Select
            id={PRODUCT_FIELD_IDS.stockStatus}
            name="stockStatus"
            label="Product status"
            value={values.stockStatus}
            onChange={(event) =>
              updateField('stockStatus', event.target.value as ProductFormValues['stockStatus'])
            }
            error={errors.stockStatus}
            options={STOCK_STATUS_OPTIONS}
            hint="Indicative availability shown on the website."
            className={fieldClassName}
          />

          <div className="flex flex-col gap-1.5 sm:col-span-2">
            <span className="text-sm font-medium text-ink">Public visibility</span>
            <label
              htmlFor={PRODUCT_FIELD_IDS.isPublic}
              className="flex cursor-pointer items-start gap-3 rounded-md border border-border bg-surface px-3 py-3 transition-colors hover:border-border-strong"
            >
              <input
                id={PRODUCT_FIELD_IDS.isPublic}
                name="isPublic"
                type="checkbox"
                checked={values.isPublic}
                onChange={(event) => updateField('isPublic', event.target.checked)}
                className="mt-0.5 h-4 w-4 shrink-0 rounded border-border-strong accent-brand-600"
              />
              <span className="min-w-0">
                <span className="block text-sm font-medium text-ink">Show on the public website</span>
                <span className="mt-0.5 block text-xs text-ink-muted">
                  When off, the product stays in the admin area only.
                </span>
              </span>
            </label>
          </div>

          <div className="flex flex-col gap-1.5 sm:col-span-2">
            <label htmlFor={PRODUCT_FIELD_IDS.description} className="text-sm font-medium text-ink">
              Description
            </label>
            <textarea
              id={PRODUCT_FIELD_IDS.description}
              name="description"
              rows={4}
              maxLength={1000}
              value={values.description}
              onChange={(event) => updateField('description', event.target.value)}
              aria-invalid={errors.description ? true : undefined}
              aria-describedby={
                errors.description ? 'product-description-error' : 'product-description-hint'
              }
              placeholder="Short description shown on the product page."
              className={cn(
                'min-h-24 w-full rounded-md border bg-surface-raised px-3 py-2 text-[16px] text-ink placeholder:text-ink-muted sm:text-sm',
                'transition-colors duration-150 hover:border-border-strong',
                'focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20',
                errors.description
                  ? 'border-danger-500 focus:ring-danger-500/20'
                  : 'border-border',
              )}
            />
            {errors.description ? (
              <p id="product-description-error" role="alert" className="text-xs text-danger-600">
                {errors.description}
              </p>
            ) : (
              <p id="product-description-hint" className="text-xs text-ink-muted">
                Optional. Keep it short and neutral. Do not add medical advice.
              </p>
            )}
          </div>
        </div>
      </form>
    </Modal>
  );
}
