import { RoutePlaceholder } from '@/pages/RoutePlaceholder';

export default function ImportExportPage() {
  return (
    <RoutePlaceholder
      title="Import / Export"
      eyebrow="Admin"
      description="Import products from an Excel file and export the catalogue."
    >
      <p className="text-sm text-ink-soft">Excel import and export come in a later step.</p>
    </RoutePlaceholder>
  );
}
