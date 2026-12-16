import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, ChevronRight, MessageCircle, PackageSearch, Phone } from 'lucide-react';
import { EmptyState, ErrorState, Skeleton, StockStatusBadge } from '@/components/ui';
import { ProductCard } from '@/components/products/ProductCard';
import { productDetailContent } from '@/config/content';
import { getTelLink, getWhatsAppLink } from '@/config/shop';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { FALLBACK_PRODUCT_IMAGE, fetchPublicProductBySlug, fetchRelatedProducts, formatPrice } from '@/lib/catalogue';
import type { Product } from '@/lib/catalogue';

type LoadState =
  | { status: 'loading' }
  | { status: 'error' }
  | { status: 'not-found' }
  | { status: 'ready'; product: Product };

const crumbLink =
  'inline-flex min-h-7 items-center rounded-sm px-0.5 transition-colors hover:text-brand-700';

export default function ProductDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const content = productDetailContent;
  const [state, setState] = useState<LoadState>({ status: 'loading' });
  const [attempt, setAttempt] = useState(0);
  const [related, setRelated] = useState<Product[]>([]);

  const product = state.status === 'ready' ? state.product : undefined;
  useDocumentTitle(product?.name ?? 'Product details');

  // Load the product for the current slug.
  useEffect(() => {
    if (!slug) {
      setState({ status: 'not-found' });
      return;
    }

    let active = true;
    setState({ status: 'loading' });

    fetchPublicProductBySlug(slug)
      .then((result) => {
        if (!active) return;
        setState(result ? { status: 'ready', product: result } : { status: 'not-found' });
      })
      .catch(() => {
        if (active) setState({ status: 'error' });
      });

    return () => {
      active = false;
    };
  }, [slug, attempt]);

  // Load related products in the same category. Errors hide the section.
  const productId = product?.id;
  const productCategorySlug = product?.categorySlug ?? null;
  useEffect(() => {
    setRelated([]);
    if (!productId || !productCategorySlug) return;

    let active = true;

    fetchRelatedProducts(productId, productCategorySlug)
      .then((items) => {
        if (active) setRelated(items);
      })
      .catch(() => {
        if (active) setRelated([]);
      });

    return () => {
      active = false;
    };
  }, [productId, productCategorySlug, attempt]);

  const retry = useCallback(() => setAttempt((value) => value + 1), []);

  const categoryName = product?.categoryName ?? null;
  const categoryPath = product?.categorySlug ? `/products?category=${product.categorySlug}` : null;
  const showPrice = Boolean(product && product.showPrice && product.price !== null);

  const channel = content.contactChannel;
  const contactHref = product
    ? channel === 'phone'
      ? getTelLink()
      : getWhatsAppLink(undefined, content.enquiryMessage(product.name, product.packSize))
    : '';
  const contactLabel = channel === 'phone' ? content.phoneActionLabel : content.whatsappActionLabel;
  const ContactIcon = channel === 'phone' ? Phone : MessageCircle;

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
      <nav aria-label="Breadcrumb">
        <ol className="flex flex-wrap items-center gap-1.5 text-sm text-ink-muted">
          <li>
            <Link to="/" className={crumbLink}>
              {content.breadcrumbHomeLabel}
            </Link>
          </li>
          <li aria-hidden="true">
            <ChevronRight className="h-4 w-4" />
          </li>
          <li>
            <Link to="/products" className={crumbLink}>
              {content.breadcrumbProductsLabel}
            </Link>
          </li>
          {product && categoryName && categoryPath && (
            <>
              <li aria-hidden="true">
                <ChevronRight className="h-4 w-4" />
              </li>
              <li>
                <Link to={categoryPath} className={crumbLink}>
                  {categoryName}
                </Link>
              </li>
            </>
          )}
          <li aria-hidden="true">
            <ChevronRight className="h-4 w-4" />
          </li>
          <li aria-current="page" className="max-w-full truncate font-medium text-ink sm:max-w-xs">
            {product ? product.name : 'Product details'}
          </li>
        </ol>
      </nav>

      <Link
        to="/products"
        className="mt-3 inline-flex min-h-10 items-center gap-1.5 rounded-sm text-sm font-medium text-ink-soft transition-colors hover:text-brand-700"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        {content.backToCatalogueLabel}
      </Link>

      <div className="mt-4">
        {state.status === 'loading' && (
          <div
            className="grid gap-8 rounded-lg border border-border bg-surface-raised p-5 shadow-card sm:p-6 md:grid-cols-2"
            aria-busy="true"
            aria-label="Loading product details"
          >
            <Skeleton className="aspect-square w-full rounded-lg" aria-hidden />
            <div>
              <Skeleton className="h-4 w-1/3" aria-hidden />
              <Skeleton className="mt-3 h-7 w-3/4" aria-hidden />
              <Skeleton className="mt-3 h-4 w-1/2" aria-hidden />
              <Skeleton className="mt-6 h-6 w-1/4" aria-hidden />
              <Skeleton className="mt-6 h-4 w-full" aria-hidden />
              <Skeleton className="mt-2 h-4 w-5/6" aria-hidden />
              <Skeleton className="mt-8 h-12 w-full rounded-md sm:w-56" aria-hidden />
            </div>
          </div>
        )}

        {state.status === 'error' && (
          <ErrorState
            title="Product is not available right now"
            description="We could not load this product. Please try again."
            onRetry={retry}
          />
        )}

        {state.status === 'not-found' && (
          <EmptyState
            icon={<PackageSearch className="h-6 w-6" aria-hidden="true" />}
            title="Product not found"
            description="This product is not in the public catalogue, or it may have been removed."
            action={
              <Link
                to="/products"
                className="inline-flex h-10 items-center justify-center rounded-md bg-brand-600 px-4 text-sm font-medium text-white shadow-soft transition-colors hover:bg-brand-700"
              >
                Browse all products
              </Link>
            }
          />
        )}

        {product && (
          <article className="grid gap-8 rounded-lg border border-border bg-surface-raised p-5 shadow-card sm:p-6 md:grid-cols-2">
            <div className="overflow-hidden self-start rounded-lg border border-border bg-white">
              <img
                src={product.image.src}
                alt={product.image.alt}
                width={447}
                height={447}
                onError={(event) => {
                  const image = event.currentTarget;
                  if (!image.dataset.fallback) {
                    image.dataset.fallback = 'true';
                    image.src = FALLBACK_PRODUCT_IMAGE;
                  }
                }}
                className="aspect-square w-full object-cover"
              />
            </div>

            <div className="flex flex-col">
              <p className="text-xs font-semibold uppercase tracking-wide text-ink-muted">
                {product.brand}
              </p>
              <h1 className="mt-2 text-2xl sm:text-3xl">{product.name}</h1>
              {product.genericName && (
                <p className="mt-2 text-sm text-ink-soft">
                  {content.genericNameLabel}: {product.genericName}
                </p>
              )}

              <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-2">
                <p className="text-2xl font-semibold text-ink">
                  {showPrice ? (
                    formatPrice(product.price as number)
                  ) : (
                    <span className="text-base font-medium text-ink-muted">
                      {content.priceOnRequestLabel}
                    </span>
                  )}
                </p>
                <StockStatusBadge status={product.stockStatus} />
              </div>
              <p className="mt-2 text-xs text-ink-muted">{content.availabilityNote}</p>

              <p className="mt-5 text-base text-ink-soft">
                {product.description || content.descriptionFallback}
              </p>

              <dl className="mt-6 grid gap-x-4 gap-y-3 border-t border-border pt-5 text-sm sm:grid-cols-[auto_1fr]">
                <dt className="font-medium text-ink-muted">{content.brandLabel}</dt>
                <dd className="text-ink sm:text-right">{product.brand}</dd>

                {product.genericName && (
                  <>
                    <dt className="font-medium text-ink-muted">{content.genericNameLabel}</dt>
                    <dd className="text-ink sm:text-right">{product.genericName}</dd>
                  </>
                )}

                <dt className="font-medium text-ink-muted">{content.packSizeLabel}</dt>
                <dd className="text-ink sm:text-right">{product.packSize}</dd>

                <dt className="font-medium text-ink-muted">{content.categoryLabel}</dt>
                <dd className="text-ink sm:text-right">
                  {categoryName && categoryPath ? (
                    <Link
                      to={categoryPath}
                      className="font-medium text-brand-700 underline-offset-2 hover:underline"
                    >
                      {categoryName}
                    </Link>
                  ) : (
                    'Not listed'
                  )}
                </dd>
              </dl>

              <div className="mt-6 rounded-lg border border-border bg-surface-muted p-4 sm:p-5">
                <h2 className="text-base font-semibold text-ink">{content.enquiryHeading}</h2>
                <p className="mt-1 text-sm text-ink-soft">{content.enquiryText}</p>
                <a
                  href={contactHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-4 inline-flex h-12 w-full items-center justify-center gap-2 rounded-md bg-brand-600 px-5 text-base font-medium text-white shadow-soft transition-colors hover:bg-brand-700 active:bg-brand-800 sm:w-auto"
                  aria-label={`${contactLabel}: ${product.name}`}
                >
                  <ContactIcon className="h-4 w-4" aria-hidden="true" />
                  {contactLabel}
                </a>
              </div>
            </div>
          </article>
        )}

        {product && related.length > 0 && (
          <section aria-labelledby="related-products-heading" className="mt-10">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
              <div className="max-w-2xl">
                <h2 id="related-products-heading" className="text-xl sm:text-2xl">
                  {content.relatedTitle}
                </h2>
                <p className="mt-1 text-sm text-ink-soft">{content.relatedDescription}</p>
              </div>
              {categoryPath && (
                <Link
                  to={categoryPath}
                  className="inline-flex h-10 shrink-0 items-center justify-center gap-1.5 self-start rounded-md border border-border-strong bg-surface-raised px-4 text-sm font-medium text-ink transition-colors duration-150 hover:border-brand-400 hover:bg-brand-50 hover:text-brand-800 sm:self-auto"
                >
                  {content.relatedViewAllLabel}
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              )}
            </div>

            <ul className="mt-5 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {related.map((item) => (
                <li key={item.id} className="h-full">
                  <ProductCard product={item} />
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>
    </div>
  );
}
