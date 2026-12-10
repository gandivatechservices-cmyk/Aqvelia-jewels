import { paymentsService } from "utility/services/payments";
import { openRazorpayCheckout } from "utility/razorpay";

/**
 * Takes the shopper through payment for an order with whichever gateway the backend is set up for.
 * Stripe sends the browser to its hosted page; Razorpay opens its popup here and then sends the browser
 * to the success page (with the signed proof for the backend to verify) or to the cancel page.
 */
export async function payForOrder(orderId: string): Promise<void> {
  const clientOrigin = typeof window !== "undefined" ? window.location.origin : undefined;
  const session = await paymentsService.createCheckoutSession(orderId, clientOrigin);

  if (session.provider === "razorpay") {
    const result = await openRazorpayCheckout(session.razorpay);
    if (result.status === "dismissed") {
      window.location.assign(`/checkout/cancel?orderId=${encodeURIComponent(orderId)}`);
      return;
    }
    const params = new URLSearchParams({
      orderId,
      razorpay_order_id: result.proof.razorpayOrderId,
      razorpay_payment_id: result.proof.razorpayPaymentId,
      razorpay_signature: result.proof.razorpaySignature,
    });
    window.location.assign(`/checkout/success?${params.toString()}`);
    return;
  }

  if (!session.url) {
    throw new Error("Payment gateway did not return a checkout link. Please try again.");
  }
  // Cart is kept intact until payment is confirmed. If the customer backs out, items stay in the basket.
  window.location.href = session.url;
}
