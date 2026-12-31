import React, { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Sliders, X, Save, RotateCcw, AlertTriangle, ShieldCheck, Loader2,
} from 'lucide-react';
import { API } from '../api';
import { useLang } from '../i18n';
import { PLATFORM_MODULES } from '../data/platformModules';
import { formatDobDDMMYYYY } from '../utils/dateUtils';

const MODULE_OPTIONS = PLATFORM_MODULES;
const ALL_SUBFEATURE_IDS = MODULE_OPTIONS.flatMap((m) => m.subs.map((s) => s.id));

const FEATURE_LIMIT_FIELDS = [
  { key: 'medical', en: 'Medical Astrology', ta: 'மருத்துவ ஜோதிடம்' },
  { key: 'career', en: 'Career Guidance (D10)', ta: 'தொழில் வழிகாட்டுதல் (D10)' },
  { key: 'business', en: 'Business Guidance', ta: 'வியாபார வழிகாட்டுதல்' },
  { key: 'finance', en: 'Finance & Investment Guidance', ta: 'நிதி & முதலீட்டு வழிகாட்டுதல்' },
  { key: 'education', en: 'Education Guidance (D24)', ta: 'கல்வி வழிகாட்டுதல் (D24)' },
  { key: 'marriageGuidance', en: 'Marriage Guidance (D9)', ta: 'திருமண வழிகாட்டுதல் (D9)' },
  { key: 'numerology', en: 'Numerology & Baby Naming', ta: 'எண் கணிதம் & குழந்தை பெயர்' },
  { key: 'manaiyadi', en: 'Mana Adi Shastram', ta: 'மனையடி சாஸ்திரம்' },
  { key: 'prasannam', en: 'Prasannam (Jamakol)', ta: 'பிரசன்னம் (ஜாமக்கோள்)' },
];

const HOROSCOPE_FEATURE_LIMIT_FIELDS = [
  { key: 'screen', en: 'Horoscope Screen View', ta: 'ஜாதக திரைப் பார்வை' },
  { key: 'onePagePrint', en: '1-Page Patrika View', ta: '1-பக்க ஜாதக அச்சு பார்வை' },
  { key: 'bookletPrint', en: 'Multi-Page Booklet View', ta: 'பல-பக்க புத்தக பார்வை' },
  { key: 'divisionalCharts', en: 'Divisional Charts (D1–D60)', ta: 'வர்க்கச் சக்கரங்கள் (D1–D60)' },
  { key: 'planets', en: 'Planetary Positions', ta: 'கிரக நிலை அட்டவணை' },
  { key: 'dasha', en: 'Vimshottari Dasha & Bhukti', ta: 'விம்சோத்தரி தசா-புக்தி' },
  { key: 'sripati', en: 'Sripati Bhava Sphutam', ta: 'ஸ்ரீபதி பாவ ஸ்புடம்' },
  { key: 'shadbala', en: 'Shadbala & Bhava Bala', ta: 'ஷட்பலம் & பாவக பலம்' },
  { key: 'shodashavarga', en: 'Dasavarga / Shodashavarga', ta: 'தசவர்க்கம் / ஷோடசவர்க்கம்' },
  { key: 'ashtakavarga', en: 'Ashtakavarga (337 Bindus)', ta: 'அஷ்டகவர்க்கம் (337 பரல்கள்)' },
  { key: 'gocharam', en: 'Gocharam (Transit)', ta: 'கோச்சாரப் பலன்கள்' },
  { key: 'hora', en: 'Planetary Hora (Orai)', ta: 'ஹோரை கணிதம்' },
  { key: 'upagrahas', en: 'Upagrahas & Special Lagnas', ta: 'உபகிரகங்கள் & சிறப்பு லக்னங்கள்' },
  { key: 'friendships', en: 'Friendships, Avasthas & Aspects', ta: 'கிரக நட்பு, அவஸ்தை & பார்வைகள்' },
  { key: 'panchaPakshi', en: 'Pancha Pakshi (Siddha)', ta: 'பஞ்ச பட்சி விபரம்' },
  { key: 'astroNumerology', en: 'Horoscope Numerology (Sec 18)', ta: 'ஜாதக எண் கணிதம் (பிரிவு 18)' },
  { key: 'yogas', en: 'Jathaga Yogas (16 Yogas)', ta: 'ஜாதக யோகங்கள்' },
  { key: 'varshaPalan', en: 'Varsha Palan (Tajika Annual)', ta: 'வருஷ பலன் (தாஜிகம்)' },
  { key: 'pariharam', en: 'Pariharam & Temples', ta: 'பரிகாரம் & ஆலய வழிபாடு' },
];

const PRINT_LIMIT_FIELDS = [
  { key: 'horoscopeOnePage', en: 'Horoscope 1-Page Print', ta: '1-பக்க ஜாதக அச்சு' },
  { key: 'horoscopeMultiPage', en: 'Horoscope Multi-Page Booklet', ta: 'பல-பக்க ஜாதகப் புத்தகம்' },
  { key: 'matchmaking', en: 'Marriage Matchmaking Print', ta: 'திருமணப் பொருத்த அச்சு' },
  { key: 'panchangam', en: 'Daily Panchangam Print', ta: 'தினசரி பஞ்சாங்க அச்சு' },
  { key: 'muhurtham', en: 'Muhurtham Sheet Print', ta: 'முகூர்த்த அட்டவணை அச்சு' },
  { key: 'medical', en: 'Medical Astrology Print', ta: 'மருத்துவ ஜோதிட அச்சு' },
  { key: 'career', en: 'Career Guidance Print', ta: 'தொழில் வழிகாட்டுதல் அச்சு' },
  { key: 'business', en: 'Business Guidance Print', ta: 'வியாபார வழிகாட்டுதல் அச்சு' },
  { key: 'finance', en: 'Finance & Investment Print', ta: 'நிதி & முதலீட்டு அச்சு' },
  { key: 'education', en: 'Education Guidance Print', ta: 'கல்வி வழிகாட்டுதல் அச்சு' },
  { key: 'marriageGuidance', en: 'Marriage Guidance Print', ta: 'திருமண வழிகாட்டுதல் அச்சு' },
  { key: 'marriageBiodata', en: 'Marriage Biodata Print', ta: 'திருமண பயோடேட்டா அச்சு' },
  { key: 'vastu', en: 'Vastu Shastram Print', ta: 'வாஸ்து சாஸ்திர அச்சு' },
  { key: 'manaiyadi', en: 'Mana Adi Shastram Print', ta: 'மனையடி சாஸ்திர அச்சு' },
  { key: 'numerology', en: 'Numerology & Baby Naming Print', ta: 'எண் கணிதம் & குழந்தை பெயர் அச்சு' },
  { key: 'prasannam', en: 'Prasannam / Jamakol Print', ta: 'பிரசன்ன அச்சு' },
  { key: 'registrationSlip', en: 'Client Registration Slip', ta: 'வாடிக்கையாளர் பதிவு சீட்டு' },
];

const DEFAULT_FEATURE_LIMITS = FEATURE_LIMIT_FIELDS.reduce((acc, f) => {
  acc[f.key] = 0;
  return acc;
}, {});

const DEFAULT_HOROSCOPE_FEATURE_LIMITS = HOROSCOPE_FEATURE_LIMIT_FIELDS.reduce((acc, f) => {
  acc[f.key] = 0;
  return acc;
}, {});

const DEFAULT_PRINT_LIMITS = PRINT_LIMIT_FIELDS.reduce((acc, f) => {
  acc[f.key] = 0;
  return acc;
}, {});

function toInt(val) {
  const n = parseInt(val, 10);
  return Number.isFinite(n) && n >= 0 ? n : 0;
}

function buildEditableFromEntitlements(ent, quotaMode = 'whole_pack', note = '') {
  const src = ent || {};
  return {
    quotaPeriodMode: quotaMode === 'per_month' ? 'per_month' : 'whole_pack',
    note: note || '',
    entitlements: {
      allowedModules: Array.isArray(src.allowedModules) ? [...src.allowedModules] : [],
      allowedSubFeatures: Array.isArray(src.allowedSubFeatures) ? [...src.allowedSubFeatures] : [],
      maxHoroscopesPerMonth: toInt(src.maxHoroscopesPerMonth),
      maxMatchesPerMonth: toInt(src.maxMatchesPerMonth),
      maxPrintsPerMonth: toInt(src.maxPrintsPerMonth),
      maxProductListings: toInt(src.maxProductListings),
      featureLimits: { ...DEFAULT_FEATURE_LIMITS, ...(src.featureLimits || {}) },
      horoscopeFeatureLimits: { ...DEFAULT_HOROSCOPE_FEATURE_LIMITS, ...(src.horoscopeFeatureLimits || {}) },
      printLimits: { ...DEFAULT_PRINT_LIMITS, ...(src.printLimits || {}) },
      allowPdfExport: src.allowPdfExport !== false,
      allowAiInsights: src.allowAiInsights !== false,
      prioritySupport: Boolean(src.prioritySupport),
    },
  };
}

/**
 * Diff the edited effective entitlements against the base subscription plan
 * so ONLY the fields changed for this individual Astrologer / Client are stored as overrides.
 */
function computeOverrideDiffPayload(form, baseEnt, baseQuotaMode) {
  if (!baseEnt || !form?.entitlements) return { payload: {}, diffCount: 0 };

  const cur = form.entitlements;
  const payload = {
    featureLimits: {},
    horoscopeFeatureLimits: {},
    printLimits: {},
    unlockModules: [],
    lockModules: [],
    unlockSubFeatures: [],
    lockSubFeatures: [],
    note: String(form.note || '').trim(),
  };

  let diffCount = 0;

  // 1. Core numeric caps
  for (const key of ['maxHoroscopesPerMonth', 'maxMatchesPerMonth', 'maxPrintsPerMonth', 'maxProductListings']) {
    const curVal = toInt(cur[key]);
    const baseVal = toInt(baseEnt[key]);
    if (curVal !== baseVal) {
      payload[key] = curVal;
      diffCount += 1;
    }
  }

  // 2. Module-level feature limits (9)
  for (const ff of FEATURE_LIMIT_FIELDS) {
    const curVal = toInt(cur.featureLimits?.[ff.key]);
    const baseVal = toInt(baseEnt.featureLimits?.[ff.key]);
    if (curVal !== baseVal) {
      payload.featureLimits[ff.key] = curVal;
      diffCount += 1;
    }
  }

  // 3. Individual Horoscope feature limits (19)
  for (const hf of HOROSCOPE_FEATURE_LIMIT_FIELDS) {
    const curVal = toInt(cur.horoscopeFeatureLimits?.[hf.key]);
    const baseVal = toInt(baseEnt.horoscopeFeatureLimits?.[hf.key]);
    if (curVal !== baseVal) {
      payload.horoscopeFeatureLimits[hf.key] = curVal;
      diffCount += 1;
    }
  }

  // 4. Separate Print limits (17)
  for (const pf of PRINT_LIMIT_FIELDS) {
    const curVal = toInt(cur.printLimits?.[pf.key]);
    const baseVal = toInt(baseEnt.printLimits?.[pf.key]);
    if (curVal !== baseVal) {
      payload.printLimits[pf.key] = curVal;
      diffCount += 1;
    }
  }

  // 5. Allowed Modules & Individual Sub-Features diff
  const baseModSet = new Set(baseEnt.allowedModules || []);
  const curModSet = new Set(cur.allowedModules || []);

  for (const m of MODULE_OPTIONS) {
    const inBase = baseModSet.has(m.id);
    const inCur = curModSet.has(m.id);
    if (!inBase && inCur) {
      payload.unlockModules.push(m.id);
      diffCount += 1;
    } else if (inBase && !inCur) {
      payload.lockModules.push(m.id);
      diffCount += 1;
    }
  }

  // Simulate post-module-override sub-feature set, then diff individual sub-features cleanly
  const simulatedSubSet = new Set(baseEnt.allowedSubFeatures || []);
  for (const modId of payload.unlockModules) {
    const modObj = MODULE_OPTIONS.find((m) => m.id === modId);
    if (modObj) modObj.subs.forEach((s) => simulatedSubSet.add(s.id));
  }
  for (const modId of payload.lockModules) {
    for (const sf of Array.from(simulatedSubSet)) {
      if (sf.startsWith(`${modId}.`)) simulatedSubSet.delete(sf);
    }
  }

  const curSubSet = new Set(
    (cur.allowedSubFeatures || []).filter((sf) => curModSet.has(sf.split('.')[0]))
  );
  for (const sf of ALL_SUBFEATURE_IDS) {
    const parentMod = sf.split('.')[0];
    if (!curModSet.has(parentMod)) continue; // whole module already locked
    const inSim = simulatedSubSet.has(sf);
    const inCur = curSubSet.has(sf);
    if (!inSim && inCur) {
      payload.unlockSubFeatures.push(sf);
      diffCount += 1;
    } else if (inSim && !inCur) {
      payload.lockSubFeatures.push(sf);
      diffCount += 1;
    }
  }

  // 6. Permissions & Quota Period Mode
  if (Boolean(cur.allowPdfExport) !== Boolean(baseEnt.allowPdfExport !== false)) {
    payload.allowPdfExport = Boolean(cur.allowPdfExport);
    diffCount += 1;
  }
  if (Boolean(cur.allowAiInsights) !== Boolean(baseEnt.allowAiInsights !== false)) {
    payload.allowAiInsights = Boolean(cur.allowAiInsights);
    diffCount += 1;
  }
  if (Boolean(cur.prioritySupport) !== Boolean(baseEnt.prioritySupport)) {
    payload.prioritySupport = Boolean(cur.prioritySupport);
    diffCount += 1;
  }

  const normBaseMode = baseQuotaMode === 'per_month' ? 'per_month' : 'whole_pack';
  const normCurMode = form.quotaPeriodMode === 'per_month' ? 'per_month' : 'whole_pack';
  if (normCurMode !== normBaseMode) {
    payload.quotaPeriodMode = normCurMode;
    diffCount += 1;
  }

  return { payload, diffCount };
}

export default function SubscriberCustomLimitsModal({
  target, // { user, role: 'astrologer' | 'client' }
  onClose,
  onSaved,
  onOpenAssignPlan,
}) {
  const { lang } = useLang();
  const isTa = lang === 'ta';
  const tr = (en, ta) => (isTa ? ta : en);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [resetting, setResetting] = useState(false);
  const [error, setError] = useState('');
  const [data, setData] = useState(null);
  const [form, setForm] = useState(() => buildEditableFromEntitlements(null));

  const userId = target?.user?.id;
  const userRole = target?.role === 'client' ? 'client' : 'astrologer';

  useEffect(() => {
    let alive = true;
    async function load() {
      if (!userId) return;
      setLoading(true);
      setError('');
      try {
        const res = await API.getSubscriberCustomLimits(userRole, userId);
        if (!alive) return;
        setData(res);
        const effMode = res?.customOverrides?.quotaPeriodMode || res?.quotaPeriod?.mode || res?.basePlanQuotaPeriodMode || 'whole_pack';
        setForm(buildEditableFromEntitlements(res?.effectiveEntitlements || res?.baseEntitlements, effMode, res?.customOverrides?.note || ''));
      } catch (err) {
        if (!alive) return;
        setError(err.message || (isTa ? 'தனிப்பயன் வரம்புகளை ஏற்ற முடியவில்லை.' : 'Failed to load individual pack settings.'));
      } finally {
        if (alive) setLoading(false);
      }
    }
    load();
    return () => { alive = false; };
  }, [userId, userRole, isTa]);

  const baseEnt = data?.baseEntitlements || null;
  const activePlan = data?.activePlan || null;
  const usage = data?.usage || {};
  const baseQuotaMode = data?.basePlanQuotaPeriodMode || 'whole_pack';

  const { payload: diffPayload, diffCount } = useMemo(
    () => computeOverrideDiffPayload(form, baseEnt, baseQuotaMode),
    [form, baseEnt, baseQuotaMode]
  );

  const isPerMonthForm = form.quotaPeriodMode === 'per_month';

  const handleSave = async () => {
    setSaving(true);
    setError('');
    try {
      const res = await API.updateSubscriberCustomLimits(userRole, userId, diffPayload);
      setData(res);
      const effMode = res?.customOverrides?.quotaPeriodMode || res?.quotaPeriod?.mode || res?.basePlanQuotaPeriodMode || 'whole_pack';
      setForm(buildEditableFromEntitlements(res?.effectiveEntitlements || res?.baseEntitlements, effMode, res?.customOverrides?.note || ''));
      if (onSaved) onSaved(res, userRole, userId);
      onClose();
    } catch (err) {
      setError(err.message || tr('Failed to save individual plan overrides.', 'தனிப்பயன் திட்ட மாற்றங்களை சேமிக்க முடியவில்லை.'));
    } finally {
      setSaving(false);
    }
  };

  const handleResetAll = async () => {
    const ok = window.confirm(
      tr(
        `Reset ALL custom limits & features for "${data?.account?.name || target?.user?.name || ''}" back to "${activePlan?.name || 'Base Plan'}" defaults?`,
        `"${data?.account?.name || target?.user?.name || ''}" கணக்கின் அனைத்து தனிப்பயன் மாற்றங்களையும் நீக்கி "${activePlan?.name || 'அடிப்படை திட்டம்'}" இயல்பிற்கு மீட்டமைக்கவா?`
      )
    );
    if (!ok) return;
    setResetting(true);
    setError('');
    try {
      const res = await API.resetSubscriberCustomLimits(userRole, userId);
      setData(res);
      setForm(buildEditableFromEntitlements(res?.baseEntitlements, res?.basePlanQuotaPeriodMode || 'whole_pack', ''));
      if (onSaved) onSaved(res, userRole, userId);
    } catch (err) {
      setError(err.message || tr('Failed to reset to plan defaults.', 'திட்ட இயல்பிற்கு மீட்டமைக்க முடியவில்லை.'));
    } finally {
      setResetting(false);
    }
  };

  if (!target) return null;

  const isFieldChanged = (curVal, baseVal) => toInt(curVal) !== toInt(baseVal);

  const modalContent = (
    <div
      className="fixed inset-0 z-[80] flex items-center justify-center bg-black/60 backdrop-blur-xs p-2 sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-6xl max-h-[93vh] flex flex-col rounded-2xl bg-[#FFFDF8] dark:bg-[#1E1815] border border-amber-300/80 dark:border-stone-800 shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="bg-gradient-to-r from-[#7A1A22] via-amber-950 to-indigo-950 text-white px-5 py-3.5 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-white/10 border border-white/15 flex items-center justify-center shrink-0">
              <Sliders className="w-4 h-4 text-amber-300" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="text-sm sm:text-base font-black truncate">
                  {tr('Edit Individual Subscription Plan Limits & Features', 'தனிப்பட்ட சந்தா திட்ட வரம்புகள் & அம்சங்கள் திருத்து')}
                </h3>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-black uppercase bg-white/15 text-amber-200">
                  {userRole === 'astrologer' ? tr('Astrologer', 'ஜோதிடர்') : tr('Client', 'வாடிக்கையாளர்')}
                </span>
                {diffCount > 0 && (
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-indigo-500 text-white">
                    {diffCount} {tr('Custom Change(s)', 'தனிப்பயன் மாற்றம்')}
                  </span>
                )}
              </div>
              <div className="text-[11px] text-amber-100/90 truncate mt-0.5">
                <strong>{data?.account?.name || target?.user?.name || '—'}</strong>
                {(data?.account?.mobile || target?.user?.mobile) ? ` • ${data?.account?.mobile || target?.user?.mobile}` : ''}
                {activePlan ? ` • 👑 ${activePlan.name}` : ''}
                {data?.account?.subscriptionExpiresAt ? ` • ${tr('Exp', 'முடிவு')}: ${formatDobDDMMYYYY(data.account.subscriptionExpiresAt)}` : ''}
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Body — Identical Plan Activity & Entitlement Controls Layout as Subscription Plans */}
        <div className="flex-1 overflow-y-auto p-3.5 sm:p-5 space-y-3.5">
          {loading ? (
            <div className="py-16 flex flex-col items-center justify-center gap-2 text-slate-500 dark:text-stone-400">
              <Loader2 className="w-6 h-6 animate-spin text-[#7A1A22] dark:text-amber-400" />
              <span className="text-xs font-bold">
                {tr('Loading active subscription pack & live usage...', 'சந்தா திட்டம் & பயன்பாட்டு விவரம் ஏற்றப்படுகிறது...')}
              </span>
            </div>
          ) : !activePlan ? (
            <div className="p-6 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-300 dark:border-amber-800 space-y-3 text-center">
              <AlertTriangle className="w-8 h-8 text-amber-600 mx-auto" />
              <div className="text-sm font-black text-amber-950 dark:text-amber-200">
                {data?.expired
                  ? tr('This account’s subscription plan has expired.', 'இந்த கணக்கின் சந்தா திட்டம் காலாவதியாகிவிட்டது.')
                  : tr('No active subscription plan assigned yet.', 'இந்த கணக்கிற்கு இன்னும் சந்தா திட்டம் செயல்படுத்தப்படவில்லை.')}
              </div>
              <p className="text-xs text-slate-600 dark:text-stone-300 max-w-md mx-auto">
                {tr(
                  'Activate a base subscription plan first — then you can edit all modules, sub-features, and limits exclusively for this individual account.',
                  'முதலில் ஒரு அடிப்படை சந்தா திட்டத்தைச் செயல்படுத்தவும் — அதன் பிறகு இந்த கணக்கிற்கு மட்டும் அனைத்து அம்சங்களையும் வரம்புகளையும் திருத்தலாம்.'
                )}
              </p>
              {onOpenAssignPlan && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenAssignPlan(target);
                  }}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black cursor-pointer"
                >
                  <span>👑 {tr('Activate Plan Now →', 'இப்போது திட்டம் இயக்கு →')}</span>
                </button>
              )}
            </div>
          ) : (
            <>
              {/* Scope & Auto-Clear Info Strip */}
              <div className="p-2.5 rounded-xl bg-indigo-50/80 dark:bg-indigo-950/30 border border-indigo-200/90 dark:border-indigo-800/60 flex flex-wrap items-center justify-between gap-2 text-[11px] text-indigo-950 dark:text-indigo-200">
                <div className="flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4 text-indigo-600 dark:text-indigo-400 shrink-0" />
                  <span>
                    {tr(
                      `Changes here apply ONLY to "${data?.account?.name || target?.user?.name}" — the shared "${activePlan.name}" pack stays unchanged for all other users. Custom overrides auto-clear if a new plan is assigned later.`,
                      `இங்கு செய்யும் மாற்றங்கள் "${data?.account?.name || target?.user?.name}" கணக்கிற்கு மட்டுமே பொருந்தும் — "${activePlan.name}" திட்டம் மற்றவர்களுக்கு மாறாது. புதிய திட்டம் ஒதுக்கும்போது தானாகவே நீங்கும்.`
                    )}
                  </span>
                </div>
                {data?.quotaPeriod && (
                  <span className="px-2 py-0.5 rounded-full bg-white dark:bg-stone-900 border border-indigo-200 dark:border-indigo-800 text-[10px] font-black text-indigo-800 dark:text-indigo-300 whitespace-nowrap">
                    {tr('Current Period:', 'நடப்பு காலம்:')} {isTa ? data.quotaPeriod.labelTa : data.quotaPeriod.labelEn}
                  </span>
                )}
              </div>

              {error && (
                <div className="p-2.5 rounded-xl bg-rose-50 dark:bg-rose-950/35 border border-rose-300 dark:border-rose-800 text-xs font-bold text-rose-700 dark:text-rose-300">
                  {error}
                </div>
              )}

              {/* Exact Subscription Plans "Plan Activity & Entitlement Controls (Modules, Quotas & Permissions)" Box */}
              <div className="p-3.5 rounded-xl bg-white/95 dark:bg-stone-900/60 border border-amber-200 dark:border-stone-700 space-y-3.5 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="font-black text-[#7A1A22] dark:text-amber-300">
                    {tr(
                      'Plan Activity & Entitlement Controls (Modules, Quotas & Permissions)',
                      'திட்ட செயல்பாடு & வரம்பு கட்டுப்பாடுகள் (பகுதிகள், வரம்புகள் & அனுமதிகள்)'
                    )}
                  </div>
                  <div className="text-[10.5px] font-bold text-stone-500 dark:text-stone-400">
                    {tr('Base Plan:', 'அடிப்படை திட்டம்:')} <span className="text-emerald-700 dark:text-emerald-400 font-black">{activePlan.name}</span>
                  </div>
                </div>

                {/* 1. Allowed Platform Features (Modules + Individual Sub-Feature Checkboxes) */}
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                    <span className="text-[11px] font-bold text-stone-600 dark:text-stone-400">
                      {tr(
                        'Allowed Platform Features (Select features included for this individual user)',
                        'அனுமதிக்கப்பட்ட தள அம்சங்கள் (இந்தப் பயனருக்கு மட்டும் சேர்க்க/நீக்க வேண்டியதைத் தேர்ந்தெடுக்கவும்)'
                      )}
                    </span>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          setForm({
                            ...form,
                            entitlements: {
                              ...form.entitlements,
                              allowedModules: MODULE_OPTIONS.map((m) => m.id),
                              allowedSubFeatures: ALL_SUBFEATURE_IDS,
                            },
                          })
                        }
                        className="text-[10px] font-bold px-2 py-0.5 rounded bg-amber-100 dark:bg-amber-900/40 text-amber-800 dark:text-amber-300 hover:bg-amber-200 cursor-pointer"
                      >
                        {tr('Select All', 'அனைத்தையும் தேர்ந்தெடு')}
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setForm({
                            ...form,
                            entitlements: {
                              ...form.entitlements,
                              allowedModules: ['panchangam'],
                              allowedSubFeatures: ['panchangam.sankalpam', 'panchangam.gocharam', 'panchangam.hora', 'panchangam.moon'],
                            },
                          })
                        }
                        className="text-[10px] font-bold px-2 py-0.5 rounded bg-stone-200 dark:bg-stone-800 text-stone-700 dark:text-stone-300 hover:bg-stone-300 cursor-pointer"
                      >
                        {tr('Clear', 'நீக்கு')}
                      </button>
                      {diffCount > 0 && (
                        <button
                          type="button"
                          onClick={() => setForm(buildEditableFromEntitlements(baseEnt, baseQuotaMode, ''))}
                          className="text-[10px] font-bold px-2 py-0.5 rounded bg-indigo-100 dark:bg-indigo-900/50 text-indigo-800 dark:text-indigo-200 hover:bg-indigo-200 cursor-pointer"
                        >
                          {tr('Match Base Plan', 'அடிப்படை திட்டம் போல் ஆக்கு')}
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                    {MODULE_OPTIONS.map((m) => {
                      const modChecked = (form.entitlements?.allowedModules || []).includes(m.id);
                      const baseModChecked = (baseEnt?.allowedModules || []).includes(m.id);
                      const currentSubs = form.entitlements?.allowedSubFeatures || [];
                      const baseSubs = baseEnt?.allowedSubFeatures || [];
                      const modSubIds = m.subs.map((s) => s.id);
                      const modDiffers =
                        modChecked !== baseModChecked ||
                        (modChecked &&
                          modSubIds.some(
                            (sf) => currentSubs.includes(sf) !== (baseModChecked && baseSubs.includes(sf))
                          ));

                      return (
                        <div
                          key={m.id}
                          className={`rounded-xl border p-2.5 space-y-2 transition-colors ${
                            modDiffers
                              ? 'bg-indigo-50/60 dark:bg-indigo-950/25 border-indigo-400 dark:border-indigo-600'
                              : modChecked
                              ? 'bg-amber-50/70 dark:bg-amber-950/25 border-amber-300 dark:border-amber-700/60'
                              : 'bg-stone-50/70 dark:bg-stone-900/40 border-stone-200 dark:border-stone-800 opacity-80'
                          }`}
                        >
                          <label className="flex items-center justify-between gap-2 cursor-pointer">
                            <span className="inline-flex items-center gap-2 text-xs font-extrabold text-[#7A1A22] dark:text-amber-200">
                              <input
                                type="checkbox"
                                checked={modChecked}
                                onChange={(e) => {
                                  const prevMods = form.entitlements?.allowedModules || [];
                                  const nextMods = e.target.checked
                                    ? [...new Set([...prevMods, m.id])]
                                    : prevMods.filter((id) => id !== m.id);
                                  const nextSubs = e.target.checked
                                    ? [...new Set([...currentSubs, ...modSubIds])]
                                    : currentSubs.filter((sf) => !modSubIds.includes(sf));
                                  setForm({
                                    ...form,
                                    entitlements: {
                                      ...form.entitlements,
                                      allowedModules: nextMods,
                                      allowedSubFeatures: nextSubs,
                                    },
                                  });
                                }}
                              />
                              <span>{isTa ? m.ta : m.en}</span>
                              {modDiffers && (
                                <span className="px-1.5 py-0.5 rounded bg-indigo-600 text-white text-[9px] font-black uppercase">
                                  {tr('Custom', 'தனி')}
                                </span>
                              )}
                            </span>
                            <span className="text-[10px] font-bold text-stone-500 dark:text-stone-400">
                              {modChecked ? modSubIds.filter((sf) => currentSubs.includes(sf)).length : 0}/{modSubIds.length}
                            </span>
                          </label>

                          <div className="flex flex-wrap gap-1.5 pl-5">
                            {m.subs.map((sf) => {
                              const subChecked = modChecked && currentSubs.includes(sf.id);
                              return (
                                <label
                                  key={sf.id}
                                  className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md border text-[10.5px] font-semibold cursor-pointer ${
                                    subChecked
                                      ? 'bg-white dark:bg-[#1E1815] border-amber-400/80 text-slate-800 dark:text-stone-200'
                                      : 'bg-stone-100/80 dark:bg-stone-800/60 border-stone-200 dark:border-stone-700 text-stone-500'
                                  }`}
                                >
                                  <input
                                    type="checkbox"
                                    checked={subChecked}
                                    onChange={(e) => {
                                      const nextSubs = e.target.checked
                                        ? [...new Set([...currentSubs, sf.id])]
                                        : currentSubs.filter((id) => id !== sf.id);
                                      const prevMods = form.entitlements?.allowedModules || [];
                                      const nextMods = e.target.checked
                                        ? [...new Set([...prevMods, m.id])]
                                        : prevMods;
                                      setForm({
                                        ...form,
                                        entitlements: {
                                          ...form.entitlements,
                                          allowedModules: nextMods,
                                          allowedSubFeatures: nextSubs,
                                        },
                                      });
                                    }}
                                  />
                                  <span>{isTa ? sf.ta : sf.en}</span>
                                </label>
                              );
                            })}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* 2. Quota Limit Basis Selector (Whole Pack vs Per Month) */}
                <div className="p-3 rounded-xl bg-sky-50/70 dark:bg-sky-950/25 border border-sky-200 dark:border-sky-800/60 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-[11px] font-extrabold uppercase tracking-wider text-sky-950 dark:text-sky-200">
                      {tr(
                        'Limit Reset Basis for This Account — Whole Pack or Per Month?',
                        'இந்த கணக்கிற்கான வரம்பு முறை — முழு தொகுப்பா அல்லது மாதம் தோறுமா?'
                      )}
                    </span>
                    <span className="text-[10px] font-semibold text-sky-700 dark:text-sky-300">
                      {tr('Base Plan Default:', 'அடிப்படை திட்டம்:')}{' '}
                      <strong>{baseQuotaMode === 'per_month' ? tr('Per Month', 'மாதாந்திரம்') : tr('Whole Pack', 'முழு தொகுப்பு')}</strong>
                    </span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setForm({ ...form, quotaPeriodMode: 'whole_pack' })}
                      className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                        !isPerMonthForm
                          ? 'bg-[#7A1A22] text-amber-50 border-[#7A1A22] shadow-xs'
                          : 'bg-white dark:bg-stone-900 text-stone-700 dark:text-stone-300 border-sky-200 dark:border-stone-700 hover:border-sky-400'
                      }`}
                    >
                      <div className="font-black text-xs">
                        {!isPerMonthForm ? '● ' : '○ '}
                        {tr('Whole Pack (Combined Pool)', 'முழு தொகுப்பு (மொத்த வரம்பு)')}
                      </div>
                      <div className={`text-[10px] mt-0.5 ${!isPerMonthForm ? 'text-amber-100/90' : 'text-stone-500 dark:text-stone-400'}`}>
                        {tr(
                          'All limits below apply as one shared total across the entire active pack duration.',
                          'கீழே உள்ள வரம்புகள் முழு தொகுப்பு காலத்திற்கும் ஒரே மொத்த வரம்பாக செயல்படும்.'
                        )}
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={() => setForm({ ...form, quotaPeriodMode: 'per_month' })}
                      className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                        isPerMonthForm
                          ? 'bg-[#7A1A22] text-amber-50 border-[#7A1A22] shadow-xs'
                          : 'bg-white dark:bg-stone-900 text-stone-700 dark:text-stone-300 border-sky-200 dark:border-stone-700 hover:border-sky-400'
                      }`}
                    >
                      <div className="font-black text-xs">
                        {isPerMonthForm ? '● ' : '○ '}
                        {tr('Per Month (Rolling Pack Month — IST)', 'மாதம் தோறும் (தொகுப்பு மாத சுழற்சி — IST)')}
                      </div>
                      <div className={`text-[10px] mt-0.5 ${isPerMonthForm ? 'text-amber-100/90' : 'text-stone-500 dark:text-stone-400'}`}>
                        {tr(
                          'Limits refresh each rolling month anchored to activation date (12:00 AM IST).',
                          'செயல்படுத்திய தேதியிலிருந்து ஒவ்வொரு தொகுப்பு மாதத்திற்கும் (12:00 AM IST) வரம்பு புதுப்பிக்கப்படும்.'
                        )}
                      </div>
                    </button>
                  </div>
                </div>

                {/* 3. Core Quotas Row (4-Column Grid matching Subscription Plans) */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                  <div>
                    <div className="flex items-center justify-between gap-1 mb-1">
                      <label className="text-[11px] font-bold text-stone-600 dark:text-stone-400 truncate">
                        {isPerMonthForm
                          ? tr('Max Horoscopes / Month (0 = Unlimited)', 'மாத ஜாதக வரம்பு (0 = வரம்பற்றது)')
                          : tr('Max Horoscopes / Pack (0 = Unlimited)', 'தொகுப்பு ஜாதக வரம்பு (0 = வரம்பற்றது)')}
                      </label>
                      {Number(usage.horoscopes || 0) > 0 && (
                        <span className="text-[9.5px] font-mono font-bold text-amber-700 dark:text-amber-300 shrink-0">
                          Used: {usage.horoscopes}
                        </span>
                      )}
                    </div>
                    <input
                      type="number"
                      min="0"
                      value={form.entitlements?.maxHoroscopesPerMonth ?? 0}
                      onChange={(e) =>
                        setForm({
                          ...form,
                          entitlements: { ...form.entitlements, maxHoroscopesPerMonth: e.target.value },
                        })
                      }
                      className={`w-full px-3 py-1.5 rounded-lg border font-mono ${
                        isFieldChanged(form.entitlements?.maxHoroscopesPerMonth, baseEnt?.maxHoroscopesPerMonth)
                          ? 'border-indigo-500 ring-1 ring-indigo-300 bg-indigo-50/40 dark:bg-indigo-950/30 font-black text-indigo-900 dark:text-indigo-200'
                          : 'border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900'
                      }`}
                    />
                  </div>
                  <div>
                    <div className="flex items-center justify-between gap-1 mb-1">
                      <label className="text-[11px] font-bold text-stone-600 dark:text-stone-400 truncate">
                        {isPerMonthForm
                          ? tr('Max Matchmaking / Month (0 = Unlimited)', 'மாத பொருத்த வரம்பு (0 = வரம்பற்றது)')
                          : tr('Max Matchmaking / Pack (0 = Unlimited)', 'தொகுப்பு பொருத்த வரம்பு (0 = வரம்பற்றது)')}
                      </label>
                      {Number(usage.matches || 0) > 0 && (
                        <span className="text-[9.5px] font-mono font-bold text-amber-700 dark:text-amber-300 shrink-0">
                          Used: {usage.matches}
                        </span>
                      )}
                    </div>
                    <input
                      type="number"
                      min="0"
                      value={form.entitlements?.maxMatchesPerMonth ?? 0}
                      onChange={(e) =>
                        setForm({
                          ...form,
                          entitlements: { ...form.entitlements, maxMatchesPerMonth: e.target.value },
                        })
                      }
                      className={`w-full px-3 py-1.5 rounded-lg border font-mono ${
                        isFieldChanged(form.entitlements?.maxMatchesPerMonth, baseEnt?.maxMatchesPerMonth)
                          ? 'border-indigo-500 ring-1 ring-indigo-300 bg-indigo-50/40 dark:bg-indigo-950/30 font-black text-indigo-900 dark:text-indigo-200'
                          : 'border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900'
                      }`}
                    />
                  </div>
                  <div>
                    <div className="flex items-center justify-between gap-1 mb-1">
                      <label className="text-[11px] font-bold text-stone-600 dark:text-stone-400 truncate">
                        {isPerMonthForm
                          ? tr('Total Prints Cap / Month (0 = Unlimited)', 'மொத்த மாத அச்சு வரம்பு (0 = வரம்பற்றது)')
                          : tr('Total Prints Cap / Pack (0 = Unlimited)', 'மொத்த தொகுப்பு அச்சு வரம்பு (0 = வரம்பற்றது)')}
                      </label>
                      {Number(usage.prints || 0) > 0 && (
                        <span className="text-[9.5px] font-mono font-bold text-amber-700 dark:text-amber-300 shrink-0">
                          Used: {usage.prints}
                        </span>
                      )}
                    </div>
                    <input
                      type="number"
                      min="0"
                      value={form.entitlements?.maxPrintsPerMonth ?? 0}
                      onChange={(e) =>
                        setForm({
                          ...form,
                          entitlements: { ...form.entitlements, maxPrintsPerMonth: e.target.value },
                        })
                      }
                      className={`w-full px-3 py-1.5 rounded-lg border font-mono ${
                        isFieldChanged(form.entitlements?.maxPrintsPerMonth, baseEnt?.maxPrintsPerMonth)
                          ? 'border-indigo-500 ring-1 ring-indigo-300 bg-indigo-50/40 dark:bg-indigo-950/30 font-black text-indigo-900 dark:text-indigo-200'
                          : 'border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900'
                      }`}
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-stone-600 dark:text-stone-400 mb-1 truncate">
                      {tr('Max Vendor Listings (0 = Unlimited)', 'விற்பனையாளர் பொருட்கள் வரம்பு')}
                    </label>
                    <input
                      type="number"
                      min="0"
                      value={form.entitlements?.maxProductListings ?? 0}
                      onChange={(e) =>
                        setForm({
                          ...form,
                          entitlements: { ...form.entitlements, maxProductListings: e.target.value },
                        })
                      }
                      className={`w-full px-3 py-1.5 rounded-lg border font-mono ${
                        isFieldChanged(form.entitlements?.maxProductListings, baseEnt?.maxProductListings)
                          ? 'border-indigo-500 ring-1 ring-indigo-300 bg-indigo-50/40 dark:bg-indigo-950/30 font-black text-indigo-900 dark:text-indigo-200'
                          : 'border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900'
                      }`}
                    />
                  </div>
                </div>

                {/* 4. Usage Limits for Medical, 5 Guidances, Numerology, Mana Adi Shastram & Prasannam (Green Box) */}
                <div className="p-3 rounded-xl bg-emerald-50/55 dark:bg-emerald-950/20 border border-emerald-200/80 dark:border-emerald-800/50 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="text-[11px] font-extrabold uppercase tracking-wider text-emerald-900 dark:text-emerald-300">
                      {isPerMonthForm
                        ? tr(
                            'Monthly Usage Limits — Medical, 5 Guidances, Numerology, Mana Adi Shastram & Prasannam (0 = Unlimited)',
                            'மாதப் பயன்பாட்டு வரம்புகள் — மருத்துவம், 5 வழிகாட்டுதல், எண் கணிதம், மனையடி & பிரசன்னம் (0 = வரம்பற்றது)'
                          )
                        : tr(
                            'Whole-Pack Usage Limits — Medical, 5 Guidances, Numerology, Mana Adi Shastram & Prasannam (0 = Unlimited)',
                            'தொகுப்பு பயன்பாட்டு வரம்புகள் — மருத்துவம், 5 வழிகாட்டுதல், எண் கணிதம், மனையடி & பிரசன்னம் (0 = வரம்பற்றது)'
                          )}
                    </div>
                    <span className="text-[10px] font-semibold text-emerald-700 dark:text-emerald-400">
                      {tr('Baby Naming is included under Numerology', 'குழந்தை பெயர் சூட்டல் எண் கணிதத்தில் இணைக்கப்பட்டுள்ளது')}
                    </span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
                    {FEATURE_LIMIT_FIELDS.map((ff) => {
                      const val = form.entitlements?.featureLimits?.[ff.key] ?? 0;
                      const changed = isFieldChanged(val, baseEnt?.featureLimits?.[ff.key]);
                      const usedNow = Number(usage?.features?.[ff.key] || 0);
                      return (
                        <div key={ff.key}>
                          <div className="flex items-center justify-between gap-1 mb-0.5">
                            <label className="text-[10.5px] font-bold text-stone-700 dark:text-stone-300 truncate" title={isTa ? ff.ta : ff.en}>
                              {isTa ? ff.ta : ff.en}
                            </label>
                            {usedNow > 0 && (
                              <span className="text-[9px] font-mono font-bold text-amber-700 dark:text-amber-300 shrink-0">
                                {usedNow}
                              </span>
                            )}
                          </div>
                          <input
                            type="number"
                            min="0"
                            value={val}
                            onChange={(e) =>
                              setForm({
                                ...form,
                                entitlements: {
                                  ...form.entitlements,
                                  featureLimits: {
                                    ...DEFAULT_FEATURE_LIMITS,
                                    ...(form.entitlements?.featureLimits || {}),
                                    [ff.key]: e.target.value,
                                  },
                                },
                              })
                            }
                            className={`w-full px-2.5 py-1 rounded-lg border font-mono text-xs ${
                              changed
                                ? 'border-indigo-500 ring-1 ring-indigo-300 bg-indigo-50/40 dark:bg-indigo-950/30 font-black text-indigo-900 dark:text-indigo-200'
                                : 'border-emerald-300/80 dark:border-stone-700 bg-white dark:bg-stone-900'
                            }`}
                          />
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* 5. Individual Horoscope Feature Limits (Indigo Box — 5-Column Grid) */}
                <div className="p-3 rounded-xl bg-indigo-50/50 dark:bg-indigo-950/20 border border-indigo-200/80 dark:border-indigo-800/50 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="text-[11px] font-extrabold uppercase tracking-wider text-indigo-900 dark:text-indigo-300">
                      {isPerMonthForm
                        ? tr(
                            'Individual Horoscope Feature Monthly Limits (0 = Unlimited — wired to each specific Horoscope section)',
                            'ஜாதகத் தனிப்பட்ட அம்சங்களுக்கான மாத வரம்புகள் (0 = வரம்பற்றது)'
                          )
                        : tr(
                            'Individual Horoscope Feature Pack Limits (0 = Unlimited — wired to each specific Horoscope section)',
                            'ஜாதகத் தனிப்பட்ட அம்சங்களுக்கான தொகுப்பு வரம்புகள் (0 = வரம்பற்றது)'
                          )}
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        setForm({
                          ...form,
                          entitlements: {
                            ...form.entitlements,
                            horoscopeFeatureLimits: { ...DEFAULT_HOROSCOPE_FEATURE_LIMITS },
                          },
                        })
                      }
                      className="text-[10px] font-bold px-2 py-0.5 rounded bg-indigo-100 dark:bg-indigo-900/50 text-indigo-800 dark:text-indigo-300 hover:bg-indigo-200 cursor-pointer"
                    >
                      {tr('Reset All to 0 (Unlimited)', 'அனைத்தையும் 0 ஆக்கு')}
                    </button>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2">
                    {HOROSCOPE_FEATURE_LIMIT_FIELDS.map((hf) => {
                      const val = form.entitlements?.horoscopeFeatureLimits?.[hf.key] ?? 0;
                      const changed = isFieldChanged(val, baseEnt?.horoscopeFeatureLimits?.[hf.key]);
                      const usedNow = Number(usage?.horoscopeFeatures?.[hf.key] || 0);
                      return (
                        <div key={hf.key}>
                          <div className="flex items-center justify-between gap-1 mb-0.5">
                            <label className="text-[10.5px] font-bold text-stone-700 dark:text-stone-300 truncate" title={isTa ? hf.ta : hf.en}>
                              {isTa ? hf.ta : hf.en}
                            </label>
                            {usedNow > 0 && (
                              <span className="text-[9px] font-mono font-bold text-amber-700 dark:text-amber-300 shrink-0">
                                {usedNow}
                              </span>
                            )}
                          </div>
                          <input
                            type="number"
                            min="0"
                            value={val}
                            onChange={(e) =>
                              setForm({
                                ...form,
                                entitlements: {
                                  ...form.entitlements,
                                  horoscopeFeatureLimits: {
                                    ...DEFAULT_HOROSCOPE_FEATURE_LIMITS,
                                    ...(form.entitlements?.horoscopeFeatureLimits || {}),
                                    [hf.key]: e.target.value,
                                  },
                                },
                              })
                            }
                            className={`w-full px-2.5 py-1 rounded-lg border font-mono text-xs ${
                              changed
                                ? 'border-indigo-500 ring-1 ring-indigo-300 bg-indigo-50/40 dark:bg-indigo-950/30 font-black text-indigo-900 dark:text-indigo-200'
                                : 'border-indigo-300/80 dark:border-stone-700 bg-white dark:bg-stone-900'
                            }`}
                          />
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* 6. Separate Print Limits by Report Type (Amber Box — 5-Column Grid) */}
                <div className="p-3 rounded-xl bg-amber-50/50 dark:bg-stone-900/60 border border-amber-200/80 dark:border-stone-700 space-y-2">
                  <div className="text-[11px] font-extrabold uppercase tracking-wider text-amber-900 dark:text-amber-300">
                    {isPerMonthForm
                      ? tr('Separate Monthly Print Limits by Report Type (0 = Unlimited)', 'ஒவ்வொரு அச்சு வகைக்குமான தனித்தனி மாத வரம்பு (0 = வரம்பற்றது)')
                      : tr('Separate Pack Print Limits by Report Type (0 = Unlimited)', 'ஒவ்வொரு அச்சு வகைக்குமான தனித்தனி தொகுப்பு வரம்பு (0 = வரம்பற்றது)')}
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2">
                    {PRINT_LIMIT_FIELDS.map((pf) => {
                      const val = form.entitlements?.printLimits?.[pf.key] ?? 0;
                      const changed = isFieldChanged(val, baseEnt?.printLimits?.[pf.key]);
                      const usedNow = Number(usage?.printsByType?.[pf.key] || 0);
                      return (
                        <div key={pf.key}>
                          <div className="flex items-center justify-between gap-1 mb-0.5">
                            <label className="text-[10.5px] font-bold text-stone-600 dark:text-stone-400 truncate" title={isTa ? pf.ta : pf.en}>
                              {isTa ? pf.ta : pf.en}
                            </label>
                            {usedNow > 0 && (
                              <span className="text-[9px] font-mono font-bold text-amber-700 dark:text-amber-300 shrink-0">
                                {usedNow}
                              </span>
                            )}
                          </div>
                          <input
                            type="number"
                            min="0"
                            value={val}
                            onChange={(e) =>
                              setForm({
                                ...form,
                                entitlements: {
                                  ...form.entitlements,
                                  printLimits: {
                                    ...DEFAULT_PRINT_LIMITS,
                                    ...(form.entitlements?.printLimits || {}),
                                    [pf.key]: e.target.value,
                                  },
                                },
                              })
                            }
                            className={`w-full px-2.5 py-1 rounded-lg border font-mono text-xs ${
                              changed
                                ? 'border-indigo-500 ring-1 ring-indigo-300 bg-indigo-50/40 dark:bg-indigo-950/30 font-black text-indigo-900 dark:text-indigo-200'
                                : 'border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900'
                            }`}
                          />
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* 7. Bottom Permissions Checkboxes Row */}
                <div className="flex flex-wrap gap-4 pt-1">
                  <label className="inline-flex items-center gap-1.5 text-[11px] font-bold cursor-pointer">
                    <input
                      type="checkbox"
                      checked={form.entitlements?.allowPdfExport !== false}
                      onChange={(e) =>
                        setForm({
                          ...form,
                          entitlements: { ...form.entitlements, allowPdfExport: e.target.checked },
                        })
                      }
                    />
                    <span>{tr('Allow A4 PDF Export', 'A4 PDF பதிவிறக்கம்')}</span>
                  </label>
                  <label className="inline-flex items-center gap-1.5 text-[11px] font-bold cursor-pointer">
                    <input
                      type="checkbox"
                      checked={form.entitlements?.allowAiInsights !== false}
                      onChange={(e) =>
                        setForm({
                          ...form,
                          entitlements: { ...form.entitlements, allowAiInsights: e.target.checked },
                        })
                      }
                    />
                    <span>{tr('Allow AI Insights', 'AI ஆலோசனை')}</span>
                  </label>
                  <label className="inline-flex items-center gap-1.5 text-[11px] font-bold cursor-pointer">
                    <input
                      type="checkbox"
                      checked={Boolean(form.entitlements?.prioritySupport)}
                      onChange={(e) =>
                        setForm({
                          ...form,
                          entitlements: { ...form.entitlements, prioritySupport: e.target.checked },
                        })
                      }
                    />
                    <span>{tr('Priority Support', 'முன்னுரிமை உதவி')}</span>
                  </label>
                </div>

                {/* Optional Admin Note */}
                <div className="pt-1 border-t border-stone-200/80 dark:border-stone-800">
                  <label className="block text-[10.5px] font-bold text-stone-600 dark:text-stone-400 mb-1">
                    {tr('Admin Note (Optional — saved to Activity Logs)', 'நிர்வாகக் குறிப்பு (விருப்பம்)')}
                  </label>
                  <input
                    type="text"
                    value={form.note}
                    onChange={(e) => setForm({ ...form, note: e.target.value })}
                    maxLength={240}
                    placeholder={tr(
                      'e.g. Enabled Puthrasthanam & Vastu + increased Horoscope cap to 500 for this astrologer',
                      'எ.கா. இந்த ஜோதிடருக்கு மட்டும் வாஸ்து மற்றும் ஜாதக வரம்பு 500 ஆக உயர்த்தப்பட்டது'
                    )}
                    className="w-full px-3 py-1.5 rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-950 text-xs text-slate-900 dark:text-stone-100"
                  />
                </div>
              </div>
            </>
          )}
        </div>

        {/* Footer */}
        {activePlan && !loading && (
          <div className="px-5 py-3 border-t border-amber-200/80 dark:border-stone-800 bg-amber-50/50 dark:bg-stone-900/90 flex flex-wrap items-center justify-between gap-2 shrink-0">
            <div>
              {(data?.hasCustomLimitOverrides || diffCount > 0) && (
                <button
                  type="button"
                  disabled={resetting || saving}
                  onClick={handleResetAll}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-rose-300 dark:border-rose-800 bg-rose-50 hover:bg-rose-100 dark:bg-rose-950/35 text-rose-700 dark:text-rose-300 text-xs font-bold cursor-pointer disabled:opacity-50"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>
                    {resetting
                      ? tr('Resetting...', 'மீட்டமைக்கிறது...')
                      : tr('Reset All to Plan Defaults', 'அனைத்தையும் திட்ட இயல்பிற்கு மீட்டமை')}
                  </span>
                </button>
              )}
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                disabled={saving}
                className="px-3.5 py-1.5 rounded-xl border border-stone-300 dark:border-stone-700 text-xs font-bold text-slate-700 dark:text-stone-300 hover:bg-stone-100 dark:hover:bg-stone-800 cursor-pointer"
              >
                {tr('Cancel', 'ரத்து')}
              </button>
              <button
                type="button"
                onClick={handleSave}
                disabled={saving || resetting}
                className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-xl bg-[#7A1A22] hover:bg-[#5E1319] text-amber-50 text-xs font-black cursor-pointer shadow-sm disabled:opacity-50"
              >
                {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
                <span>
                  {saving
                    ? tr('Saving...', 'சேமிக்கிறது...')
                    : diffCount > 0
                    ? `${tr('Save Individual Pack Changes', 'தனிப்பயன் மாற்றங்களை சேமி')} (${diffCount})`
                    : tr('Save (Match Base Plan)', 'சேமி (திட்ட இயல்பு)')}
                </span>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );

  return typeof document !== 'undefined' ? createPortal(modalContent, document.body) : modalContent;
}
