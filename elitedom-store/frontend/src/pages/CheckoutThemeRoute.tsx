import { CheckoutPage } from "@/pages/CheckoutPage";
import { DemoCheckoutPage } from "@/pages/DemoCheckoutPage";
export function CheckoutRoute() {
  return import.meta.env.VITE_STATIC_PREVIEW === "true" ? <DemoCheckoutPage /> : <CheckoutPage />;
}
