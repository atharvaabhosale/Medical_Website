import { RoutePlaceholder } from '@/pages/RoutePlaceholder';

export default function BatchesPage() {
  return (
    <RoutePlaceholder
      title="Batches"
      eyebrow="Admin"
      description="Manage batch numbers, quantities and expiry dates."
    >
      <p className="text-sm text-ink-soft">Batch management comes in a later step.</p>
    </RoutePlaceholder>
  );
}
