import { lazy, Suspense, type ReactNode } from 'react'

/**
 * Lazy admin page entry points — keeps the admin bundle out of the initial
 * storefront chunk. All exports are components so fast-refresh stays happy.
 */
export const AdminDashboardPage = lazy(() => import('./dashboard').then((m) => ({ default: m.AdminDashboardPage })))
export const AdminAnalyticsPage = lazy(() => import('./analytics').then((m) => ({ default: m.AdminAnalyticsPage })))
export const AdminProductsPage = lazy(() => import('./products').then((m) => ({ default: m.AdminProductsPage })))
export const ProductFormPage = lazy(() => import('./product-form').then((m) => ({ default: m.ProductFormPage })))
export const AdminCatalogPage = lazy(() => import('./catalog').then((m) => ({ default: m.AdminCatalogPage })))
export const AdminInventoryPage = lazy(() => import('./inventory').then((m) => ({ default: m.AdminInventoryPage })))
export const AdminOrdersPage = lazy(() => import('./orders').then((m) => ({ default: m.AdminOrdersPage })))
export const AdminOrderDetailPage = lazy(() => import('./orders').then((m) => ({ default: m.AdminOrderDetailPage })))
export const AdminCustomersPage = lazy(() => import('./customers').then((m) => ({ default: m.AdminCustomersPage })))
export const AdminCustomerDetailPage = lazy(() => import('./customers').then((m) => ({ default: m.AdminCustomerDetailPage })))
export const AdminCouponsPage = lazy(() => import('./coupons').then((m) => ({ default: m.AdminCouponsPage })))
export const AdminReviewsPage = lazy(() => import('./reviews').then((m) => ({ default: m.AdminReviewsPage })))
export const AdminSupportPage = lazy(() => import('./support').then((m) => ({ default: m.AdminSupportPage })))
export const AdminTicketDetailPage = lazy(() => import('./support').then((m) => ({ default: m.AdminTicketDetailPage })))
export const AdminSettingsPage = lazy(() => import('./settings').then((m) => ({ default: m.AdminSettingsPage })))

export function AdminSuspense({ children }: { children: ReactNode }) {
  return (
    <Suspense
      fallback={
        <div className="flex items-center justify-center py-24" role="status" aria-label="Loading">
          <span className="h-8 w-8 animate-spin rounded-full border-2 border-border border-t-primary" />
        </div>
      }
    >
      {children}
    </Suspense>
  )
}
