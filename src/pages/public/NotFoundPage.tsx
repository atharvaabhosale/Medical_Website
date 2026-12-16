import { Link, useLocation } from 'react-router-dom';
import { Home, PackageSearch } from 'lucide-react';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';

export default function NotFoundPage() {
  useDocumentTitle('Page not found');
  const location = useLocation();

  return (
    <section className="mx-auto flex max-w-2xl flex-col items-center px-4 py-20 text-center sm:px-6">
      <span className="mb-5 inline-flex h-14 w-14 items-center justify-center rounded-full bg-brand-50 text-brand-700">
        <PackageSearch className="h-7 w-7" aria-hidden="true" />
      </span>
      <p className="text-sm font-semibold uppercase tracking-wider text-brand-700">Error 404</p>
      <h1 className="mt-2 text-2xl font-semibold tracking-tight text-ink sm:text-3xl">Page not found</h1>
      <p className="mt-3 max-w-md break-words text-sm text-ink-soft">
        We could not find <code className="rounded bg-surface-muted px-1.5 py-0.5 text-ink">{location.pathname}</code>.
        Check the address, or start again from the home page.
      </p>
      <div className="mt-7 flex w-full flex-col justify-center gap-3 sm:w-auto sm:flex-row">
        <Link
          to="/"
          className="inline-flex h-10 items-center justify-center gap-2 rounded-md bg-brand-600 px-4 text-sm font-medium text-white shadow-soft transition-colors hover:bg-brand-700 active:bg-brand-800"
        >
          <Home className="h-4 w-4" aria-hidden="true" />
          Go to home
        </Link>
        <Link
          to="/products"
          className="inline-flex h-10 items-center justify-center rounded-md border border-border-strong bg-surface-raised px-4 text-sm font-medium text-ink transition-colors hover:bg-surface-muted active:bg-surface"
        >
          Browse products
        </Link>
      </div>
    </section>
  );
}
