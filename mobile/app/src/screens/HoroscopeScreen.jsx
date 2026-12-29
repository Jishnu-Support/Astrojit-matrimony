import React, { useState, useEffect, useMemo } from 'react';
import {
  Sparkles, Calendar, Clock, MapPin, User, Share2, Printer, BookmarkPlus,
  ChevronDown, ChevronUp, RotateCcw, CheckCircle2, Layers
} from 'lucide-react';
import { calculateThirukanithaHoroscope } from '@shared/utils/thirukanithaEngine';
import { API } from '@shared/api';
import { POPULAR_CITIES } from '../data/mobileData';
import VedicChartGrid from '../components/VedicChartGrid';

export default function HoroscopeScreen({ lang, user }) {
  const tr = (en, ta) => (lang === 'ta' ? ta : en);

  const [form, setForm] = useState({
    name: user?.name || 'Dharshan',
    dob: user?.dob || '1998-05-15',
    dobTime: user?.dobTime || '08:30',
    city: user?.city || 'Chennai',
    lat: 13.0827,
    lon: 80.2707,
    utcOffset: 5.5,
  });

  const [savedProfiles, setSavedProfiles] = useState([]);
  const [horoscope, setHoroscope] = useState(null);
  const [activeTab, setActiveTab] = useState('basic');
  const [selectedChartKey, setSelectedChartKey] = useState('D1');
  const [expandedDasha, setExpandedDasha] = useState(0);
  const [showForm, setShowForm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveMsg, setSaveMsg] = useState('');

  useEffect(() => {
    if (user) {
      API.getClientProfiles()
        .then((res) => setSavedProfiles(res?.profiles || res || []))
        .catch(() => {});
    }
  }, [user]);

  const computeChart = (input) => {
    try {
      const result = calculateThirukanithaHoroscope({
        name: input.name || 'Native',
        dob: input.dob,
        dobTime: input.dobTime,
        city: input.city,
        placeName: input.city,
        lat: input.lat,
        lon: input.lon,
        utcOffset: input.utcOffset,
      });
      setHoroscope(result);
      setShowForm(false);
    } catch (err) {
      console.error('Horoscope calculation failed:', err);
    }
  };

  useEffect(() => {
    computeChart(form);
  }, []);

  const handleCityChange = (cityName) => {
    const found = POPULAR_CITIES.find((c) => c.city === cityName);
    if (found) {
      setForm((prev) => ({
        ...prev,
        city: found.city,
        lat: found.lat,
        lon: found.lon,
        utcOffset: found.utcOffset,
      }));
    } else {
      setForm((prev) => ({ ...prev, city: cityName }));
    }
  };

  const handleSaveProfile = async () => {
    if (!user) return;
    setSaving(true);
    setSaveMsg('');
    try {
      await API.saveClientProfile({
        name: form.name,
        dob: form.dob,
        dobTime: form.dobTime,
        city: form.city,
        lat: form.lat,
        lon: form.lon,
      });
      setSaveMsg(tr('Saved to cloud!', 'சேமிக்கப்பட்டது!'));
      const res = await API.getClientProfiles().catch(() => null);
      if (res) setSavedProfiles(res.profiles || res || []);
    } catch {
      setSaveMsg(tr('Could not save profile', 'சேமிக்க முடியவில்லை'));
    } finally {
      setSaving(false);
      setTimeout(() => setSaveMsg(''), 2500);
    }
  };

  const handleShare = async () => {
    const summary = horoscope?.summary || {};
    const text = [
      `✨ Astrojit Vedic Horoscope — ${form.name}`,
      `DOB: ${form.dob} at ${form.dobTime} (${form.city})`,
      `Lagna: ${summary.lagnaEn || '—'} | Rasi: ${summary.rasiEn || '—'}`,
      `Nakshatra: ${summary.nakshatraWithPadaEn || '—'}`,
      summary.currentDasha?.textEn ? `Current Dasha: ${summary.currentDasha.textEn}` : '',
      `Generated via Astrojit Mobile App`,
    ].filter(Boolean).join('\n');

    if (navigator.share) {
      navigator.share({ title: `Astrojit Horoscope - ${form.name}`, text }).catch(() => {});
    } else {
      window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank');
    }
  };

  const summary = horoscope?.summary || {};
  const planets = horoscope?.planets || [];
  const dashaTable = horoscope?.dashaTable || [];
  const charts = horoscope?.charts || {};
  const chartKeys = useMemo(() => {
    const preferred = ['D1', 'D9', 'D10', 'D2', 'D3', 'D4', 'D7', 'D12', 'Gocharam'];
    const available = Object.keys(charts);
    const ordered = preferred.filter((k) => available.includes(k));
    return ordered.length ? ordered : available.slice(0, 8);
  }, [charts]);

  const savTotals = horoscope?.ashtakavarga?.sav || horoscope?.ashtakavarga?.sarvashtakavarga || [];

  const reportTabs = [
    { id: 'basic', label: tr('Basic', 'அடிப்படை') },
    { id: 'charts', label: tr('Charts', 'கட்டங்கள்') },
    { id: 'planets', label: tr('Planets', 'கிரகங்கள்') },
    { id: 'dasha', label: tr('Dasha', 'திசைகள்') },
    { id: 'strength', label: tr('Strength', 'பலம்') },
  ];

  return (
    <div className="px-4 pt-4 space-y-4 screen-enter">
      {/* Saved Profiles Horizontal Strip */}
      {savedProfiles.length > 0 && (
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar -mx-4 px-4">
          {savedProfiles.map((p, idx) => (
            <button
              key={p.id || idx}
              type="button"
              onClick={() => {
                const next = {
                  name: p.name || 'Native',
                  dob: p.dob || '1998-05-15',
                  dobTime: p.dobTime || p.time || '08:30',
                  city: p.city || 'Chennai',
                  lat: Number(p.lat) || 13.0827,
                  lon: Number(p.lon) || 80.2707,
                  utcOffset: 5.5,
                };
                setForm(next);
                computeChart(next);
              }}
              className="shrink-0 px-3 py-1.5 rounded-full bg-white border border-[#E7DAC3] text-xs font-bold text-stone-700 flex items-center gap-1.5 tap-scale"
            >
              <User className="w-3 h-3 text-[#7A1A22]" />
              {p.name}
            </button>
          ))}
        </div>
      )}

      {/* Active Native Header Card + Edit Toggle */}
      <div className="hero-maroon-card p-4 text-white">
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0">
            <div className="text-[10px] font-bold uppercase tracking-widest text-amber-200/80">
              {tr('Thirukanitha Janma Kundli', 'திருக்கணித ஜனன ஜாதகம்')}
            </div>
            <h2 className="text-lg font-extrabold truncate mt-0.5">{form.name}</h2>
            <p className="text-[11px] text-amber-100/85">
              {form.dob} • {form.dobTime} • {form.city}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowForm(!showForm)}
            className="px-3 py-2 rounded-xl bg-white/15 border border-amber-300/30 text-xs font-bold text-[#F6E2B3] shrink-0 tap-scale"
          >
            {showForm ? tr('Close', 'மூடு') : tr('New / Edit', 'புதிய / மாற்று')}
          </button>
        </div>

        {/* Birth Details Collapsible Form */}
        {showForm && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              computeChart(form);
            }}
            className="mt-4 pt-4 border-t border-white/15 space-y-2.5 text-stone-900"
          >
            <input
              type="text"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder={tr('Full Name', 'முழு பெயர்')}
              className="w-full px-3.5 py-2.5 rounded-xl bg-white text-sm font-semibold focus:outline-none"
            />
            <div className="grid grid-cols-2 gap-2">
              <div className="bg-white rounded-xl px-3 py-1.5">
                <label className="text-[9px] font-bold uppercase text-stone-400 flex items-center gap-1">
                  <Calendar className="w-2.5 h-2.5" /> {tr('Date of Birth', 'பிறந்த தேதி')}
                </label>
                <input
                  type="date"
                  value={form.dob}
                  onChange={(e) => setForm({ ...form, dob: e.target.value })}
                  className="w-full text-xs font-bold text-stone-800 focus:outline-none bg-transparent"
                />
              </div>
              <div className="bg-white rounded-xl px-3 py-1.5">
                <label className="text-[9px] font-bold uppercase text-stone-400 flex items-center gap-1">
                  <Clock className="w-2.5 h-2.5" /> {tr('Birth Time', 'பிறந்த நேரம்')}
                </label>
                <input
                  type="time"
                  value={form.dobTime}
                  onChange={(e) => setForm({ ...form, dobTime: e.target.value })}
                  className="w-full text-xs font-bold text-stone-800 focus:outline-none bg-transparent"
                />
              </div>
            </div>
            <div className="bg-white rounded-xl px-3 py-2">
              <label className="text-[9px] font-bold uppercase text-stone-400 flex items-center gap-1">
                <MapPin className="w-2.5 h-2.5" /> {tr('Birth City', 'பிறந்த ஊர்')}
              </label>
              <select
                value={form.city}
                onChange={(e) => handleCityChange(e.target.value)}
                className="w-full text-xs font-bold text-stone-800 focus:outline-none bg-transparent mt-0.5"
              >
                {POPULAR_CITIES.map((c) => (
                  <option key={c.city} value={c.city}>
                    {c.city}, {c.state}
                  </option>
                ))}
              </select>
            </div>
            <button
              type="submit"
              className="w-full py-3 rounded-xl bg-[#D9A94E] text-[#4A0D12] font-extrabold text-xs flex items-center justify-center gap-1.5 shadow tap-scale"
            >
              <Sparkles className="w-4 h-4" />
              {tr('Generate Horoscope', 'ஜாதகம் கணிக்கவும்')}
            </button>
          </form>
        )}
      </div>

      {/* AstroSage-Style Swipeable Report Tab Pills */}
      <div className="flex gap-1.5 overflow-x-auto no-scrollbar bg-white p-1.5 rounded-2xl border border-[#EFE5D3] shadow-xs">
        {reportTabs.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setActiveTab(t.id)}
            className={`flex-1 min-w-[66px] py-2 px-2.5 rounded-xl text-xs font-extrabold transition-all tap-scale ${
              activeTab === t.id
                ? 'bg-[#7A1A22] text-[#F6E2B3] shadow-sm'
                : 'text-stone-600'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* TAB 1: BASIC SUMMARY */}
      {activeTab === 'basic' && horoscope && (
        <div className="space-y-3.5">
          {/* Key Astro Pillars */}
          <div className="grid grid-cols-2 gap-2.5">
            <div className="app-card-warm p-3.5">
              <div className="text-[10px] font-bold uppercase text-amber-800/70">{tr('Lagna (Ascendant)', 'லக்னம்')}</div>
              <div className="text-base font-extrabold text-[#7A1A22] mt-0.5">
                {lang === 'ta' ? summary.lagnaTa : summary.lagnaEn}
              </div>
              <div className="text-[10px] text-stone-500 mt-0.5">{summary.lagnaDegInSign}</div>
            </div>
            <div className="app-card-warm p-3.5">
              <div className="text-[10px] font-bold uppercase text-amber-800/70">{tr('Moon Sign (Rasi)', 'ராசி')}</div>
              <div className="text-base font-extrabold text-[#7A1A22] mt-0.5">
                {lang === 'ta' ? summary.rasiTa : summary.rasiEn}
              </div>
              <div className="text-[10px] text-stone-500 mt-0.5">
                {lang === 'ta' ? summary.nakshatraWithPadaTa : summary.nakshatraWithPadaEn}
              </div>
            </div>
          </div>

          {/* Live Current Dasha Tracker */}
          {summary.currentDasha && (
            <div className="app-card p-4">
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-[10px] font-extrabold uppercase tracking-wider text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full">
                  {tr('● Running Dasha Now', '● நடப்பு திசை')}
                </span>
                <span className="text-[11px] font-bold text-stone-500">
                  {summary.currentDasha.progressPct ? `${Math.round(summary.currentDasha.progressPct)}%` : ''}
                </span>
              </div>
              <div className="text-sm font-extrabold text-stone-900">
                {lang === 'ta' ? summary.currentDasha.textTa : summary.currentDasha.textEn}
              </div>
              <div className="text-[11px] text-stone-500 mt-1">
                {summary.currentDasha.startDate} → {summary.currentDasha.endDate}
              </div>
              <div className="w-full h-2 bg-stone-100 rounded-full overflow-hidden mt-2.5">
                <div
                  className="h-full bg-gradient-to-r from-[#7A1A22] to-[#D9A94E] rounded-full"
                  style={{ width: `${Math.min(100, Math.max(5, summary.currentDasha.progressPct || 35))}%` }}
                />
              </div>
            </div>
          )}

          {/* Birth Panchang Details */}
          <div className="app-card p-4 divide-y divide-[#F3ECE0] text-xs">
            {[
              [tr('Tithi', 'திதி'), lang === 'ta' ? summary.tithiNameTa : summary.tithiNameEn],
              [tr('Ayanamsha (Lahiri)', 'அயனாம்சம்'), summary.ayanamshaDMS],
              [tr('Retrograde Planets', 'வக்ர கிரகங்கள்'), summary.vakraCount > 0 ? summary.vakraNamesTa : tr('None', 'எதுவுமில்லை')],
            ].map(([k, v]) => (
              <div key={k} className="py-2.5 flex items-center justify-between gap-2">
                <span className="font-semibold text-stone-500">{k}</span>
                <span className="font-extrabold text-stone-900 text-right">{v || '—'}</span>
              </div>
            ))}
          </div>

          {/* Quick Action Buttons */}
          <div className="grid grid-cols-3 gap-2">
            <button
              type="button"
              onClick={() => window.print()}
              className="app-card py-3 px-2 flex flex-col items-center gap-1 text-[11px] font-bold text-[#7A1A22] tap-scale"
            >
              <Printer className="w-4 h-4" />
              {tr('PDF Print', 'PDF அச்சு')}
            </button>
            <button
              type="button"
              onClick={handleShare}
              className="app-card py-3 px-2 flex flex-col items-center gap-1 text-[11px] font-bold text-emerald-700 tap-scale"
            >
              <Share2 className="w-4 h-4" />
              {tr('WhatsApp', 'பகிர்')}
            </button>
            <button
              type="button"
              onClick={handleSaveProfile}
              disabled={!user || saving}
              className="app-card py-3 px-2 flex flex-col items-center gap-1 text-[11px] font-bold text-amber-700 tap-scale disabled:opacity-50"
            >
              <BookmarkPlus className="w-4 h-4" />
              {saveMsg || (saving ? '...' : tr('Save', 'சேமி'))}
            </button>
          </div>
        </div>
      )}

      {/* TAB 2: CHARTS (D1-D60) */}
      {activeTab === 'charts' && horoscope && (
        <div className="space-y-3.5">
          <div className="flex gap-1.5 overflow-x-auto no-scrollbar pb-1">
            {chartKeys.map((key) => (
              <button
                key={key}
                type="button"
                onClick={() => setSelectedChartKey(key)}
                className={`shrink-0 px-3 py-1.5 rounded-full text-xs font-extrabold border tap-scale ${
                  selectedChartKey === key
                    ? 'bg-[#7A1A22] text-[#F6E2B3] border-[#7A1A22]'
                    : 'bg-white text-stone-600 border-[#E7DAC3]'
                }`}
              >
                {key === 'D1' ? tr('D1 Rasi', 'D1 ராசி') : key === 'D9' ? tr('D9 Navamsa', 'D9 நவாம்சம்') : key}
              </button>
            ))}
          </div>

          <VedicChartGrid
            title={selectedChartKey === 'D1' ? tr('Rasi (D1)', 'ராசி (D1)') : selectedChartKey === 'D9' ? tr('Navamsa (D9)', 'நவாம்சம் (D9)') : selectedChartKey}
            subtitle={tr('Thirukanitha South Indian', 'திருக்கணிதம் தென்னிந்திய கட்டம்')}
            chartData={charts[selectedChartKey] || charts.D1}
            lagnaRasi={selectedChartKey === 'D1' ? summary.lagnaRasi : -1}
            lang={lang}
          />
        </div>
      )}

      {/* TAB 3: PLANETS */}
      {activeTab === 'planets' && (
        <div className="space-y-2">
          {planets.map((p, idx) => (
            <div key={p.id || idx} className="app-card p-3 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-9 h-9 rounded-xl bg-[#FAF6EE] border border-[#E7DAC3] flex items-center justify-center text-xs font-extrabold text-[#7A1A22] shrink-0">
                  {(p.info?.en || p.name || '?').slice(0, 3)}
                </div>
                <div className="min-w-0">
                  <div className="text-xs font-extrabold text-stone-900 flex items-center gap-1.5">
                    <span>{lang === 'ta' ? (p.info?.ta || p.info?.en) : (p.info?.en || p.name)}</span>
                    {p.isRetrograde && (
                      <span className="px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 text-[9px] font-extrabold">
                        R
                      </span>
                    )}
                  </div>
                  <div className="text-[10px] text-stone-500 truncate">
                    {lang === 'ta' ? (p.nakshatraTa || p.nakshatraEn) : p.nakshatraEn} {p.pada ? `• P${p.pada}` : ''}
                  </div>
                </div>
              </div>
              <div className="text-right shrink-0">
                <div className="text-xs font-extrabold text-[#7A1A22]">
                  {lang === 'ta' ? (p.rasiTa || p.rasiEn) : p.rasiEn}
                </div>
                <div className="text-[10px] font-mono text-stone-500">{p.degInSign || p.dms}</div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* TAB 4: VIMSHOTTARI DASHA */}
      {activeTab === 'dasha' && (
        <div className="space-y-2.5">
          {dashaTable.map((md, idx) => {
            const isOpen = expandedDasha === idx;
            return (
              <div key={idx} className="app-card overflow-hidden">
                <button
                  type="button"
                  onClick={() => setExpandedDasha(isOpen ? -1 : idx)}
                  className="w-full p-3.5 flex items-center justify-between text-left tap-scale"
                >
                  <div>
                    <div className="text-xs font-extrabold text-stone-900">
                      {lang === 'ta'
                        ? `${md.lord?.nameTa || md.lord?.nameEn} மகாதிசை`
                        : `${md.lord?.nameEn || 'Dasha'} Mahadasha`}
                    </div>
                    <div className="text-[10px] text-stone-500 mt-0.5">
                      {md.startDate} → {md.endDate}
                    </div>
                  </div>
                  {isOpen ? <ChevronUp className="w-4 h-4 text-[#7A1A22]" /> : <ChevronDown className="w-4 h-4 text-stone-400" />}
                </button>
                {isOpen && Array.isArray(md.bhuktis) && (
                  <div className="px-3.5 pb-3 pt-1 border-t border-[#F3ECE0] space-y-1.5 bg-[#FAF6EE]/60">
                    {md.bhuktis.map((bh, bIdx) => (
                      <div key={bIdx} className="flex items-center justify-between text-[11px] py-1">
                        <span className="font-bold text-stone-700">
                          {lang === 'ta' ? (bh.bhuktiLord?.nameTa || bh.bhuktiLord?.nameEn) : bh.bhuktiLord?.nameEn}
                        </span>
                        <span className="text-stone-500 font-mono text-[10px]">
                          {bh.startDate} – {bh.endDate}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* TAB 5: ASHTAKAVARGA & SHADBALA STRENGTHS */}
      {activeTab === 'strength' && (
        <div className="space-y-3.5">
          <div className="app-card p-4">
            <div className="flex items-center gap-2 mb-3">
              <Layers className="w-4 h-4 text-[#7A1A22]" />
              <h4 className="text-xs font-extrabold text-stone-900">
                {tr('Sarvashtakavarga Bindus (12 Signs)', 'சர்வாஷ்டகவர்க்க பரல்கள் (12 ராசிகள்)')}
              </h4>
            </div>
            <div className="grid grid-cols-4 gap-2">
              {(Array.isArray(savTotals) && savTotals.length === 12 ? savTotals : Array(12).fill(28)).map((pts, i) => {
                const strong = pts >= 28;
                return (
                  <div
                    key={i}
                    className={`p-2 rounded-xl border text-center ${
                      strong ? 'bg-emerald-50 border-emerald-200' : 'bg-amber-50/70 border-amber-200'
                    }`}
                  >
                    <div className="text-[9px] font-bold text-stone-500">R{i + 1}</div>
                    <div className={`text-sm font-extrabold ${strong ? 'text-emerald-700' : 'text-amber-800'}`}>
                      {pts}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
