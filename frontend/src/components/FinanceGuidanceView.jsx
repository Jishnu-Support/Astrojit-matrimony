import React, { useMemo, useState, useEffect } from 'react';
import {
  TrendingUp, Wallet, ShieldAlert, Sparkles, Printer, CheckCircle2,
  BarChart3, Target, Layers, Clock, Calendar, Award, AlertTriangle,
  PieChart, Landmark, Coins, Building, LineChart, Compass, Orbit,
  XCircle
} from 'lucide-react';
import { RASHIS } from '../utils/thirukanithaEngine';
import { computeFinanceGuidanceAnalysis } from '../utils/financeGuidanceEngine';
import { printElementById } from '../utils/printHelper';
import { useAuth } from '../context/AuthContext';
import { formatDobDDMMYYYY } from '../utils/dateUtils';
import NorthIndianChartGrid from './NorthIndianChartGrid';
import GuidanceExtrasPanel from './GuidanceExtrasPanel';
import { GuidancePrintStyle, GuidancePrintHeader, GuidancePrintFooter } from './GuidancePrintHeader';
import TabDisclaimer from './TabDisclaimer';
import { useLang } from '../i18n';
import { SHORT_PLANET_KN, SHORT_RASI_KN } from '../utils/kannadaVedicLabels';

const SOUTH_CELLS = [
  { row: 0, col: 0, rasi: 11 },
  { row: 0, col: 1, rasi: 0 },
  { row: 0, col: 2, rasi: 1 },
  { row: 0, col: 3, rasi: 2 },
  { row: 1, col: 3, rasi: 3 },
  { row: 2, col: 3, rasi: 4 },
  { row: 3, col: 3, rasi: 5 },
  { row: 3, col: 2, rasi: 6 },
  { row: 3, col: 1, rasi: 7 },
  { row: 3, col: 0, rasi: 8 },
  { row: 2, col: 0, rasi: 9 },
  { row: 1, col: 0, rasi: 10 },
];

const SHORT_PLANET_TA = {
  lagna: 'லக்', sun: 'சூரி', moon: 'சந்', mars: 'செவ்', mercury: 'புத',
  jupiter: 'குரு', venus: 'சுக்', saturn: 'சனி', rahu: 'ராகு', ketu: 'கேது', mandi: 'மாந்',
};
const SHORT_PLANET_EN = {
  lagna: 'Asc', sun: 'Sun', moon: 'Moo', mars: 'Mar', mercury: 'Mer',
  jupiter: 'Jup', venus: 'Ven', saturn: 'Sat', rahu: 'Rah', ketu: 'Ket', mandi: 'Man',
};

const INSTRUMENT_ICONS = {
  mf_sip: LineChart,
  equity_delivery: TrendingUp,
  short_term_trading: BarChart3,
  gold_sgb: Coins,
  fd_debt: Landmark,
  real_estate: Building,
};

function FinanceSouthIndianChart({ title, subtitle, chartBoxes, lagnaRasi, highlights = {}, isTa }) {
  const { lang } = useLang() || {};
  const isKn = !isTa && lang === 'kn';
  const byRasi = useMemo(() => {
    const map = {};
    (chartBoxes || []).forEach((b) => {
      if (b && typeof b.rasi === 'number') map[b.rasi] = b.occupants || [];
    });
    return map;
  }, [chartBoxes]);

  const grid = Array.from({ length: 4 }, () => Array(4).fill(null));
  SOUTH_CELLS.forEach((c) => {
    grid[c.row][c.col] = c;
  });

  return (
    <div className="fin-chart-box bg-white dark:bg-[#1E1815] border border-amber-300/70 dark:border-amber-700/40 rounded-xl p-2.5 shadow-xs">
      <div className="fin-south-grid grid grid-cols-4 border border-amber-700/50 dark:border-amber-600/40 rounded-lg overflow-hidden text-[10px]">
        {grid.map((rowArr, rIdx) =>
          rowArr.map((cell, cIdx) => {
            if (!cell) {
              if (rIdx === 1 && cIdx === 1) {
                return (
                  <div
                    key={`${rIdx}-${cIdx}`}
                    className="mg-chart-center col-span-2 row-span-2 flex flex-col items-center justify-center text-center p-2 bg-gradient-to-br from-emerald-50/60 via-amber-50/70 to-white dark:from-[#261E19] dark:to-[#1C1613] border border-amber-700/30"
                  >
                    <span className="font-black text-xs text-[#7A1A22] dark:text-amber-300">{title}</span>
                    <span className="text-[9.5px] font-semibold text-stone-500 dark:text-stone-400 mt-0.5 leading-tight">{subtitle}</span>
                  </div>
                );
              }
              return null;
            }
            const occ = byRasi[cell.rasi] || [];
            const isAsc = cell.rasi === lagnaRasi;
            const hlTag = highlights[cell.rasi] || (isAsc ? '1H' : '');
            const cellTone = highlights[cell.rasi]
              ? 'bg-emerald-50/80 dark:bg-emerald-950/30'
              : isAsc
              ? 'bg-amber-50/80 dark:bg-amber-950/25'
              : '';
            return (
              <div
                key={`${rIdx}-${cIdx}`}
                className={`fin-south-cell min-h-[56px] p-1 border border-amber-700/30 dark:border-amber-600/30 flex flex-col justify-between ${cellTone}`}
              >
                <div className="flex flex-wrap gap-0.5">
                  {occ.map((p, idx) => {
                    const pid = typeof p === 'string' ? p : p.id;
                    const label = isTa
                      ? (SHORT_PLANET_TA[pid] || pid)
                      : isKn
                      ? (SHORT_PLANET_KN[pid] || pid)
                      : (SHORT_PLANET_EN[pid] || pid);
                    const isLagna = pid === 'lagna';
                    return (
                      <span
                        key={idx}
                        className={`px-1 rounded text-[9px] font-bold ${
                          isLagna ? 'bg-[#7A1A22] text-amber-100' : 'text-slate-900 dark:text-stone-100'
                        }`}
                      >
                        {label}
                      </span>
                    );
                  })}
                </div>
                <div className="flex items-center justify-between text-[8px] font-bold text-stone-500 dark:text-stone-400">
                  <span className={hlTag ? 'text-emerald-700 dark:text-emerald-300 font-black' : ''}>{hlTag}</span>
                  <span data-no-translate="true">
                    {isTa ? RASHIS[cell.rasi]?.ta?.slice(0, 3) : isKn ? SHORT_RASI_KN[cell.rasi] : RASHIS[cell.rasi]?.en?.slice(0, 3)}
                  </span>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}

export default function FinanceGuidanceView({ horoscope, birthData, lang = 'en' }) {
  const { user } = useAuth();
  const isTa = lang === 'ta';
  const [chartStyleOverride, setChartStyleOverride] = useState(null);
  const chartStyle = chartStyleOverride || birthData?.chartStyle || 'south';
  const setChartStyle = setChartStyleOverride;
  const [isCalculated, setIsCalculated] = useState(false);

  useEffect(() => {
    const onCalc = (ev) => setIsCalculated(Boolean(ev?.detail?.ready));
    window.addEventListener('astrojit:guidance-calculated', onCalc);
    return () => window.removeEventListener('astrojit:guidance-calculated', onCalc);
  }, []);

  const analysis = useMemo(
    () => computeFinanceGuidanceAnalysis(horoscope, birthData),
    [horoscope, birthData]
  );

  const hasMandatoryBirthDetails =
    Boolean(String(birthData?.name || '').trim()) &&
    Boolean(String(birthData?.dob || '').trim()) &&
    Boolean((birthData?.dobTime || birthData?.tob || birthData?.time || birthData?.birthTime || birthData?.timeState?.hour || '').toString().trim()) &&
    Boolean((birthData?.city || birthData?.placeName || birthData?.place || birthData?.birthPlace || birthData?.pob || '').toString().trim());

  if (!isCalculated || !hasMandatoryBirthDetails || !horoscope || !analysis) {
    return (
      <div className="bg-white dark:bg-[#1E1815] border border-amber-200 dark:border-stone-700 rounded-2xl p-8 text-center space-y-2.5">
        <TrendingUp className="w-10 h-10 text-emerald-600 mx-auto" />
        <h3 className="text-sm font-black text-slate-900 dark:text-stone-100">
          {isTa
            ? 'நிதி & முதலீட்டு வழிகாட்டுதல் (பங்குச் சந்தை, மியூச்சுவல் ஃபண்ட் & தங்கம்)'
            : 'Vedic Finance & Investment Guidance Dossier (Share Market, Mutual Funds & Wealth Timing)'}
        </h3>
        <p className="text-xs text-slate-500 dark:text-stone-400 max-w-lg mx-auto leading-relaxed">
          {isTa
            ? 'முழு பெயர், பிறந்த தேதி, பிறந்த நேரம் மற்றும் பிறந்த ஊரை கட்டாயம் உள்ளிட்டு, "நிதி & முதலீட்டு வழிகாட்டல் கணிக்க" பொத்தானைக் கிளிக் செய்த பின்னரே சாதகங்கள், எதிர்மறை எச்சரிக்கைகள், தசா/கோச்சார நேரம் & 14-நாள் சுப முதலீட்டு அட்டவணை காண்பிக்கப்படும்.'
            : 'Enter mandatory Full Name, Date of Birth, Birth Time, and Birth City / Place above, then click "Calculate Finance Guidance" to generate your balanced Positives & Negatives Investment Suitability, Sector Affinity, Dasha/Transit Timing & 14-Day Auspicious Calendar.'}
        </p>
      </div>
    );
  }

  const nativeName = birthData?.name || horoscope?.summary?.name || 'Native';
  const handlePrint = () => {
    const safeName = String(nativeName).replace(/\s+/g, '_');
    printElementById('printable-finance-guidance', `${safeName}_Finance_Investment_Guidance_A4`, {
      pageSize: 'A4 portrait',
      pageMargin: '10mm 9mm',
      printType: 'finance',
    });
  };

  const d1Highlights = {
    [analysis.h2.rasiIdx]: '2H',
    [analysis.h5.rasiIdx]: '5H',
    [analysis.h9.rasiIdx]: '9H',
    [analysis.h11.rasiIdx]: '11H',
  };
  const d4Highlights = {
    [analysis.d4House4Rasi]: '4H',
  };

  const bestDaysList = analysis.next14Days.filter((d) => d.rating === 'best');
  const avoidDaysList = analysis.next14Days.filter((d) => d.rating === 'avoid');

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <div className="bg-white dark:bg-[#1E1815] border border-emerald-200/80 dark:border-emerald-800/40 rounded-2xl p-3.5 shadow-xs flex flex-wrap items-center justify-between gap-2 no-print">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-emerald-600 to-[#7A1A22] text-amber-50 flex items-center justify-center shadow-xs">
            <TrendingUp className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-xs sm:text-sm font-black text-slate-900 dark:text-stone-100">
              {isTa ? 'வேத நிதி & முதலீட்டு வழிகாட்டுதல் அறிக்கை (D1, D2 ஹோரை & D4)' : 'Vedic Finance & Investment Guidance Dossier (D1, D2 Hora & D4)'}
            </h3>
            <p className="text-[11px] text-slate-500 dark:text-stone-400">
              {nativeName} • {formatDobDDMMYYYY(birthData?.dob || horoscope?.summary?.dob)} •{' '}
              {isTa ? analysis.archetypeTa : analysis.archetypeEn}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <div className="inline-flex rounded-lg border border-amber-300 dark:border-stone-700 overflow-hidden text-[11px] font-bold">
            <button
              type="button"
              onClick={() => setChartStyle('south')}
              className={`px-2.5 py-1 cursor-pointer ${chartStyle === 'south' ? 'bg-[#7A1A22] text-amber-100' : 'bg-white dark:bg-stone-900 text-slate-600 dark:text-stone-300'}`}
            >
              {isTa ? 'தென்னிந்திய' : 'South'}
            </button>
            <button
              type="button"
              onClick={() => setChartStyle('north')}
              className={`px-2.5 py-1 cursor-pointer ${chartStyle === 'north' ? 'bg-[#7A1A22] text-amber-100' : 'bg-white dark:bg-stone-900 text-slate-600 dark:text-stone-300'}`}
            >
              {isTa ? 'வடஇந்திய' : 'North'}
            </button>
          </div>
          <button
            type="button"
            onClick={handlePrint}
            className="px-3.5 py-1.5 rounded-xl bg-gradient-to-r from-[#7A1A22] to-[#99222C] hover:brightness-110 text-amber-100 text-xs font-bold flex items-center gap-1.5 shadow-sm cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>{isTa ? 'A4 அச்சிடு' : 'Print A4 Report'}</span>
          </button>
        </div>
      </div>

      {/* PRINTABLE DOSSIER */}
      <div id="printable-finance-guidance" className="space-y-4">
        <GuidancePrintStyle printId="printable-finance-guidance" isTa={isTa} />
        <style>{`
          @media print {
            #printable-finance-guidance {
              font-size: 9.25px !important;
              line-height: 1.32 !important;
            }
            #printable-finance-guidance > * + * {
              margin-top: 8px !important;
            }
            /* Multi-card flowing sections: drop outer box border so no broken open-ended "|   |" border ever hangs across a page break */
            #printable-finance-guidance div.fin-print-flow.rounded-2xl {
              border: none !important;
              padding: 0 !important;
              margin-top: 6px !important;
              margin-bottom: 10px !important;
              background: transparent !important;
              break-inside: auto !important;
              page-break-inside: auto !important;
            }
            #printable-finance-guidance h4 {
              break-after: avoid !important;
              page-break-after: avoid !important;
              font-size: 11px !important;
              color: #7A1A22 !important;
              border-bottom: 1.5px solid #7A1A22 !important;
              padding-bottom: 3px !important;
              margin-bottom: 6px !important;
            }
            #printable-finance-guidance h5 {
              break-after: avoid !important;
              page-break-after: avoid !important;
              font-size: 10px !important;
              color: #111827 !important;
              margin-bottom: 4px !important;
            }
            #printable-finance-guidance .fin-print-card,
            #printable-finance-guidance .fin-chart-box,
            #printable-finance-guidance .fin-north-box,
            #printable-finance-guidance .fin-print-block {
              break-inside: avoid !important;
              page-break-inside: avoid !important;
            }
            /* Higher specificity (1,2,1) so Finance print grids ALWAYS override GuidancePrintStyle's (1,2,0) .grid.md:grid-cols-2 / .sm:grid-cols-2 */
            #printable-finance-guidance div.fin-print-stack.grid {
              display: block !important;
              grid-template-columns: none !important;
            }
            #printable-finance-guidance div.fin-print-stack.grid > * + * {
              margin-top: 10px !important;
            }
            #printable-finance-guidance div.fin-print-2col,
            #printable-finance-guidance div.fin-print-2col.grid {
              display: grid !important;
              grid-template-columns: repeat(2, minmax(0, 1fr)) !important;
              gap: 6px !important;
              align-items: stretch !important;
            }
            #printable-finance-guidance div.fin-print-3col,
            #printable-finance-guidance div.fin-print-3col.grid {
              display: grid !important;
              grid-template-columns: repeat(3, minmax(0, 1fr)) !important;
              gap: 6px !important;
              align-items: stretch !important;
            }
            #printable-finance-guidance div.fin-print-4col,
            #printable-finance-guidance div.fin-print-4col.grid {
              display: grid !important;
              grid-template-columns: repeat(4, minmax(0, 1fr)) !important;
              gap: 5px !important;
              align-items: stretch !important;
            }
            #printable-finance-guidance div.fin-print-7col,
            #printable-finance-guidance div.fin-print-7col.grid {
              display: grid !important;
              grid-template-columns: repeat(7, minmax(0, 1fr)) !important;
              gap: 4px !important;
              align-items: stretch !important;
            }
            /* Eliminate space-y-* vertical stagger inside print grids */
            #printable-finance-guidance div.fin-print-2col > *,
            #printable-finance-guidance div.fin-print-3col > *,
            #printable-finance-guidance div.fin-print-4col > *,
            #printable-finance-guidance div.fin-print-7col > * {
              margin-top: 0 !important;
              margin-bottom: 0 !important;
            }
            /* Compact 3-up South & North Indian charts so D1 + D2 + D4 fit side-by-side cleanly */
            #printable-finance-guidance .fin-chart-box {
              padding: 3px !important;
              margin-bottom: 0 !important;
              border: 1px solid #44403C !important;
            }
            #printable-finance-guidance .fin-south-grid {
              border: 1px solid #1F2937 !important;
              font-size: 7.5px !important;
            }
            #printable-finance-guidance .fin-south-cell {
              min-height: 36px !important;
              padding: 2px !important;
              border: 0.6px solid #57534E !important;
            }
            #printable-finance-guidance .fin-south-cell span {
              font-size: 7.5px !important;
              line-height: 1.1 !important;
            }
            #printable-finance-guidance .fin-north-box {
              width: 100% !important;
              max-width: 205px !important;
              height: 205px !important;
              padding: 2px !important;
              margin: 0 auto !important;
              border: 1px solid #1F2937 !important;
            }
            #printable-finance-guidance .fin-day-cell {
              padding: 3px 4px !important;
              margin-bottom: 0 !important;
              font-size: 7.5px !important;
            }
            #printable-finance-guidance .fin-alloc-bar {
              height: 14px !important;
              border: 1px solid #1F2937 !important;
              border-radius: 4px !important;
              overflow: hidden !important;
              display: flex !important;
              -webkit-print-color-adjust: exact !important;
              print-color-adjust: exact !important;
            }
            #printable-finance-guidance .fin-alloc-bar .fin-alloc-seg {
              border-right: 1px solid #FFFFFF !important;
              font-size: 8.5px !important;
              font-weight: 800 !important;
              color: #FFFFFF !important;
              -webkit-print-color-adjust: exact !important;
              print-color-adjust: exact !important;
            }
            #printable-finance-guidance .fin-alloc-bar .fin-alloc-seg:last-child {
              border-right: none !important;
            }
            #printable-finance-guidance .fin-day-cell .fin-day-best-tag {
              background: #ECFDF5 !important;
              color: #065F46 !important;
              border: 1px solid #059669 !important;
            }
            #printable-finance-guidance .fin-day-cell .fin-day-avoid-tag {
              background: #FEF2F2 !important;
              color: #991B1B !important;
              border: 1px solid #DC2626 !important;
            }
            #printable-finance-guidance .fin-day-cell .fin-day-neutral-tag {
              background: #F3F4F6 !important;
              color: #374151 !important;
              border: 1px solid #9CA3AF !important;
            }
            /* Preserve clear Positive (dark green) vs Negative (dark red) ink contrast in print */
            #printable-finance-guidance .fin-pos-text {
              color: #065F46 !important;
            }
            #printable-finance-guidance .fin-neg-text {
              color: #991B1B !important;
            }
            /* Crisp uniform card padding inside print grids */
            #printable-finance-guidance div.fin-print-2col > .rounded-xl,
            #printable-finance-guidance div.fin-print-3col > .rounded-xl,
            #printable-finance-guidance div.fin-print-4col > .rounded-xl,
            #printable-finance-guidance div.fin-print-7col > .rounded-xl {
              margin-top: 0 !important;
              margin-bottom: 0 !important;
              padding: 5px 7px !important;
              border: 1px solid #78716C !important;
              border-radius: 2px !important;
              break-inside: avoid !important;
              page-break-inside: avoid !important;
            }
            #printable-finance-guidance .fin-print-hero {
              padding: 8px 10px !important;
              margin-bottom: 8px !important;
            }
          }
        `}</style>
        <GuidancePrintHeader
          birthData={birthData}
          horoscope={horoscope}
          user={user}
          isTa={isTa}
          titleEn="VEDIC FINANCE & INVESTMENT GUIDANCE REPORT (D1, D2 & D4)"
          titleTa="வேத ஜோதிட நிதி & முதலீட்டு வழிகாட்டுதல் அறிக்கை (D1, D2 ஹோரை & D4)"
        />

        {/* SECTION 1: EXECUTIVE WEALTH & INVESTMENT READINESS HEADER (STRENGTH + PRIMARY RISK) */}
        <div className="fin-print-hero bg-gradient-to-br from-[#0E3A2F] via-[#1B4332] to-[#7A1A22] text-amber-50 rounded-2xl p-4 sm:p-5 shadow-md space-y-3 break-inside-avoid">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="space-y-1">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-amber-400/20 border border-amber-300/40 text-amber-200 text-[10px] font-black uppercase tracking-wider">
                <Sparkles className="w-3 h-3" />
                {isTa ? '1. முதலீட்டுத் தகுதி, பலம் & முதன்மை ஆபத்து' : '1. Executive Wealth Readiness & Primary Risk'}
              </span>
              <h2 className="text-base sm:text-lg font-black text-white">
                {isTa ? analysis.archetypeTa : analysis.archetypeEn}
              </h2>
              <p className="text-[11px] text-emerald-100/90 max-w-2xl">
                {isTa
                  ? `இந்து லக்னம்: ${analysis.induRasiTa} (${analysis.induLordTa}) • யோகி கிரகம்: ${analysis.yogiPlanetTa} • 11-ம் லாப பரல்கள்: ${analysis.h11.bindus} SAV`
                  : `Indu Lagna (Wealth Point): ${analysis.induRasiEn} (Lord: ${analysis.induLordEn}) • Yogi Planet: ${analysis.yogiPlanetEn} • 11H Gains: ${analysis.h11.bindus} SAV`}
              </p>
            </div>
            <div className="bg-black/25 border border-amber-300/35 rounded-2xl px-4 py-2.5 text-center min-w-[130px]">
              <div className="text-[10px] uppercase tracking-wider font-bold text-amber-200">
                {isTa ? 'செல்வக் குறியீடு' : 'Wealth Index'}
              </div>
              <div className="text-2xl font-black text-amber-300">{analysis.overallScore}%</div>
            </div>
          </div>

          {/* 4 Balanced KPIs (3 Signals + #1 Primary Financial Vulnerability) */}
          <div className="fin-print-4col grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 pt-1 text-[11px]">
            <div className="bg-white/10 border border-white/15 rounded-xl p-2.5">
              <div className="text-[10px] font-bold uppercase text-amber-200/90">
                {isTa ? 'பங்குச் சந்தை / ஊகத் தகுதி' : 'Speculation Readiness'}
              </div>
              <div className="font-black text-white mt-0.5">
                {isTa ? analysis.speculationReadiness.ta : analysis.speculationReadiness.en}
              </div>
            </div>
            <div className="bg-white/10 border border-white/15 rounded-xl p-2.5">
              <div className="text-[10px] font-bold uppercase text-amber-200/90">
                {isTa ? 'நடப்பு தசா–புக்தி சமிக்ஞை' : 'Active Dasha Signal'}
              </div>
              <div className="font-black text-white mt-0.5">
                {isTa ? analysis.activeDashaSignal.ta : analysis.activeDashaSignal.en}
              </div>
            </div>
            <div className="bg-white/10 border border-white/15 rounded-xl p-2.5">
              <div className="text-[10px] font-bold uppercase text-amber-200/90">
                {isTa ? 'இன்றைய சந்தை மதிப்பீடு' : "Today's Timing Rating"}
              </div>
              <div className="font-black text-white mt-0.5">
                {isTa ? analysis.todayRatingBadge.ta : analysis.todayRatingBadge.en}
              </div>
            </div>
            <div className="bg-rose-950/55 border border-rose-300/40 rounded-xl p-2.5">
              <div className="text-[10px] font-bold uppercase text-rose-200">
                {isTa ? 'முதன்மை நிதி ஆபத்து (−)' : 'Primary Vulnerability (−)'}
              </div>
              <div className="font-black text-rose-100 mt-0.5">
                {isTa ? analysis.primaryWeaknessTa : analysis.primaryWeaknessEn}
              </div>
            </div>
          </div>
        </div>

        {/* SECTION 2: D1 RASI + D2 HORA + D4 CHATURTHAMSA CHARTS + FULL POSITIVE & NEGATIVE READINGS */}
        <div className="fin-print-flow bg-white dark:bg-[#1E1815] border border-slate-200 dark:border-stone-700 rounded-2xl p-4 sm:p-5 shadow-xs space-y-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 dark:border-stone-800 pb-2">
            <h4 className="font-black text-sm text-slate-900 dark:text-stone-100 flex items-center gap-2">
              <Layers className="w-4 h-4 text-emerald-600" />
              <span>
                {isTa
                  ? '2. ஜாதகக் கட்டம் (D1 ராசி) + D2 ஹோரை (செல்வம்) + D4 சதுர்த்தாம்சம் (சொத்து)'
                  : '2. Birth Chart (D1 Rasi) + D2 Hora (Wealth) + D4 Chaturthamsa (Fixed Assets)'}
              </span>
            </h4>
            <span className="text-[10.5px] font-bold text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/40 px-2.5 py-0.5 rounded-full border border-emerald-200 dark:border-emerald-800/50">
              {isTa
                ? `D2 சூரிய ஹோரை: ${analysis.sunHoraCount} • சந்திர ஹோரை: ${analysis.moonHoraCount}`
                : `D2 Sun Hora (Leo): ${analysis.sunHoraCount} • Moon Hora (Cancer): ${analysis.moonHoraCount}`}
            </span>
          </div>

          <div className="fin-print-3col grid grid-cols-1 lg:grid-cols-3 gap-3">
            {chartStyle === 'north' ? (
              <>
                <div className="fin-north-box w-full max-w-[310px] mx-auto aspect-square border-2 border-amber-900/35 dark:border-amber-700/50 rounded-xl bg-white dark:bg-[#1A1412] p-1.5 flex items-center justify-center overflow-hidden">
                  <NorthIndianChartGrid
                    centerTitle={isTa ? 'D1 ராசி' : 'D1 Rasi'}
                    centerSub={isTa ? '2, 5, 9, 11H' : 'Wealth Houses'}
                    chartData={analysis.d1Boxes}
                    lagnaRasi={analysis.lagnaRasi}
                    isTamil={isTa}
                    fitHeight={true}
                  />
                </div>
                <div className="fin-north-box w-full max-w-[310px] mx-auto aspect-square border-2 border-amber-900/35 dark:border-amber-700/50 rounded-xl bg-white dark:bg-[#1A1412] p-1.5 flex items-center justify-center overflow-hidden">
                  <NorthIndianChartGrid
                    centerTitle={isTa ? 'D2 ஹோரை' : 'D2 Hora'}
                    centerSub={isTa ? 'சிம்மம் / கடகம்' : 'Sun / Moon Hora'}
                    chartData={analysis.d2Boxes}
                    lagnaRasi={analysis.d2LagnaRasi}
                    isTamil={isTa}
                    fitHeight={true}
                  />
                </div>
                <div className="fin-north-box w-full max-w-[310px] mx-auto aspect-square border-2 border-amber-900/35 dark:border-amber-700/50 rounded-xl bg-white dark:bg-[#1A1412] p-1.5 flex items-center justify-center overflow-hidden">
                  <NorthIndianChartGrid
                    centerTitle={isTa ? 'D4 சதுர்த்தாம்சம்' : 'D4 Chaturthamsa'}
                    centerSub={isTa ? 'சொத்து & நிலம்' : 'Assets & Property'}
                    chartData={analysis.d4Boxes}
                    lagnaRasi={analysis.d4LagnaRasi}
                    isTamil={isTa}
                    fitHeight={true}
                  />
                </div>
              </>
            ) : (
              <>
                <FinanceSouthIndianChart
                  title={isTa ? 'D1 ராசி' : 'D1 Rasi'}
                  subtitle={isTa ? '2, 5, 9, 11 தன வீடுகள்' : '2H, 5H, 9H & 11H'}
                  chartBoxes={analysis.d1Boxes}
                  lagnaRasi={analysis.lagnaRasi}
                  highlights={d1Highlights}
                  isTa={isTa}
                />
                <FinanceSouthIndianChart
                  title={isTa ? 'D2 ஹோரை' : 'D2 Hora'}
                  subtitle={isTa ? 'கடகம் / சிம்மம் மட்டும்' : 'Cancer & Leo Only'}
                  chartBoxes={analysis.d2Boxes}
                  lagnaRasi={analysis.d2LagnaRasi}
                  highlights={{ 3: 'Moon', 4: 'Sun' }}
                  isTa={isTa}
                />
                <FinanceSouthIndianChart
                  title={isTa ? 'D4 சதுர்த்தாம்சம்' : 'D4 Chaturthamsa'}
                  subtitle={isTa ? 'சொத்து & நிலம் (4H)' : 'Assets & Property (4H)'}
                  chartBoxes={analysis.d4Boxes}
                  lagnaRasi={analysis.d4LagnaRasi}
                  highlights={d4Highlights}
                  isTa={isTa}
                />
              </>
            )}
          </div>

          {/* Balanced Positives & Negatives Breakdown for ALL 3 Charts (D1, D2 Hora & D4 Chaturthamsa) */}
          <div className="fin-print-3col grid grid-cols-1 lg:grid-cols-3 gap-2.5 text-[10.5px]">
            <div className="fin-print-card p-3 rounded-xl bg-slate-50/80 dark:bg-stone-900 border border-slate-200 dark:border-stone-700 space-y-1.5">
              <div className="font-black text-xs text-[#7A1A22] dark:text-amber-300">
                {isTa ? 'D1 ராசி தனப் பலன்' : 'D1 Rasi Wealth Reading'}
              </div>
              <p className="fin-pos-text text-emerald-800 dark:text-emerald-300 leading-relaxed">
                <strong>+ {isTa ? 'சாதகம்:' : 'Positive:'}</strong> {isTa ? analysis.d1PositiveTa : analysis.d1PositiveEn}
              </p>
              <p className="fin-neg-text text-rose-800 dark:text-rose-300 leading-relaxed">
                <strong>− {isTa ? 'எதிர்மறை:' : 'Negative:'}</strong> {isTa ? analysis.d1NegativeTa : analysis.d1NegativeEn}
              </p>
            </div>

            <div className="fin-print-card p-3 rounded-xl bg-slate-50/80 dark:bg-stone-900 border border-slate-200 dark:border-stone-700 space-y-1.5">
              <div className="font-black text-xs text-[#7A1A22] dark:text-amber-300">
                {isTa ? 'D2 ஹோரை செல்வப் பலன்' : 'D2 Hora Wealth Reading'}
              </div>
              <p className="fin-pos-text text-emerald-800 dark:text-emerald-300 leading-relaxed">
                <strong>+ {isTa ? 'சாதகம்:' : 'Positive:'}</strong> {isTa ? analysis.d2PositiveTa : analysis.d2PositiveEn}
              </p>
              <p className="fin-neg-text text-rose-800 dark:text-rose-300 leading-relaxed">
                <strong>− {isTa ? 'எதிர்மறை:' : 'Negative:'}</strong> {isTa ? analysis.d2NegativeTa : analysis.d2NegativeEn}
              </p>
            </div>

            <div className="fin-print-card p-3 rounded-xl bg-slate-50/80 dark:bg-stone-900 border border-slate-200 dark:border-stone-700 space-y-1.5">
              <div className="font-black text-xs text-[#7A1A22] dark:text-amber-300">
                {isTa ? `D4 சதுர்த்தாம்சம் (சொத்து — ${analysis.d4AssetStrength}%)` : `D4 Chaturthamsa Reading (Assets — ${analysis.d4AssetStrength}%)`}
              </div>
              <p className="fin-pos-text text-emerald-800 dark:text-emerald-300 leading-relaxed">
                <strong>+ {isTa ? 'சாதகம்:' : 'Positive:'}</strong> {isTa ? analysis.d4PositiveTa : analysis.d4PositiveEn}
              </p>
              <p className="fin-neg-text text-rose-800 dark:text-rose-300 leading-relaxed">
                <strong>− {isTa ? 'எதிர்மறை:' : 'Negative:'}</strong> {isTa ? analysis.d4NegativeTa : analysis.d4NegativeEn}
              </p>
            </div>
          </div>
        </div>

        {/* SECTION 3: 6-INSTRUMENT INVESTMENT SUITABILITY MATRIX (POSITIVES + DOWNSIDE RISKS) */}
        <div className="fin-print-flow bg-white dark:bg-[#1E1815] border border-slate-200 dark:border-stone-700 rounded-2xl p-4 sm:p-5 shadow-xs space-y-3">
          <h4 className="font-black text-sm text-slate-900 dark:text-stone-100 flex items-center gap-2 border-b border-slate-100 dark:border-stone-800 pb-2">
            <Target className="w-4 h-4 text-emerald-600" />
            <span>
              {isTa
                ? '3. 6-வகை முதலீட்டுப் பொருத்த மதிப்பீடு — சாதகங்கள் (+) & ஆபத்துகள் (−)'
                : '3. 6-Instrument Investment Suitability Matrix — Strengths (+) & Downside Risks (−)'}
            </span>
          </h4>
          <div className="fin-print-2col grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {analysis.instruments.map((inst) => {
              const Icon = INSTRUMENT_ICONS[inst.id] || Wallet;
              const badgeCls = inst.tier.id === 'good'
                ? 'bg-emerald-600 text-white'
                : inst.tier.id === 'moderate'
                ? 'bg-amber-500 text-slate-950'
                : 'bg-rose-600 text-white';
              const barCls = inst.tier.id === 'good'
                ? 'bg-emerald-500'
                : inst.tier.id === 'moderate'
                ? 'bg-amber-500'
                : 'bg-rose-500';
              return (
                <div
                  key={inst.id}
                  className={`p-3.5 rounded-xl border space-y-2 ${
                    inst.tier.id === 'caution'
                      ? 'bg-rose-50/50 dark:bg-rose-950/20 border-rose-200 dark:border-rose-800/60'
                      : inst.tier.id === 'good'
                      ? 'bg-emerald-50/45 dark:bg-emerald-950/15 border-emerald-200 dark:border-emerald-800/50'
                      : 'bg-slate-50/70 dark:bg-stone-900/70 border-slate-200 dark:border-stone-700'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <div className="w-7 h-7 rounded-lg bg-white dark:bg-stone-800 border border-slate-200 dark:border-stone-700 flex items-center justify-center shrink-0">
                        <Icon className="w-3.5 h-3.5 text-[#7A1A22] dark:text-amber-400" />
                      </div>
                      <h5 className="font-black text-xs text-slate-900 dark:text-stone-100 leading-snug">
                        {isTa ? inst.titleTa : inst.titleEn}
                      </h5>
                    </div>
                    <span className="text-sm font-black text-slate-900 dark:text-amber-300 shrink-0">
                      {inst.score}%
                    </span>
                  </div>

                  <div className="guidance-bar-track w-full h-1.5 rounded-full bg-slate-200 dark:bg-stone-800 overflow-hidden">
                    <div className={`guidance-bar-fill h-full rounded-full ${barCls}`} style={{ width: `${inst.score}%` }} />
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className={`px-2 py-0.5 rounded-full text-[9.5px] font-black ${badgeCls}`}>
                      {isTa ? inst.tier.ta : inst.tier.en}
                    </span>
                  </div>

                  <div className="space-y-1.5 text-[10.5px] leading-relaxed">
                    <p className="fin-pos-text text-emerald-900 dark:text-emerald-300">
                      <strong>+ {isTa ? 'பலம்:' : 'Positive:'}</strong> {isTa ? inst.reasonTa : inst.reasonEn}
                    </p>
                    <p className="fin-neg-text text-rose-900 dark:text-rose-300">
                      <strong>− {isTa ? 'எதிர்மறை / ஆபத்து:' : 'Risk / Negative:'}</strong> {isTa ? inst.negativeTa : inst.negativeEn}
                    </p>
                  </div>

                  <div className="text-[9.5px] font-semibold text-slate-500 dark:text-stone-400 pt-1 border-t border-slate-200/60 dark:border-stone-800">
                    {isTa ? inst.driversTa : inst.driversEn}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* SECTION 4: CORE WEALTH HOUSES BREAKDOWN (POSITIVES & NEGATIVES PER HOUSE) */}
        <div className="fin-print-flow bg-white dark:bg-[#1E1815] border border-slate-200 dark:border-stone-700 rounded-2xl p-4 sm:p-5 shadow-xs space-y-3">
          <h4 className="font-black text-sm text-slate-900 dark:text-stone-100 flex items-center gap-2 border-b border-slate-100 dark:border-stone-800 pb-2">
            <Compass className="w-4 h-4 text-amber-600" />
            <span>
              {isTa
                ? '4. 6 முக்கிய தன & முதலீட்டு வீடுகளின் ஆய்வு — சாதகம் (+) & பாதகம் (−)'
                : '4. Core Wealth & Speculation Houses Breakdown — Positives (+) & Negatives (−)'}
            </span>
          </h4>
          <div className="fin-print-2col grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2.5 text-[10.5px]">
            {analysis.houseAnalysis.map((h) => (
              <div
                key={h.h}
                className="p-3 rounded-xl bg-amber-50/40 dark:bg-stone-900/70 border border-amber-200/70 dark:border-stone-700 space-y-1.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-black text-xs text-[#7A1A22] dark:text-amber-300">
                    {h.h}H • {isTa ? h.rasiTa : h.rasiEn}
                  </span>
                  <div className="flex items-center gap-1.5">
                    <span className={`px-1.5 py-0.5 rounded text-[9.5px] font-black ${
                      h.bindus >= 28
                        ? 'bg-emerald-100 dark:bg-emerald-950/50 text-emerald-800 dark:text-emerald-300'
                        : 'bg-rose-100 dark:bg-rose-950/50 text-rose-800 dark:text-rose-300'
                    }`}>
                      {h.bindus} SAV
                    </span>
                    <span className="font-black text-slate-800 dark:text-stone-200">{h.strength}%</span>
                  </div>
                </div>
                <div className="font-bold text-slate-700 dark:text-stone-300">
                  {isTa ? h.roleTa : h.roleEn}
                </div>
                <div className="text-[10px] text-slate-600 dark:text-stone-400">
                  {isTa
                    ? `அதிபதி: ${h.lordTa} (${h.lordHouse}-ம் வீடு / ${h.lordSignTa} • ${h.dignityTa})`
                    : `Lord: ${h.lordEn} (in ${h.lordHouse}H / ${h.lordSignEn} • ${h.dignityEn})`}
                  {' • '}
                  {isTa ? 'அமர்ந்தவை: ' : 'Occupants: '}
                  {h.occupants.length > 0
                    ? h.occupants.map((p) => (isTa ? p.info?.ta || p.id : p.info?.en || p.id)).join(', ')
                    : (isTa ? 'காலி' : 'Empty')}
                </div>
                <p className="fin-pos-text text-emerald-800 dark:text-emerald-300 leading-snug pt-1 border-t border-amber-200/50 dark:border-stone-800">
                  <strong>+ {isTa ? 'சாதகம்:' : 'Positive:'}</strong> {isTa ? h.positiveTa : h.positiveEn}
                </p>
                <p className="fin-neg-text text-rose-800 dark:text-rose-300 leading-snug">
                  <strong>− {isTa ? 'பாதகம்:' : 'Negative:'}</strong> {isTa ? h.negativeTa : h.negativeEn}
                </p>
              </div>
            ))}
          </div>
        </div>

        {/* SECTION 5: FAVORABLE SECTORS VS HIGH-RISK / UNFAVORABLE SECTORS */}
        <div className="fin-print-flow bg-white dark:bg-[#1E1815] border border-slate-200 dark:border-stone-700 rounded-2xl p-4 sm:p-5 shadow-xs space-y-3">
          <h4 className="font-black text-sm text-slate-900 dark:text-stone-100 flex items-center gap-2 border-b border-slate-100 dark:border-stone-800 pb-2">
            <BarChart3 className="w-4 h-4 text-emerald-600" />
            <span>
              {isTa
                ? '5. சாதகமான பங்குச் சந்தை துறைகள் (+) vs தவிர்க்க வேண்டிய ஆபத்துத் துறைகள் (−)'
                : '5. Favorable Share Market Sectors (+) vs. High-Risk Sectors & Loss Traps (−)'}
            </span>
          </h4>
          <div className="fin-print-3col grid grid-cols-1 md:grid-cols-3 gap-3 text-[11px]">
            {analysis.favorableSectorPlanets.map((item, idx) => (
              <div
                key={item.id}
                className="p-3.5 rounded-xl bg-emerald-50/50 dark:bg-emerald-950/20 border border-emerald-200/80 dark:border-emerald-800/50 space-y-2"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-black text-emerald-900 dark:text-emerald-300">
                    #{idx + 1} {isTa ? item.profile.ta : item.profile.en}
                  </span>
                  <span className="px-2 py-0.5 rounded-full bg-emerald-600 text-white text-[9.5px] font-black">
                    {item.score}%
                  </span>
                </div>
                <div className="font-bold text-[11px] text-slate-800 dark:text-stone-200">
                  {isTa ? item.profile.themeTa : item.profile.themeEn}
                </div>
                <ul className="space-y-1 text-[10.5px] text-slate-700 dark:text-stone-300">
                  {(isTa ? item.profile.sectorsTa : item.profile.sectorsEn).map((sec, sIdx) => (
                    <li key={sIdx} className="flex items-start gap-1.5">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                      <span>{sec}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>

          <div className="space-y-2 pt-1">
            <div className="font-black text-xs text-rose-800 dark:text-rose-300 flex items-center gap-1.5">
              <AlertTriangle className="w-3.5 h-3.5" />
              <span>{isTa ? 'தவிர்க்க / குறைவாக வைக்க வேண்டிய துறைகள் & நஷ்டப் பொறிகள் (−):' : 'Unfavorable / High-Risk Sectors & Loss Traps to Avoid (−):'}</span>
            </div>
            <div className="fin-print-2col grid grid-cols-1 md:grid-cols-2 gap-3 text-[10.5px]">
              {analysis.cautionSectorPlanets.map((item) => (
                <div
                  key={item.id}
                  className="p-3 rounded-xl bg-rose-50/65 dark:bg-rose-950/25 border border-rose-200 dark:border-rose-800/60 space-y-1.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-black text-rose-900 dark:text-rose-300">
                      {isTa ? item.profile.ta : item.profile.en} ({item.score}%)
                    </span>
                    <span className="px-2 py-0.5 rounded-full bg-rose-600 text-white text-[9px] font-black">
                      {isTa ? item.reasonTagTa : item.reasonTagEn}
                    </span>
                  </div>
                  <ul className="space-y-1 text-slate-700 dark:text-stone-300">
                    {(isTa ? item.profile.avoidSectorsTa : item.profile.avoidSectorsEn).map((av, aIdx) => (
                      <li key={aIdx} className="flex items-start gap-1.5">
                        <XCircle className="w-3.5 h-3.5 text-rose-600 shrink-0 mt-0.5" />
                        <span>{av}</span>
                      </li>
                    ))}
                  </ul>
                  <p className="text-rose-900 dark:text-rose-300 font-semibold pt-1 border-t border-rose-200/60 dark:border-rose-900/40">
                    {isTa ? item.profile.cautionSectorTa : item.profile.cautionSectorEn}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* SECTION 6: BEST TIME TO INVEST — 3-LAYER TIMING ENGINE (POSITIVES + NEGATIVES) */}
        <div className="fin-print-flow bg-white dark:bg-[#1E1815] border border-slate-200 dark:border-stone-700 rounded-2xl p-4 sm:p-5 shadow-xs space-y-4">
          <h4 className="font-black text-sm text-slate-900 dark:text-stone-100 flex items-center gap-2 border-b border-slate-100 dark:border-stone-800 pb-2">
            <Clock className="w-4 h-4 text-[#7A1A22] dark:text-amber-400" />
            <span>
              {isTa
                ? '6. முதலீடு செய்ய சிறந்த & தவிர்க்க வேண்டிய காலங்கள் — 3-அடுக்கு கால நிர்ணயம்'
                : '6. Best & Caution Investment Windows — 3-Layer Timing Engine (Dasha → Transit → 14 Days & Market Hours)'}
            </span>
          </h4>

          {/* LAYER A: MACRO TIMELINE (VIMSHOTTARI DASHA & BHUKTI) */}
          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h5 className="text-xs font-black text-slate-900 dark:text-stone-100">
                {isTa ? 'அடுக்கு A: விம்சோத்தரி தசா–புக்தி சாதக & எதிர்மறை கால அட்டவணை' : 'Layer A: Vimshottari Dasha & Bhukti Opportunities (+) vs. Risks (−)'}
              </h5>
              {analysis.activeMdRow && (
                <span className="px-2.5 py-0.5 rounded-full bg-[#7A1A22] text-amber-100 text-[10px] font-bold">
                  {isTa
                    ? `நடப்பு மகாதசை: ${analysis.activeMdRow.lord?.nameTa || ''} (${analysis.activeMdRow.startDate} – ${analysis.activeMdRow.endDate})`
                    : `Running Mahadasha: ${analysis.activeMdRow.lord?.nameEn || ''} (${analysis.activeMdRow.startDate} – ${analysis.activeMdRow.endDate})`}
                </span>
              )}
            </div>

            <div className="fin-print-2col grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2.5">
              {analysis.upcomingBhuktis.map((b, idx) => {
                const tone = b.signal === 'green'
                  ? 'bg-emerald-50/70 dark:bg-emerald-950/25 border-emerald-300 dark:border-emerald-800/60'
                  : b.signal === 'red'
                  ? 'bg-rose-50/70 dark:bg-rose-950/25 border-rose-300 dark:border-rose-800/60'
                  : 'bg-amber-50/70 dark:bg-amber-950/20 border-amber-300 dark:border-amber-800/50';
                const pill = b.signal === 'green'
                  ? 'bg-emerald-600 text-white'
                  : b.signal === 'red'
                  ? 'bg-rose-600 text-white'
                  : 'bg-amber-500 text-slate-950';
                return (
                  <div key={`${b.bKey}-${idx}`} className={`p-3 rounded-xl border space-y-1.5 ${tone}`}>
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-black text-xs text-slate-900 dark:text-stone-100">
                        {b.isNextMd
                          ? (isTa ? `${b.mdNameTa} → ${b.nameTa} புக்தி` : `${b.mdNameEn} MD → ${b.nameEn} Bhukti`)
                          : (isTa ? `${b.nameTa} புக்தி` : `${b.nameEn} Bhukti`)}
                      </span>
                      <span className="font-mono text-[9.5px] text-slate-500 dark:text-stone-400">
                        {b.startDate} – {b.endDate}
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      {b.isOngoingToday && (
                        <span className="px-1.5 py-0.5 rounded bg-[#7A1A22] text-amber-100 text-[9px] font-black">
                          {isTa ? 'நடப்பு' : 'ACTIVE NOW'}
                        </span>
                      )}
                      {b.isNextMd && (
                        <span className="px-1.5 py-0.5 rounded bg-indigo-700 text-white text-[9px] font-black">
                          {isTa ? `அடுத்த ${b.mdNameTa} தசை` : `NEXT ${b.mdNameEn.toUpperCase()} MD`}
                        </span>
                      )}
                      <span className={`px-1.5 py-0.5 rounded text-[9px] font-black ${pill}`}>
                        {b.signal === 'green'
                          ? (isTa ? 'வளர்ச்சி / SIP உயர்வு' : 'GROWTH / STEP-UP SIP')
                          : b.signal === 'red'
                          ? (isTa ? 'எச்சரிக்கை / மூலதனப் பாதுகாப்பு' : 'CAUTION / PRESERVE CAPITAL')
                          : (isTa ? 'சீரான சேமிப்பு' : 'STEADY ACCUMULATION')}
                      </span>
                    </div>
                    {b.isOngoingToday && b.activeAntaraEn && (
                      <div className="text-[10px] font-bold text-[#7A1A22] dark:text-amber-300">
                        {isTa
                          ? `நடப்பு அந்தரம்: ${b.activeAntaraTa} (${b.activeAntaraEnd} வரை)`
                          : `Active Antara: ${b.activeAntaraEn} (till ${b.activeAntaraEnd})`}
                      </div>
                    )}
                    <p className="fin-pos-text text-[10.5px] text-emerald-900 dark:text-emerald-300 leading-snug">
                      <strong>+</strong> {isTa ? b.verdictTa : b.verdictEn}
                    </p>
                    <p className="fin-neg-text text-[10.5px] text-rose-900 dark:text-rose-300 leading-snug">
                      <strong>−</strong> {isTa ? b.riskTa : b.riskEn}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>

          {/* LAYER B: MEDIUM-TERM TRANSIT WINDOW */}
          <div className="space-y-2 pt-2 border-t border-slate-100 dark:border-stone-800">
            <h5 className="text-xs font-black text-slate-900 dark:text-stone-100 flex items-center gap-1.5">
              <Orbit className="w-3.5 h-3.5 text-amber-600" />
              <span>{isTa ? 'அடுக்கு B: நடப்பு கோச்சார & அஷ்டகவர்க்க சாதக (+) & பாதக (−) தாக்கம்' : 'Layer B: Live Planetary Transits — Positive Support (+) & Negative Pressure (−)'}</span>
            </h5>
            <div className="fin-print-2col grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-2.5 text-[10.5px]">
              {analysis.transitWindows.map((tw) => (
                <div
                  key={tw.id}
                  className={`p-3 rounded-xl border space-y-1.5 ${
                    tw.status === 'good'
                      ? 'bg-emerald-50/60 dark:bg-emerald-950/20 border-emerald-200 dark:border-emerald-800/50'
                      : tw.status === 'caution'
                      ? 'bg-rose-50/60 dark:bg-rose-950/20 border-rose-200 dark:border-rose-800/50'
                      : 'bg-amber-50/50 dark:bg-stone-900 border-amber-200 dark:border-stone-700'
                  }`}
                >
                  <div className="font-black text-slate-900 dark:text-stone-100">
                    {isTa ? tw.titleTa : tw.titleEn}
                  </div>
                  <div className="text-[10px] font-bold text-slate-600 dark:text-stone-300">
                    {isTa ? tw.rasiTa : tw.rasiEn} • {tw.hMoon}H {isTa ? 'ராசி' : 'Moon'} / {tw.hLagna}H {isTa ? 'லக்' : 'Asc'} • {tw.savAtTransit} SAV
                  </div>
                  <p className="fin-pos-text text-emerald-900 dark:text-emerald-300 leading-snug">
                    <strong>+</strong> {isTa ? tw.noteTa : tw.noteEn}
                  </p>
                  <p className="fin-neg-text text-rose-900 dark:text-rose-300 leading-snug">
                    <strong>−</strong> {isTa ? tw.riskTa : tw.riskEn}
                  </p>
                </div>
              ))}
            </div>
          </div>

          {/* LAYER C: NEXT 14 DAYS CALENDAR STRIP + TODAY'S MARKET-HOUR HORAS */}
          <div className="space-y-3 pt-2 border-t border-slate-100 dark:border-stone-800">
            <div className="fin-print-block space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h5 className="text-xs font-black text-slate-900 dark:text-stone-100 flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5 text-emerald-600" />
                <span>
                  {isTa
                    ? 'அடுக்கு C1: அடுத்த 14 நாட்களுக்கான சுப & தவிர்க்க வேண்டிய முதலீட்டு நாட்கள்'
                    : 'Layer C1: Next 14 Days Auspicious (+) & Avoid / Negative (−) Investment Calendar'}
                </span>
              </h5>
              <div className="flex flex-wrap gap-1.5 text-[10px] font-bold">
                <span className="px-2 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-950/50 text-emerald-800 dark:text-emerald-300">
                  {isTa ? `மிகச் சிறந்த நாட்கள்: ${bestDaysList.length}` : `Best Days: ${bestDaysList.length}`}
                </span>
                <span className="px-2 py-0.5 rounded-full bg-rose-100 dark:bg-rose-950/50 text-rose-800 dark:text-rose-300">
                  {isTa ? `தவிர்க்க வேண்டிய எதிர்மறை நாட்கள்: ${avoidDaysList.length}` : `Avoid / Negative Days: ${avoidDaysList.length}`}
                </span>
              </div>
            </div>

            <div className="fin-print-7col grid grid-cols-2 sm:grid-cols-4 md:grid-cols-7 gap-2 text-[10px]">
              {analysis.next14Days.map((day) => {
                const cardCls = day.rating === 'best'
                  ? 'bg-emerald-50 dark:bg-emerald-950/35 border-emerald-400 dark:border-emerald-700'
                  : day.rating === 'good'
                  ? 'bg-teal-50/70 dark:bg-teal-950/25 border-teal-300 dark:border-teal-800'
                  : day.rating === 'avoid'
                  ? 'bg-rose-50 dark:bg-rose-950/30 border-rose-300 dark:border-rose-800'
                  : 'bg-slate-50 dark:bg-stone-900 border-slate-200 dark:border-stone-700';
                const dotCls = day.rating === 'best'
                  ? 'fin-day-best-tag bg-emerald-600 text-white'
                  : day.rating === 'good'
                  ? 'fin-day-best-tag bg-teal-600 text-white'
                  : day.rating === 'avoid'
                  ? 'fin-day-avoid-tag bg-rose-600 text-white'
                  : 'fin-day-neutral-tag bg-slate-400 text-white';
                return (
                  <div key={day.offset} className={`fin-day-cell p-2 rounded-xl border space-y-1 ${cardCls} ${day.isToday ? 'ring-2 ring-amber-400' : ''}`}>
                    <div className="flex items-center justify-between gap-1">
                      <span className="font-black text-slate-900 dark:text-stone-100">{day.dateLabel}</span>
                      <span className="font-bold text-slate-500 dark:text-stone-400">{isTa ? day.weekdayTa : day.weekdayEn}</span>
                    </div>
                    <div className="text-[9.5px] font-semibold text-slate-700 dark:text-stone-300">
                      {isTa ? day.nakTa : day.nakEn} • {day.chandraHouse}H
                    </div>
                    <div className={`px-1.5 py-0.5 rounded text-[8.5px] font-black leading-tight ${dotCls}`}>
                      {isTa ? day.tagTa : day.tagEn}
                    </div>
                  </div>
                );
              })}
            </div>

            {avoidDaysList.length > 0 && (
              <div className="p-2.5 rounded-xl bg-rose-50/70 dark:bg-rose-950/20 border border-rose-200 dark:border-rose-800/50 text-[10.5px] text-rose-900 dark:text-rose-300">
                <strong>− {isTa ? 'ஏன் எதிர்மறை நாட்களைத் தவிர்க்க வேண்டும்:' : 'Why Avoid Red/Negative Days:'}</strong>{' '}
                {isTa
                  ? `சந்திராஷ்டமம் மற்றும் விபத் / பிரத்யக் / வதை தாரை நாட்களில் (${avoidDaysList.slice(0, 5).map((d) => d.dateLabel).join(', ')}) அவசரப் பங்கு வாங்குதல், பெரிய தொகை முதலீடு மற்றும் கடன் ஒப்பந்தங்கள் தவறான விலை நுழைவு & நஷ்டத்தைத் தர வாய்ப்பு அதிகம்.`
                  : `On Chandrashtama and Vipat / Pratyak / Vadha Tara days (${avoidDaysList.slice(0, 5).map((d) => d.dateLabel).join(', ')}), emotional bias, mispriced lump-sum entries, and execution regrets rise sharply — let only pre-set auto-SIPs run.`}
              </div>
            )}
            </div>

            {/* TODAY'S MARKET-HOUR HORAS */}
            <div className="space-y-2 pt-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h5 className="text-xs font-black text-slate-900 dark:text-stone-100 flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-amber-600" />
                  <span>
                    {isTa
                      ? `அடுக்கு C2: இன்றைய பங்குச் சந்தை நேர ஹோரை அட்டவணை (காலை 9:15 – மாலை 3:30 • ${analysis.marketClockLabelTa})`
                      : `Layer C2: Today's NSE/BSE Market-Hour Planetary Hora Slots (09:15 AM – 03:30 PM • ${analysis.marketClockLabelEn})`}
                  </span>
                </h5>
                <div className="flex flex-wrap gap-2 text-[10px] font-bold">
                  <span className="px-2 py-0.5 rounded-lg bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800/60 text-rose-800 dark:text-rose-300">
                    {isTa ? 'ராகு காலம் (−):' : 'Rahu Kalam (−):'} {analysis.rahuKalamText}
                  </span>
                  <span className="px-2 py-0.5 rounded-lg bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/60 text-amber-800 dark:text-amber-300">
                    {isTa ? 'எமகண்டம் (−):' : 'Yamagandam (−):'} {analysis.yamagandamText}
                  </span>
                </div>
              </div>

              <div className="fin-print-2col grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 text-[10.5px]">
                {analysis.marketHourHoras.map((slot) => (
                  <div
                    key={`${slot.num}-${slot.lordId}`}
                    className={`p-2.5 rounded-xl border space-y-1 ${
                      slot.quality === 'good'
                        ? 'bg-emerald-50/70 dark:bg-emerald-950/25 border-emerald-300 dark:border-emerald-800/60'
                        : slot.quality === 'caution'
                        ? 'bg-rose-50/70 dark:bg-rose-950/25 border-rose-300 dark:border-rose-800/60'
                        : 'bg-slate-50 dark:bg-stone-900 border-slate-200 dark:border-stone-700'
                    } ${slot.isCurrent ? 'ring-2 ring-amber-400' : ''}`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-black text-slate-900 dark:text-stone-100">
                        {isTa ? slot.nameTa : slot.nameEn}
                      </span>
                      <span className="font-mono text-[10px] font-bold text-slate-600 dark:text-stone-300">
                        {slot.windowText}
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      {slot.isCurrent && (
                        <span className="px-1.5 py-0.5 rounded bg-[#7A1A22] text-amber-100 text-[8.5px] font-black">
                          {isTa ? 'இப்போது' : 'LIVE NOW'}
                        </span>
                      )}
                      <span className={`px-1.5 py-0.5 rounded text-[8.5px] font-black ${
                        slot.quality === 'good'
                          ? 'bg-emerald-600 text-white'
                          : slot.quality === 'caution'
                          ? 'bg-rose-600 text-white'
                          : 'bg-slate-500 text-white'
                      }`}>
                        {slot.overlapsRahu
                          ? (isTa ? 'ராகு காலம் (−)' : 'RAHU KALAM (−)')
                          : slot.quality === 'good'
                          ? (isTa ? 'சுப முதலீட்டு நேரம் (+)' : 'AUSPICIOUS SLOT (+)')
                          : slot.quality === 'caution'
                          ? (isTa ? 'தவிர்க்கவும் (−)' : 'AVOID ENTRY (−)')
                          : (isTa ? 'சம நேரம்' : 'NEUTRAL')}
                      </span>
                    </div>
                    <p className="text-slate-700 dark:text-stone-300 leading-snug">
                      {isTa ? slot.adviceTa : slot.adviceEn}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* SECTION 7: WEALTH YOGAS (+) VS FINANCIAL DOSHAS & LOSS COMBINATIONS (−) */}
        <div className="fin-print-stack grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="fin-print-flow bg-white dark:bg-[#1E1815] border border-emerald-200 dark:border-emerald-800/50 rounded-2xl p-4 space-y-2.5 shadow-xs">
            <h4 className="font-black text-sm text-emerald-900 dark:text-emerald-300 flex items-center gap-2 border-b border-emerald-100 dark:border-emerald-900/40 pb-2">
              <Award className="w-4 h-4 text-emerald-600" />
              <span>{isTa ? '7A. ஜாதக தன யோகங்கள் & பலங்கள் (+)' : '7A. Active Wealth Yogas & Positives (+)'}</span>
            </h4>
            {analysis.wealthYogas.length > 0 ? (
              <div className="fin-print-2col space-y-2 text-[11px]">
                {analysis.wealthYogas.map((y, idx) => (
                  <div key={idx} className="fin-print-card p-2.5 rounded-xl bg-emerald-50/60 dark:bg-emerald-950/20 border border-emerald-200/70 dark:border-emerald-800/40">
                    <div className="fin-pos-text font-black text-emerald-900 dark:text-emerald-300">
                      + {isTa ? y.titleTa : y.titleEn}
                    </div>
                    <p className="text-slate-700 dark:text-stone-300 mt-0.5 leading-relaxed">
                      {isTa ? y.descTa : y.descEn}
                    </p>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-slate-600 dark:text-stone-400">
                {isTa
                  ? 'தொடர் உழைப்பு & ஒழுங்கான SIP சேமிப்பு மூலமே நிலையான செல்வம் வளரும் அமைப்பு.'
                  : 'Self-made steady compounding profile — disciplined monthly SIPs build lasting wealth reliably.'}
              </p>
            )}
          </div>

          <div className="fin-print-flow bg-white dark:bg-[#1E1815] border border-rose-200 dark:border-rose-800/50 rounded-2xl p-4 space-y-2.5 shadow-xs">
            <h4 className="font-black text-sm text-rose-900 dark:text-rose-300 flex items-center gap-2 border-b border-rose-100 dark:border-rose-900/40 pb-2">
              <ShieldAlert className="w-4 h-4 text-rose-600" />
              <span>{isTa ? '7B. நிதி தோஷங்கள், பலவீனங்கள் & நஷ்ட எச்சரிக்கைகள் (−)' : '7B. Financial Doshas, Weaknesses & Loss Risks (−)'}</span>
            </h4>
            <div className="fin-print-2col space-y-2 text-[11px]">
              {analysis.riskAlerts.map((r, idx) => (
                <div
                  key={idx}
                  className={`fin-print-card p-2.5 rounded-xl border ${
                    r.severity === 'high'
                      ? 'bg-rose-50/75 dark:bg-rose-950/30 border-rose-300 dark:border-rose-800/60'
                      : 'bg-amber-50/75 dark:bg-amber-950/20 border-amber-300 dark:border-amber-800/50'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="fin-neg-text font-black text-slate-900 dark:text-stone-100">
                      − {isTa ? r.titleTa : r.titleEn}
                    </span>
                    <span className={`px-1.5 py-0.5 rounded text-[8.5px] font-black uppercase ${
                      r.severity === 'high' ? 'bg-rose-600 text-white' : 'bg-amber-500 text-slate-950'
                    }`}>
                      {r.severity === 'high' ? (isTa ? 'அதிக ஆபத்து' : 'HIGH RISK') : (isTa ? 'கவனம்' : 'WATCH')}
                    </span>
                  </div>
                  <p className="text-slate-700 dark:text-stone-300 mt-0.5 leading-relaxed">
                    {isTa ? r.descTa : r.descEn}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* SECTION 8: SUGGESTED PORTFOLIO ALLOCATION + STRICT RISK CAPS */}
        <div className="bg-white dark:bg-[#1E1815] border border-slate-200 dark:border-stone-700 rounded-2xl p-4 sm:p-5 shadow-xs space-y-3 break-inside-avoid">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 dark:border-stone-800 pb-2">
            <h4 className="font-black text-sm text-slate-900 dark:text-stone-100 flex items-center gap-2">
              <PieChart className="w-4 h-4 text-emerald-600" />
              <span>
                {isTa
                  ? '8. மாதிரி சொத்துப் பகிர்வு வழிகாட்டி & கறாரான அபாய வரம்புகள்'
                  : '8. Suggested Portfolio Allocation Guideline & Strict Risk Guardrails'}
              </span>
            </h4>
            <span className="text-[10px] font-bold text-slate-500 dark:text-stone-400">
              {isTa ? 'பொது வழிகாட்டி மட்டுமே — நிதி ஆலோசனை அல்ல' : 'Risk-temperament guide only — not financial advice'}
            </span>
          </div>

          <div className="fin-alloc-bar w-full h-4 rounded-full overflow-hidden flex shadow-inner bg-slate-100 dark:bg-stone-800">
            {analysis.allocation.map((a) => (
              <div
                key={a.id}
                className={`fin-alloc-seg ${a.color} h-full flex items-center justify-center text-[9.5px] font-black text-white`}
                style={{ width: `${a.pct}%` }}
                title={`${isTa ? a.labelTa : a.labelEn}: ${a.pct}%`}
              >
                {a.pct >= 12 ? `${a.pct}%` : ''}
              </div>
            ))}
          </div>

          <div className="fin-print-4col grid grid-cols-2 lg:grid-cols-4 gap-2.5 text-[11px]">
            {analysis.allocation.map((a) => (
              <div key={a.id} className="p-3 rounded-xl bg-slate-50/80 dark:bg-stone-900 border border-slate-200 dark:border-stone-700 space-y-1">
                <div className="flex items-center justify-between">
                  <span className={`w-2.5 h-2.5 rounded-full ${a.color}`} />
                  <span className={`text-base font-black ${a.textColor}`}>{a.pct}%</span>
                </div>
                <div className="font-bold text-slate-800 dark:text-stone-200 leading-snug">
                  {isTa ? a.labelTa : a.labelEn}
                </div>
              </div>
            ))}
          </div>

          {analysis.ageStageNote && (
            <div className="p-3 rounded-xl bg-amber-50/80 dark:bg-amber-950/25 border border-amber-300 dark:border-amber-700/60 space-y-1 text-[10.5px]">
              <div className="font-black text-amber-900 dark:text-amber-300">
                {isTa ? analysis.ageStageNote.titleTa : analysis.ageStageNote.titleEn}
              </div>
              <p className="text-slate-700 dark:text-stone-300 leading-relaxed">
                {isTa ? analysis.ageStageNote.descTa : analysis.ageStageNote.descEn}
              </p>
            </div>
          )}

          <div className="p-3 rounded-xl bg-rose-50/60 dark:bg-rose-950/20 border border-rose-200 dark:border-rose-800/50 space-y-1.5 text-[10.5px]">
            <div className="font-black text-rose-900 dark:text-rose-300 flex items-center gap-1.5">
              <ShieldAlert className="w-3.5 h-3.5" />
              <span>{isTa ? 'தவிர்க்க வேண்டியவை & அபாய உச்சவரம்புகள் (−):' : 'Strict Risk Caps & Do-Not-Do Guardrails (−):'}</span>
            </div>
            <ul className="space-y-1 text-slate-700 dark:text-stone-300">
              {analysis.riskCaps.map((cap, idx) => (
                <li key={idx} className="flex items-start gap-1.5">
                  <XCircle className="w-3.5 h-3.5 text-rose-600 shrink-0 mt-0.5" />
                  <span>{isTa ? cap.ta : cap.en}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* SECTION 9 & 10 (LIFECYCLE WEALTH ROADMAP + GEMSTONE) */}
        <GuidanceExtrasPanel
          mode="finance"
          horoscope={horoscope}
          birthData={birthData}
          keyPlanetId={analysis.favorableSectorPlanets[0]?.id || 'jupiter'}
          favorableLords={analysis.wealthFavLords}
          startNumber={9}
          hideTransit={true}
          isTa={isTa}
        />

        {/* SECTION 11: VEDIC WEALTH DISCIPLINE & REMEDIES */}
        <div className="bg-white dark:bg-[#1E1815] border border-amber-200 dark:border-amber-800/50 rounded-2xl p-4 sm:p-5 space-y-3 shadow-xs break-inside-avoid">
          <h4 className="font-black text-sm text-amber-900 dark:text-amber-300 flex items-center gap-2 border-b border-amber-100 dark:border-amber-900/40 pb-2">
            <Sparkles className="w-4 h-4 text-amber-600" />
            <span>
              {isTa
                ? '11. வேத செல்வ ஒழுக்கம், சுப SIP நாட்கள் & தன விருத்தி பரிகாரங்கள்'
                : '11. Vedic Wealth Discipline, Auspicious SIP Habits & Prosperity Remedies'}
            </span>
          </h4>
          <p className="text-[11px] text-slate-700 dark:text-stone-300 leading-relaxed">
            <strong className="text-amber-900 dark:text-amber-300">
              {isTa ? 'தன விருத்தி பரிகாரம்:' : 'Dhana Vriddhi Remedy:'}
            </strong>{' '}
            {isTa ? analysis.primaryWealthPlanet.remedyTa : analysis.primaryWealthPlanet.remedyEn}
          </p>
          <div className="fin-print-4col grid grid-cols-2 lg:grid-cols-4 gap-2.5 text-[11px]">
            <div className="p-2.5 rounded-xl bg-amber-50/70 dark:bg-stone-900 border border-amber-200/60 dark:border-stone-700">
              <span className="text-[9.5px] uppercase font-bold text-slate-500 block">
                {isTa ? 'SIP தொடங்க சிறந்த கிழமை' : 'Best Weekday for SIP'}
              </span>
              <span className="font-black text-slate-900 dark:text-stone-100">
                {isTa ? analysis.primaryWealthPlanet.luckyDayTa : analysis.primaryWealthPlanet.luckyDayEn}
              </span>
            </div>
            <div className="p-2.5 rounded-xl bg-amber-50/70 dark:bg-stone-900 border border-amber-200/60 dark:border-stone-700">
              <span className="text-[9.5px] uppercase font-bold text-slate-500 block">
                {isTa ? 'மாதாந்திர சுப SIP தேதிகள்' : 'Lucky Monthly SIP Dates'}
              </span>
              <span className="font-mono font-black text-slate-900 dark:text-stone-100">
                {analysis.luckySipDates}
              </span>
            </div>
            <div className="p-2.5 rounded-xl bg-amber-50/70 dark:bg-stone-900 border border-amber-200/60 dark:border-stone-700">
              <span className="text-[9.5px] uppercase font-bold text-slate-500 block">
                {isTa ? 'நிதி மேசை / லாக்கர் திசை' : 'Finance Desk / Safe Direction'}
              </span>
              <span className="font-black text-slate-900 dark:text-stone-100">
                {isTa ? analysis.primaryWealthPlanet.safeDirTa : analysis.primaryWealthPlanet.safeDirEn}
              </span>
            </div>
            <div className="p-2.5 rounded-xl bg-amber-50/70 dark:bg-stone-900 border border-amber-200/60 dark:border-stone-700">
              <span className="text-[9.5px] uppercase font-bold text-slate-500 block">
                {isTa ? 'இந்து லக்னம் & யோகி' : 'Indu Lagna & Yogi'}
              </span>
              <span className="font-black text-slate-900 dark:text-stone-100">
                {isTa ? `${analysis.induRasiTa} • ${analysis.yogiPlanetTa}` : `${analysis.induRasiEn} • ${analysis.yogiPlanetEn}`}
              </span>
            </div>
          </div>
        </div>

        {/* SEBI & FINANCIAL ASTROLOGY DISCLAIMER */}
        <TabDisclaimer variant="finance" />
        <GuidancePrintFooter isTa={isTa} />
      </div>
    </div>
  );
}
