import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BadgeCheck,
  CheckCircle2,
  ImageIcon,
  Info,
  PhoneCall,
  Store,
  UserRound,
} from 'lucide-react';
import { PageHeader } from '@/components/ui';
import { OpeningHoursCard } from '@/components/shop/OpeningHoursCard';
import { aboutContent } from '@/config/content';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';

const cardBase = 'rounded-lg border border-border bg-surface-raised p-5 shadow-soft sm:p-6';

const slotPlaceholder =
  'flex aspect-[4/3] flex-col items-center justify-center gap-2 rounded-md border border-dashed border-border-strong bg-surface-muted px-4 text-center text-sm text-ink-muted';

export default function AboutPage() {
  useDocumentTitle('About us');
  const content = aboutContent;

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
      <PageHeader eyebrow={content.eyebrow} title={content.title} description={content.description} />

      <div className="grid gap-6 lg:grid-cols-[1.5fr_1fr] lg:items-start">
        <div className="space-y-6">
          <section className={cardBase} aria-labelledby="about-intro-heading">
            <div className="flex items-center gap-2.5">
              <span className="inline-flex h-10 w-10 items-center justify-center rounded-md bg-brand-50 text-brand-700">
                <Store className="h-5 w-5" aria-hidden="true" />
              </span>
              <h2 id="about-intro-heading" className="text-lg font-semibold text-ink sm:text-xl">
                {content.intro.heading}
              </h2>
            </div>
            <div className="mt-4 space-y-3 text-base text-ink-soft">
              {content.intro.paragraphs.map((paragraph) => (
                <p key={paragraph}>{paragraph}</p>
              ))}
            </div>
          </section>

          <section className={cardBase} aria-labelledby="about-background-heading">
            <div className="flex items-center gap-2.5">
              <span className="inline-flex h-10 w-10 items-center justify-center rounded-md bg-brand-50 text-brand-700">
                <Info className="h-5 w-5" aria-hidden="true" />
              </span>
              <h2 id="about-background-heading" className="text-lg font-semibold text-ink sm:text-xl">
                {content.background.heading}
              </h2>
            </div>
            <div className="mt-4 space-y-3 text-base text-ink-soft">
              {content.background.paragraphs.map((paragraph) => (
                <p key={paragraph}>{paragraph}</p>
              ))}
            </div>
          </section>

          <section className={cardBase} aria-labelledby="about-services-heading">
            <h2 id="about-services-heading" className="text-lg font-semibold text-ink sm:text-xl">
              {content.services.heading}
            </h2>
            <p className="mt-1.5 text-sm text-ink-soft">{content.services.description}</p>

            <ul className="mt-4 grid gap-3 sm:grid-cols-2">
              {content.services.items.map((item) => (
                <li key={item.title} className="rounded-md border border-border bg-surface p-4">
                  <p className="flex items-center gap-2 text-sm font-semibold text-ink">
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-brand-600" aria-hidden="true" />
                    {item.title}
                  </p>
                  <p className="mt-1.5 text-sm text-ink-soft">{item.text}</p>
                </li>
              ))}
            </ul>
          </section>
        </div>

        <aside className="space-y-6">
          <OpeningHoursCard title={content.hoursHeading} />

          <section className={cardBase} aria-labelledby="about-contact-heading">
            <h2 id="about-contact-heading" className="text-lg font-semibold text-ink">
              {content.contactCta.heading}
            </h2>
            <p className="mt-1.5 text-sm text-ink-soft">{content.contactCta.text}</p>
            <Link
              to={content.contactCta.to}
              className="mt-4 inline-flex h-10 items-center justify-center gap-1.5 rounded-md bg-brand-600 px-4 text-sm font-medium text-white shadow-soft transition-colors hover:bg-brand-700 active:bg-brand-800"
            >
              <PhoneCall className="h-4 w-4" aria-hidden="true" />
              {content.contactCta.label}
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </section>
        </aside>
      </div>

      {content.photos.items.length > 0 && (
        <section className="mt-8" aria-labelledby="about-photos-heading">
          <h2 id="about-photos-heading" className="text-lg font-semibold text-ink sm:text-xl">
            {content.photos.heading}
          </h2>
          <p className="mt-1.5 text-sm text-ink-soft">{content.photos.description}</p>
          <ul className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {content.photos.items.map((photo) => (
              <li key={photo.src} className="overflow-hidden rounded-lg border border-border bg-white shadow-soft">
                <img
                  src={photo.src}
                  alt={photo.alt}
                  loading="lazy"
                  decoding="async"
                  className="aspect-[4/3] w-full object-cover"
                />
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="mt-8" aria-labelledby="about-owner-heading">
        <h2 id="about-owner-heading" className="text-lg font-semibold text-ink sm:text-xl">
          {content.ownerAndCertificateHeading}
        </h2>
        <p className="mt-1.5 text-sm text-ink-soft">
          These details are added from the shop configuration when they are ready.
        </p>

        <div className="mt-4 grid gap-5 sm:grid-cols-2">
          <article className={cardBase}>
            {content.owner.photo ? (
              <div className="overflow-hidden rounded-md border border-border bg-white">
                <img
                  src={content.owner.photo}
                  alt={content.owner.photoAlt || content.owner.heading}
                  loading="lazy"
                  decoding="async"
                  className="aspect-[4/3] w-full object-cover"
                />
              </div>
            ) : (
              <div className={slotPlaceholder}>
                <UserRound className="h-7 w-7" aria-hidden="true" />
                <span>{content.owner.placeholder}</span>
              </div>
            )}
            <h3 className="mt-4 flex items-center gap-2 text-base font-semibold text-ink">
              <UserRound className="h-4 w-4 text-brand-700" aria-hidden="true" />
              {content.owner.heading}
            </h3>
            {content.owner.name && <p className="mt-1 text-sm font-medium text-ink">{content.owner.name}</p>}
            {content.owner.role && <p className="text-sm text-ink-soft">{content.owner.role}</p>}
            {content.owner.note && <p className="mt-2 text-sm text-ink-soft">{content.owner.note}</p>}
          </article>

          <article className={cardBase}>
            {content.certificate.image ? (
              <div className="overflow-hidden rounded-md border border-border bg-white">
                <img
                  src={content.certificate.image}
                  alt={content.certificate.alt || content.certificate.heading}
                  loading="lazy"
                  decoding="async"
                  className="aspect-[4/3] w-full object-contain"
                />
              </div>
            ) : (
              <div className={slotPlaceholder}>
                <ImageIcon className="h-7 w-7" aria-hidden="true" />
                <span>{content.certificate.placeholder}</span>
              </div>
            )}
            <h3 className="mt-4 flex items-center gap-2 text-base font-semibold text-ink">
              <BadgeCheck className="h-4 w-4 text-brand-700" aria-hidden="true" />
              {content.certificate.heading}
            </h3>
            {content.certificate.title && (
              <p className="mt-1 text-sm font-medium text-ink">{content.certificate.title}</p>
            )}
            {content.certificate.note && (
              <p className="mt-2 text-sm text-ink-soft">{content.certificate.note}</p>
            )}
          </article>
        </div>
      </section>
    </div>
  );
}
