import type { RouteObject } from "react-router-dom";
import { AdminCompletenessPage } from "@/pages/admin/AdminCompletenessPage";
import { AdminEntryPage } from "@/pages/admin/AdminDirectoryPage";
import { AdminPlatformPage } from "@/pages/admin/AdminPlatformPage";
import { AdminSecureRoute } from "@/pages/admin/AdminSecureRoute";
import { AdminThemeRoute } from "@/pages/admin/AdminThemeRoute";
import { LaunchControlPage } from "@/pages/admin/LaunchControlPage";

export const adminRoutes: RouteObject[] = [
  { path: "/admin", element: <AdminEntryPage /> },
  { path: "/admin/payments", element: <AdminSecureRoute permission="payments.view"><AdminPlatformPage kind="payments" /></AdminSecureRoute> },
  { path: "/admin/inventory", element: <AdminSecureRoute permission="inventory.view"><AdminCompletenessPage kind="inventory" /></AdminSecureRoute> },
  { path: "/admin/suppliers", element: <AdminSecureRoute permission="suppliers.view"><AdminCompletenessPage kind="suppliers" /></AdminSecureRoute> },
  { path: "/admin/dropshipping", element: <AdminSecureRoute permission="suppliers.view"><AdminCompletenessPage kind="dropshipping" /></AdminSecureRoute> },
  { path: "/admin/reports", element: <AdminSecureRoute permission="reports.view"><AdminCompletenessPage kind="reports" /></AdminSecureRoute> },
  { path: "/admin/catalog", element: <AdminSecureRoute permission="catalog.view"><AdminCompletenessPage kind="catalog" /></AdminSecureRoute> },
  { path: "/admin/integrations", element: <AdminSecureRoute permission="integrations.view"><AdminPlatformPage kind="integrations" /></AdminSecureRoute> },
  {
    path: "/admin/launch",
    element: <AdminThemeRoute><LaunchControlPage /></AdminThemeRoute>,
  },
];
