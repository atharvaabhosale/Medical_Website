import { useState } from 'react';
import type { FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, MessageCircle, Search } from 'lucide-react';
import { Button } from '@/components/ui';
import { heroContent } from '@/config/content';
import { getWhatsAppLink } from '@/config/shop';

/** Homepage hero: headline, search, actions and a pharmacy visual. */
export function HeroSection() {
  const [query, setQuery] = useState('');
  const navigate = useNavigate();
  const content = heroContent;
  const whatsappLink = getWhatsAppLink();

  const handleSearch = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const term = query.trim();
    navigate(term ? `/products?q=${encodeURIComponent(term)}` : '/products');
  };

  return (
    <section className="relative overflow-hidden border-b border-border bg-surface-raised">
      {/* Soft green accent glow behind the content */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-40 -top-40 h-[28rem] w-[28rem] rounded-full bg-brand-50 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-48 -left-40 h-96 w-96 rounded-full bg-brand-50/70 blur-3xl"
      />

      <div className="relative mx-auto grid max-w-6xl gap-12 px-4 pb-16 pt-10 sm:px-6 sm:pb-20 sm:pt-14 lg:grid-cols-[1.05fr_0.95fr] lg:items-center lg:gap-14 lg:py-20">
        <div>
          <p className="inline-flex items-center gap-2 rounded-full border border-brand-100 bg-brand-50 px-3 py-1 text-xs font-semibold uppercase tracking-wider text-brand-700">
            <span className="h-1.5 w-1.5 rounded-full bg-brand-500" aria-hidden="true" />
            {content.eyebrow}
          </p>

          <h1 className="mt-4 max-w-xl text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
            {content.headline.before}
            <span className="text-brand-700">{content.headline.accent}</span>
            {content.headline.after}
          </h1>

          <p className="mt-4 max-w-lg text-base text-ink-soft">{content.description}</p>

          {/* Prominent catalogue search */}
          <form role="search" onSubmit={handleSearch} className="mt-7 max-w-xl">
            <label htmlFor="hero-search" className="sr-only">
              {content.search.label}
            </label>
            <div className="flex flex-col gap-2 sm:flex-row">
              <div className="relative flex-1">
                <Search
                  className="pointer-events-none absolute left-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-ink-muted"
                  aria-hidden="true"
                />
                <input
                  id="hero-search"
                  type="search"
                  name="q"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder={content.search.placeholder}
                  autoComplete="off"
                  className="h-12 w-full rounded-md border border-border-strong bg-surface-raised pl-11 pr-4 text-[16px] text-ink shadow-soft placeholder:text-ink-muted transition-colors duration-150 hover:border-brand-400 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20 sm:text-base"
                />
              </div>
              <Button
                type="submit"
                size="lg"
                leftIcon={<Search className="h-4 w-4" />}
                className="w-full sm:w-auto"
              >
                {content.search.buttonLabel}
              </Button>
            </div>
          </form>

          {/* Secondary actions */}
          <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
            <Link
              to={content.actions.browseTo}
              className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-md bg-brand-50 px-5 text-base font-medium text-brand-800 transition-colors duration-150 hover:bg-brand-100 active:bg-brand-200 sm:w-auto"
            >
              {content.actions.browseLabel}
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <a
              href={whatsappLink}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-md border border-border-strong bg-surface-raised px-5 text-base font-medium text-ink transition-colors duration-150 hover:border-brand-400 hover:bg-brand-50 hover:text-brand-800 active:bg-brand-100 sm:w-auto"
            >
              <MessageCircle className="h-4 w-4 text-brand-600" aria-hidden="true" />
              {content.actions.whatsappLabel}
            </a>
          </div>
        </div>

        {/* Visual */}
        <div className="relative mx-auto w-full max-w-lg pb-6 lg:max-w-none lg:pb-8">
          <div
            aria-hidden="true"
            className="absolute -inset-3 -z-0 rounded-[2rem] bg-gradient-to-br from-brand-50 via-brand-50/60 to-transparent sm:-inset-4"
          />
          <img
            src={content.visual.src}
            alt={content.visual.alt}
            width={1024}
            height={761}
            loading="eager"
            fetchPriority="high"
            className="relative aspect-[4/3] w-full rounded-2xl border border-border object-cover shadow-card"
          />

          <div className="relative z-10 mx-auto -mt-10 flex w-[calc(100%-2rem)] max-w-sm items-start gap-3 rounded-xl border border-border bg-surface-raised/95 p-4 shadow-float backdrop-blur sm:absolute sm:-bottom-1 sm:left-5 sm:mx-0 sm:mt-0 sm:w-auto sm:max-w-xs">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-brand-50 text-brand-700">
              <MessageCircle className="h-4 w-4" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <p className="text-sm font-semibold text-ink">{content.floatingCard.title}</p>
              <p className="mt-0.5 text-xs text-ink-soft">{content.floatingCard.text}</p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
