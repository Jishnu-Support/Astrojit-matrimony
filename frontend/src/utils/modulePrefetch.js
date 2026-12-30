/**
 * Smart Hover/Touch & Background Idle Module Prefetcher
 * Eliminates cold "Loading module..." flashes by warming lazy React chunks
 * 150-400ms ahead on pointer hover/touch and gently during post-login idle time.
 */

const prefetchedIds = new Set();

const MODULE_LOADERS = {
  panchangam: [() => import('../components/DailyPanchangam')],
  'rasi-palan': [() => import('../components/DailyRasiPalanView')],
  horoscope: [
    () => import('../components/HoroscopeHub'),
    () => import('../components/BirthDetailsIntakeCard'),
  ],
  matchmaking: [
    () => import('../components/KundliMatchmaking'),
    () => import('../components/BirthDetailsIntakeCard'),
  ],
  search: [() => import('../components/BirthDetailsIntakeCard')],
  muhurtham: [() => import('../components/PanchangamMuhurthamSheet')],
  prasannam: [() => import('../components/PrasannamView')],
  numerology: [() => import('../components/NumerologyView')],
  medical: [
    () => import('../components/MedicalAstrologyView'),
    () => import('../components/BirthDetailsIntakeCard'),
  ],
  career: [
    () => import('../components/CareerGuidanceView'),
    () => import('../components/BirthDetailsIntakeCard'),
  ],
  business: [
    () => import('../components/BusinessGuidanceView'),
    () => import('../components/BirthDetailsIntakeCard'),
  ],
  education: [
    () => import('../components/EducationGuidanceView'),
    () => import('../components/BirthDetailsIntakeCard'),
  ],
  'marriage-guidance': [
    () => import('../components/MarriageGuidanceView'),
    () => import('../components/BirthDetailsIntakeCard'),
  ],
  vastu: [() => import('../components/VastuShastramView')],
  manaiyadi: [() => import('../components/ManaiyadiShastramView')],
  library: [() => import('../components/AstrologyLibrary')],
  shop: [() => import('../components/PujaShopPanel')],
  marketplace: [() => import('../components/PujaShopPanel')],
  feedback: [() => import('../components/FeedbackDesk')],
  matrimony: [() => import('../pages/AstroJitMatrimonyPage')],
  subscriptions: [() => import('../components/SubscriptionPlansPanel')],
  coupons: [() => import('../components/CouponsReferralsPanel')],
  festival_greetings: [() => import('../components/FestivalGreetingsManagerPanel')],
  whatsapp_format: [() => import('../components/WhatsappFormatPanel')],
  ads: [() => import('../components/AdManagerPanel')],
  activity_logs: [() => import('../components/ActivityLogsPanel')],
};

export function prefetchModule(modId) {
  if (!modId || prefetchedIds.has(modId)) return;
  const loaders = MODULE_LOADERS[modId];
  if (!loaders || loaders.length === 0) return;
  prefetchedIds.add(modId);
  for (const load of loaders) {
    try {
      Promise.resolve(load()).catch(() => {
        // Allow retry later if a transient network glitch happened during prefetch
        prefetchedIds.delete(modId);
      });
    } catch {
      prefetchedIds.delete(modId);
    }
  }
}

let idlePrefetchStartedForRole = null;

function isConstrainedConnection() {
  try {
    const conn = navigator?.connection || navigator?.mozConnection || navigator?.webkitConnection;
    if (!conn) return false;
    if (conn.saveData) return true;
    const type = String(conn.effectiveType || '').toLowerCase();
    return type === '2g' || type === 'slow-2g';
  } catch {
    return false;
  }
}

/**
 * Quietly warms the most-used modules during browser idle time after login
 * so clicking any core module switches instantaneously without "Loading module...".
 */
export function startIdleModulePrefetch(role) {
  if (typeof window === 'undefined' || !role) return;
  if (idlePrefetchStartedForRole === role) return;
  if (isConstrainedConnection()) return;
  idlePrefetchStartedForRole = role;

  const queuesByRole = {
    astrologer: [
      'panchangam',
      'horoscope',
      'matchmaking',
      'numerology',
      'muhurtham',
      'rasi-palan',
      'prasannam',
      'medical',
      'vastu',
      'career',
      'business',
      'education',
      'marriage-guidance',
      'manaiyadi',
    ],
    client: [
      'panchangam',
      'horoscope',
      'matchmaking',
      'numerology',
      'rasi-palan',
      'muhurtham',
      'medical',
      'vastu',
    ],
    company: [
      'panchangam',
      'horoscope',
      'matchmaking',
      'numerology',
      'muhurtham',
      'prasannam',
      'medical',
      'vastu',
      'subscriptions',
    ],
    vendor: ['feedback'],
  };

  const queue = [...(queuesByRole[role] || [])];
  if (queue.length === 0) return;

  const scheduleNext = (delayMs) => {
    setTimeout(() => {
      if (queue.length === 0) return;
      if (document.visibilityState === 'hidden') {
        scheduleNext(1500);
        return;
      }
      const runOne = () => {
        const nextId = queue.shift();
        if (nextId) prefetchModule(nextId);
        if (queue.length > 0) scheduleNext(220);
      };
      if (typeof window.requestIdleCallback === 'function') {
        window.requestIdleCallback(runOne, { timeout: 1500 });
      } else {
        runOne();
      }
    }, delayMs);
  };

  // Start after the active initial tab has settled (~900ms)
  scheduleNext(900);
}
