import React, { useState, useEffect } from 'react';
import {
  Tag,
  Percent,
  Plus,
  Trash2,
  CheckCircle2,
  Save,
  RefreshCw,
  Edit3,
  X,
  IndianRupee,
  Users,
  Sparkles,
} from 'lucide-react';
import { API } from '../api';

export default function CouponsReferralsPanel() {
  const [coupons, setCoupons] = useState([]);
  const [referralConfig, setReferralConfig] = useState({
    enabled: true,
    commissionPercent: 15,
    referredDiscountPercent: 5,
    minPayoutInr: 500,
    notes: '',
  });
  const [commissions, setCommissions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [savingConfig, setSavingConfig] = useState(false);
  const [configMsg, setConfigMsg] = useState('');

  // Create / Edit Coupon form
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState({
    code: '',
    description: '',
    discountType: 'percent',
    discountValue: 15,
    targetRole: 'all',
    maxUses: 0,
    expiresAt: '',
    active: true,
  });
  const [savingCoupon, setSavingCoupon] = useState(false);
  const [couponError, setCouponError] = useState('');

  const loadAll = async () => {
    setLoading(true);
    try {
      const res = await API.getCompanyCoupons();
      setCoupons(res?.coupons || []);
      if (res?.referralConfig) setReferralConfig(res.referralConfig);
      setCommissions(res?.referralCommissions || []);
    } catch (err) {
      console.error('Failed to load coupons & referrals:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const resetForm = () => {
    setEditingId(null);
    setCouponError('');
    setForm({
      code: '',
      description: '',
      discountType: 'percent',
      discountValue: 15,
      targetRole: 'all',
      maxUses: 0,
      expiresAt: '',
      active: true,
    });
  };

  const handleSubmitCoupon = async (e) => {
    e.preventDefault();
    setSavingCoupon(true);
    setCouponError('');
    try {
      if (editingId) {
        await API.updateCompanyCoupon(editingId, form);
      } else {
        await API.createCompanyCoupon(form);
      }
      resetForm();
      await loadAll();
    } catch (err) {
      setCouponError(err.message || 'Could not save coupon.');
    } finally {
      setSavingCoupon(false);
    }
  };

  const handleEditCoupon = (c) => {
    setEditingId(c.id);
    setCouponError('');
    setForm({
      code: c.code || '',
      description: c.description || '',
      discountType: c.discountType || 'percent',
      discountValue: c.discountValue ?? 10,
      targetRole: c.targetRole || 'all',
      maxUses: c.maxUses ?? 0,
      expiresAt: c.expiresAt ? String(c.expiresAt).slice(0, 10) : '',
      active: c.active !== false,
    });
  };

  const handleToggleActive = async (c) => {
    try {
      await API.updateCompanyCoupon(c.id, { active: !(c.active !== false) });
      await loadAll();
    } catch (err) {
      alert(err.message || 'Failed to toggle coupon');
    }
  };

  const handleDeleteCoupon = async (id) => {
    if (!window.confirm('Delete this coupon permanently?')) return;
    try {
      await API.deleteCompanyCoupon(id);
      if (editingId === id) resetForm();
      await loadAll();
    } catch (err) {
      alert(err.message || 'Failed to delete coupon');
    }
  };

  const handleSaveReferralConfig = async (e) => {
    e.preventDefault();
    setSavingConfig(true);
    setConfigMsg('');
    try {
      const res = await API.updateReferralConfig(referralConfig);
      if (res?.referralConfig) setReferralConfig(res.referralConfig);
      setConfigMsg('Astrologer referral commission settings saved!');
      setTimeout(() => setConfigMsg(''), 3500);
    } catch (err) {
      alert(err.message || 'Failed to save referral settings');
    } finally {
      setSavingConfig(false);
    }
  };

  const handleToggleCommissionStatus = async (item) => {
    const nextStatus = item.status === 'paid' ? 'pending' : 'paid';
    const ref = nextStatus === 'paid' ? window.prompt('Optional Payout Reference / UTR:', item.payoutReference || '') : '';
    if (nextStatus === 'paid' && ref === null) return;
    try {
      await API.updateReferralCommissionStatus(item.id, { status: nextStatus, payoutReference: ref || '' });
      await loadAll();
    } catch (err) {
      alert(err.message || 'Failed to update commission status');
    }
  };

  const totalPendingInr = commissions
    .filter((c) => c.status !== 'paid')
    .reduce((sum, c) => sum + Number(c.commissionInr || 0), 0);
  const totalPaidInr = commissions
    .filter((c) => c.status === 'paid')
    .reduce((sum, c) => sum + Number(c.commissionInr || 0), 0);

  return (
    <div className="space-y-5 text-xs">
      {/* HEADER */}
      <div className="bg-white dark:bg-[#1E1815] border border-amber-200/80 dark:border-stone-700 rounded-2xl p-4 sm:p-5 flex flex-wrap items-center justify-between gap-3 shadow-xs">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-amber-100 dark:bg-amber-950/60 border border-amber-300 dark:border-amber-700 text-amber-700 dark:text-amber-300 flex items-center justify-center shrink-0">
            <Tag className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base sm:text-lg font-black text-slate-900 dark:text-stone-100">
              Coupons, Promo Codes &amp; Astrologer Referral Commissions
            </h2>
            <p className="text-xs text-slate-500 dark:text-stone-400">
              Create discount promo codes for subscription plans and manage astrologer referral commission rates &amp; payouts.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={loadAll}
          className="px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-stone-800 hover:bg-slate-200 dark:hover:bg-stone-700 text-slate-700 dark:text-stone-200 font-bold flex items-center gap-1.5 cursor-pointer"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          <span>Refresh</span>
        </button>
      </div>

      {/* SECTION 1: CREATE / EDIT COUPON FORM */}
      <form
        onSubmit={handleSubmitCoupon}
        className="bg-white dark:bg-[#1E1815] border border-slate-200 dark:border-stone-700 rounded-2xl p-4 sm:p-5 space-y-3 shadow-xs"
      >
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-black text-slate-900 dark:text-stone-100 flex items-center gap-2">
            <Percent className="w-4 h-4 text-amber-600" />
            <span>{editingId ? `Edit Coupon (${form.code})` : 'Create New Promo / Coupon Code'}</span>
          </h3>
          {editingId && (
            <button
              type="button"
              onClick={resetForm}
              className="text-slate-500 hover:text-slate-800 dark:hover:text-stone-200 font-bold flex items-center gap-1 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
              <span>Cancel Edit</span>
            </button>
          )}
        </div>

        {couponError && (
          <div className="p-2.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-300 dark:border-rose-800 text-rose-800 dark:text-rose-200 font-bold">
            {couponError}
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div>
            <label className="block font-bold text-slate-700 dark:text-stone-300 mb-1">Coupon Code *</label>
            <input
              type="text"
              required
              placeholder="e.g. LAUNCH20"
              value={form.code}
              onChange={(e) => setForm((p) => ({ ...p, code: e.target.value.toUpperCase() }))}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-stone-700 bg-slate-50 dark:bg-stone-900 font-mono font-black uppercase"
            />
          </div>
          <div>
            <label className="block font-bold text-slate-700 dark:text-stone-300 mb-1">Discount Type</label>
            <select
              value={form.discountType}
              onChange={(e) => setForm((p) => ({ ...p, discountType: e.target.value }))}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-stone-700 bg-slate-50 dark:bg-stone-900 font-bold"
            >
              <option value="percent">Percentage (%)</option>
              <option value="flat">Flat Amount (₹)</option>
            </select>
          </div>
          <div>
            <label className="block font-bold text-slate-700 dark:text-stone-300 mb-1">
              Discount Value ({form.discountType === 'flat' ? '₹' : '%'}) *
            </label>
            <input
              type="number"
              required
              min="1"
              max={form.discountType === 'percent' ? 100 : 100000}
              value={form.discountValue}
              onChange={(e) => setForm((p) => ({ ...p, discountValue: e.target.value }))}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-stone-700 bg-slate-50 dark:bg-stone-900 font-bold"
            />
          </div>
          <div>
            <label className="block font-bold text-slate-700 dark:text-stone-300 mb-1">Applicable Role</label>
            <select
              value={form.targetRole}
              onChange={(e) => setForm((p) => ({ ...p, targetRole: e.target.value }))}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-stone-700 bg-slate-50 dark:bg-stone-900 font-bold"
            >
              <option value="all">All Roles (Astrologers &amp; Clients)</option>
              <option value="astrologer">Astrologers Only</option>
              <option value="client">Clients Only</option>
            </select>
          </div>
          <div className="sm:col-span-2">
            <label className="block font-bold text-slate-700 dark:text-stone-300 mb-1">Description</label>
            <input
              type="text"
              placeholder="e.g. Festival Special Offer"
              value={form.description}
              onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-stone-700 bg-slate-50 dark:bg-stone-900"
            />
          </div>
          <div>
            <label className="block font-bold text-slate-700 dark:text-stone-300 mb-1">Max Uses (0 = Unlimited)</label>
            <input
              type="number"
              min="0"
              value={form.maxUses}
              onChange={(e) => setForm((p) => ({ ...p, maxUses: e.target.value }))}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-stone-700 bg-slate-50 dark:bg-stone-900 font-bold"
            />
          </div>
          <div>
            <label className="block font-bold text-slate-700 dark:text-stone-300 mb-1">Expiry Date (Optional)</label>
            <input
              type="date"
              value={form.expiresAt}
              onChange={(e) => setForm((p) => ({ ...p, expiresAt: e.target.value }))}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-stone-700 bg-slate-50 dark:bg-stone-900 font-bold"
            />
          </div>
        </div>

        <div className="flex items-center justify-end gap-2 pt-1">
          <button
            type="submit"
            disabled={savingCoupon}
            className="px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-black flex items-center gap-1.5 cursor-pointer shadow-xs"
          >
            {editingId ? <Save className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
            <span>{savingCoupon ? 'Saving...' : editingId ? 'Update Coupon' : 'Create Coupon'}</span>
          </button>
        </div>
      </form>

      {/* ACTIVE COUPONS LIST */}
      <div className="bg-white dark:bg-[#1E1815] border border-slate-200 dark:border-stone-700 rounded-2xl p-4 sm:p-5 space-y-3 shadow-xs">
        <h3 className="text-sm font-black text-slate-900 dark:text-stone-100">
          Configured Promo Codes ({coupons.length})
        </h3>
        {coupons.length === 0 ? (
          <p className="text-slate-400 py-3">No promo codes created yet.</p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {coupons.map((c) => (
              <div
                key={c.id}
                className={`p-3.5 rounded-xl border flex flex-col justify-between gap-2.5 ${
                  c.active !== false
                    ? 'bg-amber-50/40 dark:bg-amber-950/15 border-amber-300/80 dark:border-amber-800/60'
                    : 'bg-slate-50 dark:bg-stone-900/60 border-slate-200 dark:border-stone-700 opacity-75'
                }`}
              >
                <div className="space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono font-black text-sm text-amber-900 dark:text-amber-300 bg-white dark:bg-stone-900 px-2.5 py-0.5 rounded-lg border border-amber-300 dark:border-amber-700">
                      {c.code}
                    </span>
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300">
                      {c.discountType === 'flat' ? `₹${c.discountValue} OFF` : `${c.discountValue}% OFF`}
                    </span>
                  </div>
                  {c.description && <p className="text-[11px] text-slate-600 dark:text-stone-400">{c.description}</p>}
                  <div className="flex flex-wrap gap-1.5 text-[10px] font-bold text-slate-500 dark:text-stone-400 pt-1">
                    <span className="px-1.5 py-0.5 rounded bg-white dark:bg-stone-800 border border-slate-200 dark:border-stone-700 uppercase">
                      {c.targetRole || 'all'}
                    </span>
                    <span className="px-1.5 py-0.5 rounded bg-white dark:bg-stone-800 border border-slate-200 dark:border-stone-700">
                      Used: {c.usedCount || 0}{c.maxUses > 0 ? ` / ${c.maxUses}` : ' (∞)'}
                    </span>
                    {c.expiresAt && (
                      <span className="px-1.5 py-0.5 rounded bg-white dark:bg-stone-800 border border-slate-200 dark:border-stone-700">
                        Exp: {String(c.expiresAt).slice(0, 10)}
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex items-center justify-between pt-2 border-t border-amber-200/50 dark:border-stone-800">
                  <button
                    type="button"
                    onClick={() => handleToggleActive(c)}
                    className={`px-2.5 py-1 rounded-lg text-[10px] font-black cursor-pointer ${
                      c.active !== false
                        ? 'bg-emerald-100 dark:bg-emerald-900/50 text-emerald-800 dark:text-emerald-300'
                        : 'bg-slate-200 dark:bg-stone-800 text-slate-600 dark:text-stone-400'
                    }`}
                  >
                    {c.active !== false ? 'Active' : 'Paused'}
                  </button>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => handleEditCoupon(c)}
                      className="p-1.5 rounded-lg hover:bg-amber-100 dark:hover:bg-stone-800 text-amber-800 dark:text-amber-300 cursor-pointer"
                      title="Edit Coupon"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteCoupon(c.id)}
                      className="p-1.5 rounded-lg hover:bg-rose-100 dark:hover:bg-rose-950/40 text-rose-600 cursor-pointer"
                      title="Delete Coupon"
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

      {/* SECTION 2: ASTROLOGER REFERRAL COMMISSION SETTINGS */}
      <form
        onSubmit={handleSaveReferralConfig}
        className="bg-white dark:bg-[#1E1815] border border-emerald-200 dark:border-emerald-800/60 rounded-2xl p-4 sm:p-5 space-y-3.5 shadow-xs"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-black text-slate-900 dark:text-stone-100 flex items-center gap-2">
              <Users className="w-4 h-4 text-emerald-600" />
              <span>Astrologer Referral Commission Program (Super Admin Editable)</span>
            </h3>
            <p className="text-[11px] text-slate-500 dark:text-stone-400">
              Automatically credits astrologers when their referred clients subscribe to any paid Astrojit plan.
            </p>
          </div>
          <label className="inline-flex items-center gap-2 font-bold text-slate-700 dark:text-stone-200 cursor-pointer">
            <input
              type="checkbox"
              checked={Boolean(referralConfig.enabled)}
              onChange={(e) => setReferralConfig((p) => ({ ...p, enabled: e.target.checked }))}
              className="accent-emerald-600 w-4 h-4 rounded cursor-pointer"
            />
            <span>Program Enabled</span>
          </label>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label className="block font-bold text-slate-700 dark:text-stone-300 mb-1">
              Astrologer Commission (%)
            </label>
            <input
              type="number"
              min="0"
              max="80"
              value={referralConfig.commissionPercent}
              onChange={(e) => setReferralConfig((p) => ({ ...p, commissionPercent: Number(e.target.value) }))}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-stone-700 bg-slate-50 dark:bg-stone-900 font-black"
            />
          </div>
          <div>
            <label className="block font-bold text-slate-700 dark:text-stone-300 mb-1">
              Referred Client Bonus Discount (%)
            </label>
            <input
              type="number"
              min="0"
              max="50"
              value={referralConfig.referredDiscountPercent}
              onChange={(e) => setReferralConfig((p) => ({ ...p, referredDiscountPercent: Number(e.target.value) }))}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-stone-700 bg-slate-50 dark:bg-stone-900 font-black"
            />
          </div>
          <div>
            <label className="block font-bold text-slate-700 dark:text-stone-300 mb-1">
              Minimum Payout Threshold (₹)
            </label>
            <input
              type="number"
              min="0"
              value={referralConfig.minPayoutInr}
              onChange={(e) => setReferralConfig((p) => ({ ...p, minPayoutInr: Number(e.target.value) }))}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-stone-700 bg-slate-50 dark:bg-stone-900 font-black"
            />
          </div>
        </div>

        <div>
          <label className="block font-bold text-slate-700 dark:text-stone-300 mb-1">Program Terms / Notes</label>
          <input
            type="text"
            value={referralConfig.notes || ''}
            onChange={(e) => setReferralConfig((p) => ({ ...p, notes: e.target.value }))}
            className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-stone-700 bg-slate-50 dark:bg-stone-900"
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
          <div className="font-bold text-emerald-700 dark:text-emerald-400">
            {configMsg && (
              <span className="inline-flex items-center gap-1">
                <CheckCircle2 className="w-4 h-4" />
                <span>{configMsg}</span>
              </span>
            )}
          </div>
          <button
            type="submit"
            disabled={savingConfig}
            className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-black flex items-center gap-1.5 cursor-pointer shadow-xs"
          >
            <Save className="w-3.5 h-3.5" />
            <span>{savingConfig ? 'Saving...' : 'Save Commission Settings'}</span>
          </button>
        </div>
      </form>

      {/* SECTION 3: REFERRAL COMMISSIONS LEDGER */}
      <div className="bg-white dark:bg-[#1E1815] border border-slate-200 dark:border-stone-700 rounded-2xl p-4 sm:p-5 space-y-3 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-black text-slate-900 dark:text-stone-100 flex items-center gap-2">
            <IndianRupee className="w-4 h-4 text-indigo-600" />
            <span>Astrologer Referral Commission Ledger ({commissions.length})</span>
          </h3>
          <div className="flex items-center gap-2 text-[11px] font-black">
            <span className="px-2.5 py-1 rounded-lg bg-amber-100 dark:bg-amber-950/60 text-amber-900 dark:text-amber-300">
              Pending: ₹{totalPendingInr.toLocaleString('en-IN')}
            </span>
            <span className="px-2.5 py-1 rounded-lg bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300">
              Paid: ₹{totalPaidInr.toLocaleString('en-IN')}
            </span>
          </div>
        </div>

        {commissions.length === 0 ? (
          <div className="p-5 text-center text-slate-400 border border-dashed border-slate-200 dark:border-stone-700 rounded-xl">
            <Sparkles className="w-5 h-5 mx-auto mb-1 text-amber-500" />
            <p>No referral commissions recorded yet. Commissions appear automatically when referred clients activate paid plans.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 dark:border-stone-700 text-[11px] uppercase text-slate-500">
                  <th className="py-2 px-2">Date</th>
                  <th className="py-2 px-2">Astrologer</th>
                  <th className="py-2 px-2">Referred Client</th>
                  <th className="py-2 px-2">Plan &amp; Order</th>
                  <th className="py-2 px-2">Commission</th>
                  <th className="py-2 px-2">Status</th>
                  <th className="py-2 px-2 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-stone-800">
                {commissions.map((item) => (
                  <tr key={item.id} className="hover:bg-slate-50/70 dark:hover:bg-stone-900/50">
                    <td className="py-2 px-2 font-mono text-[11px]">
                      {item.createdAt ? new Date(item.createdAt).toLocaleDateString('en-IN') : '—'}
                    </td>
                    <td className="py-2 px-2 font-bold text-slate-900 dark:text-stone-100">{item.astrologerName}</td>
                    <td className="py-2 px-2">{item.clientName}</td>
                    <td className="py-2 px-2">
                      <span className="font-bold">{item.planName}</span>
                      <span className="text-slate-500 ml-1">(₹{item.orderAmountInr})</span>
                    </td>
                    <td className="py-2 px-2 font-black text-emerald-700 dark:text-emerald-400">
                      ₹{item.commissionInr} ({item.commissionPercent}%)
                    </td>
                    <td className="py-2 px-2">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-black uppercase ${
                          item.status === 'paid'
                            ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                            : 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300'
                        }`}
                      >
                        {item.status}
                      </span>
                    </td>
                    <td className="py-2 px-2 text-right">
                      <button
                        type="button"
                        onClick={() => handleToggleCommissionStatus(item)}
                        className="px-2.5 py-1 rounded-lg border border-slate-200 dark:border-stone-700 hover:bg-emerald-50 dark:hover:bg-stone-800 font-bold text-[11px] cursor-pointer"
                      >
                        {item.status === 'paid' ? 'Mark Pending' : 'Mark Paid'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
