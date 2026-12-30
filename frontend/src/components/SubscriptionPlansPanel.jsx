import React, { useEffect, useState, useMemo } from 'react';
import { CreditCard, Plus, Edit3, Trash2, CheckCircle2, XCircle, Save, X, Sparkles, Ban, Eye, EyeOff, Tag } from 'lucide-react';
import { API } from '../api';
import { useLang } from '../i18n';
import { PLATFORM_MODULES, buildDynamicModuleOptions } from '../data/platformModules';

const MODULE_OPTIONS = PLATFORM_MODULES;

const ALL_SUBFEATURE_IDS = MODULE_OPTIONS.flatMap((m) => m.subs.map((s) => s.id));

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

const DEFAULT_PRINT_LIMITS = PRINT_LIMIT_FIELDS.reduce((acc, f) => {
  acc[f.key] = 0;
  return acc;
}, {});

const DEFAULT_FEATURE_LIMITS = FEATURE_LIMIT_FIELDS.reduce((acc, f) => {
  acc[f.key] = 0;
  return acc;
}, {});

const DEFAULT_HOROSCOPE_FEATURE_LIMITS = HOROSCOPE_FEATURE_LIMIT_FIELDS.reduce((acc, f) => {
  acc[f.key] = 0;
  return acc;
}, {});

const DEFAULT_ENTITLEMENTS = {
  allowedModules: MODULE_OPTIONS.map((m) => m.id),
  allowedSubFeatures: ALL_SUBFEATURE_IDS,
  maxHoroscopesPerMonth: 0,
  maxMatchesPerMonth: 0,
  maxPrintsPerMonth: 0,
  printLimits: { ...DEFAULT_PRINT_LIMITS },
  featureLimits: { ...DEFAULT_FEATURE_LIMITS },
  horoscopeFeatureLimits: { ...DEFAULT_HOROSCOPE_FEATURE_LIMITS },
  maxProductListings: 0,
  allowPdfExport: true,
  allowAiInsights: true,
  prioritySupport: false,
};

const EMPTY_FORM = {
  name: '',
  nameTa: '',
  targetRole: 'client',
  billingCycle: 'monthly',
  priceInr: '',
  originalPriceInr: '',
  badge: '',
  isTrial: false,
  promoCodeApplicable: false,
  promoCode: '',
  promoCodeMaxUses: '0',
  validityMode: 'cycle',
  fixedExpiryDate: '',
  quotaPeriodMode: 'whole_pack',
  featuresText: '',
  active: true,
  disabled: false,
  showOnWebsite: true,
  entitlements: { ...DEFAULT_ENTITLEMENTS }
};

export default function SubscriptionPlansPanel() {
  const { lang } = useLang();
  const isTa = lang === 'ta';
  const tr = (en, ta) => (isTa ? ta : en);

  const [plans, setPlans] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [editingId, setEditingId] = useState(null); // 'new' | plan.id | null
  const [editingPlanMeta, setEditingPlanMeta] = useState({ createdAt: '', origFixedExpiryDate: '' });
  const [form, setForm] = useState(EMPTY_FORM);
  const [roleFilter, setRoleFilter] = useState('all');
  const [statusMsg, setStatusMsg] = useState('');

  const loadPlans = () => {
    setLoading(true);
    API.getSubscriptionPlans(true)
      .then((res) => setPlans(res?.plans || []))
      .catch(() => {})
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadPlans();
  }, []);

  const openNewForm = () => {
    setEditingId('new');
    setEditingPlanMeta({ createdAt: '', origFixedExpiryDate: '' });
    setForm(EMPTY_FORM);
    setStatusMsg('');
  };

  const openEditForm = (plan) => {
    const isPromoPlan = Boolean(plan.promoCodeOnly || plan.billingCycle === 'promo_code');
    setEditingId(plan.id);
    setEditingPlanMeta({
      createdAt: plan.createdAt || '',
      origFixedExpiryDate: plan.fixedExpiryDate || '',
    });
    setForm({
      name: plan.name || '',
      nameTa: plan.nameTa || '',
      targetRole: plan.targetRole || 'client',
      billingCycle: isPromoPlan ? 'promo_code' : (plan.billingCycle || 'monthly'),
      priceInr: isPromoPlan ? '0' : String(plan.priceInr ?? ''),
      originalPriceInr: isPromoPlan ? '' : String(plan.originalPriceInr ?? ''),
      badge: plan.badge || '',
      isTrial: isPromoPlan ? false : Boolean(plan.isTrial || plan.billingCycle === 'trial'),
      promoCodeApplicable: isPromoPlan ? true : Boolean(plan.promoCodeApplicable),
      promoCode: isPromoPlan ? String(plan.promoCode || '') : '',
      promoCodeMaxUses: isPromoPlan ? String(plan.promoCodeMaxUses ?? 0) : '0',
      validityMode: plan.validityMode === 'fixed_date' ? 'fixed_date' : 'cycle',
      fixedExpiryDate: plan.fixedExpiryDate || '',
      quotaPeriodMode: plan.quotaPeriodMode === 'per_month' ? 'per_month' : 'whole_pack',
      featuresText: Array.isArray(plan.features) ? plan.features.join('\n') : '',
      active: plan.active !== false && !plan.disabled,
      disabled: Boolean(plan.disabled),
      showOnWebsite: plan.showOnWebsite !== false,
      entitlements: {
        ...DEFAULT_ENTITLEMENTS,
        ...(plan.entitlements || {}),
        printLimits: {
          ...DEFAULT_PRINT_LIMITS,
          ...(plan.entitlements?.printLimits || {}),
        },
        featureLimits: {
          ...DEFAULT_FEATURE_LIMITS,
          ...(plan.entitlements?.featureLimits || {}),
        },
        horoscopeFeatureLimits: {
          ...DEFAULT_HOROSCOPE_FEATURE_LIMITS,
          ...(plan.entitlements?.horoscopeFeatureLimits || {}),
        },
        allowedModules: Array.isArray(plan.entitlements?.allowedModules)
          ? plan.entitlements.allowedModules
          : DEFAULT_ENTITLEMENTS.allowedModules,
        allowedSubFeatures: Array.isArray(plan.entitlements?.allowedSubFeatures)
          ? plan.entitlements.allowedSubFeatures
          : ALL_SUBFEATURE_IDS.filter((sf) =>
              (Array.isArray(plan.entitlements?.allowedModules) ? plan.entitlements.allowedModules : DEFAULT_ENTITLEMENTS.allowedModules).includes(sf.split('.')[0])
            ),
      }
    });
    setStatusMsg('');
  };

  const isFormMultiMonth = useMemo(() => {
    if (form.validityMode === 'fixed_date' && form.fixedExpiryDate) {
      const endMs = new Date(`${String(form.fixedExpiryDate).trim()}T23:59:59+05:30`).getTime();
      if (Number.isFinite(endMs)) {
        // When editing an existing fixed_date plan whose expiry date wasn't changed, measure from original createdAt (matches backend!)
        const unchangedExisting =
          editingId &&
          editingId !== 'new' &&
          editingPlanMeta.createdAt &&
          String(form.fixedExpiryDate).trim() === String(editingPlanMeta.origFixedExpiryDate || '').trim();
        const createdMs = unchangedExisting ? new Date(editingPlanMeta.createdAt).getTime() : NaN;
        const startMs = Number.isFinite(createdMs) ? createdMs : Date.now();
        return (endMs - startMs) > 31.5 * 24 * 60 * 60 * 1000;
      }
    }
    return form.billingCycle === 'quarterly' || form.billingCycle === 'yearly';
  }, [form.billingCycle, form.validityMode, form.fixedExpiryDate, editingId, editingPlanMeta]);

  const effectiveQuotaPeriodMode = isFormMultiMonth
    ? (form.quotaPeriodMode === 'per_month' ? 'per_month' : 'whole_pack')
    : 'whole_pack';
  const isPerMonthForm = effectiveQuotaPeriodMode === 'per_month';

  const handleSave = async (e) => {
    e.preventDefault();
    const isPromoPlan = form.billingCycle === 'promo_code';
    const cleanPromoCode = String(form.promoCode || '').trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '');
    if (!form.name.trim() || (!isPromoPlan && form.priceInr === '')) return;
    if (isPromoPlan && cleanPromoCode.length < 3) {
      alert(tr('Please define a Promo Code (at least 3 letters/numbers) for this Promo Code pack.', 'இந்தத் திட்டத்திற்கு குறைந்தது 3 எழுத்துகள்/எண்கள் கொண்ட சலுகைக் குறியீட்டை உள்ளிடவும்.'));
      return;
    }
    setSaving(true);
    try {
      const payload = {
        name: form.name.trim(),
        nameTa: form.nameTa.trim(),
        targetRole: form.targetRole,
        billingCycle: form.billingCycle,
        priceInr: isPromoPlan ? 0 : Number(form.priceInr),
        originalPriceInr: isPromoPlan ? 0 : (Number(form.originalPriceInr) || 0),
        badge: form.badge.trim(),
        isTrial: isPromoPlan ? false : Boolean(form.isTrial || form.billingCycle === 'trial'),
        promoCodeOnly: isPromoPlan,
        promoCodeApplicable: isPromoPlan ? true : Boolean(form.promoCodeApplicable),
        promoCode: isPromoPlan ? cleanPromoCode : '',
        promoCodeMaxUses: isPromoPlan ? Math.max(0, parseInt(form.promoCodeMaxUses, 10) || 0) : 0,
        validityMode: form.validityMode === 'fixed_date' ? 'fixed_date' : 'cycle',
        fixedExpiryDate: form.validityMode === 'fixed_date' ? String(form.fixedExpiryDate || '').trim() : '',
        quotaPeriodMode: effectiveQuotaPeriodMode,
        features: form.featuresText.split('\n').map((s) => s.trim()).filter(Boolean),
        entitlements: {
          allowedModules: form.entitlements?.allowedModules || DEFAULT_ENTITLEMENTS.allowedModules,
          allowedSubFeatures: form.entitlements?.allowedSubFeatures || ALL_SUBFEATURE_IDS,
          maxHoroscopesPerMonth: Math.max(0, parseInt(form.entitlements?.maxHoroscopesPerMonth, 10) || 0),
          maxMatchesPerMonth: Math.max(0, parseInt(form.entitlements?.maxMatchesPerMonth, 10) || 0),
          maxPrintsPerMonth: Math.max(0, parseInt(form.entitlements?.maxPrintsPerMonth, 10) || 0),
          printLimits: PRINT_LIMIT_FIELDS.reduce((acc, f) => {
            acc[f.key] = Math.max(0, parseInt(form.entitlements?.printLimits?.[f.key], 10) || 0);
            return acc;
          }, {}),
          featureLimits: FEATURE_LIMIT_FIELDS.reduce((acc, f) => {
            acc[f.key] = Math.max(0, parseInt(form.entitlements?.featureLimits?.[f.key], 10) || 0);
            return acc;
          }, {}),
          horoscopeFeatureLimits: HOROSCOPE_FEATURE_LIMIT_FIELDS.reduce((acc, f) => {
            acc[f.key] = Math.max(0, parseInt(form.entitlements?.horoscopeFeatureLimits?.[f.key], 10) || 0);
            return acc;
          }, {}),
          maxProductListings: Math.max(0, parseInt(form.entitlements?.maxProductListings, 10) || 0),
          allowPdfExport: form.entitlements?.allowPdfExport !== false,
          allowAiInsights: form.entitlements?.allowAiInsights !== false,
          prioritySupport: Boolean(form.entitlements?.prioritySupport),
        },
        active: Boolean(form.active),
        disabled: Boolean(form.active) ? false : Boolean(form.disabled),
        showOnWebsite: form.showOnWebsite !== false
      };

      if (editingId === 'new') {
        await API.createSubscriptionPlan(payload);
        setStatusMsg(tr('Subscription plan created.', 'சந்தாத் திட்டம் உருவாக்கப்பட்டது.'));
      } else {
        await API.updateSubscriptionPlan(editingId, payload);
        setStatusMsg(tr('Subscription plan updated.', 'சந்தாத் திட்டம் புதுப்பிக்கப்பட்டது.'));
      }
      setEditingId(null);
      loadPlans();
    } catch (err) {
      alert(err.message || 'Failed to save plan');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleActive = async (plan) => {
    try {
      const isCurrentlyActive = plan.active !== false && !plan.disabled;
      if (isCurrentlyActive) {
        // Pause: hides everywhere & stops features immediately for users
        await API.updateSubscriptionPlan(plan.id, { active: false, disabled: false });
      } else {
        // Activate: active, visible & usable by all
        await API.updateSubscriptionPlan(plan.id, { active: true, disabled: false });
      }
      loadPlans();
    } catch (err) {
      alert(err.message || 'Failed to update status');
    }
  };

  const handleDisablePlan = async (plan) => {
    try {
      if (plan.disabled) {
        // Already disabled — clicking again re-activates or keeps disabled; let's re-activate cleanly
        await API.updateSubscriptionPlan(plan.id, { active: true, disabled: false });
      } else {
        // Disable: existing activated users keep access until expiry; hidden from website & other users
        await API.updateSubscriptionPlan(plan.id, { active: false, disabled: true });
      }
      loadPlans();
    } catch (err) {
      alert(err.message || 'Failed to disable plan');
    }
  };

  const handleToggleWebsiteVisible = async (plan) => {
    try {
      await API.updateSubscriptionPlan(plan.id, { showOnWebsite: plan.showOnWebsite === false });
      loadPlans();
    } catch (err) {
      alert(err.message || 'Failed to update website visibility');
    }
  };

  const handleDelete = async (plan) => {
    if (!window.confirm(tr(`Delete plan "${plan.name}"?`, `"${plan.name}" திட்டத்தை நீக்கவா?`))) return;
    try {
      await API.deleteSubscriptionPlan(plan.id);
      loadPlans();
    } catch (err) {
      alert(err.message || 'Failed to delete plan');
    }
  };

  const visiblePlans = roleFilter === 'all' ? plans : plans.filter((p) => p.targetRole === roleFilter);

  return (
    <div className="space-y-4">
      <div className="bg-white dark:bg-[#1E1815] border border-amber-200/80 dark:border-stone-700 rounded-2xl p-4 sm:p-5 shadow-xs space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-100 dark:bg-amber-950/50 text-[#7A1A22] dark:text-amber-300 border border-amber-200 dark:border-amber-800/50">
              <Sparkles className="w-3.5 h-3.5" />
              {tr('Super Admin Subscription Control', 'சூப்பர் அட்மின் சந்தா மேலாண்மை')}
            </span>
            <h2 className="mt-1.5 text-lg font-black text-slate-900 dark:text-stone-100 flex items-center gap-2">
              <CreditCard className="w-5 h-5 text-[#7A1A22] dark:text-amber-300" />
              <span>{tr('Editable Subscription Plans', 'திருத்தக்கூடிய சந்தாத் திட்டங்கள்')}</span>
            </h2>
            <p className="text-xs text-slate-500 dark:text-stone-400">
              {tr(
                'Create, edit pricing, update features, and activate/pause subscription plans for Clients, Astrologers, and Matrimony.',
                'வாடிக்கையாளர், ஜோதிடர் மற்றும் மேட்ரிமோனி சந்தாத் திட்டங்களை உருவாக்கி, விலை & அம்சங்களைத் திருத்தவும்.'
              )}
            </p>
          </div>
          <button
            type="button"
            onClick={openNewForm}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#7A1A22] hover:bg-[#5E1219] text-white text-xs font-bold shadow-xs cursor-pointer self-start sm:self-auto"
          >
            <Plus className="w-4 h-4" />
            <span>{tr('New Plan', 'புதிய திட்டம்')}</span>
          </button>
        </div>

        {/* Role Filter */}
        <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-amber-100 dark:border-stone-800">
          {[
            { id: 'all', label: tr('All Plans', 'அனைத்தும்') },
            { id: 'client', label: tr('Client', 'வாடிக்கையாளர்') },
            { id: 'astrologer', label: tr('Astrologer', 'ஜோதிடர்') },
            { id: 'matrimony', label: tr('Matrimony', 'மேட்ரிமோனி') },
            { id: 'vendor', label: tr('Vendor', 'வணிகர்') }
          ].map((r) => (
            <button
              key={r.id}
              type="button"
              onClick={() => setRoleFilter(r.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold border cursor-pointer ${
                roleFilter === r.id
                  ? 'bg-[#7A1A22] text-amber-100 border-[#7A1A22]'
                  : 'bg-stone-50 dark:bg-stone-900 text-stone-600 dark:text-stone-400 border-stone-200 dark:border-stone-700'
              }`}
            >
              {r.label}
            </button>
          ))}
          {statusMsg && <span className="ml-auto text-xs font-bold text-emerald-700 dark:text-emerald-400">✓ {statusMsg}</span>}
        </div>
      </div>

      {/* Create / Edit Form */}
      {editingId && (
        <form onSubmit={handleSave} className="bg-[#FFFDF7] dark:bg-[#1E1815] border-2 border-amber-400 dark:border-amber-600 rounded-2xl p-4 sm:p-5 space-y-3 shadow-sm">
          <div className="flex items-center justify-between border-b border-amber-200/70 dark:border-stone-700 pb-2">
            <h3 className="text-sm font-black text-[#7A1A22] dark:text-amber-300">
              {editingId === 'new' ? tr('Create Subscription Plan', 'புதிய சந்தாத் திட்டம்') : tr('Edit Subscription Plan', 'சந்தாத் திட்டத்தைத் திருத்து')}
            </h3>
            <button type="button" onClick={() => setEditingId(null)} className="text-stone-400 hover:text-stone-700 cursor-pointer">
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
            <div>
              <label className="block font-bold text-stone-600 dark:text-stone-400 mb-1">{tr('Plan Name (English)*', 'திட்டப் பெயர் (ஆங்கிலம்)*')}</label>
              <input
                type="text"
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 font-bold"
              />
            </div>
            <div>
              <label className="block font-bold text-stone-600 dark:text-stone-400 mb-1">{tr('Plan Name (Tamil)', 'திட்டப் பெயர் (தமிழ்)')}</label>
              <input
                type="text"
                value={form.nameTa}
                onChange={(e) => setForm({ ...form, nameTa: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 font-semibold"
              />
            </div>
            <div>
              <label className="block font-bold text-stone-600 dark:text-stone-400 mb-1">{tr('Badge Label', 'பேட்ஜ்')}</label>
              <input
                type="text"
                value={form.badge}
                onChange={(e) => setForm({ ...form, badge: e.target.value })}
                placeholder="Popular / Pro / Best Value"
                className="w-full px-3 py-2 rounded-xl border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900"
              />
            </div>

            <div>
              <label className="block font-bold text-stone-600 dark:text-stone-400 mb-1">{tr('Target Audience', 'பயனர் பிரிவு')}</label>
              <select
                value={form.targetRole}
                onChange={(e) => setForm({ ...form, targetRole: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 font-bold"
              >
                <option value="client">Client</option>
                <option value="astrologer">Astrologer</option>
                <option value="matrimony">Matrimony</option>
                <option value="vendor">Vendor</option>
              </select>
            </div>
            <div>
              <label className="block font-bold text-stone-600 dark:text-stone-400 mb-1">{tr('Billing Cycle', 'கால அளவு')}</label>
              <select
                value={form.billingCycle}
                onChange={(e) => {
                  const nextCycle = e.target.value;
                  if (nextCycle === 'promo_code') {
                    setForm({
                      ...form,
                      billingCycle: 'promo_code',
                      isTrial: false,
                      promoCodeApplicable: true,
                      priceInr: '0',
                      originalPriceInr: '',
                      badge: form.badge || 'Promo Pack',
                    });
                  } else if (nextCycle === 'trial') {
                    setForm({
                      ...form,
                      billingCycle: 'trial',
                      isTrial: true,
                      priceInr: '0',
                      badge: form.badge || 'Free Trial',
                      validityMode: 'fixed_date',
                      fixedExpiryDate: form.fixedExpiryDate || '2026-12-31',
                    });
                  } else {
                    setForm({
                      ...form,
                      billingCycle: nextCycle,
                      isTrial: false,
                      priceInr: form.billingCycle === 'promo_code' ? '' : form.priceInr,
                    });
                  }
                }}
                className="w-full px-3 py-2 rounded-xl border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 font-bold"
              >
                <option value="promo_code">{tr('Promo Code (No Payment)', 'சலுகைக் குறியீடு (கட்டணமில்லை)')}</option>
                <option value="trial">{tr('Trial (Free)', 'சோதனை (இலவசம்)')}</option>
                <option value="monthly">{tr('Monthly', 'மாதாந்திரம்')}</option>
                <option value="quarterly">{tr('Quarterly', 'காலாண்டு')}</option>
                <option value="yearly">{tr('Yearly', 'ஆண்டு')}</option>
                <option value="one_time">{tr('One Time', 'ஒருமுறை')}</option>
              </select>
            </div>
            {form.billingCycle === 'promo_code' ? (
              <div className="grid grid-cols-3 gap-2">
                <div className="col-span-2">
                  <label className="block font-bold text-emerald-800 dark:text-emerald-300 mb-1">
                    {tr('Define Promo Code*', 'சலுகைக் குறியீடு (Promo Code)*')}
                  </label>
                  <div className="flex items-center gap-1.5">
                    <input
                      type="text"
                      required
                      minLength={3}
                      value={form.promoCode}
                      onChange={(e) =>
                        setForm({
                          ...form,
                          promoCode: e.target.value.toUpperCase().replace(/[^A-Z0-9_-]/g, ''),
                        })
                      }
                      placeholder="e.g. NEWYEAR2027"
                      className="w-full px-3 py-2 rounded-xl border-2 border-emerald-400 dark:border-emerald-700 bg-emerald-50/50 dark:bg-stone-900 font-mono font-black uppercase text-emerald-950 dark:text-emerald-200 focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        const prefix = String(form.name || 'ASTRO').replace(/[^a-zA-Z]/g, '').slice(0, 4).toUpperCase() || 'ASTRO';
                        const rand = Math.floor(1000 + Math.random() * 9000);
                        setForm({ ...form, promoCode: `${prefix}${rand}` });
                      }}
                      className="px-2.5 py-2 rounded-xl border border-emerald-300 dark:border-emerald-700 bg-emerald-50 dark:bg-emerald-950/50 text-emerald-800 dark:text-emerald-300 font-bold text-[11px] hover:bg-emerald-100 cursor-pointer shrink-0"
                      title={tr('Auto-generate promo code', 'தானாக உருவாக்கு')}
                    >
                      {tr('Auto', 'தானி')}
                    </button>
                  </div>
                </div>
                <div>
                  <label className="block font-bold text-stone-600 dark:text-stone-400 mb-1 truncate" title={tr('Max Uses (0 = Unlimited)', 'அதிகபட்ச பயன்பாடு (0 = வரம்பற்றது)')}>
                    {tr('Max Uses (0=∞)', 'வரம்பு (0=∞)')}
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={form.promoCodeMaxUses}
                    onChange={(e) => setForm({ ...form, promoCodeMaxUses: e.target.value })}
                    className="w-full px-2.5 py-2 rounded-xl border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 font-mono font-bold"
                  />
                </div>
                <div className="col-span-3 text-[10.5px] font-semibold text-emerald-800 dark:text-emerald-300 leading-snug">
                  🎟️ {tr(
                    'No pricing / no payment required. Strict Match: This pack activates ONLY when the user enters this exact promo code.',
                    'விலை / கட்டணம் தேவையில்லை. பயனர் இந்த சரியான சலுகைக் குறியீட்டை உள்ளிட்டால் மட்டுமே இந்தத் திட்டம் செயல்படும்.'
                  )}
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block font-bold text-stone-600 dark:text-stone-400 mb-1">{tr('Price (₹)*', 'விலை (₹)*')}</label>
                  <input
                    type="number"
                    min="0"
                    required
                    value={form.priceInr}
                    onChange={(e) => setForm({ ...form, priceInr: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 font-mono font-bold"
                  />
                </div>
                <div>
                  <label className="block font-bold text-stone-600 dark:text-stone-400 mb-1">{tr('MRP (₹)', 'அசல் விலை (₹)')}</label>
                  <input
                    type="number"
                    min="0"
                    value={form.originalPriceInr}
                    onChange={(e) => setForm({ ...form, originalPriceInr: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 font-mono"
                  />
                </div>
              </div>
            )}
          </div>

          {/* Validity Mode: Standard Cycle vs Fixed Global Expiry Date & Promo Code Tick Box */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs p-3 rounded-xl bg-amber-50/70 dark:bg-amber-950/25 border border-amber-200 dark:border-amber-800/50">
            <div>
              <label className="block font-bold text-amber-900 dark:text-amber-300 mb-1">
                {tr('Validity Option', 'செல்லுபடியாகும் முறை')}
              </label>
              <select
                value={form.validityMode}
                onChange={(e) => setForm({
                  ...form,
                  validityMode: e.target.value,
                  fixedExpiryDate: e.target.value === 'fixed_date' ? (form.fixedExpiryDate || '2026-12-31') : '',
                })}
                className="w-full px-3 py-2 rounded-xl border border-amber-300 dark:border-stone-700 bg-white dark:bg-stone-900 font-bold"
              >
                <option value="cycle">{tr('Standard Cycle (From Activation)', 'வழக்கமான காலம் (செயல்படுத்திய நாளிலிருந்து)')}</option>
                <option value="fixed_date">{tr('Fixed End Date (Same for All Users)', 'நிலையான இறுதி தேதி (அனைவருக்கும் ஒரே தேதி)')}</option>
              </select>
            </div>

            {form.validityMode === 'fixed_date' && (
              <div>
                <label className="block font-bold text-amber-900 dark:text-amber-300 mb-1">
                  {tr('Fixed Valid Till Date*', 'நிலையான முடிவு தேதி*')}
                </label>
                <input
                  type="date"
                  required
                  value={form.fixedExpiryDate}
                  onChange={(e) => setForm({ ...form, fixedExpiryDate: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-amber-300 dark:border-stone-700 bg-white dark:bg-stone-900 font-mono font-bold"
                />
              </div>
            )}

            <div className="flex flex-col justify-center gap-2">
              {form.billingCycle !== 'promo_code' && (
                <label className="inline-flex items-center gap-2 font-bold text-stone-700 dark:text-stone-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={Boolean(form.isTrial)}
                    onChange={(e) => setForm({
                      ...form,
                      isTrial: e.target.checked,
                      priceInr: e.target.checked ? '0' : form.priceInr,
                    })}
                    className="w-4 h-4 accent-emerald-600 rounded"
                  />
                  <span>{tr('Mark as One-Time Trial Plan', 'ஒருமுறை இலவச சோதனைத் திட்டம்')}</span>
                </label>
              )}

              <label
                className={`inline-flex items-start gap-2 font-bold rounded-lg px-2.5 py-1.5 border transition-colors ${
                  form.billingCycle === 'promo_code'
                    ? 'bg-emerald-50/90 dark:bg-emerald-950/40 border-emerald-300 dark:border-emerald-700 text-emerald-900 dark:text-emerald-200 cursor-not-allowed'
                    : form.promoCodeApplicable
                    ? 'bg-amber-100/80 dark:bg-amber-950/50 border-amber-400 dark:border-amber-700 text-[#7A1A22] dark:text-amber-200 cursor-pointer'
                    : 'bg-white/80 dark:bg-stone-900/70 border-stone-300 dark:border-stone-700 text-stone-700 dark:text-stone-300 cursor-pointer'
                }`}
              >
                <input
                  type="checkbox"
                  checked={form.billingCycle === 'promo_code' ? true : Boolean(form.promoCodeApplicable)}
                  disabled={form.billingCycle === 'promo_code'}
                  onChange={(e) => setForm({ ...form, promoCodeApplicable: e.target.checked })}
                  className="w-4 h-4 mt-0.5 accent-[#7A1A22] rounded shrink-0"
                />
                <span className="leading-tight">
                  <span className="block">{tr('Promo Code Applicable', 'சலுகைக் குறியீடு (Promo Code) பொருந்தும்')}</span>
                  <span className="block text-[10px] font-medium opacity-80 mt-0.5">
                    {form.billingCycle === 'promo_code'
                      ? tr('Always enabled for Promo Code plans', 'சலுகைக் குறியீடு திட்டங்களுக்கு எப்போதும் செயலில்')
                      : form.promoCodeApplicable
                      ? tr('Users can apply promo codes on this plan', 'பயனர்கள் இத்திட்டத்தில் சலுகைக் குறியீட்டைப் பயன்படுத்தலாம்')
                      : tr('Unticked: No promo code is applicable for this plan', 'டிக் செய்யவில்லை: சலுகைக் குறியீடு பொருந்தாது')}
                  </span>
                </span>
              </label>
            </div>

            {form.validityMode === 'fixed_date' && form.fixedExpiryDate && (
              <div className="sm:col-span-3 text-[11px] font-semibold text-amber-900 dark:text-amber-200">
                ⚠️ {tr(
                  `Strict Fixed Cutoff: This plan will automatically expire after ${form.fixedExpiryDate} (11:59 PM IST) for ALL users, irrespective of when they activated it.`,
                  `கண்டிப்பான கால வரம்பு: பயனர்கள் எப்போது செயல்படுத்தினாலும் ${form.fixedExpiryDate} (இரவு 11:59) பிறகு இந்தத் திட்டம் தானாக முடிவடையும்.`
                )}
              </div>
            )}
          </div>

          <div className="text-xs">
            <label className="block font-bold text-stone-600 dark:text-stone-400 mb-1">
              {tr('Included Features (one per line)', 'திட்ட அம்சங்கள் (ஒவ்வொரு வரியிலும் ஒன்று)')}
            </label>
            <textarea
              rows={3}
              value={form.featuresText}
              onChange={(e) => setForm({ ...form, featuresText: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900"
            />
          </div>

          {/* Plan Activity & Entitlement Controls */}
          <div className="p-3 rounded-xl bg-white/80 dark:bg-stone-900/60 border border-amber-200 dark:border-stone-700 space-y-3 text-xs">
            <div className="font-black text-[#7A1A22] dark:text-amber-300">
              {tr('Plan Activity & Entitlement Controls (Modules, Quotas & Permissions)', 'திட்ட செயல்பாடு & வரம்பு கட்டுப்பாடுகள்')}
            </div>

            <div>
              <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                <span className="text-[11px] font-bold text-stone-600 dark:text-stone-400">
                  {tr('Allowed Platform Features (Select features included in this plan)', 'அனுமதிக்கப்பட்ட தள அம்சங்கள் (திட்டத்தில் சேர்க்க வேண்டியதைத் தேர்ந்தெடுக்கவும்)')}
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setForm({ ...form, entitlements: { ...form.entitlements, allowedModules: MODULE_OPTIONS.map((m) => m.id), allowedSubFeatures: ALL_SUBFEATURE_IDS } })}
                    className="text-[10px] font-bold px-2 py-0.5 rounded bg-amber-100 dark:bg-amber-900/40 text-amber-800 dark:text-amber-300 hover:bg-amber-200 cursor-pointer"
                  >
                    {tr('Select All', 'அனைத்தையும் தேர்ந்தெடு')}
                  </button>
                  <button
                    type="button"
                    onClick={() => setForm({ ...form, entitlements: { ...form.entitlements, allowedModules: ['panchangam'], allowedSubFeatures: ['panchangam.sankalpam', 'panchangam.gocharam', 'panchangam.hora', 'panchangam.moon'] } })}
                    className="text-[10px] font-bold px-2 py-0.5 rounded bg-stone-200 dark:bg-stone-800 text-stone-700 dark:text-stone-300 hover:bg-stone-300 cursor-pointer"
                  >
                    {tr('Clear', 'நீக்கு')}
                  </button>
                </div>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                {MODULE_OPTIONS.map((m) => {
                  const modChecked = (form.entitlements?.allowedModules || []).includes(m.id);
                  const currentSubs = form.entitlements?.allowedSubFeatures || [];
                  const modSubIds = m.subs.map((s) => s.id);
                  return (
                    <div
                      key={m.id}
                      className={`rounded-xl border p-2.5 space-y-2 transition-colors ${
                        modChecked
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
                        </span>
                        <span className="text-[10px] font-bold text-stone-500 dark:text-stone-400">
                          {modSubIds.filter((sf) => currentSubs.includes(sf)).length}/{modSubIds.length}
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

            {/* Quota Limit Basis: Whole Pack (automatic for <= 1 month) vs Per Month / Whole Pack choice (for > 1 month packs) */}
            {isFormMultiMonth ? (
              <div className="p-3 rounded-xl bg-sky-50/70 dark:bg-sky-950/25 border border-sky-200 dark:border-sky-800/60 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[11px] font-extrabold uppercase tracking-wider text-sky-950 dark:text-sky-200">
                    {tr(
                      'Multi-Month Pack Limit Basis — Apply limits Per Month or for Whole Pack?',
                      'பல-மாத தொகுப்பு வரம்பு முறை — மாதம் தோறும் அல்லது முழு தொகுப்பிற்கா?'
                    )}
                  </span>
                  <span className="text-[10px] font-semibold text-sky-700 dark:text-sky-300">
                    {tr('Pack duration > 1 month', 'தொகுப்பு காலம் 1 மாதத்திற்கு மேல்')}
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setForm({ ...form, quotaPeriodMode: 'whole_pack' })}
                    className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                      effectiveQuotaPeriodMode === 'whole_pack'
                        ? 'bg-[#7A1A22] text-amber-50 border-[#7A1A22] shadow-xs'
                        : 'bg-white dark:bg-stone-900 text-stone-700 dark:text-stone-300 border-sky-200 dark:border-stone-700 hover:border-sky-400'
                    }`}
                  >
                    <div className="font-black text-xs">
                      {effectiveQuotaPeriodMode === 'whole_pack' ? '● ' : '○ '}
                      {tr('Whole Pack (Combined Pool)', 'முழு தொகுப்பு (மொத்த வரம்பு)')}
                    </div>
                    <div className={`text-[10px] mt-0.5 ${effectiveQuotaPeriodMode === 'whole_pack' ? 'text-amber-100/90' : 'text-stone-500 dark:text-stone-400'}`}>
                      {tr(
                        'All limits below apply as one shared total across the entire pack duration (no monthly reset).',
                        'கீழே உள்ள வரம்புகள் முழு தொகுப்பு காலத்திற்கும் சேர்த்து ஒரே மொத்த வரம்பாக செயல்படும்.'
                      )}
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => setForm({ ...form, quotaPeriodMode: 'per_month' })}
                    className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                      effectiveQuotaPeriodMode === 'per_month'
                        ? 'bg-[#7A1A22] text-amber-50 border-[#7A1A22] shadow-xs'
                        : 'bg-white dark:bg-stone-900 text-stone-700 dark:text-stone-300 border-sky-200 dark:border-stone-700 hover:border-sky-400'
                    }`}
                  >
                    <div className="font-black text-xs">
                      {effectiveQuotaPeriodMode === 'per_month' ? '● ' : '○ '}
                      {tr('Per Month (Rolling Pack Month — IST)', 'மாதம் தோறும் (தொகுப்பு மாத சுழற்சி — IST)')}
                    </div>
                    <div className={`text-[10px] mt-0.5 ${effectiveQuotaPeriodMode === 'per_month' ? 'text-amber-100/90' : 'text-stone-500 dark:text-stone-400'}`}>
                      {tr(
                        'Limits refresh each rolling month anchored to the user’s activation date (12:00 AM IST).',
                        'பயனர் செயல்படுத்திய தேதியிலிருந்து ஒவ்வொரு தொகுப்பு மாதத்திற்கும் (நள்ளிரவு 12:00 IST) வரம்பு புதுப்பிக்கப்படும்.'
                      )}
                    </div>
                  </button>
                </div>
              </div>
            ) : (
              <div className="px-3 py-2 rounded-xl bg-amber-50/70 dark:bg-amber-950/25 border border-amber-200/80 dark:border-amber-800/50 text-[11px] font-bold text-amber-950 dark:text-amber-200 flex items-center justify-between gap-2">
                <span>
                  {tr(
                    'Pack-Based Limits Active: Since pack duration is ≤ 1 month, all limits below apply strictly to the Whole Pack (no mid-pack calendar reset).',
                    'தொகுப்பு வரம்பு முறை: இந்தத் திட்டம் ≤ 1 மாதம் என்பதால் கீழே உள்ள அனைத்து வரம்புகளும் முழு தொகுப்பிற்கும் நேரடியாகப் பொருந்தும்.'
                  )}
                </span>
                <span className="px-2 py-0.5 rounded-full bg-amber-200/80 dark:bg-amber-900/60 text-[10px] font-black shrink-0">
                  {tr('Whole Pack', 'முழு தொகுப்பு')}
                </span>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
              <div>
                <label className="block text-[11px] font-bold text-stone-600 dark:text-stone-400 mb-1">
                  {isPerMonthForm
                    ? tr('Max Horoscopes / Month (0 = Unlimited)', 'மாத ஜாதக வரம்பு (0 = வரம்பற்றது)')
                    : tr('Max Horoscopes / Pack (0 = Unlimited)', 'தொகுப்பு ஜாதக வரம்பு (0 = வரம்பற்றது)')}
                </label>
                <input
                  type="number"
                  min="0"
                  value={form.entitlements?.maxHoroscopesPerMonth ?? 0}
                  onChange={(e) => setForm({ ...form, entitlements: { ...form.entitlements, maxHoroscopesPerMonth: e.target.value } })}
                  className="w-full px-3 py-1.5 rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 font-mono"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-stone-600 dark:text-stone-400 mb-1">
                  {isPerMonthForm
                    ? tr('Max Matchmaking / Month (0 = Unlimited)', 'மாத பொருத்த வரம்பு (0 = வரம்பற்றது)')
                    : tr('Max Matchmaking / Pack (0 = Unlimited)', 'தொகுப்பு பொருத்த வரம்பு (0 = வரம்பற்றது)')}
                </label>
                <input
                  type="number"
                  min="0"
                  value={form.entitlements?.maxMatchesPerMonth ?? 0}
                  onChange={(e) => setForm({ ...form, entitlements: { ...form.entitlements, maxMatchesPerMonth: e.target.value } })}
                  className="w-full px-3 py-1.5 rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 font-mono"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-stone-600 dark:text-stone-400 mb-1">
                  {isPerMonthForm
                    ? tr('Total Prints Cap / Month (0 = Unlimited)', 'மொத்த மாத அச்சு வரம்பு (0 = வரம்பற்றது)')
                    : tr('Total Prints Cap / Pack (0 = Unlimited)', 'மொத்த தொகுப்பு அச்சு வரம்பு (0 = வரம்பற்றது)')}
                </label>
                <input
                  type="number"
                  min="0"
                  value={form.entitlements?.maxPrintsPerMonth ?? 0}
                  onChange={(e) => setForm({ ...form, entitlements: { ...form.entitlements, maxPrintsPerMonth: e.target.value } })}
                  className="w-full px-3 py-1.5 rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 font-mono"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-stone-600 dark:text-stone-400 mb-1">
                  {tr('Max Vendor Listings (0 = Unlimited)', 'விற்பனையாளர் பொருட்கள் வரம்பு')}
                </label>
                <input
                  type="number"
                  min="0"
                  value={form.entitlements?.maxProductListings ?? 0}
                  onChange={(e) => setForm({ ...form, entitlements: { ...form.entitlements, maxProductListings: e.target.value } })}
                  className="w-full px-3 py-1.5 rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 font-mono"
                />
              </div>
            </div>

            {/* Usage Limits for Medical, 5 Guidances, Numerology, Mana Adi Shastram & Prasannam */}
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
                {FEATURE_LIMIT_FIELDS.map((ff) => (
                  <div key={ff.key}>
                    <label className="block text-[10.5px] font-bold text-stone-700 dark:text-stone-300 mb-0.5 truncate" title={isTa ? ff.ta : ff.en}>
                      {isTa ? ff.ta : ff.en}
                    </label>
                    <input
                      type="number"
                      min="0"
                      value={form.entitlements?.featureLimits?.[ff.key] ?? 0}
                      onChange={(e) => setForm({
                        ...form,
                        entitlements: {
                          ...form.entitlements,
                          featureLimits: {
                            ...DEFAULT_FEATURE_LIMITS,
                            ...(form.entitlements?.featureLimits || {}),
                            [ff.key]: e.target.value,
                          },
                        },
                      })}
                      className="w-full px-2.5 py-1 rounded-lg border border-emerald-300/80 dark:border-stone-700 bg-white dark:bg-stone-900 font-mono text-xs"
                    />
                  </div>
                ))}
              </div>
            </div>

            {/* Individual Limits for Horoscope Specific Features */}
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
                  onClick={() => setForm({
                    ...form,
                    entitlements: {
                      ...form.entitlements,
                      horoscopeFeatureLimits: { ...DEFAULT_HOROSCOPE_FEATURE_LIMITS },
                    },
                  })}
                  className="text-[10px] font-bold px-2 py-0.5 rounded bg-indigo-100 dark:bg-indigo-900/50 text-indigo-800 dark:text-indigo-300 hover:bg-indigo-200 cursor-pointer"
                >
                  {tr('Reset All to 0 (Unlimited)', 'அனைத்தையும் 0 ஆக்கு')}
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2">
                {HOROSCOPE_FEATURE_LIMIT_FIELDS.map((hf) => (
                  <div key={hf.key}>
                    <label className="block text-[10.5px] font-bold text-stone-700 dark:text-stone-300 mb-0.5 truncate" title={isTa ? hf.ta : hf.en}>
                      {isTa ? hf.ta : hf.en}
                    </label>
                    <input
                      type="number"
                      min="0"
                      value={form.entitlements?.horoscopeFeatureLimits?.[hf.key] ?? 0}
                      onChange={(e) => setForm({
                        ...form,
                        entitlements: {
                          ...form.entitlements,
                          horoscopeFeatureLimits: {
                            ...DEFAULT_HOROSCOPE_FEATURE_LIMITS,
                            ...(form.entitlements?.horoscopeFeatureLimits || {}),
                            [hf.key]: e.target.value,
                          },
                        },
                      })}
                      className="w-full px-2.5 py-1 rounded-lg border border-indigo-300/80 dark:border-stone-700 bg-white dark:bg-stone-900 font-mono text-xs"
                    />
                  </div>
                ))}
              </div>
            </div>

            {/* Separate Print Limits per Document Type */}
            <div className="p-3 rounded-xl bg-amber-50/50 dark:bg-stone-900/60 border border-amber-200/80 dark:border-stone-700 space-y-2">
              <div className="text-[11px] font-extrabold uppercase tracking-wider text-amber-900 dark:text-amber-300">
                {isPerMonthForm
                  ? tr('Separate Monthly Print Limits by Report Type (0 = Unlimited)', 'ஒவ்வொரு அச்சு வகைக்குமான தனித்தனி மாத வரம்பு (0 = வரம்பற்றது)')
                  : tr('Separate Pack Print Limits by Report Type (0 = Unlimited)', 'ஒவ்வொரு அச்சு வகைக்குமான தனித்தனி தொகுப்பு வரம்பு (0 = வரம்பற்றது)')}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2">
                {PRINT_LIMIT_FIELDS.map((pf) => (
                  <div key={pf.key}>
                    <label className="block text-[10.5px] font-bold text-stone-600 dark:text-stone-400 mb-0.5 truncate" title={isTa ? pf.ta : pf.en}>
                      {isTa ? pf.ta : pf.en}
                    </label>
                    <input
                      type="number"
                      min="0"
                      value={form.entitlements?.printLimits?.[pf.key] ?? 0}
                      onChange={(e) => setForm({
                        ...form,
                        entitlements: {
                          ...form.entitlements,
                          printLimits: {
                            ...DEFAULT_PRINT_LIMITS,
                            ...(form.entitlements?.printLimits || {}),
                            [pf.key]: e.target.value,
                          },
                        },
                      })}
                      className="w-full px-2.5 py-1 rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 font-mono text-xs"
                    />
                  </div>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap gap-4 pt-1">
              <label className="inline-flex items-center gap-1.5 text-[11px] font-bold cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.entitlements?.allowPdfExport !== false}
                  onChange={(e) => setForm({ ...form, entitlements: { ...form.entitlements, allowPdfExport: e.target.checked } })}
                />
                <span>{tr('Allow A4 PDF Export', 'A4 PDF பதிவிறக்கம்')}</span>
              </label>
              <label className="inline-flex items-center gap-1.5 text-[11px] font-bold cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.entitlements?.allowAiInsights !== false}
                  onChange={(e) => setForm({ ...form, entitlements: { ...form.entitlements, allowAiInsights: e.target.checked } })}
                />
                <span>{tr('Allow AI Insights', 'AI ஆலோசனை')}</span>
              </label>
              <label className="inline-flex items-center gap-1.5 text-[11px] font-bold cursor-pointer">
                <input
                  type="checkbox"
                  checked={Boolean(form.entitlements?.prioritySupport)}
                  onChange={(e) => setForm({ ...form, entitlements: { ...form.entitlements, prioritySupport: e.target.checked } })}
                />
                <span>{tr('Priority Support', 'முன்னுரிமை உதவி')}</span>
              </label>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <div className="flex flex-wrap items-center gap-4">
              <label className="inline-flex items-center gap-2 text-xs font-bold cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.active}
                  onChange={(e) => setForm({ ...form, active: e.target.checked, disabled: e.target.checked ? false : form.disabled })}
                />
                <span>{tr('Plan Active (Usable by All)', 'திட்டம் செயல்பாட்டில் உள்ளது')}</span>
              </label>
              <label className="inline-flex items-center gap-2 text-xs font-bold cursor-pointer text-indigo-800 dark:text-indigo-300">
                <input
                  type="checkbox"
                  checked={form.showOnWebsite !== false}
                  onChange={(e) => setForm({ ...form, showOnWebsite: e.target.checked })}
                />
                <span>{tr('Visible on Website (else Subscription Plans only)', 'இணையதளத்தில் காட்டுக')}</span>
              </label>
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setEditingId(null)}
                className="px-3.5 py-2 rounded-xl border border-stone-300 dark:border-stone-700 text-xs font-bold cursor-pointer"
              >
                {tr('Cancel', 'ரத்து')}
              </button>
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#7A1A22] text-white text-xs font-bold cursor-pointer disabled:opacity-60"
              >
                <Save className="w-3.5 h-3.5" />
                <span>{saving ? tr('Saving...', 'சேமிக்கிறது...') : tr('Save Plan', 'சேமி')}</span>
              </button>
            </div>
          </div>
        </form>
      )}

      {/* Plans Grid */}
      {loading ? (
        <div className="text-center py-8 text-xs text-stone-500">{tr('Loading subscription plans...', 'திட்டங்கள் ஏற்றப்படுகின்றன...')}</div>
      ) : (
        <div
          className={
            visiblePlans.length === 1
              ? 'grid grid-cols-1 max-w-md mx-auto gap-3.5'
              : visiblePlans.length === 2
              ? 'grid grid-cols-1 md:grid-cols-2 max-w-3xl mx-auto gap-3.5'
              : 'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5'
          }
        >
          {visiblePlans.map((plan) => (
            <div
              key={plan.id}
              className={`rounded-2xl border p-4 flex flex-col justify-between gap-3 bg-white dark:bg-[#1E1815] shadow-xs ${
                plan.active !== false
                  ? 'border-amber-200 dark:border-stone-700'
                  : 'border-stone-200 dark:border-stone-800 opacity-70'
              }`}
            >
              <div className="space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-1.5">
                      <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded bg-amber-100 dark:bg-amber-950/60 text-[#7A1A22] dark:text-amber-300">
                        {plan.targetRole}
                      </span>
                      {plan.badge && (
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-emerald-100 dark:bg-emerald-950/50 text-emerald-800 dark:text-emerald-300">
                          {plan.badge}
                        </span>
                      )}
                    </div>
                    <h3 className="text-sm font-black text-slate-900 dark:text-stone-100 mt-1.5">
                      {isTa && plan.nameTa ? plan.nameTa : plan.name}
                    </h3>
                  </div>
                  <div className="flex flex-col items-end gap-1">
                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${
                      plan.active !== false && !plan.disabled
                        ? 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800'
                        : plan.disabled
                        ? 'bg-amber-50 text-amber-800 border-amber-300 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-700'
                        : 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/40 dark:text-rose-300 dark:border-rose-800'
                    }`}>
                      {plan.active !== false && !plan.disabled
                        ? tr('Active', 'செயலில்')
                        : plan.disabled
                        ? tr('Disabled (Existing Users)', 'முடக்கப்பட்டது (நடப்பு பயனர்)')
                        : tr('Paused', 'நிறுத்தம்')}
                    </span>
                    <span className={`text-[9px] font-bold px-2 py-0.5 rounded-full border ${
                      plan.showOnWebsite !== false && plan.active !== false && !plan.disabled
                        ? 'bg-indigo-50 text-indigo-700 border-indigo-200 dark:bg-indigo-950/40 dark:text-indigo-300 dark:border-indigo-800'
                        : 'bg-stone-100 text-stone-500 border-stone-200 dark:bg-stone-800 dark:text-stone-400 dark:border-stone-700'
                    }`}>
                      {plan.showOnWebsite !== false
                        ? tr('Website: Visible', 'இணையம்: தென்படும்')
                        : tr('Portal Plans Only', 'சந்தா பக்கம் மட்டும்')}
                    </span>
                  </div>
                </div>
                {plan.entitlements && (() => {
                  const unitTag = plan.quotaPeriodMode === 'per_month' ? tr('/mo', '/மாதம்') : tr('/pack', '/தொகுப்பு');
                  return (
                  <div className="text-[10px] text-stone-600 dark:text-stone-400 bg-amber-50/60 dark:bg-stone-900/60 border border-amber-200/70 dark:border-stone-800 rounded-lg px-2 py-1 flex flex-wrap gap-x-2 gap-y-0.5">
                    <span className="text-sky-800 dark:text-sky-300 font-bold">
                      {plan.quotaPeriodMode === 'per_month'
                        ? tr('Basis: Per Month', 'முறை: மாதம் தோறும்')
                        : tr('Basis: Whole Pack', 'முறை: முழு தொகுப்பு')}
                    </span>
                    <span><strong>{tr('Modules:', 'பகுதிகள்:')}</strong> {plan.entitlements.allowedModules?.length ?? 14}</span>
                    <span><strong>{tr('Sub-Sections:', 'உட்பிரிவுகள்:')}</strong> {plan.entitlements.allowedSubFeatures?.length ?? ALL_SUBFEATURE_IDS.length}</span>
                    <span><strong>{tr('Matches:', 'பொருத்தம்:')}</strong> {plan.entitlements.maxMatchesPerMonth ? `${plan.entitlements.maxMatchesPerMonth}${unitTag}` : '∞'}</span>
                    <span><strong>{tr('Charts:', 'ஜாதகம்:')}</strong> {plan.entitlements.maxHoroscopesPerMonth ? `${plan.entitlements.maxHoroscopesPerMonth}${unitTag}` : '∞'}</span>
                    <span><strong>{tr('Prints:', 'அச்சு:')}</strong> {plan.entitlements.maxPrintsPerMonth ? `${plan.entitlements.maxPrintsPerMonth}${unitTag}` : '∞'}</span>
                    {FEATURE_LIMIT_FIELDS.filter((ff) => Number(plan.entitlements?.featureLimits?.[ff.key] || 0) > 0).map((ff) => (
                      <span key={`feat-${ff.key}`} className="text-emerald-800 dark:text-emerald-300">
                        <strong>{isTa ? ff.ta : ff.en}:</strong> {plan.entitlements.featureLimits[ff.key]}{unitTag}
                      </span>
                    ))}
                    {HOROSCOPE_FEATURE_LIMIT_FIELDS.filter((hf) => Number(plan.entitlements?.horoscopeFeatureLimits?.[hf.key] || 0) > 0).map((hf) => (
                      <span key={`horo-${hf.key}`} className="text-indigo-800 dark:text-indigo-300">
                        <strong>{isTa ? hf.ta : hf.en}:</strong> {plan.entitlements.horoscopeFeatureLimits[hf.key]}{unitTag}
                      </span>
                    ))}
                    {PRINT_LIMIT_FIELDS.filter((pf) => Number(plan.entitlements?.printLimits?.[pf.key] || 0) > 0).map((pf) => (
                      <span key={pf.key} className="text-amber-800 dark:text-amber-300">
                        <strong>{isTa ? pf.ta : pf.en}:</strong> {plan.entitlements.printLimits[pf.key]}{unitTag}
                      </span>
                    ))}
                    {plan.targetRole === 'vendor' && (
                      <span><strong>{tr('Listings:', 'பொருட்கள்:')}</strong> {plan.entitlements.maxProductListings || '∞'}</span>
                    )}
                    <span><strong>PDF:</strong> {plan.entitlements.allowPdfExport !== false ? '✓' : '✗'}</span>
                  </div>
                  );
                })()}

                <div className="flex flex-wrap items-baseline gap-2">
                  {plan.promoCodeOnly || plan.billingCycle === 'promo_code' ? (
                    <>
                      <span className="inline-flex items-center gap-1.5 text-lg font-black text-emerald-700 dark:text-emerald-300">
                        <Tag className="w-4 h-4" />
                        <span>{tr('Promo Code', 'சலுகைக் குறியீடு')}</span>
                      </span>
                      <span className="text-[10.5px] font-extrabold px-2 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
                        {tr('No Payment Required', 'கட்டணம் தேவையில்லை')}
                      </span>
                    </>
                  ) : (
                    <>
                      <span className="text-2xl font-black text-[#7A1A22] dark:text-amber-300">
                        {Number(plan.priceInr) === 0 ? tr('FREE', 'இலவசம்') : `₹${plan.priceInr}`}
                      </span>
                      {plan.originalPriceInr > plan.priceInr && (
                        <span className="text-xs line-through text-stone-400">₹{plan.originalPriceInr}</span>
                      )}
                      <span className="text-xs font-semibold text-stone-500">
                        {plan.validityMode === 'fixed_date' && plan.fixedExpiryDate
                          ? tr(`Valid till ${plan.fixedExpiryDate}`, `${plan.fixedExpiryDate} வரை`)
                          : plan.billingCycle === 'one_time'
                          ? tr('/ One Time', '/ ஒருமுறை')
                          : `/ ${plan.billingCycle}`}
                      </span>
                    </>
                  )}
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  {plan.promoCodeOnly || plan.billingCycle === 'promo_code' ? (
                    <>
                      <span className="inline-flex items-center gap-1 text-[10.5px] font-mono font-black px-2.5 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-950/60 text-emerald-900 dark:text-emerald-200 border border-emerald-400/80 dark:border-emerald-700">
                        <Tag className="w-3 h-3" />
                        <span>{tr('Code:', 'குறியீடு:')} {plan.promoCode || tr('Not Set', 'அமைக்கப்படவில்லை')}</span>
                      </span>
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-50 dark:bg-amber-950/40 text-amber-900 dark:text-amber-300 border border-amber-200 dark:border-amber-800">
                        {tr('Used:', 'பயன்பாடு:')} {plan.promoCodeUsedCount || 0} / {Number(plan.promoCodeMaxUses) > 0 ? plan.promoCodeMaxUses : '∞'}
                      </span>
                    </>
                  ) : plan.promoCodeApplicable ? (
                    <span className="inline-flex items-center gap-1 text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
                      <Tag className="w-3 h-3" />
                      {tr('Promo Code Applicable ✓', 'சலுகைக் குறியீடு பொருந்தும் ✓')}
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-stone-100 dark:bg-stone-800 text-stone-500 dark:text-stone-400 border border-stone-200 dark:border-stone-700">
                      {tr('Promo Code Not Applicable', 'சலுகைக் குறியீடு பொருந்தாது')}
                    </span>
                  )}
                </div>
                {plan.validityMode === 'fixed_date' && plan.fixedExpiryDate && (
                  <div className="text-[11px] font-bold px-2.5 py-1 rounded-lg bg-amber-50 dark:bg-amber-950/40 border border-amber-300/80 dark:border-amber-800/60 text-amber-900 dark:text-amber-200">
                    📅 {tr(`Fixed Validity for All: Valid till ${plan.fixedExpiryDate}`, `அனைவருக்கும் நிலையான காலம்: ${plan.fixedExpiryDate} வரை`)}
                  </div>
                )}

                <ul className="space-y-1 text-xs text-stone-600 dark:text-stone-300 pt-1 border-t border-stone-100 dark:border-stone-800">
                  {(plan.features || []).map((f, idx) => (
                    <li key={idx} className="flex items-start gap-1.5">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                      <span>{f}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-stone-100 dark:border-stone-800">
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => handleToggleActive(plan)}
                    title={
                      plan.active !== false && !plan.disabled
                        ? tr('Pause: hides plan and stops features immediately for users', 'நிறுத்து: திட்டத்தை மறைத்து பயனர் அம்சங்களை உடனே நிறுத்தும்')
                        : tr('Activate: makes plan active and usable by all', 'செயல்படுத்து: அனைவருக்கும் திட்டத்தை செயல்படுத்தும்')
                    }
                    className={`px-2 py-1 rounded-lg text-[11px] font-bold flex items-center gap-1 border cursor-pointer transition-colors ${
                      plan.active !== false && !plan.disabled
                        ? 'bg-stone-50 dark:bg-stone-900 text-stone-700 dark:text-stone-300 border-stone-200 dark:border-stone-700 hover:bg-rose-50 hover:text-rose-700 hover:border-rose-300'
                        : 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800 hover:bg-emerald-100'
                    }`}
                  >
                    {plan.active !== false && !plan.disabled ? <XCircle className="w-3.5 h-3.5" /> : <CheckCircle2 className="w-3.5 h-3.5" />}
                    <span>{plan.active !== false && !plan.disabled ? tr('Pause', 'நிறுத்து') : tr('Activate', 'செயல்படுத்து')}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleDisablePlan(plan)}
                    title={tr(
                      'Disable Plan: existing activated users keep access until expiry; hidden from website & new subscribers',
                      'திட்டம் முடக்கு: ஏற்கனவே செயல்படுத்திய பயனர்கள் காலாவதியாகும் வரை பயன்படுத்தலாம்; புதியவர்களுக்குத் தெரியாது'
                    )}
                    className={`px-2 py-1 rounded-lg text-[11px] font-bold flex items-center gap-1 border cursor-pointer transition-colors ${
                      plan.disabled
                        ? 'bg-amber-100 dark:bg-amber-900/50 text-amber-900 dark:text-amber-200 border-amber-400 dark:border-amber-600'
                        : 'bg-stone-50 dark:bg-stone-900 text-stone-600 dark:text-stone-400 border-stone-200 dark:border-stone-700 hover:bg-amber-50 hover:text-amber-800 hover:border-amber-300'
                    }`}
                  >
                    <Ban className="w-3.5 h-3.5" />
                    <span>{plan.disabled ? tr('Disabled', 'முடக்கப்பட்டது') : tr('Disable Plan', 'திட்டம் முடக்கு')}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleToggleWebsiteVisible(plan)}
                    title={
                      plan.showOnWebsite !== false
                        ? tr('Visible on Website & Subscription Plans — click to hide from Website', 'இணையதளத்தில் தென்படும் — இணையதளத்தில் மறைக்க அழுத்தவும்')
                        : tr('Hidden on Website (shown in Subscription Plans only) — click to show on Website', 'சந்தா பக்கத்தில் மட்டும் தென்படும் — இணையதளத்தில் காட்ட அழுத்தவும்')
                    }
                    className={`px-2 py-1 rounded-lg text-[11px] font-bold flex items-center gap-1 border cursor-pointer transition-colors ${
                      plan.showOnWebsite !== false
                        ? 'bg-indigo-50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300 border-indigo-200 dark:border-indigo-800 hover:bg-indigo-100'
                        : 'bg-stone-100 dark:bg-stone-800 text-stone-500 dark:text-stone-400 border-stone-300 dark:border-stone-700 hover:bg-indigo-50 hover:text-indigo-700'
                    }`}
                  >
                    {plan.showOnWebsite !== false ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                    <span>{plan.showOnWebsite !== false ? tr('Visible', 'தென்படும்') : tr('Hidden (Web)', 'மறைவு (இணையம்)')}</span>
                  </button>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => openEditForm(plan)}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-100 dark:bg-amber-900/40 text-[#7A1A22] dark:text-amber-300 text-xs font-bold hover:bg-amber-200 cursor-pointer"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    <span>{tr('Edit', 'திருத்து')}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(plan)}
                    className="p-1.5 rounded-lg text-stone-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer"
                    title="Delete"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
