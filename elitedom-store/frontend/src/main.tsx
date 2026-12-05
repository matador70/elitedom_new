import { StrictMode, Suspense } from "react";
import { createRoot } from "react-dom/client";
import { RouterProvider } from "react-router-dom";
import { applyTheme, readTheme } from "@/lib/theme";
import { router } from "@/router";
import "@/styles/globals.css";
import "@/styles/fonts.css";
import "@/styles/p14-responsive.css";
import "@/styles/figma-surfaces.css";
import "@/styles/theme-hardening.css";
import "@/styles/p19-fixes.css";
import "@/styles/p20-completeness.css";
import "@/styles/storefront-commerce-hardening.css";
import "@/styles/v5-glass.css";
import "@/styles/v8-storefront.css";
import "@/styles/retail-refinement.css";
import "@/styles/research-ux.css";
import { clientEnv } from "@/lib/env";
import { setStoreSeo } from "@/lib/store-seo";
import { readStoreLocale, applyStoreLocale } from "@/hooks/useStoreLocale";

const root = document.getElementById("root");

if (!root) {
  throw new Error("Elitedom frontend root element was not found.");
}

applyTheme(readTheme());
applyStoreLocale(readStoreLocale());
let currentSeoPath = router.state.location.pathname;
setStoreSeo(currentSeoPath);
router.subscribe(({ location }) => {
  if (location.pathname !== currentSeoPath) {
    currentSeoPath = location.pathname;
    setStoreSeo(currentSeoPath);
  }
});
if (clientEnv.staticPreview) {
  if (!document.querySelector('meta[name="robots"]')) {
    const robots = document.createElement("meta"); robots.name = "robots"; robots.content = "noindex,nofollow"; document.head.append(robots);
  }
  const policy = document.createElement("meta"); policy.httpEquiv = "Content-Security-Policy"; policy.content = "connect-src 'none'; form-action 'none'; object-src 'none'"; document.head.append(policy);
}

createRoot(root).render(
  <StrictMode>
    {clientEnv.staticPreview ? <aside className="el-demo-notice">ELITEDOM — DEMO PREVIEW / معاينة تجريبية · No orders or payments · Prices and availability pending</aside> : null}
    <Suspense fallback={<p className="el-route-loading" role="status">Loading… / جارٍ التحميل…</p>}><RouterProvider router={router} /></Suspense>
  </StrictMode>,
);
