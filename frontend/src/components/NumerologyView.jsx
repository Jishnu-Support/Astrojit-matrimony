import React, { useEffect, useMemo, useState } from 'react';
import TabDisclaimer from './TabDisclaimer';
import {
  Baby, Car, Briefcase, Hash, Printer, Sparkles, Plus, Trash2,
  CheckCircle2, AlertTriangle, XCircle, Grid3X3, Wand2, ArrowRight, RotateCcw,
  Search, Users, X, Smartphone, Home, HeartHandshake, Bookmark, History, CalendarRange,
  Compass, Award, Lock
} from 'lucide-react';
import { useLang } from '../i18n';
import { useAuth } from '../context/AuthContext';
import { API } from '../api';
import { printElementById } from '../utils/printHelper';
import { formatDobDDMMYYYY } from '../utils/dateUtils';
import { GuidancePrintStyle, GuidancePrintHeader, GuidancePrintFooter } from './GuidancePrintHeader';
import {
  CHALDEAN_VALUES,
  PLANET_INFO,
  BUSINESS_CATEGORIES,
  CURATED_CHILD_NAMES,
  NAKSHATRA_SYLLABLES_27,
  VEHICLE_COLORS,
  HOUSE_DIRECTIONS,
  computeDobNumbers,
  computeLoShuGrid,
  computePersonalYear,
  computePersonalMonthAndDay,
  computeKuaNumber,
  computePinnaclesAndChallenges,
  computeNineYearForecast,
  analyzeChaldeanText,
  generateSpellingOptimizations,
  getRecommendedCompoundTargets,
  generateTargetedCorrections,
  analyzeVehiclePlateFull,
  analyzeMobileNumber,
  analyzeHouseNumber,
  analyzePartnerNumerology,
  getCompatibilityWithDob
} from '../utils/numerologyEngine';

const TONE_BADGE = {
  emerald: 'bg-emerald-100 text-emerald-800 border-emerald-300 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-700',
  amber: 'bg-amber-100 text-amber-800 border-amber-300 dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-700',
  orange: 'bg-orange-100 text-orange-800 border-orange-300 dark:bg-orange-950/50 dark:text-orange-300 dark:border-orange-700',
  rose: 'bg-rose-100 text-rose-800 border-rose-300 dark:bg-rose-950/50 dark:text-rose-300 dark:border-rose-700'
};

function VerdictBadge({ compat, isTa }) {
  const Icon = compat.tone === 'emerald' ? CheckCircle2 : compat.tone === 'rose' ? XCircle : AlertTriangle;
  return (
    <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-xs font-black ${TONE_BADGE[compat.tone]}`}>
      <Icon className="w-3.5 h-3.5 shrink-0" />
      <span>{isTa ? compat.statusTa : compat.statusEn} ({compat.score}%)</span>
    </span>
  );
}

function DobAndLoShuPanel({ dob, isTa }) {
  const dobInfo = useMemo(() => computeDobNumbers(dob), [dob]);
  const loShu = useMemo(() => computeLoShuGrid(dob), [dob]);
  const personalYear = useMemo(() => computePersonalYear(dob), [dob]);
  const monthDay = useMemo(() => computePersonalMonthAndDay(dob), [dob]);
  const [kuaGender, setKuaGender] = useState('male');
  const kuaInfo = useMemo(() => computeKuaNumber(dob, kuaGender), [dob, kuaGender]);
  const pinnacles = useMemo(() => computePinnaclesAndChallenges(dob), [dob]);
  const nineYear = useMemo(() => computeNineYearForecast(dob), [dob]);
  const [showLoShu, setShowLoShu] = useState(false);
  const [showKua, setShowKua] = useState(false);
  const [showPinnacles, setShowPinnacles] = useState(false);
  const [showForecast, setShowForecast] = useState(false);

  if (!dobInfo?.valid) return null;

  const gridOrder = [4, 9, 2, 3, 5, 7, 8, 1, 6];

  return (
    <div className="space-y-3">
      {/* Core Natal Numbers Strip */}
      <div className="num-kpi-5 grid grid-cols-2 sm:grid-cols-5 gap-2.5">
        <div className="num-kpi-card p-3 rounded-xl bg-gradient-to-br from-amber-50 to-orange-50/70 dark:from-[#241B17] dark:to-[#1E1714] border border-amber-900/15 dark:border-amber-500/20">
          <div className="text-[11px] font-semibold text-stone-500 dark:text-stone-400">
            {isTa ? 'பிறப்பு எண் (Psychic)' : 'Birth / Psychic'}
          </div>
          <div className="text-base font-black text-[#7A1A22] dark:text-amber-400 mt-0.5">
            {dobInfo.birthNum} <span className="text-xs font-bold text-stone-600 dark:text-stone-300">({isTa ? dobInfo.birthPlanet?.ta : dobInfo.birthPlanet?.en})</span>
          </div>
        </div>
        <div className="num-kpi-card p-3 rounded-xl bg-gradient-to-br from-amber-50 to-orange-50/70 dark:from-[#241B17] dark:to-[#1E1714] border border-amber-900/15 dark:border-amber-500/20">
          <div className="text-[11px] font-semibold text-stone-500 dark:text-stone-400">
            {isTa ? 'விதி எண் (Destiny)' : 'Life Path / Destiny'}
          </div>
          <div className="text-base font-black text-[#7A1A22] dark:text-amber-400 mt-0.5">
            {dobInfo.lifePathNum} <span className="text-xs font-bold text-stone-600 dark:text-stone-300">({isTa ? dobInfo.lifePlanet?.ta : dobInfo.lifePlanet?.en})</span>
          </div>
        </div>
        {personalYear && (
          <div className="num-kpi-card p-3 rounded-xl bg-white/80 dark:bg-[#1E1815] border border-amber-900/10 dark:border-amber-500/15">
            <div className="text-[11px] font-semibold text-stone-500 dark:text-stone-400">
              {isTa ? `வருடம் / மாதம் / நாள்` : `Year / Month / Day`}
            </div>
            <div className="text-sm font-black text-[#7A1A22] dark:text-amber-400 mt-0.5">
              {personalYear.num} / {monthDay?.personalMonth || '-'} / {monthDay?.personalDay || '-'}
            </div>
            {monthDay?.dayPlanet && (
              <div className="text-[10px] text-stone-500 dark:text-stone-400 truncate print:whitespace-normal print:overflow-visible print:text-clip">
                {isTa ? `இன்று: ${monthDay.dayPlanet.ta}` : `Today: ${monthDay.dayPlanet.en}`}
              </div>
            )}
          </div>
        )}
        <div className="num-kpi-card p-3 rounded-xl bg-white/80 dark:bg-[#1E1815] border border-amber-900/10 dark:border-amber-500/15">
          <div className="text-[11px] font-semibold text-stone-500 dark:text-stone-400">
            {isTa ? 'நட்பு எண்கள்' : 'Friendly Numbers'}
          </div>
          <div className="text-xs font-black text-emerald-700 dark:text-emerald-400 mt-1">
            {dobInfo.birthPlanet?.friends?.join(', ')}
          </div>
          <div className="text-[10px] text-rose-600 dark:text-rose-400 font-semibold mt-0.5">
            {isTa ? 'தவிர்க்க:' : 'Avoid:'} {dobInfo.birthPlanet?.enemies?.length ? dobInfo.birthPlanet.enemies.join(', ') : (isTa ? 'இல்லை' : 'None')}
          </div>
        </div>
        <div className="num-kpi-card p-3 rounded-xl bg-white/80 dark:bg-[#1E1815] border border-amber-900/10 dark:border-amber-500/15">
          <div className="text-[11px] font-semibold text-stone-500 dark:text-stone-400">
            {isTa ? 'அதிர்ஷ்ட ரத்தினம் & நிறம்' : 'Gemstone & Colour'}
          </div>
          <div className="text-xs font-bold text-stone-800 dark:text-stone-200 mt-1">
            {isTa ? dobInfo.lifePlanet?.gemTa : dobInfo.lifePlanet?.gemEn}
          </div>
          <div className="text-[10px] text-stone-500 dark:text-stone-400 truncate print:whitespace-normal print:overflow-visible print:text-clip">
            {isTa ? dobInfo.lifePlanet?.colorTa : dobInfo.lifePlanet?.colorEn}
          </div>
        </div>
      </div>

      {/* Lo Shu Grid Toggle & Panel */}
      <div className={`num-panel-card rounded-xl border border-amber-900/15 dark:border-amber-500/20 bg-[#FFFDF7] dark:bg-[#1A1512] overflow-hidden print:overflow-visible ${!showLoShu ? 'print:hidden' : 'num-allow-split'}`}>
        <button
          type="button"
          onClick={() => setShowLoShu((v) => !v)}
          className="num-section-bar w-full px-3.5 py-2 bg-[#FAF3E0] dark:bg-[#241B17] border-b border-amber-200/70 dark:border-amber-800/40 flex items-center justify-between text-xs font-black text-[#7A1A22] dark:text-amber-300 cursor-pointer"
        >
          <span className="flex items-center gap-1.5">
            <Grid3X3 className="w-4 h-4" />
            <span>{isTa ? 'லொ ஷு சக்கரம் (Lo Shu Grid), யோகங்கள் & பரிகாரம்' : 'Lo Shu Grid (3×3 Vedic Square), Yoga Planes & Missing Number Remedies'}</span>
          </span>
          <span className="print:hidden">{showLoShu ? '▲' : '▼'}</span>
        </button>

        {showLoShu && loShu.valid && (
          <div className="num-loshu-body p-3.5 grid grid-cols-1 lg:grid-cols-12 gap-4 items-start print:p-2">
            {/* 3x3 Lo Shu Grid */}
            <div className="num-loshu-col-grid lg:col-span-3 flex flex-col items-center">
              <div className="num-loshu-grid grid grid-cols-3 gap-1.5 w-48">
                {gridOrder.map((num) => {
                  const count = loShu.counts[num] || 0;
                  const display = count > 0 ? String(num).repeat(Math.min(count, 4)) + (count > 4 ? `×${count}` : '') : '—';
                  return (
                    <div
                      key={num}
                      className={`num-loshu-cell h-14 rounded-lg border flex flex-col items-center justify-center ${
                        count > 0
                          ? 'num-loshu-present bg-amber-50 dark:bg-amber-950/40 border-amber-400 dark:border-amber-600 text-[#7A1A22] dark:text-amber-300'
                          : 'bg-stone-100/70 dark:bg-stone-900/50 border-stone-200 dark:border-stone-800 text-stone-400'
                      }`}
                    >
                      <span className="text-sm font-black tracking-wider">{display}</span>
                      <span className="num-loshu-planet text-[9px] font-semibold opacity-70 text-center leading-tight px-0.5">{isTa ? PLANET_INFO[num].ta : PLANET_INFO[num].en}</span>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* 8 Planes / Rajayogas */}
            <div className="num-loshu-col-planes lg:col-span-4 space-y-1.5 break-inside-avoid">
              <div className="text-xs font-black text-[#7A1A22] dark:text-amber-300">
                {isTa ? '8 யோகத் தளங்கள் (Arrows of Strength)' : '8 Planes & Rajayogas'}
              </div>
              <div className="space-y-1 print:space-y-0.5">
                {loShu.planes.map((pl) => (
                  <div key={pl.en} className="num-plane-row flex items-center justify-between text-[11px] px-2 py-1 rounded bg-white dark:bg-stone-900/60 border border-stone-200/80 dark:border-stone-800">
                    <span className="font-semibold text-stone-700 dark:text-stone-300">
                      <span className="font-mono font-bold text-[#7A1A22] dark:text-amber-400 mr-1.5">[{pl.nums.join('-')}]</span>
                      {isTa ? pl.ta : pl.en}
                    </span>
                    <span className={`font-black shrink-0 ml-1 ${pl.complete ? 'text-emerald-700 dark:text-emerald-400' : 'text-stone-400'}`}>
                      {pl.complete ? '100% ✓' : `${Math.round((pl.presentCount / 3) * 100)}%`}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Missing Numbers & Remedies */}
            <div className="num-loshu-col-remedies lg:col-span-5 space-y-1.5 break-inside-avoid">
              <div className="text-xs font-black text-[#7A1A22] dark:text-amber-300">
                {isTa ? 'விடுபட்ட எண்கள் & எளிய பரிகாரங்கள்' : 'Missing Numbers & Remedies'}
              </div>
              {loShu.missing.length === 0 ? (
                <div className="text-xs font-bold text-emerald-700 dark:text-emerald-400 p-2 rounded bg-emerald-50 dark:bg-emerald-950/30">
                  {isTa ? 'அனைத்து 9 எண்களும் முழுமையாக உள்ளன (பூரண யோகம்)!' : 'All 9 numbers are present in your chart!'}
                </div>
              ) : (
                <div className="num-remedies-grid space-y-1 max-h-48 overflow-y-auto pr-1 print:max-h-none print:overflow-visible print:pr-0">
                  {loShu.missing.map((m) => (
                    <div key={m.num} className="num-remedy-item text-[11px] p-1.5 rounded bg-white dark:bg-stone-900/60 border border-stone-200/80 dark:border-stone-800">
                      <span className="font-black text-[#7A1A22] dark:text-amber-400">
                        {m.num} ({isTa ? m.planet.ta : m.planet.en}):
                      </span>{' '}
                      <span className="text-stone-700 dark:text-stone-300">{isTa ? m.remedy.ta : m.remedy.en}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* 9-Year Personal Forecast Toggle & Table */}
      <div className={`num-panel-card rounded-xl border border-amber-900/15 dark:border-amber-500/20 bg-[#FFFDF7] dark:bg-[#1A1512] overflow-hidden print:overflow-visible ${!showForecast ? 'print:hidden' : ''}`}>
        <button
          type="button"
          onClick={() => setShowForecast((v) => !v)}
          className="num-section-bar w-full px-3.5 py-2 bg-[#FAF3E0] dark:bg-[#241B17] border-b border-amber-200/70 dark:border-amber-800/40 flex items-center justify-between text-xs font-black text-[#7A1A22] dark:text-amber-300 cursor-pointer"
        >
          <span className="flex items-center gap-1.5">
            <CalendarRange className="w-4 h-4" />
            <span>{isTa ? '9-ஆண்டு தனிநபர் பலன் அட்டவணை (Personal Year Cycle)' : '9-Year Personal Forecast Table'}</span>
          </span>
          <span className="print:hidden">{showForecast ? '▲' : '▼'}</span>
        </button>
        {showForecast && nineYear.length > 0 && (
          <div className="overflow-x-auto print:overflow-visible">
            <table className="w-full text-[11px] border-collapse">
              <thead>
                <tr className="bg-stone-50 dark:bg-stone-900/60 border-b border-stone-200 dark:border-stone-800 text-left text-[#7A1A22] dark:text-amber-300 font-bold">
                  <th className="py-1.5 px-2.5">{isTa ? 'ஆண்டு' : 'Year'}</th>
                  <th className="py-1.5 px-2.5 text-center">{isTa ? 'வருட எண்' : 'Personal Yr'}</th>
                  <th className="py-1.5 px-2.5">{isTa ? 'அதிபதி' : 'Planet'}</th>
                  <th className="py-1.5 px-2.5">{isTa ? 'பொருத்தம்' : 'Harmony'}</th>
                  <th className="py-1.5 px-2.5">{isTa ? 'முக்கிய பலன்' : 'Year Theme'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-200 dark:divide-stone-800">
                {nineYear.map((row) => (
                  <tr key={row.year} className={row.year === new Date().getFullYear() ? 'bg-amber-50/80 dark:bg-amber-950/25 font-semibold' : ''}>
                    <td className="py-1.5 px-2.5 font-mono font-bold text-[#7A1A22] dark:text-amber-300">{row.year}</td>
                    <td className="py-1.5 px-2.5 text-center font-black">{row.num}</td>
                    <td className="py-1.5 px-2.5">{isTa ? row.planet?.ta : row.planet?.en}</td>
                    <td className="py-1.5 px-2.5">
                      <span className={`px-1.5 py-0.5 rounded border text-[10px] font-bold ${TONE_BADGE[row.compat.tone]}`}>
                        {isTa ? row.compat.statusTa : row.compat.statusEn}
                      </span>
                    </td>
                    <td className="py-1.5 px-2.5 text-stone-700 dark:text-stone-300">{isTa ? row.theme?.ta : row.theme?.en}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Kua / Gua Number & Lucky Directions */}
      {kuaInfo && (
        <div className={`num-panel-card rounded-xl border border-amber-900/15 dark:border-amber-500/20 bg-[#FFFDF7] dark:bg-[#1A1512] overflow-hidden print:overflow-visible ${!showKua ? 'print:hidden' : ''}`}>
          <button
            type="button"
            onClick={() => setShowKua((v) => !v)}
            className="num-section-bar w-full px-3.5 py-2 bg-[#FAF3E0] dark:bg-[#241B17] border-b border-amber-200/70 dark:border-amber-800/40 flex items-center justify-between text-xs font-black text-[#7A1A22] dark:text-amber-300 cursor-pointer"
          >
            <span className="flex items-center gap-1.5">
              <Compass className="w-4 h-4" />
              <span>{isTa ? `குவா எண் (Kua ${kuaInfo.kua}) & அதிர்ஷ்ட திசைகள்` : `Kua Number (${kuaInfo.kua}) & Lucky Directions`}</span>
            </span>
            <span className="print:hidden">{showKua ? '▲' : '▼'}</span>
          </button>
          {showKua && (
            <div className="p-3 space-y-2.5 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="font-bold text-[#7A1A22] dark:text-amber-300">
                  {isTa ? `குவா எண்: ${kuaInfo.kua} (${kuaInfo.groupTa})` : `Kua ${kuaInfo.kua} (${kuaInfo.groupEn})`}
                  <span className="hidden print:inline ml-2 text-[10px] font-semibold text-stone-700">
                    ({kuaGender === 'male' ? (isTa ? 'ஆண்' : 'Male') : (isTa ? 'பெண்' : 'Female')})
                  </span>
                </div>
                <div className="flex gap-1.5 print:hidden">
                  {['male', 'female'].map((g) => (
                    <button
                      key={g}
                      type="button"
                      onClick={() => setKuaGender(g)}
                      className={`px-2.5 py-0.5 rounded-md border text-[11px] font-bold cursor-pointer ${
                        kuaGender === g
                          ? 'bg-[#7A1A22] text-amber-100 border-[#7A1A22]'
                          : 'bg-white dark:bg-stone-900 border-stone-300 dark:border-stone-700 text-stone-600'
                      }`}
                    >
                      {g === 'male' ? (isTa ? 'ஆண்' : 'Male') : (isTa ? 'பெண்' : 'Female')}
                    </button>
                  ))}
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div className="p-2.5 rounded-lg bg-emerald-50/70 dark:bg-emerald-950/20 border border-emerald-200 dark:border-emerald-800">
                  <div className="font-black text-emerald-800 dark:text-emerald-300 mb-1">
                    {isTa ? '4 அதிர்ஷ்ட திசைகள்' : '4 Favorable Directions'}
                  </div>
                  <div className="space-y-0.5 text-[11px] text-emerald-900 dark:text-emerald-200">
                    {(isTa ? kuaInfo.luckyTa : kuaInfo.luckyEn).map((d) => <div key={d}>✓ {d}</div>)}
                  </div>
                </div>
                <div className="p-2.5 rounded-lg bg-rose-50/70 dark:bg-rose-950/20 border border-rose-200 dark:border-rose-800">
                  <div className="font-black text-rose-800 dark:text-rose-300 mb-1">
                    {isTa ? 'தவிர்க்க வேண்டிய திசைகள்' : '4 Directions to Avoid'}
                  </div>
                  <div className="space-y-0.5 text-[11px] text-rose-900 dark:text-rose-200">
                    {(isTa ? kuaInfo.avoidTa : kuaInfo.avoidEn).map((d) => <div key={d}>✕ {d}</div>)}
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* 4 Pinnacle Cycles & 4 Challenge Numbers */}
      {pinnacles.length > 0 && (
        <div className={`num-panel-card rounded-xl border border-amber-900/15 dark:border-amber-500/20 bg-[#FFFDF7] dark:bg-[#1A1512] overflow-hidden print:overflow-visible ${!showPinnacles ? 'print:hidden' : ''}`}>
          <button
            type="button"
            onClick={() => setShowPinnacles((v) => !v)}
            className="num-section-bar w-full px-3.5 py-2 bg-[#FAF3E0] dark:bg-[#241B17] border-b border-amber-200/70 dark:border-amber-800/40 flex items-center justify-between text-xs font-black text-[#7A1A22] dark:text-amber-300 cursor-pointer"
          >
            <span className="flex items-center gap-1.5">
              <Award className="w-4 h-4" />
              <span>{isTa ? '4 பருவ சிகரங்கள் (Pinnacles) & சவால் எண்கள்' : '4 Pinnacle Cycles & Challenge Numbers (Age-Wise)'}</span>
            </span>
            <span className="print:hidden">{showPinnacles ? '▲' : '▼'}</span>
          </button>
          {showPinnacles && (
            <div className="overflow-x-auto print:overflow-visible">
              <table className="w-full text-[11px] border-collapse">
                <thead>
                  <tr className="bg-stone-50 dark:bg-stone-900/60 border-b border-stone-200 dark:border-stone-800 text-left text-[#7A1A22] dark:text-amber-300 font-bold">
                    <th className="py-1.5 px-2.5">{isTa ? 'பருவம்' : 'Cycle'}</th>
                    <th className="py-1.5 px-2.5">{isTa ? 'வயது' : 'Age Span'}</th>
                    <th className="py-1.5 px-2.5 text-center">{isTa ? 'சிகர எண்' : 'Pinnacle'}</th>
                    <th className="py-1.5 px-2.5 text-center">{isTa ? 'சவால்' : 'Challenge'}</th>
                    <th className="py-1.5 px-2.5">{isTa ? 'காலப் பலன்' : 'Life Phase Theme'}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-200 dark:divide-stone-800">
                  {pinnacles.map((pc) => (
                    <tr key={pc.cycle}>
                      <td className="py-1.5 px-2.5 font-bold text-[#7A1A22] dark:text-amber-300">#{pc.cycle}</td>
                      <td className="py-1.5 px-2.5 font-mono font-semibold">{isTa ? pc.ageTa : pc.ageEn}</td>
                      <td className="py-1.5 px-2.5 text-center font-black">{pc.pinnacle} ({isTa ? pc.planet?.ta : pc.planet?.en})</td>
                      <td className="py-1.5 px-2.5 text-center font-mono font-bold text-amber-700 dark:text-amber-400">{pc.challenge}</td>
                      <td className="py-1.5 px-2.5 text-stone-700 dark:text-stone-300">{isTa ? pc.theme?.ta : pc.theme?.en}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function BreakdownChips({ breakdown = [] }) {
  if (!breakdown.length) return null;
  return (
    <div className="flex flex-wrap gap-1.5">
      {breakdown.map((item, i) => (
        <span
          key={i}
          className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md border border-amber-300/70 dark:border-amber-700/60 bg-amber-50/80 dark:bg-amber-950/30 text-xs font-mono font-bold text-[#7A1A22] dark:text-amber-300"
        >
          <span>{item.ch}</span>
          <span className="text-[10px] text-stone-500 dark:text-stone-400">({item.val})</span>
        </span>
      ))}
    </div>
  );
}

export default function NumerologyView() {
  const { lang } = useLang();
  const { user, role, hasSubFeatureAccess, requestPlanUpgrade } = useAuth();
  const isTa = lang === 'ta';
  const [subTab, setSubTab] = useState('correction'); // 'correction' | 'child' | 'vehicle' | 'business'
  const activeSubAllowed = !hasSubFeatureAccess || hasSubFeatureAccess(`numerology.${subTab}`);

  // Referred Clients Quick-Search State (for Astrologer)
  const [referredClients, setReferredClients] = useState([]);
  const [globalClientMatches, setGlobalClientMatches] = useState([]);
  const [clientSearch, setClientSearch] = useState('');
  const [showClientDropdown, setShowClientDropdown] = useState(false);
  const [selectedClient, setSelectedClient] = useState(null);

  useEffect(() => {
    if (role !== 'astrologer') return;
    let active = true;
    API.getReferredClients()
      .then((data) => {
        if (active && Array.isArray(data?.clients)) {
          setReferredClients(data.clients);
        }
      })
      .catch(() => {});
    return () => { active = false; };
  }, [role]);

  // Global Client ID (CLI-...) lookup irrespective of astrologer
  useEffect(() => {
    if (role !== 'astrologer') return;
    const raw = clientSearch.trim();
    const compact = raw.replace(/[\s-]+/g, '').toLowerCase();
    if (!/^cli\d{2,}$/i.test(compact)) {
      setGlobalClientMatches([]);
      return;
    }
    let cancelled = false;
    const timer = setTimeout(async () => {
      try {
        const res = await API.searchClients(raw);
        if (!cancelled) {
          setGlobalClientMatches(Array.isArray(res?.clients) ? res.clients : []);
        }
      } catch {
        if (!cancelled) setGlobalClientMatches([]);
      }
    }, 250);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [role, clientSearch]);

  const filteredClients = useMemo(() => {
    const q = clientSearch.trim().toLowerCase();
    const qCompact = q.replace(/[\s-]+/g, '');
    if (!q) return referredClients.slice(0, 12);
    const localHits = referredClients.filter((c) => {
      const cc = (c.clientCode || '').toLowerCase();
      const ccCompact = cc.replace(/[\s-]+/g, '');
      return (
        (c.name || '').toLowerCase().includes(q) ||
        (c.mobile || '').includes(q) ||
        cc.includes(q) ||
        (ccCompact && ccCompact.includes(qCompact))
      );
    });
    const merged = [...globalClientMatches];
    const seen = new Set(merged.map((m) => m.id || m._id || m.clientCode));
    for (const c of localHits) {
      const key = c.id || c._id || c.clientCode;
      if (!seen.has(key)) {
        seen.add(key);
        merged.push(c);
      }
    }
    return merged.slice(0, 12);
  }, [referredClients, globalClientMatches, clientSearch]);

  const handleSelectReferredClient = (client) => {
    if (!client) return;
    setSelectedClient(client);
    setClientSearch(`${client.name || ''}${client.mobile ? ` (${client.mobile})` : ''}`);
    setShowClientDropdown(false);

    const cDob = client.dob ? String(client.dob).slice(0, 10) : '';
    const cName = client.name || '';
    const isFemale = (client.gender || '').toLowerCase() === 'female' || (client.gender || '').includes('பெண்');

    // Populate all numerology tabs with the selected client's details
    if (cDob) {
      setCorrDob(cDob);
      setChildDob(cDob);
      setOwnerDob(cDob);
      setBizDob(cDob);
      setMhDob(cDob);
      setPartnerADob(cDob);
    }
    if (cName) {
      setCorrOriginal(cName);
      setCorrEdited(cName);
      setChildName(cName);
      setPartnerAName(cName);
    }
    if (client.mobile) {
      setMobileInput(String(client.mobile));
    }
    if (client.gender) {
      setChildGender(isFemale ? 'girl' : 'boy');
    }
  };

  // Interactive Name Correction & Checker State
  const [corrMode, setCorrMode] = useState('personal'); // 'personal' | 'baby' | 'business'
  const [corrDob, setCorrDob] = useState('');
  const [corrOriginal, setCorrOriginal] = useState('');
  const [corrEdited, setCorrEdited] = useState('');
  const [corrNakId, setCorrNakId] = useState(0);
  const [corrBizCat, setCorrBizCat] = useState('tech');

  // Child Naming State
  const [childDob, setChildDob] = useState('');
  const [childNakId, setChildNakId] = useState(0);
  const [childName, setChildName] = useState('');
  const [childGender, setChildGender] = useState('all');
  const [startLetter, setStartLetter] = useState('');

  // Vehicle Numerology State
  const [ownerDob, setOwnerDob] = useState('');
  const [vehiclePlate, setVehiclePlate] = useState('');
  const [vehicleColor, setVehicleColor] = useState('white');

  // Business Title State
  const [bizDob, setBizDob] = useState('');
  const [partnerDob, setPartnerDob] = useState('');
  const [bizCategory, setBizCategory] = useState('tech');
  const [bizName, setBizName] = useState('');
  const [bizSuffix, setBizSuffix] = useState('');
  const [savedTitles, setSavedTitles] = useState([]);

  // Mobile & House Numerology State
  const [mhDob, setMhDob] = useState('');
  const [mobileInput, setMobileInput] = useState('');
  const [houseInput, setHouseInput] = useState('');
  const [houseFacing, setHouseFacing] = useState('east');

  // Partner / Marriage Compatibility State
  const [partnerAName, setPartnerAName] = useState('');
  const [partnerADob, setPartnerADob] = useState('');
  const [partnerBName, setPartnerBName] = useState('');
  const [partnerBDob, setPartnerBDob] = useState('');

  // Saved History (localStorage)
  const [showHistory, setShowHistory] = useState(false);
  const [savedHistory, setSavedHistory] = useState(() => {
    try {
      const raw = localStorage.getItem('astrojit_numerology_history');
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });

  const persistHistory = (next) => {
    setSavedHistory(next);
    try {
      localStorage.setItem('astrojit_numerology_history', JSON.stringify(next));
    } catch {}
  };

  const [numSystem, setNumSystem] = useState('chaldean'); // 'chaldean' | 'pythagorean'

  const corrOrigAnalysis = useMemo(() => analyzeChaldeanText(corrOriginal, corrDob, numSystem), [corrOriginal, corrDob, numSystem]);
  const corrEditText = corrEdited || corrOriginal;
  const corrEditAnalysis = useMemo(() => analyzeChaldeanText(corrEditText, corrDob, numSystem), [corrEditText, corrDob, numSystem]);
  const corrTargets = useMemo(() => getRecommendedCompoundTargets(corrDob, corrEditAnalysis.compound), [corrDob, corrEditAnalysis.compound]);
  const corrSuggestions = useMemo(
    () => generateTargetedCorrections(corrOriginal || corrEdited, corrDob, corrMode, corrBizCat, numSystem),
    [corrOriginal, corrEdited, corrDob, corrMode, corrBizCat, numSystem]
  );
  const corrNak = NAKSHATRA_SYLLABLES_27[corrNakId] || NAKSHATRA_SYLLABLES_27[0];
  const corrBizCategoryObj = BUSINESS_CATEGORIES.find((c) => c.id === corrBizCat) || BUSINESS_CATEGORIES[0];

  const selectedNak = NAKSHATRA_SYLLABLES_27[childNakId] || NAKSHATRA_SYLLABLES_27[0];
  const childAnalysis = useMemo(() => analyzeChaldeanText(childName, childDob, numSystem), [childName, childDob, numSystem]);
  const childOptimizations = useMemo(() => generateSpellingOptimizations(childName, childDob, 'child', numSystem), [childName, childDob, numSystem]);
  const childSuggestions = useMemo(() => {
    const activeDob = corrDob || childDob;
    const letterFilter = startLetter.trim().toUpperCase();
    return CURATED_CHILD_NAMES
      .filter((item) => (childGender === 'all' ? true : item.gender === childGender))
      .filter((item) => (!letterFilter ? true : item.name.toUpperCase().startsWith(letterFilter)))
      .map((item) => ({ ...item, ...analyzeChaldeanText(item.name, activeDob, numSystem) }))
      .sort((a, b) => b.compat.score - a.compat.score)
      .slice(0, 12);
  }, [corrDob, childDob, childGender, startLetter, numSystem]);

  const vehicleAnalysis = useMemo(() => analyzeVehiclePlateFull(vehiclePlate, ownerDob, vehicleColor, numSystem), [vehiclePlate, ownerDob, vehicleColor, numSystem]);
  const mobileAnalysis = useMemo(() => analyzeMobileNumber(mobileInput, mhDob), [mobileInput, mhDob]);
  const houseAnalysis = useMemo(() => analyzeHouseNumber(houseInput, mhDob, houseFacing, numSystem), [houseInput, mhDob, houseFacing, numSystem]);
  const partnerAnalysis = useMemo(
    () => analyzePartnerNumerology(partnerAName, partnerADob, partnerBName, partnerBDob, numSystem),
    [partnerAName, partnerADob, partnerBName, partnerBDob, numSystem]
  );

  const handleSaveCurrentCheck = () => {
    let entry = null;
    if (subTab === 'correction' && (corrEditText.trim() || corrDob)) {
      entry = {
        id: Date.now(),
        tab: 'correction',
        typeLabel: isTa ? 'பெயர் திருத்தம்' : 'Name Check',
        title: corrEditText.trim() || 'DOB Check',
        dob: corrDob,
        summary: corrEditText.trim() ? `${corrEditAnalysis.compound} → ${corrEditAnalysis.single} (${corrEditAnalysis.compat.score}%)` : 'DOB Profile',
        payload: { corrMode, corrDob, corrOriginal, corrEdited }
      };
    } else if (subTab === 'vehicle' && (vehiclePlate.trim() || ownerDob)) {
      entry = {
        id: Date.now(),
        tab: 'vehicle',
        typeLabel: isTa ? 'வாகன எண்' : 'Vehicle',
        title: vehiclePlate.trim() || 'Vehicle Check',
        dob: ownerDob,
        summary: vehiclePlate.trim() ? `Digits: ${vehicleAnalysis.digitsSum} → ${vehicleAnalysis.digitsSingle} (${vehicleAnalysis.digitsCompat.score}%)` : 'Owner DOB',
        payload: { ownerDob, vehiclePlate, vehicleColor }
      };
    } else if (subTab === 'business' && (fullBizTitle || bizDob)) {
      entry = {
        id: Date.now(),
        tab: 'business',
        typeLabel: isTa ? 'வணிகப் பெயர்' : 'Business',
        title: fullBizTitle || 'Business Check',
        dob: bizDob,
        summary: fullBizTitle ? `${bizFullAnalysis.compound} → ${bizFullAnalysis.single} (${bizFullAnalysis.compat.score}%)` : 'Founder DOB',
        payload: { bizDob, partnerDob, bizCategory, bizName, bizSuffix }
      };
    } else if (subTab === 'mobile_house' && (mobileInput.trim() || houseInput.trim())) {
      entry = {
        id: Date.now(),
        tab: 'mobile_house',
        typeLabel: isTa ? 'மொபைல் & வீடு' : 'Mobile & House',
        title: [mobileInput.trim(), houseInput.trim()].filter(Boolean).join(' / '),
        dob: mhDob,
        summary: `${mobileAnalysis.valid ? `Mob: ${mobileAnalysis.total}→${mobileAnalysis.single}` : ''} ${houseAnalysis.valid ? `House: ${houseAnalysis.compound}→${houseAnalysis.single}` : ''}`.trim(),
        payload: { mhDob, mobileInput, houseInput, houseFacing }
      };
    } else if (subTab === 'partner' && (partnerADob || partnerBDob)) {
      entry = {
        id: Date.now(),
        tab: 'partner',
        typeLabel: isTa ? 'திருமணப் பொருத்தம்' : 'Partner Match',
        title: `${partnerAName || 'Partner A'} & ${partnerBName || 'Partner B'}`,
        dob: `${partnerADob} / ${partnerBDob}`,
        summary: `${partnerAnalysis.overallScore}% — ${isTa ? partnerAnalysis.overallTa : partnerAnalysis.overallEn}`,
        payload: { partnerAName, partnerADob, partnerBName, partnerBDob }
      };
    }
    if (!entry) return;
    entry.savedAt = new Date().toLocaleString();
    persistHistory([entry, ...savedHistory].slice(0, 30));
    setShowHistory(true);
  };

  const handleLoadHistoryItem = (item) => {
    const p = item.payload || {};
    setSubTab(item.tab);
    if (item.tab === 'correction') {
      setCorrMode(p.corrMode || 'personal');
      setCorrDob(p.corrDob || '');
      setCorrOriginal(p.corrOriginal || '');
      setCorrEdited(p.corrEdited || '');
    } else if (item.tab === 'vehicle') {
      setOwnerDob(p.ownerDob || '');
      setVehiclePlate(p.vehiclePlate || '');
      setVehicleColor(p.vehicleColor || 'white');
    } else if (item.tab === 'business') {
      setBizDob(p.bizDob || '');
      setPartnerDob(p.partnerDob || '');
      setBizCategory(p.bizCategory || 'tech');
      setBizName(p.bizName || '');
      setBizSuffix(p.bizSuffix || '');
    } else if (item.tab === 'mobile_house') {
      setMhDob(p.mhDob || '');
      setMobileInput(p.mobileInput || '');
      setHouseInput(p.houseInput || '');
      setHouseFacing(p.houseFacing || 'east');
    } else if (item.tab === 'partner') {
      setPartnerAName(p.partnerAName || '');
      setPartnerADob(p.partnerADob || '');
      setPartnerBName(p.partnerBName || '');
      setPartnerBDob(p.partnerBDob || '');
    }
  };

  const fullBizTitle = `${bizName} ${bizSuffix}`.trim();
  const bizBrandOnly = useMemo(() => analyzeChaldeanText(bizName, bizDob, numSystem), [bizName, bizDob, numSystem]);
  const bizFullAnalysis = useMemo(() => analyzeChaldeanText(fullBizTitle, bizDob, numSystem), [fullBizTitle, bizDob, numSystem]);
  const bizPartnerCompat = useMemo(() => {
    const pInfo = computeDobNumbers(partnerDob);
    return pInfo.valid ? getCompatibilityWithDob(bizFullAnalysis.single, pInfo) : null;
  }, [partnerDob, bizFullAnalysis.single]);
  const bizOptimizations = useMemo(() => generateSpellingOptimizations(bizName, bizDob, 'business'), [bizName, bizDob]);
  const activeCategory = useMemo(
    () => BUSINESS_CATEGORIES.find((c) => c.id === bizCategory) || BUSINESS_CATEGORIES[0],
    [bizCategory]
  );
  const bizComparison = useMemo(() => {
    return savedTitles.map((title) => {
      const res = analyzeChaldeanText(title, bizDob, numSystem);
      const industryAligned = activeCategory.idealNumbers.includes(res.single);
      return { title, ...res, industryAligned };
    });
  }, [savedTitles, bizDob, activeCategory, numSystem]);

  const addBizCandidate = () => {
    const trimmed = fullBizTitle.trim();
    if (!trimmed) return;
    if (!savedTitles.some((t) => t.toLowerCase() === trimmed.toLowerCase())) {
      setSavedTitles((prev) => [...prev, trimmed]);
    }
  };

  const chaldeanMatrix = [
    ['1', 'A, I, J, Q, Y'], ['2', 'B, K, R'], ['3', 'C, G, L, S'], ['4', 'D, M, T'],
    ['5', 'E, H, N, X'], ['6', 'U, V, W'], ['7', 'O, Z'], ['8', 'F, P']
  ];
  const pythagoreanMatrix = [
    ['1', 'A, J, S'], ['2', 'B, K, T'], ['3', 'C, L, U'],
    ['4', 'D, M, V'], ['5', 'E, N, W'], ['6', 'F, O, X'],
    ['7', 'G, P, Y'], ['8', 'H, Q, Z'], ['9', 'I, R']
  ];
  const activeMatrix = numSystem === 'pythagorean' ? pythagoreanMatrix : chaldeanMatrix;

  const numerologyPrintMeta = useMemo(() => {
    const sysLabel = numSystem === 'pythagorean'
      ? (isTa ? 'பைதாகரஸ் (1–9)' : 'Pythagorean (1–9)')
      : (isTa ? 'சால்டியன் (1–8)' : 'Chaldean (1–8)');
    const fmtDob = (raw) => {
      if (!raw) return '—';
      const base = formatDobDDMMYYYY(raw, raw);
      const parts = String(raw).trim().split(/[-/.]/);
      let y, m, d;
      if (parts.length === 3 && parts[0].length === 4) { [y, m, d] = parts.map(Number); }
      else if (parts.length === 3 && parts[2].length === 4) { [d, m, y] = parts.map(Number); }
      if (y && m >= 1 && m <= 12 && d >= 1 && d <= 31) {
        const dow = new Date(Date.UTC(y, m - 1, d)).getUTCDay();
        const daysEn = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
        const daysTa = ['ஞாயிறு', 'திங்கள்', 'செவ்வாய்', 'புதன்', 'வியாழன்', 'வெள்ளி', 'சனி'];
        return `${base} / ${isTa ? daysTa[dow] : daysEn[dow]}`;
      }
      return base;
    };
    const fmtBirthLife = (rawDob) => {
      const info = computeDobNumbers(rawDob);
      if (!info?.valid) return { birth: '—', life: '—' };
      return {
        birth: `${info.birthNum} (${isTa ? info.birthPlanet?.ta : info.birthPlanet?.en})`,
        life: `${info.lifePathNum} (${isTa ? info.lifePlanet?.ta : info.lifePlanet?.en})`,
      };
    };

    if (subTab === 'child') {
      const bl = fmtBirthLife(childDob);
      return {
        titleEn: 'CHILD NAMING NUMEROLOGY REPORT',
        titleTa: 'குழந்தை பெயர் எண் கணித அறிக்கை',
        customDetails: {
          subjectName: childName.trim() || selectedClient?.name || (isTa ? 'குழந்தை பெயர் ஆய்வு' : 'Child Naming Analysis'),
          clientCode: selectedClient?.clientCode,
          leftRows: [
            { label: isTa ? 'நட்சத்திரம்' : 'Nakshatra', value: isTa ? selectedNak.ta : selectedNak.en, highlight: true },
            { label: isTa ? 'நாம எழுத்துக்கள்' : 'Syllables', value: isTa ? selectedNak.syllablesTa : selectedNak.syllablesEn },
            { label: isTa ? 'எண் முறை' : 'System', value: sysLabel },
          ],
          rightRows: [
            { label: isTa ? 'பிறந்த தேதி' : 'Date of Birth', value: fmtDob(childDob) },
            { label: isTa ? 'பிறப்பு எண்' : 'Birth / Psychic', value: bl.birth },
            { label: isTa ? 'விதி எண்' : 'Life Path', value: bl.life },
          ],
        },
      };
    }

    if (subTab === 'vehicle') {
      const bl = fmtBirthLife(ownerDob);
      return {
        titleEn: 'VEHICLE NUMEROLOGY & COLOUR REPORT',
        titleTa: 'வாகன எண் & நிறக் கணித அறிக்கை',
        customDetails: {
          subjectName: selectedClient?.name || vehiclePlate.trim() || (isTa ? 'வாகன எண் ஆய்வு' : 'Vehicle Numerology'),
          clientCode: selectedClient?.clientCode,
          leftRows: [
            { label: isTa ? 'வாகன எண்' : 'Vehicle No.', value: vehiclePlate.trim() || '—', highlight: true },
            { label: isTa ? 'வாகன நிறம்' : 'Vehicle Colour', value: isTa ? vehicleAnalysis.colorObj?.ta : vehicleAnalysis.colorObj?.en },
            { label: isTa ? 'எண் முறை' : 'System', value: sysLabel },
          ],
          rightRows: [
            { label: isTa ? 'பிறந்த தேதி' : 'Owner DOB', value: fmtDob(ownerDob) },
            { label: isTa ? 'பிறப்பு எண்' : 'Birth / Psychic', value: bl.birth },
            { label: isTa ? 'விதி எண்' : 'Life Path', value: bl.life },
          ],
        },
      };
    }

    if (subTab === 'business') {
      const bl = fmtBirthLife(bizDob);
      return {
        titleEn: 'BUSINESS TITLE NUMEROLOGY REPORT',
        titleTa: 'வணிகப் பெயர் எண் கணித அறிக்கை',
        customDetails: {
          subjectName: fullBizTitle || selectedClient?.name || (isTa ? 'வணிகப் பெயர் ஆய்வு' : 'Business Title Analysis'),
          clientCode: selectedClient?.clientCode,
          leftRows: [
            { label: isTa ? 'வணிகப் பெயர்' : 'Business Title', value: fullBizTitle || '—', highlight: true },
            { label: isTa ? 'வணிகத் துறை' : 'Industry', value: isTa ? activeCategory?.ta : activeCategory?.en },
            { label: isTa ? 'எண் முறை' : 'System', value: sysLabel },
          ],
          rightRows: [
            { label: isTa ? 'உரிமையாளர் DOB' : 'Founder DOB', value: fmtDob(bizDob) },
            { label: isTa ? 'கூட்டாளர் DOB' : 'Partner DOB', value: partnerDob ? fmtDob(partnerDob) : '—' },
            { label: isTa ? 'பிறப்பு / விதி' : 'Birth / Destiny', value: `${bl.birth} • ${bl.life}` },
          ],
        },
      };
    }

    if (subTab === 'mobile_house') {
      const bl = fmtBirthLife(mhDob);
      return {
        titleEn: 'MOBILE & HOUSE NUMEROLOGY REPORT',
        titleTa: 'மொபைல் & வீட்டு எண் கணித அறிக்கை',
        customDetails: {
          subjectName: selectedClient?.name || [mobileInput.trim(), houseInput.trim()].filter(Boolean).join(' / ') || (isTa ? 'மொபைல் & வீடு ஆய்வு' : 'Mobile & House Numerology'),
          clientCode: selectedClient?.clientCode,
          leftRows: [
            { label: isTa ? 'மொபைல் எண்' : 'Mobile No.', value: mobileInput.trim() || '—', highlight: true },
            { label: isTa ? 'வீட்டு எண்' : 'House / Door', value: houseInput.trim() || '—' },
            { label: isTa ? 'வாசல் திசை' : 'Facing', value: isTa ? houseAnalysis.dirObj?.ta : houseAnalysis.dirObj?.en },
          ],
          rightRows: [
            { label: isTa ? 'பிறந்த தேதி' : 'Owner DOB', value: fmtDob(mhDob) },
            { label: isTa ? 'எண் முறை' : 'System', value: sysLabel },
            { label: isTa ? 'பிறப்பு / விதி' : 'Birth / Destiny', value: `${bl.birth} • ${bl.life}` },
          ],
        },
      };
    }

    if (subTab === 'partner') {
      return {
        titleEn: 'PARTNER NUMEROLOGY COMPATIBILITY REPORT',
        titleTa: 'கூட்டாளர் & திருமண எண் கணிதப் பொருத்த அறிக்கை',
        customDetails: {
          subjectName: `${partnerAName.trim() || (isTa ? 'நபர் A' : 'Partner A')} & ${partnerBName.trim() || (isTa ? 'நபர் B' : 'Partner B')}`,
          clientCode: selectedClient?.clientCode,
          leftRows: [
            { label: isTa ? 'நபர் A' : 'Partner A', value: partnerAName.trim() || '—', highlight: true },
            { label: isTa ? 'நபர் A DOB' : 'Partner A DOB', value: fmtDob(partnerADob) },
            { label: isTa ? 'எண் முறை' : 'System', value: sysLabel },
          ],
          rightRows: [
            { label: isTa ? 'நபர் B' : 'Partner B', value: partnerBName.trim() || '—', highlight: true },
            { label: isTa ? 'நபர் B DOB' : 'Partner B DOB', value: fmtDob(partnerBDob) },
            {
              label: isTa ? 'மொத்தப் பொருத்தம்' : 'Overall Match',
              value: partnerAnalysis.aDob.valid && partnerAnalysis.bDob.valid
                ? `${partnerAnalysis.overallScore}% (${isTa ? partnerAnalysis.overallTa : partnerAnalysis.overallEn})`
                : '—',
            },
          ],
        },
      };
    }

    // Default: 'correction' (Personal / Baby / Business Name Checker)
    const bl = fmtBirthLife(corrDob);
    const modeLabel = corrMode === 'baby'
      ? (isTa ? 'குழந்தை பெயர் சரிபார்ப்பு' : 'Baby Name Checker')
      : corrMode === 'business'
        ? (isTa ? 'வணிகப் பெயர் சரிபார்ப்பு' : 'Business Name Checker')
        : (isTa ? 'தனிநபர் பெயர் திருத்தம்' : 'Personal Name Correction');
    const nameDisplay = corrOriginal.trim()
      ? (corrEdited.trim() && corrEdited.trim() !== corrOriginal.trim() ? `${corrOriginal.trim()} → ${corrEdited.trim()}` : corrOriginal.trim())
      : (corrEdited.trim() || '—');

    return {
      titleEn: numSystem === 'pythagorean' ? 'VEDIC & PYTHAGOREAN NUMEROLOGY REPORT' : 'VEDIC & CHALDEAN NUMEROLOGY REPORT',
      titleTa: numSystem === 'pythagorean' ? 'வேத & பைதாகரஸ் எண் கணித அறிக்கை' : 'வேத & சால்டியன் எண் கணித அறிக்கை',
      customDetails: {
        subjectName: corrEditText.trim() || corrOriginal.trim() || selectedClient?.name || (isTa ? 'எண் கணித அறிக்கை' : 'Numerology Report'),
        clientCode: selectedClient?.clientCode,
        leftRows: [
          { label: isTa ? 'பகுப்பாய்வு வகை' : 'Analysis Type', value: modeLabel, highlight: true },
          { label: isTa ? 'எண் முறை' : 'System', value: sysLabel },
          { label: isTa ? 'பெயர்' : 'Tested Name', value: nameDisplay },
        ],
        rightRows: [
          { label: isTa ? 'பிறந்த தேதி' : 'Date of Birth', value: fmtDob(corrDob) },
          { label: isTa ? 'பிறப்பு எண்' : 'Birth / Psychic', value: bl.birth },
          { label: isTa ? 'விதி எண்' : 'Life Path', value: bl.life },
        ],
      },
    };
  }, [
    subTab, numSystem, isTa, selectedClient,
    corrMode, corrDob, corrOriginal, corrEdited, corrEditText,
    childDob, childName, selectedNak,
    ownerDob, vehiclePlate, vehicleAnalysis,
    bizDob, partnerDob, fullBizTitle, activeCategory,
    mhDob, mobileInput, houseInput, houseAnalysis,
    partnerAName, partnerADob, partnerBName, partnerBDob, partnerAnalysis,
  ]);

  return (
    <div className="space-y-3.5">
      {/* Header Banner */}
      <div className="rounded-2xl border border-amber-900/15 dark:border-amber-500/20 bg-gradient-to-r from-[#FFFDF7] via-[#FAF3E0] to-[#FFFDF7] dark:from-[#1D1613] dark:via-[#241A15] dark:to-[#1D1613] p-3 sm:p-4 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#7A1A22]/10 dark:bg-amber-500/15 text-[#7A1A22] dark:text-amber-300 text-[11px] font-bold uppercase tracking-wider mb-1.5">
            <Hash className="w-3.5 h-3.5" />
            <span>
              {numSystem === 'pythagorean'
                ? (isTa ? 'வைதீக & பைதாகரஸ் எண் கணிதம்' : 'Vedic & Pythagorean Numerology Suite')
                : (isTa ? 'வைதீக & சால்டியன் எண் கணிதம்' : 'Vedic & Chaldean Numerology Suite')}
            </span>
          </div>
          <h1 className="text-base sm:text-base font-black text-[#7A1A22] dark:text-amber-300">
            {isTa ? 'எண் கணிதம் — குழந்தை பெயர், வாகனம் & வணிகப் பெயர்' : 'Numerology — Child Naming, Vehicle & Business Title'}
          </h1>
          <p className="text-xs text-stone-600 dark:text-stone-400 mt-0.5">
            {isTa
              ? `லொ ஷு சக்கரம், நட்சத்திர எழுத்துக்கள், ${numSystem === 'pythagorean' ? 'பைதாகரஸ்' : 'சால்டியன்'} கூட்டு எண் மற்றும் எழுத்துத் திருத்தப் பரிந்துரைகள்.`
              : `Complete Lo Shu Grid, Nakshatra starting syllables, ${numSystem === 'pythagorean' ? 'Pythagorean' : 'Chaldean'} compound analysis & auto-spelling optimizer.`}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
          <div className="inline-flex rounded-xl border border-amber-300 dark:border-amber-700 overflow-hidden bg-white dark:bg-stone-900">
            {[
              { id: 'chaldean', label: isTa ? 'சால்டியன் (1–8)' : 'Chaldean (1–8)' },
              { id: 'pythagorean', label: isTa ? 'பைதாகரஸ் (1–9)' : 'Pythagorean (1–9)' }
            ].map((sys) => (
              <button
                key={sys.id}
                type="button"
                onClick={() => setNumSystem(sys.id)}
                className={`px-2.5 py-1.5 text-[11px] font-bold cursor-pointer transition-colors ${
                  numSystem === sys.id
                    ? 'bg-[#7A1A22] text-amber-100'
                    : 'text-stone-600 dark:text-stone-400 hover:bg-amber-50 dark:hover:bg-stone-800'
                }`}
              >
                {sys.label}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={handleSaveCurrentCheck}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-amber-400 dark:border-amber-600 bg-amber-50 dark:bg-amber-950/40 text-[#7A1A22] dark:text-amber-300 text-xs font-bold hover:bg-amber-100 cursor-pointer"
          >
            <Bookmark className="w-3.5 h-3.5" />
            <span>{isTa ? 'சேமி' : 'Save'}</span>
          </button>
          <button
            type="button"
            onClick={() => setShowHistory((v) => !v)}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 text-stone-700 dark:text-stone-300 text-xs font-bold hover:bg-stone-50 cursor-pointer"
          >
            <History className="w-3.5 h-3.5" />
            <span>{isTa ? `வரலாறு (${savedHistory.length})` : `History (${savedHistory.length})`}</span>
          </button>
          <button
            type="button"
            onClick={() => printElementById('printable-numerology', `AstroJit_Numerology_${subTab}`, { pageSize: 'A4 portrait', pageMargin: '12mm 10mm', printType: 'numerology' })}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#7A1A22] hover:bg-[#5E1218] text-amber-100 text-xs font-bold shadow-sm transition-colors cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>{isTa ? 'அச்சிடு / PDF' : 'Print'}</span>
          </button>
        </div>
      </div>

      {/* Saved History Drawer */}
      {showHistory && (
        <div className="rounded-2xl border border-amber-900/15 dark:border-amber-500/20 bg-white dark:bg-[#1A1512] p-3 shadow-sm space-y-2">
          <div className="flex items-center justify-between border-b border-amber-200/60 dark:border-amber-800/40 pb-1.5">
            <span className="text-xs font-black text-[#7A1A22] dark:text-amber-300 flex items-center gap-1.5">
              <History className="w-3.5 h-3.5" />
              <span>{isTa ? 'சேமிக்கப்பட்ட எண் கணிதப் பதிவுகள்' : 'Saved Numerology History'}</span>
            </span>
            {savedHistory.length > 0 && (
              <button
                type="button"
                onClick={() => persistHistory([])}
                className="text-[11px] font-bold text-rose-600 hover:underline cursor-pointer"
              >
                {isTa ? 'அனைத்தையும் அழி' : 'Clear All'}
              </button>
            )}
          </div>
          {savedHistory.length === 0 ? (
            <div className="text-xs text-stone-500 py-2 text-center">
              {isTa ? 'சேமிக்கப்பட்ட பதிவுகள் இல்லை. "சேமி" பொத்தானை அழுத்தவும்.' : 'No saved checks yet. Click "Save" above to store any result.'}
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 max-h-52 overflow-y-auto">
              {savedHistory.map((item) => (
                <div key={item.id} className="p-2.5 rounded-xl border border-stone-200 dark:border-stone-700 bg-[#FFFDF7] dark:bg-stone-900/60 flex items-start justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => handleLoadHistoryItem(item)}
                    className="text-left flex-1 min-w-0 cursor-pointer"
                  >
                    <div className="text-[10px] font-bold uppercase text-amber-700 dark:text-amber-400">{item.typeLabel}</div>
                    <div className="text-xs font-black text-[#7A1A22] dark:text-amber-300 truncate">{item.title}</div>
                    <div className="text-[11px] text-stone-600 dark:text-stone-400 truncate">{item.summary}</div>
                    <div className="text-[10px] text-stone-400 mt-0.5">{item.savedAt}</div>
                  </button>
                  <button
                    type="button"
                    onClick={() => persistHistory(savedHistory.filter((h) => h.id !== item.id))}
                    className="text-stone-400 hover:text-rose-600 cursor-pointer shrink-0"
                    title="Delete"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Referred Clients Search & Quick-Select (Astrologer) */}
      {role === 'astrologer' && (
        <div className="relative rounded-2xl border border-amber-900/15 dark:border-amber-500/20 bg-white dark:bg-[#1A1512] p-2.5 sm:p-3 shadow-sm">
          <div className="flex flex-col sm:flex-row sm:items-center gap-2.5">
            <div className="flex items-center gap-2 text-xs font-black text-[#7A1A22] dark:text-amber-300 shrink-0">
              <Users className="w-4 h-4" />
              <span>{isTa ? 'பரிந்துரைக்கப்பட்ட வாடிக்கையாளர் தேர்வு:' : 'Select Referred Client:'}</span>
            </div>
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={clientSearch}
                onFocus={() => setShowClientDropdown(true)}
                onChange={(e) => {
                  setClientSearch(e.target.value);
                  setShowClientDropdown(true);
                }}
                placeholder={
                  isTa
                    ? `Client ID (CLI-...), பெயர் அல்லது மொபைல் எண் தேடுங்கள்...`
                    : `Search by Client ID (CLI-...), Name or Mobile...`
                }
                className="w-full pl-9 pr-8 py-2 rounded-xl border border-stone-300 dark:border-stone-700 bg-[#FFFDF7] dark:bg-stone-900 text-xs font-semibold"
              />
              {clientSearch && (
                <button
                  type="button"
                  onClick={() => {
                    setClientSearch('');
                    setSelectedClient(null);
                    setShowClientDropdown(false);
                  }}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-600 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              )}

              {showClientDropdown && filteredClients.length > 0 && (
                <div className="absolute z-30 left-0 right-0 mt-1 max-h-60 overflow-y-auto rounded-xl border border-amber-300 dark:border-amber-700 bg-white dark:bg-[#1E1815] shadow-xl divide-y divide-stone-100 dark:divide-stone-800">
                  {filteredClients.map((c) => (
                    <button
                      key={c._id || c.mobile || c.name}
                      type="button"
                      onClick={() => handleSelectReferredClient(c)}
                      className="w-full text-left px-3.5 py-2 hover:bg-amber-50 dark:hover:bg-amber-950/30 flex items-center justify-between gap-2 cursor-pointer"
                    >
                      <div>
                        <div className="text-xs font-bold text-[#7A1A22] dark:text-amber-300 flex items-center gap-1.5">
                          <span>{c.name || '---'}</span>
                          {c.clientCode && (
                            <span className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-amber-100/80 dark:bg-amber-900/40 text-amber-900 dark:text-amber-200">
                              {c.clientCode}
                            </span>
                          )}
                        </div>
                        <div className="text-[11px] text-stone-500">
                          {c.mobile || ''} {c.dob ? `• DOB: ${String(c.dob).slice(0, 10)}` : ''}
                        </div>
                      </div>
                      <span className="text-[10px] px-2 py-0.5 rounded-full bg-amber-100 dark:bg-amber-900/50 text-[#7A1A22] dark:text-amber-300 font-bold">
                        {isTa ? 'தேர்வு' : 'Select'}
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>
            {selectedClient && (
              <span className="text-[11px] font-bold text-emerald-700 dark:text-emerald-400 shrink-0">
                ✓ {selectedClient.name}
              </span>
            )}
          </div>
        </div>
      )}

      {/* Sub-module Navigation Tabs (5 Clear Tools) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2">
        {[
          {
            id: 'correction',
            icon: Wand2,
            en: '1. Name & Baby',
            ta: '1. பெயர் & குழந்தை',
            descEn: 'Name correction & baby naming',
            descTa: 'பெயர் திருத்தம் & குழந்தை பெயர்'
          },
          {
            id: 'vehicle',
            icon: Car,
            en: '2. Vehicle',
            ta: '2. வாகனம்',
            descEn: 'Plate digits, series & colour',
            descTa: 'வாகன எண் & நிறம்'
          },
          {
            id: 'business',
            icon: Briefcase,
            en: '3. Business Title',
            ta: '3. வணிகப் பெயர்',
            descEn: 'Shop/company name & industry',
            descTa: 'நிறுவனப் பெயர் & துறை'
          },
          {
            id: 'mobile_house',
            icon: Smartphone,
            en: '4. Mobile & House',
            ta: '4. மொபைல் & வீடு',
            descEn: 'Phone number & door/flat no.',
            descTa: 'மொபைல் எண் & வீட்டு எண்'
          },
          {
            id: 'partner',
            icon: HeartHandshake,
            en: '5. Partner Match',
            ta: '5. பொருத்தம்',
            descEn: 'Marriage & partner harmony',
            descTa: 'திருமண & கூட்டாளர் பொருத்தம்'
          }
        ].map((tab) => {
          const Icon = tab.icon;
          const active = subTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setSubTab(tab.id)}
              className={`text-left p-3.5 rounded-2xl border transition-all cursor-pointer flex items-start gap-3 ${
                active
                  ? 'bg-[#7A1A22] text-amber-100 border-[#7A1A22] shadow-md'
                  : 'bg-white dark:bg-[#1E1815] text-stone-700 dark:text-stone-300 border-amber-900/15 dark:border-amber-500/20 hover:bg-amber-50 dark:hover:bg-stone-800'
              }`}
            >
              <Icon className="w-5 h-5 shrink-0 mt-0.5" />
              <div className="flex-1 min-w-0">
                <div className="text-xs font-black flex items-center justify-between gap-1">
                  <span>{isTa ? tab.ta : tab.en}</span>
                  {hasSubFeatureAccess && !hasSubFeatureAccess(`numerology.${tab.id}`) && (
                    <Lock className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                  )}
                </div>
                <div className={`text-[11px] mt-0.5 ${active ? 'text-amber-100/80' : 'text-stone-500 dark:text-stone-400'}`}>
                  {isTa ? tab.descTa : tab.descEn}
                </div>
              </div>
            </button>
          );
        })}
      </div>

      {/* Printable Content Area */}
      <div id="printable-numerology" className="space-y-3.5 print:space-y-0">
        <GuidancePrintStyle printId="printable-numerology" isTa={isTa} />
        <style>{`
          @media print {
            #printable-numerology .space-y-3 > * + *,
            #printable-numerology .space-y-3\\.5 > * + * {
              margin-top: 6px !important;
            }
            #printable-numerology .rounded-2xl.num-print-flow,
            #printable-numerology .num-print-flow {
              border: none !important;
              padding: 0 !important;
              margin-bottom: 0 !important;
              background: transparent !important;
              break-inside: auto !important;
              page-break-inside: auto !important;
            }
            #printable-numerology .rounded-xl.num-allow-split,
            #printable-numerology .rounded-2xl.num-allow-split,
            #printable-numerology .num-allow-split {
              break-inside: auto !important;
              page-break-inside: auto !important;
            }
            #printable-numerology .num-avoid-split {
              break-inside: avoid !important;
              page-break-inside: avoid !important;
            }
            #printable-numerology .rounded-xl {
              padding: 5px 7px !important;
              margin-bottom: 0 !important;
              border: 1px solid #374151 !important;
              border-radius: 2px !important;
            }
            #printable-numerology .rounded-2xl:not(.num-print-flow) {
              padding: 6px 8px !important;
              margin-bottom: 0 !important;
              border: 1px solid #000000 !important;
              border-radius: 2px !important;
            }
            #printable-numerology .num-kpi-5 {
              display: grid !important;
              grid-template-columns: repeat(5, minmax(0, 1fr)) !important;
              gap: 5px !important;
            }
            #printable-numerology .num-kpi-5 > div.rounded-xl.num-kpi-card {
              border: 1px solid #1F2937 !important;
              border-radius: 2px !important;
              background: #FFFFFF !important;
              padding: 5px 6px !important;
              margin-bottom: 0 !important;
            }
            #printable-numerology .num-loshu-body {
              display: grid !important;
              grid-template-columns: 196px minmax(0, 1fr) !important;
              gap: 8px 10px !important;
              padding: 6px 7px !important;
              align-items: start !important;
            }
            #printable-numerology .num-loshu-col-grid {
              grid-column: 1 / 2 !important;
              justify-self: center !important;
            }
            #printable-numerology .num-loshu-col-planes {
              grid-column: 2 / 3 !important;
            }
            #printable-numerology .num-loshu-col-remedies {
              grid-column: 1 / -1 !important;
              border-top: 1px dashed #9CA3AF !important;
              padding-top: 5px !important;
            }
            #printable-numerology .num-plane-row {
              padding: 2px 5px !important;
              font-size: 9.5px !important;
              line-height: 1.25 !important;
              border: 1px solid #9CA3AF !important;
              border-radius: 2px !important;
              margin-bottom: 0 !important;
            }
            #printable-numerology .num-remedies-grid {
              display: grid !important;
              grid-template-columns: repeat(2, minmax(0, 1fr)) !important;
              gap: 4px !important;
              margin-top: 0 !important;
            }
            #printable-numerology .num-remedies-grid > * + * {
              margin-top: 0 !important;
            }
            #printable-numerology .num-remedy-item {
              padding: 3px 5px !important;
              font-size: 9.5px !important;
              line-height: 1.25 !important;
              border: 1px solid #9CA3AF !important;
              border-radius: 2px !important;
              break-inside: avoid !important;
              page-break-inside: avoid !important;
            }
            #printable-numerology .num-compare-grid {
              display: grid !important;
              grid-template-columns: minmax(0, 1fr) 22px minmax(0, 1fr) !important;
              gap: 6px !important;
              align-items: stretch !important;
            }
            #printable-numerology .num-compare-grid > div {
              grid-column: auto !important;
              margin-bottom: 0 !important;
              padding: 6px 8px !important;
            }
            #printable-numerology .num-grid-3 {
              display: grid !important;
              grid-template-columns: repeat(3, minmax(0, 1fr)) !important;
              gap: 5px !important;
            }
            #printable-numerology .num-grid-3 > button,
            #printable-numerology .num-grid-3 > div {
              margin-bottom: 0 !important;
              padding: 4px 6px !important;
              border: 1px solid #4B5563 !important;
              border-radius: 2px !important;
              break-inside: avoid !important;
              page-break-inside: avoid !important;
            }
            #printable-numerology .num-grid-4 {
              display: grid !important;
              grid-template-columns: repeat(4, minmax(0, 1fr)) !important;
              gap: 0 !important;
            }
            #printable-numerology .rounded-xl.num-panel-card,
            #printable-numerology .rounded-2xl.num-panel-card,
            #printable-numerology .rounded-2xl.num-matrix-card {
              padding: 0 !important;
            }
            #printable-numerology .num-section-bar {
              background: #F3F4F6 !important;
              color: #7A1A22 !important;
              border-bottom: 1px solid #000000 !important;
              padding: 4px 7px !important;
              margin: 0 !important;
              width: 100% !important;
              break-after: avoid !important;
              page-break-after: avoid !important;
              -webkit-print-color-adjust: exact !important;
              print-color-adjust: exact !important;
            }
            #printable-numerology .num-matrix-card > div:last-child > div {
              padding: 4px 6px !important;
              border-color: #9CA3AF !important;
            }
            #printable-numerology .num-loshu-grid {
              display: grid !important;
              grid-template-columns: repeat(3, minmax(0, 1fr)) !important;
              gap: 4px !important;
              width: 188px !important;
            }
            #printable-numerology .num-loshu-cell {
              border: 1px solid #6B7280 !important;
              border-radius: 2px !important;
              background: #FFFFFF !important;
              color: #111827 !important;
              height: 48px !important;
              -webkit-print-color-adjust: exact !important;
              print-color-adjust: exact !important;
            }
            #printable-numerology .num-loshu-grid .num-loshu-cell.num-loshu-present {
              border: 1.5px solid #111827 !important;
              background: #E5E7EB !important;
              color: #000000 !important;
              -webkit-print-color-adjust: exact !important;
              print-color-adjust: exact !important;
            }
            #printable-numerology .num-loshu-planet {
              color: #1F2937 !important;
              opacity: 1 !important;
              font-weight: 700 !important;
            }
            #printable-numerology table {
              width: 100% !important;
              border-collapse: collapse !important;
              font-size: 9px !important;
            }
            #printable-numerology table thead {
              display: table-header-group !important;
            }
            #printable-numerology table tr {
              break-inside: avoid !important;
              page-break-inside: avoid !important;
            }
            #printable-numerology table th {
              background: #F3F4F6 !important;
              color: #000000 !important;
              border: 1px solid #374151 !important;
              padding: 3px 5px !important;
              -webkit-print-color-adjust: exact !important;
              print-color-adjust: exact !important;
            }
            #printable-numerology table td {
              border: 1px solid #6B7280 !important;
              padding: 3px 5px !important;
              color: #000000 !important;
            }
          }
        `}</style>
        <GuidancePrintHeader
          birthData={selectedClient || null}
          user={user}
          isTa={isTa}
          titleEn={numerologyPrintMeta.titleEn}
          titleTa={numerologyPrintMeta.titleTa}
          customDetails={numerologyPrintMeta.customDetails}
        />
        {!activeSubAllowed ? (
          <div className="bg-white dark:bg-[#1E1815] border-2 border-amber-300 dark:border-amber-700/60 rounded-2xl p-6 text-center space-y-2.5">
            <Lock className="w-8 h-8 text-amber-600 mx-auto" />
            <h4 className="text-sm font-black text-slate-900 dark:text-stone-100">
              {isTa ? 'இந்த எண் கணிதப் பிரிவு உங்கள் சந்தாவில் இல்லை' : 'This Numerology Sub-Section Requires a Plan Upgrade'}
            </h4>
            <p className="text-xs text-slate-500 dark:text-stone-400">
              {isTa ? 'சந்தாத் திட்டங்கள் பகுதியில் இந்த அம்சம் உள்ள திட்டத்திற்கு மாறவும்.' : 'Upgrade to a subscription plan that includes this sub-section.'}
            </p>
            {requestPlanUpgrade && (
              <button
                type="button"
                onClick={() => requestPlanUpgrade(`numerology.${subTab}`, isTa ? 'எண் கணிதம்' : `Numerology (${subTab})`)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-extrabold shadow-xs transition-all cursor-pointer"
              >
                <span>{isTa ? 'மேம்படுத்தல் திட்டங்களைக் காண்க →' : 'View Upgrade Plan →'}</span>
              </button>
            )}
          </div>
        ) : (
        <>
        {/* ================================================================= */}
        {/* 0. INTERACTIVE NAME CORRECTION & BABY/BUSINESS NAME CHECKER       */}
        {/* ================================================================= */}
        {subTab === 'correction' && (
          <div className="space-y-3">
            <div className="num-print-flow rounded-2xl border border-amber-900/15 dark:border-amber-500/20 bg-white dark:bg-[#1A1512] p-3 sm:p-4 space-y-3 shadow-sm">
              {/* Checker Mode Selector */}
              <div className="print:hidden flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-amber-200/60 dark:border-amber-800/40">
                <div className="flex flex-wrap gap-1.5">
                  {[
                    { id: 'personal', en: 'Personal Name Correction', ta: 'தனிநபர் பெயர் திருத்தம்' },
                    { id: 'baby', en: 'Baby Name Checker', ta: 'குழந்தை பெயர் சரிபார்ப்பு' },
                    { id: 'business', en: 'Business Name Checker', ta: 'வணிகப் பெயர் சரிபார்ப்பு' }
                  ].map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => setCorrMode(m.id)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition-all cursor-pointer ${
                        corrMode === m.id
                          ? 'bg-amber-100 dark:bg-amber-950/50 border-amber-500 text-[#7A1A22] dark:text-amber-300'
                          : 'bg-stone-50 dark:bg-stone-900/40 border-stone-200 dark:border-stone-700 text-stone-600 dark:text-stone-400'
                      }`}
                    >
                      {isTa ? m.ta : m.en}
                    </button>
                  ))}
                </div>
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setCorrEdited(corrOriginal)}
                    className="inline-flex items-center gap-1 text-xs font-bold text-[#7A1A22] dark:text-amber-300 hover:underline cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>{isTa ? 'அசல் பெயரை மீட்டமை' : 'Reset to Original'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setCorrDob('');
                      setCorrOriginal('');
                      setCorrEdited('');
                      setSelectedClient(null);
                      setClientSearch('');
                    }}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-100/90 dark:bg-amber-900/40 text-xs font-bold text-[#7A1A22] dark:text-amber-300 hover:bg-amber-200 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>{isTa ? 'புதியது (Clear)' : 'New'}</span>
                  </button>
                </div>
              </div>

              {/* Inputs */}
              <div className="print:hidden grid grid-cols-1 sm:grid-cols-12 gap-3">
                <div className="sm:col-span-3">
                  <label className="block text-xs font-bold text-stone-600 dark:text-stone-400 mb-1">
                    {isTa ? 'பிறந்த தேதி (DOB)' : 'Date of Birth'}
                  </label>
                  <input
                    type="date"
                    value={corrDob}
                    onChange={(e) => setCorrDob(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 text-sm font-semibold"
                  />
                </div>
                <div className="sm:col-span-4">
                  <label className="block text-xs font-bold text-stone-600 dark:text-stone-400 mb-1">
                    {isTa ? 'தற்போதைய / அசல் பெயர்' : 'Original Name'}
                  </label>
                  <input
                    type="text"
                    value={corrOriginal}
                    onChange={(e) => {
                      setCorrOriginal(e.target.value);
                      if (!corrEdited) setCorrEdited(e.target.value);
                    }}
                    placeholder={corrMode === 'business' ? (isTa ? 'வணிகப் பெயர்' : 'Business Name') : (isTa ? 'பெயர்' : 'Name')}
                    className="w-full px-3 py-2 rounded-xl border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 text-sm font-bold"
                  />
                </div>
                <div className="sm:col-span-5">
                  <label className="block text-xs font-bold text-stone-600 dark:text-stone-400 mb-1">
                    {isTa ? 'திருத்தப்பட்ட பெயர் (Live Spelling Tester)' : 'Corrected Spelling (Live Tester)'}
                  </label>
                  <input
                    type="text"
                    value={corrEdited}
                    onChange={(e) => setCorrEdited(e.target.value)}
                    placeholder={corrMode === 'business' ? (isTa ? 'திருத்தப்பட்ட வணிகப் பெயர்' : 'Corrected Business Name') : (isTa ? 'திருத்தப்பட்ட பெயர்' : 'Corrected Name')}
                    className="w-full px-3 py-2 rounded-xl border-2 border-amber-400 dark:border-amber-600 bg-[#FFFDF7] dark:bg-stone-900 text-sm font-black text-[#7A1A22] dark:text-amber-300"
                  />
                </div>

                {corrMode === 'baby' && (
                  <div className="sm:col-span-12 flex flex-wrap items-center gap-3 p-3 rounded-xl bg-amber-50/70 dark:bg-amber-950/25 border border-amber-300/70 dark:border-amber-700/50">
                    <div>
                      <label className="block text-[11px] font-bold text-stone-600 dark:text-stone-400 mb-1">
                        {isTa ? 'ஜென்ம நட்சத்திரம்' : 'Baby Nakshatra'}
                      </label>
                      <select
                        value={corrNakId}
                        onChange={(e) => setCorrNakId(Number(e.target.value))}
                        className="px-3 py-1.5 rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 text-xs font-bold"
                      >
                        {NAKSHATRA_SYLLABLES_27.map((n) => (
                          <option key={n.id} value={n.id}>{isTa ? n.ta : n.en}</option>
                        ))}
                      </select>
                    </div>
                    <div className="text-xs">
                      <span className="font-black text-[#7A1A22] dark:text-amber-300">
                        {isTa ? 'நாம எழுத்துக்கள்:' : 'Recommended Starting Syllables:'}
                      </span>{' '}
                      <span className="font-bold text-stone-800 dark:text-stone-200">
                        {isTa ? corrNak.syllablesTa : corrNak.syllablesEn}
                      </span>
                    </div>
                  </div>
                )}

                {corrMode === 'business' && (
                  <div className="sm:col-span-12 flex flex-wrap items-center justify-between gap-3 p-3 rounded-xl bg-amber-50/70 dark:bg-amber-950/25 border border-amber-300/70 dark:border-amber-700/50">
                    <div className="flex items-center gap-2">
                      <label className="text-xs font-bold text-stone-600 dark:text-stone-400">
                        {isTa ? 'வணிகத் துறை:' : 'Industry:'}
                      </label>
                      <select
                        value={corrBizCat}
                        onChange={(e) => setCorrBizCat(e.target.value)}
                        className="px-3 py-1.5 rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 text-xs font-bold"
                      >
                        {BUSINESS_CATEGORIES.map((c) => (
                          <option key={c.id} value={c.id}>{isTa ? c.ta : c.en}</option>
                        ))}
                      </select>
                    </div>
                    <div className="text-xs font-bold text-[#7A1A22] dark:text-amber-300">
                      {isTa ? 'துறை உகந்த எண்கள்:' : 'Ideal Industry Numbers:'} {corrBizCategoryObj.idealNumbers.join(', ')}
                    </div>
                  </div>
                )}
              </div>

              {corrMode === 'baby' && (
                <div className="hidden print:flex items-center justify-between px-2.5 py-1.5 rounded border border-stone-400 text-[10.5px]">
                  <span><strong>{isTa ? 'ஜென்ம நட்சத்திரம்:' : 'Baby Nakshatra:'}</strong> {isTa ? corrNak.ta : corrNak.en}</span>
                  <span><strong>{isTa ? 'நாம எழுத்துக்கள்:' : 'Recommended Syllables:'}</strong> {isTa ? corrNak.syllablesTa : corrNak.syllablesEn}</span>
                </div>
              )}
              {corrMode === 'business' && (
                <div className="hidden print:flex items-center justify-between px-2.5 py-1.5 rounded border border-stone-400 text-[10.5px]">
                  <span><strong>{isTa ? 'வணிகத் துறை:' : 'Industry:'}</strong> {isTa ? corrBizCategoryObj.ta : corrBizCategoryObj.en}</span>
                  <span><strong>{isTa ? 'துறை உகந்த எண்கள்:' : 'Ideal Industry Numbers:'}</strong> {corrBizCategoryObj.idealNumbers.join(', ')}</span>
                </div>
              )}

              <DobAndLoShuPanel dob={corrDob} isTa={isTa} />

              {/* Before vs After Comparison */}
              {(corrOriginal.trim() || corrEdited.trim()) ? (
                <div className="space-y-3">
                  <div className="num-compare-grid grid grid-cols-1 md:grid-cols-11 gap-3 items-stretch">
                    {/* Original Card */}
                    <div className="md:col-span-5 rounded-xl border border-stone-300 dark:border-stone-700 bg-stone-50/80 dark:bg-stone-900/50 p-4 space-y-2">
                      <div className="text-[11px] font-black uppercase text-stone-500">{isTa ? 'அசல் பெயர் (Before)' : 'Original Name (Before)'}</div>
                      <div data-no-translate="true" translate="no" className="notranslate text-sm font-black text-stone-800 dark:text-stone-100">{corrOriginal || '---'}</div>
                      <div className="text-base font-black text-[#7A1A22] dark:text-amber-300">
                        {corrOrigAnalysis.compound} → {corrOrigAnalysis.single} ({isTa ? corrOrigAnalysis.planet?.ta : corrOrigAnalysis.planet?.en})
                      </div>
                      <VerdictBadge compat={corrOrigAnalysis.compat} isTa={isTa} />
                      <div className="text-xs text-stone-600 dark:text-stone-400">
                        {isTa ? corrOrigAnalysis.compoundMeta.taDesc : corrOrigAnalysis.compoundMeta.en}
                      </div>
                    </div>

                    <div className="md:col-span-1 flex items-center justify-center text-[#7A1A22] dark:text-amber-400">
                      <ArrowRight className="w-6 h-6 rotate-90 md:rotate-0 print:rotate-0" />
                    </div>

                    {/* Corrected Card */}
                    <div className="md:col-span-5 rounded-xl border-2 border-amber-400 dark:border-amber-600 bg-[#FFFDF7] dark:bg-[#221A16] p-4 space-y-2">
                      <div className="text-[11px] font-black uppercase text-[#7A1A22] dark:text-amber-300">{isTa ? 'திருத்தப்பட்ட பெயர் (After)' : 'Corrected Spelling (After)'}</div>
                      <div data-no-translate="true" translate="no" className="notranslate text-sm font-black text-[#7A1A22] dark:text-amber-300">{corrEditText || '---'}</div>
                      <div className="text-base font-black text-[#7A1A22] dark:text-amber-300">
                        {corrEditAnalysis.compound} → {corrEditAnalysis.single} ({isTa ? corrEditAnalysis.planet?.ta : corrEditAnalysis.planet?.en})
                      </div>
                      <div className="flex flex-wrap gap-2 items-center">
                        <VerdictBadge compat={corrEditAnalysis.compat} isTa={isTa} />
                        {corrEditAnalysis.masterMeta && (
                          <span className="px-2 py-0.5 rounded border border-purple-300 bg-purple-100 text-purple-900 text-[11px] font-black">
                            ★ {isTa ? corrEditAnalysis.masterMeta.ta : corrEditAnalysis.masterMeta.en}
                          </span>
                        )}
                        {corrEditAnalysis.karmicMeta && (
                          <span className="px-2 py-0.5 rounded border border-amber-400 bg-amber-100 text-amber-900 text-[11px] font-black">
                            ⚠ {isTa ? corrEditAnalysis.karmicMeta.ta : corrEditAnalysis.karmicMeta.en}
                          </span>
                        )}
                        {corrMode === 'business' && corrBizCategoryObj.idealNumbers.includes(corrEditAnalysis.single) && (
                          <span className={`px-2 py-0.5 rounded border text-[11px] font-bold ${TONE_BADGE.emerald}`}>
                            {isTa ? 'துறைக்கு ஏற்றது ✓' : 'Industry Match ✓'}
                          </span>
                        )}
                      </div>
                      <div className="text-xs text-stone-700 dark:text-stone-300">
                        {isTa ? corrEditAnalysis.compoundMeta.taDesc : corrEditAnalysis.compoundMeta.en}
                      </div>
                    </div>
                  </div>

                  {/* Interactive Letter Value Bar + Quick Append Tweaks */}
                  <div className="rounded-xl border border-amber-200 dark:border-amber-800/50 bg-[#FFFDF7] dark:bg-[#1E1714] p-3.5 space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-black text-[#7A1A22] dark:text-amber-300">
                        <span className="print:hidden">{isTa ? 'எழுத்து மதிப்புகள் & விரைவு சேர்க்கை (+1 முதல் +8)' : 'Letter Breakdown & Quick Value Adjusters (+1 to +8)'}</span>
                        <span className="hidden print:inline">{isTa ? 'எழுத்து மதிப்பு பகுப்பாய்வு' : 'Letter Value Breakdown'}</span>
                      </span>
                      <div className="flex flex-wrap gap-1 print:hidden">
                        {[
                          { ch: 'A', val: 1 }, { ch: 'I', val: 1 }, { ch: 'K', val: 2 }, { ch: 'S', val: 3 },
                          { ch: 'T', val: 4 }, { ch: 'E', val: 5 }, { ch: 'H', val: 5 }, { ch: 'N', val: 5 },
                          { ch: 'U', val: 6 }, { ch: 'O', val: 7 }
                        ].map((btn) => (
                          <button
                            key={btn.ch}
                            type="button"
                            onClick={() => setCorrEdited(`${corrEditText}${btn.ch.toLowerCase()}`)}
                            className="px-2 py-0.5 rounded bg-amber-100 dark:bg-amber-950/60 text-[#7A1A22] dark:text-amber-300 text-[11px] font-mono font-bold hover:bg-amber-200 cursor-pointer"
                            title={`Append ${btn.ch} (+${btn.val})`}
                          >
                            +{btn.val} ({btn.ch})
                          </button>
                        ))}
                      </div>
                    </div>
                    <BreakdownChips breakdown={corrEditAnalysis.breakdown} />
                  </div>

                  {/* Target Auspicious Compound Numbers */}
                  <div className="rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50/70 dark:bg-stone-900/40 p-3.5 space-y-2">
                    <div className="text-xs font-black text-[#7A1A22] dark:text-amber-300">
                      {isTa ? 'பிறந்த தேதிக்கேற்ற உகந்த கூட்டு எண்கள் (Target Compounds)' : 'Closest Auspicious Target Compound Numbers'}
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {corrTargets.map((t) => (
                        <div
                          key={t.compound}
                          className="px-2.5 py-1.5 rounded-lg border border-amber-300/80 dark:border-amber-700/60 bg-white dark:bg-stone-900 text-xs"
                        >
                          <span className="font-black text-[#7A1A22] dark:text-amber-300">{t.compound}/{t.single}</span>{' '}
                          <span className="text-stone-500">({isTa ? t.planet?.ta : t.planet?.en})</span>{' '}
                          <span className="font-mono font-bold text-emerald-700 dark:text-emerald-400">
                            {t.delta === 0 ? '✓ Match' : t.delta > 0 ? `+${t.delta}` : `${t.delta}`}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Auto-Suggested Corrected Spellings */}
                  {corrSuggestions.length > 0 && (
                    <div className="num-allow-split rounded-xl border border-emerald-300/80 dark:border-emerald-700/60 bg-emerald-50/40 dark:bg-emerald-950/20 p-3.5 space-y-2">
                      <div className="text-xs font-black text-emerald-900 dark:text-emerald-300 flex items-center gap-1.5">
                        <Sparkles className="w-4 h-4" />
                        <span>
                          <span className="print:hidden">{isTa ? 'பரிந்துரைக்கப்பட்ட திருத்தப் பெயர்கள் (கிளிக் செய்து சோதிக்கவும்)' : 'Auto-Suggested Name Corrections (Click to Apply)'}</span>
                          <span className="hidden print:inline">{isTa ? 'பரிந்துரைக்கப்பட்ட திருத்தப் பெயர்கள்' : 'Recommended Name Corrections'}</span>
                        </span>
                      </div>
                      <div className="num-grid-3 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                        {corrSuggestions.map((s) => (
                          <button
                            key={s.name}
                            type="button"
                            onClick={() => setCorrEdited(s.name)}
                            className="text-left p-2.5 rounded-xl border border-emerald-200 dark:border-emerald-800 bg-white dark:bg-stone-900/70 hover:border-emerald-500 transition-all cursor-pointer"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span data-no-translate="true" translate="no" className="notranslate font-black text-sm text-[#7A1A22] dark:text-amber-300">{s.name}</span>
                              <span className={`text-[10px] px-2 py-0.5 rounded-full border font-bold ${TONE_BADGE[s.compat.tone]}`}>
                                {s.compound}/{s.single} • {s.compat.score}%
                              </span>
                            </div>
                            <div className="text-[11px] text-stone-600 dark:text-stone-400 mt-0.5 truncate print:whitespace-normal print:overflow-visible print:text-clip">
                              {isTa ? s.compoundMeta.taDesc : s.compoundMeta.en}
                            </div>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <div className="print:hidden rounded-xl border border-dashed border-amber-300 dark:border-amber-700 p-4 text-center text-xs text-stone-500">
                  {isTa ? 'பிறந்த தேதி மற்றும் பெயரை உள்ளிட்டு சால்டியன் பெயர் திருத்தத்தைச் சோதிக்கவும்.' : 'Enter Date of Birth and a Name (Personal, Baby, or Business) above to test spelling corrections and target compound numbers.'}
                </div>
              )}

              {/* Curated Baby Name Suggestions when Baby Mode is active and DOB is entered */}
              {corrMode === 'baby' && corrOrigAnalysis.dobInfo?.valid && (
                <div className="pt-3 border-t border-amber-200/70 dark:border-amber-800/40 space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="text-xs font-black text-[#7A1A22] dark:text-amber-300 flex items-center gap-1.5">
                      <Sparkles className="w-4 h-4" />
                      <span>
                        <span className="print:hidden">{isTa ? 'பிறந்த தேதிக்கேற்ற அதிர்ஷ்ட குழந்தைப் பெயர்கள்' : 'Auspicious Baby Name Suggestions (Click to Test)'}</span>
                        <span className="hidden print:inline">{isTa ? 'பிறந்த தேதிக்கேற்ற அதிர்ஷ்ட குழந்தைப் பெயர்கள்' : 'Auspicious Baby Name Suggestions'}</span>
                      </span>
                    </div>
                    <div className="flex items-center gap-2 print:hidden">
                      <select
                        value={childGender}
                        onChange={(e) => setChildGender(e.target.value)}
                        className="px-2 py-1 rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 text-xs font-bold"
                      >
                        <option value="all">{isTa ? 'அனைத்தும்' : 'All'}</option>
                        <option value="boy">{isTa ? 'ஆண்' : 'Boy'}</option>
                        <option value="girl">{isTa ? 'பெண்' : 'Girl'}</option>
                      </select>
                      <input
                        type="text"
                        maxLength={3}
                        value={startLetter}
                        onChange={(e) => setStartLetter(e.target.value)}
                        placeholder={isTa ? 'எழுத்து...' : 'Starts with...'}
                        className="w-24 px-2 py-1 rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 text-xs font-bold uppercase"
                      />
                    </div>
                  </div>
                  <div className="num-grid-3 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                    {childSuggestions.slice(0, 9).map((s) => (
                      <button
                        key={s.name}
                        type="button"
                        onClick={() => {
                          setCorrOriginal(s.name);
                          setCorrEdited(s.name);
                        }}
                        className="text-left p-2.5 rounded-xl border border-stone-200 dark:border-stone-700 hover:border-amber-400 bg-[#FFFDF7] dark:bg-stone-900/60 transition-all cursor-pointer"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span data-no-translate="true" translate="no" className="notranslate font-black text-sm text-[#7A1A22] dark:text-amber-300">{s.name}</span>
                          <span className={`text-[10px] px-2 py-0.5 rounded-full border font-bold ${TONE_BADGE[s.compat.tone]}`}>
                            {s.compound}/{s.single} • {s.compat.score}%
                          </span>
                        </div>
                        <div className="text-[11px] text-stone-600 dark:text-stone-400 mt-0.5">
                          {isTa ? s.meaningTa : s.meaningEn} • {isTa ? s.planet?.ta : s.planet?.en}
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* ================================================================= */}
        {/* 1. CHILD NAMING NUMEROLOGY                                        */}
        {/* ================================================================= */}
        {subTab === 'child' && (
          <div className="space-y-3">
            <div className="num-print-flow rounded-2xl border border-amber-900/15 dark:border-amber-500/20 bg-white dark:bg-[#1A1512] p-3 sm:p-4 space-y-3 shadow-sm">
              <div className="print:hidden grid grid-cols-1 sm:grid-cols-12 gap-3">
                <div className="sm:col-span-3">
                  <label className="block text-xs font-bold text-stone-600 dark:text-stone-400 mb-1">
                    {isTa ? 'குழந்தை பிறந்த தேதி (DOB)' : 'Child Date of Birth'}
                  </label>
                  <input
                    type="date"
                    value={childDob}
                    onChange={(e) => setChildDob(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 text-sm font-semibold"
                  />
                </div>
                <div className="sm:col-span-3">
                  <label className="block text-xs font-bold text-stone-600 dark:text-stone-400 mb-1">
                    {isTa ? 'ஜென்ம நட்சத்திரம்' : 'Janma Nakshatra'}
                  </label>
                  <select
                    value={childNakId}
                    onChange={(e) => setChildNakId(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-xl border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 text-sm font-bold"
                  >
                    {NAKSHATRA_SYLLABLES_27.map((n) => (
                      <option key={n.id} value={n.id}>{isTa ? n.ta : n.en}</option>
                    ))}
                  </select>
                </div>
                <div className="sm:col-span-4">
                  <label className="block text-xs font-bold text-stone-600 dark:text-stone-400 mb-1">
                    {isTa ? 'பெயர் / எழுத்துப் பரிசோதனை' : 'Child Name & Spelling to Test'}
                  </label>
                  <input
                    type="text"
                    value={childName}
                    onChange={(e) => setChildName(e.target.value)}
                    placeholder={isTa ? 'குழந்தை பெயர்' : 'Name'}
                    className="w-full px-3 py-2 rounded-xl border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 text-sm font-bold"
                  />
                </div>
                <div className="sm:col-span-2 grid grid-cols-2 gap-1.5">
                  <div>
                    <label className="block text-xs font-bold text-stone-600 dark:text-stone-400 mb-1">
                      {isTa ? 'பாலினம்' : 'Gender'}
                    </label>
                    <select
                      value={childGender}
                      onChange={(e) => setChildGender(e.target.value)}
                      className="w-full px-2 py-2 rounded-xl border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 text-xs font-bold"
                    >
                      <option value="all">{isTa ? 'அனைத்தும்' : 'All'}</option>
                      <option value="boy">{isTa ? 'ஆண்' : 'Boy'}</option>
                      <option value="girl">{isTa ? 'பெண்' : 'Girl'}</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-stone-600 dark:text-stone-400 mb-1">
                      {isTa ? 'எழுத்து' : 'Letter'}
                    </label>
                    <input
                      type="text"
                      maxLength={3}
                      value={startLetter}
                      onChange={(e) => setStartLetter(e.target.value)}
                      placeholder="A.."
                      className="w-full px-2 py-2 rounded-xl border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 text-xs font-bold uppercase"
                    />
                  </div>
                </div>
              </div>

              {/* Nakshatra Starting Syllables Banner */}
              <div className="rounded-xl border border-amber-300/80 dark:border-amber-700/50 bg-amber-50/70 dark:bg-amber-950/25 px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
                <div>
                  <span className="font-black text-[#7A1A22] dark:text-amber-300">
                    {isTa ? `${selectedNak.ta} நட்சத்திர நாம எழுத்துக்கள்:` : `${selectedNak.en} Nakshatra Starting Syllables:`}
                  </span>{' '}
                  <span className="font-bold text-stone-800 dark:text-stone-200">
                    {isTa ? selectedNak.syllablesTa : selectedNak.syllablesEn}
                  </span>
                </div>
                <span className="text-[11px] text-stone-500 dark:text-stone-400">
                  {isTa ? '4 பாதங்களுக்கான நாம எழுத்துக்கள்' : 'Traditional 4-Pada Naming Syllables'}
                </span>
              </div>

              <DobAndLoShuPanel dob={childDob} isTa={isTa} />

              {/* Live Child Name Evaluation */}
              {childName.trim() ? (
                <div className="rounded-xl border border-amber-300 dark:border-amber-700/50 bg-[#FFFDF7] dark:bg-[#221A16] p-4 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <div className="text-xs font-bold uppercase tracking-wider text-stone-500 dark:text-stone-400">
                        {isTa ? 'சால்டியன் பெயர் பகுப்பாய்வு' : 'Chaldean Name Analysis'}
                      </div>
                      <div className="text-sm font-black text-[#7A1A22] dark:text-amber-300">{childName}</div>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="px-3 py-1 rounded-lg bg-[#7A1A22] text-amber-100 text-sm font-black">
                        {childAnalysis.compound} → {childAnalysis.single} ({isTa ? childAnalysis.planet?.ta : childAnalysis.planet?.en})
                      </span>
                      <VerdictBadge compat={childAnalysis.compat} isTa={isTa} />
                    </div>
                  </div>
                  <BreakdownChips breakdown={childAnalysis.breakdown} />
                  <div className="grid grid-cols-3 gap-2 pt-1 text-xs">
                    <div className="p-2 rounded-lg bg-white dark:bg-stone-900/60 border border-stone-200/80 dark:border-stone-800">
                      <span className="text-stone-500">{isTa ? 'முதல் எழுத்து:' : 'First Letter:'}</span>{' '}
                      <strong className="text-[#7A1A22] dark:text-amber-300">{childAnalysis.firstLetter || '-'} ({childAnalysis.firstLetterVal})</strong>
                    </div>
                    <div className="p-2 rounded-lg bg-white dark:bg-stone-900/60 border border-stone-200/80 dark:border-stone-800">
                      <span className="text-stone-500">{isTa ? 'உயிர் (Vowels):' : 'Soul Urge (Vowels):'}</span>{' '}
                      <strong className="text-[#7A1A22] dark:text-amber-300">{childAnalysis.soulUrge || '-'}</strong>
                    </div>
                    <div className="p-2 rounded-lg bg-white dark:bg-stone-900/60 border border-stone-200/80 dark:border-stone-800">
                      <span className="text-stone-500">{isTa ? 'மெய் (Consonants):' : 'Personality:'}</span>{' '}
                      <strong className="text-[#7A1A22] dark:text-amber-300">{childAnalysis.personality || '-'}</strong>
                    </div>
                  </div>
                  <div className="text-xs text-stone-700 dark:text-stone-300 leading-relaxed pt-1 border-t border-amber-200/60 dark:border-amber-800/40">
                    <strong className="text-[#7A1A22] dark:text-amber-300">
                      {isTa ? `எண் ${childAnalysis.compound} பலன் (${childAnalysis.compoundMeta.ta}): ` : `Compound ${childAnalysis.compound} Meaning (${childAnalysis.compoundMeta.rating}): `}
                    </strong>
                    {isTa ? childAnalysis.compoundMeta.taDesc : childAnalysis.compoundMeta.en}
                  </div>

                  {/* Auto Spelling Optimizer */}
                  {childOptimizations.length > 0 && (
                    <div className="pt-2 border-t border-amber-200/60 dark:border-amber-800/40 space-y-1.5">
                      <div className="text-xs font-black text-[#7A1A22] dark:text-amber-300 flex items-center gap-1.5">
                        <Wand2 className="w-3.5 h-3.5" />
                        <span>{isTa ? 'அதிர்ஷ்ட எழுத்துத் திருத்தப் பரிந்துரைகள் (Spelling Optimizer)' : 'Auspicious Spelling Optimizations'}</span>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {childOptimizations.map((opt) => (
                          <button
                            key={opt.name}
                            type="button"
                            onClick={() => setChildName(opt.name)}
                            className="px-2.5 py-1.5 rounded-lg border border-emerald-300 dark:border-emerald-700 bg-emerald-50/80 dark:bg-emerald-950/30 text-xs font-bold text-emerald-900 dark:text-emerald-200 hover:bg-emerald-100 cursor-pointer"
                          >
                            <span data-no-translate="true" translate="no" className="notranslate">{opt.name}</span> <span className="font-mono">({opt.compound}/{opt.single})</span>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <div className="print:hidden rounded-xl border border-dashed border-amber-300 dark:border-amber-700 p-4 text-center text-xs text-stone-500">
                  {isTa ? 'குழந்தையின் பெயர் மற்றும் பிறந்த தேதியை உள்ளிடவும் அல்லது கீழே உள்ள பெயரைத் தேர்ந்தெடுக்கவும்.' : 'Enter the child’s DOB and name above (or click any suggestion below) to view full Chaldean & Lo Shu analysis.'}
                </div>
              )}
            </div>

            {/* Curated Baby Name Suggestions */}
            <div className="num-allow-split rounded-2xl border border-amber-900/15 dark:border-amber-500/20 bg-white dark:bg-[#1A1512] p-3 sm:p-4 space-y-3 shadow-sm">
              <div className="flex items-center justify-between">
                <h2 className="text-xs sm:text-sm font-black text-[#7A1A22] dark:text-amber-300 flex items-center gap-2">
                  <Sparkles className="w-4 h-4" />
                  <span>{isTa ? 'பிறந்த தேதிக்கேற்ற அதிர்ஷ்ட குழந்தைப் பெயர்கள்' : 'Auspicious Child Name Suggestions'}</span>
                </h2>
                <span className="print:hidden text-[11px] font-semibold text-stone-500">
                  {isTa ? 'தேர்ந்தெடுக்க கிளிக் செய்யவும்' : 'Click to test'}
                </span>
              </div>
              <div className="num-grid-3 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                {childSuggestions.map((s) => (
                  <button
                    key={s.name}
                    type="button"
                    onClick={() => setChildName(s.name)}
                    className="text-left p-3 rounded-xl border border-stone-200 dark:border-stone-700 hover:border-amber-400 dark:hover:border-amber-500 bg-[#FFFDF7] dark:bg-stone-900/60 transition-all cursor-pointer"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span data-no-translate="true" translate="no" className="notranslate font-black text-sm text-[#7A1A22] dark:text-amber-300">{s.name}</span>
                      <span className={`text-[10px] px-2 py-0.5 rounded-full border font-bold ${TONE_BADGE[s.compat.tone]}`}>
                        {s.compound}/{s.single} • {s.compat.score}%
                      </span>
                    </div>
                    <div className="text-[11px] text-stone-600 dark:text-stone-400 mt-1">
                      {isTa ? s.meaningTa : s.meaningEn} • {isTa ? s.planet?.ta : s.planet?.en}
                    </div>
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* ================================================================= */}
        {/* 2. VEHICLE NUMEROLOGY                                             */}
        {/* ================================================================= */}
        {subTab === 'vehicle' && (
          <div className="space-y-3">
            <div className="num-print-flow rounded-2xl border border-amber-900/15 dark:border-amber-500/20 bg-white dark:bg-[#1A1512] p-3 sm:p-4 space-y-3 shadow-sm">
              <div className="print:hidden flex items-center justify-between gap-2 pb-2 border-b border-amber-200/60 dark:border-amber-800/40">
                <span className="text-xs font-black text-[#7A1A22] dark:text-amber-300">
                  {isTa ? 'வாகன எண் & நிறப் பரிசோதனை' : 'Vehicle Plate & Colour Check'}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setOwnerDob('');
                    setVehiclePlate('');
                    setVehicleColor('white');
                    setSelectedClient(null);
                    setClientSearch('');
                  }}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-100/90 dark:bg-amber-900/40 text-xs font-bold text-[#7A1A22] dark:text-amber-300 hover:bg-amber-200 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>{isTa ? 'புதியது (Clear)' : 'New'}</span>
                </button>
              </div>
              <div className="print:hidden grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-bold text-stone-600 dark:text-stone-400 mb-1">
                    {isTa ? 'உரிமையாளர் பிறந்த தேதி (DOB)' : 'Owner Date of Birth'}
                  </label>
                  <input
                    type="date"
                    value={ownerDob}
                    onChange={(e) => setOwnerDob(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 text-sm font-semibold"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-stone-600 dark:text-stone-400 mb-1">
                    {isTa ? 'வாகனப் பதிவு எண் (Vehicle Number)' : 'Vehicle Registration Number'}
                  </label>
                  <input
                    type="text"
                    value={vehiclePlate}
                    onChange={(e) => setVehiclePlate(e.target.value.toUpperCase())}
                    placeholder={isTa ? 'வாகன எண்' : 'Vehicle Number'}
                    className="w-full px-3 py-2 rounded-xl border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 text-sm font-mono font-black uppercase tracking-wider"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-stone-600 dark:text-stone-400 mb-1">
                    {isTa ? 'வாகனத்தின் நிறம்' : 'Vehicle Colour'}
                  </label>
                  <select
                    value={vehicleColor}
                    onChange={(e) => setVehicleColor(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 text-sm font-bold"
                  >
                    {VEHICLE_COLORS.map((c) => (
                      <option key={c.id} value={c.id}>{isTa ? c.ta : c.en}</option>
                    ))}
                  </select>
                </div>
              </div>

              <DobAndLoShuPanel dob={ownerDob} isTa={isTa} />

              {vehiclePlate.trim() ? (
                <div className="space-y-3">
                  <div className="num-grid-3 grid grid-cols-1 md:grid-cols-3 gap-3">
                    {/* Layer 1: Last 4 Digits */}
                    <div className="rounded-xl border border-amber-300 dark:border-amber-700/50 bg-[#FFFDF7] dark:bg-[#221A16] p-4 space-y-2">
                      <div className="text-[11px] font-black uppercase text-stone-500">
                        {isTa ? `1. கடைசி எண்கள் (${vehicleAnalysis.lastDigits || '---'})` : `1. Last Digits (${vehicleAnalysis.lastDigits || '---'})`}
                      </div>
                      <div className="text-base font-black text-[#7A1A22] dark:text-amber-300">
                        {vehicleAnalysis.digitsSum} → {vehicleAnalysis.digitsSingle}{' '}
                        <span className="text-xs font-bold text-stone-600 dark:text-stone-300">({isTa ? vehicleAnalysis.digitsPlanet?.ta : vehicleAnalysis.digitsPlanet?.en})</span>
                      </div>
                      <VerdictBadge compat={vehicleAnalysis.digitsCompat} isTa={isTa} />
                      <div className="text-xs text-stone-700 dark:text-stone-300 leading-relaxed pt-1">
                        {isTa ? vehicleAnalysis.digitsCompoundMeta.taDesc : vehicleAnalysis.digitsCompoundMeta.en}
                      </div>
                    </div>

                    {/* Layer 2: Series + Digits */}
                    <div className="rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50/70 dark:bg-stone-900/50 p-4 space-y-2">
                      <div className="text-[11px] font-black uppercase text-stone-500">
                        {isTa ? `2. சீரிஸ் + எண் (${vehicleAnalysis.seriesPart || '---'})` : `2. Series + Digits (${vehicleAnalysis.seriesPart || '---'})`}
                      </div>
                      <div className="text-base font-black text-[#7A1A22] dark:text-amber-300">
                        {vehicleAnalysis.seriesAnalysis.compound} → {vehicleAnalysis.seriesAnalysis.single}{' '}
                        <span className="text-xs font-bold text-stone-600 dark:text-stone-300">({isTa ? vehicleAnalysis.seriesAnalysis.planet?.ta : vehicleAnalysis.seriesAnalysis.planet?.en})</span>
                      </div>
                      <VerdictBadge compat={vehicleAnalysis.seriesAnalysis.compat} isTa={isTa} />
                      <BreakdownChips breakdown={vehicleAnalysis.seriesAnalysis.breakdown} />
                    </div>

                    {/* Layer 3: Full Plate + Vehicle Colour */}
                    <div className="rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50/70 dark:bg-stone-900/50 p-4 space-y-2">
                      <div className="text-[11px] font-black uppercase text-stone-500">
                        {isTa ? '3. முழு எண் பலகை & நிறம்' : '3. Full Plate & Colour Harmony'}
                      </div>
                      <div className="text-base font-black text-[#7A1A22] dark:text-amber-300">
                        {vehicleAnalysis.fullAnalysis.compound} → {vehicleAnalysis.fullAnalysis.single}{' '}
                        <span className="text-xs font-bold text-stone-600 dark:text-stone-300">({isTa ? vehicleAnalysis.fullAnalysis.planet?.ta : vehicleAnalysis.fullAnalysis.planet?.en})</span>
                      </div>
                      <VerdictBadge compat={vehicleAnalysis.fullAnalysis.compat} isTa={isTa} />
                      <div className="pt-1 border-t border-stone-200 dark:border-stone-700 text-xs">
                        <span className="font-bold text-stone-600 dark:text-stone-400">{isTa ? 'வாகன நிறப் பொருத்தம்:' : 'Colour Harmony:'}</span>{' '}
                        <span className="font-black text-[#7A1A22] dark:text-amber-300">
                          {isTa ? vehicleAnalysis.colorObj.ta : vehicleAnalysis.colorObj.en} — {isTa ? vehicleAnalysis.colorCompat.statusTa : vehicleAnalysis.colorCompat.statusEn}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="print:hidden rounded-xl border border-dashed border-amber-300 dark:border-amber-700 p-4 text-center text-xs text-stone-500">
                  {isTa ? 'உரிமையாளரின் பிறந்த தேதி மற்றும் வாகன எண்ணை உள்ளிடவும் (எ.கா: TN 09 AB 1905).' : 'Enter Owner DOB and Vehicle Number (e.g. TN 09 AB 1905) to view 3-layer plate & colour numerology.'}
                </div>
              )}
            </div>

            {/* Recommended Auspicious 4-Digit Numbers (only when Owner DOB is entered) */}
            {vehicleAnalysis.dobInfo?.valid && (
              <div className="num-allow-split rounded-2xl border border-amber-900/15 dark:border-amber-500/20 bg-white dark:bg-[#1A1512] p-3 sm:p-4 space-y-3 shadow-sm">
                <h2 className="text-xs sm:text-sm font-black text-[#7A1A22] dark:text-amber-300 flex items-center gap-2">
                  <Sparkles className="w-4 h-4" />
                  <span>{isTa ? 'பிறந்த தேதிக்கேற்ற அதிர்ஷ்ட வாகன எண்கள்' : 'Recommended Lucky 4-Digit Vehicle Endings'}</span>
                </h2>
                <div className="num-grid-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 print:gap-2">
                  {vehicleAnalysis.sampleEndings.map((grp) => (
                    <div key={grp.single} className="p-3 rounded-xl border border-amber-200 dark:border-amber-800/50 bg-[#FFFDF7] dark:bg-stone-900/60">
                      <div className="text-xs font-black text-[#7A1A22] dark:text-amber-300">
                        {isTa ? `கூட்டு எண் ${grp.single} (${grp.planet?.ta})` : `Single Digit ${grp.single} (${grp.planet?.en})`}
                      </div>
                      <div className="flex flex-wrap gap-1.5 mt-2">
                        {grp.numbers.map((num) => (
                          <button
                            key={num}
                            type="button"
                            onClick={() => setVehiclePlate(`TN 09 AB ${num}`)}
                            className="px-2 py-1 rounded-md bg-amber-100/80 dark:bg-amber-950/50 text-[#7A1A22] dark:text-amber-200 font-mono text-xs font-bold hover:bg-amber-200 cursor-pointer"
                          >
                            {num}
                          </button>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* ================================================================= */}
        {/* 3. BUSINESS TITLE NUMEROLOGY                                      */}
        {/* ================================================================= */}
        {subTab === 'business' && (
          <div className="space-y-3">
            <div className="num-print-flow rounded-2xl border border-amber-900/15 dark:border-amber-500/20 bg-white dark:bg-[#1A1512] p-3 sm:p-4 space-y-3 shadow-sm">
              <div className="print:hidden flex items-center justify-between gap-2 pb-2 border-b border-amber-200/60 dark:border-amber-800/40">
                <span className="text-xs font-black text-[#7A1A22] dark:text-amber-300">
                  {isTa ? 'வணிகப் பெயர் & துறைப் பொருத்தம்' : 'Business Title & Industry Check'}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setBizDob('');
                    setPartnerDob('');
                    setBizName('');
                    setBizSuffix('');
                    setSavedTitles([]);
                    setSelectedClient(null);
                    setClientSearch('');
                  }}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-100/90 dark:bg-amber-900/40 text-xs font-bold text-[#7A1A22] dark:text-amber-300 hover:bg-amber-200 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>{isTa ? 'புதியது (Clear)' : 'New'}</span>
                </button>
              </div>
              <div className="print:hidden grid grid-cols-1 sm:grid-cols-12 gap-3">
                <div className="sm:col-span-3">
                  <label className="block text-xs font-bold text-stone-600 dark:text-stone-400 mb-1">
                    {isTa ? 'உரிமையாளர் பிறந்த தேதி' : 'Founder Date of Birth'}
                  </label>
                  <input
                    type="date"
                    value={bizDob}
                    onChange={(e) => setBizDob(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 text-sm font-semibold"
                  />
                </div>
                <div className="sm:col-span-3">
                  <label className="block text-xs font-bold text-stone-600 dark:text-stone-400 mb-1">
                    {isTa ? 'கூட்டாளர் பிறந்த தேதி (விருப்பம்)' : 'Partner DOB (Optional)'}
                  </label>
                  <input
                    type="date"
                    value={partnerDob}
                    onChange={(e) => setPartnerDob(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 text-sm font-semibold"
                  />
                </div>
                <div className="sm:col-span-6">
                  <label className="block text-xs font-bold text-stone-600 dark:text-stone-400 mb-1">
                    {isTa ? 'வணிகத் துறை' : 'Business Industry'}
                  </label>
                  <select
                    value={bizCategory}
                    onChange={(e) => setBizCategory(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 text-sm font-bold"
                  >
                    {BUSINESS_CATEGORIES.map((c) => (
                      <option key={c.id} value={c.id}>{isTa ? c.ta : c.en}</option>
                    ))}
                  </select>
                </div>
                <div className="sm:col-span-7">
                  <label className="block text-xs font-bold text-stone-600 dark:text-stone-400 mb-1">
                    {isTa ? 'நிறுவனம் / பிராண்ட் பெயர்' : 'Brand / Business Title'}
                  </label>
                  <input
                    type="text"
                    value={bizName}
                    onChange={(e) => setBizName(e.target.value)}
                    placeholder={isTa ? 'பிராண்ட் பெயர்' : 'Brand Name'}
                    className="w-full px-3 py-2 rounded-xl border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 text-sm font-bold"
                  />
                </div>
                <div className="sm:col-span-5">
                  <label className="block text-xs font-bold text-stone-600 dark:text-stone-400 mb-1">
                    {isTa ? 'பின்னொட்டு (Pvt Ltd / Traders)' : 'Legal Suffix (Optional)'}
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={bizSuffix}
                      onChange={(e) => setBizSuffix(e.target.value)}
                      placeholder="Pvt Ltd / Enterprises"
                      className="flex-1 px-3 py-2 rounded-xl border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 text-sm font-semibold"
                    />
                    <button
                      type="button"
                      onClick={addBizCandidate}
                      className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-amber-100 dark:bg-amber-900/40 text-[#7A1A22] dark:text-amber-300 text-xs font-black hover:bg-amber-200 cursor-pointer shrink-0"
                    >
                      <Plus className="w-4 h-4" />
                      <span>{isTa ? 'ஒப்பிடு' : 'Compare'}</span>
                    </button>
                  </div>
                </div>
              </div>

              <DobAndLoShuPanel dob={bizDob} isTa={isTa} />

              {fullBizTitle ? (
                <div className="rounded-xl border border-amber-300 dark:border-amber-700/50 bg-[#FFFDF7] dark:bg-[#221A16] p-4 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <div className="text-xs font-bold uppercase tracking-wider text-stone-500">
                        {isTa ? 'வணிகப் பெயர் எண் பலன்' : 'Business Title Vibration'}
                      </div>
                      <div className="text-sm font-black text-[#7A1A22] dark:text-amber-300">{fullBizTitle}</div>
                      {bizSuffix.trim() && (
                        <div className="text-xs text-stone-500">
                          {isTa ? 'பிராண்ட் மட்டும்:' : 'Brand only:'} <strong>{bizBrandOnly.compound} → {bizBrandOnly.single}</strong>
                        </div>
                      )}
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="px-3 py-1 rounded-lg bg-[#7A1A22] text-amber-100 text-sm font-black">
                        {bizFullAnalysis.compound} → {bizFullAnalysis.single} ({isTa ? bizFullAnalysis.planet?.ta : bizFullAnalysis.planet?.en})
                      </span>
                      <VerdictBadge compat={bizFullAnalysis.compat} isTa={isTa} />
                      {bizPartnerCompat && (
                        <span className={`px-2.5 py-1 rounded-lg border text-xs font-bold ${TONE_BADGE[bizPartnerCompat.tone]}`}>
                          {isTa ? 'கூட்டாளர்:' : 'Partner:'} {bizPartnerCompat.score}%
                        </span>
                      )}
                    </div>
                  </div>
                  <BreakdownChips breakdown={bizFullAnalysis.breakdown} />
                  <div className="text-xs text-stone-700 dark:text-stone-300 leading-relaxed pt-1 border-t border-amber-200/60 dark:border-amber-800/40">
                    <strong className="text-[#7A1A22] dark:text-amber-300">
                      {isTa ? `எண் ${bizFullAnalysis.compound} பலன் (${bizFullAnalysis.compoundMeta.ta}): ` : `Compound ${bizFullAnalysis.compound} (${bizFullAnalysis.compoundMeta.rating}): `}
                    </strong>
                    {isTa ? bizFullAnalysis.compoundMeta.taDesc : bizFullAnalysis.compoundMeta.en}
                  </div>

                  {bizOptimizations.length > 0 && (
                    <div className="pt-2 border-t border-amber-200/60 dark:border-amber-800/40 space-y-1.5">
                      <div className="text-xs font-black text-[#7A1A22] dark:text-amber-300 flex items-center gap-1.5">
                        <Wand2 className="w-3.5 h-3.5" />
                        <span>{isTa ? 'வணிகப் பெயர் எழுத்து / முன்னொட்டுப் பரிந்துரைகள்' : 'Auspicious Business Title Variations'}</span>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {bizOptimizations.map((opt) => (
                          <button
                            key={opt.name}
                            type="button"
                            onClick={() => { setBizName(opt.name); setBizSuffix(''); }}
                            className="px-2.5 py-1.5 rounded-lg border border-emerald-300 dark:border-emerald-700 bg-emerald-50/80 dark:bg-emerald-950/30 text-xs font-bold text-emerald-900 dark:text-emerald-200 hover:bg-emerald-100 cursor-pointer"
                          >
                            <span data-no-translate="true" translate="no" className="notranslate">{opt.name}</span> <span className="font-mono">({opt.compound}/{opt.single})</span>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <div className="print:hidden rounded-xl border border-dashed border-amber-300 dark:border-amber-700 p-4 text-center text-xs text-stone-500">
                  {isTa ? 'உரிமையாளரின் பிறந்த தேதி மற்றும் வணிகப் பெயரை உள்ளிடவும்.' : 'Enter Founder DOB and Business Title above to analyze Compound Vibration, Industry Fit, and Spelling Variations.'}
                </div>
              )}
            </div>

            {bizComparison.length > 0 && (
              <div className="num-panel-card rounded-2xl border border-amber-900/15 dark:border-amber-500/20 bg-white dark:bg-[#1A1512] overflow-hidden print:overflow-visible shadow-sm">
                <div className="num-section-bar px-4 py-3 bg-[#FAF3E0] dark:bg-[#241B17] border-b border-amber-200 dark:border-amber-800/40 font-black text-sm text-[#7A1A22] dark:text-amber-300">
                  {isTa ? 'வணிகப் பெயர் ஒப்பீட்டு அட்டவணை' : 'Business Title Spelling Comparison'}
                </div>
                <div className="overflow-x-auto print:overflow-visible">
                  <table className="w-full text-xs border-collapse">
                    <thead>
                      <tr className="bg-stone-50 dark:bg-stone-900/60 border-b border-stone-200 dark:border-stone-700 text-left text-[#7A1A22] dark:text-amber-300 font-bold">
                        <th className="py-2.5 px-3">{isTa ? 'பெயர்' : 'Title'}</th>
                        <th className="py-2.5 px-3 text-center">{isTa ? 'கூட்டு / ஒற்றை' : 'Compound / Single'}</th>
                        <th className="py-2.5 px-3">{isTa ? 'கிரகம்' : 'Planet'}</th>
                        <th className="py-2.5 px-3">{isTa ? 'உரிமையாளர் பொருத்தம்' : 'Founder Harmony'}</th>
                        <th className="py-2.5 px-3">{isTa ? 'துறைப் பொருத்தம்' : 'Industry Fit'}</th>
                        <th className="py-2.5 px-3 text-right print:hidden"></th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-stone-200 dark:divide-stone-800">
                      {bizComparison.map((row) => (
                        <tr key={row.title} className="hover:bg-amber-50/40 dark:hover:bg-stone-900/40">
                          <td className="py-2.5 px-3 font-bold text-stone-900 dark:text-stone-100">{row.title}</td>
                          <td className="py-2.5 px-3 text-center font-mono font-black text-[#7A1A22] dark:text-amber-300">
                            {row.compound} → {row.single}
                          </td>
                          <td className="py-2.5 px-3 font-semibold">{isTa ? row.planet?.ta : row.planet?.en}</td>
                          <td className="py-2.5 px-3">
                            <span className={`inline-flex px-2 py-0.5 rounded-md border text-[11px] font-bold ${TONE_BADGE[row.compat.tone]}`}>
                              {isTa ? row.compat.statusTa : row.compat.statusEn} ({row.compat.score}%)
                            </span>
                          </td>
                          <td className="py-2.5 px-3 font-semibold">
                            {row.industryAligned
                              ? <span className="text-emerald-700 dark:text-emerald-400">{isTa ? 'பொருத்தம் ✓' : 'Aligned ✓'}</span>
                              : <span className="text-stone-500">{isTa ? 'மிதம்' : 'Moderate'}</span>}
                          </td>
                          <td className="py-2.5 px-3 text-right print:hidden">
                            <button
                              type="button"
                              onClick={() => setSavedTitles((prev) => prev.filter((t) => t !== row.title))}
                              className="text-stone-400 hover:text-rose-600 cursor-pointer"
                              title="Remove"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        )}

        {/* ================================================================= */}
        {/* 4. MOBILE & HOUSE NUMBER NUMEROLOGY                               */}
        {/* ================================================================= */}
        {subTab === 'mobile_house' && (
          <div className="space-y-3">
            <div className="num-print-flow rounded-2xl border border-amber-900/15 dark:border-amber-500/20 bg-white dark:bg-[#1A1512] p-3 sm:p-4 space-y-3 shadow-sm">
              <div className="print:hidden flex items-center justify-between gap-2 pb-2 border-b border-amber-200/60 dark:border-amber-800/40">
                <span className="text-xs font-black text-[#7A1A22] dark:text-amber-300">
                  {isTa ? 'மொபைல் எண் & வீடு / கதவு எண் கணிதம்' : 'Mobile Number & House / Door Number Check'}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setMhDob('');
                    setMobileInput('');
                    setHouseInput('');
                    setHouseFacing('east');
                    setSelectedClient(null);
                    setClientSearch('');
                  }}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-100/90 dark:bg-amber-900/40 text-xs font-bold text-[#7A1A22] dark:text-amber-300 hover:bg-amber-200 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>{isTa ? 'புதியது (Clear)' : 'New'}</span>
                </button>
              </div>

              <div className="print:hidden grid grid-cols-1 sm:grid-cols-12 gap-3">
                <div className="sm:col-span-3">
                  <label className="block text-xs font-bold text-stone-600 dark:text-stone-400 mb-1">
                    {isTa ? 'உரிமையாளர் பிறந்த தேதி' : 'Owner Date of Birth'}
                  </label>
                  <input
                    type="date"
                    value={mhDob}
                    onChange={(e) => setMhDob(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 text-sm font-semibold"
                  />
                </div>
                <div className="sm:col-span-3">
                  <label className="block text-xs font-bold text-stone-600 dark:text-stone-400 mb-1">
                    {isTa ? 'மொபைல் எண் (10 இலக்கம்)' : 'Mobile / Phone Number'}
                  </label>
                  <input
                    type="text"
                    value={mobileInput}
                    onChange={(e) => setMobileInput(e.target.value)}
                    placeholder={isTa ? 'மொபைல் எண்' : 'Mobile Number'}
                    className="w-full px-3 py-2 rounded-xl border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 text-sm font-mono font-bold"
                  />
                </div>
                <div className="sm:col-span-3">
                  <label className="block text-xs font-bold text-stone-600 dark:text-stone-400 mb-1">
                    {isTa ? 'வீடு / பிளாட் / கதவு எண்' : 'House / Flat / Door No.'}
                  </label>
                  <input
                    type="text"
                    value={houseInput}
                    onChange={(e) => setHouseInput(e.target.value.toUpperCase())}
                    placeholder={isTa ? 'வீட்டு எண்' : 'Door / Flat No.'}
                    className="w-full px-3 py-2 rounded-xl border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 text-sm font-mono font-bold uppercase"
                  />
                </div>
                <div className="sm:col-span-3">
                  <label className="block text-xs font-bold text-stone-600 dark:text-stone-400 mb-1">
                    {isTa ? 'வாசல் திசை (Facing)' : 'House Facing Direction'}
                  </label>
                  <select
                    value={houseFacing}
                    onChange={(e) => setHouseFacing(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 text-xs font-bold"
                  >
                    {HOUSE_DIRECTIONS.map((d) => (
                      <option key={d.id} value={d.id}>{isTa ? d.ta : d.en}</option>
                    ))}
                  </select>
                </div>
              </div>

              <DobAndLoShuPanel dob={mhDob} isTa={isTa} />

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {/* Mobile Analysis Card */}
                <div className="rounded-xl border border-amber-300 dark:border-amber-700/50 bg-[#FFFDF7] dark:bg-[#221A16] p-3.5 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-black text-[#7A1A22] dark:text-amber-300 flex items-center gap-1.5">
                      <Smartphone className="w-4 h-4" />
                      <span>{isTa ? 'மொபைல் எண் பலன்' : 'Mobile Number Vibration'}</span>
                    </span>
                    {mobileAnalysis.valid && <VerdictBadge compat={mobileAnalysis.compat} isTa={isTa} />}
                  </div>
                  {mobileAnalysis.valid ? (
                    <>
                      <div className="text-base font-black text-[#7A1A22] dark:text-amber-300">
                        {isTa ? 'மொத்தம்:' : 'Total:'} {mobileAnalysis.total} → {mobileAnalysis.single}{' '}
                        <span className="text-xs font-bold text-stone-600 dark:text-stone-300">
                          ({isTa ? mobileAnalysis.planet?.ta : mobileAnalysis.planet?.en})
                        </span>
                      </div>
                      <div className="text-xs text-stone-600 dark:text-stone-400">
                        {isTa ? 'கடைசி 4 இலக்கம்:' : 'Last 4 Digits:'} <strong className="font-mono">{mobileAnalysis.last4}</strong> →{' '}
                        <strong>{mobileAnalysis.last4Sum} → {mobileAnalysis.last4Single}</strong> ({isTa ? mobileAnalysis.last4Compat.statusTa : mobileAnalysis.last4Compat.statusEn})
                      </div>
                      <div className="flex flex-wrap gap-1 pt-1">
                        {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((d) => (
                          <span key={d} className={`px-1.5 py-0.5 rounded text-[10px] font-mono border ${
                            mobileAnalysis.counts[d] > 0
                              ? 'bg-amber-100/80 dark:bg-amber-950/50 border-amber-300 text-[#7A1A22] dark:text-amber-300 font-bold'
                              : 'bg-stone-100 dark:bg-stone-900 border-stone-200 dark:border-stone-800 text-stone-400'
                          }`}>
                            {d}×{mobileAnalysis.counts[d]}
                          </span>
                        ))}
                      </div>
                      <div className="text-xs text-stone-700 dark:text-stone-300 leading-relaxed pt-1 border-t border-amber-200/60 dark:border-amber-800/40">
                        {isTa ? mobileAnalysis.compoundMeta.taDesc : mobileAnalysis.compoundMeta.en}
                      </div>
                    </>
                  ) : (
                    <div className="text-xs text-stone-500 py-3">
                      {isTa ? 'மொபைல் எண்ணை உள்ளிடவும்.' : 'Enter a 10-digit mobile number above to check vibration & digit balance.'}
                    </div>
                  )}
                </div>

                {/* House / Door Analysis Card */}
                <div className="rounded-xl border border-amber-300 dark:border-amber-700/50 bg-[#FFFDF7] dark:bg-[#221A16] p-3.5 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-black text-[#7A1A22] dark:text-amber-300 flex items-center gap-1.5">
                      <Home className="w-4 h-4" />
                      <span>{isTa ? 'வீடு / கதவு எண் பலன்' : 'House / Door Number Vibration'}</span>
                    </span>
                    {houseAnalysis.valid && <VerdictBadge compat={houseAnalysis.compat} isTa={isTa} />}
                  </div>
                  {houseAnalysis.valid ? (
                    <>
                      <div className="text-base font-black text-[#7A1A22] dark:text-amber-300">
                        {houseInput} : {houseAnalysis.compound} → {houseAnalysis.single}{' '}
                        <span className="text-xs font-bold text-stone-600 dark:text-stone-300">
                          ({isTa ? houseAnalysis.planet?.ta : houseAnalysis.planet?.en})
                        </span>
                      </div>
                      <div className="text-xs text-stone-700 dark:text-stone-300">
                        <strong>{isTa ? 'இல்லத்தின் ஆற்றல்:' : 'Home Energy:'}</strong> {isTa ? houseAnalysis.vibe.ta : houseAnalysis.vibe.en}
                      </div>
                      <div className="text-xs text-stone-600 dark:text-stone-400">
                        <strong>{isTa ? 'திசைப் பொருத்தம்:' : 'Facing Harmony:'}</strong> {isTa ? houseAnalysis.dirObj.ta : houseAnalysis.dirObj.en} —{' '}
                        <span className="font-bold text-[#7A1A22] dark:text-amber-300">
                          {isTa ? houseAnalysis.dirCompat.statusTa : houseAnalysis.dirCompat.statusEn}
                        </span>
                      </div>
                      <BreakdownChips breakdown={houseAnalysis.breakdown} />
                    </>
                  ) : (
                    <div className="text-xs text-stone-500 py-3">
                      {isTa ? 'வீடு அல்லது பிளாட் எண்ணை உள்ளிடவும் (எ.கா: 12B).' : 'Enter a Door/Flat/Plot number (e.g. 12B, 402) above to check home harmony.'}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ================================================================= */}
        {/* 5. PARTNER / MARRIAGE NUMEROLOGY COMPATIBILITY                    */}
        {/* ================================================================= */}
        {subTab === 'partner' && (
          <div className="space-y-3">
            <div className="num-print-flow rounded-2xl border border-amber-900/15 dark:border-amber-500/20 bg-white dark:bg-[#1A1512] p-3 sm:p-4 space-y-3 shadow-sm">
              <div className="print:hidden flex items-center justify-between gap-2 pb-2 border-b border-amber-200/60 dark:border-amber-800/40">
                <span className="text-xs font-black text-[#7A1A22] dark:text-amber-300 flex items-center gap-1.5">
                  <HeartHandshake className="w-4 h-4" />
                  <span>{isTa ? 'திருமணம் & கூட்டாளர் எண் கணிதப் பொருத்தம்' : 'Partner / Marriage Numerology Compatibility'}</span>
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setPartnerAName('');
                    setPartnerADob('');
                    setPartnerBName('');
                    setPartnerBDob('');
                    setSelectedClient(null);
                    setClientSearch('');
                  }}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-100/90 dark:bg-amber-900/40 text-xs font-bold text-[#7A1A22] dark:text-amber-300 hover:bg-amber-200 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>{isTa ? 'புதியது (Clear)' : 'New'}</span>
                </button>
              </div>

              <div className="print:hidden grid grid-cols-1 md:grid-cols-2 gap-3">
                <div className="p-3 rounded-xl border border-stone-200 dark:border-stone-700 bg-[#FFFDF7] dark:bg-stone-900/40 space-y-2">
                  <div className="text-xs font-black text-[#7A1A22] dark:text-amber-300">{isTa ? 'நபர் A (மணமகன் / முதல் நபர்)' : 'Partner A'}</div>
                  <input
                    type="text"
                    value={partnerAName}
                    onChange={(e) => setPartnerAName(e.target.value)}
                    placeholder={isTa ? 'பெயர்' : 'Full Name'}
                    className="w-full px-3 py-1.5 rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 text-xs font-bold"
                  />
                  <input
                    type="date"
                    value={partnerADob}
                    onChange={(e) => setPartnerADob(e.target.value)}
                    className="w-full px-3 py-1.5 rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 text-xs font-semibold"
                  />
                </div>
                <div className="p-3 rounded-xl border border-stone-200 dark:border-stone-700 bg-[#FFFDF7] dark:bg-stone-900/40 space-y-2">
                  <div className="text-xs font-black text-[#7A1A22] dark:text-amber-300">{isTa ? 'நபர் B (மணமகள் / இரண்டாம் நபர்)' : 'Partner B'}</div>
                  <input
                    type="text"
                    value={partnerBName}
                    onChange={(e) => setPartnerBName(e.target.value)}
                    placeholder={isTa ? 'பெயர்' : 'Full Name'}
                    className="w-full px-3 py-1.5 rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 text-xs font-bold"
                  />
                  <input
                    type="date"
                    value={partnerBDob}
                    onChange={(e) => setPartnerBDob(e.target.value)}
                    className="w-full px-3 py-1.5 rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 text-xs font-semibold"
                  />
                </div>
              </div>

              {(partnerAnalysis.aDob.valid && partnerAnalysis.bDob.valid) ? (
                <div className="space-y-3">
                  <div className="rounded-xl border-2 border-amber-400 dark:border-amber-600 bg-[#FFFDF7] dark:bg-[#221A16] p-3.5 flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <div className="text-[11px] font-bold uppercase text-stone-500">{isTa ? 'மொத்த எண் கணிதப் பொருத்தம்' : 'Overall Numerology Match'}</div>
                      <div className="text-base font-black text-[#7A1A22] dark:text-amber-300">
                        {partnerAnalysis.overallScore}% — {isTa ? partnerAnalysis.overallTa : partnerAnalysis.overallEn}
                      </div>
                    </div>
                    <span className={`px-3 py-1 rounded-lg border text-xs font-black ${TONE_BADGE[partnerAnalysis.overallTone]}`}>
                      {partnerAnalysis.overallScore}%
                    </span>
                  </div>

                  <div className="num-grid-3 grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    <div className="p-3 rounded-xl border border-stone-200 dark:border-stone-700 bg-white dark:bg-stone-900/50 space-y-1">
                      <div className="text-[11px] font-bold text-stone-500">{isTa ? 'பிறப்பு எண் பொருத்தம்' : 'Birth Number Match'}</div>
                      <div className="text-sm font-black text-[#7A1A22] dark:text-amber-300">
                        {partnerAnalysis.aDob.birthNum} ↔ {partnerAnalysis.bDob.birthNum}
                      </div>
                      <span className={`inline-block px-2 py-0.5 rounded border text-[10px] font-bold ${TONE_BADGE[partnerAnalysis.birthMatch.tone]}`}>
                        {isTa ? partnerAnalysis.birthMatch.labelTa : partnerAnalysis.birthMatch.labelEn} ({partnerAnalysis.birthMatch.score}%)
                      </span>
                    </div>
                    <div className="p-3 rounded-xl border border-stone-200 dark:border-stone-700 bg-white dark:bg-stone-900/50 space-y-1">
                      <div className="text-[11px] font-bold text-stone-500">{isTa ? 'விதி எண் பொருத்தம்' : 'Life Path Match'}</div>
                      <div className="text-sm font-black text-[#7A1A22] dark:text-amber-300">
                        {partnerAnalysis.aDob.lifePathNum} ↔ {partnerAnalysis.bDob.lifePathNum}
                      </div>
                      <span className={`inline-block px-2 py-0.5 rounded border text-[10px] font-bold ${TONE_BADGE[partnerAnalysis.lifeMatch.tone]}`}>
                        {isTa ? partnerAnalysis.lifeMatch.labelTa : partnerAnalysis.lifeMatch.labelEn} ({partnerAnalysis.lifeMatch.score}%)
                      </span>
                    </div>
                    <div className="p-3 rounded-xl border border-stone-200 dark:border-stone-700 bg-white dark:bg-stone-900/50 space-y-1">
                      <div className="text-[11px] font-bold text-stone-500">{isTa ? 'பெயர் எண் பொருத்தம்' : 'Name Number Match'}</div>
                      <div className="text-sm font-black text-[#7A1A22] dark:text-amber-300">
                        {partnerAnalysis.aName.single || '-'} ↔ {partnerAnalysis.bName.single || '-'}
                      </div>
                      <span className={`inline-block px-2 py-0.5 rounded border text-[10px] font-bold ${TONE_BADGE[partnerAnalysis.nameMatch.tone]}`}>
                        {isTa ? partnerAnalysis.nameMatch.labelTa : partnerAnalysis.nameMatch.labelEn} ({partnerAnalysis.nameMatch.score}%)
                      </span>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="print:hidden rounded-xl border border-dashed border-amber-300 dark:border-amber-700 p-4 text-center text-xs text-stone-500">
                  {isTa ? 'இருவரின் பிறந்த தேதி மற்றும் பெயரை உள்ளிடவும்.' : 'Enter both partners’ Dates of Birth and Names above to calculate Numerology Compatibility.'}
                </div>
              )}
            </div>
          </div>
        )}

        {/* Chaldean / Pythagorean Reference Matrix + Footer (glued to prevent orphan footer page) */}
        <div className="num-avoid-split space-y-2 print:mt-1.5">
          <div className="num-matrix-card rounded-2xl border border-amber-900/15 dark:border-amber-500/20 bg-white dark:bg-[#1A1512] overflow-hidden print:overflow-visible shadow-sm">
            <div className="num-section-bar px-4 py-2.5 bg-[#FAF3E0] dark:bg-[#241B17] border-b border-amber-200 dark:border-amber-800/40 text-xs font-black text-[#7A1A22] dark:text-amber-300">
              {numSystem === 'pythagorean'
                ? (isTa ? 'பைதாகரஸ் எண் – எழுத்து அட்டவணை (1–9)' : 'Pythagorean Alphabet Matrix Reference (1–9)')
                : (isTa ? 'சால்டியன் எண் – எழுத்து அட்டவணை (1–8)' : 'Chaldean Alphabet Matrix Reference (1–8)')}
            </div>
            <div className={`grid grid-cols-2 ${numSystem === 'pythagorean' ? 'sm:grid-cols-3 num-grid-3' : 'sm:grid-cols-4 num-grid-4'} divide-x divide-y divide-stone-200 dark:divide-stone-800 text-xs`}>
              {activeMatrix.map(([num, letters]) => (
                <div key={num} className="p-2.5 text-center">
                  <span className="font-black text-[#7A1A22] dark:text-amber-300">{num}:</span>{' '}
                  <span className="font-mono font-bold text-stone-700 dark:text-stone-300">{letters}</span>
                </div>
              ))}
            </div>
          </div>
          <GuidancePrintFooter
            isTa={isTa}
            leftNote={
              numSystem === 'pythagorean'
                ? (isTa ? 'வேத & பைதாகரஸ் எண் கணித அறிக்கை' : 'Vedic & Pythagorean Numerology Analysis')
                : (isTa ? 'வேத & சால்டியன் எண் கணித அறிக்கை' : 'Vedic & Chaldean Numerology Analysis')
            }
          />
        </div>
        </>
        )}
      </div>
      <TabDisclaimer variant="numerology" />
    </div>
  );
}
