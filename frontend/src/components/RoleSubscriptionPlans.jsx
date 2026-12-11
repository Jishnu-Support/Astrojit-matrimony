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
      const returnUrl = `${window.location.origin}${window.location.pathname}`;
      const res = await API.createSubscriptionHdfcCheckout(plan.id, appliedCoupon?.code || '', returnUrl);

      if (res?.freeActivated) {
        setMessage(
          tr(
            `Successfully activated ${plan.name}${res?.appliedCouponCode ? ` with coupon ${res.appliedCouponCode}` : ''}! Your subscription is now active.`,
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
      setCheckoutSession({
        ...res,
        planNameTa: plan.nameTa || plan.name,
      });
    } catch (err) {
      setError(err.message || tr('Could not initiate payment checkout.', 'கட்டணத்தைத் தொடங்க முடியவில்லை.'));
    } finally {
      setActivatingId(null);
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
                          ? tr('Preparing Checkout...', 'கட்டணப் பக்கம் தயாராகிறது...')
                          : computeCouponPrice(plan).final <= 0
                          ? tr('Activate Free Plan', 'இலவச திட்டத்தை செயல்படுத்து')
                          : activePlanId
                          ? tr(`Proceed to Pay ₹${computeCouponPrice(plan).final}`, `₹${computeCouponPrice(plan).final} செலுத்தி மாறுக`)
                          : tr(`Proceed to Pay ₹${computeCouponPrice(plan).final}`, `₹${computeCouponPrice(plan).final} செலுத்தி தொடர்க`)}
                      </span>
                    </button>
                  )}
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
                  <th className="py-1.5">{tr('Date', 'தேதி')}</th>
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
                    <td className="py-1.5 text-[11px] text-stone-500">
                      {p.createdAt ? new Date(p.createdAt).toLocaleDateString(isTa ? 'ta-IN' : 'en-IN') : '-'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Clean, Professional Astrojit Secure Checkout Modal */}
      {checkoutSession && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
          <div className="w-full max-w-md rounded-2xl border border-amber-300/80 dark:border-stone-700 bg-white dark:bg-[#1E1815] shadow-2xl overflow-hidden">
            {/* Branded Royal Maroon & Gold Header */}
            <div className="px-5 py-4 bg-gradient-to-r from-[#7A1A22] to-[#5E1218] text-amber-50 flex items-center justify-between">
              <div>
                <div className="text-sm font-black flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4 text-amber-300" />
                  <span>{tr('Astrojit Secure Checkout', 'ஆஸ்ட்ரோஜித் பாதுகாப்பான கட்டணம்')}</span>
                </div>
                <div className="text-[11px] text-amber-200/85 mt-0.5">
                  {tr('256-bit SSL Encrypted • Instant Plan Activation', '256-bit SSL பாதுகாப்பு • உடனடி திட்டச் செயல்பாடு')}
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
                /* Step 2: Payment Successful Digital Receipt */
                <div className="space-y-4 py-2 text-center">
                  <div className="w-12 h-12 rounded-full bg-emerald-100 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 mx-auto flex items-center justify-center border border-emerald-300 dark:border-emerald-700">
                    <CheckCircle2 className="w-7 h-7" />
                  </div>
                  <div>
                    <h4 className="text-base font-black text-stone-900 dark:text-stone-100">
                      {tr('Payment Successful!', 'கட்டணம் வெற்றிகரமாக முடிந்தது!')}
                    </h4>
                    <p className="text-[11px] text-stone-500 dark:text-stone-400 mt-0.5">
                      {tr('Your Astrojit subscription has been activated immediately.', 'உங்கள் ஆஸ்ட்ரோஜித் சந்தா உடனடியாகச் செயல்படுத்தப்பட்டது.')}
                    </p>
                  </div>
                  <div className="text-left space-y-1.5 bg-[#FAF6EE] dark:bg-stone-900/70 p-4 rounded-xl border border-amber-200/80 dark:border-stone-800">
                    <div className="flex justify-between">
                      <span className="text-stone-500">{tr('Order ID', 'ஆர்டர் எண்')}</span>
                      <span className="font-mono font-bold text-stone-900 dark:text-stone-100">{checkoutReceipt.orderId}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-stone-500">{tr('Plan Activated', 'திட்டம்')}</span>
                      <span className="font-black text-[#7A1A22] dark:text-amber-300">{checkoutReceipt.planName}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-stone-500">{tr('Payment Method', 'கட்டண முறை')}</span>
                      <span className="font-semibold text-stone-800 dark:text-stone-200">{checkoutReceipt.methodSummary}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-stone-500">{tr('Amount Paid', 'செலுத்திய தொகை')}</span>
                      <span className="font-black text-emerald-700 dark:text-emerald-400">₹{checkoutReceipt.amountInr}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-stone-500">{tr('Date & Time', 'தேதி & நேரம்')}</span>
                      <span className="text-stone-700 dark:text-stone-300">{checkoutReceipt.paidAt}</span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setCheckoutReceipt(null);
                      setCheckoutSession(null);
                    }}
                    className="w-full py-2.5 rounded-xl bg-gradient-to-r from-[#7A1A22] to-[#99222C] text-amber-100 font-black cursor-pointer shadow-md"
                  >
                    {tr('Done — Start Using Plan', 'முடிந்தது — திட்டத்தைப் பயன்படுத்துக')}
                  </button>
                </div>
              ) : (
                <>
                  {/* Order Summary */}
                  <div className="space-y-1.5 bg-[#FAF6EE] dark:bg-stone-900/70 p-3.5 rounded-xl border border-amber-200/80 dark:border-stone-800">
                    <div className="text-[10px] font-black uppercase tracking-wider text-amber-800 dark:text-amber-400">
                      {tr('Order Summary', 'ஆர்டர் சுருக்கம்')}
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-stone-500 dark:text-stone-400">{tr('Order Reference', 'ஆர்டர் எண்')}</span>
                      <span className="font-mono text-[11px] font-bold text-stone-800 dark:text-stone-200">{checkoutSession.orderId}</span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-stone-500 dark:text-stone-400">{tr('Selected Plan', 'தேர்ந்தெடுத்த திட்டம்')}</span>
                      <span className="font-black text-stone-900 dark:text-amber-100">
                        {isTa ? (checkoutSession.planNameTa || checkoutSession.planName) : checkoutSession.planName}
                      </span>
                    </div>
                    {checkoutSession.discountInr > 0 && (
                      <div className="flex justify-between items-center text-emerald-700 dark:text-emerald-400">
                        <span>{tr(`Promo Discount (${checkoutSession.appliedCouponCode})`, `கூப்பன் தள்ளுபடி (${checkoutSession.appliedCouponCode})`)}</span>
                        <span className="font-bold">-₹{checkoutSession.discountInr}</span>
                      </div>
                    )}
                    <div className="flex justify-between items-center pt-2 mt-1 border-t border-amber-300/60 dark:border-stone-700">
                      <span className="text-sm font-black text-stone-900 dark:text-stone-100">{tr('Total Payable', 'மொத்தத் தொகை')}</span>
                      <span className="text-lg font-black text-[#7A1A22] dark:text-amber-300">₹{checkoutSession.amountInr}</span>
                    </div>
                  </div>

                  {/* Payment Method Selector */}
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

                  {checkoutErr && (
                    <div className="p-2.5 rounded-lg bg-rose-50 dark:bg-rose-950/40 border border-rose-300 dark:border-rose-800 text-[11px] font-bold text-rose-700 dark:text-rose-300">
                      {checkoutErr}
                    </div>
                  )}

                  {/* Security Assurance Strip */}
                  <div className="flex items-center justify-center gap-2 text-[10.5px] text-stone-500 dark:text-stone-400 bg-stone-50 dark:bg-stone-900/50 py-2 px-3 rounded-lg border border-stone-200/70 dark:border-stone-800">
                    <Lock className="w-3 h-3 text-emerald-600 shrink-0" />
                    <span>{tr('100% Secure Payment • Instant Subscription Activation', '100% பாதுகாப்பான கட்டணம் • உடனடி சந்தா செயல்பாடு')}</span>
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
                      onClick={handleCompleteCheckout}
                      className="flex-1 py-2.5 px-4 rounded-xl bg-gradient-to-r from-[#7A1A22] to-[#99222C] hover:from-[#5E1218] hover:to-[#7A1A22] text-amber-100 font-black cursor-pointer disabled:opacity-60 flex items-center justify-center gap-1.5 shadow-md"
                    >
                      <CheckCircle2 className="w-4 h-4 text-amber-300" />
                      <span>
                        {verifyingOrder
                          ? tr('Processing Payment...', 'கட்டணம் செயலாக்கப்படுகிறது...')
                          : tr(`Pay ₹${checkoutSession.amountInr} Securely`, `₹${checkoutSession.amountInr} பாதுகாப்பாக செலுத்துக`)}
                      </span>
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      )}

      <TabDisclaimer variant="subscription" />
    </div>
  );
}
