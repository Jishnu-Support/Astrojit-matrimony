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
  Printer,
} from 'lucide-react';
import { API } from '../api';
import { useAuth } from '../context/AuthContext';
import { useLang } from '../i18n';

const CYCLE_LABELS = {
  promo_code: { en: 'promo code', ta: 'சலுகைக் குறியீடு' },
  trial: { en: 'trial', ta: 'சோதனை' },
  monthly: { en: 'month', ta: 'மாதம்' },
  quarterly: { en: 'quarter', ta: 'காலாண்டு' },
  yearly: { en: 'year', ta: 'ஆண்டு' },
  one_time: { en: 'one time', ta: 'ஒருமுறை' },
};

function isPromoCodeOnlyPlan(plan) {
  return Boolean(plan && (plan.billingCycle === 'promo_code' || plan.promoCodeOnly === true));
}

function isPromoCodeApplicableForPlan(plan) {
  if (!plan) return false;
  if (isPromoCodeOnlyPlan(plan)) return true;
  return Boolean(plan.promoCodeApplicable);
}

function formatFixedDateLabel(dateStr) {
  if (!dateStr || !/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return dateStr || '';
  const d = new Date(`${dateStr}T00:00:00`);
  if (Number.isNaN(d.getTime())) return dateStr;
  return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
}

function isFixedPlanExpired(plan) {
  if (plan?.validityMode !== 'fixed_date' || !plan?.fixedExpiryDate) return false;
  const endMs = new Date(`${plan.fixedExpiryDate}T23:59:59+05:30`).getTime();
  return Number.isFinite(endMs) && Date.now() > endMs;
}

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

function formatUntilShortDate(iso, isTa) {
  if (!iso) return isTa ? 'டிசம்பர் 31 வரை' : 'until 31st Dec';
  const d = new Date(`${String(iso).slice(0, 10)}T00:00:00`);
  if (Number.isNaN(d.getTime())) return isTa ? 'டிசம்பர் 31 வரை' : 'until 31st Dec';
  const day = d.getDate();
  const ord = (day % 10 === 1 && day !== 11) ? 'st' : (day % 10 === 2 && day !== 12) ? 'nd' : (day % 10 === 3 && day !== 13) ? 'rd' : 'th';
  const mon = d.toLocaleDateString('en-IN', { month: 'short' });
  return isTa ? `${mon} ${day} வரை` : `until ${day}${ord} ${mon}`;
}

export default function RoleSubscriptionPlans() {
  const { user, role, refreshSubscription, upgradeTarget, clearUpgradeTarget } = useAuth();
  const { lang, tr } = useLang();
  const isTa = lang === 'ta';

  const [plans, setPlans] = useState([]);
  const [mySub, setMySub] = useState(null);
  const [myPayments, setMyPayments] = useState([]);
  const [checkoutSession, setCheckoutSession] = useState(null);
  const [selectedPayMethod, setSelectedPayMethod] = useState('upi');
  const [upiId, setUpiId] = useState('');
  const [cardName, setCardName] = useState('');
  const [cardNumber, setCardNumber] = useState('');
  const [cardExpiry, setCardExpiry] = useState('');
  const [cardCvv, setCardCvv] = useState('');
  const [selectedBank, setSelectedBank] = useState('State Bank of India');
  const [checkoutErr, setCheckoutErr] = useState('');
  const [checkoutReceipt, setCheckoutReceipt] = useState(null);
  const [verifyingOrder, setVerifyingOrder] = useState(false);
  const [loading, setLoading] = useState(true);
  const [activatingId, setActivatingId] = useState(null);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [couponInput, setCouponInput] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState(null);
  const [couponErr, setCouponErr] = useState('');
  const [checkingCoupon, setCheckingCoupon] = useState(false);
  const [modalCouponInput, setModalCouponInput] = useState('');
  const [modalCheckingCoupon, setModalCheckingCoupon] = useState(false);
  const [modalCouponMsg, setModalCouponMsg] = useState('');

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [plansRes, myRes, payRes] = await Promise.all([
        API.getSubscriptionPlans(false),
        API.getMySubscription().catch(() => null),
        API.getMyPayments().catch(() => ({ payments: [] })),
      ]);
      const allPlans = plansRes?.plans || [];
      const filtered = allPlans.filter((p) => {
        if (role === 'astrologer') return p.targetRole === 'astrologer';
        if (role === 'client') return p.targetRole === 'client';
        return true;
      });
      // If user has an active Disabled plan (grandfathered until expiry), show it ONLY to them here
      const myActivePlan = myRes?.activePlan;
      if (myActivePlan && !myRes?.expired && !filtered.some((p) => p.id === myActivePlan.id)) {
        filtered.unshift(myActivePlan);
      }
      setPlans(filtered);
      setMySub(myRes);
      setMyPayments((payRes?.payments || []).filter((p) => p.purpose === 'subscription').slice(0, 6));
    } catch (err) {
      setError(err.message || tr('Failed to load subscription plans.', 'சந்தாத் திட்டங்களை ஏற்றுவதில் பிழை.'));
    } finally {
      setLoading(false);
    }
  }, [role]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // Auto-verify returning hosted payment checkout (?hdfc_order_id=AJ_SUB_...)
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const returningOrderId = params.get('hdfc_order_id') || params.get('order_id');
    if (!returningOrderId || !returningOrderId.startsWith('AJ_SUB_')) return;

    (async () => {
      setVerifyingOrder(true);
      setError('');
      try {
        const vRes = await API.verifyHdfcPayment(returningOrderId);
        if (vRes?.paid) {
          setMessage(
            tr(
              `Payment confirmed (Order ${returningOrderId})! Your subscription plan is now active.`,
              `கட்டணம் உறுதிசெய்யப்பட்டது (ஆர்டர் ${returningOrderId})! உங்கள் சந்தா திட்டம் செயல்படுத்தப்பட்டது.`
            )
          );
          if (refreshSubscription) await refreshSubscription();
          await loadData();
        } else {
          setError(tr(`Payment could not be completed (status: ${vRes?.status || 'pending'}).`, `கட்டணம் நிறைவடையவில்லை.`));
        }
      } catch (err) {
        setError(err.message || tr('Failed to verify payment.', 'கட்டணத்தை சரிபார்க்க முடியவில்லை.'));
      } finally {
        setVerifyingOrder(false);
        params.delete('hdfc_order_id');
        params.delete('order_id');
        const cleanUrl = `${window.location.pathname}${params.toString() ? `?${params.toString()}` : ''}${window.location.hash}`;
        window.history.replaceState({}, '', cleanUrl);
      }
    })();
  }, [loadData, refreshSubscription]);

  const anyPromoApplicablePlan = plans.some((p) => isPromoCodeApplicableForPlan(p));

  const handleApplyCoupon = async (e) => {
    e.preventDefault();
    if (!couponInput.trim()) return;
    setCheckingCoupon(true);
    setCouponErr('');
    try {
      if (!anyPromoApplicablePlan) {
        setAppliedCoupon(null);
        setCouponErr(tr('No active plans accept promo codes.', 'தற்போதைய திட்டங்களுக்கு சலுகைக் குறியீடு பொருந்தாது.'));
        return;
      }
      // Pass empty planId so backend strictly checks plan-defined promo codes first, then general coupons
      const res = await API.validateCoupon(couponInput.trim().toUpperCase(), '');
      if (res?.valid && res?.coupon) {
        setAppliedCoupon(res.coupon);
      }
    } catch (err) {
      setAppliedCoupon(null);
      setCouponErr(err.message || tr('Invalid promo code.', 'தவறான சலுகைக் குறியீடு.'));
    } finally {
      setCheckingCoupon(false);
    }
  };

  const computeCouponPrice = (plan) => {
    if (isPromoCodeOnlyPlan(plan)) {
      const exactPackMatch = Boolean(appliedCoupon && appliedCoupon.restrictedPlanId === plan.id);
      return { orig: 0, final: 0, discount: 0, promoOnly: true, promoReady: exactPackMatch };
    }
    const orig = Number(plan.priceInr || 0);
    if (!appliedCoupon || !isPromoCodeApplicableForPlan(plan)) {
      return { orig, final: orig, discount: 0, promoOnly: false, promoReady: false };
    }
    // Pack-specific promo code must never discount unrelated paid plans
    if (appliedCoupon.restrictedPlanId && appliedCoupon.restrictedPlanId !== plan.id) {
      return { orig, final: orig, discount: 0, promoOnly: false, promoReady: false };
    }
    if (appliedCoupon.targetRole !== 'all' && appliedCoupon.targetRole !== plan.targetRole) {
      return { orig, final: orig, discount: 0, promoOnly: false, promoReady: false };
    }
    const disc =
      appliedCoupon.discountType === 'flat'
        ? Math.min(orig, Math.max(0, Number(appliedCoupon.discountValue || 0)))
        : Math.round((orig * Math.min(100, Math.max(0, Number(appliedCoupon.discountValue || 0)))) / 100);
    return { orig, final: Math.max(0, orig - disc), discount: disc, promoOnly: false, promoReady: true };
  };

  const handleActivate = async (plan) => {
    setError('');
    setMessage('');
    const promoOnly = isPromoCodeOnlyPlan(plan);
    const promoAllowed = isPromoCodeApplicableForPlan(plan);
    const matchingTopCoupon = promoOnly
      ? (appliedCoupon && appliedCoupon.restrictedPlanId === plan.id ? appliedCoupon.code : '')
      : promoAllowed &&
        appliedCoupon &&
        (!appliedCoupon.restrictedPlanId || appliedCoupon.restrictedPlanId === plan.id) &&
        (appliedCoupon.targetRole === 'all' || appliedCoupon.targetRole === plan.targetRole)
      ? appliedCoupon.code
      : '';

    // Promo-Code-Only plan without a pre-applied top-bar promo code:
    // Open clean Promo Code Unlock modal directly (NO pricing & NO payment gateway session!)
    if (promoOnly && !matchingTopCoupon) {
      setCheckoutErr('');
      setCheckoutReceipt(null);
      setModalCouponInput('');
      setModalCouponMsg('');
      setCheckoutSession({
        promoOnlyModal: true,
        orderId: '',
        plan,
        planId: plan.id,
        planName: plan.name,
        planNameTa: plan.nameTa || plan.name,
        billingCycle: 'promo_code',
        originalAmountInr: 0,
        discountInr: 0,
        amountInr: 0,
        appliedCouponCode: '',
      });
      return;
    }

    setActivatingId(plan.id);
    try {
      const returnUrl = `${window.location.origin}${window.location.pathname}`;
      const res = await API.createSubscriptionHdfcCheckout(plan.id, matchingTopCoupon, returnUrl);

      if (res?.freeActivated) {
        setMessage(
          tr(
            `Successfully activated ${plan.name}${res?.appliedCouponCode ? ` with promo code ${res.appliedCouponCode}` : ''}! Your subscription is now active.`,
            `${plan.nameTa || plan.name} திட்டம் வெற்றிகரமாக செயல்படுத்தப்பட்டது!`
          )
        );
        if (refreshSubscription) await refreshSubscription();
        await loadData();
        return;
      }

      if (res?.paymentUrl && !res?.sandboxMock) {
        // Redirect directly to live hosted payment gateway
        window.location.href = res.paymentUrl;
        return;
      }

      // Open clean branded Astrojit Secure Checkout modal
      setSelectedPayMethod('upi');
      setUpiId('');
      setCardName('');
      setCardNumber('');
      setCardExpiry('');
      setCardCvv('');
      setSelectedBank('State Bank of India');
      setCheckoutErr('');
      setCheckoutReceipt(null);
      setModalCouponInput(promoAllowed ? matchingTopCoupon : '');
      setModalCouponMsg('');
      setCheckoutSession({
        ...res,
        promoOnlyModal: false,
        plan,
        planId: plan.id,
        planName: plan.name,
        planNameTa: plan.nameTa || plan.name,
        originalAmountInr: Number(plan.priceInr || res?.amountInr || 0),
        discountInr: Number(res?.discountInr || 0),
        appliedCouponCode: promoAllowed ? (res?.appliedCouponCode || matchingTopCoupon) : '',
      });
    } catch (err) {
      setError(err.message || tr('Could not initiate plan activation.', 'திட்டத்தைத் தொடங்க முடியவில்லை.'));
    } finally {
      setActivatingId(null);
    }
  };

  const handleApplyModalCoupon = async () => {
    const code = modalCouponInput.trim().toUpperCase();
    if (!code || !checkoutSession?.plan) return;
    if (!isPromoCodeApplicableForPlan(checkoutSession.plan)) {
      setCheckoutErr(tr('Promo codes are not applicable for this plan.', 'இந்தத் திட்டத்திற்கு சலுகைக் குறியீடு பொருந்தாது.'));
      return;
    }
    setModalCheckingCoupon(true);
    setCheckoutErr('');
    setModalCouponMsg('');
    try {
      const res = await API.validateCoupon(code, checkoutSession.plan.id);
      if (res?.valid && res?.coupon) {
        const c = res.coupon;
        setAppliedCoupon(c);
        setCouponInput(c.code);
        if (isPromoCodeOnlyPlan(checkoutSession.plan)) {
          setCheckoutSession((prev) =>
            prev
              ? {
                  ...prev,
                  appliedCouponCode: c.code,
                  discountInr: 0,
                  amountInr: 0,
                }
              : prev
          );
          setModalCouponMsg(
            tr(
              `Promo code "${c.code}" verified! Click below to activate immediately (no payment required).`,
              `"${c.code}" குறியீடு சரிபார்க்கப்பட்டது! கட்டணமின்றி உடனே செயல்படுத்த கீழே அழுத்தவும்.`
            )
          );
          return;
        }
        const orig = Number(checkoutSession.plan.priceInr || checkoutSession.originalAmountInr || 0);
        const disc =
          c.discountType === 'flat'
            ? Math.min(orig, Math.max(0, Number(c.discountValue || 0)))
            : Math.round((orig * Math.min(100, Math.max(0, Number(c.discountValue || 0)))) / 100);
        const newFinal = Math.max(0, orig - disc);
        setCheckoutSession((prev) =>
          prev
            ? {
                ...prev,
                appliedCouponCode: c.code,
                discountInr: disc,
                amountInr: newFinal,
              }
            : prev
        );
        setModalCouponMsg(
          newFinal <= 0
            ? tr(`Promo code "${c.code}" applied — Pack unlocked for FREE! Click below to activate.`, `"${c.code}" குறியீடு பயன்படுத்தப்பட்டது — இலவசமாகத் திறக்கப்பட்டது!`)
            : tr(`Promo code "${c.code}" applied (-₹${disc}).`, `"${c.code}" குறியீடு பயன்படுத்தப்பட்டது (-₹${disc}).`)
        );
      } else {
        setCheckoutErr(res?.error || tr('Invalid promo code.', 'தவறான சலுகைக் குறியீடு.'));
      }
    } catch (err) {
      setCheckoutErr(err.message || tr('Invalid or expired promo code.', 'சலுகைக் குறியீடு தவறானது அல்லது காலாவதியானது.'));
    } finally {
      setModalCheckingCoupon(false);
    }
  };

  const handleRedeemModalPromo = async () => {
    if (!checkoutSession?.plan) return;
    const isPromoOnly = isPromoCodeOnlyPlan(checkoutSession.plan);
    const code = (modalCouponInput || checkoutSession.appliedCouponCode || '').trim().toUpperCase();
    if (!code) {
      setCheckoutErr(tr('Please enter a valid Promo Code to unlock this plan.', 'இந்தத் திட்டத்தைத் திறக்க சரியான சலுகைக் குறியீட்டை உள்ளிடவும்.'));
      return;
    }
    if (!isPromoOnly && Number(checkoutSession.amountInr) > 0) {
      setCheckoutErr(
        tr(
          'Please complete payment or apply a 100% discount promo code to activate for free.',
          'கட்டணம் செலுத்தவும் அல்லது 100% சலுகைக் குறியீட்டை உள்ளிடவும்.'
        )
      );
      return;
    }
    setVerifyingOrder(true);
    setCheckoutErr('');
    try {
      const returnUrl = `${window.location.origin}${window.location.pathname}`;
      const res = await API.createSubscriptionHdfcCheckout(checkoutSession.plan.id, code, returnUrl);
      if (res?.freeActivated) {
        setCheckoutReceipt({
          orderId: checkoutSession.orderId || `PROMO_${Date.now().toString().slice(-6)}`,
          transactionId: `PROMO_${code}`,
          planName: isTa ? (checkoutSession.planNameTa || checkoutSession.planName) : checkoutSession.planName,
          amountInr: 0,
          promoOnly: isPromoOnly,
          methodSummary: `Promo Code (${code})`,
          paidAt: new Date().toLocaleString(isTa ? 'ta-IN' : 'en-IN'),
        });
        setMessage(
          tr(
            `Successfully activated ${checkoutSession.planName} with promo code ${code}!`,
            `${checkoutSession.planNameTa || checkoutSession.planName} திட்டம் "${code}" குறியீட்டுடன் செயல்படுத்தப்பட்டது!`
          )
        );
        if (refreshSubscription) await refreshSubscription();
        await loadData();
      } else {
        setCheckoutErr(tr('Promo code did not unlock the pack for free. Please verify the code.', 'சலுகைக் குறியீட்டை சரிபார்க்கவும்.'));
      }
    } catch (err) {
      setCheckoutErr(err.message || tr('Could not redeem promo code.', 'சலுகைக் குறியீட்டைப் பயன்படுத்த முடியவில்லை.'));
    } finally {
      setVerifyingOrder(false);
    }
  };

  const handleCompleteCheckout = async () => {
    if (!checkoutSession?.orderId) return;
    setCheckoutErr('');

    // Validate selected payment method inputs cleanly before processing
    if (selectedPayMethod === 'upi') {
      const cleanUpi = upiId.trim();
      if (!cleanUpi || !/^[\w.\-]{2,}@[a-zA-Z]{2,}$/.test(cleanUpi)) {
        setCheckoutErr(tr('Please enter a valid UPI ID (e.g., name@okaxis or mobile@ybl).', 'சரியான UPI ID-ஐ உள்ளிடவும் (எ.கா: name@okaxis).'));
        return;
      }
    } else if (selectedPayMethod === 'card') {
      const digits = cardNumber.replace(/\D/g, '');
      if (!cardName.trim()) {
        setCheckoutErr(tr('Please enter the Cardholder Name.', 'அட்டைதாரர் பெயரை உள்ளிடவும்.'));
        return;
      }
      if (digits.length < 15 || digits.length > 16) {
        setCheckoutErr(tr('Please enter a valid 16-digit Card Number.', 'சரியான 16 இலக்க அட்டை எண்ணை உள்ளிடவும்.'));
        return;
      }
      if (!/^(0[1-9]|1[0-2])\/\d{2}$/.test(cardExpiry.trim())) {
        setCheckoutErr(tr('Please enter card expiry in MM/YY format.', 'காலாவதி தேதியை MM/YY வடிவத்தில் உள்ளிடவும்.'));
        return;
      }
      if (!/^\d{3,4}$/.test(cardCvv.trim())) {
        setCheckoutErr(tr('Please enter a valid 3 or 4-digit CVV.', 'சரியான CVV எண்ணை உள்ளிடவும்.'));
        return;
      }
    } else if (selectedPayMethod === 'netbanking') {
      if (!selectedBank) {
        setCheckoutErr(tr('Please select your bank to continue.', 'தொடர உங்கள் வங்கியைத் தேர்ந்தெடுக்கவும்.'));
        return;
      }
    }

    setVerifyingOrder(true);
    setError('');
    try {
      const vRes = await API.verifyHdfcPayment(checkoutSession.orderId);
      if (vRes?.paid) {
        const methodSummary =
          selectedPayMethod === 'upi'
            ? `UPI (${upiId.trim()})`
            : selectedPayMethod === 'card'
            ? `Card (•••• ${cardNumber.replace(/\D/g, '').slice(-4)})`
            : `Net Banking (${selectedBank})`;
        setCheckoutReceipt({
          orderId: checkoutSession.orderId,
          transactionId: vRes?.payment?.transactionId || `TXN_${Date.now().toString().slice(-8)}`,
          planName: isTa ? (checkoutSession.planNameTa || checkoutSession.planName) : checkoutSession.planName,
          amountInr: checkoutSession.amountInr,
          methodSummary,
          paidAt: new Date().toLocaleString(isTa ? 'ta-IN' : 'en-IN'),
        });
        setMessage(
          tr(
            `Payment successful (Order ${checkoutSession.orderId})! ${checkoutSession.planName} is now active.`,
            `கட்டணம் வெற்றிகரமாக முடிந்தது (ஆர்டர் ${checkoutSession.orderId})! ${checkoutSession.planNameTa || checkoutSession.planName} திட்டம் செயல்படுத்தப்பட்டது.`
          )
        );
        if (refreshSubscription) await refreshSubscription();
        await loadData();
      } else {
        setCheckoutErr(tr('Payment verification did not complete. Please try again.', 'கட்டணச் சரிபார்ப்பு நிறைவடையவில்லை. மீண்டும் முயற்சிக்கவும்.'));
      }
    } catch (err) {
      setCheckoutErr(err.message || tr('Failed to complete payment.', 'கட்டணத்தை முடிக்க முடியவில்லை.'));
    } finally {
      setVerifyingOrder(false);
    }
  };

  const handlePrintReceipt = (p) => {
    if (!p) return;
    const esc = (v) =>
      String(v ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');

    const orderId = p.orderId || p.id || '-';
    const txnId = p.transactionId || `INV-${String(orderId).slice(-8)}`;
    const planName = p.planName || p.referenceId || 'Astrojit Subscription Plan';
    const cycle = p.billingCycle || 'monthly';
    const amount = Number(p.amountInr ?? 0).toFixed(2);
    const origAmount = Number(p.originalAmountInr ?? p.amountInr ?? 0).toFixed(2);
    const discount = Number(p.discountInr ?? 0).toFixed(2);
    const coupon = p.couponCode || p.appliedCouponCode || '';
    const dateStr = p.paidAt || (p.createdAt ? new Date(p.createdAt).toLocaleString(isTa ? 'ta-IN' : 'en-IN') : new Date().toLocaleString());
    const customerName = p.userName || user?.name || (role === 'astrologer' ? 'Astrologer' : 'Client');
    const customerMobile = p.userMobile || user?.mobile || '-';
    const roleText = role === 'astrologer' ? (isTa ? 'ஜோதிடர்' : 'Astrologer') : (isTa ? 'வாடிக்கையாளர்' : 'Client');
    const statusText = (p.status || 'paid').toLowerCase() === 'paid' ? (isTa ? 'செலுத்தப்பட்டது (PAID)' : 'PAID') : String(p.status || '').toUpperCase();
    const logoUrl = `${window.location.origin}/astrojit-horizontal.png`;

    const html = `<!DOCTYPE html>
<html lang="${isTa ? 'ta' : 'en'}">
<head>
  <meta charset="UTF-8" />
  <title>Astrojit Payment Receipt - ${esc(orderId)}</title>
  <style>
    @page { size: A4 portrait; margin: 14mm; }
    * { box-sizing: border-box; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
    body { margin: 0; font-family: "Nirmala UI", "Segoe UI", Arial, sans-serif; color: #1e293b; background: #f8fafc; padding: 20px; }
    .toolbar { max-width: 720px; margin: 0 auto 14px; display: flex; justify-content: flex-end; gap: 10px; }
    .btn { background: #7A1A22; color: #FEF3C7; border: none; padding: 9px 18px; border-radius: 10px; font-weight: 700; font-size: 13px; cursor: pointer; }
    .btn-sec { background: #e2e8f0; color: #1e293b; }
    .sheet { max-width: 720px; margin: 0 auto; background: #ffffff; border: 1.5px solid #e2e8f0; border-radius: 14px; overflow: hidden; box-shadow: 0 10px 30px rgba(15,23,42,0.08); }
    .header { background: linear-gradient(135deg, #7A1A22 0%, #5E1218 100%); color: #fffbeb; padding: 22px 26px; display: flex; justify-content: space-between; align-items: center; gap: 16px; }
    .logo-wrap { background: #ffffff; padding: 6px 12px; border-radius: 10px; display: inline-flex; align-items: center; }
    .logo-wrap img { height: 36px; width: auto; object-fit: contain; }
    .title-right { text-align: right; }
    .title-right h1 { margin: 0; font-size: 18px; letter-spacing: 0.5px; color: #FDE68A; }
    .title-right p { margin: 3px 0 0; font-size: 11px; color: #fef3c7; opacity: 0.9; }
    .body { padding: 24px 26px; }
    .meta-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; margin-bottom: 20px; }
    .box { background: #faf6ee; border: 1px solid #fde68a; border-radius: 10px; padding: 12px 14px; font-size: 12px; line-height: 1.55; }
    .box h3 { margin: 0 0 6px; font-size: 10.5px; text-transform: uppercase; letter-spacing: 0.6px; color: #9a3412; }
    .badge { display: inline-block; padding: 2px 9px; border-radius: 99px; font-size: 10.5px; font-weight: 800; background: #d1fae5; color: #065f46; border: 1px solid #6ee7b7; }
    table { width: 100%; border-collapse: collapse; margin-top: 8px; font-size: 12.5px; }
    th { background: #7A1A22; color: #fffbeb; text-align: left; padding: 9px 12px; font-size: 11.5px; }
    td { padding: 10px 12px; border-bottom: 1px solid #e2e8f0; }
    .right { text-align: right; }
    .summary { width: 280px; margin-left: auto; margin-top: 14px; font-size: 12.5px; }
    .summary-row { display: flex; justify-content: space-between; padding: 5px 0; border-bottom: 1px dashed #cbd5e1; }
    .summary-total { display: flex; justify-content: space-between; padding: 9px 0 0; font-size: 16px; font-weight: 900; color: #7A1A22; }
    .footer { background: #f8fafc; border-top: 1px solid #e2e8f0; padding: 14px 26px; font-size: 11px; color: #475569; display: flex; justify-content: space-between; flex-wrap: wrap; gap: 8px; }
    @media print {
      body { background: #ffffff; padding: 0; }
      .toolbar { display: none !important; }
      .sheet { box-shadow: none; border-radius: 0; max-width: 100%; }
    }
  </style>
</head>
<body>
  <div class="toolbar">
    <button class="btn btn-sec" onclick="window.close()">${isTa ? 'மூடு' : 'Close'}</button>
    <button class="btn" onclick="window.print()">${isTa ? 'அச்சிடு / PDF சேமி' : 'Print / Save PDF'}</button>
  </div>
  <div class="sheet">
    <div class="header">
      <div class="logo-wrap"><img src="${logoUrl}" alt="Astrojit" /></div>
      <div class="title-right">
        <h1>${isTa ? 'அதிகாரப்பூர்வ கட்டண ரசீது' : 'OFFICIAL PAYMENT RECEIPT'}</h1>
        <p>Astrojit • Jishnu Infotech Private Limited</p>
        <p>https://astrojit.co.in • +91 95668 23219</p>
      </div>
    </div>
    <div class="body">
      <div class="meta-grid">
        <div class="box">
          <h3>${isTa ? 'வாடிக்கையாளர் விவரம்' : 'Billed To'}</h3>
          <div><strong>${esc(customerName)}</strong> (${esc(roleText)})</div>
          <div>${isTa ? 'மொபைல்:' : 'Mobile:'} ${esc(customerMobile)}</div>
          <div>${isTa ? 'மின்னஞ்சல்:' : 'Email:'} ${esc(user?.email || '-')}</div>
        </div>
        <div class="box">
          <h3>${isTa ? 'ரசீது விவரம்' : 'Receipt Details'}</h3>
          <div><strong>${isTa ? 'ஆர்டர் எண்:' : 'Order ID:'}</strong> ${esc(orderId)}</div>
          <div><strong>${isTa ? 'பரிவர்த்தனை எண்:' : 'Transaction ID:'}</strong> ${esc(txnId)}</div>
          <div><strong>${isTa ? 'தேதி:' : 'Date:'}</strong> ${esc(dateStr)}</div>
          <div style="margin-top:4px;"><span class="badge">${esc(statusText)}</span></div>
        </div>
      </div>

      <table>
        <thead>
          <tr>
            <th>${isTa ? 'சேவை / சந்தா திட்டம்' : 'Description / Subscription Plan'}</th>
            <th>${isTa ? 'காலம்' : 'Billing Cycle'}</th>
            <th class="right">${isTa ? 'தொகை (INR)' : 'Amount (INR)'}</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td><strong>${esc(planName)}</strong>${coupon ? `<br/><span style="font-size:11px;color:#047857;">${isTa ? 'பயன்படுத்தப்பட்ட கூப்பன்:' : 'Promo Code Applied:'} ${esc(coupon)}</span>` : ''}</td>
            <td style="text-transform:capitalize;">${esc(cycle)}</td>
            <td class="right">₹${origAmount}</td>
          </tr>
        </tbody>
      </table>

      <div class="summary">
        <div class="summary-row"><span>${isTa ? 'திட்ட விலை' : 'Subtotal'}</span><span>₹${origAmount}</span></div>
        ${Number(discount) > 0 ? `<div class="summary-row" style="color:#047857;font-weight:700;"><span>${isTa ? 'கூப்பன் தள்ளுபடி' : 'Discount'}</span><span>-₹${discount}</span></div>` : ''}
        <div class="summary-total"><span>${isTa ? 'மொத்தம் செலுத்தியது' : 'Total Paid'}</span><span>₹${amount}</span></div>
      </div>

      <p style="margin-top:22px;font-size:11px;color:#64748b;">
        ${isTa
          ? 'இது கணினி மூலம் உருவாக்கப்பட்ட அதிகாரப்பூர்வ டிஜிட்டல் கட்டண ரசீது. கையொப்பம் தேவையில்லை. உதவிக்கு astrojit.co.in@gmail.com அல்லது +91 95668 23219-ஐ தொடர்பு கொள்ளவும்.'
          : 'This is a computer-generated official digital payment receipt and requires no physical signature. For billing support, contact astrojit.co.in@gmail.com or +91 95668 23219.'}
      </p>
    </div>
    <div class="footer">
      <span><strong>Astrojit</strong> • https://astrojit.co.in</span>
      <span>Powered by <strong>Jishnu Infotech Private Limited</strong> • www.jishnuinfotech.com</span>
    </div>
  </div>
</body>
</html>`;

    const win = window.open('', '_blank', 'width=820,height=920');
    if (win) {
      win.document.open();
      win.document.write(html);
      win.document.close();
      win.focus();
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
            <div className="mt-2 flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold border bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-300 border-emerald-300 dark:border-emerald-700">
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>{tr('256-bit SSL Encrypted Checkout • Instant Activation', '256-bit SSL பாதுகாப்பான கட்டணம் • உடனடி செயல்பாடு')}</span>
              </span>
            </div>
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
                {mySub?.usageThisMonth && (() => {
                  const qp = mySub.quotaPeriod;
                  const ent = mySub.entitlements || {};
                  const u = mySub.usageThisMonth;
                  const isMonthlyMode = qp?.mode === 'per_month';
                  const periodPrefixEn = isMonthlyMode ? (qp?.labelEn || 'This Month') : 'This Pack';
                  const periodPrefixTa = isMonthlyMode ? (qp?.labelTa || 'இந்த மாதம்') : 'இந்தத் தொகுப்பு';
                  const resetDateStr = isMonthlyMode && qp?.resetsAt
                    ? new Date(qp.resetsAt).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', timeZone: 'Asia/Kolkata' })
                    : '';
                  const scrL = Number(ent.horoscopeFeatureLimits?.screen || 0);
                  const maxH = Number(ent.maxHoroscopesPerMonth || 0);
                  const horoCap = scrL > 0 && maxH > 0 ? Math.min(scrL, maxH) : (scrL || maxH);
                  const matchCap = Number(ent.maxMatchesPerMonth || 0);
                  const printCap = Number(ent.maxPrintsPerMonth || 0);
                  const cappedMods = [
                    { k: 'medical', en: 'Medical', ta: 'மருத்துவம்' },
                    { k: 'career', en: 'Career', ta: 'தொழில்' },
                    { k: 'business', en: 'Business', ta: 'வியாபாரம்' },
                    { k: 'finance', en: 'Finance', ta: 'நிதி & முதலீடு' },
                    { k: 'education', en: 'Education', ta: 'கல்வி' },
                    { k: 'marriageGuidance', en: 'Marriage', ta: 'திருமணம்' },
                    { k: 'numerology', en: 'Numerology', ta: 'எண் கணிதம்' },
                    { k: 'manaiyadi', en: 'Mana Adi', ta: 'மனையடி' },
                    { k: 'prasannam', en: 'Prasannam', ta: 'பிரசன்னம்' },
                  ].filter((m) => Number(ent.featureLimits?.[m.k] || 0) > 0);
                  const fmtPair = (used, cap) => (cap > 0 ? `${used}/${cap}` : `${used}`);
                  return (
                    <span className="inline-flex flex-wrap items-center gap-x-2 gap-y-0.5">
                      <span>
                        {tr(
                          `${periodPrefixEn}: ${fmtPair(u.horoscopes || 0, horoCap)} Horoscopes • ${fmtPair(u.matches || 0, matchCap)} Matches • ${fmtPair(u.prints || 0, printCap)} Prints`,
                          `${periodPrefixTa}: ${fmtPair(u.horoscopes || 0, horoCap)} ஜாதகம் • ${fmtPair(u.matches || 0, matchCap)} பொருத்தம் • ${fmtPair(u.prints || 0, printCap)} அச்சு`
                        )}
                      </span>
                      {cappedMods.map((m) => (
                        <span key={m.k} className="text-[10.5px] font-bold text-emerald-800 dark:text-emerald-300">
                          • {isTa ? m.ta : m.en}: {Number(u.features?.[m.k] || 0)}/{ent.featureLimits[m.k]}
                        </span>
                      ))}
                      {resetDateStr && (
                        <span className="text-[10.5px] font-semibold text-amber-800 dark:text-amber-300">
                          ({tr(`Resets ${resetDateStr}`, `${resetDateStr} புதுப்பிக்கப்படும்`)})
                        </span>
                      )}
                    </span>
                  );
                })()}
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

        {/* Promo / Coupon Code Bar — Shown only when at least one visible plan accepts promo codes */}
        {anyPromoApplicablePlan && (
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
              {appliedCoupon.restrictedPlanName
                ? `✓ ${appliedCoupon.code} (${tr(`Unlocks ${appliedCoupon.restrictedPlanName}`, `${appliedCoupon.restrictedPlanName} திட்டத்தைத் திறக்கும்`)})`
                : `✓ ${appliedCoupon.code} (${appliedCoupon.discountType === 'flat' ? `₹${appliedCoupon.discountValue}` : `${appliedCoupon.discountValue}%`} OFF — ${tr('applicable plans only', 'பொருந்தும் திட்டங்களுக்கு மட்டும்')})`}
            </span>
          )}
          {couponErr && (
            <span className="text-[11px] font-bold text-rose-600 dark:text-rose-400">{couponErr}</span>
          )}
        </form>
        )}
      </div>

      {/* Expired Subscription / Trial Notice */}
      {mySub?.expired && (
        <div className="bg-rose-50 dark:bg-rose-950/30 border border-rose-300 dark:border-rose-800 rounded-2xl p-3.5 flex items-center gap-2.5 text-xs text-rose-900 dark:text-rose-200 font-semibold">
          <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
          <span>
            {tr(
              `Your ${mySub.expiredPlanName || 'plan'} expired on ${mySub.subscriptionExpiresAt ? new Date(mySub.subscriptionExpiresAt).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : 'the cutoff date'}. Please choose a plan below to continue uninterrupted access.`,
              `உங்கள் ${mySub.expiredPlanName || 'திட்டம்'} காலாவதியாகிவிட்டது. தடையற்ற சேவைக்கு கீழே உள்ள திட்டத்தைத் தேர்வு செய்யவும்.`
            )}
          </span>
        </div>
      )}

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
        <div
          className={
            plans.length === 1
              ? 'grid grid-cols-1 max-w-md mx-auto gap-4'
              : plans.length === 2
              ? 'grid grid-cols-1 md:grid-cols-2 max-w-3xl mx-auto gap-4'
              : 'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4'
          }
        >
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
                      {isCurrent && plan.disabled && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 border border-amber-300/70">
                          {tr('Active Until Expiry', 'காலாவதியாகும் வரை செயலில்')}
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
                        {plan.targetRole} • {(plan.validityMode === 'fixed_date' && plan.fixedExpiryDate) || plan.billingCycle === 'one_time'
                          ? formatUntilShortDate(plan.fixedExpiryDate || '2026-12-31', isTa)
                          : (isTa ? cycle.ta : cycle.en)}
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

                  {/* Price / Promo Code Block */}
                  {(() => {
                    const promoOnly = isPromoCodeOnlyPlan(plan);
                    const promoAllowed = isPromoCodeApplicableForPlan(plan);
                    const cp = computeCouponPrice(plan);
                    const isFixedOrOneTime = (plan.validityMode === 'fixed_date' && plan.fixedExpiryDate) || plan.billingCycle === 'one_time';
                    const cycleLabel = isFixedOrOneTime
                      ? formatUntilShortDate(plan.fixedExpiryDate || '2026-12-31', isTa)
                      : `/ ${isTa ? cycle.ta : cycle.en}`;

                    if (promoOnly) {
                      return (
                        <div className="space-y-2 pt-1">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="inline-flex items-center gap-1.5 text-xl sm:text-2xl font-black text-emerald-700 dark:text-emerald-300">
                              <Tag className="w-5 h-5" />
                              <span>{tr('Promo Code', 'சலுகைக் குறியீடு')}</span>
                            </span>
                            {plan.validityMode === 'fixed_date' && plan.fixedExpiryDate && (
                              <span className="text-xs text-slate-500 dark:text-stone-400 font-semibold">
                                • {formatUntilShortDate(plan.fixedExpiryDate, isTa)}
                              </span>
                            )}
                          </div>
                          {!isCurrent && (
                            <div className="rounded-xl bg-emerald-50/90 dark:bg-emerald-950/40 border border-emerald-300/80 dark:border-emerald-700/60 px-3 py-2 text-[11px] font-bold text-emerald-900 dark:text-emerald-200">
                              🎟️ {tr('No payment required — Enter a valid Promo Code to unlock this pack.', 'கட்டணம் தேவையில்லை — சரியான சலுகைக் குறியீட்டைப் பயன்படுத்தி இந்தத் திட்டத்தைத் திறக்கலாம்.')}
                            </div>
                          )}
                        </div>
                      );
                    }

                    const activatedViaPromo = Boolean(
                      isCurrent &&
                      mySub?.lastPaidAmountInr !== null &&
                      mySub?.lastPaidAmountInr !== undefined &&
                      Number(mySub.lastPaidAmountInr) < Number(plan.priceInr || 0)
                    );
                    const displayFinal = activatedViaPromo ? Number(mySub.lastPaidAmountInr) : Number(cp.final);
                    const displayCrossed = activatedViaPromo
                      ? Number(plan.priceInr || 0)
                      : cp.discount > 0
                      ? Number(cp.orig)
                      : hasDiscount
                      ? Number(plan.originalPriceInr)
                      : 0;
                    return (
                      <div className="space-y-2 pt-1">
                        <div className="flex items-baseline gap-2 flex-wrap">
                          <span className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-stone-50">
                            {activatedViaPromo
                              ? `₹${displayFinal.toLocaleString('en-IN')}`
                              : displayFinal <= 0
                              ? tr('FREE', 'இலவசம்')
                              : `₹${displayFinal.toLocaleString('en-IN')}`}
                          </span>
                          <span className="text-xs text-slate-500 dark:text-stone-400 font-semibold">
                            {cycleLabel}
                          </span>
                          {activatedViaPromo ? (
                            <>
                              <span className="text-xs text-slate-400 line-through">
                                ₹{displayCrossed.toLocaleString('en-IN')}
                              </span>
                              {mySub?.lastAppliedCoupon && (
                                <span className="text-[10px] font-extrabold text-emerald-700 dark:text-emerald-400 bg-emerald-100 dark:bg-emerald-950/50 px-1.5 py-0.5 rounded">
                                  ✓ {mySub.lastAppliedCoupon}
                                </span>
                              )}
                            </>
                          ) : cp.discount > 0 ? (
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
                        {!isCurrent && promoAllowed && (
                          <div className="rounded-xl bg-amber-50/90 dark:bg-amber-950/40 border border-amber-300/80 dark:border-amber-700/60 px-3 py-1.5 text-[11px] font-bold text-amber-900 dark:text-amber-300">
                            🎟️ {tr('Promo Code Applicable on this plan', 'இத்திட்டத்தில் சலுகைக் குறியீடு (Promo Code) பொருந்தும்')}
                          </div>
                        )}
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
                  {(() => {
                    const scrLimit = Number(ent.horoscopeFeatureLimits?.screen || 0);
                    const maxH = Number(ent.maxHoroscopesPerMonth || 0);
                    const horoscopeLimit =
                      (scrLimit > 0 && maxH > 0 ? Math.min(scrLimit, maxH) : (scrLimit || maxH)) ||
                      Number(ent.printLimits?.horoscopeOnePage || 0) ||
                      Number(ent.printLimits?.horoscopeMultiPage || 0);
                    const matchLimit =
                      Number(ent.maxMatchesPerMonth || 0) ||
                      Number(ent.printLimits?.matchmaking || 0);
                    const extraLimits = [
                      { k: 'medical', en: 'Medical', ta: 'மருத்துவம்' },
                      { k: 'career', en: 'Career', ta: 'தொழில்' },
                      { k: 'business', en: 'Business', ta: 'வியாபாரம்' },
                      { k: 'finance', en: 'Finance', ta: 'நிதி & முதலீடு' },
                      { k: 'education', en: 'Education', ta: 'கல்வி' },
                      { k: 'marriageGuidance', en: 'Marriage', ta: 'திருமணம்' },
                      { k: 'numerology', en: 'Numerology', ta: 'எண் கணிதம்' },
                      { k: 'manaiyadi', en: 'Mana Adi', ta: 'மனையடி' },
                      { k: 'prasannam', en: 'Prasannam', ta: 'பிரசன்னம்' },
                    ].filter((it) => Number(ent.featureLimits?.[it.k] || 0) > 0);
                    const unitLabel = plan.quotaPeriodMode === 'per_month' ? tr('/mo', '/மாதம்') : tr('/pack', '/தொகுப்பு');
                    return (
                      <div className="flex flex-wrap gap-1.5 pt-2">
                        <span className="px-2.5 py-0.5 rounded-md bg-slate-100 dark:bg-stone-800 text-[10.5px] font-bold text-slate-700 dark:text-stone-300">
                          {horoscopeLimit > 0
                            ? `${horoscopeLimit} ${tr('Horoscopes', 'ஜாதகங்கள்')}${unitLabel}`
                            : tr('Unlimited Horoscopes', 'வரம்பற்ற ஜாதகம்')}
                        </span>
                        <span className="px-2.5 py-0.5 rounded-md bg-slate-100 dark:bg-stone-800 text-[10.5px] font-bold text-slate-700 dark:text-stone-300">
                          {matchLimit > 0
                            ? `${matchLimit} ${tr('Matches', 'பொருத்தங்கள்')}${unitLabel}`
                            : tr('Unlimited Matches', 'வரம்பற்ற பொருத்தம்')}
                        </span>
                        {extraLimits.map((it) => (
                          <span key={it.k} className="px-2.5 py-0.5 rounded-md bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200/80 dark:border-emerald-800/60 text-[10.5px] font-bold text-emerald-800 dark:text-emerald-300">
                            {ent.featureLimits[it.k]} {isTa ? it.ta : it.en}{unitLabel}
                          </span>
                        ))}
                      </div>
                    );
                  })()}
                </div>

                <div className="pt-4 mt-4 border-t border-slate-100 dark:border-stone-800">
                  {(() => {
                    const fixedExpired = isFixedPlanExpired(plan);
                    const trialAlreadyUsed = Boolean(
                      (plan.isTrial || plan.billingCycle === 'trial') &&
                      !isCurrent &&
                      Array.isArray(mySub?.usedTrialPlanIds) &&
                      mySub.usedTrialPlanIds.includes(plan.id)
                    );
                    if (isCurrent) {
                      return (
                        <button
                          type="button"
                          disabled
                          className="w-full py-2.5 rounded-xl bg-emerald-100 dark:bg-emerald-900/40 text-emerald-800 dark:text-emerald-200 font-black text-xs flex items-center justify-center gap-1.5 cursor-default"
                        >
                          <CheckCircle2 className="w-4 h-4" />
                          <span>{tr('Current Active Plan', 'தற்போதைய திட்டம்')}</span>
                        </button>
                      );
                    }
                    if (fixedExpired || trialAlreadyUsed) {
                      return (
                        <button
                          type="button"
                          disabled
                          className="w-full py-2.5 rounded-xl bg-slate-100 dark:bg-stone-800 text-slate-500 dark:text-stone-400 font-bold text-xs flex items-center justify-center gap-1.5 cursor-not-allowed"
                        >
                          <Lock className="w-3.5 h-3.5" />
                          <span>
                            {fixedExpired
                              ? tr(`Offer Ended (${formatFixedDateLabel(plan.fixedExpiryDate)})`, `சலுகை முடிந்தது (${formatFixedDateLabel(plan.fixedExpiryDate)})`)
                              : tr('Trial Already Used', 'சோதனைத் திட்டம் பயன்படுத்தப்பட்டது')}
                          </span>
                        </button>
                      );
                    }
                    const promoOnly = isPromoCodeOnlyPlan(plan);
                    const cpBtn = computeCouponPrice(plan);
                    return (
                      <button
                        type="button"
                        disabled={activatingId === plan.id}
                        onClick={() => handleActivate(plan)}
                        className={`w-full py-2.5 rounded-xl font-black text-xs shadow-sm transition-all flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-60 ${
                          promoOnly || plan.isTrial || plan.billingCycle === 'trial'
                            ? 'bg-gradient-to-r from-emerald-600 to-emerald-700 hover:from-emerald-700 hover:to-emerald-800 text-white'
                            : 'bg-gradient-to-r from-amber-600 to-amber-700 hover:from-amber-700 hover:to-amber-800 text-white'
                        }`}
                      >
                        {promoOnly ? (
                          <Tag className={`w-3.5 h-3.5 ${activatingId === plan.id ? 'animate-spin' : ''}`} />
                        ) : (
                          <Sparkles className={`w-3.5 h-3.5 ${activatingId === plan.id ? 'animate-spin' : ''}`} />
                        )}
                        <span>
                          {activatingId === plan.id
                            ? tr('Activating...', 'செயல்படுத்தப்படுகிறது...')
                            : promoOnly
                            ? cpBtn.promoReady && appliedCoupon?.code
                              ? tr(`Unlock with ${appliedCoupon.code}`, `${appliedCoupon.code} மூலம் திறக்கவும்`)
                              : tr('Unlock with Promo Code', 'சலுகைக் குறியீட்டால் திறக்கவும்')
                            : cpBtn.final <= 0
                            ? tr(
                                plan.isTrial || plan.billingCycle === 'trial' ? 'Activate Free Trial' : 'Activate Free Plan',
                                plan.isTrial || plan.billingCycle === 'trial' ? 'இலவச சோதனையைத் தொடங்கு' : 'இலவச திட்டத்தை செயல்படுத்து'
                              )
                            : activePlanId
                            ? tr(`Proceed to Pay ₹${cpBtn.final}`, `₹${cpBtn.final} செலுத்தி மாறுக`)
                            : tr(`Proceed to Pay ₹${cpBtn.final}`, `₹${cpBtn.final} செலுத்தி தொடர்க`)}
                        </span>
                      </button>
                    );
                  })()}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Recent Subscription Payment Receipts */}
      {myPayments.length > 0 && (
        <div className="bg-white dark:bg-[#1E1815] border border-stone-200 dark:border-stone-700 rounded-2xl p-4 shadow-xs space-y-2.5">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-black uppercase tracking-wider text-stone-700 dark:text-stone-300 flex items-center gap-1.5">
              <CreditCard className="w-3.5 h-3.5 text-amber-600" />
              <span>{tr('Payment History & Receipts', 'கட்டண வரலாறு & ரசீதுகள்')}</span>
            </h3>
            <span className="text-[10px] font-bold text-stone-400">INR (₹)</span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-stone-200 dark:border-stone-800 text-[11px] text-stone-500">
                  <th className="py-1.5 pr-3">{tr('Order ID', 'ஆர்டர் எண்')}</th>
                  <th className="py-1.5 pr-3">{tr('Plan', 'திட்டம்')}</th>
                  <th className="py-1.5 pr-3">{tr('Amount', 'தொகை')}</th>
                  <th className="py-1.5 pr-3">{tr('Status', 'நிலை')}</th>
                  <th className="py-1.5 pr-3">{tr('Date', 'தேதி')}</th>
                  <th className="py-1.5 text-right">{tr('Invoice', 'ரசீது')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100 dark:divide-stone-800/70">
                {myPayments.map((p) => (
                  <tr key={p.id || p.orderId}>
                    <td className="py-1.5 pr-3 font-mono text-[11px] font-bold text-stone-700 dark:text-stone-300">{p.orderId}</td>
                    <td className="py-1.5 pr-3 font-semibold text-stone-800 dark:text-stone-200">
                      {p.planName || p.referenceId}
                      {p.couponCode && <span className="ml-1.5 text-[10px] text-emerald-700 dark:text-emerald-400 font-bold">({p.couponCode})</span>}
                    </td>
                    <td className="py-1.5 pr-3 font-black text-stone-900 dark:text-amber-200">₹{p.amountInr}</td>
                    <td className="py-1.5 pr-3">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                          p.status === 'paid'
                            ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300'
                            : 'bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300'
                        }`}
                      >
                        {p.status === 'paid' ? tr('Paid', 'செலுத்தப்பட்டது') : p.status}
                      </span>
                    </td>
                    <td className="py-1.5 pr-3 text-[11px] text-stone-500">
                      {p.createdAt ? new Date(p.createdAt).toLocaleDateString(isTa ? 'ta-IN' : 'en-IN') : '-'}
                    </td>
                    <td className="py-1.5 text-right">
                      <button
                        type="button"
                        onClick={() => handlePrintReceipt(p)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-50 dark:bg-amber-950/40 hover:bg-[#7A1A22] hover:text-amber-100 text-[#7A1A22] dark:text-amber-300 border border-amber-300/80 dark:border-amber-700/60 text-[11px] font-bold transition-colors cursor-pointer"
                      >
                        <Printer className="w-3 h-3" />
                        <span>{tr('Receipt', 'ரசீது')}</span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Clean, Professional Astrojit Checkout / Promo Code Unlock Modal */}
      {checkoutSession && (() => {
        const isModalPromoOnly = Boolean(checkoutSession.promoOnlyModal || isPromoCodeOnlyPlan(checkoutSession.plan));
        const isModalPromoAllowed = isPromoCodeApplicableForPlan(checkoutSession.plan);
        return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
          <div className="w-full max-w-md rounded-2xl border border-amber-300/80 dark:border-stone-700 bg-white dark:bg-[#1E1815] shadow-2xl overflow-hidden">
            {/* Branded Royal Maroon & Gold Header */}
            <div className="px-5 py-4 bg-gradient-to-r from-[#7A1A22] to-[#5E1218] text-amber-50 flex items-center justify-between">
              <div>
                <div className="text-sm font-black flex items-center gap-1.5">
                  {isModalPromoOnly ? <Tag className="w-4 h-4 text-amber-300" /> : <ShieldCheck className="w-4 h-4 text-amber-300" />}
                  <span>
                    {isModalPromoOnly
                      ? tr('Unlock Plan with Promo Code', 'சலுகைக் குறியீட்டால் திட்டத்தைத் திறக்கவும்')
                      : tr('Astrojit Secure Checkout', 'ஆஸ்ட்ரோஜித் பாதுகாப்பான கட்டணம்')}
                  </span>
                </div>
                <div className="text-[11px] text-amber-200/85 mt-0.5">
                  {isModalPromoOnly
                    ? tr('No Payment Required • Instant Plan Activation', 'கட்டணம் தேவையில்லை • உடனடி திட்டச் செயல்பாடு')
                    : tr('256-bit SSL Encrypted • Instant Plan Activation', '256-bit SSL பாதுகாப்பு • உடனடி திட்டச் செயல்பாடு')}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setCheckoutSession(null)}
                className="p-1.5 rounded-lg hover:bg-white/10 text-amber-100 cursor-pointer"
                aria-label={tr('Close', 'மூடு')}
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-4 text-xs max-h-[78vh] overflow-y-auto">
              {checkoutReceipt ? (
                /* Step 2: Activation / Payment Successful Digital Receipt */
                <div className="space-y-4 py-2 text-center">
                  <div className="w-12 h-12 rounded-full bg-emerald-100 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 mx-auto flex items-center justify-center border border-emerald-300 dark:border-emerald-700">
                    <CheckCircle2 className="w-7 h-7" />
                  </div>
                  <div>
                    <h4 className="text-base font-black text-stone-900 dark:text-stone-100">
                      {checkoutReceipt.promoOnly
                        ? tr('Plan Activated via Promo Code!', 'சலுகைக் குறியீட்டால் திட்டம் செயல்படுத்தப்பட்டது!')
                        : tr('Payment Successful!', 'கட்டணம் வெற்றிகரமாக முடிந்தது!')}
                    </h4>
                    <p className="text-[11px] text-stone-500 dark:text-stone-400 mt-0.5">
                      {tr('Your Astrojit subscription has been activated immediately.', 'உங்கள் ஆஸ்ட்ரோஜித் சந்தா உடனடியாகச் செயல்படுத்தப்பட்டது.')}
                    </p>
                  </div>
                  <div className="text-left space-y-1.5 bg-[#FAF6EE] dark:bg-stone-900/70 p-4 rounded-xl border border-amber-200/80 dark:border-stone-800">
                    <div className="flex justify-between">
                      <span className="text-stone-500">{tr('Reference ID', 'குறிப்பு எண்')}</span>
                      <span className="font-mono font-bold text-stone-900 dark:text-stone-100">{checkoutReceipt.orderId}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-stone-500">{tr('Plan Activated', 'திட்டம்')}</span>
                      <span className="font-black text-[#7A1A22] dark:text-amber-300">{checkoutReceipt.planName}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-stone-500">{tr('Activation Method', 'செயல்படுத்திய முறை')}</span>
                      <span className="font-semibold text-stone-800 dark:text-stone-200">{checkoutReceipt.methodSummary}</span>
                    </div>
                    {!checkoutReceipt.promoOnly && (
                      <div className="flex justify-between">
                        <span className="text-stone-500">{tr('Amount Paid', 'செலுத்திய தொகை')}</span>
                        <span className="font-black text-emerald-700 dark:text-emerald-400">₹{checkoutReceipt.amountInr}</span>
                      </div>
                    )}
                    <div className="flex justify-between">
                      <span className="text-stone-500">{tr('Date & Time', 'தேதி & நேரம்')}</span>
                      <span className="text-stone-700 dark:text-stone-300">{checkoutReceipt.paidAt}</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    {!checkoutReceipt.promoOnly && (
                      <button
                        type="button"
                        onClick={() =>
                          handlePrintReceipt({
                            ...checkoutReceipt,
                            billingCycle: checkoutSession?.billingCycle || 'monthly',
                            originalAmountInr: checkoutSession?.originalAmountInr ?? checkoutReceipt.amountInr,
                            discountInr: checkoutSession?.discountInr ?? 0,
                            couponCode: checkoutSession?.appliedCouponCode || '',
                            status: 'paid',
                          })
                        }
                        className="flex-1 py-2.5 px-3 rounded-xl border border-[#7A1A22] text-[#7A1A22] dark:text-amber-300 dark:border-amber-500 hover:bg-amber-50 dark:hover:bg-amber-950/30 font-black cursor-pointer flex items-center justify-center gap-1.5"
                      >
                        <Printer className="w-3.5 h-3.5" />
                        <span>{tr('Print / Save Receipt', 'ரசீது அச்சிடு / PDF')}</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        setCheckoutReceipt(null);
                        setCheckoutSession(null);
                      }}
                      className="flex-1 py-2.5 px-3 rounded-xl bg-gradient-to-r from-[#7A1A22] to-[#99222C] text-amber-100 font-black cursor-pointer shadow-md"
                    >
                      {tr('Done', 'முடிந்தது')}
                    </button>
                  </div>
                </div>
              ) : (
                <>
                  {/* Order / Plan Summary */}
                  <div className="space-y-1.5 bg-[#FAF6EE] dark:bg-stone-900/70 p-3.5 rounded-xl border border-amber-200/80 dark:border-stone-800">
                    <div className="text-[10px] font-black uppercase tracking-wider text-amber-800 dark:text-amber-400">
                      {isModalPromoOnly ? tr('Promo Plan Summary', 'திட்ட சுருக்கம்') : tr('Order Summary', 'ஆர்டர் சுருக்கம்')}
                    </div>
                    {!isModalPromoOnly && checkoutSession.orderId && (
                      <div className="flex justify-between items-center">
                        <span className="text-stone-500 dark:text-stone-400">{tr('Order Reference', 'ஆர்டர் எண்')}</span>
                        <span className="font-mono text-[11px] font-bold text-stone-800 dark:text-stone-200">{checkoutSession.orderId}</span>
                      </div>
                    )}
                    <div className="flex justify-between items-center">
                      <span className="text-stone-500 dark:text-stone-400">{tr('Selected Plan', 'தேர்ந்தெடுத்த திட்டம்')}</span>
                      <span className="font-black text-stone-900 dark:text-amber-100">
                        {isTa ? (checkoutSession.planNameTa || checkoutSession.planName) : checkoutSession.planName}
                      </span>
                    </div>
                    {isModalPromoOnly ? (
                      <>
                        {checkoutSession.plan?.validityMode === 'fixed_date' && checkoutSession.plan?.fixedExpiryDate && (
                          <div className="flex justify-between items-center">
                            <span className="text-stone-500 dark:text-stone-400">{tr('Valid Until', 'செல்லுபடியாகும் தேதி')}</span>
                            <span className="font-bold text-stone-800 dark:text-stone-200">{formatFixedDateLabel(checkoutSession.plan.fixedExpiryDate)}</span>
                          </div>
                        )}
                        <div className="flex justify-between items-center pt-2 mt-1 border-t border-amber-300/60 dark:border-stone-700">
                          <span className="text-sm font-black text-stone-900 dark:text-stone-100">{tr('Payment Required', 'கட்டணம்')}</span>
                          <span className="text-sm font-black text-emerald-700 dark:text-emerald-400">
                            {tr('No Payment Required', 'கட்டணம் தேவையில்லை')}
                          </span>
                        </div>
                      </>
                    ) : (
                      <>
                        {checkoutSession.discountInr > 0 && (
                          <div className="flex justify-between items-center text-emerald-700 dark:text-emerald-400">
                            <span>{tr(`Promo Discount (${checkoutSession.appliedCouponCode})`, `கூப்பன் தள்ளுபடி (${checkoutSession.appliedCouponCode})`)}</span>
                            <span className="font-bold">-₹{checkoutSession.discountInr}</span>
                          </div>
                        )}
                        <div className="flex justify-between items-center pt-2 mt-1 border-t border-amber-300/60 dark:border-stone-700">
                          <span className="text-sm font-black text-stone-900 dark:text-stone-100">{tr('Total Payable', 'மொத்தத் தொகை')}</span>
                          <span className="text-lg font-black text-[#7A1A22] dark:text-amber-300">
                            {Number(checkoutSession.amountInr) <= 0 ? tr('FREE', 'இலவசம்') : `₹${checkoutSession.amountInr}`}
                          </span>
                        </div>
                      </>
                    )}
                  </div>

                  {/* Promo / Coupon Code Box — Rendered ONLY if Promo Code Applicable is enabled on this plan */}
                  {isModalPromoAllowed && (
                    <div className="p-3.5 rounded-xl border border-amber-300/80 dark:border-amber-800/60 bg-amber-50/60 dark:bg-amber-950/25 space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <label className="text-[11.5px] font-black text-amber-950 dark:text-amber-200 flex items-center gap-1.5">
                          <Tag className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                          <span>{tr('Promo / Coupon Code', 'சலுகை / கூப்பன் குறியீடு')}</span>
                        </label>
                        {isModalPromoOnly && (
                          <span className="text-[10px] font-bold text-emerald-700 dark:text-emerald-400">
                            {tr('Required to Unlock', 'திறக்க அவசியம்')}
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-2">
                        <input
                          type="text"
                          value={modalCouponInput}
                          onChange={(e) => {
                            setModalCouponInput(e.target.value.toUpperCase().replace(/[^A-Z0-9_-]/g, ''));
                            if (checkoutErr) setCheckoutErr('');
                          }}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              e.preventDefault();
                              if (isModalPromoOnly) handleRedeemModalPromo();
                              else handleApplyModalCoupon();
                            }
                          }}
                          placeholder={tr('ENTER PROMO CODE', 'சலுகைக் குறியீட்டை உள்ளிடவும்')}
                          className="flex-1 px-3 py-2 rounded-xl border border-amber-300 dark:border-stone-700 bg-white dark:bg-stone-950 text-xs font-mono font-bold uppercase text-stone-900 dark:text-stone-100 focus:outline-none focus:ring-2 focus:ring-amber-500/40"
                        />
                        <button
                          type="button"
                          disabled={modalCheckingCoupon || !modalCouponInput.trim()}
                          onClick={handleApplyModalCoupon}
                          className="px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-black text-xs cursor-pointer disabled:opacity-50 shrink-0"
                        >
                          {modalCheckingCoupon ? tr('Checking...', 'சரிபார்க்கிறது...') : tr('Apply', 'பயன்படுத்து')}
                        </button>
                      </div>
                      {modalCouponMsg && (
                        <div className="text-[11px] font-bold text-emerald-700 dark:text-emerald-400">
                          ✓ {modalCouponMsg}
                        </div>
                      )}
                      {isModalPromoOnly && !modalCouponMsg && (
                        <p className="text-[10.5px] text-amber-900/80 dark:text-amber-200/80">
                          {tr(
                            'Enter your valid Promo Code above to activate this plan immediately — no payment required.',
                            'கட்டணமின்றி இந்தத் திட்டத்தை உடனே செயல்படுத்த உங்கள் சரியான சலுகைக் குறியீட்டை மேலே உள்ளிடவும்.'
                          )}
                        </p>
                      )}
                    </div>
                  )}

                  {/* Payment Method Selector — NEVER shown for Promo-Code-Only plans or when total payable is ₹0 */}
                  {!isModalPromoOnly && Number(checkoutSession.amountInr) > 0 && (
                  <div className="space-y-2.5">
                    <div className="text-[11px] font-bold text-stone-700 dark:text-stone-300">
                      {tr('Choose Payment Method', 'கட்டண முறையைத் தேர்ந்தெடுக்கவும்')}
                    </div>
                    <div className="grid grid-cols-3 gap-2">
                      {[
                        { id: 'upi', title: 'UPI / QR', sub: 'GPay • PhonePe' },
                        { id: 'card', title: tr('Card', 'அட்டை'), sub: 'Visa • RuPay' },
                        { id: 'netbanking', title: tr('Net Banking', 'நெட் பேங்கிங்'), sub: tr('All Banks', 'அனைத்து வங்கி') },
                      ].map((m) => (
                        <button
                          key={m.id}
                          type="button"
                          onClick={() => {
                            setSelectedPayMethod(m.id);
                            setCheckoutErr('');
                          }}
                          className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                            selectedPayMethod === m.id
                              ? 'bg-amber-50 dark:bg-amber-950/40 border-[#7A1A22] dark:border-amber-500 ring-1 ring-[#7A1A22]/30'
                              : 'bg-white dark:bg-stone-900 border-stone-200 dark:border-stone-700 hover:border-amber-400'
                          }`}
                        >
                          <div className="text-xs font-black text-stone-900 dark:text-stone-100">{m.title}</div>
                          <div className="text-[10px] text-stone-500 dark:text-stone-400 mt-0.5 truncate">{m.sub}</div>
                        </button>
                      ))}
                    </div>

                    {/* Dynamic Next Step Form Based on Selected Payment Method */}
                    <div className="p-3.5 rounded-xl border border-stone-200 dark:border-stone-700 bg-white dark:bg-stone-900/60 space-y-2.5">
                      {selectedPayMethod === 'upi' && (
                        <>
                          <label className="block text-[11px] font-bold text-stone-700 dark:text-stone-300">
                            {tr('Enter UPI ID / VPA', 'UPI ID உள்ளிடவும்')}
                          </label>
                          <input
                            type="text"
                            value={upiId}
                            onChange={(e) => setUpiId(e.target.value)}
                            placeholder="yourname@okaxis  or  9876543210@ybl"
                            className="w-full px-3 py-2 rounded-lg border border-stone-300 dark:border-stone-700 bg-[#FFFDF8] dark:bg-stone-950 text-xs font-semibold text-stone-900 dark:text-stone-100 focus:outline-none focus:ring-2 focus:ring-amber-500/40"
                          />
                          <div className="flex flex-wrap gap-1.5">
                            {['@okaxis', '@okicici', '@ybl', '@paytm', '@upi'].map((suffix) => (
                              <button
                                key={suffix}
                                type="button"
                                onClick={() => {
                                  const base = (upiId.split('@')[0] || 'astrojit').trim();
                                  setUpiId(`${base}${suffix}`);
                                }}
                                className="px-2 py-0.5 rounded-md bg-stone-100 dark:bg-stone-800 hover:bg-amber-100 dark:hover:bg-amber-900/40 text-[10px] font-bold text-stone-600 dark:text-stone-300 cursor-pointer"
                              >
                                {suffix}
                              </button>
                            ))}
                          </div>
                          <p className="text-[10.5px] text-stone-500 dark:text-stone-400">
                            {tr(
                              `A payment collect request for ₹${checkoutSession.amountInr} will be sent to your UPI app.`,
                              `₹${checkoutSession.amountInr} கட்டண கோரிக்கை உங்கள் UPI செயலியில் அனுப்பப்படும்.`
                            )}
                          </p>
                        </>
                      )}

                      {selectedPayMethod === 'card' && (
                        <>
                          <div className="space-y-1">
                            <label className="block text-[11px] font-bold text-stone-700 dark:text-stone-300">
                              {tr('Cardholder Name', 'அட்டைதாரர் பெயர்')}
                            </label>
                            <input
                              type="text"
                              value={cardName}
                              onChange={(e) => setCardName(e.target.value)}
                              placeholder={tr('Name as printed on card', 'அட்டையில் உள்ள பெயர்')}
                              className="w-full px-3 py-2 rounded-lg border border-stone-300 dark:border-stone-700 bg-[#FFFDF8] dark:bg-stone-950 text-xs font-semibold text-stone-900 dark:text-stone-100 focus:outline-none focus:ring-2 focus:ring-amber-500/40"
                            />
                          </div>
                          <div className="space-y-1">
                            <div className="flex items-center justify-between">
                              <label className="text-[11px] font-bold text-stone-700 dark:text-stone-300">
                                {tr('Card Number', 'அட்டை எண்')}
                              </label>
                              {cardNumber.replace(/\D/g, '').length > 0 && (
                                <span className="text-[10px] font-black text-[#7A1A22] dark:text-amber-400">
                                  {cardNumber.startsWith('4') ? 'VISA' : cardNumber.startsWith('5') ? 'MASTERCARD' : cardNumber.startsWith('6') ? 'RUPAY' : 'CARD'}
                                </span>
                              )}
                            </div>
                            <input
                              type="text"
                              inputMode="numeric"
                              maxLength={19}
                              value={cardNumber}
                              onChange={(e) => {
                                const digits = e.target.value.replace(/\D/g, '').slice(0, 16);
                                setCardNumber(digits.replace(/(\d{4})(?=\d)/g, '$1 '));
                              }}
                              placeholder="XXXX XXXX XXXX XXXX"
                              className="w-full px-3 py-2 rounded-lg border border-stone-300 dark:border-stone-700 bg-[#FFFDF8] dark:bg-stone-950 text-xs font-mono font-bold text-stone-900 dark:text-stone-100 focus:outline-none focus:ring-2 focus:ring-amber-500/40"
                            />
                          </div>
                          <div className="grid grid-cols-2 gap-2.5">
                            <div className="space-y-1">
                              <label className="block text-[11px] font-bold text-stone-700 dark:text-stone-300">
                                {tr('Expiry (MM/YY)', 'காலாவதி (MM/YY)')}
                              </label>
                              <input
                                type="text"
                                inputMode="numeric"
                                maxLength={5}
                                value={cardExpiry}
                                onChange={(e) => {
                                  const d = e.target.value.replace(/\D/g, '').slice(0, 4);
                                  setCardExpiry(d.length > 2 ? `${d.slice(0, 2)}/${d.slice(2)}` : d);
                                }}
                                placeholder="MM/YY"
                                className="w-full px-3 py-2 rounded-lg border border-stone-300 dark:border-stone-700 bg-[#FFFDF8] dark:bg-stone-950 text-xs font-mono font-bold text-stone-900 dark:text-stone-100 focus:outline-none focus:ring-2 focus:ring-amber-500/40"
                              />
                            </div>
                            <div className="space-y-1">
                              <label className="block text-[11px] font-bold text-stone-700 dark:text-stone-300">
                                CVV
                              </label>
                              <input
                                type="password"
                                inputMode="numeric"
                                maxLength={4}
                                value={cardCvv}
                                onChange={(e) => setCardCvv(e.target.value.replace(/\D/g, '').slice(0, 4))}
                                placeholder="•••"
                                className="w-full px-3 py-2 rounded-lg border border-stone-300 dark:border-stone-700 bg-[#FFFDF8] dark:bg-stone-950 text-xs font-mono font-bold text-stone-900 dark:text-stone-100 focus:outline-none focus:ring-2 focus:ring-amber-500/40"
                              />
                            </div>
                          </div>
                        </>
                      )}

                      {selectedPayMethod === 'netbanking' && (
                        <>
                          <label className="block text-[11px] font-bold text-stone-700 dark:text-stone-300">
                            {tr('Select Popular Bank', 'பிரபல வங்கியைத் தேர்ந்தெடுக்கவும்')}
                          </label>
                          <div className="grid grid-cols-3 gap-1.5">
                            {['State Bank of India', 'ICICI Bank', 'Axis Bank', 'Kotak Bank', 'Indian Bank', 'Canara Bank'].map((bk) => (
                              <button
                                key={bk}
                                type="button"
                                onClick={() => setSelectedBank(bk)}
                                className={`px-2 py-1.5 rounded-lg border text-[10.5px] font-bold truncate cursor-pointer transition-all ${
                                  selectedBank === bk
                                    ? 'bg-amber-50 dark:bg-amber-950/40 border-[#7A1A22] text-[#7A1A22] dark:text-amber-300'
                                    : 'bg-stone-50 dark:bg-stone-800 border-stone-200 dark:border-stone-700 text-stone-700 dark:text-stone-300'
                                }`}
                              >
                                {bk.replace(' Bank', '').replace('State of India', 'SBI')}
                              </button>
                            ))}
                          </div>
                          <select
                            value={selectedBank}
                            onChange={(e) => setSelectedBank(e.target.value)}
                            className="w-full px-3 py-2 rounded-lg border border-stone-300 dark:border-stone-700 bg-[#FFFDF8] dark:bg-stone-950 text-xs font-semibold text-stone-900 dark:text-stone-100"
                          >
                            {[
                              'State Bank of India',
                              'ICICI Bank',
                              'Axis Bank',
                              'Kotak Bank',
                              'Indian Bank',
                              'Canara Bank',
                              'Punjab National Bank',
                              'Bank of Baroda',
                              'Union Bank of India',
                              'Indian Overseas Bank',
                              'Federal Bank',
                              'IDFC FIRST Bank',
                              'IndusInd Bank',
                              'Yes Bank',
                            ].map((bk) => (
                              <option key={bk} value={bk}>{bk}</option>
                            ))}
                          </select>
                        </>
                      )}
                    </div>
                  </div>
                  )}

                  {checkoutErr && (
                    <div className="p-2.5 rounded-lg bg-rose-50 dark:bg-rose-950/40 border border-rose-300 dark:border-rose-800 text-[11px] font-bold text-rose-700 dark:text-rose-300">
                      {checkoutErr}
                    </div>
                  )}

                  {/* Security Assurance Strip */}
                  <div className="flex items-center justify-center gap-2 text-[10.5px] text-stone-500 dark:text-stone-400 bg-stone-50 dark:bg-stone-900/50 py-2 px-3 rounded-lg border border-stone-200/70 dark:border-stone-800">
                    <Lock className="w-3 h-3 text-emerald-600 shrink-0" />
                    <span>
                      {isModalPromoOnly
                        ? tr('No Payment Required • Instant Promo Code Activation', 'கட்டணம் தேவையில்லை • உடனடி சலுகைக் குறியீடு செயல்பாடு')
                        : tr('100% Secure Payment • Instant Subscription Activation', '100% பாதுகாப்பான கட்டணம் • உடனடி சந்தா செயல்பாடு')}
                    </span>
                  </div>

                  {/* Action Buttons */}
                  <div className="flex items-center justify-end gap-2.5 pt-1">
                    <button
                      type="button"
                      onClick={() => setCheckoutSession(null)}
                      className="px-4 py-2.5 rounded-xl border border-stone-300 dark:border-stone-700 text-stone-700 dark:text-stone-300 font-bold cursor-pointer hover:bg-stone-50 dark:hover:bg-stone-800"
                    >
                      {tr('Cancel', 'ரத்து')}
                    </button>
                    <button
                      type="button"
                      disabled={verifyingOrder}
                      onClick={isModalPromoOnly || Number(checkoutSession.amountInr) <= 0 ? handleRedeemModalPromo : handleCompleteCheckout}
                      className="flex-1 py-2.5 px-4 rounded-xl bg-gradient-to-r from-[#7A1A22] to-[#99222C] hover:from-[#5E1218] hover:to-[#7A1A22] text-amber-100 font-black cursor-pointer disabled:opacity-60 flex items-center justify-center gap-1.5 shadow-md"
                    >
                      <CheckCircle2 className="w-4 h-4 text-amber-300" />
                      <span>
                        {verifyingOrder
                          ? tr('Activating Plan...', 'திட்டம் செயல்படுத்தப்படுகிறது...')
                          : isModalPromoOnly || Number(checkoutSession.amountInr) <= 0
                          ? tr('Redeem Promo & Activate Plan', 'குறியீட்டைப் பயன்படுத்தி செயல்படுத்துக')
                          : tr(`Pay ₹${checkoutSession.amountInr} Securely`, `₹${checkoutSession.amountInr} பாதுகாப்பாக செலுத்துக`)}
                      </span>
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
        );
      })()}

      <TabDisclaimer variant="subscription" />
    </div>
  );
}
