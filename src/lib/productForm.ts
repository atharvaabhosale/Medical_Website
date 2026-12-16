/**
 * Form model, validation and conversion helpers for the admin product form.
 * Pure functions: the modal and the page share these rules.
 */
import { z } from 'zod';
import { FALLBACK_PRODUCT_IMAGE } from '@/lib/services/publicProducts';
import type {
  AdminProduct,
  AdminProductInput,
  ProductStockStatus,
} from '@/lib/services/products';

export interface ProductFormValues {
  name: string;
  brand: string;
  genericName: string;
  sku: string;
  barcode: string;
  categoryId: string;
  packSize: string;
  price: string;
  description: string;
  lowStockThreshold: string;
  stockStatus: ProductStockStatus;
  /** Public visibility: true shows the product on the public website. */
  isPublic: boolean;
  /** Image preview URL (data URL or current image URL). Empty when no image. */
  imageUrl: string;
  imageAlt: string;
}

export type ProductFormErrors = Partial<Record<keyof ProductFormValues, string>>;

export type ProductFormField = keyof ProductFormValues;

export const STOCK_STATUS_OPTIONS: { value: ProductStockStatus; label: string }[] = [
  { value: 'in_stock', label: 'In stock' },
  { value: 'low_stock', label: 'Low stock' },
  { value: 'out_of_stock', label: 'Out of stock' },
  { value: 'discontinued', label: 'Discontinued' },
];

export const DEFAULT_LOW_STOCK_THRESHOLD = '5';

/** ID used on the form control for a field. Used to focus the first error. */
export const PRODUCT_FIELD_IDS: Record<ProductFormField, string> = {
  name: 'product-name',
  brand: 'product-brand',
  genericName: 'product-generic-name',
  sku: 'product-sku',
  barcode: 'product-barcode',
  categoryId: 'product-category',
  packSize: 'product-pack-size',
  price: 'product-price',
  description: 'product-description',
  lowStockThreshold: 'product-low-stock-threshold',
  stockStatus: 'product-stock-status',
  isPublic: 'product-public-visibility',
  imageUrl: 'product-image-input',
  imageAlt: 'product-image-alt',
};

export function createEmptyProductForm(): ProductFormValues {
  return {
    name: '',
    brand: '',
    genericName: '',
    sku: '',
    barcode: '',
    categoryId: '',
    packSize: '',
    price: '',
    description: '',
    lowStockThreshold: DEFAULT_LOW_STOCK_THRESHOLD,
    stockStatus: 'in_stock',
    isPublic: false,
    imageUrl: '',
    imageAlt: '',
  };
}

export function productToFormValues(product: AdminProduct): ProductFormValues {
  const usesFallback = product.image.src === FALLBACK_PRODUCT_IMAGE;
  return {
    name: product.name,
    brand: product.brand,
    genericName: product.genericName ?? '',
    sku: product.sku ?? '',
    barcode: product.barcode ?? '',
    categoryId: product.categoryId ?? '',
    packSize: product.packSize,
    price: product.price !== null ? String(product.price) : '',
    description: product.description,
    lowStockThreshold:
      product.lowStockThreshold !== null
        ? String(product.lowStockThreshold)
        : DEFAULT_LOW_STOCK_THRESHOLD,
    stockStatus: product.stockStatus,
    isPublic: product.isApproved,
    imageUrl: usesFallback ? '' : product.image.src,
    imageAlt: usesFallback ? '' : product.image.alt,
  };
}

const SKU_PATTERN = /^[A-Za-z0-9][A-Za-z0-9._/-]*$/;
const BARCODE_PATTERN = /^\d{8,14}$/;
const PRICE_PATTERN = /^\d+(\.\d{1,2})?$/;
const MAX_PRICE = 9_999_999.99;
const MAX_THRESHOLD = 100_000;

/** Zod schema for the product form. Shared by the modal and the page. */
export const productFormSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, 'Enter the product name.')
    .max(120, 'Use 120 characters or fewer.'),
  brand: z
    .string()
    .trim()
    .min(1, 'Enter the brand name.')
    .max(80, 'Use 80 characters or fewer.'),
  genericName: z.string().trim().max(120, 'Use 120 characters or fewer.'),
  sku: z
    .string()
    .trim()
    .refine((value) => !value || (value.length >= 2 && value.length <= 64), {
      error: 'SKU must have 2 to 64 characters.',
    })
    .refine((value) => !value || SKU_PATTERN.test(value), {
      error: 'Use letters, numbers, hyphens, dots or slashes only.',
    }),
  barcode: z
    .string()
    .trim()
    .refine((value) => !value || BARCODE_PATTERN.test(value), {
      error: 'Barcode must have 8 to 14 digits.',
    }),
  categoryId: z.string(),
  packSize: z
    .string()
    .trim()
    .min(1, 'Enter the pack size, for example "10 tablets".')
    .max(60, 'Use 60 characters or fewer.'),
  price: z
    .string()
    .trim()
    .refine((value) => {
      if (!value) return true;
      return PRICE_PATTERN.test(value) && Number(value) <= MAX_PRICE;
    }, { error: 'Enter a price of 0 or more. Use up to 2 decimal places.' }),
  description: z.string().trim().max(1000, 'Use 1000 characters or fewer.'),
  lowStockThreshold: z
    .string()
    .trim()
    .min(1, 'Enter the low-stock threshold.')
    .refine((value) => /^\d+$/.test(value) && Number(value) <= MAX_THRESHOLD, {
      error: 'Enter a whole number of 0 or more.',
    }),
  stockStatus: z.enum(['in_stock', 'low_stock', 'out_of_stock', 'discontinued'], {
    error: 'Choose a product status.',
  }),
  isPublic: z.boolean(),
  imageUrl: z.string(),
  imageAlt: z.string().trim().max(160, 'Use 160 characters or fewer.'),
});

/** Check the form values. Returns one clear message for each bad field. */
export function validateProductForm(values: ProductFormValues): ProductFormErrors {
  const result = productFormSchema.safeParse(values);
  if (result.success) return {};

  const errors: ProductFormErrors = {};
  for (const issue of result.error.issues) {
    const field = issue.path[0] as ProductFormField | undefined;
    if (field && !errors[field]) errors[field] = issue.message;
  }
  return errors;
}

/** Error returned by the save handler. Field errors are shown next to the field. */
export interface ProductFormSubmitError {
  message: string;
  fieldErrors?: ProductFormErrors;
}

/** First field with an error, in the same order as the form fields. */
export function firstErrorField(errors: ProductFormErrors): ProductFormField | null {
  const order: ProductFormField[] = [
    'name',
    'brand',
    'genericName',
    'sku',
    'barcode',
    'categoryId',
    'packSize',
    'price',
    'description',
    'lowStockThreshold',
    'stockStatus',
    'isPublic',
    'imageUrl',
    'imageAlt',
  ];
  return order.find((field) => Boolean(errors[field])) ?? null;
}

export interface ParsedProductForm {
  name: string;
  brand: string;
  genericName: string | null;
  sku: string | null;
  barcode: string | null;
  categoryId: string | null;
  packSize: string;
  price: number | null;
  description: string;
  lowStockThreshold: number;
  stockStatus: ProductStockStatus;
  isPublic: boolean;
  imageUrl: string | null;
  imageAlt: string | null;
}

/** Convert checked form values to clean values for saving. */
export function parseProductForm(values: ProductFormValues): ParsedProductForm {
  const price = values.price.trim();
  return {
    name: values.name.trim(),
    brand: values.brand.trim(),
    genericName: values.genericName.trim() || null,
    sku: values.sku.trim() || null,
    barcode: values.barcode.trim() || null,
    categoryId: values.categoryId || null,
    packSize: values.packSize.trim(),
    price: price ? Number(price) : null,
    description: values.description.trim(),
    lowStockThreshold: Number(values.lowStockThreshold.trim()),
    stockStatus: values.stockStatus,
    isPublic: values.isPublic,
    imageUrl: values.imageUrl.trim() || null,
    imageAlt: values.imageAlt.trim() || null,
  };
}

/** Convert checked form values to input for the product service. */
export function toProductServiceInput(parsed: ParsedProductForm): AdminProductInput {
  return {
    sku: parsed.sku,
    name: parsed.name,
    brand: parsed.brand,
    genericName: parsed.genericName,
    barcode: parsed.barcode,
    packSize: parsed.packSize,
    categoryId: parsed.categoryId,
    description: parsed.description,
    price: parsed.price,
    showPrice: parsed.price !== null,
    stockStatus: parsed.stockStatus,
    isApproved: parsed.isPublic,
    lowStockThreshold: parsed.lowStockThreshold,
    imageUrl: parsed.imageUrl,
    imageAlt: parsed.imageAlt,
  };
}

function slugify(value: string): string {
  return value
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);
}

/** Build an admin product record from the form values for the preview list. */
export function buildAdminProduct(
  parsed: ParsedProductForm,
  categoryName: string | null,
  existing: AdminProduct | null,
): AdminProduct {
  const now = new Date().toISOString();
  return {
    id: existing?.id ?? `fx-local-${Date.now()}`,
    slug: existing?.slug ?? (slugify(parsed.name) || 'product'),
    name: parsed.name,
    brand: parsed.brand,
    genericName: parsed.genericName,
    sku: parsed.sku,
    barcode: parsed.barcode,
    lowStockThreshold: parsed.lowStockThreshold,
    packSize: parsed.packSize,
    categoryId: parsed.categoryId,
    categorySlug: existing?.categorySlug ?? null,
    categoryName,
    description: parsed.description,
    price: parsed.price,
    showPrice: parsed.price !== null,
    stockStatus: parsed.stockStatus,
    isFeatured: existing?.isFeatured ?? false,
    image: {
      src: parsed.imageUrl || FALLBACK_PRODUCT_IMAGE,
      alt: parsed.imageAlt || `${parsed.name} pack.`,
    },
    createdAt: existing?.createdAt ?? now,
    updatedAt: now,
    costPrice: existing?.costPrice ?? null,
    isApproved: parsed.isPublic,
    isArchived: existing?.isArchived ?? false,
    archivedAt: existing?.archivedAt ?? null,
  };
}
