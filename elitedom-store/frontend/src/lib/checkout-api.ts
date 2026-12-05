import { ApiError } from "@/lib/api";
import { clientEnv } from "@/lib/env";
import type { CheckoutDetails, CheckoutResult, CustomerSession } from "@/types/store";

export class CheckoutValidationError extends ApiError {
  constructor(public fieldNames: string[]) { super("Review the checkout fields.", 422); }
}

type CheckoutApiResponse = {
  order: {
    id: number;
    name: string;
  };
  payment_gateway_url?: string | null;
};

function checkoutPath(guestSessionId: string | null | undefined, session?: CustomerSession | null) {
  if (session) return "/orders/checkout";
  const normalized = (guestSessionId ?? "").trim();
  return normalized
    ? `/orders/checkout?session_id=${encodeURIComponent(normalized)}`
    : "/orders/checkout";
}

export type CheckoutQuote = {
  cart_id: number;
  estimated_delivery_date?: string | null;
  amount_subtotal: string;
  amount_shipping: string;
  amount_tax: string;
  amount_total: string;
  currency: string;
};

export async function fetchCheckoutQuote(
  governorate: string,
  session?: CustomerSession | null,
  guestSessionId?: string | null,
  signal?: AbortSignal,
): Promise<CheckoutQuote> {
  if (clientEnv.staticPreview) throw new ApiError("Demo preview: checkout is disabled.", 0);
  const params = new URLSearchParams({ governorate });
  if (!session && guestSessionId) params.set("session_id", guestSessionId);
  const response = await fetch(`${clientEnv.apiUrl}/orders/checkout/quote?${params}`, {
    credentials: "include",
    cache: "no-store",
    signal,
    headers: {
      Accept: "application/json",
      ...(session ? { Authorization: `Bearer ${session.accessToken}` } : {}),
    },
  });
  if (!response.ok) throw new ApiError("Could not calculate checkout totals.", response.status);
  const quote = await response.json() as CheckoutQuote;
  if (!Number.isSafeInteger(quote.cart_id) || quote.cart_id < 1 || quote.currency !== "EGP" || ![quote.amount_subtotal, quote.amount_shipping, quote.amount_tax, quote.amount_total].every(
    (value) => typeof value === "string" && /^\d+(\.\d{1,2})?$/.test(value),
  )) throw new ApiError("Invalid checkout quote.", 502);
  return quote;
}

export async function submitRoutedCheckout(
  details: CheckoutDetails,
  session?: CustomerSession | null,
  guestSessionId?: string | null,
): Promise<CheckoutResult & { orderId: number }> {
  if (clientEnv.staticPreview) throw new ApiError("Demo preview: orders are disabled.", 0);
  const paymentMethod =
    details.paymentMethod === "cash_on_delivery"
      ? "cod"
      : details.paymentMethod === "mobile_wallet"
        ? "mobile_wallet"
        : "credit_card";

  let response: Response;
  try {
    response = await fetch(`${clientEnv.apiUrl}${checkoutPath(guestSessionId, session)}`, {
      method: "POST",
      credentials: "include",
      cache: "no-store",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
        ...(session ? { Authorization: `Bearer ${session.accessToken}` } : {}),
      },
      body: JSON.stringify({
        customer_name: details.fullName,
        customer_email: details.email || null,
        customer_mobile: details.phone,
        shipping_address: details.shippingAddress,
        shipping_governorate: details.governorate,
        payment_method: paymentMethod,
        use_loyalty_points: details.useLoyaltyPoints,
        expected_total: details.expectedTotal,
        checkout_cart_id: details.checkoutCartId,
        notes: details.notes || null,
      }),
    });
  } catch {
    throw new ApiError("The Elitedom checkout service is currently unreachable.", 0);
  }

  if (!response.ok) {
    let message = "We could not place this order.";
    let fieldNames: string[] = [];
    try {
      const payload = await response.json() as {
        detail?: string | { message?: string } | Array<{ loc?: Array<string | number> }>;
        message?: string;
      };
      const fieldMap: Record<string, string> = { customer_name: "fullName", customer_email: "email", customer_mobile: "phone", shipping_address: "street", shipping_governorate: "governorate" };
      if (Array.isArray(payload.detail)) fieldNames = payload.detail.flatMap(item => { const name = String(item.loc?.at(-1) ?? ""); return fieldMap[name] ? [fieldMap[name]] : []; });
      message =
        (typeof payload.detail === "string" ? payload.detail : (!Array.isArray(payload.detail) ? payload.detail?.message : undefined)) ??
        payload.message ??
        message;
    } catch {
      // Keep the stable error for non-JSON gateway failures.
    }
    if (fieldNames.length) throw new CheckoutValidationError(fieldNames);
    throw new ApiError(message, response.status);
  }

  const result = await response.json() as CheckoutApiResponse;
  if (!Number.isInteger(result.order?.id) || result.order.id < 1 || typeof result.order.name !== "string" || !result.order.name.trim()) {
    throw new ApiError("Checkout completed without a valid order identity.", 502);
  }

  return {
    orderId: result.order.id,
    orderNumber: result.order.name,
    paymentGatewayUrl: result.payment_gateway_url ?? undefined,
    isOfflineFallback: false,
  };
}
