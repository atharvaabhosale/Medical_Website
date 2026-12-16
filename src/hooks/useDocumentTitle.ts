import { useEffect } from 'react';
import { shop } from '@/config/shop';

export const SITE_NAME = shop.name;

/** Set the browser tab title for the current page. */
export function useDocumentTitle(title?: string) {
  useEffect(() => {
    document.title = title ? `${title} · ${SITE_NAME}` : SITE_NAME;
  }, [title]);
}
