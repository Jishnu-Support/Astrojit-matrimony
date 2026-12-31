import React, { useMemo, useState } from 'react';
import {
  Sparkles, Home, CheckCircle2, AlertTriangle, Calendar, Clock,
  Compass, TrendingUp, ShieldAlert, UserCheck, RotateCcw, ChevronDown, ChevronUp,
} from 'lucide-react';
import { calculateThirukanithaHoroscope } from '../utils/thirukanithaEngine';
import { getRasiName } from '../utils/vastuManaiyadiEngine';
import {
  computeHouseConstructionYogam,
  computeAstronomicalConstructionTiming,
} from '../utils/houseConstructionYogamEngine';
import GlobalCitySearchInput from './GlobalCitySearchInput';

const TIER_STYLES = {
  excellent: {
    banner: 'from-emerald-950 via-emerald-900 to-teal-900 border-emerald-500/40',
    badge: 'bg-emerald-400/20 text-emerald-100 border-emerald-300/40',
    scoreColor: 'text-emerald-200',
  },
  good: {
    banner: 'from-teal-950 via-emerald-900 to-amber-950 border-emerald-500/40',
    badge: 'bg-emerald-400/20 text-emerald-100 border-emerald-300/40',
    scoreColor: 'text-amber-200',
  },
  moderate: {
    banner: 'from-amber-950 via-stone-900 to-amber-900 border-amber-500/40',
    badge: 'bg-amber-400/20 text-amber-100 border-amber-300/40',
    scoreColor: 'text-amber-200',
  },
  caution: {
    banner: 'from-rose-950 via-stone-900 to-amber-950 border-rose-500/40',
    badge: 'bg-rose-400/20 text-rose-100 border-rose-300/40',
    scoreColor: 'text-rose-200',
  },
};

export default function VastuConstructionYogamSection({
  horoscope,
  birthData,
  ownerRasi = 0,
  ownerName = '',
  lang = 'en',
  onNavigate,
}) {
  const isTa = lang === 'ta';

  // Optional inline Owner / Spouse Birth Quick-Check (allows checking/comparing inside Vastu)
  const [showQuickCheck, setShowQuickCheck] = useState(false);
  const [quickForm, setQuickForm] = useState({
    name: '',
    dob: '',
    dobTime: '09:00',
    cityText: 'Chennai, Tamil Nadu, India',
    lat: 13.0827,
    lon: 80.2707,
    utcOffset: 5.5,
  });
  const [quickError, setQuickError] = useState('');
  const [customResult, setCustomResult] = useState(null); // { horoscope, birthData }

  const activeHoroscope = customResult?.horoscope || horoscope || null;
  const activeBirthData = customResult?.birthData || birthData || null;
  const isUsingCustom = Boolean(customResult?.horoscope);

  // Resolved owner Rasi & Nakshatra (prioritize active chart if loaded, else Vastu Owner Rasi dropdown)
  const effectiveRasiIdx = useMemo(() => {
    if (isUsingCustom && activeHoroscope) {
      return (
        activeHoroscope.summary?.rasiIndex ??
        activeHoroscope.planets?.find((p) => p.id === 'moon')?.rasi ??
        0
      );
    }
    if (ownerRasi !== '' && ownerRasi !== null && ownerRasi !== undefined && Number.isFinite(Number(ownerRasi))) {
      return Number(ownerRasi);
    }
    return (
      activeHoroscope?.summary?.rasiIndex ??
      activeHoroscope?.planets?.find((p) => p.id === 'moon')?.rasi ??
      0
    );
  }, [isUsingCustom, activeHoroscope, ownerRasi]);

  const effectiveNakIdx = useMemo(() => {
    if (!activeHoroscope) return -1;
    const chartMoonRasi =
      activeHoroscope.summary?.rasiIndex ??
      activeHoroscope.planets?.find((p) => p.id === 'moon')?.rasi;
    // Use exact Nakshatra when the Owner Rasi matches the active horoscope
    if (chartMoonRasi === effectiveRasiIdx) {
      return activeHoroscope.summary?.nakshatraIndex ?? -1;
    }
    return -1;
  }, [activeHoroscope, effectiveRasiIdx]);

  const yogam = useMemo(
    () => (activeHoroscope ? computeHouseConstructionYogam(activeHoroscope, activeBirthData || {}) : null),
    [activeHoroscope, activeBirthData]
  );

  const timing = useMemo(
    () =>
      computeAstronomicalConstructionTiming({
        ownerRasiIdx: effectiveRasiIdx,
        ownerNakIdx: effectiveNakIdx,
        lat: Number(activeBirthData?.lat) || 13.0827,
        lon: Number(activeBirthData?.lon) || 80.2707,
        utcOffset: Number.isFinite(Number(activeBirthData?.utcOffset)) ? Number(activeBirthData.utcOffset) : 5.5,
      }),
    [effectiveRasiIdx, effectiveNakIdx, activeBirthData]
  );

  const handleRunQuickCheck = (e) => {
    e.preventDefault();
    setQuickError('');
    if (!quickForm.dob) {
      setQuickError(isTa ? 'பிறந்த தேதியை உள்ளிடவும்.' : 'Please enter Date of Birth.');
      return;
    }
    try {
      const payload = {
        name: (quickForm.name || '').trim() || (isTa ? 'உரிமையாளர்' : 'Property Owner'),
        dob: quickForm.dob,
        dobTime: quickForm.dobTime || '09:00',
        placeName: quickForm.cityText || 'Chennai',
        lat: Number(quickForm.lat) || 13.0827,
        lon: Number(quickForm.lon) || 80.2707,
        utcOffset: Number.isFinite(Number(quickForm.utcOffset)) ? Number(quickForm.utcOffset) : 5.5,
      };
      const calc = calculateThirukanithaHoroscope(payload);
      setCustomResult({ horoscope: calc, birthData: payload });
      setShowQuickCheck(false);
    } catch {
      setQuickError(
        isTa
          ? 'ஜாதகக் கணக்கீட்டில் பிழை. தேதி மற்றும் நேரத்தைச் சரிபார்க்கவும்.'
          : 'Unable to calculate chart. Please verify date and time.'
      );
    }
  };

  const displayOwnerLabel =
    (isUsingCustom ? activeBirthData?.name : (ownerName || activeBirthData?.name || yogam?.ownerName || '')) || '';
  const tierStyle = TIER_STYLES[yogam?.verdictTier || 'good'] || TIER_STYLES.good;

  return (
    <div className="space-y-3 print:space-y-2.5">
      {/* Section 3.8 Header Card */}
      <div className="vs-sec-head bg-white dark:bg-[#1E1815] border border-amber-200/90 dark:border-amber-800/40 rounded-2xl p-4 print:p-3 space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <Home className="w-4 h-4 text-amber-600 shrink-0" />
            <h4 className="font-black text-slate-900 dark:text-stone-100 text-xs sm:text-sm leading-snug">
              {isTa
                ? `3.8 வீடு கட்டும் யோகம் & கட்டுமானம் தொடங்க சிறந்த காலம் (${getRasiName(effectiveRasiIdx, 'ta')})`
                : `3.8 House Construction Yogam & Best Time to Construct (${getRasiName(effectiveRasiIdx, lang)})`}
            </h4>
          </div>

          <div className="no-print flex flex-wrap items-center gap-1.5">
            {isUsingCustom && (
              <button
                type="button"
                onClick={() => setCustomResult(null)}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-stone-100 hover:bg-stone-200 dark:bg-stone-800 dark:hover:bg-stone-700 text-stone-700 dark:text-stone-200 text-[10px] font-bold cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" />
                {isTa ? 'முதன்மை ஜாதகத்திற்குத் திரும்பு' : 'Reset to Active Chart'}
              </button>
            )}
            <button
              type="button"
              onClick={() => setShowQuickCheck((v) => !v)}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-amber-300 dark:border-amber-700 bg-amber-50 hover:bg-amber-100 dark:bg-amber-950/40 text-amber-900 dark:text-amber-200 text-[10px] font-bold cursor-pointer"
            >
              <UserCheck className="w-3 h-3" />
              {activeHoroscope
                ? (isTa ? 'துணைவர் / வேறு ஜாதகம் சரிபார்க்க' : 'Check Spouse / Another Owner')
                : (isTa ? 'பிறந்த விவரம் உள்ளிட்டு யோகம் காண்க' : 'Enter Birth Details for Yogam')}
              {showQuickCheck ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
            </button>
            {onNavigate && (
              <button
                type="button"
                onClick={() => onNavigate('muhurtham')}
                className="px-2.5 py-1 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-[10px] font-bold cursor-pointer"
              >
                {isTa ? 'முழு முகூர்த்தம் காண்க →' : 'Open Full Muhurtham Finder →'}
              </button>
            )}
          </div>
        </div>

        {/* Inline Optional Owner / Spouse Birth Quick-Check Form */}
        {showQuickCheck && (
          <form
            onSubmit={handleRunQuickCheck}
            className="no-print p-3 rounded-xl bg-amber-50/70 dark:bg-stone-900/80 border border-amber-200 dark:border-amber-800/50 space-y-2.5"
          >
            <div className="text-[11px] font-bold text-amber-900 dark:text-amber-200">
              {isTa
                ? 'உரிமையாளர் அல்லது வாழ்க்கைத் துணைவரின் பிறந்த விவரத்தை உள்ளிட்டு வீடு கட்டும் யோகத்தை உடனே சரிபார்க்கவும் (வாஸ்து பக்கத்தை விட்டு வெளியேறாமல்):'
                : 'Check or compare House Construction Yogam for the plot owner or spouse directly inside Vastu:'}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
              <div>
                <label className="block text-[10px] font-bold text-slate-600 dark:text-stone-300 mb-0.5">
                  {isTa ? 'உரிமையாளர் / துணைவர் பெயர்' : 'Owner / Spouse Name'}
                </label>
                <input
                  type="text"
                  value={quickForm.name}
                  onChange={(e) => setQuickForm((f) => ({ ...f, name: e.target.value }))}
                  placeholder={isTa ? 'எ.கா. பிரியா / கார்த்திக்' : 'e.g. Priya / Karthik'}
                  className="w-full px-2.5 py-1.5 rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-950 text-xs text-slate-900 dark:text-stone-100"
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold text-slate-600 dark:text-stone-300 mb-0.5">
                  {isTa ? 'பிறந்த தேதி (DOB) *' : 'Date of Birth (DOB) *'}
                </label>
                <input
                  type="date"
                  required
                  value={quickForm.dob}
                  onChange={(e) => setQuickForm((f) => ({ ...f, dob: e.target.value }))}
                  className="w-full px-2.5 py-1.5 rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-950 text-xs text-slate-900 dark:text-stone-100"
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold text-slate-600 dark:text-stone-300 mb-0.5">
                  {isTa ? 'பிறந்த நேரம்' : 'Birth Time'}
                </label>
                <input
                  type="time"
                  value={quickForm.dobTime}
                  onChange={(e) => setQuickForm((f) => ({ ...f, dobTime: e.target.value }))}
                  className="w-full px-2.5 py-1.5 rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-950 text-xs text-slate-900 dark:text-stone-100"
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold text-slate-600 dark:text-stone-300 mb-0.5">
                  {isTa ? 'பிறந்த ஊர்' : 'Birth City'}
                </label>
                <GlobalCitySearchInput
                  value={quickForm.cityText}
                  onChangeText={(txt) => setQuickForm((f) => ({ ...f, cityText: txt }))}
                  onSelectCity={(c) =>
                    setQuickForm((f) => ({
                      ...f,
                      cityText: c.displayName || c.name,
                      lat: c.lat,
                      lon: c.lon,
                      utcOffset: c.utcOffset,
                    }))
                  }
                  accent="amber"
                  showCoordBadge={false}
                  lang={lang}
                  placeholder={isTa ? 'நகரம் தேடு...' : 'Search city...'}
                  inputClassName="!py-1.5 !text-xs !rounded-lg"
                />
              </div>
            </div>
            {quickError && <div className="text-[11px] font-bold text-rose-600">{quickError}</div>}
            <div className="flex items-center gap-2">
              <button
                type="submit"
                className="px-3 py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-[11px] font-black cursor-pointer"
              >
                {isTa ? 'வீடு கட்டும் யோகம் கணக்கிடு' : 'Calculate House Construction Yogam'}
              </button>
              <button
                type="button"
                onClick={() => setShowQuickCheck(false)}
                className="px-2.5 py-1.5 rounded-lg border border-stone-300 dark:border-stone-700 text-slate-600 dark:text-stone-300 text-[11px] font-bold cursor-pointer"
              >
                {isTa ? 'மூடு' : 'Close'}
              </button>
            </div>
          </form>
        )}

        {/* PART A: Horoscope-Based House Construction Yogam Hero (when chart is available) */}
        {yogam ? (
          <div className={`vs-avoid-split rounded-xl bg-gradient-to-br ${tierStyle.banner} text-white p-3.5 print:p-3 border space-y-2.5`}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="space-y-0.5 min-w-0">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className={`px-2 py-0.5 rounded-full text-[9.5px] font-black uppercase tracking-wide border ${tierStyle.badge}`}>
                    {isTa ? 'ஜாதக வீடு கட்டும் யோகம் (4H • D4 • செவ்வாய் • சுக்கிரன்)' : 'Horoscope Griha & Bhoomi Yogam (4H • D4 • Mars • Venus)'}
                  </span>
                  {displayOwnerLabel && (
                    <span className="px-2 py-0.5 rounded-full text-[9.5px] font-bold bg-white/15 text-amber-100">
                      {displayOwnerLabel}
                    </span>
                  )}
                </div>
                <div className="text-sm sm:text-base font-black text-white leading-snug">
                  {isTa ? yogam.verdictTa : yogam.verdictEn}
                </div>
              </div>
              <div className="text-right shrink-0">
                <div className="text-[9px] uppercase tracking-wider text-white/75 font-bold">
                  {isTa ? 'யோக மதிப்பெண்' : 'Yogam Score'}
                </div>
                <div className={`text-2xl font-black leading-none ${tierStyle.scoreColor}`}>
                  {yogam.yogamScore}%
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 vs-print-grid-4 gap-2">
              <div className="p-2 rounded-lg bg-white/10 border border-white/15">
                <div className="text-[9px] uppercase font-bold text-white/70">
                  {isTa ? '4-ம் வீடு & அதிபதி' : '4th House & Lord'}
                </div>
                <div className="text-[11px] font-black text-white mt-0.5">
                  {isTa
                    ? `${yogam.h4RasiTa} • ${yogam.h4LordTa} (${yogam.h4LordHouse}H)`
                    : `${yogam.h4RasiEn} • ${yogam.h4LordEn} (${yogam.h4LordHouse}H)`}
                </div>
                <div className="text-[9.5px] text-amber-200 font-bold">
                  {isTa ? `4H பரல்: ${yogam.h4Bindus} SAV` : `4H SAV: ${yogam.h4Bindus} Bindus`}
                </div>
              </div>
              <div className="p-2 rounded-lg bg-white/10 border border-white/15">
                <div className="text-[9px] uppercase font-bold text-white/70">
                  {isTa ? 'D4 சதுர்த்தாம்ச பலம்' : 'D4 Chaturthamsa'}
                </div>
                <div className="text-[11px] font-black text-white mt-0.5">
                  {yogam.d4Score}% ({isTa ? yogam.d4LagnaTa : yogam.d4LagnaEn})
                </div>
                <div className="text-[9.5px] text-emerald-200 font-bold">
                  {isTa ? `D4 4L: ${yogam.d4H4LordTa} (${yogam.d4L4House}H)` : `D4 4L: ${yogam.d4H4LordEn} (${yogam.d4L4House}H)`}
                </div>
              </div>
              <div className="p-2 rounded-lg bg-white/10 border border-white/15">
                <div className="text-[9px] uppercase font-bold text-white/70">
                  {isTa ? 'பூமிகாரகன் செவ்வாய்' : 'Bhoomi Karaka Mars'}
                </div>
                <div className="text-[11px] font-black text-white mt-0.5">{yogam.marsStrength}%</div>
                <div className="text-[9.5px] text-white/80">
                  {isTa ? 'நிலம் & கட்டுமான ஆற்றல்' : 'Land & Self-Build Drive'}
                </div>
              </div>
              <div className="p-2 rounded-lg bg-white/10 border border-white/15">
                <div className="text-[9px] uppercase font-bold text-white/70">
                  {isTa ? 'கிரக காரகன் சுக்கிரன்' : 'Griha Karaka Venus'}
                </div>
                <div className="text-[11px] font-black text-white mt-0.5">{yogam.venusStrength}%</div>
                <div className="text-[9.5px] text-white/80">
                  {isTa ? 'வீட்டு சுகம் & அழகு' : 'Comfort & Ready-Home Ease'}
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div className="vs-avoid-split p-3 rounded-xl bg-amber-50/70 dark:bg-amber-950/25 border border-amber-200 dark:border-amber-800/50 flex flex-wrap items-center justify-between gap-2">
            <div className="space-y-0.5">
              <div className="text-xs font-black text-amber-950 dark:text-amber-200">
                {isTa
                  ? 'ஜாதக வீடு கட்டும் யோகம் (4H, D4, செவ்வாய், தசா–புக்தி) காண பிறந்த விவரத்தை உள்ளிடவும்'
                  : 'Generate a Horoscope or enter Owner Birth Details above to unlock Full House Construction Yogam (0–100%) & Dasha–Bhukti Windows'}
              </div>
              <p className="text-[10.5px] text-slate-600 dark:text-stone-300">
                {isTa
                  ? 'கீழே உள்ள 12 தமிழ் மாதங்கள் & 5 கட்டுமான முகூர்த்த தேதிகள் உரிமையாளர் ராசி அடிப்படையில் ஏற்கனவே கணக்கிடப்பட்டுள்ளன.'
                  : 'The 12 Tamil Construction Months calendar and 5 real astronomical stage dates below are already active for the selected Owner Rasi.'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowQuickCheck(true)}
              className="no-print px-3 py-1.5 rounded-lg bg-amber-700 hover:bg-amber-800 text-white text-[11px] font-black cursor-pointer"
            >
              {isTa ? '+ பிறந்த விவரம் உள்ளிடு' : '+ Enter Owner Birth Details'}
            </button>
          </div>
        )}
      </div>

      {/* PART B: 3 Acquisition Modes (+ Positives & - Negatives) */}
      {yogam && (
        <div className="space-y-2">
          <div className="vs-sec-head flex items-center gap-1.5 px-1">
            <TrendingUp className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400" />
            <h5 className="font-black text-[11.5px] text-slate-900 dark:text-stone-100 uppercase tracking-wide">
              {isTa
                ? '3.8.1 வீடு அமையும் விதம் — ஒப்பீடு (+ சாதகம் & − கவனம்)'
                : '3.8.1 Best Path to Own Your Home — Balanced (+ Positive & − Caution)'}
            </h5>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 vs-print-grid-3 gap-2.5">
            {yogam.buildModes.map((mode, idx) => (
              <div
                key={mode.id}
                className={`vs-avoid-split rounded-xl p-3 border space-y-1.5 ${
                  idx === 0
                    ? 'bg-emerald-50/70 dark:bg-emerald-950/25 border-emerald-300 dark:border-emerald-700/60'
                    : 'bg-white dark:bg-[#1E1815] border-stone-200 dark:border-stone-800'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="font-black text-[11.5px] text-slate-900 dark:text-stone-100 leading-snug">
                    {idx === 0 && (
                      <span className="inline-block mr-1 px-1.5 py-0.5 rounded bg-emerald-700 text-white text-[8.5px] uppercase align-middle">
                        {isTa ? 'சிறந்தது' : 'Top Fit'}
                      </span>
                    )}
                    {isTa ? mode.titleTa : mode.titleEn}
                  </div>
                  <span className="shrink-0 px-2 py-0.5 rounded-full text-[10px] font-black bg-amber-100 dark:bg-amber-900/50 text-amber-900 dark:text-amber-200">
                    {mode.score}%
                  </span>
                </div>
                <div className="text-[10px] leading-snug text-emerald-900 dark:text-emerald-200 bg-emerald-50/80 dark:bg-emerald-950/40 rounded-lg p-2 border border-emerald-200/70 dark:border-emerald-800/40">
                  <span className="font-black mr-1">+</span>
                  {isTa ? mode.posTa : mode.posEn}
                </div>
                <div className="text-[10px] leading-snug text-rose-900 dark:text-rose-200 bg-rose-50/70 dark:bg-rose-950/35 rounded-lg p-2 border border-rose-200/70 dark:border-rose-800/40">
                  <span className="font-black mr-1">−</span>
                  {isTa ? mode.negTa : mode.negEn}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* PART C: Positive Construction Yogas (+) vs Obstacles & Risks (-) */}
      {yogam && (
        <div className="grid grid-cols-1 md:grid-cols-2 vs-print-grid-2 gap-2.5">
          <div className="vs-avoid-split bg-white dark:bg-[#1E1815] border border-emerald-200/90 dark:border-emerald-800/40 rounded-xl p-3 space-y-2">
            <div className="flex items-center gap-1.5 font-black text-[11.5px] text-emerald-900 dark:text-emerald-300">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
              {isTa ? 'வீடு கட்டும் சுப யோகங்கள் (+)' : 'Positive House Construction Yogas (+)'}
            </div>
            <div className="space-y-1.5">
              {yogam.yogas.map((y, idx) => (
                <div key={idx} className="p-2 rounded-lg bg-emerald-50/60 dark:bg-emerald-950/25 border border-emerald-200/70 dark:border-emerald-900/50">
                  <div className="font-black text-[10.5px] text-emerald-950 dark:text-emerald-200">
                    + {isTa ? y.titleTa : y.titleEn}
                  </div>
                  <p className="text-[10px] text-slate-700 dark:text-stone-300 mt-0.5 leading-snug">
                    {isTa ? y.descTa : y.descEn}
                  </p>
                </div>
              ))}
            </div>
          </div>

          <div className="vs-avoid-split bg-white dark:bg-[#1E1815] border border-rose-200/90 dark:border-rose-800/40 rounded-xl p-3 space-y-2">
            <div className="flex items-center gap-1.5 font-black text-[11.5px] text-rose-900 dark:text-rose-300">
              <ShieldAlert className="w-3.5 h-3.5 text-rose-600 shrink-0" />
              {isTa ? 'கட்டுமானத் தடைகள் & எச்சரிக்கைகள் (−)' : 'Construction Obstacles, Risks & Doshas (−)'}
            </div>
            <div className="space-y-1.5">
              {yogam.obstacles.map((ob, idx) => (
                <div
                  key={idx}
                  className={`p-2 rounded-lg border ${
                    ob.severity === 'high'
                      ? 'bg-rose-50/70 dark:bg-rose-950/30 border-rose-200/80 dark:border-rose-800/50'
                      : 'bg-amber-50/60 dark:bg-amber-950/25 border-amber-200/80 dark:border-amber-800/40'
                  }`}
                >
                  <div className="font-black text-[10.5px] text-rose-950 dark:text-rose-200">
                    − {isTa ? ob.titleTa : ob.titleEn}
                  </div>
                  <p className="text-[10px] text-slate-700 dark:text-stone-300 mt-0.5 leading-snug">
                    {isTa ? ob.descTa : ob.descEn}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* PART D: Multi-Year Construction Timing (6 Dasha–Bhukti Windows + Live Jupiter/Saturn Double-Transit) */}
      {yogam && (
        <div className="space-y-2">
          <div className="vs-sec-head bg-white dark:bg-[#1E1815] border border-indigo-200/80 dark:border-indigo-800/40 rounded-xl p-3 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 font-black text-[11.5px] text-indigo-950 dark:text-indigo-200">
                <Clock className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
                {isTa
                  ? '3.8.2 வீடு கட்ட உகந்த வருடங்கள் — தசா–புக்தி & குரு/சனி கோச்சாரம்'
                  : '3.8.2 Multi-Year Construction Timing — Dasha–Bhukti & Live Double Transit'}
              </div>
              <span
                className={`px-2 py-0.5 rounded-full text-[9.5px] font-black ${
                  yogam.transitVerdict.doubleTransitActive
                    ? 'bg-emerald-100 text-emerald-900 border border-emerald-300'
                    : yogam.transitVerdict.jupActivates4
                    ? 'bg-teal-100 text-teal-900 border border-teal-300'
                    : 'bg-amber-100 text-amber-900 border border-amber-300'
                }`}
              >
                {yogam.transitVerdict.doubleTransitActive
                  ? (isTa ? '★ குரு–சனி இரட்டைப் பெயர்ச்சி சுபம்' : '★ Double Transit Active on 4H')
                  : (isTa
                      ? `குரு: ${yogam.transitVerdict.jupRasiTa} (${yogam.transitVerdict.jupLagnaH}H) • சனி: ${yogam.transitVerdict.satRasiTa} (${yogam.transitVerdict.satLagnaH}H)`
                      : `Jupiter: ${yogam.transitVerdict.jupRasiEn} (${yogam.transitVerdict.jupLagnaH}H) • Saturn: ${yogam.transitVerdict.satRasiEn} (${yogam.transitVerdict.satLagnaH}H)`)}
              </span>
            </div>
            <p className="text-[10.5px] text-slate-700 dark:text-stone-300 leading-snug">
              {isTa ? yogam.transitVerdict.summaryTa : yogam.transitVerdict.summaryEn}
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 vs-print-grid-3 gap-2">
            {yogam.constructionWindows.map((win, idx) => {
              const sigBadge =
                win.signal === 'green'
                  ? 'bg-emerald-600 text-white'
                  : win.signal === 'amber'
                  ? 'bg-amber-500 text-white'
                  : 'bg-rose-600 text-white';
              const sigBorder =
                win.signal === 'green'
                  ? 'border-emerald-300/90 bg-emerald-50/50 dark:bg-emerald-950/20'
                  : win.signal === 'amber'
                  ? 'border-amber-300/90 bg-amber-50/45 dark:bg-amber-950/20'
                  : 'border-rose-300/90 bg-rose-50/45 dark:bg-rose-950/20';
              const sigLabel =
                win.signal === 'green'
                  ? (isTa ? 'சிறந்த காலம்' : 'Prime Build')
                  : win.signal === 'amber'
                  ? (isTa ? 'திட்டமிடல்' : 'Phased / Plan')
                  : (isTa ? 'தவிர்க்க / சேமி' : 'Caution / Prep');

              return (
                <div key={idx} className={`vs-avoid-split rounded-xl p-2.5 border space-y-1.5 ${sigBorder}`}>
                  <div className="flex items-start justify-between gap-1.5">
                    <div className="min-w-0">
                      <div className="text-[11px] font-black text-slate-900 dark:text-stone-100 leading-tight">
                        {isTa ? `${win.mdNameTa} → ${win.nameTa}` : `${win.mdNameEn} → ${win.nameEn}`}
                        {win.isOngoingToday && (
                          <span className="ml-1 px-1.5 py-0.5 rounded bg-indigo-600 text-white text-[8.5px] uppercase">
                            {isTa ? 'நடப்பு' : 'Now'}
                          </span>
                        )}
                      </div>
                      <div className="text-[9.5px] font-bold text-slate-600 dark:text-stone-400">
                        {win.startDate} – {win.endDate}
                        {win.isNextMd && (
                          <span className="ml-1 text-indigo-700 dark:text-indigo-300">
                            ({isTa ? 'அடுத்த தசை' : 'Next MD'})
                          </span>
                        )}
                      </div>
                    </div>
                    <span className={`shrink-0 px-1.5 py-0.5 rounded text-[9px] font-black uppercase ${sigBadge}`}>
                      {sigLabel}
                    </span>
                  </div>
                  <p className="text-[9.5px] text-emerald-950 dark:text-emerald-200 leading-snug">
                    <span className="font-black">+ </span>
                    {isTa ? win.posTa : win.posEn}
                  </p>
                  <p className="text-[9.5px] text-rose-900 dark:text-rose-200 leading-snug">
                    <span className="font-black">− </span>
                    {isTa ? win.negTa : win.negEn}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* PART E: 12 Tamil Construction Months Calendar + Seasonal Vastu Purusha Head Direction */}
      <div className="space-y-2">
        <div className="vs-sec-head bg-white dark:bg-[#1E1815] border border-amber-200/80 dark:border-amber-800/40 rounded-xl p-3 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 font-black text-[11.5px] text-amber-950 dark:text-amber-200">
              <Compass className="w-3.5 h-3.5 text-amber-600 shrink-0" />
              {isTa
                ? '3.8.3 12 தமிழ் கட்டுமான மாதங்கள் & வாஸ்து புருஷ சிரசு திசை (அடிக்கல் மூலை)'
                : '3.8.3 12 Tamil Construction Months & Seasonal Vastu Purusha Head Direction'}
            </div>
            <span className="px-2 py-0.5 rounded-full text-[9.5px] font-black bg-amber-100 dark:bg-amber-900/50 text-amber-900 dark:text-amber-200">
              {isTa
                ? `நடப்பு மாதம்: ${timing.currentMonth.ta} • சிரசு: ${timing.currentMonth.headTa}`
                : `Current Month: ${timing.currentMonth.en} • Vastu Head: ${timing.currentMonth.headEn}`}
            </span>
          </div>

          {timing.timingAlerts.length > 0 && (
            <div className="space-y-1">
              {timing.timingAlerts.map((al, i) => (
                <div
                  key={i}
                  className="flex items-start gap-1.5 p-2 rounded-lg bg-rose-50 dark:bg-rose-950/35 border border-rose-200 dark:border-rose-800/50 text-[10px] font-bold text-rose-900 dark:text-rose-200 leading-snug"
                >
                  <AlertTriangle className="w-3.5 h-3.5 text-rose-600 shrink-0 mt-0.5" />
                  <span>{isTa ? al.ta : al.en}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 vs-print-grid-4 gap-2">
          {timing.months12.map((m) => {
            const isCurrent = m.rasi === timing.currentMonth.rasi;
            const statusClass =
              m.status === 'best'
                ? 'bg-emerald-50/70 dark:bg-emerald-950/25 border-emerald-200/90 dark:border-emerald-800/50'
                : m.status === 'moderate'
                ? 'bg-amber-50/70 dark:bg-amber-950/25 border-amber-200/90 dark:border-amber-800/50'
                : 'bg-rose-50/70 dark:bg-rose-950/25 border-rose-200/90 dark:border-rose-800/50';
            const pillClass =
              m.status === 'best'
                ? 'bg-emerald-600 text-white'
                : m.status === 'moderate'
                ? 'bg-amber-500 text-white'
                : 'bg-rose-600 text-white';
            const pillText =
              m.status === 'best'
                ? (isTa ? 'மிக உத்தமம்' : 'Best')
                : m.status === 'moderate'
                ? (isTa ? 'மத்திமம்' : 'Moderate')
                : (isTa ? 'தவிர்க்கவும்' : 'Avoid');

            return (
              <div
                key={m.rasi}
                className={`vs-avoid-split rounded-xl p-2.5 border space-y-1 ${statusClass} ${
                  isCurrent ? 'ring-2 ring-amber-600 dark:ring-amber-400' : ''
                }`}
              >
                <div className="flex items-center justify-between gap-1">
                  <div className="font-black text-[11px] text-slate-900 dark:text-stone-100 leading-tight">
                    {isTa ? m.ta : m.en}
                    {isCurrent && (
                      <span className="ml-1 text-[8.5px] font-black text-amber-700 dark:text-amber-300 uppercase">
                        ({isTa ? 'இப்போது' : 'Now'})
                      </span>
                    )}
                  </div>
                  <span className={`px-1.5 py-0.5 rounded text-[8.5px] font-black uppercase shrink-0 ${pillClass}`}>
                    {pillText}
                  </span>
                </div>
                <div className="text-[9px] font-semibold text-slate-500 dark:text-stone-400">{m.gregEn}</div>
                <div className="text-[9.5px] font-bold text-slate-800 dark:text-stone-200 leading-snug">
                  {isTa ? `சிரசு: ${m.headTa} • ${m.digTa}` : `Head: ${m.headEn} • ${m.digEn}`}
                </div>
                <div className="text-[9px] text-slate-600 dark:text-stone-300 leading-snug">
                  {isTa ? m.noteTa : m.noteEn}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* PART F: 5 Real Astronomical Stage-Wise Construction Muhurtham Dates */}
      <div className="space-y-2">
        <div className="vs-sec-head flex flex-wrap items-center justify-between gap-2 px-1">
          <div className="flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-amber-600 shrink-0" />
            <h5 className="font-black text-[11.5px] text-slate-900 dark:text-stone-100 uppercase tracking-wide">
              {isTa
                ? `3.8.4 அடுத்த சுப கட்டுமான முகூர்த்த தேதிகள் — 5 நிலைகள் (${getRasiName(effectiveRasiIdx, 'ta')} • தாரா/சந்திரபலம்)`
                : `3.8.4 Next Auspicious Astronomical Dates by Construction Stage (${getRasiName(effectiveRasiIdx, lang)})`}
            </h5>
          </div>
          <span className="text-[9.5px] font-bold text-emerald-800 dark:text-emerald-300">
            {isTa
              ? 'லஹிரி எபிமெரிஸ் • ராகு காலம், சந்திராஷ்டமம் & குரு/சுக்கிர மூடம் நீக்கப்பட்டது'
              : 'Lahiri Ephemeris • Auto-skips Rahu Kalam, Chandrashtamam & Moudhyam'}
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 vs-print-grid-3 gap-2">
          {timing.upcomingStages.map((st) => (
            <div
              key={st.id}
              className="vs-avoid-split p-2.5 rounded-xl bg-amber-50/75 dark:bg-stone-900/75 border border-amber-200/90 dark:border-amber-800/50 space-y-1"
            >
              <div className="flex items-center gap-1 text-[10px] font-black uppercase text-amber-900 dark:text-amber-300 leading-tight">
                <Calendar className="w-3 h-3 shrink-0" />
                <span>{isTa ? st.eventTa : st.eventEn}</span>
              </div>
              <div className="text-xs font-black text-slate-900 dark:text-stone-100">{st.dateStr}</div>
              <div className="text-[9.5px] font-bold text-indigo-800 dark:text-indigo-300">
                {isTa ? `தமிழ் மாதம்: ${st.monthTa}` : `Tamil Month: ${st.monthEn}`}
              </div>
              <div className="text-[9.5px] font-bold text-emerald-800 dark:text-emerald-300 leading-snug">
                {isTa ? `${st.nakTa} • ${st.tithiTa}` : `${st.nakEn} • ${st.tithiEn}`}
              </div>
              <div className="text-[9.5px] font-semibold text-slate-700 dark:text-stone-300">
                {isTa ? st.timeTa : st.timeEn}
              </div>
              <div className="text-[9px] text-slate-600 dark:text-stone-400 leading-snug pt-0.5 border-t border-amber-200/60 dark:border-stone-800">
                {isTa ? st.noteTa : st.noteEn}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
