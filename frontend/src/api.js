/**
 * Astrojit API Client
 */

const API_BASE = import.meta.env?.VITE_API_BASE || (
  typeof window !== 'undefined' && (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1') && window.location.port !== '5000'
    ? `http://${window.location.hostname}:5000/api`
    : '/api'
);

// Lightweight per-session client lookup cache (instant <1ms Previous Client Lookup typing!)
const CLIENT_LOOKUP_CACHE_TTL_MS = 60 * 1000;
let clientLookupCache = {
  tokenKey: '',
  role: '',
  clients: null,
  fetchedAt: 0,
  inflightPromise: null,
};

export function invalidateClientLookupCache() {
  clientLookupCache = {
    tokenKey: '',
    role: '',
    clients: null,
    fetchedAt: 0,
    inflightPromise: null,
  };
}

export async function apiRequest(endpoint, method = 'GET', data = null, customToken = null, options = {}) {
  const token = customToken || localStorage.getItem('astrojit_token');
  const headers = {
    'Content-Type': 'application/json',
  };

  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const timeoutMs =
    typeof options.timeoutMs === 'number'
      ? options.timeoutMs
      : method === 'GET'
        ? 15000
        : 35000;

  const controller = new AbortController();
  let timedOut = false;
  let onExternalAbort = null;
  if (options.signal) {
    if (options.signal.aborted) {
      const abortErr = new Error('Request cancelled');
      abortErr.name = 'AbortError';
      throw abortErr;
    }
    onExternalAbort = () => controller.abort();
    options.signal.addEventListener('abort', onExternalAbort, { once: true });
  }
  const timer = timeoutMs > 0
    ? setTimeout(() => {
        timedOut = true;
        controller.abort();
      }, timeoutMs)
    : null;

  const config = {
    method,
    headers,
    signal: controller.signal,
  };

  if (data && (method === 'POST' || method === 'PUT' || method === 'PATCH')) {
    config.body = JSON.stringify(data);
  }

  let res;
  try {
    res = await fetch(`${API_BASE}${endpoint}`, config);
  } catch (fetchErr) {
    if (timedOut) {
      const err = new Error('Request timed out — server is busy or waking up. Please try again.');
      err.isTimeout = true;
      err.status = 408;
      throw err;
    }
    throw fetchErr;
  } finally {
    if (timer) clearTimeout(timer);
    if (options.signal && onExternalAbort) {
      options.signal.removeEventListener('abort', onExternalAbort);
    }
  }

  let result = {};
  const text = await res.text();
  try {
    result = text ? JSON.parse(text) : {};
  } catch {
    result = { error: text || `Server error (${res.status})` };
  }

  if (!res.ok) {
    const err = new Error(result.error || result.message || `API request failed with status ${res.status}`);
    err.status = res.status;
    err.data = result;
    throw err;
  }

  return result;
}

async function fetchJsonWithTimeout(url, { signal = undefined, timeoutMs = 10000 } = {}) {
  const controller = new AbortController();
  let onExternalAbort = null;
  if (signal) {
    if (signal.aborted) {
      const abortErr = new Error('Request cancelled');
      abortErr.name = 'AbortError';
      throw abortErr;
    }
    onExternalAbort = () => controller.abort();
    signal.addEventListener('abort', onExternalAbort, { once: true });
  }
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, { method: 'GET', signal: controller.signal });
    if (!res.ok) throw new Error(`Geo request failed (${res.status})`);
    return await res.json();
  } finally {
    clearTimeout(timer);
    if (signal && onExternalAbort) signal.removeEventListener('abort', onExternalAbort);
  }
}

export const API = {
  // Auth
  registerClient: (data) => apiRequest('/auth/register/client', 'POST', data),
  registerAstrologer: (data) => apiRequest('/auth/register/astrologer', 'POST', data),
  registerVendor: (data) => apiRequest('/auth/register/vendor', 'POST', data),
  sendRegisterOtp: (data) => apiRequest('/auth/register-otp/send', 'POST', data),
  verifyRegisterOtp: (data) => apiRequest('/auth/register-otp/verify', 'POST', data),
  sendLoginOtp: (data) => apiRequest('/auth/login-otp/send', 'POST', data),
  loginWithOtp: (data) => apiRequest('/auth/login-otp/verify', 'POST', data),
  login: (credentials) => apiRequest('/auth/login', 'POST', credentials),
  forgotPasswordVerify: (data) => apiRequest('/auth/forgot-password/verify', 'POST', data),
  forgotPasswordReset: (data) => apiRequest('/auth/forgot-password/reset', 'POST', data),
  getMe: () => apiRequest('/auth/me', 'GET'),
  updateUserProfile: (data) => apiRequest('/user/profile', 'PUT', data),
  changePassword: (data) => apiRequest('/user/change-password', 'POST', data),
  updateUserSettings: (settings) => apiRequest('/user/settings', 'PUT', { settings }),

  // Global World City Search & 250-Country Cascading Hierarchy (Tier 2: 250 countries, 148,000+ cities)
  searchGlobalCities: async (query = '', limit = 25, signal = undefined) => {
    const qs = new URLSearchParams();
    if (query) qs.set('q', query);
    if (limit) qs.set('limit', String(limit));
    return fetchJsonWithTimeout(`${API_BASE}/geo/search?${qs.toString()}`, { signal, timeoutMs: 10000 });
  },
  getWorldCountries: (() => {
    let cachedPromise = null;
    return async () => {
      if (!cachedPromise) {
        cachedPromise = fetchJsonWithTimeout(`${API_BASE}/geo/countries`, { timeoutMs: 10000 })
          .then((data) => (Array.isArray(data?.countries) ? data.countries : []))
          .catch((err) => {
            cachedPromise = null;
            throw err;
          });
      }
      return cachedPromise;
    };
  })(),
  getWorldStates: (() => {
    const cache = new Map();
    return async (country) => {
      const key = String(country || '').trim();
      if (!key) return [];
      if (cache.has(key)) return cache.get(key);
      const data = await fetchJsonWithTimeout(`${API_BASE}/geo/states?country=${encodeURIComponent(key)}`, { timeoutMs: 10000 });
      const states = Array.isArray(data?.states) ? data.states : [];
      cache.set(key, states);
      return states;
    };
  })(),
  getWorldCities: (() => {
    const cache = new Map();
    return async (country, state = '', query = '', limit = 80, signal = undefined) => {
      const c = String(country || '').trim();
      if (!c) return [];
      const s = String(state || '').trim();
      const q = String(query || '').trim();
      const cacheKey = `${c}|${s}|${q.toLowerCase()}|${limit}`;
      if (!signal?.aborted && cache.has(cacheKey)) return cache.get(cacheKey);
      const qs = new URLSearchParams({ country: c, limit: String(limit) });
      if (s) qs.set('state', s);
      if (q) qs.set('q', q);
      const data = await fetchJsonWithTimeout(`${API_BASE}/geo/cities?${qs.toString()}`, { signal, timeoutMs: 10000 });
      const cities = Array.isArray(data?.cities) ? data.cities : [];
      if (cache.size > 300) cache.clear();
      cache.set(cacheKey, cities);
      return cities;
    };
  })(),

  // Daily Panchangam
  getPanchangam: (date, params = {}) => {
    const qs = new URLSearchParams();
    if (date) qs.set('date', date);
    if (params.lat != null) qs.set('lat', params.lat);
    if (params.lon != null) qs.set('lon', params.lon);
    if (params.utcOffset != null) qs.set('utcOffset', params.utcOffset);
    if (params.city) qs.set('city', params.city);
    if (params.reckoning) qs.set('reckoning', params.reckoning);
    const query = qs.toString();
    return apiRequest(query ? `/panchangam?${query}` : '/panchangam', 'GET');
  },
  getClientProfileByMobile: (mobile) => apiRequest(`/client/profile-by-mobile/${mobile}`, 'GET'),
  getClientProfiles: () => apiRequest('/client/profiles', 'GET'),
  saveClientProfile: (data) => apiRequest('/client/profiles', 'POST', data),
  deleteClientProfile: (id) => apiRequest(`/client/profiles/${id}`, 'DELETE'),
  registerClientByAstrologer: async (data) => {
    const res = await apiRequest('/astrologer/register-client', 'POST', data);
    invalidateClientLookupCache();
    return res;
  },
  registerClientFromAstrologer: async (data) => {
    const res = await apiRequest('/astrologer/register-client', 'POST', data);
    invalidateClientLookupCache();
    return res;
  },
  checkDuplicateClient: (data, signal = undefined) =>
    apiRequest('/clients/check-duplicate', 'POST', data, null, { signal, timeoutMs: 10000 }),
  getClientReceipt: (clientId) => apiRequest(`/astrologer/client-receipt/${clientId}`, 'GET'),

  // 1-A: Matchmaking & Astrologer Review Workflow
  calculateMatch: (boy, girl) => apiRequest('/matchmaking', 'POST', { boy, girl }),
  findMatchingNakshatras: (person, gender) => apiRequest('/matchmaking/matching-nakshatras', 'POST', { person, gender }),
  getMyMatchmakingRequests: () => apiRequest('/matchmaking/my-requests', 'GET'),
  toggleMatchmakingSubscription: (data) => apiRequest('/matchmaking/subscribe', 'POST', data),
  calculateMatchSelf: (boy, girl) => apiRequest('/matchmaking/calculate-self', 'POST', { boy, girl }),
  requestMatchmaking: (data) => apiRequest('/matchmaking/request', 'POST', data),
  getAstrologerMatchmakingRequests: () => apiRequest('/matchmaking/astrologer-requests', 'GET'),
  submitMatchmakingReview: (data) => apiRequest('/matchmaking/submit-review', 'POST', data),

  // 3-A: Alerts & WhatsApp
  subscribeAlerts: (data) => apiRequest('/alerts/subscribe', 'POST', data),
  getWhatsappTemplate: () => apiRequest('/whatsapp-template', 'GET'),
  updateWhatsappTemplate: (data) => apiRequest('/company/whatsapp-template', 'PUT', data),
  translateBatch: (targetLang, texts) => apiRequest('/translate-batch', 'POST', { targetLang, texts }),

  // 3-B: Slot Booking & Astrologer Status
  getAvailableAstrologers: () => apiRequest('/astrologers/available', 'GET'),
  updateAstrologerStatus: (data) => apiRequest('/astrologer/status', 'PATCH', data),
  bookAppointment: (data) => apiRequest('/appointments/book', 'POST', data),
  respondAppointment: (data) => apiRequest('/appointments/respond', 'POST', data),
  completeAppointment: (data) => apiRequest('/appointments/complete', 'POST', data),
  getMyAppointments: () => apiRequest('/appointments/my', 'GET'),
  getAppointmentMessages: (id) => apiRequest(`/appointments/${id}/messages`, 'GET'),
  sendAppointmentMessage: (id, text) => apiRequest(`/appointments/${id}/messages`, 'POST', { text }),
  getAppointmentRtcSignals: (id, since = 0) => apiRequest(`/appointments/${id}/rtc-signal?since=${since}`, 'GET'),
  sendAppointmentRtcSignal: (id, type, payload = null) => apiRequest(`/appointments/${id}/rtc-signal`, 'POST', { type, payload }),

  // Astrologer & Instant Client Lookup
  invalidateClientLookupCache,
  getCachedLookupClients: (role = '') => {
    const tokenKey = localStorage.getItem('astrojit_token') || '';
    const normRole = String(role || '').toLowerCase();
    if (
      clientLookupCache.clients &&
      clientLookupCache.tokenKey === tokenKey &&
      clientLookupCache.role === normRole &&
      Date.now() - clientLookupCache.fetchedAt < CLIENT_LOOKUP_CACHE_TTL_MS
    ) {
      return clientLookupCache.clients;
    }
    return null;
  },
  prefetchClientsForLookup: async (role = '') => {
    const tokenKey = localStorage.getItem('astrojit_token') || '';
    const normRole = String(role || '').toLowerCase();
    if (!tokenKey || (normRole !== 'astrologer' && normRole !== 'company')) return null;

    if (
      clientLookupCache.clients &&
      clientLookupCache.tokenKey === tokenKey &&
      clientLookupCache.role === normRole &&
      Date.now() - clientLookupCache.fetchedAt < CLIENT_LOOKUP_CACHE_TTL_MS
    ) {
      return clientLookupCache.clients;
    }

    if (
      clientLookupCache.inflightPromise &&
      clientLookupCache.tokenKey === tokenKey &&
      clientLookupCache.role === normRole
    ) {
      return clientLookupCache.inflightPromise;
    }

    const reqPromise = (
      normRole === 'company'
        ? apiRequest('/company/clients', 'GET', null, null, { timeoutMs: 15000 }).then((r) => (Array.isArray(r) ? r : []))
        : API.getReferredClients().then((r) => (Array.isArray(r?.clients) ? r.clients : []))
    )
      .then((list) => {
        if ((localStorage.getItem('astrojit_token') || '') === tokenKey) {
          clientLookupCache = {
            tokenKey,
            role: normRole,
            clients: list,
            fetchedAt: Date.now(),
            inflightPromise: null,
          };
        }
        return list;
      })
      .catch(() => {
        if (clientLookupCache.inflightPromise === reqPromise) {
          clientLookupCache.inflightPromise = null;
        }
        return null;
      });

    clientLookupCache = {
      tokenKey,
      role: normRole,
      clients: clientLookupCache.tokenKey === tokenKey && clientLookupCache.role === normRole ? clientLookupCache.clients : null,
      fetchedAt: clientLookupCache.tokenKey === tokenKey && clientLookupCache.role === normRole ? clientLookupCache.fetchedAt : 0,
      inflightPromise: reqPromise,
    };
    return reqPromise;
  },
  searchClients: async (q, signal = undefined) => {
    const res = await apiRequest(`/astrologer/search-client?q=${encodeURIComponent(q)}`, 'GET', null, null, { signal, timeoutMs: 15000 });
    if (res && Array.isArray(res.clients) && res.astrologersById && typeof res.astrologersById === 'object') {
      res.clients = res.clients.map((c) =>
        c.referredAstrologer || !c.referredAstrologerId
          ? c
          : { ...c, referredAstrologer: res.astrologersById[c.referredAstrologerId] || null }
      );
    }
    return res;
  },
  saveConsultationNote: (data) => apiRequest('/astrologer/consultation-note', 'POST', data),
  getReferredClients: async () => {
    const res = await apiRequest('/astrologer/referred-clients', 'GET', null, null, { timeoutMs: 20000 });
    if (res && Array.isArray(res.clients)) {
      if (res.astrologer) {
        res.clients = res.clients.map((c) => (c.referredAstrologer ? c : { ...c, referredAstrologer: res.astrologer }));
      }
      // Keep clientLookupCache warm so Previous Client Lookup searches 150+ clients instantaneously (<1ms)
      const tokenKey = localStorage.getItem('astrojit_token') || '';
      if (tokenKey && (localStorage.getItem('astrojit_role') || '') === 'astrologer') {
        clientLookupCache = {
          tokenKey,
          role: 'astrologer',
          clients: res.clients,
          fetchedAt: Date.now(),
          inflightPromise: null,
        };
      }
    }
    return res;
  },
  updateClientByAstrologer: async (clientId, data) => {
    const res = await apiRequest(`/astrologer/client/${clientId}`, 'PUT', data);
    invalidateClientLookupCache();
    return res;
  },
  deleteClientByAstrologer: async (clientId) => {
    const res = await apiRequest(`/astrologer/client/${clientId}`, 'DELETE');
    invalidateClientLookupCache();
    return res;
  },

  // Vendor
  getVendorProducts: () => apiRequest('/vendor/products', 'GET'),
  addVendorProduct: (data) => apiRequest('/vendor/products', 'POST', data),
  deleteVendorProduct: (id) => apiRequest(`/vendor/products/${id}`, 'DELETE'),

  // Marketplace
  getMarketplace: (filters = {}) => {
    const params = new URLSearchParams(filters).toString();
    return apiRequest(`/marketplace/products${params ? `?${params}` : ''}`, 'GET');
  },

  // Company (JIT Super Admins & Admins)
  getCompanyOverview: () => apiRequest('/company/overview', 'GET'),
  getCompanyAdmins: () => apiRequest('/company/admins', 'GET'),
  createCompanyAdmin: (data) => apiRequest('/company/admins', 'POST', data),
  updateCompanyAdmin: (id, data) => apiRequest(`/company/admins/${id}`, 'PUT', data),
  deleteCompanyAdmin: (id) => apiRequest(`/company/admins/${id}`, 'DELETE'),
  getCompanyClients: () => apiRequest('/company/clients', 'GET'),
  createCompanyClient: async (data) => {
    const res = await apiRequest('/company/clients', 'POST', data);
    invalidateClientLookupCache();
    return res;
  },
  assignCompanyClientAstrologer: async (clientId, data) => {
    const res = await apiRequest(`/company/clients/${encodeURIComponent(clientId)}/assign-astrologer`, 'PATCH', data);
    invalidateClientLookupCache();
    return res;
  },
  bulkAssignCompanyClientsAstrologer: async (data) => {
    const res = await apiRequest('/company/clients/bulk-assign-astrologer', 'POST', data);
    invalidateClientLookupCache();
    return res;
  },
  deleteCompanyClient: async (id) => {
    const res = await apiRequest(`/company/clients/${id}`, 'DELETE');
    invalidateClientLookupCache();
    return res;
  },
  purgeAllCompanyData: () => apiRequest('/company/purge-all-data', 'POST'),
  getCompanyAstrologers: () => apiRequest('/company/astrologers', 'GET'),
  createCompanyAstrologer: (data) => apiRequest('/company/astrologers', 'POST', data),
  deleteCompanyAstrologer: (id) => apiRequest(`/company/astrologers/${id}`, 'DELETE'),
  getCompanyVendors: () => apiRequest('/company/vendors', 'GET'),
  updateCompanyVendorStatus: (id, status) => apiRequest(`/company/vendors/${id}/status`, 'PUT', { status }),
  deleteCompanyVendor: (id) => apiRequest(`/company/vendors/${id}`, 'DELETE'),
  getCompanyProducts: () => apiRequest('/company/products', 'GET'),
  getCompanyMatrimonyProfiles: () => apiRequest('/company/matrimony', 'GET'),
  verifyCompanyMatrimonyProfile: (id, isVerified) => apiRequest(`/company/matrimony/${id}/verify`, 'PUT', { isVerified }),
  deleteCompanyMatrimonyProfile: (id) => apiRequest(`/company/matrimony/${id}`, 'DELETE'),
  getCompanyBranding: () => apiRequest('/company/branding', 'GET'),
  updateCompanyBranding: (data) => apiRequest('/company/branding', 'PUT', data),
  getWhatsappOtpWallet: () => apiRequest('/company/whatsapp-wallet', 'GET'),
  updateWhatsappOtpWallet: (data) => apiRequest('/company/whatsapp-wallet', 'PUT', data),

  // Matrimony
  getMyMatrimonyProfile: (mobile, clientId) => {
    const q = new URLSearchParams({ ...(mobile ? { mobile } : {}), ...(clientId ? { clientId } : {}) }).toString();
    return apiRequest(`/matrimony/my-profile${q ? `?${q}` : ''}`, 'GET');
  },
  getMatrimonyAutofillSources: (clientId) => apiRequest(clientId ? `/matrimony/autofill-sources?clientId=${clientId}` : '/matrimony/autofill-sources', 'GET'),
  lookupMatrimonyClientById: (clientId) => apiRequest(`/matrimony/client-lookup?clientId=${encodeURIComponent(String(clientId || '').trim())}`, 'GET'),
  getFamilyMembers: () => apiRequest('/matrimony/family-members', 'GET'),
  addFamilyMember: (data) => apiRequest('/matrimony/family-members', 'POST', data),
  getMatrimonyProfiles: (params = {}) => {
    const q = new URLSearchParams(params).toString();
    return apiRequest(`/matrimony/profiles${q ? `?${q}` : ''}`, 'GET');
  },
  getMatrimonyProfile: (id) => apiRequest(`/matrimony/profiles/${id}`, 'GET'),
  registerMatrimonyProfile: (data) => apiRequest('/matrimony/register-profile', 'POST', data),
  updateMatrimonyProfile: (id, data) => apiRequest(`/matrimony/profiles/${id}`, 'PUT', data),
  checkMatrimonyCompatibility: (data) => apiRequest('/matrimony/check-compatibility', 'POST', data),
  sendMatrimonyInterest: (data) => apiRequest('/matrimony/interests', 'POST', data),
  getMatrimonyInterests: () => apiRequest('/matrimony/interests', 'GET'),
  updateMatrimonyInterestStatus: (id, status) => apiRequest(`/matrimony/interests/${id}/status`, 'POST', { status }),
  toggleMatrimonyShortlist: (data) => apiRequest('/matrimony/shortlists/toggle', 'POST', data),
  getMatrimonyShortlists: () => apiRequest('/matrimony/shortlists', 'GET'),
  getMatrimonySettings: () => apiRequest('/matrimony/settings', 'GET'),
  updateCompanyMatrimonySettings: (data) => apiRequest('/company/matrimony/settings', 'PUT', data),
  directRegisterMatrimonyProfile: (data) => apiRequest('/company/matrimony/direct-register', 'POST', data),
  toggleCompanyMatrimonyFeature: (id, isFeatured) => apiRequest(`/company/matrimony/${id}/feature`, 'PUT', { isFeatured }),
  updateCompanyMatrimonyStatus: (id, status) => apiRequest(`/company/matrimony/${id}/status`, 'PUT', { status }),
  getCompanyMatrimonyAnalytics: () => apiRequest('/company/matrimony/analytics', 'GET'),
  resolveCompanyMatrimonyReport: (id, status = 'resolved') => apiRequest(`/company/matrimony/reports/${id}/resolve`, 'PUT', { status }),
  updateMatrimonyPrivacy: (id, data) => apiRequest(`/matrimony/profiles/${id}/privacy`, 'PUT', data),
  deleteMyMatrimonyProfile: (id) => apiRequest(`/matrimony/profiles/${id}`, 'DELETE'),
  getMatrimonyUnlocks: (userId) => apiRequest(userId ? `/matrimony/unlocks?userId=${encodeURIComponent(userId)}` : '/matrimony/unlocks', 'GET'),
  unlockMatrimonyContact: (profileId) => apiRequest('/matrimony/unlocks', 'POST', { profileId }),
  reportMatrimonyProfile: (id, reason) => apiRequest(`/matrimony/profiles/${id}/report`, 'POST', { reason }),
  getPanchangamMuhurthamSheet: (data) => apiRequest('/panchangam-muhurtham/sheet', 'POST', data),

  // Astrologer Vlogs & Insights
  getVlogs: (params = {}) => {
    const q = new URLSearchParams(params).toString();
    return apiRequest(`/vlogs${q ? `?${q}` : ''}`, 'GET');
  },
  uploadVlogVideo: async (file) => {
    const token = localStorage.getItem('astrojit_token');
    const res = await fetch('/api/vlogs/upload-video', {
      method: 'POST',
      headers: {
        'Content-Type': file.type || 'video/mp4',
        'X-Filename': encodeURIComponent(file.name || 'vlog.mp4'),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: file,
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || 'Video upload failed');
    return data;
  },
  createVlog: (data) => apiRequest('/vlogs', 'POST', data),
  toggleVlogLike: (id) => apiRequest(`/vlogs/${id}/like`, 'POST'),
  deleteVlog: (id) => apiRequest(`/vlogs/${id}`, 'DELETE'),

  // Private Platform Feedback & Support
  getCompanyRevenuePayouts: () => apiRequest('/company/revenue-payouts', 'GET'),
  createCompanyPayout: (data) => apiRequest('/company/payouts', 'POST', data),
  getCompanyAppointments: () => apiRequest('/company/appointments', 'GET'),
  updateCompanyAppointment: (id, data) => apiRequest(`/company/appointments/${id}`, 'PUT', data),
  getCompanyOrders: () => apiRequest('/company/orders', 'GET'),
  updateCompanyOrder: (id, data) => apiRequest(`/company/orders/${id}`, 'PUT', data),
  getCompanyAnnouncements: () => apiRequest('/company/announcements', 'GET'),
  createCompanyAnnouncement: (data) => apiRequest('/company/announcements', 'POST', data),
  deleteCompanyAnnouncement: (id) => apiRequest(`/company/announcements/${id}`, 'DELETE'),
  getCompanyBackup: () => apiRequest('/company/backup', 'GET'),
  getFeedback: () => apiRequest('/feedback', 'GET'),
  createFeedback: (data) => apiRequest('/feedback', 'POST', data),
  replyFeedback: (id, data) => apiRequest(`/feedback/${id}/reply`, 'POST', data),
  updateFeedbackStatus: (id, status) => apiRequest(`/feedback/${id}/status`, 'PATCH', { status }),

  // Company Admin / Super Admin Activity Logs
  getActivityLogs: (params = {}) => {
    const q = new URLSearchParams(params).toString();
    return apiRequest(`/company/activity-logs${q ? `?${q}` : ''}`, 'GET');
  },
  lookupCompanyMobile: (mobile) => apiRequest(`/company/mobile-lookup/${encodeURIComponent(mobile)}`, 'GET'),

  // Sponsored Ads & Ad Manager
  getAds: (params = {}) => {
    const q = new URLSearchParams(params).toString();
    return apiRequest(`/ads${q ? `?${q}` : ''}`, 'GET');
  },
  trackAdEvent: (id, type = 'impression') => apiRequest(`/ads/${id}/track`, 'POST', { type }),
  getCompanyAds: () => apiRequest('/company/ads', 'GET'),
  createCompanyAd: (data) => apiRequest('/company/ads', 'POST', data),
  updateCompanyAd: (id, data) => apiRequest(`/company/ads/${id}`, 'PATCH', data),
  deleteCompanyAd: (id) => apiRequest(`/company/ads/${id}`, 'DELETE'),

  // HDFC SmartGateway Payment Integration
  getPaymentConfig: () => apiRequest('/payments/config', 'GET'),
  createHdfcPaymentSession: (data) => apiRequest('/payments/hdfc/create-session', 'POST', data),
  verifyHdfcPayment: (orderId) => apiRequest('/payments/hdfc/verify', 'POST', { orderId }),
  getMyPayments: () => apiRequest('/payments/my', 'GET'),

  // Super Admin Editable Subscription Plans
  getSubscriptionPlans: (includeAll = false, websiteOnly = false) => {
    const qs = includeAll ? '?all=1' : websiteOnly ? '?website=1' : '';
    return apiRequest(`/subscription-plans${qs}`, 'GET');
  },
  getMySubscription: () => apiRequest('/subscriptions/my', 'GET'),
  consumePrintQuota: (printType = '', documentTitle = '') => apiRequest('/subscriptions/consume-print', 'POST', { printType, documentTitle }),
  consumeHoroscopeQuota: (birthInfo = {}) => apiRequest('/subscriptions/consume-horoscope', 'POST', birthInfo),
  consumeFeatureQuota: (payload = {}) => apiRequest('/subscriptions/consume-feature', 'POST', payload),
  trackActivity: (payload = {}) => apiRequest('/activity/track', 'POST', payload),
  logoutSession: (reason = 'manual') => {
    invalidateClientLookupCache();
    return apiRequest('/auth/logout', 'POST', { reason });
  },
  activateSubscription: (planId, couponCode = '') => apiRequest('/subscriptions/activate', 'POST', { planId, couponCode }),
  createSubscriptionHdfcCheckout: (planId, couponCode = '', returnUrl = '') =>
    apiRequest('/subscriptions/hdfc/checkout', 'POST', { planId, couponCode, returnUrl }),
  validateCoupon: (code, planId = '') => apiRequest('/coupons/validate', 'POST', { code, planId }),
  getCompanyCoupons: () => apiRequest('/company/coupons', 'GET'),
  createCompanyCoupon: (data) => apiRequest('/company/coupons', 'POST', data),
  updateCompanyCoupon: (id, data) => apiRequest(`/company/coupons/${id}`, 'PATCH', data),
  deleteCompanyCoupon: (id) => apiRequest(`/company/coupons/${id}`, 'DELETE'),
  updateReferralConfig: (data) => apiRequest('/company/referral-config', 'PUT', data),
  updateReferralCommissionStatus: (id, data) => apiRequest(`/company/referral-commissions/${id}`, 'PATCH', data),
  createSubscriptionPlan: (data) => apiRequest('/company/subscription-plans', 'POST', data),
  updateSubscriptionPlan: (id, data) => apiRequest(`/company/subscription-plans/${id}`, 'PATCH', data),
  deleteSubscriptionPlan: (id) => apiRequest(`/company/subscription-plans/${id}`, 'DELETE'),
  assignCompanySubscriptionPlan: (data) => apiRequest('/company/subscriptions/assign', 'POST', data),
  revokeCompanySubscriptionPlan: (data) => apiRequest('/company/subscriptions/revoke', 'POST', data),
  bulkAssignCompanySubscriptionPlan: (data) => apiRequest('/company/subscriptions/bulk-assign', 'POST', data),
  bulkRevokeCompanySubscriptionPlan: (data) => apiRequest('/company/subscriptions/bulk-revoke', 'POST', data),
  getSubscriberCustomLimits: (role, id) =>
    apiRequest(`/company/subscribers/${encodeURIComponent(role)}/${encodeURIComponent(id)}/custom-limits`, 'GET'),
  updateSubscriberCustomLimits: (role, id, data) =>
    apiRequest(`/company/subscribers/${encodeURIComponent(role)}/${encodeURIComponent(id)}/custom-limits`, 'PUT', data),
  resetSubscriberCustomLimits: (role, id) =>
    apiRequest(`/company/subscribers/${encodeURIComponent(role)}/${encodeURIComponent(id)}/custom-limits`, 'DELETE'),
  getActiveFestivalGreetings: (audience = 'all') =>
    apiRequest(`/festival-greetings/active?audience=${encodeURIComponent(audience)}`, 'GET'),
  getCompanyFestivalGreetings: () => apiRequest('/company/festival-greetings', 'GET'),
  updateFestivalGreetingsSettings: (data) => apiRequest('/company/festival-greetings/settings', 'PUT', data),
  createFestivalGreeting: (data) => apiRequest('/company/festival-greetings', 'POST', data),
  updateFestivalGreeting: (id, data) => apiRequest(`/company/festival-greetings/${id}`, 'PUT', data),
  deleteFestivalGreeting: (id) => apiRequest(`/company/festival-greetings/${id}`, 'DELETE'),

  // Public Website: Astrologer Feedback About Astrojit Platform (Comments / Video / Audio + Astrologer Profile)
  getPublicAstrologerFeedback: () => apiRequest('/public/astrologer-feedback', 'GET'),
  getCompanyAstrologerFeedback: () => apiRequest('/company/astrologer-feedback', 'GET'),
  createAstrologerFeedback: (data) => apiRequest('/company/astrologer-feedback', 'POST', data),
  updateAstrologerFeedback: (id, data) => apiRequest(`/company/astrologer-feedback/${encodeURIComponent(id)}`, 'PUT', data),
  deleteAstrologerFeedback: (id) => apiRequest(`/company/astrologer-feedback/${encodeURIComponent(id)}`, 'DELETE'),
  uploadWebsiteFeedbackMedia: async (file, kind = 'video') => {
    const token = localStorage.getItem('astrojit_token');
    const res = await fetch(`${API_BASE}/company/website-media/upload`, {
      method: 'POST',
      headers: {
        'Content-Type': file.type || (kind === 'audio' ? 'audio/mpeg' : 'video/mp4'),
        'X-Filename': encodeURIComponent(file.name || (kind === 'audio' ? 'feedback.mp3' : 'feedback.mp4')),
        'X-Media-Kind': kind,
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: file,
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || 'Media upload failed');
    return data;
  },
};
