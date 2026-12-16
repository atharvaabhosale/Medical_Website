import { Search, ShieldCheck, ClipboardList } from 'lucide-react';
import { HeroSection } from '@/components/home/HeroSection';
import { CategorySection } from '@/components/home/CategorySection';
import { FeaturedProductsSection } from '@/components/home/FeaturedProductsSection';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';

const highlights = [
  {
    icon: Search,
    title: 'Find products fast',
    text: 'Search the catalogue by name, category or brand.',
  },
  {
    icon: ShieldCheck,
    title: 'Clear stock status',
    text: 'See at a glance what is in stock, low or out of stock.',
  },
  {
    icon: ClipboardList,
    title: 'Helpful detail',
    text: 'Read the description, pack size and price before you visit.',
  },
];

export default function HomePage() {
  useDocumentTitle();

  return (
    <div>
      <HeroSection />

      <CategorySection />

      <FeaturedProductsSection />

      <section className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16">
        <div className="grid gap-4 md:grid-cols-3">
          {highlights.map(({ icon: Icon, title, text }) => (
            <div key={title} className="rounded-lg border border-border bg-surface-raised p-5 shadow-soft">
              <span className="mb-3 inline-flex h-10 w-10 items-center justify-center rounded-md bg-brand-50 text-brand-700">
                <Icon className="h-5 w-5" aria-hidden="true" />
              </span>
              <h2 className="text-base font-semibold text-ink">{title}</h2>
              <p className="mt-1 text-sm text-ink-soft">{text}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
