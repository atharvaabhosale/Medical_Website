import { RoutePlaceholder } from '@/pages/RoutePlaceholder';

export default function SettingsPage() {
  return (
    <RoutePlaceholder
      title="Settings"
      eyebrow="Admin"
      description="Shop details, low-stock limits and expiry warning days."
    >
      <p className="text-sm text-ink-soft">Settings come in a later step.</p>
    </RoutePlaceholder>
  );
}
