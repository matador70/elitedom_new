import { PREVIEW_PRODUCTS } from "@/lib/preview-catalog";
import type { CartItem } from "@/types/store";
const KEY = "elitedom-v51-demo-cart";
export function readPreviewCart(): CartItem[] {
  try {
    const values = JSON.parse(sessionStorage.getItem(KEY) ?? "{}") as Record<
      string,
      unknown
    >;
    return PREVIEW_PRODUCTS.flatMap((product, index) => {
      const quantity = Number(values[product.id]);
      return Number.isInteger(quantity) && quantity > 0 && quantity <= 100
        ? [{ product, quantity, serverItemId: index + 1 }]
        : [];
    });
  } catch {
    return [];
  }
}
export function changePreviewCart(productId: string, quantity: number) {
  const items = readPreviewCart();
  const values = Object.fromEntries(
    items.map((item) => [item.product.id, item.quantity]),
  );
  if (quantity > 0) values[productId] = Math.min(100, Math.floor(quantity));
  else delete values[productId];
  sessionStorage.setItem(KEY, JSON.stringify(values));
  window.dispatchEvent(new CustomEvent("elitedom:cart-updated"));
}
