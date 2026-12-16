import { RoutePlaceholder } from '@/pages/RoutePlaceholder';

export default function ReportsPage() {
  return (
    <RoutePlaceholder
      title="Reports"
      eyebrow="Admin"
      description="See stock levels, low-stock products and expiring batches in one place."
    >
      <p className="text-sm text-ink-soft">Reports come in a later step.</p>
    </RoutePlaceholder>
  );
}
