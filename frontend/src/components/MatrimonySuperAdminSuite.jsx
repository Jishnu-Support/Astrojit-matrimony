import React, { useState, useEffect, useCallback } from 'react';
import {
  Heart, ShieldCheck, Sparkles, Users, Eye, Lock, Unlock, Plus, X,
  CheckCircle2, AlertTriangle, ExternalLink, Copy, Send, Star, Settings2,
  BarChart3, Flag, RefreshCw, Camera
} from 'lucide-react';
import { API } from '../api';
import GlobalCitySearchInput from './GlobalCitySearchInput';

const EMPTY_FORM = {
  fullName: '',
  gender: 'female',
  mobile: '',
  dob: '',
  tob: '09:00',
  pob: '',
  lat: '',
  lon: '',
  utcOffset: 5.5,
  coordLocked: false,
  height: "5'5\"",
  maritalStatus: 'Never Married',
  religion: 'Hindu',
  caste: '',
  subCaste: '',
  gotra: '',
  kulam: '',
  rasi: '',
  nakshatra: '',
  chevvaiDosham: 'No',
  rahuKetuDosham: 'No',
  education: '',
  occupation: '',
  annualIncome: '',
  city: 'Chennai',
  state: 'Tamil Nadu',
  fatherName: '',
  motherName: '',
  aboutMe: '',
  photoUrl: '',
  photoPrivacy: 'public',
  contactPrivacy: 'accepted_or_unlocked',
  autoVerify: true,
  isFeatured: false,
};

export default function MatrimonySuperAdminSuite({
  isTa = false,
  isSuperAdmin = true,
  onProfileCreated,
  onOpenMatrimonyPortal,
}) {
  const [analytics, setAnalytics] = useState(null);
  const [settings, setSettings] = useState({
    publicEnabled: false,
    requireAdminApproval: false,
    freeMonthlyInterests: 5,
    freeContactUnlocks: 2,
    contactUnlockPrice: 99,
    astrologerCommissionPct: 20,
  });
  const [loading, setLoading] = useState(true);
  const [savingSettings, setSavingSettings] = useState(false);
  const [showRegisterModal, setShowRegisterModal] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [submitting, setSubmitting] = useState(false);
  const [createdProfile, setCreatedProfile] = useState(null);
  const [statusMsg, setStatusMsg] = useState('');

  const loadAnalytics = useCallback(async () => {
    try {
      setLoading(true);
      const res = await API.getCompanyMatrimonyAnalytics();
      if (res) {
        setAnalytics(res);
        if (res.settings) setSettings(res.settings);
      }
    } catch (err) {
      console.error('Matrimony analytics load failed:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAnalytics();
  }, [loadAnalytics]);

  const handleSaveSettings = async (patch) => {
    const next = { ...settings, ...patch };
    if (patch.publicEnabled === true && !settings.publicEnabled) {
      const ok = window.confirm(
        'Enable Astrojit Matrimony LIVE for ALL Astrologers & Clients on astrojit.co.in?\n\nClick OK to make Matrimony visible to everyone, or Cancel to keep it Super Admin Only.'
      );
      if (!ok) return;
    }
    try {
      setSavingSettings(true);
      const res = await API.updateCompanyMatrimonySettings(next);
      if (res?.settings) {
        setSettings(res.settings);
        window.dispatchEvent(
          new CustomEvent('astrojit-matrimony-settings-changed', { detail: res.settings })
        );
        setStatusMsg(
          res.settings.publicEnabled
            ? 'Matrimony is now LIVE for all users!'
            : 'Matrimony is locked to Super Admin Only (Testing Mode).'
        );
        setTimeout(() => setStatusMsg(''), 4000);
      }
    } catch (err) {
      alert(err?.message || 'Failed to update Matrimony settings');
    } finally {
      setSavingSettings(false);
    }
  };

  const handleDirectRegister = async (e) => {
    e.preventDefault();
    if (!form.fullName.trim() || String(form.mobile).replace(/\D/g, '').length !== 10) {
      alert('Please enter Candidate Full Name and a valid 10-digit mobile number.');
      return;
    }
    try {
      setSubmitting(true);
      const res = await API.directRegisterMatrimonyProfile(form);
      if (res?.profile) {
        setCreatedProfile(res.profile);
        setForm(EMPTY_FORM);
        if (onProfileCreated) onProfileCreated(res.profile);
        loadAnalytics();
      }
    } catch (err) {
      alert(err?.message || 'Failed to register Matrimony profile');
    } finally {
      setSubmitting(false);
    }
  };

  const handleResolveReport = async (reportId) => {
    try {
      await API.resolveCompanyMatrimonyReport(reportId, 'resolved');
      loadAnalytics();
    } catch (err) {
      alert(err?.message || 'Failed to resolve report');
    }
  };

  const buildShareText = (p) =>
    `🙏 *Astrojit Vedic Matrimony Profile Registered*\n\n` +
    `🆔 *Matrimony ID:* ${p.matrimonyId || p.id}\n` +
    `👤 *Name:* ${p.fullName} (${p.profileType})\n` +
    `🎂 *DOB / Age:* ${p.dob || '—'} (${p.age} yrs)\n` +
    `⭐ *Rasi / Star:* ${p.rasi || '—'} / ${p.nakshatra || '—'}\n` +
    `🎓 *Education / Job:* ${p.education || '—'} • ${p.occupation || '—'}\n` +
    `📍 *City:* ${p.city || '—'}\n` +
    `🌐 *Portal:* https://astrojit.co.in/#/matrimony`;

  const kpis = analytics?.kpis || {};
  const openReports = (analytics?.reports || []).filter((r) => r.status === 'open');

  return (
    <div className="space-y-4">
      {/* 1. PUBLIC ROLLOUT GATE & LIVE CONTROLS BANNER */}
      <div
        className={`rounded-2xl p-4 border shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-4 ${
          settings.publicEnabled
            ? 'bg-emerald-50/80 dark:bg-emerald-950/25 border-emerald-300 dark:border-emerald-800/60'
            : 'bg-amber-50/80 dark:bg-amber-950/25 border-amber-300 dark:border-amber-800/60'
        }`}
      >
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            {settings.publicEnabled ? (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-600 text-white text-[10px] font-black uppercase tracking-wider">
                <Unlock className="w-3 h-3" /> LIVE FOR ALL USERS
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-600 text-white text-[10px] font-black uppercase tracking-wider">
                <Lock className="w-3 h-3" /> ADMIN &amp; SUPER ADMIN PREVIEW
              </span>
            )}
            <span className="text-xs font-black text-slate-900 dark:text-stone-100">
              {isTa ? 'மேட்ரிமோனி பொது வெளியீட்டுக் கட்டுப்பாடு' : 'Matrimony Visibility & Launch Gate'}
            </span>
          </div>
          <p className="text-[11px] text-slate-600 dark:text-stone-300 leading-relaxed">
            {settings.publicEnabled
              ? 'Astrojit Matrimony is currently visible to all Astrologers & Clients on astrojit.co.in.'
              : 'Hidden from live Astrologers & Clients. Only Admins & Super Admins can preview, register profiles, and test all features until Public Launch is turned ON.'}
          </p>
          {statusMsg && (
            <div className="text-[11px] font-bold text-emerald-700 dark:text-emerald-300 flex items-center gap-1">
              <CheckCircle2 className="w-3.5 h-3.5" /> {statusMsg}
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => {
              if (onOpenMatrimonyPortal) onOpenMatrimonyPortal();
              else window.location.hash = '#/matrimony';
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-black shadow-xs cursor-pointer"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            <span>{isTa ? 'மேட்ரிமோனி முன்னோட்டம்' : 'Open Matrimony Portal'}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setCreatedProfile(null);
              setShowRegisterModal(true);
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-black shadow-xs cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>{isTa ? 'புதிய மணமகன்/மணமகள் பதிவு' : 'Register Bride / Groom'}</span>
          </button>

          {isSuperAdmin && (
            <button
              type="button"
              disabled={savingSettings}
              onClick={() => handleSaveSettings({ publicEnabled: !settings.publicEnabled })}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-black shadow-xs cursor-pointer transition-all ${
                settings.publicEnabled
                  ? 'bg-slate-800 hover:bg-slate-900 text-amber-200'
                  : 'bg-emerald-600 hover:bg-emerald-700 text-white'
              }`}
            >
              {settings.publicEnabled ? <Lock className="w-3.5 h-3.5" /> : <Unlock className="w-3.5 h-3.5" />}
              <span>{settings.publicEnabled ? 'Switch to Admin-Only' : 'Go Live for Everyone'}</span>
            </button>
          )}
        </div>
      </div>

      {/* 2. REAL-TIME MATRIMONY ANALYTICS STRIP */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
        {[
          { label: isTa ? 'மொத்த சுயவிவரம்' : 'Total Profiles', value: kpis.totalProfiles ?? 0, sub: `${kpis.brides ?? 0} Brides • ${kpis.grooms ?? 0} Grooms`, tone: 'rose' },
          { label: isTa ? 'சரிபார்க்கப்பட்டது' : 'Blue Tick Verified', value: `${kpis.verified ?? 0} (${kpis.verifiedPct ?? 0}%)`, sub: `${kpis.featured ?? 0} Featured Boost`, tone: 'emerald' },
          { label: isTa ? 'செயலில் / திருமணம்' : 'Active / Married', value: kpis.active ?? 0, sub: `${kpis.married ?? 0} Married • ${kpis.paused ?? 0} Paused`, tone: 'indigo' },
          { label: isTa ? 'விருப்பங்கள்' : 'Interests Sent', value: kpis.totalInterests ?? 0, sub: `${kpis.acceptedInterests ?? 0} Accepted • ${kpis.pendingInterests ?? 0} Pending`, tone: 'amber' },
          { label: isTa ? 'தொடர்பு திறப்பு' : 'Contact Unlocks', value: kpis.totalUnlocks ?? 0, sub: `${kpis.astrologerReferred ?? 0} Astrologer Referred`, tone: 'violet' },
          { label: isTa ? 'புகார்கள்' : 'Open Reports', value: kpis.openReports ?? 0, sub: openReports.length > 0 ? 'Needs review' : 'All clean', tone: openReports.length > 0 ? 'rose' : 'slate' },
        ].map((card, i) => (
          <div key={i} className="p-3 rounded-xl bg-slate-50/80 dark:bg-stone-900/70 border border-slate-200 dark:border-stone-700">
            <div className="text-[10px] font-bold uppercase text-slate-500 dark:text-stone-400">{card.label}</div>
            <div className="text-lg font-black text-slate-900 dark:text-stone-100 mt-0.5">{loading ? '—' : card.value}</div>
            <div className="text-[10px] text-slate-500 dark:text-stone-400 mt-0.5">{card.sub}</div>
          </div>
        ))}
      </div>

      {/* 3. MONETIZATION, QUOTA & ASTROLOGER COMMISSION BAR */}
      <div className="p-3.5 rounded-xl bg-slate-50/70 dark:bg-stone-900/60 border border-slate-200 dark:border-stone-700 flex flex-wrap items-end gap-3 text-xs">
        <div className="flex items-center gap-1.5 font-black text-slate-800 dark:text-stone-200 mr-2 self-center">
          <Settings2 className="w-4 h-4 text-rose-600" />
          <span>Matrimony Rules:</span>
        </div>
        <label className="flex flex-col gap-0.5">
          <span className="text-[10px] font-bold text-slate-500">Free Interests / Mo</span>
          <input
            type="number"
            min="0"
            disabled={!isSuperAdmin}
            value={settings.freeMonthlyInterests}
            onChange={(e) => setSettings((s) => ({ ...s, freeMonthlyInterests: Number(e.target.value) }))}
            className="w-24 px-2 py-1 rounded-lg border border-slate-300 dark:border-stone-700 bg-white dark:bg-stone-900 text-xs font-bold disabled:opacity-60 disabled:cursor-not-allowed"
          />
        </label>
        <label className="flex flex-col gap-0.5">
          <span className="text-[10px] font-bold text-slate-500">Free Contact Unlocks</span>
          <input
            type="number"
            min="0"
            disabled={!isSuperAdmin}
            value={settings.freeContactUnlocks}
            onChange={(e) => setSettings((s) => ({ ...s, freeContactUnlocks: Number(e.target.value) }))}
            className="w-24 px-2 py-1 rounded-lg border border-slate-300 dark:border-stone-700 bg-white dark:bg-stone-900 text-xs font-bold disabled:opacity-60 disabled:cursor-not-allowed"
          />
        </label>
        <label className="flex flex-col gap-0.5">
          <span className="text-[10px] font-bold text-slate-500">Unlock Price (₹)</span>
          <input
            type="number"
            min="0"
            disabled={!isSuperAdmin}
            value={settings.contactUnlockPrice}
            onChange={(e) => setSettings((s) => ({ ...s, contactUnlockPrice: Number(e.target.value) }))}
            className="w-24 px-2 py-1 rounded-lg border border-slate-300 dark:border-stone-700 bg-white dark:bg-stone-900 text-xs font-bold disabled:opacity-60 disabled:cursor-not-allowed"
          />
        </label>
        <label className="flex flex-col gap-0.5">
          <span className="text-[10px] font-bold text-slate-500">Astrologer Comm (%)</span>
          <input
            type="number"
            min="0"
            max="50"
            disabled={!isSuperAdmin}
            value={settings.astrologerCommissionPct}
            onChange={(e) => setSettings((s) => ({ ...s, astrologerCommissionPct: Number(e.target.value) }))}
            className="w-24 px-2 py-1 rounded-lg border border-slate-300 dark:border-stone-700 bg-white dark:bg-stone-900 text-xs font-bold disabled:opacity-60 disabled:cursor-not-allowed"
          />
        </label>
        <label className={`inline-flex items-center gap-1.5 text-[11px] font-semibold text-slate-700 dark:text-stone-300 self-center ${isSuperAdmin ? 'cursor-pointer' : 'opacity-60 cursor-not-allowed'}`}>
          <input
            type="checkbox"
            disabled={!isSuperAdmin}
            checked={Boolean(settings.requireAdminApproval)}
            onChange={(e) => setSettings((s) => ({ ...s, requireAdminApproval: e.target.checked }))}
          />
          <span>Require Admin Approval</span>
        </label>
        {isSuperAdmin ? (
          <button
            type="button"
            disabled={savingSettings}
            onClick={() => handleSaveSettings(settings)}
            className="px-3.5 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-black cursor-pointer ml-auto"
          >
            {savingSettings ? 'Saving...' : 'Save Rules'}
          </button>
        ) : (
          <span className="ml-auto inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-200/80 dark:bg-stone-800 text-slate-600 dark:text-stone-400 text-[10px] font-bold self-center">
            <Lock className="w-3 h-3" /> Super Admin Controls Launch &amp; Rules
          </span>
        )}
      </div>

      {/* 4. OPEN MODERATION REPORTS QUEUE (Only shown when reports exist) */}
      {openReports.length > 0 && (
        <div className="p-3.5 rounded-xl bg-rose-50/70 dark:bg-rose-950/20 border border-rose-200 dark:border-rose-800/60 space-y-2">
          <div className="text-xs font-black text-rose-900 dark:text-rose-300 flex items-center gap-1.5">
            <Flag className="w-4 h-4 text-rose-600" />
            <span>Open Profile Moderation Reports ({openReports.length})</span>
          </div>
          <div className="space-y-1.5">
            {openReports.map((rep) => (
              <div key={rep.id} className="flex flex-wrap items-center justify-between gap-2 p-2.5 rounded-lg bg-white dark:bg-stone-900 border border-rose-100 dark:border-rose-900/40 text-xs">
                <div>
                  <span className="font-black text-slate-900 dark:text-stone-100">{rep.profileName}</span>{' '}
                  <span className="font-mono text-[10px] text-slate-500">({rep.profileId})</span> —{' '}
                  <span className="text-rose-700 dark:text-rose-300 font-semibold">{rep.reason}</span>
                  <div className="text-[10px] text-slate-400">Reported by {rep.reporterName} • {new Date(rep.createdAt).toLocaleString()}</div>
                </div>
                <button
                  type="button"
                  onClick={() => handleResolveReport(rep.id)}
                  className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold cursor-pointer"
                >
                  Mark Resolved
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 5. DIRECT REGISTER BRIDE / GROOM MODAL */}
      {showRegisterModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-3">
          <div className="bg-white dark:bg-[#1E1815] border border-rose-200 dark:border-stone-700 rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto p-5 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-stone-800 pb-3">
              <div className="flex items-center gap-2">
                <Heart className="w-5 h-5 text-rose-600" />
                <h3 className="text-base font-black text-slate-900 dark:text-stone-100">
                  {createdProfile ? 'Matrimony Profile Registered!' : 'Direct Register Bride / Groom Profile'}
                </h3>
              </div>
              <button onClick={() => setShowRegisterModal(false)} className="p-1 text-slate-400 hover:text-slate-700 cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>

            {createdProfile ? (
              <div className="space-y-4">
                <div className="p-4 rounded-xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 space-y-1.5 text-xs">
                  <div className="font-black text-emerald-900 dark:text-emerald-300 text-sm">
                    {createdProfile.fullName} ({createdProfile.profileType}) — {createdProfile.matrimonyId}
                  </div>
                  <div className="text-slate-700 dark:text-stone-300">
                    Mobile: <strong>+91 {createdProfile.mobile}</strong> • Blue Tick: <strong>{createdProfile.isVerified ? 'Verified' : 'Pending'}</strong>
                  </div>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard?.writeText(buildShareText(createdProfile));
                      alert('Matrimony details copied!');
                    }}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-800 text-white text-xs font-black cursor-pointer"
                  >
                    <Copy className="w-3.5 h-3.5" /> Copy Details
                  </button>
                  <a
                    href={`https://wa.me/91${createdProfile.mobile}?text=${encodeURIComponent(buildShareText(createdProfile))}`}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black"
                  >
                    <Send className="w-3.5 h-3.5" /> Share on WhatsApp
                  </a>
                  <button
                    type="button"
                    onClick={() => setCreatedProfile(null)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-rose-600 text-white text-xs font-black cursor-pointer ml-auto"
                  >
                    <Plus className="w-3.5 h-3.5" /> Register Another
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleDirectRegister} className="space-y-3 text-xs">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <label className="space-y-1">
                    <span className="font-bold text-slate-700 dark:text-stone-300">Profile For *</span>
                    <select
                      value={form.gender}
                      onChange={(e) => setForm({ ...form, gender: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-stone-700 bg-white dark:bg-stone-900"
                    >
                      <option value="female">Bride (மணமகள்)</option>
                      <option value="male">Groom (மணமகன்)</option>
                    </select>
                  </label>
                  <label className="space-y-1 sm:col-span-2">
                    <span className="font-bold text-slate-700 dark:text-stone-300">Candidate Full Name *</span>
                    <input
                      type="text"
                      required
                      value={form.fullName}
                      onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                      placeholder="e.g. Divya Lakshmi S"
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-stone-700 bg-white dark:bg-stone-900"
                    />
                  </label>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <label className="space-y-1">
                    <span className="font-bold text-slate-700 dark:text-stone-300">10-Digit Mobile *</span>
                    <input
                      type="tel"
                      required
                      maxLength={10}
                      value={form.mobile}
                      onChange={(e) => setForm({ ...form, mobile: e.target.value.replace(/\D/g, '').slice(0, 10) })}
                      placeholder="9876543210"
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-stone-700 bg-white dark:bg-stone-900"
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="font-bold text-slate-700 dark:text-stone-300">Date of Birth *</span>
                    <input
                      type="date"
                      required
                      value={form.dob}
                      onChange={(e) => setForm({ ...form, dob: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-stone-700 bg-white dark:bg-stone-900"
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="font-bold text-slate-700 dark:text-stone-300">Birth Time</span>
                    <input
                      type="time"
                      value={form.tob}
                      onChange={(e) => setForm({ ...form, tob: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-stone-700 bg-white dark:bg-stone-900"
                    />
                  </label>
                </div>

                <div>
                  <span className="font-bold text-slate-700 dark:text-stone-300 block mb-1">Birth Place (Worldwide)</span>
                  <GlobalCitySearchInput
                    value={form.pob}
                    lat={form.lat}
                    lon={form.lon}
                    utcOffset={form.utcOffset}
                    state={form.state}
                    country={form.country}
                    coordLocked={form.coordLocked}
                    accent="rose"
                    placeholder="Search any city worldwide (Hosur, Dubai, London)..."
                    inputClassName="w-full px-3 py-2 pr-8 rounded-xl border border-slate-300 dark:border-stone-700 bg-white dark:bg-stone-900 text-xs"
                    onChangeText={(val) => setForm((prev) => ({ ...prev, pob: val, coordLocked: false }))}
                    onSelectCity={(city) => setForm((prev) => ({
                      ...prev,
                      pob: city.name,
                      city: prev.city || city.name,
                      state: city.state || prev.state,
                      country: city.country || prev.country || 'India',
                      lat: city.lat,
                      lon: city.lon,
                      utcOffset: city.utcOffset,
                      coordLocked: true,
                    }))}
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <label className="space-y-1">
                    <span className="font-bold text-slate-700 dark:text-stone-300">Rasi</span>
                    <input
                      type="text"
                      value={form.rasi}
                      onChange={(e) => setForm({ ...form, rasi: e.target.value })}
                      placeholder="e.g. Rishabam / Taurus"
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-stone-700 bg-white dark:bg-stone-900"
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="font-bold text-slate-700 dark:text-stone-300">Nakshatra (Star)</span>
                    <input
                      type="text"
                      value={form.nakshatra}
                      onChange={(e) => setForm({ ...form, nakshatra: e.target.value })}
                      placeholder="e.g. Rohini"
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-stone-700 bg-white dark:bg-stone-900"
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="font-bold text-slate-700 dark:text-stone-300">Chevvai Dosham</span>
                    <select
                      value={form.chevvaiDosham}
                      onChange={(e) => setForm({ ...form, chevvaiDosham: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-stone-700 bg-white dark:bg-stone-900"
                    >
                      <option value="No">No</option>
                      <option value="Mild">Mild / Shuddha</option>
                      <option value="Yes">Yes</option>
                    </select>
                  </label>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  <label className="space-y-1">
                    <span className="font-bold text-slate-700 dark:text-stone-300">Caste / Community</span>
                    <input
                      type="text"
                      value={form.caste}
                      onChange={(e) => setForm({ ...form, caste: e.target.value })}
                      placeholder="e.g. Mudaliar / Iyer / Gounder"
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-stone-700 bg-white dark:bg-stone-900"
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="font-bold text-slate-700 dark:text-stone-300">Kulam / Kootam</span>
                    <input
                      type="text"
                      value={form.kulam}
                      onChange={(e) => setForm({ ...form, kulam: e.target.value })}
                      placeholder="e.g. Kannan / Sellan / Villai"
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-stone-700 bg-white dark:bg-stone-900"
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="font-bold text-slate-700 dark:text-stone-300">Education</span>
                    <input
                      type="text"
                      value={form.education}
                      onChange={(e) => setForm({ ...form, education: e.target.value })}
                      placeholder="e.g. B.E / MBA / MBBS"
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-stone-700 bg-white dark:bg-stone-900"
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="font-bold text-slate-700 dark:text-stone-300">Occupation &amp; Income</span>
                    <input
                      type="text"
                      value={form.occupation}
                      onChange={(e) => setForm({ ...form, occupation: e.target.value })}
                      placeholder="e.g. Software Engineer • 14 LPA"
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-stone-700 bg-white dark:bg-stone-900"
                    />
                  </label>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <span className="font-bold text-slate-700 dark:text-stone-300 block">City / Work Location</span>
                    <GlobalCitySearchInput
                      value={form.city}
                      onChangeText={(txt) => setForm({ ...form, city: txt })}
                      onSelectCity={(c) => setForm({ ...form, city: c.displayName || c.name })}
                      placeholder="Select or search city (Chennai, Bengaluru, Dubai...)"
                      accent="rose"
                      showCoordBadge={false}
                    />
                  </div>
                  <label className="space-y-1">
                    <span className="font-bold text-slate-700 dark:text-stone-300">Contact Privacy</span>
                    <select
                      value={form.contactPrivacy}
                      onChange={(e) => setForm({ ...form, contactPrivacy: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-stone-700 bg-white dark:bg-stone-900"
                    >
                      <option value="accepted_or_unlocked">Hide Phone Until Accepted / Unlocked</option>
                      <option value="public">Visible to Verified Members</option>
                    </select>
                  </label>
                </div>

                <div className="p-3 rounded-xl border border-dashed border-rose-200 dark:border-stone-700 bg-rose-50/40 dark:bg-stone-900/40 flex flex-wrap items-center gap-3">
                  {form.photoUrl ? (
                    <img
                      src={form.photoUrl}
                      alt="Preview"
                      className="w-14 h-14 rounded-xl object-cover object-top border border-rose-300 shrink-0"
                    />
                  ) : (
                    <div className="w-14 h-14 rounded-xl bg-white dark:bg-stone-900 border border-slate-200 dark:border-stone-700 flex items-center justify-center text-slate-400 shrink-0">
                      <Camera className="w-5 h-5 text-rose-400" />
                    </div>
                  )}
                  <div className="flex-1 min-w-[180px] flex flex-wrap items-center gap-2">
                    <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold cursor-pointer">
                      <Camera className="w-3.5 h-3.5" />
                      <span>{form.photoUrl ? 'Change Profile Photo' : 'Upload Profile Photo'}</span>
                      <input
                        type="file"
                        accept="image/png,image/jpeg,image/webp"
                        className="hidden"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (!file) return;
                          const reader = new FileReader();
                          reader.onload = () => {
                            const img = new Image();
                            img.onload = () => {
                              const maxDim = 640;
                              let w = img.width;
                              let h = img.height;
                              if (w > maxDim || h > maxDim) {
                                const ratio = Math.min(maxDim / w, maxDim / h);
                                w = Math.round(w * ratio);
                                h = Math.round(h * ratio);
                              }
                              const canvas = document.createElement('canvas');
                              canvas.width = w;
                              canvas.height = h;
                              canvas.getContext('2d').drawImage(img, 0, 0, w, h);
                              setForm((prev) => ({ ...prev, photoUrl: canvas.toDataURL('image/jpeg', 0.82) }));
                            };
                            img.src = reader.result;
                          };
                          reader.readAsDataURL(file);
                          e.target.value = '';
                        }}
                      />
                    </label>
                    {form.photoUrl && (
                      <button
                        type="button"
                        onClick={() => setForm((prev) => ({ ...prev, photoUrl: '' }))}
                        className="px-2.5 py-1.5 rounded-xl border border-slate-300 dark:border-stone-700 text-xs font-bold text-slate-600 dark:text-stone-300 cursor-pointer"
                      >
                        Remove
                      </button>
                    )}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-4 pt-1">
                  <label className="inline-flex items-center gap-1.5 font-semibold cursor-pointer">
                    <input
                      type="checkbox"
                      checked={form.autoVerify}
                      onChange={(e) => setForm({ ...form, autoVerify: e.target.checked })}
                    />
                    <span>Auto-Verify Blue Tick</span>
                  </label>
                  <label className="inline-flex items-center gap-1.5 font-semibold cursor-pointer">
                    <input
                      type="checkbox"
                      checked={form.isFeatured}
                      onChange={(e) => setForm({ ...form, isFeatured: e.target.checked })}
                    />
                    <span>Feature / Boost Profile</span>
                  </label>
                </div>

                <div className="flex justify-end gap-2 pt-3 border-t border-slate-100 dark:border-stone-800">
                  <button
                    type="button"
                    onClick={() => setShowRegisterModal(false)}
                    className="px-4 py-2 rounded-xl border border-slate-300 dark:border-stone-700 font-bold cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="px-5 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-black cursor-pointer"
                  >
                    {submitting ? 'Registering...' : 'Register & Generate Matrimony ID'}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
