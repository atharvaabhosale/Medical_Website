import type { ReactNode } from 'react';
import { PageHeader } from '@/components/ui';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';

export interface RoutePlaceholderProps {
  title: string;
  description: string;
  docTitle?: string;
  eyebrow?: string;
  backTo?: { to: string; label: string };
  children?: ReactNode;
}

/**
 * Shared scaffold for routes whose full content arrives in a later step.
 * It keeps the page heading and document title in place. The parent layout
 * supplies the page padding and width.
 */
export function RoutePlaceholder({
  title,
  description,
  docTitle,
  eyebrow,
  backTo,
  children,
}: RoutePlaceholderProps) {
  useDocumentTitle(docTitle ?? title);
  return (
    <>
      <PageHeader title={title} description={description} eyebrow={eyebrow} backTo={backTo} />
      <section className="rounded-lg border border-border bg-surface-raised p-6 shadow-card">
        {children}
      </section>
    </>
  );
}
