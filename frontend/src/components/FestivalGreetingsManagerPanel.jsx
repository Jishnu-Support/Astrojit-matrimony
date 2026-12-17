import React, { useEffect, useState } from 'react';
import {
  Sparkles, Calendar, Plus, Trash2, Eye, Upload, CheckCircle2,
  Power, Globe, Users, Compass, Shield, Image as ImageIcon, Edit3, X
} from 'lucide-react';
import { API } from '../api';
import FestivalGreetingBanner from './FestivalGreetingBanner';
import {
  AUTO_FESTIVAL_CALENDAR,
  FESTIVAL_THEMES,
  getTodayIstDate
} from '../data/festivalCalendar';

const EMOJI_PRESETS = ['🪔', '🌾', '🌺', '🔱', '🐘', '🙏', '✨', '🔥', '🪙', '🦚', '🎄', '🇮🇳'];

const EMPTY_FORM = () => {
  const today = getTodayIstDate();
  return {
    title: '',
    message: '',
    titleTa: '',
    messageTa: '',
    emoji: '🪔',
    theme: 'gold',
    imageUrl: '',
    displayMode: 'banner',
    audience: 'all',
    startDate: today,
    endDate: today,
    active: true
  };
};

export default function FestivalGreetingsManagerPanel() {
  const [loading, setLoading] = useState(true);
  const [today, setToday] = useState(getTodayIstDate());
  const [autoCalendarEnabled, setAutoCalendarEnabled] = useState(true);
  const [disabledAutoIds, setDisabledAutoIds] = useState([]);
  const [customGreetings, setCustomGreetings] = useState([]);
  const [form, setForm] = useState(EMPTY_FORM);
  const [editingId, setEditingId] = useState(null);
  const [saving, setSaving] = useState(false);
  const [savingSettings, setSavingSettings] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [showCalendarList, setShowCalendarList] = useState(false);

  const loadData = async () => {
    setLoading(true);
    try {
      const data = await API.getCompanyFestivalGreetings();
      setToday(data.today || getTodayIstDate());
      setAutoCalendarEnabled(data.autoCalendarEnabled !== false);
      setDisabledAutoIds(Array.isArray(data.disabledAutoIds) ? data.disabledAutoIds : []);
      setCustomGreetings(Array.isArray(data.customGreetings) ? data.customGreetings : []);
    } catch (err) {
      setErrorMsg(err.message || 'Could not load festival settings');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const flashSuccess = (msg) => {
    setStatusMsg(msg);
    setErrorMsg('');
    setTimeout(() => setStatusMsg(''), 4000);
  };

  const saveSettings = async (nextAutoEnabled, nextDisabledIds) => {
    setSavingSettings(true);
    try {
      await API.updateFestivalGreetingsSettings({
        autoCalendarEnabled: nextAutoEnabled,
        disabledAutoIds: nextDisabledIds
      });
      setAutoCalendarEnabled(nextAutoEnabled);
      setDisabledAutoIds(nextDisabledIds);
      flashSuccess('Auto-Festival Calendar settings updated.');
    } catch (err) {
      setErrorMsg(err.message);
    } finally {
      setSavingSettings(false);
    }
  };

  const toggleBuiltInFestival = (festId) => {
    const exists = disabledAutoIds.includes(festId);
    const next = exists
      ? disabledAutoIds.filter((id) => id !== festId)
      : [...disabledAutoIds, festId];
    saveSettings(autoCalendarEnabled, next);
  };

  const handleImageUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 1.8 * 1024 * 1024) {
      setErrorMsg('Please choose an image smaller than 1.8 MB.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      setForm((prev) => ({ ...prev, imageUrl: String(reader.result || '') }));
      setErrorMsg('');
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.title.trim() || !form.message.trim()) {
      setErrorMsg('Festival title and greeting message are required.');
      return;
    }
    setSaving(true);
    setErrorMsg('');
    try {
      if (editingId) {
        await API.updateFestivalGreeting(editingId, form);
      } else {
        await API.createFestivalGreeting(form);
      }

      flashSuccess(editingId ? 'Festival greeting updated!' : 'Festival greeting published & scheduled!');
      setForm(EMPTY_FORM());
      setEditingId(null);
      await loadData();
    } catch (err) {
      setErrorMsg(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleToggleActive = async (item) => {
    try {
      await API.updateFestivalGreeting(item.id, { active: item.active === false });
      await loadData();
    } catch (err) {
      setErrorMsg(err.message);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this festival greeting?')) return;
    try {
      await API.deleteFestivalGreeting(id);
      flashSuccess('Festival greeting deleted.');
      await loadData();
    } catch (err) {
      setErrorMsg(err.message);
    }
  };

  const startEdit = (item) => {
    setEditingId(item.id);
    setForm({
      title: item.title || '',
      message: item.message || '',
      titleTa: item.titleTa || '',
      messageTa: item.messageTa || '',
      emoji: item.emoji || '🪔',
      theme: item.theme || 'gold',
      imageUrl: item.imageUrl || '',
      displayMode: item.displayMode || 'banner',
      audience: item.audience || 'all',
      startDate: item.startDate || today,
      endDate: item.endDate || item.startDate || today,
      active: item.active !== false
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const getScheduleBadge = (g) => {
    if (g.active === false) return { label: 'PAUSED', cls: 'bg-slate-100 text-slate-600 border-slate-200' };
    const start = String(g.startDate || '').slice(0, 10);
    const end = String(g.endDate || start).slice(0, 10);
    if (!start || (today >= start && today <= end)) {
      return { label: 'LIVE TODAY', cls: 'bg-emerald-100 text-emerald-800 border-emerald-300' };
    }
    if (today < start) {
      return { label: 'SCHEDULED', cls: 'bg-amber-100 text-amber-800 border-amber-300' };
    }
    return { label: 'ENDED', cls: 'bg-stone-100 text-stone-500 border-stone-200' };
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-gradient-to-r from-[#4A0E17] via-[#6B1522] to-[#3B0B13] text-amber-50 rounded-2xl p-5 border border-amber-400/40 shadow-sm flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-amber-400/20 text-amber-200 border border-amber-300/40 mb-1.5">
            <Sparkles className="w-3 h-3" />
            Festival Wishes & Auto-Calendar
          </div>
          <h2 className="text-lg sm:text-xl font-black tracking-tight">Festival Greetings Manager</h2>
          <p className="text-xs text-amber-100/85 mt-0.5">
            Automatically greet users on Indian & Tamil festivals in all 6 languages, or schedule custom festival posters on Login, Client & Astrologer dashboards.
          </p>
        </div>

        {/* Master Auto-Calendar Switch */}
        <button
          type="button"
          disabled={savingSettings}
          onClick={() => saveSettings(!autoCalendarEnabled, disabledAutoIds)}
          className={`shrink-0 flex items-center gap-2 px-4 py-2.5 rounded-xl font-bold text-xs border transition-all cursor-pointer ${
            autoCalendarEnabled
              ? 'bg-emerald-500/20 border-emerald-300/60 text-emerald-100 hover:bg-emerald-500/30'
              : 'bg-white/10 border-white/25 text-white/80 hover:bg-white/20'
          }`}
        >
          <Power className="w-4 h-4" />
          <span>Auto-Calendar: {autoCalendarEnabled ? 'ON' : 'OFF'}</span>
        </button>
      </div>

      {statusMsg && (
        <div className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{statusMsg}</span>
        </div>
      )}
      {errorMsg && (
        <div className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-bold">
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Custom Festival Greeting Form + Live Preview */}
      <form
        onSubmit={handleSubmit}
        className="bg-white dark:bg-[#1E1815] rounded-2xl border border-slate-200 dark:border-stone-700 p-5 shadow-xs space-y-4"
      >
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-sm font-black text-slate-900 dark:text-stone-100 flex items-center gap-2">
            <Plus className="w-4 h-4 text-amber-600" />
            {editingId ? 'Edit Scheduled Festival Greeting' : 'Create / Schedule Custom Festival Greeting'}
          </h3>
          {editingId && (
            <button
              type="button"
              onClick={() => {
                setEditingId(null);
                setForm(EMPTY_FORM());
              }}
              className="text-xs font-bold text-rose-600 hover:underline flex items-center gap-1 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" /> Cancel Edit
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-stone-300 mb-1">
              Festival Title (English) *
            </label>
            <input
              type="text"
              required
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              placeholder="e.g., Happy Vaikunta Ekadashi!"
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-stone-700 bg-slate-50 dark:bg-stone-900 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-stone-300 mb-1">
              Festival Title (Tamil — Optional)
            </label>
            <input
              type="text"
              value={form.titleTa}
              onChange={(e) => setForm({ ...form, titleTa: e.target.value })}
              placeholder="எ.கா: இனிய வைகுண்ட ஏகாதசி நல்வாழ்த்துக்கள்!"
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-stone-700 bg-slate-50 dark:bg-stone-900 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-stone-300 mb-1">
              Greeting Message (English) *
            </label>
            <textarea
              rows={2}
              required
              value={form.message}
              onChange={(e) => setForm({ ...form, message: e.target.value })}
              placeholder="May this auspicious day bring peace, prosperity, and divine blessings to your family."
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-stone-700 bg-slate-50 dark:bg-stone-900 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-stone-300 mb-1">
              Greeting Message (Tamil — Optional)
            </label>
            <textarea
              rows={2}
              value={form.messageTa}
              onChange={(e) => setForm({ ...form, messageTa: e.target.value })}
              placeholder="இந்தப் புண்ணிய திருநாள் உங்கள் இல்லத்தில் மகிழ்ச்சியும் வளமும் தர வாழ்த்துகிறோம்."
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-stone-700 bg-slate-50 dark:bg-stone-900 text-sm"
            />
          </div>
        </div>

        {/* Dates, Audience, Display Mode, Theme */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-stone-300 mb-1">Start Date</label>
            <input
              type="date"
              value={form.startDate}
              onChange={(e) => setForm({ ...form, startDate: e.target.value, endDate: form.endDate < e.target.value ? e.target.value : form.endDate })}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-stone-700 bg-slate-50 dark:bg-stone-900 text-xs font-semibold"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-stone-300 mb-1">End Date</label>
            <input
              type="date"
              value={form.endDate}
              min={form.startDate}
              onChange={(e) => setForm({ ...form, endDate: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-stone-700 bg-slate-50 dark:bg-stone-900 text-xs font-semibold"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-stone-300 mb-1">Target Audience</label>
            <select
              value={form.audience}
              onChange={(e) => setForm({ ...form, audience: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-stone-700 bg-slate-50 dark:bg-stone-900 text-xs font-semibold"
            >
              <option value="all">All (Login + Dashboards)</option>
              <option value="login">Login Page Only</option>
              <option value="client">Clients Only</option>
              <option value="astrologer">Astrologers Only</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-stone-300 mb-1">Display Style</label>
            <select
              value={form.displayMode}
              onChange={(e) => setForm({ ...form, displayMode: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-stone-700 bg-slate-50 dark:bg-stone-900 text-xs font-semibold"
            >
              <option value="banner">Top Festive Banner</option>
              <option value="popup">Celebratory Popup (Once/Day)</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-stone-300 mb-1">Color Theme</label>
            <select
              value={form.theme}
              onChange={(e) => setForm({ ...form, theme: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-stone-700 bg-slate-50 dark:bg-stone-900 text-xs font-semibold"
            >
              {Object.entries(FESTIVAL_THEMES).map(([k, v]) => (
                <option key={k} value={k}>{v.label}</option>
              ))}
            </select>
          </div>
        </div>

        {/* Emoji Picker & Optional Poster Upload */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-start">
          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-stone-300 mb-1.5">Festive Icon</label>
            <div className="flex flex-wrap gap-1.5">
              {EMOJI_PRESETS.map((em) => (
                <button
                  key={em}
                  type="button"
                  onClick={() => setForm({ ...form, emoji: em })}
                  className={`w-9 h-9 rounded-xl text-lg flex items-center justify-center border cursor-pointer transition-all ${
                    form.emoji === em
                      ? 'bg-amber-100 border-amber-500 scale-105 shadow-xs'
                      : 'bg-slate-50 dark:bg-stone-900 border-slate-200 dark:border-stone-700 hover:border-amber-300'
                  }`}
                >
                  {em}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-stone-300 mb-1.5">
              Optional Festival Poster Image (Banner Thumbnail / Popup Art)
            </label>
            <div className="flex items-center gap-2">
              <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-amber-300 bg-amber-50 text-amber-900 text-xs font-bold hover:bg-amber-100 cursor-pointer shrink-0">
                <Upload className="w-3.5 h-3.5" />
                Upload Image
                <input type="file" accept="image/*" onChange={handleImageUpload} className="hidden" />
              </label>
              <input
                type="text"
                value={form.imageUrl.startsWith('data:') ? '(Uploaded image ready)' : form.imageUrl}
                onChange={(e) => setForm({ ...form, imageUrl: e.target.value })}
                placeholder="Or paste poster image URL..."
                className="flex-1 px-3 py-2 rounded-xl border border-slate-200 dark:border-stone-700 bg-slate-50 dark:bg-stone-900 text-xs"
              />
              {form.imageUrl && (
                <button
                  type="button"
                  onClick={() => setForm({ ...form, imageUrl: '' })}
                  className="p-2 rounded-xl bg-rose-50 text-rose-600 hover:bg-rose-100 cursor-pointer"
                  title="Remove poster"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Live Preview */}
        {(form.title || form.message) && (
          <div className="pt-2 space-y-1.5">
            <div className="text-[11px] font-bold text-slate-500 flex items-center gap-1.5">
              <Eye className="w-3.5 h-3.5" /> Live Banner Preview
            </div>
            <FestivalGreetingBanner
              previewItem={{
                id: 'preview',
                ...form,
                displayMode: 'banner'
              }}
            />
          </div>
        )}

        <div className="flex justify-end pt-1">
          <button
            type="submit"
            disabled={saving}
            className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-amber-600 to-orange-600 hover:from-amber-700 hover:to-orange-700 text-white font-black text-xs shadow-sm cursor-pointer disabled:opacity-50"
          >
            {saving ? 'Saving...' : editingId ? 'Save Changes' : 'Publish / Schedule Greeting'}
          </button>
        </div>
      </form>

      {/* Scheduled & Active Custom Greetings */}
      <div className="bg-white dark:bg-[#1E1815] rounded-2xl border border-slate-200 dark:border-stone-700 p-5 shadow-xs space-y-3">
        <h3 className="text-sm font-black text-slate-900 dark:text-stone-100 flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-amber-600" />
          Custom & Scheduled Festival Greetings ({customGreetings.length})
        </h3>

        {loading ? (
          <p className="text-xs text-slate-500">Loading greetings...</p>
        ) : customGreetings.length === 0 ? (
          <p className="text-xs text-slate-500 bg-slate-50 dark:bg-stone-900 rounded-xl p-4 border border-dashed border-slate-200 dark:border-stone-700">
            No custom festival greetings scheduled yet. The built-in Auto-Festival Calendar will automatically display greetings on major Indian & Tamil festival dates when enabled.
          </p>
        ) : (
          <div className="space-y-2.5">
            {customGreetings.map((g) => {
              const badge = getScheduleBadge(g);
              return (
                <div
                  key={g.id}
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 rounded-xl border border-slate-200 dark:border-stone-700 bg-slate-50/70 dark:bg-stone-900/50"
                >
                  <div className="flex items-start gap-3 min-w-0">
                    {g.imageUrl ? (
                      <img src={g.imageUrl} alt={g.title} className="w-12 h-12 rounded-lg object-cover border border-amber-300 shrink-0" />
                    ) : (
                      <div className="w-11 h-11 rounded-lg bg-amber-100 dark:bg-amber-900/40 flex items-center justify-center text-xl shrink-0">
                        {g.emoji || '🪔'}
                      </div>
                    )}
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-bold text-sm text-slate-900 dark:text-stone-100">{g.title}</span>
                        <span className={`text-[10px] font-extrabold px-2 py-0.5 rounded-full border ${badge.cls}`}>
                          {badge.label}
                        </span>
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200 uppercase">
                          {g.displayMode}
                        </span>
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 border border-slate-200 uppercase">
                          {g.audience}
                        </span>
                      </div>
                      <p className="text-xs text-slate-600 dark:text-stone-400 mt-0.5 line-clamp-2">{g.message}</p>
                      <div className="text-[11px] text-slate-500 mt-1 flex items-center gap-2">
                        <Calendar className="w-3 h-3" />
                        <span>{g.startDate}{g.endDate && g.endDate !== g.startDate ? ` → ${g.endDate}` : ''}</span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleToggleActive(g)}
                      className={`px-2.5 py-1.5 rounded-lg text-xs font-bold border cursor-pointer ${
                        g.active !== false
                          ? 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100'
                          : 'bg-slate-100 text-slate-600 border-slate-200 hover:bg-slate-200'
                      }`}
                    >
                      {g.active !== false ? 'Active' : 'Paused'}
                    </button>
                    <button
                      type="button"
                      onClick={() => startEdit(g)}
                      className="p-1.5 rounded-lg bg-amber-50 text-amber-700 border border-amber-200 hover:bg-amber-100 cursor-pointer"
                      title="Edit"
                    >
                      <Edit3 className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(g.id)}
                      className="p-1.5 rounded-lg bg-rose-50 text-rose-700 border border-rose-200 hover:bg-rose-100 cursor-pointer"
                      title="Delete"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Built-in Auto-Festival Calendar (2026–2027) */}
      <div className="bg-white dark:bg-[#1E1815] rounded-2xl border border-slate-200 dark:border-stone-700 p-5 shadow-xs space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-black text-slate-900 dark:text-stone-100 flex items-center gap-2">
              <Calendar className="w-4 h-4 text-amber-600" />
              Built-in Auto-Festival Calendar (2026–2027 • 6 Languages)
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              {AUTO_FESTIVAL_CALENDAR.length} major Indian & Tamil festivals pre-configured in English, Tamil, Kannada, Hindi, Telugu & Bengali.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowCalendarList((v) => !v)}
            className="px-3 py-1.5 rounded-xl bg-amber-50 text-amber-800 border border-amber-200 text-xs font-bold hover:bg-amber-100 cursor-pointer"
          >
            {showCalendarList ? 'Hide Calendar' : 'View / Toggle Festivals'}
          </button>
        </div>

        {showCalendarList && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 pt-2">
            {AUTO_FESTIVAL_CALENDAR.map((fest) => {
              const isDisabled = disabledAutoIds.includes(fest.id);
              const isToday = fest.dates.includes(today);
              return (
                <div
                  key={fest.id}
                  className={`flex items-center justify-between gap-3 p-3 rounded-xl border ${
                    isToday
                      ? 'bg-amber-50 border-amber-300'
                      : isDisabled
                      ? 'bg-slate-50/60 border-slate-200 opacity-60'
                      : 'bg-slate-50/40 dark:bg-stone-900/40 border-slate-200 dark:border-stone-700'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="text-xl shrink-0">{fest.emoji}</span>
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-slate-900 dark:text-stone-100 truncate">
                        {fest.i18n.en.title}
                        {isToday && (
                          <span className="ml-1.5 text-[9px] font-black px-1.5 py-0.5 rounded-full bg-emerald-600 text-white">
                            TODAY
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] text-slate-500 truncate">{fest.i18n.ta.title}</div>
                      <div className="text-[10px] text-amber-700 dark:text-amber-400 font-semibold mt-0.5">
                        {fest.dates.join(' • ')}
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={savingSettings}
                    onClick={() => toggleBuiltInFestival(fest.id)}
                    className={`shrink-0 px-2.5 py-1 rounded-lg text-[11px] font-bold border cursor-pointer ${
                      !isDisabled
                        ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                        : 'bg-slate-100 text-slate-500 border-slate-200'
                    }`}
                  >
                    {!isDisabled ? 'Enabled' : 'Disabled'}
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
