import { Link } from 'react-router-dom';
import { Pill } from 'lucide-react';
import { shop } from '@/config/shop';
import { cn } from '@/lib/cn';

export interface BrandMarkProps {
  /** Show only the logo icon, without the shop name. */
  compact?: boolean;
  /** Where the logo links to. */
  to?: string;
  className?: string;
}

/** Shop logo and name, driven by the shop config. */
export function BrandMark({ compact = false, to = '/', className }: BrandMarkProps) {
  return (
    <Link
      to={to}
      className={cn('inline-flex shrink-0 items-center gap-2 rounded-md text-brand-800', className)}
      aria-label={`${shop.name} — home`}
    >
      <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-brand-600 text-white shadow-soft">
        <Pill className="h-5 w-5" aria-hidden="true" />
      </span>
      {!compact && (
        <span className="flex flex-col leading-tight">
          <span className="text-base font-semibold tracking-tight text-ink">{shop.namePrimary}</span>
          <span className="text-xs font-medium uppercase tracking-wider text-brand-700">
            {shop.nameSecondary}
          </span>
        </span>
      )}
    </Link>
  );
}
