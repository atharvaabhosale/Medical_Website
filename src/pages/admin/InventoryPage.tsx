import { RoutePlaceholder } from '@/pages/RoutePlaceholder';

export default function InventoryPage() {
  return (
    <RoutePlaceholder
      title="Inventory"
      eyebrow="Admin"
      description="Track stock levels and record stock movements."
    >
      <p className="text-sm text-ink-soft">Inventory tracking comes in a later step.</p>
    </RoutePlaceholder>
  );
}
