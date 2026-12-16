import { NavLink } from 'react-router-dom';
import { cn } from '@/lib/cn';
import { adminNavItems } from './navigation';

export interface AdminNavProps {
  /** Close the mobile drawer after a link is used. */
  onNavigate?: () => void;
  /** Show icons only, with a tooltip and screen-reader label on each link. */
  collapsed?: boolean;
  className?: string;
}

/** Admin sidebar navigation with active menu indicators. */
export function AdminNav({ onNavigate, collapsed = false, className }: AdminNavProps) {
  return (
    <nav aria-label="Admin navigation" className={className}>
      <ul className="flex flex-col gap-1">
        {adminNavItems.map(({ to, label, icon: Icon }) => (
          <li key={to}>
            <NavLink
              to={to}
              onClick={onNavigate}
              title={collapsed ? label : undefined}
              aria-label={collapsed ? label : undefined}
              className={({ isActive }) =>
                cn(
                  'relative flex items-center rounded-lg text-sm font-medium transition-colors duration-150',
                  'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-300',
                  collapsed ? 'justify-center px-0 py-3' : 'gap-3 px-3 py-2.5',
                  isActive
                    ? 'bg-brand-600 text-white shadow-soft'
                    : 'text-brand-100/75 hover:bg-white/10 hover:text-white',
                )
              }
            >
              <Icon className="h-[18px] w-[18px] shrink-0" aria-hidden="true" />
              {collapsed ? (
                <span className="sr-only">{label}</span>
              ) : (
                <span className="truncate">{label}</span>
              )}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  );
}
