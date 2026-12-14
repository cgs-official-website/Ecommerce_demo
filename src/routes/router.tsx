import type { ReactElement } from 'react'
import { createBrowserRouter } from 'react-router-dom'
import { AppLayout } from '@/components/layout/AppLayout'
import { AdminLayout } from '@/components/admin/admin-layout'
import { RequireAuth, AdminRoute } from '@/components/auth/guards'
import { HomePage } from '@/pages/home'
import { ProductsPage, SearchPage } from '@/pages/products'
import { ProductDetailPage } from '@/pages/product-detail'
import { CartPage } from '@/pages/cart'
import { WishlistPage } from '@/pages/wishlist'
import { CheckoutPage } from '@/pages/checkout'
import { OrderPage } from '@/pages/order'
import { AccountLayout, AccountOverview, AccountOrders, AccountAddresses, AccountProfile, AccountSupport } from '@/pages/account'
import { HelpPage, FaqPage, ContactPage } from '@/pages/support'
import { SupportPage } from '@/pages/support-page'
import { LoginPage } from '@/pages/login'
import { DesignSystemPage } from '@/pages/design-system'
import { NotFoundPage } from '@/pages/not-found'
import {
  AdminSuspense,
  AdminDashboardPage,
  AdminAnalyticsPage,
  AdminProductsPage,
  ProductFormPage,
  AdminCatalogPage,
  AdminInventoryPage,
  AdminOrdersPage,
  AdminOrderDetailPage,
  AdminCustomersPage,
  AdminCustomerDetailPage,
  AdminCouponsPage,
  AdminReviewsPage,
  AdminSupportPage,
  AdminTicketDetailPage,
  AdminSettingsPage,
} from '@/pages/admin/lazy-pages'

const wrap = (el: ReactElement) => <AdminSuspense>{el}</AdminSuspense>

export const router = createBrowserRouter([
  {
    element: <AppLayout />,
    children: [
      { path: '/', element: <HomePage /> },
      { path: '/products', element: <ProductsPage /> },
      { path: '/category/:slug', element: <ProductsPage /> },
      { path: '/search', element: <SearchPage /> },
      { path: '/product/:slug', element: <ProductDetailPage /> },
      { path: '/cart', element: <CartPage /> },
      { path: '/wishlist', element: <WishlistPage /> },
      { path: '/checkout', element: <CheckoutPage /> },
      { path: '/order/:id', element: <OrderPage /> },
      { path: '/login', element: <LoginPage /> },
      {
        path: '/account',
        element: (
          <RequireAuth>
            <AccountLayout />
          </RequireAuth>
        ),
        children: [
          { index: true, element: <AccountOverview /> },
          { path: 'orders', element: <AccountOrders /> },
          { path: 'addresses', element: <AccountAddresses /> },
          { path: 'support', element: <AccountSupport /> },
          { path: 'profile', element: <AccountProfile /> },
        ],
      },
      { path: '/support', element: <SupportPage /> },
      { path: '/help', element: <HelpPage /> },
      { path: '/faq', element: <FaqPage /> },
      { path: '/contact', element: <ContactPage /> },
      // Development-only design system preview — excluded from production nav.
      { path: '/design-system', element: <DesignSystemPage /> },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
  {
    path: '/admin',
    element: (
      <AdminRoute>
        <AdminLayout />
      </AdminRoute>
    ),
    children: [
      { index: true, element: wrap(<AdminDashboardPage />) },
      { path: 'dashboard', element: wrap(<AdminDashboardPage />) },
      { path: 'analytics', element: wrap(<AdminAnalyticsPage />) },
      { path: 'products', element: wrap(<AdminProductsPage />) },
      { path: 'products/new', element: wrap(<ProductFormPage />) },
      { path: 'products/:id/edit', element: wrap(<ProductFormPage />) },
      { path: 'categories', element: wrap(<AdminCatalogPage />) },
      { path: 'brands', element: wrap(<AdminCatalogPage />) },
      { path: 'inventory', element: wrap(<AdminInventoryPage />) },
      { path: 'orders', element: wrap(<AdminOrdersPage />) },
      { path: 'orders/:id', element: wrap(<AdminOrderDetailPage />) },
      { path: 'customers', element: wrap(<AdminCustomersPage />) },
      { path: 'customers/:id', element: wrap(<AdminCustomerDetailPage />) },
      { path: 'coupons', element: wrap(<AdminCouponsPage />) },
      { path: 'reviews', element: wrap(<AdminReviewsPage />) },
      { path: 'support', element: wrap(<AdminSupportPage />) },
      { path: 'support/:id', element: wrap(<AdminTicketDetailPage />) },
      { path: 'settings', element: wrap(<AdminSettingsPage />) },
    ],
  },
])
