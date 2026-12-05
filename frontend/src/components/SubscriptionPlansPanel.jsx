import React, { useEffect, useState } from 'react';
import { CreditCard, Plus, Edit3, Trash2, CheckCircle2, XCircle, Save, X, Sparkles } from 'lucide-react';
import { API } from '../api';
import { useLang } from '../i18n';

const EMPTY_FORM = {
  name: '',
  nameTa: '',
  targetRole: 'client',
  billingCycle: 'monthly',
  priceInr: '',
  originalPriceInr: '',
  badge: '',
  featuresText: '',
  active: true
};

export default function SubscriptionPlansPanel() {
  const { lang } = useLang();
  const isTa = lang === 'ta';
  const tr = (en, ta) => (isTa ? ta : en);

  const [plans, setPlans] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [editingId, setEditingId] = useState(null); // 'new' | plan.id | null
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
    setForm(EMPTY_FORM);
    setStatusMsg('');
  };

  const openEditForm = (plan) => {
    setEditingId(plan.id);
    setForm({
      name: plan.name || '',
      nameTa: plan.nameTa || '',
      targetRole: plan.targetRole || 'client',
      billingCycle: plan.billingCycle || 'monthly',
      priceInr: String(plan.priceInr ?? ''),
      originalPriceInr: String(plan.originalPriceInr ?? ''),
      badge: plan.badge || '',
      featuresText: Array.isArray(plan.features) ? plan.features.join('\n') : '',
      active: plan.active !== false
    });
    setStatusMsg('');
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!form.name.trim() || form.priceInr === '') return;
    setSaving(true);
    try {
      const payload = {
        name: form.name.trim(),
        nameTa: form.nameTa.trim(),
        targetRole: form.targetRole,
        billingCycle: form.billingCycle,
        priceInr: Number(form.priceInr),
        originalPriceInr: Number(form.originalPriceInr) || 0,
        badge: form.badge.trim(),
        features: form.featuresText.split('\n').map((s) => s.trim()).filter(Boolean),
        active: Boolean(form.active)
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
      await API.updateSubscriptionPlan(plan.id, { active: plan.active === false });
      loadPlans();
    } catch (err) {
      alert(err.message || 'Failed to update status');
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
                onChange={(e) => setForm({ ...form, billingCycle: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 font-bold"
              >
                <option value="monthly">Monthly</option>
                <option value="quarterly">Quarterly</option>
                <option value="yearly">Yearly</option>
                <option value="one_time">One Time</option>
              </select>
            </div>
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

          <div className="flex items-center justify-between pt-1">
            <label className="inline-flex items-center gap-2 text-xs font-bold cursor-pointer">
              <input
                type="checkbox"
                checked={form.active}
                onChange={(e) => setForm({ ...form, active: e.target.checked })}
              />
              <span>{tr('Plan Active (Visible to Users)', 'திட்டம் செயல்பாட்டில் உள்ளது')}</span>
            </label>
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
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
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
                  <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${
                    plan.active !== false
                      ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                      : 'bg-stone-100 text-stone-500 border-stone-300'
                  }`}>
                    {plan.active !== false ? tr('Active', 'செயலில்') : tr('Paused', 'நிறுத்தம்')}
                  </span>
                </div>

                <div className="flex items-baseline gap-2">
                  <span className="text-2xl font-black text-[#7A1A22] dark:text-amber-300">₹{plan.priceInr}</span>
                  {plan.originalPriceInr > plan.priceInr && (
                    <span className="text-xs line-through text-stone-400">₹{plan.originalPriceInr}</span>
                  )}
                  <span className="text-xs font-semibold text-stone-500">/ {plan.billingCycle}</span>
                </div>

                <ul className="space-y-1 text-xs text-stone-600 dark:text-stone-300 pt-1 border-t border-stone-100 dark:border-stone-800">
                  {(plan.features || []).map((f, idx) => (
                    <li key={idx} className="flex items-start gap-1.5">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                      <span>{f}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="flex items-center justify-between gap-2 pt-2 border-t border-stone-100 dark:border-stone-800">
                <button
                  type="button"
                  onClick={() => handleToggleActive(plan)}
                  className="text-[11px] font-bold text-stone-600 dark:text-stone-400 hover:text-[#7A1A22] flex items-center gap-1 cursor-pointer"
                >
                  {plan.active !== false ? <XCircle className="w-3.5 h-3.5" /> : <CheckCircle2 className="w-3.5 h-3.5" />}
                  <span>{plan.active !== false ? tr('Pause', 'நிறுத்து') : tr('Activate', 'செயல்படுத்து')}</span>
                </button>
                <div className="flex items-center gap-2">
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
