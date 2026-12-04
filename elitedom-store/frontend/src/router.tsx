import { PreviewUnavailablePage } from "@/pages/PreviewUnavailablePage";
import { lazy } from "react";
import { createBrowserRouter, createHashRouter } from "react-router-dom";
const AuthPage = lazy(async () => ({
  default: (await import("@/pages/AuthPage")).AuthPage,
}));
const BusinessLandingPage = lazy(async () => ({
  default: (await import("@/pages/B2BPage")).BusinessLandingPage,
}));
const BusinessRfqPage = lazy(async () => ({
  default: (await import("@/pages/B2BPage")).BusinessRfqPage,
}));
const CartPage = lazy(async () => ({ default: (await import("@/pages/CartPage")).CartPage }));
const CatalogPage = lazy(async () => ({ default: (await import("@/pages/CatalogPage")).CatalogPage }));
const CheckoutRoute = lazy(async () => ({ default: (await import("@/pages/CheckoutThemeRoute")).CheckoutRoute }));
import { HomePage } from "@/pages/HomePage";
import { NotFoundPage } from "@/pages/NotFoundPage";
const ProductDetailPage = lazy(async () => ({ default: (await import("@/pages/ProductDetailPage")).ProductDetailPage }));
const RecoverySentPage = lazy(async () => ({
  default: (await import("@/pages/RecoverySentPage")).RecoverySentPage,
}));
const WarrantyPage = lazy(async () => ({
  default: (await import("@/pages/WarrantyPage")).WarrantyPage,
}));
const AccountEntryPage = lazy(async () => ({
  default: (await import("@/pages/AccountOrdersPage")).AccountEntryPage,
}));
const AccountOrderDetailPage = lazy(async () => ({
  default: (await import("@/pages/AccountOrdersPage")).AccountOrderDetailPage,
}));
const AccountOrdersPage = lazy(async () => ({
  default: (await import("@/pages/AccountOrdersPage")).AccountOrdersPage,
}));
const AdminCompletenessPage = lazy(async () => ({
  default: (await import("@/pages/admin/AdminCompletenessPage"))
    .AdminCompletenessPage,
}));
const AdminEntryPage = lazy(async () => ({
  default: (await import("@/pages/admin/AdminDirectoryPage")).AdminEntryPage,
}));
const AdminPlatformPage = lazy(async () => ({
  default: (await import("@/pages/admin/AdminPlatformPage")).AdminPlatformPage,
}));
const AdminSecureRoute = lazy(async () => ({
  default: (await import("@/pages/admin/AdminSecureRoute")).AdminSecureRoute,
}));
const AdminThemeRoute = lazy(async () => ({
  default: (await import("@/pages/admin/AdminThemeRoute")).AdminThemeRoute,
}));
const LaunchControlPage = lazy(async () => ({
  default: (await import("@/pages/admin/LaunchControlPage")).LaunchControlPage,
}));

const StoreInfoPage = lazy(async () => ({
  default: (await import("@/pages/StoreInfoPage")).StoreInfoPage,
}));

const createStoreRouter =
  import.meta.env.VITE_STATIC_PREVIEW === "true"
    ? createHashRouter
    : createBrowserRouter;
const routes = [
  { path: "/", element: <HomePage /> },
  { path: "/catalog", element: <CatalogPage /> },
  { path: "/information/:topic", element: <StoreInfoPage /> },
  { path: "/products/:productId", element: <ProductDetailPage /> },
  { path: "/cart", element: <CartPage /> },
  { path: "/checkout", element: <CheckoutRoute /> },
  { path: "/auth", element: <AuthPage mode="sign-in" /> },
  { path: "/auth/create", element: <AuthPage mode="create" /> },
  { path: "/auth/otp", element: <AuthPage mode="otp" /> },
  { path: "/auth/forgot", element: <AuthPage mode="forgot" /> },
  { path: "/auth/reset", element: <AuthPage mode="reset" /> },
  { path: "/auth/recovery-sent", element: <RecoverySentPage /> },
  { path: "/account", element: <AccountEntryPage /> },
  { path: "/account/orders", element: <AccountOrdersPage /> },
  { path: "/account/orders/:orderId", element: <AccountOrderDetailPage /> },
  { path: "/account/warranty", element: <WarrantyPage /> },
  { path: "/business", element: <BusinessLandingPage /> },
  { path: "/business/rfq", element: <BusinessRfqPage /> },
  { path: "/business/rfq/:rfqCode", element: <BusinessRfqPage /> },
  { path: "/admin", element: <AdminEntryPage /> },
  {
    path: "/admin/payments",
    element: (
      <AdminSecureRoute permission="payments.view">
        <AdminPlatformPage kind="payments" />
      </AdminSecureRoute>
    ),
  },
  {
    path: "/admin/inventory",
    element: (
      <AdminSecureRoute permission="inventory.view">
        <AdminCompletenessPage kind="inventory" />
      </AdminSecureRoute>
    ),
  },
  {
    path: "/admin/suppliers",
    element: (
      <AdminSecureRoute permission="suppliers.view">
        <AdminCompletenessPage kind="suppliers" />
      </AdminSecureRoute>
    ),
  },
  {
    path: "/admin/dropshipping",
    element: (
      <AdminSecureRoute permission="suppliers.view">
        <AdminCompletenessPage kind="dropshipping" />
      </AdminSecureRoute>
    ),
  },
  {
    path: "/admin/reports",
    element: (
      <AdminSecureRoute permission="reports.view">
        <AdminCompletenessPage kind="reports" />
      </AdminSecureRoute>
    ),
  },
  {
    path: "/admin/catalog",
    element: (
      <AdminSecureRoute permission="catalog.view">
        <AdminCompletenessPage kind="catalog" />
      </AdminSecureRoute>
    ),
  },
  {
    path: "/admin/integrations",
    element: (
      <AdminSecureRoute permission="integrations.view">
        <AdminPlatformPage kind="integrations" />
      </AdminSecureRoute>
    ),
  },
  {
    path: "/admin/launch",
    element: (
      <AdminThemeRoute>
        <LaunchControlPage />
      </AdminThemeRoute>
    ),
  },
  { path: "*", element: <NotFoundPage /> },
];
export const router = createStoreRouter(
  import.meta.env.VITE_STATIC_PREVIEW === "true"
    ? routes.map((route) =>
        /^\/(auth|account|admin|business)(\/|$)/.test(route.path)
          ? { ...route, element: <PreviewUnavailablePage /> }
          : route,
      )
    : routes,
);
