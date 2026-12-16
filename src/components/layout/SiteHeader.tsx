import { useEffect, useRef, useState } from 'react';
import type { FormEvent, RefObject } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Menu, MessageCircle, Search, X } from 'lucide-react';
import { Button } from '@/components/ui';
import { getWhatsAppLink, shop } from '@/config/shop';
import { cn } from '@/lib/cn';
import { BrandMark } from './BrandMark';
import { PublicNav } from './PublicNav';

interface HeaderSearchProps {
  id: string;
  value: string;
  onChange: (value: string) => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  inputRef?: RefObject<HTMLInputElement | null>;
  className?: string;
}

/** Search field used in the desktop header and in the mobile panel. */
function HeaderSearch({ id, value, onChange, onSubmit, inputRef, className }: HeaderSearchProps) {
  return (
    <form role="search" onSubmit={onSubmit} className={cn('relative', className)}>
      <label htmlFor={id} className="sr-only">
        Search products
      </label>
      <input
        ref={inputRef}
        id={id}
        type="search"
        name="q"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder="Search products…"
        autoComplete="off"
        className={cn(
          'h-10 w-full rounded-md border border-border-strong bg-surface pl-3 pr-11 text-[16px] text-ink placeholder:text-ink-muted sm:text-sm',
          'transition-colors duration-150 hover:border-brand-400',
          'focus:border-brand-500 focus:bg-surface-raised focus:outline-none focus:ring-2 focus:ring-brand-500/20',
        )}
      />
      <button
        type="submit"
        aria-label="Search"
        className="absolute right-1 top-1 inline-flex h-8 w-8 items-center justify-center rounded-sm text-ink-muted transition-colors hover:bg-brand-50 hover:text-brand-700"
      >
        <Search className="h-4 w-4" aria-hidden="true" />
      </button>
    </form>
  );
}

/**
 * Public website header.
 * Desktop: logo, navigation, inline search, WhatsApp button.
 * Mobile: compact logo, search button, WhatsApp button, hamburger menu.
 */
export function SiteHeader() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState('');
  const mobileSearchRef = useRef<HTMLInputElement>(null);
  const navigate = useNavigate();
  const location = useLocation();
  const whatsappLink = getWhatsAppLink();

  const closePanels = () => {
    setMenuOpen(false);
    setSearchOpen(false);
  };

  // Close panels when the route changes.
  useEffect(() => {
    setMenuOpen(false);
    setSearchOpen(false);
  }, [location.pathname, location.search]);

  // Close panels with Escape.
  useEffect(() => {
    if (!menuOpen && !searchOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') closePanels();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [menuOpen, searchOpen]);

  // Move focus to the mobile search field when it opens.
  useEffect(() => {
    if (searchOpen) mobileSearchRef.current?.focus();
  }, [searchOpen]);

  const handleSearch = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const term = query.trim();
    closePanels();
    navigate(term ? `/products?q=${encodeURIComponent(term)}` : '/products');
  };

  return (
    <header className="sticky top-0 z-40 border-b border-border bg-surface-raised/90 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-6xl items-center gap-3 px-4 sm:gap-4 sm:px-6">
        <BrandMark />

        {/* Desktop navigation */}
        <div className="hidden flex-1 justify-center lg:flex">
          <PublicNav />
        </div>

        <div className="ml-auto flex items-center gap-1.5 sm:gap-2 lg:ml-0">
          {/* Desktop search */}
          <HeaderSearch
            id="header-search"
            value={query}
            onChange={setQuery}
            onSubmit={handleSearch}
            className="hidden w-52 lg:block xl:w-64"
          />

          {/* Mobile search button */}
          <Button
            variant="ghost"
            size="icon"
            className="lg:hidden"
            aria-label={searchOpen ? 'Close product search' : 'Search products'}
            aria-expanded={searchOpen}
            aria-controls="mobile-header-search-panel"
            onClick={() => {
              setMenuOpen(false);
              setSearchOpen((open) => !open);
            }}
          >
            {searchOpen ? (
              <X className="h-5 w-5" aria-hidden="true" />
            ) : (
              <Search className="h-5 w-5" aria-hidden="true" />
            )}
          </Button>

          {/* Desktop WhatsApp button */}
          <a
            href={whatsappLink}
            target="_blank"
            rel="noopener noreferrer"
            className="hidden h-10 items-center gap-2 rounded-md bg-brand-600 px-4 text-sm font-medium text-white shadow-soft transition-colors duration-150 hover:bg-brand-700 active:bg-brand-800 sm:inline-flex"
          >
            <MessageCircle className="h-4 w-4" aria-hidden="true" />
            WhatsApp
          </a>

          {/* Mobile WhatsApp button */}
          <a
            href={whatsappLink}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Chat with us on WhatsApp"
            className="inline-flex h-10 w-10 items-center justify-center rounded-md bg-brand-600 text-white shadow-soft transition-colors duration-150 hover:bg-brand-700 active:bg-brand-800 sm:hidden"
          >
            <MessageCircle className="h-5 w-5" aria-hidden="true" />
          </a>

          {/* Mobile menu button */}
          <Button
            variant="ghost"
            size="icon"
            className="lg:hidden"
            aria-label={menuOpen ? 'Close menu' : 'Open menu'}
            aria-expanded={menuOpen}
            aria-controls="mobile-menu-panel"
            onClick={() => {
              setSearchOpen(false);
              setMenuOpen((open) => !open);
            }}
          >
            {menuOpen ? (
              <X className="h-5 w-5" aria-hidden="true" />
            ) : (
              <Menu className="h-5 w-5" aria-hidden="true" />
            )}
          </Button>
        </div>
      </div>

      {/* Mobile search panel */}
      <div
        id="mobile-header-search-panel"
        className={cn(
          'grid bg-surface-raised transition-[grid-template-rows] duration-200 ease-out lg:hidden',
          searchOpen ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]',
        )}
        inert={!searchOpen}
      >
        <div className="overflow-hidden">
          <div className="border-t border-border px-4 py-3 sm:px-6">
            <HeaderSearch
              id="mobile-header-search"
              value={query}
              onChange={setQuery}
              onSubmit={handleSearch}
              inputRef={mobileSearchRef}
            />
          </div>
        </div>
      </div>

      {/* Mobile menu panel */}
      <div
        id="mobile-menu-panel"
        className={cn(
          'grid bg-surface-raised transition-[grid-template-rows] duration-200 ease-out lg:hidden',
          menuOpen ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]',
        )}
        inert={!menuOpen}
      >
        <div className="overflow-hidden">
          <div className="border-t border-border px-4 pb-5 pt-3 sm:px-6">
            <PublicNav orientation="vertical" onNavigate={closePanels} />
            <a
              href={whatsappLink}
              target="_blank"
              rel="noopener noreferrer"
              onClick={closePanels}
              className="mt-4 flex h-11 w-full items-center justify-center gap-2 rounded-md bg-brand-600 px-4 text-sm font-medium text-white shadow-soft transition-colors duration-150 hover:bg-brand-700 active:bg-brand-800"
            >
              <MessageCircle className="h-4 w-4" aria-hidden="true" />
              Chat on WhatsApp
            </a>
            <p className="mt-3 text-center text-xs text-ink-muted">
              {shop.phoneDisplay}
            </p>
          </div>
        </div>
      </div>
    </header>
  );
}
