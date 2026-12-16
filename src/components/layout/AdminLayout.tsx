import { Suspense, useEffect, useRef, useState } from 'react';
import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  ExternalLink,
  LogOut,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  Pill,
  X,
} from 'lucide-react';
import { Button, useToast } from '@/components/ui';
import { shop } from '@/config/shop';
import { useAuth } from '@/context/AuthContext';
import { cn } from '@/lib/cn';
import { PageLoading } from './PageLoading';
import { AdminNav } from './AdminNav';
import { getAdminPageLabel } from './navigation';

const COLLAPSE_STORAGE_KEY = 'admin-sidebar-collapsed';

function readCollapsedPreference(): boolean {
  try {
    return window.localStorage.getItem(COLLAPSE_STORAGE_KEY) === '1';
  } catch {
    return false;
  }
}

function getInitials(source: string): string {
  const clean = source.trim();
  if (!clean) return 'A';
  const words = clean.split(/[\s._-]+/).filter(Boolean);
  if (words.length >= 2) return `${words[0][0]}${words[1][0]}`.toUpperCase();
  return clean.slice(0, 2).toUpperCase();
}

export function AdminLayout() {
  const [collapsed, setCollapsed] = useState(readCollapsedPreference);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const { user, signOut } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const { error } = useToast();

  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);

  const email = user?.email?.trim() ?? '';
  const metadata = (user?.user_metadata ?? {}) as { full_name?: unknown; name?: unknown };
  const fullName =
    (typeof metadata.full_name === 'string' && metadata.full_name.trim()) ||
    (typeof metadata.name === 'string' && metadata.name.trim()) ||
    '';
  const displayName = fullName || email || 'Shop admin';
  const initials = getInitials(fullName || email);
  const pageLabel = getAdminPageLabel(location.pathname);

  // Close the mobile drawer when the route changes.
  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname]);

  // Mobile drawer: lock page scroll, focus the close button, close on Escape.
  useEffect(() => {
    if (!mobileOpen) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    closeButtonRef.current?.focus();

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setMobileOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', onKeyDown);
      menuButtonRef.current?.focus();
    };
  }, [mobileOpen]);

  const toggleCollapsed = () => {
    setCollapsed((value) => {
      const next = !value;
      try {
        window.localStorage.setItem(COLLAPSE_STORAGE_KEY, next ? '1' : '0');
      } catch {
        // The preference is optional. Ignore storage errors.
      }
      return next;
    });
  };

  const handleSignOut = async () => {
    setSigningOut(true);
    try {
      await signOut();
      navigate('/admin/login', { replace: true });
    } catch {
      error('Sign out failed', 'Check your connection and try again.');
      setSigningOut(false);
    }
  };

  const sidebar = (compact: boolean, onCloseMobile?: () => void) => (
    <div className="flex h-full flex-col bg-brand-950 text-brand-50">
      <div
        className={cn(
          'flex items-center border-b border-white/10',
          compact ? 'justify-center px-3 py-4' : 'justify-between gap-2 px-4 py-4',
        )}
      >
        <Link
          to="/admin/dashboard"
          className="flex min-w-0 items-center gap-2.5 rounded-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-300"
          aria-label={`${shop.name} — admin dashboard`}
          title={compact ? `${shop.name} — admin dashboard` : undefined}
        >
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-brand-600 text-white shadow-soft">
            <Pill className="h-5 w-5" aria-hidden="true" />
          </span>
          {!compact && (
            <span className="flex min-w-0 flex-col leading-tight">
              <span className="truncate text-sm font-semibold text-white">{shop.name}</span>
              <span className="text-[11px] font-semibold uppercase tracking-wider text-brand-300">
                Admin panel
              </span>
            </span>
          )}
        </Link>
        {onCloseMobile && (
          <button
            ref={closeButtonRef}
            type="button"
            onClick={onCloseMobile}
            aria-label="Close menu"
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-md text-brand-100 transition-colors hover:bg-white/10 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-300"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        )}
      </div>

      <div className={cn('flex-1 overflow-y-auto py-4', compact ? 'px-2.5' : 'px-3')}>
        {!compact && (
          <p className="mb-2 px-3 text-[11px] font-semibold uppercase tracking-wider text-brand-300/80">
            Menu
          </p>
        )}
        <AdminNav collapsed={compact} onNavigate={onCloseMobile} />
      </div>

      <div className={cn('border-t border-white/10 py-3', compact ? 'px-2.5' : 'px-3')}>
        <a
          href="/"
          target="_blank"
          rel="noreferrer"
          title={compact ? 'View website' : undefined}
          className={cn(
            'flex items-center rounded-lg text-sm font-medium text-brand-100/75 transition-colors hover:bg-white/10 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-300',
            compact ? 'justify-center px-0 py-3' : 'gap-3 px-3 py-2.5',
          )}
        >
          <ExternalLink className="h-[18px] w-[18px] shrink-0" aria-hidden="true" />
          {compact ? <span className="sr-only">View website</span> : <span>View website</span>}
        </a>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-surface">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-md focus:bg-surface-raised focus:px-4 focus:py-2 focus:text-sm focus:font-medium focus:text-brand-800 focus:shadow-float"
      >
        Skip to content
      </a>

      {/* Desktop sidebar: sticky, collapsible */}
      <aside
        className={cn(
          'sticky top-0 hidden h-screen shrink-0 transition-[width] duration-200 lg:block',
          collapsed ? 'w-[4.75rem]' : 'w-64',
        )}
      >
        {sidebar(collapsed)}
      </aside>

      {/* Mobile drawer */}
      {mobileOpen && (
        <div
          id="admin-mobile-menu"
          className="fixed inset-0 z-50 lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Admin menu"
        >
          <div
            className="absolute inset-0 bg-ink/50"
            aria-hidden="true"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="absolute inset-y-0 left-0 w-72 max-w-[85vw] animate-fade-in bg-brand-950 shadow-float">
            {sidebar(false, () => setMobileOpen(false))}
          </aside>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top navigation bar */}
        <header className="sticky top-0 z-30 flex h-16 items-center gap-2 border-b border-border bg-surface-raised/95 px-4 backdrop-blur sm:gap-3 sm:px-6">
          <Button
            ref={menuButtonRef}
            variant="ghost"
            size="icon"
            className="-ml-1.5 lg:hidden"
            aria-label="Open admin menu"
            aria-expanded={mobileOpen}
            aria-controls="admin-mobile-menu"
            onClick={() => setMobileOpen(true)}
          >
            <Menu className="h-5 w-5" aria-hidden="true" />
          </Button>

          <span className="-ml-1.5 hidden lg:inline-flex">
            <Button
              variant="ghost"
              size="icon"
              aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              aria-expanded={!collapsed}
              title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              onClick={toggleCollapsed}
            >
              {collapsed ? (
                <PanelLeftOpen className="h-5 w-5" aria-hidden="true" />
              ) : (
                <PanelLeftClose className="h-5 w-5" aria-hidden="true" />
              )}
            </Button>
          </span>

          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-ink sm:text-base">{pageLabel}</p>
            <p className="hidden text-xs text-ink-muted sm:block">Admin panel</p>
          </div>

          <div className="ml-auto flex items-center gap-1.5 sm:gap-3">
            <a
              href="/"
              target="_blank"
              rel="noreferrer"
              className="hidden items-center gap-1.5 rounded-md px-2.5 py-2 text-sm font-medium text-ink-soft transition-colors hover:bg-surface-muted hover:text-ink xl:inline-flex"
            >
              <ExternalLink className="h-4 w-4" aria-hidden="true" />
              View website
            </a>

            <div className="hidden h-8 w-px bg-border sm:block" aria-hidden="true" />

            {/* Admin profile */}
            <div className="flex min-w-0 items-center gap-2.5">
              <span
                aria-hidden="true"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brand-100 text-xs font-semibold text-brand-800 ring-1 ring-brand-200"
              >
                {initials}
              </span>
              <span className="hidden min-w-0 flex-col leading-tight sm:flex">
                <span className="max-w-[10rem] truncate text-sm font-medium text-ink" title={displayName}>
                  {displayName}
                </span>
                <span className="text-xs text-ink-muted">Shop admin</span>
              </span>
              <span className="sr-only">Signed in as {displayName}</span>
            </div>

            {/* Logout: text on tablet and desktop, icon on small screens */}
            <span className="hidden sm:inline-flex">
              <Button
                variant="outline"
                size="sm"
                className="h-9"
                loading={signingOut}
                leftIcon={<LogOut className="h-4 w-4" />}
                onClick={handleSignOut}
              >
                Sign out
              </Button>
            </span>
            <span className="sm:hidden">
              <Button
                variant="outline"
                size="icon"
                className="h-9 w-9"
                aria-label="Sign out"
                loading={signingOut}
                onClick={handleSignOut}
              >
                <LogOut className="h-4 w-4" aria-hidden="true" />
              </Button>
            </span>
          </div>
        </header>

        {/* Main content area */}
        <main id="main-content" className="min-w-0 flex-1">
          <div className="mx-auto w-full max-w-6xl px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
            <Suspense fallback={<PageLoading />}>
              <Outlet />
            </Suspense>
          </div>
        </main>
      </div>
    </div>
  );
}
