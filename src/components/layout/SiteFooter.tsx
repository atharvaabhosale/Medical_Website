import { Link } from 'react-router-dom';
import { CalendarOff, Clock, Mail, MapPin, MessageCircle, Phone } from 'lucide-react';
import { contactContent, footerContent } from '@/config/content';
import { getTelLink, getWhatsAppLink, shop } from '@/config/shop';
import { BrandMark } from './BrandMark';
import { publicNavItems } from './navigation';

const headingClass = 'text-sm font-semibold uppercase tracking-wide text-ink';

/** Public website footer: shop identity, links, contact details and opening hours. */
export function SiteFooter() {
  const content = footerContent;
  const year = new Date().getFullYear();
  const whatsappLink = getWhatsAppLink();

  return (
    <footer className="border-t border-border bg-surface-raised">
      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-12">
        <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-[1.35fr_0.8fr_1.35fr_1.1fr] lg:gap-10">
          <div className="min-w-0">
            <BrandMark />
            <p className="mt-4 max-w-sm text-sm text-ink-soft">{content.description}</p>
            <a
              href={whatsappLink}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-5 inline-flex h-10 items-center gap-2 rounded-md bg-brand-600 px-4 text-sm font-medium text-white shadow-soft transition-colors hover:bg-brand-700 active:bg-brand-800"
            >
              <MessageCircle className="h-4 w-4" aria-hidden="true" />
              {content.whatsappLabel}
            </a>
          </div>

          <nav aria-label="Footer navigation" className="min-w-0">
            <h2 className={headingClass}>{content.linksHeading}</h2>
            <ul className="mt-3 space-y-0.5">
              {publicNavItems.map((item) => (
                <li key={item.to}>
                  <Link
                    to={item.to}
                    className="inline-flex min-h-9 items-center rounded-sm text-sm text-ink-soft underline-offset-2 transition-colors hover:text-brand-700 hover:underline"
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
              <li>
                <Link
                  to={content.adminLinkTo}
                  className="inline-flex min-h-9 items-center rounded-sm text-sm text-ink-muted underline-offset-2 transition-colors hover:text-brand-700 hover:underline"
                >
                  {content.adminLinkLabel}
                </Link>
              </li>
            </ul>
          </nav>

          <div className="min-w-0">
            <h2 className={headingClass}>{content.contactHeading}</h2>
            <ul className="mt-3 space-y-3 text-sm text-ink-soft">
              <li>
                <a
                  href={getTelLink()}
                  className="inline-flex items-start gap-2.5 rounded-sm underline-offset-2 transition-colors hover:text-brand-700 hover:underline"
                >
                  <Phone className="mt-0.5 h-4 w-4 shrink-0 text-brand-600" aria-hidden="true" />
                  <span>{shop.phoneDisplay}</span>
                </a>
              </li>
              <li>
                <a
                  href={`mailto:${shop.email}`}
                  className="inline-flex items-start gap-2.5 rounded-sm break-words underline-offset-2 transition-colors hover:text-brand-700 hover:underline"
                >
                  <Mail className="mt-0.5 h-4 w-4 shrink-0 text-brand-600" aria-hidden="true" />
                  <span>{shop.email}</span>
                </a>
              </li>
              <li className="flex items-start gap-2.5">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-brand-600" aria-hidden="true" />
                <address className="not-italic">
                  {shop.address.street}
                  <br />
                  {shop.address.locality}
                  <br />
                  {shop.address.city} – {shop.address.postalCode}
                </address>
              </li>
            </ul>
          </div>

          <div className="min-w-0">
            <h2 className={headingClass}>{content.hoursHeading}</h2>
            <dl className="mt-3 space-y-2 text-sm">
              {shop.hours.map((item) => (
                <div key={item.label} className="flex items-baseline justify-between gap-4">
                  <dt className="text-ink-soft">{item.label}</dt>
                  <dd className="font-medium text-ink">{item.value}</dd>
                </div>
              ))}
            </dl>
            <p className="mt-3 flex items-start gap-2 text-xs text-ink-muted">
              <CalendarOff className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>
                {contactContent.weeklyHolidayLabel}: {shop.weeklyHoliday}
              </span>
            </p>
            <p className="mt-2 flex items-center gap-2 text-xs text-ink-muted">
              <Clock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>Confirm holiday hours with the shop.</span>
            </p>
          </div>
        </div>
      </div>

      <div className="border-t border-border">
        <div className="mx-auto flex max-w-6xl flex-col gap-1.5 px-4 py-4 text-xs text-ink-muted sm:flex-row sm:items-center sm:justify-between sm:gap-6 sm:px-6">
          <p>
            © {year} {shop.name}. {content.copyrightNote}
          </p>
          <p>{content.referenceNote}</p>
        </div>
      </div>
    </footer>
  );
}
