import { RoutePlaceholder } from '@/pages/RoutePlaceholder';

export default function ExpiryPage() {
  return (
    <RoutePlaceholder
      title="Expiry"
      eyebrow="Admin"
      description="See batches that are expiring soon or already expired."
    >
      <p className="text-sm text-ink-soft">Expiry tracking comes in a later step.</p>
    </RoutePlaceholder>
  );
}
