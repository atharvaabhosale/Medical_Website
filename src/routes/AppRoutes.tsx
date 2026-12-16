import { lazy, Suspense } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { AdminLayout } from '@/components/layout/AdminLayout';
import { PageLoading } from '@/components/layout/PageLoading';
import { PublicLayout } from '@/components/layout/PublicLayout';
import { ProtectedRoute } from './ProtectedRoute';

// Public pages
const HomePage = lazy(() => import('@/pages/public/HomePage'));
const ProductsPage = lazy(() => import('@/pages/public/ProductsPage'));
const ProductDetailPage = lazy(() => import('@/pages/public/ProductDetailPage'));
const CategoryPage = lazy(() => import('@/pages/public/CategoryPage'));
const AboutPage = lazy(() => import('@/pages/public/AboutPage'));
const ContactPage = lazy(() => import('@/pages/public/ContactPage'));
const NotFoundPage = lazy(() => import('@/pages/public/NotFoundPage'));

// Admin pages
const AdminLoginPage = lazy(() => import('@/pages/admin/AdminLoginPage'));
const DashboardPage = lazy(() => import('@/pages/admin/DashboardPage'));
const ProductsAdminPage = lazy(() => import('@/pages/admin/ProductsAdminPage'));
const CategoriesAdminPage = lazy(() => import('@/pages/admin/CategoriesAdminPage'));
const InventoryPage = lazy(() => import('@/pages/admin/InventoryPage'));
const BatchesPage = lazy(() => import('@/pages/admin/BatchesPage'));
const ExpiryPage = lazy(() => import('@/pages/admin/ExpiryPage'));
const ImportExportPage = lazy(() => import('@/pages/admin/ImportExportPage'));
const ReportsPage = lazy(() => import('@/pages/admin/ReportsPage'));
const SettingsPage = lazy(() => import('@/pages/admin/SettingsPage'));

export function AppRoutes() {
  return (
    <Routes>
      {/* Public website */}
      <Route element={<PublicLayout />}>
        <Route index element={<HomePage />} />
        <Route path="products" element={<ProductsPage />} />
        <Route path="products/:slug" element={<ProductDetailPage />} />
        <Route path="categories/:slug" element={<CategoryPage />} />
        <Route path="about" element={<AboutPage />} />
        <Route path="contact" element={<ContactPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Route>

      {/* Admin sign in: standalone screen, no admin layout */}
      <Route
        path="/admin/login"
        element={
          <Suspense fallback={<PageLoading fullScreen label="Loading sign in…" />}>
            <AdminLoginPage />
          </Suspense>
        }
      />

      {/* Admin area: Supabase session required for every child route */}
      <Route path="/admin" element={<ProtectedRoute />}>
        <Route element={<AdminLayout />}>
          <Route index element={<Navigate to="/admin/dashboard" replace />} />
          <Route path="dashboard" element={<DashboardPage />} />
          <Route path="products" element={<ProductsAdminPage />} />
          <Route path="categories" element={<CategoriesAdminPage />} />
          <Route path="inventory" element={<InventoryPage />} />
          <Route path="batches" element={<BatchesPage />} />
          <Route path="expiry" element={<ExpiryPage />} />
          <Route path="import-export" element={<ImportExportPage />} />
          <Route path="reports" element={<ReportsPage />} />
          <Route path="settings" element={<SettingsPage />} />
          <Route path="*" element={<Navigate to="/admin/dashboard" replace />} />
        </Route>
      </Route>
    </Routes>
  );
}
