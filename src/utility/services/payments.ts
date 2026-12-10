import { apiClient, type ApiResponse } from "utility/services/base";
import { API_ENDPOINTS } from "constants/apiEndpoints";
import type { Order } from "./orders";

const unwrap = async <T>(request: Promise<ApiResponse<T>>) => (await request).data;

/** What Razorpay's checkout popup needs, as prepared by the backend for one order. */
export type RazorpayCheckoutPayload = {
  keyId: string;
  /** Razorpay's own order id (not ours) */
  orderId: string;
  /** Smallest currency unit (paise for INR) */
  amount: number;
  currency: string;
  name: string;
  description: string;
  prefill: { name?: string; email?: string; contact?: string };
};

/** What Razorpay hands back after a successful payment — the backend checks the signature. */
export type RazorpayPaymentProof = {
  razorpayOrderId: string;
  razorpayPaymentId: string;
  razorpaySignature: string;
};

/** Which gateway the backend is configured for decides the shape of the answer. */
export type CheckoutSession =
  | { provider: "stripe"; url: string }
  | { provider: "razorpay"; razorpay: RazorpayCheckoutPayload };

/** Money taken through the payment gateway for one currency, in major units. */
export type GatewayRevenueByCurrency = {
  currency: string;
  gross: number;
  refunded: number;
  fees: number;
  /** gross − refunded − fees */
  net: number;
  /** Current balance (Stripe only; null for Razorpay) */
  available: number | null;
  pending: number | null;
};

export type GatewayRevenue = {
  provider: "stripe" | "razorpay";
  /** False for test-mode keys */
  livemode: boolean;
  currencies: GatewayRevenueByCurrency[];
  asOf: string;
  truncated: boolean;
};

export const paymentsService = {
  /** Admin: revenue straight from the payment gateway (the backend re-reads it at most once a minute). */
  getGatewayRevenue: () => unwrap(apiClient.get<ApiResponse<GatewayRevenue>>(API_ENDPOINTS.PAYMENTS.REVENUE)),

  createCheckoutSession: (orderId: string, clientOrigin?: string) =>
    unwrap(
      apiClient.post<ApiResponse<CheckoutSession>>(API_ENDPOINTS.PAYMENTS.CHECKOUT_SESSION, {
        orderId,
        clientOrigin,
      })
    ),

  verifySession: (orderId: string, sessionId?: string, razorpayProof?: RazorpayPaymentProof) =>
    unwrap(
      apiClient.post<ApiResponse<{ success: boolean; order: Order }>>(
        API_ENDPOINTS.PAYMENTS.VERIFY_SESSION,
        { orderId, sessionId, ...razorpayProof }
      )
    ),

  cancelSession: (orderId: string) =>
    unwrap(
      apiClient.post<ApiResponse<{ success: boolean }>>(API_ENDPOINTS.PAYMENTS.CANCEL_SESSION, {
        orderId,
      })
    ),
};
