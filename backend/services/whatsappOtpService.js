/**
 * Meta WhatsApp Cloud API OTP Service (Scoped to Login OTP & Forgot Password OTP)
 * Uses official Meta Graph API Authentication templates with built-in rate limiting.
 */

const otpCooldownMap = new Map(); // key: `${purpose}:${mobile}` -> timestamp ms
const otpHourlyMap = new Map();   // key: mobile -> number[] timestamps within last hour

const RESEND_COOLDOWN_MS = 60 * 1000;       // 60 seconds between resends
const MAX_OTPS_PER_HOUR = 5;                // Max 5 OTPs per mobile per hour
const ONE_HOUR_MS = 60 * 60 * 1000;

function getWhatsAppOtpConfig() {
  const enabled = String(process.env.WHATSAPP_OTP_ENABLED || 'false').toLowerCase() === 'true';
  const phoneNumberId = (process.env.WHATSAPP_PHONE_NUMBER_ID || '').trim();
  const accessToken = (process.env.WHATSAPP_ACCESS_TOKEN || '').trim();
  const templateName = (process.env.WHATSAPP_OTP_TEMPLATE_NAME || 'astrojit_auth_otp').trim();
  const langCode = (process.env.WHATSAPP_OTP_LANG_CODE || 'en_US').trim();
  const apiVersion = (process.env.WHATSAPP_API_VERSION || 'v21.0').trim();
  const defaultCountryCode = (process.env.WHATSAPP_OTP_DEFAULT_COUNTRY_CODE || '91').replace(/\D/g, '') || '91';
  const includeCopyButton = String(process.env.WHATSAPP_OTP_INCLUDE_COPY_BUTTON || 'true').toLowerCase() !== 'false';

  const configured = Boolean(phoneNumberId && accessToken);
  return {
    enabled,
    configured,
    live: enabled && configured,
    phoneNumberId,
    accessToken,
    templateName,
    langCode,
    apiVersion,
    defaultCountryCode,
    includeCopyButton,
  };
}

function isWhatsAppOtpLive() {
  return getWhatsAppOtpConfig().live;
}

function formatWhatsAppRecipient(rawMobile, defaultCountryCode = '91') {
  const digits = String(rawMobile || '').replace(/\D/g, '');
  if (!digits) return '';
  if (digits.length === 10) return `${defaultCountryCode}${digits}`;
  if (digits.length === 11 && digits.startsWith('0')) return `${defaultCountryCode}${digits.slice(1)}`;
  return digits;
}

function checkOtpRateLimit(mobile, purpose = 'login') {
  const digits = String(mobile || '').replace(/\D/g, '');
  if (!digits) return { allowed: true };

  const now = Date.now();
  const cooldownKey = `${purpose}:${digits}`;
  const lastSentAt = otpCooldownMap.get(cooldownKey) || 0;
  if (now - lastSentAt < RESEND_COOLDOWN_MS) {
    const waitSeconds = Math.ceil((RESEND_COOLDOWN_MS - (now - lastSentAt)) / 1000);
    return {
      allowed: false,
      retryAfterSeconds: waitSeconds,
      error: `Please wait ${waitSeconds} seconds before requesting another OTP.`,
    };
  }

  const recentTimestamps = (otpHourlyMap.get(digits) || []).filter((ts) => now - ts < ONE_HOUR_MS);
  if (recentTimestamps.length >= MAX_OTPS_PER_HOUR) {
    return {
      allowed: false,
      retryAfterSeconds: 300,
      error: 'Too many OTP requests for this mobile number. Please try again after some time.',
    };
  }

  return { allowed: true };
}

function recordOtpSend(mobile, purpose = 'login') {
  const digits = String(mobile || '').replace(/\D/g, '');
  if (!digits) return;
  const now = Date.now();
  otpCooldownMap.set(`${purpose}:${digits}`, now);
  const recent = (otpHourlyMap.get(digits) || []).filter((ts) => now - ts < ONE_HOUR_MS);
  recent.push(now);
  otpHourlyMap.set(digits, recent);
}

async function callMetaCloudApi(cfg, toNumber, components) {
  const url = `https://graph.facebook.com/${cfg.apiVersion}/${cfg.phoneNumberId}/messages`;
  const payload = {
    messaging_product: 'whatsapp',
    recipient_type: 'individual',
    to: toNumber,
    type: 'template',
    template: {
      name: cfg.templateName,
      language: { code: cfg.langCode },
      components,
    },
  };

  const resp = await fetch(url, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${cfg.accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(payload),
  });

  const data = await resp.json().catch(() => ({}));
  return { ok: resp.ok, status: resp.status, data };
}

/**
 * Send a 6-digit OTP via Meta WhatsApp Cloud API.
 * If WHATSAPP_OTP_ENABLED is false (dev mode), returns { sent: false, mode: 'demo' } without failing.
 */
async function sendWhatsAppOtp({ mobile, otp, purpose = 'login' }) {
  const cfg = getWhatsAppOtpConfig();

  if (!cfg.enabled) {
    return {
      sent: false,
      mode: 'demo',
      channel: 'demo',
      message: 'WhatsApp OTP is in demo mode (set WHATSAPP_OTP_ENABLED=true in backend/.env to send live WhatsApp OTPs).',
    };
  }

  if (!cfg.configured) {
    throw new Error('WhatsApp OTP is enabled but WHATSAPP_PHONE_NUMBER_ID or WHATSAPP_ACCESS_TOKEN is missing in backend/.env.');
  }

  const toNumber = formatWhatsAppRecipient(mobile, cfg.defaultCountryCode);
  if (!toNumber || toNumber.length < 11) {
    throw new Error('A valid 10-digit WhatsApp mobile number is required to receive OTP.');
  }

  const bodyComponent = {
    type: 'body',
    parameters: [{ type: 'text', text: String(otp) }],
  };

  const primaryComponents = cfg.includeCopyButton
    ? [
        bodyComponent,
        {
          type: 'button',
          sub_type: 'url',
          index: '0',
          parameters: [{ type: 'text', text: String(otp) }],
        },
      ]
    : [bodyComponent];

  let result = await callMetaCloudApi(cfg, toNumber, primaryComponents);

  // Automatic fallback: if template has no Copy Code button (Meta error 132000 / parameter mismatch), retry body-only
  if (!result.ok && cfg.includeCopyButton && result.data?.error?.code === 132000) {
    result = await callMetaCloudApi(cfg, toNumber, [bodyComponent]);
  }

  if (!result.ok) {
    const metaErr = result.data?.error?.error_user_msg || result.data?.error?.message || `Meta API HTTP ${result.status}`;
    console.error(`[WhatsApp OTP:${purpose}] Meta Cloud API error for ${toNumber}:`, result.data);
    throw new Error(`Could not deliver WhatsApp OTP (${metaErr}). Please ensure this number is active on WhatsApp.`);
  }

  const messageId = result.data?.messages?.[0]?.id || null;
  console.log(`[WhatsApp OTP:${purpose}] Delivered to +${toNumber} (wamid: ${messageId})`);
  return {
    sent: true,
    mode: 'whatsapp',
    channel: 'whatsapp',
    messageId,
    to: toNumber,
  };
}

module.exports = {
  getWhatsAppOtpConfig,
  isWhatsAppOtpLive,
  formatWhatsAppRecipient,
  checkOtpRateLimit,
  recordOtpSend,
  sendWhatsAppOtp,
};
