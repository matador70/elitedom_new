import { ApiError } from "@/lib/api";
import { requestJson } from "@/lib/http-client";
import type { CustomerSession } from "@/types/store";

export type AccountOrder = {
  id: number;
  name: string;
  state: string;
  payment_status: string;
  amount_subtotal: string | number;
  amount_shipping: string | number;
  amount_tax: string | number;
  amount_total: string | number;
  currency: string;
  shipping_address: string;
  shipping_governorate?: string | null;
  created_at: string;
  order_lines: Array<{
    id: number;
    product_id: number;
    quantity: number;
    unit_price: string | number;
    line_total: string | number;
  }>;
};

export type LoyaltyBalance = {
  points_balance: number;
  redeemable_value_egp: string | number;
};

export type LoyaltyHistoryItem = {
  id: number;
  points_delta: number;
  transaction_type: string;
  reference_order_id?: number | null;
  description?: string | null;
  created_at: string;
};

async function authenticatedRequest<T>(path: string, session: CustomerSession): Promise<T> {
  return requestJson<T>(path, ApiError, {
    offline: "The Elitedom service is currently unreachable.",
    failed: "We could not load your account data.",
  }, { cache: "no-store" }, session.accessToken);
}

export async function fetchCustomerOrders(session: CustomerSession, limit = 50) {
  return authenticatedRequest<{ orders: AccountOrder[]; total_count: number; page: number; limit: number }>(
    `/orders?limit=${limit}`,
    session,
  );
}

export async function fetchLoyaltyBalance(session: CustomerSession) {
  return authenticatedRequest<LoyaltyBalance>("/loyalty/balance", session);
}

export async function fetchLoyaltyHistory(session: CustomerSession, limit = 30) {
  return authenticatedRequest<{ transactions: LoyaltyHistoryItem[]; total_count: number; page: number; limit: number }>(
    `/loyalty/history?limit=${limit}`,
    session,
  );
}
