import { useParams } from 'react-router-dom';
import { RoutePlaceholder } from '@/pages/RoutePlaceholder';
import { useAsyncData } from '@/hooks/useAsyncData';
import { getPublicCategoryBySlug } from '@/lib/services/categories';

export default function CategoryPage() {
  const { slug } = useParams<{ slug: string }>();
  const { state } = useAsyncData(() => getPublicCategoryBySlug(slug ?? ''), [slug]);
  const category = state.status === 'success' ? state.data : null;

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
      <RoutePlaceholder
        title={category?.name ?? 'Category'}
        eyebrow="Catalogue"
        description={category?.description ?? 'Products in this category.'}
        backTo={{ to: '/products', label: 'Back to all products' }}
      >
        <p className="text-sm text-ink-soft">
          Category slug: <code className="rounded bg-surface-muted px-1.5 py-0.5 text-ink">{slug}</code>
        </p>
        <p className="mt-2 text-sm text-ink-soft">
          Category products will load from Supabase in a later step.
        </p>
      </RoutePlaceholder>
    </div>
  );
}
