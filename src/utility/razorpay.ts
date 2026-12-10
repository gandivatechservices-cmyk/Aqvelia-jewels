import type { RazorpayCheckoutPayload, RazorpayPaymentProof } from "utility/services/payments";

type RazorpaySuccessResponse = {
  razorpay_order_id: string;
  razorpay_payment_id: string;
  razorpay_signature: string;
};

type RazorpayOptions = {
  key: string;
  order_id: string;
  amount: number;
  currency: string;
  name: string;
  description: string;
  prefill?: { name?: string; email?: string; contact?: string };
  theme?: { color?: string };
  handler: (response: RazorpaySuccessResponse) => void;
  modal?: { ondismiss?: () => void };
};

declare global {
  interface Window {
    Razorpay?: new (options: RazorpayOptions) => { open: () => void };
  }
}

const CHECKOUT_SCRIPT_URL = "https://checkout.razorpay.com/v1/checkout.js";

let scriptLoading: Promise<void> | null = null;

/** Loads Razorpay's checkout script once; later calls reuse it. */
function loadRazorpayScript(): Promise<void> {
  if (typeof window === "undefined") return Promise.reject(new Error("Razorpay can only run in the browser."));
  if (window.Razorpay) return Promise.resolve();
  if (scriptLoading) return scriptLoading;

  scriptLoading = new Promise<void>((resolve, reject) => {
    const script = document.createElement("script");
    script.src = CHECKOUT_SCRIPT_URL;
    script.async = true;
    script.onload = () => resolve();
    script.onerror = () => {
      scriptLoading = null; // allow a retry
      reject(new Error("Could not load the payment window. Check your connection and try again."));
    };
    document.body.appendChild(script);
  });
  return scriptLoading;
}

export type RazorpayResult =
  | { status: "paid"; proof: RazorpayPaymentProof }
  | { status: "dismissed" };

/** Opens Razorpay's popup and resolves when the shopper pays or closes it. */
export async function openRazorpayCheckout(payload: RazorpayCheckoutPayload): Promise<RazorpayResult> {
  await loadRazorpayScript();
  const Razorpay = window.Razorpay;
  if (!Razorpay) throw new Error("The payment window is unavailable. Please try again.");

  return new Promise<RazorpayResult>((resolve) => {
    const checkout = new Razorpay({
      key: payload.keyId,
      order_id: payload.orderId,
      amount: payload.amount,
      currency: payload.currency,
      name: payload.name,
      description: payload.description,
      prefill: payload.prefill,
      theme: { color: "#024830" },
      handler: (response) =>
        resolve({
          status: "paid",
          proof: {
            razorpayOrderId: response.razorpay_order_id,
            razorpayPaymentId: response.razorpay_payment_id,
            razorpaySignature: response.razorpay_signature,
          },
        }),
      modal: { ondismiss: () => resolve({ status: "dismissed" }) },
    });
    checkout.open();
  });
}
