/**
 * Meta WhatsApp Cloud API OTP Service (Scoped to Login OTP & Forgot Password OTP)
 * Uses official Meta Graph API Authentication templates with built-in rate limiting.
 */
const dns = require('dns');
try {
  if (typeof dns.setDefaultResultOrder === 'function') {
    dns.setDefaultResultOrder('ipv4first');
  }
} catch {}

const otpCooldownMap = new Map(); // key: `${purpose}:${mobile}` -> timestamp ms
const otpHourlyMap = new Map();   // key: mobile -> number[] timestamps within last hour

const RESEND_COOLDOWN_MS = 30 * 1000;       // 30 seconds between resends (fast retry)
const MAX_OTPS_PER_HOUR = 8;                // Max 8 OTPs per mobile per hour
const ONE_HOUR_MS = 60 * 60 * 1000;
const META_API_TIMEOUT_MS = 8000;           // 8s fail-fast timeout for Meta Cloud API
const TWOFACTOR_TIMEOUT_MS = 8000;          // 8s fail-fast timeout for 2Factor.in SMS/Voice
const OTP_TTL_SECONDS = 300;                // 5-minute TTL matching OTP expiry so expired OTPs aren't delivered late

function getWhatsAppOtpConfig() {
  const enabled = String(process.env.WHATSAPP_OTP_ENABLED || 'false').toLowerCase() === 'true';
  const phoneNumberId = (process.env.WHATSAPP_PHONE_NUMBER_ID || '').trim();
  const accessToken = (process.env.WHATSAPP_ACCESS_TOKEN || '').trim();
  const templateName = (process.env.WHATSAPP_OTP_TEMPLATE_NAME || 'astrojit_otp').trim();
  const langCode = (process.env.WHATSAPP_OTP_LANG_CODE || (templateName === 'astrojit_otp' ? 'en' : 'en_US')).trim();
  const apiVersion = (process.env.WHATSAPP_API_VERSION || 'v21.0').trim();
  const defaultCountryCode = (process.env.WHATSAPP_OTP_DEFAULT_COUNTRY_CODE || '91').replace(/\D/g, '') || '91';
  const includeCopyButton = String(process.env.WHATSAPP_OTP_INCLUDE_COPY_BUTTON || 'true').toLowerCase() !== 'false';
  const supportContact = (process.env.WHATSAPP_OTP_SUPPORT_CONTACT || '+919566823219').trim().slice(0, 15);
  const explicitParamCount = parseInt(process.env.WHATSAPP_OTP_PARAM_COUNT || '0', 10);
  const paramCount =
    explicitParamCount > 0
      ? explicitParamCount
      : ['astrojit', 'astrojit_verify_otp'].includes(templateName.toLowerCase())
      ? 3
      : 1;
  const twoFactorApiKey = (process.env.TWOFACTOR_API_KEY || '').trim();
  const twoFactorTemplate = (process.env.TWOFACTOR_OTP_TEMPLATE || 'OTP1').trim();
  // Default: 'whatsapp_primary' (WhatsApp ONLY first; SMS/Voice ONLY if WhatsApp fails/unavailable or user explicitly requests offline fallback)
  const deliveryStrategy = (process.env.OTP_DELIVERY_STRATEGY || 'whatsapp_primary').trim().toLowerCase();

  const configured = Boolean(phoneNumberId && accessToken);
  const twoFactorConfigured = Boolean(twoFactorApiKey);
  return {
    enabled,
    configured,
    live: (enabled && configured) || twoFactorConfigured,
    whatsappLive: enabled && configured,
    twoFactorConfigured,
    twoFactorApiKey,
    twoFactorTemplate,
    deliveryStrategy,
    phoneNumberId,
    accessToken,
    templateName,
    langCode,
    apiVersion,
    defaultCountryCode,
    includeCopyButton,
    supportContact,
    paramCount,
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

async function callMetaCloudApi(cfg, toNumber, components, { includeTtl = true } = {}) {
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
  if (includeTtl) {
    payload.message_send_ttl_seconds = OTP_TTL_SECONDS;
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), META_API_TIMEOUT_MS);
  try {
    const resp = await fetch(url, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${cfg.accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
      signal: controller.signal,
    });
    const data = await resp.json().catch(() => ({}));
    return { ok: resp.ok, status: resp.status, data };
  } catch (err) {
    if (err?.name === 'AbortError') {
      return { ok: false, status: 504, data: { error: { message: 'Meta WhatsApp API timed out after 8s' } } };
    }
    return { ok: false, status: 502, data: { error: { message: err?.message || 'Network error calling Meta API' } } };
  } finally {
    clearTimeout(timer);
  }
}

async function callTwoFactorSmsOtp(cfg, rawMobile, otp, purpose = 'login') {
  const digits = String(rawMobile || '').replace(/\D/g, '');
  const clean10 = digits.length >= 10 ? digits.slice(-10) : digits;
  if (!clean10 || clean10.length !== 10) {
    throw new Error('A valid 10-digit Indian mobile number is required for SMS OTP.');
  }
  const encodedKey = encodeURIComponent(cfg.twoFactorApiKey);
  const encodedOtp = encodeURIComponent(String(otp));
  const encodedTpl = encodeURIComponent(cfg.twoFactorTemplate || 'OTP1');

  const urls = [
    `https://2factor.in/API/V1/${encodedKey}/SMS/+91${clean10}/${encodedOtp}/${encodedTpl}`,
    `https://2factor.in/API/V1/${encodedKey}/SMS/+91${clean10}/${encodedOtp}`,
  ];

  let lastData = null;
  const startedAt = Date.now();
  for (const url of urls) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), TWOFACTOR_TIMEOUT_MS);
    try {
      const resp = await fetch(url, { method: 'GET', signal: controller.signal });
      const data = await resp.json().catch(() => ({}));
      lastData = data;
      if (resp.ok && String(data?.Status || '').toLowerCase() === 'success') {
        const latencyMs = Date.now() - startedAt;
        console.log(`[2Factor SMS OTP:${purpose}] Delivered to +91${clean10} in ${latencyMs}ms (session: ${data.Details})`);
        return {
          sent: true,
          mode: 'sms',
          channel: 'sms',
          provider: '2factor',
          messageId: data.Details || null,
          to: `91${clean10}`,
          latencyMs,
        };
      }
    } catch (err) {
      lastData = { Details: err?.name === 'AbortError' ? '2Factor timed out after 8s' : (err?.message || 'Network error') };
    } finally {
      clearTimeout(timer);
    }
  }
  const errMsg = lastData?.Details || '2Factor SMS OTP delivery failed';
  console.error(`[2Factor SMS OTP:${purpose}] Failed for +91${clean10}:`, lastData);
  throw new Error(`Could not deliver SMS OTP (${errMsg}).`);
}

/**
 * Send a 6-digit OTP via Meta WhatsApp Cloud API (Primary) with automatic 2Factor.in SMS OTP fallback.
 * If neither WhatsApp nor 2Factor is configured, returns { sent: false, mode: 'demo' } without failing.
 */
async function sendWhatsAppOtp({ mobile, otp, purpose = 'login', preferredChannel = 'whatsapp' }) {
  const cfg = getWhatsAppOtpConfig();

  if (!cfg.whatsappLive && !cfg.twoFactorConfigured) {
    return {
      sent: false,
      mode: 'demo',
      channel: 'demo',
      message: 'OTP is in demo mode (configure WhatsApp Cloud API or TWOFACTOR_API_KEY in backend/.env).',
    };
  }

  // Explicit offline/no-WhatsApp fallback requested by user OR WhatsApp not configured -> use 2Factor SMS/Voice
  if ((preferredChannel === 'sms' && cfg.twoFactorConfigured) || (!cfg.whatsappLive && cfg.twoFactorConfigured)) {
    return callTwoFactorSmsOtp(cfg, mobile, otp, purpose);
  }

  const toNumber = formatWhatsAppRecipient(mobile, cfg.defaultCountryCode);
  if (!toNumber || toNumber.length < 11) {
    throw new Error('A valid 10-digit WhatsApp mobile number is required to receive OTP.');
  }

  // Meta AUTHENTICATION templates enforce a strict 15-character max per parameter
  const purposeLabelMap = {
    login: 'Login',
    register: 'Registration',
    forgot_password: 'Password Reset',
    admin_test: 'Verification',
  };
  const purposeLabel = (purposeLabelMap[purpose] || 'Verification').slice(0, 15);

  const bodyParams =
    cfg.paramCount >= 3
      ? [
          { type: 'text', text: String(otp) },
          { type: 'text', text: purposeLabel },
          { type: 'text', text: cfg.supportContact },
        ]
      : cfg.paramCount === 2
      ? [
          { type: 'text', text: String(otp) },
          { type: 'text', text: purposeLabel },
        ]
      : [{ type: 'text', text: String(otp) }];

  const bodyComponent = {
    type: 'body',
    parameters: bodyParams,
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

  const startedAt = Date.now();

  const sendViaMeta = async () => {
    let result = await callMetaCloudApi(cfg, toNumber, primaryComponents, { includeTtl: true });
    if (!result.ok && result.data?.error?.code === 100 && String(result.data?.error?.message || '').includes('ttl')) {
      result = await callMetaCloudApi(cfg, toNumber, primaryComponents, { includeTtl: false });
    }
    if (!result.ok && cfg.includeCopyButton && result.data?.error?.code === 132000) {
      result = await callMetaCloudApi(cfg, toNumber, [bodyComponent], { includeTtl: true });
    }
    if (!result.ok && cfg.templateName !== 'astrojit_otp' && [132000, 132001, 132018].includes(result.data?.error?.code)) {
      const fallbackComponents = [
        { type: 'body', parameters: [{ type: 'text', text: String(otp) }] },
        { type: 'button', sub_type: 'url', index: '0', parameters: [{ type: 'text', text: String(otp) }] },
      ];
      result = await callMetaCloudApi({ ...cfg, templateName: 'astrojit_otp', langCode: 'en' }, toNumber, fallbackComponents, { includeTtl: true });
    }
    if (!result.ok) {
      const metaErr = result.data?.error?.error_user_msg || result.data?.error?.message || `Meta API HTTP ${result.status}`;
      throw new Error(metaErr);
    }
    const latencyMs = Date.now() - startedAt;
    const messageId = result.data?.messages?.[0]?.id || null;
    console.log(`[WhatsApp OTP:${purpose}] Delivered to +${toNumber} in ${latencyMs}ms (wamid: ${messageId})`);
    return {
      sent: true,
      mode: 'whatsapp',
      channel: 'whatsapp',
      messageId,
      to: toNumber,
      latencyMs,
    };
  };

  // Optional dual mode ONLY if explicitly enabled via OTP_DELIVERY_STRATEGY=dual
  if (cfg.twoFactorConfigured && cfg.deliveryStrategy === 'dual') {
    const [smsRes, waRes] = await Promise.allSettled([
      callTwoFactorSmsOtp(cfg, mobile, otp, purpose),
      sendViaMeta(),
    ]);

    const smsOk = smsRes.status === 'fulfilled' && smsRes.value?.sent;
    const waOk = waRes.status === 'fulfilled' && waRes.value?.sent;

    if (smsOk && waOk) {
      return {
        sent: true,
        mode: 'dual',
        channel: 'SMS/Voice + WhatsApp',
        messageId: smsRes.value.messageId || waRes.value.messageId,
        whatsappMessageId: waRes.value.messageId,
        to: toNumber,
        latencyMs: Math.min(smsRes.value.latencyMs || 0, waRes.value.latencyMs || 0) || (Date.now() - startedAt),
      };
    }
    if (smsOk) return smsRes.value;
    if (waOk) return waRes.value;

    const errSummary = `${smsRes.reason?.message || 'SMS failed'} | ${waRes.reason?.message || 'WhatsApp failed'}`;
    throw new Error(`Could not deliver OTP (${errSummary}). Please try again.`);
  }

  // PRIMARY MODE (Default): WhatsApp FIRST — avoid voice/SMS unless WhatsApp is unavailable/fails
  try {
    return await sendViaMeta();
  } catch (metaErr) {
    console.warn(`[WhatsApp OTP:${purpose}] Meta Cloud API failed for ${toNumber} (${metaErr.message}) — falling back to 2Factor SMS/Voice...`);
    if (cfg.twoFactorConfigured && cfg.deliveryStrategy !== 'whatsapp_only') {
      return callTwoFactorSmsOtp(cfg, mobile, otp, purpose);
    }
    throw new Error(`Could not deliver WhatsApp OTP (${metaErr.message}). Please ensure this number is active on WhatsApp.`);
  }
}

module.exports = {
  getWhatsAppOtpConfig,
  isWhatsAppOtpLive,
  formatWhatsAppRecipient,
  checkOtpRateLimit,
  recordOtpSend,
  sendWhatsAppOtp,
};
