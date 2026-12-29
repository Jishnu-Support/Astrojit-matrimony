import React, { useState, useEffect, useMemo } from 'react';
import {
  Users, Copy, Share2, Search, RefreshCw, Plus, Phone, Calendar, MapPin,
  CheckCircle2, X, UserPlus, Edit3, Trash2, FileText, Printer, AlertCircle
} from 'lucide-react';
import { API } from '@shared/api';
import { useAuth } from '@shared/context/AuthContext';
import { useLang } from '@shared/i18n';
import CelestialDayBackdrop from '@shared/components/CelestialDayBackdrop';
import { POPULAR_CITIES } from '../data/mobileData';

const EMPTY_CLIENT = {
  id: null,
  name: '',
  mobile: '',
  gender: 'Male',
  dob: '1998-05-15',
  dobTime: '08:30',
  city: 'Chennai',
  serviceType: 'horoscope',
  fatherName: '',
  motherName: '',
  notes: '',
};

export default function ReferredClientsScreen({ onRegisterNav }) {
  const { user } = useAuth();
  const { lang, tr } = useLang();

  const [clients, setClients] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all'); // all | horoscope | matchmaking
  const [query, setQuery] = useState('');
  const [copied, setCopied] = useState(false);

  // Add / Update Client Bottom Sheet
  const [showSheet, setShowSheet] = useState(false);
  const [form, setForm] = useState(EMPTY_CLIENT);
  const [duplicateMatch, setDuplicateMatch] = useState(null);
  const [saving, setSaving] = useState(false);
  const [saveErr, setSaveErr] = useState('');
  const [saveSuccess, setSaveSuccess] = useState('');

  // Receipt Modal
  const [receiptData, setReceiptData] = useState(null);

  const referralCode = user?.referralCode || `JIT-${(user?.name || 'ASTRO').toUpperCase().slice(0, 4)}-001`;

  const loadClients = async () => {
    setLoading(true);
    try {
      const res = await API.getReferredClients();
      setClients(res?.clients || (Array.isArray(res) ? res : []));
    } catch {
      setClients([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadClients();
  }, []);

  useEffect(() => {
    onRegisterNav?.({
      stepTitle: tr(`${clients.length} Referred Clients`, `${clients.length} வாடிக்கையாளர்கள்`),
      canStepBack: showSheet || Boolean(receiptData),
      onStepBack: showSheet
        ? () => setShowSheet(false)
        : receiptData
        ? () => setReceiptData(null)
        : null,
      rightDrawer: {
        title: tr('Referred Clients Menu', 'வாடிக்கையாளர் பிரிவுகள்'),
        items: [
          { id: 'all', label: tr('All Clients', 'அனைத்து வாடிக்கையாளர்கள்'), active: filter === 'all', onClick: () => setFilter('all') },
          { id: 'horoscope', label: tr('Horoscope Clients', 'ஜாதக வாடிக்கையாளர்கள்'), active: filter === 'horoscope', onClick: () => setFilter('horoscope') },
          { id: 'matchmaking', label: tr('Match Making Clients', 'பொருத்த வாடிக்கையாளர்கள்'), active: filter === 'matchmaking', onClick: () => setFilter('matchmaking') },
          {
            id: 'add-new',
            label: tr('+ Add / Update Client', '+ வாடிக்கையாளர் சேர் / புதுப்பி'),
            active: false,
            onClick: () => openAddSheet(),
          },
        ],
        footerAction: {
          label: tr('Refresh Client List', 'பட்டியலைப் புதுப்பி'),
          onClick: loadClients,
        },
      },
    });
  }, [clients.length, filter, showSheet, receiptData, lang]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return clients.filter((c) => {
      if (filter === 'horoscope' && c.serviceType === 'matchmaking') return false;
      if (filter === 'matchmaking' && c.serviceType !== 'matchmaking') return false;
      if (!q) return true;
      return (
        String(c.name || '').toLowerCase().includes(q) ||
        String(c.mobile || '').toLowerCase().includes(q) ||
        String(c.clientId || c.id || '').toLowerCase().includes(q) ||
        String(c.city || c.birthPlace || '').toLowerCase().includes(q)
      );
    });
  }, [clients, filter, query]);

  const openAddSheet = () => {
    setForm(EMPTY_CLIENT);
    setDuplicateMatch(null);
    setSaveErr('');
    setSaveSuccess('');
    setShowSheet(true);
  };

  const openEditSheet = (c) => {
    setForm({
      id: c.id || c._id || c.clientId,
      name: c.name || '',
      mobile: c.mobile || '',
      gender: c.gender || 'Male',
      dob: c.dob || '1998-05-15',
      dobTime: c.dobTime || c.time || '08:30',
      city: c.city || c.birthPlace || 'Chennai',
      serviceType: c.serviceType || 'horoscope',
      fatherName: c.fatherName || '',
      motherName: c.motherName || '',
      notes: c.notes || '',
    });
    setDuplicateMatch(null);
    setSaveErr('');
    setSaveSuccess('');
    setShowSheet(true);
  };

  // Auto-check if client already exists in DB (when adding new)
  const checkExistingClient = async (nameVal, mobileVal, dobVal) => {
    if (form.id) return; // Already editing an explicit client
    const cleanMob = String(mobileVal || '').replace(/\D/g, '');
    if (cleanMob.length < 10 && !nameVal.trim()) {
      setDuplicateMatch(null);
      return;
    }
    try {
      const res = await API.checkDuplicateClient({
        name: nameVal.trim(),
        mobile: cleanMob,
        dob: dobVal,
      });
      if (res?.exists && res?.existingClient) {
        setDuplicateMatch(res.existingClient);
      } else {
        // Also check local referred list by exact mobile
        const localHit = clients.find((c) => String(c.mobile || '').replace(/\D/g, '') === cleanMob && cleanMob.length === 10);
        setDuplicateMatch(localHit || null);
      }
    } catch {
      const localHit = clients.find((c) => String(c.mobile || '').replace(/\D/g, '') === cleanMob && cleanMob.length === 10);
      setDuplicateMatch(localHit || null);
    }
  };

  const handleSaveClient = async (e) => {
    e.preventDefault();
    setSaveErr('');
    setSaveSuccess('');
    if (!form.name.trim() || !form.mobile.trim()) {
      setSaveErr(tr('Client Name and Mobile Number are required.', 'வாடிக்கையாளர் பெயர் மற்றும் மொபைல் எண் அவசியம்.'));
      return;
    }
    setSaving(true);
    try {
      const cityObj = POPULAR_CITIES.find((c) => c.city === form.city);
      const payload = {
        name: form.name.trim(),
        mobile: form.mobile.trim(),
        gender: form.gender,
        dob: form.dob,
        dobTime: form.dobTime,
        time: form.dobTime,
        city: form.city,
        birthPlace: form.city,
        lat: cityObj?.lat || 13.0827,
        lon: cityObj?.lon || 80.2707,
        serviceType: form.serviceType,
        fatherName: form.fatherName,
        motherName: form.motherName,
        notes: form.notes,
      };

      const targetUpdateId = form.id || duplicateMatch?.id || duplicateMatch?._id || duplicateMatch?.clientId;
      if (targetUpdateId) {
        await API.updateClientByAstrologer(targetUpdateId, payload);
        setSaveSuccess(tr('Existing client profile updated!', 'வாடிக்கையாளர் விவரம் புதுப்பிக்கப்பட்டது!'));
      } else {
        await API.registerClientByAstrologer(payload);
        setSaveSuccess(tr('New client registered successfully!', 'புதிய வாடிக்கையாளர் பதிவு செய்யப்பட்டார்!'));
      }

      await loadClients();
      setTimeout(() => {
        setShowSheet(false);
        setSaveSuccess('');
      }, 900);
    } catch (err) {
      setSaveErr(err?.message || tr('Could not save client profile.', 'வாடிக்கையாளர் விவரத்தைச் சேமிக்க முடியவில்லை.'));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (c) => {
    const cid = c.id || c._id || c.clientId;
    if (!cid) return;
    if (!window.confirm(tr(`Delete client "${c.name}"?`, `"${c.name}" வாடிக்கையாளரை நீக்கவா?`))) return;
    try {
      await API.deleteClientByAstrologer(cid);
      loadClients();
    } catch (err) {
      window.alert(err?.message || 'Delete failed');
    }
  };

  const handleViewReceipt = async (c) => {
    const cid = c.id || c._id || c.clientId;
    try {
      const res = await API.getClientReceipt(cid);
      setReceiptData(res?.receipt || res || c);
    } catch {
      setReceiptData(c);
    }
  };

  const handleCopy = () => {
    navigator.clipboard?.writeText(referralCode).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleShareCode = () => {
    const text = `Register on Astrojit using my Astrologer Referral Code: ${referralCode}`;
    if (navigator.share) navigator.share({ title: 'Astrojit Referral Code', text }).catch(() => {});
    else window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank');
  };

  const handleShareClient = (c) => {
    const text = [
      `✨ Astrojit Client Registration`,
      `Name: ${c.name}`,
      `Client ID: ${c.clientId || c.id || '—'}`,
      `Mobile: ${c.mobile || '—'}`,
      `DOB: ${c.dob || '—'} ${c.dobTime || c.time || ''}`,
      `Place: ${c.city || c.birthPlace || '—'}`,
      `Referral Code: ${referralCode}`,
    ].join('\n');
    if (navigator.share) navigator.share({ title: `Astrojit - ${c.name}`, text }).catch(() => {});
    else window.open(`https://wa.me/${String(c.mobile || '').replace(/\D/g, '')}?text=${encodeURIComponent(text)}`, '_blank');
  };

  const isUpdating = Boolean(form.id || duplicateMatch);

  return (
    <div className="px-3.5 pt-3.5 space-y-4 screen-enter">
      {/* Golden Sunrise Referral Code Hero Card */}
      <div className="relative rounded-3xl overflow-hidden border-2 border-[#E9C884] p-4 shadow-sm mobile-no-print">
        <CelestialDayBackdrop sunLeftPct={72} />
        <div className="relative z-10 space-y-3">
          <div className="flex items-start justify-between gap-2">
            <div>
              <div className="text-[10px] font-black uppercase tracking-wider text-[#7A1A22]">
                {tr('Your Astrologer Referral Code', 'உங்கள் ஜோதிடர் பரிந்துரை குறியீடு')}
              </div>
              <div className="text-xl font-black tracking-wider text-[#4A1419] mt-0.5 font-mono">
                {referralCode}
              </div>
            </div>
            <div className="bg-white/85 border border-[#E5C178] rounded-2xl px-3 py-1.5 text-center">
              <div className="text-[9px] font-extrabold uppercase text-[#8C5220]">{tr('Total', 'மொத்தம்')}</div>
              <div className="text-lg font-black text-[#7A1A22] leading-tight">{clients.length}</div>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2">
            <button type="button" onClick={handleCopy} className="py-2 rounded-xl bg-white/90 border border-[#E5C178] text-[11px] font-extrabold text-[#7A1A22] flex items-center justify-center gap-1 tap-scale">
              {copied ? <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
              {copied ? tr('Copied', 'நகல்') : tr('Copy', 'நகலெடு')}
            </button>
            <button type="button" onClick={handleShareCode} className="py-2 rounded-xl bg-emerald-600 text-white text-[11px] font-extrabold flex items-center justify-center gap-1 tap-scale">
              <Share2 className="w-3.5 h-3.5" />
              {tr('WhatsApp', 'பகிர்')}
            </button>
            <button type="button" onClick={openAddSheet} className="py-2 rounded-xl bg-[#7A1A22] text-[#F6E2B3] text-[11px] font-extrabold flex items-center justify-center gap-1 tap-scale">
              <Plus className="w-3.5 h-3.5" />
              {tr('Add / Update', 'சேர் / மாற்று')}
            </button>
          </div>
        </div>
      </div>

      {/* Filter Pills + Refresh */}
      <div className="flex items-center justify-between gap-2 mobile-no-print">
        <div className="flex gap-1.5 overflow-x-auto no-scrollbar">
          {[
            ['all', tr(`All (${clients.length})`, `அனைத்தும் (${clients.length})`)],
            ['horoscope', tr('Horoscope', 'ஜாதகம்')],
            ['matchmaking', tr('Match Making', 'பொருத்தம்')],
          ].map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setFilter(id)}
              className={`shrink-0 px-3 py-1.5 rounded-full text-[11px] font-extrabold tap-scale ${
                filter === id ? 'bg-[#7A1A22] text-[#F6E2B3]' : 'bg-white text-stone-600 border border-[#EFE2C6]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
        <button type="button" onClick={loadClients} className="p-2 rounded-xl bg-white border border-[#EFE2C6] text-[#7A1A22] tap-scale shrink-0">
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
        </button>
      </div>

      {/* Search Bar */}
      <div className="relative mobile-no-print">
        <Search className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={tr('Search Client ID (CLI-...), Name, Mobile or City...', 'வாடிக்கையாளர் ID, பெயர், மொபைல் தேடு...')}
          className="w-full pl-10 pr-4 py-2.5 rounded-2xl bg-white border border-[#EFE2C6] text-xs font-semibold focus:outline-none focus:border-[#7A1A22]"
        />
      </div>

      {/* Client Cards List */}
      {loading ? (
        <div className="py-10 text-center text-xs font-bold text-[#7A1A22] animate-pulse">
          {tr('Loading referred clients...', 'வாடிக்கையாளர்கள் ஏற்றப்படுகிறார்கள்...')}
        </div>
      ) : filtered.length === 0 ? (
        <div className="app-card p-6 text-center space-y-2.5">
          <Users className="w-8 h-8 text-stone-300 mx-auto" />
          <div className="text-xs font-bold text-stone-500">
            {tr('No clients found for this filter yet.', 'இந்தப் பிரிவில் வாடிக்கையாளர்கள் எவரும் இல்லை.')}
          </div>
          <button type="button" onClick={openAddSheet} className="px-4 py-2 rounded-xl bg-[#7A1A22] text-[#F6E2B3] text-xs font-extrabold inline-flex items-center gap-1.5 tap-scale">
            <UserPlus className="w-3.5 h-3.5" />
            {tr('Register First Client', 'முதல் வாடிக்கையாளரைப் பதிவு செய்')}
          </button>
        </div>
      ) : (
        <div className="space-y-2.5 mobile-no-print">
          {filtered.map((c, idx) => (
            <div key={c.id || c.clientId || idx} className="app-card p-3.5 space-y-2.5">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="text-sm font-black text-[#4A1419] truncate">{c.name}</div>
                  <div className="text-[10.5px] font-mono text-stone-500">{c.clientId || c.id || ''}</div>
                </div>
                <a href={`tel:${c.mobile}`} className="px-2.5 py-1 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-[10.5px] font-extrabold flex items-center gap-1 tap-scale shrink-0">
                  <Phone className="w-3 h-3" /> {c.mobile}
                </a>
              </div>

              <div className="flex items-center gap-3 text-[10.5px] text-stone-500 font-semibold flex-wrap">
                {c.dob && <span className="flex items-center gap-1"><Calendar className="w-3 h-3 text-[#7A1A22]" /> {c.dob} {c.dobTime || c.time || ''}</span>}
                {(c.city || c.birthPlace) && <span className="flex items-center gap-1"><MapPin className="w-3 h-3 text-[#7A1A22]" /> {c.city || c.birthPlace}</span>}
              </div>

              {/* Action Row: Edit, Receipt, WhatsApp, Delete */}
              <div className="grid grid-cols-4 gap-1.5 pt-2 border-t border-[#F3ECE0]">
                <button type="button" onClick={() => openEditSheet(c)} className="py-1.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-[10px] font-extrabold flex items-center justify-center gap-1 tap-scale">
                  <Edit3 className="w-3 h-3" /> {tr('Edit', 'மாற்று')}
                </button>
                <button type="button" onClick={() => handleViewReceipt(c)} className="py-1.5 rounded-xl bg-[#FAF6EE] border border-[#E7DAC3] text-[#7A1A22] text-[10px] font-extrabold flex items-center justify-center gap-1 tap-scale">
                  <FileText className="w-3 h-3" /> {tr('Receipt', 'ரசீது')}
                </button>
                <button type="button" onClick={() => handleShareClient(c)} className="py-1.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-[10px] font-extrabold flex items-center justify-center gap-1 tap-scale">
                  <Share2 className="w-3 h-3" /> {tr('Share', 'பகிர்')}
                </button>
                <button type="button" onClick={() => handleDelete(c)} className="py-1.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-[10px] font-extrabold flex items-center justify-center gap-1 tap-scale">
                  <Trash2 className="w-3 h-3" /> {tr('Delete', 'நீக்கு')}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Slide-Up Add OR Update Client Profile Bottom Sheet */}
      {showSheet && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-[2px] flex items-end justify-center" onClick={() => setShowSheet(false)}>
          <div className="w-full max-w-md bg-[#FFFDF8] rounded-t-3xl p-5 pb-8 shadow-2xl sheet-enter max-h-[90vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
            <div className="w-10 h-1 rounded-full bg-stone-300 mx-auto mb-3" />
            <div className="flex items-center justify-between mb-3">
              <div>
                <h4 className="text-base font-black text-[#4A1419]">
                  {isUpdating ? tr('Update Existing Client Profile', 'வாடிக்கையாளர் விவரம் புதுப்பி') : tr('Add New Client Profile', 'புதிய வாடிக்கையாளர் சேர்')}
                </h4>
                <p className="text-[11px] text-stone-500">
                  {tr('Automatically updates if mobile/profile already exists, or creates a new client.', 'ஏற்கனவே இருந்தால் புதுப்பிக்கும், இல்லையெனில் புதிய கணக்கை உருவாக்கும்.')}
                </p>
              </div>
              <button type="button" onClick={() => setShowSheet(false)} className="p-2 rounded-full bg-stone-100"><X className="w-4 h-4" /></button>
            </div>

            {duplicateMatch && !form.id && (
              <div className="mb-3 p-3 rounded-xl bg-amber-50 border border-amber-300 text-xs text-amber-900 flex items-start gap-2">
                <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                <div>
                  <div className="font-extrabold">{tr('Existing client found!', 'ஏற்கனவே பதிவு உள்ள வாடிக்கையாளர்!')}</div>
                  <div className="text-[11px]">
                    {duplicateMatch.name} ({duplicateMatch.mobile}) — {tr('Saving will update this existing profile.', 'சேமிக்கும்போது இந்த விவரம் புதுப்பிக்கப்படும்.')}
                  </div>
                </div>
              </div>
            )}

            <form onSubmit={handleSaveClient} className="space-y-3">
              <input
                type="text"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                onBlur={() => checkExistingClient(form.name, form.mobile, form.dob)}
                placeholder={tr('Client Full Name *', 'வாடிக்கையாளர் பெயர் *')}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF6EE] border border-[#E7DAC3] text-xs font-bold"
              />
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="tel"
                  value={form.mobile}
                  onChange={(e) => {
                    setForm({ ...form, mobile: e.target.value });
                    if (e.target.value.replace(/\D/g, '').length === 10) {
                      checkExistingClient(form.name, e.target.value, form.dob);
                    }
                  }}
                  placeholder={tr('10-Digit Mobile *', 'மொபைல் எண் *')}
                  className="px-3 py-2.5 rounded-xl bg-[#FAF6EE] border border-[#E7DAC3] text-xs font-bold"
                />
                <select value={form.gender} onChange={(e) => setForm({ ...form, gender: e.target.value })} className="px-3 py-2.5 rounded-xl bg-[#FAF6EE] border border-[#E7DAC3] text-xs font-bold">
                  <option value="Male">{tr('Male', 'ஆண்')}</option>
                  <option value="Female">{tr('Female', 'பெண்')}</option>
                </select>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <input type="date" value={form.dob} onChange={(e) => setForm({ ...form, dob: e.target.value })} className="px-3 py-2.5 rounded-xl bg-[#FAF6EE] border border-[#E7DAC3] text-xs font-bold" />
                <input type="time" value={form.dobTime} onChange={(e) => setForm({ ...form, dobTime: e.target.value })} className="px-3 py-2.5 rounded-xl bg-[#FAF6EE] border border-[#E7DAC3] text-xs font-bold" />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <select value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} className="px-3 py-2.5 rounded-xl bg-[#FAF6EE] border border-[#E7DAC3] text-xs font-bold">
                  {POPULAR_CITIES.map((c) => <option key={c.city} value={c.city}>{c.city}</option>)}
                </select>
                <select value={form.serviceType} onChange={(e) => setForm({ ...form, serviceType: e.target.value })} className="px-3 py-2.5 rounded-xl bg-[#FAF6EE] border border-[#E7DAC3] text-xs font-bold">
                  <option value="horoscope">{tr('Horoscope', 'ஜாதகம்')}</option>
                  <option value="matchmaking">{tr('Match Making', 'திருமணப் பொருத்தம்')}</option>
                </select>
              </div>
              <textarea
                rows={2}
                value={form.notes}
                onChange={(e) => setForm({ ...form, notes: e.target.value })}
                placeholder={tr('Consultation notes (optional)', 'ஆலோசனைக் குறிப்புகள் (விருப்பம்)')}
                className="w-full px-3.5 py-2 rounded-xl bg-[#FAF6EE] border border-[#E7DAC3] text-xs font-semibold"
              />

              {saveErr && <div className="p-2.5 rounded-xl bg-red-50 border border-red-200 text-xs font-bold text-red-700">{saveErr}</div>}
              {saveSuccess && <div className="p-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-bold text-emerald-700 flex items-center gap-1.5"><CheckCircle2 className="w-4 h-4" /> {saveSuccess}</div>}

              <button type="submit" disabled={saving} className="w-full py-3.5 rounded-xl bg-[#7A1A22] text-[#F6E2B3] font-extrabold text-sm shadow tap-scale">
                {saving
                  ? tr('Saving...', 'சேமிக்கிறது...')
                  : isUpdating
                  ? tr('Update Existing Client Profile', 'வாடிக்கையாளர் விவரத்தைப் புதுப்பி')
                  : tr('Register New Client', 'புதிய வாடிக்கையாளரைப் பதிவு செய்')}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Printable Registration Receipt Modal */}
      {receiptData && (
        <div className="fixed inset-0 z-50 bg-black/55 backdrop-blur-[2px] flex items-center justify-center p-4" onClick={() => setReceiptData(null)}>
          <div className="w-full max-w-sm bg-white rounded-3xl p-5 shadow-2xl space-y-3 border-2 border-[#E9C884]" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between border-b border-[#EFE2C6] pb-2.5">
              <div>
                <div className="text-xs font-black text-[#7A1A22] uppercase tracking-wider">Astrojit Receipt</div>
                <div className="text-[10px] text-stone-500">{user?.name || 'Astrologer'} • {referralCode}</div>
              </div>
              <button type="button" onClick={() => setReceiptData(null)} className="p-1.5 rounded-full bg-stone-100 mobile-no-print"><X className="w-4 h-4" /></button>
            </div>
            <div className="space-y-1.5 text-xs">
              <div className="flex justify-between"><span className="text-stone-500">{tr('Client Name', 'பெயர்')}</span><strong>{receiptData.name}</strong></div>
              <div className="flex justify-between"><span className="text-stone-500">{tr('Client ID', 'ID')}</span><strong className="font-mono">{receiptData.clientId || receiptData.id || '—'}</strong></div>
              <div className="flex justify-between"><span className="text-stone-500">{tr('Mobile', 'மொபைல்')}</span><strong>{receiptData.mobile || '—'}</strong></div>
              <div className="flex justify-between"><span className="text-stone-500">{tr('DOB & Time', 'பிறந்த தேதி')}</span><strong>{receiptData.dob || '—'} {receiptData.dobTime || receiptData.time || ''}</strong></div>
              <div className="flex justify-between"><span className="text-stone-500">{tr('Birth Place', 'பிறந்த ஊர்')}</span><strong>{receiptData.city || receiptData.birthPlace || '—'}</strong></div>
            </div>
            <div className="grid grid-cols-2 gap-2 pt-2 mobile-no-print">
              <button type="button" onClick={() => window.print()} className="py-2.5 rounded-xl bg-[#7A1A22] text-[#F6E2B3] text-xs font-extrabold flex items-center justify-center gap-1 tap-scale">
                <Printer className="w-3.5 h-3.5" /> {tr('Print PDF', 'அச்சு PDF')}
              </button>
              <button type="button" onClick={() => handleShareClient(receiptData)} className="py-2.5 rounded-xl bg-emerald-600 text-white text-xs font-extrabold flex items-center justify-center gap-1 tap-scale">
                <Share2 className="w-3.5 h-3.5" /> {tr('WhatsApp', 'பகிர்')}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
