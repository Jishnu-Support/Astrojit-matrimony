import React, { useEffect, useMemo, useState, Suspense } from 'react';
import TabDisclaimer from './TabDisclaimer';
import {
  Baby, Car, Briefcase, Hash, Printer, Sparkles, Plus, Trash2,
  CheckCircle2, AlertTriangle, XCircle, Grid3X3, Wand2, ArrowRight, RotateCcw,
  Search, Users, X, Smartphone, Home, HeartHandshake, Bookmark, History, CalendarRange,
  Compass, Award, Lock, Share2, CalendarCheck, UserCheck, Maximize2, Minimize2, Heart,
  ShieldCheck
} from 'lucide-react';
import { useLang } from '../i18n';
import { useAuth } from '../context/AuthContext';
import { API } from '../api';
import { printElementById } from '../utils/printHelper';
import { formatDobDDMMYYYY } from '../utils/dateUtils';
import { GuidancePrintStyle, GuidancePrintHeader, GuidancePrintFooter } from './GuidancePrintHeader';
import { lazyWithRetry, importWithRetry } from '../utils/lazyWithRetry';
import { TabLoader } from './ModuleLoader';
import LocationHierarchyInput from './LocationHierarchyInput';
import { lookupCoordinates, rememberGeoCity } from '../data/geoCoordinates';
import { RASHIS } from '../utils/thirukanithaEngine';
import {
  computeAstroNumerologyProfile,
  evaluateNumberWithAstro,
} from '../utils/astroNumerologyEngine';
import {
  NAME_STYLE_META,
  getMultiStyleNameRecommendations,
} from '../data/nameSuggestionsBank';

const loadBabyNamingPanel = () => import('./NumerologyBabyNamingPanel');
const loadBabyNamingData = () => importWithRetry(() => import('../data/babyNamingData'));
const NumerologyBabyNamingPanel = lazyWithRetry(loadBabyNamingPanel);
import {
  CHALDEAN_QUICK_ADJUSTERS,
  PYTHAGOREAN_QUICK_ADJUSTERS,
  PLANET_INFO,
  BUSINESS_CATEGORIES,
  VEHICLE_COLORS,
  HOUSE_DIRECTIONS,
  computeDobNumbers,
  computeLoShuGrid,
  computePersonalYear,
  computePersonalMonthAndDay,
  computeKuaNumber,
  computePinnaclesAndChallenges,
  computeNineYearForecast,
  computeLuckyCalendarProfile,
  analyzeChaldeanText,
  generateSpellingOptimizations,
  getRecommendedCompoundTargets,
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

function normalizeBirthTime24(raw = '') {
  const s = String(raw || '').trim();
  if (!s) return '';
  const m12 = s.match(/^(\d{1,2}):(\d{2})(?::\d{2})?\s*(am|pm)$/i);
  if (m12) {
    let h = parseInt(m12[1], 10);
    const min = m12[2];
    const per = m12[3].toLowerCase();
    if (per === 'pm' && h < 12) h += 12;
    if (per === 'am' && h === 12) h = 0;
    return `${String(h).padStart(2, '0')}:${min}`;
  }
  const m24 = s.match(/^([01]?\d|2[0-3]):([0-5]\d)/);
  if (m24) return `${m24[1].padStart(2, '0')}:${m24[2]}`;
  return '';
}

function parseUtcOffsetNum(raw, fallback = 5.5) {
  if (raw === '' || raw == null) return fallback;
  if (typeof raw === 'number' && Number.isFinite(raw)) return raw;
  const s = String(raw).trim();
  const n = Number(s);
  if (Number.isFinite(n)) return n;
  const m = s.match(/([+-])?\s*(\d{1,2}):(\d{2})/);
  if (m) {
    const sign = m[1] === '-' ? -1 : 1;
    return sign * (parseInt(m[2], 10) + parseInt(m[3], 10) / 60);
  }
  return fallback;
}

function VerdictBadge({ compat, isTa }) {
  const Icon = compat.tone === 'emerald' ? CheckCircle2 : compat.tone === 'rose' ? XCircle : AlertTriangle;
  return (
    <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-xs font-black ${TONE_BADGE[compat.tone]}`}>
      <Icon className="w-3.5 h-3.5 shrink-0" />
      <span>{isTa ? compat.statusTa : compat.statusEn} ({compat.score}%)</span>
    </span>
  );
}

function AstroBadge({ singleDigit, dobCompat, astroProfile, isTa, compact = false, precomputed = null }) {
  const check = precomputed || evaluateNumberWithAstro(singleDigit, dobCompat, astroProfile);
  if (!check) return null;
  const Icon = check.tier === 'caution' ? AlertTriangle : check.tier === 'double_match' || check.tier === 'astro_strong' ? Sparkles : ShieldCheck;
  const cls =
    check.tier === 'double_match'
      ? 'bg-emerald-600 text-white border-emerald-700 dark:bg-emerald-700 dark:text-emerald-50 dark:border-emerald-500'
      : check.tier === 'caution'
        ? 'bg-rose-100 text-rose-800 border-rose-300 dark:bg-rose-950/60 dark:text-rose-200 dark:border-rose-700'
        : check.tier === 'astro_strong' || check.tier === 'supportive'
          ? 'bg-emerald-50 text-emerald-800 border-emerald-300 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-700'
          : 'bg-amber-50 text-amber-800 border-amber-300 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-700';

  return (
    <span
      className={`inline-flex items-center gap-1 rounded-lg border font-bold ${
        compact ? 'px-1.5 py-0.5 text-[10px] leading-tight' : 'px-2.5 py-1 text-[11px] leading-tight'
      } ${cls}`}
      title={isTa ? (check.detailTa || check.badgeTa) : (check.detailEn || check.badgeEn)}
    >
      <Icon className={compact ? 'w-3 h-3 shrink-0' : 'w-3.5 h-3.5 shrink-0'} />
      <span>{compact ? (isTa ? check.shortTa : check.shortEn) : (isTa ? check.badgeTa : check.badgeEn)}</span>
    </span>
  );
}

function DobAndLoShuPanel({ dob, isTa, defaultGender = 'male', astroProfile = null }) {
  const dobInfo = useMemo(() => computeDobNumbers(dob), [dob]);
  const loShu = useMemo(() => computeLoShuGrid(dob), [dob]);
  const personalYear = useMemo(() => computePersonalYear(dob), [dob]);
  const monthDay = useMemo(() => computePersonalMonthAndDay(dob), [dob]);
  const luckyCal = useMemo(() => computeLuckyCalendarProfile(dob, astroProfile), [dob, astroProfile]);
  const [kuaGender, setKuaGender] = useState(defaultGender === 'female' ? 'female' : 'male');
  useEffect(() => {
    if (defaultGender === 'female' || defaultGender === 'male') {
      setKuaGender(defaultGender);
    }
  }, [defaultGender]);
  const kuaInfo = useMemo(() => computeKuaNumber(dob, kuaGender), [dob, kuaGender]);
  const pinnacles = useMemo(() => computePinnaclesAndChallenges(dob), [dob]);
  const nineYear = useMemo(() => computeNineYearForecast(dob), [dob]);
  const [showAstroMatrix, setShowAstroMatrix] = useState(true);
  const [showLucky, setShowLucky] = useState(true);
  const [showLoShu, setShowLoShu] = useState(false);
  const [showKua, setShowKua] = useState(false);
  const [showPinnacles, setShowPinnacles] = useState(false);
  const [showForecast, setShowForecast] = useState(false);

  const allExpanded = showLucky && showLoShu && showKua && showPinnacles && showForecast && (!astroProfile?.valid || showAstroMatrix);
  const toggleAllPanels = () => {
    const next = !allExpanded;
    setShowAstroMatrix(next);
    setShowLucky(next);
    setShowLoShu(next);
    setShowKua(next);
    setShowPinnacles(next);
    setShowForecast(next);
  };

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

      {/* HOROSCOPE NUMEROLOGY PROFILE & 1–9 PLANETARY MATRIX */}
      {astroProfile?.valid && (
        <div className="space-y-2.5">
          <div className="num-avoid-split rounded-xl border border-amber-900/15 dark:border-amber-500/20 bg-[#FFFDF7] dark:bg-[#1E1714] p-3 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-1.5 border-b border-amber-200/60 dark:border-amber-800/40">
              <div className="flex items-center gap-1.5 text-xs font-black text-[#7A1A22] dark:text-amber-300">
                <Sparkles className="w-3.5 h-3.5 shrink-0" />
                <span>
                  {isTa ? 'ஜாதக எண் கணித சுருக்கம்' : 'Horoscope Numerology Profile'}
                </span>
              </div>
              <span className="text-[11px] font-semibold text-stone-500 dark:text-stone-400">
                {astroProfile.placeName} · {astroProfile.dobTime}
              </span>
            </div>

            <div className="num-kpi-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2 text-xs">
              <div className="num-kpi-card p-2.5 rounded-lg bg-white dark:bg-stone-900/70 border border-stone-200/80 dark:border-stone-700">
                <div className="text-[10px] font-bold uppercase text-stone-500 dark:text-stone-400">
                  {isTa ? 'லக்னம் & ஜென்ம ராசி' : 'Lagna & Moon Rasi'}
                </div>
                <div className="font-black text-[#7A1A22] dark:text-amber-300 mt-0.5">
                  {isTa ? `${astroProfile.lagnaTa} · ${astroProfile.moonRasiTa}` : `${astroProfile.lagnaEn} · ${astroProfile.moonRasiEn}`}
                </div>
                <div className="text-[10px] text-stone-500 dark:text-stone-400 mt-0.5 truncate print:whitespace-normal">
                  {isTa ? astroProfile.nakshatraTa : astroProfile.nakshatraEn}
                </div>
              </div>

              <div className="num-kpi-card p-2.5 rounded-lg bg-emerald-50/60 dark:bg-emerald-950/25 border border-emerald-200 dark:border-emerald-800/60">
                <div className="text-[10px] font-bold uppercase text-emerald-800 dark:text-emerald-300">
                  {isTa ? 'யோக எண்கள்' : 'Favorable Numbers'}
                </div>
                <div className="flex flex-wrap gap-1 mt-1">
                  {(astroProfile.doubleMatchNums.length > 0 ? astroProfile.doubleMatchNums : astroProfile.astroPowerNums).length > 0 ? (
                    (astroProfile.doubleMatchNums.length > 0 ? astroProfile.doubleMatchNums : astroProfile.astroPowerNums).map((n) => (
                      <span
                        key={n}
                        className="px-1.5 py-0.5 rounded bg-emerald-700 text-white text-[11px] font-bold"
                      >
                        {n} ({isTa ? PLANET_INFO[n]?.ta : PLANET_INFO[n]?.en})
                      </span>
                    ))
                  ) : (
                    <span className="text-[11px] font-semibold text-stone-600 dark:text-stone-300">
                      {isTa ? 'சமநிலை' : 'Balanced'}
                    </span>
                  )}
                </div>
              </div>

              <div className="num-kpi-card p-2.5 rounded-lg bg-rose-50/60 dark:bg-rose-950/25 border border-rose-200 dark:border-rose-800/60">
                <div className="text-[10px] font-bold uppercase text-rose-800 dark:text-rose-300">
                  {isTa ? 'தவிர்க்க வேண்டிய எண்கள்' : 'Numbers to Avoid'}
                </div>
                <div className="flex flex-wrap gap-1 mt-1">
                  {astroProfile.chartAvoidNums.length > 0 ? (
                    astroProfile.chartAvoidNums.map((n) => (
                      <span
                        key={n}
                        title={isTa ? astroProfile.numberMatrix[n]?.primaryReasonTa : astroProfile.numberMatrix[n]?.primaryReasonEn}
                        className="px-1.5 py-0.5 rounded bg-rose-700 text-white text-[11px] font-bold"
                      >
                        {n} ({isTa ? PLANET_INFO[n]?.ta : PLANET_INFO[n]?.en})
                      </span>
                    ))
                  ) : (
                    <span className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-300">
                      {isTa ? 'இல்லை' : 'None'}
                    </span>
                  )}
                </div>
              </div>

              <div className="num-kpi-card p-2.5 rounded-lg bg-white dark:bg-stone-900/70 border border-stone-200/80 dark:border-stone-700 space-y-0.5">
                <div className="text-[10px] font-bold uppercase text-stone-500 dark:text-stone-400">
                  {isTa ? 'யோகி · அவயோகி · தசை' : 'Yogi · Avayogi · Dasha'}
                </div>
                <div className="text-[11px] font-semibold text-stone-800 dark:text-stone-200">
                  {isTa ? 'யோகி:' : 'Yogi:'}{' '}
                  <strong className="text-emerald-700 dark:text-emerald-400">{astroProfile.yogiNum ? `${astroProfile.yogiNum} (${isTa ? astroProfile.yogiTa : astroProfile.yogiEn})` : '—'}</strong>
                </div>
                <div className="text-[11px] font-semibold text-stone-800 dark:text-stone-200">
                  {isTa ? 'அவயோகி:' : 'Avayogi:'}{' '}
                  <strong className="text-rose-700 dark:text-rose-400">{astroProfile.avayogiNum ? `${astroProfile.avayogiNum} (${isTa ? astroProfile.avayogiTa : astroProfile.avayogiEn})` : '—'}</strong>
                </div>
                <div className="text-[10px] text-stone-500 dark:text-stone-400 truncate print:whitespace-normal">
                  {isTa ? astroProfile.runningDashaTa : astroProfile.runningDashaEn}
                </div>
              </div>
            </div>
          </div>

          {/* Expandable 1–9 Planetary Suitability Table */}
          <div className={`num-panel-card num-avoid-split rounded-xl border border-amber-900/15 dark:border-amber-500/20 bg-[#FFFDF7] dark:bg-[#1A1512] overflow-hidden print:overflow-visible ${!showAstroMatrix ? 'print:hidden' : ''}`}>
            <button
              type="button"
              onClick={() => setShowAstroMatrix((v) => !v)}
              className="num-section-bar allow-print w-full px-3.5 py-2 bg-[#FAF3E0] dark:bg-[#241B17] border-b border-amber-200/70 dark:border-amber-800/40 flex items-center justify-between text-xs font-black text-[#7A1A22] dark:text-amber-300 cursor-pointer"
            >
              <span className="flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4" />
                <span>
                  {isTa ? 'கிரக எண் பொருத்தம் (1–9)' : 'Planetary Number Suitability (1–9)'}
                </span>
              </span>
              <span className="print:hidden">{showAstroMatrix ? '▲' : '▼'}</span>
            </button>
            {showAstroMatrix && (
              <div className="overflow-x-auto print:overflow-visible">
                <table className="w-full text-[11px] border-collapse">
                  <thead>
                    <tr className="bg-stone-50 dark:bg-stone-900/60 border-b border-stone-200 dark:border-stone-800 text-left text-[#7A1A22] dark:text-amber-300 font-bold">
                      <th className="py-1.5 px-2 text-center">{isTa ? 'எண்' : 'No.'}</th>
                      <th className="py-1.5 px-2">{isTa ? 'கிரகம்' : 'Planet'}</th>
                      <th className="py-1.5 px-2">{isTa ? 'ராசி & வீடு' : 'Sign & House'}</th>
                      <th className="py-1.5 px-2">{isTa ? 'நிலை' : 'Dignity'}</th>
                      <th className="py-1.5 px-2">{isTa ? 'ஜாதகப் பங்கு' : 'Chart Role'}</th>
                      <th className="py-1.5 px-2 text-center">{isTa ? 'பிறப்பு %' : 'DOB Fit'}</th>
                      <th className="py-1.5 px-2">{isTa ? 'பொருத்தம்' : 'Verdict'}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-200 dark:divide-stone-800">
                    {astroProfile.numberRows.map((row) => {
                      const rowBg = row.isDoubleMatch
                        ? 'bg-emerald-50/50 dark:bg-emerald-950/15'
                        : row.astroStatus === 'avoid'
                          ? 'bg-rose-50/40 dark:bg-rose-950/15'
                          : '';
                      const check = evaluateNumberWithAstro(row.num, row.dobCompat, astroProfile);
                      const roleList = [...(isTa ? row.posTagsTa : row.posTagsEn), ...(isTa ? row.warnTagsTa : row.warnTagsEn)];
                      return (
                        <tr key={row.num} className={rowBg}>
                          <td className="py-1.5 px-2 text-center font-black text-[#7A1A22] dark:text-amber-300">{row.num}</td>
                          <td className="py-1.5 px-2 font-bold">{isTa ? row.planetTa : row.planetEn}</td>
                          <td className="py-1.5 px-2 text-stone-700 dark:text-stone-300">
                            {isTa ? row.rasiTa : row.rasiEn}{row.houseNum ? ` (${row.houseNum}H)` : ''}
                          </td>
                          <td className="py-1.5 px-2 font-semibold">
                            <span className={
                              ['utcha', 'utcha_aatchi', 'ucham', 'aatchi'].includes(row.dignityKey)
                                ? 'text-emerald-700 dark:text-emerald-400 font-bold'
                                : ['neecha', 'neecham'].includes(row.dignityKey)
                                  ? 'text-rose-700 dark:text-rose-400 font-bold'
                                  : 'text-stone-600 dark:text-stone-400'
                            }>
                              {isTa ? row.dignityTa : row.dignityEn}
                            </span>
                          </td>
                          <td className="py-1.5 px-2 text-stone-700 dark:text-stone-300">
                            {roleList.length > 0 ? roleList.slice(0, 2).join(' · ') : (isTa ? 'சமநிலை' : 'Balanced')}
                          </td>
                          <td className="py-1.5 px-2 text-center font-mono font-bold">
                            <span className={`px-1.5 py-0.5 rounded border text-[10px] ${TONE_BADGE[row.dobCompat.tone]}`}>
                              {row.dobCompat.score}%
                            </span>
                          </td>
                          <td className="py-1.5 px-2">
                            <AstroBadge precomputed={check} isTa={isTa} compact />
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Quick Expand / Collapse All Toggle for Full Report & Print */}
      <div className="print:hidden flex flex-wrap items-center justify-between gap-2 px-1">
        <span className="text-[11px] font-semibold text-stone-500 dark:text-stone-400">
          {isTa ? 'அறிக்கை பிரிவுகள்' : 'Report Sections'}
        </span>
        <button
          type="button"
          onClick={toggleAllPanels}
          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-amber-300 dark:border-amber-700/60 bg-amber-50/80 dark:bg-amber-950/30 text-[#7A1A22] dark:text-amber-300 text-[11px] font-bold hover:bg-amber-100 cursor-pointer"
        >
          {allExpanded ? <Minimize2 className="w-3 h-3" /> : <Maximize2 className="w-3 h-3" />}
          <span>
            {allExpanded
              ? (isTa ? 'அனைத்தையும் சுருக்கு' : 'Collapse All')
              : (isTa ? 'அனைத்தையும் விரி' : 'Expand All')}
          </span>
        </button>
      </div>

      {/* Lucky Dates of Every Month, Avoid Dates, Deity & Signature Guide */}
      {luckyCal && (
        <div className={`num-panel-card num-avoid-split rounded-xl border border-amber-900/15 dark:border-amber-500/20 bg-[#FFFDF7] dark:bg-[#1A1512] overflow-hidden print:overflow-visible ${!showLucky ? 'print:hidden' : ''}`}>
          <button
            type="button"
            onClick={() => setShowLucky((v) => !v)}
            className="num-section-bar allow-print w-full px-3.5 py-2 bg-[#FAF3E0] dark:bg-[#241B17] border-b border-amber-200/70 dark:border-amber-800/40 flex items-center justify-between text-xs font-black text-[#7A1A22] dark:text-amber-300 cursor-pointer"
          >
            <span className="flex items-center gap-1.5">
              <CalendarCheck className="w-4 h-4" />
              <span>{isTa ? 'அதிர்ஷ்ட தேதிகள், உகந்த கிழமைகள், தெய்வம் & கையொப்ப வழிகாட்டி' : 'Lucky Dates of Month, Avoid Dates, Deity & Signature Guide'}</span>
            </span>
            <span className="print:hidden">{showLucky ? '▲' : '▼'}</span>
          </button>
          {showLucky && (
            <div className="p-3 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 text-xs">
              <div className="p-2.5 rounded-lg bg-emerald-50/70 dark:bg-emerald-950/25 border border-emerald-200 dark:border-emerald-800/60">
                <div className="text-[10px] font-black uppercase text-emerald-800 dark:text-emerald-300">
                  {isTa ? 'மாத அதிர்ஷ்ட தேதிகள்' : 'Lucky Dates (Every Month)'}
                </div>
                <div className="font-mono font-black text-emerald-900 dark:text-emerald-200 mt-1 leading-relaxed">
                  {luckyCal.luckyDates.join(', ') || '—'}
                </div>
              </div>
              <div className="p-2.5 rounded-lg bg-rose-50/70 dark:bg-rose-950/25 border border-rose-200 dark:border-rose-800/60">
                <div className="text-[10px] font-black uppercase text-rose-800 dark:text-rose-300">
                  {isTa ? 'தவிர்க்க வேண்டிய தேதிகள்' : 'Caution / Avoid Dates'}
                </div>
                <div className="font-mono font-bold text-rose-900 dark:text-rose-200 mt-1 leading-relaxed">
                  {luckyCal.avoidDates.length ? luckyCal.avoidDates.join(', ') : (isTa ? 'குறிப்பிடத்தக்க தடை இல்லை' : 'None (Balanced)')}
                </div>
              </div>
              <div className="p-2.5 rounded-lg bg-white dark:bg-stone-900/60 border border-stone-200 dark:border-stone-800 space-y-1">
                <div className="text-[10px] font-black uppercase text-[#7A1A22] dark:text-amber-300">
                  {isTa ? 'உகந்த கிழமை & வழிபாடு' : 'Lucky Days & Ruling Deity'}
                </div>
                <div className="text-[11px] font-bold text-stone-800 dark:text-stone-200">
                  {(isTa ? luckyCal.luckyDaysTa : luckyCal.luckyDaysEn).join(', ') || '—'}
                </div>
                <div className="text-[10.5px] text-stone-600 dark:text-stone-400">
                  {isTa ? 'தெய்வம்:' : 'Deity:'} <strong>{isTa ? luckyCal.deityTa : luckyCal.deityEn}</strong>
                </div>
              </div>
              <div className="p-2.5 rounded-lg bg-white dark:bg-stone-900/60 border border-stone-200 dark:border-stone-800 space-y-1">
                <div className="text-[10px] font-black uppercase text-[#7A1A22] dark:text-amber-300">
                  {isTa ? 'கையொப்பம் (Signature Tip)' : 'Signature & Daily Tip'}
                </div>
                <div className="text-[11px] text-stone-700 dark:text-stone-300 leading-snug">
                  {isTa ? luckyCal.sigTip.ta : luckyCal.sigTip.en}
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Lo Shu Grid Toggle & Panel */}
      <div className={`num-panel-card num-avoid-split rounded-xl border border-amber-900/15 dark:border-amber-500/20 bg-[#FFFDF7] dark:bg-[#1A1512] overflow-hidden print:overflow-visible ${!showLoShu ? 'print:hidden' : ''}`}>
        <button
          type="button"
          onClick={() => setShowLoShu((v) => !v)}
          className="num-section-bar allow-print w-full px-3.5 py-2 bg-[#FAF3E0] dark:bg-[#241B17] border-b border-amber-200/70 dark:border-amber-800/40 flex items-center justify-between text-xs font-black text-[#7A1A22] dark:text-amber-300 cursor-pointer"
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
            <div className="num-loshu-col-grid lg:col-span-3 flex flex-col items-center break-inside-avoid">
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
      <div className={`num-panel-card num-avoid-split rounded-xl border border-amber-900/15 dark:border-amber-500/20 bg-[#FFFDF7] dark:bg-[#1A1512] overflow-hidden print:overflow-visible ${!showForecast ? 'print:hidden' : ''}`}>
        <button
          type="button"
          onClick={() => setShowForecast((v) => !v)}
          className="num-section-bar allow-print w-full px-3.5 py-2 bg-[#FAF3E0] dark:bg-[#241B17] border-b border-amber-200/70 dark:border-amber-800/40 flex items-center justify-between text-xs font-black text-[#7A1A22] dark:text-amber-300 cursor-pointer"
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
        <div className={`num-panel-card num-avoid-split rounded-xl border border-amber-900/15 dark:border-amber-500/20 bg-[#FFFDF7] dark:bg-[#1A1512] overflow-hidden print:overflow-visible ${!showKua ? 'print:hidden' : ''}`}>
          <button
            type="button"
            onClick={() => setShowKua((v) => !v)}
            className="num-section-bar allow-print w-full px-3.5 py-2 bg-[#FAF3E0] dark:bg-[#241B17] border-b border-amber-200/70 dark:border-amber-800/40 flex items-center justify-between text-xs font-black text-[#7A1A22] dark:text-amber-300 cursor-pointer"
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
        <div className={`num-panel-card num-avoid-split rounded-xl border border-amber-900/15 dark:border-amber-500/20 bg-[#FFFDF7] dark:bg-[#1A1512] overflow-hidden print:overflow-visible ${!showPinnacles ? 'print:hidden' : ''}`}>
          <button
            type="button"
            onClick={() => setShowPinnacles((v) => !v)}
            className="num-section-bar allow-print w-full px-3.5 py-2 bg-[#FAF3E0] dark:bg-[#241B17] border-b border-amber-200/70 dark:border-amber-800/40 flex items-center justify-between text-xs font-black text-[#7A1A22] dark:text-amber-300 cursor-pointer"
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

export default function NumerologyView({ initialTab = 'correction' }) {
  const { lang } = useLang();
  const { user, role, hasSubFeatureAccess, getFeatureQuota, requestPlanUpgrade } = useAuth();
  const isTa = lang === 'ta';
  const [subTab, setSubTab] = useState(initialTab || 'correction'); // 'correction' | 'child' | 'vehicle' | 'business' | 'mobile_house' | 'partner'
  const numQuota = getFeatureQuota ? getFeatureQuota('module', 'numerology') : { unlimited: true, limit: 0, used: 0, exhausted: false, fingerprints: [] };
  const [numSessionRef, setNumSessionRef] = useState('');
  const [unlockedNumSessions, setUnlockedNumSessions] = useState({});
  const [activeNumSessionKey, setActiveNumSessionKey] = useState('');
  const [numQuotaErr, setNumQuotaErr] = useState('');
  const [consumingNumQuota, setConsumingNumQuota] = useState(false);

  const isCurrentNumSessionUnlocked =
    numQuota.unlimited ||
    (Boolean(activeNumSessionKey) &&
      (Boolean(unlockedNumSessions[activeNumSessionKey]) || numQuota.fingerprints.includes(activeNumSessionKey)));

  const resetNumSessionForNewClient = () => {
    setActiveNumSessionKey('');
    setNumSessionRef('');
    setNumQuotaErr('');
  };

  const handleUnlockNumerologySession = async (customLabel = '') => {
    setNumQuotaErr('');
    if (!user || numQuota.unlimited) return true;
    const rawLabel = String(customLabel || numSessionRef || selectedClient?.name || user?.name || '').trim();
    if (!rawLabel) {
      setNumQuotaErr(isTa ? 'தொடர பெயர் அல்லது குறிப்பை உள்ளிடவும்.' : 'Please enter a Client Name / Reference to start this Numerology check.');
      return false;
    }
    // Client-based fingerprint (one unlocked client covers all 6 Numerology sub-tabs without double-charging)
    const fp = rawLabel.toLowerCase().replace(/\s+/g, ' ');
    if (unlockedNumSessions[fp] || numQuota.fingerprints.includes(fp)) {
      setActiveNumSessionKey(fp);
      setUnlockedNumSessions((prev) => ({ ...prev, [fp]: true }));
      return true;
    }
    setConsumingNumQuota(true);
    try {
      await API.consumeFeatureQuota({
        category: 'module',
        featureKey: 'numerology',
        fingerprint: fp,
        summary: `NUMEROLOGY — ${rawLabel}`,
      });
      setActiveNumSessionKey(fp);
      setUnlockedNumSessions((prev) => ({ ...prev, [fp]: true }));
      window.dispatchEvent(new Event('astrojit-subscription-updated'));
      return true;
    } catch (err) {
      const fallbackMsg = numQuota.isPerMonth
        ? (isTa ? 'எண் கணித மாதாந்திர வரம்பு முடிந்துவிட்டது.' : 'Monthly Numerology & Baby Naming limit reached on your plan. Please upgrade.')
        : (isTa ? 'எண் கணித தொகுப்பு வரம்பு முடிந்துவிட்டது.' : 'Pack Numerology & Baby Naming limit reached on your plan. Please upgrade.');
      setNumQuotaErr(err?.message || fallbackMsg);
      return false;
    } finally {
      setConsumingNumQuota(false);
    }
  };
  useEffect(() => {
    if (initialTab) setSubTab(initialTab);
  }, [initialTab]);
  const isSubTabAllowed = (tabId) => {
    if (!hasSubFeatureAccess) return true;
    if (hasSubFeatureAccess(`numerology.${tabId}`)) return true;
    if (tabId === 'child') {
      return Boolean(
        hasSubFeatureAccess('baby-naming') ||
        hasSubFeatureAccess('baby-naming.birth') ||
        hasSubFeatureAccess('baby-naming.manual')
      );
    }
    return false;
  };
  const activeSubAllowed = isSubTabAllowed(subTab);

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
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const res = await API.searchClients(raw, controller.signal);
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
      controller.abort();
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

  const handleSelectReferredClient = async (client) => {
    if (!client) return;
    setShowClientDropdown(false);

    // If Numerology has a quota cap, verify/unlock quota for this specific client BEFORE populating their details
    const cDobRaw = client.dob ? String(client.dob).slice(0, 10) : '';
    const clientRefLabel = [client.name || client.clientCode || client.mobile || '', cDobRaw].filter(Boolean).join(' • ');
    if (user && !numQuota.unlimited && clientRefLabel) {
      const ok = await handleUnlockNumerologySession(clientRefLabel);
      if (!ok) {
        alert(
          numQuota.isPerMonth
            ? (isTa ? 'எண் கணித மாதாந்திர வரம்பு முடிந்துவிட்டது. தொடர சந்தா திட்டத்தை மேம்படுத்தவும்.' : 'Monthly Numerology & Baby Naming limit reached on your plan. Please upgrade.')
            : (isTa ? 'எண் கணித தொகுப்பு வரம்பு முடிந்துவிட்டது. தொடர சந்தா திட்டத்தை மேம்படுத்தவும்.' : 'Pack Numerology & Baby Naming limit reached on your plan. Please upgrade.')
        );
        return;
      }
      setNumSessionRef(clientRefLabel);
    }

    setSelectedClient(client);
    setClientSearch(`${client.name || ''}${client.mobile ? ` (${client.mobile})` : ''}`);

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
      setSelectedGender(isFemale ? 'female' : 'male');
    }
    const cTime = client.dobTime || client.dobTime12 || client.birthTime || client.tob || '';
    const hhmm = normalizeBirthTime24(cTime);
    if (hhmm) {
      setChildDobTime(hhmm);
      setAstroTime(hhmm);
    }
    const rawCity = client.city || client.dobPlace || client.birthPlace || client.placeName || '';
    if (rawCity) {
      const cCity = String(rawCity).trim();
      const cState = client.state || 'Tamil Nadu';
      const cCountry = client.country || 'India';
      const savedLat = Number(client.lat ?? client.latitude);
      const savedLon = Number(client.lon ?? client.longitude);
      const coords = lookupCoordinates(cCity, cState, cCountry)
        || (cCity.includes('(') ? lookupCoordinates(cCity.split('(')[0].trim(), cState, cCountry) : null);
      const lt = Number.isFinite(savedLat) && savedLat !== 0 ? savedLat : (coords?.latDec ?? coords?.lat ?? '');
      const ln = Number.isFinite(savedLon) && savedLon !== 0 ? savedLon : (coords?.lonDec ?? coords?.lon ?? '');
      const tz = parseUtcOffsetNum(client.utcOffset, coords?.tz ?? 5.5);
      if (lt !== '' && ln !== '') {
        rememberGeoCity({ name: cCity, state: cState, country: cCountry, latDec: lt, lonDec: ln, lat: lt, lon: ln, tz });
        setChildLat(lt);
        setChildLon(ln);
        setChildUtcOffset(tz);
        setAstroLat(lt);
        setAstroLon(ln);
        setAstroUtcOffset(tz);
      }
      setChildCountry(cCountry);
      setChildState(cState);
      setChildCity(cCity);
      setAstroCountry(cCountry);
      setAstroState(cState);
      setAstroCity(cCity);
    }
  };

  // Optional Birth Time & Place State (automatically activates Horoscope-based calculation when entered)
  const [astroTime, setAstroTime] = useState('');
  const [astroCountry, setAstroCountry] = useState('India');
  const [astroState, setAstroState] = useState('Tamil Nadu');
  const [astroCity, setAstroCity] = useState('');
  const [astroLat, setAstroLat] = useState('');
  const [astroLon, setAstroLon] = useState('');
  const [astroUtcOffset, setAstroUtcOffset] = useState(5.5);

  const handleAstroLocationChange = ({ country: c, state: s, city: ci }) => {
    if (!ci) {
      setAstroLat('');
      setAstroLon('');
      return;
    }
    const coords = lookupCoordinates(ci, s, c);
    if (coords) {
      setAstroLat(coords.latDec ?? coords.lat ?? '');
      setAstroLon(coords.lonDec ?? coords.lon ?? '');
      setAstroUtcOffset(coords.tz ?? 5.5);
    }
  };

  const renderOptionalBirthHoroscopeFields = () => (
    <div className="print:hidden pt-2.5 border-t border-stone-200/70 dark:border-stone-800/70 space-y-2 text-xs">
      <div className="flex items-center justify-between gap-2">
        <span className="text-[11px] font-semibold text-stone-500 dark:text-stone-400">
          {isTa
            ? 'பிறந்த நேரம் & ஊர் (விருப்பம் — உள்ளிட்டால் ஜாதக அடிப்படையில் கணக்கிடப்படும்)'
            : 'Birth Time & Place (Optional — calculates with horoscope when entered)'}
        </span>
        {(astroTime || astroCity) && (
          <button
            type="button"
            onClick={() => {
              setAstroTime('');
              setAstroCity('');
              setAstroLat('');
              setAstroLon('');
            }}
            className="text-[11px] font-semibold text-stone-500 hover:text-[#7A1A22] dark:hover:text-amber-300 cursor-pointer"
          >
            {isTa ? 'நீக்கு' : 'Clear'}
          </button>
        )}
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-start">
        <div className="sm:col-span-3">
          <label className="block text-xs font-bold text-stone-600 dark:text-stone-400 mb-1">
            {isTa ? 'பிறந்த நேரம் (விருப்பம்)' : 'Birth Time (Optional)'}
          </label>
          <input
            type="time"
            value={astroTime}
            onChange={(e) => setAstroTime(e.target.value)}
            className="w-full px-3 py-2 rounded-xl border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 text-sm font-semibold"
          />
        </div>
        <div className="sm:col-span-9">
          <LocationHierarchyInput
            country={astroCountry}
            setCountry={setAstroCountry}
            state={astroState}
            setState={setAstroState}
            city={astroCity}
            setCity={setAstroCity}
            onLocationChange={handleAstroLocationChange}
            required={false}
            theme="amber"
            labelCountry={isTa ? 'நாடு' : 'Country'}
            labelState={isTa ? 'மாநிலம்' : 'State / Province'}
            labelCity={isTa ? 'பிறந்த ஊர்' : 'Birth City'}
          />
        </div>
      </div>
    </div>
  );

  // Track active person's gender (drives Personal Name Suggestions & Kua Number)
  const [selectedGender, setSelectedGender] = useState(() => {
    const g = String(user?.gender || '').toLowerCase();
    return g === 'female' || g.includes('பெண்') ? 'female' : 'male';
  });

  // Interactive Personal Name Correction State
  const [corrDob, setCorrDob] = useState('');
  const [corrInitial, setCorrInitial] = useState('');
  const [corrOriginal, setCorrOriginal] = useState('');
  const [corrEdited, setCorrEdited] = useState('');
  const [corrStyleFilter, setCorrStyleFilter] = useState('all'); // 'all' | 'spelling' | 'tamil' | 'sanskrit' | 'stylish' | 'english'
  const [corrMatchStart, setCorrMatchStart] = useState(false);
  const [showAllCorrNames, setShowAllCorrNames] = useState(false);
  const [corrShortlist, setCorrShortlist] = useState([]);

  useEffect(() => {
    setShowAllCorrNames(false);
  }, [corrStyleFilter, selectedGender, corrMatchStart, corrDob, corrOriginal]);

  const handleToggleCorrShortlist = (item) => {
    const nm = String(typeof item === 'string' ? item : item?.name || '').trim();
    if (!nm) return;
    setCorrShortlist((prev) => {
      const exists = prev.some((x) => (typeof x === 'string' ? x : x.name).toLowerCase() === nm.toLowerCase());
      if (exists) return prev.filter((x) => (typeof x === 'string' ? x : x.name).toLowerCase() !== nm.toLowerCase());
      return [...prev, typeof item === 'object' ? { ...item, name: nm } : { name: nm }];
    });
  };
  const isCorrShortlisted = (nm) =>
    corrShortlist.some((x) => (typeof x === 'string' ? x : x.name).toLowerCase() === String(nm || '').trim().toLowerCase());

  // Unified Vedic Baby Naming + Numerology State
  const [babyMode, setBabyMode] = useState('birth'); // 'birth' | 'manual'
  const [childDob, setChildDob] = useState('');
  const [childDobTime, setChildDobTime] = useState('');
  const [childCountry, setChildCountry] = useState('India');
  const [childState, setChildState] = useState('Tamil Nadu');
  const [childCity, setChildCity] = useState('');
  const [childLat, setChildLat] = useState('');
  const [childLon, setChildLon] = useState('');
  const [childUtcOffset, setChildUtcOffset] = useState(5.5);
  const [childManualNakIdx, setChildManualNakIdx] = useState(-1);
  const [childManualPada, setChildManualPada] = useState(1);
  const [childName, setChildName] = useState('');
  const [childInitial, setChildInitial] = useState('');
  const [childGender, setChildGender] = useState('all');
  const [babyShortlist, setBabyShortlist] = useState([]);

  const handleToggleBabyShortlist = (item) => {
    const nm = String(typeof item === 'string' ? item : item?.name || '').trim();
    if (!nm) return;
    setBabyShortlist((prev) => {
      const exists = prev.some((x) => (typeof x === 'string' ? x : x.name).toLowerCase() === nm.toLowerCase());
      if (exists) return prev.filter((x) => (typeof x === 'string' ? x : x.name).toLowerCase() !== nm.toLowerCase());
      return [...prev, typeof item === 'object' ? { ...item, name: nm } : { name: nm }];
    });
  };

  // Shared DOB sync: entering a DOB on one personal tab automatically populates any other empty personal tabs
  const syncDobToTabs = (sourceTab, nextDob) => {
    if (sourceTab === 'correction') setCorrDob(nextDob);
    if (sourceTab === 'vehicle') setOwnerDob(nextDob);
    if (sourceTab === 'business') setBizDob(nextDob);
    if (sourceTab === 'mobile_house') setMhDob(nextDob);
    if (sourceTab === 'partnerA') setPartnerADob(nextDob);
    if (!nextDob) return;
    if (sourceTab !== 'correction' && !corrDob) setCorrDob(nextDob);
    if (sourceTab !== 'vehicle' && !ownerDob) setOwnerDob(nextDob);
    if (sourceTab !== 'business' && !bizDob) setBizDob(nextDob);
    if (sourceTab !== 'mobile_house' && !mhDob) setMhDob(nextDob);
    if (sourceTab !== 'partnerA' && !partnerADob) setPartnerADob(nextDob);
  };

  const handleLoadMyBirthDetails = () => {
    if (!user) return;
    const uDob = user.dob ? String(user.dob).slice(0, 10) : '';
    const uName = user.name || '';
    const isFemale = String(user.gender || '').toLowerCase() === 'female' || String(user.gender || '').includes('பெண்');
    setSelectedGender(isFemale ? 'female' : 'male');
    if (uDob) {
      setCorrDob(uDob);
      setOwnerDob(uDob);
      setBizDob(uDob);
      setMhDob(uDob);
      setPartnerADob(uDob);
    }
    if (uName) {
      setCorrOriginal(uName);
      setCorrEdited(uName);
      setPartnerAName(uName);
    }
    if (user.mobile) {
      setMobileInput(String(user.mobile));
    }
    const uTime = user.dobTime || user.dobTime12 || user.birthTime || user.tob || '';
    const uHhmm = normalizeBirthTime24(uTime);
    if (uHhmm) {
      setAstroTime(uHhmm);
    }
    const rawUserCity = user.city || user.dobPlace || user.birthPlace || user.placeName || '';
    if (rawUserCity) {
      const uCity = String(rawUserCity).trim();
      const uState = user.state || 'Tamil Nadu';
      const uCountry = user.country || 'India';
      const savedLat = Number(user.lat ?? user.latitude);
      const savedLon = Number(user.lon ?? user.longitude);
      const coords = lookupCoordinates(uCity, uState, uCountry)
        || (uCity.includes('(') ? lookupCoordinates(uCity.split('(')[0].trim(), uState, uCountry) : null);
      const lt = Number.isFinite(savedLat) && savedLat !== 0 ? savedLat : (coords?.latDec ?? coords?.lat ?? '');
      const ln = Number.isFinite(savedLon) && savedLon !== 0 ? savedLon : (coords?.lonDec ?? coords?.lon ?? '');
      const tz = parseUtcOffsetNum(user.utcOffset, coords?.tz ?? 5.5);
      if (lt !== '' && ln !== '') {
        rememberGeoCity({ name: uCity, state: uState, country: uCountry, latDec: lt, lonDec: ln, lat: lt, lon: ln, tz });
        setAstroLat(lt);
        setAstroLon(ln);
        setAstroUtcOffset(tz);
      }
      setAstroCountry(uCountry);
      setAstroState(uState);
      setAstroCity(uCity);
    }
  };

  const handleBabyLocationChange = ({ country: c, state: s, city: ci }) => {
    if (!ci) {
      setChildLat('');
      setChildLon('');
      return;
    }
    const coords = lookupCoordinates(ci, s, c);
    if (coords) {
      setChildLat(coords.latDec ?? coords.lat ?? '');
      setChildLon(coords.lonDec ?? coords.lon ?? '');
      setChildUtcOffset(coords.tz ?? 5.5);
    }
  };

  const [babyMod, setBabyMod] = useState(null);

  useEffect(() => {
    if (subTab !== 'child' || babyMod) return;
    let active = true;
    loadBabyNamingData()
      .then((m) => { if (active && m) setBabyMod(m); })
      .catch(() => {});
    return () => { active = false; };
  }, [subTab, babyMod]);

  const childBirthProfile = useMemo(() => {
    if (babyMode !== 'birth' || !childDob || !childDobTime || !childCity.trim() || !babyMod?.computeBabyBirthProfile) return null;
    return babyMod.computeBabyBirthProfile({
      dob: childDob,
      dobTime: childDobTime,
      lat: Number(childLat) || 13.0827,
      lon: Number(childLon) || 80.2707,
      utcOffset: Number.isFinite(Number(childUtcOffset)) ? Number(childUtcOffset) : 5.5,
      placeName: childCity.trim(),
    });
  }, [babyMode, childDob, childDobTime, childLat, childLon, childUtcOffset, childCity, babyMod]);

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

  // Active DOB for Astro-Numerology Horoscope Sync across Tabs 1, 3, 4, 5
  const activePersonalDob =
    subTab === 'correction'
      ? corrDob
      : subTab === 'vehicle'
        ? ownerDob
        : subTab === 'business'
          ? bizDob
          : subTab === 'mobile_house'
            ? mhDob
            : '';

  const globalAstroProfile = useMemo(() => {
    if (!activePersonalDob || !astroTime) return null;
    return computeAstroNumerologyProfile({
      dob: activePersonalDob,
      dobTime: astroTime,
      lat: Number(astroLat) || 13.0827,
      lon: Number(astroLon) || 80.2707,
      utcOffset: Number.isFinite(Number(astroUtcOffset)) ? Number(astroUtcOffset) : 5.5,
      placeName: astroCity || 'Chennai',
    });
  }, [activePersonalDob, astroTime, astroLat, astroLon, astroUtcOffset, astroCity]);

  // Tab 2 (Baby Naming) computes Horoscope Numerology once mandatory Baby DOB, Time & City are entered
  const babyAstroProfile = useMemo(() => {
    if (babyMode === 'birth') {
      if (!childDob || !childDobTime || !childCity.trim()) return null;
      return computeAstroNumerologyProfile({
        dob: childDob,
        dobTime: childDobTime,
        lat: Number(childLat) || 13.0827,
        lon: Number(childLon) || 80.2707,
        utcOffset: Number.isFinite(Number(childUtcOffset)) ? Number(childUtcOffset) : 5.5,
        placeName: childCity.trim(),
      });
    }
    if (childDob && astroTime) {
      return computeAstroNumerologyProfile({
        dob: childDob,
        dobTime: astroTime,
        lat: Number(astroLat) || 13.0827,
        lon: Number(astroLon) || 80.2707,
        utcOffset: Number.isFinite(Number(astroUtcOffset)) ? Number(astroUtcOffset) : 5.5,
        placeName: astroCity || 'Chennai',
      });
    }
    return null;
  }, [babyMode, childDob, childDobTime, childLat, childLon, childUtcOffset, childCity, astroTime, astroLat, astroLon, astroUtcOffset, astroCity]);

  const activeAstroProfile = subTab === 'child' ? babyAstroProfile : globalAstroProfile;

  const corrOrigAnalysis = useMemo(() => analyzeChaldeanText(corrOriginal, corrDob, numSystem), [corrOriginal, corrDob, numSystem]);
  const corrEditText = corrEdited || corrOriginal;
  const corrEditAnalysis = useMemo(() => analyzeChaldeanText(corrEditText, corrDob, numSystem), [corrEditText, corrDob, numSystem]);
  const corrFullEditName = useMemo(() => {
    const ini = corrInitial.trim();
    const nm = corrEditText.trim();
    return ini && nm ? `${ini} ${nm}` : '';
  }, [corrInitial, corrEditText]);
  const corrFullEditAnalysis = useMemo(
    () => (corrFullEditName ? analyzeChaldeanText(corrFullEditName, corrDob, numSystem) : null),
    [corrFullEditName, corrDob, numSystem]
  );
  const corrTargets = useMemo(
    () => getRecommendedCompoundTargets(corrDob, corrEditAnalysis.compound, globalAstroProfile),
    [corrDob, corrEditAnalysis.compound, globalAstroProfile]
  );
  const multiStyleRecs = useMemo(
    () =>
      getMultiStyleNameRecommendations({
        baseName: corrOriginal || corrEdited,
        dob: corrDob,
        system: numSystem,
        style: corrStyleFilter,
        gender: selectedGender,
        matchStartLetter: corrMatchStart,
        initial: corrInitial,
        astroProfile: globalAstroProfile,
      }),
    [corrOriginal, corrEdited, corrDob, numSystem, corrStyleFilter, selectedGender, corrMatchStart, corrInitial, globalAstroProfile]
  );
  const corrShortlistRows = useMemo(() => {
    const ini = corrInitial.trim();
    return corrShortlist.map((entry) => {
      const nm = typeof entry === 'string' ? entry : entry.name;
      const meta = typeof entry === 'object' ? entry : {};
      const callingRes = analyzeChaldeanText(nm, corrDob, numSystem);
      const withInitRes = ini ? analyzeChaldeanText(`${ini} ${nm}`, corrDob, numSystem) : null;
      return {
        name: nm,
        style: meta.style || 'spelling',
        meaningEn: meta.meaningEn || callingRes.compoundMeta?.en || '',
        meaningTa: meta.meaningTa || callingRes.compoundMeta?.taDesc || '',
        callingRes,
        withInitRes,
        fullDisplay: ini ? `${ini} ${nm}` : nm,
      };
    });
  }, [corrShortlist, corrInitial, corrDob, numSystem]);
  const activeQuickAdjusters = numSystem === 'pythagorean' ? PYTHAGOREAN_QUICK_ADJUSTERS : CHALDEAN_QUICK_ADJUSTERS;

  const activeBabyNakIdx = babyMode === 'birth' && childBirthProfile ? childBirthProfile.nakIdx : Math.max(0, childManualNakIdx);
  const activeBabyPada = babyMode === 'birth' && childBirthProfile ? childBirthProfile.pada : childManualPada;
  const activeBabyHasVedic = (babyMode === 'birth' && Boolean(childBirthProfile)) || (babyMode === 'manual' && childManualNakIdx >= 0);
  const fallbackNakObj = { en: '', ta: '', padas: [{ en: '', ta: '' }] };
  const selectedBabyNakObj = babyMod?.VEDIC_BABY_NAMING_27?.[activeBabyNakIdx] || babyMod?.VEDIC_BABY_NAMING_27?.[0] || fallbackNakObj;
  const selectedBabyPadaObj = selectedBabyNakObj.padas?.[activeBabyPada - 1] || selectedBabyNakObj.padas?.[0] || { en: '', ta: '' };
  const childAnalysis = useMemo(() => analyzeChaldeanText(childName, childDob, numSystem), [childName, childDob, numSystem]);

  const vehicleAnalysis = useMemo(
    () => analyzeVehiclePlateFull(vehiclePlate, ownerDob, vehicleColor, numSystem, globalAstroProfile),
    [vehiclePlate, ownerDob, vehicleColor, numSystem, globalAstroProfile]
  );
  const mobileAnalysis = useMemo(() => analyzeMobileNumber(mobileInput, mhDob), [mobileInput, mhDob]);
  const houseAnalysis = useMemo(() => analyzeHouseNumber(houseInput, mhDob, houseFacing, numSystem), [houseInput, mhDob, houseFacing, numSystem]);
  const partnerAnalysis = useMemo(
    () => analyzePartnerNumerology(partnerAName, partnerADob, partnerBName, partnerBDob, numSystem),
    [partnerAName, partnerADob, partnerBName, partnerBDob, numSystem]
  );

  const handleSaveCurrentCheck = () => {
    let entry = null;
    const astroSnap = { astroTime, astroCountry, astroState, astroCity, astroLat, astroLon, astroUtcOffset };
    if (subTab === 'correction' && (corrEditText.trim() || corrDob)) {
      entry = {
        id: Date.now(),
        tab: 'correction',
        typeLabel: isTa ? 'பெயர் திருத்தம்' : 'Name Check',
        title: corrFullEditName || corrEditText.trim() || 'DOB Check',
        dob: corrDob,
        summary: corrEditText.trim() ? `${corrEditAnalysis.compound} → ${corrEditAnalysis.single} (${corrEditAnalysis.compat.score}%)` : 'DOB Profile',
        payload: { corrDob, selectedGender, corrInitial, corrOriginal, corrEdited, corrShortlist, ...astroSnap }
      };
    } else if (subTab === 'child' && (activeBabyHasVedic || childDob || childName.trim())) {
      entry = {
        id: Date.now(),
        tab: 'child',
        typeLabel: isTa ? 'குழந்தை பெயர்' : 'Baby Naming',
        title: (childInitial.trim() && childName.trim() ? `${childInitial.trim()} ${childName.trim()}` : childName.trim()) || (activeBabyHasVedic ? `${isTa ? selectedBabyNakObj.ta : selectedBabyNakObj.en} P${activeBabyPada}` : 'Baby Naming'),
        dob: childDob,
        summary: [
          activeBabyHasVedic ? `${isTa ? selectedBabyNakObj.ta : selectedBabyNakObj.en} P${activeBabyPada} (${selectedBabyPadaObj.en})` : '',
          childName.trim() ? `${childAnalysis.compound}→${childAnalysis.single} (${childAnalysis.compat.score}%)` : '',
        ].filter(Boolean).join(' • '),
        payload: {
          babyMode,
          childDob,
          childDobTime,
          childCountry,
          childState,
          childCity,
          childLat,
          childLon,
          childUtcOffset,
          childManualNakIdx,
          childManualPada,
          childName,
          childInitial,
          childGender,
          babyShortlist,
        },
      };
    } else if (subTab === 'vehicle' && (vehiclePlate.trim() || ownerDob)) {
      entry = {
        id: Date.now(),
        tab: 'vehicle',
        typeLabel: isTa ? 'வாகன எண்' : 'Vehicle',
        title: vehiclePlate.trim() || 'Vehicle Check',
        dob: ownerDob,
        summary: vehiclePlate.trim() ? `Digits: ${vehicleAnalysis.digitsSum} → ${vehicleAnalysis.digitsSingle} (${vehicleAnalysis.digitsCompat.score}%)` : 'Owner DOB',
        payload: { ownerDob, vehiclePlate, vehicleColor, ...astroSnap }
      };
    } else if (subTab === 'business' && (fullBizTitle || bizDob)) {
      entry = {
        id: Date.now(),
        tab: 'business',
        typeLabel: isTa ? 'வணிகப் பெயர்' : 'Business',
        title: fullBizTitle || 'Business Check',
        dob: bizDob,
        summary: fullBizTitle ? `${bizFullAnalysis.compound} → ${bizFullAnalysis.single} (${bizFullAnalysis.compat.score}%)` : 'Founder DOB',
        payload: { bizDob, partnerDob, bizCategory, bizName, bizSuffix, ...astroSnap }
      };
    } else if (subTab === 'mobile_house' && (mobileInput.trim() || houseInput.trim())) {
      entry = {
        id: Date.now(),
        tab: 'mobile_house',
        typeLabel: isTa ? 'மொபைல் & வீடு' : 'Mobile & House',
        title: [mobileInput.trim(), houseInput.trim()].filter(Boolean).join(' / '),
        dob: mhDob,
        summary: `${mobileAnalysis.valid ? `Mob: ${mobileAnalysis.total}→${mobileAnalysis.single}` : ''} ${houseAnalysis.valid ? `House: ${houseAnalysis.compound}→${houseAnalysis.single}` : ''}`.trim(),
        payload: { mhDob, mobileInput, houseInput, houseFacing, ...astroSnap }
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
    const restoreAstro = () => {
      setAstroTime(p.astroTime || '');
      setAstroCountry(p.astroCountry || 'India');
      setAstroState(p.astroState || 'Tamil Nadu');
      setAstroCity(p.astroCity || '');
      setAstroLat(p.astroLat || '');
      setAstroLon(p.astroLon || '');
      setAstroUtcOffset(p.astroUtcOffset ?? 5.5);
    };
    setSubTab(item.tab);
    if (item.tab === 'correction') {
      setCorrDob(p.corrDob || '');
      if (p.selectedGender === 'male' || p.selectedGender === 'female') {
        setSelectedGender(p.selectedGender);
      }
      setCorrInitial(p.corrInitial || '');
      setCorrOriginal(p.corrOriginal || '');
      setCorrEdited(p.corrEdited || '');
      setCorrShortlist(Array.isArray(p.corrShortlist) ? p.corrShortlist : []);
      restoreAstro();
    } else if (item.tab === 'child') {
      setBabyMode(p.babyMode || 'birth');
      setChildDob(p.childDob || '');
      setChildDobTime(p.childDobTime || '');
      setChildCountry(p.childCountry || 'India');
      setChildState(p.childState || 'Tamil Nadu');
      setChildCity(p.childCity || '');
      setChildLat(p.childLat || '');
      setChildLon(p.childLon || '');
      setChildUtcOffset(p.childUtcOffset ?? 5.5);
      setChildManualNakIdx(typeof p.childManualNakIdx === 'number' ? p.childManualNakIdx : -1);
      setChildManualPada(p.childManualPada || 1);
      setChildName(p.childName || '');
      setChildInitial(p.childInitial || '');
      setChildGender(p.childGender || 'all');
      setBabyShortlist(Array.isArray(p.babyShortlist) ? p.babyShortlist : []);
    } else if (item.tab === 'vehicle') {
      setOwnerDob(p.ownerDob || '');
      setVehiclePlate(p.vehiclePlate || '');
      setVehicleColor(p.vehicleColor || 'white');
      restoreAstro();
    } else if (item.tab === 'business') {
      setBizDob(p.bizDob || '');
      setPartnerDob(p.partnerDob || '');
      setBizCategory(p.bizCategory || 'tech');
      setBizName(p.bizName || '');
      setBizSuffix(p.bizSuffix || '');
      restoreAstro();
    } else if (item.tab === 'mobile_house') {
      setMhDob(p.mhDob || '');
      setMobileInput(p.mobileInput || '');
      setHouseInput(p.houseInput || '');
      setHouseFacing(p.houseFacing || 'east');
      restoreAstro();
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
  const bizOptimizations = useMemo(
    () => generateSpellingOptimizations(bizName, bizDob, 'business', numSystem, globalAstroProfile),
    [bizName, bizDob, numSystem, globalAstroProfile]
  );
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
      const rasiIdx = babyMode === 'birth' && childBirthProfile
        ? childBirthProfile.rasiIdx
        : (babyMod?.getRasiIdxForNakshatraPada ? babyMod.getRasiIdxForNakshatraPada(activeBabyNakIdx, activeBabyPada) : 0);
      const rasiName = (isTa ? RASHIS[rasiIdx]?.ta : RASHIS[rasiIdx]?.en) || '—';
      const lagnaName = childBirthProfile ? ((isTa ? RASHIS[childBirthProfile.lagnaIdx]?.ta : RASHIS[childBirthProfile.lagnaIdx]?.en) || '—') : '—';
      const nakDisplay = activeBabyHasVedic
        ? (isTa ? `${selectedBabyNakObj.ta} – ${activeBabyPada}-ம் பாதம்` : `${selectedBabyNakObj.en} – Pada ${activeBabyPada}`)
        : '—';
      const sylDisplay = activeBabyHasVedic
        ? (isTa ? `${selectedBabyPadaObj.ta} (${selectedBabyPadaObj.en})` : `${selectedBabyPadaObj.en} (${selectedBabyPadaObj.ta})`)
        : '—';
      const genderLabel = childGender === 'boy'
        ? (isTa ? 'ஆண் குழந்தை' : 'Baby Boy')
        : childGender === 'girl'
          ? (isTa ? 'பெண் குழந்தை' : 'Baby Girl')
          : (isTa ? 'குழந்தை' : 'Baby');

      return {
        titleEn: 'BABY NAMING (NAMAKARANAM) & NUMEROLOGY REPORT',
        titleTa: 'குழந்தை பெயர் சூட்டல் (நாமகரணம்) & எண் கணித அறிக்கை',
        customDetails: {
          subjectName: childName.trim() || selectedClient?.name || `${genderLabel} — ${activeBabyHasVedic ? (isTa ? selectedBabyNakObj.ta : selectedBabyNakObj.en) : (isTa ? 'பெயர் ஆய்வு' : 'Namakaranam')}`,
          clientCode: selectedClient?.clientCode,
          leftRows: [
            { label: isTa ? 'நட்சத்திரம் & பாதம்' : 'Nakshatra & Pada', value: nakDisplay, highlight: true },
            { label: isTa ? 'ஜென்ம ராசி' : 'Janma Rasi', value: activeBabyHasVedic ? rasiName : '—' },
            { label: isTa ? 'பெயர் முதல் எழுத்து' : 'Starting Syllable', value: sylDisplay },
          ],
          rightRows: [
            {
              label: isTa ? 'பிறந்த தேதி & நேரம்' : 'Birth Date & Time',
              value: childDob ? `${fmtDob(childDob)}${childDobTime ? ` • ${childDobTime}` : ''}` : sysLabel,
            },
            {
              label: childBirthProfile ? (isTa ? 'லக்னம்' : 'Lagna') : (isTa ? 'எண் முறை' : 'System'),
              value: childBirthProfile ? lagnaName : sysLabel,
            },
            {
              label: isTa ? 'பிறப்பு / விதி எண்' : 'Psychic / Destiny',
              value: childDob ? `${bl.birth} • ${bl.life}` : '—',
            },
          ],
        },
      };
    }

    const astroMode = Boolean(activeAstroProfile?.valid);
    const astroLagnaDisplay = astroMode
      ? (isTa ? `${activeAstroProfile.lagnaTa} · ${activeAstroProfile.moonRasiTa}` : `${activeAstroProfile.lagnaEn} · ${activeAstroProfile.moonRasiEn}`)
      : '';
    const astroPowerDisplay = astroMode
      ? ((activeAstroProfile.doubleMatchNums.length > 0 ? activeAstroProfile.doubleMatchNums : activeAstroProfile.astroPowerNums).join(', ') || '—')
      : '';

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
            { label: astroMode ? (isTa ? 'லக்னம் & ராசி' : 'Lagna & Rasi') : (isTa ? 'எண் முறை' : 'System'), value: astroMode ? astroLagnaDisplay : sysLabel },
          ],
          rightRows: [
            { label: isTa ? 'பிறந்த தேதி' : 'Owner DOB', value: astroMode ? `${fmtDob(ownerDob)} · ${activeAstroProfile.dobTime}` : fmtDob(ownerDob) },
            { label: isTa ? 'பிறப்பு எண்' : 'Birth / Psychic', value: bl.birth },
            { label: astroMode ? (isTa ? 'யோக எண்கள்' : 'Favorable Numbers') : (isTa ? 'விதி எண்' : 'Life Path'), value: astroMode ? astroPowerDisplay : bl.life },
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
            { label: astroMode ? (isTa ? 'லக்னம் & ராசி' : 'Lagna & Rasi') : (isTa ? 'எண் முறை' : 'System'), value: astroMode ? astroLagnaDisplay : sysLabel },
          ],
          rightRows: [
            { label: isTa ? 'உரிமையாளர் DOB' : 'Founder DOB', value: astroMode ? `${fmtDob(bizDob)} · ${activeAstroProfile.dobTime}` : fmtDob(bizDob) },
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
            { label: isTa ? 'பிறந்த தேதி' : 'Owner DOB', value: astroMode ? `${fmtDob(mhDob)} · ${activeAstroProfile.dobTime}` : fmtDob(mhDob) },
            { label: astroMode ? (isTa ? 'லக்னம் & ராசி' : 'Lagna & Rasi') : (isTa ? 'எண் முறை' : 'System'), value: astroMode ? astroLagnaDisplay : sysLabel },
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

    // Default: 'correction' (Personal Name Correction)
    const bl = fmtBirthLife(corrDob);
    const modeLabel = astroMode
      ? (isTa ? 'ஜோதிட எண் கணிதப் பெயர் திருத்தம்' : 'Horoscope & Name Correction')
      : (isTa ? 'தனிநபர் பெயர் திருத்தம்' : 'Personal Name Correction');
    const origLabel = corrInitial.trim() && corrOriginal.trim() ? `${corrInitial.trim()} ${corrOriginal.trim()}` : corrOriginal.trim();
    const editLabel = corrInitial.trim() && corrEdited.trim() ? `${corrInitial.trim()} ${corrEdited.trim()}` : corrEdited.trim();
    const nameDisplay = origLabel
      ? (editLabel && editLabel !== origLabel ? `${origLabel} → ${editLabel}` : origLabel)
      : (editLabel || '—');

    return {
      titleEn: numSystem === 'pythagorean' ? 'VEDIC & PYTHAGOREAN NUMEROLOGY REPORT' : 'VEDIC & CHALDEAN NUMEROLOGY REPORT',
      titleTa: numSystem === 'pythagorean' ? 'வேத & பைதாகரஸ் எண் கணித அறிக்கை' : 'வேத & சால்டியன் எண் கணித அறிக்கை',
      customDetails: {
        subjectName: corrFullEditName || corrEditText.trim() || corrOriginal.trim() || selectedClient?.name || (isTa ? 'எண் கணித அறிக்கை' : 'Numerology Report'),
        clientCode: selectedClient?.clientCode,
        leftRows: [
          { label: isTa ? 'பகுப்பாய்வு வகை' : 'Analysis Type', value: modeLabel, highlight: true },
          { label: astroMode ? (isTa ? 'லக்னம் & ராசி' : 'Lagna & Rasi') : (isTa ? 'எண் முறை' : 'System'), value: astroMode ? astroLagnaDisplay : sysLabel },
          { label: isTa ? 'பெயர்' : 'Tested Name', value: nameDisplay },
        ],
        rightRows: astroMode
          ? [
              { label: isTa ? 'பிறந்த தேதி & நேரம்' : 'Date & Time of Birth', value: `${fmtDob(corrDob)} · ${activeAstroProfile.dobTime}` },
              { label: isTa ? 'பிறப்பு / விதி எண்' : 'Psychic / Destiny', value: `${bl.birth} • ${bl.life}` },
              { label: isTa ? 'யோக எண்கள்' : 'Favorable Numbers', value: astroPowerDisplay },
            ]
          : [
              { label: isTa ? 'பிறந்த தேதி' : 'Date of Birth', value: fmtDob(corrDob) },
              { label: isTa ? 'பிறப்பு எண்' : 'Birth / Psychic', value: bl.birth },
              { label: isTa ? 'விதி எண்' : 'Life Path / Destiny', value: bl.life },
            ],
      },
    };
  }, [
    subTab, numSystem, isTa, selectedClient, activeAstroProfile,
    corrDob, corrInitial, corrOriginal, corrEdited, corrEditText, corrFullEditName,
    babyMode, childDob, childDobTime, childName, childInitial, childGender, childBirthProfile,
    activeBabyNakIdx, activeBabyPada, activeBabyHasVedic, selectedBabyNakObj, selectedBabyPadaObj,
    ownerDob, vehiclePlate, vehicleAnalysis,
    bizDob, partnerDob, fullBizTitle, activeCategory,
    mhDob, mobileInput, houseInput, houseAnalysis,
    partnerAName, partnerADob, partnerBName, partnerBDob, partnerAnalysis,
  ]);

  const handleShareWhatsApp = () => {
    const sysName = numSystem === 'pythagorean' ? (isTa ? 'பைதாகரஸ்' : 'Pythagorean') : (isTa ? 'சால்டியன்' : 'Chaldean');
    const isAstro = Boolean(activeAstroProfile?.valid);
    const lines = [
      isTa
        ? `*ஆஸ்ட்ரோஜித் — ${sysName} எண் கணித அறிக்கை*`
        : `*Astrojit — ${sysName} Numerology Summary*`,
    ];
    if (isAstro) {
      const pwr = (activeAstroProfile.doubleMatchNums.length > 0 ? activeAstroProfile.doubleMatchNums : activeAstroProfile.astroPowerNums).join(', ') || '—';
      const avd = activeAstroProfile.chartAvoidNums.join(', ') || (isTa ? 'இல்லை' : 'None');
      lines.push(
        isTa
          ? `லக்னம்: *${activeAstroProfile.lagnaTa}* · ராசி: *${activeAstroProfile.moonRasiTa}*`
          : `Lagna: *${activeAstroProfile.lagnaEn}* · Moon Rasi: *${activeAstroProfile.moonRasiEn}*`
      );
      lines.push(
        isTa
          ? `யோக எண்கள்: *${pwr}* · தவிர்க்க: ${avd}`
          : `Favorable Numbers: *${pwr}* · Avoid: ${avd}`
      );
    }

    if (subTab === 'correction') {
      const dobInfo = computeDobNumbers(corrDob);
      if (corrDob) lines.push(`${isTa ? 'பிறந்த தேதி' : 'DOB'}: ${formatDobDDMMYYYY(corrDob, corrDob)}${dobInfo.valid ? ` (Psychic ${dobInfo.birthNum} / Destiny ${dobInfo.lifePathNum})` : ''}`);
      if (corrOriginal.trim()) lines.push(`${isTa ? 'அசல் பெயர்' : 'Original'}: ${corrOriginal.trim()} → ${corrOrigAnalysis.compound}/${corrOrigAnalysis.single} (${corrOrigAnalysis.compat.score}%)`);
      if (corrEditText.trim()) lines.push(`${isTa ? 'திருத்தப்பட்ட பெயர்' : 'Corrected'}: *${corrEditText.trim()}* → ${corrEditAnalysis.compound}/${corrEditAnalysis.single} (${isTa ? corrEditAnalysis.planet?.ta : corrEditAnalysis.planet?.en} • ${corrEditAnalysis.compat.score}%)`);
      if (corrFullEditAnalysis) lines.push(`${isTa ? 'முதலெழுத்துடன்' : 'With Initial'}: *${corrFullEditName}* → ${corrFullEditAnalysis.compound}/${corrFullEditAnalysis.single} (${corrFullEditAnalysis.compat.score}%)`);
      if (corrShortlist.length > 0) {
        lines.push(`${isTa ? 'தேர்ந்தெடுத்த பெயர்கள்' : 'Shortlisted Names'}: ${corrShortlist.map((s) => {
          const nm = typeof s === 'string' ? s : s.name;
          const r = analyzeChaldeanText(nm, corrDob, numSystem);
          return `${corrInitial.trim() ? `${corrInitial.trim()} ` : ''}${nm} (${r.compound}/${r.single}, ${r.compat.score}%)`;
        }).join(', ')}`);
      }
    } else if (subTab === 'child') {
      if (activeBabyHasVedic) {
        const rasiIdx = babyMode === 'birth' && childBirthProfile
          ? childBirthProfile.rasiIdx
          : (babyMod?.getRasiIdxForNakshatraPada ? babyMod.getRasiIdxForNakshatraPada(activeBabyNakIdx, activeBabyPada) : 0);
        lines.push(`${isTa ? 'நட்சத்திரம்' : 'Nakshatra'}: *${isTa ? selectedBabyNakObj.ta : selectedBabyNakObj.en}* (${isTa ? `${activeBabyPada}-ம் பாதம்` : `Pada ${activeBabyPada}`})`);
        lines.push(`${isTa ? 'ராசி' : 'Rasi'}: ${isTa ? RASHIS[rasiIdx]?.ta : RASHIS[rasiIdx]?.en}`);
        lines.push(`${isTa ? 'நாம எழுத்து' : 'Starting Syllable'}: *${selectedBabyPadaObj.en} (${selectedBabyPadaObj.ta})*`);
      }
      if (childDob) lines.push(`${isTa ? 'பிறந்த தேதி' : 'DOB'}: ${formatDobDDMMYYYY(childDob, childDob)}${childDobTime ? ` • ${childDobTime}` : ''}`);
      if (childName.trim()) {
        const disp = childInitial.trim() ? `${childInitial.trim()} ${childName.trim()}` : childName.trim();
        lines.push(`${isTa ? 'சரிபார்த்த பெயர்' : 'Tested Name'}: *${disp}* → ${childAnalysis.compound}/${childAnalysis.single} (${childAnalysis.compat.score}%)`);
      }
      if (babyShortlist.length > 0) {
        lines.push(`${isTa ? 'தேர்ந்தெடுத்த பெயர்கள்' : 'Shortlisted Names'}: ${babyShortlist.map((s) => {
          const nm = typeof s === 'string' ? s : s.name;
          const r = analyzeChaldeanText(nm, childDob, numSystem);
          return `${childInitial.trim() ? `${childInitial.trim()} ` : ''}${nm} (${r.compound}/${r.single}, ${r.compat.score}%)`;
        }).join(', ')}`);
      }
    } else if (subTab === 'vehicle') {
      if (ownerDob) lines.push(`${isTa ? 'பிறந்த தேதி' : 'Owner DOB'}: ${formatDobDDMMYYYY(ownerDob, ownerDob)}`);
      if (vehiclePlate.trim()) {
        lines.push(`${isTa ? 'வாகன எண்' : 'Vehicle No.'}: *${vehiclePlate.trim()}*`);
        lines.push(`${isTa ? 'கடைசி எண்கள்' : 'Last Digits'}: ${vehicleAnalysis.digitsSum}→${vehicleAnalysis.digitsSingle} (${vehicleAnalysis.digitsCompat.score}%)`);
        lines.push(`${isTa ? 'முழு பலகை' : 'Full Plate'}: ${vehicleAnalysis.fullAnalysis.compound}→${vehicleAnalysis.fullAnalysis.single} (${vehicleAnalysis.fullAnalysis.compat.score}%)`);
        lines.push(`${isTa ? 'நிறம்' : 'Colour'}: ${isTa ? vehicleAnalysis.colorObj.ta : vehicleAnalysis.colorObj.en} — ${isTa ? vehicleAnalysis.colorCompat.statusTa : vehicleAnalysis.colorCompat.statusEn}`);
      }
    } else if (subTab === 'business') {
      if (bizDob) lines.push(`${isTa ? 'உரிமையாளர் DOB' : 'Founder DOB'}: ${formatDobDDMMYYYY(bizDob, bizDob)}`);
      if (fullBizTitle) lines.push(`${isTa ? 'வணிகப் பெயர்' : 'Business Title'}: *${fullBizTitle}* → ${bizFullAnalysis.compound}/${bizFullAnalysis.single} (${bizFullAnalysis.compat.score}%)`);
    } else if (subTab === 'mobile_house') {
      if (mhDob) lines.push(`${isTa ? 'பிறந்த தேதி' : 'DOB'}: ${formatDobDDMMYYYY(mhDob, mhDob)}`);
      if (mobileAnalysis.valid) lines.push(`${isTa ? 'மொபைல்' : 'Mobile'}: *${mobileInput.trim()}* → ${mobileAnalysis.total}/${mobileAnalysis.single} (${mobileAnalysis.compat.score}%) • ${mobileAnalysis.auspiciousPairs.length} ${isTa ? 'சுப ஜோடிகள்' : 'Auspicious pairs'}`);
      if (houseAnalysis.valid) lines.push(`${isTa ? 'வீட்டு எண்' : 'House No.'}: *${houseInput.trim()}* → ${houseAnalysis.compound}/${houseAnalysis.single} (${houseAnalysis.compat.score}%)`);
    } else if (subTab === 'partner') {
      lines.push(`${partnerAName || 'Partner A'} ♥ ${partnerBName || 'Partner B'}`);
      lines.push(`${isTa ? 'மொத்தப் பொருத்தம்' : 'Overall Compatibility'}: *${partnerAnalysis.overallScore}%* (${isTa ? partnerAnalysis.overallTa : partnerAnalysis.overallEn})`);
    }

    lines.push('— Astrojit (https://astrojit.co.in)');
    window.open(`https://wa.me/?text=${encodeURIComponent(lines.join('\n'))}`, '_blank', 'noopener,noreferrer');
  };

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
            {isTa
              ? 'எண் கணிதம் — பெயர், குழந்தை, வாகனம், வணிகம், மொபைல் & பொருத்தம்'
              : 'Numerology — Name, Baby Naming, Vehicle, Business, Mobile & Partner'}
          </h1>
          <p className="text-xs text-stone-600 dark:text-stone-400 mt-0.5">
            {isTa
              ? 'பெயர் திருத்தம், குழந்தை பெயர் சூட்டல், வாகனம், வணிகம், மொபைல், வீடு மற்றும் கூட்டாளர் எண் கணிதம்.'
              : 'Personal name correction, baby naming, vehicle, business, mobile, house, and partner numerology.'}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
          {role === 'client' && (user?.dob || user?.name) && (
            <button
              type="button"
              onClick={handleLoadMyBirthDetails}
              className="inline-flex items-center gap-1.5 px-2.5 py-2 rounded-xl border border-emerald-400 dark:border-emerald-700 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-300 text-xs font-bold hover:bg-emerald-100 cursor-pointer"
            >
              <UserCheck className="w-3.5 h-3.5" />
              <span>{isTa ? 'எனது விவரம்' : 'My Birth Details'}</span>
            </button>
          )}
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
            onClick={handleShareWhatsApp}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-sm transition-colors cursor-pointer"
            title={isTa ? 'வாட்ஸ்அப்பில் பகிர்' : 'Share Summary on WhatsApp'}
          >
            <Share2 className="w-3.5 h-3.5" />
            <span>WhatsApp</span>
          </button>
          {!numQuota.unlimited && (
            <span
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-[11px] font-mono font-black border ${
                numQuota.exhausted
                  ? 'bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 border-rose-300 dark:border-rose-700'
                  : 'bg-amber-50 dark:bg-amber-950/40 text-[#7A1A22] dark:text-amber-300 border-amber-300 dark:border-amber-700'
              }`}
              title={
                numQuota.isPerMonth
                  ? (isTa ? 'எண் கணிதம் & குழந்தை பெயர் மாதாந்திர வரம்பு' : 'Monthly Numerology & Baby Naming Quota')
                  : (isTa ? 'எண் கணிதம் & குழந்தை பெயர் தொகுப்பு வரம்பு' : 'Pack Numerology & Baby Naming Quota')
              }
            >
              <span>{isTa ? 'வரம்பு:' : 'Quota:'} {numQuota.used}/{numQuota.limit}</span>
              {isCurrentNumSessionUnlocked && (
                <button
                  type="button"
                  onClick={resetNumSessionForNewClient}
                  className="ml-1 px-1.5 py-0.5 rounded bg-white/80 dark:bg-stone-800 text-[10px] font-sans font-bold text-stone-700 dark:text-stone-200 hover:bg-amber-100 cursor-pointer"
                >
                  {isTa ? '+ புதியது' : '+ New Check'}
                </button>
              )}
            </span>
          )}
          <button
            type="button"
            onClick={() =>
              printElementById(
                'printable-numerology',
                subTab === 'child' ? 'AstroJit_Baby_Naming_Numerology' : `AstroJit_Numerology_${subTab}`,
                { pageSize: 'A4 portrait', pageMargin: '12mm 10mm', printType: 'numerology' }
              )
            }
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
                    resetNumSessionForNewClient();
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

      {/* Sub-module Navigation Tabs (6 Clear Tools) */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
        {[
          {
            id: 'correction',
            icon: Wand2,
            en: '1. Name Check',
            ta: '1. பெயர் திருத்தம்',
            descEn: 'Personal & business spelling',
            descTa: 'தனிநபர் & வணிகப் பெயர்'
          },
          {
            id: 'child',
            icon: Baby,
            en: '2. Baby Naming',
            ta: '2. குழந்தை பெயர்',
            descEn: 'Nakshatra, Pada & numerology',
            descTa: 'நட்சத்திரம், பாதம் & எண் கணிதம்'
          },
          {
            id: 'vehicle',
            icon: Car,
            en: '3. Vehicle',
            ta: '3. வாகனம்',
            descEn: 'Plate digits, series & colour',
            descTa: 'வாகன எண் & நிறம்'
          },
          {
            id: 'business',
            icon: Briefcase,
            en: '4. Business Title',
            ta: '4. வணிகப் பெயர்',
            descEn: 'Shop/company name & industry',
            descTa: 'நிறுவனப் பெயர் & துறை'
          },
          {
            id: 'mobile_house',
            icon: Smartphone,
            en: '5. Mobile & House',
            ta: '5. மொபைல் & வீடு',
            descEn: 'Phone number & door/flat no.',
            descTa: 'மொபைல் எண் & வீட்டு எண்'
          },
          {
            id: 'partner',
            icon: HeartHandshake,
            en: '6. Partner Match',
            ta: '6. பொருத்தம்',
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
              onMouseEnter={() => {
                if (tab.id === 'child') {
                  loadBabyNamingPanel().catch(() => {});
                  if (!babyMod) loadBabyNamingData().then((m) => { if (m) setBabyMod(m); }).catch(() => {});
                }
              }}
              onTouchStart={() => {
                if (tab.id === 'child') {
                  loadBabyNamingPanel().catch(() => {});
                  if (!babyMod) loadBabyNamingData().then((m) => { if (m) setBabyMod(m); }).catch(() => {});
                }
              }}
              className={`text-left p-3 rounded-2xl border transition-all cursor-pointer flex items-start gap-2.5 ${
                active
                  ? 'bg-[#7A1A22] text-amber-100 border-[#7A1A22] shadow-md'
                  : 'bg-white dark:bg-[#1E1815] text-stone-700 dark:text-stone-300 border-amber-900/15 dark:border-amber-500/20 hover:bg-amber-50 dark:hover:bg-stone-800'
              }`}
            >
              <Icon className="w-4 h-4 shrink-0 mt-0.5" />
              <div className="flex-1 min-w-0">
                <div className="text-xs font-black flex items-center justify-between gap-1">
                  <span className="truncate">{isTa ? tab.ta : tab.en}</span>
                  {!isSubTabAllowed(tab.id) && (
                    <Lock className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                  )}
                </div>
                <div className={`text-[10.5px] mt-0.5 leading-tight ${active ? 'text-amber-100/80' : 'text-stone-500 dark:text-stone-400'}`}>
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
              border: none !important;
              padding: 0 !important;
              margin-bottom: 0 !important;
              background: transparent !important;
              box-shadow: none !important;
              overflow: visible !important;
              break-inside: auto !important;
              page-break-inside: auto !important;
            }
            #printable-numerology .num-allow-split > .num-section-bar {
              border: 1px solid #000000 !important;
              border-bottom: none !important;
              break-after: avoid !important;
              page-break-after: avoid !important;
            }
            #printable-numerology .num-allow-split-hdr {
              break-inside: avoid !important;
              page-break-inside: avoid !important;
              break-after: avoid !important;
              page-break-after: avoid !important;
              border-bottom: 1.5px solid #000000 !important;
              padding-bottom: 3px !important;
              margin-bottom: 5px !important;
            }
            #printable-numerology .num-avoid-split,
            #printable-numerology .num-panel-card:not(.num-allow-split) {
              break-inside: avoid !important;
              page-break-inside: avoid !important;
              overflow: visible !important;
            }
            #printable-numerology .num-avoid-split table,
            #printable-numerology .num-panel-card:not(.num-allow-split) table {
              break-inside: avoid !important;
              page-break-inside: avoid !important;
            }
            #printable-numerology .overflow-x-auto {
              overflow: visible !important;
            }
            #printable-numerology button.num-section-bar.allow-print {
              display: flex !important;
              align-items: center !important;
              justify-content: space-between !important;
              text-align: left !important;
              width: 100% !important;
              border: none !important;
              border-bottom: 1px solid #000000 !important;
              box-sizing: border-box !important;
            }
            #printable-numerology td button.allow-print {
              display: inline !important;
              background: transparent !important;
              border: none !important;
              padding: 0 !important;
              margin: 0 !important;
              color: #7A1A22 !important;
              font-weight: 900 !important;
              text-align: left !important;
              font-family: inherit !important;
              font-size: inherit !important;
            }
            #printable-numerology button.num-pill-btn.allow-print {
              display: inline-flex !important;
              align-items: center !important;
              gap: 3px !important;
              border: 1px solid #374151 !important;
              border-radius: 2px !important;
              background: #F9FAFB !important;
              color: #111827 !important;
              padding: 2px 5px !important;
              font-weight: 700 !important;
              -webkit-print-color-adjust: exact !important;
              print-color-adjust: exact !important;
            }
            #printable-numerology .num-kpi-4 > button.allow-print {
              display: block !important;
              width: 100% !important;
              text-align: left !important;
            }
            #printable-numerology .rounded-xl:not(.num-allow-split):not(.num-panel-card) {
              padding: 5px 7px !important;
              margin-bottom: 0 !important;
              border: 1px solid #374151 !important;
              border-radius: 2px !important;
            }
            #printable-numerology .rounded-2xl:not(.num-print-flow):not(.num-allow-split):not(.num-panel-card):not(.num-matrix-card) {
              padding: 6px 8px !important;
              margin-bottom: 0 !important;
              border: 1px solid #000000 !important;
              border-radius: 2px !important;
            }
            #printable-numerology .num-panel-card:not(.num-allow-split),
            #printable-numerology .num-matrix-card {
              padding: 0 !important;
              margin-bottom: 0 !important;
              border: 1px solid #374151 !important;
              border-radius: 2px !important;
              background: #FFFFFF !important;
              box-shadow: none !important;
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
              break-inside: avoid !important;
              page-break-inside: avoid !important;
            }
            #printable-numerology .num-loshu-col-grid {
              grid-column: 1 / 2 !important;
              justify-self: center !important;
              break-inside: avoid !important;
              page-break-inside: avoid !important;
            }
            #printable-numerology .num-loshu-col-planes {
              grid-column: 2 / 3 !important;
              break-inside: avoid !important;
              page-break-inside: avoid !important;
            }
            #printable-numerology .num-loshu-col-remedies {
              grid-column: 1 / -1 !important;
              border-top: 1px dashed #9CA3AF !important;
              padding-top: 5px !important;
              break-inside: avoid !important;
              page-break-inside: avoid !important;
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
              gap: 5px !important;
            }
            #printable-numerology .num-grid-4 > div {
              break-inside: avoid !important;
              page-break-inside: avoid !important;
              margin-bottom: 0 !important;
            }
            #printable-numerology .num-matrix-card .num-grid-4 {
              gap: 0 !important;
            }
            #printable-numerology .num-kpi-4 {
              display: grid !important;
              grid-template-columns: repeat(4, minmax(0, 1fr)) !important;
              gap: 5px !important;
            }
            #printable-numerology .num-kpi-4 > div,
            #printable-numerology .num-kpi-4 > button {
              margin-bottom: 0 !important;
              padding: 4px 6px !important;
              border: 1px solid #4B5563 !important;
              border-radius: 2px !important;
            }
            #printable-numerology .bn-pada-active {
              background: #E5E7EB !important;
              color: #000000 !important;
              border: 2px solid #000000 !important;
              font-weight: 900 !important;
              -webkit-print-color-adjust: exact !important;
              print-color-adjust: exact !important;
            }
            #printable-numerology .bn-pada-active span,
            #printable-numerology .bn-pada-active div {
              color: #000000 !important;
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
              margin: 0 !important;
            }
            #printable-numerology table thead {
              display: table-header-group !important;
            }
            #printable-numerology table tr {
              break-inside: avoid !important;
              page-break-inside: avoid !important;
            }
            #printable-numerology .num-panel-card:not(.num-allow-split) table thead tr:first-child th {
              border-top: none !important;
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
        ) : !isCurrentNumSessionUnlocked ? (
          <div className="bg-white dark:bg-[#1E1815] border-2 border-amber-300/90 dark:border-amber-700/60 rounded-2xl p-6 text-center space-y-3 max-w-xl mx-auto my-4 shadow-xs">
            <div className="w-12 h-12 rounded-2xl bg-amber-100 dark:bg-amber-950/60 border border-amber-300 dark:border-amber-700 text-[#7A1A22] dark:text-amber-300 flex items-center justify-center mx-auto">
              {numQuota.exhausted ? <Lock className="w-6 h-6 text-rose-600" /> : <Sparkles className="w-6 h-6" />}
            </div>
            <h4 className="text-sm sm:text-base font-black text-slate-900 dark:text-stone-100">
              {numQuota.exhausted
                ? (numQuota.isPerMonth
                    ? (isTa ? 'எண் கணிதம் & குழந்தை பெயர் மாதாந்திர வரம்பு முடிந்துவிட்டது' : 'Monthly Numerology & Baby Naming Limit Reached')
                    : (isTa ? 'எண் கணிதம் & குழந்தை பெயர் தொகுப்பு வரம்பு முடிந்துவிட்டது' : 'Pack Numerology & Baby Naming Limit Reached'))
                : (isTa ? 'எண் கணித ஆய்வைத் தொடங்கவும்' : 'Start Numerology & Baby Naming Check')}
            </h4>
            <p className="text-xs text-slate-600 dark:text-stone-400">
              {numQuota.exhausted
                ? (numQuotaErr || (numQuota.isPerMonth
                    ? (isTa
                        ? `உங்கள் சந்தாவின் மாதாந்திர வரம்பு (${numQuota.limit}) முடிந்துவிட்டது. தொடர திட்டத்தை மேம்படுத்தவும்.`
                        : `You have used all ${numQuota.used}/${numQuota.limit} monthly Numerology & Baby Naming checks on your plan. Please upgrade to continue.`)
                    : (isTa
                        ? `உங்கள் தொகுப்பின் வரம்பு (${numQuota.limit}) முடிந்துவிட்டது. தொடர திட்டத்தை மேம்படுத்தவும்.`
                        : `You have used all ${numQuota.used}/${numQuota.limit} Numerology & Baby Naming checks in this pack. Please upgrade to continue.`)))
                : (numQuota.isPerMonth
                    ? (isTa
                        ? `உங்கள் திட்டத்தில் மாதம் ${numQuota.limit} ஆய்வுகள் உள்ளன (${numQuota.used}/${numQuota.limit} பயன்படுத்தப்பட்டது). 1 ஆய்வைத் திறக்க பெயர் அல்லது குறிப்பை உள்ளிடவும்.`
                        : `Your plan includes ${numQuota.limit} Numerology & Baby Naming checks per month (${numQuota.used}/${numQuota.limit} used). Enter a Client Name or Reference to unlock 1 full analysis session.`)
                    : (isTa
                        ? `உங்கள் தொகுப்பில் மொத்தம் ${numQuota.limit} ஆய்வுகள் உள்ளன (${numQuota.used}/${numQuota.limit} பயன்படுத்தப்பட்டது). 1 ஆய்வைத் திறக்க பெயர் அல்லது குறிப்பை உள்ளிடவும்.`
                        : `Your pack includes ${numQuota.limit} Numerology & Baby Naming checks (${numQuota.used}/${numQuota.limit} used). Enter a Client Name or Reference to unlock 1 full analysis session.`))}
            </p>
            {!numQuota.exhausted ? (
              <div className="flex flex-col sm:flex-row items-center justify-center gap-2 pt-1 max-w-md mx-auto">
                <input
                  type="text"
                  value={numSessionRef}
                  onChange={(e) => { setNumSessionRef(e.target.value); if (numQuotaErr) setNumQuotaErr(''); }}
                  onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); handleUnlockNumerologySession(); } }}
                  placeholder={isTa ? 'வாடிக்கையாளர் பெயர் / குறிப்பு...' : 'Client Name / Reference (e.g. Karthik)'}
                  className="w-full sm:flex-1 px-3 py-2 rounded-xl border border-amber-300 dark:border-stone-700 bg-amber-50/40 dark:bg-stone-900 text-xs font-bold text-slate-900 dark:text-stone-100"
                />
                <button
                  type="button"
                  disabled={consumingNumQuota}
                  onClick={() => handleUnlockNumerologySession()}
                  className="w-full sm:w-auto px-4 py-2 rounded-xl bg-gradient-to-r from-[#7A1A22] to-[#99222C] text-amber-100 text-xs font-black shadow-xs cursor-pointer disabled:opacity-60 shrink-0"
                >
                  {consumingNumQuota
                    ? (isTa ? 'சரிபார்க்கிறது...' : 'Checking...')
                    : (isTa ? `தொடங்கு (${numQuota.used}/${numQuota.limit})` : `Unlock Check (${numQuota.used}/${numQuota.limit})`)}
                </button>
              </div>
            ) : requestPlanUpgrade ? (
              <button
                type="button"
                onClick={() => requestPlanUpgrade('numerology', isTa ? 'எண் கணிதம் & குழந்தை பெயர்' : 'Numerology & Baby Naming')}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-extrabold shadow-xs cursor-pointer"
              >
                <span>{isTa ? 'மேம்படுத்தல் திட்டங்களைக் காண்க →' : 'View Upgrade Plan →'}</span>
              </button>
            ) : null}
            {numQuotaErr && !numQuota.exhausted && (
              <div className="text-xs font-bold text-rose-600 dark:text-rose-400">{numQuotaErr}</div>
            )}
          </div>
        ) : (
        <>
        {/* ================================================================= */}
        {/* 1. INTERACTIVE PERSONAL NAME CORRECTION                           */}
        {/* ================================================================= */}
        {subTab === 'correction' && (
          <div className="space-y-3">
            <div className="num-print-flow rounded-2xl border border-amber-900/15 dark:border-amber-500/20 bg-white dark:bg-[#1A1512] p-3 sm:p-4 space-y-3 shadow-sm">
              {/* Top Action Bar */}
              <div className="print:hidden flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-amber-200/60 dark:border-amber-800/40">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="px-3 py-1.5 rounded-lg text-xs font-black border bg-amber-100 dark:bg-amber-950/50 border-amber-500 text-[#7A1A22] dark:text-amber-300">
                    {isTa ? 'தனிநபர் பெயர் திருத்தம்' : 'Personal Name Correction'}
                  </span>
                  <button
                    type="button"
                    onClick={() => setSubTab('child')}
                    className="px-3 py-1.5 rounded-lg text-xs font-bold border border-amber-300/80 dark:border-amber-700/60 bg-amber-50/70 dark:bg-amber-950/30 text-[#7A1A22] dark:text-amber-300 hover:bg-amber-100 transition-all cursor-pointer inline-flex items-center gap-1"
                  >
                    <Baby className="w-3.5 h-3.5" />
                    <span>{isTa ? 'குழந்தை பெயர் →' : 'Baby Naming →'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setSubTab('business')}
                    className="px-3 py-1.5 rounded-lg text-xs font-bold border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-900/40 text-stone-600 dark:text-stone-400 hover:bg-amber-50 hover:text-[#7A1A22] transition-all cursor-pointer inline-flex items-center gap-1"
                  >
                    <Briefcase className="w-3.5 h-3.5" />
                    <span>{isTa ? 'வணிகப் பெயர் →' : 'Business Title →'}</span>
                  </button>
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
                      setCorrInitial('');
                      setCorrOriginal('');
                      setCorrEdited('');
                      setCorrShortlist([]);
                      setAstroTime('');
                      setAstroCity('');
                      setAstroLat('');
                      setAstroLon('');
                      setSelectedClient(null);
                      setClientSearch('');
                      resetNumSessionForNewClient();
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
                <div className="sm:col-span-4 lg:col-span-2">
                  <label className="block text-xs font-bold text-stone-600 dark:text-stone-400 mb-1">
                    {isTa ? 'பிறந்த தேதி (DOB)' : 'Date of Birth'}
                  </label>
                  <input
                    type="date"
                    value={corrDob}
                    onChange={(e) => syncDobToTabs('correction', e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 text-sm font-semibold"
                  />
                </div>
                <div className="sm:col-span-4 lg:col-span-2">
                  <label className="block text-xs font-bold text-stone-600 dark:text-stone-400 mb-1">
                    {isTa ? 'பாலினம்' : 'Gender'}
                  </label>
                  <div className="grid grid-cols-2 gap-1 p-0.5 rounded-xl border border-stone-300 dark:border-stone-700 bg-stone-50 dark:bg-stone-900 h-[38px]">
                    {[
                      { id: 'male', en: 'Male', ta: 'ஆண்' },
                      { id: 'female', en: 'Female', ta: 'பெண்' },
                    ].map((g) => (
                      <button
                        key={g.id}
                        type="button"
                        onClick={() => setSelectedGender(g.id)}
                        className={`rounded-lg text-xs font-black transition-all cursor-pointer ${
                          selectedGender === g.id
                            ? 'bg-[#7A1A22] text-amber-100 shadow-xs'
                            : 'text-stone-600 dark:text-stone-400 hover:bg-stone-200/70 dark:hover:bg-stone-800'
                        }`}
                      >
                        {isTa ? g.ta : g.en}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="sm:col-span-4 lg:col-span-2">
                  <label className="block text-xs font-bold text-stone-600 dark:text-stone-400 mb-1">
                    {isTa ? 'முதலெழுத்து' : 'Initial (Opt.)'}
                  </label>
                  <input
                    type="text"
                    maxLength={8}
                    value={corrInitial}
                    onChange={(e) => setCorrInitial(e.target.value.toUpperCase())}
                    placeholder="e.g. R / S K"
                    className="w-full px-3 py-2 rounded-xl border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 text-sm font-black uppercase text-[#7A1A22] dark:text-amber-300"
                  />
                </div>
                <div className="sm:col-span-6 lg:col-span-3">
                  <label className="block text-xs font-bold text-stone-600 dark:text-stone-400 mb-1">
                    {isTa ? 'தற்போதைய / அசல் பெயர்' : 'Original Calling Name'}
                  </label>
                  <input
                    type="text"
                    value={corrOriginal}
                    onChange={(e) => {
                      const next = e.target.value;
                      const wasInSync = !corrEdited || corrEdited === corrOriginal;
                      setCorrOriginal(next);
                      if (wasInSync) setCorrEdited(next);
                    }}
                    placeholder={isTa ? 'அசல் பெயர்' : 'Original Name'}
                    className="w-full px-3 py-2 rounded-xl border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 text-sm font-bold"
                  />
                </div>
                <div className="sm:col-span-6 lg:col-span-3">
                  <label className="block text-xs font-bold text-stone-600 dark:text-stone-400 mb-1">
                    {isTa ? 'திருத்தப்பட்ட பெயர் (Live Spelling Tester)' : 'Corrected Spelling (Live Tester)'}
                  </label>
                    <input
                      type="text"
                      value={corrEdited}
                      onChange={(e) => setCorrEdited(e.target.value)}
                      placeholder={isTa ? 'திருத்தப்பட்ட பெயர்' : 'Corrected Spelling'}
                      className="w-full px-3 py-2 rounded-xl border-2 border-amber-400 dark:border-amber-600 bg-[#FFFDF7] dark:bg-stone-900 text-sm font-black text-[#7A1A22] dark:text-amber-300"
                    />
                  </div>
                </div>

                {renderOptionalBirthHoroscopeFields()}

                <DobAndLoShuPanel dob={corrDob} isTa={isTa} defaultGender={selectedGender} astroProfile={globalAstroProfile} />

              {/* Before vs After Comparison */}
              {(corrOriginal.trim() || corrEdited.trim()) ? (
                <div className="space-y-3">
                  <div className="num-compare-grid num-avoid-split grid grid-cols-1 md:grid-cols-11 gap-3 items-stretch">
                    {/* Original Card */}
                    <div className="md:col-span-5 rounded-xl border border-stone-300 dark:border-stone-700 bg-stone-50/80 dark:bg-stone-900/50 p-4 space-y-2">
                      <div className="text-[11px] font-black uppercase text-stone-500">{isTa ? 'அசல் பெயர் (Before)' : 'Original Name (Before)'}</div>
                      <div data-no-translate="true" translate="no" className="notranslate text-sm font-black text-stone-800 dark:text-stone-100">{corrOriginal || '---'}</div>
                      <div className="text-base font-black text-[#7A1A22] dark:text-amber-300">
                        {corrOrigAnalysis.compound} → {corrOrigAnalysis.single} ({isTa ? corrOrigAnalysis.planet?.ta : corrOrigAnalysis.planet?.en})
                      </div>
                      <div className="flex flex-wrap gap-1.5 items-center">
                        <VerdictBadge compat={corrOrigAnalysis.compat} isTa={isTa} />
                        <AstroBadge singleDigit={corrOrigAnalysis.single} dobCompat={corrOrigAnalysis.compat} astroProfile={globalAstroProfile} isTa={isTa} />
                      </div>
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
                      <div className="flex flex-wrap gap-1.5 items-center">
                        <VerdictBadge compat={corrEditAnalysis.compat} isTa={isTa} />
                        <AstroBadge singleDigit={corrEditAnalysis.single} dobCompat={corrEditAnalysis.compat} astroProfile={globalAstroProfile} isTa={isTa} />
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
                      </div>
                      <div className="text-xs text-stone-700 dark:text-stone-300">
                        {isTa ? corrEditAnalysis.compoundMeta.taDesc : corrEditAnalysis.compoundMeta.en}
                      </div>
                    </div>
                  </div>

                  {/* Calling Name vs Full Name (with Initial) Split */}
                  {corrFullEditAnalysis && (
                    <div className="num-avoid-split grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <div className="p-3 rounded-xl bg-white dark:bg-stone-900/70 border border-amber-200 dark:border-stone-700 flex flex-wrap items-center justify-between gap-2 text-xs">
                        <div>
                          <div className="text-[10px] font-bold uppercase text-stone-500">{isTa ? 'அழைப்புப் பெயர் மட்டும் (Calling Name)' : 'Calling Name Only'}</div>
                          <div data-no-translate="true" translate="no" className="notranslate font-black text-sm text-[#7A1A22] dark:text-amber-300">
                            {corrEditText.trim()} → {corrEditAnalysis.compound}/{corrEditAnalysis.single} ({isTa ? corrEditAnalysis.planet?.ta : corrEditAnalysis.planet?.en})
                          </div>
                        </div>
                        <div className="flex flex-wrap items-center gap-1.5">
                          <VerdictBadge compat={corrEditAnalysis.compat} isTa={isTa} />
                          <AstroBadge singleDigit={corrEditAnalysis.single} dobCompat={corrEditAnalysis.compat} astroProfile={globalAstroProfile} isTa={isTa} compact />
                        </div>
                      </div>
                      <div className="p-3 rounded-xl bg-amber-50/80 dark:bg-amber-950/30 border border-amber-400 dark:border-amber-700 flex flex-wrap items-center justify-between gap-2 text-xs">
                        <div>
                          <div className="text-[10px] font-bold uppercase text-amber-800 dark:text-amber-300">{isTa ? 'முழுப் பெயர் (முதலெழுத்துடன்)' : 'Full Legal Name (with Initial)'}</div>
                          <div data-no-translate="true" translate="no" className="notranslate font-black text-sm text-[#7A1A22] dark:text-amber-200">
                            {corrFullEditName} → {corrFullEditAnalysis.compound}/{corrFullEditAnalysis.single} ({isTa ? corrFullEditAnalysis.planet?.ta : corrFullEditAnalysis.planet?.en})
                          </div>
                        </div>
                        <div className="flex flex-wrap items-center gap-1.5">
                          <VerdictBadge compat={corrFullEditAnalysis.compat} isTa={isTa} />
                          <AstroBadge singleDigit={corrFullEditAnalysis.single} dobCompat={corrFullEditAnalysis.compat} astroProfile={globalAstroProfile} isTa={isTa} compact />
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Interactive Letter Value Bar + System-Accurate Quick Append Tweaks */}
                  <div className="num-avoid-split rounded-xl border border-amber-200 dark:border-amber-800/50 bg-[#FFFDF7] dark:bg-[#1E1714] p-3.5 space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-black text-[#7A1A22] dark:text-amber-300">
                        <span className="print:hidden">
                          {numSystem === 'pythagorean'
                            ? (isTa ? 'எழுத்து மதிப்புகள் & விரைவு சேர்க்கை (+1 முதல் +9 • பைதாகரஸ்)' : 'Letter Breakdown & Quick Value Adjusters (+1 to +9 • Pythagorean)')
                            : (isTa ? 'எழுத்து மதிப்புகள் & விரைவு சேர்க்கை (+1 முதல் +8 • சால்டியன்)' : 'Letter Breakdown & Quick Value Adjusters (+1 to +8 • Chaldean)')}
                        </span>
                        <span className="hidden print:inline">{isTa ? 'எழுத்து மதிப்பு பகுப்பாய்வு' : 'Letter Value Breakdown'}</span>
                      </span>
                      <div className="flex flex-wrap gap-1 print:hidden">
                        {activeQuickAdjusters.map((btn) => (
                          <button
                            key={`${numSystem}_${btn.ch}`}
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
                  <div className="num-avoid-split rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50/70 dark:bg-stone-900/40 p-3.5 space-y-2">
                    <div className="text-xs font-black text-[#7A1A22] dark:text-amber-300">
                      {isTa ? 'உகந்த கூட்டு எண்கள்' : 'Favorable Target Compound Numbers'}
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {corrTargets.map((t) => (
                        <div
                          key={t.compound}
                          className={`px-2.5 py-1.5 rounded-lg border text-xs ${
                            t.isDoubleMatch
                              ? 'border-emerald-400 dark:border-emerald-600 bg-emerald-50/80 dark:bg-emerald-950/30'
                              : 'border-amber-300/80 dark:border-amber-700/60 bg-white dark:bg-stone-900'
                          }`}
                        >
                          {t.isDoubleMatch && <span className="text-emerald-700 dark:text-emerald-400 font-black mr-1">★</span>}
                          <span className="font-black text-[#7A1A22] dark:text-amber-300">{t.compound}/{t.single}</span>{' '}
                          <span className="text-stone-500">({isTa ? t.planet?.ta : t.planet?.en})</span>{' '}
                          <span className="font-mono font-bold text-emerald-700 dark:text-emerald-400">
                            {t.delta === 0 ? '✓ Match' : t.delta > 0 ? `+${t.delta}` : `${t.delta}`}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Name Check Shortlist Comparison Table */}
                  {corrShortlistRows.length > 0 && (
                    <div className={`num-panel-card ${corrShortlistRows.length <= 10 ? 'num-avoid-split' : 'num-allow-split'} rounded-xl border border-rose-300/80 dark:border-rose-800/60 bg-white dark:bg-[#1A1512] overflow-hidden print:overflow-visible shadow-xs`}>
                      <div className="num-section-bar px-3.5 py-2 bg-rose-50/80 dark:bg-rose-950/30 border-b border-rose-200/80 dark:border-rose-800/50 flex items-center justify-between gap-2">
                        <span className="text-xs font-black text-[#7A1A22] dark:text-amber-300 flex items-center gap-1.5">
                          <Heart className="w-3.5 h-3.5 text-rose-600 fill-rose-600" />
                          <span>
                            {isTa
                              ? `தேர்ந்தெடுத்த பெயர்களின் ஒப்பீட்டுப் பட்டியல் (${corrShortlistRows.length})`
                              : `Shortlisted Auspicious Names Comparison (${corrShortlistRows.length})`}
                          </span>
                        </span>
                        <span className="print:hidden text-[10px] font-bold text-stone-500">
                          {isTa ? 'A4 அச்சு & வாட்ஸ்அப்பில் இடம்பெறும்' : 'Included in A4 Print & WhatsApp'}
                        </span>
                      </div>
                      <div className="overflow-x-auto print:overflow-visible">
                        <table className="w-full text-xs border-collapse">
                          <thead>
                            <tr className="bg-stone-50 dark:bg-stone-900/60 border-b border-stone-200 dark:border-stone-800 text-left text-[#7A1A22] dark:text-amber-300 font-bold">
                              <th className="py-1.5 px-2.5">{isTa ? 'பெயர்' : 'Name'}</th>
                              <th className="py-1.5 px-2.5">{isTa ? 'வகை' : 'Style'}</th>
                              <th className="py-1.5 px-2.5 text-center">{isTa ? 'பெயர் எண்' : 'Compound / Single'}</th>
                              {corrInitial.trim() && <th className="py-1.5 px-2.5 text-center">{isTa ? 'முதலெழுத்துடன்' : `With ${corrInitial.trim()}`}</th>}
                              <th className="py-1.5 px-2.5">{isTa ? 'பொருத்தம்' : 'Harmony'}</th>
                              {globalAstroProfile?.valid && <th className="py-1.5 px-2.5">{isTa ? 'ஜாதகம்' : 'Horoscope'}</th>}
                              <th className="py-1.5 px-2.5">{isTa ? 'பொருள்' : 'Meaning'}</th>
                              <th className="py-1.5 px-2 text-right print:hidden"></th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-stone-200 dark:divide-stone-800">
                            {corrShortlistRows.map((row) => {
                              const sm = NAME_STYLE_META[row.style] || NAME_STYLE_META.spelling;
                              return (
                                <tr key={row.name} className="hover:bg-amber-50/40 dark:hover:bg-stone-900/40">
                                  <td className="py-1.5 px-2.5 font-black text-[#7A1A22] dark:text-amber-300">
                                    <button type="button" onClick={() => setCorrEdited(row.name)} className="allow-print hover:underline cursor-pointer text-left">
                                      <span data-no-translate="true" translate="no" className="notranslate">{row.name}</span>
                                    </button>
                                  </td>
                                  <td className="py-1.5 px-2.5">
                                    <span className={`px-1.5 py-0.5 rounded border text-[9.5px] font-black ${sm.badgeClass}`}>
                                      {isTa ? sm.ta : sm.en}
                                    </span>
                                  </td>
                                  <td className="py-1.5 px-2.5 text-center font-mono font-bold">
                                    {row.callingRes.compound}/{row.callingRes.single} ({isTa ? row.callingRes.planet?.ta : row.callingRes.planet?.en})
                                  </td>
                                  {corrInitial.trim() && (
                                    <td className="py-1.5 px-2.5 text-center font-mono font-bold">
                                      {row.withInitRes ? `${row.withInitRes.compound}/${row.withInitRes.single} (${row.withInitRes.compat.score}%)` : '—'}
                                    </td>
                                  )}
                                  <td className="py-1.5 px-2.5">
                                    <span className={`inline-flex px-2 py-0.5 rounded-full border text-[10px] font-bold ${TONE_BADGE[row.callingRes.compat.tone]}`}>
                                      {row.callingRes.compat.score}%
                                    </span>
                                  </td>
                                  {globalAstroProfile?.valid && (
                                    <td className="py-1.5 px-2.5">
                                      <AstroBadge singleDigit={row.callingRes.single} dobCompat={row.callingRes.compat} astroProfile={globalAstroProfile} isTa={isTa} compact />
                                    </td>
                                  )}
                                  <td className="py-1.5 px-2.5 text-[11px] text-stone-600 dark:text-stone-400">
                                    {isTa ? row.meaningTa : row.meaningEn}
                                  </td>
                                  <td className="py-1.5 px-2 text-right print:hidden">
                                    <button
                                      type="button"
                                      onClick={() => handleToggleCorrShortlist({ name: row.name })}
                                      className="text-stone-400 hover:text-rose-600 cursor-pointer"
                                      title={isTa ? 'நீக்கு' : 'Remove'}
                                    >
                                      <Trash2 className="w-3.5 h-3.5" />
                                    </button>
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <div className="print:hidden rounded-xl border border-dashed border-amber-300 dark:border-amber-700 p-4 text-center text-xs text-stone-500">
                  {isTa ? 'பிறந்த தேதி மற்றும் பெயரை உள்ளிட்டு எண் கணிதப் பெயர் திருத்தத்தைச் சோதிக்கவும்.' : 'Enter Date of Birth and a Name above to test spelling corrections, calling vs full name with initial, and target compound numbers.'}
                </div>
              )}

              {/* 5-CATEGORY MULTI-STYLE AUSPICIOUS NAME ENGINE (Spelling Fixes, Tamil, Sanskrit, Stylish, English) */}
              {(corrDob || corrOriginal.trim() || corrEdited.trim()) && (
                <div className="num-allow-split rounded-xl border border-emerald-300/80 dark:border-emerald-700/60 bg-emerald-50/35 dark:bg-emerald-950/15 p-3.5 space-y-3">
                  <div className="num-allow-split-hdr flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <div className="text-xs sm:text-sm font-black text-[#7A1A22] dark:text-amber-300 flex items-center gap-1.5">
                        <Sparkles className="w-4 h-4 text-amber-600" />
                        <span>
                          {isTa ? 'பெயர் பரிந்துரைகள்' : 'Name Suggestions'}
                        </span>
                      </div>
                      <p className="text-[10.5px] text-stone-600 dark:text-stone-400 mt-0.5">
                        {globalAstroProfile?.valid
                          ? (isTa
                              ? 'பிறந்த தேதி மற்றும் ஜாதகப் பொருத்தத்திற்கு ஏற்ப தேர்ந்தெடுக்கப்பட்டவை.'
                              : 'Matched to birth date and horoscope suitability.')
                          : (isTa
                              ? 'பிறந்த தேதி மற்றும் சுப கூட்டு எண்களுக்கு ஏற்ப தேர்ந்தெடுக்கப்பட்டவை.'
                              : 'Matched to birth date compatibility and favorable compound numbers.')}
                      </p>
                    </div>

                    {/* Same Starting Letter Control (Gender is strictly driven by top intake details) */}
                    <div className="print:hidden flex flex-wrap items-center gap-2">
                      {multiStyleRecs.baseFirstChar && (
                        <button
                          type="button"
                          onClick={() => setCorrMatchStart((v) => !v)}
                          className={`px-2.5 py-1 rounded-lg border text-[11px] font-black cursor-pointer transition-colors ${
                            corrMatchStart
                              ? 'bg-emerald-700 text-white border-emerald-700'
                              : 'bg-white dark:bg-stone-900 text-stone-700 dark:text-stone-300 border-stone-300 dark:border-stone-700 hover:border-emerald-500'
                          }`}
                        >
                          {isTa
                            ? `"${multiStyleRecs.baseFirstChar}" எழுத்தில் மட்டும் ${corrMatchStart ? '✓' : ''}`
                            : `Starts with "${multiStyleRecs.baseFirstChar}" Only ${corrMatchStart ? '✓' : ''}`}
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Strict Active DOB & Horoscope Matching Criteria Strip */}
                  {multiStyleRecs.activeCriteria && (
                    <div className="flex flex-wrap items-center gap-1.5 text-[10.5px] font-bold">
                      <span className="px-2 py-0.5 rounded-full bg-[#7A1A22]/10 dark:bg-amber-950/60 text-[#7A1A22] dark:text-amber-300 border border-[#7A1A22]/25 dark:border-amber-700/60">
                        {selectedGender === 'female'
                          ? (isTa ? 'பெண் பெயர்கள் மட்டும்' : 'Female Names Only')
                          : (isTa ? 'ஆண் பெயர்கள் மட்டும்' : 'Male Names Only')}
                      </span>
                      {multiStyleRecs.activeCriteria.dobValid && (
                        <span className="px-2 py-0.5 rounded-full bg-white dark:bg-stone-900 text-stone-700 dark:text-stone-200 border border-stone-300 dark:border-stone-700">
                          {isTa
                            ? `பிறவி எண் #${multiStyleRecs.activeCriteria.birthNum} · விதி எண் #${multiStyleRecs.activeCriteria.lifePathNum}`
                            : `Birth #${multiStyleRecs.activeCriteria.birthNum} · Life Path #${multiStyleRecs.activeCriteria.lifePathNum}`}
                        </span>
                      )}
                      {multiStyleRecs.activeCriteria.hasAstro && (
                        <>
                          <span className="px-2 py-0.5 rounded-full bg-emerald-100/90 dark:bg-emerald-950/60 text-emerald-900 dark:text-emerald-200 border border-emerald-300 dark:border-emerald-700">
                            {isTa
                              ? `லக்னம்: ${multiStyleRecs.activeCriteria.lagnaTa}`
                              : `Lagna: ${multiStyleRecs.activeCriteria.lagnaEn}`}
                          </span>
                          {multiStyleRecs.activeCriteria.yogiNum && (
                            <span className="px-2 py-0.5 rounded-full bg-amber-100/90 dark:bg-amber-950/60 text-amber-900 dark:text-amber-200 border border-amber-300 dark:border-amber-700">
                              {isTa
                                ? `யோகி: ${multiStyleRecs.activeCriteria.yogiTa} (#${multiStyleRecs.activeCriteria.yogiNum})`
                                : `Yogi: ${multiStyleRecs.activeCriteria.yogiEn} (#${multiStyleRecs.activeCriteria.yogiNum})`}
                            </span>
                          )}
                          {multiStyleRecs.activeCriteria.padaSyllableEn && (
                            <span className="px-2 py-0.5 rounded-full bg-indigo-100/90 dark:bg-indigo-950/60 text-indigo-900 dark:text-indigo-200 border border-indigo-300 dark:border-indigo-700">
                              {isTa
                                ? `நட்சத்திர எழுத்து: ${multiStyleRecs.activeCriteria.padaSyllableTa} (${multiStyleRecs.activeCriteria.padaSyllableEn})`
                                : `Star Syllable: ${multiStyleRecs.activeCriteria.padaSyllableEn}`}
                            </span>
                          )}
                        </>
                      )}
                      {multiStyleRecs.activeCriteria.targetNums?.length > 0 && (
                        <span className="px-2 py-0.5 rounded-full bg-emerald-700 text-white font-mono">
                          {isTa
                            ? `உகந்த எண்கள்: ${multiStyleRecs.activeCriteria.targetNums.join(', ')}`
                            : `Target #s: ${multiStyleRecs.activeCriteria.targetNums.join(', ')}`}
                        </span>
                      )}
                    </div>
                  )}

                  {/* 5 Category Filter Pills */}
                  <div className="print:hidden flex flex-wrap gap-1.5">
                    {[
                      { id: 'all', en: 'All Best', ta: 'சிறந்தவை அனைத்தும்' },
                      { id: 'spelling', en: 'Spelling Fixes', ta: 'எழுத்துத் திருத்தம்' },
                      { id: 'tamil', en: 'Tamil', ta: 'தமிழ் பெயர்கள்' },
                      { id: 'sanskrit', en: 'Sanskrit / Vedic', ta: 'சமஸ்கிருதம்' },
                      { id: 'stylish', en: 'Stylish / Modern', ta: 'நவீன பெயர்கள்' },
                      { id: 'english', en: 'English / Global', ta: 'ஆங்கில பெயர்கள்' },
                    ].map((cat) => {
                      const active = corrStyleFilter === cat.id;
                      const cnt = multiStyleRecs.counts[cat.id] ?? 0;
                      return (
                        <button
                          key={cat.id}
                          type="button"
                          onClick={() => setCorrStyleFilter(cat.id)}
                          className={`px-2.5 py-1 rounded-lg text-[11px] font-black border transition-all cursor-pointer inline-flex items-center gap-1.5 ${
                            active
                              ? 'bg-[#7A1A22] text-amber-100 border-[#7A1A22] shadow-2xs'
                              : 'bg-white dark:bg-stone-900 text-stone-700 dark:text-stone-300 border-emerald-200 dark:border-stone-700 hover:border-amber-400'
                          }`}
                        >
                          <span>{isTa ? cat.ta : cat.en}</span>
                          <span className={`px-1.5 py-0.2 rounded-full text-[9.5px] font-mono ${
                            active ? 'bg-amber-200/20 text-amber-100' : 'bg-stone-100 dark:bg-stone-800 text-stone-500'
                          }`}>
                            {cnt}
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  {/* Suggestion Cards Grid */}
                  {multiStyleRecs.items.length === 0 ? (
                    <div className="text-xs text-stone-600 dark:text-stone-400 bg-white/80 dark:bg-stone-900/50 rounded-xl border border-dashed border-emerald-300 dark:border-stone-700 p-4 text-center">
                      {corrMatchStart
                        ? (isTa
                            ? `"${multiStyleRecs.baseFirstChar}" எழுத்தில் இந்தப் பிரிவில் சுப பொருத்தப் பெயர்கள் குறைவு. "எழுத்தில் மட்டும்" வடிப்பானை அணைத்து அனைத்து சிறந்த பெயர்களையும் காண்க.`
                            : `No strictly auspicious names starting with "${multiStyleRecs.baseFirstChar}" in this category for this DOB. Turn off "Starts with ${multiStyleRecs.baseFirstChar} Only" or switch category to explore top 96% matches.`)
                        : (isTa
                            ? 'இந்தப் பிரிவில் சுப பொருத்தப் பெயர்கள் இல்லை — பிற பிரிவுகளை (தமிழ், சமஸ்கிருதம், நவீன, ஆங்கிலம்) பார்க்கவும்.'
                            : 'No strictly auspicious spelling tweaks for this exact input — explore the Tamil, Sanskrit, Stylish, or English tabs above.')}
                    </div>
                  ) : (
                    <div className="space-y-2.5">
                    <div className="num-grid-3 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                      {(corrStyleFilter === 'all' || showAllCorrNames ? multiStyleRecs.items : multiStyleRecs.items.slice(0, 15)).map((s) => {
                        const sm = NAME_STYLE_META[s.style] || NAME_STYLE_META.spelling;
                        const starred = isCorrShortlisted(s.name);
                        const isApplied = corrEditText.trim().toLowerCase() === s.name.toLowerCase();
                        return (
                          <div
                            key={`${s.style}_${s.name}`}
                            onClick={() => setCorrEdited(s.name)}
                            role="button"
                            tabIndex={0}
                            onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setCorrEdited(s.name); } }}
                            className={`text-left p-2.5 rounded-xl border transition-all cursor-pointer space-y-1 ${
                              isApplied
                                ? 'border-[#7A1A22] bg-amber-50 dark:bg-amber-950/40 ring-1 ring-[#7A1A22]/40'
                                : 'border-emerald-200 dark:border-emerald-800/70 bg-white dark:bg-stone-900/70 hover:border-emerald-500'
                            }`}
                          >
                            {/* Row 1: Full Unclipped Name + Score Pill & Shortlist Heart */}
                            <div className="flex items-start justify-between gap-2">
                              <span
                                data-no-translate="true"
                                translate="no"
                                className="notranslate font-black text-sm text-[#7A1A22] dark:text-amber-300 leading-snug break-words whitespace-normal"
                              >
                                {s.name}
                              </span>
                              <div className="flex items-center gap-1 shrink-0 pt-0.5">
                                <span className={`text-[10px] px-1.5 py-0.5 rounded-full border font-bold ${TONE_BADGE[s.compat.tone]}`}>
                                  {s.compound}/{s.single}{corrDob ? ` • ${s.compat.score}%` : ''}
                                </span>
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleToggleCorrShortlist({ name: s.name, style: s.style, meaningEn: s.meaningEn, meaningTa: s.meaningTa });
                                  }}
                                  title={starred ? (isTa ? 'பட்டியலிலிருந்து நீக்கு' : 'Remove from shortlist') : (isTa ? 'பட்டியலில் சேர்' : 'Shortlist name')}
                                  className={`print:hidden p-1 rounded-md border transition-colors cursor-pointer ${
                                    starred
                                      ? 'bg-rose-600 text-white border-rose-600'
                                      : 'bg-white dark:bg-stone-800 text-stone-400 hover:text-rose-600 border-stone-200 dark:border-stone-700'
                                  }`}
                                >
                                  <Heart className={`w-3 h-3 ${starred ? 'fill-current' : ''}`} />
                                </button>
                              </div>
                            </div>

                            {/* Row 2: Meaning & Planet */}
                            <div className="text-[11px] text-stone-600 dark:text-stone-400 flex items-start justify-between gap-2">
                              <span className="leading-snug break-words whitespace-normal">
                                {isTa ? s.meaningTa : s.meaningEn}
                              </span>
                              <span className="text-[10px] font-bold text-emerald-700 dark:text-emerald-400 shrink-0">
                                {s.isRoyalCompound ? '★ ' : ''}{isTa ? s.planet?.ta : s.planet?.en}
                              </span>
                            </div>

                            {/* Row 3: Style Badge + Horoscope Match + Nakshatra / Lo Shu Badges */}
                            <div className="flex flex-wrap items-center gap-1 pt-0.5">
                              <span className={`px-1.5 py-0.5 rounded border text-[9px] font-black shrink-0 ${sm.badgeClass}`}>
                                {isTa ? sm.ta : sm.en}
                              </span>
                              {s.astroCheck && (
                                <AstroBadge precomputed={s.astroCheck} isTa={isTa} compact />
                              )}
                              {s.nakMatch && (
                                <span className="px-1.5 py-0.5 rounded bg-indigo-100 dark:bg-indigo-950/60 text-indigo-800 dark:text-indigo-200 border border-indigo-300 dark:border-indigo-700 text-[9px] font-black">
                                  ★ {isTa
                                    ? `நட்சத்திர எழுத்து (${s.nakMatch.syllableTa})`
                                    : `Star Syllable (${s.nakMatch.syllableEn})`}
                                </span>
                              )}
                              {s.fillsLoShu && corrDob && (
                                <span className="px-1.5 py-0.5 rounded bg-teal-100/90 dark:bg-teal-950/60 text-teal-800 dark:text-teal-200 border border-teal-300 dark:border-teal-700 text-[9px] font-bold">
                                  {isTa ? `லொ ஷு #${s.single}` : `Lo Shu +${s.single}`}
                                </span>
                              )}
                            </div>

                            {s.withInitialRes && (
                              <div className="text-[10px] font-semibold text-stone-500 dark:text-stone-400 pt-0.5 border-t border-stone-100 dark:border-stone-800 flex items-center justify-between">
                                <span>{isTa ? `${corrInitial.trim()} உடன்:` : `With ${corrInitial.trim()}:`}</span>
                                <span className={`font-mono font-bold ${s.withInitialRes.compat.score >= 80 ? 'text-emerald-700 dark:text-emerald-400' : 'text-amber-700 dark:text-amber-400'}`}>
                                  {s.withInitialRes.compound}/{s.withInitialRes.single} ({s.withInitialRes.compat.score}%)
                                </span>
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                    {corrStyleFilter !== 'all' && multiStyleRecs.items.length > 15 && (
                      <div className="print:hidden flex justify-center pt-1">
                        <button
                          type="button"
                          onClick={() => setShowAllCorrNames((v) => !v)}
                          className="px-4 py-1.5 rounded-xl border border-amber-300 dark:border-amber-700 bg-amber-50/90 dark:bg-amber-950/40 text-xs font-black text-[#7A1A22] dark:text-amber-300 hover:bg-amber-100 cursor-pointer transition-colors"
                        >
                          {showAllCorrNames
                            ? (isTa ? 'முதல் 15 பெயர்களை மட்டும் காட்டு ▲' : 'Show Top 15 Names ▲')
                            : (isTa
                                ? `அனைத்து ${multiStyleRecs.items.length} பெயர்களையும் காட்டு (+${multiStyleRecs.items.length - 15}) ▼`
                                : `Show All ${multiStyleRecs.items.length} Names (+${multiStyleRecs.items.length - 15} more) ▼`)}
                        </button>
                      </div>
                    )}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        )}

        {/* ================================================================= */}
        {/* 2. VEDIC BABY NAMING (NAMAKARANAM) & NUMEROLOGY                   */}
        {/* ================================================================= */}
        {subTab === 'child' && (
          <Suspense fallback={<TabLoader message={isTa ? 'குழந்தை பெயர் பகுதி ஏற்றப்படுகிறது...' : 'Loading Baby Naming...'} />}>
            <NumerologyBabyNamingPanel
            lang={lang}
            isTa={isTa}
            numSystem={numSystem}
            mode={babyMode}
            setMode={setBabyMode}
            dob={childDob}
            setDob={setChildDob}
            dobTime={childDobTime}
            setDobTime={setChildDobTime}
            country={childCountry}
            setCountry={setChildCountry}
            stateName={childState}
            setStateName={setChildState}
            city={childCity}
            setCity={setChildCity}
            lat={childLat}
            setLat={setChildLat}
            lon={childLon}
            setLon={setChildLon}
            utcOffset={childUtcOffset}
            onLocationChange={handleBabyLocationChange}
            manualNakIdx={childManualNakIdx}
            setManualNakIdx={setChildManualNakIdx}
            manualPada={childManualPada}
            setManualPada={setChildManualPada}
            gender={childGender}
            setGender={setChildGender}
            babyName={childName}
            setBabyName={setChildName}
            babyInitial={childInitial}
            setBabyInitial={setChildInitial}
            shortlistedNames={babyShortlist}
            onToggleShortlist={handleToggleBabyShortlist}
            birthProfile={childBirthProfile}
            astroProfile={babyAstroProfile}
            onClear={() => {
              setChildDob('');
              setChildDobTime('');
              setChildCity('');
              setChildLat('');
              setChildLon('');
              setChildManualNakIdx(-1);
              setChildManualPada(1);
              setChildName('');
              setChildInitial('');
              setChildGender('all');
              setBabyShortlist([]);
              setSelectedClient(null);
              setClientSearch('');
              resetNumSessionForNewClient();
            }}
            DobAndLoShuPanel={DobAndLoShuPanel}
            VerdictBadge={VerdictBadge}
            AstroBadge={AstroBadge}
            BreakdownChips={BreakdownChips}
          />
          </Suspense>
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
                    setAstroTime('');
                    setAstroCity('');
                    setAstroLat('');
                    setAstroLon('');
                    setSelectedClient(null);
                    setClientSearch('');
                    resetNumSessionForNewClient();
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
                    onChange={(e) => syncDobToTabs('vehicle', e.target.value)}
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

              {renderOptionalBirthHoroscopeFields()}

              <DobAndLoShuPanel dob={ownerDob} isTa={isTa} defaultGender={selectedGender} astroProfile={globalAstroProfile} />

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
                      <div className="flex flex-wrap gap-1.5 items-center">
                        <VerdictBadge compat={vehicleAnalysis.digitsCompat} isTa={isTa} />
                        <AstroBadge singleDigit={vehicleAnalysis.digitsSingle} dobCompat={vehicleAnalysis.digitsCompat} astroProfile={globalAstroProfile} isTa={isTa} compact />
                      </div>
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
                      <div className="flex flex-wrap gap-1.5 items-center">
                        <VerdictBadge compat={vehicleAnalysis.seriesAnalysis.compat} isTa={isTa} />
                        <AstroBadge singleDigit={vehicleAnalysis.seriesAnalysis.single} dobCompat={vehicleAnalysis.seriesAnalysis.compat} astroProfile={globalAstroProfile} isTa={isTa} compact />
                      </div>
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
                      <div className="flex flex-wrap gap-1.5 items-center">
                        <VerdictBadge compat={vehicleAnalysis.fullAnalysis.compat} isTa={isTa} />
                        <AstroBadge singleDigit={vehicleAnalysis.fullAnalysis.single} dobCompat={vehicleAnalysis.fullAnalysis.compat} astroProfile={globalAstroProfile} isTa={isTa} compact />
                      </div>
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
              <div className={`${vehicleAnalysis.sampleEndings.length <= 4 ? 'num-avoid-split' : 'num-allow-split'} rounded-2xl border border-amber-900/15 dark:border-amber-500/20 bg-white dark:bg-[#1A1512] p-3 sm:p-4 space-y-3 shadow-sm`}>
                <h2 className="num-allow-split-hdr text-xs sm:text-sm font-black text-[#7A1A22] dark:text-amber-300 flex items-center gap-2">
                  <Sparkles className="w-4 h-4" />
                  <span>{isTa ? 'பிறந்த தேதிக்கேற்ற அதிர்ஷ்ட வாகன எண்கள்' : 'Recommended Lucky 4-Digit Vehicle Endings'}</span>
                </h2>
                <div className="num-grid-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 print:gap-2">
                  {vehicleAnalysis.sampleEndings.map((grp) => (
                    <div key={grp.single} className="p-3 rounded-xl border border-amber-200 dark:border-amber-800/50 bg-[#FFFDF7] dark:bg-stone-900/60">
                      <div className="text-xs font-black text-[#7A1A22] dark:text-amber-300 flex items-center justify-between gap-1">
                        <span>{isTa ? `கூட்டு எண் ${grp.single} (${grp.planet?.ta})` : `Single Digit ${grp.single} (${grp.planet?.en})`}</span>
                        {grp.isDoubleMatch && (
                          <span className="px-1.5 py-0.5 rounded bg-emerald-700 text-white text-[9px] font-bold shrink-0">
                            {isTa ? 'ஜாதகப் பொருத்தம்' : 'Horoscope Match'}
                          </span>
                        )}
                      </div>
                      <div className="flex flex-wrap gap-1.5 mt-2">
                        {grp.numbers.map((num) => (
                          <button
                            key={num}
                            type="button"
                            onClick={() => {
                              const existing = vehiclePlate.trim().toUpperCase();
                              const prefix = existing.replace(/\s*\d{1,4}$/, '').trim();
                              setVehiclePlate(prefix ? `${prefix} ${num}` : `TN 09 AB ${num}`);
                            }}
                            className="allow-print num-pill-btn px-2 py-1 rounded-md bg-amber-100/80 dark:bg-amber-950/50 text-[#7A1A22] dark:text-amber-200 font-mono text-xs font-bold hover:bg-amber-200 cursor-pointer"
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
                    setAstroTime('');
                    setAstroCity('');
                    setAstroLat('');
                    setAstroLon('');
                    setSelectedClient(null);
                    setClientSearch('');
                    resetNumSessionForNewClient();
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
                    onChange={(e) => syncDobToTabs('business', e.target.value)}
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

              {renderOptionalBirthHoroscopeFields()}

              <DobAndLoShuPanel dob={bizDob} isTa={isTa} defaultGender={selectedGender} astroProfile={globalAstroProfile} />

              {fullBizTitle ? (
                <div className="num-avoid-split rounded-xl border border-amber-300 dark:border-amber-700/50 bg-[#FFFDF7] dark:bg-[#221A16] p-4 space-y-3">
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
                      <AstroBadge singleDigit={bizFullAnalysis.single} dobCompat={bizFullAnalysis.compat} astroProfile={globalAstroProfile} isTa={isTa} />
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
                            className="allow-print num-pill-btn px-2.5 py-1.5 rounded-lg border border-emerald-300 dark:border-emerald-700 bg-emerald-50/80 dark:bg-emerald-950/30 text-xs font-bold text-emerald-900 dark:text-emerald-200 hover:bg-emerald-100 cursor-pointer"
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
              <div className={`num-panel-card ${bizComparison.length <= 10 ? 'num-avoid-split' : 'num-allow-split'} rounded-2xl border border-amber-900/15 dark:border-amber-500/20 bg-white dark:bg-[#1A1512] overflow-hidden print:overflow-visible shadow-sm`}>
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
                        {globalAstroProfile?.valid && <th className="py-2.5 px-3">{isTa ? 'ஜாதகம்' : 'Horoscope'}</th>}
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
                          {globalAstroProfile?.valid && (
                            <td className="py-2.5 px-3">
                              <AstroBadge singleDigit={row.single} dobCompat={row.compat} astroProfile={globalAstroProfile} isTa={isTa} compact />
                            </td>
                          )}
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
                    setAstroTime('');
                    setAstroCity('');
                    setAstroLat('');
                    setAstroLon('');
                    setSelectedClient(null);
                    setClientSearch('');
                    resetNumSessionForNewClient();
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
                    onChange={(e) => syncDobToTabs('mobile_house', e.target.value)}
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

              {renderOptionalBirthHoroscopeFields()}

              <DobAndLoShuPanel dob={mhDob} isTa={isTa} defaultGender={selectedGender} astroProfile={globalAstroProfile} />

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {/* Mobile Analysis Card */}
                <div className="num-avoid-split rounded-xl border border-amber-300 dark:border-amber-700/50 bg-[#FFFDF7] dark:bg-[#221A16] p-3.5 space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-1.5">
                    <span className="text-xs font-black text-[#7A1A22] dark:text-amber-300 flex items-center gap-1.5">
                      <Smartphone className="w-4 h-4" />
                      <span>{isTa ? 'மொபைல் எண் பலன்' : 'Mobile Number Vibration'}</span>
                    </span>
                    {mobileAnalysis.valid && (
                      <div className="flex flex-wrap items-center gap-1.5">
                        <VerdictBadge compat={mobileAnalysis.compat} isTa={isTa} />
                        <AstroBadge singleDigit={mobileAnalysis.single} dobCompat={mobileAnalysis.compat} astroProfile={globalAstroProfile} isTa={isTa} compact />
                      </div>
                    )}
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

                      {/* Vedic / Lo Shu 2-Digit Adjacent Pair Analysis */}
                      {mobileAnalysis.pairs?.length > 0 && (
                        <div className="pt-2 border-t border-amber-200/60 dark:border-amber-800/40 space-y-1.5">
                          <div className="flex flex-wrap items-center justify-between gap-1 text-[11px]">
                            <span className="font-black text-[#7A1A22] dark:text-amber-300">
                              {isTa ? 'இரட்டை இலக்க ஜோடி பகுப்பாய்வு (2-Digit Pairs)' : 'Adjacent 2-Digit Pair Analysis'}
                            </span>
                            <span className="font-bold text-stone-500">
                              <span className="text-emerald-700 dark:text-emerald-400">{mobileAnalysis.auspiciousPairs.length} {isTa ? 'சுபம்' : 'Good'}</span>
                              {' • '}
                              <span className="text-rose-600 dark:text-rose-400">{mobileAnalysis.cautionPairs.length} {isTa ? 'கவனம்' : 'Caution'}</span>
                            </span>
                          </div>
                          <div className="flex flex-wrap gap-1">
                            {mobileAnalysis.pairs.map((p, idx) => (
                              <span
                                key={`${p.pair}_${idx}`}
                                title={isTa ? p.ta : p.en}
                                className={`px-1.5 py-0.5 rounded border text-[10px] font-mono font-black ${
                                  p.status === 'auspicious'
                                    ? 'bg-emerald-100 text-emerald-800 border-emerald-300 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-700'
                                    : p.status === 'caution'
                                      ? 'bg-rose-100 text-rose-800 border-rose-300 dark:bg-rose-950/60 dark:text-rose-300 dark:border-rose-700'
                                      : 'bg-stone-100 text-stone-600 border-stone-200 dark:bg-stone-900 dark:text-stone-400 dark:border-stone-700'
                                }`}
                              >
                                {p.pair}
                              </span>
                            ))}
                          </div>
                          {(mobileAnalysis.auspiciousPairs.length > 0 || mobileAnalysis.cautionPairs.length > 0) && (
                            <div className="space-y-0.5 text-[10.5px]">
                              {mobileAnalysis.auspiciousPairs.slice(0, 3).map((p, idx) => (
                                <div key={`good_${idx}`} className="text-emerald-800 dark:text-emerald-300">
                                  <strong>✓ {p.pair}:</strong> {isTa ? p.ta : p.en}
                                </div>
                              ))}
                              {mobileAnalysis.cautionPairs.slice(0, 3).map((p, idx) => (
                                <div key={`bad_${idx}`} className="text-rose-700 dark:text-rose-300">
                                  <strong>⚠ {p.pair}:</strong> {isTa ? p.ta : p.en}
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      )}

                      {/* Missing Lo Shu Numbers Supplied by Mobile Number */}
                      {mobileAnalysis.filledMissingNums?.length > 0 && (
                        <div className="p-2 rounded-lg bg-emerald-50/80 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800/60 text-[11px] text-emerald-900 dark:text-emerald-200">
                          <strong>{isTa ? 'லொ ஷு குறைநிறைவு (Lo Shu Gap Fill):' : 'Fills Missing Lo Shu Numbers:'}</strong>{' '}
                          {mobileAnalysis.filledMissingNums.map((m) => `${m.num} (${isTa ? m.planet?.ta : m.planet?.en})`).join(', ')} ✓
                        </div>
                      )}
                    </>
                  ) : (
                    <div className="text-xs text-stone-500 py-3">
                      {isTa ? 'மொபைல் எண்ணை உள்ளிடவும்.' : 'Enter a 10-digit mobile number above to check vibration & digit balance.'}
                    </div>
                  )}
                </div>

                {/* House / Door Analysis Card */}
                <div className="num-avoid-split rounded-xl border border-amber-300 dark:border-amber-700/50 bg-[#FFFDF7] dark:bg-[#221A16] p-3.5 space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-1.5">
                    <span className="text-xs font-black text-[#7A1A22] dark:text-amber-300 flex items-center gap-1.5">
                      <Home className="w-4 h-4" />
                      <span>{isTa ? 'வீடு / கதவு எண் பலன்' : 'House / Door Number Vibration'}</span>
                    </span>
                    {houseAnalysis.valid && (
                      <div className="flex flex-wrap items-center gap-1.5">
                        <VerdictBadge compat={houseAnalysis.compat} isTa={isTa} />
                        <AstroBadge singleDigit={houseAnalysis.single} dobCompat={houseAnalysis.compat} astroProfile={globalAstroProfile} isTa={isTa} compact />
                      </div>
                    )}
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
                    resetNumSessionForNewClient();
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
                    onChange={(e) => syncDobToTabs('partnerA', e.target.value)}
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
                      {partnerAnalysis.aName.single && partnerAnalysis.bName.single ? (
                        <span className={`inline-block px-2 py-0.5 rounded border text-[10px] font-bold ${TONE_BADGE[partnerAnalysis.nameMatch.tone]}`}>
                          {isTa ? partnerAnalysis.nameMatch.labelTa : partnerAnalysis.nameMatch.labelEn} ({partnerAnalysis.nameMatch.score}%)
                        </span>
                      ) : (
                        <span className="inline-block text-[10.5px] font-semibold text-stone-400">
                          {isTa ? 'பெயர்களை உள்ளிடவும்' : 'Enter both names to compare'}
                        </span>
                      )}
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
