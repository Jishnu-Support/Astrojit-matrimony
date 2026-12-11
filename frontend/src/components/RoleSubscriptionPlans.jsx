import React, { useEffect, useState, useCallback } from 'react';
import TabDisclaimer from './TabDisclaimer';
import {
  CreditCard,
  CheckCircle2,
  Sparkles,
  Crown,
  Calendar,
  ShieldCheck,
  RefreshCw,
  AlertCircle,
  Lock,
  ArrowRight,
  X,
  Tag,
} from 'lucide-react';
import { API } from '../api';
import { useAuth } from '../context/AuthContext';
import { useLang } from '../i18n';

const CYCLE_LABELS = {
  monthly: { en: 'month', ta: 'மாதம்' },
  quarterly: { en: 'quarter', ta: 'காலாண்டு' },
  yearly: { en: 'year', ta: 'ஆண்டு' },
};

export function SubscriptionStatusBanner({ onOpenPlans }) {
  const { role, subscription } = useAuth();
  const { lang, tr } = useLang();
  const isTa = lang === 'ta';

  if (role !== 'astrologer' && role !== 'client') return null;

  const activePlan = subscription?.activePlan || null;
  const isExpired = Boolean(
    subscription?.subscriptionExpiresAt &&
    new Date(subscription.subscriptionExpiresAt).getTime() < Date.now()
  );
  const expiresStr = subscription?.subscriptionExpiresAt
    ? new Date(subscription.subscriptionExpiresAt).toLocaleDateString(isTa ? 'ta-IN' : 'en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      })
    : null;

  if (!activePlan || isExpired) {
    return (
      <div className="mb-4 bg-gradient-to-r from-amber-50 via-orange-50 to-amber-50 dark:from-amber-950/40 dark:via-stone-900 dark:to-amber-950/35 border border-amber-300 dark:border-amber-700/60 rounded-2xl p-3.5 sm:p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-xs">
        <div className="flex items-start gap-3">
          <div className="w-9 h-9 rounded-xl bg-amber-600 text-white flex items-center justify-center shrink-0">
            <Crown className="w-4 h-4" />
          </div>
          <div>
            <div className="text-xs sm:text-sm font-black text-amber-950 dark:text-amber-200">
              {isExpired
                ? tr('Your Subscription Plan Has Expired', 'உங்கள் சந்தாத் திட்டம் காலாவதியாகிவிட்டது')
                : role === 'astrologer'
                ? tr('Activate Your Astrologer Subscription Plan', 'உங்கள் ஜோதிடர் சந்தாத் திட்டத்தை செயல்படுத்துங்கள்')
                : tr('Activate Your Client Subscription Plan', 'உங்கள் வாடிக்கையாளர் சந்தாத் திட்டத்தை செயல்படுத்துங்கள்')}
            </div>
            <p className="text-[11px] sm:text-xs text-amber-900/80 dark:text-stone-300 mt-0.5">
              {tr(
                'Daily Panchangam is free. Subscribe to unlock Horoscope, Matchmaking, Muhurtham, Prasannam, Numerology, Medical Astrology & PDF Print.',
                'தினசரி பஞ்சாங்கம் இலவசம். ஜாதகம், பொருத்தம், முகூர்த்தம், பிரசன்னம், எண் கணிதம் & PDF அச்சு ஆகியவற்றைத் திறக்க சந்தா பெறுங்கள்.'
              )}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onOpenPlans}
          className="shrink-0 inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-amber-600 to-amber-700 hover:from-amber-700 hover:to-amber-800 text-white text-xs font-black shadow-xs transition-all cursor-pointer self-start sm:self-center"
        >
          <CreditCard className="w-3.5 h-3.5" />
          <span>{tr('Choose a Plan', 'திட்டத்தைத் தேர்வு செய்க')}</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>
    );
  }

  return (
    <div className="mb-4 bg-emerald-50/75 dark:bg-emerald-950/25 border border-emerald-200 dark:border-emerald-800/50 rounded-xl px-3.5 py-2 flex flex-wrap items-center justify-between gap-2 text-xs">
      <div className="flex items-center gap-2 text-emerald-900 dark:text-emerald-200 font-bold">
        <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
        <span>
          {tr(`Active Plan: ${activePlan.name}`, `செயலில் உள்ள திட்டம்: ${activePlan.nameTa || activePlan.name}`)}
        </span>
        {expiresStr && (
          <span className="text-[11px] font-medium text-emerald-700 dark:text-emerald-300">
            • {tr(`Valid until ${expiresStr}`, `செல்லுபடியாகும் தேதி: ${expiresStr}`)}
          </span>
        )}
      </div>
      <button
        type="button"
        onClick={onOpenPlans}
        className="text-[11px] font-extrabold text-emerald-800 dark:text-emerald-300 hover:underline cursor-pointer"
      >
        {tr('Manage / Upgrade Plan', 'திட்டத்தை நிர்வகி / மேம்படுத்து')}
      </button>
    </div>
  );
}

export function SubscriptionGateCard({ moduleName, moduleKey, onOpenPlans }) {
  const { requestPlanUpgrade } = useAuth();
  const { lang, tr } = useLang();
  const isTa = lang === 'ta';

  const handleOpen = () => {
    if (requestPlanUpgrade) {
      requestPlanUpgrade(moduleKey || moduleName || '', moduleName || moduleKey || '');
    }
    if (onOpenPlans) onOpenPlans();
  };

  return (
    <div className="bg-white dark:bg-[#1E1815] border-2 border-amber-300/80 dark:border-amber-700/60 rounded-2xl p-6 sm:p-10 text-center max-w-xl mx-auto my-8 shadow-md space-y-4">
      <div className="w-14 h-14 rounded-2xl bg-amber-100 dark:bg-amber-950/60 border border-amber-300 dark:border-amber-700 text-amber-700 dark:text-amber-300 flex items-center justify-center mx-auto">
        <Lock className="w-7 h-7" />
      </div>
      <div className="space-y-1.5">
        <span className="inline-block text-[10px] font-black uppercase tracking-widest px-2.5 py-0.5 rounded-full bg-amber-100 dark:bg-amber-900/50 text-amber-800 dark:text-amber-300">
          {tr('Subscription Required', 'சந்தா தேவை')}
        </span>
        <h3 className="text-lg sm:text-xl font-black text-slate-900 dark:text-stone-100">
          {tr(`Unlock ${moduleName || 'This Feature'}`, `${moduleName || 'இந்த அம்சத்தை'} திறக்கவும்`)}
        </h3>
        <p className="text-xs sm:text-sm text-slate-600 dark:text-stone-400 max-w-md mx-auto leading-relaxed">
          {tr(
            'This module is controlled by Astrojit subscription plans. Subscribe or upgrade to a plan that includes this feature to unlock full access.',
            'இந்தப் பிரிவு அஸ்ட்ரோஜித் சந்தாத் திட்டங்களின் கீழ் உள்ளது. முழு அணுகலைப் பெற இந்த அம்சம் கொண்ட திட்டத்திற்குச் சந்தா பெறவும்.'
          )}
        </p>
      </div>
      <button
        type="button"
        onClick={handleOpen}
        className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-amber-600 to-amber-700 hover:from-amber-700 hover:to-amber-800 text-white font-black text-xs sm:text-sm shadow-sm transition-all cursor-pointer"
      >
        <CreditCard className="w-4 h-4" />
        <span>{tr('View Upgrade Plan', 'மேம்படுத்தல் திட்டங்களைக் காண்க')}</span>
        <ArrowRight className="w-4 h-4" />
      </button>
    </div>
  );
}

export default function RoleSubscriptionPlans() {
  const { role, refreshSubscription, upgradeTarget, clearUpgradeTarget } = useAuth();
  const { lang, tr } = useLang();
  const isTa = lang === 'ta';

  const [plans, setPlans] = useState([]);
  const [mySub, setMySub] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activatingId, setActivatingId] = useState(null);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [couponInput, setCouponInput] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState(null);
  const [couponErr, setCouponErr] = useState('');
  const [checkingCoupon, setCheckingCoupon] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [plansRes, myRes] = await Promise.all([
        API.getSubscriptionPlans(false),
        API.getMySubscription().catch(() => null),
      ]);
      const allPlans = plansRes?.plans || [];
      const filtered = allPlans.filter((p) => {
        if (role === 'astrologer') return p.targetRole === 'astrologer';
        if (role === 'client') return p.targetRole === 'client';
        return true;
      });
      setPlans(filtered);
      setMySub(myRes);
    } catch (err) {
      setError(err.message || tr('Failed to load subscription plans.', 'சந்தாத் திட்டங்களை ஏற்றுவதில் பிழை.'));
    } finally {
      setLoading(false);
    }
  }, [role]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleApplyCoupon = async (e) => {
    e.preventDefault();
    if (!couponInput.trim()) return;
    setCheckingCoupon(true);
    setCouponErr('');
    try {
      const samplePlanId = plans[0]?.id || '';
      const res = await API.validateCoupon(couponInput.trim().toUpperCase(), samplePlanId);
      if (res?.valid && res?.coupon) {
        setAppliedCoupon(res.coupon);
      }
    } catch (err) {
      setAppliedCoupon(null);
      setCouponErr(err.message || tr('Invalid coupon code.', 'தவறான கூப்பன் குறியீடு.'));
    } finally {
      setCheckingCoupon(false);
    }
  };

  const computeCouponPrice = (plan) => {
    const orig = Number(plan.priceInr || 0);
    if (!appliedCoupon) return { orig, final: orig, discount: 0 };
    if (appliedCoupon.targetRole !== 'all' && appliedCoupon.targetRole !== plan.targetRole) {
      return { orig, final: orig, discount: 0 };
    }
    const disc =
      appliedCoupon.discountType === 'flat'
        ? Math.min(orig, Math.max(0, Number(appliedCoupon.discountValue || 0)))
        : Math.round((orig * Math.min(100, Math.max(0, Number(appliedCoupon.discountValue || 0)))) / 100);
    return { orig, final: Math.max(0, orig - disc), discount: disc };
  };

  const handleActivate = async (plan) => {
    setActivatingId(plan.id);
    setError('');
    setMessage('');
    try {
      const res = await API.activateSubscription(plan.id, appliedCoupon?.code || '');
      setMessage(
        tr(
          `Successfully activated ${plan.name}${res?.appliedCouponCode ? ` with coupon ${res.appliedCouponCode}` : ''}! Your subscription is now active.`,
          `${plan.nameTa || plan.name} திட்டம் வெற்றிகரமாக செயல்படுத்தப்பட்டது!`
        )
      );
      if (res?.activePlan) {
        if (refreshSubscription) await refreshSubscription();
        await loadData();
      }
    } catch (err) {
      setError(err.message || tr('Could not activate plan.', 'திட்டத்தை செயல்படுத்த முடியவில்லை.'));
    } finally {
      setActivatingId(null);
    }
  };

  const activePlanId = mySub?.activePlanId || null;
  const activePlan = mySub?.activePlan || null;
  const expiresStr = mySub?.subscriptionExpiresAt
    ? new Date(mySub.subscriptionExpiresAt).toLocaleDateString(isTa ? 'ta-IN' : 'en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      })
    : null;

  return (
    <div className="space-y-5">
      {/* Header & Current Subscription Status */}
      <div className="bg-white dark:bg-[#1E1815] border border-amber-200/80 dark:border-stone-700 rounded-2xl p-5 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-lg sm:text-xl font-black text-slate-900 dark:text-stone-100 flex items-center gap-2">
              <CreditCard className="w-5 h-5 text-amber-600" />
              <span>
                {role === 'astrologer'
                  ? tr('Astrologer Subscription Plans', 'ஜோதிடர் சந்தாத் திட்டங்கள்')
                  : tr('Client Subscription Plans', 'வாடிக்கையாளர் சந்தாத் திட்டங்கள்')}
              </span>
            </h2>
            <p className="text-xs text-slate-500 dark:text-stone-400 mt-0.5">
              {role === 'astrologer'
                ? tr(
                    'Choose a plan to unlock unlimited horoscopes, custom studio printouts, matchmaking & consultations.',
                    'வரம்பற்ற ஜாதகம், தனிப்பயன் அச்சு, திருமணப் பொருத்தம் மற்றும் ஆலோசனைகளைப் பெற திட்டத்தைத் தேர்வு செய்யுங்கள்.'
                  )
                : tr(
                    'Choose a plan to unlock full Thirukanitha horoscopes, 10 Porutham matchmaking, PDFs & priority consultations.',
                    'முழு திருக்கணித ஜாதகம், 10 பொருத்தம், PDF அச்சு மற்றும் ஆலோசனைகளுக்கு உகந்த திட்டத்தைத் தேர்வு செய்யுங்கள்.'
                  )}
            </p>
          </div>
          <button
            type="button"
            onClick={loadData}
            disabled={loading}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-stone-800 hover:bg-slate-200 dark:hover:bg-stone-700 text-xs font-bold text-slate-700 dark:text-stone-200 cursor-pointer self-start"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>{tr('Refresh', 'புதுப்பி')}</span>
          </button>
        </div>

        {/* Active Plan Banner */}
        <div
          className={`rounded-xl border p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
            activePlan
              ? 'bg-emerald-50/80 dark:bg-emerald-950/30 border-emerald-300 dark:border-emerald-800/60'
              : 'bg-amber-50/80 dark:bg-amber-950/25 border-amber-200 dark:border-amber-800/50'
          }`}
        >
          <div className="flex items-start gap-2.5">
            <div
              className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                activePlan
                  ? 'bg-emerald-600 text-white'
                  : 'bg-amber-600 text-white'
              }`}
            >
              {activePlan ? <Crown className="w-4 h-4" /> : <Sparkles className="w-4 h-4" />}
            </div>
            <div>
              <div className="text-xs font-extrabold text-slate-900 dark:text-stone-100 flex items-center gap-2 flex-wrap">
                <span>
                  {activePlan
                    ? tr(`Active Plan: ${activePlan.name}`, `செயலில் உள்ள திட்டம்: ${activePlan.nameTa || activePlan.name}`)
                    : tr('Current Status: Free / Standard Access', 'தற்போதைய நிலை: இலவச / சாதாரண அணுகல்')}
                </span>
                {activePlan?.badge && (
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-emerald-600 text-white">
                    {activePlan.badge}
                  </span>
                )}
              </div>
              <div className="text-[11px] text-slate-600 dark:text-stone-300 mt-0.5 flex flex-wrap items-center gap-3">
                {expiresStr && (
                  <span className="inline-flex items-center gap-1">
                    <Calendar className="w-3 h-3" />
                    {tr(`Valid until ${expiresStr}`, `செல்லுபடியாகும் தேதி: ${expiresStr}`)}
                  </span>
                )}
                {mySub?.usageThisMonth && (
                  <span>
                    {tr(
                      `This Month: ${mySub.usageThisMonth.horoscopes || 0} Horoscopes • ${mySub.usageThisMonth.matches || 0} Matches`,
                      `இந்த மாதம்: ${mySub.usageThisMonth.horoscopes || 0} ஜாதகங்கள் • ${mySub.usageThisMonth.matches || 0} பொருத்தங்கள்`
                    )}
                  </span>
                )}
              </div>
            </div>
          </div>

          {activePlan && (
            <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-white dark:bg-stone-900 border border-emerald-300 dark:border-emerald-700 text-emerald-700 dark:text-emerald-300 text-[11px] font-bold self-start sm:self-center">
              <ShieldCheck className="w-3.5 h-3.5" />
              {tr('Subscribed', 'சந்தா செயலில்')}
            </span>
          )}
        </div>

        {message && (
          <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-300 dark:border-emerald-700 text-xs font-bold text-emerald-800 dark:text-emerald-200 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{message}</span>
          </div>
        )}
        {error && (
          <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-300 dark:border-rose-800 text-xs font-bold text-rose-800 dark:text-rose-200 flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
            <span>{error}</span>
          </div>
        )}
        {upgradeTarget && (
          <div className="p-3.5 rounded-xl bg-amber-50 dark:bg-amber-950/40 border-2 border-amber-400 dark:border-amber-600 text-xs font-bold text-amber-950 dark:text-amber-100 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <Sparkles className="w-4 h-4 text-amber-600 shrink-0" />
              <span>
                {tr(
                  `Upgrade Required to Unlock "${upgradeTarget.label}": Highlighted plans below include this feature.`,
                  `"${upgradeTarget.label}" அம்சத்தைத் திறக்க மேம்படுத்தல் தேவை: கீழே சிறப்பிக்கப்பட்ட திட்டங்கள் இந்த அம்சத்தை உள்ளடக்கியுள்ளன.`
                )}
              </span>
            </div>
            <button
              type="button"
              onClick={clearUpgradeTarget}
              className="p-1 rounded-lg hover:bg-amber-200/60 dark:hover:bg-amber-900/50 text-amber-800 dark:text-amber-300 shrink-0 cursor-pointer"
              title={tr('Dismiss', 'மூடு')}
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Promo / Coupon Code Bar */}
        <form onSubmit={handleApplyCoupon} className="flex flex-col sm:flex-row sm:items-center gap-2 pt-2 border-t border-slate-100 dark:border-stone-800">
          <div className="flex items-center gap-1.5 text-xs font-bold text-slate-700 dark:text-stone-300 shrink-0">
            <Tag className="w-3.5 h-3.5 text-amber-600" />
            <span>{tr('Promo / Coupon Code:', 'கூப்பன் குறியீடு:')}</span>
          </div>
          <div className="flex items-center gap-2 flex-1 max-w-sm">
            <input
              type="text"
              value={couponInput}
              onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
              placeholder="e.g. LAUNCH20"
              className="flex-1 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-stone-700 bg-slate-50 dark:bg-stone-900 text-xs font-mono font-bold uppercase text-slate-900 dark:text-stone-100 focus:outline-none focus:ring-2 focus:ring-amber-500/40"
            />
            <button
              type="submit"
              disabled={checkingCoupon || !couponInput.trim()}
              className="px-3.5 py-1.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-black cursor-pointer disabled:opacity-50"
            >
              {checkingCoupon ? '...' : tr('Apply', 'பயன்படுத்து')}
            </button>
            {appliedCoupon && (
              <button
                type="button"
                onClick={() => { setAppliedCoupon(null); setCouponInput(''); setCouponErr(''); }}
                className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 cursor-pointer"
                title="Remove Coupon"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
          {appliedCoupon && (
            <span className="text-[11px] font-extrabold text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 px-2.5 py-1 rounded-lg">
              ✓ {appliedCoupon.code} ({appliedCoupon.discountType === 'flat' ? `₹${appliedCoupon.discountValue}` : `${appliedCoupon.discountValue}%`} OFF)
            </span>
          )}
          {couponErr && (
            <span className="text-[11px] font-bold text-rose-600 dark:text-rose-400">{couponErr}</span>
          )}
        </form>
      </div>

      {/* Plans Grid */}
      {loading ? (
        <div className="bg-white dark:bg-[#1E1815] border border-slate-200 dark:border-stone-700 rounded-2xl p-10 text-center text-xs font-bold text-slate-500">
          {tr('Loading subscription plans...', 'சந்தாத் திட்டங்கள் ஏற்றப்படுகின்றன...')}
        </div>
      ) : plans.length === 0 ? (
        <div className="bg-white dark:bg-[#1E1815] border border-slate-200 dark:border-stone-700 rounded-2xl p-8 text-center text-xs text-slate-500">
          {tr('No subscription plans configured for your role yet.', 'உங்கள் பிரிவிற்கான சந்தாத் திட்டங்கள் இன்னும் அமைக்கப்படவில்லை.')}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {plans.map((plan) => {
            const isCurrent = activePlanId === plan.id;
            const cycle = CYCLE_LABELS[plan.billingCycle] || CYCLE_LABELS.monthly;
            const hasDiscount = Number(plan.originalPriceInr) > Number(plan.priceInr);
            const savePct = hasDiscount
              ? Math.round(((plan.originalPriceInr - plan.priceInr) / plan.originalPriceInr) * 100)
              : 0;
            const ent = plan.entitlements || {};
            const doesPlanUnlock = (() => {
              const targetKey = upgradeTarget?.key;
              if (!targetKey) return false;
              const mods = ent.allowedModules;
              const subs = ent.allowedSubFeatures;
              if (targetKey.includes('.')) {
                if (Array.isArray(subs)) return subs.includes(targetKey);
                const parentMod = targetKey.split('.')[0];
                if (Array.isArray(mods)) return mods.includes(parentMod);
                return true;
              }
              if (Array.isArray(mods)) return mods.includes(targetKey);
              return true;
            })();
            const isRecommendedUpgrade = Boolean(upgradeTarget?.key && !isCurrent && doesPlanUnlock);

            return (
              <div
                key={plan.id}
                className={`rounded-2xl border p-5 flex flex-col justify-between transition-all shadow-xs ${
                  isCurrent
                    ? 'bg-emerald-50/50 dark:bg-emerald-950/25 border-emerald-500 dark:border-emerald-500 ring-2 ring-emerald-500/30 shadow-md'
                    : isRecommendedUpgrade
                    ? 'bg-amber-50/50 dark:bg-amber-950/20 border-amber-500 dark:border-amber-500 ring-2 ring-amber-500/35 shadow-md'
                    : 'bg-white dark:bg-[#1E1815] border-amber-200/80 dark:border-stone-700 hover:border-amber-400 dark:hover:border-amber-600 hover:shadow-md'
                }`}
              >
                <div className="space-y-3">
                  {(isCurrent || isRecommendedUpgrade) && (
                    <div className="flex flex-wrap items-center gap-1.5">
                      {isCurrent && (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-black bg-emerald-600 text-white shadow-xs">
                          <CheckCircle2 className="w-3 h-3" />
                          <span>{tr('Current Active Plan', 'தற்போதைய செயலில் உள்ள திட்டம்')}</span>
                        </span>
                      )}
                      {isRecommendedUpgrade && (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-black bg-amber-600 text-white shadow-xs">
                          <Sparkles className="w-3 h-3" />
                          <span>{tr(`Unlocks ${upgradeTarget.label}`, `${upgradeTarget.label} திறக்கும்`)}</span>
                        </span>
                      )}
                    </div>
                  )}
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="text-[10px] font-extrabold uppercase tracking-wider text-amber-700 dark:text-amber-400">
                        {plan.targetRole} • {isTa ? cycle.ta : cycle.en}
                      </span>
                      <h3 className="text-base font-black text-slate-900 dark:text-stone-100 mt-0.5">
                        {isTa && plan.nameTa ? plan.nameTa : plan.name}
                      </h3>
                    </div>
                    {plan.badge && (
                      <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black bg-amber-100 dark:bg-amber-900/50 text-amber-900 dark:text-amber-300 border border-amber-300/70 dark:border-amber-700 shrink-0">
                        {plan.badge}
                      </span>
                    )}
                  </div>

                  {/* Price */}
                  {(() => {
                    const cp = computeCouponPrice(plan);
                    return (
                      <div className="flex items-baseline gap-2 pt-1 flex-wrap">
                        <span className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-stone-50">
                          ₹{Number(cp.final).toLocaleString('en-IN')}
                        </span>
                        <span className="text-xs text-slate-500 dark:text-stone-400 font-semibold">
                          / {isTa ? cycle.ta : cycle.en}
                        </span>
                        {cp.discount > 0 ? (
                          <>
                            <span className="text-xs text-slate-400 line-through">
                              ₹{Number(cp.orig).toLocaleString('en-IN')}
                            </span>
                            <span className="text-[10px] font-extrabold text-emerald-700 dark:text-emerald-400 bg-emerald-100 dark:bg-emerald-950/50 px-1.5 py-0.5 rounded">
                              -₹{cp.discount} ({appliedCoupon.code})
                            </span>
                          </>
                        ) : hasDiscount ? (
                          <>
                            <span className="text-xs text-slate-400 line-through">
                              ₹{Number(plan.originalPriceInr).toLocaleString('en-IN')}
                            </span>
                            <span className="text-[10px] font-extrabold text-emerald-700 dark:text-emerald-400 bg-emerald-100 dark:bg-emerald-950/50 px-1.5 py-0.5 rounded">
                              -{savePct}%
                            </span>
                          </>
                        ) : null}
                      </div>
                    );
                  })()}

                  {/* Features List */}
                  <ul className="space-y-2 pt-2 border-t border-slate-100 dark:border-stone-800 text-xs text-slate-700 dark:text-stone-300">
                    {(plan.features || []).map((feat, idx) => (
                      <li key={idx} className="flex items-start gap-2">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                        <span>{feat}</span>
                      </li>
                    ))}
                  </ul>

                  {/* Entitlements Chips */}
                  <div className="flex flex-wrap gap-1.5 pt-2">
                    <span className="px-2 py-0.5 rounded-md bg-slate-100 dark:bg-stone-800 text-[10px] font-bold text-slate-700 dark:text-stone-300">
                      {ent.maxHoroscopesPerMonth > 0
                        ? `${ent.maxHoroscopesPerMonth} ${tr('Horoscopes/mo', 'ஜாதகம்/மாதம்')}`
                        : tr('Unlimited Horoscopes', 'வரம்பற்ற ஜாதகம்')}
                    </span>
                    <span className="px-2 py-0.5 rounded-md bg-slate-100 dark:bg-stone-800 text-[10px] font-bold text-slate-700 dark:text-stone-300">
                      {ent.maxMatchesPerMonth > 0
                        ? `${ent.maxMatchesPerMonth} ${tr('Matches/mo', 'பொருத்தம்/மாதம்')}`
                        : tr('Unlimited Matches', 'வரம்பற்ற பொருத்தம்')}
                    </span>
                    {ent.allowPdfExport !== false && (
                      <span className="px-2 py-0.5 rounded-md bg-amber-50 dark:bg-amber-950/40 text-[10px] font-bold text-amber-800 dark:text-amber-300">
                        {tr('A4 PDF Export', 'A4 PDF அச்சு')}
                      </span>
                    )}
                  </div>
                </div>

                <div className="pt-4 mt-4 border-t border-slate-100 dark:border-stone-800">
                  {isCurrent ? (
                    <button
                      type="button"
                      disabled
                      className="w-full py-2.5 rounded-xl bg-emerald-100 dark:bg-emerald-900/40 text-emerald-800 dark:text-emerald-200 font-black text-xs flex items-center justify-center gap-1.5 cursor-default"
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      <span>{tr('Current Active Plan', 'தற்போதைய திட்டம்')}</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={activatingId === plan.id}
                      onClick={() => handleActivate(plan)}
                      className="w-full py-2.5 rounded-xl bg-gradient-to-r from-amber-600 to-amber-700 hover:from-amber-700 hover:to-amber-800 text-white font-black text-xs shadow-sm transition-all flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-60"
                    >
                      <Sparkles className={`w-3.5 h-3.5 ${activatingId === plan.id ? 'animate-spin' : ''}`} />
                      <span>
                        {activatingId === plan.id
                          ? tr('Activating...', 'செயல்படுத்துகிறது...')
                          : activePlanId
                          ? tr('Switch to This Plan', 'இந்தத் திட்டத்திற்கு மாறுக')
                          : tr('Subscribe Now', 'இப்போது சந்தா பெறுக')}
                      </span>
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
      <TabDisclaimer variant="subscription" />
    </div>
  );
}
