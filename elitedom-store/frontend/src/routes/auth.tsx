import type { RouteObject } from "react-router-dom";
import { AuthPage } from "@/pages/AuthPage";
import { RecoverySentPage } from "@/pages/RecoverySentPage";

export const authRoutes: RouteObject[] = [
  { path: "/auth", element: <AuthPage mode="sign-in" /> },
  { path: "/auth/create", element: <AuthPage mode="create" /> },
  { path: "/auth/otp", element: <AuthPage mode="otp" /> },
  { path: "/auth/forgot", element: <AuthPage mode="forgot" /> },
  { path: "/auth/reset", element: <AuthPage mode="reset" /> },
  { path: "/auth/recovery-sent", element: <RecoverySentPage /> },
];
