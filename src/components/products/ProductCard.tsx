import { Link } from 'react-router-dom';
import { ArrowRight, MessageCircle } from 'lucide-react';
import { StockStatusBadge } from '@/components/ui';
import { FALLBACK_PRODUCT_IMAGE, formatPrice, getProductPath } from '@/lib/catalogue';
import type { Product } from '@/lib/catalogue';
import { featuredProductsContent } from '@/config/content';
import { getWhatsAppLink } from '@/config/shop';

export interface ProductCardProps {
  product: Product;
  viewDetailsLabel?: string;
  enquiryLabel?: string;
}

const actionBase =
  'inline-flex h-10 flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-md px-3 text-sm font-medium transition-colors duration-150';

/** Reusable product card for catalogue and featured product grids. */
export function ProductCard({
  product,
  viewDetailsLabel = featuredProductsContent.viewDetailsLabel,
  enquiryLabel = featuredProductsContent.enquiryLabel,
}: ProductCardProps) {
  const showPrice = product.showPrice && product.price !== null;
  const enquiryLink = getWhatsAppLink(
    undefined,
    featuredProductsContent.enquiryMessage(product.name, product.packSize),
  );

  return (
    <article className="flex h-full flex-col overflow-hidden rounded-lg border border-border bg-surface-raised shadow-soft transition-[border-color,box-shadow] duration-200 hover:border-brand-300 hover:shadow-card">
      <Link
        to={getProductPath(product.slug)}
        className="group block overflow-hidden border-b border-border bg-white"
        aria-label={`${product.name} – ${viewDetailsLabel}`}
      >
        <img
          src={product.image.src}
          alt={product.image.alt}
          width={447}
          height={447}
          loading="lazy"
          decoding="async"
          onError={(event) => {
            const image = event.currentTarget;
            if (!image.dataset.fallback) {
              image.dataset.fallback = 'true';
              image.src = FALLBACK_PRODUCT_IMAGE;
            }
          }}
          className="aspect-square w-full object-cover transition-transform duration-200 group-hover:scale-[1.02]"
        />
      </Link>

      <div className="flex flex-1 flex-col p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-xs font-semibold uppercase tracking-wide text-ink-muted">{product.brand}</p>
          <StockStatusBadge status={product.stockStatus} />
        </div>

        <h3 className="mt-2 text-base font-semibold leading-snug text-ink">
          <Link to={getProductPath(product.slug)} className="hover:text-brand-800 hover:underline">
            {product.name}
          </Link>
        </h3>
        <p className="mt-1 text-sm text-ink-soft">Pack size: {product.packSize}</p>

        <p className="mt-3 text-lg font-semibold text-ink">
          {showPrice ? (
            formatPrice(product.price as number)
          ) : (
            <span className="text-sm font-medium text-ink-muted">
              {featuredProductsContent.priceOnRequestLabel}
            </span>
          )}
        </p>

        <div className="mt-auto flex gap-2 pt-4">
          <Link
            to={getProductPath(product.slug)}
            className={`${actionBase} bg-brand-600 text-white shadow-soft hover:bg-brand-700 active:bg-brand-800`}
          >
            {viewDetailsLabel}
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
          <a
            href={enquiryLink}
            target="_blank"
            rel="noopener noreferrer"
            className={`${actionBase} border border-border-strong bg-surface-raised text-ink hover:border-brand-400 hover:bg-brand-50 hover:text-brand-800 active:bg-brand-100`}
            aria-label={`${enquiryLabel}: ${product.name} on WhatsApp`}
          >
            <MessageCircle className="h-4 w-4 text-brand-600" aria-hidden="true" />
            {enquiryLabel}
          </a>
        </div>
      </div>
    </article>
  );
}
