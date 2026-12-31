/**
 * Astrojit Main API Server
 * Express.js backend supporting 4 logins: Clients, Astrologers, Vendors, Company (JIT)
 * Plus Matchmaking, Gochar, Slot Booking & Alerts
 */

require('dotenv').config();

const express = require('express');
const cors = require('cors');
const path = require('path');
const fs = require('fs');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { v4: uuidv4 } = require('uuid');
const { readDb, writeDb, getPgStatus, initDb, dbReadyPromise } = require('./db');
const { getDailyPanchangam, calculateKundliMatch, calculateTamilPoruthams, evaluateChevvaiDosha, findMatchingNakshatrasForHoroscope } = require('./astroEngine');
const {
  searchWorldCities,
  getAllWorldCountries,
  getWorldStatesForCountry,
  getWorldCitiesForState,
} = require('./worldGeoSearch');
const { generatePanchangamMuhurthamSheet } = require('./services/panchangamSheetService');
const { getHdfcConfig, createHdfcSession, getHdfcOrderStatus, verifyHdfcSignature } = require('./hdfcGateway');
const {
  getWhatsAppOtpConfig,
  isWhatsAppOtpLive,
  checkOtpRateLimit,
  recordOtpSend,
  sendWhatsAppOtp,
} = require('./services/whatsappOtpService');

const app = express();
app.disable('x-powered-by');
app.set('trust proxy', 1);
const PORT = process.env.PORT || 5000;
const JWT_SECRET = process.env.JWT_SECRET || 'astrojit_super_secret_jwt_key_2026';

// Production HTTP Security Headers
app.use((req, res, next) => {
  res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'SAMEORIGIN');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=(self)');
  next();
});

// Strict CORS Whitelist (production domains + local dev)
const EXTRA_ORIGINS = String(process.env.ALLOWED_ORIGINS || '')
  .split(',')
  .map((o) => o.trim())
  .filter(Boolean);
const ALLOWED_ORIGINS = new Set([
  'https://astrojit.co.in',
  'https://www.astrojit.co.in',
  'http://localhost:3005',
  'http://localhost:5173',
  'http://localhost:5174',
  'http://127.0.0.1:3005',
  'http://127.0.0.1:5173',
  'http://127.0.0.1:5174',
  ...EXTRA_ORIGINS,
]);
app.use(cors({
  origin(origin, callback) {
    // Allow same-origin requests, mobile apps, curl/server webhooks (no Origin header) or whitelisted origins
    if (!origin || ALLOWED_ORIGINS.has(origin)) {
      return callback(null, true);
    }
    return callback(null, false);
  },
  credentials: true,
}));
app.use(express.json({ limit: '10mb' }));

// Ensure PostgreSQL hydration completes before serving data-dependent /api/* requests on cold deploy startup
let dbHydrated = false;
Promise.resolve(dbReadyPromise).finally(() => { dbHydrated = true; });
app.use('/api', (req, res, next) => {
  if (dbHydrated || req.path === '/health' || req.path === '/version') return next();
  Promise.race([
    dbReadyPromise,
    new Promise((resolve) => setTimeout(resolve, 10000)),
  ]).finally(() => next());
});

// Lightweight async gzip compression for /api/* JSON payloads (> 1 KB) — cuts mobile 4G response sizes by ~75-85%
const apiZlib = require('zlib');
app.use('/api', (req, res, next) => {
  const acceptEnc = req.headers['accept-encoding'] || '';
  if (!acceptEnc.includes('gzip')) return next();
  const origJson = res.json.bind(res);
  res.json = (body) => {
    try {
      const jsonStr = JSON.stringify(body);
      if (!jsonStr || jsonStr.length < 1024 || res.headersSent) {
        return origJson(body);
      }
      apiZlib.gzip(Buffer.from(jsonStr, 'utf8'), { level: apiZlib.constants.Z_BEST_SPEED }, (err, gz) => {
        if (err || res.headersSent) {
          if (!res.headersSent) origJson(body);
          return;
        }
        res.vary('Accept-Encoding');
        res.setHeader('Content-Encoding', 'gzip');
        res.setHeader('Content-Type', 'application/json; charset=utf-8');
        res.setHeader('Content-Length', String(gz.length));
        res.end(gz);
      });
      return res;
    } catch {
      return origJson(body);
    }
  };
  next();
});

// Login Brute-Force Protection (max 10 failed attempts per 15 min per IP + identifier)
const loginFailMap = new Map();
const LOGIN_FAIL_WINDOW_MS = 15 * 60 * 1000;
const LOGIN_FAIL_MAX = 10;

function getLoginFailKey(req, identifier) {
  return `${req.ip || 'ip'}:${String(identifier || '').trim().toLowerCase()}`;
}
function checkLoginRateLimit(req, identifier) {
  const key = getLoginFailKey(req, identifier);
  const now = Date.now();
  const recent = (loginFailMap.get(key) || []).filter((ts) => now - ts < LOGIN_FAIL_WINDOW_MS);
  if (recent.length >= LOGIN_FAIL_MAX) {
    const retryMin = Math.max(1, Math.ceil((LOGIN_FAIL_WINDOW_MS - (now - recent[0])) / 60000));
    return { allowed: false, retryMin };
  }
  return { allowed: true };
}
function recordLoginFailure(req, identifier) {
  const key = getLoginFailKey(req, identifier);
  const now = Date.now();
  const recent = (loginFailMap.get(key) || []).filter((ts) => now - ts < LOGIN_FAIL_WINDOW_MS);
  recent.push(now);
  loginFailMap.set(key, recent);
}
function clearLoginFailures(req, identifier) {
  loginFailMap.delete(getLoginFailKey(req, identifier));
}

/**
 * Normalizes any phone input into a strict 10-digit Indian mobile number.
 * Strips '+91', leading '91' (when length >= 11), leading '0', spaces, and all non-digits.
 */
function clean10DigitMobile(raw) {
  if (!raw) return '';
  let str = String(raw).trim();
  if (str.startsWith('+91')) {
    str = str.slice(3);
  } else if (str.startsWith('+')) {
    str = str.slice(1);
  }
  let digits = str.replace(/\D/g, '');
  if (digits.length >= 11 && digits.startsWith('91')) {
    digits = digits.slice(2);
  } else if (digits.length === 11 && digits.startsWith('0')) {
    digits = digits.slice(1);
  } else if (digits.length > 10) {
    digits = digits.slice(-10);
  }
  return digits.slice(0, 10);
}

// Company Multi-Admin Helpers
function getCompanyAdmins(db) {
  if (Array.isArray(db.companyAdmins) && db.companyAdmins.length > 0) {
    return db.companyAdmins;
  }
  return db.company ? [{ id: 'company-jit', adminLevel: 'super_admin', isPrimaryRoot: true, status: 'active', ...db.company }] : [];
}

function findCompanyAdmin(db, identifier) {
  if (!identifier) return null;
  const raw = String(identifier).trim();
  const lower = raw.toLowerCase();
  const cleanMob = clean10DigitMobile(raw);
  const admins = getCompanyAdmins(db);

  const direct = admins.find((a) => {
    if (!a) return false;
    const aUser = String(a.username || '').trim().toLowerCase();
    const aMob = String(a.mobile || '').trim();
    const aEmail = String(a.email || '').trim().toLowerCase();
    const aCleanMob = clean10DigitMobile(aMob);
    return (
      a.id === raw ||
      (aUser && aUser === lower) ||
      (aMob && aMob.toLowerCase() === lower) ||
      (aEmail && aEmail === lower) ||
      (cleanMob && cleanMob.length === 10 && aCleanMob === cleanMob)
    );
  });
  if (direct) return direct;

  if (lower === 'jit_admin' || lower === 'admin') {
    return admins.find((a) => a.isPrimaryRoot || a.id === 'company-jit') || admins[0] || null;
  }
  return null;
}

function sanitizeCompanyAdmin(admin = {}) {
  const { passwordHash, ...safe } = admin;
  const adminLevel = admin.adminLevel === 'admin' ? 'admin' : 'super_admin';
  return {
    ...safe,
    id: admin.id || 'company-jit',
    name: admin.name || 'Astrojit (JIT)',
    username: admin.username || admin.mobile || 'jit_admin',
    mobile: admin.mobile || admin.username || 'jit_admin',
    email: admin.email || '',
    role: 'company',
    adminLevel,
    isSuperAdmin: adminLevel === 'super_admin',
    isPrimaryRoot: Boolean(admin.isPrimaryRoot || admin.id === 'company-jit'),
    status: admin.status === 'disabled' ? 'disabled' : 'active',
  };
}

function resolveCompanyActor(db, jwtUser) {
  if (!jwtUser || jwtUser.role !== 'company') return null;
  return (
    findCompanyAdmin(db, jwtUser.id) ||
    findCompanyAdmin(db, jwtUser.username) ||
    findCompanyAdmin(db, jwtUser.mobile) ||
    null
  );
}

function requireCompanyAccess(req, res, { superAdminOnly = false } = {}) {
  if (!req.user || req.user.role !== 'company') {
    res.status(403).json({ error: 'Access denied' });
    return null;
  }
  const db = readDb();
  const admin = resolveCompanyActor(db, req.user);
  if (!admin || admin.status === 'disabled') {
    res.status(403).json({ error: 'Company admin account is inactive or removed.' });
    return null;
  }
  const level = admin.adminLevel === 'admin' ? 'admin' : 'super_admin';
  if (superAdminOnly && level !== 'super_admin') {
    res.status(403).json({ error: 'Super Admin privileges required for this action.' });
    return null;
  }
  return { db, admin };
}

// Helper to sign JWT
function generateToken(user, role) {
  const payload = {
    id: user.id || 'company-jit',
    mobile: user.mobile || user.username,
    role: role,
    name: user.name || user.shopName || user.companyName,
  };
  if (role === 'company') {
    payload.username = user.username || user.mobile || 'jit_admin';
    payload.adminLevel = user.adminLevel === 'admin' ? 'admin' : 'super_admin';
  }
  return jwt.sign(payload, JWT_SECRET, { expiresIn: '7d' });
}

function buildAstrologerPublicBranding(astro) {
  if (!astro) return null;
  const ph = astro.pagerHeader && typeof astro.pagerHeader === 'object' ? astro.pagerHeader : {};
  const mergedPagerHeader = {
    invocation: ph.invocation || astro.invocation || '',
    line1: ph.line1 || astro.brandLine1 || '',
    line2: ph.line2 || astro.brandLine2 || '',
    address1: ph.address1 || astro.address1 || '',
    address2: ph.address2 || astro.address2 || '',
    phoneEmail: ph.phoneEmail || astro.phoneEmail || '',
    astrologerLogo: ph.astrologerLogo || astro.astrologerLogo || '',
  };
  const hasAnyPagerHeader = Boolean(
    mergedPagerHeader.invocation ||
    mergedPagerHeader.line1 ||
    mergedPagerHeader.line2 ||
    mergedPagerHeader.address1 ||
    mergedPagerHeader.address2 ||
    mergedPagerHeader.phoneEmail ||
    mergedPagerHeader.astrologerLogo
  );
  return {
    id: astro.id,
    name: astro.name || '',
    mobile: astro.mobile || '',
    phone: astro.phone || astro.mobile || '',
    email: astro.email || '',
    city: astro.city || '',
    state: astro.state || '',
    address: astro.officeAddress || astro.address || '',
    qualification: astro.qualification || astro.specialization || '',
    referralCode: astro.referralCode || '',
    pagerHeader: hasAnyPagerHeader ? mergedPagerHeader : null,
  };
}

// Resolve authenticated astrologer safely: match exact id FIRST, then normalized mobile, then referralCode
function findAstrologerForUser(db, reqUser) {
  const list = Array.isArray(db?.astrologers) ? db.astrologers : [];
  if (!reqUser) return null;
  if (reqUser.id) {
    const byId = list.find((a) => a && String(a.id) === String(reqUser.id));
    if (byId) return byId;
  }
  const reqMob = clean10DigitMobile(reqUser.mobile || '');
  if (reqMob) {
    const byMob = list.find((a) => a && (a.mobile === reqUser.mobile || clean10DigitMobile(a.mobile) === reqMob));
    if (byMob) return byMob;
  }
  if (reqUser.referralCode) {
    const targetCode = String(reqUser.referralCode).trim().toUpperCase();
    const byCode = list.find((a) => a?.referralCode && String(a.referralCode).trim().toUpperCase() === targetCode);
    if (byCode) return byCode;
  }
  return null;
}

// Canonical client-to-astrologer ownership check (strictly aligned with Admin's buildReferredAstrologerInfo)
function isClientOwnedByAstrologer(c, astro) {
  if (!c || !astro) return false;
  const astroIdStr = astro.id != null ? String(astro.id).trim() : '';
  if (astroIdStr) {
    const idMatches = [
      c.registeredByAstrologerId,
      c.referredByAstrologerId,
      c.defaultAstrologerId,
      c.astrologerId,
    ].some((id) => id != null && String(id).trim() === astroIdStr);
    if (idMatches) return true;
  }
  const astroCode = String(astro.referralCode || '').trim().toUpperCase();
  if (astroCode && astroCode !== 'JIT' && astroCode !== 'ASTROJIT' && astroCode !== 'NONE') {
    const codeMatches = [
      c.astrologerReferralCode,
      c.referredByCode,
      c.referralCode,
    ].some((code) => code && String(code).trim().toUpperCase() === astroCode);
    if (codeMatches) return true;
  }
  return false;
}

// Strip passwordHash and any oversized data-URL / binary blobs (>64KB) from list rows so 150+ client payloads stay <50KB
function sanitizeClientForList(client) {
  const out = {};
  for (const [k, v] of Object.entries(client || {})) {
    if (k === 'passwordHash' || k === 'referredAstrologer' || k === 'pagerHeader') continue;
    if (typeof v === 'string' && v.length > 65536 && v.startsWith('data:')) continue;
    out[k] = v;
  }
  return out;
}

// Resolve a client's referred astrologer (for personalized letterhead branding).
// Returns null if the client has no astrologer referral (or only generic/company codes),
// so the frontend cleanly falls back to the official Astrojit default letterhead.
function buildReferredAstrologerInfo(db, client) {
  if (!client || !db) return null;
  const codeCandidates = [
    client.astrologerReferralCode,
    client.referredByCode,
    client.referralCode,
  ]
    .map((c) => String(c || '').trim().toUpperCase())
    .filter((c) => c && c !== 'JIT' && c !== 'ASTROJIT' && c !== 'NONE');

  const astroIdCandidates = [
    client.referredByAstrologerId,
    client.registeredByAstrologerId,
    client.defaultAstrologerId,
    client.astrologerId,
  ]
    .map((id) => (id != null ? String(id).trim() : ''))
    .filter((id) => id && id !== 'admin-jit');

  const refAstro = (db.astrologers || []).find(
    (a) =>
      (astroIdCandidates.length > 0 && astroIdCandidates.includes(String(a.id || '').trim())) ||
      (codeCandidates.length > 0 &&
        a.referralCode &&
        codeCandidates.includes(String(a.referralCode).trim().toUpperCase()))
  );
  if (!refAstro) return null;
  return buildAstrologerPublicBranding(refAstro);
}

// Middleware to authenticate JWT
function authenticate(req, res, next) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Authentication required' });
  }

  const token = authHeader.split(' ')[1];
  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    req.user = decoded;
    next();
  } catch (err) {
    return res.status(401).json({ error: 'Invalid or expired token' });
  }
}

// Activity Log helper (caps at 2000 newest entries)
function logActivity({
  actorId = '',
  actorName = 'System',
  actorRole = 'system',
  action = 'event',
  module = 'general',
  severity = 'info',
  targetId = '',
  summary = '',
  ip = '',
  meta = null,
}, existingDb = null) {
  try {
    const db = existingDb || readDb();
    if (!Array.isArray(db.activityLogs)) db.activityLogs = [];
    db.activityLogs.unshift({
      id: `act_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      timestamp: new Date().toISOString(),
      actorId: String(actorId || ''),
      actorName: String(actorName || 'System'),
      actorRole: String(actorRole || 'system'),
      action: String(action),
      module: String(module),
      severity: ['info', 'success', 'warning', 'critical'].includes(severity) ? severity : 'info',
      targetId: String(targetId || ''),
      summary: String(summary || ''),
      ip: String(ip || ''),
      ...(meta && typeof meta === 'object' ? { meta } : {}),
    });
    // Retain at least 6 months (183 days) of activity logs
    const sixMonthsCutoff = Date.now() - 183 * 24 * 60 * 60 * 1000;
    if (db.activityLogs.length > 2000) {
      db.activityLogs = db.activityLogs.filter((entry, idx) => {
        if (idx < 2000) return true;
        const ts = Date.parse(entry?.timestamp || '');
        return Number.isFinite(ts) ? ts >= sixMonthsCutoff : true;
      });
      if (db.activityLogs.length > 100000) {
        db.activityLogs.length = 100000;
      }
    }
    if (!existingDb) {
      writeDb(db);
    }
  } catch {
    // Never fail primary request due to logging
  }
}

// --------------------------------------------------------------------------
// 0. HEALTH & DATABASE STATUS ENDPOINTS
// --------------------------------------------------------------------------
// Company Admin / Super Admin: Activity Logs
app.get('/api/company/activity-logs', authenticate, (req, res) => {
  const authCtx = requireCompanyAccess(req, res);
  if (!authCtx) return;
  try {
    const { db } = authCtx;
    const allLogs = Array.isArray(db.activityLogs) ? db.activityLogs : [];
    const sectionCounts = allLogs.reduce((acc, item) => {
      const mod = item.module || 'general';
      acc[mod] = (acc[mod] || 0) + 1;
      return acc;
    }, {});
    let logs = allLogs;
    const { module, role, severity, limit = 2000 } = req.query || {};
    if (module && module !== 'all') logs = logs.filter((l) => l.module === module);
    if (role && role !== 'all') logs = logs.filter((l) => l.actorRole === role);
    if (severity && severity !== 'all') logs = logs.filter((l) => l.severity === severity);
    const max = Math.min(10000, Math.max(10, parseInt(limit, 10) || 2000));
    res.json({ logs: logs.slice(0, max), total: logs.length, totalAll: allLogs.length, sectionCounts, retentionMonths: 6 });
  } catch (error) {
    res.status(500).json({ error: 'Failed to load activity logs' });
  }
});

app.get('/api/health', (req, res) => {
  const dbStatus = getPgStatus();
  return res.json({
    status: 'ok',
    timestamp: new Date().toISOString(),
    database: {
      type: dbStatus.configured ? 'PostgreSQL' : 'Local Persistent Storage',
      connected: dbStatus.configured ? dbStatus.connected : true,
      error: dbStatus.error,
    },
  });
});

app.get('/api/db/status', (req, res) => {
  return res.json(getPgStatus());
});

// --------------------------------------------------------------------------
// 1. AUTHENTICATION & REGISTRATION
// --------------------------------------------------------------------------

// In-memory store for registration OTPs: mobile -> { otp, expiresAt, verified }
const registrationOtpStore = new Map();

// In-memory store for login OTPs: mobile -> { otp, expiresAt, role }
const loginOtpStore = new Map();

// In-memory store for forgot-password OTPs: mobile -> { otp, expiresAt, role }
const forgotPasswordOtpStore = new Map();

// Send registration OTP (via live WhatsApp Cloud API when WHATSAPP_OTP_ENABLED=true)
// WhatsApp OTP Estimated Prepaid Wallet Tracker (India Auth OTP ~₹0.136 incl. GST, Low-Balance Alert < ₹10)
function ensureWhatsappOtpWallet(db) {
  if (!db.whatsappOtpWallet || typeof db.whatsappOtpWallet !== 'object') {
    db.whatsappOtpWallet = {
      balanceInr: 49.32,
      costPerOtpInr: 0.136,
      alertThresholdInr: 10,
      totalSent: 0,
      lowBalanceNotified: false,
      lastUpdatedAt: new Date().toISOString(),
    };
  }
  const w = db.whatsappOtpWallet;
  if (typeof w.balanceInr !== 'number' || Number.isNaN(w.balanceInr)) w.balanceInr = 49.32;
  if (typeof w.costPerOtpInr !== 'number' || w.costPerOtpInr <= 0) w.costPerOtpInr = 0.136;
  if (typeof w.alertThresholdInr !== 'number' || w.alertThresholdInr < 0) w.alertThresholdInr = 10;
  if (typeof w.totalSent !== 'number' || w.totalSent < 0) w.totalSent = 0;
  return w;
}

function getWhatsappWalletSnapshot(db) {
  const w = ensureWhatsappOtpWallet(db);
  const balanceInr = Number(Math.max(0, w.balanceInr).toFixed(2));
  const costPerOtpInr = Number(w.costPerOtpInr || 0.136);
  const alertThresholdInr = Number(w.alertThresholdInr ?? 10);
  const estimatedRemainingOtps = costPerOtpInr > 0 ? Math.floor(balanceInr / costPerOtpInr) : 0;
  return {
    balanceInr,
    costPerOtpInr,
    alertThresholdInr,
    totalSent: w.totalSent || 0,
    estimatedRemainingOtps,
    isLowBalance: balanceInr < alertThresholdInr,
    lastUpdatedAt: w.lastUpdatedAt || new Date().toISOString(),
  };
}

function recordWhatsappOtpSpend(db, delivery) {
  if (!delivery || !delivery.sent || delivery.mode !== 'whatsapp') return;
  const w = ensureWhatsappOtpWallet(db);
  const prevBal = Number(w.balanceInr || 0);
  const cost = Number(w.costPerOtpInr || 0.136);
  w.balanceInr = Number(Math.max(0, prevBal - cost).toFixed(2));
  w.totalSent = (w.totalSent || 0) + 1;
  w.lastUpdatedAt = new Date().toISOString();

  if (w.balanceInr < w.alertThresholdInr && !w.lowBalanceNotified) {
    w.lowBalanceNotified = true;
    logActivity({
      actorId: 'system-whatsapp-wallet',
      actorName: 'Astrojit Billing Monitor',
      actorRole: 'system',
      action: 'WHATSAPP_OTP_LOW_BALANCE',
      module: 'auth',
      severity: 'critical',
      summary: `WhatsApp OTP prepaid balance dropped below ₹${w.alertThresholdInr} (Estimated remaining: ₹${w.balanceInr.toFixed(2)}, ~${Math.floor(w.balanceInr / cost)} OTPs left). Please add funds in Meta Billing.`,
    }, db);
  }
}

app.post('/api/auth/register-otp/send', async (req, res) => {
  try {
    const { mobile, role = 'client', draftDetails = null } = req.body;
    const cleanMobile = clean10DigitMobile(mobile);
    if (!cleanMobile || cleanMobile.length !== 10) {
      return res.status(400).json({ error: 'Please enter a valid 10-digit mobile number.' });
    }

    const cleanDraft = {};
    if (draftDetails && typeof draftDetails === 'object') {
      Object.entries(draftDetails).slice(0, 20).forEach(([k, v]) => {
        if (!k || /password|otp|confirm/i.test(k)) return;
        const str = typeof v === 'string' ? v.trim() : '';
        if (str) cleanDraft[k] = str.slice(0, 300);
      });
    }
    const draftLabel = cleanDraft.name || cleanDraft.shopName || '';
    const hasDraft = Object.keys(cleanDraft).length > 0;

    const preferredChannel = req.body?.preferredChannel === 'sms' ? 'sms' : 'whatsapp';
    const ratePurpose = preferredChannel === 'sms' ? 'register_sms_fallback' : 'register';
    const rateCheck = checkOtpRateLimit(cleanMobile, ratePurpose);
    if (!rateCheck.allowed) {
      return res.status(429).json({ error: rateCheck.error || 'Please wait before requesting another OTP.' });
    }

    const db = readDb();

    // Check if mobile already exists in the system
    let existing = null;
    if (role === 'client') {
      existing = db.clients.find((c) => clean10DigitMobile(c.mobile) === cleanMobile || clean10DigitMobile(c.username) === cleanMobile);
    } else if (role === 'astrologer') {
      existing = db.astrologers.find((a) => clean10DigitMobile(a.mobile) === cleanMobile || clean10DigitMobile(a.username) === cleanMobile);
    } else if (role === 'vendor') {
      existing = db.vendors.find((v) => clean10DigitMobile(v.mobile) === cleanMobile || clean10DigitMobile(v.username) === cleanMobile);
    }

    if (existing) {
      logActivity({
        actorId: `reg-${cleanMobile}`,
        actorName: `+91 ${cleanMobile}`,
        actorRole: role,
        action: 'REGISTRATION_OTP_DUPLICATE',
        module: 'auth',
        severity: 'warning',
        targetId: cleanMobile,
        summary: `Registration OTP attempted for already-registered ${role} mobile +91 ${cleanMobile}${draftLabel ? ` (${draftLabel})` : ''}`,
        ip: req.ip,
        meta: hasDraft ? { mobile: cleanMobile, role, draftDetails: cleanDraft } : { mobile: cleanMobile, role },
      }, db);
      writeDb(db);
      return res.status(400).json({
        error: `An account with mobile number ${cleanMobile} is already registered as ${role}. Please sign in.`,
      });
    }

    // Reuse existing unexpired OTP if user is switching to offline SMS/Voice fallback so either code works
    const prevRegOtp = registrationOtpStore.get(cleanMobile);
    const generatedOtp =
      preferredChannel === 'sms' && prevRegOtp && Date.now() < prevRegOtp.expiresAt
        ? prevRegOtp.otp
        : Math.floor(100000 + Math.random() * 900000).toString();

    let delivery = { sent: false, mode: 'demo', channel: 'demo' };
    try {
      delivery = await sendWhatsAppOtp({
        mobile: cleanMobile,
        otp: generatedOtp,
        purpose: 'register',
        preferredChannel,
      });
    } catch (waErr) {
      logActivity({
        actorId: `reg-${cleanMobile}`,
        actorName: `+91 ${cleanMobile}`,
        actorRole: role,
        action: 'REGISTRATION_OTP_FAILED',
        module: 'auth',
        severity: 'warning',
        targetId: cleanMobile,
        summary: `Registration OTP requested for ${role} mobile +91 ${cleanMobile}${draftLabel ? ` — ${draftLabel}` : ''} (Delivery error: ${waErr.message || 'failed'})`,
        ip: req.ip,
        meta: hasDraft ? { mobile: cleanMobile, role, draftDetails: cleanDraft } : { mobile: cleanMobile, role },
      }, db);
      writeDb(db);
      return res.status(502).json({
        error: waErr.message || 'Failed to deliver WhatsApp OTP. Please try again.',
      });
    }

    recordOtpSend(cleanMobile, ratePurpose);
    registrationOtpStore.set(cleanMobile, {
      otp: generatedOtp,
      expiresAt: Date.now() + 15 * 60 * 1000, // 15 minutes validity
      verified: false,
    });

    const isLiveDelivered = Boolean(delivery?.sent);
    const isDualLive = delivery.mode === 'dual';
    const isWhatsAppLive = delivery.mode === 'whatsapp';
    const channelLabel = isDualLive ? 'SMS/Voice + WhatsApp' : isWhatsAppLive ? 'WhatsApp' : delivery.mode === 'sms' ? 'SMS/Voice' : 'Demo';
    recordWhatsappOtpSpend(db, delivery);
    const latencyNote = delivery?.latencyMs ? ` • ${delivery.latencyMs}ms` : '';
    logActivity({
      actorId: `reg-${cleanMobile}`,
      actorName: `+91 ${cleanMobile}`,
      actorRole: role,
      action: 'REGISTRATION_OTP_SENT',
      module: 'auth',
      severity: 'info',
      targetId: cleanMobile,
      summary: `Registration OTP requested for ${role} mobile +91 ${cleanMobile}${draftLabel ? ` — ${draftLabel}` : ''} (Channel: ${channelLabel}${latencyNote})`,
      ip: req.ip,
      meta: hasDraft ? { mobile: cleanMobile, role, draftDetails: cleanDraft } : { mobile: cleanMobile, role },
    }, db);
    // Return HTTP response immediately so user sees OTP input without waiting for disk/PG flush
    setImmediate(() => {
      try { writeDb(db); } catch (e) { console.error('Async writeDb after OTP failed:', e.message); }
    });

    return res.json({
      success: true,
      channel: delivery.channel || (isLiveDelivered ? delivery.mode : 'demo'),
      cooldownSeconds: 30,
      message: isDualLive
        ? `Verification OTP sent to +91 ${cleanMobile} via SMS/Voice & WhatsApp`
        : isWhatsAppLive
        ? `Verification OTP sent to your WhatsApp (+91 ${cleanMobile})`
        : delivery.mode === 'sms'
        ? `Verification OTP sent to +91 ${cleanMobile} (SMS / Voice Call)`
        : `OTP sent successfully to +91 ${cleanMobile}`,
      ...(isLiveDelivered ? {} : { demoOtp: generatedOtp }),
    });
  } catch (error) {
    console.error('Send registration OTP error:', error);
    return res.status(500).json({ error: 'Failed to send registration OTP' });
  }
});

// Verify registration OTP
app.post('/api/auth/register-otp/verify', (req, res) => {
  try {
    const { mobile, otp } = req.body;
    const cleanMobile = clean10DigitMobile(mobile);
    if (!cleanMobile || !otp) {
      return res.status(400).json({ error: 'Mobile number and OTP are required.' });
    }

    const cleanOtp = otp.trim();
    const record = registrationOtpStore.get(cleanMobile);

    if (!record) {
      return res.status(400).json({ error: 'No OTP requested for this mobile number or OTP has expired.' });
    }

    if (Date.now() > record.expiresAt) {
      registrationOtpStore.delete(cleanMobile);
      return res.status(400).json({ error: 'OTP has expired. Please request a new OTP.' });
    }

    const allowRegDemoBypass = !isWhatsAppOtpLive() && process.env.NODE_ENV !== 'production' && (cleanOtp === '7788' || cleanOtp === '1234');
    if (record.otp !== cleanOtp && !allowRegDemoBypass) {
      return res.status(400).json({ error: 'Invalid verification OTP. Please try again.' });
    }

    record.verified = true;
    registrationOtpStore.set(cleanMobile, record);

    return res.json({
      success: true,
      verified: true,
      message: 'Mobile number successfully verified!',
    });
  } catch (error) {
    console.error('Verify registration OTP error:', error);
    return res.status(500).json({ error: 'Failed to verify registration OTP' });
  }
});

const ROLE_LABELS = {
  client: 'Client / User',
  astrologer: 'Astrologer',
  vendor: 'Vendor Partner',
  company: 'Company (JIT)',
};

function findAccountInRole(db, role, rawMobile) {
  const trimmed = (rawMobile || '').trim();
  const cleanMob = clean10DigitMobile(trimmed);
  if (role === 'company') {
    return findCompanyAdmin(db, trimmed) || (cleanMob ? findCompanyAdmin(db, cleanMob) : null);
  }
  if (!cleanMob) return null;
  const list = role === 'astrologer' ? db.astrologers : role === 'vendor' ? db.vendors : role === 'client' ? db.clients : null;
  if (!list) return null;
  return list.find((u) => {
    const uMob = clean10DigitMobile(u.mobile || u.username);
    return u.mobile === cleanMob || u.username === cleanMob || (uMob && uMob === cleanMob);
  }) || null;
}

function findAccountsAcrossOtherRoles(db, rawMobile, excludeRole) {
  const allRoles = ['client', 'astrologer', 'vendor', 'company'];
  const matches = [];
  for (const r of allRoles) {
    if (r === excludeRole) continue;
    const acct = findAccountInRole(db, r, rawMobile);
    if (acct) matches.push({ role: r, account: acct });
  }
  return matches;
}

function buildWrongRoleMessage(otherRoles) {
  if (!otherRoles || otherRoles.length === 0) return null;
  if (otherRoles.length === 1) {
    const r = otherRoles[0];
    const label = ROLE_LABELS[r] || r;
    const article = /^[aeiou]/i.test(label) ? 'an' : 'a';
    return `These credentials belong to ${article} ${label} account. Please try these credentials on the ${label} login page.`;
  }
  const labels = otherRoles.map((r) => ROLE_LABELS[r] || r);
  const joined = labels.slice(0, -1).join(', ') + ' and ' + labels[labels.length - 1];
  return `These credentials belong to ${joined} accounts. Please try these credentials on the respective login page.`;
}

// Send login OTP (Passwordless / OTP login — Meta WhatsApp Cloud API when enabled)
app.post('/api/auth/login-otp/send', async (req, res) => {
  try {
    const { mobile, role = 'client' } = req.body;
    if (!mobile) {
      return res.status(400).json({ error: 'Please enter your registered mobile number / username.' });
    }

    const db = readDb();
    const isCompany = role === 'company';
    const cleanMobile = isCompany ? mobile.trim() : clean10DigitMobile(mobile);

    const account = findAccountInRole(db, role, mobile);

    if (!account) {
      const otherAccounts = findAccountsAcrossOtherRoles(db, mobile, role);
      if (otherAccounts.length > 0) {
        const otherRoles = otherAccounts.map((m) => m.role);
        return res.status(403).json({
          error: buildWrongRoleMessage(otherRoles),
          wrongRole: true,
          actualRole: otherRoles[0],
          availableRoles: otherRoles,
        });
      }
      return res.status(404).json({
        error: `No registered ${ROLE_LABELS[role] || role} account found with mobile number ${cleanMobile}. Please register first.`,
      });
    }

    const deliveryMobile = clean10DigitMobile(account.mobile || cleanMobile);
    const rateCheck = checkOtpRateLimit(deliveryMobile || cleanMobile, 'login');
    if (!rateCheck.allowed) {
      return res.status(429).json({
        error: rateCheck.error,
        retryAfterSeconds: rateCheck.retryAfterSeconds,
      });
    }

    const generatedOtp = Math.floor(100000 + Math.random() * 900000).toString();
    let delivery = { sent: false, mode: 'demo', channel: 'demo' };
    try {
      delivery = await sendWhatsAppOtp({
        mobile: deliveryMobile,
        otp: generatedOtp,
        purpose: 'login',
      });
    } catch (waErr) {
      return res.status(502).json({
        error: waErr.message || 'Failed to deliver WhatsApp OTP. Please try again.',
      });
    }

    recordOtpSend(deliveryMobile || cleanMobile, 'login');
    if (delivery?.sent && (delivery?.mode === 'whatsapp' || delivery?.mode === 'dual')) {
      recordWhatsappOtpSpend(db, delivery);
      setImmediate(() => {
        try { writeDb(db); } catch {}
      });
    }
    const otpKey = `${role}:${cleanMobile}`;
    loginOtpStore.set(otpKey, {
      otp: generatedOtp,
      expiresAt: Date.now() + 15 * 60 * 1000,
      role,
      attempts: 0,
    });

    const isLive = Boolean(delivery?.sent);
    return res.json({
      success: true,
      channel: delivery.channel,
      resolvedRole: role,
      cooldownSeconds: 30,
      message: delivery.mode === 'dual'
        ? `Login OTP sent to +91 ${deliveryMobile} via SMS/Voice & WhatsApp. Valid for 15 minutes.`
        : delivery.mode === 'whatsapp'
        ? `Login OTP sent to your WhatsApp (+91 ${deliveryMobile}). Valid for 15 minutes.`
        : delivery.mode === 'sms'
        ? `Login OTP sent to +91 ${deliveryMobile} (SMS / Voice Call). Valid for 15 minutes.`
        : `Login OTP generated for +91 ${deliveryMobile || cleanMobile} (Demo mode — configure WhatsApp or 2Factor in backend/.env for live delivery).`,
      ...(isLive ? {} : { demoOtp: generatedOtp }),
    });
  } catch (error) {
    console.error('Send login OTP error:', error);
    return res.status(500).json({ error: 'Failed to send login OTP' });
  }
});

// Verify login OTP and authenticate directly (strictly role-isolated)
app.post('/api/auth/login-otp/verify', (req, res) => {
  try {
    const { role = 'client', mobile, otp } = req.body;
    if (!mobile || !otp) {
      return res.status(400).json({ error: 'Mobile number / username and OTP are required.' });
    }

    const db = readDb();
    const isCompany = role === 'company';
    const cleanMobile = isCompany ? mobile.trim() : clean10DigitMobile(mobile);
    const cleanOtp = otp.trim();
    const otpKey = `${role}:${cleanMobile}`;
    const record = loginOtpStore.get(otpKey);
    const liveWhatsApp = isWhatsAppOtpLive();

    if (record && Date.now() > record.expiresAt) {
      loginOtpStore.delete(otpKey);
      return res.status(400).json({ error: 'OTP has expired (15 minutes limit). Please request a new OTP.' });
    }

    const allowDemoBypass = !liveWhatsApp && (cleanOtp === '7788' || cleanOtp === '1234');
    const isValidOtp = (record && record.otp === cleanOtp && Date.now() <= record.expiresAt) || allowDemoBypass;

    if (!isValidOtp) {
      if (record) {
        record.attempts = (record.attempts || 0) + 1;
        if (record.attempts >= 5) {
          loginOtpStore.delete(otpKey);
          return res.status(429).json({ error: 'Too many invalid OTP attempts. Please request a new OTP.' });
        }
        loginOtpStore.set(otpKey, record);
      }
      return res.status(400).json({ error: 'Invalid or expired OTP code. Please try again.' });
    }

    // Consume OTP on successful verification (strictly one-time use)
    if (record) loginOtpStore.delete(otpKey);

    const acct = findAccountInRole(db, role, mobile);
    if (!acct) {
      const otherAccounts = findAccountsAcrossOtherRoles(db, mobile, role);
      if (otherAccounts.length > 0) {
        const otherRoles = otherAccounts.map((m) => m.role);
        return res.status(403).json({
          error: buildWrongRoleMessage(otherRoles),
          wrongRole: true,
          actualRole: otherRoles[0],
          availableRoles: otherRoles,
        });
      }
      return res.status(404).json({ error: `No registered ${ROLE_LABELS[role] || role} account found with mobile / username ${cleanMobile}.` });
    }

    if (isCompany) {
      if (acct.status === 'disabled') {
        return res.status(403).json({ error: 'This company admin account is disabled. Contact a Super Admin.' });
      }
      const token = generateToken(acct, 'company');
      return res.json({
        message: `${acct.adminLevel === 'super_admin' ? 'Company Super Admin' : 'Company Admin'} login successful via OTP`,
        token,
        user: sanitizeCompanyAdmin(acct),
      });
    }

    if (acct.status === 'inactive' || acct.status === 'disabled') {
      return res.status(403).json({ error: 'This account is currently inactive. Please contact Astrojit support (+91 95668 23219).' });
    }

    const token = generateToken(acct, role);
    const { passwordHash: _, ...acctData } = acct;
    const referredAstrologer = role === 'client' ? buildReferredAstrologerInfo(db, acct) : undefined;
    return res.json({
      message: `${role.charAt(0).toUpperCase() + role.slice(1)} login successful via OTP`,
      token,
      user: {
        ...acctData,
        role,
        username: acct.username || acct.mobile,
        ...(role === 'client' ? { referredAstrologer } : {}),
      },
    });
  } catch (error) {
    console.error('Verify login OTP error:', error);
    return res.status(500).json({ error: 'Failed to authenticate with OTP' });
  }
});

app.post('/api/auth/register/client', (req, res) => {
  try {
    const {
      name,
      fatherName,
      motherName,
      dob,
      dobTime,
      dobPlace,
      country = 'India',
      state = 'Tamil Nadu',
      city,
      lat,
      lon,
      mobile,
      password,
      confirmPassword,
      astrologerReferralCode,
    } = req.body;

    const resolvedPlace = (city || dobPlace || '').trim();
    const cleanMobile = clean10DigitMobile(mobile);

    if (!name || !cleanMobile || !password || !dob || !dobTime || !resolvedPlace) {
      return res.status(400).json({
        error: 'Name, 10-Digit Mobile Number, Password, Date of Birth, Birth Time, Country, State, and City/Birth Place are required.',
      });
    }

    if (confirmPassword && password !== confirmPassword) {
      return res.status(400).json({ error: 'Password and Confirm Password do not match.' });
    }

    const db = readDb();
    const existing = db.clients.find((c) => clean10DigitMobile(c.mobile) === cleanMobile || clean10DigitMobile(c.username) === cleanMobile);
    if (existing) {
      return res.status(400).json({ error: 'Client with this mobile number is already registered.' });
    }

    const exactFiveMatch = db.clients.find((c) =>
      isExactFiveFieldClientMatch(c, {
        name,
        dob,
        dobTime,
        gender: req.body.gender || 'male',
        dobPlace: city || resolvedPlace,
      }),
    );
    if (exactFiveMatch) {
      return res.status(409).json({
        error: 'A person with these exact details (Full Name, Date of Birth, Birth Time, Gender & Place of Birth) is already registered. Duplicate entries are not allowed.',
        alreadySaved: true,
      });
    }

    const salt = bcrypt.genSaltSync(8);
    const passwordHash = bcrypt.hashSync(password, salt);

    const normalizedRefCode = (astrologerReferralCode || '').trim().toUpperCase();
    const matchedRefAstro = normalizedRefCode && normalizedRefCode !== 'JIT' && normalizedRefCode !== 'ASTROJIT' && normalizedRefCode !== 'NONE'
      ? (db.astrologers || []).find((a) => a.referralCode && String(a.referralCode).trim().toUpperCase() === normalizedRefCode)
      : null;

    const newClient = {
      id: 'client-' + uuidv4().substring(0, 8),
      clientCode: 'CLI-' + Math.floor(100000 + Math.random() * 900000),
      name: name.trim(),
      gender: (req.body.gender || 'male').toLowerCase(),
      fatherName: (fatherName || '').trim(),
      motherName: (motherName || '').trim(),
      dob: dob.trim(),
      dobTime: dobTime.trim(),
      country: country.trim(),
      state: state.trim(),
      city: (city || resolvedPlace).trim(),
      dobPlace: resolvedPlace,
      nativePlace: (req.body.nativePlace || resolvedPlace).trim(),
      currentResidence: (req.body.currentResidence || resolvedPlace).trim(),
      lat: typeof lat === 'number' ? lat : (parseFloat(lat) || 11.6643),
      lon: typeof lon === 'number' ? lon : (parseFloat(lon) || 78.1460),
      mobile: cleanMobile,
      username: cleanMobile,
      email: (req.body.email || '').trim(),
      caste: (req.body.caste || '').trim(),
      subCaste: (req.body.subCaste || '').trim(),
      gotra: (req.body.gotra || '').trim(),
      religion: (req.body.religion || 'Hindu').trim(),
      passwordHash,
      astrologerReferralCode: normalizedRefCode,
      ...(matchedRefAstro
        ? {
            referredByAstrologerId: matchedRefAstro.id,
            referredByAstrologerName: matchedRefAstro.name || '',
            defaultAstrologerId: matchedRefAstro.id,
          }
        : {}),
      createdAt: new Date().toISOString(),
    };

    db.clients.push(newClient);
    logActivity({
      actorId: newClient.id,
      actorName: newClient.name || cleanMobile,
      actorRole: 'client',
      action: 'CLIENT_REGISTERED',
      module: 'clients',
      severity: 'success',
      targetId: cleanMobile,
      summary: `Client registered: ${newClient.name} (+91 ${cleanMobile}) • DOB: ${newClient.dob} ${newClient.dobTime}, ${newClient.dobPlace}${newClient.astrologerReferralCode ? ` • Ref: ${newClient.astrologerReferralCode}` : ''}`,
      ip: req.ip,
    }, db);
    writeDb(db);

    const token = generateToken(newClient, 'client');
    const { passwordHash: _, ...clientData } = newClient;

    return res.status(201).json({
      message: 'Client registered successfully',
      token,
      user: {
        ...clientData,
        role: 'client',
        username: newClient.username,
        referredAstrologer: buildReferredAstrologerInfo(db, newClient),
      },
    });
  } catch (error) {
    console.error('Client registration error:', error);
    return res.status(500).json({ error: 'Internal server error during client registration' });
  }
});

app.post('/api/auth/register/astrologer', (req, res) => {
  try {
    const {
      type = 'individual',
      name,
      contactPerson,
      mobile,
      password,
      confirmPassword,
      country = 'India',
      state = 'Tamil Nadu',
      city,
      address,
      specializations,
      experience,
      languages,
      bio,
      gstNumber,
    } = req.body;

    const cleanMobile = clean10DigitMobile(mobile);
    if (!name || !cleanMobile || !password || !address) {
      return res.status(400).json({
        error: 'Name, 10-Digit Mobile Number, Password, and Address are required.',
      });
    }

    if (confirmPassword && password !== confirmPassword) {
      return res.status(400).json({ error: 'Password and Confirm Password do not match.' });
    }

    const db = readDb();
    const existing = db.astrologers.find((a) => clean10DigitMobile(a.mobile) === cleanMobile || clean10DigitMobile(a.username) === cleanMobile);
    if (existing) {
      return res.status(400).json({ error: 'Astrologer with this mobile number is already registered.' });
    }

    const cleanPrefix = name.replace(/[^a-zA-Z]/g, '').slice(0, 4).toUpperCase();
    const randomCode = Math.floor(100 + Math.random() * 900);
    const referralCode = `JIT-${cleanPrefix || 'ASTRO'}-${randomCode}`;

    const salt = bcrypt.genSaltSync(8);
    const passwordHash = bcrypt.hashSync(password, salt);

    const newAstrologer = {
      id: 'astro-' + uuidv4().substring(0, 8),
      type,
      name: name.trim(),
      contactPerson: type === 'company' ? (contactPerson || '').trim() : undefined,
      mobile: cleanMobile,
      username: cleanMobile,
      passwordHash,
      country: country.trim(),
      state: state.trim(),
      city: (city || '').trim(),
      address: address.trim(),
      specializations: Array.isArray(specializations)
        ? specializations
        : (specializations || 'Vedic Astrology').split(',').map((s) => s.trim()),
      experience: (experience || '5+ Years').trim(),
      languages: (languages || 'English, Hindi').trim(),
      bio: (bio || 'Professional Astrological Consultant dedicated to authentic Vedic guidance.').trim(),
      gstNumber: type === 'company' ? (gstNumber || '').trim() : undefined,
      referralCode,
      verified: true,
      rating: 5.0,
      consultationsCount: 0,
      isOnline: true,
      ratePerMinute: 25,
      availableSlots: [],
      slotsByDate: {},
      createdAt: new Date().toISOString(),
    };

    db.astrologers.push(newAstrologer);
    logActivity({
      actorId: newAstrologer.id,
      actorName: newAstrologer.name || cleanMobile,
      actorRole: 'astrologer',
      action: 'ASTROLOGER_REGISTERED',
      module: 'auth',
      severity: 'success',
      targetId: cleanMobile,
      summary: `New Astrologer registered: ${newAstrologer.name} (+91 ${cleanMobile}) • ${newAstrologer.city || newAstrologer.state} • Code: ${newAstrologer.referralCode}`,
      ip: req.ip,
    }, db);
    writeDb(db);

    const token = generateToken(newAstrologer, 'astrologer');
    const { passwordHash: _, ...astroData } = newAstrologer;

    return res.status(201).json({
      message: 'Astrologer registered successfully',
      token,
      user: { ...astroData, role: 'astrologer' },
    });
  } catch (error) {
    console.error('Astrologer registration error:', error);
    return res.status(500).json({ error: 'Internal server error during astrologer registration' });
  }
});

app.post('/api/auth/register/vendor', (req, res) => {
  try {
    const {
      shopName,
      contactPerson,
      mobile,
      password,
      confirmPassword,
      country = 'India',
      state = 'Tamil Nadu',
      city,
      address,
      pincode,
      gstNumber,
      category,
      upiId,
    } = req.body;

    const cleanMobile = clean10DigitMobile(mobile);
    if (!shopName || !contactPerson || !cleanMobile || !password || !address) {
      return res.status(400).json({
        error: 'Shop/Business Name, Contact Person, 10-Digit Mobile, Password, and Address are required.',
      });
    }

    if (confirmPassword && password !== confirmPassword) {
      return res.status(400).json({ error: 'Password and Confirm Password do not match.' });
    }

    const db = readDb();
    const existing = db.vendors.find((v) => clean10DigitMobile(v.mobile) === cleanMobile || clean10DigitMobile(v.username) === cleanMobile);
    if (existing) {
      return res.status(400).json({ error: 'Vendor with this mobile number is already registered.' });
    }

    const salt = bcrypt.genSaltSync(8);
    const passwordHash = bcrypt.hashSync(password, salt);

    const newVendor = {
      id: 'vendor-' + uuidv4().substring(0, 8),
      shopName: shopName.trim(),
      contactPerson: contactPerson.trim(),
      mobile: cleanMobile,
      username: cleanMobile,
      passwordHash,
      country: country.trim(),
      state: state.trim(),
      city: (city || '').trim(),
      address: address.trim(),
      pincode: (pincode || '').trim(),
      gstNumber: (gstNumber || 'Unregistered / MSME').trim(),
      category: (category || 'Puja Samagri & Spiritual Essentials').trim(),
      upiId: (upiId || `${cleanMobile}@upi`).trim(),
      verified: true,
      createdAt: new Date().toISOString(),
    };

    db.vendors.push(newVendor);
    writeDb(db);

    const token = generateToken(newVendor, 'vendor');
    const { passwordHash: _, ...vendorData } = newVendor;

    return res.status(201).json({
      message: 'Vendor registered successfully',
      token,
      user: { ...vendorData, role: 'vendor' },
    });
  } catch (error) {
    console.error('Vendor registration error:', error);
    return res.status(500).json({ error: 'Internal server error during vendor registration' });
  }
});

app.post('/api/auth/login', (req, res) => {
  try {
    const { role, mobile, username, password } = req.body;
    const rawMobile = (mobile || username || '').trim();
    const db = readDb();
    const isCompany = role === 'company';
    const cleanMobile = isCompany ? rawMobile : clean10DigitMobile(rawMobile);

    if (!role || !['client', 'astrologer', 'vendor', 'company'].includes(role)) {
      return res.status(400).json({ error: 'Invalid role specified.' });
    }

    if (!cleanMobile || !password) {
      return res.status(400).json({ error: 'Role, Mobile Number/Username, and Password are required.' });
    }

    const bfCheck = checkLoginRateLimit(req, cleanMobile);
    if (!bfCheck.allowed) {
      return res.status(429).json({
        error: `Too many failed login attempts. Please try again after ${bfCheck.retryMin} minute(s).`,
      });
    }

    const cleanPwd = (password || '').trim();
    const otpKey = `${role}:${cleanMobile}`;
    const loginOtpRecord = loginOtpStore.get(otpKey);
    const isOtpMatch = Boolean(
      loginOtpRecord && loginOtpRecord.otp === cleanPwd && Date.now() <= loginOtpRecord.expiresAt
    );

    // Strictly look up account ONLY in the selected role
    const targetAccount = findAccountInRole(db, role, rawMobile);

    if (targetAccount) {
      if (targetAccount.status === 'disabled' || targetAccount.status === 'inactive') {
        return res.status(403).json({
          error: isCompany
            ? 'This company admin account is disabled. Contact a Super Admin.'
            : 'This account is currently inactive. Please contact Astrojit support (+91 95668 23219).',
        });
      }

      const isMatch = (targetAccount.passwordHash && bcrypt.compareSync(password, targetAccount.passwordHash)) || isOtpMatch;
      if (isMatch) {
        clearLoginFailures(req, cleanMobile);
        if (isOtpMatch) loginOtpStore.delete(otpKey);

        if (isCompany) {
          logActivity({
            actorId: targetAccount.id,
            actorName: targetAccount.name || cleanMobile,
            actorRole: 'company',
            action: 'LOGIN_SUCCESS',
            module: 'auth',
            severity: 'success',
            summary: `${targetAccount.adminLevel === 'super_admin' ? 'Super Admin' : 'Admin'} signed in`,
            ip: req.ip,
          });
          const token = generateToken(targetAccount, 'company');
          return res.json({
            message: `${targetAccount.adminLevel === 'super_admin' ? 'Company Super Admin' : 'Company Admin'} login successful`,
            token,
            user: sanitizeCompanyAdmin(targetAccount),
          });
        }

        logActivity({
          actorId: targetAccount.id,
          actorName: targetAccount.name || targetAccount.shopName || cleanMobile,
          actorRole: role,
          action: 'LOGIN_SUCCESS',
          module: 'auth',
          severity: 'success',
          targetId: cleanMobile,
          summary: `${role.charAt(0).toUpperCase() + role.slice(1)} signed in: ${targetAccount.name || targetAccount.shopName || cleanMobile} (+91 ${cleanMobile})`,
          ip: req.ip,
        }, db);
        setImmediate(() => { try { writeDb(db); } catch {} });
        const token = generateToken(targetAccount, role);
        const { passwordHash: _, ...acctData } = targetAccount;
        const referredAstrologer = role === 'client' ? buildReferredAstrologerInfo(db, targetAccount) : undefined;
        return res.json({
          message: `${role.charAt(0).toUpperCase() + role.slice(1)} login successful`,
          token,
          user: {
            ...acctData,
            role,
            username: targetAccount.username || targetAccount.mobile,
            ...(role === 'client' ? { referredAstrologer } : {}),
          },
        });
      }

      // Password didn't match for the selected role — check if it matches an account in another role for the same mobile
      const otherMatches = findAccountsAcrossOtherRoles(db, rawMobile, role).filter(({ account }) =>
        account.passwordHash && bcrypt.compareSync(password, account.passwordHash)
      );
      if (otherMatches.length > 0) {
        const otherRoles = otherMatches.map((m) => m.role);
        return res.status(403).json({
          error: buildWrongRoleMessage(otherRoles),
          wrongRole: true,
          actualRole: otherRoles[0],
          availableRoles: otherRoles,
        });
      }

      recordLoginFailure(req, cleanMobile);
      if (isCompany) {
        logActivity({
          actorId: targetAccount.id,
          actorName: targetAccount.name || cleanMobile,
          actorRole: 'company',
          action: 'LOGIN_FAILED',
          module: 'auth',
          severity: 'warning',
          summary: `Failed login attempt for Company Admin (${cleanMobile})`,
          ip: req.ip,
        });
      }
      return res.status(401).json({
        error: isCompany ? 'Invalid username and password.' : 'Invalid mobile number or password.',
      });
    }

    // No account exists in the selected role — check if this mobile/username belongs to another role
    const otherAccounts = findAccountsAcrossOtherRoles(db, rawMobile, role);
    if (otherAccounts.length > 0) {
      const passwordMatchedRoles = otherAccounts
        .filter(({ account }) => account.passwordHash && bcrypt.compareSync(password, account.passwordHash))
        .map((m) => m.role);
      const targetRoles = passwordMatchedRoles.length > 0
        ? passwordMatchedRoles
        : otherAccounts.map((m) => m.role);
      return res.status(403).json({
        error: buildWrongRoleMessage(targetRoles),
        wrongRole: true,
        actualRole: targetRoles[0],
        availableRoles: targetRoles,
      });
    }

    recordLoginFailure(req, cleanMobile);
    return res.status(401).json({
      error: isCompany ? 'Invalid username and password.' : 'Invalid mobile number or password.',
    });
  } catch (error) {
    console.error('Login error:', error);
    return res.status(500).json({ error: 'Internal server error during login' });
  }
});

// --------------------------------------------------------------------------
// FORGOT PASSWORD / ACCOUNT RECOVERY ENDPOINTS (Meta WhatsApp Cloud API when enabled)
// --------------------------------------------------------------------------
app.post('/api/auth/forgot-password/verify', async (req, res) => {
  try {
    const { role = 'client', mobile } = req.body;
    if (!mobile) {
      return res.status(400).json({ error: 'Mobile number is required for password recovery.' });
    }

    const db = readDb();
    const isCompany = role === 'company';
    const cleanMobile = isCompany ? mobile.trim() : clean10DigitMobile(mobile);
    const account = findAccountInRole(db, role, mobile);

    if (!account) {
      const otherAccounts = findAccountsAcrossOtherRoles(db, mobile, role);
      if (otherAccounts.length > 0) {
        const otherRoles = otherAccounts.map((m) => m.role);
        return res.status(403).json({
          error: buildWrongRoleMessage(otherRoles),
          wrongRole: true,
          actualRole: otherRoles[0],
          availableRoles: otherRoles,
        });
      }
      return res.status(404).json({
        error: `No registered ${ROLE_LABELS[role] || role} account found with mobile number ${cleanMobile}.`,
      });
    }

    const deliveryMobile = clean10DigitMobile(account.mobile || cleanMobile);
    const rateCheck = checkOtpRateLimit(deliveryMobile || cleanMobile, 'forgot_password');
    if (!rateCheck.allowed) {
      return res.status(429).json({
        error: rateCheck.error,
        retryAfterSeconds: rateCheck.retryAfterSeconds,
      });
    }

    const maskedMobile = (deliveryMobile || cleanMobile).length >= 4
      ? (deliveryMobile || cleanMobile).slice(0, 2) + '****' + (deliveryMobile || cleanMobile).slice(-4)
      : '****';

    // Generate a 6-digit OTP and send via Meta WhatsApp Cloud API (when enabled)
    const generatedOtp = Math.floor(100000 + Math.random() * 900000).toString();
    let delivery = { sent: false, mode: 'demo', channel: 'demo' };
    try {
      delivery = await sendWhatsAppOtp({
        mobile: deliveryMobile,
        otp: generatedOtp,
        purpose: 'forgot_password',
      });
    } catch (waErr) {
      return res.status(502).json({
        error: waErr.message || 'Failed to deliver WhatsApp OTP. Please try again.',
      });
    }

    recordOtpSend(deliveryMobile || cleanMobile, 'forgot_password');
    if (delivery?.sent && delivery?.mode === 'whatsapp') {
      recordWhatsappOtpSpend(db, delivery);
      writeDb(db);
    }
    forgotPasswordOtpStore.set(cleanMobile, {
      otp: generatedOtp,
      expiresAt: Date.now() + 5 * 60 * 1000, // 5 minutes
      role,
      attempts: 0,
    });
    const isLive = Boolean(delivery?.sent);
    if (!isLive) {
      console.log(`[ForgotPwd] Demo OTP generated for ${cleanMobile}: ${generatedOtp}`);
    }

    return res.json({
      success: true,
      channel: delivery.channel,
      cooldownSeconds: 60,
      message: delivery.mode === 'whatsapp'
        ? `Account verified for ${account.name || account.shopName || 'User'}. Password reset OTP sent to your WhatsApp (+91 ${maskedMobile}).`
        : delivery.mode === 'sms'
        ? `Account verified for ${account.name || account.shopName || 'User'}. Password reset OTP sent to +91 ${maskedMobile} (SMS / Voice Call).`
        : `Account verified for ${account.name || account.shopName || 'User'}. Verification OTP generated (Demo mode).`,
      name: account.name || account.shopName || account.contactPerson || 'User',
      maskedMobile,
      ...(isLive ? {} : { demoOtp: generatedOtp }),
    });
  } catch (error) {
    console.error('Forgot password verify error:', error);
    return res.status(500).json({ error: 'Internal server error during account verification' });
  }
});

// Super Admin: Check WhatsApp OTP config status & send a test OTP
app.get('/api/admin/whatsapp-otp/status', authenticate, (req, res) => {
  if (req.user?.role !== 'company') {
    return res.status(403).json({ error: 'Super Admin access required.' });
  }
  const cfg = getWhatsAppOtpConfig();
  return res.json({
    enabled: cfg.enabled,
    configured: cfg.configured,
    live: cfg.live,
    templateName: cfg.templateName,
    langCode: cfg.langCode,
    apiVersion: cfg.apiVersion,
    hasPhoneNumberId: Boolean(cfg.phoneNumberId),
    hasAccessToken: Boolean(cfg.accessToken),
  });
});

app.post('/api/admin/whatsapp-otp/test', authenticate, async (req, res) => {
  if (req.user?.role !== 'company') {
    return res.status(403).json({ error: 'Super Admin access required.' });
  }
  try {
    const { mobile } = req.body || {};
    const cleanMobile = clean10DigitMobile(mobile);
    if (!cleanMobile || cleanMobile.length !== 10) {
      return res.status(400).json({ error: 'Please provide a valid 10-digit WhatsApp mobile number.' });
    }
    const testOtp = Math.floor(100000 + Math.random() * 900000).toString();
    const delivery = await sendWhatsAppOtp({ mobile: cleanMobile, otp: testOtp, purpose: 'admin_test' });
    if (delivery?.sent && delivery?.mode === 'whatsapp') {
      const db = readDb();
      recordWhatsappOtpSpend(db, delivery);
      writeDb(db);
    }
    return res.json({
      success: true,
      delivery,
      message: delivery.mode === 'whatsapp'
        ? `Test WhatsApp OTP delivered to +91 ${cleanMobile} (wamid: ${delivery.messageId}).`
        : `Demo mode active (WHATSAPP_OTP_ENABLED=false). Generated test OTP: ${testOtp}`,
    });
  } catch (err) {
    return res.status(502).json({ error: err.message || 'WhatsApp OTP test failed.' });
  }
});

// Super Admin: Get & Update Estimated WhatsApp OTP Prepaid Balance + Low-Balance (< ₹10) Alert
app.get('/api/company/whatsapp-wallet', authenticate, (req, res) => {
  const authCtx = requireCompanyAccess(req, res);
  if (!authCtx) return;
  return res.json(getWhatsappWalletSnapshot(authCtx.db));
});

app.put('/api/company/whatsapp-wallet', authenticate, (req, res) => {
  const authCtx = requireCompanyAccess(req, res, { superAdminOnly: true });
  if (!authCtx) return;
  const { db } = authCtx;
  const w = ensureWhatsappOtpWallet(db);
  const { balanceInr, addAmountInr, alertThresholdInr, costPerOtpInr } = req.body || {};

  if (addAmountInr !== undefined && !Number.isNaN(Number(addAmountInr))) {
    w.balanceInr = Number(Math.max(0, Number(w.balanceInr || 0) + Number(addAmountInr)).toFixed(2));
  } else if (balanceInr !== undefined && !Number.isNaN(Number(balanceInr))) {
    w.balanceInr = Number(Math.max(0, Number(balanceInr)).toFixed(2));
  }
  if (alertThresholdInr !== undefined && !Number.isNaN(Number(alertThresholdInr))) {
    w.alertThresholdInr = Number(Math.max(0, Number(alertThresholdInr)).toFixed(2));
  }
  if (costPerOtpInr !== undefined && !Number.isNaN(Number(costPerOtpInr)) && Number(costPerOtpInr) > 0) {
    w.costPerOtpInr = Number(Number(costPerOtpInr).toFixed(4));
  }
  if (w.balanceInr >= w.alertThresholdInr) {
    w.lowBalanceNotified = false;
  }
  w.lastUpdatedAt = new Date().toISOString();

  logActivity({
    actorId: req.user.id,
    actorName: req.user.name || 'Super Admin',
    actorRole: req.user.role,
    action: 'UPDATE_WHATSAPP_WALLET',
    module: 'admin',
    severity: 'info',
    summary: `Updated WhatsApp OTP wallet balance to ₹${w.balanceInr.toFixed(2)} (Alert threshold: ₹${w.alertThresholdInr})`,
    ip: req.ip,
  }, db);

  writeDb(db);
  return res.json(getWhatsappWalletSnapshot(db));
});

// Company Admin / Super Admin: Lookup any mobile number from Activity Logs to check registration status & form draft details
app.get('/api/company/mobile-lookup/:mobile', authenticate, (req, res) => {
  const authCtx = requireCompanyAccess(req, res);
  if (!authCtx) return;
  const { db } = authCtx;
  const cleanMobile = clean10DigitMobile(req.params.mobile);
  if (!cleanMobile || cleanMobile.length !== 10) {
    return res.status(400).json({ error: 'Valid 10-digit mobile number required.' });
  }

  const registeredAccounts = [];
  (db.astrologers || []).forEach((a) => {
    if (clean10DigitMobile(a.mobile) === cleanMobile || clean10DigitMobile(a.username) === cleanMobile) {
      const { passwordHash, ...safe } = a;
      registeredAccounts.push({ ...safe, role: 'astrologer' });
    }
  });
  (db.clients || []).forEach((c) => {
    if (clean10DigitMobile(c.mobile) === cleanMobile || clean10DigitMobile(c.username) === cleanMobile) {
      const { passwordHash, ...safe } = c;
      registeredAccounts.push({ ...safe, role: 'client' });
    }
  });
  (db.vendors || []).forEach((v) => {
    if (clean10DigitMobile(v.mobile) === cleanMobile || clean10DigitMobile(v.username) === cleanMobile) {
      const { passwordHash, ...safe } = v;
      registeredAccounts.push({ ...safe, role: 'vendor' });
    }
  });

  const matchingLogs = (db.activityLogs || []).filter((l) => {
    const hay = `${l.actorName || ''} ${l.targetId || ''} ${l.summary || ''}`.replace(/\D/g, '');
    return hay.includes(cleanMobile);
  });

  const mergedDraftDetails = {};
  // Walk oldest-to-newest so latest non-empty form values win
  [...matchingLogs].reverse().forEach((l) => {
    const d = l.meta?.draftDetails;
    if (d && typeof d === 'object') {
      Object.entries(d).forEach(([k, v]) => {
        if (v) mergedDraftDetails[k] = v;
      });
    }
  });

  return res.json({
    mobile: cleanMobile,
    isRegistered: registeredAccounts.length > 0,
    registeredAccounts,
    draftDetails: Object.keys(mergedDraftDetails).length > 0 ? mergedDraftDetails : null,
    otpAttempts: matchingLogs.filter((l) => String(l.action || '').includes('OTP')).length,
    recentLogs: matchingLogs.slice(0, 10),
  });
});

app.post('/api/auth/forgot-password/reset', (req, res) => {
  try {
    const { role = 'client', mobile, otp, newPassword } = req.body;
    if (!mobile || !newPassword) {
      return res.status(400).json({ error: 'Mobile number and new password are required.' });
    }

    if (newPassword.length < 6) {
      return res.status(400).json({ error: 'New password must be at least 6 characters long.' });
    }

    const db = readDb();
    const isCompany = role === 'company' || Boolean(findCompanyAdmin(db, mobile));
    const cleanMobile = isCompany ? mobile.trim() : clean10DigitMobile(mobile);
    const cleanOtp = (otp || '').trim();

    // Validate OTP from forgotPasswordOtpStore
    const otpRecord = forgotPasswordOtpStore.get(cleanMobile);
    if (!otpRecord) {
      return res.status(400).json({ error: 'OTP not requested or expired. Please restart password recovery.' });
    }
    if (Date.now() > otpRecord.expiresAt) {
      forgotPasswordOtpStore.delete(cleanMobile);
      return res.status(400).json({ error: 'OTP has expired (5 minutes limit). Please request a new one.' });
    }
    if (otpRecord.otp !== cleanOtp) {
      otpRecord.attempts = (otpRecord.attempts || 0) + 1;
      if (otpRecord.attempts >= 5) {
        forgotPasswordOtpStore.delete(cleanMobile);
        return res.status(429).json({ error: 'Too many invalid OTP attempts. Please request a new OTP.' });
      }
      forgotPasswordOtpStore.set(cleanMobile, otpRecord);
      return res.status(400).json({ error: 'Invalid OTP. Please check the code and try again.' });
    }
    // OTP is valid — consume it (one-time use)
    forgotPasswordOtpStore.delete(cleanMobile);

    const salt = bcrypt.genSaltSync(8);
    const newPasswordHash = bcrypt.hashSync(newPassword, salt);
    let updated = false;

    if (isCompany || role === 'company') {
      const targetAdmin = findCompanyAdmin(db, cleanMobile);
      if (targetAdmin) {
        targetAdmin.passwordHash = newPasswordHash;
        targetAdmin.passwordUpdatedAt = new Date().toISOString();
        if (targetAdmin.isPrimaryRoot || targetAdmin.id === 'company-jit') {
          db.company.passwordHash = newPasswordHash;
        }
        updated = true;
      }
    } else if (role === 'client') {
      const idx = db.clients.findIndex((c) => clean10DigitMobile(c.mobile) === cleanMobile || clean10DigitMobile(c.username) === cleanMobile);
      if (idx !== -1) {
        db.clients[idx].passwordHash = newPasswordHash;
        updated = true;
      }
    } else if (role === 'astrologer') {
      const idx = db.astrologers.findIndex((a) => clean10DigitMobile(a.mobile) === cleanMobile || clean10DigitMobile(a.username) === cleanMobile);
      if (idx !== -1) {
        db.astrologers[idx].passwordHash = newPasswordHash;
        updated = true;
      }
    } else if (role === 'vendor') {
      const idx = db.vendors.findIndex((v) => clean10DigitMobile(v.mobile) === cleanMobile || clean10DigitMobile(v.username) === cleanMobile);
      if (idx !== -1) {
        db.vendors[idx].passwordHash = newPasswordHash;
        updated = true;
      }
    }

    if (!updated) {
      return res.status(404).json({ error: `Account with mobile number ${cleanMobile} could not be updated.` });
    }

    writeDb(db);

    return res.json({
      success: true,
      message: 'Password has been reset successfully! You can now log in with your new password.',
    });
  } catch (error) {
    console.error('Forgot password reset error:', error);
    return res.status(500).json({ error: 'Internal server error during password reset' });
  }
});

app.get('/api/auth/me', authenticate, (req, res) => {
  const db = readDb();
  const { role, mobile } = req.user;

  if (role === 'company') {
    const admin = resolveCompanyActor(db, req.user);
    if (!admin || admin.status === 'disabled') {
      return res.status(401).json({ error: 'Company admin account not active' });
    }
    return res.json({ user: sanitizeCompanyAdmin(admin) });
  }

  if (role === 'client') {
    const client = db.clients.find((c) => c.id === req.user.id || c.mobile === mobile);
    if (!client) return res.status(404).json({ error: 'Client not found' });
    const { passwordHash, ...data } = client;
    return res.json({
      user: {
        ...data,
        role: 'client',
        referredAstrologer: buildReferredAstrologerInfo(db, client),
      },
    });
  }

  if (role === 'astrologer') {
    const astro = db.astrologers.find((a) => a.mobile === mobile);
    if (!astro) return res.status(404).json({ error: 'Astrologer not found' });
    const { passwordHash, ...data } = astro;
    return res.json({ user: { ...data, role: 'astrologer' } });
  }

  if (role === 'vendor') {
    const vendor = db.vendors.find((v) => v.mobile === mobile);
    if (!vendor) return res.status(404).json({ error: 'Vendor not found' });
    const { passwordHash, ...data } = vendor;
    return res.json({ user: { ...data, role: 'vendor' } });
  }

  res.status(400).json({ error: 'Unknown role' });
});

// Update Profile for authenticated user
app.put('/api/user/profile', authenticate, (req, res) => {
  try {
    const db = readDb();
    const { role, mobile } = req.user;
    const updates = req.body;

    if (role === 'client') {
      const idx = db.clients.findIndex((c) => c.mobile === mobile || c.id === req.user.id);
      if (idx === -1) return res.status(404).json({ error: 'Client not found' });
      
      const allowed = ['name', 'fatherName', 'motherName', 'dob', 'dobTime', 'dobPlace', 'email', 'phone', 'address'];
      allowed.forEach(field => {
        if (updates[field] !== undefined) {
          db.clients[idx][field] = updates[field];
        }
      });
      db.clients[idx].updatedAt = new Date().toISOString();
      writeDb(db);
      const { passwordHash, ...safeUser } = db.clients[idx];
      return res.json({
        message: 'Profile updated successfully',
        user: {
          ...safeUser,
          role: 'client',
          referredAstrologer: buildReferredAstrologerInfo(db, db.clients[idx]),
        },
      });
    }

    if (role === 'astrologer') {
      const idx = db.astrologers.findIndex((a) => a.mobile === mobile || a.id === req.user.id);
      if (idx === -1) return res.status(404).json({ error: 'Astrologer not found' });
      
      const allowedAstro = [
        'name', 'email', 'address', 'specializations', 'experience', 'languages', 'bio',
        'officeAddress', 'contactPerson', 'phone', 'mobile',
        'googleMeetLink', 'consultationFee', 'consultationDuration', 'workingHours'
      ];
      allowedAstro.forEach(field => {
        if (updates[field] !== undefined) db.astrologers[idx][field] = updates[field];
      });
      if (db.astrologers[idx].googleMeetLink !== undefined) {
        const rawMeet = String(db.astrologers[idx].googleMeetLink || '').trim();
        if (!rawMeet) {
          db.astrologers[idx].googleMeetLink = '';
        } else if (/^https?:\/\//i.test(rawMeet)) {
          db.astrologers[idx].googleMeetLink = rawMeet;
        } else {
          const code = rawMeet.replace(/^meet\.google\.com\//i, '').replace(/\s+/g, '');
          db.astrologers[idx].googleMeetLink = `https://meet.google.com/${code}`;
        }
      }

      if (!db.astrologers[idx].pagerHeader) {
        db.astrologers[idx].pagerHeader = {
          invocation: '',
          line1: '',
          line2: '',
          address1: '',
          address2: '',
          phoneEmail: '',
          astrologerLogo: ''
        };
      }

      if (updates.pagerHeader && typeof updates.pagerHeader === 'object') {
        const cur = db.astrologers[idx].pagerHeader || {};
        db.astrologers[idx].pagerHeader = {
          invocation: updates.pagerHeader.invocation !== undefined ? updates.pagerHeader.invocation : (cur.invocation || ''),
          line1: updates.pagerHeader.line1 !== undefined ? updates.pagerHeader.line1 : (cur.line1 || ''),
          line2: updates.pagerHeader.line2 !== undefined ? updates.pagerHeader.line2 : (cur.line2 || ''),
          address1: updates.pagerHeader.address1 !== undefined ? updates.pagerHeader.address1 : (cur.address1 || ''),
          address2: updates.pagerHeader.address2 !== undefined ? updates.pagerHeader.address2 : (cur.address2 || ''),
          phoneEmail: updates.pagerHeader.phoneEmail !== undefined ? updates.pagerHeader.phoneEmail : (cur.phoneEmail || ''),
          astrologerLogo: updates.pagerHeader.astrologerLogo !== undefined ? updates.pagerHeader.astrologerLogo : (cur.astrologerLogo || '')
        };
      }

      if (updates.invocation !== undefined) db.astrologers[idx].pagerHeader.invocation = updates.invocation;
      if (updates.brandLine1 !== undefined) db.astrologers[idx].pagerHeader.line1 = updates.brandLine1;
      if (updates.brandLine2 !== undefined) db.astrologers[idx].pagerHeader.line2 = updates.brandLine2;
      if (updates.address1 !== undefined) db.astrologers[idx].pagerHeader.address1 = updates.address1;
      if (updates.address2 !== undefined) db.astrologers[idx].pagerHeader.address2 = updates.address2;
      if (updates.phoneEmail !== undefined) db.astrologers[idx].pagerHeader.phoneEmail = updates.phoneEmail;
      if (updates.astrologerLogo !== undefined) db.astrologers[idx].pagerHeader.astrologerLogo = updates.astrologerLogo;

      db.astrologers[idx].updatedAt = new Date().toISOString();
      writeDb(db);
      const { passwordHash, ...safeUser } = db.astrologers[idx];
      return res.json({ message: 'Profile updated successfully', user: { ...safeUser, role: 'astrologer' } });
    }

    if (role === 'vendor') {
      const idx = db.vendors.findIndex((v) => v.mobile === mobile || v.id === req.user.id);
      if (idx === -1) return res.status(404).json({ error: 'Vendor not found' });
      ['shopName', 'contactPerson', 'city', 'upiId'].forEach(field => {
        if (updates[field] !== undefined) db.vendors[idx][field] = updates[field];
      });
      db.vendors[idx].updatedAt = new Date().toISOString();
      writeDb(db);
      const { passwordHash, ...safeUser } = db.vendors[idx];
      return res.json({ message: 'Profile updated successfully', user: { ...safeUser, role: 'vendor' } });
    }

    if (role === 'company') {
      const admin = resolveCompanyActor(db, req.user);
      if (!admin) return res.status(404).json({ error: 'Company admin account not found' });
      ['name', 'email', 'fatherName', 'motherName', 'dob', 'dobTime', 'dobPlace', 'city', 'state', 'country', 'caste', 'gotra', 'religion'].forEach(field => {
        if (updates[field] !== undefined) {
          admin[field] = updates[field];
          if (admin.isPrimaryRoot || admin.id === 'company-jit') {
            db.company[field] = updates[field];
          }
        }
      });
      admin.updatedAt = new Date().toISOString();
      writeDb(db);
      return res.json({ message: 'Company settings updated', user: sanitizeCompanyAdmin(admin) });
    }

    return res.status(400).json({ error: 'Unsupported role' });
  } catch (err) {
    console.error('Update profile error:', err);
    return res.status(500).json({ error: 'Failed to update profile' });
  }
});

// Change Password for authenticated user
app.post('/api/user/change-password', authenticate, (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;
    if (!currentPassword || !newPassword) {
      return res.status(400).json({ error: 'Current password and new password are required' });
    }
    if (newPassword.length < 6) {
      return res.status(400).json({ error: 'New password must be at least 6 characters long' });
    }

    const db = readDb();
    const { role, mobile } = req.user;
    let target = null;

    if (role === 'client') target = db.clients.find(c => c.mobile === mobile || c.id === req.user.id);
    else if (role === 'astrologer') target = db.astrologers.find(a => a.mobile === mobile || a.id === req.user.id);
    else if (role === 'vendor') target = db.vendors.find(v => v.mobile === mobile || v.id === req.user.id);
    else if (role === 'company') target = resolveCompanyActor(db, req.user);

    if (!target) return res.status(404).json({ error: 'User record not found' });

    // Check old password
    const valid = bcrypt.compareSync(currentPassword, target.passwordHash);
    if (!valid) {
      return res.status(401).json({ error: 'Current password does not match' });
    }

    target.passwordHash = bcrypt.hashSync(newPassword, 8);
    target.passwordUpdatedAt = new Date().toISOString();
    if (role === 'company' && (target.isPrimaryRoot || target.id === 'company-jit')) {
      db.company.passwordHash = target.passwordHash;
    }
    writeDb(db);

    return res.json({ message: 'Password updated successfully!' });
  } catch (err) {
    console.error('Change password error:', err);
    return res.status(500).json({ error: 'Failed to update password' });
  }
});

// Update User Settings & Preferences
app.put('/api/user/settings', authenticate, (req, res) => {
  try {
    const { settings } = req.body;
    const db = readDb();
    const { role, mobile } = req.user;
    let target = null;

    if (role === 'client') target = db.clients.find(c => c.mobile === mobile || c.id === req.user.id);
    else if (role === 'astrologer') target = db.astrologers.find(a => a.mobile === mobile || a.id === req.user.id);
    else if (role === 'vendor') target = db.vendors.find(v => v.mobile === mobile || v.id === req.user.id);
    else if (role === 'company') target = resolveCompanyActor(db, req.user);

    if (!target) return res.status(404).json({ error: 'User record not found' });

    target.settings = { ...(target.settings || {}), ...settings };
    writeDb(db);

    return res.json({ message: 'Settings saved successfully', settings: target.settings });
  } catch (err) {
    console.error('Update settings error:', err);
    return res.status(500).json({ error: 'Failed to save settings' });
  }
});

// --------------------------------------------------------------------------
// 2. PANCHANGAM, GLOBAL GEO SEARCH & HOROSCOPE
// --------------------------------------------------------------------------

app.get('/api/geo/search', (req, res) => {
  try {
    const q = String(req.query.q || '').trim();
    const limit = Math.max(1, Math.min(50, parseInt(req.query.limit, 10) || 25));
    const results = searchWorldCities(q, limit);
    return res.json({ query: q, count: results.length, cities: results });
  } catch (error) {
    console.error('Global geo search error:', error);
    return res.status(500).json({ error: 'Failed to search global cities' });
  }
});

app.get('/api/geo/countries', (req, res) => {
  try {
    const countries = getAllWorldCountries();
    res.setHeader('Cache-Control', 'public, max-age=86400');
    return res.json({ count: countries.length, countries });
  } catch (error) {
    console.error('Global geo countries error:', error);
    return res.status(500).json({ error: 'Failed to load world countries' });
  }
});

app.get('/api/geo/states', (req, res) => {
  try {
    const country = String(req.query.country || '').trim();
    if (!country) return res.json({ country: '', countryCode: '', count: 0, states: [] });
    const data = getWorldStatesForCountry(country);
    res.setHeader('Cache-Control', 'public, max-age=86400');
    return res.json({ ...data, count: data.states.length });
  } catch (error) {
    console.error('Global geo states error:', error);
    return res.status(500).json({ error: 'Failed to load states for country' });
  }
});

app.get('/api/geo/cities', (req, res) => {
  try {
    const country = String(req.query.country || '').trim();
    const state = String(req.query.state || '').trim();
    const q = String(req.query.q || '').trim();
    const limit = Math.max(1, Math.min(200, parseInt(req.query.limit, 10) || 80));
    if (!country) return res.json({ country: '', state: '', count: 0, cities: [] });
    const cities = getWorldCitiesForState(country, state, q, limit);
    res.setHeader('Cache-Control', 'public, max-age=3600');
    return res.json({ country, state, query: q, count: cities.length, cities });
  } catch (error) {
    console.error('Global geo cities error:', error);
    return res.status(500).json({ error: 'Failed to load cities' });
  }
});

app.get('/api/panchangam', (req, res) => {
  try {
    const { date, lat, lon, utcOffset, city, reckoning } = req.query;
    const panchangam = getDailyPanchangam(date, { lat, lon, utcOffset, city, reckoning });
    return res.json(panchangam);
  } catch (error) {
    console.error('Panchangam calculation error:', error);
    return res.status(500).json({ error: 'Failed to calculate panchangam' });
  }
});

app.get('/api/panchangam-muhurtham/sheet', (req, res) => {
  try {
    const data = generatePanchangamMuhurthamSheet(req.query || {});
    return res.json(data);
  } catch (error) {
    console.error('Panchangam Muhurtham GET error:', error);
    return res.status(400).json({ error: error.message || 'Failed to generate Panchangam Muhurtham sheet' });
  }
});

app.post('/api/panchangam-muhurtham/sheet', (req, res) => {
  try {
    const data = generatePanchangamMuhurthamSheet(req.body || {});
    return res.json(data);
  } catch (error) {
    console.error('Panchangam Muhurtham POST error:', error);
    return res.status(400).json({ error: error.message || 'Failed to generate Panchangam Muhurtham sheet' });
  }
});

app.get('/api/client/profile-by-mobile/:mobile', authenticate, (req, res) => {
  try {
    const db = readDb();
    const lookupKey = req.params.mobile.trim();
    const cleanedLookup = clean10DigitMobile(lookupKey);
    // Prioritize exact client ID / Global Client Code first so family members sharing a mobile never collide
    const client =
      db.clients.find(
        (c) =>
          c.id === lookupKey ||
          (c.clientCode && c.clientCode.toUpperCase() === lookupKey.toUpperCase())
      ) ||
      db.clients.find(
        (c) =>
          c.mobile === lookupKey ||
          (cleanedLookup && cleanedLookup.length === 10 && clean10DigitMobile(c.mobile) === cleanedLookup)
      );

    if (!client) {
      return res.status(404).json({ error: 'Client with this mobile number does not exist.' });
    }

    const clientCleanMobile = clean10DigitMobile(client.mobile || '');
    const clientNormName = String(client.name || '').trim().toLowerCase();
    const clientConsultations = (db.consultations || [])
      .filter((c) => {
        // Strict isolation: if note has clientId, it belongs ONLY to that exact client
        if (c.clientId) {
          return c.clientId === client.id;
        }
        // Legacy notes without clientId: match by normalized mobile (and name if recorded)
        const noteCleanMobile = clean10DigitMobile(c.clientMobile || '');
        const mobileMatches =
          (clientCleanMobile && noteCleanMobile && noteCleanMobile === clientCleanMobile) ||
          (client.mobile && (c.clientMobile || '').trim() === client.mobile.trim());
        if (!mobileMatches) return false;
        const noteNormName = String(c.clientName || '').trim().toLowerCase();
        if (noteNormName && clientNormName && noteNormName !== clientNormName) return false;
        return true;
      })
      .sort((a, b) => new Date(b.date || b.consultationDate || 0) - new Date(a.date || a.consultationDate || 0));

    return res.json({
      client,
      consultationHistory: clientConsultations,
    });
  } catch (error) {
    console.error('Fetch client by mobile error:', error);
    return res.status(500).json({ error: 'Failed to fetch client profile' });
  }
});

// Fetch all saved profiles for the logged-in client account
app.get('/api/client/profiles', authenticate, (req, res) => {
  try {
    const db = readDb();
    const cleanMobile = clean10DigitMobile(req.user.mobile || req.user.username);
    const client = db.clients.find(c => {
      const cMob = clean10DigitMobile(c.mobile || c.username);
      return (cMob && cMob === cleanMobile) || c.id === req.user.id || c.username === req.user.mobile;
    });

    if (!client) {
      return res.status(404).json({ error: 'Client account not found.' });
    }

    return res.json({
      primaryProfile: {
        id: 'primary',
        name: client.name || 'Self',
        isPrimary: true,
        dob: client.dob,
        dobTime: client.dobTime,
        dobTime12: client.dobTime12,
        dobPlace: client.dobPlace || client.place || client.city,
        city: client.dobPlace || client.place || client.city,
        country: client.country || 'India',
        state: client.state || 'Tamil Nadu',
        lat: client.lat,
        lon: client.lon,
        utcOffset: client.utcOffset || '05:30 UTC',
        fatherName: client.fatherName || client.father || '',
        motherName: client.motherName || client.mother || '',
        nativePlace: client.nativePlace || '',
        gender: client.gender || 'male',
        mobile: client.mobile,
      },
      profiles: client.profiles || []
    });
  } catch (error) {
    console.error('Fetch client profiles error:', error);
    return res.status(500).json({ error: 'Failed to fetch client profiles' });
  }
});

// Save another profile under the same client account
app.post('/api/client/profiles', authenticate, (req, res) => {
  try {
    const db = readDb();
    const cleanMobile = clean10DigitMobile(req.user.mobile || req.user.username);
    const clientIndex = db.clients.findIndex(c => {
      const cMob = clean10DigitMobile(c.mobile || c.username);
      return (cMob && cMob === cleanMobile) || c.id === req.user.id || c.username === req.user.mobile;
    });

    if (clientIndex === -1) {
      return res.status(404).json({ error: 'Client account not found.' });
    }

    const {
      name,
      dob,
      dobTime,
      dobTime12,
      country = 'India',
      state = 'Tamil Nadu',
      city = '',
      lat,
      lon,
      utcOffset = '05:30 UTC',
      fatherName = '',
      motherName = '',
      nativePlace = '',
      gender = 'male',
      relationship = 'Family Member'
    } = req.body;

    if (!name || !name.trim()) {
      return res.status(400).json({ error: 'Full Name is required.' });
    }
    if (!dob) {
      return res.status(400).json({ error: 'Date of Birth is required.' });
    }

    if (!db.clients[clientIndex].profiles) {
      db.clients[clientIndex].profiles = [];
    }

    const candidateFive = {
      name: name.trim(),
      dob: dob.trim(),
      dobTime: (dobTime || dobTime12 || '').trim(),
      gender: (gender || 'male').trim(),
      dobPlace: (city || nativePlace || '').trim(),
    };
    const dupProfile =
      isExactFiveFieldClientMatch(db.clients[clientIndex], candidateFive) ||
      db.clients[clientIndex].profiles.some((p) => isExactFiveFieldClientMatch(p, candidateFive)) ||
      db.clients.some((c) => isExactFiveFieldClientMatch(c, candidateFive));
    if (dupProfile) {
      return res.status(409).json({
        error: 'This person is already registered with the same Full Name, Date of Birth, Birth Time, Gender & Place of Birth. Duplicate entry is restricted.',
        alreadySaved: true,
      });
    }

    const newProfile = {
      id: 'prof_' + Date.now(),
      name: name.trim(),
      relationship,
      dob,
      dobTime: dobTime || '',
      dobTime12: dobTime12 || '',
      country,
      state,
      city: city || '',
      dobPlace: city || '',
      lat: lat ? Number(lat) : null,
      lon: lon ? Number(lon) : null,
      utcOffset,
      fatherName,
      motherName,
      nativePlace,
      gender,
      createdAt: new Date().toISOString()
    };

    db.clients[clientIndex].profiles.push(newProfile);
    writeDb(db);

    return res.status(201).json({
      message: 'Profile saved successfully to your account',
      profile: newProfile,
      profiles: db.clients[clientIndex].profiles
    });
  } catch (error) {
    console.error('Save client profile error:', error);
    return res.status(500).json({ error: 'Failed to save profile' });
  }
});

// Delete a saved profile from client account
app.delete('/api/client/profiles/:id', authenticate, (req, res) => {
  try {
    const db = readDb();
    const cleanMobile = clean10DigitMobile(req.user.mobile || req.user.username);
    const clientIndex = db.clients.findIndex(c => {
      const cMob = clean10DigitMobile(c.mobile || c.username);
      return (cMob && cMob === cleanMobile) || c.id === req.user.id || c.username === req.user.mobile;
    });

    if (clientIndex === -1) {
      return res.status(404).json({ error: 'Client account not found.' });
    }

    if (db.clients[clientIndex].profiles) {
      db.clients[clientIndex].profiles = db.clients[clientIndex].profiles.filter(p => p.id !== req.params.id);
      writeDb(db);
    }

    return res.json({
      message: 'Profile deleted successfully',
      profiles: db.clients[clientIndex].profiles || []
    });
  } catch (error) {
    console.error('Delete client profile error:', error);
    return res.status(500).json({ error: 'Failed to delete profile' });
  }
});

// Register a new client account directly by astrologer + generate credentials + receipt
function isFutureDobServer(rawDob) {
  if (!rawDob) return false;
  const s = String(rawDob).trim();
  const datePart = s.includes('T') ? s.split('T')[0] : s;
  const parts = datePart.split(/[-/.]/);
  let iso = datePart;
  if (parts.length === 3 && parts[2].length === 4) {
    iso = `${parts[2]}-${parts[1].padStart(2, '0')}-${parts[0].padStart(2, '0')}`;
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso)) return false;
  const now = new Date();
  const todayIso = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  return iso > todayIso;
}

function normalizeTime24ForMatch(rawTime = '') {
  const s = String(rawTime || '').trim();
  if (!s) return '12:00:00';
  const ampmMatch = s.match(/^(\d{1,2}):(\d{1,2})(?::(\d{1,2}))?\s*(AM|PM)$/i);
  if (ampmMatch) {
    let h = parseInt(ampmMatch[1], 10);
    const m = String(parseInt(ampmMatch[2], 10)).padStart(2, '0');
    const sec = String(parseInt(ampmMatch[3] || '0', 10)).padStart(2, '0');
    const period = ampmMatch[4].toUpperCase();
    if (period === 'PM' && h < 12) h += 12;
    if (period === 'AM' && h === 12) h = 0;
    return `${String(h).padStart(2, '0')}:${m}:${sec}`;
  }
  const hmsMatch = s.match(/^(\d{1,2}):(\d{1,2})(?::(\d{1,2}))?$/);
  if (hmsMatch) {
    const h = String(parseInt(hmsMatch[1], 10)).padStart(2, '0');
    const m = String(parseInt(hmsMatch[2], 10)).padStart(2, '0');
    const sec = String(parseInt(hmsMatch[3] || '0', 10)).padStart(2, '0');
    return `${h}:${m}:${sec}`;
  }
  return s.toLowerCase();
}

function normalizePlaceForMatch(place) {
  if (!place) return '';
  const raw = typeof place === 'string' ? place : (place.name || place.city || '');
  return String(raw).trim().toLowerCase().split(',')[0].trim();
}

function isFourFieldBirthMatch(c, { dob, dobTime, gender, dobPlace }) {
  const dobA = (c?.dob || '').trim();
  const dobB = (dob || '').trim();
  if (!dobA || !dobB || dobA !== dobB) return false;

  const rawTimeA = c?.dobTime || c?.dobTime12 || '';
  const rawTimeB = dobTime || '';
  if (!rawTimeA || !rawTimeB) return false;
  const timeA = normalizeTime24ForMatch(rawTimeA);
  const timeB = normalizeTime24ForMatch(rawTimeB);
  if (!timeA || !timeB || timeA !== timeB) return false;

  const genderA = (c?.gender || 'male').trim().toLowerCase();
  const genderB = (gender || 'male').trim().toLowerCase();
  if (!genderA || !genderB || genderA !== genderB) return false;

  const placeA = normalizePlaceForMatch(c?.dobPlace || c?.city || '');
  const placeB = normalizePlaceForMatch(dobPlace || '');
  if (!placeA || !placeB || placeA !== placeB) return false;

  return true;
}

function isExactFiveFieldClientMatch(c, { name, dob, dobTime, gender, dobPlace }) {
  const nameA = (c?.name || '').trim().replace(/\s+/g, ' ').toLowerCase();
  const nameB = (name || '').trim().replace(/\s+/g, ' ').toLowerCase();
  if (!nameA || !nameB || nameA !== nameB) return false;
  return isFourFieldBirthMatch(c, { dob, dobTime, gender, dobPlace });
}

// Global 4-field birth match lookup across ALL clients (irrespective of astrologer)
// Considers: DOB, Birth Time, Gender & Place of Birth — returns all matching clients for click-to-autofill
app.post('/api/clients/check-duplicate', authenticate, (req, res) => {
  try {
    const { dob, dobTime, gender, dobPlace, city } = req.body || {};
    const resolvedPlace = (typeof dobPlace === 'string' ? dobPlace : (dobPlace?.name || city || '')).trim();
    if (!dob?.trim() || !dobTime?.trim() || !gender?.trim() || !resolvedPlace) {
      return res.json({ exists: false, matches: [], client: null });
    }
    const db = readDb();
    const matchedList = (db.clients || []).filter((c) =>
      isFourFieldBirthMatch(c, {
        dob,
        dobTime,
        gender,
        dobPlace: resolvedPlace,
      }),
    );
    if (!matchedList.length) {
      return res.json({ exists: false, matches: [], client: null });
    }
    const safeMatches = matchedList.map((match) => {
      const { passwordHash: _, ...safeMatch } = match;
      const refAstro = (db.astrologers || []).find(
        (a) => a.id === match.referredByAstrologerId || a.id === match.astrologerId || a.id === match.registeredByAstrologerId,
      );
      return {
        ...safeMatch,
        referredByName: match.referredByAstrologerName || refAstro?.name || '',
      };
    });
    return res.json({
      exists: true,
      matches: safeMatches,
      client: safeMatches[0],
      referredByName: safeMatches[0]?.referredByName || '',
    });
  } catch (err) {
    console.error('Duplicate check error:', err);
    return res.status(500).json({ error: 'Failed to check duplicate client' });
  }
});

app.post('/api/astrologer/register-client', authenticate, (req, res) => {
  try {
    const db = readDb();
    const astro = (db.astrologers || []).find((a) => a.mobile === req.user.mobile || a.id === req.user.id)
      || (db.astrologers && db.astrologers.length > 0 ? db.astrologers[0] : null)
      || { id: 'admin-jit', name: 'Astrojit Headquarters', mobile: req.user.mobile || 'jit_admin', referralCode: 'JIT' };

    const {
      name,
      fatherName = '',
      motherName = '',
      gender = 'male',
      maritalStatus = '',
      dob,
      dobTime,
      dobPlace,
      nativePlace = '',
      mobile,
      email = '',
      gotra = '',
      initialPassword = '',
      password = '',
      country = 'India',
      state = 'Tamil Nadu',
      city = '',
      latitude = '',
      longitude = '',
      coordinates = '',
      dobTime12 = '',
      starBasis = 'moon',
      clientCategory = 'horoscope',
    } = req.body;
    const normalizedCategory = clientCategory === 'matchmaking' ? 'matchmaking' : 'horoscope';

    const cleanMobile = clean10DigitMobile(mobile || req.body.username || '');
    if (!name || !name.trim()) {
      return res.status(400).json({
        error: 'Client Name is required.',
      });
    }

    const resolvedDob = (dob || req.body.birthDate || req.body.date || '1995-01-01').trim();
    if (isFutureDobServer(resolvedDob)) {
      return res.status(400).json({
        error: 'Date of Birth cannot be in the future. Only present or past dates are allowed.',
      });
    }
    const resolvedTime = (dobTime || dobTime12 || req.body.time || '12:00:00').trim();
    const resolvedTime12 = (dobTime12 || dobTime || '12:00:00 PM').trim();
    const resolvedPlace = (typeof dobPlace === 'string' ? dobPlace : (dobPlace?.name || city || req.body.place || nativePlace || 'Salem')).trim();
    const resolvedMaritalStatus = sanitizeClientMaritalStatus(maritalStatus, resolvedDob, gender);
    const cleanPassword = (initialPassword || password || req.body.password || 'Client@123').trim();
    const salt = bcrypt.genSaltSync(8);
    const passwordHash = bcrypt.hashSync(cleanPassword, salt);

    // Find existing client ONLY if explicit id/clientCode was passed;
    // otherwise check if ALL 4 fields (name, dob, dobTime, mobile) match an existing profile.
    let client = null;
    if (req.body.id) {
      client = db.clients.find((c) => c.id === req.body.id);
    } else if (req.body.clientCode) {
      client = db.clients.find((c) => c.clientCode === req.body.clientCode);
    } else {
      const exactMatch = db.clients.find((c) =>
        isExactFiveFieldClientMatch(c, {
          name,
          dob: resolvedDob,
          dobTime: resolvedTime,
          gender,
          dobPlace: resolvedPlace,
        }),
      );
      if (exactMatch) {
        const prevCats = Array.isArray(exactMatch.categories)
          ? exactMatch.categories
          : [exactMatch.clientCategory || 'horoscope'];
        if (!prevCats.includes(normalizedCategory)) {
          exactMatch.categories = [...prevCats, normalizedCategory];
          if (!exactMatch.clientCategory) exactMatch.clientCategory = normalizedCategory;
          writeDb(db);
        }
        const { passwordHash: _, ...safeMatch } = exactMatch;
        const refAstro = (db.astrologers || []).find(
          (a) => a.id === exactMatch.referredByAstrologerId || a.id === exactMatch.astrologerId,
        );
        return res.status(409).json({
          error: 'This person is already registered on Astrojit. Existing details have been loaded — duplicate entry not allowed.',
          alreadySaved: true,
          client: safeMatch,
          referredByName: exactMatch.referredByAstrologerName || refAstro?.name || '',
        });
      }
    }

    // Generate unique Client Code CLI-XXXXXX
    const generateUniqueClientCode = () => {
      let code;
      do {
        code = 'CLI-' + Math.floor(100000 + Math.random() * 900000);
      } while (db.clients.some((c) => c.clientCode === code));
      return code;
    };

    const clientCode = client?.clientCode || generateUniqueClientCode();

    if (client) {
      // If client is already registered under another astrologer, block hijacking
      if (cleanMobile && client.registeredByAstrologerId && client.registeredByAstrologerId !== astro.id) {
        return res.status(400).json({
          error: 'A client with this mobile number is already registered under another astrologer.',
        });
      }

      // Update existing client with latest particulars and associate with this astrologer
      client.name = name.trim();
      client.fatherName = fatherName.trim();
      client.motherName = motherName.trim();
      client.gender = gender;
      client.maritalStatus = resolvedMaritalStatus;
      client.dob = resolvedDob;
      client.dobTime = resolvedTime;
      client.dobPlace = resolvedPlace;
      client.nativePlace = (nativePlace || resolvedPlace).trim();
      client.email = email.trim();
      client.gotra = gotra.trim();
      client.country = country;
      client.state = state;
      client.city = resolvedPlace;
      client.latitude = latitude;
      client.longitude = longitude;
      client.coordinates = coordinates || (latitude && longitude ? `${latitude} , ${longitude}` : '');
      client.dobTime12 = resolvedTime12;
      client.starBasis = starBasis;
      client.astrologerReferralCode = astro.referralCode || req.user.referralCode || '';
      client.registeredByAstrologerId = astro.id;
      client.registeredByAstrologerName = astro.name || '';
      client.referredByAstrologerId = astro.id;
      client.referredByAstrologerName = astro.name || '';
      client.defaultAstrologerId = astro.id;
      client.defaultAstrologerName = astro.name || '';
      client.clientCode = clientCode;
      client.plainInitialPassword = cleanPassword;
      client.passwordHash = passwordHash;
      client.mobile = cleanMobile;
      client.username = cleanMobile;
      const existingCats = Array.isArray(client.categories)
        ? client.categories
        : [client.clientCategory || 'horoscope'];
      client.categories = existingCats.includes(normalizedCategory) ? existingCats : [...existingCats, normalizedCategory];
      client.clientCategory = client.clientCategory || normalizedCategory;
      client.updatedAt = new Date().toISOString();
    } else {
      // Create new client
      client = {
        id: 'client-' + uuidv4().substring(0, 8),
        clientCode,
        clientCategory: normalizedCategory,
        categories: [normalizedCategory],
        name: name.trim(),
        fatherName: fatherName.trim(),
        motherName: motherName.trim(),
        gender,
        maritalStatus: resolvedMaritalStatus,
        dob: resolvedDob,
        dobTime: resolvedTime,
        dobPlace: resolvedPlace,
        nativePlace: (nativePlace || resolvedPlace).trim(),
        country,
        state,
        city: resolvedPlace,
        latitude,
        longitude,
        coordinates: coordinates || (latitude && longitude ? `${latitude} , ${longitude}` : ''),
        dobTime12: resolvedTime12,
        starBasis,
        mobile: cleanMobile,
        username: cleanMobile,
        email: email.trim(),
        gotra: gotra.trim(),
        passwordHash,
        plainInitialPassword: cleanPassword,
        astrologerReferralCode: astro.referralCode || req.user.referralCode || '',
        registeredByAstrologerId: astro.id,
        registeredByAstrologerName: astro.name || '',
        referredByAstrologerId: astro.id,
        referredByAstrologerName: astro.name || '',
        defaultAstrologerId: astro.id,
        defaultAstrologerName: astro.name || '',
        createdAt: new Date().toISOString(),
        isMatchmakingSubscribed: false,
      };
      db.clients.push(client);
    }

    // Parse or build astrological snapshot safely
    const snap = req.body.astrologicalSnapshot || client.astrologicalSnapshot || {};
    const astrologicalSnapshot = {
      starBasis: snap.starBasis || client.starBasis || 'moon',
      starBasisLabel: snap.starBasisLabel || (client.starBasis === 'sun' ? 'Sun Star (Surya Nakshatra)' : 'Moon Star (Chandra Nakshatra)'),
      nakshatra: snap.nakshatra || client.nakshatra || '',
      pada: snap.pada || client.pada || '',
      moonSign: snap.moonSign || client.rasi || '',
      lagna: snap.lagna || client.lagna || '',
      lagnaSubhas: snap.lagnaSubhas || client.lagnaSubhas || '',
      lagnaPapas: snap.lagnaPapas || client.lagnaPapas || '',
      lagnaSubhaPavar: snap.lagnaSubhaPavar || client.lagnaSubhaPavar || '',
      dashaBalance: snap.dashaBalance || client.dashaBalance || '',
      gana: snap.gana || client.gana || '',
      yoni: snap.yoni || client.yoni || '',
    };
    client.astrologicalSnapshot = astrologicalSnapshot;
    client.nakshatra = astrologicalSnapshot.nakshatra;
    client.pada = astrologicalSnapshot.pada;
    client.rasi = astrologicalSnapshot.moonSign;
    client.lagna = astrologicalSnapshot.lagna;
    client.dashaBalance = astrologicalSnapshot.dashaBalance;

    writeDb(db);

    // Build complete registration acknowledgement receipt
    const receipt = {
      receiptNumber: 'REC-' + Date.now().toString().slice(-6),
      clientCode: client.clientCode,
      registrationDate: client.createdAt || new Date().toISOString(),
      astrologer: {
        id: astro.id,
        name: astro.name || '',
        mobile: astro.mobile || '',
        email: astro.email || '',
        referralCode: astro.referralCode || '',
        experience: astro.experience || '',
        officeAddress: astro.officeAddress || astro.address || '',
        association: astro.association || '',
        associationLogo: astro.associationLogo || null,
        languages: astro.languages || '',
      },
      client: {
        id: client.id,
        name: client.name,
        fatherName: client.fatherName,
        motherName: client.motherName,
        gender: client.gender,
        mobile: client.mobile,
        email: client.email || '',
        dob: client.dob,
        dobTime: client.dobTime,
        dobTime12: client.dobTime12 || client.dobTime,
        dobPlace: client.dobPlace,
        nativePlace: client.nativePlace,
        country: client.country || 'India',
        state: client.state || '',
        city: client.city || '',
        latitude: client.latitude || '',
        longitude: client.longitude || '',
        coordinates: client.coordinates || (client.latitude && client.longitude ? `${client.latitude} , ${client.longitude}` : ''),
        gotra: client.gotra,
        starBasis: client.starBasis || 'moon',
        starBasisLabel: client.starBasis === 'sun' ? 'Sun Star (Surya Nakshatra)' : 'Moon Star (Chandra Nakshatra)',
      },
      astrologicalSnapshot,
      credentials: {
        portalUrl: `${req.headers.origin || (req.headers.host ? `${req.protocol || 'http'}://${req.headers.host}` : 'http://localhost:3005')}/login`,
        username: client.mobile || client.clientCode,
        initialPassword: client.plainInitialPassword || cleanPassword,
        loginType: client.mobile ? 'Mobile Number + Password' : 'Client ID (Add Mobile to Enable Login)',
      },
    };

    const { passwordHash: _, ...clientData } = client;
    logActivity({
      actorId: astro.id,
      actorName: astro.name || astro.mobile || 'Astrologer',
      actorRole: req.user?.role || 'astrologer',
      action: 'CLIENT_REGISTERED_BY_ASTROLOGER',
      module: 'clients',
      severity: 'success',
      targetId: client.mobile || client.clientCode || client.id,
      summary: `Registered client ${client.name} (${client.clientCode || client.id}${client.mobile ? ` • +91 ${client.mobile}` : ''}) • DOB: ${client.dob || '—'} ${client.dobTime || ''}, ${client.dobPlace || '—'}`,
      ip: req.ip,
    }, db);
    writeDb(db);
    return res.status(201).json({
      message: 'Client account registered and saved successfully!',
      client: clientData,
      receipt,
    });
  } catch (error) {
    console.error('Astrologer client registration error:', error);
    return res.status(500).json({ error: 'Failed to register client: ' + error.message });
  }
});

// Retrieve official registration receipt for any client
app.get('/api/astrologer/client-receipt/:clientId', authenticate, (req, res) => {
  try {
    const db = readDb();
    const astro = (db.astrologers || []).find((a) => a.mobile === req.user.mobile || a.id === req.user.id)
      || (db.astrologers && db.astrologers.length > 0 ? db.astrologers[0] : null)
      || { id: 'admin-jit', name: 'Astrojit Headquarters', mobile: req.user.mobile || 'jit_admin', referralCode: 'JIT' };
    const client = db.clients.find((c) => c.id === req.params.clientId || c.mobile === req.params.clientId || c.clientCode === req.params.clientId);

    if (!client) {
      return res.status(404).json({ error: 'Client not found' });
    }

    const receipt = {
      receiptNumber: 'REC-' + (client.clientCode ? client.clientCode.replace('CLI-', '') : Date.now().toString().slice(-6)),
      clientCode: client.clientCode || ('CLI-' + Math.floor(100000 + Math.random() * 900000)),
      registrationDate: client.createdAt || new Date().toISOString(),
      astrologer: {
        id: astro.id,
        name: astro.name || '',
        mobile: astro.mobile || '',
        email: astro.email || '',
        referralCode: astro.referralCode || '',
        experience: astro.experience || '',
        officeAddress: astro.officeAddress || astro.address || '',
        association: astro.association || '',
        associationLogo: astro.associationLogo || null,
        languages: astro.languages || '',
      },
      client: {
        id: client.id,
        name: client.name,
        fatherName: client.fatherName,
        motherName: client.motherName,
        gender: client.gender,
        mobile: client.mobile,
        email: client.email || '',
        dob: client.dob,
        dobTime: client.dobTime,
        dobTime12: client.dobTime12 || client.dobTime,
        dobPlace: client.dobPlace,
        nativePlace: client.nativePlace,
        country: client.country || 'India',
        state: client.state || '',
        city: client.city || '',
        latitude: client.latitude || '',
        longitude: client.longitude || '',
        coordinates: client.coordinates || (client.latitude && client.longitude ? `${client.latitude} , ${client.longitude}` : ''),
        gotra: client.gotra,
        starBasis: client.starBasis || 'moon',
        starBasisLabel: client.starBasis === 'sun' ? 'Sun Star (Surya Nakshatra)' : 'Moon Star (Chandra Nakshatra)',
      },
      astrologicalSnapshot: client.astrologicalSnapshot || {
        starBasis: client.starBasis || 'moon',
        starBasisLabel: client.starBasis === 'sun' ? 'Sun Star (Surya Nakshatra)' : 'Moon Star (Chandra Nakshatra)',
        nakshatra: client.nakshatra || '',
        pada: client.pada || '',
        moonSign: client.rasi || '',
        lagna: client.lagna || '',
        lagnaSubhas: client.lagnaSubhas || '',
        lagnaPapas: client.lagnaPapas || '',
        lagnaSubhaPavar: client.lagnaSubhaPavar || '',
        dashaBalance: client.dashaBalance || '',
        gana: client.gana || '',
        yoni: client.yoni || '',
      },
      credentials: {
        portalUrl: 'http://localhost:3000/#/client-login',
        username: client.mobile,
        initialPassword: client.plainInitialPassword || 'Astro@123',
        loginType: 'Mobile Number + Password',
      },
    };

    return res.json({ receipt });
  } catch (error) {
    console.error('Fetch client receipt error:', error);
    return res.status(500).json({ error: 'Failed to fetch client receipt' });
  }
});

// Astrologer: Update an existing client's details (add mobile, edit particulars, set password)
app.put('/api/astrologer/client/:clientId', authenticate, (req, res) => {
  try {
    const db = readDb();
    const astro = (db.astrologers || []).find((a) => a.mobile === req.user.mobile || a.id === req.user.id)
      || (db.astrologers && db.astrologers.length > 0 ? db.astrologers[0] : null)
      || { id: 'admin-jit', name: 'Astrojit Headquarters', mobile: req.user.mobile || 'jit_admin', referralCode: 'JIT' };

    const { clientId } = req.params;
    let client = db.clients.find((c) => c.id === clientId || c.clientCode === clientId || (c.mobile && c.mobile === clientId));

    if (!client) {
      return res.status(404).json({ error: 'Client not found.' });
    }

    const {
      name,
      mobile,
      fatherName,
      motherName,
      nativePlace,
      gender,
      maritalStatus,
      dob,
      dobTime,
      dobTime12,
      dobPlace,
      city,
      state,
      country,
      lat,
      lon,
      password,
    } = req.body;

    const nextName = name && name.trim() ? name.trim() : client.name;
    const nextDob = dob !== undefined ? dob.trim() : client.dob;
    if (dob !== undefined && isFutureDobServer(nextDob)) {
      return res.status(400).json({
        error: 'Date of Birth cannot be in the future. Only present or past dates are allowed.',
      });
    }
    const nextTime = dobTime !== undefined ? dobTime.trim() : client.dobTime;
    let nextMobile = client.mobile || '';

    if (mobile !== undefined) {
      const cleanMob = clean10DigitMobile(mobile);
      if (cleanMob) {
        if (cleanMob.length !== 10) {
          return res.status(400).json({ error: 'Mobile number must be a valid 10-digit number.' });
        }
        nextMobile = cleanMob;
      } else {
        nextMobile = '';
      }
    }

    const nextGender = gender !== undefined ? gender : (client.gender || 'male');
    const nextPlace = dobPlace !== undefined
      ? (typeof dobPlace === 'string' ? dobPlace : (dobPlace?.name || '')).trim()
      : (city !== undefined ? (typeof city === 'string' ? city : (city?.name || '')).trim() : (client.dobPlace || client.city || ''));

    const exactOther = db.clients.find(
      (c) =>
        c.id !== client.id &&
        isExactFiveFieldClientMatch(c, {
          name: nextName,
          dob: nextDob,
          dobTime: nextTime,
          gender: nextGender,
          dobPlace: nextPlace,
        }),
    );
    if (exactOther) {
      const { passwordHash: _, ...safeOther } = exactOther;
      return res.status(409).json({
        error: 'This person is already registered on Astrojit. Duplicate entry not allowed.',
        alreadySaved: true,
        client: safeOther,
      });
    }

    if (name && name.trim()) {
      client.name = name.trim();
    }

    if (mobile !== undefined) {
      client.mobile = nextMobile;
      client.username = nextMobile;
    }

    if (fatherName !== undefined) client.fatherName = (fatherName || '').trim();
    if (motherName !== undefined) client.motherName = (motherName || '').trim();
    if (nativePlace !== undefined) client.nativePlace = (nativePlace || '').trim();
    if (gender !== undefined) client.gender = gender;
    if (dob !== undefined) client.dob = dob.trim();
    if (maritalStatus !== undefined || dob !== undefined || gender !== undefined) {
      const candidateStatus = maritalStatus !== undefined ? maritalStatus : client.maritalStatus;
      client.maritalStatus = sanitizeClientMaritalStatus(candidateStatus, client.dob || nextDob, client.gender || nextGender);
    }
    if (dobTime !== undefined) client.dobTime = dobTime.trim();
    if (dobTime12 !== undefined) client.dobTime12 = dobTime12.trim();
    if (dobPlace !== undefined) client.dobPlace = (typeof dobPlace === 'string' ? dobPlace : (dobPlace?.name || '')).trim();
    if (city !== undefined) client.city = (typeof city === 'string' ? city : (city?.name || '')).trim();
    if (state !== undefined) client.state = (typeof state === 'string' ? state : (state?.name || '')).trim();
    if (country !== undefined) client.country = country;
    if (lat !== undefined) client.lat = lat;
    if (lon !== undefined) client.lon = lon;

    if (password && password.trim().length >= 6) {
      const cleanPass = password.trim();
      client.plainInitialPassword = cleanPass;
      client.passwordHash = bcrypt.hashSync(cleanPass, bcrypt.genSaltSync(8));
    }

    // Ensure clientCode exists
    if (!client.clientCode) {
      client.clientCode = 'CLI-' + Math.floor(100000 + Math.random() * 900000);
    }

    client.updatedAt = new Date().toISOString();
    writeDb(db);

    const { passwordHash: _, ...safeClient } = client;

    // Build receipt payload
    const receipt = {
      receiptNumber: 'REC-' + (client.clientCode ? client.clientCode.replace('CLI-', '') : Date.now().toString().slice(-6)),
      clientCode: client.clientCode,
      registrationDate: client.createdAt || new Date().toISOString(),
      astrologer: {
        id: astro.id,
        name: astro.name || '',
        mobile: astro.mobile || '',
        email: astro.email || '',
        referralCode: astro.referralCode || '',
        experience: astro.experience || '',
        officeAddress: astro.officeAddress || astro.address || '',
      },
      client: {
        id: client.id,
        name: client.name,
        clientCode: client.clientCode,
        fatherName: client.fatherName,
        motherName: client.motherName,
        gender: client.gender,
        mobile: client.mobile || '',
        dob: client.dob,
        dobTime: client.dobTime,
        dobPlace: client.dobPlace,
        nativePlace: client.nativePlace,
      },
      credentials: {
        portalUrl: `${req.headers.origin || (req.headers.host ? `${req.protocol || 'http'}://${req.headers.host}` : 'http://localhost:3005')}/login`,
        username: client.mobile || client.clientCode,
        initialPassword: client.plainInitialPassword || 'Client@123',
        loginType: client.mobile ? 'Mobile Number + Password' : 'Client ID',
      },
    };

    logActivity({
      actorId: req.user?.id || 'astro',
      actorName: astro?.name || req.user?.name || 'Astrologer',
      actorRole: req.user?.role || 'astrologer',
      action: 'CLIENT_RECORD_UPDATED',
      module: 'clients',
      severity: 'info',
      targetId: client.mobile || client.clientCode || client.id,
      summary: `Updated client record: ${client.name} (${client.clientCode || client.id}${client.mobile ? ` • +91 ${client.mobile}` : ''}) • DOB: ${client.dob || '—'}, ${client.dobPlace || '—'}`,
      ip: req.ip,
    }, db);
    writeDb(db);
    return res.json({
      message: 'Client updated successfully!',
      client: safeClient,
      receipt,
    });
  } catch (error) {
    console.error('Update client error:', error);
    return res.status(500).json({ error: 'Failed to update client: ' + error.message });
  }
});

// Delete a client registered / referred by this astrologer
app.delete('/api/astrologer/client/:clientId', authenticate, (req, res) => {
  try {
    const db = readDb();
    const astro = (db.astrologers || []).find((a) => a.mobile === req.user.mobile || a.id === req.user.id);
    if (!astro && req.user.role !== 'company') {
      return res.status(403).json({ error: 'Astrologer account required.' });
    }

    const { clientId } = req.params;
    const targetIdx = (db.clients || []).findIndex(
      (c) => c.id === clientId || c.clientCode === clientId || (c.mobile && c.mobile === clientId)
    );
    if (targetIdx === -1) {
      return res.status(404).json({ error: 'Client not found.' });
    }

    const target = db.clients[targetIdx];
    const isOwned = req.user.role === 'company' || isClientOwnedByAstrologer(target, astro);

    if (!isOwned) {
      return res.status(403).json({ error: 'You can only delete clients registered with your referral code.' });
    }

    const [removed] = db.clients.splice(targetIdx, 1);
    logActivity({
      actorId: req.user?.id || 'astro',
      actorName: astro?.name || req.user?.name || 'Astrologer',
      actorRole: req.user?.role || 'astrologer',
      action: 'CLIENT_RECORD_DELETED',
      module: 'clients',
      severity: 'warning',
      targetId: removed.mobile || removed.clientCode || removed.id,
      summary: `Deleted client record: ${removed.name || removed.id} (${removed.clientCode || removed.mobile || removed.id})`,
      ip: req.ip,
    }, db);
    writeDb(db);

    return res.json({
      message: 'Referred client deleted successfully.',
      deletedId: removed.id,
      clientCode: removed.clientCode || ''
    });
  } catch (error) {
    console.error('Delete referred client error:', error);
    return res.status(500).json({ error: 'Failed to delete client: ' + error.message });
  }
});

// --------------------------------------------------------------------------
// 3. ASHTAKOOTA MATCHMAKING & ASTROLOGER REVIEW WORKFLOW
// --------------------------------------------------------------------------

// Direct calculation (enforces pack/monthly matchmaking quota for authenticated subscribers; keeps public compatibility)
app.post('/api/matchmaking', (req, res) => {
  try {
    const { boy, girl } = req.body;
    if (!boy || !girl) {
      return res.status(400).json({ error: 'Both Boy and Girl birth details are required.' });
    }

    const authHeader = req.headers.authorization || '';
    if (authHeader.startsWith('Bearer ')) {
      try {
        const decoded = jwt.verify(authHeader.split(' ')[1], JWT_SECRET);
        if (decoded && decoded.role && decoded.role !== 'company') {
          const db = readDb();
          const quotaCheck = enforceAndConsumeMatchQuota({ user: decoded }, db, boy, girl, { requireSubscription: false });
          if (!quotaCheck.allowed) {
            return res.status(quotaCheck.statusCode || 403).json({
              error: quotaCheck.error || 'Matchmaking limit reached on your plan.',
              used: quotaCheck.used,
              limit: quotaCheck.limit,
              quotaPeriod: quotaCheck.quotaPeriod,
            });
          }
        }
      } catch {
        // Ignore invalid optional token on backward-compatible route
      }
    }

    const matchReport = calculateKundliMatch(boy, girl);
    return res.json(matchReport);
  } catch (error) {
    console.error('Matchmaking error:', error);
    return res.status(500).json({ error: 'Failed to calculate matchmaking: ' + error.message });
  }
});

// Find all matching partner Nakshatras (27-Star Porutham Scan) for a single horoscope
app.post('/api/matchmaking/matching-nakshatras', (req, res) => {
  try {
    const { person, gender } = req.body || {};
    if (!person) {
      return res.status(400).json({ error: 'Person birth or Nakshatra details are required.' });
    }
    const result = findMatchingNakshatrasForHoroscope(person, gender || person.gender || 'female');
    return res.json(result);
  } catch (error) {
    console.error('Matching nakshatras error:', error);
    return res.status(500).json({ error: 'Failed to compute matching nakshatras: ' + error.message });
  }
});

// Client: Get all matchmaking requests & subscription status
app.get('/api/matchmaking/my-requests', authenticate, (req, res) => {
  try {
    const db = readDb();
    const isSuperAdminUser = req.user.role === 'company' && req.user.adminLevel !== 'admin';
    const client = db.clients.find((c) => c.id === req.user.id || c.mobile === req.user.mobile);
    const astro = req.user.role === 'astrologer'
      ? (db.astrologers || []).find((a) => a.id === req.user.id || a.mobile === req.user.mobile)
      : null;
    const isSubscribed = isSuperAdminUser
      || (req.user.role === 'astrologer' ? Boolean(astro?.activePlanId || astro?.isMatchmakingSubscribed) : Boolean(client?.activePlanId || client?.isMatchmakingSubscribed));

    const clientRequests = (db.matchmakingRequests || []).filter(
      (r) => r.clientId === req.user.id || r.clientMobile === req.user.mobile
    ).sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

    return res.json({
      isSubscribed,
      referralCode: client?.astrologerReferralCode || null,
      requests: clientRequests,
    });
  } catch (error) {
    console.error('Fetch matchmaking requests error:', error);
    return res.status(500).json({ error: 'Failed to fetch matchmaking requests' });
  }
});

// Client / Astrologer: Toggle / Subscribe to instant self-check
app.post('/api/matchmaking/subscribe', authenticate, (req, res) => {
  try {
    const db = readDb();
    const list = req.user.role === 'astrologer' ? (db.astrologers || []) : (db.clients || []);
    const account = list.find((u) => u.id === req.user.id || u.mobile === req.user.mobile);
    if (!account) {
      return res.status(404).json({ error: 'Account profile not found' });
    }

    const { subscribed } = req.body;
    account.isMatchmakingSubscribed = typeof subscribed === 'boolean' ? subscribed : !account.isMatchmakingSubscribed;
    writeDb(db);

    return res.json({
      message: account.isMatchmakingSubscribed
        ? 'Subscribed to Instant Kundli Matching successfully!'
        : 'Instant matching subscription paused.',
      isSubscribed: account.isMatchmakingSubscribed,
    });
  } catch (error) {
    console.error('Subscription error:', error);
    return res.status(500).json({ error: 'Failed to update subscription' });
  }
});

// Client / Astrologer: Calculate match for subscribed users only (Super Admin has unlimited access)
app.post('/api/matchmaking/calculate-self', authenticate, (req, res) => {
  try {
    const { boy, girl } = req.body;
    if (!boy || !girl) {
      return res.status(400).json({ error: 'Both Boy and Girl coordinates are required.' });
    }

    const db = readDb();
    const quotaCheck = enforceAndConsumeMatchQuota(req, db, boy, girl, { requireSubscription: true });
    if (!quotaCheck.allowed) {
      return res.status(quotaCheck.statusCode || 403).json({
        error: quotaCheck.error || 'Matchmaking limit reached on your plan.',
        used: quotaCheck.used,
        limit: quotaCheck.limit,
        quotaPeriod: quotaCheck.quotaPeriod,
      });
    }

    const matchReport = calculateKundliMatch(boy, girl);
    return res.json(matchReport);
  } catch (error) {
    console.error('Calculate self error:', error);
    return res.status(500).json({ error: 'Failed to calculate match: ' + error.message });
  }
});

// Client: Request Astrologer to review / calculate match
app.post('/api/matchmaking/request', authenticate, (req, res) => {
  try {
    const { boy, girl, astrologerId, clientQuery, source, precalculatedReport } = req.body;
    if (!boy || !girl) {
      return res.status(400).json({ error: 'Boy and Girl birth coordinates are required.' });
    }
    if (!astrologerId) {
      return res.status(400).json({ error: 'Please select an Astrologer to analyze the match.' });
    }

    const db = readDb();
    const client = db.clients.find((c) => c.id === req.user.id || c.mobile === req.user.mobile) || req.user;
    const astro = db.astrologers.find((a) => a.id === astrologerId || a.referralCode === astrologerId);

    if (!db.matchmakingRequests) {
      db.matchmakingRequests = [];
    }

    const newRequest = {
      id: `match-req-${uuidv4().substring(0, 8)}`,
      clientId: client.id || req.user.id,
      clientName: client.name || 'Client',
      clientMobile: client.mobile || req.user.mobile,
      astrologerId: astro ? astro.id : astrologerId,
      astrologerName: astro ? astro.name : 'Selected Astrologer',
      boy,
      girl,
      clientQuery: clientQuery || 'Kindly review Ashtakoota compatibility and Manglik Dosha alignment.',
      source: source || 'client_request', // 'client_request' or 'self_check_review'
      status: 'pending',
      matchReport: precalculatedReport || null,
      astrologerReview: null,
      createdAt: new Date().toISOString(),
    };

    db.matchmakingRequests.unshift(newRequest);
    writeDb(db);

    return res.status(201).json({
      message: `Matchmaking request successfully sent to ${newRequest.astrologerName}!`,
      request: newRequest,
    });
  } catch (error) {
    console.error('Create matchmaking request error:', error);
    return res.status(500).json({ error: 'Failed to submit matchmaking request' });
  }
});

// Astrologer: Get assigned matchmaking requests
app.get('/api/matchmaking/astrologer-requests', authenticate, (req, res) => {
  try {
    if (req.user.role !== 'astrologer') {
      return res.status(403).json({ error: 'Access restricted to Astrologers' });
    }

    const db = readDb();
    const astro = db.astrologers.find((a) => a.id === req.user.id || a.mobile === req.user.mobile);
    const astroId = astro?.id || req.user.id;
    const refCode = astro?.referralCode;

    const assignedRequests = (db.matchmakingRequests || []).filter(
      (r) => r.astrologerId === astroId || (refCode && r.astrologerId === refCode)
    ).sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

    return res.json({
      count: assignedRequests.length,
      pendingCount: assignedRequests.filter((r) => r.status === 'pending').length,
      requests: assignedRequests,
    });
  } catch (error) {
    console.error('Fetch astrologer matchmaking requests error:', error);
    return res.status(500).json({ error: 'Failed to fetch assigned matchmaking requests' });
  }
});

// Astrologer: Submit matching review & send back to client
app.post('/api/matchmaking/submit-review', authenticate, (req, res) => {
  try {
    if (req.user.role !== 'astrologer') {
      return res.status(403).json({ error: 'Access restricted to Astrologers' });
    }

    const { requestId, verdict, suggestions, remedies } = req.body;
    if (!requestId) {
      return res.status(400).json({ error: 'Request ID is required' });
    }

    const db = readDb();
    const request = (db.matchmakingRequests || []).find((r) => r.id === requestId);
    if (!request) {
      return res.status(404).json({ error: 'Matchmaking request not found' });
    }

    // Automatically compute 36 Guna match if not already attached
    if (!request.matchReport) {
      request.matchReport = calculateKundliMatch(request.boy, request.girl);
    }

    request.status = 'completed';
    request.astrologerReview = {
      verdict: verdict || 'Recommended with Vedic Remedies',
      suggestions: suggestions || 'The horoscopes demonstrate balanced mental and spiritual harmony.',
      remedies: remedies || 'Chant Maha Mrityunjaya mantra and offer archana on Mondays.',
      reviewedAt: new Date().toISOString(),
      astrologerName: req.user.name || 'Astrologer',
    };

    writeDb(db);

    return res.json({
      message: 'Kundli matching review and results successfully sent to client!',
      request,
    });
  } catch (error) {
    console.error('Submit review error:', error);
    return res.status(500).json({ error: 'Failed to submit matchmaking review' });
  }
});

// --------------------------------------------------------------------------
// 4. ASTROLOGER SEARCH & CONSULTATION NOTES
// --------------------------------------------------------------------------

app.get('/api/astrologer/search-client', authenticate, (req, res) => {
  try {
    const rawQuery = (req.query.q || req.query.query || req.query.mobile || '').trim();
    if (!rawQuery) {
      return res.status(400).json({ error: 'Please enter a mobile number or search terms.' });
    }

    const query = rawQuery.toLowerCase();
    const queryParts = query.split(/[\s,+/]+/).filter(Boolean);

    const db = readDb();
    const isAstrologer = req.user && req.user.role === 'astrologer';
    const currentAstro = isAstrologer ? findAstrologerForUser(db, req.user) : null;

    // Global Client ID lookup: if searching specifically by Client ID (CLI-XXXXXX),
    // display that particular client's details irrespective of which astrologer owns them.
    const compactQuery = rawQuery.replace(/[\s-]+/g, '').toLowerCase();
    const isClientIdQuery = /^cli\d{2,}$/i.test(compactQuery);

    // Deduplicate referredAstrologer branding (including base64 logo) once per unique astrologer
    // instead of copying it onto every single matching client row (prevents 50-200MB search responses!).
    const astrologersById = {};
    const matchedClients = (db.clients || [])
      .filter((c) => {
        const cc = (c.clientCode || '').toLowerCase();
        const ccCompact = cc.replace(/[\s-]+/g, '');

        if (isClientIdQuery) {
          return Boolean(ccCompact) && (ccCompact === compactQuery || ccCompact.includes(compactQuery));
        }

        // DATA PRIVACY: For non-Client-ID searches (name, mobile, DOB, place),
        // ONLY return clients belonging to this astrologer!
        if (isAstrologer && currentAstro) {
          if (!isClientOwnedByAstrologer(c, currentAstro)) return false;
        }
        const m = (c.mobile || '').toLowerCase();
        const n = (c.name || '').toLowerCase();
        const dob = (c.dob || '').toLowerCase();
        const pob = (c.dobPlace || c.pob || c.birthPlace || c.place || c.city || c.nativePlace || '').toLowerCase();
        const fn = (c.fatherName || '').toLowerCase();
        const mn = (c.motherName || '').toLowerCase();
        const combined = `${cc} ${n} ${fn} ${mn} ${dob} ${pob} ${m}`;

        const cleanQueryMobile = clean10DigitMobile(rawQuery);
        const cCleanMobile = clean10DigitMobile(c.mobile || c.username);
        if (cleanQueryMobile && cleanQueryMobile.length >= 1 && (cCleanMobile.includes(cleanQueryMobile) || m.includes(cleanQueryMobile))) {
          return true;
        }

        // Match if query is contained directly in clientCode, mobile, name, dob, place, or parents
        if (cc.includes(query) || m.includes(query) || n.includes(query) || dob.includes(query) || pob.includes(query) || fn.includes(query) || mn.includes(query) || combined.includes(query)) {
          return true;
        }

        // Or if all space-separated tokens match (e.g. "Aarav Salem" or "Aarav 05-11-2026")
        if (queryParts.length > 1) {
          return queryParts.every((part) => combined.includes(part));
        }

        return false;
      })
      .map((c) => {
        const safeData = sanitizeClientForList(c);
        const refAstro = buildReferredAstrologerInfo(db, c);
        if (refAstro?.id && !astrologersById[refAstro.id]) {
          // For an astrologer searching their own clients, avoid re-sending their own base64 logo (already in /api/auth/me)
          const isOwnAstro = isAstrologer && currentAstro && String(refAstro.id) === String(currentAstro.id);
          astrologersById[refAstro.id] = isOwnAstro && refAstro.pagerHeader
            ? { ...refAstro, pagerHeader: { ...refAstro.pagerHeader, astrologerLogo: '' } }
            : refAstro;
        }
        return {
          ...safeData,
          referredAstrologerId: refAstro?.id || null,
        };
      });

    return res.json({
      query: rawQuery,
      count: matchedClients.length,
      astrologersById,
      clients: matchedClients,
    });
  } catch (error) {
    console.error('Search client error:', error);
    return res.status(500).json({ error: 'Error searching for clients' });
  }
});

app.post('/api/astrologer/consultation-note', authenticate, (req, res) => {
  try {
    const { clientId, clientMobile, appointmentId, consultationDate, query, notes, remediesSuggested } = req.body;
    if ((!clientMobile && !clientId) || !notes) {
      return res.status(400).json({ error: 'Client mobile number (or ID) and consultation notes are required.' });
    }

    const db = readDb();
    const cleanedMobile = clean10DigitMobile(clientMobile || '');
    const client = db.clients.find(
      (c) =>
        (clientId && (c.id === clientId || c.clientCode === clientId)) ||
        (clientMobile && c.mobile === clientMobile.trim()) ||
        (cleanedMobile && clean10DigitMobile(c.mobile) === cleanedMobile),
    );
    if (!client) {
      return res.status(404).json({ error: 'Client does not exist' });
    }

    const parsedDate = (consultationDate || '').trim();
    const newNote = {
      id: 'cons-' + uuidv4().substring(0, 8),
      appointmentId: appointmentId || null,
      astrologerId: req.user.id,
      astrologerName: req.user.name,
      clientId: client.id,
      clientMobile: client.mobile || '',
      clientName: client.name,
      consultationDate: parsedDate || new Date().toISOString().slice(0, 10),
      query: (query || '').trim(),
      notes: notes.trim(),
      remediesSuggested: (remediesSuggested || '').trim(),
      date: parsedDate ? new Date(`${parsedDate}T00:00:00`).toISOString() : new Date().toISOString(),
    };

    db.consultations.push(newNote);

    if (appointmentId && Array.isArray(db.appointments)) {
      const apt = db.appointments.find((a) => a.id === appointmentId);
      if (apt) {
        apt.astrologerAnswer = notes.trim();
        apt.prescribedRemedies = (remediesSuggested || '').trim();
        apt.notesUpdatedAt = new Date().toISOString();
      }
    }

    const astro = db.astrologers.find((a) => a.id === req.user.id || a.mobile === req.user.mobile);
    if (astro) {
      astro.consultationsCount = (astro.consultationsCount || 0) + 1;
    }

    writeDb(db);
    return res.status(201).json({ message: 'Consultation note saved successfully', note: newNote });
  } catch (error) {
    console.error('Save consultation note error:', error);
    return res.status(500).json({ error: 'Failed to save consultation note' });
  }
});

app.get('/api/astrologer/referred-clients', authenticate, (req, res) => {
  try {
    const db = readDb();
    const astro = findAstrologerForUser(db, req.user);
    if (!astro) {
      return res.status(404).json({ error: 'Astrologer not found' });
    }

    // Build the astrologer's letterhead/branding ONCE at top level without re-sending heavy base64 logo
    // (the authenticated astrologer already holds user.pagerHeader.astrologerLogo from /api/auth/me).
    const fullAstroBranding = buildAstrologerPublicBranding(astro);
    const astroBranding = fullAstroBranding
      ? {
          ...fullAstroBranding,
          pagerHeader: fullAstroBranding.pagerHeader
            ? { ...fullAstroBranding.pagerHeader, astrologerLogo: '' }
            : null,
        }
      : null;

    const referredClients = (db.clients || [])
      .filter((c) => isClientOwnedByAstrologer(c, astro))
      .map((c) => {
        if (!c.clientCode) {
          c.clientCode = 'CLI-' + Math.floor(100000 + Math.random() * 900000);
        }
        const safeData = sanitizeClientForList(c);
        return {
          ...safeData,
          clientCode: c.clientCode,
          plainInitialPassword: c.plainInitialPassword || 'Client@123',
        };
      });

    return res.json({
      referralCode: astro.referralCode,
      totalReferred: referredClients.length,
      astrologer: astroBranding,
      clients: referredClients,
    });
  } catch (error) {
    console.error('Referred clients fetch error:', error);
    return res.status(500).json({ error: 'Failed to fetch referred clients' });
  }
});

// --------------------------------------------------------------------------
// 5. ASTROLOGER SLOT BOOKING & WORKING HOURS (3-B)
// --------------------------------------------------------------------------

app.get('/api/astrologers/available', (req, res) => {
  const db = readDb();
  const list = db.astrologers.map((a) => {
    const { passwordHash, ...safe } = a;
    return {
      ...safe,
      isOnline: safe.isOnline ?? true,
      ratePerMinute: safe.ratePerMinute || 25,
      availableSlots: Array.isArray(safe.availableSlots) ? safe.availableSlots : [],
      slotsByDate: safe.slotsByDate && typeof safe.slotsByDate === 'object' ? safe.slotsByDate : {},
    };
  });
  res.json(list);
});

app.patch('/api/astrologer/status', authenticate, (req, res) => {
  try {
    const { isOnline, ratePerMinute, availableSlots, slotsByDate } = req.body;
    const db = readDb();
    const astro = db.astrologers.find((a) => a.mobile === req.user.mobile || a.id === req.user.id);
    if (!astro) return res.status(404).json({ error: 'Astrologer not found' });

    if (isOnline !== undefined) astro.isOnline = isOnline;
    if (ratePerMinute !== undefined) astro.ratePerMinute = ratePerMinute;
    if (availableSlots !== undefined) astro.availableSlots = Array.isArray(availableSlots) ? availableSlots : [];
    if (slotsByDate !== undefined && typeof slotsByDate === 'object') astro.slotsByDate = slotsByDate;

    writeDb(db);
    res.json({
      message: 'Status updated',
      isOnline: astro.isOnline,
      ratePerMinute: astro.ratePerMinute,
      availableSlots: astro.availableSlots || [],
      slotsByDate: astro.slotsByDate || {},
    });
  } catch (error) {
    res.status(500).json({ error: 'Failed to update status' });
  }
});

app.post('/api/appointments/book', authenticate, (req, res) => {
  try {
    const {
      astrologerId,
      astrologerName,
      consultancyId,
      consultancyName,
      memberAstrologerId,
      memberAstrologerName,
      appointmentType = 'online',
      officeAddress = '',
      slotTime,
      date,
      queryArea = 'Horoscope',
      consultationTopic,
      clientQuery,
      isCustomSlot = false,
      clientId,
      clientName,
      clientMobile,
    } = req.body;

    const db = readDb();
    if (!db.appointments) db.appointments = [];

    const isAstroSelfBook = req.user.role === 'astrologer';
    const targetAstro = isAstroSelfBook
      ? db.astrologers.find((a) => a.id === req.user.id || a.mobile === req.user.mobile)
      : db.astrologers.find((a) => a.id === astrologerId);

    const resolvedAstroId = targetAstro?.id || astrologerId || req.user.id;
    const resolvedAstroName = targetAstro?.name || astrologerName || req.user.name;
    const resolvedAstroMobile = targetAstro?.mobile || (isAstroSelfBook ? req.user.mobile : '');

    let resolvedClientId = isAstroSelfBook ? (clientId || null) : req.user.id;
    let resolvedClientName = isAstroSelfBook ? (clientName || 'Client') : req.user.name;
    let resolvedClientMobile = isAstroSelfBook ? clean10DigitMobile(clientMobile || '') : clean10DigitMobile(req.user.mobile || '');

    if (isAstroSelfBook && (clientId || resolvedClientMobile)) {
      const matchedClient = db.clients.find(
        (c) => (clientId && (c.id === clientId || c.clientCode === clientId)) || (resolvedClientMobile && clean10DigitMobile(c.mobile) === resolvedClientMobile),
      );
      if (matchedClient) {
        resolvedClientId = matchedClient.id;
        resolvedClientName = matchedClient.name;
        resolvedClientMobile = matchedClient.mobile || resolvedClientMobile;
      }
    }

    const newAppointment = {
      id: 'apt-' + uuidv4().substring(0, 8),
      clientId: resolvedClientId,
      clientMobile: resolvedClientMobile,
      clientName: resolvedClientName,
      astrologerId: resolvedAstroId,
      astrologerName: resolvedAstroName,
      astrologerMobile: resolvedAstroMobile,
      consultancyId: consultancyId || null,
      consultancyName: consultancyName || null,
      memberAstrologerId: memberAstrologerId || null,
      memberAstrologerName: memberAstrologerName || null,
      appointmentType: appointmentType || 'online',
      officeAddress: officeAddress || targetAstro?.officeAddress || targetAstro?.address || '',
      slotTime,
      isCustomSlot: !!isCustomSlot,
      date: date || new Date().toISOString().split('T')[0],
      queryArea: queryArea || 'Horoscope',
      consultationTopic: consultationTopic || queryArea || 'Horoscope & Kundli Guidance',
      clientQuery: clientQuery || '',
      status: isAstroSelfBook ? 'Confirmed' : 'Pending',
      bookedBy: isAstroSelfBook ? 'astrologer' : 'client',
      proposedDate: null,
      proposedSlotTime: null,
      rescheduleNote: null,
      declineReason: null,
      astrologerAnswer: null,
      prescribedRemedies: null,
      privateNotes: null,
      completedAt: null,
      createdAt: new Date().toISOString(),
    };

    db.appointments.push(newAppointment);
    writeDb(db);

    res.status(201).json({
      message: isAstroSelfBook ? 'Appointment scheduled and confirmed' : 'Appointment request sent to astrologer',
      appointment: newAppointment,
    });
  } catch (error) {
    console.error('Book appointment error:', error);
    res.status(500).json({ error: 'Failed to book appointment' });
  }
});

app.post('/api/appointments/respond', authenticate, (req, res) => {
  try {
    const { appointmentId, action, newDate, newSlotTime, note } = req.body;
    if (!appointmentId || !action) {
      return res.status(400).json({ error: 'Appointment ID and action are required.' });
    }

    const db = readDb();
    if (!db.appointments) db.appointments = [];
    const apt = db.appointments.find((a) => a.id === appointmentId);
    if (!apt) {
      return res.status(404).json({ error: 'Appointment not found.' });
    }

    const userMob = clean10DigitMobile(req.user.mobile || '');
    const isAssignedAstro =
      req.user.role === 'company' ||
      (req.user.role === 'astrologer' &&
        (apt.astrologerId === req.user.id ||
          apt.memberAstrologerId === req.user.id ||
          (apt.astrologerMobile && clean10DigitMobile(apt.astrologerMobile) === userMob)));
    const isOwningClient =
      req.user.role === 'client' &&
      ((apt.clientId && apt.clientId === req.user.id) ||
        (apt.clientMobile && clean10DigitMobile(apt.clientMobile) === userMob));

    if (action === 'accept') {
      if (!isAssignedAstro) return res.status(403).json({ error: 'Only the assigned astrologer can confirm this appointment.' });
      apt.status = 'Confirmed';
      apt.confirmedAt = new Date().toISOString();
    } else if (action === 'decline') {
      if (!isAssignedAstro && !isOwningClient) return res.status(403).json({ error: 'Unauthorized.' });
      apt.status = 'Declined';
      apt.declineReason = (note || '').trim();
    } else if (action === 'propose_time') {
      if (!isAssignedAstro) return res.status(403).json({ error: 'Only the assigned astrologer can propose a new time.' });
      if (!newSlotTime) return res.status(400).json({ error: 'New time slot is required.' });
      apt.status = 'Reschedule Proposed';
      apt.proposedDate = newDate || apt.date;
      apt.proposedSlotTime = newSlotTime;
      apt.rescheduleNote = (note || '').trim();
    } else if (action === 'accept_proposed_time') {
      if (!isOwningClient) return res.status(403).json({ error: 'Only the client can accept the proposed time.' });
      if (apt.proposedDate) apt.date = apt.proposedDate;
      if (apt.proposedSlotTime) apt.slotTime = apt.proposedSlotTime;
      apt.status = 'Client Accepted Reschedule';
    } else {
      return res.status(400).json({ error: 'Invalid appointment action.' });
    }

    apt.updatedAt = new Date().toISOString();
    writeDb(db);
    return res.json({ message: 'Appointment updated', appointment: apt });
  } catch (error) {
    console.error('Respond appointment error:', error);
    return res.status(500).json({ error: 'Failed to update appointment' });
  }
});

app.post('/api/appointments/complete', authenticate, (req, res) => {
  try {
    const { appointmentId, astrologerAnswer, prescribedRemedies, privateNotes } = req.body;
    if (!appointmentId || !astrologerAnswer) {
      return res.status(400).json({ error: 'Appointment ID and resolution answer are required.' });
    }

    const db = readDb();
    if (!db.appointments) db.appointments = [];

    const apt = db.appointments.find((a) => a.id === appointmentId);
    if (!apt) {
      return res.status(404).json({ error: 'Appointment not found.' });
    }

    // Security check: Only assigned astrologer, member, or company admin can submit
    const userMob = clean10DigitMobile(req.user.mobile || '');
    const isAssigned =
      req.user.role === 'company' ||
      apt.astrologerId === req.user.id ||
      apt.memberAstrologerId === req.user.id ||
      (apt.astrologerMobile && clean10DigitMobile(apt.astrologerMobile) === userMob);

    if (!isAssigned) {
      return res.status(403).json({ error: 'Unauthorized to resolve this appointment.' });
    }

    apt.status = 'Completed';
    apt.astrologerAnswer = astrologerAnswer;
    apt.prescribedRemedies = prescribedRemedies || '';
    apt.privateNotes = privateNotes || '';
    apt.completedAt = new Date().toISOString();
    apt.resolvedBy = req.user.name;

    // Increment astrologer consultation count
    const astro = db.astrologers.find((a) => a.id === apt.astrologerId || a.id === req.user.id);
    if (astro) {
      astro.consultationsCount = (astro.consultationsCount || 0) + 1;
    }

    // Also store in db.consultations so it appears in Client Horoscope History
    if (!Array.isArray(db.consultations)) db.consultations = [];
    db.consultations.push({
      id: 'cons-' + uuidv4().substring(0, 8),
      appointmentId: apt.id,
      astrologerId: req.user.id,
      astrologerName: req.user.name,
      clientId: apt.clientId || null,
      clientMobile: apt.clientMobile || '',
      clientName: apt.clientName || '',
      consultationDate: apt.date || new Date().toISOString().slice(0, 10),
      query: apt.clientQuery || apt.queryArea || apt.consultationTopic || '',
      notes: astrologerAnswer.trim(),
      remediesSuggested: (prescribedRemedies || '').trim(),
      date: new Date().toISOString(),
    });

    writeDb(db);
    return res.json({ message: 'Consultation completed and resolution delivered successfully', appointment: apt });
  } catch (error) {
    console.error('Complete appointment error:', error);
    return res.status(500).json({ error: 'Failed to complete appointment' });
  }
});

app.get('/api/appointments/my', authenticate, (req, res) => {
  const db = readDb();
  if (!db.appointments) db.appointments = [];

  const userMob = clean10DigitMobile(req.user.mobile || '');
  let myAppointments = [];
  if (req.user.role === 'client') {
    // Only appointments for this particular client (and strip astrologer privateNotes)
    myAppointments = db.appointments
      .filter(
        (a) =>
          (a.clientId && a.clientId === req.user.id) ||
          (userMob && a.clientMobile && clean10DigitMobile(a.clientMobile) === userMob),
      )
      .map(({ privateNotes, ...clientSafe }) => clientSafe);
  } else if (req.user.role === 'astrologer') {
    // Scoped strictly to this astrologer / member
    myAppointments = db.appointments.filter(
      (a) =>
        a.astrologerId === req.user.id ||
        a.memberAstrologerId === req.user.id ||
        (userMob && a.astrologerMobile && clean10DigitMobile(a.astrologerMobile) === userMob),
    );
  } else if (req.user.role === 'company') {
    myAppointments = db.appointments;
  }

  // Attach astrologer's configured Google Meet link if available
  myAppointments = myAppointments.map((apt) => {
    if (apt.googleMeetLink) return apt;
    const astro = (db.astrologers || []).find(
      (x) =>
        (apt.memberAstrologerId && x.id === apt.memberAstrologerId) ||
        (apt.astrologerId && x.id === apt.astrologerId) ||
        (apt.astrologerMobile && x.mobile && clean10DigitMobile(x.mobile) === clean10DigitMobile(apt.astrologerMobile))
    );
    return astro?.googleMeetLink ? { ...apt, googleMeetLink: astro.googleMeetLink } : apt;
  });

  // Sort descending by date
  myAppointments.sort((a, b) => new Date(b.date || b.createdAt) - new Date(a.date || a.createdAt));

  res.json(myAppointments);
});

app.get('/api/appointments/:id/messages', authenticate, (req, res) => {
  try {
    const db = readDb();
    const apt = (db.appointments || []).find((a) => a.id === req.params.id);
    if (!apt) return res.status(404).json({ error: 'Appointment not found.' });

    const userMob = clean10DigitMobile(req.user.mobile || '');
    const isAssignedAstro =
      req.user.role === 'company' ||
      (req.user.role === 'astrologer' &&
        (apt.astrologerId === req.user.id ||
          apt.memberAstrologerId === req.user.id ||
          (apt.astrologerMobile && clean10DigitMobile(apt.astrologerMobile) === userMob)));
    const isOwningClient =
      req.user.role === 'client' &&
      ((apt.clientId && apt.clientId === req.user.id) ||
        (apt.clientMobile && clean10DigitMobile(apt.clientMobile) === userMob));

    if (!isAssignedAstro && !isOwningClient) {
      return res.status(403).json({ error: 'Unauthorized to access this consultation room.' });
    }

    return res.json({ messages: Array.isArray(apt.messages) ? apt.messages : [] });
  } catch (error) {
    return res.status(500).json({ error: 'Failed to load messages.' });
  }
});

app.post('/api/appointments/:id/messages', authenticate, (req, res) => {
  try {
    const text = String(req.body?.text || '').trim();
    if (!text) return res.status(400).json({ error: 'Message text is required.' });

    const db = readDb();
    const apt = (db.appointments || []).find((a) => a.id === req.params.id);
    if (!apt) return res.status(404).json({ error: 'Appointment not found.' });

    const userMob = clean10DigitMobile(req.user.mobile || '');
    const isAssignedAstro =
      req.user.role === 'company' ||
      (req.user.role === 'astrologer' &&
        (apt.astrologerId === req.user.id ||
          apt.memberAstrologerId === req.user.id ||
          (apt.astrologerMobile && clean10DigitMobile(apt.astrologerMobile) === userMob)));
    const isOwningClient =
      req.user.role === 'client' &&
      ((apt.clientId && apt.clientId === req.user.id) ||
        (apt.clientMobile && clean10DigitMobile(apt.clientMobile) === userMob));

    if (!isAssignedAstro && !isOwningClient) {
      return res.status(403).json({ error: 'Unauthorized to send messages in this consultation room.' });
    }

    if (!Array.isArray(apt.messages)) apt.messages = [];
    const msg = {
      id: 'msg-' + uuidv4().substring(0, 8),
      senderRole: req.user.role,
      senderName: req.user.name || req.user.role,
      text,
      createdAt: new Date().toISOString(),
    };
    apt.messages.push(msg);
    writeDb(db);

    return res.status(201).json({ message: msg, messages: apt.messages });
  } catch (error) {
    return res.status(500).json({ error: 'Failed to send message.' });
  }
});

// In-memory WebRTC signaling store per appointment room
const rtcSignalRooms = new Map();
function canAccessAppointmentRoom(req, apt) {
  const userMob = clean10DigitMobile(req.user.mobile || '');
  const isAssignedAstro =
    req.user.role === 'company' ||
    (req.user.role === 'astrologer' &&
      (apt.astrologerId === req.user.id ||
        apt.memberAstrologerId === req.user.id ||
        (apt.astrologerMobile && clean10DigitMobile(apt.astrologerMobile) === userMob)));
  const isOwningClient =
    req.user.role === 'client' &&
    ((apt.clientId && apt.clientId === req.user.id) ||
      (apt.clientMobile && clean10DigitMobile(apt.clientMobile) === userMob));
  return isAssignedAstro || isOwningClient;
}

app.get('/api/appointments/:id/rtc-signal', authenticate, (req, res) => {
  try {
    const db = readDb();
    const apt = (db.appointments || []).find((a) => a.id === req.params.id);
    if (!apt) return res.status(404).json({ error: 'Appointment not found.' });
    if (!canAccessAppointmentRoom(req, apt)) {
      return res.status(403).json({ error: 'Unauthorized to access this consultation room.' });
    }
    const since = Number(req.query.since || 0);
    const room = rtcSignalRooms.get(apt.id) || { seq: 0, signals: [] };
    const signals = room.signals.filter((s) => s.seq > since && s.fromRole !== req.user.role);
    return res.json({ signals, latestSeq: room.seq });
  } catch (error) {
    return res.status(500).json({ error: 'Failed to read signaling.' });
  }
});

app.post('/api/appointments/:id/rtc-signal', authenticate, (req, res) => {
  try {
    const db = readDb();
    const apt = (db.appointments || []).find((a) => a.id === req.params.id);
    if (!apt) return res.status(404).json({ error: 'Appointment not found.' });
    if (!canAccessAppointmentRoom(req, apt)) {
      return res.status(403).json({ error: 'Unauthorized to signal in this consultation room.' });
    }
    const type = String(req.body?.type || '').trim();
    if (!['offer', 'answer', 'ice', 'bye', 'ready'].includes(type)) {
      return res.status(400).json({ error: 'Invalid signal type.' });
    }
    let room = rtcSignalRooms.get(apt.id);
    if (!room) {
      room = { seq: 0, signals: [] };
      rtcSignalRooms.set(apt.id, room);
    }
    if (type === 'offer') {
      // Clear stale SDP/ICE when initiating a fresh call
      room.signals = room.signals.filter((s) => s.type === 'ready');
    }
    room.seq += 1;
    room.signals.push({
      seq: room.seq,
      fromRole: req.user.role,
      type,
      payload: req.body?.payload || null,
      ts: Date.now(),
    });
    if (room.signals.length > 80) {
      room.signals = room.signals.slice(-80);
    }
    return res.status(201).json({ seq: room.seq });
  } catch (error) {
    return res.status(500).json({ error: 'Failed to send signal.' });
  }
});

// --------------------------------------------------------------------------
// 6. WHATSAPP & SMS ALERTS SUBSCRIPTION (3-A) & TEMPLATE SETTINGS
// --------------------------------------------------------------------------

const DEFAULT_WHATSAPP_TEMPLATES = {
  en: `🌟 Astrojit Daily Vedic Panchangam & Kundli\nDate: {{date}}\nVaara: {{vaara}}\nTithi: {{tithi}}\nNakshatra: {{nakshatra}}\nAbhijit Muhurat: {{abhijit}}\nRahu Kalam: {{rahu}}\n{{url}}`,
  ta: `🌟 ஆஸ்ட்ரோஜித் தினசரி வேத பஞ்சாங்கம்\nதேதி: {{date}}\nகிழமை: {{vaara}} ({{vaaraLord}})\nதிதி: {{tithi}} ({{paksha}})\nநட்சத்திரம்: {{nakshatra}}\nஅபிஜித் முகூர்த்தம்: {{abhijit}}\nஇராகு காலம்: {{rahu}}\n{{url}}`,
  kn: `🌟 ಆಸ್ಟ್ರೋಜಿತ್ ದೈನಂದಿನ ವೈದಿಕ ಪಂಚಾಂಗ\nದಿನಾಂಕ: {{date}}\nವಾರ: {{vaara}}\nತಿಥಿ: {{tithi}}\nನಕ್ಷತ್ರ: {{nakshatra}}\nಅಭಿಜಿತ್ ಮುಹೂರ್ತ: {{abhijit}}\nರಾಹು ಕಾಲ: {{rahu}}\n{{url}}`,
  hi: `🌟 एस्ट्रोजित दैनिक वैदिक पंचांग\nदिनांक: {{date}}\nवार: {{vaara}}\nतिथि: {{tithi}}\nनक्षत्र: {{nakshatra}}\nअभिजीत मुहूर्त: {{abhijit}}\nराहु काल: {{rahu}}\n{{url}}`,
  te: `🌟 ఆస్ట్రోజిత్ రోజువారీ వైదిక పంచాంగం\nతేదీ: {{date}}\nవారం: {{vaara}}\nతిథి: {{tithi}}\nనక్షత్రం: {{nakshatra}}\nఅభిజిత్ ముహూర్తం: {{abhijit}}\nరాహు కాలం: {{rahu}}\n{{url}}`,
  bn: `🌟 অ্যাস্ট্রোজিত দৈনিক বৈদিক পঞ্জিকা\nতারিখ: {{date}}\nবার: {{vaara}}\nতিথি: {{tithi}}\nনক্ষত্র: {{nakshatra}}\nঅভিজিৎ মুহূর্ত: {{abhijit}}\nরাহু কাল: {{rahu}}\n{{url}}`,
};

const WHATSAPP_TEMPLATE_PLACEHOLDERS = [
  '{{ganeshaSloka}}', '{{date}}', '{{tamilDate}}', '{{city}}', '{{vaara}}', '{{vaaraLord}}', '{{vaaraNature}}',
  '{{tithi}}', '{{paksha}}', '{{tithiDeity}}', '{{tithiStart}}', '{{tithiEnd}}',
  '{{nakshatra}}', '{{nakshatraLord}}', '{{nakshatraDeity}}', '{{nakshatraStart}}', '{{nakshatraEnd}}',
  '{{yoga}}', '{{yogaNature}}', '{{yogaStart}}', '{{yogaEnd}}',
  '{{karana}}', '{{karanaType}}', '{{karanaStart}}', '{{karanaEnd}}',
  '{{samvatsara}}', '{{shakaSamvat}}', '{{vikramSamvat}}', '{{masa}}', '{{ayana}}', '{{ritu}}', '{{sankalpam}}',
  '{{chandrashtamamRasi}}', '{{chandrashtamamStars}}', '{{vratam}}',
  '{{soolam}}', '{{nokkuNaal}}', '{{nokkuNaalDetails}}', '{{amirthathiYogam}}', '{{amirthathiPeriods}}',
  '{{nallaNeramMorning}}', '{{nallaNeramEvening}}', '{{gowriMorning}}', '{{gowriEvening}}',
  '{{gowriDaySlots}}', '{{gowriNightSlots}}', '{{abhijit}}', '{{brahmaMuhurat}}', '{{amritKalam}}',
  '{{bestTimesToday}}', '{{subhaHoraikal}}',
  '{{rahu}}', '{{yamagandam}}', '{{kuligai}}', '{{durMuhurtham}}', '{{varjyam}}',
  '{{sunrise}}', '{{sunset}}', '{{moonrise}}', '{{moonset}}',
  '{{lagnaTransitions}}', '{{dayGrahaHorai}}', '{{nightGrahaHorai}}', '{{url}}',
];

function renderWhatsappTemplate(tpl, panchang, lang = 'en') {
  const isTa = lang === 'ta';
  const bestTimesStr = Array.isArray(panchang?.bestTimesToday)
    ? panchang.bestTimesToday.map((s, i) => `${i + 1}. ${isTa ? (s.labelTa || s.labelEn) : s.labelEn}: ${s.time}`).join(' | ')
    : '';
  const lagnaStr = Array.isArray(panchang?.lagnaTransitions)
    ? panchang.lagnaTransitions.map((lg) => `${isTa ? (lg.rasiTamil || lg.rasiName) : lg.rasiName}: ${lg.startTime}–${lg.endTime}`).join(' | ')
    : '';
  const amirthathiPeriodsStr = panchang?.amirthathiYogam
    ? (panchang.amirthathiYogam.periods || [panchang.amirthathiYogam]).map((per) => {
        const title = isTa ? (per.ta || per.en) : (per.en || '');
        const range = per.startTime && per.endTime ? ` (${per.startTime} → ${per.endTime})` : '';
        return `${title}${range}`;
      }).join(' | ')
    : '';
  const map = {
    '{{ganeshaSloka}}': isTa
      ? '🕉️ *ஓம் ஸ்ரீ கணேசாய நம:*\n_சுக்லாம்பரதரம் விஷ்ணும்_\n_சசிவர்ணம் சதுர்புஜம் |_\n_ப்ரஸன்ன வதனம் த்யாயேத்_\n_ஸர்வ விக்னோப சாந்தயே ||_'
      : '🕉️ *Om Sri Ganeshaya Namah*\n_Shuklambaradharam Vishnum_\n_Shashivarnam Chaturbhujam |_\n_Prasannavadanam Dhyayet_\n_Sarva Vighnopashantaye ||_',
    '{{date}}': panchang?.formattedDate || new Date().toLocaleDateString(),
    '{{tamilDate}}': isTa ? (panchang?.tamilDate?.fullTa || panchang?.tamilDate?.fullEn || '') : (panchang?.tamilDate?.fullEn || ''),
    '{{city}}': panchang?.city || 'Chennai',
    '{{vaara}}': panchang?.vaar?.name || panchang?.weekday?.name || '',
    '{{vaaraLord}}': panchang?.vaar?.lord || panchang?.weekday?.lord || '',
    '{{vaaraNature}}': panchang?.vaar?.nature || panchang?.weekday?.nature || '',
    '{{tithi}}': panchang?.tithi?.name || '',
    '{{tithiStart}}': panchang?.tithi?.startTime || '',
    '{{tithiEnd}}': panchang?.tithi?.endTime || '',
    '{{tithiDeity}}': panchang?.tithi?.deity || '',
    '{{paksha}}': panchang?.tithi?.paksha || '',
    '{{nakshatra}}': panchang?.nakshatra?.name || '',
    '{{nakshatraStart}}': panchang?.nakshatra?.startTime || '',
    '{{nakshatraEnd}}': panchang?.nakshatra?.endTime || '',
    '{{nakshatraLord}}': panchang?.nakshatra?.lord || '',
    '{{nakshatraDeity}}': panchang?.nakshatra?.deity || '',
    '{{yoga}}': panchang?.yoga?.name || '',
    '{{yogaNature}}': panchang?.yoga?.nature || '',
    '{{yogaStart}}': panchang?.yoga?.startTime || '',
    '{{yogaEnd}}': panchang?.yoga?.endTime || '',
    '{{karana}}': panchang?.karana?.name || '',
    '{{karanaType}}': panchang?.karana?.type || '',
    '{{karanaStart}}': panchang?.karana?.startTime || '',
    '{{karanaEnd}}': panchang?.karana?.endTime || '',
    '{{samvatsara}}': isTa ? (panchang?.tamilDate?.yearTa || panchang?.tamilDate?.yearEn || '') : (panchang?.tamilDate?.yearEn || ''),
    '{{shakaSamvat}}': panchang?.astronomicalData?.shakaSamvat || '',
    '{{vikramSamvat}}': panchang?.astronomicalData?.vikramSamvat || '',
    '{{masa}}': isTa ? (panchang?.tamilDate?.monthTa || panchang?.tamilDate?.monthEn || '') : (panchang?.tamilDate?.monthEn || ''),
    '{{ayana}}': panchang?.astronomicalData?.ayana || '',
    '{{ritu}}': panchang?.astronomicalData?.ritu || '',
    '{{sankalpam}}': '',
    '{{chandrashtamamRasi}}': '',
    '{{chandrashtamamStars}}': '',
    '{{vratam}}': '',
    '{{amirthathiYogam}}': isTa ? (panchang?.amirthathiYogam?.ta || panchang?.amirthathiYogam?.en || '') : (panchang?.amirthathiYogam?.en || ''),
    '{{amirthathiPeriods}}': amirthathiPeriodsStr,
    '{{nokkuNaal}}': isTa ? (panchang?.nokkuNaal?.ta || panchang?.nokkuNaal?.en || '') : (panchang?.nokkuNaal?.en || ''),
    '{{nokkuNaalDetails}}': isTa ? (panchang?.nokkuNaal?.descTa || '') : (panchang?.nokkuNaal?.descEn || ''),
    '{{soolam}}': isTa ? (panchang?.soolam?.labelTa || panchang?.soolam?.labelEn || '') : (panchang?.soolam?.labelEn || ''),
    '{{nallaNeramMorning}}': panchang?.nallaNeram?.morning || '',
    '{{nallaNeramEvening}}': panchang?.nallaNeram?.evening || '',
    '{{gowriMorning}}': panchang?.gowriNallaNeram?.morning || '',
    '{{gowriEvening}}': panchang?.gowriNallaNeram?.evening || '',
    '{{gowriDaySlots}}': '',
    '{{gowriNightSlots}}': '',
    '{{abhijit}}': panchang?.timings?.abhijitMuhurat || '',
    '{{brahmaMuhurat}}': panchang?.timings?.brahmaMuhurat || '',
    '{{amritKalam}}': panchang?.timings?.amritKalam || '',
    '{{bestTimesToday}}': bestTimesStr,
    '{{subhaHoraikal}}': '',
    '{{rahu}}': panchang?.timings?.rahuKalam || panchang?.rahuKalam || '',
    '{{yamagandam}}': panchang?.timings?.yamagandam || panchang?.yamagandam || '',
    '{{kuligai}}': panchang?.timings?.gulikaKalam || panchang?.gulikaKalam || '',
    '{{durMuhurtham}}': panchang?.timings?.durMuhurtham || panchang?.durMuhurtham || '',
    '{{varjyam}}': panchang?.timings?.varjyam || panchang?.varjyam || '',
    '{{sunrise}}': panchang?.sunMoonTimes?.sunrise || '',
    '{{sunset}}': panchang?.sunMoonTimes?.sunset || '',
    '{{moonrise}}': panchang?.sunMoonTimes?.moonrise || '',
    '{{moonset}}': panchang?.sunMoonTimes?.moonset || '',
    '{{lagnaTransitions}}': lagnaStr,
    '{{dayGrahaHorai}}': '',
    '{{nightGrahaHorai}}': '',
    '{{url}}': 'https://astrojit.co.in/',
  };
  let out = String(tpl || '').replace(/📅/g, '🗓️');
  for (const [k, v] of Object.entries(map)) {
    out = out.split(k).join(v);
  }
  return out;
}

app.get('/api/whatsapp-template', (req, res) => {
  try {
    const db = readDb();
    const custom = db.whatsappTemplates || {};
    const templates = { ...DEFAULT_WHATSAPP_TEMPLATES, ...custom };
    res.json({
      templates,
      defaults: DEFAULT_WHATSAPP_TEMPLATES,
      placeholders: WHATSAPP_TEMPLATE_PLACEHOLDERS,
    });
  } catch (err) {
    res.status(500).json({ error: 'Failed to load WhatsApp templates' });
  }
});

app.put('/api/company/whatsapp-template', authenticate, (req, res) => {
  try {
    if (req.user.role !== 'company' || req.user.adminLevel === 'admin') {
      return res.status(403).json({ error: 'Only Super Admin can edit WhatsApp message format.' });
    }
    const { templates, reset } = req.body || {};
    const db = readDb();
    if (reset) {
      db.whatsappTemplates = { ...DEFAULT_WHATSAPP_TEMPLATES };
    } else {
      const next = { ...(db.whatsappTemplates || {}) };
      if (templates && typeof templates === 'object') {
        for (const langKey of ['en', 'ta', 'kn', 'hi', 'te', 'bn']) {
          if (typeof templates[langKey] === 'string') {
            next[langKey] = templates[langKey];
          }
        }
      }
      db.whatsappTemplates = next;
    }
    writeDb(db);
    logActivity({
      actorId: req.user.id,
      actorName: req.user.name || 'Super Admin',
      actorRole: req.user.role,
      action: 'whatsapp_template_updated',
      details: reset ? 'Reset WhatsApp Panchangam templates to default' : 'Updated WhatsApp Panchangam format templates',
    });
    res.json({
      success: true,
      templates: { ...DEFAULT_WHATSAPP_TEMPLATES, ...(db.whatsappTemplates || {}) },
    });
  } catch (err) {
    console.error('Failed to update WhatsApp template:', err);
    res.status(500).json({ error: 'Failed to update WhatsApp template' });
  }
});

app.post('/api/alerts/subscribe', authenticate, (req, res) => {
  try {
    const { mobile, receivePanchangam, receiveRahuKalam, receiveHoroscopeTips, lang = 'en' } = req.body;
    const panchang = getDailyPanchangam();
    const dbForTpl = readDb();
    const customTpl = dbForTpl.whatsappTemplates?.[lang];

    let cleanPhone = (mobile || req.user.mobile || '').replace(/\D/g, '');
    if (cleanPhone.length === 10) cleanPhone = '91' + cleanPhone;

    // Multilingual formatted WhatsApp text (uses Super Admin custom template if saved)
    let sampleMessage = '';
    if (typeof customTpl === 'string' && customTpl.trim()) {
      sampleMessage = renderWhatsappTemplate(customTpl, panchang, lang);
    } else if (lang === 'ta') {
      sampleMessage = `🌟 *ஆஸ்ட்ரோஜித் தினசரி வேத பஞ்சாங்கம்* 🌟\n\n` +
        `🗓️ *தேதி:* ${panchang.formattedDate}\n` +
        `☀️ *கிழமை:* ${panchang.vaar.name} (${panchang.vaar.lord})\n` +
        `🌕 *திதி:* ${panchang.tithi.name} (${panchang.tithi.paksha})\n` +
        `⭐ *நட்சத்திரம்:* ${panchang.nakshatra.name} (அதிபதி: ${panchang.nakshatra.lord})\n` +
        `🧘 *யோகம்:* ${panchang.yoga.name} | *கரணம்:* ${panchang.karana.name}\n\n` +
        `🌅 *சூரியோதயம்:* ${panchang.sunMoonTimes.sunrise} | 🌇 *சூரியாஸ்தமனம்:* ${panchang.sunMoonTimes.sunset}\n` +
        `🌙 *சந்திரோதயம்:* ${panchang.sunMoonTimes.moonrise} | 🌚 *சந்திராஸ்தமனம்:* ${panchang.sunMoonTimes.moonset}\n\n` +
        `✨ *சுப முகூர்த்தம் (அபிஜித்):* ${panchang.timings.abhijitMuhurat}\n` +
        `⚠️ *இராகு காலம் (சுபகாரியம் தவிர்க்கவும்):* ${panchang.timings.rahuKalam}\n` +
        `⏱️ *எமகண்டம்:* ${panchang.timings.yamagandam}\n\n` +
        `🕉️ *ஆஸ்ட்ரோஜித் நல்வாழ்த்துகள்:* இன்றைய நாள் உங்களுக்கு அனைத்து நலன்களையும் சுப காரிய வெற்றியையும் தரட்டும்!\n` +
        `🌐 *நேரலை பஞ்சாங்கம் & ஜாதகம் பார்க்க:* https://astrojit.com`;
    } else if (lang === 'kn') {
      sampleMessage = `🌟 *ಆಸ್ಟ್ರೋಜಿತ್ ದೈನಂದಿನ ವೈದಿಕ ಪಂಚಾಂಗ* 🌟\n\n` +
        `🗓️ *ದಿನಾಂಕ:* ${panchang.formattedDate}\n` +
        `☀️ *ವಾರ:* ${panchang.vaar.name} (${panchang.vaar.lord})\n` +
        `🌕 *ತಿಥಿ:* ${panchang.tithi.name} (${panchang.tithi.paksha})\n` +
        `⭐ *ನಕ್ಷತ್ರ:* ${panchang.nakshatra.name} (ಅಧಿಪತಿ: ${panchang.nakshatra.lord})\n` +
        `🧘 *ಯೋಗ:* ${panchang.yoga.name} | *ಕರಣ:* ${panchang.karana.name}\n\n` +
        `🌅 *ಸೂರ್ಯೋದಯ:* ${panchang.sunMoonTimes.sunrise} | 🌇 *ಸೂರ್ಯಾಸ್ತ:* ${panchang.sunMoonTimes.sunset}\n` +
        `🌙 *ಚಂದ್ರೋದಯ:* ${panchang.sunMoonTimes.moonrise} | 🌚 *ಚಂದ್ರಾಸ್ತ:* ${panchang.sunMoonTimes.moonset}\n\n` +
        `✨ *ಅಭಿಜಿತ್ ಮುಹೂರ್ತ:* ${panchang.timings.abhijitMuhurat}\n` +
        `⚠️ *ರಾಹು ಕಾಲ (ಹೊಸ ಕೆಲಸ ವರ್ಜ್ಯ):* ${panchang.timings.rahuKalam}\n` +
        `⏱️ *ಯಮಗಂಡ ಕಾಲ:* ${panchang.timings.yamagandam}\n\n` +
        `🕉️ *ಆಸ್ಟ್ರೋಜಿತ್ ಶುಭಾಶಯಗಳು:* ಇಂದಿನ ದಿನವು ನಿಮಗೆ ಸುಖ, ಶಾಂತಿ ಮತ್ತು ಸಮೃದ್ಧಿಯನ್ನು ತರಲಿ!\n` +
        `🌐 *ದೈನಂದಿನ ಕುಂಡಲಿ & ಪಂಚಾಂಗ:* https://astrojit.com`;
    } else if (lang === 'hi') {
      sampleMessage = `🌟 *एस्ट्रोजित दैनिक वैदिक पंचांग* 🌟\n\n` +
        `🗓️ *दिनांक:* ${panchang.formattedDate}\n` +
        `☀️ *वार:* ${panchang.vaar.name} (${panchang.vaar.lord})\n` +
        `🌕 *तिथि:* ${panchang.tithi.name} (${panchang.tithi.paksha})\n` +
        `⭐ *नक्षत्र:* ${panchang.nakshatra.name} (स्वामी: ${panchang.nakshatra.lord})\n` +
        `🧘 *योग:* ${panchang.yoga.name} | *करण:* ${panchang.karana.name}\n\n` +
        `🌅 *सूर्योदय:* ${panchang.sunMoonTimes.sunrise} | 🌇 *सूर्यास्त:* ${panchang.sunMoonTimes.sunset}\n` +
        `🌙 *चन्द्रोदय:* ${panchang.sunMoonTimes.moonrise} | 🌚 *चन्द्रास्त:* ${panchang.sunMoonTimes.moonset}\n\n` +
        `✨ *शुभ अभिजीत मुहूर्त:* ${panchang.timings.abhijitMuhurat}\n` +
        `⚠️ *राहु काल (शुभ कार्य वर्जित):* ${panchang.timings.rahuKalam}\n` +
        `⏱️ *यमगंडम:* ${panchang.timings.yamagandam}\n\n` +
        `🕉️ *एस्ट्रोजित मंगलकामनाएं:* आपका दिन शुभ, समृद्ध एवं मंगलमय हो!\n` +
        `🌐 *दैनिक कुंडली एवं पंचांग:* https://astrojit.com`;
    } else if (lang === 'te') {
      sampleMessage = `🌟 *ఆస్ట్రోజిత్ రోజువారీ వైదిక పంచాంగం* 🌟\n\n` +
        `🗓️ *తేదీ:* ${panchang.formattedDate}\n` +
        `☀️ *వారం:* ${panchang.vaar.name} (${panchang.vaar.lord})\n` +
        `🌕 *తిథి:* ${panchang.tithi.name} (${panchang.tithi.paksha})\n` +
        `⭐ *నక్షత్రం:* ${panchang.nakshatra.name} (అధిపతి: ${panchang.nakshatra.lord})\n` +
        `🧘 *యోగం:* ${panchang.yoga.name} | *కరణం:* ${panchang.karana.name}\n\n` +
        `🌅 *సూర్యోదయం:* ${panchang.sunMoonTimes.sunrise} | 🌇 *సూర్యాస్తమయం:* ${panchang.sunMoonTimes.sunset}\n\n` +
        `✨ *అభిజిత్ ముహూర్తం:* ${panchang.timings.abhijitMuhurat}\n` +
        `⚠️ *రాహు కాలం (శుభకార్యములు నిషిద్ధం):* ${panchang.timings.rahuKalam}\n` +
        `⏱️ *యమగండం:* ${panchang.timings.yamagandam}\n\n` +
        `🕉️ *ఆస్ట్రోజిత్ శుభాకాంక్షలు:* మీకు సర్వదా శుభం కలుగుగాక!\n` +
        `🌐 *ప్రత్యక్ష పంచాంగం & కుండలి:* https://astrojit.com`;
    } else if (lang === 'bn') {
      sampleMessage = `🌟 *অ্যাস্ট্রোজিত দৈনিক বৈদিক পঞ্জিকা* 🌟\n\n` +
        `🗓️ *তারিখ:* ${panchang.formattedDate}\n` +
        `☀️ *বার:* ${panchang.vaar.name} (${panchang.vaar.lord})\n` +
        `🌕 *তিথি:* ${panchang.tithi.name} (${panchang.tithi.paksha})\n` +
        `⭐ *নক্ষত্র:* ${panchang.nakshatra.name} (অধিপতি: ${panchang.nakshatra.lord})\n` +
        `🧘 *যোগ:* ${panchang.yoga.name} | *করণ:* ${panchang.karana.name}\n\n` +
        `🌅 *সূর্যোদয়:* ${panchang.sunMoonTimes.sunrise} | 🌇 *সূর্যাস্ত:* ${panchang.sunMoonTimes.sunset}\n\n` +
        `✨ *অভিজিৎ মুহূর্ত:* ${panchang.timings.abhijitMuhurat}\n` +
        `⚠️ *রাহু কাল:* ${panchang.timings.rahuKalam}\n` +
        `⏱️ *যমগণ্ডম:* ${panchang.timings.yamagandam}\n\n` +
        `🕉️ *অ্যাস্ট্রোজিত শুভকামনা:* আপনার দিনটি শুভ ও কল্যাণময় হোক!\n` +
        `🌐 *লাইভ পঞ্জিকা ও কুষ্ঠি:* https://astrojit.com`;
    } else {
      sampleMessage = `🌟 *ASTROJIT DAILY VEDIC DISPATCH* 🌟\n\n` +
        `🗓️ *Date:* ${panchang.formattedDate}\n` +
        `☀️ *Vaara:* ${panchang.vaar.name} (Lord: ${panchang.vaar.lord})\n` +
        `🌕 *Tithi:* ${panchang.tithi.name} (${panchang.tithi.paksha})\n` +
        `⭐ *Nakshatra:* ${panchang.nakshatra.name} (Lord: ${panchang.nakshatra.lord})\n` +
        `🧘 *Yoga:* ${panchang.yoga.name} | *Karana:* ${panchang.karana.name}\n\n` +
        `🌅 *Sunrise:* ${panchang.sunMoonTimes.sunrise} | 🌇 *Sunset:* ${panchang.sunMoonTimes.sunset}\n` +
        `🌙 *Moonrise:* ${panchang.sunMoonTimes.moonrise} | 🌚 *Moonset:* ${panchang.sunMoonTimes.moonset}\n\n` +
        `✨ *Auspicious Abhijit Muhurat:* ${panchang.timings.abhijitMuhurat}\n` +
        `⚠️ *Rahu Kalam (Avoid starting new works):* ${panchang.timings.rahuKalam}\n` +
        `⏱️ *Yamagandam:* ${panchang.timings.yamagandam}\n\n` +
        `🕉️ *Astrojit Blessings:* Chant Om Namah Shivaya for peace, health, and spiritual focus.\n` +
        `🌐 *View Live Panchangam & Kundli:* https://astrojit.com`;
    }

    const whatsappDirectUrl = `https://api.whatsapp.com/send?phone=${cleanPhone}&text=${encodeURIComponent(sampleMessage)}`;
    const whatsappShareUrl = `https://api.whatsapp.com/send?text=${encodeURIComponent(sampleMessage)}`;

    // Store subscriber in database
    const db = readDb();
    if (!db.subscribers) db.subscribers = [];
    const subIdx = db.subscribers.findIndex((s) => s.mobile === cleanPhone);
    const subData = {
      mobile: cleanPhone,
      lang,
      receivePanchangam: !!receivePanchangam,
      receiveRahuKalam: !!receiveRahuKalam,
      receiveHoroscopeTips: !!receiveHoroscopeTips,
      subscribedAt: new Date().toISOString(),
      lastDispatched: new Date().toISOString(),
    };
    if (subIdx >= 0) {
      db.subscribers[subIdx] = subData;
    } else {
      db.subscribers.push(subData);
    }
    writeDb(db);

    console.log(`[WhatsApp Dispatch] Alerts registered for ${cleanPhone} (${lang}). Direct URL generated.`);

    res.json({
      status: 'Subscribed',
      mobile: cleanPhone,
      preferences: { receivePanchangam, receiveRahuKalam, receiveHoroscopeTips },
      messagePreview: sampleMessage,
      whatsappDirectUrl,
      whatsappShareUrl,
      deliveredAt: new Date().toISOString(),
    });
  } catch (error) {
    console.error('Failed to subscribe alerts:', error);
    res.status(500).json({ error: 'Failed to set up alerts' });
  }
});

// --------------------------------------------------------------------------
// 7. VENDOR & MARKETPLACE
// --------------------------------------------------------------------------

app.get('/api/vendor/products', authenticate, (req, res) => {
  try {
    const db = readDb();
    const vendor = db.vendors.find((v) => v.mobile === req.user.mobile || v.id === req.user.id);
    if (!vendor) return res.status(404).json({ error: 'Vendor not found' });

    const products = db.products.filter((p) => p.vendorId === vendor.id);
    return res.json({
      vendor: { id: vendor.id, shopName: vendor.shopName, category: vendor.category },
      products,
    });
  } catch (error) {
    return res.status(500).json({ error: 'Failed to fetch vendor products' });
  }
});

app.post('/api/vendor/products', authenticate, (req, res) => {
  try {
    const { title, type, category, price, description, imageUrl, stockCount } = req.body;
    if (!title || !price || !category) {
      return res.status(400).json({ error: 'Title, Price, and Category are required.' });
    }

    const db = readDb();
    const vendor = db.vendors.find((v) => v.mobile === req.user.mobile || v.id === req.user.id);
    if (!vendor) return res.status(404).json({ error: 'Vendor profile not found' });

    if (vendor.activePlanId) {
      const plans = ensureSubscriptionPlans(db);
      const plan = plans.find((p) => p.id === vendor.activePlanId && isPlanUsableForExistingSubscriber(p));
      if (plan) {
        const ent = resolveEffectiveEntitlements(vendor, plan);
        if (ent.maxProductListings > 0) {
          const currentCount = (db.products || []).filter((p) => p.vendorId === vendor.id).length;
          if (currentCount >= ent.maxProductListings) {
            return res.status(403).json({
              error: `Product listing limit (${ent.maxProductListings}) reached on your ${plan.name} plan.`
            });
          }
        }
      }
    }

    const newProduct = {
      id: 'prod-' + uuidv4().substring(0, 8),
      vendorId: vendor.id,
      vendorName: vendor.shopName,
      title: title.trim(),
      type: type || 'Product',
      category: category.trim(),
      price: parseFloat(price) || 0,
      description: (description || '').trim(),
      imageUrl: imageUrl || 'https://images.unsplash.com/photo-1545231027-637d2f6210f8?w=600&auto=format&fit=crop&q=80',
      inStock: true,
      stockCount: parseInt(stockCount, 10) || 50,
      rating: 5.0,
      createdAt: new Date().toISOString(),
    };

    db.products.push(newProduct);
    writeDb(db);
    return res.status(201).json({ message: 'Item listed successfully', product: newProduct });
  } catch (error) {
    return res.status(500).json({ error: 'Failed to list product' });
  }
});

app.delete('/api/vendor/products/:id', authenticate, (req, res) => {
  try {
    const db = readDb();
    const initialLen = db.products.length;
    db.products = db.products.filter((p) => p.id !== req.params.id);
    if (db.products.length === initialLen) return res.status(404).json({ error: 'Product not found' });
    writeDb(db);
    return res.json({ message: 'Product removed successfully' });
  } catch (error) {
    return res.status(500).json({ error: 'Failed to delete product' });
  }
});

app.get('/api/marketplace/products', (req, res) => {
  try {
    const db = readDb();
    const { category, type, search } = req.query;
    let items = db.products;

    if (category && category !== 'All') {
      items = items.filter((p) => p.category.toLowerCase().includes(category.toLowerCase()));
    }
    if (type && type !== 'All') {
      items = items.filter((p) => p.type === type);
    }
    if (search) {
      const q = search.toLowerCase();
      items = items.filter(
        (p) =>
          p.title.toLowerCase().includes(q) ||
          p.description.toLowerCase().includes(q) ||
          p.vendorName.toLowerCase().includes(q)
      );
    }
    return res.json(items);
  } catch (error) {
    return res.status(500).json({ error: 'Failed to fetch marketplace items' });
  }
});

// --------------------------------------------------------------------------
// 8. COMPANY (JIT) ADMIN & SUPER ADMIN SUPERVISION
// --------------------------------------------------------------------------

app.get('/api/company/overview', authenticate, (req, res) => {
  try {
    const authCtx = requireCompanyAccess(req, res);
    if (!authCtx) return;
    const { db } = authCtx;

    const admins = getCompanyAdmins(db);
    const totalSuperAdmins = admins.filter((a) => a.adminLevel === 'super_admin' && a.status !== 'disabled').length;
    const totalAdmins = admins.filter((a) => a.adminLevel === 'admin' && a.status !== 'disabled').length;

    const individualAstros = db.astrologers.filter((a) => a.type === 'individual').length;
    const companyAstros = db.astrologers.filter((a) => a.type === 'company').length;
    const totalProducts = db.products.filter((p) => p.type === 'Product').length;
    const totalServices = db.products.filter((p) => p.type === 'Service').length;

    return res.json({
      companyName: db.company.name,
      metrics: {
        totalClients: db.clients.length,
        totalAstrologers: db.astrologers.length,
        individualAstrologers: individualAstros,
        companyAstrologers: companyAstros,
        totalVendors: db.vendors.length,
        totalProductsListed: totalProducts,
        totalServicesListed: totalServices,
        totalConsultations: db.consultations.length,
        totalAppointments: (db.appointments || []).length,
        totalMatrimonyProfiles: (db.matrimonyProfiles || []).length,
        verifiedMatrimonyProfiles: (db.matrimonyProfiles || []).filter((p) => p.account?.isVerified || p.isVerified).length,
        totalMatrimonyInterests: (db.matrimonyInterests || []).length,
        totalSuperAdmins,
        totalAdmins,
      },
      recentConsultations: db.consultations.slice(-5).reverse(),
      recentClients: db.clients.slice(-5).reverse().map((c) => {
        const { passwordHash, ...data } = c;
        return data;
      }),
    });
  } catch (error) {
    return res.status(500).json({ error: 'Failed to load company metrics' });
  }
});

// List all Company Super Admins & Admins (Super Admin only)
app.get('/api/company/admins', authenticate, (req, res) => {
  try {
    const authCtx = requireCompanyAccess(req, res, { superAdminOnly: true });
    if (!authCtx) return;
    const { db } = authCtx;
    return res.json(getCompanyAdmins(db).map(sanitizeCompanyAdmin));
  } catch (error) {
    return res.status(500).json({ error: 'Failed to load company admins' });
  }
});

// Create a new Company Super Admin or Admin (Super Admin only)
app.post('/api/company/admins', authenticate, (req, res) => {
  try {
    const authCtx = requireCompanyAccess(req, res, { superAdminOnly: true });
    if (!authCtx) return;
    const { db, admin: actor } = authCtx;

    const { name, username, mobile, email, password, adminLevel = 'admin' } = req.body;
    const cleanUsername = String(username || '').trim().toLowerCase();
    const cleanName = String(name || '').trim();
    const cleanMobile = mobile ? (clean10DigitMobile(mobile) || String(mobile).trim()) : '';
    const cleanEmail = email ? String(email).trim().toLowerCase() : '';
    const level = adminLevel === 'super_admin' ? 'super_admin' : 'admin';

    if (!cleanName || !cleanUsername) {
      return res.status(400).json({ error: 'Full Name and Username are required.' });
    }
    if (!/^[a-z0-9_.-]{3,32}$/.test(cleanUsername)) {
      return res.status(400).json({ error: 'Username must be 3-32 characters (letters, numbers, _, ., -).' });
    }
    if (!password || String(password).length < 6) {
      return res.status(400).json({ error: 'Password must be at least 6 characters long.' });
    }

    if (!Array.isArray(db.companyAdmins)) db.companyAdmins = getCompanyAdmins(db);

    const conflict = db.companyAdmins.find((a) => {
      const aUser = String(a.username || '').trim().toLowerCase();
      const aMob = clean10DigitMobile(a.mobile || '');
      const aEmail = String(a.email || '').trim().toLowerCase();
      return (
        aUser === cleanUsername ||
        (cleanMobile && cleanMobile.length === 10 && aMob === cleanMobile) ||
        (cleanEmail && aEmail === cleanEmail)
      );
    });
    if (conflict) {
      return res.status(400).json({ error: 'An admin with this username, mobile, or email already exists.' });
    }

    const newAdmin = {
      id: `company-admin-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      name: cleanName,
      username: cleanUsername,
      mobile: cleanMobile || cleanUsername,
      email: cleanEmail,
      role: 'company',
      adminLevel: level,
      isPrimaryRoot: false,
      status: 'active',
      passwordHash: bcrypt.hashSync(String(password), 8),
      createdBy: actor.username || actor.name || 'super_admin',
      createdAt: new Date().toISOString(),
    };

    db.companyAdmins.push(newAdmin);
    writeDb(db);

    return res.status(201).json({
      message: `${level === 'super_admin' ? 'Super Admin' : 'Company Admin'} created successfully.`,
      admin: sanitizeCompanyAdmin(newAdmin),
    });
  } catch (error) {
    console.error('Create company admin error:', error);
    return res.status(500).json({ error: 'Failed to create company admin' });
  }
});

// Update Company Super Admin or Admin (promote/demote, activate/disable, edit details, reset password)
app.put('/api/company/admins/:id', authenticate, (req, res) => {
  try {
    const authCtx = requireCompanyAccess(req, res, { superAdminOnly: true });
    if (!authCtx) return;
    const { db, admin: actor } = authCtx;
    const { id } = req.params;

    if (!Array.isArray(db.companyAdmins)) db.companyAdmins = getCompanyAdmins(db);
    const idx = db.companyAdmins.findIndex((a) => a.id === id);
    if (idx === -1) return res.status(404).json({ error: 'Admin account not found.' });

    const target = db.companyAdmins[idx];
    const { name, mobile, email, adminLevel, status, password } = req.body;

    if (target.isPrimaryRoot || target.id === 'company-jit') {
      if (adminLevel && adminLevel !== 'super_admin') {
        return res.status(400).json({ error: 'Cannot demote the primary root Super Admin (jit_admin).' });
      }
      if (status && status !== 'active') {
        return res.status(400).json({ error: 'Cannot disable the primary root Super Admin (jit_admin).' });
      }
    }

    if (target.id === actor.id) {
      if (adminLevel && adminLevel !== 'super_admin') {
        return res.status(400).json({ error: 'You cannot demote your own Super Admin role.' });
      }
      if (status && status !== 'active') {
        return res.status(400).json({ error: 'You cannot disable your own active session account.' });
      }
    }

    if (name !== undefined && String(name).trim()) target.name = String(name).trim();
    if (email !== undefined) {
      const nextEmail = String(email || '').trim().toLowerCase();
      if (nextEmail && db.companyAdmins.some((a, i) => i !== idx && String(a.email || '').toLowerCase() === nextEmail)) {
        return res.status(400).json({ error: 'Another admin already uses this email.' });
      }
      target.email = nextEmail;
    }
    if (mobile !== undefined && !(target.isPrimaryRoot || target.id === 'company-jit')) {
      const nextMob = clean10DigitMobile(mobile) || String(mobile || '').trim() || target.username;
      target.mobile = nextMob;
    }
    if (adminLevel === 'super_admin' || adminLevel === 'admin') {
      target.adminLevel = adminLevel;
    }
    if (status === 'active' || status === 'disabled') {
      target.status = status;
    }
    if (password !== undefined && String(password).trim() !== '') {
      if (String(password).length < 6) {
        return res.status(400).json({ error: 'Password must be at least 6 characters long.' });
      }
      target.passwordHash = bcrypt.hashSync(String(password), 8);
      if (target.isPrimaryRoot || target.id === 'company-jit') {
        db.company.passwordHash = target.passwordHash;
      }
    }

    if (target.isPrimaryRoot || target.id === 'company-jit') {
      db.company.name = target.name;
      db.company.email = target.email;
    }

    target.updatedAt = new Date().toISOString();
    writeDb(db);

    return res.json({
      message: 'Company admin updated successfully.',
      admin: sanitizeCompanyAdmin(target),
    });
  } catch (error) {
    console.error('Update company admin error:', error);
    return res.status(500).json({ error: 'Failed to update company admin' });
  }
});

// Delete a Company Super Admin or Admin (Super Admin only)
app.delete('/api/company/admins/:id', authenticate, (req, res) => {
  try {
    const authCtx = requireCompanyAccess(req, res, { superAdminOnly: true });
    if (!authCtx) return;
    const { db, admin: actor } = authCtx;
    const { id } = req.params;

    if (!Array.isArray(db.companyAdmins)) db.companyAdmins = getCompanyAdmins(db);
    const target = db.companyAdmins.find((a) => a.id === id);
    if (!target) return res.status(404).json({ error: 'Admin account not found.' });

    if (target.isPrimaryRoot || target.id === 'company-jit') {
      return res.status(400).json({ error: 'Cannot delete the primary root Super Admin (jit_admin).' });
    }
    if (target.id === actor.id) {
      return res.status(400).json({ error: 'You cannot delete your own logged-in account.' });
    }

    db.companyAdmins = db.companyAdmins.filter((a) => a.id !== id);
    writeDb(db);
    return res.json({ message: 'Company admin removed successfully.' });
  } catch (error) {
    console.error('Delete company admin error:', error);
    return res.status(500).json({ error: 'Failed to delete company admin' });
  }
});

function applyClientAstrologerAssignment(db, client, targetAstro, actorUser, note = '') {
  const prevInfo = buildReferredAstrologerInfo(db, client);
  const prevId = prevInfo?.id || client.referredByAstrologerId || client.registeredByAstrologerId || client.defaultAstrologerId || null;
  const prevName = prevInfo?.name || client.referredByAstrologerName || (prevId ? 'Unknown Astrologer' : 'Direct');
  const prevCode = prevInfo?.referralCode || client.astrologerReferralCode || '';
  const nowIso = new Date().toISOString();
  const cleanNote = String(note || '').trim().slice(0, 300);
  const actorName = actorUser?.name || actorUser?.username || 'Admin';
  const actorRole = actorUser?.adminLevel === 'super_admin' ? 'super_admin' : 'admin';

  const targetId = targetAstro ? targetAstro.id : null;
  const targetRef = targetAstro ? String(targetAstro.referralCode || '').trim().toUpperCase() : '';
  const targetName = targetAstro ? (targetAstro.name || '') : 'Direct';

  const unchanged =
    (prevId || null) === (targetId || null) &&
    String(prevCode || '').trim().toUpperCase() === targetRef;

  if (targetAstro) {
    client.astrologerReferralCode = targetRef;
    client.referredByCode = targetRef;
    client.referredByAstrologerId = targetAstro.id;
    client.registeredByAstrologerId = targetAstro.id;
    client.defaultAstrologerId = targetAstro.id;
    client.astrologerId = targetAstro.id;
    client.referredByAstrologerName = targetAstro.name || '';
    if (client.referralCode && String(client.referralCode).trim().toUpperCase() !== targetRef) {
      delete client.referralCode;
    }
  } else {
    client.astrologerReferralCode = '';
    client.referredByCode = '';
    delete client.referralCode;
    client.referredByAstrologerId = null;
    client.registeredByAstrologerId = null;
    client.defaultAstrologerId = null;
    client.astrologerId = null;
    client.referredByAstrologerName = '';
  }

  client.reassignedAt = nowIso;
  client.reassignedBy = actorName;
  client.reassignedById = actorUser?.id || null;
  if (!Array.isArray(client.assignmentHistory)) client.assignmentHistory = [];
  client.assignmentHistory.push({
    fromAstrologerId: prevId,
    fromAstrologerName: prevName,
    fromReferralCode: prevCode,
    toAstrologerId: targetId,
    toAstrologerName: targetName,
    toReferralCode: targetRef,
    assignedBy: actorName,
    assignedByRole: actorRole,
    assignedAt: nowIso,
    ...(cleanNote ? { note: cleanNote } : {}),
  });
  if (client.assignmentHistory.length > 25) {
    client.assignmentHistory = client.assignmentHistory.slice(-25);
  }

  return {
    unchanged,
    wasDirect: !prevId && !prevCode,
    from: { id: prevId, name: prevName, referralCode: prevCode },
    to: { id: targetId, name: targetName, referralCode: targetRef },
  };
}

app.get('/api/company/clients', authenticate, (req, res) => {
  const authCtx = requireCompanyAccess(req, res);
  if (!authCtx) return;
  const { db } = authCtx;
  const plans = ensureSubscriptionPlans(db);
  const planNameById = new Map(plans.map((p) => [p.id, p.name]));
  res.json(db.clients.map((c) => {
    const data = sanitizeClientForList(c);
    const resolvedPlanName = (c.activePlanId && planNameById.get(c.activePlanId)) || c.subscriptionPlanName || '';
    const refAstro = buildReferredAstrologerInfo(db, c);
    const activeOv = getAccountActiveOverrides(c);
    return {
      ...data,
      subscriptionPlanName: resolvedPlanName,
      hasCustomLimitOverrides: Boolean(activeOv),
      customLimitOverridesCount: countActiveCustomOverrides(activeOv),
      assignedAstrologerId: refAstro?.id || null,
      assignedAstrologerName: refAstro?.name || '',
      astrologerReferralCode: refAstro?.referralCode || data.astrologerReferralCode || '',
    };
  }));
});

// Company Super Admin ONLY: Direct registration of Client (no OTP required) + return shareable credentials
app.post('/api/company/clients', authenticate, (req, res) => {
  try {
    const authCtx = requireCompanyAccess(req, res, { superAdminOnly: true });
    if (!authCtx) return;
    const { db } = authCtx;

    const {
      name,
      gender = 'male',
      fatherName = '',
      motherName = '',
      dob = '',
      dobTime = '',
      dobPlace = '',
      country = 'India',
      state = 'Tamil Nadu',
      city = '',
      lat,
      lon,
      mobile,
      password,
      email = '',
      astrologerReferralCode = '',
    } = req.body || {};

    const cleanMobile = clean10DigitMobile(mobile);
    const resolvedPlace = (city || dobPlace || '').trim();
    const rawPassword = String(password || '').trim();

    if (!name || !String(name).trim() || !cleanMobile || !rawPassword) {
      return res.status(400).json({
        error: 'Full Name, 10-Digit Mobile Number, and Password are required.',
      });
    }
    if (rawPassword.length < 4) {
      return res.status(400).json({ error: 'Password must be at least 4 characters.' });
    }

    const existing = (db.clients || []).find(
      (c) => clean10DigitMobile(c.mobile) === cleanMobile || clean10DigitMobile(c.username) === cleanMobile
    );
    if (existing) {
      return res.status(400).json({ error: 'A client with this mobile number is already registered.' });
    }

    let clientCode = 'CLI-' + Math.floor(100000 + Math.random() * 900000);
    while ((db.clients || []).some((c) => c.clientCode === clientCode)) {
      clientCode = 'CLI-' + Math.floor(100000 + Math.random() * 900000);
    }

    const salt = bcrypt.genSaltSync(8);
    const passwordHash = bcrypt.hashSync(rawPassword, salt);

    const normalizedAdminRefCode = String(astrologerReferralCode || '').trim().toUpperCase();
    const matchedAdminRefAstro = normalizedAdminRefCode && normalizedAdminRefCode !== 'JIT' && normalizedAdminRefCode !== 'ASTROJIT' && normalizedAdminRefCode !== 'NONE'
      ? (db.astrologers || []).find((a) => a.referralCode && String(a.referralCode).trim().toUpperCase() === normalizedAdminRefCode)
      : null;

    const newClient = {
      id: 'client-' + uuidv4().substring(0, 8),
      clientCode,
      name: String(name).trim(),
      gender: String(gender || 'male').toLowerCase(),
      fatherName: String(fatherName || '').trim(),
      motherName: String(motherName || '').trim(),
      dob: String(dob || '').trim(),
      dobTime: String(dobTime || '').trim(),
      country: String(country || 'India').trim(),
      state: String(state || 'Tamil Nadu').trim(),
      city: String(city || resolvedPlace || '').trim(),
      dobPlace: resolvedPlace,
      nativePlace: resolvedPlace,
      currentResidence: resolvedPlace,
      lat: typeof lat === 'number' ? lat : (parseFloat(lat) || 11.6643),
      lon: typeof lon === 'number' ? lon : (parseFloat(lon) || 78.1460),
      mobile: cleanMobile,
      username: cleanMobile,
      email: String(email || '').trim(),
      religion: 'Hindu',
      passwordHash,
      astrologerReferralCode: normalizedAdminRefCode,
      ...(matchedAdminRefAstro
        ? {
            referredByAstrologerId: matchedAdminRefAstro.id,
            registeredByAstrologerId: matchedAdminRefAstro.id,
            referredByAstrologerName: matchedAdminRefAstro.name || '',
            defaultAstrologerId: matchedAdminRefAstro.id,
            astrologerId: matchedAdminRefAstro.id,
          }
        : {}),
      registeredBySuperAdmin: true,
      createdAt: new Date().toISOString(),
    };

    db.clients = db.clients || [];
    db.clients.push(newClient);

    logActivity({
      actorId: req.user.id,
      actorName: req.user.name || 'Super Admin',
      actorRole: req.user.role,
      action: 'CREATE_CLIENT',
      module: 'admin',
      severity: 'info',
      targetId: newClient.id,
      summary: `Super Admin registered client ${newClient.name} (${cleanMobile}, ${clientCode})`,
      ip: req.ip,
    }, db);

    writeDb(db);

    const { passwordHash: _, ...safeClient } = newClient;
    return res.status(201).json({
      message: 'Client registered successfully',
      client: safeClient,
      credentials: {
        role: 'client',
        name: newClient.name,
        clientCode: newClient.clientCode,
        username: cleanMobile,
        mobile: cleanMobile,
        password: rawPassword,
        loginUrl: 'https://astrojit.co.in/',
      },
    });
  } catch (error) {
    console.error('Super Admin create client error:', error);
    return res.status(500).json({ error: 'Failed to register client' });
  }
});

// Company Admin & Super Admin: Assign or Reassign a single client to a specific Astrologer (or unassign back to Direct)
app.patch('/api/company/clients/:id/assign-astrologer', authenticate, (req, res) => {
  try {
    const authCtx = requireCompanyAccess(req, res);
    if (!authCtx) return;
    const { db, admin } = authCtx;
    const { id } = req.params;
    const { astrologerId, note = '' } = req.body || {};

    const client = (db.clients || []).find(
      (c) => c.id === id || (c.clientCode && c.clientCode === id) || c.mobile === id
    );
    if (!client) {
      return res.status(404).json({ error: 'Client not found.' });
    }

    const rawTarget = String(astrologerId ?? '').trim();
    const isDirectTarget = !rawTarget || rawTarget.toLowerCase() === 'direct' || rawTarget.toLowerCase() === 'none';
    let targetAstro = null;
    if (!isDirectTarget) {
      const upperTarget = rawTarget.toUpperCase();
      targetAstro = (db.astrologers || []).find(
        (a) => a.id === rawTarget || (a.referralCode && String(a.referralCode).trim().toUpperCase() === upperTarget)
      );
      if (!targetAstro) {
        return res.status(404).json({ error: 'Selected astrologer not found.' });
      }
    }

    const actor = admin || req.user;
    const result = applyClientAstrologerAssignment(db, client, targetAstro, actor, note);

    const actionType = !targetAstro
      ? 'UNASSIGN_CLIENT_ASTROLOGER'
      : result.wasDirect
        ? 'ASSIGN_CLIENT_ASTROLOGER'
        : 'REASSIGN_CLIENT_ASTROLOGER';

    logActivity({
      actorId: req.user.id,
      actorName: actor?.name || actor?.username || 'Admin',
      actorRole: req.user.role,
      action: actionType,
      module: 'admin',
      severity: 'info',
      targetId: client.id,
      summary: `${!targetAstro ? 'Unassigned' : result.wasDirect ? 'Assigned' : 'Reassigned'} client ${client.name} (${client.clientCode || client.mobile}) from ${result.from.name}${result.from.referralCode ? ` (${result.from.referralCode})` : ''} → ${result.to.name}${result.to.referralCode ? ` (${result.to.referralCode})` : ''}${note ? ` • Note: ${String(note).trim()}` : ''}`,
      ip: req.ip,
    }, db);

    writeDb(db);

    const { passwordHash: _, ...safeClient } = client;
    return res.json({
      message: targetAstro
        ? `${result.wasDirect ? 'Assigned' : 'Reassigned'} ${client.name} to ${targetAstro.name} (${targetAstro.referralCode || targetAstro.id})`
        : `Moved ${client.name} back to Direct (No Astrologer)`,
      client: {
        ...safeClient,
        assignedAstrologerId: targetAstro?.id || null,
        assignedAstrologerName: targetAstro?.name || '',
      },
      from: result.from,
      to: result.to,
    });
  } catch (error) {
    console.error('Assign client astrologer error:', error);
    return res.status(500).json({ error: 'Failed to assign client to astrologer.' });
  }
});

// Company Admin & Super Admin: Bulk Assign / Reassign multiple clients to a specific Astrologer (or Direct)
app.post('/api/company/clients/bulk-assign-astrologer', authenticate, (req, res) => {
  try {
    const authCtx = requireCompanyAccess(req, res);
    if (!authCtx) return;
    const { db, admin } = authCtx;
    const { clientIds, astrologerId, note = '' } = req.body || {};

    if (!Array.isArray(clientIds) || clientIds.length === 0) {
      return res.status(400).json({ error: 'Please select at least one client to assign.' });
    }

    const uniqueIds = Array.from(new Set(clientIds.map((x) => String(x || '').trim()).filter(Boolean)));
    if (uniqueIds.length === 0) {
      return res.status(400).json({ error: 'No valid client IDs provided.' });
    }

    const rawTarget = String(astrologerId ?? '').trim();
    const isDirectTarget = !rawTarget || rawTarget.toLowerCase() === 'direct' || rawTarget.toLowerCase() === 'none';
    let targetAstro = null;
    if (!isDirectTarget) {
      const upperTarget = rawTarget.toUpperCase();
      targetAstro = (db.astrologers || []).find(
        (a) => a.id === rawTarget || (a.referralCode && String(a.referralCode).trim().toUpperCase() === upperTarget)
      );
      if (!targetAstro) {
        return res.status(404).json({ error: 'Selected astrologer not found.' });
      }
    }

    const actor = admin || req.user;
    let updatedCount = 0;
    let assignedFromDirectCount = 0;
    let reassignedCount = 0;
    let unchangedCount = 0;
    const notFoundIds = [];
    const sampleNames = [];

    for (const cid of uniqueIds) {
      const client = (db.clients || []).find(
        (c) => c.id === cid || (c.clientCode && c.clientCode === cid) || c.mobile === cid
      );
      if (!client) {
        notFoundIds.push(cid);
        continue;
      }
      const resItem = applyClientAstrologerAssignment(db, client, targetAstro, actor, note);
      if (resItem.unchanged) {
        unchangedCount += 1;
      } else {
        updatedCount += 1;
        if (resItem.wasDirect) assignedFromDirectCount += 1;
        else reassignedCount += 1;
        if (sampleNames.length < 5) sampleNames.push(client.name || client.clientCode || client.id);
      }
    }

    const targetLabel = targetAstro
      ? `${targetAstro.name}${targetAstro.referralCode ? ` (${targetAstro.referralCode})` : ''}`
      : 'Direct (No Astrologer)';

    if (updatedCount > 0) {
      logActivity({
        actorId: req.user.id,
        actorName: actor?.name || actor?.username || 'Admin',
        actorRole: req.user.role,
        action: 'BULK_ASSIGN_CLIENTS_ASTROLOGER',
        module: 'admin',
        severity: 'info',
        targetId: targetAstro?.id || 'direct',
        summary: `Bulk mapped ${updatedCount} client(s) (${assignedFromDirectCount} direct assigned, ${reassignedCount} reassigned) → ${targetLabel}${sampleNames.length ? ` [${sampleNames.join(', ')}${updatedCount > sampleNames.length ? ', ...' : ''}]` : ''}${note ? ` • Note: ${String(note).trim()}` : ''}`,
        ip: req.ip,
      }, db);
      writeDb(db);
    }

    return res.json({
      message: updatedCount > 0
        ? `Successfully mapped ${updatedCount} client(s) to ${targetLabel}${unchangedCount > 0 ? ` (${unchangedCount} already assigned)` : ''}.`
        : `All ${unchangedCount} selected client(s) were already mapped to ${targetLabel}.`,
      updatedCount,
      assignedFromDirectCount,
      reassignedCount,
      unchangedCount,
      notFoundIds,
      targetAstrologer: targetAstro
        ? { id: targetAstro.id, name: targetAstro.name, referralCode: targetAstro.referralCode || '' }
        : { id: null, name: 'Direct', referralCode: '' },
    });
  } catch (error) {
    console.error('Bulk assign clients error:', error);
    return res.status(500).json({ error: 'Failed to bulk assign clients.' });
  }
});

// Company Super Admin ONLY: Delete single registered client
app.delete('/api/company/clients/:id', authenticate, (req, res) => {
  const authCtx = requireCompanyAccess(req, res, { superAdminOnly: true });
  if (!authCtx) return;
  const { db } = authCtx;
  const { id } = req.params;
  db.clients = (db.clients || []).filter(c => c.id !== id && c.mobile !== id);
  logActivity({
    actorId: req.user.id,
    actorName: req.user.name || 'Super Admin',
    actorRole: req.user.role,
    action: 'DELETE_CLIENT',
    module: 'admin',
    severity: 'critical',
    targetId: id,
    summary: `Deleted client record (${id})`,
    ip: req.ip,
  }, db);
  writeDb(db);
  res.json({ message: 'Client deleted successfully' });
});

// Company Super Admin ONLY: Purge all demo/junk data across all tables
app.post('/api/company/purge-all-data', authenticate, (req, res) => {
  const authCtx = requireCompanyAccess(req, res, { superAdminOnly: true });
  if (!authCtx) return;
  const { db } = authCtx;
  db.clients = [];
  db.astrologers = [];
  db.vendors = [];
  db.products = [];
  db.consultations = [];
  db.matchmakingRequests = [];
  db.appointments = [];
  db.subscribers = [];
  db.familyMembers = [];
  db.matrimonyProfiles = [];
  db.matrimonyInterests = [];
  db.matrimonyShortlists = [];

  const salt = bcrypt.genSaltSync(8);
  const rootAdmin = {
    id: 'company-jit',
    username: 'jit_admin',
    name: 'Astrojit (JIT)',
    mobile: 'jit_admin',
    email: 'admin@astrojit.com',
    role: 'company',
    adminLevel: 'super_admin',
    isPrimaryRoot: true,
    status: 'active',
    passwordHash: bcrypt.hashSync('Jishnuinfotech@123', salt),
  };
  db.company = { ...rootAdmin };
  db.companyAdmins = [{ ...rootAdmin }];

  writeDb(db);
  res.json({ message: 'All demo and junk records permanently wiped. Only jit_admin retained.' });
});

app.get('/api/company/astrologers', authenticate, (req, res) => {
  const authCtx = requireCompanyAccess(req, res);
  if (!authCtx) return;
  const { db } = authCtx;
  const plans = ensureSubscriptionPlans(db);
  const planNameById = new Map(plans.map((p) => [p.id, p.name]));
  const safeAstros = db.astrologers.map((a) => {
    const { passwordHash, ...data } = a;
    const astroRef = String(a.referralCode || '').trim().toUpperCase();
    const referredCount = db.clients.filter(
      (c) =>
        (astroRef && String(c.astrologerReferralCode || '').trim().toUpperCase() === astroRef) ||
        c.referredByAstrologerId === a.id ||
        c.registeredByAstrologerId === a.id ||
        c.defaultAstrologerId === a.id
    ).length;
    const resolvedPlanName = (a.activePlanId && planNameById.get(a.activePlanId)) || a.subscriptionPlanName || '';
    const activeOv = getAccountActiveOverrides(a);
    return {
      ...data,
      referredClientsCount: referredCount,
      subscriptionPlanName: resolvedPlanName,
      hasCustomLimitOverrides: Boolean(activeOv),
      customLimitOverridesCount: countActiveCustomOverrides(activeOv),
    };
  });
  res.json(safeAstros);
});

// Company Super Admin ONLY: Direct registration of Astrologer (no OTP required) + return shareable credentials
app.post('/api/company/astrologers', authenticate, (req, res) => {
  try {
    const authCtx = requireCompanyAccess(req, res, { superAdminOnly: true });
    if (!authCtx) return;
    const { db } = authCtx;

    const {
      type = 'individual',
      name,
      contactPerson = '',
      mobile,
      password,
      email = '',
      country = 'India',
      state = 'Tamil Nadu',
      city = '',
      address = '',
      specializations = 'Vedic Astrology',
      experience = '5+ Years',
      languages = 'English, Tamil',
      bio = '',
      gstNumber = '',
    } = req.body || {};

    const cleanMobile = clean10DigitMobile(mobile);
    const rawPassword = String(password || '').trim();

    if (!name || !String(name).trim() || !cleanMobile || !rawPassword || !String(address || city).trim()) {
      return res.status(400).json({
        error: 'Name / Firm Name, 10-Digit Mobile Number, Password, and Address/City are required.',
      });
    }
    if (rawPassword.length < 4) {
      return res.status(400).json({ error: 'Password must be at least 4 characters.' });
    }

    const existing = (db.astrologers || []).find(
      (a) => clean10DigitMobile(a.mobile) === cleanMobile || clean10DigitMobile(a.username) === cleanMobile
    );
    if (existing) {
      return res.status(400).json({ error: 'An astrologer with this mobile number is already registered.' });
    }

    const cleanPrefix = String(name).replace(/[^a-zA-Z]/g, '').slice(0, 4).toUpperCase();
    let referralCode = `JIT-${cleanPrefix || 'ASTRO'}-${Math.floor(100 + Math.random() * 900)}`;
    while ((db.astrologers || []).some((a) => a.referralCode === referralCode)) {
      referralCode = `JIT-${cleanPrefix || 'ASTRO'}-${Math.floor(100 + Math.random() * 900)}`;
    }

    const salt = bcrypt.genSaltSync(8);
    const passwordHash = bcrypt.hashSync(rawPassword, salt);

    const newAstrologer = {
      id: 'astro-' + uuidv4().substring(0, 8),
      type: type === 'company' ? 'company' : 'individual',
      name: String(name).trim(),
      contactPerson: type === 'company' ? String(contactPerson || '').trim() : undefined,
      mobile: cleanMobile,
      username: cleanMobile,
      email: String(email || '').trim(),
      passwordHash,
      country: String(country || 'India').trim(),
      state: String(state || 'Tamil Nadu').trim(),
      city: String(city || '').trim(),
      address: String(address || city || '').trim(),
      specializations: Array.isArray(specializations)
        ? specializations
        : String(specializations || 'Vedic Astrology').split(',').map((s) => s.trim()).filter(Boolean),
      experience: String(experience || '5+ Years').trim(),
      languages: String(languages || 'English, Tamil').trim(),
      bio: String(bio || 'Professional Astrological Consultant dedicated to authentic Vedic guidance.').trim(),
      gstNumber: type === 'company' ? String(gstNumber || '').trim() : undefined,
      referralCode,
      verified: true,
      rating: 5.0,
      consultationsCount: 0,
      isOnline: true,
      ratePerMinute: 25,
      availableSlots: [],
      slotsByDate: {},
      registeredBySuperAdmin: true,
      createdAt: new Date().toISOString(),
    };

    db.astrologers = db.astrologers || [];
    db.astrologers.push(newAstrologer);

    logActivity({
      actorId: req.user.id,
      actorName: req.user.name || 'Super Admin',
      actorRole: req.user.role,
      action: 'CREATE_ASTROLOGER',
      module: 'admin',
      severity: 'info',
      targetId: newAstrologer.id,
      summary: `Super Admin registered astrologer ${newAstrologer.name} (${cleanMobile}, ${referralCode})`,
      ip: req.ip,
    }, db);

    writeDb(db);

    const { passwordHash: _, ...safeAstro } = newAstrologer;
    return res.status(201).json({
      message: 'Astrologer registered successfully',
      astrologer: { ...safeAstro, referredClientsCount: 0 },
      credentials: {
        role: 'astrologer',
        type: newAstrologer.type,
        name: newAstrologer.name,
        referralCode: newAstrologer.referralCode,
        username: cleanMobile,
        mobile: cleanMobile,
        password: rawPassword,
        loginUrl: 'https://astrojit.co.in/',
      },
    });
  } catch (error) {
    console.error('Super Admin create astrologer error:', error);
    return res.status(500).json({ error: 'Failed to register astrologer' });
  }
});

app.delete('/api/company/astrologers/:id', authenticate, (req, res) => {
  const authCtx = requireCompanyAccess(req, res, { superAdminOnly: true });
  if (!authCtx) return;
  const { db } = authCtx;
  const { id } = req.params;
  const target = (db.astrologers || []).find((a) => a.id === id);
  if (!target) {
    return res.status(404).json({ error: 'Astrologer not found' });
  }
  db.astrologers = (db.astrologers || []).filter((a) => a.id !== id);
  logActivity({
    actorId: req.user.id,
    actorName: req.user.name || 'Super Admin',
    actorRole: req.user.role,
    action: 'DELETE_ASTROLOGER',
    module: 'admin',
    severity: 'critical',
    targetId: id,
    summary: `Deleted astrologer record: ${target.name || id} (${target.mobile || 'no mobile'})`,
    ip: req.ip,
  }, db);
  writeDb(db);
  res.json({ message: 'Astrologer deleted successfully' });
});

app.get('/api/company/vendors', authenticate, (req, res) => {
  const authCtx = requireCompanyAccess(req, res);
  if (!authCtx) return;
  const { db } = authCtx;
  res.json(db.vendors.map((v) => {
    const { passwordHash, ...data } = v;
    const prodCount = db.products.filter((p) => p.vendorId === v.id).length;
    return { ...data, status: v.status || 'active', productsCount: prodCount };
  }));
});

app.put('/api/company/vendors/:id/status', authenticate, (req, res) => {
  const authCtx = requireCompanyAccess(req, res, { superAdminOnly: true });
  if (!authCtx) return;
  const { db } = authCtx;
  const { id } = req.params;
  const nextStatus = req.body?.status === 'inactive' ? 'inactive' : 'active';
  const idx = (db.vendors || []).findIndex((v) => v.id === id);
  if (idx === -1) {
    return res.status(404).json({ error: 'Vendor not found' });
  }
  db.vendors[idx].status = nextStatus;
  db.vendors[idx].updatedAt = new Date().toISOString();
  logActivity({
    actorId: req.user.id,
    actorName: req.user.name || 'Super Admin',
    actorRole: req.user.role,
    action: 'UPDATE_VENDOR_STATUS',
    module: 'admin',
    severity: 'warning',
    targetId: id,
    summary: `Marked vendor ${db.vendors[idx].shopName || id} as ${nextStatus}`,
    ip: req.ip,
  }, db);
  writeDb(db);
  const { passwordHash, ...safeVendor } = db.vendors[idx];
  res.json({ message: `Vendor marked as ${nextStatus}`, vendor: safeVendor });
});

app.delete('/api/company/vendors/:id', authenticate, (req, res) => {
  const authCtx = requireCompanyAccess(req, res, { superAdminOnly: true });
  if (!authCtx) return;
  const { db } = authCtx;
  const { id } = req.params;
  const target = (db.vendors || []).find((v) => v.id === id);
  if (!target) {
    return res.status(404).json({ error: 'Vendor not found' });
  }
  db.vendors = (db.vendors || []).filter((v) => v.id !== id);
  db.products = (db.products || []).filter((p) => p.vendorId !== id);
  logActivity({
    actorId: req.user.id,
    actorName: req.user.name || 'Super Admin',
    actorRole: req.user.role,
    action: 'DELETE_VENDOR',
    module: 'admin',
    severity: 'critical',
    targetId: id,
    summary: `Deleted vendor record: ${target.shopName || id} (${target.mobile || 'no mobile'})`,
    ip: req.ip,
  }, db);
  writeDb(db);
  res.json({ message: 'Vendor deleted successfully' });
});

app.get('/api/company/products', authenticate, (req, res) => {
  const authCtx = requireCompanyAccess(req, res);
  if (!authCtx) return;
  const { db } = authCtx;
  res.json(db.products);
});

// #2: Revenue, Payments & Payout Ledger (Paid Subscription Plans Only)
app.get('/api/company/revenue-payouts', authenticate, (req, res) => {
  const authCtx = requireCompanyAccess(req, res);
  if (!authCtx) return;
  const { db } = authCtx;
  const payments = Array.isArray(db.payments) ? db.payments : [];
  const payouts = Array.isArray(db.payouts) ? db.payouts : [];

  // Strictly include ONLY subscription plans bought by paying an amount > 0
  const paidSubscriptions = payments
    .filter(
      (p) =>
        p.purpose === 'subscription' &&
        String(p.status || '').toLowerCase() === 'paid' &&
        Number(p.amountInr) > 0
    )
    .sort((a, b) => new Date(b.updatedAt || b.createdAt) - new Date(a.updatedAt || a.createdAt));

  const astrologerPaid = paidSubscriptions.filter((p) => p.userRole === 'astrologer');
  const clientPaid = paidSubscriptions.filter((p) => p.userRole !== 'astrologer');

  const totalSubscriptionRevenue = paidSubscriptions.reduce((sum, p) => sum + Number(p.amountInr || 0), 0);
  const astrologerSubscriptionRevenue = astrologerPaid.reduce((sum, p) => sum + Number(p.amountInr || 0), 0);
  const clientSubscriptionRevenue = clientPaid.reduce((sum, p) => sum + Number(p.amountInr || 0), 0);
  const totalSettledPayouts = payouts.reduce((sum, p) => sum + (Number(p.amount) || 0), 0);

  res.json({
    summary: {
      totalGrossRevenue: totalSubscriptionRevenue,
      totalSubscriptionRevenue,
      totalPaidSubscriptions: paidSubscriptions.length,
      astrologerSubscriptionRevenue,
      astrologerPaidCount: astrologerPaid.length,
      clientSubscriptionRevenue,
      clientPaidCount: clientPaid.length,
      totalSettledPayouts
    },
    paidSubscriptions: paidSubscriptions.map((p) => ({
      id: p.id,
      orderId: p.orderId,
      transactionId: p.transactionId || '',
      userId: p.userId,
      userName: p.userName || 'Subscriber',
      userMobile: p.userMobile || '',
      userRole: p.userRole || 'client',
      planId: p.referenceId || '',
      planName: p.planName || 'Subscription Plan',
      billingCycle: p.billingCycle || '',
      couponCode: p.couponCode || '',
      amountInr: Number(p.amountInr || 0),
      paymentMethod: p.paymentMethod || '',
      paidAt: p.updatedAt || p.createdAt
    })),
    payouts: [...payouts].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
  });
});

app.post('/api/company/payouts', authenticate, (req, res) => {
  const authCtx = requireCompanyAccess(req, res, { superAdminOnly: true });
  if (!authCtx) return;
  const { db } = authCtx;
  const { recipientType = 'astrologer', recipientName, amount, referenceId = '', notes = '' } = req.body || {};
  const numAmt = Number(amount);
  if (!recipientName || !Number.isFinite(numAmt) || numAmt <= 0) {
    return res.status(400).json({ error: 'Recipient name and positive amount are required.' });
  }
  if (!Array.isArray(db.payouts)) db.payouts = [];
  const entry = {
    id: 'pay-' + uuidv4().substring(0, 8),
    recipientType,
    recipientName: String(recipientName).trim(),
    amount: numAmt,
    referenceId: String(referenceId).trim(),
    notes: String(notes).trim(),
    status: 'settled',
    recordedBy: req.user.name || req.user.email,
    createdAt: new Date().toISOString()
  };
  db.payouts.push(entry);
  writeDb(db);
  return res.status(201).json({ payout: entry });
});

// #3: Platform-Wide Appointments & Consultation Monitor
app.get('/api/company/appointments', authenticate, (req, res) => {
  const authCtx = requireCompanyAccess(req, res);
  if (!authCtx) return;
  const { db } = authCtx;
  const list = [...(db.appointments || [])].sort((a, b) => new Date(b.date || b.createdAt) - new Date(a.date || a.createdAt));
  res.json(list);
});

app.put('/api/company/appointments/:id', authenticate, (req, res) => {
  const authCtx = requireCompanyAccess(req, res);
  if (!authCtx) return;
  const { db } = authCtx;
  const idx = (db.appointments || []).findIndex((a) => a.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: 'Appointment not found.' });
  const { status, astrologerId, astrologerName } = req.body || {};
  if (status) db.appointments[idx].status = status;
  if (astrologerId) db.appointments[idx].astrologerId = astrologerId;
  if (astrologerName) db.appointments[idx].astrologerName = astrologerName;
  db.appointments[idx].updatedAt = new Date().toISOString();
  writeDb(db);
  res.json({ appointment: db.appointments[idx] });
});

// #4: Marketplace Order & Refund Management
app.get('/api/company/orders', authenticate, (req, res) => {
  const authCtx = requireCompanyAccess(req, res);
  if (!authCtx) return;
  const { db } = authCtx;
  const list = [...(db.orders || [])].sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));
  res.json(list);
});

app.put('/api/company/orders/:id', authenticate, (req, res) => {
  const authCtx = requireCompanyAccess(req, res);
  if (!authCtx) return;
  const { db } = authCtx;
  const idx = (db.orders || []).findIndex((o) => o.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: 'Order not found.' });
  const { status, refundNote } = req.body || {};
  if (status) db.orders[idx].status = status;
  if (refundNote !== undefined) db.orders[idx].refundNote = String(refundNote).trim();
  db.orders[idx].updatedAt = new Date().toISOString();
  writeDb(db);
  res.json({ order: db.orders[idx] });
});

// #5: Broadcast Notifications & Festival Alerts
app.get('/api/company/announcements', authenticate, (req, res) => {
  const authCtx = requireCompanyAccess(req, res);
  if (!authCtx) return;
  const { db } = authCtx;
  const list = [...(db.announcements || [])].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  res.json(list);
});

app.post('/api/company/announcements', authenticate, (req, res) => {
  const authCtx = requireCompanyAccess(req, res);
  if (!authCtx) return;
  const { db } = authCtx;
  const { title, message, audience = 'all', priority = 'normal' } = req.body || {};
  if (!title || !message) return res.status(400).json({ error: 'Title and message are required.' });
  if (!Array.isArray(db.announcements)) db.announcements = [];
  const item = {
    id: 'ann-' + uuidv4().substring(0, 8),
    title: String(title).trim(),
    message: String(message).trim(),
    audience,
    priority,
    createdBy: req.user.name || req.user.email,
    createdAt: new Date().toISOString()
  };
  db.announcements.push(item);
  writeDb(db);
  res.status(201).json({ announcement: item });
});

app.delete('/api/company/announcements/:id', authenticate, (req, res) => {
  const authCtx = requireCompanyAccess(req, res);
  if (!authCtx) return;
  const { db } = authCtx;
  db.announcements = (db.announcements || []).filter((a) => a.id !== req.params.id);
  writeDb(db);
  res.json({ ok: true });
});

// #5B: Festival Greetings Manager & Public Active Greeting Endpoint
function ensureFestivalGreetingsConfig(db) {
  if (!db.festivalGreetingsConfig || typeof db.festivalGreetingsConfig !== 'object') {
    db.festivalGreetingsConfig = {
      autoCalendarEnabled: true,
      disabledAutoIds: [],
      customGreetings: []
    };
  }
  if (typeof db.festivalGreetingsConfig.autoCalendarEnabled !== 'boolean') {
    db.festivalGreetingsConfig.autoCalendarEnabled = true;
  }
  if (!Array.isArray(db.festivalGreetingsConfig.disabledAutoIds)) {
    db.festivalGreetingsConfig.disabledAutoIds = [];
  }
  if (!Array.isArray(db.festivalGreetingsConfig.customGreetings)) {
    db.festivalGreetingsConfig.customGreetings = [];
  }
  return db.festivalGreetingsConfig;
}

function getTodayIstDateStr() {
  const now = new Date();
  const ist = new Date(now.getTime() + 5.5 * 60 * 60 * 1000);
  return ist.toISOString().slice(0, 10);
}

app.get('/api/festival-greetings/active', (req, res) => {
  try {
    const db = readDb();
    const cfg = ensureFestivalGreetingsConfig(db);
    const audience = String(req.query.audience || 'all').toLowerCase();
    const today = String(req.query.date || getTodayIstDateStr()).slice(0, 10);

    const activeCustom = (cfg.customGreetings || []).filter((g) => {
      if (g.active === false) return false;
      const gAud = String(g.audience || 'all').toLowerCase();
      const audMatch = gAud === 'all' || audience === 'all' || gAud === audience;
      if (!audMatch) return false;
      const start = String(g.startDate || '').slice(0, 10);
      const end = String(g.endDate || start || '').slice(0, 10);
      if (!start) return true;
      return today >= start && today <= (end || start);
    });

    res.json({
      today,
      autoCalendarEnabled: cfg.autoCalendarEnabled,
      disabledAutoIds: cfg.disabledAutoIds,
      customGreetings: activeCustom
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/company/festival-greetings', authenticate, (req, res) => {
  const authCtx = requireCompanyAccess(req, res);
  if (!authCtx) return;
  const { db } = authCtx;
  const cfg = ensureFestivalGreetingsConfig(db);
  res.json({
    today: getTodayIstDateStr(),
    autoCalendarEnabled: cfg.autoCalendarEnabled,
    disabledAutoIds: cfg.disabledAutoIds,
    customGreetings: [...cfg.customGreetings].sort((a, b) => String(b.startDate || b.createdAt || '').localeCompare(String(a.startDate || a.createdAt || '')))
  });
});

app.put('/api/company/festival-greetings/settings', authenticate, (req, res) => {
  const authCtx = requireCompanyAccess(req, res);
  if (!authCtx) return;
  const { db } = authCtx;
  const cfg = ensureFestivalGreetingsConfig(db);
  if (typeof req.body?.autoCalendarEnabled === 'boolean') {
    cfg.autoCalendarEnabled = req.body.autoCalendarEnabled;
  }
  if (Array.isArray(req.body?.disabledAutoIds)) {
    cfg.disabledAutoIds = req.body.disabledAutoIds.map((x) => String(x));
  }
  writeDb(db);
  res.json({
    autoCalendarEnabled: cfg.autoCalendarEnabled,
    disabledAutoIds: cfg.disabledAutoIds
  });
});

app.post('/api/company/festival-greetings', authenticate, (req, res) => {
  const authCtx = requireCompanyAccess(req, res);
  if (!authCtx) return;
  const { db } = authCtx;
  const cfg = ensureFestivalGreetingsConfig(db);
  const {
    title,
    message,
    titleTa = '',
    messageTa = '',
    emoji = '🪔',
    theme = 'gold',
    imageUrl = '',
    displayMode = 'banner',
    audience = 'all',
    startDate = getTodayIstDateStr(),
    endDate = '',
    active = true
  } = req.body || {};

  if (!title || !message) {
    return res.status(400).json({ error: 'Festival title and greeting message are required.' });
  }
  if (imageUrl && String(imageUrl).length > 3 * 1024 * 1024) {
    return res.status(400).json({ error: 'Poster image is too large (max ~2MB).' });
  }

  const item = {
    id: 'fest-' + uuidv4().substring(0, 8),
    title: String(title).trim(),
    message: String(message).trim(),
    titleTa: String(titleTa || '').trim(),
    messageTa: String(messageTa || '').trim(),
    emoji: String(emoji || '🪔').trim(),
    theme: String(theme || 'gold'),
    imageUrl: String(imageUrl || '').trim(),
    displayMode: displayMode === 'popup' ? 'popup' : 'banner',
    audience: ['all', 'login', 'client', 'astrologer'].includes(audience) ? audience : 'all',
    startDate: String(startDate || getTodayIstDateStr()).slice(0, 10),
    endDate: String(endDate || startDate || getTodayIstDateStr()).slice(0, 10),
    active: active !== false,
    createdBy: req.user.name || req.user.email || 'Admin',
    createdAt: new Date().toISOString()
  };

  cfg.customGreetings.push(item);
  writeDb(db);
  res.status(201).json({ greeting: item });
});

app.put('/api/company/festival-greetings/:id', authenticate, (req, res) => {
  const authCtx = requireCompanyAccess(req, res);
  if (!authCtx) return;
  const { db } = authCtx;
  const cfg = ensureFestivalGreetingsConfig(db);
  const idx = cfg.customGreetings.findIndex((g) => g.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: 'Festival greeting not found.' });

  const existing = cfg.customGreetings[idx];
  const body = req.body || {};
  if (body.imageUrl && String(body.imageUrl).length > 3 * 1024 * 1024) {
    return res.status(400).json({ error: 'Poster image is too large (max ~2MB).' });
  }

  cfg.customGreetings[idx] = {
    ...existing,
    ...(body.title !== undefined ? { title: String(body.title).trim() } : {}),
    ...(body.message !== undefined ? { message: String(body.message).trim() } : {}),
    ...(body.titleTa !== undefined ? { titleTa: String(body.titleTa).trim() } : {}),
    ...(body.messageTa !== undefined ? { messageTa: String(body.messageTa).trim() } : {}),
    ...(body.emoji !== undefined ? { emoji: String(body.emoji).trim() || '🪔' } : {}),
    ...(body.theme !== undefined ? { theme: String(body.theme) } : {}),
    ...(body.imageUrl !== undefined ? { imageUrl: String(body.imageUrl).trim() } : {}),
    ...(body.displayMode !== undefined ? { displayMode: body.displayMode === 'popup' ? 'popup' : 'banner' } : {}),
    ...(body.audience !== undefined ? { audience: ['all', 'login', 'client', 'astrologer'].includes(body.audience) ? body.audience : 'all' } : {}),
    ...(body.startDate !== undefined ? { startDate: String(body.startDate).slice(0, 10) } : {}),
    ...(body.endDate !== undefined ? { endDate: String(body.endDate).slice(0, 10) } : {}),
    ...(typeof body.active === 'boolean' ? { active: body.active } : {}),
    updatedAt: new Date().toISOString()
  };

  writeDb(db);
  res.json({ greeting: cfg.customGreetings[idx] });
});

app.delete('/api/company/festival-greetings/:id', authenticate, (req, res) => {
  const authCtx = requireCompanyAccess(req, res);
  if (!authCtx) return;
  const { db } = authCtx;
  const cfg = ensureFestivalGreetingsConfig(db);
  cfg.customGreetings = cfg.customGreetings.filter((g) => g.id !== req.params.id);
  writeDb(db);
  res.json({ ok: true });
});

// #6: Full Platform Backup JSON Export (Super Admin Only)
app.get('/api/company/backup', authenticate, (req, res) => {
  const authCtx = requireCompanyAccess(req, res, { superAdminOnly: true });
  if (!authCtx) return;
  const { db } = authCtx;
  const safeClients = (db.clients || []).map(({ passwordHash, ...c }) => c);
  const safeAstros = (db.astrologers || []).map(({ passwordHash, ...a }) => a);
  const safeVendors = (db.vendors || []).map(({ passwordHash, ...v }) => v);
  res.json({
    exportedAt: new Date().toISOString(),
    clients: safeClients,
    astrologers: safeAstros,
    vendors: safeVendors,
    products: db.products || [],
    orders: db.orders || [],
    appointments: db.appointments || [],
    payouts: db.payouts || [],
    announcements: db.announcements || [],
    matrimonyProfiles: db.matrimonyProfiles || []
  });
});

// Shared photo normalizer across all Matrimony endpoints so primaryPhotoUrl, photoUrl, and primaryPhoto always stay in sync
function isValidMatrimonyPhotoStr(val) {
  if (typeof val !== 'string') return false;
  return /^(data:image\/|https?:\/\/|\/)/i.test(val.trim());
}

function resolveCanonicalMatrimonyPhoto(obj = {}) {
  const candidates = [
    obj.primaryPhotoUrl,
    obj.photoUrl,
    obj.primaryPhoto,
    ...(Array.isArray(obj.photoGallery) ? obj.photoGallery : []),
  ];
  const hit = candidates.find(isValidMatrimonyPhotoStr);
  return hit ? hit.trim() : '';
}

function normalizeMatrimonyPhotoFields(profile) {
  if (!profile || typeof profile !== 'object') return profile;
  const canonical = resolveCanonicalMatrimonyPhoto(profile);
  return {
    ...profile,
    primaryPhotoUrl: canonical,
    photoUrl: canonical,
    primaryPhoto: canonical,
  };
}

// Company Admin & Super Admin: Matrimony Profiles Management
app.get('/api/company/matrimony', authenticate, (req, res) => {
  const authCtx = requireCompanyAccess(req, res);
  if (!authCtx) return;
  const { db } = authCtx;
  res.json((db.matrimonyProfiles || []).map(normalizeMatrimonyPhotoFields));
});

// Company Admin & Super Admin: Toggle Matrimony Profile Verification (Blue Tick)
app.put('/api/company/matrimony/:id/verify', authenticate, (req, res) => {
  const authCtx = requireCompanyAccess(req, res);
  if (!authCtx) return;
  const { db } = authCtx;
  const { id } = req.params;
  const { isVerified } = req.body;
  const profile = (db.matrimonyProfiles || []).find((p) => p.id === id);
  if (!profile) return res.status(404).json({ error: 'Matrimony profile not found' });

  profile.isVerified = isVerified !== undefined ? isVerified : true;
  if (!profile.account) profile.account = {};
  profile.account.isVerified = profile.isVerified;
  profile.updatedAt = new Date().toISOString();

  writeDb(db);
  res.json({ message: 'Profile verification status updated successfully', profile });
});

// Company Super Admin ONLY: Remove Matrimony Profile
app.delete('/api/company/matrimony/:id', authenticate, (req, res) => {
  const authCtx = requireCompanyAccess(req, res, { superAdminOnly: true });
  if (!authCtx) return;
  const { db } = authCtx;
  const { id } = req.params;
  const initialLen = (db.matrimonyProfiles || []).length;
  db.matrimonyProfiles = (db.matrimonyProfiles || []).filter((p) => p.id !== id);
  if (db.matrimonyProfiles.length === initialLen) {
    return res.status(404).json({ error: 'Matrimony profile not found' });
  }
  writeDb(db);
  res.json({ message: 'Matrimony profile removed successfully' });
});

// Company Branding / Astrojit Print Details (readable by all authenticated users, editable by Company Admin)
const DEFAULT_COMPANY_BRANDING = {
  companyName: 'AstroJit',
  tagline: 'Authentic Vedic Astrology, Matchmaking & Panchangam Platform',
  poweredBy: 'Jishnu Infotech Private Limited',
  website: 'https://astrojit.co.in',
  email: 'support@astrojit.co.in',
  phone: '+91 95668 23219',
  address: 'Tamil Nadu, India',
  methodology: 'Thirukanitha Ephemeris (Lahiri Ayanamsa)',
  footerNote: 'Computer-generated Vedic Horoscope Dossier powered by AstroJit'
};

app.get('/api/company/branding', (req, res) => {
  const db = readDb();
  const stored = (db.company && db.company.branding) ? db.company.branding : {};
  res.json({ branding: { ...DEFAULT_COMPANY_BRANDING, ...stored } });
});

app.put('/api/company/branding', authenticate, (req, res) => {
  const authCtx = requireCompanyAccess(req, res);
  if (!authCtx) return;
  const { db } = authCtx;
  if (!db.company) db.company = {};
  const prev = db.company.branding || {};
  const allowed = ['companyName', 'tagline', 'poweredBy', 'website', 'email', 'phone', 'address', 'methodology', 'footerNote'];
  const updated = { ...DEFAULT_COMPANY_BRANDING, ...prev };
  allowed.forEach((k) => {
    if (req.body[k] !== undefined) updated[k] = String(req.body[k]).trim();
  });
  updated.updatedAt = new Date().toISOString();
  db.company.branding = updated;
  writeDb(db);
  res.json({ message: 'Astrojit company details updated successfully', branding: updated });
});

// --------------------------------------------------------------------------
// 9. VEDIC MATRIMONY SYSTEM
// --------------------------------------------------------------------------

// Exact IST Age & Marital Status Eligibility Helpers (no Math.max(18) clamping!)
// Rules: Female eligible 18 <= age <= 60; Male eligible 21 <= age <= 60; > 60 ineligible for both.
function calculateExactAgeServer(dobString) {
  if (!dobString) return null;
  const raw = String(dobString).trim();
  let y = 0;
  let m = 0;
  let d = 0;
  const iso = raw.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
  const dmy = raw.match(/^(\d{1,2})[-/](\d{1,2})[-/](\d{4})$/);
  if (iso) {
    y = parseInt(iso[1], 10);
    m = parseInt(iso[2], 10);
    d = parseInt(iso[3], 10);
  } else if (dmy) {
    d = parseInt(dmy[1], 10);
    m = parseInt(dmy[2], 10);
    y = parseInt(dmy[3], 10);
  } else {
    const parsed = new Date(raw);
    if (Number.isNaN(parsed.getTime())) return null;
    y = parsed.getFullYear();
    m = parsed.getMonth() + 1;
    d = parsed.getDate();
  }
  if (!y || !m || !d || m < 1 || m > 12 || d < 1 || d > 31) return null;
  const istNow = new Date(Date.now() + 5.5 * 60 * 60 * 1000);
  let age = istNow.getUTCFullYear() - y;
  const todayM = istNow.getUTCMonth() + 1;
  const todayD = istNow.getUTCDate();
  if (todayM < m || (todayM === m && todayD < d)) {
    age -= 1;
  }
  if (age < 0 || age > 130) return null;
  return age;
}

function isFemaleGenderServer(gender) {
  const g = String(gender || '').trim().toLowerCase();
  return g === 'female' || g === 'f' || g === 'bride' || g === 'woman' || g === 'girl';
}

function normalizeClientMaritalStatus(raw) {
  const s = String(raw || '').trim().toLowerCase();
  if (!s) return '';
  if (s === 'unmarried' || s === 'never married' || s === 'single') return 'unmarried';
  if (s === 'married') return 'married';
  return '';
}

function isMaritalStatusAgeEligibleServer(dobString, gender = 'male') {
  const age = calculateExactAgeServer(dobString);
  if (age === null || age > 60) return false;
  const minAge = isFemaleGenderServer(gender) ? 18 : 21;
  return age >= minAge;
}

function sanitizeClientMaritalStatus(raw, dobString, gender = 'male') {
  if (!isMaritalStatusAgeEligibleServer(dobString, gender)) return '';
  return normalizeClientMaritalStatus(raw);
}

function isUnmarriedMatrimonyEligibleClient(client) {
  if (!client) return false;
  if (normalizeClientMaritalStatus(client.maritalStatus) !== 'unmarried') return false;
  return isMaritalStatusAgeEligibleServer(client.dob, client.gender || client.profileType || 'male');
}

function formatMatrimonyAutofillClientPayload(c) {
  const exactAge = calculateExactAgeServer(c.dob);
  const rawPlace = c.dobPlace || c.city || '';
  const cityStr = c.city || (rawPlace ? String(rawPlace).split(',')[0].trim() : '');
  const isFemale = isFemaleGenderServer(c.gender || c.profileType);
  return {
    id: c.id,
    clientCode: c.clientCode || '',
    name: c.name || '',
    mobile: c.mobile || '',
    email: c.email || '',
    gender: isFemale ? 'Bride' : 'Groom',
    rawGender: isFemale ? 'female' : 'male',
    dob: c.dob || '',
    age: exactAge !== null ? exactAge : (c.age || ''),
    dobTime: c.dobTime || c.dobTime12 || '',
    dobTime12: c.dobTime12 || c.dobTime || '',
    dobPlace: rawPlace,
    city: cityStr,
    state: c.state || '',
    country: c.country || 'India',
    nativePlace: c.nativePlace || cityStr || rawPlace,
    currentResidence: c.currentResidence || cityStr || rawPlace,
    lat: c.lat ?? c.latitude ?? '',
    lon: c.lon ?? c.longitude ?? '',
    utcOffset: c.utcOffset || '',
    fatherName: c.fatherName || '',
    motherName: c.motherName || '',
    caste: c.caste || '',
    subCaste: c.subCaste || '',
    gotra: c.gotra || '',
    kulam: c.kulam || '',
    religion: c.religion || 'Hindu',
    motherTongue: c.motherTongue || '',
    maritalStatus: 'Never Married',
    rawMaritalStatus: normalizeClientMaritalStatus(c.maritalStatus),
    highestEducation: c.highestEducation || c.education || '',
    occupation: c.occupation || '',
    annualIncome: c.annualIncome || '',
    horoscope: c.horoscope || c.astrologicalSnapshot || null,
  };
}

// Helper for Matrimony Age Calculation
function calculateMatrimonyAge(dobString) {
  const exact = calculateExactAgeServer(dobString);
  if (exact === null) return null;
  return Math.max(18, exact);
}

// Helper for Matrimony Completeness Score
function calculateMatrimonyCompleteness(profile) {
  const fields = [
    'profileCreatedBy', 'profileType', 'name', 'gender', 'dob', 'height', 'maritalStatus', 'motherTongue', 'aboutMe',
    'religion', 'caste', 'eatingHabits', 'drinkingHabits', 'smokingHabits',
    'starNakshatra', 'rasiMoonSign', 'lagnamAscendant', 'birthTime', 'birthPlace',
    'highestEducation', 'degree', 'occupation', 'companyName', 'annualIncome', 'workLocationCity',
    'fatherName', 'motherName', 'familyType', 'familyStatus', 'nativePlace',
    'country', 'city', 'primaryPhotoUrl',
    'partnerAgeMin', 'partnerMaritalStatus', 'partnerReligion', 'partnerEducation',
    'mobile', 'email', 'contactPerson'
  ];
  let filled = 0;
  for (const f of fields) {
    if (profile[f] && String(profile[f]).trim() !== '') filled++;
  }
  return Math.min(100, Math.round((filled / fields.length) * 100));
}

// Optional JWT decoder for public-or-authenticated read routes (e.g., masked vs unlocked contacts)
function tryDecodeBearerUser(req) {
  const authHeader = req.headers?.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) return null;
  try {
    return jwt.verify(authHeader.split(' ')[1], JWT_SECRET);
  } catch {
    return null;
  }
}

function isMatrimonyProfileOwner(profile, user) {
  if (!profile || !user) return false;
  if (user.role === 'company') return true;
  if (user.id && (
    profile.clientId === user.id ||
    profile.userId === user.id ||
    profile.account?.createdById === user.id
  )) {
    return true;
  }
  const userMob = String(user.mobile || '').replace(/\D/g, '').slice(-10);
  if (!userMob) return false;
  const candidateMobs = [
    profile.mobile,
    profile.loginMobile,
    profile.createdByMobile,
    profile.contact?.mobile,
  ].map((m) => String(m || '').replace(/\D/g, '').slice(-10)).filter(Boolean);
  return candidateMobs.includes(userMob);
}

function normalizeMatrimonyProfileVisibility(raw) {
  const s = String(raw || '').trim().toLowerCase();
  if (s === 'private' || s === 'request only' || s === 'request_only' || s === 'hidden') return 'Private';
  if (s === 'members only' || s === 'members_only') return 'Members Only';
  return 'Public';
}

function normalizeMatrimonyContactPrivacy(raw) {
  const s = String(raw || '').trim().toLowerCase();
  if (s === 'public') return 'public';
  if (s === 'private' || s === 'request_only' || s === 'request only' || s === 'accepted_or_unlocked' || s === 'acceptedonly' || s === 'accepted_only' || s === 'on request') {
    return 'private';
  }
  return '';
}

function normalizeMatrimonyPhotoPrivacy(raw) {
  const s = String(raw || '').trim().toLowerCase();
  if (s === 'private' || s.includes('blur') || s.includes('accepted') || s === 'request_only' || s === 'request only') {
    return 'private';
  }
  return 'public';
}

function resolveProfileVisibility(profile) {
  if (!profile) return 'Public';
  return normalizeMatrimonyProfileVisibility(
    profile.profileVisibility || profile.account?.profileVisibility || 'Public'
  );
}

function resolveContactPrivacy(profile) {
  if (!profile) return 'private';
  const explicit =
    normalizeMatrimonyContactPrivacy(profile.contactPrivacy) ||
    normalizeMatrimonyContactPrivacy(profile.contactVisibility) ||
    normalizeMatrimonyContactPrivacy(profile.contact?.visibility);
  if (explicit) return explicit;
  // Default follows profile visibility when no explicit contact setting is present
  return resolveProfileVisibility(profile) === 'Private' ? 'private' : 'public';
}

function resolvePhotoPrivacy(profile) {
  if (!profile) return 'public';
  return normalizeMatrimonyPhotoPrivacy(profile.photoPrivacy || 'public');
}

function applyCanonicalMatrimonyPrivacy(profile, patch = {}) {
  if (!profile) return profile;
  const nextProfileVis = normalizeMatrimonyProfileVisibility(
    patch.profileVisibility ??
    patch.account?.profileVisibility ??
    profile.profileVisibility ??
    profile.account?.profileVisibility ??
    'Public'
  );

  let nextContactPrivacy =
    normalizeMatrimonyContactPrivacy(patch.contactPrivacy) ||
    normalizeMatrimonyContactPrivacy(patch.contactVisibility) ||
    normalizeMatrimonyContactPrivacy(patch.contact?.visibility) ||
    resolveContactPrivacy(profile);

  // When switching profile to Private without explicitly requesting Public contact, keep contact private too
  if (
    nextProfileVis === 'Private' &&
    patch.profileVisibility !== undefined &&
    patch.contactPrivacy === undefined &&
    patch.contactVisibility === undefined &&
    patch.contact?.visibility === undefined
  ) {
    nextContactPrivacy = 'private';
  }

  const nextPhotoPrivacy = normalizeMatrimonyPhotoPrivacy(
    patch.photoPrivacy !== undefined ? patch.photoPrivacy : (profile.photoPrivacy || 'public')
  );
  const nextContactVisLabel = nextContactPrivacy === 'public' ? 'Public' : 'Private';

  profile.profileVisibility = nextProfileVis;
  profile.contactPrivacy = nextContactPrivacy;
  profile.contactVisibility = nextContactVisLabel;
  profile.photoPrivacy = nextPhotoPrivacy;
  profile.account = {
    ...(profile.account || {}),
    profileVisibility: nextProfileVis,
  };
  profile.contact = {
    ...(profile.contact || {}),
    mobile: profile.contact?.mobile || profile.mobile || '',
    whatsapp: profile.contact?.whatsapp || profile.whatsappNumber || profile.mobile || '',
    email: profile.contact?.email || profile.email || '',
    visibility: nextContactVisLabel,
  };
  return profile;
}

function hasViewerMatrimonyInterest(profile, db, viewerUser, { acceptedOnly = false, activeOnly = false } = {}) {
  if (!profile || !viewerUser?.id) return false;
  const pIds = new Set([profile.id, profile.matrimonyId].filter(Boolean));
  const viewerProfileIds = new Set(
    (db.matrimonyProfiles || [])
      .filter((p) => isMatrimonyProfileOwner(p, viewerUser))
      .flatMap((p) => [p.id, p.matrimonyId])
      .filter(Boolean)
  );
  return (db.matrimonyInterests || []).some((i) => {
    const st = String(i.status || 'pending').toLowerCase();
    if (acceptedOnly && st !== 'accepted') return false;
    if (activeOnly && ['rejected', 'declined', 'withdrawn', 'cancelled'].includes(st)) return false;
    if (!acceptedOnly && !activeOnly && (st === 'withdrawn' || st === 'cancelled')) return false;
    const touchesTarget = pIds.has(i.fromProfileId) || pIds.has(i.toProfileId);
    if (!touchesTarget) return false;
    return viewerProfileIds.has(i.fromProfileId) || viewerProfileIds.has(i.toProfileId) || i.fromUserId === viewerUser.id;
  });
}

function hasViewerMatrimonyUnlock(profile, db, viewerUser) {
  if (!profile || !viewerUser?.id) return false;
  const pIds = new Set([profile.id, profile.matrimonyId].filter(Boolean));
  return (db.matrimonyUnlocks || []).some(
    (u) => u.viewerId === viewerUser.id && (pIds.has(u.profileId) || pIds.has(u.internalProfileId))
  );
}

function canViewerSeeMatrimonyProfile(profile, db, viewerUser, { forBrowse = false } = {}) {
  if (!profile) return false;
  if (viewerUser && isMatrimonyProfileOwner(profile, viewerUser)) return true;

  const status = String(profile.status || profile.accountStatus || 'active').toLowerCase();
  if (status === 'paused' || status === 'inactive' || status === 'married') {
    if (forBrowse) return false;
    return hasViewerMatrimonyInterest(profile, db, viewerUser, { acceptedOnly: false });
  }

  const profileVis = resolveProfileVisibility(profile);
  if (profileVis === 'Private') {
    if (forBrowse) {
      // Private profiles are hidden from public browse unless actively connected via pending/accepted interest or unlock
      return hasViewerMatrimonyInterest(profile, db, viewerUser, { activeOnly: true }) || hasViewerMatrimonyUnlock(profile, db, viewerUser);
    }
    return hasViewerMatrimonyInterest(profile, db, viewerUser, { acceptedOnly: false }) || hasViewerMatrimonyUnlock(profile, db, viewerUser);
  }
  if (profileVis === 'Members Only') {
    return Boolean(viewerUser?.id);
  }
  return true;
}

function canViewerSeeMatrimonyContact(profile, db, viewerUser) {
  if (!profile) return false;
  if (viewerUser && isMatrimonyProfileOwner(profile, viewerUser)) return true;

  const profileVis = resolveProfileVisibility(profile);
  const contactPrivacy = resolveContactPrivacy(profile);

  // Contact is directly visible ONLY when contact privacy is Public AND profile is not Private
  if (contactPrivacy === 'public' && profileVis !== 'Private') return true;

  if (!viewerUser?.id) return false;
  if (hasViewerMatrimonyUnlock(profile, db, viewerUser)) return true;
  if (hasViewerMatrimonyInterest(profile, db, viewerUser, { acceptedOnly: true })) return true;
  return false;
}

function maskPhoneStr(num) {
  const s = String(num || '').trim();
  if (!s) return '';
  if (s.length >= 10) return s.replace(/(\d{3})\d{4}(\d{3})/, '$1****$2');
  return '******';
}

function maskEmailStr(email) {
  const s = String(email || '').trim();
  const at = s.indexOf('@');
  if (at <= 1) return s ? '***' : '';
  return `${s[0]}***${s.slice(at)}`;
}

function sanitizeMatrimonyProfileForViewer(p, db, viewerUser) {
  const isOwnerOrAdmin = Boolean(viewerUser && isMatrimonyProfileOwner(p, viewerUser));
  const profileVisibility = resolveProfileVisibility(p);
  const contactPrivacy = resolveContactPrivacy(p);
  const contactVisibility = contactPrivacy === 'public' ? 'Public' : 'Private';
  const photoPrivacy = resolvePhotoPrivacy(p);
  const canSeeContact = canViewerSeeMatrimonyContact(p, db, viewerUser);
  const hasAcceptedOrUnlock = Boolean(
    viewerUser?.id &&
    (hasViewerMatrimonyInterest(p, db, viewerUser, { acceptedOnly: true }) ||
      hasViewerMatrimonyUnlock(p, db, viewerUser))
  );
  const photoProtected = photoPrivacy === 'private' && !isOwnerOrAdmin && !hasAcceptedOrUnlock;
  const rawMobile = p.mobile || (p.contact && p.contact.mobile) || '';
  const rawAltMobile = p.altMobile || '';
  const rawWa = p.whatsappNumber || (p.contact && p.contact.whatsapp) || rawMobile;
  const rawEmail = p.email || (p.contact && p.contact.email) || '';
  const matrimonyId = p.matrimonyId || p.id;
  const starNakshatra = p.starNakshatra || p.nakshatra || '';
  const rasiMoonSign = p.rasiMoonSign || p.rasi || '';
  const primaryPhotoUrl = resolveCanonicalMatrimonyPhoto(p);
  const completeness = p.completenessScore || (p.account && p.account.completenessPercentage) || calculateMatrimonyCompleteness(p);

  const safeContact = {
    ...(p.contact || {}),
    mobile: canSeeContact ? (p.contact?.mobile || rawMobile) : maskPhoneStr(p.contact?.mobile || rawMobile),
    whatsapp: canSeeContact ? (p.contact?.whatsapp || rawWa) : maskPhoneStr(p.contact?.whatsapp || rawWa),
    email: canSeeContact ? (p.contact?.email || rawEmail) : maskEmailStr(p.contact?.email || rawEmail),
    visibility: contactVisibility,
  };

  return {
    ...p,
    matrimonyId,
    starNakshatra,
    rasiMoonSign,
    primaryPhotoUrl,
    photoUrl: primaryPhotoUrl,
    primaryPhoto: primaryPhotoUrl,
    completenessScore: completeness,
    profileVisibility,
    contactPrivacy,
    contactVisibility,
    photoPrivacy,
    photoProtected,
    isOwner: isOwnerOrAdmin,
    contactUnlocked: canSeeContact,
    account: {
      ...(p.account || {}),
      profileVisibility,
    },
    mobile: canSeeContact ? rawMobile : maskPhoneStr(rawMobile),
    altMobile: canSeeContact ? rawAltMobile : maskPhoneStr(rawAltMobile),
    whatsappNumber: canSeeContact ? rawWa : maskPhoneStr(rawWa),
    email: canSeeContact ? rawEmail : maskEmailStr(rawEmail),
    loginMobile: canSeeContact ? (p.loginMobile || rawMobile) : maskPhoneStr(p.loginMobile || rawMobile),
    contact: safeContact,
  };
}

// Check if user has an existing registered matrimony profile
app.get('/api/matrimony/my-profile', authenticate, (req, res) => {
  try {
    const db = readDb();
    const profiles = db.matrimonyProfiles || [];
    const isCompany = req.user?.role === 'company';
    const queryMobile = isCompany && req.query.mobile ? String(req.query.mobile).trim() : (req.user?.mobile || '');
    const queryClientId = isCompany && req.query.clientId ? String(req.query.clientId).trim() : (req.user?.id || '');
    const cleanQueryMob = String(queryMobile || '').replace(/\D/g, '').slice(-10);

    let myProfile = null;
    if (queryClientId || cleanQueryMob) {
      myProfile = profiles.find((p) => {
        if (queryClientId && (p.clientId === queryClientId || p.userId === queryClientId || p.id === queryClientId)) return true;
        if (cleanQueryMob) {
          const pMobs = [p.mobile, p.loginMobile, p.createdByMobile, p.contact?.mobile]
            .map((m) => String(m || '').replace(/\D/g, '').slice(-10))
            .filter(Boolean);
          if (pMobs.includes(cleanQueryMob)) return true;
        }
        return false;
      });
    }

    if (myProfile) {
      const normalized = applyCanonicalMatrimonyPrivacy(normalizeMatrimonyPhotoFields({ ...myProfile }));
      return res.json({ hasProfile: true, profile: normalized });
    }
    return res.json({ hasProfile: false, profile: null });
  } catch (error) {
    res.status(500).json({ error: 'Failed to check matrimony profile status' });
  }
});

// Matrimony Autofill Sources: Provides logged-in client + own saved family members
app.get('/api/matrimony/autofill-sources', authenticate, (req, res) => {
  try {
    const db = readDb();
    const userRole = req.user?.role || '';
    const isCompany = userRole === 'company';
    const isAstrologer = userRole === 'astrologer';

    let client = null;
    if (isCompany && req.query.clientId) {
      client = (db.clients || []).find((c) => c.id === req.query.clientId);
    } else if (isCompany && req.query.mobile) {
      client = (db.clients || []).find((c) => c.mobile === String(req.query.mobile).trim());
    }
    if (!client) {
      client = (db.clients || []).find((c) => c.id === req.user.id || (req.user.mobile && c.mobile === req.user.mobile));
    }
    if (!client && isCompany) {
      const admin = resolveCompanyActor(db, req.user);
      if (admin) client = sanitizeCompanyAdmin(admin);
    }

    let clientData = null;
    if (client) {
      const exactAge = calculateExactAgeServer(client.dob);
      const rawStatus = normalizeClientMaritalStatus(client.maritalStatus);
      const isSelfEligible = isUnmarriedMatrimonyEligibleClient(client);
      clientData = {
        id: client.id,
        clientCode: client.clientCode || '',
        name: client.name,
        gender: (client.gender === 'female' || client.profileType === 'Bride') ? 'Bride' : 'Groom',
        dob: client.dob || '',
        age: exactAge !== null ? exactAge : (client.age || ''),
        dobTime: client.dobTime || client.dobTime12 || '',
        dobTime12: client.dobTime12 || client.dobTime || '',
        dobPlace: client.dobPlace || client.city || '',
        country: client.country || 'India',
        state: client.state || '',
        city: client.city || (client.dobPlace ? client.dobPlace.split(',')[0].trim() : ''),
        nativePlace: client.nativePlace || client.city || client.dobPlace || '',
        currentResidence: client.currentResidence || client.city || client.dobPlace || '',
        lat: client.lat ?? client.latitude,
        lon: client.lon ?? client.longitude,
        utcOffset: client.utcOffset,
        fatherName: client.fatherName || '',
        motherName: client.motherName || '',
        mobile: client.mobile || '',
        email: client.email || '',
        caste: client.caste || '',
        subCaste: client.subCaste || '',
        gotra: client.gotra || '',
        kulam: client.kulam || '',
        religion: client.religion || 'Hindu',
        motherTongue: client.motherTongue || '',
        maritalStatus: rawStatus === 'married' ? 'Married' : 'Never Married',
        rawMaritalStatus: rawStatus,
        isMatrimonyEligible: isSelfEligible,
        highestEducation: client.highestEducation || client.education || '',
        occupation: client.occupation || '',
        annualIncome: client.annualIncome || '',
        horoscope: client.horoscope || client.astrologicalSnapshot || null,
      };
    }

    // Scope family members to caller's account (company sees all), excluding married members
    const familyMembers = (db.familyMembers || [])
      .filter((fm) => (isCompany || fm.clientId === req.user.id || fm.ownerId === req.user.id)
        && normalizeClientMaritalStatus(fm.maritalStatus) !== 'married')
      .map((fm) => ({
        ...fm,
        age: calculateExactAgeServer(fm.dob) ?? fm.age ?? '',
        horoscope: fm.horoscope || null,
      }));

    // Only expose client directory to Company Admins or Astrologers (scoped to astrologer's own clients)
    // STRICT RULE: ONLY clients explicitly marked 'unmarried' AND within eligible age (18–60 Female, 21–60 Male)
    let visibleClients = [];
    if (isCompany) {
      visibleClients = db.clients || [];
    } else if (isAstrologer) {
      const currentAstro = findAstrologerForUser(db, req.user);
      if (currentAstro) {
        visibleClients = (db.clients || []).filter((c) => isClientOwnedByAstrologer(c, currentAstro));
      }
    }

    const clientsList = visibleClients
      .filter((c) => isUnmarriedMatrimonyEligibleClient(c))
      .map((c) => formatMatrimonyAutofillClientPayload(c));

    res.json({
      client: clientData,
      familyMembers,
      clientsList,
    });
  } catch (error) {
    console.error('autofill-sources error:', error);
    res.status(500).json({ error: 'Failed to retrieve autofill sources' });
  }
});

// Matrimony Client ID Lookup: Enter a Client ID (CLI-XXXXXX) to find and 1-click autofill
// STRICT RULE: Only clients explicitly marked 'unmarried' & within age 18–60 (F) / 21–60 (M) are eligible.
app.get('/api/matrimony/client-lookup', authenticate, (req, res) => {
  try {
    const rawQuery = String(req.query.clientId || req.query.code || req.query.q || '').trim();
    if (!rawQuery) {
      return res.status(400).json({ found: false, eligible: false, error: 'Please enter a Client ID (e.g. CLI-123456).' });
    }

    const compactQuery = rawQuery.replace(/[\s-]+/g, '').toLowerCase();
    const db = readDb();

    // Exact or compact match on clientCode (preferred) or internal id
    const match = (db.clients || []).find((c) => {
      const ccCompact = String(c.clientCode || '').replace(/[\s-]+/g, '').toLowerCase();
      const idCompact = String(c.id || '').replace(/[\s-]+/g, '').toLowerCase();
      return (ccCompact && ccCompact === compactQuery) || (idCompact && idCompact === compactQuery);
    });

    if (!match) {
      return res.status(404).json({
        found: false,
        eligible: false,
        reason: 'not_found',
        error: `No client found with Client ID "${rawQuery}".`,
      });
    }

    const rawStatus = normalizeClientMaritalStatus(match.maritalStatus);
    const exactAge = calculateExactAgeServer(match.dob);
    const isFemale = isFemaleGenderServer(match.gender || match.profileType);
    const minAge = isFemale ? 18 : 21;

    if (rawStatus === 'married') {
      return res.json({
        found: true,
        eligible: false,
        reason: 'married',
        clientCode: match.clientCode || '',
        name: match.name || '',
        error: `Client ${match.clientCode || rawQuery} (${match.name}) is marked as Married and cannot be autofilled in Matrimony.`,
      });
    }

    if (exactAge === null || exactAge < minAge || exactAge > 60) {
      const reasonMsg = exactAge !== null && exactAge > 60
        ? `Client ${match.clientCode || rawQuery} (${match.name}, age ${exactAge}) is above 60 years and is not eligible for Matrimony autofill.`
        : `Client ${match.clientCode || rawQuery} (${match.name}${exactAge !== null ? `, age ${exactAge}` : ''}) does not meet the age eligibility (${isFemale ? '18–60 Female' : '21–60 Male'}) for Matrimony autofill.`;
      return res.json({
        found: true,
        eligible: false,
        reason: 'age_ineligible',
        clientCode: match.clientCode || '',
        name: match.name || '',
        age: exactAge,
        error: reasonMsg,
      });
    }

    if (rawStatus !== 'unmarried') {
      return res.json({
        found: true,
        eligible: false,
        reason: 'not_marked_unmarried',
        clientCode: match.clientCode || '',
        name: match.name || '',
        age: exactAge,
        error: `Client ${match.clientCode || rawQuery} (${match.name}) is not marked as Unmarried in Horoscope Birth Details. Please update Marital Status to Unmarried first.`,
      });
    }

    return res.json({
      found: true,
      eligible: true,
      client: formatMatrimonyAutofillClientPayload(match),
    });
  } catch (error) {
    console.error('matrimony client-lookup error:', error);
    res.status(500).json({ found: false, eligible: false, error: 'Failed to look up Client ID.' });
  }
});

// Family Members CRUD (authenticated & scoped to caller)
app.get('/api/matrimony/family-members', authenticate, (req, res) => {
  try {
    const db = readDb();
    const isCompany = req.user?.role === 'company';
    const list = (db.familyMembers || []).filter(
      (fm) => isCompany || fm.clientId === req.user.id || fm.ownerId === req.user.id
    );
    res.json(list);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch family members' });
  }
});

app.post('/api/matrimony/family-members', authenticate, (req, res) => {
  try {
    const db = readDb();
    if (!db.familyMembers) db.familyMembers = [];

    const {
      name,
      relation,
      gender,
      dob,
      dobTime,
      dobPlace,
      lat,
      lon,
      utcOffset,
      fatherName,
      motherName,
      mobile,
      email,
      occupation,
      maritalStatus,
      highestEducation,
      notes,
    } = req.body;

    if (!name || !relation || !dob) {
      return res.status(400).json({ error: 'Name, Relation and Date of Birth are required.' });
    }

    const newFm = {
      id: 'fm-' + uuidv4().substring(0, 8),
      clientId: req.user?.role === 'company' && req.body.clientId ? req.body.clientId : req.user.id,
      ownerId: req.user.id,
      relation,
      name,
      gender: gender || (relation === 'Sister' || relation === 'Daughter' || relation === 'Mother' ? 'Bride' : 'Groom'),
      dob,
      age: calculateMatrimonyAge(dob),
      dobTime: dobTime || '06:00',
      dobPlace: dobPlace || 'Chennai, India',
      ...(Number.isFinite(Number(lat)) ? { lat: Number(lat) } : {}),
      ...(Number.isFinite(Number(lon)) ? { lon: Number(lon) } : {}),
      ...(Number.isFinite(Number(utcOffset)) ? { utcOffset: Number(utcOffset) } : {}),
      fatherName: fatherName || '',
      motherName: motherName || '',
      mobile: mobile || '',
      email: email || '',
      occupation: occupation || '',
      maritalStatus: maritalStatus || 'Never Married',
      highestEducation: highestEducation || '',
      notes: notes || '',
      createdAt: new Date().toISOString(),
    };

    db.familyMembers.push(newFm);
    writeDb(db);

    res.status(201).json({ success: true, familyMember: newFm });
  } catch (error) {
    console.error('Save family member error:', error);
    res.status(500).json({ error: 'Failed to save family member' });
  }
});

// Matrimony Profiles Listing with Search & Filters
app.get('/api/matrimony/profiles', (req, res) => {
  try {
    const db = readDb();
    let profiles = db.matrimonyProfiles || [];

    const {
      gender,
      profileType,
      minAge,
      maxAge,
      maritalStatus,
      religion,
      caste,
      nakshatra,
      rasi,
      education,
      search,
    } = req.query;

    if (gender) {
      profiles = profiles.filter(p => (p.gender || '').toLowerCase() === gender.toLowerCase() || (p.profileType || '').toLowerCase() === gender.toLowerCase());
    }
    if (profileType) {
      profiles = profiles.filter(p => (p.profileType || '').toLowerCase() === profileType.toLowerCase());
    }
    if (minAge) {
      profiles = profiles.filter(p => (p.age || 0) >= parseInt(minAge));
    }
    if (maxAge) {
      profiles = profiles.filter(p => (p.age || 0) <= parseInt(maxAge));
    }
    if (maritalStatus && maritalStatus !== 'All') {
      profiles = profiles.filter(p => (p.maritalStatus || '').toLowerCase() === maritalStatus.toLowerCase());
    }
    if (religion && religion !== 'All') {
      profiles = profiles.filter(p => (p.religion || '').toLowerCase() === religion.toLowerCase());
    }
    if (caste && caste !== 'All') {
      profiles = profiles.filter(p => (p.caste || '').toLowerCase().includes(caste.toLowerCase()));
    }
    if (nakshatra && nakshatra !== 'All') {
      profiles = profiles.filter(p => (p.starNakshatra || '').toLowerCase().includes(nakshatra.toLowerCase()));
    }
    if (rasi && rasi !== 'All') {
      profiles = profiles.filter(p => (p.rasiMoonSign || '').toLowerCase().includes(rasi.toLowerCase()));
    }
    if (education && education !== 'All') {
      profiles = profiles.filter(p => (p.highestEducation || '').toLowerCase().includes(education.toLowerCase()) || (p.degree || '').toLowerCase().includes(education.toLowerCase()));
    }
    if (search) {
      const q = search.toLowerCase();
      profiles = profiles.filter(p =>
        (p.name || '').toLowerCase().includes(q) ||
        (p.occupation || '').toLowerCase().includes(q) ||
        (p.city || '').toLowerCase().includes(q) ||
        (p.caste || '').toLowerCase().includes(q) ||
        (p.starNakshatra || '').toLowerCase().includes(q) ||
        (p.matrimonyId || '').toLowerCase().includes(q)
      );
    }

    // Enforce profile visibility (hide Private/Paused profiles from unrelated viewers)
    // and mask sensitive contact info consistently based on Public/Private, ownership, unlocks & accepted interests
    const viewerUser = tryDecodeBearerUser(req);
    const visibleProfiles = profiles.filter((p) => canViewerSeeMatrimonyProfile(p, db, viewerUser, { forBrowse: true }));
    const safeProfiles = visibleProfiles.map((p) => sanitizeMatrimonyProfileForViewer(p, db, viewerUser));

    res.json(safeProfiles);
  } catch (error) {
    console.error('Fetch matrimony profiles error:', error);
    res.status(500).json({ error: 'Failed to fetch matrimony profiles' });
  }
});

// Single Profile Detail (enforces identical visibility & contact masking as profile listing)
app.get('/api/matrimony/profiles/:id', (req, res) => {
  try {
    const db = readDb();
    const profile = (db.matrimonyProfiles || []).find(p => p.id === req.params.id || p.matrimonyId === req.params.id);
    if (!profile) {
      return res.status(404).json({ error: 'Matrimony profile not found' });
    }
    const viewerUser = tryDecodeBearerUser(req);
    if (!canViewerSeeMatrimonyProfile(profile, db, viewerUser, { forBrowse: false })) {
      return res.status(403).json({ error: 'This matrimony profile is set to Private.' });
    }
    res.json(sanitizeMatrimonyProfileForViewer(profile, db, viewerUser));
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch profile' });
  }
});

// Register Complete Matrimony Profile (All 12 Sections — Authenticated)
app.post('/api/matrimony/register-profile', authenticate, (req, res) => {
  try {
    const db = readDb();
    if (!db.matrimonyProfiles) db.matrimonyProfiles = [];

    const body = req.body;
    if (!body.name || !body.dob || !body.gender) {
      return res.status(400).json({ error: 'Name, Gender, and Date of Birth are required.' });
    }

    // 1. Auto-generate Matrimony ID
    const year = new Date().getFullYear();
    const randNum = Math.floor(1000 + Math.random() * 9000);
    const matrimonyId = `AJ-MAT-${year}-${randNum}`;

    // 2. Auto-compute age
    const age = calculateMatrimonyAge(body.dob) || parseInt(body.age) || 25;

    // 3. Religious / Astrological details
    let star = body.starNakshatra || '';
    let rasi = body.rasiMoonSign || '';
    let lagna = body.lagnamAscendant || '';
    let pada = body.padam || 1;
    let manglik = body.manglikDosha || 'No Dosha';

    const newProfile = {
      id: 'mat-' + uuidv4().substring(0, 8),
      matrimonyId,
      profileCreatedBy: body.profileCreatedBy || 'Self',
      profileType: body.profileType || (body.gender === 'Female' ? 'Bride' : 'Groom'),
      name: body.name.trim(),
      gender: body.gender,
      dob: body.dob,
      age,
      height: body.height || "5'6\"",
      weight: body.weight || '',
      maritalStatus: body.maritalStatus || 'Never Married',
      physicalStatus: body.physicalStatus || 'Normal',
      bloodGroup: body.bloodGroup || '',
      motherTongue: body.motherTongue || 'Tamil',
      aboutMe: body.aboutMe || '',

      // 2. Personal & Lifestyle
      religion: body.religion || 'Hindu',
      caste: body.caste || '',
      subCaste: body.subCaste || '',
      community: body.community || '',
      sect: body.sect || '',
      gotra: body.gotra || '',
      kulam: body.kulam || '',
      kuladeivam: body.kuladeivam || '',
      manglikDosha: manglik || 'No Chevvai Dosha',
      eatingHabits: body.eatingHabits || 'Vegetarian',
      drinkingHabits: body.drinkingHabits || 'No',
      smokingHabits: body.smokingHabits || 'No',
      hobbies: body.hobbies || '',
      personality: body.personality || '',
      languagesKnown: body.languagesKnown || body.motherTongue || 'Tamil, English',

      // 3. Religious & Horoscope
      starNakshatra: star || '',
      rasiMoonSign: rasi || '',
      lagnamAscendant: lagna || '',
      padam: pada || 1,
      dashaBalanceAtBirth: body.dashaBalanceAtBirth || '',
      doshamDetails: body.doshamDetails || manglik || 'None',
      birthTime: body.birthTime || '06:00',
      birthPlace: body.birthPlace || 'Chennai, India',
      birthState: body.birthState || body.state || '',
      birthCountry: body.birthCountry || body.country || '',
      ...(Number.isFinite(Number(body.lat)) ? { lat: Number(body.lat) } : {}),
      ...(Number.isFinite(Number(body.lon)) ? { lon: Number(body.lon) } : {}),
      ...(Number.isFinite(Number(body.utcOffset)) ? { utcOffset: Number(body.utcOffset) } : {}),
      clientId: req.user?.id || body.clientId || '',
      linkedClientId: body.linkedClientId || '',
      linkedClientCode: body.linkedClientCode || '',
      userId: req.user?.id || body.userId || '',
      createdByMobile: req.user?.mobile || body.mobile || '',
      horoscopeDocUrl: body.horoscopeDocUrl || '',
      horoscopeDocName: body.horoscopeDocName || '',
      horoscopeMatchingPreference: body.horoscopeMatchingPreference || 'Must Match (பொருத்தம் அவசியம்)',

      // 4. Education
      highestEducation: body.highestEducation || '',
      degree: body.degree || '',
      specialization: body.specialization || '',
      college: body.college || '',
      passingYear: body.passingYear || '',
      additionalQualifications: body.additionalQualifications || '',
      certifications: body.certifications || '',
      educationDescription: body.educationDescription || '',

      // 5. Career & Employment
      employmentStatus: body.employmentStatus || 'Employed',
      occupation: body.occupation || '',
      jobTitle: body.jobTitle || body.occupation || '',
      companyName: body.companyName || '',
      industry: body.industry || '',
      workLocationCountry: body.workLocationCountry || 'India',
      workLocationState: body.workLocationState || 'Tamil Nadu',
      workLocationCity: body.workLocationCity || 'Chennai',
      annualIncome: body.annualIncome || '',
      monthlyIncome: body.monthlyIncome || '',
      workExperience: body.workExperience || '',
      careerDescription: body.careerDescription || '',

      // 6. Family Background
      fatherName: body.fatherName || '',
      fatherOccupation: body.fatherOccupation || '',
      motherName: body.motherName || '',
      motherOccupation: body.motherOccupation || '',
      brothersCount: body.brothersCount !== undefined ? body.brothersCount : 0,
      brothersMarried: body.brothersMarried !== undefined ? body.brothersMarried : 0,
      sistersCount: body.sistersCount !== undefined ? body.sistersCount : 0,
      sistersMarried: body.sistersMarried !== undefined ? body.sistersMarried : 0,
      familyType: body.familyType || 'Nuclear',
      familyStatus: body.familyStatus || 'Middle Class',
      familyValues: body.familyValues || 'Traditional',
      nativePlace: body.nativePlace || '',
      maternalUncle: body.maternalUncle || '',
      familyAssets: body.familyAssets || '',
      familyOrigin: body.familyOrigin || '',
      familyDescription: body.familyDescription || '',

      // 7. Location Details
      country: body.country || 'India',
      state: body.state || 'Tamil Nadu',
      district: body.district || '',
      city: body.city || body.workLocationCity || 'Chennai',
      currentResidence: body.currentResidence || 'Chennai',
      citizenship: body.citizenship || 'Indian',
      residentialStatus: body.residentialStatus || 'Citizen',
      willingToRelocate: body.willingToRelocate || 'Yes',

      // 8. Physical Appearance
      bodyType: body.bodyType || 'Average',
      complexion: body.complexion || 'Wheatish',
      physicalDisability: body.physicalDisability || 'None',

      // 9. Partner Preferences (Full Categorized Suite)
      partnerAgeMin: body.partnerAgeMin || (age > 28 ? age - 4 : 22),
      partnerAgeMax: body.partnerAgeMax || (age < 28 ? age + 4 : 32),
      partnerHeightMin: body.partnerHeightMin || "5'2\"",
      partnerHeightMax: body.partnerHeightMax || "5'10\"",
      partnerMaritalStatus: body.partnerMaritalStatus || 'Never Married',
      partnerPhysicalStatus: body.partnerPhysicalStatus || 'Normal',
      partnerBodyType: body.partnerBodyType || "Doesn't Matter",
      partnerReligion: body.partnerReligion || 'Hindu',
      partnerCaste: body.partnerCaste || 'Any / Same Caste',
      partnerSubCaste: body.partnerSubCaste || '',
      partnerGothramPreference: body.partnerGothramPreference || 'Exclude Same Gothram',
      partnerMotherTongue: body.partnerMotherTongue || body.motherTongue || 'Tamil',
      partnerEducation: body.partnerEducation || 'Graduate / Post Graduate',
      partnerEmploymentType: body.partnerEmploymentType || "Doesn't Matter",
      partnerOccupation: body.partnerOccupation || 'Any Professional / IT / Govt',
      partnerIncome: body.partnerIncome || 'Open',
      partnerLocationCountry: body.partnerLocationCountry || 'India',
      partnerLocationStateCity: body.partnerLocationStateCity || '',
      partnerRelocationPreference: body.partnerRelocationPreference || 'Open to Relocate',
      partnerDiet: body.partnerDiet || 'Vegetarian / Eggetarian',
      partnerSmoking: body.partnerSmoking || 'Strictly Non-Smoker',
      partnerDrinking: body.partnerDrinking || 'Strictly Non-Drinker',
      partnerFamilyType: body.partnerFamilyType || "Doesn't Matter",
      partnerFamilyValues: body.partnerFamilyValues || 'Traditional / Moderate',
      partnerHoroscopeMatch: body.partnerHoroscopeMatch || 'Must Match (பொருத்தம் அவசியம்)',
      partnerMinPorutham: body.partnerMinPorutham || 'Min 7/10 Poruthams',
      partnerDoshaPreference: body.partnerDoshaPreference || 'No Dosha / Matching Dosha',
      partnerRahuKetuPreference: body.partnerRahuKetuPreference || 'No Dosha / Matching Dosha',
      partnerPreferredStars: body.partnerPreferredStars || '',
      partnerExpectations: body.partnerExpectations || '',
      partnerPreferences: {
        minAge: Number(body.partnerAgeMin) || (age > 28 ? age - 4 : 22),
        maxAge: Number(body.partnerAgeMax) || (age < 28 ? age + 4 : 32),
        minHeight: body.partnerHeightMin || "5'2\"",
        maxHeight: body.partnerHeightMax || "5'10\"",
        maritalStatus: body.partnerMaritalStatus || 'Never Married',
        physicalStatus: body.partnerPhysicalStatus || 'Normal',
        bodyType: body.partnerBodyType || "Doesn't Matter",
        religion: body.partnerReligion || 'Hindu',
        caste: body.partnerCaste || 'Any / Same Caste',
        subCaste: body.partnerSubCaste || '',
        gothramPreference: body.partnerGothramPreference || 'Exclude Same Gothram',
        motherTongue: body.partnerMotherTongue || body.motherTongue || 'Tamil',
        education: body.partnerEducation || 'Graduate / Post Graduate',
        employmentType: body.partnerEmploymentType || "Doesn't Matter",
        occupation: body.partnerOccupation || 'Any Professional / IT / Govt',
        income: body.partnerIncome || 'Open',
        country: body.partnerLocationCountry || 'India',
        stateCity: body.partnerLocationStateCity || '',
        relocation: body.partnerRelocationPreference || 'Open to Relocate',
        diet: body.partnerDiet || 'Vegetarian / Eggetarian',
        smoking: body.partnerSmoking || 'Strictly Non-Smoker',
        drinking: body.partnerDrinking || 'Strictly Non-Drinker',
        familyType: body.partnerFamilyType || "Doesn't Matter",
        familyValues: body.partnerFamilyValues || 'Traditional / Moderate',
        horoscopeMatch: body.partnerHoroscopeMatch || 'Must Match',
        minPorutham: body.partnerMinPorutham || 'Min 7/10 Poruthams',
        doshaPreference: body.partnerDoshaPreference || 'No Dosha / Matching Dosha',
        rahuKetuPreference: body.partnerRahuKetuPreference || 'No Dosha / Matching Dosha',
        preferredStars: body.partnerPreferredStars || '',
        specialExpectations: body.partnerExpectations || '',
      },

      // 10. Contact Information
      mobile: body.mobile || '',
      altMobile: body.altMobile || '',
      email: body.email || '',
      whatsappNumber: body.whatsappNumber || body.mobile || '',
      contactPerson: body.contactPerson || body.name,
      contactPersonRelation: body.contactPersonRelation || body.profileCreatedBy || 'Self',
      preferredContactMethod: body.preferredContactMethod || 'WhatsApp & Call',
      bestTimeToCall: body.bestTimeToCall || '',
      contactVisibility: body.contactVisibility || 'Public',

      // 11. Profile Photos & Documents
      primaryPhotoUrl: resolveCanonicalMatrimonyPhoto(body),
      photoUrl: resolveCanonicalMatrimonyPhoto(body),
      primaryPhoto: resolveCanonicalMatrimonyPhoto(body),
      photoPrivacy: body.photoPrivacy || 'Public',
      photoGallery: body.photoGallery || [],
      educationCertificateUrl: body.educationCertificateUrl || '',
      identityProofUrl: body.identityProofUrl || '',

      // 12. Account & Security Details
      loginMobile: body.loginMobile || body.mobile,
      isVerified: true,
      mobileVerified: true,
      emailVerified: true,
      accountStatus: 'Active',
      profileVisibility: body.profileVisibility || 'Public',
      termsAccepted: body.termsAccepted !== undefined ? body.termsAccepted : true,
      privacyAccepted: body.privacyAccepted !== undefined ? body.privacyAccepted : true,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    // Synchronize canonical privacy & visibility aliases (Public vs Private)
    applyCanonicalMatrimonyPrivacy(newProfile, body);

    // Calculate completeness
    newProfile.completenessScore = calculateMatrimonyCompleteness(newProfile);

    db.matrimonyProfiles.unshift(newProfile);
    writeDb(db);

    res.status(201).json({
      success: true,
      message: 'Matrimony profile successfully created & registered!',
      profile: newProfile,
    });
  } catch (error) {
    console.error('Register profile error:', error);
    res.status(500).json({ error: 'Failed to create matrimony profile' });
  }
});

// Update Matrimony Profile (Authenticated Owner or Company Admin only)
app.put('/api/matrimony/profiles/:id', authenticate, (req, res) => {
  try {
    const db = readDb();
    const index = (db.matrimonyProfiles || []).findIndex(p => p.id === req.params.id || p.matrimonyId === req.params.id);
    if (index === -1) {
      return res.status(404).json({ error: 'Profile not found' });
    }

    const existing = db.matrimonyProfiles[index];
    if (!isMatrimonyProfileOwner(existing, req.user)) {
      return res.status(403).json({ error: 'You are not authorized to edit this matrimony profile.' });
    }

    // Prevent non-company users from escalating privileged moderation flags
    const safeBody = { ...(req.body || {}) };
    if (req.user?.role !== 'company') {
      delete safeBody.isVerified;
      delete safeBody.isFeatured;
      delete safeBody.accountStatus;
      delete safeBody.clientId;
      delete safeBody.userId;
      delete safeBody.id;
      delete safeBody.matrimonyId;
    }

    const updated = {
      ...existing,
      ...safeBody,
      updatedAt: new Date().toISOString(),
    };
    const photoFieldProvided =
      safeBody.photoUrl !== undefined ||
      safeBody.primaryPhotoUrl !== undefined ||
      safeBody.primaryPhoto !== undefined;
    if (photoFieldProvided) {
      const nextPhoto = resolveCanonicalMatrimonyPhoto({
        primaryPhotoUrl: safeBody.primaryPhotoUrl ?? safeBody.photoUrl ?? safeBody.primaryPhoto,
        photoUrl: safeBody.photoUrl ?? safeBody.primaryPhotoUrl ?? safeBody.primaryPhoto,
        primaryPhoto: safeBody.primaryPhoto ?? safeBody.photoUrl ?? safeBody.primaryPhotoUrl,
      });
      updated.primaryPhotoUrl = nextPhoto;
      updated.photoUrl = nextPhoto;
      updated.primaryPhoto = nextPhoto;
    } else {
      const canonical = resolveCanonicalMatrimonyPhoto(updated);
      updated.primaryPhotoUrl = canonical;
      updated.photoUrl = canonical;
      updated.primaryPhoto = canonical;
    }
    // Synchronize all privacy & visibility aliases whenever profile is updated
    applyCanonicalMatrimonyPrivacy(updated, safeBody);
    if (updated.dob) {
      updated.age = calculateMatrimonyAge(updated.dob);
    }
    updated.completenessScore = calculateMatrimonyCompleteness(updated);

    db.matrimonyProfiles[index] = updated;
    writeDb(db);

    res.json({ success: true, profile: updated });
  } catch (error) {
    res.status(500).json({ error: 'Failed to update profile' });
  }
});

// Check Compatibility: 36 Gunas Ashtakoota + 10 Tamil Poruthams + Chevvai Dosha
app.post('/api/matrimony/check-compatibility', (req, res) => {
  try {
    const db = readDb();
    let boy = null;
    let girl = null;

    const { boyProfileId, girlProfileId, boyData, girlData } = req.body;

    if (boyProfileId) {
      const dbBoy = (db.matrimonyProfiles || []).find(p => p.id === boyProfileId || p.matrimonyId === boyProfileId);
      boy = dbBoy ? { ...dbBoy, ...(boyData || {}) } : (boyData || null);
    } else if (boyData) {
      boy = boyData;
    }
    if (girlProfileId) {
      const dbGirl = (db.matrimonyProfiles || []).find(p => p.id === girlProfileId || p.matrimonyId === girlProfileId);
      girl = dbGirl ? { ...dbGirl, ...(girlData || {}) } : (girlData || null);
    } else if (girlData) {
      girl = girlData;
    }

    // Fallbacks if only profile1 and profile2 were provided
    if (!boy && req.body.profile1 && req.body.profile2) {
      const p1 = req.body.profile1;
      const p2 = req.body.profile2;
      if ((p1.profileType || p1.gender || '').toLowerCase().includes('bride') || (p1.gender || '').toLowerCase() === 'female') {
        girl = p1;
        boy = p2;
      } else {
        boy = p1;
        girl = p2;
      }
    }

    if (!boy || !girl) {
      return res.status(400).json({ error: 'Both Groom (Boy) and Bride (Girl) details are required for compatibility calculation.' });
    }

    const buildBirthPayload = (p, fallbackName, fallbackDob, fallbackTime) => {
      const latRaw = p.lat ?? p.latitude;
      const lonRaw = p.lon ?? p.longitude;
      const tzRaw = p.utcOffset ?? p.tz;
      const timeVal = p.dobTime || p.birthTime || p.tob || p.time || fallbackTime;
      const payload = {
        name: p.name || p.fullName || fallbackName,
        dob: p.dob || fallbackDob,
        dobTime: timeVal,
        time: timeVal,
        dobPlace: p.birthPlace || p.pob || p.dobPlace || p.city || 'Chennai, India',
      };
      if (latRaw !== '' && latRaw != null && Number.isFinite(Number(latRaw))) payload.lat = Number(latRaw);
      if (lonRaw !== '' && lonRaw != null && Number.isFinite(Number(lonRaw))) payload.lon = Number(lonRaw);
      if (tzRaw !== '' && tzRaw != null && Number.isFinite(Number(tzRaw))) payload.utcOffset = Number(tzRaw);
      if (p.starNakshatra || p.nakshatra || p.star) {
        const starVal = p.starNakshatra || p.nakshatra || p.star;
        payload.starNakshatra = starVal;
        payload.nakshatra = starVal;
        payload.star = starVal;
      }
      if (p.rasiMoonSign || p.rasi || p.rashi || p.moonSign) {
        const rasiVal = p.rasiMoonSign || p.rasi || p.rashi || p.moonSign;
        payload.rasiMoonSign = rasiVal;
        payload.rasi = rasiVal;
        payload.moonSign = rasiVal;
      }
      if (p.padam || p.pada) payload.pada = Number(p.padam || p.pada) || 1;
      return payload;
    };

    const boyBirth = buildBirthPayload(boy, 'Groom', '1996-08-15', '06:30');
    const girlBirth = buildBirthPayload(girl, 'Bride', '1998-11-20', '09:15');

    // 1. Complete Vedic Matchmaking (36 Gunas Ashtakoota + 10 Tamil Poruthams + Chevvai + Rahu-Ketu + Dasa Sandhi)
    const kundliMatch = calculateKundliMatch(boyBirth, girlBirth);

    // 2. 10 Tamil Poruthams (prefer kundliMatch.tamilPorutham, fallback to calculateTamilPoruthams)
    const tamilMatch = kundliMatch.tamilPorutham || calculateTamilPoruthams(boyBirth, girlBirth);

    // 3. Chevvai Dosha (rich chart-based analysis from kundliMatch.chevvaiAnalysis, with profile fallback)
    const chevvaiAnalysis = kundliMatch.chevvaiAnalysis || null;
    const boyDosha = chevvaiAnalysis?.boy || evaluateChevvaiDosha(boy, 'male');
    const girlDosha = chevvaiAnalysis?.girl || evaluateChevvaiDosha(girl, 'female');

    const boyActiveDosha = boyDosha.netHasDosha !== undefined ? boyDosha.netHasDosha : Boolean(boyDosha.hasDosha);
    const girlActiveDosha = girlDosha.netHasDosha !== undefined ? girlDosha.netHasDosha : Boolean(girlDosha.hasDosha);

    let doshaVerdict = chevvaiAnalysis?.doshaSamyam?.verdict || 'Compatible';
    let doshaVerdictTamil = chevvaiAnalysis?.doshaSamyam?.verdictTamil || 'பொருத்தமானது';

    if (!chevvaiAnalysis?.doshaSamyam) {
      if (boyActiveDosha && !girlActiveDosha) {
        doshaVerdict = 'Chevvai Dosha Mismatch (Groom has Dosha, Bride has None)';
        doshaVerdictTamil = 'செவ்வாய் தோஷ பொருந்தாமை (வரனுக்கு தோஷம் உள்ளது)';
      } else if (!boyActiveDosha && girlActiveDosha) {
        doshaVerdict = 'Chevvai Dosha Mismatch (Bride has Dosha, Groom has None)';
        doshaVerdictTamil = 'செவ்வாய் தோஷ பொருந்தாமை (மணமகளுக்கு தோஷம் உள்ளது)';
      } else if (boyActiveDosha && girlActiveDosha) {
        doshaVerdict = 'Both have Chevvai Dosha (Sama Dosha - Auspicious Match)';
        doshaVerdictTamil = 'இருவருக்கும் செவ்வாய் தோஷம் (சம தோஷம் - உத்தமம்)';
      } else {
        doshaVerdict = 'Both are free from Chevvai Dosha (No Affliction)';
        doshaVerdictTamil = 'இருவருக்கும் செவ்வாய் தோஷம் இல்லை (சுபம்)';
      }
    }

    // Overall Match Verdict
    const score36 = kundliMatch.totalScore || 0;
    const poruthamPoints = tamilMatch.totalScore !== undefined ? tamilMatch.totalScore : (tamilMatch.totalPoints || 0);
    let overallVerdict = 'Good Match (சுப யோகம்)';
    let overallColor = 'text-emerald-600 bg-emerald-50 border-emerald-300';

    if (score36 >= 28 && poruthamPoints >= 7) {
      overallVerdict = 'Uttamam / Highly Auspicious Match (உத்தமப் பொருத்தம்)';
      overallColor = 'text-green-700 bg-green-50 border-green-300';
    } else if (score36 >= 18 && poruthamPoints >= 5) {
      overallVerdict = 'Madhyamam / Acceptable Match (மத்திமப் பொருத்தம்)';
      overallColor = 'text-blue-700 bg-blue-50 border-blue-300';
    } else {
      overallVerdict = 'Adhamam / Requires Astrological Remedies (அற்பப் பொருத்தம்)';
      overallColor = 'text-amber-700 bg-amber-50 border-amber-300';
    }

    const PORUTHAM_SIGNIFICANCE = {
      dina: { en: 'Health, longevity & daily prosperity', ta: 'ஆயுள், ஆரோக்கியம் & அன்றாட நல்வாழ்வு' },
      gana: { en: 'Temperament, nature & mental harmony', ta: 'குணநலன், மன ஒற்றுமை & இணக்கம்' },
      mahendra: { en: 'Wealth, progeny & long-term protection', ta: 'செல்வம், சந்ததி & குடும்ப வளர்ச்சி' },
      stree: { en: 'Overall marital prosperity & wellbeing', ta: 'சகல சௌபாக்கியம் & இல்லற வளம்' },
      yoni: { en: 'Physical compatibility & mutual affection', ta: 'தாம்பத்ய இணக்கம் & பரஸ்பர அன்பு' },
      rasiadhipathi: { en: 'Planetary friendship & life harmony', ta: 'கிரக நட்பு & வாழ்க்கை ஒற்றுமை' },
      rasi: { en: 'Lineage growth & emotional bonding', ta: 'வம்ச விருத்தி & மனப் பொருத்தம்' },
      vashya: { en: 'Mutual attraction, devotion & bond', ta: 'பரஸ்பர ஈர்ப்பு & ஆழமான நேசம்' },
      rajju: { en: 'Mangalya strength & marital longevity (Critical)', ta: 'தீர்க்க மாங்கல்ய பலம் (மிக முக்கியம்)' },
      vedha: { en: 'Freedom from hidden afflictions (Critical)', ta: 'இடையூறு இன்மை & நிம்மதி (மிக முக்கியம்)' },
      nadi: { en: 'Health, vitality & genetic balance', ta: 'உடல் நலம் & மரபியல் சமநிலை' },
      vriksha: { en: 'Progeny strength & family tree growth', ta: 'குழந்தை பாக்கியம் & வம்ச வளம்' },
    };
    const getPoruthamSig = (name = '') => {
      const n = String(name).toLowerCase();
      if (n.includes('dina')) return PORUTHAM_SIGNIFICANCE.dina;
      if (n.includes('gana')) return PORUTHAM_SIGNIFICANCE.gana;
      if (n.includes('mahendra')) return PORUTHAM_SIGNIFICANCE.mahendra;
      if (n.includes('stree')) return PORUTHAM_SIGNIFICANCE.stree;
      if (n.includes('yoni')) return PORUTHAM_SIGNIFICANCE.yoni;
      if (n.includes('adhipathi')) return PORUTHAM_SIGNIFICANCE.rasiadhipathi;
      if (n.includes('rasi') || n.includes('rashi')) return PORUTHAM_SIGNIFICANCE.rasi;
      if (n.includes('vashya')) return PORUTHAM_SIGNIFICANCE.vashya;
      if (n.includes('rajju')) return PORUTHAM_SIGNIFICANCE.rajju;
      if (n.includes('vedha')) return PORUTHAM_SIGNIFICANCE.vedha;
      if (n.includes('nadi')) return PORUTHAM_SIGNIFICANCE.nadi;
      if (n.includes('vriksha')) return PORUTHAM_SIGNIFICANCE.vriksha;
      return { en: 'Classical Vedic marital alignment', ta: 'வேத திருமணப் பொருத்தம்' };
    };

    const normalizedKootas = (kundliMatch.kootas || kundliMatch.categories || []).map((k) => ({
      ...k,
      obtained: k.obtained ?? k.score ?? k.points ?? 0,
      score: k.obtained ?? k.score ?? k.points ?? 0,
      total: k.total ?? k.maxScore ?? k.max ?? 0,
      maxScore: k.total ?? k.maxScore ?? k.max ?? 0,
      desc: k.desc || k.description || k.area || k.significance || '',
      description: k.desc || k.description || k.area || k.significance || '',
    }));

    const normalizedPoruthams = (tamilMatch.poruthams || []).map((pt) => {
      const sig = getPoruthamSig(pt.name);
      return {
        ...pt,
        tamilName: pt.nameTamil || pt.tamilName || pt.name,
        nameTamil: pt.nameTamil || pt.tamilName || pt.name,
        significance: pt.significance || sig.en,
        significanceTamil: pt.significanceTamil || sig.ta,
      };
    });

    res.json({
      success: true,
      boy: {
        name: boy.name || 'Groom',
        matrimonyId: boy.matrimonyId || boy.id,
        dob: boy.dob || boyBirth.dob,
        nakshatra: tamilMatch?.boyDetails?.nakshatra || boy.starNakshatra || boy.nakshatra || chevvaiAnalysis?.boy?.star || '—',
        rasi: tamilMatch?.boyDetails?.rasi || boy.rasiMoonSign || boy.rasi || chevvaiAnalysis?.boy?.moonRasi || '—',
        lagna: boy.lagnamAscendant || boy.lagna || chevvaiAnalysis?.boy?.lagnaRasi || '—',
        chevvaiDosha: boyDosha,
      },
      girl: {
        name: girl.name || 'Bride',
        matrimonyId: girl.matrimonyId || girl.id,
        dob: girl.dob || girlBirth.dob,
        nakshatra: tamilMatch?.girlDetails?.nakshatra || girl.starNakshatra || girl.nakshatra || chevvaiAnalysis?.girl?.star || '—',
        rasi: tamilMatch?.girlDetails?.rasi || girl.rasiMoonSign || girl.rasi || chevvaiAnalysis?.girl?.moonRasi || '—',
        lagna: girl.lagnamAscendant || girl.lagna || chevvaiAnalysis?.girl?.lagnaRasi || '—',
        chevvaiDosha: girlDosha,
      },
      ashtakoota: {
        totalScore: kundliMatch.totalScore,
        maxScore: kundliMatch.maxScore || 36,
        percentage: kundliMatch.percentage ?? Math.round((kundliMatch.totalScore / 36) * 100),
        verdict: kundliMatch.verdict || kundliMatch.compatibility,
        kootas: normalizedKootas,
        categories: normalizedKootas,
      },
      tamilPoruthams: {
        totalPoints: poruthamPoints,
        maxPossible: tamilMatch.maxScore || tamilMatch.maxPoints || 10,
        verdict: tamilMatch.verdict || tamilMatch.overallVerdict,
        verdictTamil: tamilMatch.verdictTamil || tamilMatch.overallVerdictTamil,
        poruthams: normalizedPoruthams,
        rajjuAnalysis: tamilMatch.rajjuAnalysis || null,
        vedhaAnalysis: tamilMatch.vedhaAnalysis || null,
      },
      chevvaiDoshaMatch: {
        verdict: doshaVerdict,
        verdictTamil: doshaVerdictTamil,
        summary: chevvaiAnalysis?.doshaSamyam?.summary || chevvaiAnalysis?.compatibilitySummary || '',
        isCompatible: chevvaiAnalysis?.doshaSamyam?.isCompatible ?? (boyActiveDosha === girlActiveDosha),
        boyDosha,
        girlDosha,
      },
      rahuKetuAnalysis: kundliMatch.rahuKetuAnalysis || null,
      dasaSandhiAnalysis: kundliMatch.dasaSandhiAnalysis || null,
      shashtashtagamAnalysis: kundliMatch.shashtashtagamAnalysis || null,
      guruAnalysis: kundliMatch.guruAnalysis || null,
      chandranAnalysis: kundliMatch.chandranAnalysis || null,
      puthrasthanamAnalysis: kundliMatch.puthrasthanamAnalysis || null,
      pakshaAnalysis: kundliMatch.pakshaAnalysis || null,
      marsVenusAnalysis: kundliMatch.marsVenusAnalysis || null,
      matchingNakshatrasAnalysis: kundliMatch.matchingNakshatrasAnalysis || null,
      gujaDashaAnalysis: kundliMatch.gujaDashaAnalysis || null,
      fullMatchReport: kundliMatch,
      overallVerdict,
      overallColor,
    });
  } catch (error) {
    console.error('Check compatibility error:', error);
    res.status(500).json({ error: 'Failed to calculate compatibility: ' + error.message });
  }
});

// Helper: enrich a matrimony interest with direction & sanitized sender/recipient profiles
function enrichMatrimonyInterest(interest, db, viewerUser) {
  const allProfiles = db.matrimonyProfiles || [];
  const findProf = (pid) => allProfiles.find((p) => p.id === pid || p.matrimonyId === pid) || null;
  const fromProfRaw = findProf(interest.fromProfileId);
  const toProfRaw = findProf(interest.toProfileId);

  const isAdminViewer = viewerUser?.role === 'company';
  const myProfileIds = isAdminViewer
    ? new Set()
    : new Set(
        allProfiles
          .filter((p) => isMatrimonyProfileOwner(p, viewerUser))
          .flatMap((p) => [p.id, p.matrimonyId])
          .filter(Boolean)
      );
  const isSender = Boolean(
    interest.fromUserId === viewerUser?.id ||
    myProfileIds.has(interest.fromProfileId)
  );
  const isRecipient = Boolean(!isAdminViewer && myProfileIds.has(interest.toProfileId));
  const direction = isAdminViewer
    ? 'admin'
    : (isRecipient && !isSender ? 'received' : (isSender ? 'sent' : 'received'));

  return {
    ...interest,
    status: interest.status === 'declined' ? 'rejected' : (interest.status || 'pending'),
    direction,
    isRecipient,
    isSender,
    fromProfile: fromProfRaw ? sanitizeMatrimonyProfileForViewer(fromProfRaw, db, viewerUser) : null,
    toProfile: toProfRaw ? sanitizeMatrimonyProfileForViewer(toProfRaw, db, viewerUser) : null,
  };
}

// Interests Management (Authenticated & scoped to caller unless Company Admin)
app.get('/api/matrimony/interests', authenticate, (req, res) => {
  try {
    const db = readDb();
    const all = db.matrimonyInterests || [];
    const list = req.user?.role === 'company'
      ? all
      : (() => {
          const myProfileIds = new Set(
            (db.matrimonyProfiles || [])
              .filter((p) => isMatrimonyProfileOwner(p, req.user))
              .flatMap((p) => [p.id, p.matrimonyId])
              .filter(Boolean)
          );
          return all.filter((i) => (
            i.fromUserId === req.user?.id ||
            myProfileIds.has(i.fromProfileId) ||
            myProfileIds.has(i.toProfileId)
          ));
        })();
    res.json(list.map((i) => enrichMatrimonyInterest(i, db, req.user)));
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch interests' });
  }
});

app.post('/api/matrimony/interests', authenticate, (req, res) => {
  try {
    const db = readDb();
    if (!db.matrimonyInterests) db.matrimonyInterests = [];

    const { fromProfileId, toProfileId, message } = req.body;
    if (!fromProfileId || !toProfileId) {
      return res.status(400).json({ error: 'Sender and Recipient Profile IDs are required.' });
    }

    const allProfiles = db.matrimonyProfiles || [];
    const fromProf = allProfiles.find((p) => p.id === fromProfileId || p.matrimonyId === fromProfileId);
    const toProf = allProfiles.find((p) => p.id === toProfileId || p.matrimonyId === toProfileId);
    const fromIds = new Set([fromProfileId, fromProf?.id, fromProf?.matrimonyId].filter(Boolean));
    const toIds = new Set([toProfileId, toProf?.id, toProf?.matrimonyId].filter(Boolean));

    const sameProfile = [...fromIds].some((id) => toIds.has(id));
    if (sameProfile) {
      return res.status(400).json({ error: 'You cannot send an interest to your own profile.' });
    }

    const canonicalFromId = fromProf?.matrimonyId || fromProf?.id || fromProfileId;
    const canonicalToId = toProf?.matrimonyId || toProf?.id || toProfileId;

    const existingIdx = db.matrimonyInterests.findIndex(
      (i) => fromIds.has(i.fromProfileId) && toIds.has(i.toProfileId)
    );
    if (existingIdx >= 0) {
      const existing = db.matrimonyInterests[existingIdx];
      if (['rejected', 'declined', 'withdrawn', 'cancelled'].includes(existing.status)) {
        existing.status = 'pending';
        existing.message = message || existing.message || 'I am interested in your matrimony profile. Please connect with us.';
        existing.updatedAt = new Date().toISOString();
        writeDb(db);
        return res.json({
          success: true,
          message: 'Interest re-sent successfully',
          interest: enrichMatrimonyInterest(existing, db, req.user),
        });
      }
      return res.json({
        success: true,
        message: 'Interest already sent',
        interest: enrichMatrimonyInterest(existing, db, req.user),
      });
    }

    const newInterest = {
      id: 'int-' + uuidv4().substring(0, 8),
      fromUserId: req.user?.id || '',
      fromProfileId: canonicalFromId,
      toProfileId: canonicalToId,
      message: message || 'I am interested in your matrimony profile. Please connect with us.',
      status: 'pending',
      createdAt: new Date().toISOString(),
    };

    db.matrimonyInterests.push(newInterest);
    writeDb(db);

    res.status(201).json({
      success: true,
      message: 'Interest sent successfully',
      interest: enrichMatrimonyInterest(newInterest, db, req.user),
    });
  } catch (error) {
    res.status(500).json({ error: 'Failed to send interest' });
  }
});

app.post('/api/matrimony/interests/:id/status', authenticate, (req, res) => {
  try {
    const db = readDb();
    const index = (db.matrimonyInterests || []).findIndex(i => i.id === req.params.id);
    if (index === -1) {
      return res.status(404).json({ error: 'Interest request not found' });
    }

    const target = db.matrimonyInterests[index];
    const requestedRaw = String(req.body.status || '').trim().toLowerCase();
    const nextStatus =
      requestedRaw === 'accepted'
        ? 'accepted'
        : requestedRaw === 'rejected' || requestedRaw === 'declined'
        ? 'rejected'
        : requestedRaw === 'withdrawn' || requestedRaw === 'cancelled'
        ? 'withdrawn'
        : requestedRaw === 'pending'
        ? 'pending'
        : null;
    if (!nextStatus) {
      return res.status(400).json({ error: 'Invalid status. Allowed: accepted, rejected, withdrawn, pending.' });
    }

    if (req.user?.role !== 'company') {
      const myProfileIds = new Set(
        (db.matrimonyProfiles || [])
          .filter((p) => isMatrimonyProfileOwner(p, req.user))
          .flatMap((p) => [p.id, p.matrimonyId])
          .filter(Boolean)
      );
      const isRecipient = myProfileIds.has(target.toProfileId);
      const isSender = target.fromUserId === req.user?.id || myProfileIds.has(target.fromProfileId);
      if (!isRecipient && !isSender) {
        return res.status(403).json({ error: 'You are not authorized to update this interest request.' });
      }
      if ((nextStatus === 'accepted' || nextStatus === 'rejected') && !isRecipient) {
        return res.status(403).json({ error: 'Only the recipient of an interest request can accept or reject it.' });
      }
      if (nextStatus === 'withdrawn' && !isSender) {
        return res.status(403).json({ error: 'Only the sender can withdraw a sent interest request.' });
      }
    }

    db.matrimonyInterests[index].status = nextStatus;
    db.matrimonyInterests[index].updatedAt = new Date().toISOString();
    writeDb(db);

    res.json({
      success: true,
      interest: enrichMatrimonyInterest(db.matrimonyInterests[index], db, req.user),
    });
  } catch (error) {
    res.status(500).json({ error: 'Failed to update interest status' });
  }
});

// Shortlist / Bookmarks (Authenticated, scoped to caller, enriched with profile & interest state)
app.get('/api/matrimony/shortlists', authenticate, (req, res) => {
  try {
    const db = readDb();
    const all = db.matrimonyShortlists || [];
    const list = req.user?.role === 'company' ? all : all.filter((s) => s.userId === req.user?.id);
    const allProfiles = db.matrimonyProfiles || [];
    const allInterests = db.matrimonyInterests || [];
    const myProfileIds = new Set(
      allProfiles
        .filter((p) => isMatrimonyProfileOwner(p, req.user))
        .flatMap((p) => [p.id, p.matrimonyId])
        .filter(Boolean)
    );

    const enriched = list.map((s) => {
      const profRaw = allProfiles.find((p) => p.id === s.profileId || p.matrimonyId === s.profileId) || null;
      const targetIds = new Set([s.profileId, profRaw?.id, profRaw?.matrimonyId].filter(Boolean));
      const matchedInt = allInterests.find((i) => {
        const touchesTarget = targetIds.has(i.fromProfileId) || targetIds.has(i.toProfileId);
        if (!touchesTarget) return false;
        return req.user?.role === 'company' || i.fromUserId === req.user?.id || myProfileIds.has(i.fromProfileId) || myProfileIds.has(i.toProfileId);
      });
      return {
        ...s,
        profile: profRaw ? sanitizeMatrimonyProfileForViewer(profRaw, db, req.user) : null,
        interest: matchedInt ? enrichMatrimonyInterest(matchedInt, db, req.user) : null,
      };
    });
    res.json(enriched);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch shortlists' });
  }
});

app.post('/api/matrimony/shortlists/toggle', authenticate, (req, res) => {
  try {
    const db = readDb();
    if (!db.matrimonyShortlists) db.matrimonyShortlists = [];

    const { profileId } = req.body;
    if (!profileId) {
      return res.status(400).json({ error: 'Profile ID required' });
    }

    const prof = (db.matrimonyProfiles || []).find((p) => p.id === profileId || p.matrimonyId === profileId);
    const targetIds = new Set([profileId, prof?.id, prof?.matrimonyId].filter(Boolean));
    const canonicalId = prof?.matrimonyId || prof?.id || profileId;

    const effectiveUserId = req.user.id;
    const index = db.matrimonyShortlists.findIndex((s) => s.userId === effectiveUserId && targetIds.has(s.profileId));

    let isShortlisted = false;
    if (index >= 0) {
      db.matrimonyShortlists.splice(index, 1);
      isShortlisted = false;
    } else {
      db.matrimonyShortlists.push({
        id: 'short-' + uuidv4().substring(0, 8),
        userId: effectiveUserId,
        profileId: canonicalId,
        createdAt: new Date().toISOString(),
      });
      isShortlisted = true;
    }

    writeDb(db);
    res.json({ success: true, isShortlisted });
  } catch (error) {
    res.status(500).json({ error: 'Failed to toggle shortlist' });
  }
});

// ============================================================================
// MATRIMONY FULL-SUITE APIs (Rollout Gate, Direct Register, Privacy, Unlocks,
// Featured Boost, Moderation Reports & Super Admin Analytics)
// ============================================================================
const DEFAULT_MATRIMONY_SETTINGS = {
  publicEnabled: false, // Super Admin ONLY until explicitly turned ON
  requireAdminApproval: false,
  freeMonthlyInterests: 5,
  freeContactUnlocks: 2,
  contactUnlockPrice: 99,
  astrologerCommissionPct: 20,
  updatedAt: null,
};

function getMatrimonySettingsFromDb(db) {
  const stored = (db.company && db.company.matrimonySettings) ? db.company.matrimonySettings : {};
  return { ...DEFAULT_MATRIMONY_SETTINGS, ...stored };
}

// Public / Authenticated: Check if Matrimony is live for all users (Super Admin always has access)
app.get('/api/matrimony/settings', (req, res) => {
  try {
    const db = readDb();
    res.json({ settings: getMatrimonySettingsFromDb(db) });
  } catch (error) {
    res.status(500).json({ error: 'Failed to load matrimony settings' });
  }
});

// Super Admin ONLY: Update Matrimony Rollout Gate & Monetization Settings
app.put('/api/company/matrimony/settings', authenticate, (req, res) => {
  const authCtx = requireCompanyAccess(req, res, { superAdminOnly: true });
  if (!authCtx) return;
  const { db } = authCtx;
  if (!db.company) db.company = {};
  const prev = getMatrimonySettingsFromDb(db);
  const next = {
    ...prev,
    publicEnabled: req.body.publicEnabled !== undefined ? Boolean(req.body.publicEnabled) : prev.publicEnabled,
    requireAdminApproval: req.body.requireAdminApproval !== undefined ? Boolean(req.body.requireAdminApproval) : prev.requireAdminApproval,
    freeMonthlyInterests: req.body.freeMonthlyInterests !== undefined ? Math.max(0, Number(req.body.freeMonthlyInterests) || 0) : prev.freeMonthlyInterests,
    freeContactUnlocks: req.body.freeContactUnlocks !== undefined ? Math.max(0, Number(req.body.freeContactUnlocks) || 0) : prev.freeContactUnlocks,
    contactUnlockPrice: req.body.contactUnlockPrice !== undefined ? Math.max(0, Number(req.body.contactUnlockPrice) || 0) : prev.contactUnlockPrice,
    astrologerCommissionPct: req.body.astrologerCommissionPct !== undefined ? Math.min(50, Math.max(0, Number(req.body.astrologerCommissionPct) || 0)) : prev.astrologerCommissionPct,
    updatedAt: new Date().toISOString(),
  };
  db.company.matrimonySettings = next;
  logPortalActivity(db, {
    actorRole: 'company',
    actorName: req.user?.name || 'Super Admin',
    category: 'MATRIMONY',
    action: next.publicEnabled ? 'MATRIMONY_PUBLIC_ENABLED' : 'MATRIMONY_SUPERADMIN_ONLY',
    status: 'INFO',
    details: `Matrimony rollout set to ${next.publicEnabled ? 'LIVE FOR ALL USERS' : 'SUPER ADMIN ONLY'} (Free Interests: ${next.freeMonthlyInterests}, Astrologer Comm: ${next.astrologerCommissionPct}%)`,
  });
  writeDb(db);
  res.json({ success: true, settings: next });
});

// Super Admin & Astrologer Assisted: Direct Register Bride/Groom Profile
app.post('/api/company/matrimony/direct-register', authenticate, (req, res) => {
  const isCompany = req.user?.role === 'company';
  const isAstrologer = req.user?.role === 'astrologer';
  if (!isCompany && !isAstrologer) {
    return res.status(403).json({ error: 'Only Super Admin or Astrologers can direct-register matrimony profiles.' });
  }
  try {
    const db = readDb();
    if (!db.matrimonyProfiles) db.matrimonyProfiles = [];
    const body = req.body || {};
    const fullName = String(body.fullName || body.name || '').trim();
    const gender = String(body.gender || 'female').toLowerCase() === 'male' ? 'male' : 'female';
    const mobile = String(body.mobile || '').replace(/\D/g, '').slice(-10);
    if (!fullName || mobile.length !== 10) {
      return res.status(400).json({ error: 'Candidate Full Name and 10-digit mobile number are required.' });
    }

    const matId = 'AJM-' + Math.floor(10000 + Math.random() * 90000);
    const dob = body.dob || '';
    const age = dob ? calculateMatrimonyAge(dob) : (Number(body.age) || 25);
    const isVerified = isCompany ? Boolean(body.autoVerify !== false) : false;

    const newProfile = {
      id: matId,
      matrimonyId: matId,
      fullName,
      name: fullName,
      gender,
      profileType: gender === 'male' ? 'Groom' : 'Bride',
      dob,
      tob: body.tob || '09:00',
      birthTime: body.tob || body.birthTime || '09:00',
      pob: body.pob || body.city || 'Chennai, Tamil Nadu',
      birthPlace: body.pob || body.birthPlace || body.city || 'Chennai, Tamil Nadu',
      ...(Number.isFinite(Number(body.lat)) ? { lat: Number(body.lat) } : {}),
      ...(Number.isFinite(Number(body.lon)) ? { lon: Number(body.lon) } : {}),
      ...(Number.isFinite(Number(body.utcOffset)) ? { utcOffset: Number(body.utcOffset) } : {}),
      age,
      height: body.height || "5'5\"",
      maritalStatus: body.maritalStatus || 'Never Married',
      religion: body.religion || 'Hindu',
      caste: body.caste || '',
      subCaste: body.subCaste || '',
      gotra: body.gotra || '',
      kulam: body.kulam || '',
      kuladeivam: body.kuladeivam || '',
      rasi: body.rasi || '',
      nakshatra: body.nakshatra || '',
      starNakshatra: body.nakshatra || '',
      padam: body.padam || '',
      lagnam: body.lagnam || '',
      chevvaiDosham: body.chevvaiDosham || 'No',
      rahuKetuDosham: body.rahuKetuDosham || 'No',
      education: body.education || '',
      occupation: body.occupation || '',
      annualIncome: body.annualIncome || '',
      city: body.city || '',
      workLocation: body.city || '',
      state: body.state || 'Tamil Nadu',
      country: body.country || 'India',
      fatherName: body.fatherName || '',
      motherName: body.motherName || '',
      aboutMe: body.aboutMe || '',
      mobile,
      contact: { mobile, whatsapp: body.whatsapp || mobile },
      primaryPhotoUrl: resolveCanonicalMatrimonyPhoto(body),
      photoUrl: resolveCanonicalMatrimonyPhoto(body),
      primaryPhoto: resolveCanonicalMatrimonyPhoto(body),
      photoPrivacy: body.photoPrivacy || 'public', // 'public' | 'blur_until_accepted'
      contactPrivacy: body.contactPrivacy || 'accepted_or_unlocked', // 'public' | 'accepted_or_unlocked'
      status: 'active', // 'active' | 'paused' | 'married' | 'suspended'
      isVerified,
      isFeatured: Boolean(isCompany && body.isFeatured),
      account: {
        isVerified,
        createdByRole: req.user.role,
        createdById: req.user.id,
        referredByAstrologerId: isAstrologer ? req.user.id : (body.referredByAstrologerId || null),
        referredByCode: body.referredByCode || (isAstrologer ? req.user.referralCode : null) || null,
      },
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    newProfile.completeness = calculateMatrimonyCompleteness(newProfile);

    db.matrimonyProfiles.unshift(newProfile);
    logPortalActivity(db, {
      actorRole: req.user.role,
      actorName: req.user.name || 'Super Admin',
      category: 'MATRIMONY',
      action: 'MATRIMONY_DIRECT_REGISTER',
      status: 'SUCCESS',
      details: `Registered ${newProfile.profileType} profile ${fullName} (${matId}, +91 ${mobile})`,
    });
    writeDb(db);
    res.status(201).json({ success: true, profile: newProfile });
  } catch (error) {
    res.status(500).json({ error: 'Failed to direct-register matrimony profile: ' + error.message });
  }
});

// Super Admin: Toggle Featured / Boost Badge on a Matrimony Profile
app.put('/api/company/matrimony/:id/feature', authenticate, (req, res) => {
  const authCtx = requireCompanyAccess(req, res);
  if (!authCtx) return;
  const { db } = authCtx;
  const profile = (db.matrimonyProfiles || []).find((p) => p.id === req.params.id);
  if (!profile) return res.status(404).json({ error: 'Matrimony profile not found' });
  profile.isFeatured = req.body.isFeatured !== undefined ? Boolean(req.body.isFeatured) : !profile.isFeatured;
  profile.updatedAt = new Date().toISOString();
  writeDb(db);
  res.json({ success: true, profile });
});

// Super Admin: Update Matrimony Profile Status (active | paused | married | suspended)
app.put('/api/company/matrimony/:id/status', authenticate, (req, res) => {
  const authCtx = requireCompanyAccess(req, res);
  if (!authCtx) return;
  const { db } = authCtx;
  const profile = (db.matrimonyProfiles || []).find((p) => p.id === req.params.id);
  if (!profile) return res.status(404).json({ error: 'Matrimony profile not found' });
  const allowed = ['active', 'paused', 'married', 'suspended'];
  const nextStatus = String(req.body.status || 'active').toLowerCase();
  if (!allowed.includes(nextStatus)) {
    return res.status(400).json({ error: 'Invalid status' });
  }
  profile.status = nextStatus;
  profile.updatedAt = new Date().toISOString();
  writeDb(db);
  res.json({ success: true, profile });
});

// Profile Owner or Super Admin: Delete Matrimony Profile
app.delete('/api/matrimony/profiles/:id', authenticate, (req, res) => {
  try {
    const db = readDb();
    const { id } = req.params;
    const profiles = db.matrimonyProfiles || [];
    const target = profiles.find((p) => p.id === id || p.matrimonyId === id);
    if (!target) {
      return res.status(404).json({ error: 'Matrimony profile not found' });
    }
    const isAdmin = req.user?.role === 'company';
    const userMob = String(req.user?.mobile || '').replace(/\D/g, '').slice(-10);
    const targetMob = String(target.mobile || target.contact?.mobile || '').replace(/\D/g, '').slice(-10);
    const isOwner =
      (req.user?.id && (target.clientId === req.user.id || target.userId === req.user.id || target.account?.createdById === req.user.id)) ||
      (userMob && targetMob && userMob === targetMob) ||
      (req.user?.mobile && (target.mobile === req.user.mobile || target.contact?.mobile === req.user.mobile));

    if (!isAdmin && !isOwner) {
      return res.status(403).json({ error: 'You are not authorized to delete this matrimony profile.' });
    }

    db.matrimonyProfiles = profiles.filter((p) => p.id !== target.id && p.matrimonyId !== target.id);
    if (Array.isArray(db.matrimonyInterests)) {
      db.matrimonyInterests = db.matrimonyInterests.filter((i) => i.fromProfileId !== target.id && i.toProfileId !== target.id);
    }
    if (Array.isArray(db.matrimonyShortlists)) {
      db.matrimonyShortlists = db.matrimonyShortlists.filter((s) => s.profileId !== target.id);
    }
    logPortalActivity(db, {
      actorRole: req.user?.role || 'client',
      actorName: req.user?.name || req.user?.mobile || 'User',
      category: 'MATRIMONY',
      action: 'MATRIMONY_PROFILE_DELETED',
      status: 'INFO',
      details: `Deleted matrimony profile ${target.fullName || target.name || target.id} (${target.id})`,
    });
    writeDb(db);
    res.json({ success: true, message: 'Matrimony profile deleted successfully' });
  } catch (error) {
    res.status(500).json({ error: 'Failed to delete matrimony profile' });
  }
});

// Profile Owner or Super Admin: Update Profile Visibility, Photo & Contact Privacy + Active/Paused/Married Status
app.put('/api/matrimony/profiles/:id/privacy', authenticate, (req, res) => {
  try {
    const db = readDb();
    const profile = (db.matrimonyProfiles || []).find((p) => p.id === req.params.id || p.matrimonyId === req.params.id);
    if (!profile) return res.status(404).json({ error: 'Matrimony profile not found' });
    if (!isMatrimonyProfileOwner(profile, req.user)) {
      return res.status(403).json({ error: 'You are not authorized to update privacy settings for this profile.' });
    }
    applyCanonicalMatrimonyPrivacy(profile, req.body || {});
    if (req.body.status && ['active', 'paused', 'married'].includes(req.body.status)) {
      profile.status = req.body.status;
      profile.accountStatus = req.body.status === 'active' ? 'Active' : (req.body.status === 'paused' ? 'Paused' : 'Married');
    }
    profile.updatedAt = new Date().toISOString();
    writeDb(db);
    res.json({ success: true, profile });
  } catch (error) {
    res.status(500).json({ error: 'Failed to update privacy settings' });
  }
});

// Contact Unlocks Management (tracks unlocked candidate contacts per viewer)
app.get('/api/matrimony/unlocks', authenticate, (req, res) => {
  try {
    const db = readDb();
    const viewerId = req.user?.role === 'company' && req.query.userId ? req.query.userId : (req.user?.id || 'default');
    const list = (db.matrimonyUnlocks || []).filter((u) => u.viewerId === viewerId);
    res.json({ unlocks: list });
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch contact unlocks' });
  }
});

app.post('/api/matrimony/unlocks', authenticate, (req, res) => {
  try {
    const db = readDb();
    if (!db.matrimonyUnlocks) db.matrimonyUnlocks = [];
    const viewerId = req.user?.id || 'default';
    const { profileId } = req.body;
    if (!profileId) return res.status(400).json({ error: 'profileId is required' });

    const profile = (db.matrimonyProfiles || []).find((p) => p.id === profileId || p.matrimonyId === profileId);
    if (!profile) return res.status(404).json({ error: 'Candidate profile not found' });

    const targetIds = new Set([profile.id, profile.matrimonyId].filter(Boolean));
    const canonicalProfileId = profile.matrimonyId || profile.id;

    // If contact is ALREADY public, owned, or unlocked via accepted interest, return directly without consuming an unlock credit
    if (canViewerSeeMatrimonyContact(profile, db, req.user)) {
      return res.json({
        success: true,
        alreadyUnlocked: true,
        isPublicContact: resolveContactPrivacy(profile) === 'public' && resolveProfileVisibility(profile) !== 'Private',
        contact: {
          mobile: profile.mobile || profile.contact?.mobile || '',
          whatsapp: profile.whatsappNumber || profile.contact?.whatsapp || profile.mobile || '',
          email: profile.email || profile.contact?.email || '',
        },
      });
    }

    const existing = db.matrimonyUnlocks.find((u) => u.viewerId === viewerId && (targetIds.has(u.profileId) || targetIds.has(u.internalProfileId)));
    if (existing) {
      return res.json({
        success: true,
        alreadyUnlocked: true,
        unlock: existing,
        contact: {
          mobile: profile.mobile || profile.contact?.mobile || '',
          whatsapp: profile.whatsappNumber || profile.contact?.whatsapp || profile.mobile || '',
          email: profile.email || profile.contact?.email || '',
        },
      });
    }

    const isSuperAdmin = req.user?.role === 'company';
    const settings = getMatrimonySettingsFromDb(db);
    const usedCount = db.matrimonyUnlocks.filter((u) => u.viewerId === viewerId).length;
    if (!isSuperAdmin && settings.freeContactUnlocks > 0 && usedCount >= settings.freeContactUnlocks) {
      // Allow if mutual interest with THIS viewer is accepted
      const viewerProfileIds = new Set(
        (db.matrimonyProfiles || [])
          .filter((p) => isMatrimonyProfileOwner(p, req.user))
          .flatMap((p) => [p.id, p.matrimonyId])
          .filter(Boolean)
      );
      const acceptedInterest = (db.matrimonyInterests || []).find((i) => {
        if (i.status !== 'accepted') return false;
        const touchesTarget = targetIds.has(i.fromProfileId) || targetIds.has(i.toProfileId);
        const touchesViewer = viewerProfileIds.has(i.fromProfileId) || viewerProfileIds.has(i.toProfileId) || i.fromUserId === viewerId;
        return touchesTarget && touchesViewer;
      });
      if (!acceptedInterest) {
        return res.status(403).json({
          error: `Contact unlock limit (${settings.freeContactUnlocks}) reached. Upgrade your Matrimony plan or wait for mutual interest acceptance.`,
        });
      }
    }

    const newUnlock = {
      id: 'unl-' + uuidv4().substring(0, 8),
      viewerId,
      viewerRole: req.user?.role || 'client',
      profileId: canonicalProfileId,
      internalProfileId: profile.id,
      createdAt: new Date().toISOString(),
    };
    db.matrimonyUnlocks.push(newUnlock);
    writeDb(db);
    res.status(201).json({
      success: true,
      unlock: newUnlock,
      contact: {
        mobile: profile.mobile || profile.contact?.mobile || '',
        whatsapp: profile.whatsappNumber || profile.contact?.whatsapp || profile.mobile || '',
        email: profile.email || profile.contact?.email || '',
      },
    });
  } catch (error) {
    res.status(500).json({ error: 'Failed to unlock contact' });
  }
});

// Report Suspicious / Spam Profile (Moderation Queue)
app.post('/api/matrimony/profiles/:id/report', authenticate, (req, res) => {
  try {
    const db = readDb();
    if (!db.matrimonyReports) db.matrimonyReports = [];
    const profile = (db.matrimonyProfiles || []).find((p) => p.id === req.params.id);
    if (!profile) return res.status(404).json({ error: 'Profile not found' });

    const report = {
      id: 'mrep-' + uuidv4().substring(0, 8),
      profileId: profile.id,
      profileName: profile.fullName || profile.name || 'Candidate',
      reporterId: req.user?.id || 'anonymous',
      reporterName: req.user?.name || req.user?.mobile || 'User',
      reason: String(req.body.reason || 'Suspicious / Fake Details').trim(),
      status: 'open',
      createdAt: new Date().toISOString(),
    };
    db.matrimonyReports.unshift(report);
    writeDb(db);
    res.status(201).json({ success: true, report });
  } catch (error) {
    res.status(500).json({ error: 'Failed to submit profile report' });
  }
});

app.put('/api/company/matrimony/reports/:id/resolve', authenticate, (req, res) => {
  const authCtx = requireCompanyAccess(req, res);
  if (!authCtx) return;
  const { db } = authCtx;
  const report = (db.matrimonyReports || []).find((r) => r.id === req.params.id);
  if (!report) return res.status(404).json({ error: 'Report not found' });
  report.status = req.body.status || 'resolved';
  report.resolvedAt = new Date().toISOString();
  writeDb(db);
  res.json({ success: true, report });
});

// Super Admin: Full Matrimony Analytics & Moderation Summary
app.get('/api/company/matrimony/analytics', authenticate, (req, res) => {
  const authCtx = requireCompanyAccess(req, res);
  if (!authCtx) return;
  const { db } = authCtx;
  const profiles = db.matrimonyProfiles || [];
  const interests = db.matrimonyInterests || [];
  const unlocks = db.matrimonyUnlocks || [];
  const reports = db.matrimonyReports || [];
  const settings = getMatrimonySettingsFromDb(db);

  const brides = profiles.filter((p) => (p.profileType || p.gender || '').toLowerCase().includes('bride') || p.gender === 'female').length;
  const grooms = profiles.filter((p) => (p.profileType || p.gender || '').toLowerCase().includes('groom') || p.gender === 'male').length;
  const verified = profiles.filter((p) => p.isVerified || p.account?.isVerified).length;
  const featured = profiles.filter((p) => p.isFeatured).length;
  const married = profiles.filter((p) => p.status === 'married').length;
  const paused = profiles.filter((p) => p.status === 'paused' || p.status === 'suspended').length;
  const astrologerReferred = profiles.filter((p) => p.account?.referredByAstrologerId || p.account?.referredByCode).length;

  res.json({
    settings,
    kpis: {
      totalProfiles: profiles.length,
      brides,
      grooms,
      verified,
      verifiedPct: profiles.length > 0 ? Math.round((verified / profiles.length) * 100) : 0,
      featured,
      active: profiles.length - married - paused,
      married,
      paused,
      astrologerReferred,
      totalInterests: interests.length,
      acceptedInterests: interests.filter((i) => i.status === 'accepted').length,
      pendingInterests: interests.filter((i) => i.status === 'pending').length,
      totalUnlocks: unlocks.length,
      openReports: reports.filter((r) => r.status === 'open').length,
    },
    reports: reports.slice(0, 30),
  });
});

const PROTECTED_LIBRARY_BOOKS = {
  'astrojit-hora-shastra': 'astrojit-hora-shastra.pdf',
  'astrojit-phaladeepika': 'astrojit-phaladeepika.pdf',
  'astrojit-brihat-jataka': 'astrojit-brihat-jataka.pdf',
  'astrojit-pada-analysis': 'astrojit-pada-analysis.pdf',
};

app.get('/api/library/books/:bookId', authenticate, (req, res) => {
  const filename = PROTECTED_LIBRARY_BOOKS[req.params.bookId];
  if (!filename) {
    return res.status(404).json({ error: 'Book not found' });
  }
  const filePath = path.join(__dirname, 'protected_books', filename);
  if (!fs.existsSync(filePath)) {
    return res.status(404).json({ error: 'Book file missing on server' });
  }
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', 'inline');
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, private');
  res.setHeader('Pragma', 'no-cache');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  logActivity({
    actorId: req.user.id,
    actorName: req.user.name || 'Member',
    actorRole: req.user.role,
    action: 'OPEN_PROTECTED_BOOK',
    module: 'library',
    severity: 'info',
    targetId: req.params.bookId,
    summary: `Opened protected library book: ${req.params.bookId}`,
    ip: req.ip,
  });
  return fs.createReadStream(filePath).pipe(res);
});

// --------------------------------------------------------------------------
// ASTROLOGER VLOGS, VIDEOS & INSIGHTS FEED
// --------------------------------------------------------------------------
const VLOG_UPLOAD_DIR = path.join(__dirname, 'uploads', 'vlogs');
if (!fs.existsSync(VLOG_UPLOAD_DIR)) {
  fs.mkdirSync(VLOG_UPLOAD_DIR, { recursive: true });
}

app.post(
  '/api/vlogs/upload-video',
  authenticate,
  express.raw({ type: ['video/*', 'application/octet-stream'], limit: '100mb' }),
  (req, res) => {
    if (req.user.role !== 'astrologer' && req.user.role !== 'company') {
      return res.status(403).json({ error: 'Only astrologers or admins can upload videos' });
    }
    try {
      const buf = req.body;
      if (!Buffer.isBuffer(buf) || buf.length === 0) {
        return res.status(400).json({ error: 'Empty video file' });
      }
      const origName = String(req.headers['x-filename'] || 'vlog.mp4').replace(/[^a-zA-Z0-9._-]/g, '_');
      const ext = path.extname(origName).toLowerCase();
      const allowedExt = ['.mp4', '.webm', '.ogg', '.mov', '.m4v'];
      const safeExt = allowedExt.includes(ext) ? ext : '.mp4';
      const storedName = `vlog_${Date.now()}_${Math.random().toString(36).slice(2, 7)}${safeExt}`;
      fs.writeFileSync(path.join(VLOG_UPLOAD_DIR, storedName), buf);
      return res.status(201).json({
        videoUrl: `/api/vlogs/media/${storedName}`,
        filename: storedName,
        sizeBytes: buf.length,
      });
    } catch (error) {
      return res.status(500).json({ error: 'Failed to save uploaded video' });
    }
  }
);

app.get('/api/vlogs/media/:filename', (req, res) => {
  const safeName = path.basename(req.params.filename || '');
  const filePath = path.join(VLOG_UPLOAD_DIR, safeName);
  if (!fs.existsSync(filePath)) {
    return res.status(404).json({ error: 'Video not found' });
  }
  const stat = fs.statSync(filePath);
  const fileSize = stat.size;
  const ext = path.extname(safeName).toLowerCase();
  const mime =
    ext === '.webm' ? 'video/webm' : ext === '.ogg' ? 'video/ogg' : ext === '.mov' ? 'video/quicktime' : 'video/mp4';

  const range = req.headers.range;
  if (range) {
    const parts = range.replace(/bytes=/, '').split('-');
    const start = parseInt(parts[0], 10);
    const end = parts[1] ? parseInt(parts[1], 10) : fileSize - 1;
    const chunkSize = end - start + 1;
    res.writeHead(206, {
      'Content-Range': `bytes ${start}-${end}/${fileSize}`,
      'Accept-Ranges': 'bytes',
      'Content-Length': chunkSize,
      'Content-Type': mime,
    });
    return fs.createReadStream(filePath, { start, end }).pipe(res);
  }
  res.writeHead(200, {
    'Content-Length': fileSize,
    'Content-Type': mime,
    'Accept-Ranges': 'bytes',
  });
  return fs.createReadStream(filePath).pipe(res);
});

app.get('/api/vlogs', (req, res) => {
  try {
    const db = readDb();
    let vlogs = Array.isArray(db.vlogs) ? db.vlogs : [];
    const { category, authorId } = req.query || {};
    if (category && category !== 'all') {
      vlogs = vlogs.filter((v) => v.category === category);
    }
    if (authorId) {
      vlogs = vlogs.filter((v) => v.authorId === authorId);
    }
    const sorted = [...vlogs].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    res.json({ vlogs: sorted });
  } catch (error) {
    res.status(500).json({ error: 'Failed to load vlogs' });
  }
});

app.post('/api/vlogs', authenticate, (req, res) => {
  if (req.user.role !== 'astrologer' && req.user.role !== 'company') {
    return res.status(403).json({ error: 'Only astrologers or admins can publish vlogs' });
  }
  try {
    const {
      title,
      titleTa,
      description,
      descriptionTa,
      category = 'general',
      postType = 'video',
      videoUrl = '',
      duration = '',
      language = 'Both',
      targetRasi = 'All',
    } = req.body || {};

    if (!title || !String(title).trim()) {
      return res.status(400).json({ error: 'Title is required' });
    }
    if (!description || !String(description).trim()) {
      return res.status(400).json({ error: 'Description is required' });
    }

    const db = readDb();
    if (!Array.isArray(db.vlogs)) db.vlogs = [];

    const author = (db.users || []).find((u) => u.id === req.user.id);
    const vlog = {
      id: `vlog_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      title: String(title).trim(),
      titleTa: String(titleTa || title).trim(),
      description: String(description).trim(),
      descriptionTa: String(descriptionTa || description).trim(),
      category: String(category).trim(),
      postType: postType === 'article' ? 'article' : 'video',
      videoUrl: String(videoUrl || '').trim(),
      duration: String(duration || '').trim(),
      language: String(language || 'Both'),
      targetRasi: String(targetRasi || 'All'),
      authorId: req.user.id,
      authorName: author?.name || req.user.name || 'AstroJit Astrologer',
      authorCity: author?.city || 'Tamil Nadu',
      likedBy: [],
      likes: 0,
      createdAt: new Date().toISOString(),
    };

    db.vlogs.unshift(vlog);
    logActivity({
      actorId: req.user.id,
      actorName: vlog.authorName,
      actorRole: req.user.role,
      action: 'PUBLISH_VLOG',
      module: 'vlogs',
      severity: 'success',
      targetId: vlog.id,
      summary: `Published ${vlog.postType}: "${vlog.title}"`,
      ip: req.ip,
    }, db);
    writeDb(db);
    res.status(201).json({ vlog });
  } catch (error) {
    res.status(500).json({ error: 'Failed to publish vlog' });
  }
});

app.post('/api/vlogs/:id/like', authenticate, (req, res) => {
  try {
    const db = readDb();
    if (!Array.isArray(db.vlogs)) db.vlogs = [];
    const idx = db.vlogs.findIndex((v) => v.id === req.params.id);
    if (idx === -1) return res.status(404).json({ error: 'Vlog not found' });

    const vlog = db.vlogs[idx];
    if (!Array.isArray(vlog.likedBy)) vlog.likedBy = [];
    const userIdx = vlog.likedBy.indexOf(req.user.id);
    if (userIdx === -1) {
      vlog.likedBy.push(req.user.id);
    } else {
      vlog.likedBy.splice(userIdx, 1);
    }
    vlog.likes = vlog.likedBy.length;
    writeDb(db);
    res.json({ vlog });
  } catch (error) {
    res.status(500).json({ error: 'Failed to toggle like' });
  }
});

app.delete('/api/vlogs/:id', authenticate, (req, res) => {
  try {
    const db = readDb();
    if (!Array.isArray(db.vlogs)) db.vlogs = [];
    const idx = db.vlogs.findIndex((v) => v.id === req.params.id);
    if (idx === -1) return res.status(404).json({ error: 'Vlog not found' });

    const vlog = db.vlogs[idx];
    if (vlog.authorId !== req.user.id && req.user.role !== 'company') {
      return res.status(403).json({ error: 'Not authorized to delete this post' });
    }
    db.vlogs.splice(idx, 1);
    writeDb(db);
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: 'Failed to delete vlog' });
  }
});

// Company Admin / Super Admin: Activity Logs
app.get('/api/company/activity-logs', authenticate, (req, res) => {
  const authCtx = requireCompanyAccess(req, res);
  if (!authCtx) return;
  try {
    const { db } = authCtx;
    const allLogs = Array.isArray(db.activityLogs) ? db.activityLogs : [];
    const sectionCounts = allLogs.reduce((acc, item) => {
      const mod = item.module || 'general';
      acc[mod] = (acc[mod] || 0) + 1;
      return acc;
    }, {});
    let logs = allLogs;
    const { module, role, severity, limit = 2000 } = req.query || {};
    if (module && module !== 'all') logs = logs.filter((l) => l.module === module);
    if (role && role !== 'all') logs = logs.filter((l) => l.actorRole === role);
    if (severity && severity !== 'all') logs = logs.filter((l) => l.severity === severity);
    const max = Math.min(10000, Math.max(10, parseInt(limit, 10) || 2000));
    res.json({ logs: logs.slice(0, max), total: logs.length, totalAll: allLogs.length, sectionCounts, retentionMonths: 6 });
  } catch (error) {
    res.status(500).json({ error: 'Failed to load activity logs' });
  }
});

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', platform: 'Astrojit', timestamp: new Date().toISOString() });
});

// --------------------------------------------------------------------------
// SPONSORED ADS & ADMIN AD MANAGER
// --------------------------------------------------------------------------
app.get('/api/ads', (req, res) => {
  try {
    const db = readDb();
    let ads = Array.isArray(db.ads) ? db.ads.filter((a) => a.isActive !== false) : [];
    const { placement, role } = req.query || {};
    if (placement && placement !== 'all') {
      ads = ads.filter((a) => a.placement === 'all' || a.placement === placement);
    }
    if (role && role !== 'all') {
      ads = ads.filter((a) => a.targetRole === 'all' || a.targetRole === role);
    }
    res.json({ ads });
  } catch (error) {
    res.status(500).json({ error: 'Failed to load ads' });
  }
});

app.post('/api/ads/:id/track', (req, res) => {
  try {
    const { type } = req.body || {};
    const db = readDb();
    if (!Array.isArray(db.ads)) return res.json({ ok: true });
    const idx = db.ads.findIndex((a) => a.id === req.params.id);
    if (idx === -1) return res.status(404).json({ error: 'Ad not found' });
    if (type === 'click') db.ads[idx].clicks = (db.ads[idx].clicks || 0) + 1;
    else db.ads[idx].impressions = (db.ads[idx].impressions || 0) + 1;
    writeDb(db);
    res.json({ ok: true });
  } catch {
    res.status(500).json({ error: 'Failed to track ad' });
  }
});

app.get('/api/company/ads', authenticate, (req, res) => {
  const authCtx = requireCompanyAccess(req, res);
  if (!authCtx) return;
  const { db } = authCtx;
  res.json({ ads: Array.isArray(db.ads) ? db.ads : [] });
});

app.post('/api/company/ads', authenticate, (req, res) => {
  const authCtx = requireCompanyAccess(req, res);
  if (!authCtx) return;
  try {
    const { db } = authCtx;
    const {
      title,
      subtitle = '',
      ctaText = 'Learn More',
      targetUrl = '#',
      placement = 'all',
      targetRole = 'all',
      category = 'Partner Sponsor',
      imageUrl = '',
      isActive = true,
    } = req.body || {};
    if (!title || !String(title).trim()) {
      return res.status(400).json({ error: 'Ad title is required' });
    }
    if (!Array.isArray(db.ads)) db.ads = [];
    const ad = {
      id: `ad_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      title: String(title).trim(),
      subtitle: String(subtitle).trim(),
      ctaText: String(ctaText || 'Learn More').trim(),
      targetUrl: String(targetUrl || '#').trim(),
      placement: String(placement || 'all'),
      targetRole: String(targetRole || 'all'),
      category: String(category || 'Partner Sponsor'),
      imageUrl: String(imageUrl || '').trim(),
      isActive: Boolean(isActive),
      impressions: 0,
      clicks: 0,
      createdAt: new Date().toISOString(),
    };
    db.ads.unshift(ad);
    logActivity({
      actorId: req.user.id,
      actorName: req.user.name || 'Admin',
      actorRole: req.user.role,
      action: 'CREATE_AD',
      module: 'admin',
      severity: 'info',
      targetId: ad.id,
      summary: `Created ad "${ad.title}" for placement: ${ad.placement}`,
      ip: req.ip,
    }, db);
    writeDb(db);
    res.status(201).json({ ad });
  } catch {
    res.status(500).json({ error: 'Failed to create ad' });
  }
});

app.patch('/api/company/ads/:id', authenticate, (req, res) => {
  const authCtx = requireCompanyAccess(req, res);
  if (!authCtx) return;
  try {
    const { db } = authCtx;
    if (!Array.isArray(db.ads)) db.ads = [];
    const idx = db.ads.findIndex((a) => a.id === req.params.id);
    if (idx === -1) return res.status(404).json({ error: 'Ad not found' });
    const allowed = ['title', 'subtitle', 'ctaText', 'targetUrl', 'placement', 'targetRole', 'category', 'imageUrl', 'isActive'];
    allowed.forEach((k) => {
      if (req.body && req.body[k] !== undefined) db.ads[idx][k] = req.body[k];
    });
    writeDb(db);
    res.json({ ad: db.ads[idx] });
  } catch {
    res.status(500).json({ error: 'Failed to update ad' });
  }
});

app.delete('/api/company/ads/:id', authenticate, (req, res) => {
  const authCtx = requireCompanyAccess(req, res);
  if (!authCtx) return;
  try {
    const { db } = authCtx;
    if (!Array.isArray(db.ads)) db.ads = [];
    db.ads = db.ads.filter((a) => a.id !== req.params.id);
    logActivity({
      actorId: req.user.id,
      actorName: req.user.name || 'Admin',
      actorRole: req.user.role,
      action: 'DELETE_AD',
      module: 'admin',
      severity: 'warning',
      targetId: req.params.id,
      summary: `Deleted ad (${req.params.id})`,
      ip: req.ip,
    }, db);
    writeDb(db);
    res.json({ success: true });
  } catch {
    res.status(500).json({ error: 'Failed to delete ad' });
  }
});

// --------------------------------------------------------------------------
// PRIVATE PLATFORM FEEDBACK & SUPPORT DESK (User <-> Astrojit Admins Only)
// --------------------------------------------------------------------------
app.get('/api/feedback', authenticate, (req, res) => {
  try {
    const db = readDb();
    const all = Array.isArray(db.feedbacks) ? db.feedbacks : [];
    const isCompanyAdmin = req.user.role === 'company';
    const visible = isCompanyAdmin ? all : all.filter((f) => f.userId === req.user.id);
    const sorted = [...visible].sort(
      (a, b) => new Date(b.updatedAt || b.createdAt) - new Date(a.updatedAt || a.createdAt)
    );
    res.json({ feedbacks: sorted });
  } catch (error) {
    res.status(500).json({ error: 'Failed to load feedback' });
  }
});

app.post('/api/feedback', authenticate, (req, res) => {
  try {
    const { category = 'issue', module = 'general', subject, message } = req.body || {};
    if (!subject || !String(subject).trim()) {
      return res.status(400).json({ error: 'Subject is required' });
    }
    if (!message || !String(message).trim()) {
      return res.status(400).json({ error: 'Feedback message is required' });
    }
    const db = readDb();
    if (!Array.isArray(db.feedbacks)) db.feedbacks = [];
    const userObj = (db.users || []).find((u) => u.id === req.user.id);
    const now = new Date().toISOString();
    const ticket = {
      id: `fb_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      userId: req.user.id,
      userName: userObj?.name || req.user.name || 'AstroJit User',
      userRole: req.user.role,
      userEmail: userObj?.email || '',
      userMobile: userObj?.mobile || '',
      category: String(category),
      module: String(module),
      subject: String(subject).trim(),
      message: String(message).trim(),
      status: 'open',
      replies: [],
      createdAt: now,
      updatedAt: now,
    };
    db.feedbacks.unshift(ticket);
    logActivity({
      actorId: req.user.id,
      actorName: ticket.userName,
      actorRole: req.user.role,
      action: 'SUBMIT_FEEDBACK',
      module: 'feedback',
      severity: 'info',
      targetId: ticket.id,
      summary: `Submitted feedback: "${ticket.subject}"`,
      ip: req.ip,
    }, db);
    writeDb(db);
    res.status(201).json({ feedback: ticket });
  } catch (error) {
    res.status(500).json({ error: 'Failed to submit feedback' });
  }
});

app.post('/api/feedback/:id/reply', authenticate, (req, res) => {
  try {
    const { message, status } = req.body || {};
    if (!message || !String(message).trim()) {
      return res.status(400).json({ error: 'Reply message is required' });
    }
    const db = readDb();
    if (!Array.isArray(db.feedbacks)) db.feedbacks = [];
    const idx = db.feedbacks.findIndex((f) => f.id === req.params.id);
    if (idx === -1) return res.status(404).json({ error: 'Feedback not found' });

    const ticket = db.feedbacks[idx];
    const isCompanyAdmin = req.user.role === 'company';
    if (!isCompanyAdmin && ticket.userId !== req.user.id) {
      return res.status(403).json({ error: 'Access denied' });
    }

    if (!Array.isArray(ticket.replies)) ticket.replies = [];
    const reply = {
      id: `fbr_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      senderRole: isCompanyAdmin ? 'astrojit' : req.user.role,
      senderName: isCompanyAdmin ? 'Astrojit' : (ticket.userName || 'You'),
      message: String(message).trim(),
      createdAt: new Date().toISOString(),
    };
    ticket.replies.push(reply);
    if (isCompanyAdmin && status && ['open', 'in_progress', 'resolved'].includes(status)) {
      ticket.status = status;
    } else if (isCompanyAdmin && ticket.status === 'open') {
      ticket.status = 'in_progress';
    }
    ticket.updatedAt = new Date().toISOString();
    logActivity({
      actorId: req.user.id,
      actorName: isCompanyAdmin ? 'Astrojit' : ticket.userName,
      actorRole: req.user.role,
      action: isCompanyAdmin ? 'ADMIN_REPLY_FEEDBACK' : 'USER_REPLY_FEEDBACK',
      module: 'feedback',
      severity: 'success',
      targetId: ticket.id,
      summary: `${isCompanyAdmin ? 'Astrojit replied to' : 'User replied on'} "${ticket.subject}"`,
      ip: req.ip,
    }, db);
    writeDb(db);
    res.json({ feedback: ticket });
  } catch (error) {
    res.status(500).json({ error: 'Failed to send reply' });
  }
});

app.patch('/api/feedback/:id/status', authenticate, (req, res) => {
  if (req.user.role !== 'company') {
    return res.status(403).json({ error: 'Only company admins or super admins can update status' });
  }
  try {
    const { status } = req.body || {};
    if (!['open', 'in_progress', 'resolved'].includes(status)) {
      return res.status(400).json({ error: 'Invalid status' });
    }
    const db = readDb();
    if (!Array.isArray(db.feedbacks)) db.feedbacks = [];
    const idx = db.feedbacks.findIndex((f) => f.id === req.params.id);
    if (idx === -1) return res.status(404).json({ error: 'Feedback not found' });

    db.feedbacks[idx].status = status;
    db.feedbacks[idx].updatedAt = new Date().toISOString();
    writeDb(db);
    res.json({ feedback: db.feedbacks[idx] });
  } catch (error) {
    res.status(500).json({ error: 'Failed to update status' });
  }
});

// --------------------------------------------------------------------------
// HDFC SMARTGATEWAY PAYMENT INTEGRATION
// --------------------------------------------------------------------------
app.get('/api/payments/config', (req, res) => {
  const cfg = getHdfcConfig();
  res.json({
    gateway: 'HDFC SmartGateway',
    env: cfg.env,
    configured: cfg.configured,
    currency: 'INR'
  });
});

app.post('/api/payments/hdfc/create-session', authenticate, async (req, res) => {
  try {
    const {
      purpose = 'consultation',
      referenceId = '',
      amountInr,
      description = 'AstroJit Service Payment',
      returnUrl = ''
    } = req.body || {};

    const numAmount = Number(amountInr);
    if (!Number.isFinite(numAmount) || numAmount <= 0) {
      return res.status(400).json({ error: 'Valid positive amountInr is required' });
    }

    const db = readDb();
    if (!Array.isArray(db.payments)) db.payments = [];
    const userObj = (db.users || []).find((u) => u.id === req.user.id);
    const orderId = `AJ_${Date.now()}_${Math.floor(1000 + Math.random() * 9000)}`;

    const session = await createHdfcSession({
      orderId,
      amountInr: numAmount,
      customerId: req.user.id,
      customerEmail: userObj?.email || '',
      customerPhone: userObj?.mobile || '',
      firstName: userObj?.name || 'AstroJit Client',
      description,
      returnUrl
    });

    const now = new Date().toISOString();
    const record = {
      id: uuidv4(),
      orderId,
      gateway: 'hdfc_smartgateway',
      userId: req.user.id,
      userName: userObj?.name || '',
      userMobile: userObj?.mobile || '',
      purpose,
      referenceId,
      amountInr: Number(numAmount.toFixed(2)),
      currency: 'INR',
      status: 'created',
      sandboxMock: Boolean(session.sandboxMock),
      transactionId: null,
      createdAt: now,
      updatedAt: now
    };

    db.payments.push(record);
    logActivity({
      actorId: req.user.id,
      actorName: userObj?.name || 'User',
      actorRole: req.user.role,
      action: 'hdfc_session_created',
      module: 'payments',
      severity: 'info',
      targetId: orderId,
      summary: `HDFC payment session created for ${purpose} (₹${numAmount.toFixed(2)})`
    }, db);
    writeDb(db);

    res.json({
      orderId,
      paymentUrl: session.paymentUrl,
      sdkPayload: session.sdkPayload || null,
      sandboxMock: Boolean(session.sandboxMock),
      status: session.status,
      payment: record
    });
  } catch (error) {
    res.status(500).json({ error: error.message || 'Failed to create HDFC payment session' });
  }
});

app.post('/api/payments/hdfc/verify', authenticate, async (req, res) => {
  try {
    const { orderId } = req.body || {};
    if (!orderId) return res.status(400).json({ error: 'orderId is required' });

    const db = readDb();
    if (!Array.isArray(db.payments)) db.payments = [];
    const idx = db.payments.findIndex((p) => p.orderId === orderId && (p.userId === req.user.id || req.user.role === 'company'));
    if (idx === -1) return res.status(404).json({ error: 'Payment order not found' });

    const verification = await getHdfcOrderStatus(orderId, db.payments[idx].userId);
    const now = new Date().toISOString();

    db.payments[idx].status = verification.paid ? 'paid' : String(verification.status || 'failed').toLowerCase();
    db.payments[idx].transactionId = verification.transactionId || db.payments[idx].transactionId;
    db.payments[idx].paymentMethod = verification.paymentMethod || null;
    db.payments[idx].updatedAt = now;

    if (verification.paid && db.payments[idx].purpose === 'appointment' && db.payments[idx].referenceId && Array.isArray(db.appointments)) {
      const apptIdx = db.appointments.findIndex((a) => a.id === db.payments[idx].referenceId);
      if (apptIdx !== -1) {
        db.appointments[apptIdx].paymentStatus = 'paid';
        db.appointments[apptIdx].paymentOrderId = orderId;
        db.appointments[apptIdx].updatedAt = now;
      }
    }

    let subscriptionResult = null;
    if (verification.paid && db.payments[idx].purpose === 'subscription' && db.payments[idx].referenceId && !db.payments[idx].subscriptionActivated) {
      subscriptionResult = activateSubscriptionInDb(db, {
        userId: db.payments[idx].userId,
        userRole: db.payments[idx].userRole || req.user.role,
        planId: db.payments[idx].referenceId,
        couponCode: db.payments[idx].couponCode || '',
        paymentOrderId: orderId,
        paidAmountInr: db.payments[idx].amountInr,
      });
      if (subscriptionResult && !subscriptionResult.error) {
        db.payments[idx].subscriptionActivated = true;
      }
    }

    logActivity({
      actorId: req.user.id,
      actorName: db.payments[idx].userName || 'User',
      actorRole: req.user.role,
      action: verification.paid ? 'hdfc_payment_paid' : 'hdfc_payment_failed',
      module: 'payments',
      severity: verification.paid ? 'success' : 'warning',
      targetId: orderId,
      summary: `HDFC payment ${db.payments[idx].status} for ${db.payments[idx].purpose} (₹${db.payments[idx].amountInr})`
    }, db);

    writeDb(db);
    res.json({
      paid: Boolean(verification.paid),
      status: db.payments[idx].status,
      sandboxMock: Boolean(verification.sandboxMock),
      payment: db.payments[idx],
      subscription: subscriptionResult && !subscriptionResult.error ? subscriptionResult : null
    });
  } catch (error) {
    res.status(500).json({ error: error.message || 'Failed to verify HDFC payment' });
  }
});

app.post('/api/payments/hdfc/webhook', (req, res) => {
  try {
    const payload = req.body || {};
    const signature = req.headers['x-signature'] || payload.signature || '';
    const cfg = getHdfcConfig();

    if (cfg.configured && cfg.responseKey && !verifyHdfcSignature(payload, signature)) {
      return res.status(401).json({ error: 'Invalid HDFC webhook signature' });
    }

    const orderId = payload.order_id || payload?.content?.order?.order_id;
    const statusRaw = String(payload.status || payload?.content?.order?.status || '').toUpperCase();
    if (!orderId) return res.status(400).json({ error: 'Missing order_id' });

    const db = readDb();
    if (!Array.isArray(db.payments)) db.payments = [];
    const idx = db.payments.findIndex((p) => p.orderId === orderId);
    if (idx !== -1) {
      const isPaid = statusRaw === 'CHARGED';
      db.payments[idx].status = isPaid ? 'paid' : statusRaw.toLowerCase();
      db.payments[idx].transactionId = payload.txn_id || payload?.content?.order?.txn_id || db.payments[idx].transactionId;
      db.payments[idx].updatedAt = new Date().toISOString();
      if (isPaid && db.payments[idx].purpose === 'subscription' && db.payments[idx].referenceId && !db.payments[idx].subscriptionActivated) {
        const subRes = activateSubscriptionInDb(db, {
          userId: db.payments[idx].userId,
          userRole: db.payments[idx].userRole || 'client',
          planId: db.payments[idx].referenceId,
          couponCode: db.payments[idx].couponCode || '',
          paymentOrderId: orderId,
          paidAmountInr: db.payments[idx].amountInr,
        });
        if (subRes && !subRes.error) {
          db.payments[idx].subscriptionActivated = true;
        }
      }
      writeDb(db);
    }
    res.json({ received: true });
  } catch (error) {
    res.status(500).json({ error: 'Webhook processing failed' });
  }
});

app.get('/api/payments/my', authenticate, (req, res) => {
  try {
    const db = readDb();
    const list = (db.payments || []).filter((p) => p.userId === req.user.id || req.user.role === 'company');
    const sorted = [...list].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    res.json({ payments: sorted });
  } catch {
    res.status(500).json({ error: 'Failed to load payment history' });
  }
});

// --------------------------------------------------------------------------
// SUPER ADMIN EDITABLE SUBSCRIPTION PLANS
// --------------------------------------------------------------------------
const ALL_PLAN_MODULES = [
  'panchangam',
  'rasi-palan',
  'horoscope',
  'matchmaking',
  'muhurtham',
  'prasannam',
  'numerology',
  'medical',
  'career',
  'business',
  'finance',
  'education',
  'marriage-guidance',
  'vastu',
  'manaiyadi',
  'appointments',
  'search',
  'referred',
  'library',
  'matrimony',
  'shop',
];

const ALL_PLAN_SUBFEATURES = [
  'panchangam.sankalpam', 'panchangam.gocharam', 'panchangam.hora', 'panchangam.moon',
  'rasi-palan.daily', 'rasi-palan.share',
  'horoscope.screen', 'horoscope.onepage', 'horoscope.booklet',
  'horoscope.chart.D1', 'horoscope.chart.Bhava', 'horoscope.chart.Gocharam',
  'horoscope.chart.D2', 'horoscope.chart.D3', 'horoscope.chart.D4', 'horoscope.chart.D6',
  'horoscope.chart.D7', 'horoscope.chart.D8', 'horoscope.chart.D9', 'horoscope.chart.D10',
  'horoscope.chart.D12', 'horoscope.chart.D16', 'horoscope.chart.D20', 'horoscope.chart.D24',
  'horoscope.chart.D27', 'horoscope.chart.D30', 'horoscope.chart.D40', 'horoscope.chart.D45',
  'horoscope.chart.D60',
  'horoscope.planets', 'horoscope.sripati', 'horoscope.shadbala', 'horoscope.ashtakavarga',
  'horoscope.dasha', 'horoscope.hora', 'horoscope.shodashavarga',
  'matchmaking.tamil', 'matchmaking.ashtakoota', 'matchmaking.paavasamyam', 'matchmaking.chevvai',
  'matchmaking.rahu', 'matchmaking.puthrasthanam', 'matchmaking.paksha', 'matchmaking.mars_venus',
  'matchmaking.shashtashtagam', 'matchmaking.chandran', 'matchmaking.guru',
  'matchmaking.dasa_sandhi', 'matchmaking.matching_nakshatras', 'matchmaking.vainasigam', 'matchmaking.print',
  'muhurtham.marriage', 'muhurtham.grihapravesam', 'muhurtham.naming', 'muhurtham.vehicle', 'muhurtham.homam', 'muhurtham.tarachandra',
  'prasannam.jamakol', 'prasannam.print',
  'numerology.correction', 'numerology.child', 'numerology.vehicle', 'numerology.business', 'numerology.mobile_house', 'numerology.partner', 'numerology.forecast',
  'medical.prakriti', 'medical.dasha', 'medical.print',
  'career.suitability', 'career.d10', 'career.exams', 'career.timing', 'career.print',
  'business.structure', 'business.d10', 'business.credit_staff', 'business.timing', 'business.print',
  'finance.suitability', 'finance.d2_d4', 'finance.sectors', 'finance.timing', 'finance.print',
  'education.streams', 'education.d24', 'education.exams', 'education.timing', 'education.print',
  'marriage-guidance.readiness', 'marriage-guidance.timing', 'marriage-guidance.love_arranged', 'marriage-guidance.spouse', 'marriage-guidance.dosha_remedy', 'marriage-guidance.print', 'marriage-guidance.biodata',
  'vastu.mandala', 'vastu.audit', 'vastu.personal', 'vastu.days', 'vastu.print',
  'manaiyadi.dimensions', 'manaiyadi.aayadi', 'manaiyadi.counts', 'manaiyadi.table', 'manaiyadi.print',
  'appointments.video', 'appointments.booking',
  'search.history',
  'referred.crm',
  'library.slokas',
  'matrimony.portal',
  'shop.store',
];

const PRINT_LIMIT_KEYS = [
  { key: 'horoscopeOnePage', label: 'Horoscope 1-Page Print' },
  { key: 'horoscopeMultiPage', label: 'Horoscope Multi-Page Booklet' },
  { key: 'matchmaking', label: 'Marriage Matchmaking Print' },
  { key: 'panchangam', label: 'Daily Panchangam Print' },
  { key: 'muhurtham', label: 'Muhurtham Sheet Print' },
  { key: 'medical', label: 'Medical Astrology Print' },
  { key: 'career', label: 'Career Guidance Print' },
  { key: 'business', label: 'Business Guidance Print' },
  { key: 'finance', label: 'Finance & Investment Print' },
  { key: 'education', label: 'Education Guidance Print' },
  { key: 'marriageGuidance', label: 'Marriage Guidance Print' },
  { key: 'marriageBiodata', label: 'Marriage Biodata Print' },
  { key: 'vastu', label: 'Vastu Shastram Print' },
  { key: 'manaiyadi', label: 'Mana Adi Shastram Print' },
  { key: 'numerology', label: 'Numerology & Baby Naming Print' },
  { key: 'prasannam', label: 'Prasannam / Jamakol Print' },
  { key: 'registrationSlip', label: 'Client Registration Slip' },
];

const FEATURE_LIMIT_KEYS = [
  { key: 'medical', moduleId: 'medical', action: 'MEDICAL_ASTROLOGY_GENERATED', label: 'Medical Astrology' },
  { key: 'career', moduleId: 'career', action: 'CAREER_GUIDANCE_GENERATED', label: 'Career Guidance (D10)' },
  { key: 'business', moduleId: 'business', action: 'BUSINESS_GUIDANCE_GENERATED', label: 'Business Guidance' },
  { key: 'finance', moduleId: 'finance', action: 'FINANCE_GUIDANCE_GENERATED', label: 'Finance & Investment Guidance' },
  { key: 'education', moduleId: 'education', action: 'EDUCATION_GUIDANCE_GENERATED', label: 'Education Guidance (D24)' },
  { key: 'marriageGuidance', moduleId: 'marriage-guidance', action: 'MARRIAGE_GUIDANCE_GENERATED', label: 'Marriage Guidance (D9)' },
  { key: 'numerology', moduleId: 'numerology', action: 'NUMEROLOGY_GENERATED', label: 'Numerology & Baby Naming' },
  { key: 'manaiyadi', moduleId: 'manaiyadi', action: 'MANAIYADI_GENERATED', label: 'Mana Adi Shastram' },
  { key: 'prasannam', moduleId: 'prasannam', action: 'PRASANNAM_GENERATED', label: 'Prasannam (Jamakol)' },
];

const HOROSCOPE_FEATURE_LIMIT_KEYS = [
  { key: 'screen', subKey: 'horoscope.screen', label: 'Horoscope Screen View' },
  { key: 'onePagePrint', subKey: 'horoscope.onepage', label: '1-Page Patrika Print View' },
  { key: 'bookletPrint', subKey: 'horoscope.booklet', label: 'Multi-Page Booklet Print View' },
  { key: 'divisionalCharts', subKey: 'horoscope.chart.D1', label: 'Divisional Charts (D1–D60)' },
  { key: 'planets', subKey: 'horoscope.planets', label: 'Planetary Positions Table' },
  { key: 'dasha', subKey: 'horoscope.dasha', label: 'Vimshottari Dasha & Bhukti' },
  { key: 'sripati', subKey: 'horoscope.sripati', label: 'Sripati Bhava Sphutam' },
  { key: 'shadbala', subKey: 'horoscope.shadbala', label: 'Shadbala & Bhava Bala' },
  { key: 'shodashavarga', subKey: 'horoscope.shodashavarga', label: 'Dasavarga / Shodashavarga' },
  { key: 'ashtakavarga', subKey: 'horoscope.ashtakavarga', label: 'Ashtakavarga (337 Bindus)' },
  { key: 'gocharam', subKey: 'horoscope.chart.Gocharam', label: 'Gocharam (Transit Analysis)' },
  { key: 'hora', subKey: 'horoscope.hora', label: 'Planetary Hora (Orai)' },
  { key: 'upagrahas', subKey: 'horoscope.shodashavarga', label: 'Upagrahas & Special Lagnas' },
  { key: 'friendships', subKey: 'horoscope.shodashavarga', label: 'Friendships, Avasthas & Aspects' },
  { key: 'panchaPakshi', subKey: 'horoscope.shodashavarga', label: 'Pancha Pakshi (Tamil Siddha)' },
  { key: 'astroNumerology', subKey: 'numerology.correction', label: 'Horoscope Numerology (Sec 18)' },
  { key: 'yogas', subKey: 'horoscope.shodashavarga', label: 'Jathaga Yogas (16 Yogas)' },
  { key: 'varshaPalan', subKey: 'horoscope.shodashavarga', label: 'Varsha Palan (Tajika Annual)' },
  { key: 'pariharam', subKey: 'horoscope.shodashavarga', label: 'Pariharam, Temple & Worship' },
];

function normalizePrintLimits(raw = {}) {
  const out = {};
  for (const item of PRINT_LIMIT_KEYS) {
    out[item.key] = Math.max(0, parseInt(raw?.[item.key], 10) || 0);
  }
  return out;
}

function normalizeFeatureLimits(raw = {}) {
  const out = {};
  for (const item of FEATURE_LIMIT_KEYS) {
    out[item.key] = Math.max(0, parseInt(raw?.[item.key], 10) || 0);
  }
  return out;
}

function normalizeHoroscopeFeatureLimits(raw = {}) {
  const out = {};
  for (const item of HOROSCOPE_FEATURE_LIMIT_KEYS) {
    out[item.key] = Math.max(0, parseInt(raw?.[item.key], 10) || 0);
  }
  return out;
}

const VALID_MODULE_SLUG_RE = /^[a-z0-9][a-z0-9_-]{1,39}$/i;
const VALID_SUBFEATURE_SLUG_RE = /^[a-z0-9][a-z0-9_-]{1,39}(\.[a-z0-9_-]{1,40})+$/i;

function normalizeEntitlements(raw = {}, targetRole = 'client') {
  const defaultModules = targetRole === 'vendor' ? ['panchangam'] : ALL_PLAN_MODULES;
  const rawMods = Array.isArray(raw.allowedModules) ? raw.allowedModules : defaultModules;
  const hadLegacyBabyNaming = rawMods.includes('baby-naming');
  const mods = Array.from(
    new Set(
      rawMods
        .map((m) => String(m || '').trim())
        .filter((m) => m !== 'baby-naming' && VALID_MODULE_SLUG_RE.test(m))
    )
  );
  if (hadLegacyBabyNaming && !mods.includes('numerology')) {
    mods.push('numerology');
  }
  const defaultSubsForMods = ALL_PLAN_SUBFEATURES.filter((sf) => mods.includes(sf.split('.')[0]));
  const rawSubs = Array.isArray(raw.allowedSubFeatures) ? raw.allowedSubFeatures : defaultSubsForMods;
  const hadLegacyBabySub = rawSubs.some((sf) => String(sf || '').startsWith('baby-naming.'));
  const subs = Array.from(
    new Set(
      rawSubs
        .map((sf) => String(sf || '').trim())
        .filter((sf) => !sf.startsWith('baby-naming.') && VALID_SUBFEATURE_SLUG_RE.test(sf) && mods.includes(sf.split('.')[0]))
    )
  );
  if ((hadLegacyBabyNaming || hadLegacyBabySub) && mods.includes('numerology') && !subs.includes('numerology.child')) {
    subs.push('numerology.child');
  }
  return {
    allowedModules: mods,
    allowedSubFeatures: subs,
    maxHoroscopesPerMonth: Math.max(0, parseInt(raw.maxHoroscopesPerMonth, 10) || 0),
    maxMatchesPerMonth: Math.max(0, parseInt(raw.maxMatchesPerMonth, 10) || 0),
    maxPrintsPerMonth: Math.max(0, parseInt(raw.maxPrintsPerMonth, 10) || 0),
    printLimits: normalizePrintLimits(raw.printLimits || {}),
    featureLimits: normalizeFeatureLimits(raw.featureLimits || {}),
    horoscopeFeatureLimits: normalizeHoroscopeFeatureLimits(raw.horoscopeFeatureLimits || {}),
    maxProductListings: Math.max(0, parseInt(raw.maxProductListings, 10) || 0),
    allowPdfExport: raw.allowPdfExport !== false,
    allowAiInsights: raw.allowAiInsights !== false,
    prioritySupport: Boolean(raw.prioritySupport)
  };
}

// --------------------------------------------------------------------------
// PER-SUBSCRIBER (ASTROLOGER & CLIENT) CUSTOM LIMIT & MODULE OVERRIDES
// --------------------------------------------------------------------------
function parseOptionalNonNegInt(val) {
  if (val === null || val === undefined || val === '') return null;
  const n = parseInt(val, 10);
  if (!Number.isFinite(n) || Number.isNaN(n)) return null;
  return Math.max(0, n);
}

function countActiveCustomOverrides(ov) {
  if (!ov || typeof ov !== 'object') return 0;
  let count = 0;
  if (typeof ov.maxHoroscopesPerMonth === 'number') count += 1;
  if (typeof ov.maxMatchesPerMonth === 'number') count += 1;
  if (typeof ov.maxPrintsPerMonth === 'number') count += 1;
  if (typeof ov.maxProductListings === 'number') count += 1;
  if (ov.featureLimits && typeof ov.featureLimits === 'object') count += Object.keys(ov.featureLimits).length;
  if (ov.horoscopeFeatureLimits && typeof ov.horoscopeFeatureLimits === 'object') count += Object.keys(ov.horoscopeFeatureLimits).length;
  if (ov.printLimits && typeof ov.printLimits === 'object') count += Object.keys(ov.printLimits).length;
  if (Array.isArray(ov.unlockModules)) count += ov.unlockModules.length;
  if (Array.isArray(ov.lockModules)) count += ov.lockModules.length;
  if (Array.isArray(ov.unlockSubFeatures)) count += ov.unlockSubFeatures.length;
  if (Array.isArray(ov.lockSubFeatures)) count += ov.lockSubFeatures.length;
  if (typeof ov.allowPdfExport === 'boolean') count += 1;
  if (typeof ov.allowAiInsights === 'boolean') count += 1;
  if (typeof ov.prioritySupport === 'boolean') count += 1;
  if (ov.quotaPeriodMode === 'whole_pack' || ov.quotaPeriodMode === 'per_month') count += 1;
  return count;
}

function normalizeCustomLimitOverrides(raw = null, expectedPlanId = null, actorName = '') {
  if (!raw || typeof raw !== 'object') return null;

  const out = {};
  const maxH = parseOptionalNonNegInt(raw.maxHoroscopesPerMonth);
  if (maxH !== null) out.maxHoroscopesPerMonth = maxH;
  const maxM = parseOptionalNonNegInt(raw.maxMatchesPerMonth);
  if (maxM !== null) out.maxMatchesPerMonth = maxM;
  const maxP = parseOptionalNonNegInt(raw.maxPrintsPerMonth);
  if (maxP !== null) out.maxPrintsPerMonth = maxP;
  const maxProd = parseOptionalNonNegInt(raw.maxProductListings);
  if (maxProd !== null) out.maxProductListings = maxProd;

  const featureLimits = {};
  if (raw.featureLimits && typeof raw.featureLimits === 'object') {
    for (const item of FEATURE_LIMIT_KEYS) {
      const v = parseOptionalNonNegInt(raw.featureLimits[item.key]);
      if (v !== null) featureLimits[item.key] = v;
    }
  }
  if (Object.keys(featureLimits).length > 0) out.featureLimits = featureLimits;

  const horoscopeFeatureLimits = {};
  if (raw.horoscopeFeatureLimits && typeof raw.horoscopeFeatureLimits === 'object') {
    for (const item of HOROSCOPE_FEATURE_LIMIT_KEYS) {
      const v = parseOptionalNonNegInt(raw.horoscopeFeatureLimits[item.key]);
      if (v !== null) horoscopeFeatureLimits[item.key] = v;
    }
  }
  if (Object.keys(horoscopeFeatureLimits).length > 0) out.horoscopeFeatureLimits = horoscopeFeatureLimits;

  const printLimits = {};
  if (raw.printLimits && typeof raw.printLimits === 'object') {
    for (const item of PRINT_LIMIT_KEYS) {
      const v = parseOptionalNonNegInt(raw.printLimits[item.key]);
      if (v !== null) printLimits[item.key] = v;
    }
  }
  if (Object.keys(printLimits).length > 0) out.printLimits = printLimits;

  const cleanModList = (arr) =>
    Array.from(
      new Set(
        (Array.isArray(arr) ? arr : [])
          .map((m) => String(m || '').trim())
          .filter((m) => m !== 'baby-naming' && VALID_MODULE_SLUG_RE.test(m))
      )
    );
  const unlockModules = cleanModList(raw.unlockModules);
  const unlockSet = new Set(unlockModules);
  const lockModules = cleanModList(raw.lockModules).filter((m) => !unlockSet.has(m));
  if (unlockModules.length > 0) out.unlockModules = unlockModules;
  if (lockModules.length > 0) out.lockModules = lockModules;

  const cleanSubList = (arr) =>
    Array.from(
      new Set(
        (Array.isArray(arr) ? arr : [])
          .map((sf) => String(sf || '').trim())
          .filter((sf) => !sf.startsWith('baby-naming.') && VALID_SUBFEATURE_SLUG_RE.test(sf))
      )
    );
  const unlockSubFeatures = cleanSubList(raw.unlockSubFeatures);
  const unlockSubSet = new Set(unlockSubFeatures);
  const lockSubFeatures = cleanSubList(raw.lockSubFeatures).filter((sf) => !unlockSubSet.has(sf));
  if (unlockSubFeatures.length > 0) out.unlockSubFeatures = unlockSubFeatures;
  if (lockSubFeatures.length > 0) out.lockSubFeatures = lockSubFeatures;

  if (typeof raw.allowPdfExport === 'boolean') out.allowPdfExport = raw.allowPdfExport;
  if (typeof raw.allowAiInsights === 'boolean') out.allowAiInsights = raw.allowAiInsights;
  if (typeof raw.prioritySupport === 'boolean') out.prioritySupport = raw.prioritySupport;
  if (raw.quotaPeriodMode === 'whole_pack' || raw.quotaPeriodMode === 'per_month') {
    out.quotaPeriodMode = raw.quotaPeriodMode;
  }

  if (countActiveCustomOverrides(out) === 0) return null;

  out.planId = expectedPlanId || raw.planId || null;
  out.note = String(raw.note || '').trim().slice(0, 240);
  out.updatedAt = new Date().toISOString();
  if (actorName) out.updatedBy = String(actorName).trim().slice(0, 100);
  return out;
}

function getAccountActiveOverrides(account, plan = null) {
  const ov = account?.customLimitOverrides;
  if (!ov || typeof ov !== 'object') return null;
  const activePlanId = plan?.id || account?.activePlanId || null;
  if (ov.planId && activePlanId && ov.planId !== activePlanId) return null;
  if (countActiveCustomOverrides(ov) === 0) return null;
  return ov;
}

function clearAccountCustomOverrides(account) {
  if (!account) return false;
  const had = countActiveCustomOverrides(account.customLimitOverrides) > 0;
  delete account.customLimitOverrides;
  return had;
}

function resolveEffectiveEntitlements(account, plan) {
  const base = normalizeEntitlements(plan?.entitlements || {}, plan?.targetRole || 'client');
  const ov = getAccountActiveOverrides(account, plan);
  if (!ov) return base;

  const modSet = new Set(base.allowedModules);
  const subSet = new Set(base.allowedSubFeatures);

  if (Array.isArray(ov.unlockModules)) {
    for (const mod of ov.unlockModules) {
      modSet.add(mod);
      for (const sf of ALL_PLAN_SUBFEATURES) {
        if (sf.startsWith(`${mod}.`)) subSet.add(sf);
      }
    }
  }
  if (Array.isArray(ov.lockModules)) {
    for (const mod of ov.lockModules) {
      modSet.delete(mod);
      for (const sf of Array.from(subSet)) {
        if (sf.startsWith(`${mod}.`)) subSet.delete(sf);
      }
    }
  }
  if (Array.isArray(ov.unlockSubFeatures)) {
    for (const sf of ov.unlockSubFeatures) {
      const parentMod = sf.split('.')[0];
      if (parentMod) modSet.add(parentMod);
      subSet.add(sf);
    }
  }
  if (Array.isArray(ov.lockSubFeatures)) {
    for (const sf of ov.lockSubFeatures) {
      subSet.delete(sf);
    }
  }

  return {
    ...base,
    allowedModules: Array.from(modSet),
    allowedSubFeatures: Array.from(subSet),
    maxHoroscopesPerMonth: typeof ov.maxHoroscopesPerMonth === 'number' ? ov.maxHoroscopesPerMonth : base.maxHoroscopesPerMonth,
    maxMatchesPerMonth: typeof ov.maxMatchesPerMonth === 'number' ? ov.maxMatchesPerMonth : base.maxMatchesPerMonth,
    maxPrintsPerMonth: typeof ov.maxPrintsPerMonth === 'number' ? ov.maxPrintsPerMonth : base.maxPrintsPerMonth,
    maxProductListings: typeof ov.maxProductListings === 'number' ? ov.maxProductListings : base.maxProductListings,
    featureLimits: { ...base.featureLimits, ...(ov.featureLimits || {}) },
    horoscopeFeatureLimits: { ...base.horoscopeFeatureLimits, ...(ov.horoscopeFeatureLimits || {}) },
    printLimits: { ...base.printLimits, ...(ov.printLimits || {}) },
    allowPdfExport: typeof ov.allowPdfExport === 'boolean' ? ov.allowPdfExport : base.allowPdfExport,
    allowAiInsights: typeof ov.allowAiInsights === 'boolean' ? ov.allowAiInsights : base.allowAiInsights,
    prioritySupport: typeof ov.prioritySupport === 'boolean' ? ov.prioritySupport : base.prioritySupport,
  };
}

function getUserCollectionByRole(db, role) {
  if (role === 'astrologer') return db.astrologers || [];
  if (role === 'vendor') return db.vendors || [];
  if (role === 'company') return db.companyAdmins || [];
  return db.clients || [];
}

const IST_OFFSET_MS = 5.5 * 60 * 60 * 1000;
const ONE_MONTH_MAX_MS = 31.5 * 24 * 60 * 60 * 1000;
const IST_SHORT_MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function getIstDateParts(dateInput = new Date()) {
  const d = dateInput instanceof Date ? dateInput : new Date(dateInput);
  const ms = Number.isFinite(d.getTime()) ? d.getTime() : Date.now();
  const shifted = new Date(ms + IST_OFFSET_MS);
  return {
    year: shifted.getUTCFullYear(),
    month: shifted.getUTCMonth(), // 0-indexed
    day: shifted.getUTCDate(),
    hour: shifted.getUTCHours(),
    minute: shifted.getUTCMinutes(),
    second: shifted.getUTCSeconds(),
  };
}

// IST calendar month key (resets at 12:00 AM IST on the 1st, NOT 05:30 AM IST UTC)
function getCurrentMonthKey(dateInput = new Date()) {
  const p = getIstDateParts(dateInput);
  return `${p.year}-${String(p.month + 1).padStart(2, '0')}`;
}

function getFixedExpiryEndMs(dateStr) {
  if (!dateStr || !/^\d{4}-\d{2}-\d{2}$/.test(String(dateStr).trim())) return null;
  const ms = new Date(`${String(dateStr).trim()}T23:59:59+05:30`).getTime();
  return Number.isFinite(ms) ? ms : null;
}

// Adds N calendar months to an anchor date in IST and returns 00:00:00 IST on that anniversary day
function addIstMonthsMidnight(baseDateInput, monthsToAdd) {
  const p = getIstDateParts(baseDateInput);
  const totalMonths = p.year * 12 + p.month + monthsToAdd;
  const targetYear = Math.floor(totalMonths / 12);
  const targetMonth = ((totalMonths % 12) + 12) % 12;
  const daysInTargetMonth = new Date(Date.UTC(targetYear, targetMonth + 1, 0)).getUTCDate();
  const clampedDay = Math.min(p.day, daysInTargetMonth);
  const utcMidnightOfIstDay = Date.UTC(targetYear, targetMonth, clampedDay, 0, 0, 0, 0) - IST_OFFSET_MS;
  return new Date(utcMidnightOfIstDay);
}

function formatIstShortDate(isoOrDate) {
  if (!isoOrDate) return '';
  const p = getIstDateParts(isoOrDate);
  return `${p.day} ${IST_SHORT_MONTHS[p.month] || ''}`;
}

function normQuotaText(v) {
  return String(v || '').trim().toLowerCase().replace(/\s+/g, ' ');
}

function canonicalizeQuotaDob(raw) {
  const s = String(raw || '').trim();
  if (!s) return '';
  const iso = s.match(/^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})/);
  if (iso) {
    return `${iso[1]}-${iso[2].padStart(2, '0')}-${iso[3].padStart(2, '0')}`;
  }
  const dmy = s.match(/^(\d{1,2})[-/.](\d{1,2})[-/.](\d{4})$/);
  if (dmy) {
    return `${dmy[3]}-${dmy[2].padStart(2, '0')}-${dmy[1].padStart(2, '0')}`;
  }
  return normQuotaText(s);
}

function canonicalizeQuotaTime24(raw) {
  const s = String(raw || '').trim().toUpperCase();
  if (!s) return '';
  const m = s.match(/^(\d{1,2}):(\d{2})(?::\d{2})?\s*(AM|PM)?$/i);
  if (!m) return normQuotaText(s);
  let hh = parseInt(m[1], 10);
  const mm = m[2];
  const mer = (m[3] || '').toUpperCase();
  if (mer === 'AM') {
    if (hh === 12) hh = 0;
  } else if (mer === 'PM') {
    if (hh < 12) hh += 12;
  }
  if (!Number.isFinite(hh) || hh < 0 || hh > 23) return normQuotaText(s);
  return `${String(hh).padStart(2, '0')}:${mm}`;
}

function canonicalizeQuotaPlace(raw) {
  const s = String(raw || '').trim();
  if (!s) return '';
  const primaryCity = s.split(',')[0] || s;
  return normQuotaText(primaryCity);
}

function buildCanonicalPersonFingerprint({ name = '', dob = '', dobTime = '', dobPlace = '' } = {}) {
  return [
    normQuotaText(name),
    canonicalizeQuotaDob(dob),
    canonicalizeQuotaTime24(dobTime),
    canonicalizeQuotaPlace(dobPlace),
  ].join('|');
}

function canonicalizePersonFingerprintString(rawFp = '') {
  const str = String(rawFp || '').trim();
  if (!str) return '';
  const parts = str.split('|');
  if (parts.length === 4) {
    return buildCanonicalPersonFingerprint({
      name: parts[0],
      dob: parts[1],
      dobTime: parts[2],
      dobPlace: parts[3],
    });
  }
  return normQuotaText(str).slice(0, 180);
}

function buildCanonicalPairFingerprint(boy = {}, girl = {}) {
  const boyKey = [
    normQuotaText(boy?.name),
    canonicalizeQuotaDob(boy?.dob),
    canonicalizeQuotaTime24(boy?.dobTime || boy?.time || ''),
    normQuotaText(boy?.starNakshatra || boy?.nakshatra || ''),
  ].join(':');
  const girlKey = [
    normQuotaText(girl?.name),
    canonicalizeQuotaDob(girl?.dob),
    canonicalizeQuotaTime24(girl?.dobTime || girl?.time || ''),
    normQuotaText(girl?.starNakshatra || girl?.nakshatra || ''),
  ].join(':');
  return [boyKey, girlKey].join('|');
}

// Returns true ONLY when the plan duration spans more than 1 month (~31.5 days)
function isMultiMonthPlan(plan, referenceStartMs = null) {
  if (!plan) return false;
  if (plan.validityMode === 'fixed_date' && plan.fixedExpiryDate) {
    const endMs = getFixedExpiryEndMs(plan.fixedExpiryDate);
    if (!endMs) return plan.billingCycle === 'quarterly' || plan.billingCycle === 'yearly';
    const createdMs = plan.createdAt ? new Date(plan.createdAt).getTime() : NaN;
    const startMs = Number.isFinite(referenceStartMs)
      ? referenceStartMs
      : (Number.isFinite(createdMs) ? createdMs : Date.now());
    return (endMs - startMs) > ONE_MONTH_MAX_MS;
  }
  return plan.billingCycle === 'quarterly' || plan.billingCycle === 'yearly';
}

// Resolve effective quota period mode for a plan:
// - Plans <= 1 month ALWAYS act as 'whole_pack' (no calendar mid-pack double-quota reset)
// - Multi-month plans (> 1 month) honor admin choice: 'whole_pack' OR 'per_month'
function resolvePlanQuotaPeriodMode(plan, referenceStartMs = null) {
  if (!plan) return 'whole_pack';
  if (!isMultiMonthPlan(plan, referenceStartMs)) return 'whole_pack';
  if (plan.quotaPeriodMode === 'whole_pack') return 'whole_pack';
  if (plan.quotaPeriodMode === 'per_month') return 'per_month';
  // Legacy multi-month plans created before quotaPeriodMode existed default to 'per_month'
  return 'per_month';
}

function createEmptyUsageBucket() {
  return {
    horoscopes: 0,
    matches: 0,
    prints: 0,
    printsByType: {},
    horoscopeFingerprints: [],
    matchFingerprints: [],
    featureUsage: {},
    featureFingerprints: {},
    horoscopeFeatureUsage: {},
    horoscopeFeatureFingerprints: {},
  };
}

// Resolve active usage bucket & pack period metadata for an account + plan
function resolveAccountQuotaContext(account, plan, nowInput = new Date()) {
  const now = nowInput instanceof Date ? nowInput : new Date(nowInput);
  const nowMs = now.getTime();
  let effectiveExpiresAt = account?.subscriptionExpiresAt || null;
  if (plan?.validityMode === 'fixed_date' && plan?.fixedExpiryDate) {
    const fixedEndMs = getFixedExpiryEndMs(plan.fixedExpiryDate);
    if (fixedEndMs) effectiveExpiresAt = new Date(fixedEndMs).toISOString();
  }
  const expMs = effectiveExpiresAt ? new Date(effectiveExpiresAt).getTime() : null;
  const startedMs = account?.subscriptionStartedAt ? new Date(account.subscriptionStartedAt).getTime() : null;

  // If the actual active pack window (e.g. admin customDays override <= 31d) is <= 1 month, keep it whole_pack
  const activeSpanMs = (Number.isFinite(expMs) && Number.isFinite(startedMs)) ? (expMs - startedMs) : null;
  const activeOv = getAccountActiveOverrides(account, plan);
  let mode = (activeOv && (activeOv.quotaPeriodMode === 'whole_pack' || activeOv.quotaPeriodMode === 'per_month'))
    ? activeOv.quotaPeriodMode
    : resolvePlanQuotaPeriodMode(plan);
  if (!activeOv?.quotaPeriodMode && activeSpanMs !== null && activeSpanMs <= ONE_MONTH_MAX_MS) {
    mode = 'whole_pack';
  }

  const fallbackStartTag = Number.isFinite(startedMs)
    ? (() => {
        const sp = getIstDateParts(startedMs);
        return `${sp.year}-${String(sp.month + 1).padStart(2, '0')}-${String(sp.day).padStart(2, '0')}`;
      })()
    : getCurrentMonthKey(now);
  const cycleId = account?.subscriptionCycleId || `legacy_${plan?.id || account?.activePlanId || 'plan'}_${fallbackStartTag}`;

  let bucketKey = `pack:${cycleId}`;
  let periodIndex = 1;
  let periodStartsAt = Number.isFinite(startedMs) ? new Date(startedMs).toISOString() : null;
  let periodEndsAt = effectiveExpiresAt || null;
  let resetsAt = null;
  let labelEn = 'Whole Pack';
  let labelTa = 'முழு தொகுப்பு';
  let shortPrefixEn = 'Pack';
  let shortPrefixTa = 'தொகுப்பு';
  let unitSuffixEn = '/ pack';
  let unitSuffixTa = '/ தொகுப்பு';

  if (mode === 'per_month') {
    const anchorDate = Number.isFinite(startedMs) ? new Date(startedMs) : now;
    let idx = 0;
    let nextReset = addIstMonthsMidnight(anchorDate, 1);
    while (idx < 120 && nowMs >= nextReset.getTime()) {
      idx += 1;
      nextReset = addIstMonthsMidnight(anchorDate, idx + 1);
    }
    periodIndex = idx + 1;
    bucketKey = `pack:${cycleId}:m${periodIndex}`;
    periodStartsAt = (idx === 0 ? anchorDate : addIstMonthsMidnight(anchorDate, idx)).toISOString();
    const nextResetMs = nextReset.getTime();
    if (Number.isFinite(expMs) && nextResetMs >= expMs) {
      periodEndsAt = new Date(expMs).toISOString();
      resetsAt = null; // Final month of the pack
    } else {
      periodEndsAt = nextReset.toISOString();
      resetsAt = nextReset.toISOString();
    }
    labelEn = `Pack Month ${periodIndex}`;
    labelTa = `தொகுப்பு மாதம் ${periodIndex}`;
    shortPrefixEn = 'Monthly';
    shortPrefixTa = 'மாதாந்திர';
    unitSuffixEn = '/ mo';
    unitSuffixTa = '/ மாதம்';
  }

  // Read existing usage (with seamless legacy YYYY-MM fallback ONLY for pre-existing accounts without subscriptionCycleId)
  const usageMap = account?.subscriptionUsage || {};
  let raw = usageMap[bucketKey];
  if (!raw && !account?.subscriptionCycleId) {
    const legacyIstKey = getCurrentMonthKey(now);
    const legacyUtcKey = `${now.getUTCFullYear()}-${String(now.getUTCMonth() + 1).padStart(2, '0')}`;
    raw = usageMap[legacyIstKey] || usageMap[legacyUtcKey] || null;
  }
  const curUsage = {
    ...createEmptyUsageBucket(),
    ...(raw || {}),
    printsByType: { ...(raw?.printsByType || {}) },
    horoscopeFingerprints: Array.isArray(raw?.horoscopeFingerprints) ? [...raw.horoscopeFingerprints] : [],
    matchFingerprints: Array.isArray(raw?.matchFingerprints) ? [...raw.matchFingerprints] : [],
    featureUsage: { ...(raw?.featureUsage || {}) },
    featureFingerprints: { ...(raw?.featureFingerprints || {}) },
    horoscopeFeatureUsage: { ...(raw?.horoscopeFeatureUsage || {}) },
    horoscopeFeatureFingerprints: { ...(raw?.horoscopeFeatureFingerprints || {}) },
  };

  const resetSuffixEn = resetsAt ? ` (resets ${formatIstShortDate(resetsAt)})` : '';

  return {
    mode,
    isMultiMonth: isMultiMonthPlan(plan),
    cycleId,
    bucketKey,
    periodIndex,
    periodStartsAt,
    periodEndsAt,
    effectiveExpiresAt,
    expMs,
    isExpired: Boolean(plan && Number.isFinite(expMs) && nowMs > expMs),
    resetsAt,
    resetSuffixEn,
    labelEn,
    labelTa,
    shortPrefixEn,
    shortPrefixTa,
    unitSuffixEn,
    unitSuffixTa,
    curUsage,
    quotaPeriod: {
      mode,
      isMultiMonth: isMultiMonthPlan(plan),
      bucketKey,
      periodIndex,
      periodStartsAt,
      periodEndsAt,
      resetsAt,
      labelEn,
      labelTa,
      shortPrefixEn,
      shortPrefixTa,
      unitSuffixEn,
      unitSuffixTa,
    },
  };
}

// Shared helper: Enforce & consume 1 Matchmaking quota (with Boy+Girl pair deduplication & pack-based period)
function enforceAndConsumeMatchQuota(req, db, boy = {}, girl = {}, { requireSubscription = false } = {}) {
  const user = req.user;
  if (!user || user.role === 'company') {
    return { allowed: true, unlimited: true };
  }
  const list = getUserCollectionByRole(db, user.role);
  const account = list.find((u) => u.id === user.id || u.mobile === user.mobile);
  if (!account) {
    return {
      allowed: false,
      statusCode: 403,
      error: 'Account not found or inactive. Please sign in with an active subscription plan.',
    };
  }

  const plans = ensureSubscriptionPlans(db);
  const plan = account.activePlanId
    ? plans.find((p) => p.id === account.activePlanId && isPlanUsableForExistingSubscriber(p)) || null
    : null;

  if (account.activePlanId && !plan) {
    return {
      allowed: false,
      statusCode: 403,
      error: 'Your subscription plan is currently paused or unavailable. Please renew or upgrade to continue.',
    };
  }

  if (!plan) {
    const isExp = Boolean(account.subscriptionExpiresAt && new Date(account.subscriptionExpiresAt).getTime() < Date.now());
    const hasLegacyClientFlag = user.role === 'client' && Boolean(account.isMatchmakingSubscribed) && !isExp;
    if (requireSubscription || !hasLegacyClientFlag) {
      return {
        allowed: false,
        statusCode: 403,
        error: isExp
          ? 'Your subscription plan has expired. Please renew a plan to continue.'
          : 'Active subscription plan required for matchmaking calculations. Please subscribe to a plan to continue.',
      };
    }
    return { allowed: true, unlimited: true };
  }

  const ctx = resolveAccountQuotaContext(account, plan);
  if (ctx.isExpired) {
    return {
      allowed: false,
      statusCode: 403,
      error: `Your ${plan.name} plan has expired. Please renew or upgrade to calculate matchmaking.`,
    };
  }

  const ent = resolveEffectiveEntitlements(account, plan);
  if (!ent.allowedModules.includes('matchmaking')) {
    return {
      allowed: false,
      statusCode: 403,
      error: `Your current plan (${plan.name}) does not include Matchmaking.`,
    };
  }

  const limit = Number(ent.maxMatchesPerMonth || 0);
  const curUsage = ctx.curUsage;
  const currentMatches = Number(curUsage.matches || 0);
  const matchFps = Array.isArray(curUsage.matchFingerprints) ? [...curUsage.matchFingerprints] : [];
  const pairFp = buildCanonicalPairFingerprint(boy, girl);

  if (pairFp && matchFps.includes(pairFp)) {
    return {
      allowed: true,
      alreadyCounted: true,
      unlimited: limit === 0,
      used: currentMatches,
      limit,
      remaining: limit > 0 ? Math.max(0, limit - currentMatches) : null,
      quotaPeriod: ctx.quotaPeriod,
    };
  }

  if (limit > 0 && currentMatches >= limit) {
    return {
      allowed: false,
      statusCode: 403,
      used: currentMatches,
      limit,
      quotaPeriod: ctx.quotaPeriod,
      error: `${ctx.shortPrefixEn} Matchmaking limit (${limit}) reached on your ${plan.name} plan${ctx.resetSuffixEn}. Please upgrade for more matches.`,
    };
  }

  if (pairFp) matchFps.push(pairFp);
  const nextMatches = currentMatches + 1;
  account.subscriptionUsage = account.subscriptionUsage || {};
  account.subscriptionUsage[ctx.bucketKey] = {
    ...curUsage,
    matches: nextMatches,
    matchFingerprints: matchFps,
  };
  writeDb(db);

  return {
    allowed: true,
    alreadyCounted: false,
    unlimited: limit === 0,
    used: nextMatches,
    limit,
    remaining: limit > 0 ? Math.max(0, limit - nextMatches) : null,
    quotaPeriod: ctx.quotaPeriod,
  };
}

function ensureSubscriptionPlans(db) {
  if (!Array.isArray(db.subscriptionPlans) || db.subscriptionPlans.length === 0) {
    const now = new Date().toISOString();
    db.subscriptionPlans = [
      {
        id: 'plan-client-silver',
        name: 'Client Silver',
        nameTa: 'வாடிக்கையாளர் சில்வர்',
        targetRole: 'client',
        billingCycle: 'monthly',
        priceInr: 199,
        originalPriceInr: 299,
        badge: 'Popular',
        active: true,
        features: [
          'Full Thirukanitha Horoscope & 80+ Page PDF',
          'Unlimited Matchmaking (10 Porutham)',
          'Daily Panchangam & Personal Muhurtham'
        ],
        createdAt: now,
        updatedAt: now
      },
      {
        id: 'plan-client-gold',
        name: 'Client Gold Annual',
        nameTa: 'வாடிக்கையாளர் கோல்டு ஆண்டு',
        targetRole: 'client',
        billingCycle: 'yearly',
        priceInr: 1499,
        originalPriceInr: 2388,
        badge: 'Best Value',
        active: true,
        features: [
          'All Silver Features for 12 Months',
          'Full Chaldean & Lo Shu Numerology Suite',
          '1 Priority Astrologer Consultation Included'
        ],
        createdAt: now,
        updatedAt: now
      },
      {
        id: 'plan-astrologer-starter',
        name: 'Astrologer Starter',
        nameTa: 'ஜோதிடர் ஸ்டார்ட்டர்',
        targetRole: 'astrologer',
        billingCycle: 'monthly',
        priceInr: 499,
        originalPriceInr: 799,
        badge: 'Starter',
        active: true,
        features: [
          'Daily Panchangam, Horoscope Screen & 1-Page A4 Print',
          'D1 Rasi & D9 Navamsa Charts',
          'Marriage Match Making (10 Porutham)'
        ],
        entitlements: {
          allowedModules: ['panchangam', 'horoscope', 'matchmaking', 'search', 'referred', 'library'],
          allowedSubFeatures: [
            'panchangam.sankalpam', 'panchangam.gocharam', 'panchangam.hora', 'panchangam.moon',
            'horoscope.screen', 'horoscope.onepage', 'horoscope.chart.D1', 'horoscope.chart.D9',
            'matchmaking.tamil', 'search.history', 'referred.crm', 'library.slokas'
          ],
          maxHoroscopesPerMonth: 50,
          maxMatchesPerMonth: 30,
          allowPdfExport: true,
          allowAiInsights: false,
          prioritySupport: false
        },
        createdAt: now,
        updatedAt: now
      },
      {
        id: 'plan-astrologer-pro',
        name: 'Astrologer Pro',
        nameTa: 'ஜோதிடர் புரோ',
        targetRole: 'astrologer',
        billingCycle: 'monthly',
        priceInr: 999,
        originalPriceInr: 1499,
        badge: 'Pro',
        active: true,
        features: [
          'Unlimited Client Horoscopes & Half-A4 Print',
          'Custom Letterhead Branding & Referred Clients',
          'Prasannam, Baby Naming & Numerology Tools'
        ],
        createdAt: now,
        updatedAt: now
      },
      {
        id: 'plan-astrologer-elite',
        name: 'Astrologer Elite Annual',
        nameTa: 'ஜோதிடர் எலைட் ஆண்டு',
        targetRole: 'astrologer',
        billingCycle: 'yearly',
        priceInr: 8999,
        originalPriceInr: 11988,
        badge: 'Best Value',
        active: true,
        features: [
          'All Astrologer Pro Features for 12 Months',
          'Unlimited Matchmaking, Medical Astrology & Muhurtham',
          'Google Meet Video Consultations & Priority Support'
        ],
        createdAt: now,
        updatedAt: now
      },
      {
        id: 'plan-matrimony-premium',
        name: 'Vedic Matrimony Premium',
        nameTa: 'வைதீக மேட்ரிமோனி பிரீமியம்',
        targetRole: 'matrimony',
        billingCycle: 'quarterly',
        priceInr: 799,
        originalPriceInr: 1199,
        badge: 'Matrimony',
        active: true,
        features: [
          'Direct Contact & Verified Horoscope Matching',
          'Priority Profile Highlighting',
          'Dasa Sandhi & Chevvai Dosha Match Report'
        ],
        createdAt: now,
        updatedAt: now
      }
    ];
    writeDb(db);
  } else {
    // Ensure Astrologer Starter & Elite tiers exist for upgrade paths (unless explicitly deleted)
    const now = new Date().toISOString();
    const deleted = Array.isArray(db.deletedPlanIds) ? db.deletedPlanIds : [];
    let changed = false;
    if (!db.subscriptionPlans.some((p) => p.id === 'plan-astrologer-starter') && !deleted.includes('plan-astrologer-starter')) {
      db.subscriptionPlans.push({
        id: 'plan-astrologer-starter',
        name: 'Astrologer Starter',
        nameTa: 'ஜோதிடர் ஸ்டார்ட்டர்',
        targetRole: 'astrologer',
        billingCycle: 'monthly',
        priceInr: 499,
        originalPriceInr: 799,
        badge: 'Starter',
        active: true,
        features: [
          'Daily Panchangam, Horoscope Screen & 1-Page A4 Print',
          'D1 Rasi & D9 Navamsa Charts',
          'Marriage Match Making (10 Porutham)'
        ],
        entitlements: {
          allowedModules: ['panchangam', 'horoscope', 'matchmaking', 'search', 'referred', 'library'],
          allowedSubFeatures: [
            'panchangam.sankalpam', 'panchangam.gocharam', 'panchangam.hora', 'panchangam.moon',
            'horoscope.screen', 'horoscope.onepage', 'horoscope.chart.D1', 'horoscope.chart.D9',
            'matchmaking.tamil', 'search.history', 'referred.crm', 'library.slokas'
          ],
          maxHoroscopesPerMonth: 50,
          maxMatchesPerMonth: 30,
          allowPdfExport: true,
          allowAiInsights: false,
          prioritySupport: false
        },
        createdAt: now,
        updatedAt: now
      });
      changed = true;
    }
    if (!db.subscriptionPlans.some((p) => p.id === 'plan-client-trial') && !deleted.includes('plan-client-trial')) {
      db.subscriptionPlans.unshift({
        id: 'plan-client-trial',
        name: 'Client Launch Trial',
        nameTa: 'வாடிக்கையாளர் இலவச சோதனை',
        targetRole: 'client',
        billingCycle: 'trial',
        priceInr: 0,
        originalPriceInr: 299,
        badge: 'Free Trial',
        isTrial: true,
        validityMode: 'fixed_date',
        fixedExpiryDate: '2026-12-31',
        active: true,
        features: [
          'Free Launch Trial access to Daily Panchangam, Horoscope & Matchmaking',
          'Fixed Validity: Active for all users until 31 Dec 2026',
          'Upgrade anytime to a paid monthly or annual plan'
        ],
        createdAt: now,
        updatedAt: now
      });
      changed = true;
    }
    if (!db.subscriptionPlans.some((p) => p.id === 'plan-astrologer-trial') && !deleted.includes('plan-astrologer-trial')) {
      db.subscriptionPlans.unshift({
        id: 'plan-astrologer-trial',
        name: 'Astrologer Launch Trial',
        nameTa: 'ஜோதிடர் இலவச சோதனை',
        targetRole: 'astrologer',
        billingCycle: 'trial',
        priceInr: 0,
        originalPriceInr: 999,
        badge: 'Free Trial',
        isTrial: true,
        validityMode: 'fixed_date',
        fixedExpiryDate: '2026-12-31',
        active: true,
        features: [
          'Free Launch Trial access to Horoscope, 1-Page & Multi-Page PDF, Matchmaking & CRM',
          'Fixed Validity: Active for all astrologers until 31 Dec 2026',
          'Seamless upgrade to Starter, Pro, or Elite plans after trial'
        ],
        createdAt: now,
        updatedAt: now
      });
      changed = true;
    }
    if (!db.subscriptionPlans.some((p) => p.id === 'plan-astrologer-elite') && !deleted.includes('plan-astrologer-elite')) {
      db.subscriptionPlans.push({
        id: 'plan-astrologer-elite',
        name: 'Astrologer Elite Annual',
        nameTa: 'ஜோதிடர் எலைட் ஆண்டு',
        targetRole: 'astrologer',
        billingCycle: 'yearly',
        priceInr: 8999,
        originalPriceInr: 11988,
        badge: 'Best Value',
        active: true,
        features: [
          'All Divisional Charts (D1 to D60), Multi-Page Booklet & 1-Page A4',
          'Unlimited Matchmaking, Medical Astrology, Muhurtham & Numerology',
          'Google Meet Video Consultations, CRM & Priority Support'
        ],
        createdAt: now,
        updatedAt: now
      });
      changed = true;
    }
    // One-time migration: grant new Finance & Investment Guidance module to existing plans that already include Business Guidance
    const FINANCE_SUBS = ['finance.suitability', 'finance.d2_d4', 'finance.sectors', 'finance.timing', 'finance.print'];
    for (const p of db.subscriptionPlans) {
      if (p && !p._financeMigrated) {
        if (Array.isArray(p.entitlements?.allowedModules) && p.entitlements.allowedModules.includes('business')) {
          if (!p.entitlements.allowedModules.includes('finance')) {
            p.entitlements.allowedModules.push('finance');
          }
          if (Array.isArray(p.entitlements.allowedSubFeatures)) {
            for (const sf of FINANCE_SUBS) {
              if (!p.entitlements.allowedSubFeatures.includes(sf)) {
                p.entitlements.allowedSubFeatures.push(sf);
              }
            }
          }
        }
        p._financeMigrated = true;
        changed = true;
      }
    }
    if (changed) writeDb(db);
  }
  return db.subscriptionPlans;
}

// Plan lifecycle helpers:
// - Active (active !== false && !disabled): visible & usable by all (website visibility controlled by showOnWebsite)
// - Paused (active === false && !disabled): hidden everywhere AND stops features immediately for users
// - Disabled (active === false && disabled === true): hidden from website & other users, blocked for new subscriptions,
//   but ALREADY-ACTIVATED users continue using features until their plan expires
function normalizePromoCodeValue(raw) {
  return String(raw || '').trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '');
}

function isPromoCodeOnlyPlan(plan) {
  return Boolean(plan && (plan.billingCycle === 'promo_code' || plan.promoCodeOnly === true));
}

function isPromoCodeApplicableForPlan(plan) {
  if (!plan) return false;
  if (isPromoCodeOnlyPlan(plan)) return true;
  return Boolean(plan.promoCodeApplicable);
}

function sanitizePlanForResponse(p, includeSecretPromoCode = false) {
  if (!p) return null;
  const { promoCode, ...rest } = p;
  const cleanCode = normalizePromoCodeValue(promoCode);
  const promoOnly = isPromoCodeOnlyPlan(p);
  const multiMonth = isMultiMonthPlan(p);
  const out = {
    ...rest,
    disabled: Boolean(p.disabled),
    showOnWebsite: p.showOnWebsite !== false,
    promoCodeOnly: promoOnly,
    promoCodeApplicable: isPromoCodeApplicableForPlan(p),
    hasDefinedPromoCode: Boolean(cleanCode),
    promoCodeMaxUses: Math.max(0, parseInt(p.promoCodeMaxUses, 10) || 0),
    promoCodeUsedCount: Math.max(0, parseInt(p.promoCodeUsedCount, 10) || 0),
    isMultiMonth: multiMonth,
    quotaPeriodMode: resolvePlanQuotaPeriodMode(p),
    entitlements: normalizeEntitlements(p.entitlements || {}, p.targetRole),
  };
  if (includeSecretPromoCode) {
    out.promoCode = cleanCode;
  }
  return out;
}

function isCompanyRequestToken(req) {
  try {
    const authHeader = req.headers.authorization || '';
    if (!authHeader.startsWith('Bearer ')) return false;
    const decoded = jwt.verify(authHeader.split(' ')[1], JWT_SECRET);
    return decoded && decoded.role === 'company';
  } catch {
    return false;
  }
}

function isPlanUsableForExistingSubscriber(plan) {
  if (!plan) return false;
  if (plan.active !== false && !plan.disabled) return true;
  return Boolean(plan.disabled);
}

function isPlanOpenForNewSubscription(plan) {
  return Boolean(plan && plan.active !== false && !plan.disabled);
}

app.get('/api/subscription-plans', (req, res) => {
  try {
    const db = readDb();
    const isAdminCaller = isCompanyRequestToken(req);
    const plans = ensureSubscriptionPlans(db).map((p) => sanitizePlanForResponse(p, isAdminCaller));
    const includeInactive = req.query.all === '1' && isAdminCaller;
    const websiteOnly = req.query.website === '1';
    let visible;
    if (includeInactive) {
      visible = plans;
    } else if (websiteOnly) {
      visible = plans.filter((p) => isPlanOpenForNewSubscription(p) && p.showOnWebsite !== false);
    } else {
      visible = plans.filter((p) => isPlanOpenForNewSubscription(p));
    }
    res.json({ plans: visible });
  } catch {
    res.status(500).json({ error: 'Failed to load subscription plans' });
  }
});

// Authenticated user: Get active subscription plan, entitlements & pack/period usage
app.get('/api/subscriptions/my', authenticate, (req, res) => {
  try {
    if (req.user.role === 'company') {
      return res.json({
        activePlanId: 'super-admin-unlimited',
        fullAccess: true,
        activePlan: { id: 'super-admin-unlimited', name: 'Admin & Super Admin Unlimited', targetRole: 'company', quotaPeriodMode: 'whole_pack', isMultiMonth: false },
        entitlements: {
          allowedModules: ALL_PLAN_MODULES,
          allowedSubFeatures: ALL_PLAN_SUBFEATURES,
          maxHoroscopesPerMonth: 0,
          maxMatchesPerMonth: 0,
          maxPrintsPerMonth: 0,
          printLimits: normalizePrintLimits({}),
          featureLimits: normalizeFeatureLimits({}),
          horoscopeFeatureLimits: normalizeHoroscopeFeatureLimits({}),
          canPrintA4: true,
          canExportPdf: true
        },
        subscriptionStartedAt: null,
        subscriptionExpiresAt: null,
        quotaPeriod: { mode: 'whole_pack', isMultiMonth: false, periodIndex: 1, resetsAt: null, labelEn: 'Unlimited', labelTa: 'வரம்பற்றது', shortPrefixEn: 'Pack', shortPrefixTa: 'தொகுப்பு', unitSuffixEn: '/ pack', unitSuffixTa: '/ தொகுப்பு' },
        usageThisMonth: { horoscopes: 0, matches: 0, prints: 0, printsByType: {}, features: {}, horoscopeFeatures: {}, featureFingerprints: {}, horoscopeFeatureFingerprints: {} }
      });
    }
    const db = readDb();
    const plans = ensureSubscriptionPlans(db);
    const list = getUserCollectionByRole(db, req.user.role);
    const account = list.find((u) => u.id === req.user.id);
    if (!account) return res.status(404).json({ error: 'Account not found' });

    const rawActivePlan = account.activePlanId
      ? plans.find((p) => p.id === account.activePlanId && isPlanUsableForExistingSubscriber(p)) || null
      : null;

    const qCtx = resolveAccountQuotaContext(account, rawActivePlan);
    const effectiveExpiresAt = qCtx.effectiveExpiresAt;
    const isExpired = qCtx.isExpired;

    const activePlan = isExpired ? null : sanitizePlanForResponse(rawActivePlan, false);
    const activeOv = activePlan ? getAccountActiveOverrides(account, rawActivePlan) : null;
    const entitlements = activePlan
      ? resolveEffectiveEntitlements(account, rawActivePlan)
      : null;
    const rawUsage = qCtx.curUsage || {};
    const usage = {
      horoscopes: Number(rawUsage.horoscopes || 0),
      matches: Number(rawUsage.matches || 0),
      prints: Number(rawUsage.prints || 0),
      printsByType: rawUsage.printsByType || {},
      features: rawUsage.featureUsage || {},
      horoscopeFeatures: rawUsage.horoscopeFeatureUsage || {},
      featureFingerprints: rawUsage.featureFingerprints || {},
      horoscopeFeatureFingerprints: rawUsage.horoscopeFeatureFingerprints || {},
    };

    res.json({
      activePlanId: activePlan?.id || null,
      activePlan,
      entitlements,
      hasCustomLimitOverrides: Boolean(activeOv),
      customLimitOverridesCount: countActiveCustomOverrides(activeOv),
      expired: isExpired,
      expiredPlanName: isExpired ? (rawActivePlan?.name || '') : null,
      usedTrialPlanIds: Array.isArray(account.usedTrialPlanIds) ? account.usedTrialPlanIds : [],
      subscriptionStartedAt: account.subscriptionStartedAt || null,
      subscriptionExpiresAt: effectiveExpiresAt,
      lastPaidAmountInr: account.lastPaidAmountInr !== undefined ? Number(account.lastPaidAmountInr) : null,
      lastAppliedCoupon: account.lastAppliedCoupon || null,
      quotaPeriod: activePlan ? qCtx.quotaPeriod : null,
      usageThisMonth: usage
    });
  } catch {
    res.status(500).json({ error: 'Failed to load subscription status' });
  }
});

// Enforce & consume 1 monthly print quota before A4 PDF / Print (+ record PRINT_TAKEN in Activity Logs)
app.post('/api/subscriptions/consume-print', authenticate, (req, res) => {
  try {
    const db = readDb();
    const rawTypeInput = String(req.body?.printType || '').trim();
    // Baby Naming is now consolidated under Numerology
    const rawType = rawTypeInput === 'babyNaming' ? 'numerology' : rawTypeInput;
    const documentTitle = String(req.body?.documentTitle || '').trim().slice(0, 140);
    const matchedTypeDef = PRINT_LIMIT_KEYS.find((p) => p.key === rawType) || null;
    const typeLabel = matchedTypeDef?.label || rawType || 'Document Print';
    const recordPrintLog = (actorName, actorRole) => {
      logActivity({
        actorId: req.user.id,
        actorName: actorName || req.user.name || req.user.mobile || 'User',
        actorRole: actorRole || req.user.role,
        action: 'PRINT_TAKEN',
        module: 'prints',
        severity: 'info',
        targetId: rawType || 'general',
        summary: `Printed ${typeLabel}${documentTitle ? ` — ${documentTitle}` : ''}`,
        ip: req.ip,
      }, db);
      setImmediate(() => { try { writeDb(db); } catch {} });
    };

    if (req.user.role === 'company') {
      recordPrintLog(req.user.name || 'Super Admin', 'company');
      return res.json({ allowed: true, unlimited: true, used: 0, limit: 0 });
    }
    const plans = ensureSubscriptionPlans(db);
    const list = getUserCollectionByRole(db, req.user.role);
    const account = list.find((u) => u.id === req.user.id);
    if (!account) {
      recordPrintLog(req.user.name || req.user.mobile, req.user.role);
      return res.json({ allowed: true, unlimited: true, used: 0, limit: 0 });
    }

    const rawActivePlan = account.activePlanId
      ? plans.find((p) => p.id === account.activePlanId && isPlanUsableForExistingSubscriber(p)) || null
      : null;

    if (!rawActivePlan) {
      const FREE_PRINT_TYPES = new Set(['panchangam', 'registrationSlip']);
      if (FREE_PRINT_TYPES.has(rawType)) {
        recordPrintLog(account.name || account.mobile, req.user.role);
        return res.json({ allowed: true, unlimited: true, used: 0, limit: 0 });
      }
      return res.status(403).json({
        allowed: false,
        error: account.activePlanId
          ? 'Your subscription plan is currently paused or unavailable. Please renew or upgrade to print.'
          : 'Active subscription plan required to print this report. Please subscribe to a plan.',
      });
    }

    const qCtx = resolveAccountQuotaContext(account, rawActivePlan);
    if (qCtx.isExpired) {
      return res.status(403).json({
        allowed: false,
        error: `Your ${rawActivePlan.name} plan has expired. Please upgrade your subscription plan to print.`,
      });
    }

    const ent = resolveEffectiveEntitlements(account, rawActivePlan);
    if (ent.allowPdfExport === false) {
      return res.status(403).json({
        allowed: false,
        error: `A4 Print / PDF export is not included in your ${rawActivePlan.name} plan. Please upgrade.`,
      });
    }

    account.subscriptionUsage = account.subscriptionUsage || {};
    const curUsage = qCtx.curUsage;
    const currentPrints = Number(curUsage.prints || 0);
    const printsByType = { ...(curUsage.printsByType || {}) };
    const typeKey = matchedTypeDef ? matchedTypeDef.key : '';
    const typeLimit = typeKey ? Number(ent.printLimits?.[typeKey] || 0) : 0;
    const currentTypePrints = typeKey ? Number(printsByType[typeKey] || 0) : 0;

    if (typeKey && typeLimit > 0 && currentTypePrints >= typeLimit) {
      return res.status(403).json({
        allowed: false,
        printType: typeKey,
        used: currentTypePrints,
        limit: typeLimit,
        quotaPeriod: qCtx.quotaPeriod,
        error: `${qCtx.shortPrefixEn} ${matchedTypeDef.label} limit (${typeLimit}) reached on your ${rawActivePlan.name} plan${qCtx.resetSuffixEn}. Please upgrade for more prints.`,
      });
    }

    if (ent.maxPrintsPerMonth > 0 && currentPrints >= ent.maxPrintsPerMonth) {
      return res.status(403).json({
        allowed: false,
        used: currentPrints,
        limit: ent.maxPrintsPerMonth,
        quotaPeriod: qCtx.quotaPeriod,
        error: `Total ${qCtx.shortPrefixEn} Print limit (${ent.maxPrintsPerMonth}) reached on your ${rawActivePlan.name} plan${qCtx.resetSuffixEn}. Please upgrade for more prints.`,
      });
    }

    if (typeKey) {
      printsByType[typeKey] = currentTypePrints + 1;
    }

    account.subscriptionUsage[qCtx.bucketKey] = {
      ...curUsage,
      horoscopes: Number(curUsage.horoscopes || 0),
      matches: Number(curUsage.matches || 0),
      prints: currentPrints + 1,
      printsByType,
    };
    logActivity({
      actorId: account.id,
      actorName: account.name || account.mobile || 'User',
      actorRole: req.user.role,
      action: 'PRINT_TAKEN',
      module: 'prints',
      severity: 'info',
      targetId: typeKey || 'general',
      summary: `Printed ${typeLabel}${documentTitle ? ` — ${documentTitle}` : ''} (${qCtx.labelEn} print #${currentPrints + 1})`,
      ip: req.ip,
    }, db);
    writeDb(db);
    return res.json({
      allowed: true,
      unlimited: ent.maxPrintsPerMonth === 0 && typeLimit === 0,
      printType: typeKey || 'general',
      used: currentPrints + 1,
      typeUsed: typeKey ? printsByType[typeKey] : currentPrints + 1,
      typeLimit,
      limit: ent.maxPrintsPerMonth,
      quotaPeriod: qCtx.quotaPeriod,
      remaining: typeLimit > 0
        ? Math.max(0, typeLimit - printsByType[typeKey])
        : (ent.maxPrintsPerMonth > 0 ? Math.max(0, ent.maxPrintsPerMonth - (currentPrints + 1)) : null),
    });
  } catch {
    return res.status(500).json({ error: 'Failed to verify print quota' });
  }
});

// Shared helper: consume 1 monthly quota for a specific module feature OR individual Horoscope feature
function consumeTrackedFeatureQuota(req, res, { category = 'module', featureKey = '', fingerprint = '', summary = '' }) {
  try {
    const db = readDb();
    const isHoroFeat = category === 'horoscope';
    const def = isHoroFeat
      ? HOROSCOPE_FEATURE_LIMIT_KEYS.find((k) => k.key === featureKey)
      : FEATURE_LIMIT_KEYS.find((k) => k.key === featureKey);

    if (!def) {
      return res.status(400).json({ allowed: false, error: `Unknown feature key: ${featureKey}` });
    }

    const actionName = isHoroFeat
      ? `HOROSCOPE_FEATURE_${def.key.toUpperCase()}`
      : (def.action || `${def.key.toUpperCase()}_GENERATED`);
    const logMod = isHoroFeat ? 'horoscope' : (def.moduleId || 'horoscope');
    const cleanSummary = String(summary || def.label).trim().slice(0, 160);

    const recordFeatureLog = (actorName, actorRole, extra = '') => {
      logActivity({
        actorId: req.user.id,
        actorName: actorName || req.user.name || req.user.mobile || 'User',
        actorRole: actorRole || req.user.role,
        action: actionName,
        module: logMod,
        severity: 'info',
        targetId: def.key,
        summary: `Used ${def.label}${cleanSummary && cleanSummary !== def.label ? ` — ${cleanSummary}` : ''}${extra ? ` (${extra})` : ''}`,
        ip: req.ip,
      }, db);
      setImmediate(() => { try { writeDb(db); } catch {} });
    };

    if (req.user.role === 'company') {
      recordFeatureLog(req.user.name || 'Super Admin', 'company');
      return res.json({ allowed: true, unlimited: true, category, featureKey: def.key, used: 0, limit: 0, remaining: null });
    }

    const plans = ensureSubscriptionPlans(db);
    const list = getUserCollectionByRole(db, req.user.role);
    const account = list.find((u) => u.id === req.user.id);
    if (!account) {
      recordFeatureLog(req.user.name || req.user.mobile, req.user.role);
      return res.json({ allowed: true, unlimited: true, category, featureKey: def.key, used: 0, limit: 0, remaining: null });
    }

    const rawActivePlan = account.activePlanId
      ? plans.find((p) => p.id === account.activePlanId && isPlanUsableForExistingSubscriber(p)) || null
      : null;

    if (!rawActivePlan) {
      return res.status(403).json({
        allowed: false,
        category,
        featureKey: def.key,
        error: account.activePlanId
          ? `Your subscription plan is currently paused or unavailable. Please renew or upgrade to use ${def.label}.`
          : `Active subscription plan required to use ${def.label}. Please subscribe to a plan.`,
      });
    }

    const qCtx = resolveAccountQuotaContext(account, rawActivePlan);
    if (qCtx.isExpired) {
      return res.status(403).json({
        allowed: false,
        category,
        featureKey: def.key,
        error: `Your ${rawActivePlan.name} plan has expired. Please upgrade your subscription plan to use ${def.label}.`,
      });
    }

    const ent = resolveEffectiveEntitlements(account, rawActivePlan);
    const reqModuleId = isHoroFeat ? 'horoscope' : def.moduleId;
    if (reqModuleId && !ent.allowedModules.includes(reqModuleId)) {
      return res.status(403).json({
        allowed: false,
        category,
        featureKey: def.key,
        error: `${def.label} is not included in your ${rawActivePlan.name} plan. Please upgrade.`,
      });
    }

    const limit = isHoroFeat
      ? Number(ent.horoscopeFeatureLimits?.[def.key] || 0)
      : Number(ent.featureLimits?.[def.key] || 0);

    account.subscriptionUsage = account.subscriptionUsage || {};
    const curUsage = qCtx.curUsage;

    const usageMapKey = isHoroFeat ? 'horoscopeFeatureUsage' : 'featureUsage';
    const fpMapKey = isHoroFeat ? 'horoscopeFeatureFingerprints' : 'featureFingerprints';
    const usageMap = { ...(curUsage[usageMapKey] || {}) };
    const fpMap = { ...(curUsage[fpMapKey] || {}) };
    const fps = Array.isArray(fpMap[def.key]) ? [...fpMap[def.key]] : [];
    const currentUsed = Number(usageMap[def.key] || 0);
    const PERSON_FP_MODULES = new Set(['medical', 'career', 'business', 'finance', 'education', 'marriageGuidance']);
    const cleanFp = (isHoroFeat || PERSON_FP_MODULES.has(def.key))
      ? canonicalizePersonFingerprintString(fingerprint).slice(0, 180)
      : normQuotaText(fingerprint).slice(0, 180);

    // Smart per-person / per-input deduplication within the active pack/period bucket
    if (cleanFp && fps.includes(cleanFp)) {
      recordFeatureLog(account.name || account.mobile, req.user.role, 're-opened');
      return res.json({
        allowed: true,
        alreadyCounted: true,
        unlimited: limit === 0,
        category,
        featureKey: def.key,
        label: def.label,
        used: currentUsed,
        limit,
        quotaPeriod: qCtx.quotaPeriod,
        remaining: limit > 0 ? Math.max(0, limit - currentUsed) : null,
      });
    }

    if (limit > 0 && currentUsed >= limit) {
      return res.status(403).json({
        allowed: false,
        category,
        featureKey: def.key,
        label: def.label,
        used: currentUsed,
        limit,
        remaining: 0,
        quotaPeriod: qCtx.quotaPeriod,
        error: `${qCtx.shortPrefixEn} ${def.label} limit (${limit}) reached on your ${rawActivePlan.name} plan${qCtx.resetSuffixEn}. Please upgrade for more usage.`,
      });
    }

    if (cleanFp) {
      fps.push(cleanFp);
      fpMap[def.key] = fps;
    }
    const nextUsed = currentUsed + 1;
    usageMap[def.key] = nextUsed;

    account.subscriptionUsage[qCtx.bucketKey] = {
      ...curUsage,
      horoscopes: Number(curUsage.horoscopes || 0),
      matches: Number(curUsage.matches || 0),
      prints: Number(curUsage.prints || 0),
      printsByType: curUsage.printsByType || {},
      horoscopeFingerprints: Array.isArray(curUsage.horoscopeFingerprints) ? curUsage.horoscopeFingerprints : [],
      featureUsage: isHoroFeat ? (curUsage.featureUsage || {}) : usageMap,
      featureFingerprints: isHoroFeat ? (curUsage.featureFingerprints || {}) : fpMap,
      horoscopeFeatureUsage: isHoroFeat ? usageMap : (curUsage.horoscopeFeatureUsage || {}),
      horoscopeFeatureFingerprints: isHoroFeat ? fpMap : (curUsage.horoscopeFeatureFingerprints || {}),
    };

    logActivity({
      actorId: account.id,
      actorName: account.name || account.mobile || 'User',
      actorRole: req.user.role,
      action: actionName,
      module: logMod,
      severity: 'info',
      targetId: def.key,
      summary: `Used ${def.label}${cleanSummary && cleanSummary !== def.label ? ` — ${cleanSummary}` : ''} (${qCtx.labelEn} #${nextUsed}${limit > 0 ? `/${limit}` : ''})`,
      ip: req.ip,
    }, db);
    writeDb(db);

    return res.json({
      allowed: true,
      alreadyCounted: false,
      unlimited: limit === 0,
      category,
      featureKey: def.key,
      label: def.label,
      used: nextUsed,
      limit,
      quotaPeriod: qCtx.quotaPeriod,
      remaining: limit > 0 ? Math.max(0, limit - nextUsed) : null,
    });
  } catch {
    return res.status(500).json({ error: 'Failed to verify feature quota' });
  }
}

// Unified endpoint: enforce & consume 1 monthly quota for a specific module feature OR individual Horoscope feature
app.post('/api/subscriptions/consume-feature', authenticate, (req, res) => {
  const { category = 'module', featureKey = '', fingerprint = '', summary = '' } = req.body || {};
  return consumeTrackedFeatureQuota(req, res, {
    category: category === 'horoscope' ? 'horoscope' : 'module',
    featureKey: String(featureKey || '').trim(),
    fingerprint: String(fingerprint || '').trim(),
    summary: String(summary || '').trim(),
  });
});

// Enforce & consume 1 monthly horoscope / module quota with smart per-person deduplication (+ record in Activity Logs)
app.post('/api/subscriptions/consume-horoscope', authenticate, (req, res) => {
  try {
    const { name, dob, dobTime, dobPlace, module: reqModule = 'horoscope' } = req.body || {};
    const modKey = String(reqModule || 'horoscope').trim().toLowerCase();
    const personSummary = [name || 'Client', dob ? `DOB: ${dob}` : '', dobTime || '', dobPlace || ''].filter(Boolean).join(' • ');
    const personFingerprint = buildCanonicalPersonFingerprint({ name, dob, dobTime, dobPlace });

    // Route dedicated non-horoscope modules directly to their individual featureLimits!
    const MODULE_TO_FEATURE_KEY = {
      medical: 'medical',
      career: 'career',
      business: 'business',
      finance: 'finance',
      education: 'education',
      'marriage-guidance': 'marriageGuidance',
      marriageguidance: 'marriageGuidance',
      marriage_guidance: 'marriageGuidance',
      numerology: 'numerology',
      baby_naming: 'numerology',
      'baby-naming': 'numerology',
      manaiyadi: 'manaiyadi',
      prasannam: 'prasannam',
    };
    if (MODULE_TO_FEATURE_KEY[modKey]) {
      return consumeTrackedFeatureQuota(req, res, {
        category: 'module',
        featureKey: MODULE_TO_FEATURE_KEY[modKey],
        fingerprint: personFingerprint,
        summary: personSummary,
      });
    }

    const db = readDb();
    const MOD_LABELS = {
      horoscope: { mod: 'horoscope', action: 'HOROSCOPE_GENERATED', label: 'Horoscope' },
      search: { mod: 'horoscope', action: 'HOROSCOPE_GENERATED', label: 'Horoscope' },
      panchangam: { mod: 'horoscope', action: 'PANCHANGAM_GENERATED', label: 'Panchangam / Muhurtham' },
    };
    const modMeta = MOD_LABELS[modKey] || MOD_LABELS.horoscope;
    const recordGenLog = (actorName, actorRole, extra = '') => {
      logActivity({
        actorId: req.user.id,
        actorName: actorName || req.user.name || req.user.mobile || 'User',
        actorRole: actorRole || req.user.role,
        action: modMeta.action,
        module: modMeta.mod,
        severity: 'info',
        targetId: String(name || dob || modKey).slice(0, 80),
        summary: `Generated ${modMeta.label} for ${personSummary}${extra ? ` (${extra})` : ''}`,
        ip: req.ip,
      }, db);
      setImmediate(() => { try { writeDb(db); } catch {} });
    };

    if (req.user.role === 'company') {
      recordGenLog(req.user.name || 'Super Admin', 'company');
      return res.json({ allowed: true, unlimited: true, used: 0, limit: 0 });
    }
    const plans = ensureSubscriptionPlans(db);
    const list = getUserCollectionByRole(db, req.user.role);
    const account = list.find((u) => u.id === req.user.id);
    if (!account) {
      recordGenLog(req.user.name || req.user.mobile, req.user.role);
      return res.json({ allowed: true, unlimited: true, used: 0, limit: 0 });
    }

    const rawActivePlan = account.activePlanId
      ? plans.find((p) => p.id === account.activePlanId && isPlanUsableForExistingSubscriber(p)) || null
      : null;

    if (!rawActivePlan) {
      return res.status(403).json({
        allowed: false,
        error: account.activePlanId
          ? 'Your subscription plan is currently paused or unavailable. Please renew or upgrade to generate horoscopes.'
          : 'Active subscription plan required to generate horoscopes. Please subscribe to a plan.',
      });
    }

    const qCtx = resolveAccountQuotaContext(account, rawActivePlan);
    if (qCtx.isExpired) {
      return res.status(403).json({
        allowed: false,
        error: `Your ${rawActivePlan.name} plan has expired. Please upgrade your subscription plan to generate horoscopes.`,
      });
    }

    const ent = resolveEffectiveEntitlements(account, rawActivePlan);
    if (!ent.allowedModules.includes('horoscope')) {
      return res.status(403).json({
        allowed: false,
        error: `Horoscope generation is not included in your ${rawActivePlan.name} plan. Please upgrade.`,
      });
    }

    account.subscriptionUsage = account.subscriptionUsage || {};
    const curUsage = qCtx.curUsage;
    const currentHoroscopes = Number(curUsage.horoscopes || 0);
    const fingerprints = Array.isArray(curUsage.horoscopeFingerprints) ? [...curUsage.horoscopeFingerprints] : [];
    const screenLimit = Number(ent.horoscopeFeatureLimits?.screen || 0);
    const horoFeatUsage = { ...(curUsage.horoscopeFeatureUsage || {}) };
    const horoFeatFps = { ...(curUsage.horoscopeFeatureFingerprints || {}) };
    const screenUsed = Number(horoFeatUsage.screen || 0);
    const screenFps = Array.isArray(horoFeatFps.screen) ? [...horoFeatFps.screen] : [];

    const pickEffectiveHoroscopeCap = (maxH, curH, scrL, curS) => {
      if (scrL > 0 && maxH > 0) {
        return scrL <= maxH ? { limit: scrL, used: curS } : { limit: maxH, used: curH };
      }
      if (scrL > 0) return { limit: scrL, used: curS };
      if (maxH > 0) return { limit: maxH, used: curH };
      return { limit: 0, used: curH };
    };

    // Re-opening or switching tabs for an already-counted person in this pack/period does NOT deduct again
    if (personFingerprint && fingerprints.includes(personFingerprint)) {
      recordGenLog(account.name || account.mobile, req.user.role, 're-opened');
      const eff = pickEffectiveHoroscopeCap(ent.maxHoroscopesPerMonth, currentHoroscopes, screenLimit, screenUsed);
      return res.json({
        allowed: true,
        alreadyCounted: true,
        unlimited: eff.limit === 0,
        used: eff.used,
        limit: eff.limit,
        quotaPeriod: qCtx.quotaPeriod,
        remaining: eff.limit > 0 ? Math.max(0, eff.limit - eff.used) : null,
      });
    }

    if (screenLimit > 0 && screenUsed >= screenLimit) {
      return res.status(403).json({
        allowed: false,
        used: screenUsed,
        limit: screenLimit,
        quotaPeriod: qCtx.quotaPeriod,
        error: `${qCtx.shortPrefixEn} Horoscope Screen View limit (${screenLimit}) reached on your ${rawActivePlan.name} plan${qCtx.resetSuffixEn}. Please upgrade for more horoscopes.`,
      });
    }

    if (ent.maxHoroscopesPerMonth > 0 && currentHoroscopes >= ent.maxHoroscopesPerMonth) {
      return res.status(403).json({
        allowed: false,
        used: currentHoroscopes,
        limit: ent.maxHoroscopesPerMonth,
        quotaPeriod: qCtx.quotaPeriod,
        error: `${qCtx.shortPrefixEn} Horoscope limit (${ent.maxHoroscopesPerMonth}) reached on your ${rawActivePlan.name} plan${qCtx.resetSuffixEn}. Please upgrade for more horoscopes.`,
      });
    }

    if (personFingerprint) {
      fingerprints.push(personFingerprint);
      if (!screenFps.includes(personFingerprint)) screenFps.push(personFingerprint);
    }

    const nextUsed = currentHoroscopes + 1;
    const nextScreenUsed = screenUsed + 1;
    horoFeatUsage.screen = nextScreenUsed;
    horoFeatFps.screen = screenFps;
    account.subscriptionUsage[qCtx.bucketKey] = {
      ...curUsage,
      horoscopes: nextUsed,
      matches: Number(curUsage.matches || 0),
      prints: Number(curUsage.prints || 0),
      printsByType: curUsage.printsByType || {},
      horoscopeFingerprints: fingerprints,
      horoscopeFeatureUsage: horoFeatUsage,
      horoscopeFeatureFingerprints: horoFeatFps,
    };
    logActivity({
      actorId: account.id,
      actorName: account.name || account.mobile || 'User',
      actorRole: req.user.role,
      action: modMeta.action,
      module: modMeta.mod,
      severity: 'info',
      targetId: String(name || dob || modKey).slice(0, 80),
      summary: `Generated ${modMeta.label} for ${personSummary} (${qCtx.labelEn} #${nextUsed})`,
      ip: req.ip,
    }, db);
    writeDb(db);

    const eff = pickEffectiveHoroscopeCap(ent.maxHoroscopesPerMonth, nextUsed, screenLimit, nextScreenUsed);
    return res.json({
      allowed: true,
      alreadyCounted: false,
      unlimited: eff.limit === 0,
      used: eff.used,
      limit: eff.limit,
      quotaPeriod: qCtx.quotaPeriod,
      remaining: eff.limit > 0 ? Math.max(0, eff.limit - eff.used) : null,
    });
  } catch {
    return res.status(500).json({ error: 'Failed to verify horoscope quota' });
  }
});

// Authenticated Logout & Auto Session Timeout Activity Logger
app.post('/api/auth/logout', authenticate, (req, res) => {
  try {
    const db = readDb();
    const reason = String(req.body?.reason || 'manual').toLowerCase();
    const isTimeout = reason === 'timeout';
    const list = req.user.role === 'company' ? [] : getUserCollectionByRole(db, req.user.role);
    const acct = list.find((u) => u.id === req.user.id);
    const actorName = acct?.name || acct?.shopName || req.user.name || req.user.mobile || 'User';
    logActivity({
      actorId: req.user.id,
      actorName,
      actorRole: req.user.role,
      action: isTimeout ? 'SESSION_TIMEOUT_LOGOUT' : 'LOGOUT',
      module: 'auth',
      severity: isTimeout ? 'warning' : 'info',
      targetId: acct?.mobile || req.user.mobile || req.user.id,
      summary: isTimeout
        ? `${actorName} (${req.user.role}) was automatically logged out due to 30-min inactivity`
        : `${actorName} (${req.user.role}) signed out`,
      ip: req.ip,
    }, db);
    setImmediate(() => { try { writeDb(db); } catch {} });
    return res.json({ ok: true });
  } catch {
    return res.json({ ok: false });
  }
});

// General authenticated activity tracker (Matchmaking, Numerology, Panchangam, Guidance, etc.)
app.post('/api/activity/track', authenticate, (req, res) => {
  try {
    const db = readDb();
    const { module: mod = 'horoscope', action = 'MODULE_GENERATED', summary = '', targetId = '', severity = 'info' } = req.body || {};
    if (!summary) return res.json({ ok: true });
    const list = req.user.role === 'company' ? [] : getUserCollectionByRole(db, req.user.role);
    const acct = list.find((u) => u.id === req.user.id);
    logActivity({
      actorId: req.user.id,
      actorName: acct?.name || acct?.shopName || req.user.name || req.user.mobile || 'User',
      actorRole: req.user.role,
      action: String(action).slice(0, 60),
      module: String(mod).toLowerCase().slice(0, 30),
      severity: ['info', 'success', 'warning', 'critical'].includes(severity) ? severity : 'info',
      targetId: String(targetId || '').slice(0, 80),
      summary: String(summary).slice(0, 320),
      ip: req.ip,
    }, db);
    setImmediate(() => { try { writeDb(db); } catch {} });
    return res.json({ ok: true });
  } catch {
    return res.json({ ok: false });
  }
});

// Authenticated user: Activate a subscription plan (post-payment or plan switch)
function ensureCouponsAndReferralConfig(db) {
  let dirty = false;
  if (!Array.isArray(db.coupons)) {
    const now = new Date().toISOString();
    db.coupons = [
      {
        id: 'cpn-launch20',
        code: 'LAUNCH20',
        description: '20% Launch Offer on Astrologer & Client Plans',
        discountType: 'percent',
        discountValue: 20,
        targetRole: 'all',
        maxUses: 0,
        usedCount: 0,
        expiresAt: '',
        active: true,
        createdAt: now,
        updatedAt: now,
      },
      {
        id: 'cpn-astro100',
        code: 'ASTRO100',
        description: 'Flat ₹100 Off for Astrologers',
        discountType: 'flat',
        discountValue: 100,
        targetRole: 'astrologer',
        maxUses: 0,
        usedCount: 0,
        expiresAt: '',
        active: true,
        createdAt: now,
        updatedAt: now,
      },
    ];
    dirty = true;
  }
  if (!db.referralConfig || typeof db.referralConfig !== 'object') {
    db.referralConfig = {
      enabled: true,
      commissionPercent: 15,
      referredDiscountPercent: 5,
      minPayoutInr: 500,
      notes: 'Astrologers earn commission when their referred clients activate a paid subscription plan.',
      updatedAt: new Date().toISOString(),
    };
    dirty = true;
  }
  if (!Array.isArray(db.referralCommissions)) {
    db.referralCommissions = [];
    dirty = true;
  }
  if (dirty) writeDb(db);
}

function evaluateCouponForPlan(db, rawCode, plan, userRole) {
  ensureCouponsAndReferralConfig(db);
  const code = normalizePromoCodeValue(rawCode);
  if (!code) return { valid: false, error: 'Please enter a promo/coupon code.' };
  if (plan && plan.id && !isPromoCodeApplicableForPlan(plan)) {
    return { valid: false, error: `Promo codes are not applicable for "${plan.name || 'this plan'}".` };
  }

  // STRICT Promo-Code-Only Plan Validation:
  // Activates ONLY when the exact promo code defined on this plan is entered!
  if (plan && isPromoCodeOnlyPlan(plan)) {
    const definedCode = normalizePromoCodeValue(plan.promoCode);
    if (!definedCode) {
      return { valid: false, error: `No promo code has been configured for "${plan.name}". Please contact Astrojit support.` };
    }
    const roleAllowed =
      userRole === 'company' ||
      plan.targetRole === userRole ||
      (userRole === 'client' && plan.targetRole === 'matrimony');
    if (!roleAllowed) {
      return { valid: false, error: `This pack (${plan.name}) is for ${plan.targetRole} accounts.` };
    }
    if (plan.validityMode === 'fixed_date' && plan.fixedExpiryDate) {
      const fixedEndMs = getFixedExpiryEndMs(plan.fixedExpiryDate);
      if (fixedEndMs && Date.now() > fixedEndMs) {
        return { valid: false, error: `This offer expired on ${plan.fixedExpiryDate}.` };
      }
    }
    const maxUses = Math.max(0, parseInt(plan.promoCodeMaxUses, 10) || 0);
    const usedCount = Math.max(0, parseInt(plan.promoCodeUsedCount, 10) || 0);
    if (maxUses > 0 && usedCount >= maxUses) {
      return { valid: false, error: `Promo code redemption limit has been reached for "${plan.name}".` };
    }
    if (code !== definedCode) {
      return { valid: false, error: 'Invalid promo code. Please enter the exact promo code for this pack.' };
    }
    return {
      valid: true,
      planDefinedPromo: true,
      promoUnlock: true,
      coupon: {
        code: definedCode,
        discountType: 'percent',
        discountValue: 100,
        targetRole: plan.targetRole,
        restrictedPlanId: plan.id,
        restrictedPlanName: plan.name,
        planDefined: true,
      },
      originalPriceInr: 0,
      discountInr: 0,
      finalPriceInr: 0,
    };
  }

  const coupon = db.coupons.find((c) => String(c.code || '').toUpperCase() === code);
  if (!coupon) return { valid: false, error: `Promo/Coupon code "${code}" is invalid or not found.` };
  if (coupon.active === false) return { valid: false, error: `Coupon "${code}" is inactive.` };
  if (coupon.expiresAt) {
    const expDate = new Date(coupon.expiresAt);
    if (!Number.isNaN(expDate.getTime()) && expDate.getTime() < Date.now() - 86400000) {
      return { valid: false, error: `Coupon "${code}" has expired.` };
    }
  }
  if (coupon.maxUses > 0 && Number(coupon.usedCount || 0) >= Number(coupon.maxUses)) {
    return { valid: false, error: `Coupon "${code}" usage limit has been reached.` };
  }
  if (coupon.targetRole && coupon.targetRole !== 'all' && coupon.targetRole !== userRole && coupon.targetRole !== plan.targetRole) {
    return { valid: false, error: `Coupon "${code}" is valid only for ${coupon.targetRole} plans.` };
  }
  const origPrice = Number(plan.priceInr || 0);
  let discountInr = 0;
  if (coupon.discountType === 'flat') {
    discountInr = Math.min(origPrice, Math.max(0, Number(coupon.discountValue || 0)));
  } else {
    const pct = Math.min(100, Math.max(0, Number(coupon.discountValue || 0)));
    discountInr = Math.round((origPrice * pct) / 100);
  }
  const finalPriceInr = Math.max(0, origPrice - discountInr);
  return { valid: true, coupon, originalPriceInr: origPrice, discountInr, finalPriceInr };
}

// Validate a promo/coupon code against a plan
app.post('/api/coupons/validate', authenticate, (req, res) => {
  try {
    const { code, planId } = req.body || {};
    const db = readDb();
    const plans = ensureSubscriptionPlans(db);
    if (planId) {
      const plan = plans.find((p) => p.id === planId);
      if (!plan) return res.status(404).json({ error: 'Plan not found' });
      const result = evaluateCouponForPlan(db, code, plan, req.user.role);
      if (!result.valid) return res.status(400).json({ error: result.error });
      return res.json(result);
    }

    // Generic top-bar validation: check role-matching plans
    const rolePlans = plans.filter(
      (p) =>
        isPlanOpenForNewSubscription(p) &&
        (req.user.role === 'company' || p.targetRole === req.user.role || (req.user.role === 'client' && p.targetRole === 'matrimony'))
    );
    const cleanInput = normalizePromoCodeValue(code);
    // 1. Check if the entered code exactly matches a Promo-Code-Only plan's defined promo code
    const matchedPromoPlan = rolePlans.find(
      (p) => isPromoCodeOnlyPlan(p) && normalizePromoCodeValue(p.promoCode) === cleanInput && cleanInput.length > 0
    );
    if (matchedPromoPlan) {
      const result = evaluateCouponForPlan(db, code, matchedPromoPlan, req.user.role);
      if (!result.valid) return res.status(400).json({ error: result.error });
      return res.json(result);
    }

    // 2. Otherwise check regular plans where Promo Code Applicable tick box is enabled
    const regularPromoPlan = rolePlans.find((p) => !isPromoCodeOnlyPlan(p) && isPromoCodeApplicableForPlan(p));
    if (!regularPromoPlan) {
      const hasAnyPromoOnly = rolePlans.some((p) => isPromoCodeOnlyPlan(p));
      return res.status(400).json({
        error: hasAnyPromoOnly
          ? 'Invalid promo code. Please enter the exact promo code for the pack.'
          : 'Promo codes are not applicable for any currently active plans.',
      });
    }
    const result = evaluateCouponForPlan(db, code, regularPromoPlan, req.user.role);
    if (!result.valid) return res.status(400).json({ error: result.error });
    return res.json(result);
  } catch (err) {
    return res.status(500).json({ error: 'Failed to validate coupon code' });
  }
});

// Super Admin: Get all coupons, referral config & referral commissions
app.get('/api/company/coupons', authenticate, (req, res) => {
  const authCtx = requireCompanyAccess(req, res);
  if (!authCtx) return;
  const { db } = authCtx;
  ensureCouponsAndReferralConfig(db);
  return res.json({
    coupons: db.coupons,
    referralConfig: db.referralConfig,
    referralCommissions: db.referralCommissions,
  });
});

// Super Admin: Create coupon
app.post('/api/company/coupons', authenticate, (req, res) => {
  try {
    if (req.user.role !== 'company' || req.user.adminLevel === 'admin') {
      return res.status(403).json({ error: 'Only Super Admin can manage coupons.' });
    }
    const db = readDb();
    ensureCouponsAndReferralConfig(db);
    const {
      code,
      description = '',
      discountType = 'percent',
      discountValue = 10,
      targetRole = 'all',
      maxUses = 0,
      expiresAt = '',
      active = true,
    } = req.body || {};
    const cleanCode = String(code || '').trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '');
    if (!cleanCode || cleanCode.length < 3) {
      return res.status(400).json({ error: 'Coupon code must be at least 3 alphanumeric characters.' });
    }
    if (db.coupons.some((c) => c.code.toUpperCase() === cleanCode)) {
      return res.status(409).json({ error: `Coupon code "${cleanCode}" already exists.` });
    }
    const now = new Date().toISOString();
    const newCoupon = {
      id: `cpn-${uuidv4().slice(0, 8)}`,
      code: cleanCode,
      description: String(description || '').trim(),
      discountType: discountType === 'flat' ? 'flat' : 'percent',
      discountValue: Math.max(0, Number(discountValue) || 0),
      targetRole: ['all', 'astrologer', 'client'].includes(targetRole) ? targetRole : 'all',
      maxUses: Math.max(0, parseInt(maxUses, 10) || 0),
      usedCount: 0,
      expiresAt: String(expiresAt || '').trim(),
      active: active !== false,
      createdAt: now,
      updatedAt: now,
    };
    db.coupons.unshift(newCoupon);
    writeDb(db);
    logActivity({
      actorId: req.user.id,
      actorName: req.user.name || 'Super Admin',
      actorRole: req.user.role,
      action: 'coupon_created',
      module: 'coupons',
      targetId: newCoupon.id,
      summary: `Created coupon ${newCoupon.code} (${newCoupon.discountType === 'flat' ? `₹${newCoupon.discountValue}` : `${newCoupon.discountValue}%`} off)`,
    });
    return res.status(201).json({ coupon: newCoupon });
  } catch (err) {
    return res.status(500).json({ error: 'Failed to create coupon' });
  }
});

// Super Admin: Update coupon
app.patch('/api/company/coupons/:id', authenticate, (req, res) => {
  try {
    if (req.user.role !== 'company' || req.user.adminLevel === 'admin') {
      return res.status(403).json({ error: 'Only Super Admin can edit coupons.' });
    }
    const db = readDb();
    ensureCouponsAndReferralConfig(db);
    const coupon = db.coupons.find((c) => c.id === req.params.id);
    if (!coupon) return res.status(404).json({ error: 'Coupon not found' });
    const { code, description, discountType, discountValue, targetRole, maxUses, expiresAt, active } = req.body || {};
    if (code !== undefined) {
      const cleanCode = String(code).trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '');
      if (cleanCode.length >= 3) coupon.code = cleanCode;
    }
    if (description !== undefined) coupon.description = String(description).trim();
    if (discountType !== undefined) coupon.discountType = discountType === 'flat' ? 'flat' : 'percent';
    if (discountValue !== undefined) coupon.discountValue = Math.max(0, Number(discountValue) || 0);
    if (targetRole !== undefined && ['all', 'astrologer', 'client'].includes(targetRole)) coupon.targetRole = targetRole;
    if (maxUses !== undefined) coupon.maxUses = Math.max(0, parseInt(maxUses, 10) || 0);
    if (expiresAt !== undefined) coupon.expiresAt = String(expiresAt || '').trim();
    if (active !== undefined) coupon.active = Boolean(active);
    coupon.updatedAt = new Date().toISOString();
    writeDb(db);
    return res.json({ coupon });
  } catch {
    return res.status(500).json({ error: 'Failed to update coupon' });
  }
});

// Super Admin: Delete coupon
app.delete('/api/company/coupons/:id', authenticate, (req, res) => {
  try {
    if (req.user.role !== 'company' || req.user.adminLevel === 'admin') {
      return res.status(403).json({ error: 'Only Super Admin can delete coupons.' });
    }
    const db = readDb();
    ensureCouponsAndReferralConfig(db);
    const idx = db.coupons.findIndex((c) => c.id === req.params.id);
    if (idx === -1) return res.status(404).json({ error: 'Coupon not found' });
    const [removed] = db.coupons.splice(idx, 1);
    writeDb(db);
    return res.json({ deleted: true, id: removed.id });
  } catch {
    return res.status(500).json({ error: 'Failed to delete coupon' });
  }
});

// Super Admin: Update Astrologer Referral Commission Configuration
app.put('/api/company/referral-config', authenticate, (req, res) => {
  try {
    if (req.user.role !== 'company' || req.user.adminLevel === 'admin') {
      return res.status(403).json({ error: 'Only Super Admin can edit referral commission settings.' });
    }
    const db = readDb();
    ensureCouponsAndReferralConfig(db);
    const { enabled, commissionPercent, referredDiscountPercent, minPayoutInr, notes } = req.body || {};
    if (enabled !== undefined) db.referralConfig.enabled = Boolean(enabled);
    if (commissionPercent !== undefined) db.referralConfig.commissionPercent = Math.min(80, Math.max(0, Number(commissionPercent) || 0));
    if (referredDiscountPercent !== undefined) db.referralConfig.referredDiscountPercent = Math.min(50, Math.max(0, Number(referredDiscountPercent) || 0));
    if (minPayoutInr !== undefined) db.referralConfig.minPayoutInr = Math.max(0, Number(minPayoutInr) || 0);
    if (notes !== undefined) db.referralConfig.notes = String(notes || '').trim();
    db.referralConfig.updatedAt = new Date().toISOString();
    writeDb(db);
    logActivity({
      actorId: req.user.id,
      actorName: req.user.name || 'Super Admin',
      actorRole: req.user.role,
      action: 'referral_config_updated',
      module: 'coupons',
      summary: `Updated Astrologer Referral Commission to ${db.referralConfig.commissionPercent}% (Enabled: ${db.referralConfig.enabled})`,
    });
    return res.json({ referralConfig: db.referralConfig });
  } catch {
    return res.status(500).json({ error: 'Failed to update referral commission settings' });
  }
});

// Super Admin: Mark referral commission payout status (pending -> paid)
app.patch('/api/company/referral-commissions/:id', authenticate, (req, res) => {
  try {
    if (req.user.role !== 'company' || req.user.adminLevel === 'admin') {
      return res.status(403).json({ error: 'Only Super Admin can update referral commission payouts.' });
    }
    const db = readDb();
    ensureCouponsAndReferralConfig(db);
    const entry = db.referralCommissions.find((r) => r.id === req.params.id);
    if (!entry) return res.status(404).json({ error: 'Commission record not found' });
    const { status, payoutReference } = req.body || {};
    if (status === 'paid' || status === 'pending') entry.status = status;
    if (payoutReference !== undefined) entry.payoutReference = String(payoutReference || '').trim();
    if (entry.status === 'paid') entry.paidAt = new Date().toISOString();
    writeDb(db);
    return res.json({ commission: entry });
  } catch {
    return res.status(500).json({ error: 'Failed to update commission status' });
  }
});

function activateSubscriptionInDb(db, { userId, userRole, planId, couponCode = '', paymentOrderId = '', paidAmountInr = null, allowAdminOverride = false }) {
  ensureCouponsAndReferralConfig(db);
  const plans = ensureSubscriptionPlans(db);
  const plan = plans.find((p) => p.id === planId && isPlanOpenForNewSubscription(p));
  if (!plan) return { statusCode: 404, error: 'Active subscription plan not found' };
  const roleAllowed = plan.targetRole === userRole || (userRole === 'client' && plan.targetRole === 'matrimony');
  if (!roleAllowed) {
    return { statusCode: 403, error: `This plan (${plan.name}) is for ${plan.targetRole} accounts.` };
  }

  const list = getUserCollectionByRole(db, userRole);
  const account = list.find((u) => u.id === userId);
  if (!account) return { statusCode: 404, error: 'Account not found' };

  const promoOnly = isPromoCodeOnlyPlan(plan);
  let finalPriceInr = promoOnly ? 0 : Number(plan.priceInr || 0);
  let discountInr = 0;
  let appliedCouponCode = '';
  const hasCouponInput = Boolean(couponCode && String(couponCode).trim());

  // Promo-code-only plans require a valid promo code for self-activation (Super Admin manual assign passes paymentOrderId)
  if (promoOnly && !hasCouponInput && !paymentOrderId) {
    return { statusCode: 400, error: 'A valid Promo Code is required to activate this plan.' };
  }

  if (hasCouponInput) {
    if (!isPromoCodeApplicableForPlan(plan) && !paymentOrderId) {
      return { statusCode: 400, error: `Promo codes are not applicable for "${plan.name}".` };
    }
    const check = evaluateCouponForPlan(db, couponCode, plan, userRole);
    if (check.valid) {
      discountInr = check.discountInr;
      finalPriceInr = promoOnly ? 0 : check.finalPriceInr;
      appliedCouponCode = check.coupon.code;
      if (check.planDefinedPromo) {
        plan.promoCodeUsedCount = Number(plan.promoCodeUsedCount || 0) + 1;
        plan.updatedAt = new Date().toISOString();
      } else {
        check.coupon.usedCount = Number(check.coupon.usedCount || 0) + 1;
        check.coupon.updatedAt = new Date().toISOString();
      }
    } else if (!paymentOrderId) {
      return { statusCode: 400, error: check.error };
    }
  }
  if (paidAmountInr !== null && Number.isFinite(Number(paidAmountInr))) {
    finalPriceInr = Number(paidAmountInr);
  }

  const now = new Date();
  let exp = new Date(now);

  // Enforce fixed global expiry date (e.g., 2026-12-31) irrespective of activation date
  if (plan.validityMode === 'fixed_date' && plan.fixedExpiryDate) {
    const fixedEndMs = getFixedExpiryEndMs(plan.fixedExpiryDate);
    if (!fixedEndMs) {
      return { statusCode: 400, error: 'Invalid fixed expiry date configured on this plan.' };
    }
    if (now.getTime() > fixedEndMs) {
      return { statusCode: 400, error: `This plan expired on ${plan.fixedExpiryDate} and can no longer be activated.` };
    }
    exp = new Date(fixedEndMs);
  } else if (plan.billingCycle === 'yearly') {
    exp.setFullYear(exp.getFullYear() + 1);
  } else if (plan.billingCycle === 'quarterly') {
    exp.setMonth(exp.getMonth() + 3);
  } else {
    exp.setMonth(exp.getMonth() + 1);
  }

  // Prevent self-service re-activation of the same Trial plan more than once per account (Super Admin manual/bulk allotment can override)
  if (plan.isTrial || plan.billingCycle === 'trial') {
    const usedTrials = Array.isArray(account.usedTrialPlanIds) ? account.usedTrialPlanIds : [];
    if (!allowAdminOverride && usedTrials.includes(plan.id) && account.activePlanId !== plan.id) {
      return { statusCode: 400, error: 'You have already used this trial plan.' };
    }
    if (!usedTrials.includes(plan.id)) {
      account.usedTrialPlanIds = [...usedTrials, plan.id];
    }
  }

  // Auto-clear any prior per-user custom limit/module overrides whenever a new plan/cycle is activated
  clearAccountCustomOverrides(account);

  account.activePlanId = plan.id;
  account.subscriptionPlanName = plan.name;
  account.subscriptionCycleId = `pack_${plan.id}_${now.getTime()}_${uuidv4().slice(0, 4)}`;
  account.subscriptionStartedAt = now.toISOString();
  account.subscriptionExpiresAt = exp.toISOString();
  account.lastPaidAmountInr = finalPriceInr;
  if (paymentOrderId) account.lastPaymentOrderId = paymentOrderId;
  if (appliedCouponCode) account.lastAppliedCoupon = appliedCouponCode;
  if (userRole === 'client') {
    const ent = resolveEffectiveEntitlements(account, plan);
    if (ent.allowedModules.includes('matchmaking')) {
      account.isMatchmakingSubscribed = true;
    }
  }

  // Track Astrologer Referral Commission automatically if enabled & account was referred by an astrologer
  if (db.referralConfig?.enabled && finalPriceInr > 0 && Number(db.referralConfig.commissionPercent) > 0) {
    const refAstro = (db.astrologers || []).find(
      (a) =>
        (account.referredByAstrologerId && a.id === account.referredByAstrologerId) ||
        (account.astrologerReferralCode && a.referralCode && a.referralCode.toUpperCase() === String(account.astrologerReferralCode).toUpperCase())
    );
    if (refAstro && refAstro.id !== account.id) {
      const commPct = Number(db.referralConfig.commissionPercent);
      const commInr = Math.round((finalPriceInr * commPct) / 100);
      if (commInr > 0) {
        db.referralCommissions.unshift({
          id: `comm-${uuidv4().slice(0, 8)}`,
          astrologerId: refAstro.id,
          astrologerName: refAstro.name || refAstro.mobile,
          clientId: account.id,
          clientName: account.name || account.mobile,
          planId: plan.id,
          planName: plan.name,
          orderAmountInr: finalPriceInr,
          paymentOrderId: paymentOrderId || null,
          couponCode: appliedCouponCode || null,
          commissionPercent: commPct,
          commissionInr: commInr,
          status: 'pending',
          createdAt: now.toISOString(),
        });
      }
    }
  }

  logActivity({
    actorId: account.id,
    actorName: account.name || account.mobile || userRole,
    actorRole: userRole,
    action: 'subscription_activated',
    module: 'subscriptions',
    targetId: plan.id,
    summary: `Activated ${plan.name} (₹${finalPriceInr}/${plan.billingCycle}${paymentOrderId ? ` • Order Ref: ${paymentOrderId}` : ''}${appliedCouponCode ? ` • Coupon: ${appliedCouponCode}` : ''})`,
  }, db);

  return {
    message: `Activated ${plan.name}`,
    activePlanId: plan.id,
    activePlan: sanitizePlanForResponse(plan, false),
    subscriptionStartedAt: account.subscriptionStartedAt,
    subscriptionExpiresAt: account.subscriptionExpiresAt,
    finalPriceInr,
    discountInr,
    appliedCouponCode,
    paymentOrderId: paymentOrderId || null,
  };
}

// Create HDFC SmartGateway checkout session for a subscription plan (server-side price & coupon validation)
app.post('/api/subscriptions/hdfc/checkout', authenticate, async (req, res) => {
  try {
    const { planId, couponCode = '', returnUrl = '' } = req.body || {};
    if (!planId) return res.status(400).json({ error: 'planId is required' });

    const db = readDb();
    ensureCouponsAndReferralConfig(db);
    const plans = ensureSubscriptionPlans(db);
    const plan = plans.find((p) => p.id === planId && isPlanOpenForNewSubscription(p));
    if (!plan) return res.status(404).json({ error: 'Active subscription plan not found' });

    const roleAllowed = plan.targetRole === req.user.role || (req.user.role === 'client' && plan.targetRole === 'matrimony');
    if (!roleAllowed) {
      return res.status(403).json({ error: `This plan (${plan.name}) is for ${plan.targetRole} accounts.` });
    }

    const list = getUserCollectionByRole(db, req.user.role);
    const account = list.find((u) => u.id === req.user.id);
    if (!account) return res.status(404).json({ error: 'Account not found' });

    const promoOnly = isPromoCodeOnlyPlan(plan);
    const originalPriceInr = promoOnly ? 0 : Number(plan.priceInr || 0);
    let finalPriceInr = originalPriceInr;
    let discountInr = 0;
    let appliedCouponCode = '';
    const hasCouponInput = Boolean(couponCode && String(couponCode).trim());

    // Promo-Code-Only plan: NO pricing & NO payment required — strictly unlocked by a valid promo code
    if (promoOnly) {
      if (!hasCouponInput) {
        return res.status(400).json({ error: 'A valid Promo Code is required to unlock this plan (no payment needed).' });
      }
      const check = evaluateCouponForPlan(db, couponCode, plan, req.user.role);
      if (!check.valid) return res.status(400).json({ error: check.error });
      const subRes = activateSubscriptionInDb(db, {
        userId: req.user.id,
        userRole: req.user.role,
        planId: plan.id,
        couponCode: check.coupon.code,
      });
      if (subRes.error) return res.status(subRes.statusCode || 400).json({ error: subRes.error });
      writeDb(db);
      return res.json({
        freeActivated: true,
        promoUnlocked: true,
        paymentRequired: false,
        ...subRes,
      });
    }

    if (hasCouponInput) {
      if (!isPromoCodeApplicableForPlan(plan)) {
        return res.status(400).json({ error: `Promo codes are not applicable for "${plan.name}".` });
      }
      const check = evaluateCouponForPlan(db, couponCode, plan, req.user.role);
      if (!check.valid) return res.status(400).json({ error: check.error });
      discountInr = check.discountInr;
      finalPriceInr = check.finalPriceInr;
      appliedCouponCode = check.coupon.code;
    }

    // Free plan or 100%-discount coupon activates immediately without gateway redirect
    if (finalPriceInr <= 0) {
      const subRes = activateSubscriptionInDb(db, {
        userId: req.user.id,
        userRole: req.user.role,
        planId: plan.id,
        couponCode: appliedCouponCode,
      });
      if (subRes.error) return res.status(subRes.statusCode || 400).json({ error: subRes.error });
      writeDb(db);
      return res.json({
        freeActivated: true,
        ...subRes,
      });
    }

    if (!Array.isArray(db.payments)) db.payments = [];
    const orderId = `AJ_SUB_${Date.now()}_${Math.floor(1000 + Math.random() * 9000)}`;
    const baseReturn = returnUrl || getHdfcConfig().returnUrl;
    const returnWithOrder = baseReturn.includes('?')
      ? `${baseReturn}&hdfc_order_id=${encodeURIComponent(orderId)}`
      : `${baseReturn}?hdfc_order_id=${encodeURIComponent(orderId)}`;

    const session = await createHdfcSession({
      orderId,
      amountInr: finalPriceInr,
      customerId: account.id,
      customerEmail: account.email || '',
      customerPhone: account.mobile || '',
      firstName: account.name || 'Astrojit User',
      description: `Astrojit ${plan.name} (${plan.billingCycle})`,
      returnUrl: returnWithOrder,
    });

    const now = new Date().toISOString();
    const record = {
      id: uuidv4(),
      orderId,
      gateway: 'hdfc_smartgateway',
      userId: account.id,
      userRole: req.user.role,
      userName: account.name || '',
      userMobile: account.mobile || '',
      purpose: 'subscription',
      referenceId: plan.id,
      planName: plan.name,
      billingCycle: plan.billingCycle,
      couponCode: appliedCouponCode || '',
      originalAmountInr: originalPriceInr,
      discountInr,
      amountInr: Number(finalPriceInr.toFixed(2)),
      currency: 'INR',
      status: 'created',
      sandboxMock: Boolean(session.sandboxMock),
      subscriptionActivated: false,
      transactionId: null,
      createdAt: now,
      updatedAt: now,
    };

    db.payments.push(record);
    logActivity({
      actorId: account.id,
      actorName: account.name || account.mobile || req.user.role,
      actorRole: req.user.role,
      action: 'hdfc_subscription_session_created',
      module: 'payments',
      severity: 'info',
      targetId: orderId,
      summary: `HDFC SmartGateway checkout created for ${plan.name} (₹${finalPriceInr.toFixed(2)}${appliedCouponCode ? ` • Coupon: ${appliedCouponCode}` : ''})`,
    }, db);
    writeDb(db);

    return res.json({
      freeActivated: false,
      gateway: 'HDFC SmartGateway',
      hdfcConfigured: getHdfcConfig().configured,
      orderId,
      paymentUrl: session.paymentUrl,
      sdkPayload: session.sdkPayload || null,
      sandboxMock: Boolean(session.sandboxMock),
      status: session.status,
      planId: plan.id,
      planName: plan.name,
      billingCycle: plan.billingCycle,
      originalAmountInr: originalPriceInr,
      discountInr,
      amountInr: Number(finalPriceInr.toFixed(2)),
      appliedCouponCode,
      payment: record,
    });
  } catch (error) {
    res.status(500).json({ error: error.message || 'Failed to initiate HDFC SmartGateway checkout' });
  }
});

app.post('/api/subscriptions/activate', authenticate, (req, res) => {
  try {
    const { planId, couponCode = '' } = req.body || {};
    if (!planId) return res.status(400).json({ error: 'planId is required' });
    const db = readDb();
    const subRes = activateSubscriptionInDb(db, {
      userId: req.user.id,
      userRole: req.user.role,
      planId,
      couponCode,
    });
    if (subRes.error) return res.status(subRes.statusCode || 400).json({ error: subRes.error });
    writeDb(db);
    res.json(subRes);
  } catch {
    res.status(500).json({ error: 'Failed to activate subscription plan' });
  }
});

// Super Admin ONLY: Directly activate/assign any subscription plan to an Astrologer, Client, or Vendor
app.post('/api/company/subscriptions/assign', authenticate, (req, res) => {
  const authCtx = requireCompanyAccess(req, res, { superAdminOnly: true });
  if (!authCtx) return;
  try {
    const { db, admin } = authCtx;
    const {
      userId,
      userRole = 'astrologer',
      planId,
      paymentMode = 'complimentary',
      paidAmountInr = 0,
      customDays = 0,
      note = '',
    } = req.body || {};

    if (!userId || !planId) {
      return res.status(400).json({ error: 'userId and planId are required' });
    }
    const cleanRole = ['astrologer', 'client', 'vendor'].includes(userRole) ? userRole : 'astrologer';
    const amountNum = paymentMode === 'complimentary' ? 0 : Math.max(0, Number(paidAmountInr) || 0);
    const orderRef = `ADMIN-${paymentMode.toUpperCase()}-${uuidv4().slice(0, 6).toUpperCase()}`;

    const subRes = activateSubscriptionInDb(db, {
      userId,
      userRole: cleanRole,
      planId,
      paymentOrderId: orderRef,
      paidAmountInr: amountNum,
      allowAdminOverride: true,
    });
    if (subRes.error) {
      return res.status(subRes.statusCode || 400).json({ error: subRes.error });
    }

    const list = getUserCollectionByRole(db, cleanRole);
    const account = list.find((u) => u.id === userId);
    if (account) {
      const daysNum = Number(customDays) || 0;
      if (daysNum > 0) {
        const exp = new Date();
        exp.setDate(exp.getDate() + daysNum);
        account.subscriptionExpiresAt = exp.toISOString();
      }
      account.lastPaymentMode = paymentMode;
      if (note) account.lastAdminAssignNote = String(note).trim();
    }

    const plan = (db.subscriptionPlans || []).find((p) => p.id === planId);
    logActivity({
      actorId: admin.id,
      actorName: admin.name || 'Super Admin',
      actorRole: 'company',
      action: 'admin_plan_assigned',
      module: 'subscriptions',
      severity: 'success',
      targetId: userId,
      summary: `Super Admin activated "${plan?.name || planId}" for ${account?.name || userId} (${cleanRole}) • Mode: ${paymentMode} • ₹${amountNum}${note ? ` • ${note}` : ''}`,
    }, db);

    writeDb(db);
    res.json({
      success: true,
      message: `Plan "${plan?.name || planId}" activated for ${account?.name || 'user'}`,
      planName: plan?.name || '',
      activePlanId: account?.activePlanId || planId,
      subscriptionStartedAt: account?.subscriptionStartedAt || null,
      subscriptionExpiresAt: account?.subscriptionExpiresAt || null,
      orderRef,
    });
  } catch (err) {
    res.status(500).json({ error: 'Failed to assign subscription plan: ' + err.message });
  }
});

// Super Admin ONLY: Revoke / Deactivate an active subscription plan from a user
app.post('/api/company/subscriptions/revoke', authenticate, (req, res) => {
  const authCtx = requireCompanyAccess(req, res, { superAdminOnly: true });
  if (!authCtx) return;
  try {
    const { db, admin } = authCtx;
    const { userId, userRole = 'astrologer' } = req.body || {};
    if (!userId) return res.status(400).json({ error: 'userId is required' });
    const cleanRole = ['astrologer', 'client', 'vendor'].includes(userRole) ? userRole : 'astrologer';
    const list = getUserCollectionByRole(db, cleanRole);
    const account = list.find((u) => u.id === userId);
    if (!account) return res.status(404).json({ error: 'Account not found' });

    const prevPlanId = account.activePlanId || 'none';
    clearAccountCustomOverrides(account);
    account.activePlanId = null;
    account.subscriptionPlanName = '';
    account.subscriptionCycleId = null;
    account.subscriptionExpiresAt = null;
    account.subscriptionStartedAt = null;
    if (cleanRole === 'client') account.isMatchmakingSubscribed = false;

    logActivity({
      actorId: admin.id,
      actorName: admin.name || 'Super Admin',
      actorRole: 'company',
      action: 'admin_plan_revoked',
      module: 'subscriptions',
      severity: 'warning',
      targetId: userId,
      summary: `Super Admin revoked plan (${prevPlanId}) from ${account.name || userId} (${cleanRole})`,
    }, db);

    writeDb(db);
    res.json({ success: true, message: 'Subscription plan revoked successfully' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to revoke subscription plan: ' + err.message });
  }
});

// Super Admin ONLY: Bulk Allot / Activate a subscription plan for multiple Clients, Astrologers, or Vendors
app.post('/api/company/subscriptions/bulk-assign', authenticate, (req, res) => {
  const authCtx = requireCompanyAccess(req, res, { superAdminOnly: true });
  if (!authCtx) return;
  try {
    const { db, admin } = authCtx;
    const {
      userIds,
      userRole = 'client',
      planId,
      paymentMode = 'complimentary',
      paidAmountInr = 0,
      customDays = 0,
      skipAlreadyActive = false,
      note = '',
    } = req.body || {};

    if (!Array.isArray(userIds) || userIds.length === 0) {
      return res.status(400).json({ error: 'Please select at least one account.' });
    }
    if (!planId) {
      return res.status(400).json({ error: 'planId is required.' });
    }

    const uniqueUserIds = Array.from(new Set(userIds.map((x) => String(x || '').trim()).filter(Boolean)));
    if (uniqueUserIds.length === 0) {
      return res.status(400).json({ error: 'No valid account IDs provided.' });
    }

    const cleanRole = ['astrologer', 'client', 'vendor'].includes(userRole) ? userRole : 'client';
    const plans = ensureSubscriptionPlans(db);
    const plan = plans.find((p) => p.id === planId && isPlanOpenForNewSubscription(p));
    if (!plan) {
      return res.status(404).json({ error: 'Active subscription plan not found.' });
    }
    const roleAllowed = plan.targetRole === cleanRole || (cleanRole === 'client' && plan.targetRole === 'matrimony');
    if (!roleAllowed) {
      return res.status(403).json({ error: `This plan (${plan.name}) is for ${plan.targetRole} accounts.` });
    }

    const amountNum = paymentMode === 'complimentary' ? 0 : Math.max(0, Number(paidAmountInr) || 0);
    const daysNum = Math.max(0, Number(customDays) || 0);
    const cleanNote = String(note || '').trim().slice(0, 300);
    const batchRef = `BULK-${String(paymentMode || 'complimentary').toUpperCase()}-${uuidv4().slice(0, 6).toUpperCase()}`;
    const list = getUserCollectionByRole(db, cleanRole);
    const nowMs = Date.now();

    let activatedCount = 0;
    let skippedCount = 0;
    let failedCount = 0;
    const failedDetails = [];
    const notFoundIds = [];
    const sampleNames = [];
    let latestExpiresAt = null;

    uniqueUserIds.forEach((uid, idx) => {
      const account = list.find((u) => u.id === uid);
      if (!account) {
        notFoundIds.push(uid);
        return;
      }

      const hasCurrentPlan = Boolean(account.activePlanId || account.subscriptionPlanName);
      const isCurrentActive =
        hasCurrentPlan &&
        (!account.subscriptionExpiresAt || new Date(account.subscriptionExpiresAt).getTime() > nowMs);

      if (skipAlreadyActive && isCurrentActive) {
        skippedCount += 1;
        return;
      }

      const subRes = activateSubscriptionInDb(db, {
        userId: uid,
        userRole: cleanRole,
        planId,
        paymentOrderId: `${batchRef}-${idx + 1}`,
        paidAmountInr: amountNum,
        allowAdminOverride: true,
      });

      if (subRes.error) {
        failedCount += 1;
        failedDetails.push({ userId: uid, name: account.name || account.mobile || uid, reason: subRes.error });
        return;
      }

      if (daysNum > 0) {
        const exp = new Date();
        exp.setDate(exp.getDate() + daysNum);
        account.subscriptionExpiresAt = exp.toISOString();
      }
      account.lastPaymentMode = paymentMode;
      if (cleanNote) account.lastAdminAssignNote = cleanNote;
      latestExpiresAt = account.subscriptionExpiresAt || latestExpiresAt;
      activatedCount += 1;
      if (sampleNames.length < 5) sampleNames.push(account.name || account.mobile || uid);
    });

    if (activatedCount > 0) {
      logActivity({
        actorId: admin.id,
        actorName: admin.name || 'Super Admin',
        actorRole: 'company',
        action: 'admin_bulk_plan_assigned',
        module: 'subscriptions',
        severity: 'success',
        targetId: plan.id,
        summary: `Super Admin bulk-allotted "${plan.name}" to ${activatedCount} ${cleanRole}(s)${skippedCount > 0 ? ` (${skippedCount} skipped — already active)` : ''} • Mode: ${paymentMode} • ₹${amountNum}/user${sampleNames.length ? ` [${sampleNames.join(', ')}${activatedCount > sampleNames.length ? ', ...' : ''}]` : ''}${cleanNote ? ` • ${cleanNote}` : ''}`,
      }, db);
      writeDb(db);
    }

    const roleLabel = cleanRole === 'astrologer' ? 'astrologer(s)' : cleanRole === 'vendor' ? 'vendor(s)' : 'client(s)';
    return res.json({
      success: true,
      message: activatedCount > 0
        ? `Activated "${plan.name}" for ${activatedCount} ${roleLabel}${skippedCount > 0 ? ` (${skippedCount} skipped — already active)` : ''}${failedCount > 0 ? ` (${failedCount} failed)` : ''}.`
        : failedCount > 0
          ? `Could not activate "${plan.name}" for ${failedCount} ${roleLabel}${skippedCount > 0 ? ` (${skippedCount} skipped — already active)` : ''}: ${failedDetails[0]?.reason || 'Activation failed'}`
          : skippedCount > 0
            ? `No plans allotted — all ${skippedCount} selected ${roleLabel} already have an active plan.`
            : 'No matching accounts were updated.',
      planName: plan.name,
      activePlanId: plan.id,
      batchRef,
      orderRef: batchRef,
      activatedCount,
      skippedCount,
      failedCount,
      failedDetails,
      notFoundIds,
      subscriptionExpiresAt: latestExpiresAt,
    });
  } catch (err) {
    res.status(500).json({ error: 'Failed to bulk allot subscription plan: ' + err.message });
  }
});

// Super Admin ONLY: Bulk Revoke active subscription plans from multiple accounts
app.post('/api/company/subscriptions/bulk-revoke', authenticate, (req, res) => {
  const authCtx = requireCompanyAccess(req, res, { superAdminOnly: true });
  if (!authCtx) return;
  try {
    const { db, admin } = authCtx;
    const { userIds, userRole = 'client', note = '' } = req.body || {};

    if (!Array.isArray(userIds) || userIds.length === 0) {
      return res.status(400).json({ error: 'Please select at least one account.' });
    }
    const uniqueUserIds = Array.from(new Set(userIds.map((x) => String(x || '').trim()).filter(Boolean)));
    const cleanRole = ['astrologer', 'client', 'vendor'].includes(userRole) ? userRole : 'client';
    const list = getUserCollectionByRole(db, cleanRole);
    const cleanNote = String(note || '').trim().slice(0, 300);

    let revokedCount = 0;
    let alreadyInactiveCount = 0;
    const sampleNames = [];

    for (const uid of uniqueUserIds) {
      const account = list.find((u) => u.id === uid);
      if (!account) continue;
      if (!account.activePlanId && !account.subscriptionPlanName) {
        alreadyInactiveCount += 1;
        continue;
      }
      clearAccountCustomOverrides(account);
      account.activePlanId = null;
      account.subscriptionPlanName = '';
      account.subscriptionCycleId = null;
      account.subscriptionExpiresAt = null;
      account.subscriptionStartedAt = null;
      if (cleanRole === 'client') account.isMatchmakingSubscribed = false;
      revokedCount += 1;
      if (sampleNames.length < 5) sampleNames.push(account.name || account.mobile || uid);
    }

    if (revokedCount > 0) {
      logActivity({
        actorId: admin.id,
        actorName: admin.name || 'Super Admin',
        actorRole: 'company',
        action: 'admin_bulk_plan_revoked',
        module: 'subscriptions',
        severity: 'warning',
        targetId: cleanRole,
        summary: `Super Admin bulk-revoked active plans from ${revokedCount} ${cleanRole}(s)${sampleNames.length ? ` [${sampleNames.join(', ')}${revokedCount > sampleNames.length ? ', ...' : ''}]` : ''}${cleanNote ? ` • ${cleanNote}` : ''}`,
      }, db);
      writeDb(db);
    }

    const roleLabel = cleanRole === 'astrologer' ? 'astrologer(s)' : cleanRole === 'vendor' ? 'vendor(s)' : 'client(s)';
    return res.json({
      success: true,
      message: revokedCount > 0
        ? `Revoked subscription plans from ${revokedCount} ${roleLabel}${alreadyInactiveCount > 0 ? ` (${alreadyInactiveCount} already had no active plan)` : ''}.`
        : `None of the selected ${roleLabel} had an active plan to revoke.`,
      revokedCount,
      alreadyInactiveCount,
    });
  } catch (err) {
    res.status(500).json({ error: 'Failed to bulk revoke subscription plans: ' + err.message });
  }
});

// Helper to build a clean Super Admin custom-limits response payload for an Astrologer or Client
function buildSubscriberCustomLimitsPayload(account, role, plans) {
  const rawActivePlan = account.activePlanId
    ? plans.find((p) => p.id === account.activePlanId && isPlanUsableForExistingSubscriber(p)) || null
    : null;
  const qCtx = resolveAccountQuotaContext(account, rawActivePlan);
  const isExpired = qCtx.isExpired;
  const activePlan = (!rawActivePlan || isExpired) ? null : sanitizePlanForResponse(rawActivePlan, false);
  const baseEntitlements = rawActivePlan
    ? normalizeEntitlements(rawActivePlan.entitlements || {}, rawActivePlan.targetRole)
    : null;
  const effectiveEntitlements = rawActivePlan
    ? resolveEffectiveEntitlements(account, rawActivePlan)
    : null;
  const activeOv = rawActivePlan ? getAccountActiveOverrides(account, rawActivePlan) : null;
  const rawUsage = qCtx.curUsage || {};

  return {
    account: {
      id: account.id,
      role,
      name: account.name || '',
      mobile: account.mobile || '',
      clientCode: account.clientCode || '',
      referralCode: account.referralCode || '',
      activePlanId: account.activePlanId || null,
      subscriptionPlanName: rawActivePlan?.name || account.subscriptionPlanName || '',
      subscriptionStartedAt: account.subscriptionStartedAt || null,
      subscriptionExpiresAt: qCtx.effectiveExpiresAt || null,
    },
    expired: isExpired,
    activePlan,
    basePlanQuotaPeriodMode: rawActivePlan ? resolvePlanQuotaPeriodMode(rawActivePlan) : 'whole_pack',
    quotaPeriod: activePlan ? qCtx.quotaPeriod : null,
    baseEntitlements,
    effectiveEntitlements,
    customOverrides: activeOv,
    hasCustomLimitOverrides: Boolean(activeOv),
    customLimitOverridesCount: countActiveCustomOverrides(activeOv),
    usage: {
      horoscopes: Number(rawUsage.horoscopes || 0),
      matches: Number(rawUsage.matches || 0),
      prints: Number(rawUsage.prints || 0),
      printsByType: rawUsage.printsByType || {},
      features: rawUsage.featureUsage || {},
      horoscopeFeatures: rawUsage.horoscopeFeatureUsage || {},
    },
  };
}

// Super Admin ONLY: Read current plan defaults, active usage, and custom limit/module overrides for an Astrologer or Client
app.get('/api/company/subscribers/:role/:id/custom-limits', authenticate, (req, res) => {
  const authCtx = requireCompanyAccess(req, res, { superAdminOnly: true });
  if (!authCtx) return;
  try {
    const { db } = authCtx;
    const role = String(req.params.role || '').trim().toLowerCase();
    if (!['astrologer', 'client'].includes(role)) {
      return res.status(400).json({ error: 'Role must be astrologer or client.' });
    }
    const list = getUserCollectionByRole(db, role);
    const account = list.find((u) => u.id === req.params.id);
    if (!account) return res.status(404).json({ error: `${role === 'astrologer' ? 'Astrologer' : 'Client'} account not found.` });

    const plans = ensureSubscriptionPlans(db);
    return res.json(buildSubscriberCustomLimitsPayload(account, role, plans));
  } catch (err) {
    return res.status(500).json({ error: 'Failed to load custom limits: ' + err.message });
  }
});

// Super Admin ONLY: Save per-subscriber custom numeric limits & module unlock/lock overrides (Astrologers & Clients)
app.put('/api/company/subscribers/:role/:id/custom-limits', authenticate, (req, res) => {
  const authCtx = requireCompanyAccess(req, res, { superAdminOnly: true });
  if (!authCtx) return;
  try {
    const { db, admin } = authCtx;
    const role = String(req.params.role || '').trim().toLowerCase();
    if (!['astrologer', 'client'].includes(role)) {
      return res.status(400).json({ error: 'Role must be astrologer or client.' });
    }
    const list = getUserCollectionByRole(db, role);
    const account = list.find((u) => u.id === req.params.id);
    if (!account) return res.status(404).json({ error: `${role === 'astrologer' ? 'Astrologer' : 'Client'} account not found.` });

    const plans = ensureSubscriptionPlans(db);
    const rawActivePlan = account.activePlanId
      ? plans.find((p) => p.id === account.activePlanId && isPlanUsableForExistingSubscriber(p)) || null
      : null;
    if (!rawActivePlan) {
      return res.status(400).json({ error: 'Please activate a subscription plan for this account before setting custom limits.' });
    }
    const qCtx = resolveAccountQuotaContext(account, rawActivePlan);
    if (qCtx.isExpired) {
      return res.status(400).json({ error: `This account's "${rawActivePlan.name}" plan has expired. Renew or assign a plan first.` });
    }

    const normalized = normalizeCustomLimitOverrides(req.body || {}, rawActivePlan.id, admin.name || 'Super Admin');
    if (normalized) {
      account.customLimitOverrides = normalized;
    } else {
      delete account.customLimitOverrides;
    }

    const ovCount = countActiveCustomOverrides(normalized);
    logActivity({
      actorId: admin.id,
      actorName: admin.name || 'Super Admin',
      actorRole: 'company',
      action: normalized ? 'admin_custom_limits_updated' : 'admin_custom_limits_reset',
      module: 'subscriptions',
      severity: 'info',
      targetId: account.id,
      summary: normalized
        ? `Super Admin saved ${ovCount} custom limit/module override(s) for ${account.name || account.mobile || account.id} (${role}) on "${rawActivePlan.name}"${normalized.note ? ` • ${normalized.note}` : ''}`
        : `Super Admin cleared custom overrides (restored "${rawActivePlan.name}" defaults) for ${account.name || account.mobile || account.id} (${role})`,
    }, db);

    writeDb(db);
    return res.json({
      success: true,
      message: normalized
        ? `Saved ${ovCount} custom override(s) for ${account.name || role}.`
        : `Cleared custom overrides — ${account.name || role} now follows "${rawActivePlan.name}" defaults.`,
      ...buildSubscriberCustomLimitsPayload(account, role, plans),
    });
  } catch (err) {
    return res.status(500).json({ error: 'Failed to save custom limits: ' + err.message });
  }
});

// Super Admin ONLY: Reset all custom limits/module overrides back to base plan defaults
app.delete('/api/company/subscribers/:role/:id/custom-limits', authenticate, (req, res) => {
  const authCtx = requireCompanyAccess(req, res, { superAdminOnly: true });
  if (!authCtx) return;
  try {
    const { db, admin } = authCtx;
    const role = String(req.params.role || '').trim().toLowerCase();
    if (!['astrologer', 'client'].includes(role)) {
      return res.status(400).json({ error: 'Role must be astrologer or client.' });
    }
    const list = getUserCollectionByRole(db, role);
    const account = list.find((u) => u.id === req.params.id);
    if (!account) return res.status(404).json({ error: `${role === 'astrologer' ? 'Astrologer' : 'Client'} account not found.` });

    const had = clearAccountCustomOverrides(account);
    if (had) {
      logActivity({
        actorId: admin.id,
        actorName: admin.name || 'Super Admin',
        actorRole: 'company',
        action: 'admin_custom_limits_reset',
        module: 'subscriptions',
        severity: 'info',
        targetId: account.id,
        summary: `Super Admin reset all custom overrides to plan defaults for ${account.name || account.mobile || account.id} (${role})`,
      }, db);
      writeDb(db);
    }

    const plans = ensureSubscriptionPlans(db);
    return res.json({
      success: true,
      message: had
        ? `Reset all custom overrides for ${account.name || role} back to base plan defaults.`
        : 'No custom overrides were active.',
      ...buildSubscriberCustomLimitsPayload(account, role, plans),
    });
  } catch (err) {
    return res.status(500).json({ error: 'Failed to reset custom limits: ' + err.message });
  }
});

app.post('/api/company/subscription-plans', authenticate, (req, res) => {
  const authCtx = requireCompanyAccess(req, res);
  if (!authCtx) return;
  try {
    const { db, admin } = authCtx;
    ensureSubscriptionPlans(db);
    const {
      name,
      nameTa = '',
      targetRole = 'client',
      billingCycle = 'monthly',
      priceInr,
      originalPriceInr = 0,
      badge = '',
      features = [],
      active = true,
      disabled = false,
      showOnWebsite = true,
      isTrial = false,
      promoCodeOnly = false,
      promoCodeApplicable = false,
      promoCode = '',
      promoCodeMaxUses = 0,
      validityMode = 'cycle',
      fixedExpiryDate = '',
      quotaPeriodMode = 'whole_pack'
    } = req.body || {};

    if (!name || !String(name).trim()) {
      return res.status(400).json({ error: 'Plan name is required' });
    }
    const cleanCycle = ['promo_code', 'trial', 'monthly', 'quarterly', 'yearly', 'one_time'].includes(billingCycle)
      ? billingCycle
      : 'monthly';
    const isPromoPlan = cleanCycle === 'promo_code' || Boolean(promoCodeOnly);
    const cleanPromoCode = isPromoPlan ? normalizePromoCodeValue(promoCode) : '';
    if (isPromoPlan && cleanPromoCode.length < 3) {
      return res.status(400).json({ error: 'Please define a Promo Code (at least 3 letters/numbers) for Promo Code plans.' });
    }
    const price = isPromoPlan ? 0 : Number(priceInr);
    if (!isPromoPlan && (!Number.isFinite(price) || price < 0)) {
      return res.status(400).json({ error: 'Valid priceInr is required' });
    }

    const cleanValidityMode = validityMode === 'fixed_date' ? 'fixed_date' : 'cycle';
    const cleanFixedExpiry = cleanValidityMode === 'fixed_date' ? String(fixedExpiryDate || '').trim() : '';
    if (cleanValidityMode === 'fixed_date' && !getFixedExpiryEndMs(cleanFixedExpiry)) {
      return res.status(400).json({ error: 'Valid fixedExpiryDate (YYYY-MM-DD) is required for fixed validity plans.' });
    }

    const now = new Date().toISOString();
    const candidateBilling = isPromoPlan ? 'promo_code' : cleanCycle;
    const candidateMultiMonth = isMultiMonthPlan({
      billingCycle: candidateBilling,
      validityMode: cleanValidityMode,
      fixedExpiryDate: cleanFixedExpiry,
      createdAt: now,
    });
    const cleanQuotaPeriodMode = candidateMultiMonth
      ? (quotaPeriodMode === 'per_month' ? 'per_month' : 'whole_pack')
      : 'whole_pack';

    const newPlan = {
      id: `plan-${uuidv4().slice(0, 8)}`,
      name: String(name).trim(),
      nameTa: String(nameTa || '').trim(),
      targetRole: ['client', 'astrologer', 'matrimony', 'vendor'].includes(targetRole) ? targetRole : 'client',
      billingCycle: candidateBilling,
      priceInr: isPromoPlan ? 0 : Number(price.toFixed(2)),
      originalPriceInr: isPromoPlan ? 0 : Number((Number(originalPriceInr) || 0).toFixed(2)),
      badge: String(badge || '').trim(),
      isTrial: isPromoPlan ? false : Boolean(isTrial || cleanCycle === 'trial'),
      promoCodeOnly: isPromoPlan,
      promoCodeApplicable: isPromoPlan ? true : Boolean(promoCodeApplicable),
      promoCode: cleanPromoCode,
      promoCodeMaxUses: isPromoPlan ? Math.max(0, parseInt(promoCodeMaxUses, 10) || 0) : 0,
      promoCodeUsedCount: 0,
      validityMode: cleanValidityMode,
      fixedExpiryDate: cleanFixedExpiry,
      quotaPeriodMode: cleanQuotaPeriodMode,
      features: Array.isArray(features)
        ? features.map((f) => String(f).trim()).filter(Boolean)
        : String(features || '').split('\n').map((f) => f.trim()).filter(Boolean),
      entitlements: normalizeEntitlements(req.body?.entitlements || {}, ['client', 'astrologer', 'matrimony', 'vendor'].includes(targetRole) ? targetRole : 'client'),
      active: Boolean(disabled) ? false : Boolean(active),
      disabled: Boolean(disabled),
      showOnWebsite: showOnWebsite !== false,
      createdAt: now,
      updatedAt: now
    };

    db.subscriptionPlans.push(newPlan);
    logActivity({
      actorId: admin.id,
      actorName: admin.name,
      actorRole: 'company',
      action: 'subscription_plan_created',
      module: 'subscriptions',
      severity: 'success',
      targetId: newPlan.id,
      summary: `Created subscription plan "${newPlan.name}" (${newPlan.promoCodeOnly ? 'Promo Code Only · No Payment' : `₹${newPlan.priceInr}/${newPlan.billingCycle}`}${newPlan.promoCodeApplicable ? ' • Promo Applicable' : ''})`
    }, db);
    writeDb(db);
    res.json({ plan: newPlan });
  } catch {
    res.status(500).json({ error: 'Failed to create subscription plan' });
  }
});

app.patch('/api/company/subscription-plans/:id', authenticate, (req, res) => {
  const authCtx = requireCompanyAccess(req, res);
  if (!authCtx) return;
  try {
    const { db, admin } = authCtx;
    ensureSubscriptionPlans(db);
    const idx = db.subscriptionPlans.findIndex((p) => p.id === req.params.id);
    if (idx === -1) return res.status(404).json({ error: 'Subscription plan not found' });

    const body = req.body || {};
    const curr = db.subscriptionPlans[idx];
    const nextValidityMode = body.validityMode !== undefined
      ? (body.validityMode === 'fixed_date' ? 'fixed_date' : 'cycle')
      : (curr.validityMode || 'cycle');
    const nextFixedExpiry = nextValidityMode === 'fixed_date'
      ? String(body.fixedExpiryDate !== undefined ? body.fixedExpiryDate : (curr.fixedExpiryDate || '')).trim()
      : '';
    if (nextValidityMode === 'fixed_date' && !getFixedExpiryEndMs(nextFixedExpiry)) {
      return res.status(400).json({ error: 'Valid fixedExpiryDate (YYYY-MM-DD) is required for fixed validity plans.' });
    }
    const rawCycle = body.billingCycle !== undefined ? body.billingCycle : curr.billingCycle;
    const nextCycle = ['promo_code', 'trial', 'monthly', 'quarterly', 'yearly', 'one_time'].includes(rawCycle)
      ? rawCycle
      : (curr.billingCycle || 'monthly');
    const nextPromoOnly = nextCycle === 'promo_code' || (body.billingCycle === undefined && body.promoCodeOnly === true);
    const nextPromoApplicable = nextPromoOnly
      ? true
      : (body.promoCodeApplicable !== undefined ? Boolean(body.promoCodeApplicable) : Boolean(curr.promoCodeApplicable));
    const nextPromoCode = nextPromoOnly
      ? normalizePromoCodeValue(body.promoCode !== undefined ? body.promoCode : curr.promoCode)
      : '';
    if (nextPromoOnly && body.promoCode !== undefined && nextPromoCode.length < 3) {
      return res.status(400).json({ error: 'Please define a Promo Code (at least 3 letters/numbers) for Promo Code plans.' });
    }
    if (nextPromoOnly && !nextPromoCode) {
      return res.status(400).json({ error: 'Please define a Promo Code (at least 3 letters/numbers) for Promo Code plans.' });
    }
    const nextPromoMaxUses = nextPromoOnly
      ? Math.max(0, parseInt(body.promoCodeMaxUses !== undefined ? body.promoCodeMaxUses : (curr.promoCodeMaxUses || 0), 10) || 0)
      : 0;
    let nextActive = body.active !== undefined ? Boolean(body.active) : curr.active !== false;
    let nextDisabled = body.disabled !== undefined ? Boolean(body.disabled) : Boolean(curr.disabled);
    if (body.disabled === true) {
      nextActive = false;
      nextDisabled = true;
    } else if (body.active === true) {
      nextActive = true;
      nextDisabled = false;
    } else if (body.active === false && body.disabled === undefined) {
      // Explicit Pause: stops visibility and features immediately
      nextActive = false;
      nextDisabled = false;
    }
    const nextShowOnWebsite = body.showOnWebsite !== undefined
      ? Boolean(body.showOnWebsite)
      : (curr.showOnWebsite !== false);
    const nextFinalCycle = nextPromoOnly ? 'promo_code' : nextCycle;
    const expiryEdited = (body.validityMode !== undefined && body.validityMode !== curr.validityMode) ||
      (body.fixedExpiryDate !== undefined && String(body.fixedExpiryDate || '').trim() !== String(curr.fixedExpiryDate || '').trim());
    const nextIsMultiMonth = isMultiMonthPlan(
      {
        billingCycle: nextFinalCycle,
        validityMode: nextValidityMode,
        fixedExpiryDate: nextFixedExpiry,
        createdAt: curr.createdAt || new Date().toISOString(),
      },
      expiryEdited ? Date.now() : null
    );
    const rawQuotaMode = body.quotaPeriodMode !== undefined ? body.quotaPeriodMode : curr.quotaPeriodMode;
    const nextQuotaPeriodMode = nextIsMultiMonth
      ? (rawQuotaMode === 'per_month' ? 'per_month' : 'whole_pack')
      : 'whole_pack';
    const updated = {
      ...curr,
      name: body.name !== undefined ? String(body.name).trim() : curr.name,
      nameTa: body.nameTa !== undefined ? String(body.nameTa).trim() : curr.nameTa,
      targetRole: body.targetRole !== undefined ? body.targetRole : curr.targetRole,
      billingCycle: nextFinalCycle,
      priceInr: nextPromoOnly ? 0 : (body.priceInr !== undefined ? Number(Number(body.priceInr).toFixed(2)) : curr.priceInr),
      originalPriceInr: nextPromoOnly ? 0 : (body.originalPriceInr !== undefined ? Number((Number(body.originalPriceInr) || 0).toFixed(2)) : curr.originalPriceInr),
      badge: body.badge !== undefined ? String(body.badge).trim() : curr.badge,
      isTrial: nextPromoOnly ? false : (body.isTrial !== undefined ? Boolean(body.isTrial) : Boolean(curr.isTrial || nextCycle === 'trial')),
      promoCodeOnly: nextPromoOnly,
      promoCodeApplicable: nextPromoApplicable,
      promoCode: nextPromoCode,
      promoCodeMaxUses: nextPromoMaxUses,
      promoCodeUsedCount: Number(curr.promoCodeUsedCount || 0),
      validityMode: nextValidityMode,
      fixedExpiryDate: nextFixedExpiry,
      quotaPeriodMode: nextQuotaPeriodMode,
      active: nextActive,
      disabled: nextDisabled,
      showOnWebsite: nextShowOnWebsite,
      features: body.features !== undefined
        ? (Array.isArray(body.features)
          ? body.features.map((f) => String(f).trim()).filter(Boolean)
          : String(body.features || '').split('\n').map((f) => f.trim()).filter(Boolean))
        : curr.features,
      entitlements: body.entitlements !== undefined
        ? normalizeEntitlements(body.entitlements, body.targetRole || curr.targetRole)
        : normalizeEntitlements(curr.entitlements || {}, curr.targetRole),
      updatedAt: new Date().toISOString()
    };

    db.subscriptionPlans[idx] = updated;
    logActivity({
      actorId: admin.id,
      actorName: admin.name,
      actorRole: 'company',
      action: 'subscription_plan_updated',
      module: 'subscriptions',
      severity: 'info',
      targetId: updated.id,
      summary: `Updated plan "${updated.name}" (${updated.promoCodeOnly ? 'Promo Code Only' : `₹${updated.priceInr}/${updated.billingCycle}`}, promoApplicable=${updated.promoCodeApplicable}, active=${updated.active})`
    }, db);
    writeDb(db);
    res.json({ plan: updated });
  } catch {
    res.status(500).json({ error: 'Failed to update subscription plan' });
  }
});

app.delete('/api/company/subscription-plans/:id', authenticate, (req, res) => {
  const authCtx = requireCompanyAccess(req, res);
  if (!authCtx) return;
  try {
    const { db, admin } = authCtx;
    ensureSubscriptionPlans(db);
    const idx = db.subscriptionPlans.findIndex((p) => p.id === req.params.id);
    if (idx === -1) return res.status(404).json({ error: 'Subscription plan not found' });
    const removed = db.subscriptionPlans[idx];
    db.subscriptionPlans.splice(idx, 1);

    logActivity({
      actorId: admin.id,
      actorName: admin.name,
      actorRole: 'company',
      action: 'subscription_plan_deleted',
      module: 'subscriptions',
      severity: 'warning',
      targetId: removed.id,
      summary: `Deleted subscription plan "${removed.name}"`
    }, db);
    writeDb(db);
    res.json({ deleted: true, id: removed.id });
  } catch {
    res.status(500).json({ error: 'Failed to delete subscription plan' });
  }
});

// ============================================================================
// PLATFORM-WIDE 6-LANGUAGE BATCH TRANSLATION WITH PERSISTENT DISK CACHE
// ============================================================================
const TRANSLATION_CACHE_FILE = path.join(__dirname, 'data', 'translation_cache.json');
let translationCache = { ta: {}, kn: {}, hi: {}, te: {}, bn: {} };
const TARGET_SCRIPT_RE = {
  ta: /[\u0B80-\u0BFF]/, // Tamil
  kn: /[\u0C80-\u0CFF]/, // Kannada
  hi: /[\u0900-\u097F]/, // Devanagari (Hindi)
  te: /[\u0C00-\u0C7F]/, // Telugu
  bn: /[\u0980-\u09FF]/, // Bengali
};

function isCleanTranslation(orig, candidate, targetLang) {
  if (!candidate || typeof candidate !== 'string') return false;
  const c = candidate.trim();
  const o = (orig || '').trim();
  if (!c || c.toLowerCase() === o.toLowerCase()) return false;
  if (c.toUpperCase().includes('MYMEMORY WARNING') || c.toUpperCase().includes('QUERY LENGTH LIMIT')) return false;
  // Reject KDE/gettext/KGeography .po/.kgm metadata garbage and UTF-8 mojibake from crowdsourced TM
  if (
    c.includes('_:') ||
    c.includes('&apos;') ||
    c.includes('&quot;') ||
    c.includes('WEEKDAY and MONTH') ||
    /\.kgm\b/i.test(c) ||
    /à[®¯²³¤¥°±¦§]/u.test(c)
  ) {
    return false;
  }
  // Every supported non-English target language uses its own Indic Unicode script;
  // reject pure-Latin/English garbage like "Happy onam", "india. kgm", "polaachify", etc.
  if (targetLang && TARGET_SCRIPT_RE[targetLang] && !TARGET_SCRIPT_RE[targetLang].test(c)) {
    return false;
  }
  if (o.length <= 12 && c.length > o.length * 5 + 20) return false;
  return true;
}

try {
  if (fs.existsSync(TRANSLATION_CACHE_FILE)) {
    const parsed = JSON.parse(fs.readFileSync(TRANSLATION_CACHE_FILE, 'utf8'));
    if (parsed && typeof parsed === 'object') {
      let purged = false;
      for (const lKey of ['ta', 'kn', 'hi', 'te', 'bn']) {
        const cleanMap = {};
        for (const [k, v] of Object.entries(parsed[lKey] || {})) {
          if (isCleanTranslation(k, v, lKey)) {
            cleanMap[k] = v;
          } else {
            purged = true;
          }
        }
        translationCache[lKey] = cleanMap;
      }
      if (purged) {
        fs.writeFileSync(TRANSLATION_CACHE_FILE, JSON.stringify(translationCache, null, 2), 'utf8');
      }
    }
  }
} catch {
  // start fresh if cache file is unreadable
}

let translationSaveTimer = null;
function scheduleTranslationCacheSave() {
  if (translationSaveTimer) return;
  translationSaveTimer = setTimeout(() => {
    translationSaveTimer = null;
    try {
      fs.mkdirSync(path.dirname(TRANSLATION_CACHE_FILE), { recursive: true });
      fs.writeFileSync(TRANSLATION_CACHE_FILE, JSON.stringify(translationCache, null, 2), 'utf8');
    } catch (err) {
      console.error('Failed to persist translation cache:', err.message);
    }
  }, 800);
}

function fetchWithTimeout(url, timeoutMs = 4500) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  return fetch(url, { signal: controller.signal }).finally(() => clearTimeout(timer));
}

async function fetchBatchGoogleTranslation(texts, targetLang) {
  if (!texts.length) return {};
  const SEP = '\n[[[AJSEP]]]\n';
  const joined = texts.join(SEP);
  const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=en&tl=${encodeURIComponent(targetLang)}&dt=t&q=${encodeURIComponent(joined)}`;
  const resp = await fetchWithTimeout(url, 4500);
  if (!resp.ok) throw new Error(`Google Translate HTTP ${resp.status}`);
  const data = await resp.json();
  if (!Array.isArray(data) || !Array.isArray(data[0])) return {};
  const fullTranslated = data[0].map((seg) => (Array.isArray(seg) ? seg[0] : '')).join('');
  const parts = fullTranslated.split(/\s*\[\[\[AJSEP\]\]\]\s*/);
  if (parts.length !== texts.length) {
    throw new Error('Batch separator mismatch');
  }
  const out = {};
  for (let i = 0; i < texts.length; i++) {
    const candidate = (parts[i] || '').trim();
    if (isCleanTranslation(texts[i], candidate, targetLang)) {
      out[texts[i]] = candidate;
    }
  }
  return out;
}

async function fetchSingleTranslation(text, targetLang) {
  // Primary: Google Translate (strict 3.5s timeout so slow external APIs never block platform requests)
  try {
    const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=en&tl=${encodeURIComponent(targetLang)}&dt=t&q=${encodeURIComponent(text)}`;
    const resp = await fetchWithTimeout(url, 3500);
    if (resp.ok) {
      const data = await resp.json();
      if (Array.isArray(data) && Array.isArray(data[0])) {
        const gCandidate = data[0].map((seg) => (Array.isArray(seg) ? seg[0] : '')).join('').trim();
        if (isCleanTranslation(text, gCandidate, targetLang)) {
          return gCandidate;
        }
      }
    }
  } catch {
    // fall through to high-confidence MyMemory fallback
  }

  // Secondary fallback: MyMemory ONLY when confidence match >= 0.85 (strict 3.5s timeout)
  try {
    const mmUrl = `https://api.mymemory.translated.net/get?q=${encodeURIComponent(text)}&langpair=en|${encodeURIComponent(targetLang)}&de=support@astrojit.co.in`;
    const mmResp = await fetchWithTimeout(mmUrl, 3500);
    if (mmResp.ok) {
      const mmData = await mmResp.json();
      const matchScore = Number(mmData?.responseData?.match ?? 0);
      const candidate = mmData?.responseData?.translatedText;
      if (matchScore >= 0.85 && isCleanTranslation(text, candidate, targetLang)) {
        return candidate.trim();
      }
    }
  } catch {
    // ignore fallback error
  }
  return null;
}

app.post('/api/translate-batch', async (req, res) => {
  try {
    const { targetLang, texts } = req.body || {};
    const ALLOWED_LANGS = ['ta', 'kn', 'hi', 'te', 'bn'];
    if (!ALLOWED_LANGS.includes(targetLang) || !Array.isArray(texts)) {
      return res.json({ translations: {} });
    }
    if (!translationCache[targetLang]) translationCache[targetLang] = {};
    const langCache = translationCache[targetLang];

    const uniqueTexts = Array.from(
      new Set(
        texts
          .filter((t) => typeof t === 'string' && t.trim().length >= 3 && t.trim().length <= 1500)
          .map((t) => t.trim())
      )
    ).slice(0, 400);

    const result = {};
    const missing = [];
    for (const txt of uniqueTexts) {
      if (langCache[txt] && isCleanTranslation(txt, langCache[txt], targetLang)) {
        result[txt] = langCache[txt];
      } else {
        missing.push(txt);
      }
    }

    if (missing.length > 0) {
      let dirty = false;
      // Group into small batches (~10 strings or ~1200 chars) for fast, accurate Google Translate with zero 429s
      const batches = [];
      let curBatch = [];
      let curLen = 0;
      for (const txt of missing) {
        if (curBatch.length >= 10 || (curBatch.length > 0 && curLen + txt.length > 1200)) {
          batches.push(curBatch);
          curBatch = [];
          curLen = 0;
        }
        curBatch.push(txt);
        curLen += txt.length + 14;
      }
      if (curBatch.length > 0) batches.push(curBatch);

      const deadlineMs = Date.now() + 10000; // Hard 10s budget per batch request so HTTP slots never stall
      for (const batch of batches) {
        if (Date.now() > deadlineMs) break;
        try {
          const batchMap = await fetchBatchGoogleTranslation(batch, targetLang);
          for (const [orig, tr] of Object.entries(batchMap)) {
            langCache[orig] = tr;
            result[orig] = tr;
            dirty = true;
          }
        } catch {
          // Fallback to single-item lookup only within remaining time budget
          for (const txt of batch) {
            if (Date.now() > deadlineMs) break;
            try {
              const translated = await fetchSingleTranslation(txt, targetLang);
              if (translated && isCleanTranslation(txt, translated, targetLang)) {
                langCache[txt] = translated;
                result[txt] = translated;
                dirty = true;
              }
            } catch {
              // Do not cache failed lookups
            }
          }
        }
      }
      if (dirty) scheduleTranslationCacheSave();
    }

    return res.json({ translations: result });
  } catch (err) {
    console.error('Batch translation error:', err.message);
    return res.json({ translations: {} });
  }
});

// Serve frontend static build in production with non-blocking async gzip & strict deploy-safe caching
const frontendDist = path.join(__dirname, '../frontend/dist');

function setNoStoreHeaders(res) {
  res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate, max-age=0');
  res.setHeader('CDN-Cache-Control', 'no-store');
  res.setHeader('Surrogate-Control', 'no-store');
  res.setHeader('Pragma', 'no-cache');
  res.setHeader('Expires', '0');
}

// Lightweight build-version endpoint so open tabs & PWA shortcuts detect new deploys cleanly
// --------------------------------------------------------------------------
// WEBSITE ASTROLOGER FEEDBACK ABOUT ASTROJIT PLATFORM (COMMENTS / VIDEO / AUDIO)
// Each entry carries Astrologer Profile Photo, Name, Studio/Title, Definable Bio,
// Star Rating (1-5), and Feedback (Comment, Video, or Audio).
// Editable by BOTH Company Admins & Super Admins (`requireCompanyAccess`)
// --------------------------------------------------------------------------
const WEBSITE_MEDIA_DIR = path.join(__dirname, 'uploads', 'website_media');
if (!fs.existsSync(WEBSITE_MEDIA_DIR)) {
  fs.mkdirSync(WEBSITE_MEDIA_DIR, { recursive: true });
}

function ensureAstrologerPlatformFeedbackData(db) {
  if (!Array.isArray(db.astrologerPlatformFeedback)) db.astrologerPlatformFeedback = [];
  if (!db.websiteMediaBlobs || typeof db.websiteMediaBlobs !== 'object' || Array.isArray(db.websiteMediaBlobs)) {
    db.websiteMediaBlobs = {};
  }
  return {
    items: db.astrologerPlatformFeedback,
    mediaBlobs: db.websiteMediaBlobs,
  };
}

function sanitizeStringList(val, maxItems = 12, maxLen = 60) {
  const arr = Array.isArray(val)
    ? val
    : typeof val === 'string'
    ? val.split(',')
    : [];
  return Array.from(
    new Set(
      arr
        .map((s) => String(s || '').trim().slice(0, maxLen))
        .filter(Boolean)
    )
  ).slice(0, maxItems);
}

function sanitizeRating(val, fallback = 5) {
  const n = Number(val);
  if (!Number.isFinite(n)) return fallback;
  return Math.round(Math.min(5, Math.max(1, n)) * 10) / 10;
}

function sanitizeShowcaseMediaUrl(val, maxLen = 2000000) {
  const s = String(val || '').trim();
  if (!s) return '';
  if (s.startsWith('data:image/') || s.startsWith('data:audio/')) {
    return s.length <= maxLen ? s : '';
  }
  if (s.startsWith('/api/') || s.startsWith('https://') || s.startsWith('http://')) {
    return s.slice(0, 2000);
  }
  return '';
}

function buildAstrologerFeedbackResponse(itemsList, { publicOnly = false } = {}) {
  const filtered = (publicOnly
    ? itemsList.filter((item) => item && item.published !== false)
    : [...itemsList]
  ).sort((a, b) => {
    const featDiff = (b.featured ? 1 : 0) - (a.featured ? 1 : 0);
    if (featDiff !== 0) return featDiff;
    const ordDiff = (Number(a.sortOrder) || 0) - (Number(b.sortOrder) || 0);
    if (ordDiff !== 0) return ordDiff;
    return new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime();
  });

  const commentCount = filtered.filter((f) => f.mediaType === 'comment').length;
  const videoCount = filtered.filter((f) => f.mediaType === 'video').length;
  const audioCount = filtered.filter((f) => f.mediaType === 'audio').length;
  const averageRating =
    filtered.length > 0
      ? Math.round(
          (filtered.reduce((acc, f) => acc + sanitizeRating(f.rating, 5), 0) / filtered.length) * 10
        ) / 10
      : 5.0;

  return {
    feedback: filtered,
    summary: {
      total: filtered.length,
      commentCount,
      videoCount,
      audioCount,
      averageRating,
    },
  };
}

// Public read endpoint for Astrologer Feedback About Astrojit (no login required)
app.get('/api/public/astrologer-feedback', (req, res) => {
  try {
    const db = readDb();
    const { items } = ensureAstrologerPlatformFeedbackData(db);
    return res.json(buildAstrologerFeedbackResponse(items, { publicOnly: true }));
  } catch (err) {
    return res.status(500).json({ error: 'Failed to load astrologer feedback: ' + err.message });
  }
});

// Public streaming endpoint for uploaded Website Feedback Videos & Audios (supports HTTP 206 seeking + DB fallback)
app.get('/api/public/website-media/:filename', (req, res) => {
  try {
    const safeName = path.basename(req.params.filename || '');
    if (!safeName || safeName.includes('..')) {
      return res.status(400).json({ error: 'Invalid media filename' });
    }
    const ext = path.extname(safeName).toLowerCase();
    const MIME_MAP = {
      '.mp4': 'video/mp4',
      '.webm': 'video/webm',
      '.mov': 'video/quicktime',
      '.m4v': 'video/mp4',
      '.ogv': 'video/ogg',
      '.mp3': 'audio/mpeg',
      '.wav': 'audio/wav',
      '.m4a': 'audio/mp4',
      '.aac': 'audio/aac',
      '.ogg': 'audio/ogg',
      '.opus': 'audio/ogg',
    };
    const filePath = path.join(WEBSITE_MEDIA_DIR, safeName);
    const range = req.headers.range;

    if (fs.existsSync(filePath)) {
      const stat = fs.statSync(filePath);
      const fileSize = stat.size;
      const mime = MIME_MAP[ext] || 'application/octet-stream';
      if (range) {
        const parts = range.replace(/bytes=/, '').split('-');
        const start = parseInt(parts[0], 10);
        const end = parts[1] ? Math.min(parseInt(parts[1], 10), fileSize - 1) : fileSize - 1;
        if (!Number.isFinite(start) || start < 0 || start >= fileSize) {
          return res.status(416).send('Requested range not satisfiable');
        }
        res.writeHead(206, {
          'Content-Range': `bytes ${start}-${end}/${fileSize}`,
          'Accept-Ranges': 'bytes',
          'Content-Length': end - start + 1,
          'Content-Type': mime,
          'Cache-Control': 'public, max-age=604800',
        });
        return fs.createReadStream(filePath, { start, end }).pipe(res);
      }
      res.writeHead(200, {
        'Content-Length': fileSize,
        'Content-Type': mime,
        'Accept-Ranges': 'bytes',
        'Cache-Control': 'public, max-age=604800',
      });
      return fs.createReadStream(filePath).pipe(res);
    }

    // Fallback to DB blob (survives Render ephemeral disk resets for audio & compact clips!)
    const db = readDb();
    const { mediaBlobs } = ensureAstrologerPlatformFeedbackData(db);
    const entry = mediaBlobs[safeName];
    if (!entry || !entry.base64) {
      return res.status(404).json({ error: 'Media file not found' });
    }
    const buf = Buffer.from(entry.base64, 'base64');
    const mime = entry.mimeType || MIME_MAP[ext] || 'application/octet-stream';
    const fileSize = buf.length;
    if (range) {
      const parts = range.replace(/bytes=/, '').split('-');
      const start = parseInt(parts[0], 10);
      const end = parts[1] ? Math.min(parseInt(parts[1], 10), fileSize - 1) : fileSize - 1;
      if (!Number.isFinite(start) || start < 0 || start >= fileSize) {
        return res.status(416).send('Requested range not satisfiable');
      }
      res.writeHead(206, {
        'Content-Range': `bytes ${start}-${end}/${fileSize}`,
        'Accept-Ranges': 'bytes',
        'Content-Length': end - start + 1,
        'Content-Type': mime,
        'Cache-Control': 'public, max-age=604800',
      });
      return res.end(buf.subarray(start, end + 1));
    }
    res.writeHead(200, {
      'Content-Length': fileSize,
      'Content-Type': mime,
      'Accept-Ranges': 'bytes',
      'Cache-Control': 'public, max-age=604800',
    });
    return res.end(buf);
  } catch {
    return res.status(500).json({ error: 'Failed to stream media file' });
  }
});

// Admin & Super Admin: Upload Video or Audio file for Website Feedback
app.post(
  '/api/company/website-media/upload',
  authenticate,
  express.raw({ type: ['video/*', 'audio/*', 'application/octet-stream'], limit: '100mb' }),
  (req, res) => {
    const authCtx = requireCompanyAccess(req, res);
    if (!authCtx) return;
    try {
      const { db } = authCtx;
      const buf = req.body;
      if (!Buffer.isBuffer(buf) || buf.length === 0) {
        return res.status(400).json({ error: 'Empty media file' });
      }
      const origName = decodeURIComponent(String(req.headers['x-filename'] || 'media.mp4')).replace(/[^a-zA-Z0-9._-]/g, '_');
      const reqKind = String(req.headers['x-media-kind'] || '').toLowerCase();
      const contentType = String(req.headers['content-type'] || '').toLowerCase();
      const ext = path.extname(origName).toLowerCase();

      const AUDIO_EXTS = new Set(['.mp3', '.wav', '.m4a', '.aac', '.ogg', '.opus']);
      const VIDEO_EXTS = new Set(['.mp4', '.webm', '.mov', '.m4v', '.ogv']);
      const isAudio = reqKind === 'audio' || contentType.startsWith('audio/') || AUDIO_EXTS.has(ext);
      const safeExt = isAudio
        ? (AUDIO_EXTS.has(ext) || ext === '.webm' ? ext : '.mp3')
        : (VIDEO_EXTS.has(ext) ? ext : '.mp4');

      const storedName = `wm_${isAudio ? 'aud' : 'vid'}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}${safeExt}`;
      fs.writeFileSync(path.join(WEBSITE_MEDIA_DIR, storedName), buf);

      // Persist clips <= 3 MB directly inside DB too so audio/short clips survive Render redeploys!
      const persistedInDb = buf.length <= 3 * 1024 * 1024;
      if (persistedInDb) {
        const { mediaBlobs } = ensureAstrologerPlatformFeedbackData(db);
        mediaBlobs[storedName] = {
          mimeType: contentType && contentType !== 'application/octet-stream'
            ? contentType
            : (isAudio ? 'audio/mpeg' : 'video/mp4'),
          sizeBytes: buf.length,
          base64: buf.toString('base64'),
          uploadedAt: new Date().toISOString(),
        };
        writeDb(db);
      }

      return res.status(201).json({
        mediaUrl: `/api/public/website-media/${storedName}`,
        filename: storedName,
        kind: isAudio ? 'audio' : 'video',
        sizeBytes: buf.length,
        persistedInDb,
      });
    } catch (err) {
      return res.status(500).json({ error: 'Failed to upload media: ' + err.message });
    }
  }
);

// Admin & Super Admin: Fetch all Astrologer Feedback items + Registered Astrologers picker list
app.get('/api/company/astrologer-feedback', authenticate, (req, res) => {
  const authCtx = requireCompanyAccess(req, res);
  if (!authCtx) return;
  try {
    const { db } = authCtx;
    const { items } = ensureAstrologerPlatformFeedbackData(db);
    const resp = buildAstrologerFeedbackResponse(items, { publicOnly: false });
    const registeredAstrologers = (db.astrologers || []).map((a) => ({
      id: a.id,
      name: a.name || '',
      mobile: a.mobile || '',
      city: a.city || '',
      state: a.state || '',
      experience: a.experience || '',
      languages: Array.isArray(a.languages) ? a.languages : sanitizeStringList(a.languages),
      specializations: Array.isArray(a.specializations) ? a.specializations : sanitizeStringList(a.specializations),
      bio: a.bio || '',
      rating: a.rating || 5.0,
      logoUrl: a.logoUrl || '',
      verified: a.verified !== false,
    }));
    return res.json({
      ...resp,
      registeredAstrologers,
    });
  } catch (err) {
    return res.status(500).json({ error: 'Failed to load astrologer feedback manager: ' + err.message });
  }
});

// Admin & Super Admin: Create Astrologer Feedback About Platform (Comment / Video / Audio + Astrologer Profile)
app.post('/api/company/astrologer-feedback', authenticate, (req, res) => {
  const authCtx = requireCompanyAccess(req, res);
  if (!authCtx) return;
  try {
    const { db, admin } = authCtx;
    const { items } = ensureAstrologerPlatformFeedbackData(db);
    const b = req.body || {};
    const mediaType = ['comment', 'video', 'audio'].includes(String(b.mediaType || '').toLowerCase())
      ? String(b.mediaType).toLowerCase()
      : 'comment';
    const astrologerName = String(b.astrologerName || '').trim().slice(0, 120);
    if (!astrologerName) return res.status(400).json({ error: 'Astrologer name is required.' });

    const feedbackEn = String(b.feedbackEn || '').trim().slice(0, 1500);
    const feedbackTa = String(b.feedbackTa || '').trim().slice(0, 1500);
    const mediaUrl = sanitizeShowcaseMediaUrl(b.mediaUrl, 4000000);
    if (mediaType === 'comment' && !feedbackEn && !feedbackTa) {
      return res.status(400).json({ error: 'Please enter the astrologer feedback comment.' });
    }
    if ((mediaType === 'video' || mediaType === 'audio') && !mediaUrl) {
      return res.status(400).json({ error: `Please upload a ${mediaType} file or paste a valid ${mediaType} URL.` });
    }

    const now = new Date().toISOString();
    const record = {
      id: `af-${uuidv4().slice(0, 8)}`,
      linkedAstrologerId: b.linkedAstrologerId ? String(b.linkedAstrologerId).trim() : null,
      astrologerName,
      astrologerNameTa: String(b.astrologerNameTa || '').trim().slice(0, 120),
      studioTitle: String(b.studioTitle || '').trim().slice(0, 140),
      studioTitleTa: String(b.studioTitleTa || '').trim().slice(0, 140),
      photoUrl: sanitizeShowcaseMediaUrl(b.photoUrl, 1500000),
      astrologerBioEn: String(b.astrologerBioEn || '').trim().slice(0, 1200),
      astrologerBioTa: String(b.astrologerBioTa || '').trim().slice(0, 1200),
      experience: String(b.experience || '').trim().slice(0, 60),
      city: String(b.city || '').trim().slice(0, 100),
      languages: sanitizeStringList(b.languages, 8, 40),
      specializations: sanitizeStringList(b.specializations, 10, 60),
      verified: b.verified !== false,
      rating: sanitizeRating(b.rating, 5),
      mediaType,
      feedbackEn,
      feedbackTa,
      mediaUrl,
      thumbnailUrl: sanitizeShowcaseMediaUrl(b.thumbnailUrl, 1000000),
      durationLabel: String(b.durationLabel || '').trim().slice(0, 20),
      featured: Boolean(b.featured),
      published: b.published !== false,
      sortOrder: Number.isFinite(Number(b.sortOrder)) ? Number(b.sortOrder) : items.length,
      createdAt: now,
      updatedAt: now,
      updatedBy: admin.name || admin.username || 'Admin',
    };

    items.unshift(record);
    logActivity({
      actorId: admin.id,
      actorName: admin.name || admin.username || 'Admin',
      actorRole: 'company',
      action: 'astrologer_platform_feedback_created',
      module: 'astrologer_feedback',
      severity: 'success',
      targetId: record.id,
      summary: `${admin.adminLevel === 'admin' ? 'Admin' : 'Super Admin'} added astrologer ${mediaType} feedback from "${record.astrologerName}" (${record.rating}★)`,
    }, db);
    writeDb(db);
    return res.status(201).json({ success: true, item: record });
  } catch (err) {
    return res.status(500).json({ error: 'Failed to create astrologer feedback: ' + err.message });
  }
});

// Admin & Super Admin: Update Astrologer Feedback About Platform
app.put('/api/company/astrologer-feedback/:id', authenticate, (req, res) => {
  const authCtx = requireCompanyAccess(req, res);
  if (!authCtx) return;
  try {
    const { db, admin } = authCtx;
    const { items } = ensureAstrologerPlatformFeedbackData(db);
    const idx = items.findIndex((f) => f.id === req.params.id);
    if (idx === -1) return res.status(404).json({ error: 'Astrologer feedback item not found.' });

    const curr = items[idx];
    const b = req.body || {};
    const mediaType = b.mediaType !== undefined && ['comment', 'video', 'audio'].includes(String(b.mediaType).toLowerCase())
      ? String(b.mediaType).toLowerCase()
      : curr.mediaType;
    const astrologerName = b.astrologerName !== undefined ? String(b.astrologerName || '').trim().slice(0, 120) : curr.astrologerName;
    if (!astrologerName) return res.status(400).json({ error: 'Astrologer name is required.' });

    const updated = {
      ...curr,
      linkedAstrologerId: b.linkedAstrologerId !== undefined ? (b.linkedAstrologerId ? String(b.linkedAstrologerId).trim() : null) : curr.linkedAstrologerId,
      astrologerName,
      astrologerNameTa: b.astrologerNameTa !== undefined ? String(b.astrologerNameTa || '').trim().slice(0, 120) : curr.astrologerNameTa,
      studioTitle: b.studioTitle !== undefined ? String(b.studioTitle || '').trim().slice(0, 140) : curr.studioTitle,
      studioTitleTa: b.studioTitleTa !== undefined ? String(b.studioTitleTa || '').trim().slice(0, 140) : curr.studioTitleTa,
      photoUrl: b.photoUrl !== undefined ? sanitizeShowcaseMediaUrl(b.photoUrl, 1500000) : curr.photoUrl,
      astrologerBioEn: b.astrologerBioEn !== undefined ? String(b.astrologerBioEn || '').trim().slice(0, 1200) : curr.astrologerBioEn,
      astrologerBioTa: b.astrologerBioTa !== undefined ? String(b.astrologerBioTa || '').trim().slice(0, 1200) : curr.astrologerBioTa,
      experience: b.experience !== undefined ? String(b.experience || '').trim().slice(0, 60) : curr.experience,
      city: b.city !== undefined ? String(b.city || '').trim().slice(0, 100) : curr.city,
      languages: b.languages !== undefined ? sanitizeStringList(b.languages, 8, 40) : curr.languages,
      specializations: b.specializations !== undefined ? sanitizeStringList(b.specializations, 10, 60) : curr.specializations,
      verified: b.verified !== undefined ? Boolean(b.verified) : curr.verified,
      rating: b.rating !== undefined ? sanitizeRating(b.rating, curr.rating || 5) : curr.rating,
      mediaType,
      feedbackEn: b.feedbackEn !== undefined ? String(b.feedbackEn || '').trim().slice(0, 1500) : curr.feedbackEn,
      feedbackTa: b.feedbackTa !== undefined ? String(b.feedbackTa || '').trim().slice(0, 1500) : curr.feedbackTa,
      mediaUrl: b.mediaUrl !== undefined ? sanitizeShowcaseMediaUrl(b.mediaUrl, 4000000) : curr.mediaUrl,
      thumbnailUrl: b.thumbnailUrl !== undefined ? sanitizeShowcaseMediaUrl(b.thumbnailUrl, 1000000) : curr.thumbnailUrl,
      durationLabel: b.durationLabel !== undefined ? String(b.durationLabel || '').trim().slice(0, 20) : curr.durationLabel,
      featured: b.featured !== undefined ? Boolean(b.featured) : curr.featured,
      published: b.published !== undefined ? Boolean(b.published) : curr.published,
      sortOrder: b.sortOrder !== undefined && Number.isFinite(Number(b.sortOrder)) ? Number(b.sortOrder) : curr.sortOrder,
      updatedAt: new Date().toISOString(),
      updatedBy: admin.name || admin.username || 'Admin',
    };

    items[idx] = updated;
    logActivity({
      actorId: admin.id,
      actorName: admin.name || admin.username || 'Admin',
      actorRole: 'company',
      action: 'astrologer_platform_feedback_updated',
      module: 'astrologer_feedback',
      severity: 'info',
      targetId: updated.id,
      summary: `${admin.adminLevel === 'admin' ? 'Admin' : 'Super Admin'} updated astrologer ${updated.mediaType} feedback from "${updated.astrologerName}"`,
    }, db);
    writeDb(db);
    return res.json({ success: true, item: updated });
  } catch (err) {
    return res.status(500).json({ error: 'Failed to update astrologer feedback: ' + err.message });
  }
});

// Admin & Super Admin: Delete Astrologer Feedback About Platform
app.delete('/api/company/astrologer-feedback/:id', authenticate, (req, res) => {
  const authCtx = requireCompanyAccess(req, res);
  if (!authCtx) return;
  try {
    const { db, admin } = authCtx;
    const { items, mediaBlobs } = ensureAstrologerPlatformFeedbackData(db);
    const idx = items.findIndex((f) => f.id === req.params.id);
    if (idx === -1) return res.status(404).json({ error: 'Astrologer feedback item not found.' });

    const [removed] = items.splice(idx, 1);
    if (removed.mediaUrl && removed.mediaUrl.startsWith('/api/public/website-media/')) {
      const fname = path.basename(removed.mediaUrl);
      const stillReferenced = items.some((f) => f.mediaUrl === removed.mediaUrl);
      if (!stillReferenced) {
        delete mediaBlobs[fname];
        try {
          const fp = path.join(WEBSITE_MEDIA_DIR, fname);
          if (fs.existsSync(fp)) fs.unlinkSync(fp);
        } catch {}
      }
    }

    logActivity({
      actorId: admin.id,
      actorName: admin.name || admin.username || 'Admin',
      actorRole: 'company',
      action: 'astrologer_platform_feedback_deleted',
      module: 'astrologer_feedback',
      severity: 'warning',
      targetId: removed.id,
      summary: `${admin.adminLevel === 'admin' ? 'Admin' : 'Super Admin'} deleted astrologer ${removed.mediaType} feedback from "${removed.astrologerName}"`,
    }, db);
    writeDb(db);
    return res.json({ success: true, message: 'Astrologer feedback removed.' });
  } catch (err) {
    return res.status(500).json({ error: 'Failed to delete astrologer feedback: ' + err.message });
  }
});

app.get('/api/version', (req, res) => {
  setNoStoreHeaders(res);
  try {
    const versionFile = path.join(frontendDist, 'version.json');
    if (fs.existsSync(versionFile)) {
      const parsed = JSON.parse(fs.readFileSync(versionFile, 'utf8'));
      return res.json(parsed);
    }
  } catch {
    // fallback below
  }
  return res.json({ buildId: 'dev', builtAt: null });
});

if (fs.existsSync(frontendDist)) {
  const zlib = require('zlib');
  const { promisify } = require('util');
  const gzipAsync = promisify(zlib.gzip);
  const gzipCache = new Map(); // fullPath -> { mtimeMs, buf }
  const MAX_GZIP_CACHE_ENTRIES = 120;
  const GZIP_EXTS = {
    '.js': 'application/javascript; charset=utf-8',
    '.mjs': 'application/javascript; charset=utf-8',
    '.css': 'text/css; charset=utf-8',
    '.html': 'text/html; charset=utf-8',
    '.json': 'application/json; charset=utf-8',
    '.svg': 'image/svg+xml',
  };
  const isNoStoreFile = (filePath) =>
    filePath.endsWith('index.html') ||
    filePath.endsWith('version.json') ||
    filePath.endsWith('sw.js') ||
    filePath.endsWith('manifest.json');

  app.use(async (req, res, next) => {
    if (req.method !== 'GET' || req.path.startsWith('/api')) return next();
    const acceptEnc = req.headers['accept-encoding'] || '';
    if (!acceptEnc.includes('gzip')) return next();
    const relPath = req.path === '/' ? 'index.html' : req.path.replace(/^\/+/, '');
    const fullPath = path.join(frontendDist, relPath);
    if (!fullPath.startsWith(frontendDist)) return next();
    const ext = path.extname(fullPath).toLowerCase();
    const contentType = GZIP_EXTS[ext];
    if (!contentType) return next();

    try {
      const stat = await fs.promises.stat(fullPath).catch(() => null);
      if (!stat || !stat.isFile()) return next();

      const neverCache = isNoStoreFile(fullPath) || !req.path.startsWith('/assets/');
      let gz;
      if (!neverCache) {
        const cached = gzipCache.get(fullPath);
        if (cached && cached.mtimeMs === stat.mtimeMs) {
          gz = cached.buf;
        }
      }
      if (!gz) {
        const raw = await fs.promises.readFile(fullPath);
        gz = await gzipAsync(raw, { level: zlib.constants.Z_DEFAULT_COMPRESSION });
        if (!neverCache) {
          if (gzipCache.size >= MAX_GZIP_CACHE_ENTRIES) {
            const firstKey = gzipCache.keys().next().value;
            if (firstKey) gzipCache.delete(firstKey);
          }
          gzipCache.set(fullPath, { mtimeMs: stat.mtimeMs, buf: gz });
        }
      }

      res.setHeader('Content-Encoding', 'gzip');
      res.setHeader('Content-Type', contentType);
      res.setHeader('Vary', 'Accept-Encoding');
      if (req.path.startsWith('/assets/')) {
        res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
      } else {
        setNoStoreHeaders(res);
      }
      return res.send(gz);
    } catch {
      return next();
    }
  });

  app.use(express.static(frontendDist, {
    maxAge: '7d',
    setHeaders: (res, filePath) => {
      if (isNoStoreFile(filePath) || filePath.endsWith('.html')) {
        setNoStoreHeaders(res);
      } else if (filePath.includes(`${path.sep}assets${path.sep}`)) {
        res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
      }
    }
  }));

  app.use((req, res, next) => {
    if (req.path.startsWith('/api')) return next();
    // Never return index.html or cache 404s for missing hashed JS/CSS chunks
    if (req.path.startsWith('/assets/')) {
      setNoStoreHeaders(res);
      return res.status(404).type('text/plain').send('Asset not found');
    }
    setNoStoreHeaders(res);
    res.sendFile(path.join(frontendDist, 'index.html'));
  });
}

app.listen(PORT, () => {
  console.log(`Astrojit server running at http://localhost:${PORT}`);
});
