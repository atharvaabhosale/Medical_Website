import { Link } from 'react-router-dom';
import { Archive, Pencil } from 'lucide-react';
import { Button, Skeleton, StatusBadge } from '@/components/ui';
import { categoryIconComponents, resolveCategoryIcon } from '@/config/categories';
import { cn } from '@/lib/cn';
import { formatNumber } from '@/lib/format';
import type { AdminCategoryWithCount } from '@/lib/services/categories';

export interface CategoriesTableProps {
  categories: AdminCategoryWithCount[];
  onEdit: (category: AdminCategoryWithCount) => void;
  onArchive: (category: AdminCategoryWithCount) => void;
}

/** Admin category table. Horizontal scroll on small screens. */
export function CategoriesTable({ categories, onEdit, onArchive }: CategoriesTableProps) {
  return (
    <div className="table-wrap">
      <table className="table-base min-w-[760px] [&_td]:px-3 [&_th]:px-3">
        <caption className="sr-only">Category list</caption>
        <thead>
          <tr>
            <th scope="col">Category</th>
            <th scope="col">Slug</th>
            <th scope="col">Products</th>
            <th scope="col">Display order</th>
            <th scope="col">Status</th>
            <th scope="col" className="text-right">
              Actions
            </th>
          </tr>
        </thead>
        <tbody>
          {categories.map((category) => {
            const Icon = categoryIconComponents[resolveCategoryIcon(category.icon)];
            const productLabel = `${formatNumber(category.productCount)} ${
              category.productCount === 1 ? 'product' : 'products'
            }`;
            return (
              <tr key={category.id}>
                <td>
                  <div className="flex items-center gap-3">
                    <span
                      aria-hidden="true"
                      className={cn(
                        'flex h-9 w-9 shrink-0 items-center justify-center rounded-md',
                        category.isArchived
                          ? 'bg-surface-muted text-ink-muted'
                          : 'bg-brand-50 text-brand-700',
                      )}
                    >
                      <Icon className="h-4 w-4" />
                    </span>
                    <div className="min-w-0">
                      <p
                        className="max-w-[240px] truncate text-sm font-medium text-ink"
                        title={category.name}
                      >
                        {category.name}
                      </p>
                      {category.description && (
                        <p
                          className="max-w-[240px] truncate text-xs text-ink-muted"
                          title={category.description}
                        >
                          {category.description}
                        </p>
                      )}
                    </div>
                  </div>
                </td>
                <td>
                  <span className="text-sm">{category.slug}</span>
                </td>
                <td>
                  <Link
                    to={`/admin/products?category=${encodeURIComponent(category.id)}`}
                    className="rounded-sm text-sm font-medium text-brand-700 underline-offset-2 hover:text-brand-800 hover:underline"
                    aria-label={`View ${productLabel} in ${category.name}`}
                  >
                    {productLabel}
                  </Link>
                </td>
                <td>{category.sortOrder}</td>
                <td>
                  {category.isArchived ? (
                    <StatusBadge tone="neutral">Inactive</StatusBadge>
                  ) : (
                    <StatusBadge tone="success" dot>
                      Active
                    </StatusBadge>
                  )}
                </td>
                <td>
                  <div className="flex justify-end gap-1">
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8"
                      title={`Edit ${category.name}`}
                      aria-label={`Edit ${category.name}`}
                      onClick={() => onEdit(category)}
                    >
                      <Pencil className="h-4 w-4" aria-hidden="true" />
                    </Button>
                    {!category.isArchived && (
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8 text-danger-600 hover:bg-danger-50 hover:text-danger-700"
                        title={`Archive ${category.name}`}
                        aria-label={`Archive ${category.name}`}
                        onClick={() => onArchive(category)}
                      >
                        <Archive className="h-4 w-4" aria-hidden="true" />
                      </Button>
                    )}
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

export function CategoriesTableSkeleton() {
  return (
    <div role="status" aria-label="Loading categories" aria-busy="true" className="table-wrap p-4">
      <div className="space-y-3">
        {Array.from({ length: 5 }, (_, index) => (
          <div key={index} className="flex items-center gap-4">
            <Skeleton className="h-9 w-9 shrink-0 rounded-md" aria-hidden />
            <Skeleton className="h-4 flex-1" aria-hidden />
            <Skeleton className="hidden h-4 w-24 sm:block" aria-hidden />
            <Skeleton className="hidden h-4 w-20 md:block" aria-hidden />
          </div>
        ))}
      </div>
    </div>
  );
}
