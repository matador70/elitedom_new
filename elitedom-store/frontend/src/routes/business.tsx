import type { RouteObject } from "react-router-dom";
import { BusinessLandingPage, BusinessRfqPage } from "@/pages/B2BPage";

export const businessRoutes: RouteObject[] = [
  { path: "/business", element: <BusinessLandingPage /> },
  { path: "/business/rfq", element: <BusinessRfqPage /> },
  { path: "/business/rfq/:rfqCode", element: <BusinessRfqPage /> },
];
