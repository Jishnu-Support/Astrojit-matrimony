import React, { useEffect, useState, useCallback } from 'react';
import {
  Star, MessageSquare, Video, Mic, Plus, Edit3, Trash2,
  Eye, EyeOff, Upload, Save, X, CheckCircle2, Sparkles,
  Loader2, Link2, Image as ImageIcon, RefreshCw,
} from 'lucide-react';
import { API } from '../api';
import { useLang } from '../i18n';
import {
  compressImageToDataUrl,
  resolveShowcaseMediaUrl,
  resolveVideoSource,
} from '../utils/websiteShowcaseMedia';

const EMPTY_FORM = {
  id: null,
  linkedAstrologerId: '',
  astrologerName: '',
  astrologerNameTa: '',
  studioTitle: '',
  studioTitleTa: '',
  photoUrl: '',
  astrologerBioEn: '',
  astrologerBioTa: '',
  experience: '',
  city: '',
  languagesText: 'Tamil, English',
  specializationsText: '',
  verified: true,
  rating: 5,
  mediaType: 'comment',
  feedbackEn: '',
  feedbackTa: '',
  mediaUrl: '',
  thumbnailUrl: '',
  durationLabel: '',
  featured: false,
  published: true,
  sortOrder: 0,
};

function StarRow({ value = 5, size = 'w-3.5 h-3.5' }) {
  const rounded = Math.round(Number(value) || 5);
  return (
    <span className="inline-flex items-center gap-0.5 text-amber-500">
      {[1, 2, 3, 4, 5].map((n) => (
        <Star
          key={n}
          className={`${size} ${n <= rounded ? 'fill-amber-400 text-amber-500' : 'text-stone-300 dark:text-stone-700'}`}
        />
      ))}
    </span>
  );
}

export default function AstrologerFeedbackManagerPanel() {
  const { lang } = useLang();
  const isTa = lang === 'ta';
  const tr = (en, ta) => (isTa ? ta : en);

  const [loading, setLoading] = useState(true);
  const [items, setItems] = useState([]);
  const [registeredAstrologers, setRegisteredAstrologers] = useState([]);
  const [summary, setSummary] = useState({
    total: 0,
    commentCount: 0,
    videoCount: 0,
    audioCount: 0,
    averageRating: 5.0,
  });

  const [filterType, setFilterType] = useState('all'); // 'all' | 'comment' | 'video' | 'audio'
  const [statusMsg, setStatusMsg] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [uploadingMedia, setUploadingMedia] = useState(false);

  const fetchList = useCallback(async () => {
    const res = await API.getCompanyAstrologerFeedback();
    setItems(Array.isArray(res?.feedback) ? res.feedback : []);
    setRegisteredAstrologers(Array.isArray(res?.registeredAstrologers) ? res.registeredAstrologers : []);
    if (res?.summary) setSummary(res.summary);
  }, []);

  useEffect(() => {
    let alive = true;
    API.getCompanyAstrologerFeedback()
      .then((res) => {
        if (!alive) return;
        setItems(Array.isArray(res?.feedback) ? res.feedback : []);
        setRegisteredAstrologers(Array.isArray(res?.registeredAstrologers) ? res.registeredAstrologers : []);
        if (res?.summary) setSummary(res.summary);
      })
      .catch((err) => {
        if (!alive) return;
        setStatusMsg({ type: 'error', text: err.message || 'Failed to load astrologer feedback.' });
      })
      .finally(() => {
        if (alive) setLoading(false);
      });
    return () => { alive = false; };
  }, []);

  const refreshData = async () => {
    setLoading(true);
    try {
      await fetchList();
    } catch (err) {
      setStatusMsg({ type: 'error', text: err.message || 'Failed to load astrologer feedback.' });
    } finally {
      setLoading(false);
    }
  };

  const flash = (type, text) => {
    setStatusMsg({ type, text });
    window.setTimeout(() => {
      setStatusMsg((curr) => (curr?.text === text ? null : curr));
    }, 5000);
  };

  const openCreate = () => {
    setForm({ ...EMPTY_FORM, sortOrder: items.length });
    setShowForm(true);
  };

  const openEdit = (item) => {
    setForm({
      id: item.id,
      linkedAstrologerId: item.linkedAstrologerId || '',
      astrologerName: item.astrologerName || '',
      astrologerNameTa: item.astrologerNameTa || '',
      studioTitle: item.studioTitle || '',
      studioTitleTa: item.studioTitleTa || '',
      photoUrl: item.photoUrl || '',
      astrologerBioEn: item.astrologerBioEn || '',
      astrologerBioTa: item.astrologerBioTa || '',
      experience: item.experience || '',
      city: item.city || '',
      languagesText: Array.isArray(item.languages) ? item.languages.join(', ') : '',
      specializationsText: Array.isArray(item.specializations) ? item.specializations.join(', ') : '',
      verified: item.verified !== false,
      rating: Number(item.rating || 5),
      mediaType: item.mediaType || 'comment',
      feedbackEn: item.feedbackEn || '',
      feedbackTa: item.feedbackTa || '',
      mediaUrl: item.mediaUrl || '',
      thumbnailUrl: item.thumbnailUrl || '',
      durationLabel: item.durationLabel || '',
      featured: Boolean(item.featured),
      published: item.published !== false,
      sortOrder: Number.isFinite(Number(item.sortOrder)) ? Number(item.sortOrder) : 0,
    });
    setShowForm(true);
  };

  const handleImportRegistered = (regId) => {
    const reg = registeredAstrologers.find((r) => r.id === regId);
    if (!reg) {
      setForm((f) => ({ ...f, linkedAstrologerId: '' }));
      return;
    }
    setForm((f) => ({
      ...f,
      linkedAstrologerId: reg.id,
      astrologerName: reg.name || f.astrologerName,
      city: [reg.city, reg.state].filter(Boolean).join(', ') || f.city,
      experience: reg.experience || f.experience,
      languagesText: reg.languages?.length ? reg.languages.join(', ') : f.languagesText,
      specializationsText: reg.specializations?.length ? reg.specializations.join(', ') : f.specializationsText,
      astrologerBioEn: reg.bio || f.astrologerBioEn,
      photoUrl: reg.logoUrl || f.photoUrl,
      verified: reg.verified !== false,
    }));
  };

  const handlePhotoFile = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const compressed = await compressImageToDataUrl(file, 480, 0.85);
      setForm((f) => ({ ...f, photoUrl: compressed }));
    } catch (err) {
      flash('error', err.message || 'Could not process profile photo.');
    } finally {
      e.target.value = '';
    }
  };

  const handleThumbFile = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const compressed = await compressImageToDataUrl(file, 640, 0.82);
      setForm((f) => ({ ...f, thumbnailUrl: compressed }));
    } catch (err) {
      flash('error', err.message || 'Could not process video thumbnail.');
    } finally {
      e.target.value = '';
    }
  };

  const handleMediaUpload = async (e, kind) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingMedia(true);
    try {
      const res = await API.uploadWebsiteFeedbackMedia(file, kind);
      setForm((f) => ({ ...f, mediaUrl: res.mediaUrl }));
      flash(
        'success',
        kind === 'audio'
          ? tr('Audio feedback uploaded successfully!', 'ஆடியோ கருத்து பதிவேற்றப்பட்டது!')
          : tr('Video feedback uploaded successfully!', 'வீடியோ கருத்து பதிவேற்றப்பட்டது!')
      );
    } catch (err) {
      flash('error', err.message || 'Media upload failed.');
    } finally {
      setUploadingMedia(false);
      e.target.value = '';
    }
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!form.astrologerName.trim()) {
      flash('error', tr('Astrologer name is required.', 'ஜோதிடர் பெயர் அவசியம்.'));
      return;
    }
    if (form.mediaType === 'comment' && !form.feedbackEn.trim() && !form.feedbackTa.trim()) {
      flash('error', tr('Please enter the astrologer feedback comment.', 'ஜோதிடரின் கருத்து உரையை உள்ளிடவும்.'));
      return;
    }
    if ((form.mediaType === 'video' || form.mediaType === 'audio') && !form.mediaUrl.trim()) {
      flash(
        'error',
        tr(
          `Please upload a ${form.mediaType} file or paste a valid URL.`,
          `${form.mediaType === 'video' ? 'வீடியோ' : 'ஆடியோ'} கோப்பைப் பதிவேற்றவும் அல்லது URL உள்ளிடவும்.`
        )
      );
      return;
    }

    setSaving(true);
    try {
      const payload = {
        linkedAstrologerId: form.linkedAstrologerId || null,
        astrologerName: form.astrologerName.trim(),
        astrologerNameTa: form.astrologerNameTa.trim(),
        studioTitle: form.studioTitle.trim(),
        studioTitleTa: form.studioTitleTa.trim(),
        photoUrl: form.photoUrl.trim(),
        astrologerBioEn: form.astrologerBioEn.trim(),
        astrologerBioTa: form.astrologerBioTa.trim(),
        experience: form.experience.trim(),
        city: form.city.trim(),
        languages: form.languagesText,
        specializations: form.specializationsText,
        verified: Boolean(form.verified),
        rating: Number(form.rating) || 5,
        mediaType: form.mediaType,
        feedbackEn: form.feedbackEn.trim(),
        feedbackTa: form.feedbackTa.trim(),
        mediaUrl: form.mediaUrl.trim(),
        thumbnailUrl: form.thumbnailUrl.trim(),
        durationLabel: form.durationLabel.trim(),
        featured: Boolean(form.featured),
        published: Boolean(form.published),
        sortOrder: Number(form.sortOrder) || 0,
      };

      if (form.id) {
        await API.updateAstrologerFeedback(form.id, payload);
        flash('success', tr(`Updated astrologer feedback from "${payload.astrologerName}".`, `"${payload.astrologerName}" கருத்து புதுப்பிக்கப்பட்டது.`));
      } else {
        await API.createAstrologerFeedback(payload);
        flash('success', tr(`Published astrologer feedback from "${payload.astrologerName}" on the website.`, `"${payload.astrologerName}" கருத்து இணையதளத்தில் சேர்க்கப்பட்டது.`));
      }
      setShowForm(false);
      await fetchList();
    } catch (err) {
      flash('error', err.message || 'Failed to save astrologer feedback.');
    } finally {
      setSaving(false);
    }
  };

  const handleTogglePublished = async (item) => {
    try {
      await API.updateAstrologerFeedback(item.id, { published: item.published === false });
      await fetchList();
    } catch (err) {
      flash('error', err.message || 'Failed to update visibility.');
    }
  };

  const handleDelete = async (item) => {
    const ok = window.confirm(
      tr(`Delete ${item.mediaType} feedback from "${item.astrologerName}"?`, `"${item.astrologerName}" கருத்தை நீக்கவா?`)
    );
    if (!ok) return;
    try {
      await API.deleteAstrologerFeedback(item.id);
      flash('success', tr('Astrologer feedback deleted.', 'ஜோதிடர் கருத்து நீக்கப்பட்டது.'));
      await fetchList();
    } catch (err) {
      flash('error', err.message || 'Failed to delete astrologer feedback.');
    }
  };

  const filteredItems =
    filterType === 'all' ? items : items.filter((f) => f.mediaType === filterType);

  const previewVideo = form.mediaType === 'video' ? resolveVideoSource(form.mediaUrl) : null;

  return (
    <div className="space-y-4">
      {/* Header & KPI Strip */}
      <div className="bg-white dark:bg-[#1E1815] border border-amber-200/80 dark:border-stone-800 rounded-2xl p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-amber-600" />
              <h2 className="text-base sm:text-lg font-black text-slate-900 dark:text-stone-100">
                {tr(
                  'Astrologer Feedback About Astrojit (Website Section)',
                  'அஸ்ட்ரோஜித் தளம் குறித்த ஜோதிடர்களின் கருத்துக்கள் (இணையதளம்)'
                )}
              </h2>
            </div>
            <p className="text-xs text-slate-600 dark:text-stone-400 mt-0.5">
              {tr(
                'Add & edit astrologer profiles (photo, definable description, star rating) and their comments, video, or audio feedback about the Astrojit platform. Shown below Subscription Plans on the website. Editable by both Admins & Super Admins.',
                'ஜோதிடர் புகைப்படம், விளக்கம், நட்சத்திர மதிப்பீடு மற்றும் அஸ்ட்ரோஜித் தளம் குறித்த எழுத்து / வீடியோ / ஆடியோ கருத்துக்களைச் சேர்க்கவும் திருத்தவும்.'
              )}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={refreshData}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-stone-300 dark:border-stone-700 text-xs font-bold text-slate-700 dark:text-stone-300 hover:bg-stone-100 dark:hover:bg-stone-800 cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>{tr('Refresh', 'புதுப்பி')}</span>
            </button>
            <button
              type="button"
              onClick={openCreate}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black cursor-pointer shadow-xs"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{tr('Add Astrologer Feedback', 'ஜோதிடர் கருத்து சேர்')}</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5 text-xs">
          <div className="p-3 rounded-xl bg-amber-50/70 dark:bg-amber-950/25 border border-amber-200/80 dark:border-amber-800/40">
            <div className="text-[10px] font-bold uppercase text-amber-800 dark:text-amber-300">{tr('Total Reviews', 'மொத்த கருத்துக்கள்')}</div>
            <div className="text-xl font-black text-amber-950 dark:text-amber-200 mt-0.5">{summary.total}</div>
          </div>
          <div className="p-3 rounded-xl bg-indigo-50/70 dark:bg-indigo-950/25 border border-indigo-200/80 dark:border-indigo-800/40">
            <div className="text-[10px] font-bold uppercase text-indigo-800 dark:text-indigo-300">{tr('Comments', 'எழுத்து கருத்து')}</div>
            <div className="text-xl font-black text-indigo-950 dark:text-indigo-200 mt-0.5">{summary.commentCount}</div>
          </div>
          <div className="p-3 rounded-xl bg-rose-50/70 dark:bg-rose-950/25 border border-rose-200/80 dark:border-rose-800/40">
            <div className="text-[10px] font-bold uppercase text-rose-800 dark:text-rose-300">{tr('Video Reviews', 'வீடியோ')}</div>
            <div className="text-xl font-black text-rose-950 dark:text-rose-200 mt-0.5">{summary.videoCount}</div>
          </div>
          <div className="p-3 rounded-xl bg-emerald-50/70 dark:bg-emerald-950/25 border border-emerald-200/80 dark:border-emerald-800/40">
            <div className="text-[10px] font-bold uppercase text-emerald-800 dark:text-emerald-300">{tr('Audio Reviews', 'ஆடியோ')}</div>
            <div className="text-xl font-black text-emerald-950 dark:text-emerald-200 mt-0.5">{summary.audioCount}</div>
          </div>
          <div className="p-3 rounded-xl bg-stone-50 dark:bg-stone-900 border border-stone-200 dark:border-stone-800 col-span-2 sm:col-span-1">
            <div className="text-[10px] font-bold uppercase text-slate-500 dark:text-stone-400">{tr('Avg Rating', 'சராசரி மதிப்பீடு')}</div>
            <div className="text-xl font-black text-amber-600 dark:text-amber-400 mt-0.5">★ {summary.averageRating || 5.0}</div>
          </div>
        </div>

        {statusMsg && (
          <div
            className={`p-2.5 rounded-xl text-xs font-bold flex items-center gap-2 ${
              statusMsg.type === 'error'
                ? 'bg-rose-50 dark:bg-rose-950/40 border border-rose-300 text-rose-700 dark:text-rose-300'
                : 'bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-300 text-emerald-800 dark:text-emerald-300'
            }`}
          >
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{statusMsg.text}</span>
          </div>
        )}
      </div>

      {/* Add / Edit Form */}
      {showForm && (
        <form
          onSubmit={handleSave}
          className="bg-white dark:bg-[#1E1815] border-2 border-amber-400/90 dark:border-amber-700 rounded-2xl p-4 sm:p-5 space-y-4 shadow-md"
        >
          <div className="flex items-center justify-between gap-2 border-b border-stone-200 dark:border-stone-800 pb-2.5">
            <h3 className="text-sm font-black text-[#7A1A22] dark:text-amber-300">
              {form.id
                ? tr('Edit Astrologer Feedback & Profile', 'ஜோதிடர் கருத்து & சுயவிவரத்தைத் திருத்து')
                : tr('Add Astrologer Feedback About Astrojit', 'அஸ்ட்ரோஜித் குறித்த புதிய ஜோதிடர் கருத்து சேர்')}
            </h3>
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="p-1 rounded-lg hover:bg-stone-100 dark:hover:bg-stone-800 text-slate-500 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Optional 1-Click Import from Registered Astrologers */}
          {registeredAstrologers.length > 0 && (
            <div className="p-3 rounded-xl bg-indigo-50/70 dark:bg-indigo-950/25 border border-indigo-200 dark:border-indigo-800/50 flex flex-wrap items-center gap-2.5 text-xs">
              <Link2 className="w-4 h-4 text-indigo-600 shrink-0" />
              <span className="font-bold text-indigo-950 dark:text-indigo-200">
                {tr('Auto-Fill from Registered Astrologer (Optional):', 'பதிவு செய்த ஜோதிடரிலிருந்து நிரப்பு (விருப்பம்):')}
              </span>
              <select
                value={form.linkedAstrologerId}
                onChange={(e) => handleImportRegistered(e.target.value)}
                className="flex-1 min-w-[210px] px-2.5 py-1.5 rounded-lg border border-indigo-300 dark:border-indigo-700 bg-white dark:bg-stone-950 text-xs font-bold text-slate-900 dark:text-stone-100"
              >
                <option value="">{tr('-- Enter Astrologer Details Manually --', '-- விவரங்களை நேரடியாக உள்ளிடு --')}</option>
                {registeredAstrologers.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.name} {r.mobile ? `(${r.mobile})` : ''} {r.city ? `• ${r.city}` : ''}
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* PART 1: Astrologer Profile (Photo, Name, Studio/Title, Definable Description) */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
            <div className="lg:col-span-3 flex flex-col items-center gap-2 p-3 rounded-xl bg-amber-50/60 dark:bg-stone-900 border border-amber-200/80 dark:border-stone-800">
              <div className="w-28 h-28 rounded-2xl overflow-hidden bg-amber-100 dark:bg-stone-800 border-2 border-amber-300 flex items-center justify-center">
                {form.photoUrl ? (
                  <img src={resolveShowcaseMediaUrl(form.photoUrl)} alt="Astrologer" className="w-full h-full object-cover" />
                ) : (
                  <ImageIcon className="w-8 h-8 text-amber-500" />
                )}
              </div>
              <label className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-[11px] font-black cursor-pointer">
                <Upload className="w-3.5 h-3.5" />
                <span>{tr('Upload Profile Photo', 'புகைப்படம் பதிவேற்று')}</span>
                <input type="file" accept="image/*" onChange={handlePhotoFile} className="hidden" />
              </label>
              <input
                type="text"
                value={form.photoUrl.startsWith('data:') ? '' : form.photoUrl}
                onChange={(e) => setForm((f) => ({ ...f, photoUrl: e.target.value }))}
                placeholder={tr('Or paste photo URL...', 'அல்லது பட URL...')}
                className="w-full px-2 py-1 rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-950 text-[10.5px]"
              />
              {form.photoUrl && (
                <button
                  type="button"
                  onClick={() => setForm((f) => ({ ...f, photoUrl: '' }))}
                  className="text-[10.5px] font-bold text-rose-600 hover:underline cursor-pointer"
                >
                  {tr('Remove Photo', 'படத்தை நீக்கு')}
                </button>
              )}
            </div>

            <div className="lg:col-span-9 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div>
                <label className="block font-bold text-slate-700 dark:text-stone-300 mb-1">
                  {tr('Astrologer Name (English) *', 'ஜோதிடர் பெயர் (ஆங்கிலம்) *')}
                </label>
                <input
                  type="text"
                  required
                  value={form.astrologerName}
                  onChange={(e) => setForm((f) => ({ ...f, astrologerName: e.target.value }))}
                  placeholder="e.g. Pandit R. Subramanian"
                  className="w-full px-3 py-1.5 rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-950"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-700 dark:text-stone-300 mb-1">
                  {tr('Astrologer Name (Tamil — Optional)', 'ஜோதிடர் பெயர் (தமிழ் — விருப்பம்)')}
                </label>
                <input
                  type="text"
                  value={form.astrologerNameTa}
                  onChange={(e) => setForm((f) => ({ ...f, astrologerNameTa: e.target.value }))}
                  placeholder="எ.கா. பண்டிட் ஆர். சுப்பிரமணியன்"
                  className="w-full px-3 py-1.5 rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-950"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-700 dark:text-stone-300 mb-1">
                  {tr('Studio Name / Designation (English)', 'ஜோதிட நிலையம் / பதவி (ஆங்கிலம்)')}
                </label>
                <input
                  type="text"
                  value={form.studioTitle}
                  onChange={(e) => setForm((f) => ({ ...f, studioTitle: e.target.value }))}
                  placeholder="e.g. Sri Gayathri Jothida Nilayam • Senior Astrologer"
                  className="w-full px-3 py-1.5 rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-950"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-700 dark:text-stone-300 mb-1">
                  {tr('Studio Name / Designation (Tamil)', 'ஜோதிட நிலையம் / பதவி (தமிழ்)')}
                </label>
                <input
                  type="text"
                  value={form.studioTitleTa}
                  onChange={(e) => setForm((f) => ({ ...f, studioTitleTa: e.target.value }))}
                  placeholder="எ.கா. ஸ்ரீ காயத்ரி ஜோதிட நிலையம்"
                  className="w-full px-3 py-1.5 rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-950"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-700 dark:text-stone-300 mb-1">
                  {tr('Experience', 'அனுபவம்')}
                </label>
                <input
                  type="text"
                  value={form.experience}
                  onChange={(e) => setForm((f) => ({ ...f, experience: e.target.value }))}
                  placeholder="e.g. 18+ Years"
                  className="w-full px-3 py-1.5 rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-950"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-700 dark:text-stone-300 mb-1">
                  {tr('City / Location', 'நகரம் / இடம்')}
                </label>
                <input
                  type="text"
                  value={form.city}
                  onChange={(e) => setForm((f) => ({ ...f, city: e.target.value }))}
                  placeholder="e.g. Chennai, Tamil Nadu"
                  className="w-full px-3 py-1.5 rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-950"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-700 dark:text-stone-300 mb-1">
                  {tr('Definable Astrologer Description (English)', 'ஜோதிடர் விளக்கம் / அறிமுகம் (ஆங்கிலம்)')}
                </label>
                <textarea
                  rows={2}
                  value={form.astrologerBioEn}
                  onChange={(e) => setForm((f) => ({ ...f, astrologerBioEn: e.target.value }))}
                  placeholder="Short profile description of the astrologer (lineage, expertise, practice)..."
                  className="w-full px-3 py-1.5 rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-950"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-700 dark:text-stone-300 mb-1">
                  {tr('Definable Astrologer Description (Tamil — Optional)', 'ஜோதிடர் விளக்கம் (தமிழ் — விருப்பம்)')}
                </label>
                <textarea
                  rows={2}
                  value={form.astrologerBioTa}
                  onChange={(e) => setForm((f) => ({ ...f, astrologerBioTa: e.target.value }))}
                  placeholder="ஜோதிடரின் அறிமுகம் & அனுபவம் (விருப்பம்)..."
                  className="w-full px-3 py-1.5 rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-950"
                />
              </div>
            </div>
          </div>

          {/* PART 2: Astrologer's Feedback About Astrojit Platform (Rating + Comment / Video / Audio) */}
          <div className="p-3.5 rounded-xl bg-stone-50/90 dark:bg-stone-900/70 border border-stone-200 dark:border-stone-800 space-y-3.5 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap gap-2">
                {[
                  { id: 'comment', icon: MessageSquare, en: 'Comment Feedback', ta: 'எழுத்து கருத்து' },
                  { id: 'video', icon: Video, en: 'Video Feedback', ta: 'வீடியோ கருத்து' },
                  { id: 'audio', icon: Mic, en: 'Audio Feedback', ta: 'ஆடியோ கருத்து' },
                ].map((mt) => {
                  const Icon = mt.icon;
                  const active = form.mediaType === mt.id;
                  return (
                    <button
                      key={mt.id}
                      type="button"
                      onClick={() => setForm((f) => ({ ...f, mediaType: mt.id }))}
                      className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-black border cursor-pointer transition-all ${
                        active
                          ? 'bg-[#7A1A22] text-amber-50 border-[#7A1A22] shadow-xs'
                          : 'bg-white dark:bg-stone-950 text-slate-700 dark:text-stone-300 border-stone-300 dark:border-stone-700 hover:bg-stone-100'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5" />
                      <span>{isTa ? mt.ta : mt.en}</span>
                    </button>
                  );
                })}
              </div>

              {/* Clickable Platform Rating */}
              <div className="flex items-center gap-2">
                <span className="font-bold text-slate-700 dark:text-stone-300">
                  {tr('Platform Rating:', 'தள மதிப்பீடு:')}
                </span>
                <div className="inline-flex items-center gap-0.5">
                  {[1, 2, 3, 4, 5].map((n) => (
                    <button
                      key={n}
                      type="button"
                      onClick={() => setForm((f) => ({ ...f, rating: n }))}
                      className="p-0.5 cursor-pointer"
                      aria-label={`Rate ${n} stars`}
                    >
                      <Star
                        className={`w-5 h-5 ${
                          n <= Number(form.rating)
                            ? 'fill-amber-400 text-amber-500'
                            : 'text-stone-300 dark:text-stone-700'
                        }`}
                      />
                    </button>
                  ))}
                </div>
                <strong className="text-amber-700 dark:text-amber-300">{Number(form.rating).toFixed(1)}</strong>
              </div>
            </div>

            {/* Video / Audio Upload & URL */}
            {(form.mediaType === 'video' || form.mediaType === 'audio') && (
              <div className="p-3 rounded-xl bg-amber-50/70 dark:bg-stone-950/60 border border-amber-200 dark:border-stone-800 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="font-black text-amber-950 dark:text-amber-200">
                    {form.mediaType === 'video'
                      ? tr('Video Source — Upload MP4/WebM OR Paste YouTube / Shorts / Drive URL', 'வீடியோ — MP4 பதிவேற்று அல்லது YouTube / Drive URL உள்ளிடு')
                      : tr('Audio Source — Upload MP3/WAV/M4A/OGG OR Paste Direct Audio URL', 'ஆடியோ — MP3/WAV/M4A பதிவேற்று அல்லது ஆடியோ URL உள்ளிடு')}
                  </div>
                  <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-[11px] font-black cursor-pointer">
                    {uploadingMedia ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Upload className="w-3.5 h-3.5" />}
                    <span>
                      {uploadingMedia
                        ? tr('Uploading...', 'பதிவேற்றுகிறது...')
                        : form.mediaType === 'video'
                        ? tr('Upload Video', 'வீடியோ பதிவேற்று')
                        : tr('Upload Audio', 'ஆடியோ பதிவேற்று')}
                    </span>
                    <input
                      type="file"
                      disabled={uploadingMedia}
                      accept={form.mediaType === 'video' ? 'video/*' : 'audio/*'}
                      onChange={(e) => handleMediaUpload(e, form.mediaType)}
                      className="hidden"
                    />
                  </label>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <div className="sm:col-span-2">
                    <input
                      type="text"
                      value={form.mediaUrl}
                      onChange={(e) => setForm((f) => ({ ...f, mediaUrl: e.target.value }))}
                      placeholder={
                        form.mediaType === 'video'
                          ? 'https://youtu.be/... or uploaded /api/public/website-media/...'
                          : 'https://.../astrologer-review.mp3 or uploaded /api/public/website-media/...'
                      }
                      className="w-full px-3 py-1.5 rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-950 font-mono text-[11px]"
                    />
                  </div>
                  <div>
                    <input
                      type="text"
                      value={form.durationLabel}
                      onChange={(e) => setForm((f) => ({ ...f, durationLabel: e.target.value }))}
                      placeholder={tr('Duration e.g. 1:45', 'நேரம் எ.கா. 1:45')}
                      className="w-full px-3 py-1.5 rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-950 text-xs"
                    />
                  </div>
                </div>

                {form.mediaType === 'video' && (
                  <div className="flex flex-wrap items-center gap-2">
                    <label className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white dark:bg-stone-800 border border-stone-300 dark:border-stone-700 text-[11px] font-bold cursor-pointer">
                      <ImageIcon className="w-3 h-3" />
                      <span>{tr('Optional Poster Thumbnail', 'விருப்ப முகப்பு படம்')}</span>
                      <input type="file" accept="image/*" onChange={handleThumbFile} className="hidden" />
                    </label>
                    {form.thumbnailUrl && (
                      <span className="text-[10.5px] font-bold text-emerald-700 dark:text-emerald-400">
                        ✓ {tr('Thumbnail attached', 'படம் இணைக்கப்பட்டது')}
                      </span>
                    )}
                  </div>
                )}

                {form.mediaType === 'video' && previewVideo && (
                  <div className="max-w-md rounded-xl overflow-hidden border border-stone-300 dark:border-stone-700 bg-black">
                    {previewVideo.kind === 'iframe' ? (
                      <iframe
                        src={previewVideo.embedUrl}
                        title="Video preview"
                        className="w-full aspect-video"
                        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                        allowFullScreen
                      />
                    ) : (
                      <video
                        src={previewVideo.src}
                        poster={form.thumbnailUrl || undefined}
                        controls
                        preload="metadata"
                        className="w-full max-h-52"
                      />
                    )}
                  </div>
                )}

                {form.mediaType === 'audio' && form.mediaUrl && (
                  <audio
                    src={resolveShowcaseMediaUrl(form.mediaUrl)}
                    controls
                    preload="metadata"
                    className="w-full max-w-md"
                  />
                )}
              </div>
            )}

            {/* Astrologer Feedback Text / Caption */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block font-bold text-slate-700 dark:text-stone-300 mb-1">
                  {form.mediaType === 'comment'
                    ? tr('Astrologer Feedback About Astrojit (English) *', 'அஸ்ட்ரோஜித் குறித்த ஜோதிடர் கருத்து (ஆங்கிலம்) *')
                    : tr('Short Caption / Summary (English)', 'சுருக்கக் குறிப்பு (ஆங்கிலம்)')}
                </label>
                <textarea
                  rows={3}
                  value={form.feedbackEn}
                  onChange={(e) => setForm((f) => ({ ...f, feedbackEn: e.target.value }))}
                  placeholder="Write what the astrologer shared about using Astrojit (accuracy, A4 print, Vastu, Matchmaking, speed)..."
                  className="w-full px-3 py-2 rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-950"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-700 dark:text-stone-300 mb-1">
                  {tr('Astrologer Feedback / Caption (Tamil — Optional)', 'ஜோதிடர் கருத்து (தமிழ் — விருப்பம்)')}
                </label>
                <textarea
                  rows={3}
                  value={form.feedbackTa}
                  onChange={(e) => setForm((f) => ({ ...f, feedbackTa: e.target.value }))}
                  placeholder="அஸ்ட்ரோஜித் தளம் குறித்த ஜோதிடரின் கருத்தை தமிழில் எழுதவும் (விருப்பம்)..."
                  className="w-full px-3 py-2 rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-950"
                />
              </div>
            </div>
          </div>

          {/* Toggles + Order + Save */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-stone-200 dark:border-stone-800 text-xs">
            <div className="flex flex-wrap items-center gap-4">
              <label className="inline-flex items-center gap-1.5 font-bold text-emerald-800 dark:text-emerald-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.published}
                  onChange={(e) => setForm((f) => ({ ...f, published: e.target.checked }))}
                />
                <span>{tr('Published on Website', 'இணையதளத்தில் காட்டு')}</span>
              </label>
              <label className="inline-flex items-center gap-1.5 font-bold text-amber-800 dark:text-amber-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.featured}
                  onChange={(e) => setForm((f) => ({ ...f, featured: e.target.checked }))}
                />
                <span>{tr('Pin as Featured', 'முதன்மையாகக் காட்டு')}</span>
              </label>
              <label className="inline-flex items-center gap-1.5 font-bold text-indigo-800 dark:text-indigo-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.verified}
                  onChange={(e) => setForm((f) => ({ ...f, verified: e.target.checked }))}
                />
                <span>{tr('Verified Badge', 'சரிபார்க்கப்பட்ட முத்திரை')}</span>
              </label>
              <label className="inline-flex items-center gap-1.5 font-bold text-slate-600 dark:text-stone-400">
                <span>{tr('Order:', 'வரிசை:')}</span>
                <input
                  type="number"
                  min="0"
                  value={form.sortOrder}
                  onChange={(e) => setForm((f) => ({ ...f, sortOrder: e.target.value }))}
                  className="w-16 px-2 py-1 rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-950 font-mono text-xs"
                />
              </label>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setShowForm(false)}
                className="px-3.5 py-1.5 rounded-xl border border-stone-300 dark:border-stone-700 font-bold cursor-pointer"
              >
                {tr('Cancel', 'ரத்து')}
              </button>
              <button
                type="submit"
                disabled={saving || uploadingMedia}
                className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-xl bg-[#7A1A22] hover:bg-[#5E1319] text-amber-50 font-black cursor-pointer disabled:opacity-50"
              >
                {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
                <span>{form.id ? tr('Save Changes', 'சேமி') : tr('Publish Feedback', 'வெளியிடு')}</span>
              </button>
            </div>
          </div>
        </form>
      )}

      {/* Filter Pills */}
      <div className="flex flex-wrap items-center gap-1.5">
        {[
          { id: 'all', label: `${tr('All', 'அனைத்தும்')} (${summary.total})` },
          { id: 'comment', label: `${tr('Comments', 'எழுத்து கருத்து')} (${summary.commentCount})` },
          { id: 'video', label: `${tr('Videos', 'வீடியோ')} (${summary.videoCount})` },
          { id: 'audio', label: `${tr('Audios', 'ஆடியோ')} (${summary.audioCount})` },
        ].map((pill) => (
          <button
            key={pill.id}
            type="button"
            onClick={() => setFilterType(pill.id)}
            className={`px-3 py-1 rounded-full text-xs font-bold border cursor-pointer ${
              filterType === pill.id
                ? 'bg-[#7A1A22] text-amber-50 border-[#7A1A22]'
                : 'bg-white dark:bg-stone-900 text-slate-600 dark:text-stone-300 border-stone-300 dark:border-stone-700 hover:bg-stone-100'
            }`}
          >
            {pill.label}
          </button>
        ))}
      </div>

      {/* Feedback Cards List */}
      {loading ? (
        <div className="p-10 flex items-center justify-center gap-2 text-slate-500 text-xs font-bold">
          <Loader2 className="w-5 h-5 animate-spin text-amber-600" />
          <span>{tr('Loading astrologer feedback...', 'ஏற்றப்படுகிறது...')}</span>
        </div>
      ) : filteredItems.length === 0 ? (
        <div className="p-8 rounded-2xl bg-white dark:bg-[#1E1815] border border-dashed border-amber-300 dark:border-stone-700 text-center space-y-2">
          <MessageSquare className="w-8 h-8 text-amber-500 mx-auto" />
          <div className="text-sm font-black text-slate-900 dark:text-stone-100">
            {tr('No Astrologer Platform Feedback Added Yet', 'ஜோதிடர் கருத்துக்கள் இன்னும் சேர்க்கப்படவில்லை')}
          </div>
          <p className="text-xs text-slate-500 dark:text-stone-400 max-w-md mx-auto">
            {tr(
              'Click "Add Astrologer Feedback" above to publish an astrologer profile photo, description, star rating, and Comment, Video, or Audio feedback about Astrojit.',
              'மேலே உள்ள "ஜோதிடர் கருத்து சேர்" பொத்தானை அழுத்தி ஜோதிடர் புகைப்படம், விளக்கம், மதிப்பீடு மற்றும் கருத்து / வீடியோ / ஆடியோவைச் சேர்க்கவும்.'
            )}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {filteredItems.map((item) => {
            const vSrc = item.mediaType === 'video' ? resolveVideoSource(item.mediaUrl) : null;
            return (
              <div
                key={item.id}
                className={`rounded-2xl p-4 border bg-white dark:bg-[#1E1815] flex flex-col justify-between gap-3 ${
                  item.published === false
                    ? 'border-stone-300 dark:border-stone-800 opacity-75'
                    : 'border-amber-200/80 dark:border-stone-700'
                }`}
              >
                <div className="space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="w-11 h-11 rounded-xl overflow-hidden bg-amber-100 dark:bg-stone-800 border border-amber-300 shrink-0 flex items-center justify-center">
                        {item.photoUrl ? (
                          <img src={resolveShowcaseMediaUrl(item.photoUrl)} alt={item.astrologerName} className="w-full h-full object-cover" />
                        ) : (
                          <span className="font-black text-sm text-amber-800 dark:text-amber-300">
                            {(item.astrologerName || 'A').charAt(0).toUpperCase()}
                          </span>
                        )}
                      </div>
                      <div className="min-w-0">
                        <div className="text-xs font-black text-slate-900 dark:text-stone-100 truncate">
                          {isTa && item.astrologerNameTa ? item.astrologerNameTa : item.astrologerName}
                        </div>
                        <div className="text-[10px] font-semibold text-amber-800 dark:text-amber-300 truncate">
                          {(isTa && item.studioTitleTa ? item.studioTitleTa : item.studioTitle) || item.city || tr('Astrologer', 'ஜோதிடர்')}
                        </div>
                        <div className="flex items-center gap-1 mt-0.5">
                          <StarRow value={item.rating} size="w-3 h-3" />
                          <span className="text-[10px] font-black text-slate-700 dark:text-stone-300">
                            {Number(item.rating || 5).toFixed(1)}
                          </span>
                        </div>
                      </div>
                    </div>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[9.5px] font-black uppercase shrink-0 ${
                        item.mediaType === 'video'
                          ? 'bg-rose-100 text-rose-800 dark:bg-rose-950/50 dark:text-rose-300'
                          : item.mediaType === 'audio'
                          ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300'
                          : 'bg-indigo-100 text-indigo-800 dark:bg-indigo-950/50 dark:text-indigo-300'
                      }`}
                    >
                      {item.mediaType}
                    </span>
                  </div>

                  {(item.astrologerBioEn || item.astrologerBioTa) && (
                    <p className="text-[10.5px] text-slate-500 dark:text-stone-400 line-clamp-2">
                      {isTa && item.astrologerBioTa ? item.astrologerBioTa : item.astrologerBioEn || item.astrologerBioTa}
                    </p>
                  )}

                  {item.mediaType === 'video' && vSrc && (
                    <div className="rounded-xl overflow-hidden bg-black border border-stone-200 dark:border-stone-800">
                      {vSrc.kind === 'iframe' ? (
                        <iframe
                          src={vSrc.embedUrl}
                          title={`Video feedback by ${item.astrologerName}`}
                          className="w-full aspect-video"
                          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                          allowFullScreen
                        />
                      ) : (
                        <video
                          src={vSrc.src}
                          poster={item.thumbnailUrl || undefined}
                          controls
                          preload="metadata"
                          className="w-full max-h-44"
                        />
                      )}
                    </div>
                  )}

                  {item.mediaType === 'audio' && item.mediaUrl && (
                    <audio
                      src={resolveShowcaseMediaUrl(item.mediaUrl)}
                      controls
                      preload="metadata"
                      className="w-full h-9"
                    />
                  )}

                  {(item.feedbackEn || item.feedbackTa) && (
                    <p className="text-xs text-slate-700 dark:text-stone-200 leading-relaxed line-clamp-3">
                      “{isTa && item.feedbackTa ? item.feedbackTa : item.feedbackEn || item.feedbackTa}”
                    </p>
                  )}
                </div>

                <div className="flex items-center justify-between gap-1.5 pt-2 border-t border-stone-100 dark:border-stone-800 text-[11px]">
                  <span className={`font-bold ${item.published !== false ? 'text-emerald-700 dark:text-emerald-400' : 'text-stone-400'}`}>
                    {item.published !== false ? tr('Live on Website', 'நேரலை') : tr('Hidden', 'மறைவு')}
                    {item.featured ? ' • ★' : ''}
                  </span>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => handleTogglePublished(item)}
                      className="p-1.5 rounded-lg bg-stone-100 hover:bg-stone-200 dark:bg-stone-800 text-slate-600 dark:text-stone-300 cursor-pointer"
                      title={item.published !== false ? tr('Hide', 'மறை') : tr('Publish', 'காட்டு')}
                    >
                      {item.published !== false ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                    </button>
                    <button
                      type="button"
                      onClick={() => openEdit(item)}
                      className="p-1.5 rounded-lg bg-amber-50 hover:bg-amber-100 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300 cursor-pointer"
                      title={tr('Edit', 'திருத்து')}
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(item)}
                      className="p-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 cursor-pointer"
                      title={tr('Delete', 'நீக்கு')}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
