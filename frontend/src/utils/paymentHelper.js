import { API } from '../api';

/**
 * Initiates an HDFC SmartGateway payment session.
 * - When HDFC credentials are configured in backend .env, redirects to HDFC's hosted payment page
 *   (or opens paymentUrl) and awaits verification on return.
 * - When running in local sandbox mock mode (no live keys yet), verifies the mock order cleanly.
 */
export async function initiateHdfcPayment({
  purpose = 'consultation',
  referenceId = '',
  amountInr,
  description = 'AstroJit Service Payment',
  returnUrl = window.location.href
}) {
  const session = await API.createHdfcPaymentSession({
    purpose,
    referenceId,
    amountInr,
    description,
    returnUrl
  });

  if (session.paymentUrl && !session.sandboxMock) {
    // Store pending orderId so return-URL handler can verify on redirect back
    try {
      sessionStorage.setItem('astrojit_pending_hdfc_order', session.orderId);
    } catch {}
    window.location.href = session.paymentUrl;
    return { redirected: true, orderId: session.orderId };
  }

  // Local sandbox mock mode verification
  const verified = await API.verifyHdfcPayment(session.orderId);
  return {
    redirected: false,
    sandboxMock: Boolean(verified.sandboxMock),
    paid: Boolean(verified.paid),
    orderId: session.orderId,
    payment: verified.payment
  };
}

/**
 * Checks if the user returned from an HDFC SmartGateway redirect and verifies the pending order.
 */
export async function checkPendingHdfcReturn() {
  let pendingOrderId = '';
  try {
    const params = new URLSearchParams(window.location.search);
    pendingOrderId = params.get('order_id') || sessionStorage.getItem('astrojit_pending_hdfc_order') || '';
  } catch {}
  if (!pendingOrderId) return null;

  try {
    const result = await API.verifyHdfcPayment(pendingOrderId);
    sessionStorage.removeItem('astrojit_pending_hdfc_order');
    return result;
  } catch (err) {
    return { paid: false, error: err.message };
  }
}
