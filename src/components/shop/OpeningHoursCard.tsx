import { CalendarOff, Clock } from 'lucide-react';
import { shop } from '@/config/shop';
import { contactContent } from '@/config/content';

export interface OpeningHoursCardProps {
  title?: string;
  className?: string;
}

/** Opening hours and weekly holiday from the shop config. */
export function OpeningHoursCard({ title = contactContent.hoursHeading, className }: OpeningHoursCardProps) {
  return (
    <section
      aria-label={title}
      className={`rounded-lg border border-border bg-surface-raised p-5 shadow-soft sm:p-6 ${className ?? ''}`}
    >
      <div className="flex items-center gap-2.5">
        <span className="inline-flex h-10 w-10 items-center justify-center rounded-md bg-brand-50 text-brand-700">
          <Clock className="h-5 w-5" aria-hidden="true" />
        </span>
        <h2 className="text-lg font-semibold text-ink">{title}</h2>
      </div>

      <dl className="mt-4 space-y-2.5 text-sm">
        {shop.hours.map((item) => (
          <div key={item.label} className="flex items-baseline justify-between gap-4">
            <dt className="text-ink-soft">{item.label}</dt>
            <dd className="font-medium text-ink">{item.value}</dd>
          </div>
        ))}
      </dl>

      <div className="mt-4 flex items-start gap-2 border-t border-border pt-4 text-sm">
        <CalendarOff className="mt-0.5 h-4 w-4 shrink-0 text-ink-muted" aria-hidden="true" />
        <p className="text-ink-soft">
          <span className="font-medium text-ink">{contactContent.weeklyHolidayLabel}:</span>{' '}
          {shop.weeklyHoliday}
        </p>
      </div>
    </section>
  );
}
