import { createBrowserRouter } from "react-router-dom";
import { NotFoundPage } from "@/pages/NotFoundPage";
import { storefrontRoutes } from "@/routes/storefront";
import { authRoutes } from "@/routes/auth";
import { accountRoutes } from "@/routes/account";
import { businessRoutes } from "@/routes/business";
import { adminRoutes } from "@/routes/admin";

export const router = createBrowserRouter([
  ...storefrontRoutes,
  ...authRoutes,
  ...accountRoutes,
  ...businessRoutes,
  ...adminRoutes,
  { path: "*", element: <NotFoundPage /> },
]);
