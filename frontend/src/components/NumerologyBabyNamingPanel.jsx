import React, { useEffect, useMemo, useState } from 'react';
import {
  Baby,
  Sparkles,
  ShieldAlert,
  ShieldCheck,
  Calendar,
  Wand2,
  Plus,
  Search,
  CheckCircle2,
  AlertTriangle,
  Compass,
  Heart,
  Trash2,
} from 'lucide-react';
import { RASHIS } from '../utils/thirukanithaEngine';
import { RASHIS_KN, NAKSHATRAS_KN } from '../utils/kannadaVedicLabels';
import LocationHierarchyInput from './LocationHierarchyInput';
import {
  VEDIC_BABY_NAMING_27,
  getRasiIdxForNakshatraPada,
  getNakshatraLord,
  getRasiLord,
  evaluateBabyShanti,
  computeNamakaranamDates,
  checkBabyNameSyllableMatch,
  generateSyllableSafeBabyOptimizations,
  getMultiStyleBabyNameRecommendations,
} from '../data/babyNamingData';
import { NAME_STYLE_META } from '../data/nameSuggestionsBank';
import { analyzeChaldeanText } from '../utils/numerologyEngine';

const TONE_BADGE = {
  emerald: 'bg-emerald-100 text-emerald-800 border-emerald-300 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-700',
  amber: 'bg-amber-100 text-amber-800 border-amber-300 dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-700',
  orange: 'bg-orange-100 text-orange-800 border-orange-300 dark:bg-orange-950/50 dark:text-orange-300 dark:border-orange-700',
  rose: 'bg-rose-100 text-rose-800 border-rose-300 dark:bg-rose-950/50 dark:text-rose-300 dark:border-rose-700',
  slate: 'bg-stone-100 text-stone-700 border-stone-300 dark:bg-stone-800 dark:text-stone-300 dark:border-stone-700',
};

export default function NumerologyBabyNamingPanel({
  lang = 'en',
  isTa = false,
  numSystem = 'chaldean',
  mode,
  setMode,
  dob,
  setDob,
  dobTime,
  setDobTime,
  country,
  setCountry,
  stateName,
  setStateName,
  city,
  setCity,
  lat,
  setLat,
  lon,
  setLon,
  utcOffset,
  onLocationChange,
  manualNakIdx,
  setManualNakIdx,
  manualPada,
  setManualPada,
  gender,
  setGender,
  babyName,
  setBabyName,
  babyInitial = '',
  setBabyInitial,
  shortlistedNames = [],
  onToggleShortlist,
  birthProfile,
  astroProfile = null,
  onClear,
  DobAndLoShuPanel,
  VerdictBadge,
  AstroBadge,
  BreakdownChips,
}) {
  const isKn = lang === 'kn';
  const tr = (en, ta, kn) => (isTa ? ta : isKn && kn ? kn : en);

  const [nameScope, setNameScope] = useState('pada'); // 'pada' | 'nakshatra'
  const [nameStyle, setNameStyle] = useState('all'); // 'all' | 'spelling' | 'tamil' | 'sanskrit' | 'stylish' | 'english'
  const [nameSearch, setNameSearch] = useState('');
  const [auspiciousOnly, setAuspiciousOnly] = useState(false);
  const [showAllNames, setShowAllNames] = useState(false);

  const missingMandatoryFields = useMemo(() => {
    if (mode !== 'birth') return [];
    const miss = [];
    if (!dob) miss.push(tr('Date of Birth', 'பிறந்த தேதி'));
    if (!dobTime) miss.push(tr('Birth Time', 'பிறந்த நேரம்'));
    if (!String(city || '').trim()) miss.push(tr('Birth City / Town', 'பிறந்த ஊர்'));
    return miss;
  }, [mode, dob, dobTime, city, isTa, isKn]);

  const birthInputsComplete = mode !== 'birth' || missingMandatoryFields.length === 0;
  const hasVedicResult = (mode === 'birth' && birthInputsComplete && Boolean(birthProfile)) || (mode === 'manual' && manualNakIdx >= 0);
  const activeNakIdx = mode === 'birth' && birthProfile ? birthProfile.nakIdx : Math.max(0, manualNakIdx);
  const activePada = mode === 'birth' && birthProfile ? birthProfile.pada : manualPada;
  const activeRasiIdx = mode === 'birth' && birthProfile
    ? birthProfile.rasiIdx
    : getRasiIdxForNakshatraPada(activeNakIdx, activePada);

  const nakObj = VEDIC_BABY_NAMING_27[activeNakIdx] || VEDIC_BABY_NAMING_27[0];
  const activePadaObj = nakObj.padas[activePada - 1] || nakObj.padas[0];
  const nakLord = getNakshatraLord(activeNakIdx);
  const rasiLord = getRasiLord(activeRasiIdx);
  const rasiObj = RASHIS[activeRasiIdx] || RASHIS[0];
  const lagnaObj = birthProfile ? RASHIS[birthProfile.lagnaIdx] : null;

  const shantiCheck = useMemo(
    () => evaluateBabyShanti(activeNakIdx, activePada, mode === 'birth' ? birthProfile : null),
    [activeNakIdx, activePada, mode, birthProfile]
  );

  const namakaranamDates = useMemo(
    () => (dob ? computeNamakaranamDates(dob, lat || 13.0827, lon || 80.2707, utcOffset ?? 5.5) : []),
    [dob, lat, lon, utcOffset]
  );

  const nameAnalysis = useMemo(
    () => analyzeChaldeanText(babyName, dob, numSystem),
    [babyName, dob, numSystem]
  );

  const fullBabyNameWithInitial = useMemo(() => {
    const ini = String(babyInitial || '').trim();
    const nm = String(babyName || '').trim();
    if (!ini || !nm) return '';
    return `${ini} ${nm}`;
  }, [babyInitial, babyName]);

  const fullBabyAnalysis = useMemo(
    () => (fullBabyNameWithInitial ? analyzeChaldeanText(fullBabyNameWithInitial, dob, numSystem) : null),
    [fullBabyNameWithInitial, dob, numSystem]
  );

  const shortlistRows = useMemo(() => {
    const ini = String(babyInitial || '').trim();
    return (shortlistedNames || []).map((entry) => {
      const nm = typeof entry === 'string' ? entry : entry.name;
      const meta = typeof entry === 'object' ? entry : {};
      const callingRes = analyzeChaldeanText(nm, dob, numSystem);
      const withInitRes = ini ? analyzeChaldeanText(`${ini} ${nm}`, dob, numSystem) : null;
      const syl = hasVedicResult ? checkBabyNameSyllableMatch(nm, activeNakIdx, activePada) : null;
      return {
        name: nm,
        meaningEn: meta.meaningEn || '',
        meaningTa: meta.meaningTa || '',
        gender: meta.gender || '',
        callingRes,
        withInitRes,
        fullDisplay: ini ? `${ini} ${nm}` : nm,
        syl,
      };
    });
  }, [shortlistedNames, babyInitial, dob, numSystem, hasVedicResult, activeNakIdx, activePada]);

  const isNameShortlisted = (nm) =>
    (shortlistedNames || []).some((item) => (typeof item === 'string' ? item : item.name).toLowerCase() === String(nm || '').trim().toLowerCase());

  const syllableCheck = useMemo(
    () => (hasVedicResult ? checkBabyNameSyllableMatch(babyName, activeNakIdx, activePada) : { status: 'empty', tone: 'slate', labelEn: '', labelTa: '' }),
    [hasVedicResult, babyName, activeNakIdx, activePada]
  );

  const babyOptimizations = useMemo(
    () => generateSyllableSafeBabyOptimizations(babyName, dob, activeNakIdx, activePada, numSystem, astroProfile),
    [babyName, dob, activeNakIdx, activePada, numSystem, astroProfile]
  );

  const multiStyleBabyRecs = useMemo(() => {
    if (!hasVedicResult) {
      return { items: [], counts: { all: 0, spelling: 0, tamil: 0, sanskrit: 0, stylish: 0, english: 0 } };
    }
    return getMultiStyleBabyNameRecommendations({
      nakIdx: activeNakIdx,
      activePada,
      gender,
      scope: nameScope,
      dob,
      system: numSystem,
      filterText: nameSearch,
      astroProfile,
      style: nameStyle,
      baseName: babyName,
      initial: babyInitial,
      auspiciousOnly,
    });
  }, [hasVedicResult, activeNakIdx, activePada, gender, nameScope, dob, numSystem, nameSearch, astroProfile, nameStyle, babyName, babyInitial, auspiciousOnly]);

  useEffect(() => {
    setShowAllNames(false);
  }, [activeNakIdx, activePada, gender, nameScope, nameStyle, nameSearch, auspiciousOnly]);

  const displayedSuggestions = multiStyleBabyRecs.items;
  const visibleSuggestions = nameStyle === 'all' || showAllNames ? displayedSuggestions : displayedSuggestions.slice(0, 18);

  const nakDisplayName = isTa ? nakObj.ta : isKn ? (NAKSHATRAS_KN[activeNakIdx] || nakObj.en) : nakObj.en;
  const rasiDisplayName = isTa ? rasiObj?.ta : isKn ? (RASHIS_KN[activeRasiIdx] || rasiObj?.en) : rasiObj?.en;
  const lagnaDisplayName = lagnaObj ? (isTa ? lagnaObj.ta : isKn ? (RASHIS_KN[birthProfile.lagnaIdx] || lagnaObj.en) : lagnaObj.en) : '—';

  return (
    <div className="space-y-3.5 print:space-y-2">
      {/* INPUTS CARD (Screen Only) */}
      <div className="print:hidden rounded-2xl border border-amber-900/15 dark:border-amber-500/20 bg-white dark:bg-[#1A1512] p-3.5 sm:p-4 space-y-3.5 shadow-sm">
        {/* Top Row: Mode Toggle + Gender Toggle + Clear */}
        <div className="flex flex-wrap items-center justify-between gap-2.5 pb-3 border-b border-amber-200/60 dark:border-amber-800/40">
          <div className="inline-flex rounded-xl bg-amber-50 dark:bg-stone-900 p-1 border border-amber-200 dark:border-stone-700">
            <button
              type="button"
              onClick={() => setMode('birth')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer transition-colors ${
                mode === 'birth' ? 'bg-[#7A1A22] text-amber-100 shadow-2xs' : 'text-stone-700 dark:text-stone-300'
              }`}
            >
              {tr('By Birth Date, Time & Place', 'பிறந்த தேதி, நேரம் & ஊர்')}
            </button>
            <button
              type="button"
              onClick={() => setMode('manual')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer transition-colors ${
                mode === 'manual' ? 'bg-[#7A1A22] text-amber-100 shadow-2xs' : 'text-stone-700 dark:text-stone-300'
              }`}
            >
              {tr('By Nakshatra & Pada', 'நட்சத்திரம் & பாதம் தேர்வு')}
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex rounded-xl bg-stone-100 dark:bg-stone-900 p-1 border border-stone-200 dark:border-stone-700">
              {[
                { id: 'all', en: 'All', ta: 'அனைத்தும்' },
                { id: 'boy', en: 'Baby Boy', ta: 'ஆண்' },
                { id: 'girl', en: 'Baby Girl', ta: 'பெண்' },
              ].map((g) => (
                <button
                  key={g.id}
                  type="button"
                  onClick={() => setGender(g.id)}
                  className={`px-2.5 py-1 rounded-lg text-xs font-bold cursor-pointer transition-colors ${
                    gender === g.id
                      ? g.id === 'boy'
                        ? 'bg-indigo-600 text-white'
                        : g.id === 'girl'
                          ? 'bg-rose-600 text-white'
                          : 'bg-[#7A1A22] text-amber-100'
                      : 'text-stone-700 dark:text-stone-300'
                  }`}
                >
                  {isTa ? g.ta : g.en}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={onClear}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-amber-100/90 dark:bg-amber-900/40 text-xs font-bold text-[#7A1A22] dark:text-amber-300 hover:bg-amber-200 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{tr('New', 'புதியது')}</span>
            </button>
          </div>
        </div>

        {/* Mode-specific Birth / Nakshatra Inputs */}
        {mode === 'birth' ? (
          <div className="space-y-3 text-xs">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <div>
                <label className="block font-bold text-stone-600 dark:text-stone-400 mb-1">
                  {tr('Baby Date of Birth', 'குழந்தை பிறந்த தேதி')} <span className="text-rose-600">*</span>
                </label>
                <input
                  type="date"
                  required
                  value={dob}
                  onChange={(e) => setDob(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-amber-300 dark:border-stone-700 bg-amber-50/40 dark:bg-stone-900 font-semibold text-sm"
                />
              </div>
              <div>
                <label className="block font-bold text-stone-600 dark:text-stone-400 mb-1">
                  {tr('Birth Time', 'பிறந்த நேரம்')} <span className="text-rose-600">*</span>
                </label>
                <input
                  type="time"
                  required
                  value={dobTime}
                  onChange={(e) => setDobTime(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-amber-300 dark:border-stone-700 bg-amber-50/40 dark:bg-stone-900 font-semibold text-sm"
                />
              </div>
              <div>
                <label className="block font-bold text-stone-600 dark:text-stone-400 mb-1">Lat</label>
                <input
                  type="number"
                  step="0.01"
                  value={lat}
                  placeholder="13.08"
                  onChange={(e) => setLat(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 font-mono font-bold text-sm"
                />
              </div>
              <div>
                <label className="block font-bold text-stone-600 dark:text-stone-400 mb-1">Lon</label>
                <input
                  type="number"
                  step="0.01"
                  value={lon}
                  placeholder="80.27"
                  onChange={(e) => setLon(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 font-mono font-bold text-sm"
                />
              </div>
            </div>
            <LocationHierarchyInput
              country={country}
              setCountry={setCountry}
              state={stateName}
              setState={setStateName}
              city={city}
              setCity={setCity}
              onLocationChange={onLocationChange}
              required={true}
              theme="amber"
              labelCountry={tr('Country', 'நாடு')}
              labelState={tr('State / Province', 'மாநிலம்')}
              labelCity={tr('Birth City / Town *', 'பிறந்த ஊர் *')}
            />
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
            <div>
              <label className="block font-bold text-stone-600 dark:text-stone-400 mb-1">
                {tr('Select Janma Nakshatra', 'ஜென்ம நட்சத்திரம் தேர்வு செய்க')}
              </label>
              <select
                value={manualNakIdx}
                onChange={(e) => setManualNakIdx(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-xl border border-amber-300 dark:border-stone-700 bg-amber-50/40 dark:bg-stone-900 font-bold text-sm cursor-pointer"
              >
                <option value={-1}>{tr('-- Select Nakshatra --', '-- நட்சத்திரம் தேர்வு செய்க --')}</option>
                {VEDIC_BABY_NAMING_27.map((n) => (
                  <option key={n.idx} value={n.idx}>
                    {n.idx + 1}. {isTa ? n.ta : isKn ? (NAKSHATRAS_KN[n.idx] || n.en) : n.en}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block font-bold text-stone-600 dark:text-stone-400 mb-1">
                {tr('Select Pada (1–4)', 'பாதம் தேர்வு செய்க (1–4)')}
              </label>
              <select
                value={manualPada}
                onChange={(e) => setManualPada(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-xl border border-amber-300 dark:border-stone-700 bg-amber-50/40 dark:bg-stone-900 font-bold text-sm cursor-pointer"
              >
                {[1, 2, 3, 4].map((p) => (
                  <option key={p} value={p}>
                    {isTa ? `${p}-ம் பாதம்` : isKn ? `ಪಾದ ${p}` : `Pada ${p}`}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block font-bold text-stone-600 dark:text-stone-400 mb-1">
                {tr('Baby DOB (Optional — for Numerology Score)', 'பிறந்த தேதி (எண் கணிதப் பொருத்தத்திற்கு)')}
              </label>
              <input
                type="date"
                value={dob}
                onChange={(e) => setDob(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 font-semibold text-sm"
              />
            </div>
          </div>
        )}

        {/* Live Baby Name Input, Father's Initial & Spelling Tester */}
        <div className="pt-2 border-t border-amber-200/60 dark:border-amber-800/40 grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
          <div className="sm:col-span-2">
            <label className="block text-xs font-bold text-stone-600 dark:text-stone-400 mb-1">
              {tr("Father's Initial", 'தந்தை முதலெழுத்து')}
            </label>
            <input
              type="text"
              maxLength={8}
              value={babyInitial}
              onChange={(e) => setBabyInitial && setBabyInitial(e.target.value.toUpperCase())}
              placeholder="e.g. R / S K"
              className="w-full px-3 py-2 rounded-xl border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 text-sm font-black uppercase text-[#7A1A22] dark:text-amber-300"
            />
          </div>
          <div className="sm:col-span-5">
            <label className="block text-xs font-bold text-stone-600 dark:text-stone-400 mb-1">
              {tr('Baby Name to Check / Optimize (or click any suggestion)', 'சரிபார்க்க வேண்டிய குழந்தைப் பெயர் (அல்லது கீழே தேர்ந்தெடுக்கவும்)')}
            </label>
            <input
              type="text"
              value={babyName}
              onChange={(e) => setBabyName(e.target.value)}
              placeholder={hasVedicResult
                ? (isTa ? `எ.கா. ${activePadaObj.boys[0]?.name} / ${activePadaObj.girls[0]?.name}` : `e.g. ${activePadaObj.boys[0]?.name} or ${activePadaObj.girls[0]?.name}`)
                : (isTa ? 'குழந்தைப் பெயர் உள்ளிடவும்...' : 'Type baby name to test...')}
              className="w-full px-3.5 py-2 rounded-xl border-2 border-amber-400 dark:border-amber-600 bg-[#FFFDF7] dark:bg-stone-900 text-sm font-black text-[#7A1A22] dark:text-amber-300"
            />
          </div>
          <div className="sm:col-span-5 flex flex-wrap items-center gap-2 min-h-[38px]">
            {babyName.trim() && onToggleShortlist && (
              <button
                type="button"
                onClick={() => onToggleShortlist({ name: babyName.trim(), gender: gender === 'all' ? '' : gender })}
                className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl border text-xs font-black cursor-pointer transition-colors ${
                  isNameShortlisted(babyName)
                    ? 'bg-rose-600 text-white border-rose-600'
                    : 'bg-white dark:bg-stone-900 text-[#7A1A22] dark:text-amber-300 border-amber-300 dark:border-amber-700 hover:bg-amber-50'
                }`}
              >
                <Heart className={`w-3.5 h-3.5 ${isNameShortlisted(babyName) ? 'fill-current' : ''}`} />
                <span>{isNameShortlisted(babyName) ? tr('Shortlisted ✓', 'பட்டியலில் ✓') : tr('+ Shortlist', '+ பட்டியலிடு')}</span>
              </button>
            )}
            {babyName.trim() && hasVedicResult && syllableCheck.status !== 'empty' ? (
              <span className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border text-xs font-bold ${TONE_BADGE[syllableCheck.tone]}`}>
                {syllableCheck.status === 'exact_pada' ? <CheckCircle2 className="w-3.5 h-3.5 shrink-0" /> : <AlertTriangle className="w-3.5 h-3.5 shrink-0" />}
                <span>{isTa ? syllableCheck.labelTa : syllableCheck.labelEn}</span>
              </span>
            ) : hasVedicResult ? (
              <span className="text-xs font-semibold text-stone-500 dark:text-stone-400">
                {tr('Active Pada Syllable:', 'பாத நாம எழுத்து:')}{' '}
                <strong data-no-translate="true" className="text-[#7A1A22] dark:text-amber-300">
                  {isTa ? `${activePadaObj.ta} (${activePadaObj.en})` : `${activePadaObj.en} (${activePadaObj.ta})`}
                </strong>
              </span>
            ) : null}
          </div>
        </div>
      </div>

      {/* MANDATORY FIELDS PROMPT (Birth Mode) OR EMPTY PROMPT (Manual Mode) */}
      {((mode === 'birth' && missingMandatoryFields.length > 0) || (mode === 'manual' && !hasVedicResult && !dob && !babyName.trim())) && (
        <div className="print:hidden rounded-2xl border border-dashed border-amber-300 dark:border-amber-700 bg-white dark:bg-[#1A1512] p-5 text-center space-y-2">
          <Baby className="w-7 h-7 text-amber-600 mx-auto" />
          <p className="text-sm font-black text-[#7A1A22] dark:text-amber-300">
            {tr('Vedic Baby Naming & Numerology', 'குழந்தை பெயர் சூட்டல் & எண் கணிதம்')}
          </p>
          <p className="text-xs text-stone-600 dark:text-stone-400 max-w-xl mx-auto">
            {mode === 'birth'
              ? tr(
                  'Enter Date of Birth, Birth Time, and Birth City / Town to calculate exact Nakshatra, Pada, horoscope suitability, and baby name suggestions.',
                  'துல்லியமான நட்சத்திரம், பாதம், ஜாதகப் பொருத்தம் மற்றும் குழந்தைப் பெயர் பரிந்துரைகளைப் பெற பிறந்த தேதி, பிறந்த நேரம் மற்றும் பிறந்த ஊரை உள்ளிடவும்.'
                )
              : tr(
                  'Select a Nakshatra and Pada above (plus optional Date of Birth) to view starting syllables, Shanti guidance, and name suggestions.',
                  'நட்சத்திரம் மற்றும் பாதத்தைத் தேர்வு செய்து நாம எழுத்துக்கள், சாந்தி விவரம் மற்றும் பெயர் பரிந்துரைகளைப் பாருங்கள்.'
                )}
          </p>
          {mode === 'birth' && missingMandatoryFields.length > 0 && (
            <div className="flex flex-wrap items-center justify-center gap-1.5 pt-1">
              <span className="text-[11px] font-bold text-stone-500 dark:text-stone-400">
                {tr('Required:', 'அவசியம்:')}
              </span>
              {missingMandatoryFields.map((field) => (
                <span
                  key={field}
                  className="px-2 py-0.5 rounded-full bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-[11px] font-bold text-rose-700 dark:text-rose-300"
                >
                  {field} *
                </span>
              ))}
            </div>
          )}
        </div>
      )}

      {/* 1. VEDIC NAKSHATRA, PADA, EXACT SPLIT-RASI & STARTING SYLLABLE CARD */}
      {hasVedicResult && (
        <div className="num-avoid-split rounded-2xl border border-amber-300 dark:border-amber-800/60 bg-gradient-to-br from-amber-50 via-[#FFFDF8] to-amber-50 dark:from-[#231B16] dark:via-[#1E1815] dark:to-[#231B16] p-3.5 sm:p-4 shadow-xs space-y-3">
          <div className="num-kpi-4 grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs">
            <div className="num-kpi-card bg-white/95 dark:bg-stone-900/70 rounded-xl p-3 border border-amber-200/80 dark:border-stone-700">
              <div className="text-[10px] font-bold uppercase text-amber-800 dark:text-amber-400">
                {tr('Janma Nakshatra', 'ஜென்ம நட்சத்திரம்', 'ಜನ್ಮ ನಕ್ಷತ್ರ')}
              </div>
              <div className="text-sm sm:text-base font-black text-[#7A1A22] dark:text-amber-200 mt-0.5">
                {nakDisplayName}
              </div>
              <div className="text-[10px] text-stone-500 dark:text-stone-400 mt-0.5">
                {tr('Lord:', 'அதிபதி:')} <strong>{isTa ? nakLord.ta : nakLord.en}</strong>
              </div>
            </div>

            <div className="num-kpi-card bg-white/95 dark:bg-stone-900/70 rounded-xl p-3 border border-amber-200/80 dark:border-stone-700">
              <div className="text-[10px] font-bold uppercase text-amber-800 dark:text-amber-400">
                {tr('Nakshatra Pada', 'நட்சத்திர பாதம்', 'ನಕ್ಷತ್ರ ಪಾದ')}
              </div>
              <div className="text-sm sm:text-base font-black text-indigo-800 dark:text-indigo-300 mt-0.5">
                {isTa ? `${activePada}-ம் பாதம்` : isKn ? `ಪಾದ ${activePada}` : `Pada ${activePada}`}
              </div>
              {mode === 'birth' && birthProfile && (
                <div className="text-[10px] text-stone-500 dark:text-stone-400 mt-0.5">
                  {tr('Lagna:', 'லக்னம்:')} <strong>{lagnaDisplayName}</strong>
                </div>
              )}
            </div>

            <div className="num-kpi-card bg-white/95 dark:bg-stone-900/70 rounded-xl p-3 border border-amber-200/80 dark:border-stone-700">
              <div className="text-[10px] font-bold uppercase text-amber-800 dark:text-amber-400">
                {tr('Janma Rasi', 'ஜென்ம ராசி', 'ಜನ್ಮ ರಾಶಿ')}
              </div>
              <div className="text-sm sm:text-base font-black text-stone-900 dark:text-stone-100 mt-0.5">
                {rasiDisplayName}
              </div>
              <div className="text-[10px] text-stone-500 dark:text-stone-400 mt-0.5">
                {tr('Lord:', 'அதிபதி:')} <strong>{isTa ? rasiLord.ta : rasiLord.en}</strong>
              </div>
            </div>

            <div className="num-kpi-card bg-emerald-50 dark:bg-emerald-950/40 rounded-xl p-3 border border-emerald-300 dark:border-emerald-700">
              <div className="text-[10px] font-bold uppercase text-emerald-800 dark:text-emerald-300">
                {tr('Auspicious Syllable', 'பெயர் முதல் எழுத்து', 'ಶುಭ ನಾಮಾಕ್ಷರ')}
              </div>
              <div data-no-translate="true" className="text-base sm:text-lg font-black text-emerald-800 dark:text-emerald-200 mt-0.5">
                {isTa ? `${activePadaObj.ta} (${activePadaObj.en})` : isKn ? activePadaObj.en : `${activePadaObj.en} (${activePadaObj.ta})`}
              </div>
              <div className="text-[10px] text-emerald-700 dark:text-emerald-300/90 mt-0.5">
                {tr('Pada', 'பாதம்')} {activePada} {tr('Namakshara', 'நாமாட்சரம்')}
              </div>
            </div>
          </div>

          {/* Birth Metadata Bar (Tithi, Tamil Date, Birth Dasha Balance) */}
          {mode === 'birth' && birthProfile && (
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 px-3 py-2 rounded-xl bg-white/80 dark:bg-stone-900/60 border border-amber-200/70 dark:border-stone-700 text-[11px] text-stone-700 dark:text-stone-300">
              {birthProfile.tithiNameEn && (
                <span>
                  <strong className="text-[#7A1A22] dark:text-amber-300">{tr('Birth Tithi:', 'பிறந்த திதி:')}</strong>{' '}
                  {isTa ? birthProfile.tithiNameTa : birthProfile.tithiNameEn}
                </span>
              )}
              {birthProfile.tamilDate?.textEn && (
                <span>
                  <strong className="text-[#7A1A22] dark:text-amber-300">{tr('Tamil Date:', 'தமிழ் தேதி:')}</strong>{' '}
                  {isTa ? birthProfile.tamilDate.textTa : birthProfile.tamilDate.textEn}
                </span>
              )}
              {birthProfile.dashaBalanceEn && (
                <span>
                  <strong className="text-[#7A1A22] dark:text-amber-300">{tr('Dasha Balance:', 'திசை இருப்பு:')}</strong>{' '}
                  {isTa ? birthProfile.dashaBalanceTa : birthProfile.dashaBalanceEn}
                </span>
              )}
            </div>
          )}

          {/* All 4 Padas Strip */}
          <div className="space-y-1.5">
            <div className="text-[11px] font-bold uppercase tracking-wider text-amber-900 dark:text-amber-300">
              {isTa
                ? `${nakObj.ta} — 4 பாதங்களின் நாம எழுத்துக்கள் & ராசி`
                : isKn
                  ? `${NAKSHATRAS_KN[activeNakIdx] || nakObj.en} — 4 ಪಾದಗಳ ಶುಭ ಅಕ್ಷರಗಳು`
                  : `All 4 Padas of ${nakObj.en} (Syllables & Exact Rasi)`}
            </div>
            <div className="num-kpi-4 grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
              {nakObj.padas.map((pObj) => {
                const isSel = pObj.pada === activePada;
                const pRasiIdx = getRasiIdxForNakshatraPada(activeNakIdx, pObj.pada);
                const pRasiLabel = isTa ? RASHIS[pRasiIdx]?.ta : RASHIS[pRasiIdx]?.en;
                const InteractiveTag = mode === 'manual' ? 'button' : 'div';
                return (
                  <InteractiveTag
                    key={pObj.pada}
                    type={mode === 'manual' ? 'button' : undefined}
                    onClick={mode === 'manual' ? () => setManualPada(pObj.pada) : undefined}
                    className={`rounded-xl px-3 py-2 border text-left transition-all ${
                      mode === 'manual' ? 'allow-print cursor-pointer' : ''
                    } ${
                      isSel
                        ? 'bn-pada-active bg-[#7A1A22] text-white border-[#7A1A22] font-black shadow-2xs'
                        : 'bg-white/85 dark:bg-stone-900/60 border-amber-200 dark:border-stone-700 text-stone-800 dark:text-stone-200 font-semibold hover:border-amber-400'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1.5">
                      <span className="shrink-0 whitespace-nowrap">
                        {isTa ? `பாதம் ${pObj.pada}` : isKn ? `ಪಾದ ${pObj.pada}` : `Pada ${pObj.pada}`}
                      </span>
                      <span data-no-translate="true" className="font-black text-right leading-tight">
                        {isTa ? `${pObj.ta} (${pObj.en})` : isKn ? pObj.en : `${pObj.en} (${pObj.ta})`}
                      </span>
                    </div>
                    <div className={`text-[10px] mt-0.5 ${isSel ? 'text-amber-200' : 'text-stone-500 dark:text-stone-400'}`}>
                      {pRasiLabel}
                    </div>
                  </InteractiveTag>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* 2. DOB NUMEROLOGY, ASTRO-NUMEROLOGY SCORECARD & LO SHU GRID (Once mandatory Birth fields are complete, or whenever DOB is provided in manual mode) */}
      {dob && birthInputsComplete && <DobAndLoShuPanel dob={dob} isTa={isTa} defaultGender={gender === 'girl' ? 'female' : 'male'} astroProfile={astroProfile} />}

      {/* 3. LIVE BABY NAME NUMEROLOGY EVALUATION + SYLLABLE-SAFE SPELLING OPTIMIZER */}
      {babyName.trim() && (
        <div className="num-avoid-split rounded-2xl border border-amber-300 dark:border-amber-700/60 bg-[#FFFDF7] dark:bg-[#221A16] p-3.5 sm:p-4 space-y-3 shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="text-[11px] font-bold uppercase tracking-wider text-stone-500 dark:text-stone-400">
                {numSystem === 'pythagorean'
                  ? tr('Pythagorean Baby Name Analysis', 'பைதாகரஸ் குழந்தைப் பெயர் பகுப்பாய்வு')
                  : tr('Chaldean Baby Name Analysis', 'சால்டியன் குழந்தைப் பெயர் பகுப்பாய்வு')}
              </div>
              <div className="flex flex-wrap items-center gap-2 mt-0.5">
                <span data-no-translate="true" translate="no" className="notranslate text-base font-black text-[#7A1A22] dark:text-amber-300">
                  {babyName.trim()}
                </span>
                {hasVedicResult && syllableCheck.status !== 'empty' && (
                  <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full border text-[10px] font-black ${TONE_BADGE[syllableCheck.tone]}`}>
                    {isTa ? syllableCheck.labelTa : syllableCheck.labelEn}
                  </span>
                )}
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-3 py-1 rounded-lg bg-[#7A1A22] text-amber-100 text-sm font-black">
                {nameAnalysis.compound} → {nameAnalysis.single} ({isTa ? nameAnalysis.planet?.ta : nameAnalysis.planet?.en})
              </span>
              <VerdictBadge compat={nameAnalysis.compat} isTa={isTa} />
              {AstroBadge && (
                <AstroBadge
                  singleDigit={nameAnalysis.single}
                  dobCompat={nameAnalysis.compat}
                  astroProfile={astroProfile}
                  isTa={isTa}
                />
              )}
            </div>
          </div>

          <BreakdownChips breakdown={nameAnalysis.breakdown} />

          {/* Calling Name vs Full Name (with Father's Initial) Split */}
          {fullBabyAnalysis && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
              <div className="p-2.5 rounded-xl bg-white dark:bg-stone-900/70 border border-amber-200 dark:border-stone-700 flex flex-wrap items-center justify-between gap-2 text-xs">
                <div>
                  <div className="text-[10px] font-bold uppercase text-stone-500">{tr('Calling Name Only', 'அழைப்புப் பெயர் மட்டும்')}</div>
                  <div data-no-translate="true" translate="no" className="notranslate font-black text-[#7A1A22] dark:text-amber-300">
                    {babyName.trim()} → {nameAnalysis.compound}/{nameAnalysis.single} ({isTa ? nameAnalysis.planet?.ta : nameAnalysis.planet?.en})
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-1">
                  <span className={`px-2 py-0.5 rounded-full border text-[10px] font-black shrink-0 ${TONE_BADGE[nameAnalysis.compat.tone]}`}>
                    {nameAnalysis.compat.score}%
                  </span>
                  {AstroBadge && (
                    <AstroBadge
                      singleDigit={nameAnalysis.single}
                      dobCompat={nameAnalysis.compat}
                      astroProfile={astroProfile}
                      isTa={isTa}
                      compact
                    />
                  )}
                </div>
              </div>
              <div className="p-2.5 rounded-xl bg-amber-50/70 dark:bg-amber-950/30 border border-amber-400/80 dark:border-amber-700 flex flex-wrap items-center justify-between gap-2 text-xs">
                <div>
                  <div className="text-[10px] font-bold uppercase text-amber-800 dark:text-amber-300">{tr('Full Name (with Initial)', 'முழுப் பெயர் (முதலெழுத்துடன்)')}</div>
                  <div data-no-translate="true" translate="no" className="notranslate font-black text-[#7A1A22] dark:text-amber-200">
                    {fullBabyNameWithInitial} → {fullBabyAnalysis.compound}/{fullBabyAnalysis.single} ({isTa ? fullBabyAnalysis.planet?.ta : fullBabyAnalysis.planet?.en})
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-1">
                  <span className={`px-2 py-0.5 rounded-full border text-[10px] font-black shrink-0 ${TONE_BADGE[fullBabyAnalysis.compat.tone]}`}>
                    {fullBabyAnalysis.compat.score}%
                  </span>
                  {AstroBadge && (
                    <AstroBadge
                      singleDigit={fullBabyAnalysis.single}
                      dobCompat={fullBabyAnalysis.compat}
                      astroProfile={astroProfile}
                      isTa={isTa}
                      compact
                    />
                  )}
                </div>
              </div>
            </div>
          )}

          <div className="num-grid-3 grid grid-cols-3 gap-2 pt-1 text-xs">
            <div className="p-2 rounded-lg bg-white dark:bg-stone-900/60 border border-stone-200/80 dark:border-stone-800">
              <span className="text-stone-500">{tr('First Letter:', 'முதல் எழுத்து:')}</span>{' '}
              <strong className="text-[#7A1A22] dark:text-amber-300">
                {nameAnalysis.firstLetter || '-'} ({nameAnalysis.firstLetterVal})
              </strong>
            </div>
            <div className="p-2 rounded-lg bg-white dark:bg-stone-900/60 border border-stone-200/80 dark:border-stone-800">
              <span className="text-stone-500">{tr('Soul Urge (Vowels):', 'உயிர் (Vowels):')}</span>{' '}
              <strong className="text-[#7A1A22] dark:text-amber-300">{nameAnalysis.soulUrge || '-'}</strong>
            </div>
            <div className="p-2 rounded-lg bg-white dark:bg-stone-900/60 border border-stone-200/80 dark:border-stone-800">
              <span className="text-stone-500">{tr('Personality:', 'மெய் (Consonants):')}</span>{' '}
              <strong className="text-[#7A1A22] dark:text-amber-300">{nameAnalysis.personality || '-'}</strong>
            </div>
          </div>

          <div className="text-xs text-stone-700 dark:text-stone-300 leading-relaxed pt-1 border-t border-amber-200/60 dark:border-amber-800/40">
            <strong className="text-[#7A1A22] dark:text-amber-300">
              {isTa
                ? `எண் ${nameAnalysis.compound} பலன் (${nameAnalysis.compoundMeta.ta}): `
                : `Compound ${nameAnalysis.compound} Meaning (${nameAnalysis.compoundMeta.rating}): `}
            </strong>
            {isTa ? nameAnalysis.compoundMeta.taDesc : nameAnalysis.compoundMeta.en}
          </div>

          {(nameAnalysis.masterMeta || nameAnalysis.karmicMeta) && (
            <div className="flex flex-wrap gap-2 text-[11px] font-bold">
              {nameAnalysis.masterMeta && (
                <span className="px-2.5 py-1 rounded-lg bg-indigo-50 dark:bg-indigo-950/40 border border-indigo-300 dark:border-indigo-700 text-indigo-800 dark:text-indigo-200">
                  ★ {isTa ? nameAnalysis.masterMeta.ta : nameAnalysis.masterMeta.en}
                </span>
              )}
              {nameAnalysis.karmicMeta && (
                <span className="px-2.5 py-1 rounded-lg bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-700 text-amber-900 dark:text-amber-200">
                  ⚠ {isTa ? nameAnalysis.karmicMeta.ta : nameAnalysis.karmicMeta.en}
                </span>
              )}
            </div>
          )}

          {/* Syllable-Safe Auto Spelling Optimizer */}
          {babyOptimizations.length > 0 && (
            <div className="pt-2 border-t border-amber-200/60 dark:border-amber-800/40 space-y-1.5">
              <div className="text-xs font-black text-[#7A1A22] dark:text-amber-300 flex items-center gap-1.5">
                <Wand2 className="w-3.5 h-3.5" />
                <span>
                  {tr(
                    'Auspicious Spelling Optimizations (Preserves Starting Syllable)',
                    'அதிர்ஷ்ட எழுத்துத் திருத்தப் பரிந்துரைகள் (முதல் எழுத்து மாறாமல்)'
                  )}
                </span>
              </div>
              <div className="flex flex-wrap gap-2">
                {babyOptimizations.map((opt) => (
                  <button
                    key={opt.name}
                    type="button"
                    onClick={() => setBabyName(opt.name)}
                    className="allow-print num-pill-btn px-2.5 py-1.5 rounded-lg border border-emerald-300 dark:border-emerald-700 bg-emerald-50/80 dark:bg-emerald-950/30 text-xs font-bold text-emerald-900 dark:text-emerald-200 hover:bg-emerald-100 cursor-pointer"
                  >
                    {opt.astroCheck?.tier === 'double_match' ? '★ ' : ''}
                    <span data-no-translate="true" translate="no" className="notranslate">{opt.name}</span>{' '}
                    <span className="font-mono text-[11px]">({opt.compound}/{opt.single} • {opt.compat.score}%)</span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* 3B. BABY NAME SHORTLIST & FAMILY COMPARISON TABLE */}
      {shortlistRows.length > 0 && (
        <div className={`num-panel-card ${shortlistRows.length <= 10 ? 'num-avoid-split' : 'num-allow-split'} rounded-2xl border border-rose-300/80 dark:border-rose-800/60 bg-white dark:bg-[#1A1512] overflow-hidden print:overflow-visible shadow-sm`}>
          <div className="num-section-bar px-3.5 py-2.5 bg-rose-50/80 dark:bg-rose-950/30 border-b border-rose-200/80 dark:border-rose-800/50 flex items-center justify-between gap-2">
            <span className="text-xs sm:text-sm font-black text-[#7A1A22] dark:text-amber-300 flex items-center gap-1.5">
              <Heart className="w-4 h-4 text-rose-600 fill-rose-600" />
              <span>
                {tr(`Shortlisted Baby Names for Family Comparison (${shortlistRows.length})`, `குடும்பத் தேர்வுக்கான குழந்தைப் பெயர் பட்டியல் (${shortlistRows.length})`)}
              </span>
            </span>
            <span className="print:hidden text-[10px] font-bold text-stone-500">
              {tr('Included in A4 Print & WhatsApp Share', 'A4 அச்சு & வாட்ஸ்அப்பில் இடம்பெறும்')}
            </span>
          </div>
          <div className="overflow-x-auto print:overflow-visible">
            <table className="w-full text-xs border-collapse">
              <thead>
                <tr className="bg-stone-50 dark:bg-stone-900/60 border-b border-stone-200 dark:border-stone-800 text-left text-[#7A1A22] dark:text-amber-300 font-bold">
                  <th className="py-2 px-2.5">{tr('Name', 'பெயர்')}</th>
                  {babyInitial.trim() && <th className="py-2 px-2.5">{tr('With Initial', 'முதலெழுத்துடன்')}</th>}
                  <th className="py-2 px-2.5 text-center">{tr('Calling No.', 'பெயர் எண்')}</th>
                  {babyInitial.trim() && <th className="py-2 px-2.5 text-center">{tr('Full No.', 'முழு எண்')}</th>}
                  <th className="py-2 px-2.5">{tr('Syllable', 'எழுத்து')}</th>
                  <th className="py-2 px-2.5">{tr('Harmony', 'பொருத்தம்')}</th>
                  {astroProfile?.valid && <th className="py-2 px-2.5">{tr('Horoscope', 'ஜாதகம்')}</th>}
                  <th className="py-2 px-2.5">{tr('Meaning', 'பொருள்')}</th>
                  <th className="py-2 px-2 text-right print:hidden"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-200 dark:divide-stone-800">
                {shortlistRows.map((row) => (
                  <tr key={row.name} className="hover:bg-amber-50/40 dark:hover:bg-stone-900/40">
                    <td className="py-2 px-2.5 font-black text-[#7A1A22] dark:text-amber-300">
                      <button
                        type="button"
                        onClick={() => setBabyName(row.name)}
                        className="allow-print hover:underline cursor-pointer text-left"
                      >
                        <span data-no-translate="true" translate="no" className="notranslate">{row.name}</span>
                      </button>
                    </td>
                    {babyInitial.trim() && (
                      <td data-no-translate="true" translate="no" className="notranslate py-2 px-2.5 font-bold text-stone-800 dark:text-stone-200">
                        {row.fullDisplay}
                      </td>
                    )}
                    <td className="py-2 px-2.5 text-center font-mono font-bold">
                      {row.callingRes.compound}/{row.callingRes.single} ({isTa ? row.callingRes.planet?.ta : row.callingRes.planet?.en})
                    </td>
                    {babyInitial.trim() && (
                      <td className="py-2 px-2.5 text-center font-mono font-bold">
                        {row.withInitRes ? `${row.withInitRes.compound}/${row.withInitRes.single} (${row.withInitRes.compat.score}%)` : '—'}
                      </td>
                    )}
                    <td className="py-2 px-2.5 text-[11px] font-bold">
                      {row.syl?.status === 'exact_pada'
                        ? <span className="text-emerald-700 dark:text-emerald-400">{tr('Pada Match ✓', 'பாதம் ✓')}</span>
                        : row.syl?.status === 'same_nakshatra'
                          ? <span className="text-amber-700 dark:text-amber-400">{tr('Star Match', 'நட்சத்திரம்')}</span>
                          : <span className="text-stone-500">{tr('Custom', 'தனி')}</span>}
                    </td>
                    <td className="py-2 px-2.5">
                      <span className={`inline-flex px-2 py-0.5 rounded-full border text-[10px] font-bold ${TONE_BADGE[row.callingRes.compat.tone]}`}>
                        {row.callingRes.compat.score}%
                      </span>
                    </td>
                    {astroProfile?.valid && (
                      <td className="py-2 px-2.5">
                        {AstroBadge && (
                          <AstroBadge
                            singleDigit={row.callingRes.single}
                            dobCompat={row.callingRes.compat}
                            astroProfile={astroProfile}
                            isTa={isTa}
                            compact
                          />
                        )}
                      </td>
                    )}
                    <td className="py-2 px-2.5 text-[11px] text-stone-600 dark:text-stone-400">
                      {isTa ? (row.meaningTa || '—') : (row.meaningEn || '—')}
                    </td>
                    <td className="py-2 px-2 text-right print:hidden">
                      {onToggleShortlist && (
                        <button
                          type="button"
                          onClick={() => onToggleShortlist({ name: row.name })}
                          className="text-stone-400 hover:text-rose-600 cursor-pointer"
                          title={tr('Remove from shortlist', 'பட்டியலிலிருந்து நீக்கு')}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 4. AUTHENTIC 108-PADA CURATED BABY NAMES (RANKED BY DOB NUMEROLOGY) */}
      {hasVedicResult && (
        <div className="num-allow-split rounded-2xl border border-amber-900/15 dark:border-amber-500/20 bg-white dark:bg-[#1A1512] p-3.5 sm:p-4 space-y-3 shadow-sm">
          <div className="num-allow-split-hdr flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-xs sm:text-sm font-black text-[#7A1A22] dark:text-amber-300 flex flex-wrap items-center gap-1.5">
                <Sparkles className="w-4 h-4 text-amber-600 shrink-0" />
                <span>
                  {tr(
                    `Baby Name Suggestions for ${nakDisplayName} Pada ${activePada} (${activePadaObj.en})`,
                    `${nakDisplayName} ${activePada}-ம் பாதம் (${activePadaObj.ta}) குழந்தைப் பெயர் பரிந்துரைகள்`
                  )}
                </span>
              </h2>
              <p className="text-[11px] text-stone-500 dark:text-stone-400">
                {astroProfile?.valid
                  ? tr(
                      'Ranked by Nakshatra Pada, birth date, and horoscope suitability.',
                      'நட்சத்திர பாதம், பிறந்த தேதி மற்றும் ஜாதகத்திற்கு ஏற்ப வரிசைப்படுத்தப்பட்டவை.'
                    )
                  : dob
                    ? tr(
                        'Ranked by birth date numerology compatibility.',
                        'பிறந்த தேதி எண் கணிதப் பொருத்தப்படி வரிசைப்படுத்தப்பட்டவை.'
                      )
                    : tr(
                        'Select any name to view its full numerology breakdown.',
                        'விரிவான எண் கணித ஆய்விற்கு எந்தப் பெயரையும் தேர்ந்தெடுக்கவும்.'
                      )}
              </p>
            </div>

            <div className="print:hidden flex flex-wrap items-center gap-2">
              {(dob || astroProfile?.valid) && (
                <button
                  type="button"
                  onClick={() => setAuspiciousOnly((v) => !v)}
                  className={`px-2.5 py-1 rounded-lg border text-[11px] font-bold cursor-pointer transition-colors ${
                    auspiciousOnly
                      ? 'bg-[#7A1A22] text-amber-100 border-[#7A1A22]'
                      : 'bg-white dark:bg-stone-900 text-stone-700 dark:text-stone-300 border-stone-300 dark:border-stone-700 hover:border-amber-400'
                  }`}
                >
                  {tr('Favorable Only', 'சுப பெயர்கள் மட்டும்')}
                </button>
              )}
              <div className="inline-flex rounded-lg bg-stone-100 dark:bg-stone-900 p-0.5 border border-stone-200 dark:border-stone-700 text-[11px]">
                <button
                  type="button"
                  onClick={() => setNameScope('pada')}
                  className={`px-2.5 py-1 rounded-md font-bold cursor-pointer ${
                    nameScope === 'pada' ? 'bg-[#7A1A22] text-amber-100' : 'text-stone-600 dark:text-stone-400'
                  }`}
                >
                  {tr(`Pada ${activePada} Only`, `பாதம் ${activePada} மட்டும்`)}
                </button>
                <button
                  type="button"
                  onClick={() => setNameScope('nakshatra')}
                  className={`px-2.5 py-1 rounded-md font-bold cursor-pointer ${
                    nameScope === 'nakshatra' ? 'bg-[#7A1A22] text-amber-100' : 'text-stone-600 dark:text-stone-400'
                  }`}
                >
                  {tr('All 4 Padas', '4 பாதங்களும்')}
                </button>
              </div>
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-stone-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={nameSearch}
                  onChange={(e) => setNameSearch(e.target.value)}
                  placeholder={tr('Filter names...', 'பெயர் தேடு...')}
                  className="pl-7 pr-2.5 py-1 rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 text-xs w-36"
                />
              </div>
            </div>
          </div>

          {/* 5-Category Style Filter Pills (Matching Personal Name Check) */}
          <div className="print:hidden flex flex-wrap gap-1.5">
            {[
              { id: 'all', en: 'All Best', ta: 'சிறந்தவை அனைத்தும்' },
              { id: 'spelling', en: 'Spelling Fixes', ta: 'எழுத்துத் திருத்தம்' },
              { id: 'tamil', en: 'Tamil', ta: 'தமிழ் பெயர்கள்' },
              { id: 'sanskrit', en: 'Sanskrit / Vedic', ta: 'சமஸ்கிருதம்' },
              { id: 'stylish', en: 'Stylish / Modern', ta: 'நவீன பெயர்கள்' },
              { id: 'english', en: 'English / Global', ta: 'ஆங்கில பெயர்கள்' },
            ].map((cat) => {
              const active = nameStyle === cat.id;
              const cnt = multiStyleBabyRecs.counts[cat.id] ?? 0;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setNameStyle(cat.id)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-black border transition-all cursor-pointer inline-flex items-center gap-1.5 ${
                    active
                      ? 'bg-[#7A1A22] text-amber-100 border-[#7A1A22] shadow-2xs'
                      : 'bg-white dark:bg-stone-900 text-stone-700 dark:text-stone-300 border-amber-200 dark:border-stone-700 hover:border-amber-400'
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

          {displayedSuggestions.length === 0 ? (
            <div className="text-xs text-stone-500 text-center py-3">
              {nameStyle === 'spelling' && !babyName.trim()
                ? tr('Type a baby name above to generate syllable-safe spelling suggestions.', 'எழுத்துத் திருத்தப் பரிந்துரைகளுக்கு மேலே குழந்தைப் பெயரை உள்ளிடவும்.')
                : auspiciousOnly
                  ? tr('No favorable names match this category. Turn off "Favorable Only" or switch category / "All 4 Padas".', 'இந்தப் பிரிவில் சுப பெயர்கள் குறைவு. "சுப பெயர்கள் மட்டும்" என்பதை அணைக்கவும் அல்லது பிற பிரிவைப் பார்க்கவும்.')
                  : tr('No names in this category for the current filter. Try another style tab or switch to "All 4 Padas".', 'இந்தப் பிரிவில் பொருந்தும் பெயர்கள் இல்லை — பிற பிரிவுகளைப் பார்க்கவும்.')}
            </div>
          ) : (
            <div className="space-y-2.5">
            <div className="num-grid-3 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
              {visibleSuggestions.map((s) => {
                const isSelected = babyName.trim().toLowerCase() === s.name.toLowerCase();
                const isStarred = isNameShortlisted(s.name);
                const sm = NAME_STYLE_META[s.style] || NAME_STYLE_META.sanskrit;
                return (
                  <div
                    key={`${s.style}_${s.name}_${s.gender}_${s.pada}`}
                    onClick={() => setBabyName(s.name)}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setBabyName(s.name); } }}
                    className={`text-left p-2.5 rounded-xl border transition-all cursor-pointer space-y-1 ${
                      isSelected
                        ? 'border-[#7A1A22] bg-amber-50 dark:bg-amber-950/40 ring-1 ring-[#7A1A22]/40'
                        : 'border-stone-200 dark:border-stone-700 hover:border-amber-400 dark:hover:border-amber-500 bg-[#FFFDF7] dark:bg-stone-900/60'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1.5">
                      <div className="flex items-center gap-1.5 min-w-0">
                        <span data-no-translate="true" translate="no" className="notranslate font-black text-sm text-[#7A1A22] dark:text-amber-300 truncate">
                          {s.name}
                        </span>
                        <span className={`px-1.5 py-0.5 rounded border text-[9px] font-black shrink-0 ${sm.badgeClass}`}>
                          {isTa ? sm.ta : sm.en}
                        </span>
                        {s.gender && (
                          <span className={`text-[9px] px-1.5 py-0.5 rounded font-bold shrink-0 ${
                            s.gender === 'boy'
                              ? 'bg-indigo-100 text-indigo-800 dark:bg-indigo-950/60 dark:text-indigo-300'
                              : 'bg-rose-100 text-rose-800 dark:bg-rose-950/60 dark:text-rose-300'
                          }`}>
                            {s.gender === 'boy' ? (isTa ? 'ஆண்' : 'Boy') : (isTa ? 'பெண்' : 'Girl')}
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <span className={`text-[10px] px-1.5 py-0.5 rounded-full border font-bold ${TONE_BADGE[s.compat.tone]}`}>
                          {s.compound}/{s.single}{dob ? ` • ${s.compat.score}%` : ''}
                        </span>
                        {onToggleShortlist && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onToggleShortlist({ name: s.name, gender: s.gender, meaningEn: s.meaningEn, meaningTa: s.meaningTa });
                            }}
                            title={isStarred ? tr('Remove from shortlist', 'பட்டியலிலிருந்து நீக்கு') : tr('Add to shortlist', 'பட்டியலில் சேர்')}
                            className={`print:hidden p-1 rounded-md border transition-colors cursor-pointer ${
                              isStarred
                                ? 'bg-rose-600 text-white border-rose-600'
                                : 'bg-white dark:bg-stone-800 text-stone-400 hover:text-rose-600 border-stone-200 dark:border-stone-700'
                            }`}
                          >
                            <Heart className={`w-3 h-3 ${isStarred ? 'fill-current' : ''}`} />
                          </button>
                        )}
                      </div>
                    </div>
                    <div className="text-[11px] text-stone-600 dark:text-stone-400 flex items-center justify-between gap-1">
                      <span className="truncate print:whitespace-normal print:overflow-visible print:text-clip">{isTa ? s.meaningTa : s.meaningEn}</span>
                      <span className="text-[10px] font-semibold text-stone-500 shrink-0">
                        {isTa ? s.planet?.ta : s.planet?.en}
                      </span>
                    </div>
                    {s.astroCheck && AstroBadge && (
                      <div className="pt-0.5">
                        <AstroBadge precomputed={s.astroCheck} isTa={isTa} compact />
                      </div>
                    )}
                    {s.withInitialRes && (
                      <div className="text-[10px] font-semibold text-stone-500 dark:text-stone-400 pt-0.5 border-t border-stone-100 dark:border-stone-800 flex items-center justify-between">
                        <span>{isTa ? `${babyInitial.trim()} உடன்:` : `With ${babyInitial.trim()}:`}</span>
                        <span className={`font-mono font-bold ${s.withInitialRes.compat.score >= 80 ? 'text-emerald-700 dark:text-emerald-400' : 'text-amber-700 dark:text-amber-400'}`}>
                          {s.withInitialRes.compound}/{s.withInitialRes.single} ({s.withInitialRes.compat.score}%)
                        </span>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
            {nameStyle !== 'all' && displayedSuggestions.length > 18 && (
              <div className="print:hidden flex justify-center pt-1">
                <button
                  type="button"
                  onClick={() => setShowAllNames((v) => !v)}
                  className="px-4 py-1.5 rounded-xl border border-amber-300 dark:border-amber-700 bg-amber-50/90 dark:bg-amber-950/40 text-xs font-black text-[#7A1A22] dark:text-amber-300 hover:bg-amber-100 cursor-pointer transition-colors"
                >
                  {showAllNames
                    ? tr('Show Top 18 Names ▲', 'முதல் 18 பெயர்களை மட்டும் காட்டு ▲')
                    : tr(`Show All ${displayedSuggestions.length} Names (+${displayedSuggestions.length - 18} more) ▼`, `அனைத்து ${displayedSuggestions.length} பெயர்களையும் காட்டு (+${displayedSuggestions.length - 18}) ▼`)}
                </button>
              </div>
            )}
            </div>
          )}
        </div>
      )}

      {/* 5. NAKSHATRA DOSHA, GANDANTA & BIRTH TITHI SHANTI CHECK */}
      {hasVedicResult && (
        <div
          className={`num-avoid-split rounded-2xl p-3.5 sm:p-4 border shadow-xs space-y-1.5 ${
            shantiCheck.hasDosha || shantiCheck.hasTithiDosha
              ? 'bg-rose-50/70 dark:bg-rose-950/20 border-rose-200 dark:border-rose-800/60'
              : 'bg-emerald-50/70 dark:bg-emerald-950/20 border-emerald-200 dark:border-emerald-800/60'
          }`}
        >
          <div className="flex items-center gap-2 text-xs sm:text-sm font-black">
            {shantiCheck.hasDosha || shantiCheck.hasTithiDosha ? (
              <>
                <ShieldAlert className="w-4 h-4 text-rose-600 shrink-0" />
                <span className="text-rose-900 dark:text-rose-200">
                  {shantiCheck.hasDosha
                    ? (isTa ? shantiCheck.titleTa : shantiCheck.titleEn)
                    : tr('Birth Tithi Shanti Note', 'பிறந்த திதி சாந்தி குறிப்பு')}
                </span>
              </>
            ) : (
              <>
                <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                <span className="text-emerald-900 dark:text-emerald-200">
                  {tr('No Nakshatra Dosha — Auspicious Birth Star', 'நட்சத்திர தோஷம் இல்லை — சுப நட்சத்திரம்')}
                </span>
              </>
            )}
          </div>

          <p className="text-xs text-stone-700 dark:text-stone-300 leading-relaxed">
            {shantiCheck.hasDosha
              ? (isTa ? shantiCheck.descTa : shantiCheck.descEn)
              : tr(
                  `${nakObj.en} Pada ${activePada} is free from Gandanta / Moola / Ashlesha / Jyeshtha Nakshatra Dosha. Standard Punyahavachanam & Kuladeivam prayer is sufficient.`,
                  `${nakObj.ta} ${activePada}-ம் பாதம் கண்டாந்த / மூலம் / ஆயில்யம் / கேட்டை நட்சத்திர தோஷம் அற்ற சுப நட்சத்திரமாகும். சாதாரண புண்யாஹவாசனம் மற்றும் குலதெய்வ வழிபாடு போதுமானது.`
                )}
          </p>

          {shantiCheck.hasTithiDosha && (
            <p className="text-xs font-semibold text-rose-800 dark:text-rose-300 pt-1 border-t border-rose-200/70 dark:border-rose-800/50">
              {isTa
                ? `குறிப்பு: பிறந்த திதி (${shantiCheck.tithiTa}) என்பதால், பெயர் சூட்டும் முன் எளிய திதி சாந்தி / நவக்கிரக வழிபாடு செய்வது நன்று.`
                : `Note: Birth falls on ${shantiCheck.tithiEn}. Performing a simple Tithi Shanti & Navagraha Archana before Namakaranam is auspicious.`}
            </p>
          )}
        </div>
      )}

      {/* 6. LIVE PANCHANGAM-VERIFIED NAMAKARANAM MUHURTHAM GUIDE */}
      {hasVedicResult && (
        <div className="num-avoid-split rounded-2xl border border-amber-200/80 dark:border-stone-700 bg-white dark:bg-[#1E1815] p-3.5 sm:p-4 shadow-xs space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-amber-100 dark:border-stone-800 pb-2">
            <h3 className="text-xs sm:text-sm font-black text-[#7A1A22] dark:text-amber-300 uppercase tracking-wider flex items-center gap-2">
              <Calendar className="w-4 h-4 text-amber-600" />
              <span>{tr('Namakaranam Muhurtham (Naming Ceremony Guide)', 'நாமகரண முகூர்த்தம் (பெயர் சூட்டு விழா வழிகாட்டி)')}</span>
            </h3>
            {namakaranamDates.length > 0 && (
              <span className="text-[10px] font-bold text-stone-500 dark:text-stone-400 flex items-center gap-1">
                <Compass className="w-3 h-3" />
                {tr('Live Thirukanitha Weekday, Star & Tithi Verified', 'திருக்கணித கிழமை, நட்சத்திரம் & திதி சரிபார்க்கப்பட்டது')}
              </span>
            )}
          </div>

          {namakaranamDates.length > 0 && (
            <div className="num-grid-3 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 text-xs">
              {namakaranamDates.map((item) => (
                <div
                  key={item.day}
                  className="bg-amber-50/60 dark:bg-stone-900/60 border border-amber-200/80 dark:border-stone-700 rounded-xl p-2.5 space-y-1"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-stone-800 dark:text-stone-200">{isTa ? item.labelTa : item.labelEn}</span>
                    <span className="font-mono font-black text-[#7A1A22] dark:text-amber-300 shrink-0">{item.date}</span>
                  </div>
                  <div className="flex items-center justify-between gap-1.5 text-[10px] text-stone-600 dark:text-stone-400">
                    <span className="truncate">
                      {isTa ? `${item.weekdayTa} • ${item.starTa}` : `${item.weekdayEn} • ${item.starEn}`}
                    </span>
                    <span
                      className={`px-1.5 py-0.5 rounded font-black shrink-0 ${
                        item.quality === 'best'
                          ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
                          : item.quality === 'good'
                            ? 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300'
                            : 'bg-rose-100 text-rose-800 dark:bg-rose-950/60 dark:text-rose-300'
                      }`}
                    >
                      {isTa ? item.badgeTa : item.badgeEn}
                    </span>
                  </div>
                  {item.tithiEn && (
                    <div className="text-[10px] text-stone-500 dark:text-stone-400 truncate">
                      {isTa ? item.tithiTa : item.tithiEn}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}

          <div className="num-grid-3 grid grid-cols-1 md:grid-cols-3 gap-2.5 text-xs">
            <div className="bg-emerald-50/60 dark:bg-emerald-950/20 border border-emerald-200 dark:border-emerald-800/50 rounded-xl p-2.5 space-y-1">
              <div className="font-bold text-emerald-900 dark:text-emerald-200">{tr('Auspicious Weekdays', 'உகந்த கிழமைகள்')}</div>
              <p className="text-stone-700 dark:text-stone-300 text-[11px]">
                {tr('Monday, Wednesday, Thursday, and Friday (morning Abhijit or Subha Hora).', 'திங்கள், புதன், வியாழன் மற்றும் வெள்ளி (காலை சுப ஹோரை).')}
              </p>
            </div>
            <div className="bg-amber-50/60 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-800/50 rounded-xl p-2.5 space-y-1">
              <div className="font-bold text-amber-900 dark:text-amber-200">{tr('Auspicious Stars', 'உகந்த நட்சத்திரங்கள்')}</div>
              <p className="text-stone-700 dark:text-stone-300 text-[11px]">
                {tr('Ashwini, Rohini, Mrigashira, Punarvasu, Pushya, Uttara, Hasta, Chitra, Swati, Anuradha, Shravana, Dhanishta, Revati.', 'அஸ்வினி, ரோகிணி, மிருகசீரிஷம், புனர்பூசம், பூசம், உத்திரம், ஹஸ்தம், சித்திரை, சுவாதி, அனுஷம், திருவோணம், அவிட்டம், ரேவதி.')}
              </p>
            </div>
            <div className="bg-rose-50/60 dark:bg-rose-950/20 border border-rose-200 dark:border-rose-800/50 rounded-xl p-2.5 space-y-1">
              <div className="font-bold text-rose-900 dark:text-rose-200">{tr('Avoid These Tithis', 'தவிர்க்க வேண்டிய திதிகள்')}</div>
              <p className="text-stone-700 dark:text-stone-300 text-[11px]">
                {tr('Amavasai, Chaturthi (4), Navami (9), Chaturdashi (14), and Rikta / Ashtami days.', 'அமாவாசை, சதுர்த்தி (4), நவமி (9), சதுர்த்தசி (14) மற்றும் அஷ்டமி திதிகள்.')}
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
