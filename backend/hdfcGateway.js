const crypto = require('crypto');

function getHdfcConfig() {
  const env = process.env.HDFC_PG_ENV || 'sandbox';
  const baseUrl = (
    process.env.HDFC_PG_BASE_URL ||
    (env === 'production' ? 'https://smartgateway.hdfcbank.com' : 'https://smartgatewayuat.hdfcbank.com')
  ).replace(/\/+$/, '');
  const merchantId = process.env.HDFC_PG_MERCHANT_ID || '';
  const clientId = process.env.HDFC_PG_CLIENT_ID || '';
  const apiKey = process.env.HDFC_PG_API_KEY || '';
  const responseKey = process.env.HDFC_PG_RESPONSE_KEY || '';
  const returnUrl = process.env.HDFC_PG_RETURN_URL || 'http://localhost:3005/';

  const configured = Boolean(
    merchantId &&
    apiKey &&
    !merchantId.startsWith('your_') &&
    !apiKey.startsWith('your_')
  );

  return { env, baseUrl, merchantId, clientId, apiKey, responseKey, returnUrl, configured };
}

function buildAuthHeaders(cfg, customerId = '') {
  const basicToken = Buffer.from(`${cfg.apiKey}:`).toString('base64');
  const headers = {
    Authorization: `Basic ${basicToken}`,
    'Content-Type': 'application/json',
    'x-merchantid': cfg.merchantId
  };
  if (customerId) headers['x-routing-id'] = String(customerId);
  return headers;
}

/**
 * Creates an HDFC SmartGateway hosted payment session.
 * Falls back to a safe local sandbox mock when HDFC credentials are not configured yet.
 */
async function createHdfcSession({
  orderId,
  amountInr,
  customerId,
  customerEmail = '',
  customerPhone = '',
  firstName = '',
  description = 'AstroJit Service',
  returnUrl = ''
}) {
  const cfg = getHdfcConfig();
  const formattedAmount = Number(amountInr).toFixed(2);

  if (!cfg.configured) {
    return {
      sandboxMock: true,
      orderId,
      status: 'CREATED',
      paymentUrl: null,
      message: 'HDFC SmartGateway credentials not configured yet; running in local sandbox mock mode.'
    };
  }

  const payload = {
    order_id: orderId,
    amount: formattedAmount,
    currency: 'INR',
    customer_id: String(customerId || 'guest'),
    customer_email: customerEmail || undefined,
    customer_phone: customerPhone || undefined,
    first_name: firstName || undefined,
    payment_page_client_id: cfg.clientId || cfg.merchantId,
    action: 'paymentPage',
    return_url: returnUrl || cfg.returnUrl,
    description
  };

  const res = await fetch(`${cfg.baseUrl}/session`, {
    method: 'POST',
    headers: buildAuthHeaders(cfg, customerId),
    body: JSON.stringify(payload)
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data?.error_message || data?.message || `HDFC session creation failed (${res.status})`);
  }

  return {
    sandboxMock: false,
    orderId: data.order_id || orderId,
    status: data.status || 'CREATED',
    paymentUrl: data?.payment_links?.web || data?.payment_links?.mobile || null,
    sdkPayload: data?.sdk_payload || null,
    raw: data
  };
}

/**
 * Queries HDFC SmartGateway Order Status API (authoritative server-side verification).
 */
async function getHdfcOrderStatus(orderId, customerId = '') {
  const cfg = getHdfcConfig();
  if (!cfg.configured) {
    return {
      sandboxMock: true,
      orderId,
      status: 'CHARGED',
      paid: true,
      transactionId: `MOCK_HDFC_${Date.now()}`
    };
  }

  const res = await fetch(`${cfg.baseUrl}/orders/${encodeURIComponent(orderId)}`, {
    method: 'GET',
    headers: buildAuthHeaders(cfg, customerId)
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data?.error_message || data?.message || `HDFC order status failed (${res.status})`);
  }

  const status = String(data.status || '').toUpperCase();
  return {
    sandboxMock: false,
    orderId: data.order_id || orderId,
    status,
    paid: status === 'CHARGED',
    transactionId: data.txn_id || data.gateway_reference_id || null,
    paymentMethod: data.payment_method || null,
    raw: data
  };
}

/**
 * Verifies HDFC SmartGateway HMAC-SHA256 signature on callback/webhook payloads.
 */
function verifyHdfcSignature(params = {}, providedSignature = '') {
  const cfg = getHdfcConfig();
  if (!cfg.responseKey || !providedSignature) return false;

  const filteredKeys = Object.keys(params)
    .filter((k) => k !== 'signature' && k !== 'signature_algorithm' && params[k] !== undefined && params[k] !== null)
    .sort();

  const encoded = filteredKeys
    .map((k) => `${encodeURIComponent(k)}=${encodeURIComponent(String(params[k]))}`)
    .join('&');

  const computed = crypto
    .createHmac('sha256', cfg.responseKey)
    .update(encoded)
    .digest('base64');

  try {
    return crypto.timingSafeEqual(Buffer.from(computed), Buffer.from(String(providedSignature)));
  } catch {
    return false;
  }
}

module.exports = {
  getHdfcConfig,
  createHdfcSession,
  getHdfcOrderStatus,
  verifyHdfcSignature
};
