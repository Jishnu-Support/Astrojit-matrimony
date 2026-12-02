import React, { useState, useEffect } from 'react';
import { Megaphone, Plus, Trash2, Eye, MousePointerClick, Power, Loader2 } from 'lucide-react';
import { API } from '../api';
import { useLang } from '../i18n';

export default function AdManagerPanel() {
  const { lang } = useLang();
  const isTa = lang === 'ta';
  const tr = (en, ta) => (isTa ? ta : en);

  const [ads, setAds] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    title: '',
    subtitle: '',
    ctaText: 'View Offer',
    targetUrl: '',
    placement: 'panchangam',
    targetRole: 'client',
    category: 'Marriage Hall',
    imageUrl: '',
  });

  const loadAds = () => {
    setLoading(true);
    API.getCompanyAds()
      .then((res) => setAds(res?.ads || []))
      .catch(() => {})
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadAds();
  }, []);

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!form.title.trim()) return;
    setSaving(true);
    try {
      const res = await API.createCompanyAd(form);
      if (res?.ad) {
        setAds((prev) => [res.ad, ...prev]);
        setForm({
          title: '',
          subtitle: '',
          ctaText: 'View Offer',
          targetUrl: '',
          placement: 'panchangam',
          targetRole: 'client',
          category: 'Marriage Hall',
          imageUrl: '',
        });
        setShowForm(false);
      }
    } catch (err) {
      alert(err.message || 'Failed to create ad');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleActive = async (ad) => {
    try {
      const res = await API.updateCompanyAd(ad.id, { isActive: !ad.isActive });
      if (res?.ad) {
        setAds((prev) => prev.map((a) => (a.id === ad.id ? res.ad : a)));
      }
    } catch {}
  };

  const handleDelete = async (id) => {
    try {
      await API.deleteCompanyAd(id);
      setAds((prev) => prev.filter((a) => a.id !== id));
    } catch {}
  };

  return (
    <div className="space-y-4">
      <div className="bg-white dark:bg-[#1E1815] border border-amber-200/80 dark:border-stone-700 rounded-2xl p-4 sm:p-5 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-lg sm:text-xl font-black text-slate-900 dark:text-stone-100 flex items-center gap-2">
            <Megaphone className="w-5 h-5 text-[#7A1A22] dark:text-amber-300" />
            <span>{tr('Sponsored Ads & Banner Manager', 'விளம்பரங்கள் & பேனர் மேலாண்மை')}</span>
          </h2>
          <p className="text-xs text-slate-500 dark:text-stone-400 mt-0.5">
            {tr(
              'Create and track sponsored banners across Daily Panchangam, Muhurtham, Matrimony & Library (automatically hidden in A4 PDF prints).',
              'பஞ்சாங்கம், முகூர்த்தம், மேட்ரிமோனி & நூலகத்தில் விளம்பரங்களை வெளியிட்டு கிளிக்குகளை கண்காணிக்கவும்.'
            )}
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowForm((s) => !s)}
          className="px-4 py-2 rounded-xl bg-[#7A1A22] hover:bg-[#5E1219] text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>{tr('Create New Ad', 'புதிய விளம்பரம்')}</span>
        </button>
      </div>

      {showForm && (
        <form onSubmit={handleCreate} className="bg-white dark:bg-[#1E1815] border-2 border-amber-300 dark:border-amber-800/60 rounded-2xl p-4 sm:p-5 space-y-3 text-xs shadow-sm">
          <div className="font-black text-sm text-[#7A1A22] dark:text-amber-300">
            {tr('New Sponsored Banner', 'புதிய விளம்பர விவரம்')}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input
              type="text"
              required
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              placeholder={tr('Ad Headline / Brand Name *', 'விளம்பரத் தலைப்பு *')}
              className="px-3 py-2 rounded-xl border border-slate-300 dark:border-stone-600 bg-slate-50 dark:bg-[#16110E]"
            />
            <input
              type="text"
              value={form.category}
              onChange={(e) => setForm({ ...form, category: e.target.value })}
              placeholder={tr('Category (e.g. Marriage Hall, Jewelry, Vastu)', 'பிரிவு (எ.கா. திருமண மண்டபம், நகைக்கடை)')}
              className="px-3 py-2 rounded-xl border border-slate-300 dark:border-stone-600 bg-slate-50 dark:bg-[#16110E]"
            />
            <input
              type="text"
              value={form.subtitle}
              onChange={(e) => setForm({ ...form, subtitle: e.target.value })}
              placeholder={tr('Offer / Description', 'சலுகை / விளக்கம்')}
              className="sm:col-span-2 px-3 py-2 rounded-xl border border-slate-300 dark:border-stone-600 bg-slate-50 dark:bg-[#16110E]"
            />
            <select
              value={form.placement}
              onChange={(e) => setForm({ ...form, placement: e.target.value })}
              className="px-3 py-2 rounded-xl border border-slate-300 dark:border-stone-600 bg-slate-50 dark:bg-[#16110E]"
            >
              <option value="all">{tr('All Placements', 'அனைத்து இடங்களிலும்')}</option>
              <option value="panchangam">{tr('Daily Panchangam', 'தினசரி பஞ்சாங்கம்')}</option>
              <option value="muhurtham">{tr('Panchangam - Muhurtham', 'பஞ்சாங்கம் - முகூர்த்தம்')}</option>
              <option value="matrimony">{tr('Matrimony Portal', 'மேட்ரிமோனி தளம்')}</option>
              <option value="library">{tr('Astrology Library & Vlogs', 'ஜோதிட நூலகம்')}</option>
            </select>
            <select
              value={form.targetRole}
              onChange={(e) => setForm({ ...form, targetRole: e.target.value })}
              className="px-3 py-2 rounded-xl border border-slate-300 dark:border-stone-600 bg-slate-50 dark:bg-[#16110E]"
            >
              <option value="all">{tr('All Users', 'அனைத்து பயனர்கள்')}</option>
              <option value="client">{tr('Clients Only', 'வாடிக்கையாளர்கள் மட்டும்')}</option>
              <option value="astrologer">{tr('Astrologers Only', 'ஜோதிடர்கள் மட்டும்')}</option>
            </select>
            <input
              type="text"
              value={form.ctaText}
              onChange={(e) => setForm({ ...form, ctaText: e.target.value })}
              placeholder={tr('Button Text (e.g. Book Now)', 'பொத்தான் உரை')}
              className="px-3 py-2 rounded-xl border border-slate-300 dark:border-stone-600 bg-slate-50 dark:bg-[#16110E]"
            />
            <input
              type="url"
              value={form.targetUrl}
              onChange={(e) => setForm({ ...form, targetUrl: e.target.value })}
              placeholder={tr('Destination URL (https://...)', 'இணைய முகவரி (https://...)')}
              className="px-3 py-2 rounded-xl border border-slate-300 dark:border-stone-600 bg-slate-50 dark:bg-[#16110E]"
            />
            <input
              type="url"
              value={form.imageUrl}
              onChange={(e) => setForm({ ...form, imageUrl: e.target.value })}
              placeholder={tr('Logo / Banner Image URL (optional)', 'பட இணைப்பு (விருப்பம்)')}
              className="sm:col-span-2 px-3 py-2 rounded-xl border border-slate-300 dark:border-stone-600 bg-slate-50 dark:bg-[#16110E]"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setShowForm(false)} className="px-4 py-2 rounded-xl border border-slate-300 font-bold cursor-pointer">
              {tr('Cancel', 'ரத்து')}
            </button>
            <button type="submit" disabled={saving} className="px-5 py-2 rounded-xl bg-[#7A1A22] text-white font-bold flex items-center gap-1.5 cursor-pointer">
              {saving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              <span>{tr('Publish Ad', 'வெளியிடு')}</span>
            </button>
          </div>
        </form>
      )}

      {loading ? (
        <div className="p-6 text-center text-xs text-slate-500">{tr('Loading ads...', 'விளம்பரங்கள் ஏற்றப்படுகின்றன...')}</div>
      ) : ads.length === 0 ? (
        <div className="p-8 text-center text-xs text-slate-500 bg-white dark:bg-[#1E1815] rounded-2xl border border-dashed border-amber-300 dark:border-stone-700">
          {tr('No ads created yet. Click "Create New Ad" to add a sponsored banner.', 'இதுவரை விளம்பரங்கள் இல்லை. புதிய விளம்பரம் சேர்க்கவும்.')}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {ads.map((ad) => {
            const ctr = ad.impressions > 0 ? ((ad.clicks / ad.impressions) * 100).toFixed(1) : '0.0';
            return (
              <div key={ad.id} className="bg-white dark:bg-[#1E1815] border border-amber-200/80 dark:border-stone-700 rounded-2xl p-4 space-y-2.5 shadow-2xs">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${ad.isActive ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-200 text-slate-600'}`}>
                        {ad.isActive ? tr('Active', 'செயலில்') : tr('Paused', 'நிறுத்தப்பட்டது')}
                      </span>
                      <span className="px-2 py-0.5 rounded bg-amber-100 text-[#7A1A22] text-[10px] font-bold uppercase">
                        {ad.placement} · {ad.targetRole}
                      </span>
                    </div>
                    <h3 className="text-sm font-black text-[#7A1A22] dark:text-amber-300 mt-1">{ad.title}</h3>
                    {ad.subtitle && <p className="text-xs text-slate-600 dark:text-stone-400">{ad.subtitle}</p>}
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => handleToggleActive(ad)}
                      className="p-1.5 rounded-lg border border-slate-200 dark:border-stone-700 hover:bg-amber-50 cursor-pointer"
                      title={ad.isActive ? 'Pause' : 'Activate'}
                    >
                      <Power className={`w-3.5 h-3.5 ${ad.isActive ? 'text-emerald-600' : 'text-slate-400'}`} />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(ad.id)}
                      className="p-1.5 rounded-lg border border-rose-200 text-rose-600 hover:bg-rose-50 cursor-pointer"
                      title="Delete"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <div className="flex items-center gap-4 pt-2 border-t border-amber-100 dark:border-stone-800 text-[11px] font-bold text-slate-600 dark:text-stone-300">
                  <span className="flex items-center gap-1"><Eye className="w-3.5 h-3.5 text-indigo-600" /> {ad.impressions || 0} views</span>
                  <span className="flex items-center gap-1"><MousePointerClick className="w-3.5 h-3.5 text-emerald-600" /> {ad.clicks || 0} clicks</span>
                  <span className="text-amber-800 dark:text-amber-300">CTR: {ctr}%</span>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
