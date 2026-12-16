import type { LucideIcon } from 'lucide-react';
import {
  BarChart3,
  Boxes,
  CalendarClock,
  FileSpreadsheet,
  LayoutDashboard,
  Layers,
  Package,
  Settings,
  Tag,
} from 'lucide-react';

export interface PublicNavItem {
  to: string;
  label: string;
  /** Match the path exactly (used for the home link). */
  end?: boolean;
}

export interface AdminNavItem {
  to: string;
  label: string;
  icon: LucideIcon;
}

/** Links shown on the public website. Admin paths are never listed here. */
export const publicNavItems: PublicNavItem[] = [
  { to: '/', label: 'Home', end: true },
  { to: '/products', label: 'Products' },
  { to: '/about', label: 'About' },
  { to: '/contact', label: 'Contact' },
];

/** Links shown in the admin sidebar. */
export const adminNavItems: AdminNavItem[] = [
  { to: '/admin/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/admin/products', label: 'Products', icon: Package },
  { to: '/admin/categories', label: 'Categories', icon: Tag },
  { to: '/admin/inventory', label: 'Inventory', icon: Boxes },
  { to: '/admin/batches', label: 'Batches', icon: Layers },
  { to: '/admin/expiry', label: 'Expiry', icon: CalendarClock },
  { to: '/admin/import-export', label: 'Import / Export', icon: FileSpreadsheet },
  { to: '/admin/reports', label: 'Reports', icon: BarChart3 },
  { to: '/admin/settings', label: 'Settings', icon: Settings },
];

/** Label of the admin page that matches the current path. */
export function getAdminPageLabel(pathname: string): string {
  const match = adminNavItems.find(
    (item) => pathname === item.to || pathname.startsWith(`${item.to}/`),
  );
  return match?.label ?? 'Admin panel';
}
