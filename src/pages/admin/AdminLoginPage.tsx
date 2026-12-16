import { useState } from 'react';
import type { FormEvent } from 'react';
import { Link, Navigate, useLocation } from 'react-router-dom';
import { AlertCircle, ArrowLeft, Lock } from 'lucide-react';
import { Button, Input } from '@/components/ui';
import { PageLoading } from '@/components/layout/PageLoading';
import { BrandMark } from '@/components/layout/BrandMark';
import { useAuth } from '@/context/AuthContext';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';

interface LoginLocationState {
  from?: string;
}

export default function AdminLoginPage() {
  const { session, loading, configured, signIn } = useAuth();
  const location = useLocation();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  useDocumentTitle('Admin sign in');

  // Wait until the stored Supabase session is checked.
  if (loading) {
    return <PageLoading fullScreen label="Checking your session…" />;
  }

  // Already signed in: go to the requested admin page or the dashboard.
  if (session) {
    const requested = (location.state as LoginLocationState | null)?.from;
    const target = requested && requested.startsWith('/admin') && !requested.startsWith('/admin/login')
      ? requested
      : '/admin/dashboard';
    return <Navigate to={target} replace />;
  }

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);

    if (!email.trim() || !password) {
      setError('Enter your email and password.');
      return;
    }

    setSubmitting(true);
    const { error: signInError } = await signIn(email, password);
    setSubmitting(false);

    if (signInError) {
      setError(signInError);
    }
    // On success the auth listener updates the session and this page redirects.
  };

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-surface px-4 py-12">
      <div className="w-full max-w-md">
        <div className="mb-6 flex justify-center">
          <BrandMark />
        </div>

        <div className="rounded-xl border border-border bg-surface-raised p-6 shadow-card sm:p-8">
          <span className="mb-4 inline-flex h-10 w-10 items-center justify-center rounded-md bg-brand-50 text-brand-700">
            <Lock className="h-5 w-5" aria-hidden="true" />
          </span>
          <h1 className="text-2xl font-semibold tracking-tight text-ink">Admin sign in</h1>
          <p className="mt-1.5 text-sm text-ink-soft">
            Sign in with your shop admin account to manage products and stock.
          </p>

          {!configured && (
            <div role="alert" className="mt-5 flex gap-3 rounded-md border border-warning-500/30 bg-warning-50 p-3 text-sm text-warning-700">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <div>
                <p className="font-semibold">Supabase is not configured</p>
                <p className="mt-0.5">
                  Add <code className="rounded bg-surface-raised px-1 py-0.5">VITE_SUPABASE_URL</code> and{' '}
                  <code className="rounded bg-surface-raised px-1 py-0.5">VITE_SUPABASE_ANON_KEY</code> to your{' '}
                  <code className="rounded bg-surface-raised px-1 py-0.5">.env</code> file, then restart the dev server.
                </p>
              </div>
            </div>
          )}

          {error && (
            <div role="alert" className="mt-5 flex items-start gap-2 rounded-md border border-danger-500/30 bg-danger-50 p-3 text-sm text-danger-700">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} noValidate className="mt-5 space-y-4" aria-label="Admin sign in">
            <Input
              label="Email"
              type="email"
              name="email"
              autoComplete="email"
              placeholder="admin@example.com"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              required
              disabled={!configured || submitting}
            />
            <Input
              label="Password"
              type="password"
              name="password"
              autoComplete="current-password"
              placeholder="Your password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              required
              disabled={!configured || submitting}
            />
            <Button type="submit" fullWidth size="lg" loading={submitting} disabled={!configured}>
              {submitting ? 'Signing in…' : 'Sign in'}
            </Button>
          </form>
        </div>

        <div className="mt-6 text-center">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 rounded-sm text-sm font-medium text-ink-soft transition-colors hover:text-brand-700"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Back to the website
          </Link>
        </div>
      </div>
    </div>
  );
}
