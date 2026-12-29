import React, { useMemo, useState, useEffect } from 'react';
import {
  Sparkles, Calendar, Star, Briefcase, Wallet, Heart, Activity,
  Share2, Copy, Check, AlertTriangle, Compass, Clock, Palette, Hash, Sun, Printer,
  MessageCircle, X
} from 'lucide-react';
import { useLang } from '../i18n';
import { useClientBirth } from '../context/ClientBirthContext';
import DailyRasiPalanPrintModal from './DailyRasiPalanPrintModal';
import DailyRasiPalanBroadcastPanel from './DailyRasiPalanBroadcastPanel';
import {
  calculateDailyRasiPalan,
  buildRasiPalanWhatsAppText,
  buildNakshatraPalanWhatsAppText,
  formatIstDateTime,
  formatChandrashtamamTransition,
  RASI_NAMES_6,
  RASI_LORDS_6,
  RASI_DIRS_6,
  RASI_PALAN_UI,
  RASI_NAKSHATRAS_MAP,
  RASI_NAKSHATRAS_TA_MAP,
  CHANDRASHTAMAM_UI,
  NAKSHATRA_PALAN_UI,
  BROADCAST_PRINT_UI
} from '../utils/dailyRasiPalanEngine';

const LOCALE_BY_LANG = {
  en: 'en-IN',
  ta: 'ta-IN',
  hi: 'hi-IN',
  kn: 'kn-IN',
  te: 'te-IN',
  bn: 'bn-IN',
};

function formatLocalizedDate(isoDate, lang = 'en') {
  try {
    const [Y, M, D] = String(isoDate).split('-').map(Number);
    const dt = new Date(Date.UTC(Y, (M || 1) - 1, D || 1, 12, 0, 0));
    return dt.toLocaleDateString(LOCALE_BY_LANG[lang] || 'en-IN', {
      weekday: 'long',
      day: '2-digit',
      month: 'long',
      year: 'numeric',
      timeZone: 'UTC',
    });
  } catch {
    return isoDate;
  }
}

function getOffsetIsoDate(daysOffset = 0) {
  const now = new Date();
  const ist = new Date(now.getTime() + 5.5 * 60 * 60 * 1000 + daysOffset * 86400000);
  return ist.toISOString().slice(0, 10);
}

export default function DailyRasiPalanView() {
  const { lang } = useLang();
  const isTa = lang === 'ta';
  const ui = RASI_PALAN_UI[lang] || RASI_PALAN_UI.en;
  const chUi = CHANDRASHTAMAM_UI[lang] || CHANDRASHTAMAM_UI.en;
  const nkUi = NAKSHATRA_PALAN_UI[lang] || NAKSHATRA_PALAN_UI.en;
  const bpUi = BROADCAST_PRINT_UI[lang] || BROADCAST_PRINT_UI.en;
  const { calculatedHoroscope } = useClientBirth();

  const [viewMode, setViewMode] = useState('rasi'); // 'rasi' | 'nakshatra'
  const [selectedDate, setSelectedDate] = useState(() => getOffsetIsoDate(0));
  const [selectedRasiIdx, setSelectedRasiIdx] = useState(0);
  const [selectedNakIdx, setSelectedNakIdx] = useState(0);
  const [copied, setCopied] = useState(false);
  const [printModalOpen, setPrintModalOpen] = useState(false);
  const [printTemplate, setPrintTemplate] = useState('all12');
  const [waBroadcastOpen, setWaBroadcastOpen] = useState(false);
  const [liveMinuteTick, setLiveMinuteTick] = useState(() => Math.floor(Date.now() / 60000));

  // Auto-refresh every 60s when viewing today so Moon Rasi, Nakshatra & Chandrashtamam switch live at exact transit time
  useEffect(() => {
    const timer = setInterval(() => {
      setLiveMinuteTick(Math.floor(Date.now() / 60000));
    }, 60000);
    return () => clearInterval(timer);
  }, []);

  // Auto-select logged-in user's / active client's Janma Rasi & Nakshatra if available
  const moonPlanetRow = Array.isArray(calculatedHoroscope?.planets)
    ? calculatedHoroscope.planets.find((p) => p.id === 'moon')
    : undefined;
  const userMoonRasiIdx =
    typeof calculatedHoroscope?.summary?.moonRasi === 'number'
      ? calculatedHoroscope.summary.moonRasi
      : moonPlanetRow?.rasi;
  const userMoonNakIdx =
    typeof calculatedHoroscope?.summary?.nakshatra === 'number'
      ? calculatedHoroscope.summary.nakshatra
      : moonPlanetRow?.nakshatra;

  useEffect(() => {
    if (typeof userMoonRasiIdx === 'number' && userMoonRasiIdx >= 0 && userMoonRasiIdx < 12) {
      setSelectedRasiIdx(userMoonRasiIdx);
    }
  }, [userMoonRasiIdx]);

  useEffect(() => {
    if (typeof userMoonNakIdx === 'number' && userMoonNakIdx >= 0 && userMoonNakIdx < 27) {
      setSelectedNakIdx(userMoonNakIdx);
    }
  }, [userMoonNakIdx]);

  const dayData = useMemo(() => {
    return calculateDailyRasiPalan(selectedDate);
  }, [selectedDate, liveMinuteTick]);

  const activeRasi = dayData?.rasis?.[selectedRasiIdx] || dayData?.rasis?.[0];
  const activeNak = dayData?.nakshatras?.[selectedNakIdx] || dayData?.nakshatras?.[0];

  // Auto-sync selected Rasi to the new day's Chandrashtamam Rasi when switching Yesterday/Today/Tomorrow (#47)
  const prevChIdxRef = React.useRef(null);
  useEffect(() => {
    const newChIdx = dayData?.chandrashtamaRasiIdx;
    if (typeof newChIdx !== 'number') return;
    if (prevChIdxRef.current === null || selectedRasiIdx === prevChIdxRef.current) {
      setSelectedRasiIdx(newChIdx);
    }
    prevChIdxRef.current = newChIdx;
  }, [dayData?.chandrashtamaRasiIdx, selectedDate]);
  const localizedDate = useMemo(() => formatLocalizedDate(selectedDate, lang), [selectedDate, lang]);

  const getRasiLabel = (idx) => RASI_NAMES_6[idx]?.[lang] || RASI_NAMES_6[idx]?.en || '';
  const getLordLabel = (lordEn) => RASI_LORDS_6[lordEn]?.[lang] || lordEn || '';
  const getDirLabel = (dirEn) => RASI_DIRS_6[dirEn]?.[lang] || dirEn || '';

  const rasiTimingStr = dayData?.chandrashtamamTiming
    ? `${formatIstDateTime(dayData.chandrashtamamTiming.rasiStartMs, lang)} → ${formatIstDateTime(dayData.chandrashtamamTiming.rasiEndMs, lang)} ${nkUi.istLabel}`
    : '';
  const peakStarTimingStr = dayData?.chandrashtamamTiming
    ? `${formatIstDateTime(dayData.chandrashtamamTiming.peakStarStartMs, lang)} → ${formatIstDateTime(dayData.chandrashtamamTiming.peakStarEndMs, lang)} ${nkUi.istLabel}`
    : '';
  const chTransition = dayData?.chandrashtamamTiming?.transition;
  const chTransitionText = useMemo(
    () => formatChandrashtamamTransition(dayData, lang),
    [dayData, lang]
  );

  const handleCopy = async () => {
    const txt =
      viewMode === 'nakshatra'
        ? buildNakshatraPalanWhatsAppText(dayData, activeNak, lang)
        : buildRasiPalanWhatsAppText(dayData, activeRasi, lang);
    try {
      await navigator.clipboard.writeText(txt);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {}
  };

  const handleWhatsAppShare = () => {
    const txt =
      viewMode === 'nakshatra'
        ? buildNakshatraPalanWhatsAppText(dayData, activeNak, lang)
        : buildRasiPalanWhatsAppText(dayData, activeRasi, lang);
    window.open(`https://wa.me/?text=${encodeURIComponent(txt)}`, '_blank', 'noopener,noreferrer');
  };

  const todayStr = getOffsetIsoDate(0);
  const yesterdayStr = getOffsetIsoDate(-1);
  const tomorrowStr = getOffsetIsoDate(1);

  return (
    <div key={lang} className="space-y-5">
      {/* Top Hero Banner */}
      <div className="rounded-2xl bg-gradient-to-r from-[#4A0E17] via-[#6B1522] to-[#3B0B13] border border-amber-400/40 p-5 text-amber-50 shadow-md relative overflow-hidden">
        <div className="pointer-events-none absolute -right-12 -top-12 w-48 h-48 rounded-full bg-amber-400/15 blur-2xl" />
        <div className="relative z-10 flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4">
          <div>
            <div className="inline-flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-widest px-2.5 py-0.5 rounded-full bg-amber-400/20 text-amber-200 border border-amber-300/40 mb-1.5">
              <Sparkles className="w-3 h-3" />
              {ui.eyebrow}
            </div>
            <h1 className="text-xl sm:text-2xl font-black tracking-tight text-white">
              {ui.title}
            </h1>
            <div className="mt-1.5 flex flex-wrap items-center gap-2 text-xs text-amber-100/90">
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-white/10 border border-amber-300/25 font-semibold">
                🌙 {ui.todaysMoon}:{' '}
                <strong className="text-amber-300">
                  {getRasiLabel(dayData.moonRasiIdx)} ({isTa ? dayData.moonNakTa : dayData.moonNakEn})
                </strong>
              </span>
              <button
                type="button"
                onClick={() => setSelectedRasiIdx(dayData.chandrashtamamRasiIdx)}
                className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-rose-500/25 hover:bg-rose-500/40 border border-rose-300/40 text-rose-100 font-bold cursor-pointer transition-colors"
              >
                <AlertTriangle className="w-3 h-3 text-rose-300" />
                {ui.chandrashtamam}: {getRasiLabel(dayData.chandrashtamamRasiIdx)}
              </button>
            </div>
          </div>

          {/* Date Controls + All-12 Broadcast & A4 Print */}
          <div className="flex flex-col items-start lg:items-end gap-2">
            <div className="flex flex-wrap items-center gap-1.5 bg-black/25 p-1.5 rounded-xl border border-amber-300/25">
              {[
                { val: yesterdayStr, label: ui.yesterday },
                { val: todayStr, label: ui.today },
                { val: tomorrowStr, label: ui.tomorrow },
              ].map((btn) => (
                <button
                  key={btn.val}
                  type="button"
                  onClick={() => setSelectedDate(btn.val)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer transition-all ${
                    selectedDate === btn.val
                      ? 'bg-amber-400 text-slate-950 shadow-xs'
                      : 'text-amber-100 hover:bg-white/10'
                  }`}
                >
                  {btn.label}
                </button>
              ))}
              <div className="relative flex items-center">
                <Calendar className="w-3.5 h-3.5 text-amber-300 absolute left-2.5 pointer-events-none" />
                <input
                  type="date"
                  value={selectedDate}
                  onChange={(e) => e.target.value && setSelectedDate(e.target.value)}
                  className="pl-8 pr-2.5 py-1.5 rounded-lg bg-white/10 text-white text-xs font-bold border border-amber-300/30 focus:outline-none focus:border-amber-400 cursor-pointer"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setWaBroadcastOpen(true)}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white text-xs font-black shadow-xs cursor-pointer transition-colors"
              >
                <MessageCircle className="w-3.5 h-3.5" />
                {bpUi.btnWaAll12}
              </button>
              <button
                type="button"
                onClick={() => {
                  setPrintTemplate('all12');
                  setPrintModalOpen(true);
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-black shadow-xs cursor-pointer transition-colors"
              >
                <Printer className="w-3.5 h-3.5" />
                {bpUi.btnPrintAll12}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Dedicated Today's Chandrashtamam Spotlight Panel */}
      {(() => {
        const chIdx = dayData.chandrashtamamRasiIdx;
        const chRasi = dayData.rasis[chIdx];
        const chStars = isTa ? (RASI_NAKSHATRAS_TA_MAP[chIdx] || []) : (RASI_NAKSHATRAS_MAP[chIdx] || []);
        return (
          <div className="rounded-2xl bg-gradient-to-r from-rose-50 via-amber-50/50 to-rose-50/70 dark:from-rose-950/40 dark:via-[#241616] dark:to-rose-950/30 border border-rose-300/70 dark:border-rose-800/60 p-4 shadow-xs">
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-3">
              <div className="flex items-start gap-3">
                <div className="w-11 h-11 rounded-xl bg-rose-600 text-white flex items-center justify-center shrink-0 shadow-xs">
                  <AlertTriangle className="w-5 h-5" />
                </div>
                <div className="space-y-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-xs font-black uppercase tracking-wider text-rose-800 dark:text-rose-300">
                      {chUi.title}
                    </span>
                    <span className="text-xs font-black px-2.5 py-0.5 rounded-full bg-rose-600 text-white">
                      {chRasi?.symbol} {getRasiLabel(chIdx)}
                    </span>
                  </div>
                  <div className="text-xs text-slate-700 dark:text-stone-300 font-semibold">
                    <span className="text-rose-700 dark:text-rose-300 font-bold">{chUi.affectedStars}:</span>{' '}
                    {chStars.join(' • ')}{' '}
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedNakIdx(dayData.peakChandrashtamaNakIdx);
                        setViewMode('nakshatra');
                      }}
                      className="ml-1 inline-block px-2 py-0.5 rounded-md bg-rose-100 hover:bg-rose-200 dark:bg-rose-900/50 dark:hover:bg-rose-900/80 text-rose-800 dark:text-rose-200 text-[11px] font-black cursor-pointer transition-colors"
                    >
                      ★ {isTa ? dayData.peakChandrashtamaNakTa : dayData.peakChandrashtamaNakEn}
                    </button>
                  </div>
                  {(rasiTimingStr || peakStarTimingStr) && (
                    <div className="flex flex-wrap items-center gap-2 pt-0.5 text-[11px]">
                      {rasiTimingStr && (
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-rose-100/90 dark:bg-rose-950/70 border border-rose-300/70 dark:border-rose-800 text-rose-900 dark:text-rose-200 font-bold">
                          <Clock className="w-3.5 h-3.5 text-rose-600 dark:text-rose-400 shrink-0" />
                          <span>{chUi.rasiTimingLabel}:</span>
                          <strong className="font-black">{rasiTimingStr}</strong>
                        </span>
                      )}
                      {peakStarTimingStr && (
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-amber-100/90 dark:bg-amber-950/60 border border-amber-300/80 dark:border-amber-800 text-amber-950 dark:text-amber-200 font-bold">
                          <Clock className="w-3.5 h-3.5 text-amber-700 dark:text-amber-400 shrink-0" />
                          <span>{chUi.peakTimingLabel} ({isTa ? dayData.peakChandrashtamaNakTa : dayData.peakChandrashtamaNakEn}):</span>
                          <strong className="font-black">{peakStarTimingStr}</strong>
                        </span>
                      )}
                    </div>
                  )}
                  {chTransitionText && (
                    <div className={`mt-1 px-3 py-1.5 rounded-lg border text-xs font-bold flex flex-wrap items-center justify-between gap-2 ${
                      chTransition?.isToday
                        ? 'bg-amber-100/90 dark:bg-amber-950/70 border-amber-400 dark:border-amber-700 text-amber-950 dark:text-amber-100'
                        : 'bg-white/75 dark:bg-stone-900/60 border-rose-200/80 dark:border-rose-900/50 text-slate-700 dark:text-stone-300'
                    }`}>
                      <span>🔄 {chTransitionText}</span>
                      {typeof chTransition?.toRasiIdx === 'number' && (
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedRasiIdx(chTransition.toRasiIdx);
                            setViewMode('rasi');
                          }}
                          className="shrink-0 text-[11px] font-black px-2 py-0.5 rounded-md bg-amber-600 hover:bg-amber-700 text-white cursor-pointer transition-colors"
                        >
                          {getRasiLabel(chTransition.toRasiIdx)} →
                        </button>
                      )}
                    </div>
                  )}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1 text-[11px]">
                    <div className="px-2.5 py-1.5 rounded-lg bg-white/80 dark:bg-stone-900/60 border border-rose-200 dark:border-rose-900/50">
                      <strong className="text-rose-700 dark:text-rose-300">⚠️ {chUi.avoidLabel}:</strong>{' '}
                      <span className="text-slate-700 dark:text-stone-300">{chUi.avoidText}</span>
                    </div>
                    <div className="px-2.5 py-1.5 rounded-lg bg-white/80 dark:bg-stone-900/60 border border-emerald-200 dark:border-emerald-900/50">
                      <strong className="text-emerald-700 dark:text-emerald-300">🙏 {chUi.safeLabel}:</strong>{' '}
                      <span className="text-slate-700 dark:text-stone-300">{chUi.safeText}</span>
                    </div>
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  setSelectedRasiIdx(chIdx);
                  setViewMode('rasi');
                  setTimeout(() => {
                    const el = document.getElementById('daily-rasi-palan-print-area');
                    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
                  }, 80);
                }}
                className="shrink-0 px-3.5 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-black shadow-xs cursor-pointer transition-colors"
              >
                {chUi.viewBtn} →
              </button>
            </div>
          </div>
        );
      })()}

      {/* View Mode Switcher: 12 Rasi Palan vs 27 Nakshatra Palan */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex p-1 rounded-xl bg-amber-100/70 dark:bg-stone-900 border border-amber-300/60 dark:border-stone-700">
          <button
            type="button"
            onClick={() => setViewMode('rasi')}
            className={`px-4 py-2 rounded-lg text-xs font-black transition-all cursor-pointer flex items-center gap-1.5 ${
              viewMode === 'rasi'
                ? 'bg-[#6B1522] text-amber-100 shadow-xs'
                : 'text-slate-700 dark:text-stone-300 hover:bg-white/60 dark:hover:bg-stone-800'
            }`}
          >
            🌙 {nkUi.modeRasi}
          </button>
          <button
            type="button"
            onClick={() => setViewMode('nakshatra')}
            className={`px-4 py-2 rounded-lg text-xs font-black transition-all cursor-pointer flex items-center gap-1.5 ${
              viewMode === 'nakshatra'
                ? 'bg-[#6B1522] text-amber-100 shadow-xs'
                : 'text-slate-700 dark:text-stone-300 hover:bg-white/60 dark:hover:bg-stone-800'
            }`}
          >
            ⭐ {nkUi.modeNakshatra}
          </button>
        </div>
        <div className="text-xs font-bold text-slate-500 dark:text-stone-400">
          {localizedDate}
        </div>
      </div>

      {/* 12 Rasi Visual Selector Grid (Rasi Mode) */}
      {viewMode === 'rasi' && (
      <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 gap-2.5">
        {dayData.rasis.map((r) => {
          const isSelected = r.index === selectedRasiIdx;
          const isUserRasi = typeof userMoonRasiIdx === 'number' && userMoonRasiIdx === r.index;
          return (
            <button
              key={r.key}
              type="button"
              onClick={() => {
                setSelectedRasiIdx(r.index);
                setTimeout(() => {
                  const el = document.getElementById('daily-rasi-palan-print-area');
                  if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
                }, 60);
              }}
              className={`relative p-2.5 rounded-2xl border text-left transition-all cursor-pointer flex flex-col items-center text-center group ${
                isSelected
                  ? 'bg-gradient-to-b from-amber-50 to-amber-100/80 dark:from-amber-950/50 dark:to-[#241913] border-amber-500 shadow-md ring-2 ring-amber-400/40 scale-[1.02]'
                  : 'bg-white dark:bg-[#1E1815] border-slate-200 dark:border-stone-700 hover:border-amber-400 hover:shadow-xs'
              }`}
            >
              {r.isChandrashtamam && (
                <span
                  title={ui.chandrashtamam}
                  className="absolute top-1.5 right-1.5 px-1.5 py-0.5 rounded-full bg-rose-600 text-white text-[8px] font-black uppercase"
                >
                  ⚠️ 8H
                </span>
              )}
              {isUserRasi && !r.isChandrashtamam && (
                <span className="absolute top-1.5 right-1.5 px-1.5 py-0.5 rounded-full bg-emerald-600 text-white text-[8px] font-black uppercase">
                  {ui.you}
                </span>
              )}

              <div className="w-12 h-12 rounded-xl overflow-hidden bg-amber-50 dark:bg-stone-900 border border-amber-200/70 dark:border-stone-700 flex items-center justify-center mb-1.5 shadow-2xs">
                <img
                  src={r.image}
                  alt={getRasiLabel(r.index)}
                  className="w-full h-full object-cover"
                  onError={(e) => {
                    e.currentTarget.style.display = 'none';
                  }}
                />
              </div>

              <div className="text-xs font-black text-slate-900 dark:text-stone-100 leading-tight">
                {getRasiLabel(r.index)}
              </div>
              <div className="text-[10px] text-slate-500 dark:text-stone-400 leading-tight mt-0.5">
                {getLordLabel(r.lordEn)}
              </div>
              <div className={`mt-1 inline-flex items-center gap-0.5 text-[10px] font-extrabold px-1.5 py-0.5 rounded-full ${
                r.isChandrashtamam
                  ? 'bg-rose-100 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300'
                  : r.rating >= 4.4
                  ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
                  : 'bg-amber-100 text-amber-800 dark:bg-amber-950/50 dark:text-amber-300'
              }`}>
                <Star className="w-2.5 h-2.5 fill-current" />
                {r.rating}
              </div>
            </button>
          );
        })}
      </div>
      )}

      {/* Detailed Selected Rasi Prediction Card */}
      {viewMode === 'rasi' && activeRasi && (
        <div
          id="daily-rasi-palan-print-area"
          className="bg-white dark:bg-[#1E1815] rounded-2xl border border-amber-900/15 dark:border-stone-700 shadow-sm overflow-hidden"
        >
          {/* Card Header */}
          <div className={`p-5 border-b border-amber-900/10 dark:border-stone-800 flex flex-col md:flex-row justify-between items-start md:items-center gap-4 ${
            activeRasi.isChandrashtamam
              ? 'bg-gradient-to-r from-rose-50 via-amber-50/40 to-white dark:from-rose-950/40 dark:via-[#221614] dark:to-[#1E1815]'
              : 'bg-gradient-to-r from-amber-50 via-orange-50/40 to-white dark:from-[#2A1C16] dark:via-[#231915] dark:to-[#1E1815]'
          }`}>
            <div className="flex items-center gap-4">
              <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl overflow-hidden border-2 border-amber-400 shadow-sm shrink-0 bg-amber-50">
                <img src={activeRasi.image} alt={getRasiLabel(activeRasi.index)} className="w-full h-full object-cover" />
              </div>
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <span className={`text-[10px] font-black uppercase tracking-wider px-2.5 py-0.5 rounded-full border ${
                    activeRasi.isChandrashtamam
                      ? 'bg-rose-100 text-rose-800 border-rose-300 dark:bg-rose-950/60 dark:text-rose-200 dark:border-rose-700'
                      : activeRasi.tone === 'great'
                      ? 'bg-emerald-100 text-emerald-800 border-emerald-300 dark:bg-emerald-950/60 dark:text-emerald-200 dark:border-emerald-700'
                      : 'bg-amber-100 text-amber-900 border-amber-300 dark:bg-amber-950/60 dark:text-amber-200 dark:border-amber-700'
                  }`}>
                    {isTa ? activeRasi.tagTa : activeRasi.tagEn}
                  </span>
                  <span className="text-[11px] font-bold text-slate-500 dark:text-stone-400">
                    {localizedDate}
                  </span>
                </div>
                <h2 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-stone-50 mt-1">
                  {activeRasi.symbol} {getRasiLabel(activeRasi.index)}
                </h2>
                <div className="flex flex-wrap items-center gap-2 mt-1 text-xs text-slate-600 dark:text-stone-400 font-semibold">
                  <span>{ui.lord}: <strong className="text-amber-800 dark:text-amber-300">{getLordLabel(activeRasi.lordEn)}</strong></span>
                  <span>•</span>
                  <span>{ui.moon}: {ui.housePrefix} {activeRasi.moonHouse}</span>
                  <span>•</span>
                  <span>{ui.jupiter}: {ui.housePrefix} {activeRasi.jupHouse}</span>
                  <span>•</span>
                  <span>{ui.saturn}: {ui.housePrefix} {activeRasi.satHouse}</span>
                </div>
              </div>
            </div>

            {/* Rating + Actions */}
            <div className="flex flex-wrap items-center gap-2">
              <div className="px-3.5 py-2 rounded-xl bg-white dark:bg-stone-900 border border-amber-300/70 dark:border-stone-700 text-center shadow-2xs">
                <div className="flex items-center gap-1 text-amber-500 font-black text-base justify-center">
                  <Star className="w-4 h-4 fill-amber-400 text-amber-500" />
                  <span>{activeRasi.rating} / 5</span>
                </div>
                <div className="text-[10px] font-bold text-slate-500 uppercase">{ui.dailyScore}</div>
              </div>

              <button
                type="button"
                onClick={handleWhatsAppShare}
                className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black shadow-xs cursor-pointer transition-colors"
              >
                <Share2 className="w-3.5 h-3.5" />
                {ui.shareWa}
              </button>

              <button
                type="button"
                onClick={handleCopy}
                className="inline-flex items-center gap-1.5 px-3 py-2.5 rounded-xl bg-slate-100 dark:bg-stone-800 hover:bg-slate-200 dark:hover:bg-stone-700 text-slate-800 dark:text-stone-100 text-xs font-bold border border-slate-200 dark:border-stone-700 cursor-pointer"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                {copied ? ui.copied : ui.copy}
              </button>

              <button
                type="button"
                onClick={() => {
                  setPrintTemplate('single');
                  setPrintModalOpen(true);
                }}
                className="inline-flex items-center gap-1.5 px-3 py-2.5 rounded-xl bg-amber-50 dark:bg-amber-950/40 hover:bg-amber-100 text-amber-900 dark:text-amber-200 text-xs font-bold border border-amber-300 dark:border-amber-700/60 cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" />
                {ui.print}
              </button>
            </div>
          </div>

          {/* Overview & Transit Highlights */}
          <div className="p-5 space-y-5">
            {(activeRasi.isChandrashtamam || (chTransition?.isToday && activeRasi.index === chTransition.toRasiIdx)) && (rasiTimingStr || chTransitionText) && (
              <div className="p-3.5 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-300 dark:border-rose-800 space-y-1.5 text-xs">
                {activeRasi.isChandrashtamam && rasiTimingStr && (
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2 text-rose-900 dark:text-rose-200 font-bold">
                      <Clock className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0" />
                      <span>{chUi.rasiTimingLabel}:</span>
                      <strong className="font-black">{rasiTimingStr}</strong>
                    </div>
                    {peakStarTimingStr && (
                      <div className="text-[11px] font-bold text-amber-900 dark:text-amber-200">
                        ★ {chUi.peakTimingLabel} ({isTa ? dayData.peakChandrashtamaNakTa : dayData.peakChandrashtamaNakEn}):{' '}
                        <strong>{peakStarTimingStr}</strong>
                      </div>
                    )}
                  </div>
                )}
                {chTransitionText && (
                  <div className="text-xs font-extrabold text-amber-950 dark:text-amber-200">
                    🔄 {chTransitionText}
                  </div>
                )}
              </div>
            )}

            <div className="p-4 rounded-2xl bg-amber-50/70 dark:bg-stone-900/70 border border-amber-200/70 dark:border-stone-800">
              <div className="text-[11px] font-black uppercase tracking-wider text-amber-900 dark:text-amber-300 mb-1">
                {ui.overviewTitle}
              </div>
              <p className="text-sm text-slate-800 dark:text-stone-200 leading-relaxed font-medium">
                {isTa ? activeRasi.overviewTa : activeRasi.overviewEn}
              </p>

              {(isTa ? activeRasi.transitNotesTa : activeRasi.transitNotesEn).length > 0 && (
                <div className="mt-2.5 pt-2.5 border-t border-amber-200/60 dark:border-stone-800 flex flex-wrap gap-2">
                  {(isTa ? activeRasi.transitNotesTa : activeRasi.transitNotesEn).map((note, idx) => (
                    <span
                      key={idx}
                      className="text-[11px] font-bold px-2.5 py-1 rounded-lg bg-white dark:bg-stone-800 border border-amber-200 dark:border-stone-700 text-amber-900 dark:text-amber-200"
                    >
                      🪐 {note}
                    </span>
                  ))}
                </div>
              )}
            </div>

            {/* 4 Life-Area Prediction Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              {[
                {
                  title: ui.career,
                  text: isTa ? activeRasi.careerTa : activeRasi.careerEn,
                  score: activeRasi.scores.career,
                  icon: Briefcase,
                  color: 'text-indigo-600 dark:text-indigo-400',
                  bar: 'bg-indigo-500'
                },
                {
                  title: ui.finance,
                  text: isTa ? activeRasi.financeTa : activeRasi.financeEn,
                  score: activeRasi.scores.finance,
                  icon: Wallet,
                  color: 'text-emerald-600 dark:text-emerald-400',
                  bar: 'bg-emerald-500'
                },
                {
                  title: ui.family,
                  text: isTa ? activeRasi.familyTa : activeRasi.familyEn,
                  score: activeRasi.scores.family,
                  icon: Heart,
                  color: 'text-rose-600 dark:text-rose-400',
                  bar: 'bg-rose-500'
                },
                {
                  title: ui.health,
                  text: isTa ? activeRasi.healthTa : activeRasi.healthEn,
                  score: activeRasi.scores.health,
                  icon: Activity,
                  color: 'text-amber-600 dark:text-amber-400',
                  bar: 'bg-amber-500'
                },
              ].map((area) => {
                const Icon = area.icon;
                return (
                  <div
                    key={area.title}
                    className="p-4 rounded-2xl bg-slate-50/70 dark:bg-stone-900/60 border border-slate-200/80 dark:border-stone-800 space-y-2"
                  >
                    <div className="flex items-center justify-between">
                      <h3 className="text-xs font-black text-slate-900 dark:text-stone-100 flex items-center gap-1.5">
                        <Icon className={`w-4 h-4 ${area.color}`} />
                        {area.title}
                      </h3>
                      <span className="text-xs font-black text-slate-700 dark:text-stone-300">{area.score}%</span>
                    </div>
                    <div className="h-1.5 rounded-full bg-slate-200 dark:bg-stone-800 overflow-hidden">
                      <div style={{ width: `${area.score}%` }} className={`h-full rounded-full ${area.bar}`} />
                    </div>
                    <p className="text-xs text-slate-700 dark:text-stone-300 leading-relaxed">{area.text}</p>
                  </div>
                );
              })}
            </div>

            {/* Lucky Guidance & Daily Parigaram Bar */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="p-3 rounded-xl bg-amber-50/60 dark:bg-stone-900/70 border border-amber-200/60 dark:border-stone-800">
                <div className="text-[10px] font-bold uppercase text-slate-500 flex items-center gap-1">
                  <Palette className="w-3 h-3 text-amber-600" /> {ui.luckyColor}
                </div>
                <div className="text-xs font-black text-slate-900 dark:text-stone-100 mt-1">
                  {isTa ? activeRasi.luckyColorTa : activeRasi.luckyColorEn}
                </div>
              </div>
              <div className="p-3 rounded-xl bg-amber-50/60 dark:bg-stone-900/70 border border-amber-200/60 dark:border-stone-800">
                <div className="text-[10px] font-bold uppercase text-slate-500 flex items-center gap-1">
                  <Hash className="w-3 h-3 text-indigo-600" /> {ui.luckyNumber}
                </div>
                <div className="text-xs font-black text-slate-900 dark:text-stone-100 mt-1">{activeRasi.luckyNumber}</div>
              </div>
              <div className="p-3 rounded-xl bg-amber-50/60 dark:bg-stone-900/70 border border-amber-200/60 dark:border-stone-800">
                <div className="text-[10px] font-bold uppercase text-slate-500 flex items-center gap-1">
                  <Clock className="w-3 h-3 text-emerald-600" /> {ui.luckyWindow}
                </div>
                <div className="text-xs font-black text-slate-900 dark:text-stone-100 mt-1">{activeRasi.luckyTime}</div>
              </div>
              <div className="p-3 rounded-xl bg-amber-50/60 dark:bg-stone-900/70 border border-amber-200/60 dark:border-stone-800">
                <div className="text-[10px] font-bold uppercase text-slate-500 flex items-center gap-1">
                  <Compass className="w-3 h-3 text-rose-600" /> {ui.luckyDir}
                </div>
                <div className="text-xs font-black text-slate-900 dark:text-stone-100 mt-1">
                  {getDirLabel(activeRasi.luckyDirEn)}
                </div>
              </div>
            </div>

            {/* Nakshatra-wise Daily Palan (3 Stars of this Rasi) */}
            {Array.isArray(activeRasi.nakshatraPalans) && activeRasi.nakshatraPalans.length > 0 && (
              <div className="p-4 rounded-2xl bg-gradient-to-br from-indigo-50/60 via-amber-50/40 to-white dark:from-indigo-950/25 dark:via-stone-900/70 dark:to-stone-900 border border-indigo-200/70 dark:border-stone-700 space-y-3">
                <div>
                  <h3 className="text-xs font-black uppercase tracking-wider text-indigo-900 dark:text-indigo-300 flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                    {nkUi.sectionTitle}
                  </h3>
                  <p className="text-[11px] text-slate-600 dark:text-stone-400 mt-0.5">
                    {nkUi.sectionSubtitle}
                  </p>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  {activeRasi.nakshatraPalans.map((nk) => {
                    const isUserStar = typeof userMoonNakIdx === 'number' && userMoonNakIdx === nk.index;
                    return (
                      <button
                        key={`${activeRasi.index}-${nk.index}-${nk.padaLabel}`}
                        type="button"
                        onClick={() => {
                          setSelectedNakIdx(nk.index);
                          setViewMode('nakshatra');
                        }}
                        className={`text-left p-3.5 rounded-xl border transition-all cursor-pointer flex flex-col justify-between gap-2 ${
                          nk.isPeakChandrashtamam
                            ? 'bg-rose-50/90 dark:bg-rose-950/40 border-rose-300 dark:border-rose-800 hover:border-rose-500'
                            : nk.tone === 'great'
                            ? 'bg-white dark:bg-stone-900/80 border-emerald-200 dark:border-emerald-900/60 hover:border-emerald-400'
                            : 'bg-white dark:bg-stone-900/80 border-amber-200 dark:border-stone-700 hover:border-amber-400'
                        }`}
                      >
                        <div className="space-y-1.5">
                          <div className="flex items-start justify-between gap-1.5">
                            <div className="text-xs font-black text-slate-900 dark:text-stone-100 leading-tight">
                              ⭐ {isTa ? nk.displayTa : nk.displayEn}
                              {isUserStar && (
                                <span className="ml-1.5 px-1.5 py-0.5 rounded-full bg-emerald-600 text-white text-[8px] font-black uppercase align-middle">
                                  {ui.you}
                                </span>
                              )}
                            </div>
                            <span className={`shrink-0 inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full text-[10px] font-black ${
                              nk.isPeakChandrashtamam || nk.tone === 'caution'
                                ? 'bg-rose-100 text-rose-800 dark:bg-rose-900/60 dark:text-rose-200'
                                : nk.tone === 'great'
                                ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/60 dark:text-emerald-200'
                                : 'bg-amber-100 text-amber-800 dark:bg-amber-900/60 dark:text-amber-200'
                            }`}>
                              <Star className="w-2.5 h-2.5 fill-current" />
                              {nk.rating}
                            </span>
                          </div>
                          <div className="flex flex-wrap items-center gap-1">
                            <span className={`text-[10px] font-extrabold px-2 py-0.5 rounded-md ${
                              nk.isPeakChandrashtamam || nk.tone === 'caution'
                                ? 'bg-rose-100/80 text-rose-800 dark:bg-rose-950/60 dark:text-rose-200'
                                : nk.tone === 'great'
                                ? 'bg-emerald-100/80 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-200'
                                : 'bg-amber-100/80 text-amber-900 dark:bg-amber-950/60 dark:text-amber-200'
                            }`}>
                              {isTa ? nk.taraNameTa : nk.taraNameEn}
                            </span>
                            {nk.isPeakChandrashtamam && (
                              <span className="text-[9px] font-black px-1.5 py-0.5 rounded-md bg-rose-600 text-white">
                                ⚠️ 17th
                              </span>
                            )}
                          </div>
                          <p className="text-[11px] text-slate-700 dark:text-stone-300 leading-relaxed">
                            {isTa ? nk.palanTa : nk.palanEn}
                          </p>
                        </div>
                        <div className="text-[10px] font-bold text-slate-500 dark:text-stone-400 pt-1 border-t border-slate-100 dark:border-stone-800">
                          {nkUi.starLord}: <strong className="text-amber-800 dark:text-amber-300">{getLordLabel(nk.lordEn)}</strong>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Daily Remedy (Parigaram) */}
            <div className="p-3.5 rounded-xl bg-gradient-to-r from-[#4A0E17]/5 to-amber-50 dark:from-amber-950/30 dark:to-stone-900 border border-amber-300/60 dark:border-amber-800/50 flex items-start gap-3">
              <div className="w-8 h-8 rounded-lg bg-[#7A1A22] text-amber-200 flex items-center justify-center shrink-0">
                <Sun className="w-4 h-4" />
              </div>
              <div>
                <div className="text-[11px] font-black uppercase tracking-wider text-[#7A1A22] dark:text-amber-300">
                  {ui.remedyTitle}
                </div>
                <p className="text-xs text-slate-800 dark:text-stone-200 font-medium mt-0.5">
                  {isTa ? activeRasi.remedyTa : activeRasi.remedyEn}
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 27 Nakshatra Palan Mode */}
      {viewMode === 'nakshatra' && (
        <div className="space-y-5">
          {/* 27 Nakshatra Selector Grid */}
          <div className="grid grid-cols-3 sm:grid-cols-5 md:grid-cols-9 gap-2">
            {(dayData.nakshatras || []).map((nk) => {
              const isSelected = nk.index === selectedNakIdx;
              const isUserStar = typeof userMoonNakIdx === 'number' && userMoonNakIdx === nk.index;
              return (
                <button
                  key={nk.index}
                  type="button"
                  onClick={() => setSelectedNakIdx(nk.index)}
                  className={`relative p-2.5 rounded-xl border text-center transition-all cursor-pointer flex flex-col items-center justify-between gap-1 ${
                    isSelected
                      ? 'bg-gradient-to-b from-amber-50 to-amber-100/90 dark:from-amber-950/60 dark:to-[#241913] border-amber-500 shadow-sm ring-2 ring-amber-400/40 scale-[1.02]'
                      : nk.isPeakChandrashtamam
                      ? 'bg-rose-50/70 dark:bg-rose-950/30 border-rose-300 dark:border-rose-800 hover:border-rose-500'
                      : 'bg-white dark:bg-[#1E1815] border-slate-200 dark:border-stone-700 hover:border-amber-400'
                  }`}
                >
                  {nk.isPeakChandrashtamam && (
                    <span className="absolute -top-1.5 -right-1 px-1.5 py-0.5 rounded-full bg-rose-600 text-white text-[8px] font-black">
                      ⚠️ 17th
                    </span>
                  )}
                  {isUserStar && !nk.isPeakChandrashtamam && (
                    <span className="absolute -top-1.5 -right-1 px-1.5 py-0.5 rounded-full bg-emerald-600 text-white text-[8px] font-black">
                      {ui.you}
                    </span>
                  )}
                  <div className="text-[11px] font-black text-slate-900 dark:text-stone-100 leading-tight">
                    {isTa ? nk.nameTa : nk.nameEn}
                  </div>
                  <div className="text-[9px] text-slate-500 dark:text-stone-400 leading-tight truncate max-w-full">
                    {getRasiLabel(nk.primaryRasiIdx).split(' ')[0]}
                  </div>
                  <div className={`inline-flex items-center gap-0.5 text-[9px] font-extrabold px-1.5 py-0.5 rounded-full ${
                    nk.isPeakChandrashtamam || nk.tone === 'caution'
                      ? 'bg-rose-100 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300'
                      : nk.tone === 'great'
                      ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
                      : 'bg-amber-100 text-amber-800 dark:bg-amber-950/50 dark:text-amber-300'
                  }`}>
                    <Star className="w-2.5 h-2.5 fill-current" />
                    {nk.rating}
                  </div>
                </button>
              );
            })}
          </div>

          {/* Detailed Selected Nakshatra Prediction Card */}
          {activeNak && (
            <div className="bg-white dark:bg-[#1E1815] rounded-2xl border border-amber-900/15 dark:border-stone-700 shadow-sm overflow-hidden">
              <div className={`p-5 border-b border-amber-900/10 dark:border-stone-800 flex flex-col md:flex-row justify-between items-start md:items-center gap-4 ${
                activeNak.isPeakChandrashtamam || activeNak.isRasiChandrashtamam
                  ? 'bg-gradient-to-r from-rose-50 via-amber-50/40 to-white dark:from-rose-950/40 dark:via-[#221614] dark:to-[#1E1815]'
                  : 'bg-gradient-to-r from-indigo-50/70 via-amber-50/40 to-white dark:from-[#211B2A] dark:via-[#231915] dark:to-[#1E1815]'
              }`}>
                <div className="space-y-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className={`text-[10px] font-black uppercase tracking-wider px-2.5 py-0.5 rounded-full border ${
                      activeNak.isPeakChandrashtamam || activeNak.tone === 'caution'
                        ? 'bg-rose-100 text-rose-800 border-rose-300 dark:bg-rose-950/60 dark:text-rose-200 dark:border-rose-700'
                        : activeNak.tone === 'great'
                        ? 'bg-emerald-100 text-emerald-800 border-emerald-300 dark:bg-emerald-950/60 dark:text-emerald-200 dark:border-emerald-700'
                        : 'bg-amber-100 text-amber-900 border-amber-300 dark:bg-amber-950/60 dark:text-amber-200 dark:border-amber-700'
                    }`}>
                      {nkUi.taraBala}: {isTa ? activeNak.taraNameTa : activeNak.taraNameEn}
                    </span>
                    {activeNak.isPeakChandrashtamam && (
                      <span className="text-[10px] font-black uppercase px-2.5 py-0.5 rounded-full bg-rose-600 text-white">
                        ⚠️ {nkUi.peakAlert}
                      </span>
                    )}
                    <span className="text-[11px] font-bold text-slate-500 dark:text-stone-400">
                      {localizedDate}
                    </span>
                  </div>
                  <h2 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-stone-50">
                    ⭐ {isTa ? activeNak.nameTa : activeNak.nameEn}
                  </h2>
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600 dark:text-stone-400 font-semibold">
                    <span>{nkUi.rasiLabel}: <strong className="text-amber-800 dark:text-amber-300">{getRasiLabel(activeNak.primaryRasiIdx)}</strong></span>
                    <span>•</span>
                    <span>{nkUi.starLord}: <strong className="text-amber-800 dark:text-amber-300">{getLordLabel(activeNak.lordEn)}</strong></span>
                    <span>•</span>
                    <span>{nkUi.transitStar}: <strong>{isTa ? dayData.moonNakTa : dayData.moonNakEn}</strong></span>
                  </div>
                </div>

                {/* Rating + Actions */}
                <div className="flex flex-wrap items-center gap-2">
                  <div className="px-3.5 py-2 rounded-xl bg-white dark:bg-stone-900 border border-amber-300/70 dark:border-stone-700 text-center shadow-2xs">
                    <div className="flex items-center gap-1 text-amber-500 font-black text-base justify-center">
                      <Star className="w-4 h-4 fill-amber-400 text-amber-500" />
                      <span>{activeNak.rating} / 5</span>
                    </div>
                    <div className="text-[10px] font-bold text-slate-500 uppercase">{ui.dailyScore}</div>
                  </div>
                  <button
                    type="button"
                    onClick={handleWhatsAppShare}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black shadow-xs cursor-pointer transition-colors"
                  >
                    <Share2 className="w-3.5 h-3.5" />
                    {ui.shareWa}
                  </button>
                  <button
                    type="button"
                    onClick={handleCopy}
                    className="inline-flex items-center gap-1.5 px-3 py-2.5 rounded-xl bg-slate-100 dark:bg-stone-800 hover:bg-slate-200 dark:hover:bg-stone-700 text-slate-800 dark:text-stone-100 text-xs font-bold border border-slate-200 dark:border-stone-700 cursor-pointer"
                  >
                    {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                    {copied ? ui.copied : ui.copy}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setPrintTemplate('all27');
                      setPrintModalOpen(true);
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-2.5 rounded-xl bg-amber-50 dark:bg-amber-950/40 hover:bg-amber-100 text-amber-900 dark:text-amber-200 text-xs font-bold border border-amber-300 dark:border-amber-700/60 cursor-pointer"
                  >
                    <Printer className="w-3.5 h-3.5" />
                    {ui.print}
                  </button>
                </div>
              </div>

              <div className="p-5 space-y-4">
                {(activeNak.isPeakChandrashtamam || activeNak.isRasiChandrashtamam) && (
                  <div className="p-3.5 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-300 dark:border-rose-800 space-y-1.5 text-xs">
                    {activeNak.isPeakChandrashtamam && peakStarTimingStr && (
                      <div className="flex items-center gap-2 text-rose-900 dark:text-rose-200 font-bold">
                        <Clock className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0" />
                        <span>{chUi.peakTimingLabel}:</span>
                        <strong className="font-black">{peakStarTimingStr}</strong>
                      </div>
                    )}
                    {activeNak.isRasiChandrashtamam && rasiTimingStr && (
                      <div className="flex items-center gap-2 text-amber-900 dark:text-amber-200 font-bold">
                        <Clock className="w-4 h-4 text-amber-700 dark:text-amber-400 shrink-0" />
                        <span>{chUi.rasiTimingLabel}:</span>
                        <strong className="font-black">{rasiTimingStr}</strong>
                      </div>
                    )}
                  </div>
                )}

                <div className="p-4 rounded-2xl bg-amber-50/70 dark:bg-stone-900/70 border border-amber-200/70 dark:border-stone-800">
                  <div className="text-[11px] font-black uppercase tracking-wider text-amber-900 dark:text-amber-300 mb-1">
                    {ui.overviewTitle}
                  </div>
                  <p className="text-sm text-slate-800 dark:text-stone-200 leading-relaxed font-medium">
                    {isTa ? activeNak.palanTa : activeNak.palanEn}
                  </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                  <div className="p-4 rounded-2xl bg-indigo-50/60 dark:bg-indigo-950/25 border border-indigo-200/70 dark:border-indigo-900/50">
                    <div className="text-[11px] font-black uppercase tracking-wider text-indigo-800 dark:text-indigo-300 mb-1">
                      💡 {nkUi.actionTip}
                    </div>
                    <p className="text-xs text-slate-800 dark:text-stone-200 leading-relaxed font-medium">
                      {isTa ? activeNak.tipTa : activeNak.tipEn}
                    </p>
                  </div>
                  <div className="p-4 rounded-2xl bg-amber-50/60 dark:bg-amber-950/25 border border-amber-200/70 dark:border-amber-900/50">
                    <div className="text-[11px] font-black uppercase tracking-wider text-[#7A1A22] dark:text-amber-300 mb-1">
                      🙏 {nkUi.remedy}
                    </div>
                    <p className="text-xs text-slate-800 dark:text-stone-200 leading-relaxed font-medium">
                      {isTa ? activeNak.remedyTa : activeNak.remedyEn}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* WhatsApp All-12-Rasi & 27-Nakshatra Broadcast Modal */}
      {waBroadcastOpen && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5">
          <div className="bg-white dark:bg-[#1B1614] border border-amber-300/60 dark:border-stone-700 rounded-2xl shadow-2xl w-full max-w-4xl max-h-[92vh] flex flex-col overflow-hidden">
            <div className="p-4 border-b border-slate-200 dark:border-stone-800 flex items-center justify-between gap-3 bg-gradient-to-r from-[#075E54] to-[#128C7E] text-white">
              <div className="flex items-center gap-2.5">
                <MessageCircle className="w-5 h-5 text-emerald-200" />
                <div>
                  <h2 className="text-sm sm:text-base font-black">
                    {bpUi.modalWaTitle}
                  </h2>
                  <p className="text-[11px] text-emerald-100/90">{localizedDate}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setWaBroadcastOpen(false)}
                className="p-1.5 rounded-lg bg-white/15 hover:bg-white/25 text-white cursor-pointer"
                aria-label="Close"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-4 overflow-y-auto">
              <DailyRasiPalanBroadcastPanel
                initialDate={selectedDate}
                dayData={dayData}
                onOpenPrintStudio={() => {
                  setWaBroadcastOpen(false);
                  setPrintTemplate('all12');
                  setPrintModalOpen(true);
                }}
              />
            </div>
          </div>
        </div>
      )}

      {/* A4 Print / PDF Studio Modal */}
      {printModalOpen && (
        <DailyRasiPalanPrintModal
          isOpen={printModalOpen}
          onClose={() => setPrintModalOpen(false)}
          dayData={dayData}
          activeRasi={activeRasi}
          localizedDate={localizedDate}
          initialTemplate={printTemplate}
        />
      )}
    </div>
  );
}
