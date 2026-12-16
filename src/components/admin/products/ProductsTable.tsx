import { Archive, Pencil, RotateCcw } from 'lucide-react';
import { Button, Skeleton, StatusBadge, StockStatusBadge } from '@/components/ui';
import { formatPrice } from '@/lib/catalogue';
import type { AdminProduct } from '@/lib/services/products';

export interface ProductsTableProps {
  products: AdminProduct[];
  onEdit: (product: AdminProduct) => void;
  onArchive: (product: AdminProduct) => void;
  onRestore: (product: AdminProduct) => void;
}

/** Admin product table. Horizontal scroll on small screens. */
export function ProductsTable({ products, onEdit, onArchive, onRestore }: ProductsTableProps) {
  return (
    <div className="table-wrap">
      <table className="table-base min-w-[840px] [&_td]:px-3 [&_th]:px-3">
        <caption className="sr-only">Product list</caption>
        <thead>
          <tr>
            <th scope="col">Product</th>
            <th scope="col">SKU / Barcode</th>
            <th scope="col">Category</th>
            <th scope="col">Pack size</th>
            <th scope="col">Price</th>
            <th scope="col">Stock</th>
            <th scope="col">Visibility</th>
            <th scope="col" className="text-right">
              Actions
            </th>
          </tr>
        </thead>
        <tbody>
          {products.map((product) => (
            <tr key={product.id}>
              <td>
                <div className="flex items-center gap-3">
                  <img
                    src={product.image.src}
                    alt=""
                    width={40}
                    height={40}
                    className="h-10 w-10 shrink-0 rounded-md border border-border bg-white object-cover"
                  />
                  <div className="min-w-0">
                    <p
                      className="max-w-[200px] truncate text-sm font-medium text-ink"
                      title={product.name}
                    >
                      {product.name}
                    </p>
                    <p
                      className="max-w-[200px] truncate text-xs text-ink-muted"
                      title={product.genericName ? `${product.brand} · ${product.genericName}` : product.brand}
                    >
                      {product.brand}
                      {product.genericName ? ` · ${product.genericName}` : ''}
                    </p>
                  </div>
                </div>
              </td>
              <td>
                <span className="block text-sm">{product.sku ?? '—'}</span>
                {product.barcode && (
                  <span className="block text-xs text-ink-muted">{product.barcode}</span>
                )}
              </td>
              <td>{product.categoryName ?? '—'}</td>
              <td>{product.packSize}</td>
              <td className="whitespace-nowrap">
                {product.price !== null ? formatPrice(product.price) : '—'}
              </td>
              <td>
                <StockStatusBadge status={product.stockStatus} />
              </td>
              <td>
                {product.isArchived ? (
                  <StatusBadge tone="neutral">Archived</StatusBadge>
                ) : product.isApproved ? (
                  <StatusBadge tone="success" dot>
                    Public
                  </StatusBadge>
                ) : (
                  <StatusBadge tone="neutral" dot>
                    Hidden
                  </StatusBadge>
                )}
              </td>
              <td>
                <div className="flex justify-end gap-1">
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8"
                    title={`Edit ${product.name}`}
                    aria-label={`Edit ${product.name}`}
                    onClick={() => onEdit(product)}
                  >
                    <Pencil className="h-4 w-4" aria-hidden="true" />
                  </Button>
                  {product.isArchived ? (
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8 text-brand-700 hover:bg-brand-50 hover:text-brand-800"
                      title={`Restore ${product.name}`}
                      aria-label={`Restore ${product.name}`}
                      onClick={() => onRestore(product)}
                    >
                      <RotateCcw className="h-4 w-4" aria-hidden="true" />
                    </Button>
                  ) : (
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8 text-danger-600 hover:bg-danger-50 hover:text-danger-700"
                      title={`Archive ${product.name}`}
                      aria-label={`Archive ${product.name}`}
                      onClick={() => onArchive(product)}
                    >
                      <Archive className="h-4 w-4" aria-hidden="true" />
                    </Button>
                  )}
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function ProductsTableSkeleton() {
  return (
    <div
      role="status"
      aria-label="Loading products"
      aria-busy="true"
      className="table-wrap p-4"
    >
      <div className="space-y-3">
        {Array.from({ length: 6 }, (_, index) => (
          <div key={index} className="flex items-center gap-4">
            <Skeleton className="h-10 w-10 shrink-0 rounded-md" aria-hidden />
            <Skeleton className="h-4 flex-1" aria-hidden />
            <Skeleton className="hidden h-4 w-24 sm:block" aria-hidden />
            <Skeleton className="hidden h-4 w-20 md:block" aria-hidden />
          </div>
        ))}
      </div>
    </div>
  );
}
