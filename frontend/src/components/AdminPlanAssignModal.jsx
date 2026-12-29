import React, { useState, useEffect } from 'react';
import { Crown, X, CheckCircle2, Send, ShieldOff, Sparkles, Users } from 'lucide-react';
import { API } from '../api';

export default function AdminPlanAssignModal({
  targetUser = null,       // Single mode: { id, name, mobile, activePlanId, subscriptionPlanName, subscriptionExpiresAt }
  targetUsers = null,      // Bulk mode: Array of user objects
  targetRole = 'astrologer', // 'astrologer' | 'client' | 'vendor'
  onClose,
  onAssigned,
}) {
  const isBulk = Array.isArray(targetUsers) && targetUsers.length > 0;
  const usersList = isBulk ? targetUsers : (targetUser ? [targetUser] : []);

  const [plans, setPlans] = useState([]);
  const [loadingPlans, setLoadingPlans] = useState(true);
  const [selectedPlanId, setSelectedPlanId] = useState('');
  const [paymentMode, setPaymentMode] = useState('complimentary');
  const [paidAmountInr, setPaidAmountInr] = useState(0);
  const [customDays, setCustomDays] = useState('');
  const [skipAlreadyActive, setSkipAlreadyActive] = useState(false);
  const [note, setNote] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [revoking, setRevoking] = useState(false);
  const [result, setResult] = useState(null);

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        setLoadingPlans(true);
        const res = await API.getSubscriptionPlans(true);
        const all = Array.isArray(res?.plans) ? res.plans : (Array.isArray(res) ? res : []);
        const eligible = all.filter(
          (p) =>
            p.active !== false &&
            (p.targetRole === targetRole || (targetRole === 'client' && p.targetRole === 'matrimony'))
        );
        if (active) {
          setPlans(eligible);
          if (eligible.length > 0) {
            setSelectedPlanId(eligible[0].id);
          }
        }
      } catch (err) {
        console.error('Failed to load plans:', err);
      } finally {
        if (active) setLoadingPlans(false);
      }
    }
    load();
    return () => { active = false; };
  }, [targetRole]);

  const selectedPlan = plans.find((p) => p.id === selectedPlanId) || null;

  useEffect(() => {
    if (paymentMode === 'complimentary') {
      setPaidAmountInr(0);
    } else if (selectedPlan) {
      setPaidAmountInr(Number(selectedPlan.priceInr || 0));
    }
  }, [paymentMode, selectedPlanId]);

  if (usersList.length === 0) return null;

  const nowMs = Date.now();
  const isUserActivePlan = (u) => {
    const hasPlan = Boolean(u?.activePlanId || u?.subscriptionPlanName);
    if (!hasPlan) return false;
    return !u.subscriptionExpiresAt || new Date(u.subscriptionExpiresAt).getTime() > nowMs;
  };
  const isUserExpiredPlan = (u) => {
    const hasPlan = Boolean(u?.activePlanId || u?.subscriptionPlanName);
    if (!hasPlan || !u.subscriptionExpiresAt) return false;
    return new Date(u.subscriptionExpiresAt).getTime() <= nowMs;
  };

  const activePlanCount = usersList.filter(isUserActivePlan).length;
  const expiredPlanCount = usersList.filter(isUserExpiredPlan).length;
  const noPlanCount = usersList.length - activePlanCount - expiredPlanCount;
  const anyHasPlanCount = activePlanCount + expiredPlanCount;
  const roleSingular = targetRole === 'astrologer' ? 'Astrologer' : targetRole === 'vendor' ? 'Vendor' : 'Client';
  const rolePlural = targetRole === 'astrologer' ? 'Astrologers' : targetRole === 'vendor' ? 'Vendors' : 'Clients';
  const effectiveBatchTargetCount = isBulk
    ? (skipAlreadyActive ? usersList.length - activePlanCount : usersList.length)
    : 1;

  const handleAssign = async (e) => {
    e.preventDefault();
    if (!selectedPlanId) {
      alert('Please select a subscription plan.');
      return;
    }
    if (isBulk && effectiveBatchTargetCount === 0) {
      alert(`All ${usersList.length} selected ${rolePlural.toLowerCase()} already have an active plan. Switch to "Overwrite / Upgrade all selected" to replace their plans.`);
      return;
    }
    try {
      setSubmitting(true);
      if (isBulk) {
        const res = await API.bulkAssignCompanySubscriptionPlan({
          userIds: usersList.map((u) => u.id).filter(Boolean),
          userRole: targetRole,
          planId: selectedPlanId,
          paymentMode,
          paidAmountInr: paymentMode === 'complimentary' ? 0 : Number(paidAmountInr || 0),
          customDays: Number(customDays) || 0,
          skipAlreadyActive,
          note,
        });
        if (res?.success) {
          setResult({ ...res, isBulk: true });
          if (onAssigned) onAssigned({ ...res, isBulk: true });
        }
      } else {
        const res = await API.assignCompanySubscriptionPlan({
          userId: targetUser.id,
          userRole: targetRole,
          planId: selectedPlanId,
          paymentMode,
          paidAmountInr: paymentMode === 'complimentary' ? 0 : Number(paidAmountInr || 0),
          customDays: Number(customDays) || 0,
          note,
        });
        if (res?.success) {
          setResult(res);
          if (onAssigned) onAssigned(res);
        }
      }
    } catch (err) {
      alert(err?.message || 'Failed to activate plan');
    } finally {
      setSubmitting(false);
    }
  };

  const handleRevoke = async () => {
    if (isBulk) {
      if (!window.confirm(`Revoke active subscription plans from ${anyHasPlanCount} selected ${rolePlural.toLowerCase()}?`)) return;
      try {
        setRevoking(true);
        const res = await API.bulkRevokeCompanySubscriptionPlan({
          userIds: usersList.map((u) => u.id).filter(Boolean),
          userRole: targetRole,
          note,
        });
        if (onAssigned) onAssigned({ ...res, revoked: true, isBulk: true });
        onClose();
      } catch (err) {
        alert(err?.message || 'Failed to revoke plans');
      } finally {
        setRevoking(false);
      }
      return;
    }

    if (!window.confirm(`Revoke active subscription plan from ${targetUser.name || targetUser.mobile}?`)) return;
    try {
      setRevoking(true);
      await API.revokeCompanySubscriptionPlan({
        userId: targetUser.id,
        userRole: targetRole,
      });
      if (onAssigned) onAssigned({ revoked: true });
      onClose();
    } catch (err) {
      alert(err?.message || 'Failed to revoke plan');
    } finally {
      setRevoking(false);
    }
  };

  const cleanPhone = !isBulk ? String(targetUser?.mobile || '').replace(/\D/g, '').slice(-10) : '';
  const expText = result?.subscriptionExpiresAt
    ? new Date(result.subscriptionExpiresAt).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })
    : '—';
  const waText = !isBulk && result
    ? `🙏 *Astrojit Subscription Activated*\n\n` +
      `👤 *Name:* ${targetUser.name || 'Member'}\n` +
      `👑 *Plan:* ${result.planName}\n` +
      `📅 *Valid Until:* ${expText}\n` +
      `🌐 *Login:* https://astrojit.co.in/\n\n` +
      `Your Astrojit account is now active with full plan benefits!`
    : '';

  return (
    <div
      className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-3"
      onClick={() => { if (!submitting && !revoking) onClose(); }}
    >
      <div
        className="bg-white dark:bg-[#1E1815] border border-amber-300 dark:border-stone-700 rounded-2xl max-w-lg w-full p-5 space-y-4 shadow-2xl max-h-[90vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-slate-100 dark:border-stone-800 pb-3">
          <div className="flex items-center gap-2">
            <Crown className="w-5 h-5 text-amber-600 shrink-0" />
            <div>
              <h3 className="text-sm font-black text-slate-900 dark:text-stone-100">
                {isBulk
                  ? `Bulk Plan Allotment (${usersList.length} ${rolePlural})`
                  : 'Activate Subscription Plan'}
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-stone-400">
                {isBulk
                  ? `Activate or update subscription plan across ${usersList.length} selected ${rolePlural.toLowerCase()}`
                  : `${targetUser.name || 'User'} • ${cleanPhone ? `+91 ${cleanPhone}` : targetUser.id} (${roleSingular})`}
              </p>
            </div>
          </div>
          <button
            type="button"
            disabled={submitting || revoking}
            onClick={onClose}
            className="p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {result ? (
          <div className="space-y-4">
            <div className="p-4 rounded-xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 space-y-1.5 text-xs">
              <div className="font-black text-emerald-900 dark:text-emerald-300 flex items-center gap-1.5 text-sm">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                <span>{isBulk ? 'Bulk Plan Allotment Complete!' : 'Plan Activated Successfully!'}</span>
              </div>
              {isBulk ? (
                <>
                  <div className="text-slate-700 dark:text-stone-300 font-semibold">{result.message}</div>
                  <div className="flex flex-wrap gap-1.5 pt-1 text-[11px] font-bold">
                    <span className="px-2 py-0.5 rounded-full bg-emerald-600 text-white">
                      ✓ {result.activatedCount ?? 0} Activated
                    </span>
                    {(result.skippedCount ?? 0) > 0 && (
                      <span className="px-2 py-0.5 rounded-full bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 border border-amber-300 dark:border-amber-800">
                        ⏭ {result.skippedCount} Skipped (Already Active)
                      </span>
                    )}
                    {(result.failedCount ?? 0) > 0 && (
                      <span className="px-2 py-0.5 rounded-full bg-rose-100 dark:bg-rose-950/60 text-rose-800 dark:text-rose-300 border border-rose-300 dark:border-rose-800">
                        ✕ {result.failedCount} Failed
                      </span>
                    )}
                    {result.subscriptionExpiresAt && (
                      <span className="px-2 py-0.5 rounded-full bg-white dark:bg-stone-900 text-slate-700 dark:text-stone-200 border border-slate-200 dark:border-stone-700">
                        Valid Until: {expText}
                      </span>
                    )}
                  </div>
                </>
              ) : (
                <div className="text-slate-700 dark:text-stone-300">
                  <strong>Plan:</strong> {result.planName} • <strong>Valid Until:</strong> {expText}
                </div>
              )}
              <div className="text-[11px] text-slate-500 font-mono">Ref: {result.orderRef || result.batchRef}</div>
            </div>
            <div className="flex flex-wrap items-center justify-end gap-2">
              {!isBulk && cleanPhone.length === 10 && (
                <a
                  href={`https://wa.me/91${cleanPhone}?text=${encodeURIComponent(waText)}`}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black"
                >
                  <Send className="w-3.5 h-3.5" /> Notify on WhatsApp
                </a>
              )}
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-900 text-white text-xs font-black cursor-pointer"
              >
                Done
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleAssign} className="space-y-3 text-xs">
            {/* Single Mode Current Plan Banner */}
            {!isBulk && (targetUser.activePlanId || targetUser.subscriptionPlanName) && (
              <div className="p-3 rounded-xl bg-amber-50/70 dark:bg-amber-950/25 border border-amber-200 dark:border-amber-800/50 flex items-center justify-between gap-2">
                <div>
                  <div className="text-[10px] font-bold uppercase text-amber-800 dark:text-amber-300">Current Active Plan</div>
                  <div className="font-black text-slate-900 dark:text-stone-100">
                    {targetUser.subscriptionPlanName || targetUser.activePlanId}
                  </div>
                </div>
                <button
                  type="button"
                  disabled={revoking}
                  onClick={handleRevoke}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-rose-100 hover:bg-rose-200 text-rose-800 text-[11px] font-bold cursor-pointer"
                >
                  <ShieldOff className="w-3.5 h-3.5" /> {revoking ? 'Revoking...' : 'Revoke Plan'}
                </button>
              </div>
            )}

            {/* Bulk Mode Summary & Preview Chips + Bulk Revoke */}
            {isBulk && (
              <div className="p-3 rounded-xl bg-amber-50/70 dark:bg-amber-950/25 border border-amber-200 dark:border-amber-800/50 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 font-black text-slate-900 dark:text-stone-100">
                    <Users className="w-3.5 h-3.5 text-amber-700 dark:text-amber-400" />
                    <span>{usersList.length} {rolePlural} Selected</span>
                  </div>
                  <div className="flex flex-wrap items-center gap-1 text-[10px] font-bold">
                    {noPlanCount > 0 && (
                      <span className="px-2 py-0.5 rounded-full bg-slate-200/80 dark:bg-stone-800 text-slate-700 dark:text-stone-300">
                        {noPlanCount} No Plan
                      </span>
                    )}
                    {activePlanCount > 0 && (
                      <span className="px-2 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300">
                        {activePlanCount} Active
                      </span>
                    )}
                    {expiredPlanCount > 0 && (
                      <span className="px-2 py-0.5 rounded-full bg-rose-100 dark:bg-rose-950/60 text-rose-800 dark:text-rose-300">
                        {expiredPlanCount} Expired
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex flex-wrap gap-1 max-h-20 overflow-y-auto">
                  {usersList.slice(0, 10).map((u) => (
                    <span
                      key={u.id}
                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-white dark:bg-[#1E1815] border border-amber-200/80 dark:border-stone-700 text-[10px] font-semibold text-slate-700 dark:text-stone-200"
                    >
                      <span>{u.name || u.mobile || u.id}</span>
                      <span className="text-[9px] text-slate-400">
                        ({u.subscriptionPlanName || 'No Plan'})
                      </span>
                    </span>
                  ))}
                  {usersList.length > 10 && (
                    <span className="px-2 py-0.5 rounded-lg bg-amber-100 dark:bg-amber-950/60 text-amber-900 dark:text-amber-300 text-[10px] font-bold">
                      +{usersList.length - 10} more
                    </span>
                  )}
                </div>

                {anyHasPlanCount > 0 && (
                  <div className="pt-1.5 border-t border-amber-200/70 dark:border-amber-800/40 flex flex-wrap items-center justify-between gap-2">
                    <span className="text-[10.5px] font-semibold text-amber-900 dark:text-amber-300">
                      {anyHasPlanCount} selected {anyHasPlanCount === 1 ? 'account has' : 'accounts have'} a plan.
                    </span>
                    <button
                      type="button"
                      disabled={revoking || submitting}
                      onClick={handleRevoke}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-rose-100 hover:bg-rose-200 dark:bg-rose-950/50 dark:hover:bg-rose-900/60 text-rose-800 dark:text-rose-300 text-[10.5px] font-bold cursor-pointer"
                    >
                      <ShieldOff className="w-3 h-3" />
                      <span>{revoking ? 'Revoking...' : `Revoke Plans (${anyHasPlanCount})`}</span>
                    </button>
                  </div>
                )}
              </div>
            )}

            <label className="block space-y-1">
              <span className="font-bold text-slate-700 dark:text-stone-300">Select Subscription Plan *</span>
              {loadingPlans ? (
                <div className="py-2 text-slate-400">Loading plans...</div>
              ) : plans.length === 0 ? (
                <div className="py-2 text-rose-600 font-semibold">No active plans found for {targetRole}. Create one in Subscription Plans tab first.</div>
              ) : (
                <select
                  required
                  value={selectedPlanId}
                  onChange={(e) => setSelectedPlanId(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-stone-700 bg-white dark:bg-stone-900 font-semibold"
                >
                  {plans.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} — {p.promoCodeOnly || p.billingCycle === 'promo_code' ? 'Promo Code (No Payment)' : `₹${p.priceInr} / ${p.billingCycle}`}{p.validityMode === 'fixed_date' && p.fixedExpiryDate ? ` (Till ${p.fixedExpiryDate})` : ''}
                    </option>
                  ))}
                </select>
              )}
            </label>

            {/* Bulk Safety Handling for Users Already on an Active Plan */}
            {isBulk && activePlanCount > 0 && (
              <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-stone-900/70 border border-slate-200 dark:border-stone-800 space-y-1.5">
                <div className="text-[10.5px] font-bold text-slate-700 dark:text-stone-300">
                  Existing Active Plans ({activePlanCount} {activePlanCount === 1 ? 'account' : 'accounts'}):
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={() => setSkipAlreadyActive(false)}
                    className={`px-2.5 py-1.5 rounded-lg border text-left text-[11px] font-bold cursor-pointer transition-colors ${
                      !skipAlreadyActive
                        ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-400 dark:border-emerald-700 text-emerald-900 dark:text-emerald-200'
                        : 'bg-white dark:bg-stone-900 border-slate-200 dark:border-stone-700 text-slate-600 dark:text-stone-400'
                    }`}
                  >
                    Overwrite / Upgrade All ({usersList.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setSkipAlreadyActive(true)}
                    className={`px-2.5 py-1.5 rounded-lg border text-left text-[11px] font-bold cursor-pointer transition-colors ${
                      skipAlreadyActive
                        ? 'bg-amber-50 dark:bg-amber-950/40 border-amber-400 dark:border-amber-700 text-amber-900 dark:text-amber-200'
                        : 'bg-white dark:bg-stone-900 border-slate-200 dark:border-stone-700 text-slate-600 dark:text-stone-400'
                    }`}
                  >
                    Skip Active — Only No Plan / Expired ({usersList.length - activePlanCount})
                  </button>
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className="block space-y-1">
                <span className="font-bold text-slate-700 dark:text-stone-300">Payment Mode</span>
                <select
                  value={paymentMode}
                  onChange={(e) => setPaymentMode(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-stone-700 bg-white dark:bg-stone-900"
                >
                  <option value="complimentary">Complimentary / Free (₹0)</option>
                  <option value="upi">UPI Offline Transfer</option>
                  <option value="cash">Cash Received</option>
                  <option value="bank_transfer">Bank Transfer (NEFT/IMPS)</option>
                </select>
              </label>

              <label className="block space-y-1">
                <span className="font-bold text-slate-700 dark:text-stone-300">
                  {isBulk ? 'Amount Received per Account (₹)' : 'Amount Received (₹)'}
                </span>
                <input
                  type="number"
                  min="0"
                  disabled={paymentMode === 'complimentary'}
                  value={paidAmountInr}
                  onChange={(e) => setPaidAmountInr(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-stone-700 bg-white dark:bg-stone-900 disabled:opacity-50 font-mono font-bold"
                />
                {isBulk && paymentMode !== 'complimentary' && effectiveBatchTargetCount > 0 && (
                  <span className="block text-[10px] font-bold text-emerald-700 dark:text-emerald-400">
                    Batch Total: ₹{(Number(paidAmountInr || 0) * effectiveBatchTargetCount).toLocaleString('en-IN')} ({effectiveBatchTargetCount} × ₹{Number(paidAmountInr || 0)})
                  </span>
                )}
              </label>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className="block space-y-1">
                <span className="font-bold text-slate-700 dark:text-stone-300">Custom Validity Days (Optional)</span>
                <input
                  type="number"
                  min="0"
                  placeholder="Leave blank for plan default"
                  value={customDays}
                  onChange={(e) => setCustomDays(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-stone-700 bg-white dark:bg-stone-900"
                />
              </label>

              <label className="block space-y-1">
                <span className="font-bold text-slate-700 dark:text-stone-300">Reference / Admin Note</span>
                <input
                  type="text"
                  placeholder={isBulk ? 'e.g. Launch Offer Batch / Camp Allotment' : 'e.g. GPay UTR / Launch Gift'}
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-stone-700 bg-white dark:bg-stone-900"
                />
              </label>
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t border-slate-100 dark:border-stone-800">
              <button
                type="button"
                disabled={submitting || revoking}
                onClick={onClose}
                className="px-4 py-2 rounded-xl border border-slate-300 dark:border-stone-700 font-bold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting || revoking || !selectedPlanId || (isBulk && effectiveBatchTargetCount === 0)}
                className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-black cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>
                  {submitting
                    ? 'Activating...'
                    : isBulk
                      ? `Allot Plan to ${effectiveBatchTargetCount} ${effectiveBatchTargetCount === 1 ? roleSingular : rolePlural}`
                      : 'Activate Plan Now'}
                </span>
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
