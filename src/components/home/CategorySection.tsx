import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { ErrorState, Skeleton } from '@/components/ui';
import { categorySectionContent } from '@/config/content';
import {
  categoryIconComponents,
  getCategoryPath,
  resolveCategoryIcon,
} from '@/config/categories';
import { useAsyncData } from '@/hooks/useAsyncData';
import { listPublicCategories } from '@/lib/services/categories';

/** Homepage product categories loaded from the database: a responsive grid of linked category cards. */
export function CategorySection() {
  const content = categorySectionContent;
  const { state, reload } = useAsyncData(() => listPublicCategories(), []);

  // No active categories: hide the section.
  if (state.status === 'success' && state.data.length === 0) return null;

  return (
    <section aria-labelledby="categories-heading" className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16">
      <div className="max-w-2xl">
        <p className="text-xs font-semibold uppercase tracking-wider text-brand-700">{content.eyebrow}</p>
        <h2 id="categories-heading" className="mt-2 text-2xl sm:text-3xl">
          {content.title}
        </h2>
        <p className="mt-2 text-base text-ink-soft">{content.description}</p>
      </div>

      {state.status === 'loading' && (
        <div aria-busy="true" aria-label="Loading categories" className="mt-7">
          <p className="sr-only" role="status">
            Loading categories…
          </p>
          <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[0, 1, 2, 3].map((item) => (
              <li key={item}>
                <Skeleton className="h-36 w-full rounded-lg" aria-hidden />
                <Skeleton className="mt-3 h-4 w-1/2" aria-hidden />
              </li>
            ))}
          </ul>
        </div>
      )}

      {state.status === 'error' && (
        <ErrorState
          className="mt-7"
          title="Categories are not available right now"
          description="We could not load the product categories. Please try again."
          onRetry={reload}
        />
      )}

      {state.status === 'success' && (
        <ul className="mt-7 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {state.data.map((category) => {
            const Icon = categoryIconComponents[resolveCategoryIcon(category.icon)];
            return (
              <li key={category.id} className="h-full">
                <Link
                  to={getCategoryPath(category.slug)}
                  className="group flex h-full min-h-[11.5rem] flex-col rounded-lg border border-border bg-surface-raised p-5 shadow-soft transition-[border-color,box-shadow,transform] duration-200 hover:border-brand-400 hover:shadow-card active:border-brand-500 active:bg-brand-50/40 lg:hover:-translate-y-0.5"
                >
                  <span className="inline-flex h-11 w-11 items-center justify-center rounded-md bg-brand-50 text-brand-700 transition-colors duration-200 group-hover:bg-brand-100">
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </span>

                  <h3 className="mt-4 text-base font-semibold text-ink group-hover:text-brand-800">
                    {category.name}
                  </h3>
                  <p className="mt-1.5 text-sm text-ink-soft">{category.description}</p>

                  <span className="mt-auto inline-flex items-center gap-1.5 pt-4 text-sm font-medium text-brand-700">
                    {content.cardCta}
                    <ArrowRight
                      className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5"
                      aria-hidden="true"
                    />
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
