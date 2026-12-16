import { ExternalLink, Mail, MapPin, MessageCircle, Phone } from 'lucide-react';
import { PageHeader } from '@/components/ui';
import { OpeningHoursCard } from '@/components/shop/OpeningHoursCard';
import { contactContent } from '@/config/content';
import {
  getFormattedAddress,
  getMailLink,
  getMapsLink,
  getTelLink,
  getWhatsAppLink,
  shop,
} from '@/config/shop';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';

const cardBase = 'rounded-lg border border-border bg-surface-raised p-5 shadow-soft sm:p-6';

const contactLink =
  'inline-flex min-h-10 items-center gap-1.5 rounded-sm text-sm font-medium text-brand-700 underline underline-offset-2 hover:text-brand-800';

export default function ContactPage() {
  useDocumentTitle('Contact');
  const content = contactContent;
  const mapsLink = getMapsLink();

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
      <PageHeader eyebrow={content.eyebrow} title={content.title} description={content.description} />

      <div className="grid gap-5 md:grid-cols-2 md:items-start">
        <section className={cardBase} aria-labelledby="contact-address-heading">
          <div className="flex items-center gap-2.5">
            <span className="inline-flex h-10 w-10 items-center justify-center rounded-md bg-brand-50 text-brand-700">
              <MapPin className="h-5 w-5" aria-hidden="true" />
            </span>
            <h2 id="contact-address-heading" className="text-lg font-semibold text-ink">
              {content.addressHeading}
            </h2>
          </div>

          <address className="mt-4 text-base not-italic text-ink-soft">
            <p className="font-medium text-ink">{shop.name}</p>
            <p className="mt-2">{shop.address.street}</p>
            <p>{shop.address.locality}</p>
            <p>
              {shop.address.city} – {shop.address.postalCode}
            </p>
          </address>

          <a
            href={mapsLink}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-5 inline-flex h-10 items-center justify-center gap-1.5 rounded-md border border-border-strong bg-surface-raised px-4 text-sm font-medium text-ink transition-colors hover:border-brand-400 hover:bg-brand-50 hover:text-brand-800"
            aria-label={`${content.mapsLabel}: ${getFormattedAddress()}`}
          >
            <MapPin className="h-4 w-4 text-brand-600" aria-hidden="true" />
            {content.mapsLabel}
            <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
          </a>
          <p className="mt-2 text-xs text-ink-muted">{content.mapsNote}</p>
        </section>

        <OpeningHoursCard title={content.hoursHeading} />

        <section className={`${cardBase} md:col-span-2`} aria-labelledby="contact-info-heading">
          <h2 id="contact-info-heading" className="text-lg font-semibold text-ink">
            {content.contactHeading}
          </h2>

          <ul className="mt-4 grid gap-4 sm:grid-cols-3">
            <li className="rounded-md border border-border bg-surface p-4">
              <p className="flex items-center gap-2 text-sm font-medium text-ink-muted">
                <Phone className="h-4 w-4 text-brand-600" aria-hidden="true" />
                {content.phoneLabel}
              </p>
              <p className="mt-1.5 text-base font-medium text-ink">{shop.phoneDisplay}</p>
              <a href={getTelLink()} className={`mt-1 ${contactLink}`} aria-label={`${content.phoneActionLabel}: ${shop.phoneDisplay}`}>
                {content.phoneActionLabel}
              </a>
            </li>

            <li className="rounded-md border border-border bg-surface p-4">
              <p className="flex items-center gap-2 text-sm font-medium text-ink-muted">
                <MessageCircle className="h-4 w-4 text-brand-600" aria-hidden="true" />
                {content.whatsappLabel}
              </p>
              <p className="mt-1.5 text-base font-medium text-ink">{shop.phoneDisplay}</p>
              <a
                href={getWhatsAppLink()}
                target="_blank"
                rel="noopener noreferrer"
                className={`mt-1 ${contactLink}`}
              >
                {content.whatsappActionLabel}
              </a>
            </li>

            <li className="rounded-md border border-border bg-surface p-4">
              <p className="flex items-center gap-2 text-sm font-medium text-ink-muted">
                <Mail className="h-4 w-4 text-brand-600" aria-hidden="true" />
                {content.emailLabel}
              </p>
              <p className="mt-1.5 break-all text-base font-medium text-ink">{shop.email}</p>
              <a href={getMailLink()} className={`mt-1 ${contactLink}`}>
                {content.emailActionLabel}
              </a>
            </li>
          </ul>
        </section>
      </div>

      <p className="mt-6 text-sm text-ink-muted">{content.note}</p>
    </div>
  );
}
