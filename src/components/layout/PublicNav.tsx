import { NavLink } from 'react-router-dom';
import { cn } from '@/lib/cn';
import { publicNavItems } from './navigation';

export interface PublicNavProps {
  orientation?: 'horizontal' | 'vertical';
  onNavigate?: () => void;
  className?: string;
}

/** Reusable public site navigation. Never lists admin routes. */
export function PublicNav({ orientation = 'horizontal', onNavigate, className }: PublicNavProps) {
  return (
    <nav aria-label="Main navigation" className={className}>
      <ul
        className={cn(
          orientation === 'horizontal' ? 'flex items-center gap-1' : 'flex flex-col gap-1',
        )}
      >
        {publicNavItems.map((item) => (
          <li key={item.to}>
            <NavLink
              to={item.to}
              end={item.end}
              onClick={onNavigate}
              className={({ isActive }) =>
                cn(
                  'block rounded-md px-3 py-2 text-sm font-medium transition-colors',
                  isActive
                    ? 'bg-brand-50 text-brand-800'
                    : 'text-ink-soft hover:bg-surface-muted hover:text-ink',
                )
              }
            >
              {item.label}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  );
}
