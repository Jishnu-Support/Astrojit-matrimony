import React, { useState, useMemo, Suspense } from 'react';
import { createPortal } from 'react-dom';
import {
  X, Sparkles, Users, CheckCircle2, Compass, HeartHandshake, Printer, Share2,
  Heart, Bookmark, Phone, Flame, Zap, Clock, Moon, Star, Baby, GitCompare,
  AlertTriangle, ShieldCheck, Check, Minus, XCircle
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useLang } from '../i18n';
import { lazyWithRetry } from '../utils/lazyWithRetry';
import { printElementById } from '../utils/printHelper';
import { StandardPrintLetterhead } from './LetterheadBrandingModal';
import { getMatrimonyPhoto, handleMatrimonyPhotoError } from '../utils/matrimonyPhoto';
import { formatNakshatra, formatRasi } from '../matrimonyLocalization';
import { formatDobDDMMYYYY } from '../utils/dateUtils';
import NorthIndianChartGrid from './NorthIndianChartGrid';
import {
  computeProfileAge,
  evaluateDirectionExpectations,
  buildProfileComparisonSections,
  computeHoroscopeForProfile,
} from '../utils/matrimonyComparisonEngine';

// Lazy-load the exact 14 Marriage Match Making analyzer cards so modal boot stays fast
const TamilPoruthamCard = lazyWithRetry(() => import('./TamilPoruthamCard'));
const GujaDashaChart = lazyWithRetry(() => import('./GujaDashaChart'));
const RahuKetuChart = lazyWithRetry(() => import('./RahuKetuChart'));
const PuthrasthanamChart = lazyWithRetry(() => import('./PuthrasthanamChart'));
const PakshaMatchCard = lazyWithRetry(() => import('./PakshaMatchCard'));
const MarsVenusMatchCard = lazyWithRetry(() => import('./MarsVenusMatchCard'));
const ShashtashtagamMatchCard = lazyWithRetry(() => import('./ShashtashtagamMatchCard'));
const ChandranMatchCard = lazyWithRetry(() => import('./ChandranMatchCard'));
const GuruMatchCard = lazyWithRetry(() => import('./GuruMatchCard'));
const DasaSandhiMatchCard = lazyWithRetry(() => import('./DasaSandhiMatchCard'));
const MatchingNakshatrasCard = lazyWithRetry(() => import('./MatchingNakshatrasCard'));
const PaavasamyamMatchCard = lazyWithRetry(() => import('./PaavasamyamMatchCard'));
const VainasigamMatchCard = lazyWithRetry(() => import('./VainasigamMatchCard'));

const SOUTH_CELLS = [
  { row: 0, col: 0, rasi: 11, en: 'Pis', ta: 'மீனம்' },
  { row: 0, col: 1, rasi: 0, en: 'Ari', ta: 'மேஷம்' },
  { row: 0, col: 2, rasi: 1, en: 'Tau', ta: 'ரிஷபம்' },
  { row: 0, col: 3, rasi: 2, en: 'Gem', ta: 'மிதுனம்' },
  { row: 1, col: 3, rasi: 3, en: 'Can', ta: 'கடகம்' },
  { row: 2, col: 3, rasi: 4, en: 'Leo', ta: 'சிம்மம்' },
  { row: 3, col: 3, rasi: 5, en: 'Vir', ta: 'கன்னி' },
  { row: 3, col: 2, rasi: 6, en: 'Lib', ta: 'துலாம்' },
  { row: 3, col: 1, rasi: 7, en: 'Sco', ta: 'விருச்சிகம்' },
  { row: 3, col: 0, rasi: 8, en: 'Sag', ta: 'தனுசு' },
  { row: 2, col: 0, rasi: 9, en: 'Cap', ta: 'மகரம்' },
  { row: 1, col: 0, rasi: 10, en: 'Aqu', ta: 'கும்பம்' },
];

const SHORT_PLANET_TA = {
  lagna: 'லக்', sun: 'சூரி', moon: 'சந்', mars: 'செவ்', mercury: 'புத',
  jupiter: 'குரு', venus: 'சுக்', saturn: 'சனி', rahu: 'ராகு', ketu: 'கேது',
};
const SHORT_PLANET_EN = {
  lagna: 'Asc', sun: 'Sun', moon: 'Moo', mars: 'Mar', mercury: 'Mer',
  jupiter: 'Jup', venus: 'Ven', saturn: 'Sat', rahu: 'Rah', ketu: 'Ket',
};

function MiniKundliChart({ title, boxes = [], isTa = false, chartStyle = 'south', accentColor = '#9B2335' }) {
  const shortMap = isTa ? SHORT_PLANET_TA : SHORT_PLANET_EN;

  if (chartStyle === 'north') {
    const northPlanets = [];
    let ascRasi = 0;
    (boxes || []).forEach((b) => {
      (b.occupants || []).forEach((o) => {
        const pid = typeof o === 'string' ? o : o.id;
        if (pid === 'lagna') ascRasi = b.rasi;
        else if (pid && pid !== 'mandi') {
          northPlanets.push({ id: pid, rasi: b.rasi, short: shortMap[pid] || pid.slice(0, 3) });
        }
      });
    });
    return (
      <div className="text-center">
        <div className="text-[10.5px] font-black mb-1" style={{ color: accentColor }}>{title}</div>
        <div className="max-w-[164px] mx-auto">
          <NorthIndianChartGrid ascRasi={ascRasi} planets={northPlanets} lang={isTa ? 'ta' : 'en'} centerTitle={title} compact />
        </div>
      </div>
    );
  }

  const byRasi = {};
  (boxes || []).forEach((b) => {
    byRasi[b.rasi] = b.occupants || [];
  });

  return (
    <div className="text-center">
      <div className="text-[10.5px] font-black mb-1" style={{ color: accentColor }}>{title}</div>
      <div
        className="grid grid-cols-4 grid-rows-4 gap-0 bg-amber-50/40 dark:bg-stone-900 rounded-lg overflow-hidden aspect-square w-[164px] mx-auto"
        style={{ border: `1.5px solid ${accentColor}` }}
      >
        {Array.from({ length: 16 }).map((_, idx) => {
          const row = Math.floor(idx / 4);
          const col = idx % 4;
          const isCenter = (row === 1 || row === 2) && (col === 1 || col === 2);
          if (isCenter) {
            if (row === 1 && col === 1) {
              return (
                <div
                  key="c"
                  className="col-span-2 row-span-2 flex items-center justify-center p-1 bg-amber-50/70 dark:bg-stone-900/90"
                  style={{ border: `0.5px solid ${accentColor}40` }}
                >
                  <span className="text-[9.5px] font-black leading-tight text-center" style={{ color: accentColor }}>
                    {title}
                  </span>
                </div>
              );
            }
            return null;
          }
          const cell = SOUTH_CELLS.find((c) => c.row === row && c.col === col);
          if (!cell) return <div key={idx} />;
          const occs = byRasi[cell.rasi] || [];
          return (
            <div
              key={idx}
              className="p-0.5 flex flex-col justify-between bg-white dark:bg-[#1A1512]"
              style={{ border: `0.5px solid ${accentColor}45`, minHeight: '39px' }}
            >
              <span className="text-[6.5px] text-slate-400 leading-none text-left">
                {isTa ? cell.ta : cell.en}
              </span>
              <div className="flex flex-wrap justify-center gap-0.5 my-auto">
                {occs.map((o, oi) => {
                  const pid = typeof o === 'string' ? o : o.id;
                  if (!pid || pid === 'mandi') return null;
                  return (
                    <span
                      key={oi}
                      className={`text-[8px] font-extrabold leading-none ${
                        pid === 'lagna'
                          ? 'px-0.5 py-0.2 rounded bg-rose-700 text-white'
                          : pid === 'moon'
                          ? 'text-indigo-700 dark:text-indigo-300'
                          : 'text-slate-800 dark:text-stone-200'
                      }`}
                    >
                      {shortMap[pid] || pid.slice(0, 3)}
                    </span>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function StatusPill({ status, isTa }) {
  if (status === 'match') {
    return (
      <span className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 text-[10px] font-black whitespace-nowrap">
        <Check className="w-3 h-3" /> {isTa ? 'பொருத்தம்' : 'Match'}
      </span>
    );
  }
  if (status === 'partial') {
    return (
      <span className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 text-[10px] font-black whitespace-nowrap">
        <Minus className="w-3 h-3" /> {isTa ? 'மிதமானது' : 'Partial'}
      </span>
    );
  }
  if (status === 'mismatch') {
    return (
      <span className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full bg-rose-100 dark:bg-rose-950/60 text-rose-800 dark:text-rose-300 text-[10px] font-black whitespace-nowrap">
        <XCircle className="w-3 h-3" /> {isTa ? 'வேறுபாடு' : 'Mismatch'}
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full bg-slate-100 dark:bg-stone-800 text-slate-500 dark:text-stone-400 text-[10px] font-bold whitespace-nowrap">
      {isTa ? 'தகவல் இல்லை' : 'Open'}
    </span>
  );
}

const ReportLoader = () => (
  <div className="py-8 text-center text-xs font-bold text-rose-700 dark:text-amber-300 flex items-center justify-center gap-2">
    <Sparkles className="w-4 h-4 animate-spin" /> Loading Vedic analysis...
  </div>
);

export default function MatrimonyFullComparisonModal({
  isOpen,
  loading = false,
  result = null,
  boyProfile = null,
  girlProfile = null,
  candidate = null,
  onClose,
  onSendInterest,
  onToggleShortlist,
  onUnlockContact,
  onBookConsultation,
  isShortlisted = false,
  interestSent = false,
}) {
  const { user } = useAuth();
  const { lang } = useLang();
  const isTa = lang === 'ta';
  const tr = (en, ta, kn, hi) => {
    if (lang === 'ta') return ta || en;
    if (lang === 'kn') return kn || en;
    if (lang === 'hi') return hi || en;
    return en;
  };

  const [activeTab, setActiveTab] = useState('expectations'); // 'profile' | 'expectations' | 'horoscope' | 'reports'
  const [chartStyle, setChartStyle] = useState('south');
  const [reportSection, setReportSection] = useState('all'); // 'all' | 'tamil' | 'ashtakoota' | ...

  const boy = boyProfile || result?.boy || {};
  const girl = girlProfile || result?.girl || {};

  // Profile side-by-side matrix
  const profileSections = useMemo(
    () => buildProfileComparisonSections(boy, girl, lang),
    [boy, girl, lang]
  );

  // Two-way expectations evaluation
  const groomExpectations = useMemo(
    () => evaluateDirectionExpectations(boy, girl, result),
    [boy, girl, result]
  );
  const brideExpectations = useMemo(
    () => evaluateDirectionExpectations(girl, boy, result),
    [girl, boy, result]
  );
  const mutualExpectPct = useMemo(() => {
    const totalEval = groomExpectations.totalEvaluated + brideExpectations.totalEvaluated;
    if (totalEval === 0) return 100;
    return Math.round((groomExpectations.percentage + brideExpectations.percentage) / 2);
  }, [groomExpectations, brideExpectations]);

  // Full Thirukanitha D1 & D9 charts + Dasha for both Groom & Bride
  const boyHoro = useMemo(() => computeHoroscopeForProfile(boy), [boy]);
  const girlHoro = useMemo(() => computeHoroscopeForProfile(girl), [girl]);

  // Unified matchReport compatible with ALL 14 Marriage Match Making portal cards
  const fullMatchReport = useMemo(() => {
    if (!result) return null;
    const base = result.fullMatchReport || {};
    return {
      ...base,
      boy: base.boy || {
        name: boy.name || result.boy?.name || 'Groom',
        dob: boy.dob || result.boy?.dob,
        dobTime: boy.birthTime || boy.dobTime || '06:30',
        dobPlace: boy.birthPlace || boy.dobPlace || boy.city || 'Chennai',
        lat: boy.lat,
        lon: boy.lon,
        utcOffset: boy.utcOffset,
        nakshatra: result.boy?.nakshatra || boy.starNakshatra,
        rasi: result.boy?.rasi || boy.rasiMoonSign,
      },
      girl: base.girl || {
        name: girl.name || result.girl?.name || 'Bride',
        dob: girl.dob || result.girl?.dob,
        dobTime: girl.birthTime || girl.dobTime || '09:15',
        dobPlace: girl.birthPlace || girl.dobPlace || girl.city || 'Chennai',
        lat: girl.lat,
        lon: girl.lon,
        utcOffset: girl.utcOffset,
        nakshatra: result.girl?.nakshatra || girl.starNakshatra,
        rasi: result.girl?.rasi || girl.rasiMoonSign,
      },
      kootas: base.kootas || result.ashtakoota?.kootas || [],
      totalScore: base.totalScore ?? result.ashtakoota?.totalScore ?? 0,
      maxScore: base.maxScore ?? result.ashtakoota?.maxScore ?? 36,
      percentage: base.percentage ?? result.ashtakoota?.percentage ?? 0,
      tamilPorutham: base.tamilPorutham || {
        ...(result.tamilPoruthams || {}),
        totalScore: result.tamilPoruthams?.totalPoints ?? 0,
        maxScore: result.tamilPoruthams?.maxPossible ?? 10,
      },
      gujaDashaAnalysis: base.gujaDashaAnalysis || result.gujaDashaAnalysis || null,
      rahuKetuAnalysis: base.rahuKetuAnalysis || result.rahuKetuAnalysis || null,
      puthrasthanamAnalysis: base.puthrasthanamAnalysis || result.puthrasthanamAnalysis || null,
      pakshaAnalysis: base.pakshaAnalysis || result.pakshaAnalysis || null,
      marsVenusAnalysis: base.marsVenusAnalysis || result.marsVenusAnalysis || null,
      shashtashtagamAnalysis: base.shashtashtagamAnalysis || result.shashtashtagamAnalysis || null,
      chandranAnalysis: base.chandranAnalysis || result.chandranAnalysis || null,
      guruAnalysis: base.guruAnalysis || result.guruAnalysis || null,
      dasaSandhiAnalysis: base.dasaSandhiAnalysis || result.dasaSandhiAnalysis || null,
      matchingNakshatrasAnalysis: base.matchingNakshatrasAnalysis || result.matchingNakshatrasAnalysis || null,
    };
  }, [result, boy, girl]);

  if (!isOpen) return null;

  const boyAge = computeProfileAge(boy);
  const girlAge = computeProfileAge(girl);
  const score36 = result?.ashtakoota?.totalScore ?? 0;
  const pct36 = result?.ashtakoota?.percentage ?? Math.round((score36 / 36) * 100);
  const poruthamPts = result?.tamilPoruthams?.totalPoints ?? 0;
  const poruthamMax = result?.tamilPoruthams?.maxPossible ?? 10;
  const boyDisplayName = boy.name || result?.boy?.name || tr('Groom', 'மணமகன்');
  const girlDisplayName = girl.name || result?.girl?.name || tr('Bride', 'மணமகள்');
  const boyNak = formatNakshatra(result?.boy?.nakshatra || boy.starNakshatra || boyHoro?.nakshatraEn || '', lang);
  const girlNak = formatNakshatra(result?.girl?.nakshatra || girl.starNakshatra || girlHoro?.nakshatraEn || '', lang);
  const boyRasi = formatRasi(result?.boy?.rasi || boy.rasiMoonSign || boyHoro?.moonRasiEn || '', lang);
  const girlRasi = formatRasi(result?.girl?.rasi || girl.rasiMoonSign || girlHoro?.moonRasiEn || '', lang);

  const handlePrintComparison = () => {
    const safeFile = `${boyDisplayName}_vs_${girlDisplayName}_Matrimony_Match_Report`.replace(/\s+/g, '_');
    printElementById('printable-matrimony-comparison', safeFile, {
      pageSize: 'A4 portrait',
      pageMargin: '7mm',
      printType: 'matrimonyComparison',
    });
  };

  const handleShareWhatsApp = () => {
    const lines = [
      `💍 *${tr('ASTROJIT MATRIMONY — FULL MATCH & COMPARISON REPORT', 'ஆஸ்ட்ரோஜித் மேட்ரிமோனி — முழுப் பொருத்த & ஒப்பீட்டு அறிக்கை')}*`,
      '',
      `🤵 *${tr('Groom', 'மணமகன்')}:* ${boyDisplayName}${boyAge ? ` (${boyAge} yrs)` : ''} • ${boyNak} / ${boyRasi}`,
      `👰 *${tr('Bride', 'மணமகள்')}:* ${girlDisplayName}${girlAge ? ` (${girlAge} yrs)` : ''} • ${girlNak} / ${girlRasi}`,
      '',
      `⭐ *${tr('10 Tamil Poruthams', '10 தமிழ் பொருத்தங்கள்')}:* ${poruthamPts} / ${poruthamMax}`,
      `✨ *${tr('36 Gunas Ashtakoota', '36 குணங்கள் அஷ்டகூடம்')}:* ${score36} / 36 (${pct36}%)`,
      `🎯 *${tr('Mutual Expectations Fit', 'பரஸ்பர எதிர்பார்ப்பு பொருத்தம்')}:* ${mutualExpectPct}% (Groom→Bride: ${groomExpectations.percentage}%, Bride→Groom: ${brideExpectations.percentage}%)`,
      `🔥 *${tr('Chevvai Dosha', 'செவ்வாய் தோஷம்')}:* ${isTa ? (result?.chevvaiDoshaMatch?.verdictTamil || result?.chevvaiDoshaMatch?.verdict) : result?.chevvaiDoshaMatch?.verdict}`,
      result?.rahuKetuAnalysis?.doshaSamyam?.verdict
        ? `🐍 *${tr('Rahu-Ketu Dosha', 'ராகு-கேது தோஷம்')}:* ${result.rahuKetuAnalysis.doshaSamyam.verdict}`
        : '',
      result?.dasaSandhiAnalysis?.statusLabelEn
        ? `⏳ *${tr('Dasa Sandhi', 'தசா சந்தி')}:* ${isTa ? (result.dasaSandhiAnalysis.statusLabelTa || result.dasaSandhiAnalysis.statusLabelEn) : result.dasaSandhiAnalysis.statusLabelEn}`
        : '',
      `🏆 *${tr('Overall Verdict', 'ஒட்டுமொத்த முடிவு')}:* ${isTa && result?.tamilPoruthams?.verdictTamil ? result.tamilPoruthams.verdictTamil : (result?.overallVerdict || 'Evaluated')}`,
      '',
      '🌐 Powered by Astrojit (https://astrojit.co.in/)',
    ].filter(Boolean);
    window.open(`https://wa.me/?text=${encodeURIComponent(lines.join('\n'))}`, '_blank', 'noopener,noreferrer');
  };

  const DEEP_REPORTS = [
    { id: 'tamil', label: tr('10 Poruthams', '10 பொருத்தம்'), icon: Sparkles },
    { id: 'ashtakoota', label: tr('36 Gunas', '36 குணங்கள்'), icon: Heart },
    { id: 'guja', label: tr('Chevvai Dosha', 'செவ்வாய் தோஷம்'), icon: Flame },
    { id: 'rahu', label: tr('Rahu–Ketu', 'ராகு-கேது'), icon: Zap },
    { id: 'paavasamyam', label: tr('Paavasamyam', 'பாவசாம்யம்'), icon: ShieldCheck },
    { id: 'dasa', label: tr('Dasa Sandhi', 'தசா சந்தி'), icon: Clock },
    { id: 'puthra', label: tr('Puthrasthanam', 'புத்திரஸ்தானம்'), icon: Baby },
    { id: 'chandran', label: tr('Chandran', 'சந்திரன்'), icon: Moon },
    { id: 'guru', label: tr('Guru', 'குரு'), icon: Sparkles },
    { id: 'mars_venus', label: tr('Mars–Venus', 'செவ்வாய்-சுக்'), icon: Heart },
    { id: 'shash', label: tr('Shashtashtagam', 'சஷ்டாஷ்டகம்'), icon: GitCompare },
    { id: 'paksha', label: tr('Paksha', 'பக்ஷம்'), icon: Moon },
    { id: 'vainasigam', label: tr('Vainasigam', 'வைநாசிகம்'), icon: AlertTriangle },
    { id: 'stars', label: tr('Matching Stars', 'பொருத்த நட்சத்திரம்'), icon: Star },
  ];

  const renderDeepReportCard = (secId) => {
    if (!fullMatchReport) return null;
    if (secId === 'tamil') return <TamilPoruthamCard matchReport={fullMatchReport} />;
    if (secId === 'guja') return <GujaDashaChart matchReport={fullMatchReport} />;
    if (secId === 'rahu') return <RahuKetuChart matchReport={fullMatchReport} />;
    if (secId === 'paavasamyam') return <PaavasamyamMatchCard matchReport={fullMatchReport} />;
    if (secId === 'dasa') return <DasaSandhiMatchCard matchReport={fullMatchReport} />;
    if (secId === 'puthra') return <PuthrasthanamChart matchReport={fullMatchReport} />;
    if (secId === 'chandran') return <ChandranMatchCard matchReport={fullMatchReport} />;
    if (secId === 'guru') return <GuruMatchCard matchReport={fullMatchReport} />;
    if (secId === 'mars_venus') return <MarsVenusMatchCard matchReport={fullMatchReport} />;
    if (secId === 'shash') return <ShashtashtagamMatchCard matchReport={fullMatchReport} />;
    if (secId === 'paksha') return <PakshaMatchCard matchReport={fullMatchReport} />;
    if (secId === 'vainasigam') return <VainasigamMatchCard matchReport={fullMatchReport} />;
    if (secId === 'stars') return <MatchingNakshatrasCard matchReport={fullMatchReport} />;
    if (secId === 'ashtakoota') {
      const kootas = fullMatchReport.kootas || result?.ashtakoota?.kootas || [];
      return (
        <div className="bg-white dark:bg-[#1E1815] border border-indigo-200 dark:border-indigo-800/50 rounded-2xl p-4 space-y-3">
          <div className="flex items-center justify-between border-b border-indigo-100 dark:border-stone-800 pb-2">
            <h4 className="font-black text-indigo-900 dark:text-indigo-200 text-sm">
              {tr('Ashtakoota 36-Guna Detailed Breakdown', 'அஷ்டகூடம் 36 குணங்கள் விரிவான ஆய்வு')}
            </h4>
            <span className="px-2.5 py-0.5 rounded-full bg-indigo-100 dark:bg-indigo-950/60 text-indigo-800 dark:text-indigo-300 font-black text-xs">
              {score36} / 36 ({pct36}%)
            </span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-indigo-50/70 dark:bg-indigo-950/40 text-indigo-900 dark:text-indigo-200 font-bold">
                <tr>
                  <th className="p-2">{tr('Koota', 'கூடம்')}</th>
                  <th className="p-2">{tr('Area of Life', 'பிரிவு')}</th>
                  <th className="p-2 text-right">{tr('Obtained / Max', 'மதிப்பெண்')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-stone-800">
                {kootas.map((k, i) => (
                  <tr key={i} className="hover:bg-slate-50 dark:hover:bg-stone-900/60">
                    <td className="p-2 font-bold text-slate-900 dark:text-stone-100">{k.name || k.koota}</td>
                    <td className="p-2 text-slate-600 dark:text-stone-400">{k.desc || k.description || k.area || '—'}</td>
                    <td className="p-2 text-right font-mono font-black text-indigo-700 dark:text-indigo-300">
                      {k.obtained ?? k.score ?? 0} / {k.total ?? k.max ?? k.maxScore ?? 0}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      );
    }
    return null;
  };

  const modalNode = (
    <div className="fixed inset-0 z-[9998] flex items-center justify-center p-2 sm:p-4 bg-slate-950/75 backdrop-blur-xs animate-in fade-in duration-150">
      <div className="bg-white dark:bg-[#1A1512] border border-rose-200 dark:border-rose-800/50 rounded-3xl max-w-6xl w-full shadow-2xl overflow-hidden flex flex-col max-h-[94vh]">
        {/* TOP HEADER */}
        <div className="bg-gradient-to-r from-[#7A1A22] via-rose-700 to-amber-700 text-white px-4 sm:px-6 py-3.5 flex flex-wrap items-center justify-between gap-2 shrink-0">
          <div className="min-w-0">
            <span className="inline-block text-[9.5px] font-black uppercase tracking-widest bg-white/15 px-2.5 py-0.5 rounded-full">
              {tr('MATRIMONY FULL COMPARISON & THIRUKANITHA MATCH SUITE', 'மேட்ரிமோனி முழு ஒப்பீடு & திருக்கணிதப் பொருத்த ஆய்வு')}
            </span>
            <h3 className="text-base sm:text-lg font-black mt-0.5 truncate">
              {boyDisplayName} ♥ {girlDisplayName}
            </h3>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {result && !loading && (
              <>
                <button
                  type="button"
                  onClick={handleShareWhatsApp}
                  className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer shadow-xs"
                >
                  <Share2 className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">{tr('WhatsApp', 'வாட்ஸ்அப்')}</span>
                </button>
                <button
                  type="button"
                  onClick={handlePrintComparison}
                  className="px-3 py-1.5 rounded-xl bg-amber-400 hover:bg-amber-500 text-slate-950 text-xs font-black inline-flex items-center gap-1.5 cursor-pointer shadow-xs"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>{tr('Print A4 Report', 'A4 அச்சு / PDF')}</span>
                </button>
              </>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close comparison modal"
              className="p-1.5 rounded-full bg-white/15 hover:bg-white/25 text-white cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* BODY */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4 text-xs text-slate-700 dark:text-stone-300">
          {loading ? (
            <div className="py-16 text-center space-y-3">
              <Sparkles className="w-10 h-10 text-rose-600 animate-spin mx-auto" />
              <p className="text-sm font-black text-slate-800 dark:text-stone-200">
                {tr(
                  'Computing Expectations Match, D1/D9 Horoscopes, 10 Poruthams, 36 Gunas & All 14 Vedic Reports...',
                  'எதிர்பார்ப்பு ஒப்பீடு, D1/D9 ஜாதகம், 10 பொருத்தங்கள், 36 குணங்கள் & அனைத்து 14 ஜோதிட ஆய்வுகள் கணக்கிடப்படுகின்றன...'
                )}
              </p>
            </div>
          ) : result ? (
            <>
              {/* DUAL CANDIDATES + 4 EXECUTIVE SCORECARD KPIS */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-3">
                {/* Groom vs Bride Banner */}
                <div className="lg:col-span-6 grid grid-cols-2 gap-2.5 p-3 rounded-2xl bg-slate-50 dark:bg-stone-900/70 border border-slate-200 dark:border-stone-700">
                  <div className="flex items-start gap-2.5 min-w-0">
                    <img
                      src={getMatrimonyPhoto(boy)}
                      onError={(e) => handleMatrimonyPhotoError(e, boy)}
                      alt={boyDisplayName}
                      className="w-12 h-12 rounded-xl object-cover object-top border-2 border-indigo-300 shrink-0 bg-white"
                    />
                    <div className="min-w-0">
                      <span className="inline-block text-[9px] font-black uppercase bg-indigo-100 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 px-1.5 py-0.2 rounded-full">
                        {tr('Groom', 'மணமகன்')}
                      </span>
                      <div className="font-black text-slate-900 dark:text-stone-100 text-xs sm:text-sm truncate">{boyDisplayName}</div>
                      <div className="text-[10.5px] text-slate-600 dark:text-stone-400 truncate">
                        {[boyAge ? `${boyAge} yrs` : '', boy.height].filter(Boolean).join(' • ') || '—'}
                      </div>
                      <div className="text-[10px] font-bold text-indigo-700 dark:text-indigo-300 truncate">
                        {boyNak} • {boyRasi}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-start justify-end gap-2.5 min-w-0 text-right border-l border-slate-200 dark:border-stone-800 pl-2.5">
                    <div className="min-w-0">
                      <span className="inline-block text-[9px] font-black uppercase bg-pink-100 dark:bg-pink-950/60 text-pink-700 dark:text-pink-300 px-1.5 py-0.2 rounded-full">
                        {tr('Bride', 'மணமகள்')}
                      </span>
                      <div className="font-black text-slate-900 dark:text-stone-100 text-xs sm:text-sm truncate">{girlDisplayName}</div>
                      <div className="text-[10.5px] text-slate-600 dark:text-stone-400 truncate">
                        {[girlAge ? `${girlAge} yrs` : '', girl.height].filter(Boolean).join(' • ') || '—'}
                      </div>
                      <div className="text-[10px] font-bold text-pink-700 dark:text-pink-300 truncate">
                        {girlNak} • {girlRasi}
                      </div>
                    </div>
                    <img
                      src={getMatrimonyPhoto(girl)}
                      onError={(e) => handleMatrimonyPhotoError(e, girl)}
                      alt={girlDisplayName}
                      className="w-12 h-12 rounded-xl object-cover object-top border-2 border-pink-300 shrink-0 bg-white"
                    />
                  </div>
                </div>

                {/* 4 KPI Score Tiles */}
                <div className="lg:col-span-6 grid grid-cols-2 sm:grid-cols-4 gap-2">
                  <div className="p-2.5 rounded-2xl bg-pink-50 dark:bg-pink-950/35 border border-pink-200 dark:border-pink-800/50 text-center flex flex-col justify-center">
                    <span className="text-[9.5px] font-bold uppercase text-pink-900 dark:text-pink-300">{tr('10 Poruthams', '10 பொருத்தம்')}</span>
                    <div className="text-xl font-black text-pink-700 dark:text-pink-300">{poruthamPts}/{poruthamMax}</div>
                    <span className="text-[9.5px] text-pink-700/80 dark:text-pink-300/80 font-semibold truncate">
                      {isTa ? (result.tamilPoruthams?.verdictTamil || 'Checked') : (result.tamilPoruthams?.verdict || 'Checked')}
                    </span>
                  </div>

                  <div className="p-2.5 rounded-2xl bg-indigo-50 dark:bg-indigo-950/35 border border-indigo-200 dark:border-indigo-800/50 text-center flex flex-col justify-center">
                    <span className="text-[9.5px] font-bold uppercase text-indigo-900 dark:text-indigo-300">{tr('36 Gunas', '36 குணங்கள்')}</span>
                    <div className="text-xl font-black text-indigo-700 dark:text-indigo-300">{score36}/36</div>
                    <span className="text-[9.5px] text-indigo-700/80 dark:text-indigo-300/80 font-semibold">{pct36}% {tr('Ashtakoota', 'அஷ்டகூடம்')}</span>
                  </div>

                  <div className="p-2.5 rounded-2xl bg-emerald-50 dark:bg-emerald-950/35 border border-emerald-200 dark:border-emerald-800/50 text-center flex flex-col justify-center">
                    <span className="text-[9.5px] font-bold uppercase text-emerald-900 dark:text-emerald-300">{tr('Expectations Fit', 'எதிர்பார்ப்பு')}</span>
                    <div className="text-xl font-black text-emerald-700 dark:text-emerald-300">{mutualExpectPct}%</div>
                    <span className="text-[9.5px] text-emerald-700/80 dark:text-emerald-300/80 font-semibold">
                      {groomExpectations.matchedCount + brideExpectations.matchedCount}/{groomExpectations.totalEvaluated + brideExpectations.totalEvaluated} {tr('Matched', 'பொருத்தம்')}
                    </span>
                  </div>

                  <div className={`p-2.5 rounded-2xl border text-center flex flex-col justify-center ${
                    result.chevvaiDoshaMatch?.isCompatible !== false
                      ? 'bg-amber-50 dark:bg-amber-950/35 border-amber-200 dark:border-amber-800/50 text-amber-900 dark:text-amber-300'
                      : 'bg-rose-50 dark:bg-rose-950/35 border-rose-200 dark:border-rose-800/50 text-rose-900 dark:text-rose-300'
                  }`}>
                    <span className="text-[9.5px] font-bold uppercase">{tr('Dosha Status', 'தோஷ நிலை')}</span>
                    <div className="text-sm font-black mt-0.5 leading-tight">
                      {result.chevvaiDoshaMatch?.isCompatible !== false ? tr('Balanced ✓', 'சமநிலை ✓') : tr('Review Caution', 'கவனம்')}
                    </div>
                    <span className="text-[9px] font-semibold opacity-80 truncate mt-0.5">
                      {result.dasaSandhiAnalysis?.statusLabelEn || 'Chevvai + Rahu'}
                    </span>
                  </div>
                </div>
              </div>

              {/* 4 PRIMARY NAVIGATION TABS */}
              <div className="flex flex-wrap gap-1.5 p-1.5 rounded-2xl bg-slate-100 dark:bg-stone-900 border border-slate-200 dark:border-stone-800">
                {[
                  { id: 'expectations', icon: CheckCircle2, label: tr('Expectations', 'எதிர்பார்ப்புகள்'), badge: `${mutualExpectPct}%` },
                  { id: 'profile', icon: Users, label: tr('Profile & Lifestyle', 'சுயவிவரம் & குடும்பம்') },
                  { id: 'horoscope', icon: Compass, label: tr('Horoscope (D1 & D9)', 'ஜாதகம் (D1 & D9)') },
                  { id: 'reports', icon: Sparkles, label: tr('14 Match Reports', '14 ஜோதிட ஆய்வுகள்'), badge: '14' },
                ].map((tb) => {
                  const Icon = tb.icon;
                  const active = activeTab === tb.id;
                  return (
                    <button
                      key={tb.id}
                      type="button"
                      onClick={() => setActiveTab(tb.id)}
                      className={`flex-1 min-w-[140px] px-3 py-2 rounded-xl text-xs font-black flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                        active
                          ? 'bg-gradient-to-r from-[#7A1A22] to-rose-700 text-white shadow-sm'
                          : 'text-slate-700 dark:text-stone-300 hover:bg-white dark:hover:bg-stone-800'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5 shrink-0" />
                      <span className="truncate">{tb.label}</span>
                      {tb.badge && (
                        <span className={`text-[9.5px] px-1.5 py-0.2 rounded-full font-black ${
                          active ? 'bg-white/20 text-white' : 'bg-rose-100 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300'
                        }`}>
                          {tb.badge}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>

              {/* ================================================================= */}
              {/* TAB 1: TWO-WAY PARTNER EXPECTATIONS COMPARISON                    */}
              {/* ================================================================= */}
              {activeTab === 'expectations' && (
                <div className="space-y-4">
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                    {[
                      {
                        title: tr(`Groom's Expectations → How ${girlDisplayName} Matches`, `மணமகன் எதிர்பார்ப்பு → ${girlDisplayName} பொருத்தம்`),
                        accent: 'indigo',
                        evalData: groomExpectations,
                      },
                      {
                        title: tr(`Bride's Expectations → How ${boyDisplayName} Matches`, `மணமகள் எதிர்பார்ப்பு → ${boyDisplayName} பொருத்தம்`),
                        accent: 'pink',
                        evalData: brideExpectations,
                      },
                    ].map((side, sIdx) => (
                      <div
                        key={sIdx}
                        className="rounded-2xl border border-slate-200 dark:border-stone-700 bg-white dark:bg-[#1E1815] overflow-hidden shadow-2xs flex flex-col"
                      >
                        <div className={`px-4 py-3 border-b flex items-center justify-between gap-2 ${
                          side.accent === 'indigo'
                            ? 'bg-indigo-50/80 dark:bg-indigo-950/35 border-indigo-200/70 dark:border-indigo-800/50'
                            : 'bg-pink-50/80 dark:bg-pink-950/35 border-pink-200/70 dark:border-pink-800/50'
                        }`}>
                          <h4 className={`font-black text-xs sm:text-[13px] ${
                            side.accent === 'indigo' ? 'text-indigo-900 dark:text-indigo-200' : 'text-pink-900 dark:text-pink-200'
                          }`}>
                            {side.title}
                          </h4>
                          <span className="px-2.5 py-0.5 rounded-full bg-white dark:bg-stone-900 border border-slate-200 dark:border-stone-700 font-black text-xs text-emerald-700 dark:text-emerald-300 shrink-0">
                            {side.evalData.percentage}% ({side.evalData.matchedCount}/{side.evalData.totalEvaluated})
                          </span>
                        </div>

                        <div className="divide-y divide-slate-100 dark:divide-stone-800 flex-1">
                          {side.evalData.items.length === 0 ? (
                            <div className="p-6 text-center text-slate-400 text-xs">
                              {tr('No specific partner preferences saved yet — open to all compatible matches.', 'குறிப்பிட்ட எதிர்பார்ப்புகள் எதுவும் பதிவு செய்யப்படவில்லை — அனைவருக்கும் பொருத்தமானது.')}
                            </div>
                          ) : side.evalData.items.map((item) => (
                            <div key={item.id} className="px-3.5 py-2.5 flex items-start justify-between gap-3 hover:bg-slate-50/70 dark:hover:bg-stone-900/50">
                              <div className="min-w-0 space-y-0.5">
                                <div className="font-extrabold text-slate-900 dark:text-stone-100 text-[11.5px]">
                                  {isTa ? item.labelTa : item.labelEn}
                                </div>
                                <div className="text-[10.5px] text-slate-500 dark:text-stone-400">
                                  <span className="font-semibold">{tr('Expected:', 'எதிர்பார்ப்பு:')}</span> {item.expected}
                                </div>
                                <div className="text-[10.5px] text-slate-800 dark:text-stone-200">
                                  <span className="font-semibold text-slate-500 dark:text-stone-400">{tr('Actual:', 'உள்ளது:')}</span> {item.actual}
                                </div>
                              </div>
                              <div className="text-right shrink-0 space-y-0.5">
                                <StatusPill status={item.status} isTa={isTa} />
                                <div className="text-[9.5px] text-slate-500 dark:text-stone-400 max-w-[130px]">
                                  {isTa ? item.noteTa : item.noteEn}
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>

                        {side.evalData.specialNotes && (
                          <div className="px-3.5 py-2.5 bg-amber-50/70 dark:bg-amber-950/25 border-t border-amber-200/70 dark:border-amber-800/40 text-[11px]">
                            <span className="font-black text-amber-900 dark:text-amber-300 uppercase text-[9.5px] mr-1.5">
                              {tr('Special Expectations:', 'சிறப்பு எதிர்பார்ப்பு:')}
                            </span>
                            <span className="text-slate-700 dark:text-stone-300">{side.evalData.specialNotes}</span>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* ================================================================= */}
              {/* TAB 2: SIDE-BY-SIDE PROFILE & LIFESTYLE COMPARISON                */}
              {/* ================================================================= */}
              {activeTab === 'profile' && (
                <div className="space-y-4">
                  {profileSections.map((sec, sIdx) => (
                    <div
                      key={sIdx}
                      className="rounded-2xl border border-slate-200 dark:border-stone-700 bg-white dark:bg-[#1E1815] overflow-hidden shadow-2xs"
                    >
                      <div className="px-4 py-2.5 bg-slate-50 dark:bg-stone-900/80 border-b border-slate-200 dark:border-stone-700 font-black text-xs text-[#7A1A22] dark:text-amber-300 uppercase tracking-wider">
                        {isTa ? sec.titleTa : sec.titleEn}
                      </div>
                      <div className="overflow-x-auto">
                        <table className="w-full text-left text-xs min-w-[460px]">
                          <thead className="bg-slate-50/50 dark:bg-stone-900/40 text-[10.5px] text-slate-500 dark:text-stone-400 border-b border-slate-100 dark:border-stone-800">
                            <tr>
                              <th className="py-2 px-3 w-[28%]">{tr('Attribute', 'விவரம்')}</th>
                              <th className="py-2 px-3 w-[36%] text-indigo-700 dark:text-indigo-300">🤵 {boyDisplayName}</th>
                              <th className="py-2 px-3 w-[36%] text-pink-700 dark:text-pink-300">👰 {girlDisplayName}</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100 dark:divide-stone-800">
                            {sec.rows.map((r, rIdx) => (
                              <tr key={rIdx} className="hover:bg-amber-50/30 dark:hover:bg-stone-900/50">
                                <td className="py-2 px-3 font-bold text-slate-600 dark:text-stone-400">
                                  <div>{isTa ? r.labelTa : r.labelEn}</div>
                                  {r.badge && (
                                    <span className={`inline-block mt-0.5 text-[9px] font-black px-1.5 py-0.2 rounded-full ${
                                      r.badgeTone === 'rose'
                                        ? 'bg-rose-100 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300'
                                        : r.badgeTone === 'amber'
                                        ? 'bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300'
                                        : 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300'
                                    }`}>
                                      {r.badge}
                                    </span>
                                  )}
                                </td>
                                <td className="py-2 px-3 font-semibold text-slate-900 dark:text-stone-100">{r.boy}</td>
                                <td className="py-2 px-3 font-semibold text-slate-900 dark:text-stone-100">{r.girl}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* ================================================================= */}
              {/* TAB 3: SIDE-BY-SIDE HOROSCOPE COMPARISON (D1 & D9 + DASHA)        */}
              {/* ================================================================= */}
              {activeTab === 'horoscope' && (
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h4 className="font-black text-slate-900 dark:text-stone-100 text-xs sm:text-sm flex items-center gap-1.5">
                      <Compass className="w-4 h-4 text-[#7A1A22] dark:text-amber-400" />
                      <span>{tr('Side-by-Side Suddha Thirukanitha Charts (D1 Rasi & D9 Navamsa)', 'இருவரின் திருக்கணித ராசி (D1) & நவாம்சம் (D9) கட்டங்கள்')}</span>
                    </h4>
                    <div className="inline-flex rounded-xl border border-slate-200 dark:border-stone-700 bg-slate-100 dark:bg-stone-900 p-0.5 text-[11px] font-bold">
                      <button
                        type="button"
                        onClick={() => setChartStyle('south')}
                        className={`px-2.5 py-1 rounded-lg cursor-pointer ${
                          chartStyle === 'south' ? 'bg-[#7A1A22] text-white' : 'text-slate-600 dark:text-stone-300'
                        }`}
                      >
                        {tr('South Indian', 'தென்னிந்திய')}
                      </button>
                      <button
                        type="button"
                        onClick={() => setChartStyle('north')}
                        className={`px-2.5 py-1 rounded-lg cursor-pointer ${
                          chartStyle === 'north' ? 'bg-[#7A1A22] text-white' : 'text-slate-600 dark:text-stone-300'
                        }`}
                      >
                        {tr('North Indian', 'வடஇந்திய')}
                      </button>
                    </div>
                  </div>

                  {/* Dual D1 & D9 Charts */}
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                    {[
                      { label: `${tr('Groom', 'மணமகன்')}: ${boyDisplayName}`, horo: boyHoro, border: 'border-indigo-200 dark:border-indigo-800/50', accent: '#3730A3', bg: 'bg-indigo-50/40 dark:bg-indigo-950/20' },
                      { label: `${tr('Bride', 'மணமகள்')}: ${girlDisplayName}`, horo: girlHoro, border: 'border-pink-200 dark:border-pink-800/50', accent: '#9D174D', bg: 'bg-pink-50/40 dark:bg-pink-950/20' },
                    ].map((side, idx) => (
                      <div key={idx} className={`rounded-2xl border ${side.border} ${side.bg} p-4 space-y-3`}>
                        <div className="font-black text-xs text-slate-900 dark:text-stone-100 border-b border-slate-200/70 dark:border-stone-800 pb-1.5">
                          {side.label}
                        </div>
                        {side.horo ? (
                          <div className="grid grid-cols-2 gap-3 items-center justify-items-center">
                            <MiniKundliChart
                              title={tr('D1 Rasi Chart', 'ராசி கட்டம் (D1)')}
                              boxes={side.horo.d1Boxes}
                              isTa={isTa}
                              chartStyle={chartStyle}
                              accentColor={side.accent}
                            />
                            <MiniKundliChart
                              title={tr('D9 Navamsa', 'நவாம்சம் (D9)')}
                              boxes={side.horo.d9Boxes}
                              isTa={isTa}
                              chartStyle={chartStyle}
                              accentColor={side.accent}
                            />
                          </div>
                        ) : (
                          <div className="py-8 text-center text-slate-500 dark:text-stone-400 text-xs">
                            {tr('Date of Birth required to render D1/D9 chart.', 'கட்டம் வரைய பிறந்த தேதி தேவை.')}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>

                  {/* Astrological Vitals, 7th House & Current Dasha Comparison */}
                  <div className="rounded-2xl border border-slate-200 dark:border-stone-700 bg-white dark:bg-[#1E1815] overflow-hidden">
                    <div className="px-4 py-2.5 bg-amber-50/70 dark:bg-stone-900 border-b border-amber-200/70 dark:border-stone-700 font-black text-xs text-[#7A1A22] dark:text-amber-300 uppercase tracking-wider">
                      {tr('Astrological Vitals, 7th House & Running Dasha Comparison', 'ஜாதக முக்கிய விவரம், 7-ம் வீடு & நடப்பு தசை ஒப்பீடு')}
                    </div>
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-xs min-w-[460px]">
                        <thead className="bg-slate-50 dark:bg-stone-900/60 text-[10.5px] text-slate-500 border-b border-slate-200 dark:border-stone-800">
                          <tr>
                            <th className="py-2 px-3 w-[28%]">{tr('Astrological Factor', 'ஜோதிட அம்சம்')}</th>
                            <th className="py-2 px-3 w-[36%] text-indigo-700 dark:text-indigo-300">🤵 {boyDisplayName}</th>
                            <th className="py-2 px-3 w-[36%] text-pink-700 dark:text-pink-300">👰 {girlDisplayName}</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 dark:divide-stone-800">
                          {[
                            {
                              k: tr('Date / Time / Place', 'பிறந்த தேதி / நேரம் / ஊர்'),
                              b: [formatDobDDMMYYYY(boy.dob), boy.birthTime || boy.dobTime, boy.birthPlace || boy.dobPlace || boy.city].filter(Boolean).join(' • ') || '—',
                              g: [formatDobDDMMYYYY(girl.dob), girl.birthTime || girl.dobTime, girl.birthPlace || girl.dobPlace || girl.city].filter(Boolean).join(' • ') || '—',
                            },
                            {
                              k: tr('Lagna (Ascendant)', 'லக்னம்'),
                              b: boyHoro ? (isTa ? boyHoro.lagnaTa : boyHoro.lagnaEn) : (result.boy?.lagna || '—'),
                              g: girlHoro ? (isTa ? girlHoro.lagnaTa : girlHoro.lagnaEn) : (result.girl?.lagna || '—'),
                            },
                            {
                              k: tr('Moon Rasi', 'ராசி'),
                              b: boyHoro ? (isTa ? boyHoro.moonRasiTa : boyHoro.moonRasiEn) : boyRasi,
                              g: girlHoro ? (isTa ? girlHoro.moonRasiTa : girlHoro.moonRasiEn) : girlRasi,
                            },
                            {
                              k: tr('Janma Nakshatra & Pada', 'ஜன்ம நட்சத்திரம் & பாதம்'),
                              b: boyHoro ? (isTa ? boyHoro.nakshatraTa : boyHoro.nakshatraEn) : boyNak,
                              g: girlHoro ? (isTa ? girlHoro.nakshatraTa : girlHoro.nakshatraEn) : girlNak,
                            },
                            {
                              k: tr('Birth Dasha Balance', 'பிறப்பு திசை இருப்பு'),
                              b: boyHoro ? (isTa ? boyHoro.dashaBalanceTa : boyHoro.dashaBalanceEn) : (boy.dashaBalanceAtBirth || '—'),
                              g: girlHoro ? (isTa ? girlHoro.dashaBalanceTa : girlHoro.dashaBalanceEn) : (girl.dashaBalanceAtBirth || '—'),
                            },
                            {
                              k: tr('Current Running Dasha', 'நடப்பு தசை & புத்தி'),
                              b: boyHoro ? (isTa ? boyHoro.currentDashaTa : boyHoro.currentDashaEn) : '—',
                              g: girlHoro ? (isTa ? girlHoro.currentDashaTa : girlHoro.currentDashaEn) : '—',
                            },
                            {
                              k: tr('7th House (Kalathra Sthana)', '7-ம் வீடு (களத்திர ஸ்தானம்)'),
                              b: boyHoro ? `${isTa ? boyHoro.seventhRasiTa : boyHoro.seventhRasiEn} — ${isTa ? boyHoro.seventhOccupantsTa : boyHoro.seventhOccupantsEn}` : '—',
                              g: girlHoro ? `${isTa ? girlHoro.seventhRasiTa : girlHoro.seventhRasiEn} — ${isTa ? girlHoro.seventhOccupantsTa : girlHoro.seventhOccupantsEn}` : '—',
                            },
                            {
                              k: tr('Venus (Kalathra Karaka)', 'சுக்கிரன் நிலை'),
                              b: boyHoro ? (isTa ? boyHoro.venusTa : boyHoro.venusEn) : '—',
                              g: girlHoro ? (isTa ? girlHoro.venusTa : girlHoro.venusEn) : '—',
                            },
                            {
                              k: tr('Jupiter (Guru) Placement', 'குரு பகவான் நிலை'),
                              b: boyHoro ? (isTa ? boyHoro.jupiterTa : boyHoro.jupiterEn) : '—',
                              g: girlHoro ? (isTa ? girlHoro.jupiterTa : girlHoro.jupiterEn) : '—',
                            },
                            {
                              k: tr('Chevvai (Manglik) Status', 'செவ்வாய் தோஷ நிலை'),
                              b: isTa ? (result.chevvaiDoshaMatch?.boyDosha?.verdictTamil || result.chevvaiDoshaMatch?.boyDosha?.doshaLevel || '—') : (result.chevvaiDoshaMatch?.boyDosha?.verdict || result.chevvaiDoshaMatch?.boyDosha?.doshaLevel || '—'),
                              g: isTa ? (result.chevvaiDoshaMatch?.girlDosha?.verdictTamil || result.chevvaiDoshaMatch?.girlDosha?.doshaLevel || '—') : (result.chevvaiDoshaMatch?.girlDosha?.verdict || result.chevvaiDoshaMatch?.girlDosha?.doshaLevel || '—'),
                            },
                          ].map((row, idx) => (
                            <tr key={idx} className="hover:bg-amber-50/30 dark:hover:bg-stone-900/50">
                              <td className="py-2 px-3 font-bold text-slate-600 dark:text-stone-400">{row.k}</td>
                              <td className="py-2 px-3 font-semibold text-slate-900 dark:text-stone-100">{row.b}</td>
                              <td className="py-2 px-3 font-semibold text-slate-900 dark:text-stone-100">{row.g}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              )}

              {/* ================================================================= */}
              {/* TAB 4: ALL 14 DEEP MATCHMAKING PORTAL REPORTS                     */}
              {/* ================================================================= */}
              {activeTab === 'reports' && (
                <div className="space-y-3">
                  {/* Section Pill Switcher */}
                  <div className="flex flex-wrap gap-1.5">
                    <button
                      type="button"
                      onClick={() => setReportSection('all')}
                      className={`px-2.5 py-1.5 rounded-xl text-[11px] font-black border cursor-pointer transition-colors ${
                        reportSection === 'all'
                          ? 'bg-[#7A1A22] text-white border-[#7A1A22]'
                          : 'bg-white dark:bg-stone-900 text-slate-700 dark:text-stone-300 border-slate-200 dark:border-stone-700 hover:border-rose-300'
                      }`}
                    >
                      {tr('All 14 Reports', 'அனைத்து 14 ஆய்வுகள்')}
                    </button>
                    {DEEP_REPORTS.map((r) => {
                      const RIcon = r.icon;
                      const active = reportSection === r.id;
                      return (
                        <button
                          key={r.id}
                          type="button"
                          onClick={() => setReportSection(r.id)}
                          className={`px-2.5 py-1.5 rounded-xl text-[11px] font-bold border inline-flex items-center gap-1 cursor-pointer transition-colors ${
                            active
                              ? 'bg-rose-600 text-white border-rose-600'
                              : 'bg-white dark:bg-stone-900 text-slate-700 dark:text-stone-300 border-slate-200 dark:border-stone-700 hover:border-rose-300'
                          }`}
                        >
                          <RIcon className="w-3 h-3" />
                          <span>{r.label}</span>
                        </button>
                      );
                    })}
                  </div>

                  <Suspense fallback={<ReportLoader />}>
                    {reportSection === 'all' ? (
                      <div className="space-y-4">
                        {DEEP_REPORTS.map((r) => (
                          <div key={r.id}>{renderDeepReportCard(r.id)}</div>
                        ))}
                      </div>
                    ) : (
                      renderDeepReportCard(reportSection)
                    )}
                  </Suspense>
                </div>
              )}

              {/* ================================================================= */}
              {/* HIDDEN BRANDED A4 PRINT DOSSIER (USED BY printElementById)         */}
              {/* ================================================================= */}
              <div className="hidden print:block">
                <div id="printable-matrimony-comparison" className="p-4 bg-white text-slate-900 space-y-3 text-[10.5px]" style={{ fontFamily: "'Segoe UI', 'Nirmala UI', system-ui, sans-serif" }}>
                  <StandardPrintLetterhead user={user} isTa={isTa} borderClass="border-amber-700" compact />

                  <div className="text-center border-b-2 border-[#7A1A22] pb-2">
                    <div className="text-[10px] font-black uppercase tracking-widest text-[#7A1A22]">
                      {tr('MATRIMONY FULL COMPARISON & THIRUKANITHA HOROSCOPE MATCH DOSSIER', 'மேட்ரிமோனி முழு ஒப்பீடு & திருக்கணித ஜாதகப் பொருத்த அறிக்கை')}
                    </div>
                    <h2 className="text-lg font-black text-slate-900 mt-0.5">
                      {boyDisplayName} ♥ {girlDisplayName}
                    </h2>
                    <div className="text-[10px] font-semibold text-slate-600">
                      {tr('10 Poruthams', '10 பொருத்தம்')}: <strong>{poruthamPts}/{poruthamMax}</strong> • {tr('36 Gunas', '36 குணங்கள்')}: <strong>{score36}/36 ({pct36}%)</strong> • {tr('Mutual Expectations', 'எதிர்பார்ப்பு பொருத்தம்')}: <strong>{mutualExpectPct}%</strong>
                    </div>
                  </div>

                  {/* Print Profile Summary */}
                  <div>
                    <div className="font-black text-[10px] uppercase tracking-wider text-[#7A1A22] border-b border-amber-300 pb-0.5 mb-1.5">
                      1. {tr('Profile & Lifestyle Comparison', 'சுயவிவரம் & குடும்ப ஒப்பீடு')}
                    </div>
                    <table className="w-full border-collapse text-[9.5px]">
                      <thead>
                        <tr className="bg-slate-100 border border-slate-300">
                          <th className="p-1 text-left w-[26%]">{tr('Parameter', 'விவரம்')}</th>
                          <th className="p-1 text-left w-[37%]">{tr('Groom', 'மணமகன்')}: {boyDisplayName}</th>
                          <th className="p-1 text-left w-[37%]">{tr('Bride', 'மணமகள்')}: {girlDisplayName}</th>
                        </tr>
                      </thead>
                      <tbody>
                        {profileSections.flatMap((s) => s.rows).map((r, i) => (
                          <tr key={i} className="border border-slate-200">
                            <td className="p-1 font-bold text-slate-600">{isTa ? r.labelTa : r.labelEn}</td>
                            <td className="p-1">{r.boy}</td>
                            <td className="p-1">{r.girl}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  {/* Print Expectations Summary */}
                  <div>
                    <div className="font-black text-[10px] uppercase tracking-wider text-[#7A1A22] border-b border-amber-300 pb-0.5 mb-1.5">
                      2. {tr('Two-Way Partner Expectations Comparison', 'இருவழி எதிர்பார்ப்பு ஒப்பீடு')} (Groom→Bride: {groomExpectations.percentage}% • Bride→Groom: {brideExpectations.percentage}%)
                    </div>
                    <div className="grid grid-cols-2 gap-3 text-[9px]">
                      {[
                        { title: `${boyDisplayName} → ${girlDisplayName}`, data: groomExpectations },
                        { title: `${girlDisplayName} → ${boyDisplayName}`, data: brideExpectations },
                      ].map((side, si) => (
                        <div key={si} className="border border-slate-300 rounded p-1.5 space-y-1">
                          <div className="font-black text-slate-800 border-b border-slate-200 pb-0.5">
                            {side.title} ({side.data.percentage}%)
                          </div>
                          {side.data.items.map((it) => (
                            <div key={it.id} className="flex justify-between gap-1 border-b border-slate-100 pb-0.5">
                              <span><strong>{isTa ? it.labelTa : it.labelEn}:</strong> {it.expected} → {it.actual}</span>
                              <strong className="shrink-0">{it.status.toUpperCase()}</strong>
                            </div>
                          ))}
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Print D1 & D9 Charts */}
                  {(boyHoro || girlHoro) && (
                    <div className="break-inside-avoid">
                      <div className="font-black text-[10px] uppercase tracking-wider text-[#7A1A22] border-b border-amber-300 pb-0.5 mb-2">
                        3. {tr('Horoscope Charts (D1 Rasi & D9 Navamsa)', 'திருக்கணித ஜாதக கட்டங்கள் (D1 & D9)')}
                      </div>
                      <div className="grid grid-cols-2 gap-3">
                        {boyHoro && (
                          <div className="border border-slate-300 rounded p-2">
                            <div className="font-black text-[9.5px] text-center mb-1">{tr('Groom', 'மணமகன்')}: {boyDisplayName} ({boyNak} • {boyRasi})</div>
                            <div className="grid grid-cols-2 gap-2 justify-items-center">
                              <MiniKundliChart title="D1 Rasi" boxes={boyHoro.d1Boxes} isTa={isTa} chartStyle={chartStyle} accentColor="#1E3A8A" />
                              <MiniKundliChart title="D9 Navamsa" boxes={boyHoro.d9Boxes} isTa={isTa} chartStyle={chartStyle} accentColor="#1E3A8A" />
                            </div>
                          </div>
                        )}
                        {girlHoro && (
                          <div className="border border-slate-300 rounded p-2">
                            <div className="font-black text-[9.5px] text-center mb-1">{tr('Bride', 'மணமகள்')}: {girlDisplayName} ({girlNak} • {girlRasi})</div>
                            <div className="grid grid-cols-2 gap-2 justify-items-center">
                              <MiniKundliChart title="D1 Rasi" boxes={girlHoro.d1Boxes} isTa={isTa} chartStyle={chartStyle} accentColor="#881337" />
                              <MiniKundliChart title="D9 Navamsa" boxes={girlHoro.d9Boxes} isTa={isTa} chartStyle={chartStyle} accentColor="#881337" />
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  )}

                  {/* Print 10 Poruthams + Dosha Verdict */}
                  <div className="break-inside-avoid">
                    <div className="font-black text-[10px] uppercase tracking-wider text-[#7A1A22] border-b border-amber-300 pb-0.5 mb-1.5">
                      4. {tr('10 Tamil Poruthams, 36 Gunas & Dosha Verdict', '10 பொருத்தங்கள், 36 குணங்கள் & தோஷ முடிவு')}
                    </div>
                    <table className="w-full border-collapse text-[9.5px] mb-2">
                      <thead>
                        <tr className="bg-slate-100 border border-slate-300">
                          <th className="p-1 text-left">{tr('Porutham', 'பொருத்தம்')}</th>
                          <th className="p-1 text-left">{tr('Significance', 'முக்கியத்துவம்')}</th>
                          <th className="p-1 text-right">{tr('Status', 'நிலை')}</th>
                        </tr>
                      </thead>
                      <tbody>
                        {(result.tamilPoruthams?.poruthams || []).slice(0, 10).map((pt, i) => (
                          <tr key={i} className="border border-slate-200">
                            <td className="p-1 font-bold">{isTa ? (pt.nameTamil || pt.tamilName || pt.name) : pt.name}</td>
                            <td className="p-1">{isTa ? (pt.significanceTamil || pt.significance) : pt.significance}</td>
                            <td className="p-1 text-right font-bold">{isTa ? (pt.statusTamil || pt.status) : pt.status}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                    <div className="p-2 border border-amber-400 bg-amber-50/40 rounded text-[9.5px] space-y-0.5">
                      <div><strong>{tr('Chevvai Dosha:', 'செவ்வாய் தோஷம்:')}</strong> {isTa ? (result.chevvaiDoshaMatch?.verdictTamil || result.chevvaiDoshaMatch?.verdict) : result.chevvaiDoshaMatch?.verdict}</div>
                      {result.rahuKetuAnalysis?.doshaSamyam?.verdict && (
                        <div><strong>{tr('Rahu–Ketu:', 'ராகு-கேது:')}</strong> {result.rahuKetuAnalysis.doshaSamyam.verdict}</div>
                      )}
                      {result.dasaSandhiAnalysis?.verdictEn && (
                        <div><strong>{tr('Dasa Sandhi:', 'தசா சந்தி:')}</strong> {isTa ? (result.dasaSandhiAnalysis.verdictTa || result.dasaSandhiAnalysis.verdictEn) : result.dasaSandhiAnalysis.verdictEn}</div>
                      )}
                      <div><strong>{tr('Overall Verdict:', 'ஒட்டுமொத்த முடிவு:')}</strong> {isTa && result.tamilPoruthams?.verdictTamil ? result.tamilPoruthams.verdictTamil : result.overallVerdict}</div>
                    </div>
                  </div>
                </div>
              </div>
            </>
          ) : null}
        </div>

        {/* ACTION FOOTER */}
        <div className="px-4 sm:px-6 py-3 bg-slate-50 dark:bg-stone-900 border-t border-slate-200 dark:border-stone-800 flex flex-wrap items-center justify-between gap-2 shrink-0">
          <div className="flex flex-wrap items-center gap-2">
            {candidate && onSendInterest && (
              <button
                type="button"
                disabled={interestSent}
                onClick={() => onSendInterest(candidate)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer ${
                  interestSent
                    ? 'bg-emerald-100 text-emerald-800 cursor-default'
                    : 'bg-rose-600 hover:bg-rose-700 text-white shadow-xs'
                }`}
              >
                <Heart className="w-3.5 h-3.5" />
                <span>{interestSent ? tr('Interest Sent ✓', 'விருப்பம் அனுப்பப்பட்டது ✓') : tr('Send Interest', 'விருப்பம் அனுப்பு')}</span>
              </button>
            )}
            {candidate && onToggleShortlist && (
              <button
                type="button"
                onClick={() => onToggleShortlist(candidate)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold border inline-flex items-center gap-1.5 cursor-pointer ${
                  isShortlisted
                    ? 'bg-amber-100 border-amber-400 text-amber-900'
                    : 'bg-white dark:bg-stone-800 border-slate-300 dark:border-stone-700 text-slate-700 dark:text-stone-200 hover:border-amber-400'
                }`}
              >
                <Bookmark className="w-3.5 h-3.5" />
                <span>{isShortlisted ? tr('Shortlisted ✓', 'சேமிக்கப்பட்டது ✓') : tr('Shortlist', 'சேமி')}</span>
              </button>
            )}
            {candidate && onUnlockContact && (
              <button
                type="button"
                onClick={() => onUnlockContact(candidate)}
                className="px-3 py-1.5 rounded-xl text-xs font-bold border border-emerald-300 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Phone className="w-3.5 h-3.5" />
                <span>{tr('Contact', 'தொடர்பு')}</span>
              </button>
            )}
            {onBookConsultation && result && (
              <button
                type="button"
                onClick={() => onBookConsultation(candidate || girl, result)}
                className="px-3 py-1.5 rounded-xl text-xs font-bold bg-indigo-600 hover:bg-indigo-700 text-white inline-flex items-center gap-1.5 cursor-pointer shadow-xs"
              >
                <HeartHandshake className="w-3.5 h-3.5" />
                <span>{tr('Consult Astrologer', 'ஜோதிடர் ஆலோசனை')}</span>
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 rounded-xl border border-slate-300 dark:border-stone-700 bg-white dark:bg-stone-800 text-slate-700 dark:text-stone-200 text-xs font-bold hover:bg-slate-100 cursor-pointer"
          >
            {tr('Close', 'மூடு')}
          </button>
        </div>
      </div>
    </div>
  );

  return typeof document !== 'undefined' ? createPortal(modalNode, document.body) : modalNode;
}
