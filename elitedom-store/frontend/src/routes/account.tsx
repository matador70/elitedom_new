import type { RouteObject } from "react-router-dom";
import { WarrantyPage } from "@/pages/WarrantyPage";
import { AccountEntryPage, AccountOrderDetailPage, AccountOrdersPage } from "@/pages/AccountOrdersPage";

export const accountRoutes: RouteObject[] = [
  { path: "/account", element: <AccountEntryPage /> },
  { path: "/account/orders", element: <AccountOrdersPage /> },
  { path: "/account/orders/:orderId", element: <AccountOrderDetailPage /> },
  { path: "/account/warranty", element: <WarrantyPage /> },
];
