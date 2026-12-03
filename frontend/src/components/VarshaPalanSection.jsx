import React, { useState, useMemo } from 'react';
import { Calendar, Sparkles, Compass, Clock, Award } from 'lucide-react';
import {
  calculateThirukanithaHoroscope,
  RASHIS,
  NAKSHATRAS,
  DASHA_LORDS,
} from '../utils/thirukanithaEngine';

const SOUTH_INDIAN_GRID = [
  { row: 0, col: 0, rasi: 11, ta: 'மீனம்', en: 'Pis' },
  { row: 0, col: 1, rasi: 0, ta: 'மேஷம்', en: 'Ari' },
  { row: 0, col: 2, rasi: 1, ta: 'ரிஷபம்', en: 'Tau' },
  { row: 0, col: 3, rasi: 2, ta: 'மிதுனம்', en: 'Gem' },
  { row: 1, col: 3, rasi: 3, ta: 'கடகம்', en: 'Can' },
  { row: 2, col: 3, rasi: 4, ta: 'சிம்மம்', en: 'Leo' },
  { row: 3, col: 3, rasi: 5, ta: 'கன்னி', en: 'Vir' },
  { row: 3, col: 2, rasi: 6, ta: 'துலாம்', en: 'Lib' },
  { row: 3, col: 1, rasi: 7, ta: 'விருச்சிகம்', en: 'Sco' },
  { row: 3, col: 0, rasi: 8, ta: 'தனுசு', en: 'Sag' },
  { row: 2, col: 0, rasi: 9, ta: 'மகரம்', en: 'Cap' },
  { row: 1, col: 0, rasi: 10, ta: 'கும்பம்', en: 'Aqu' },
];

const SHORT_TA = { lagna: 'லக்', sun: 'சூரி', moon: 'சந்', mars: 'செவ்', mercury: 'புத', jupiter: 'குரு', venus: 'சுக்', saturn: 'சனி', rahu: 'ராகு', ketu: 'கேது' };
const SHORT_EN = { lagna: 'Asc', sun: 'Sun', moon: 'Moo', mars: 'Mar', mercury: 'Mer', jupiter: 'Jup', venus: 'Ven', saturn: 'Sat', rahu: 'Rah', ketu: 'Ket' };

const RASI_LORDS = [
  { id: 'mars', en: 'Mars', ta: 'செவ்வாய்' },
  { id: 'venus', en: 'Venus', ta: 'சுக்கிரன்' },
  { id: 'mercury', en: 'Mercury', ta: 'புதன்' },
  { id: 'moon', en: 'Moon', ta: 'சந்திரன்' },
  { id: 'sun', en: 'Sun', ta: 'சூரியன்' },
  { id: 'mercury', en: 'Mercury', ta: 'புதன்' },
  { id: 'venus', en: 'Venus', ta: 'சுக்கிரன்' },
  { id: 'mars', en: 'Mars', ta: 'செவ்வாய்' },
  { id: 'jupiter', en: 'Jupiter', ta: 'குரு' },
  { id: 'saturn', en: 'Saturn', ta: 'சனி' },
  { id: 'saturn', en: 'Saturn', ta: 'சனி' },
  { id: 'jupiter', en: 'Jupiter', ta: 'குரு' },
];

const MUNTHA_HOUSE_MEANINGS = {
  1: { en: 'Victory, self-confidence, recognition, and strong personal vitality.', ta: 'வெற்றி, தன்னம்பிக்கை, புகழ் மற்றும் உடல் நலம் சிறக்கும்.' },
  2: { en: 'Financial gains, family harmony, and auspicious speech/savings.', ta: 'பண வரவு, குடும்ப ஒற்றுமை மற்றும் வாக்கு பலிதம் உண்டாகும்.' },
  3: { en: 'Courage, short travels, sibling support, and new initiatives.', ta: 'தைரியம், பயணங்கள், சகோதர உதவி மற்றும் புதிய முயற்சிகள் கைகூடும்.' },
  4: { en: 'Mixed comfort; pay attention to mother, home, and vehicle matters.', ta: 'கலப்பு பலன்; தாயார், வீடு மற்றும் வாகன விஷயங்களில் கவனம் தேவை.' },
  5: { en: 'Creativity, children’s progress, education, and spiritual merit.', ta: 'புத்திர பாக்கியம், கல்வி மேன்மை, பூர்வ புண்ணிய பலம் கூடும்.' },
  6: { en: 'Overcoming rivals; watch health, debt, and routine discipline.', ta: 'எதிரிகளை வெல்லும் ஆண்டாக அமையும்; ஆரோக்கியம் & கடனில் கவனம்.' },
  7: { en: 'Partnerships, marriage discussions, and public dealings.', ta: 'திருமணப் பேச்சுவார்த்தை, கூட்டுத் தொழில் மற்றும் பொதுத் தொடர்பு சிறக்கும்.' },
  8: { en: 'Transformations & delays; avoid risky ventures and stay patient.', ta: 'திடீர் மாற்றங்கள் & தாமதம்; அவசர முடிவுகளைத் தவிர்த்து பொறுமை காக்கவும்.' },
  9: { en: 'Fortune, guru blessings, higher learning, and long pilgrimages.', ta: 'பாக்கியம், குரு அருள், உயர்கல்வி மற்றும் புனிதப் பயணங்கள் அமையும்.' },
  10: { en: 'Career peak, promotion, authority, and professional honor.', ta: 'தொழில் வளர்ச்சி, பதவி உயர்வு, அரசு கௌரவம் மற்றும் வெற்றி கிடைக்கும்.' },
  11: { en: 'Fulfillment of desires, income growth, and supportive friends.', ta: 'லாபம், ஆசைகள் நிறைவேறுதல் மற்றும் நண்பர்கள் மூலம் நன்மை உண்டாகும்.' },
  12: { en: 'Higher expenses or foreign travel; focus on charity and rest.', ta: 'செலவுகள் அல்லது வெளிநாட்டுப் பயணம்; தான தர்மம் செய்வது நன்று.' },
};

const DASHA_YEARS_MAP = {
  ketu: 7, venus: 20, sun: 6, moon: 10, mars: 7, rahu: 18, jupiter: 16, saturn: 19, mercury: 17,
};
const DASHA_ORDER = [
  { id: 'ketu', en: 'Ketu', ta: 'கேது' },
  { id: 'venus', en: 'Venus', ta: 'சுக்கிரன்' },
  { id: 'sun', en: 'Sun', ta: 'சூரியன்' },
  { id: 'moon', en: 'Moon', ta: 'சந்திரன்' },
  { id: 'mars', en: 'Mars', ta: 'செவ்வாய்' },
  { id: 'rahu', en: 'Rahu', ta: 'ராகு' },
  { id: 'jupiter', en: 'Jupiter', ta: 'குரு' },
  { id: 'saturn', en: 'Saturn', ta: 'சனி' },
  { id: 'mercury', en: 'Mercury', ta: 'புதன்' },
];

function fmtDateDDMMYYYY(ms) {
  const d = new Date(ms);
  return `${String(d.getUTCDate()).padStart(2, '0')}-${String(d.getUTCMonth() + 1).padStart(2, '0')}-${d.getUTCFullYear()}`;
}

export default function VarshaPalanSection({ horoscope, isTamil }) {
  const currentYear = new Date().getFullYear();
  const [targetYear, setTargetYear] = useState(currentYear);

  const meta = horoscope?.meta || horoscope?.birthDetails || {};
  const dobStr = meta.dob || '';
  const parsedDob = useMemo(() => {
    if (!dobStr) return null;
    const dp = String(dobStr).trim().split(/[-/.]/).map((s) => parseInt(s, 10));
    if (dp.length !== 3 || dp.some((n) => Number.isNaN(n))) return null;
    const [y, m, d] = dp[0] > 1000 ? dp : [dp[2], dp[1], dp[0]];
    if (!y || !m || !d) return null;
    return { y, m, d };
  }, [dobStr]);

  const birthYear = parsedDob?.y || currentYear - 25;
  const yearOptions = useMemo(() => {
    const startY = Math.max(birthYear, currentYear - 3);
    return Array.from({ length: 10 }, (_, i) => startY + i);
  }, [birthYear, currentYear]);

  const varshaData = useMemo(() => {
    if (!horoscope?.planets?.length || !parsedDob) return null;
    try {
      const natalSun = horoscope.planets.find((p) => p.id === 'sun');
      const natalLagna = horoscope.planets.find((p) => p.id === 'lagna');
      if (!natalSun || !natalLagna) return null;

      const { m: bM, d: bD } = parsedDob;
      const lat = Number(meta.lat) || 13.0827;
      const lon = Number(meta.lon) || 80.2707;
      const utcOffset = typeof meta.utcOffsetNum === 'number' && !Number.isNaN(meta.utcOffsetNum)
        ? meta.utcOffsetNum
        : (Number(meta.utcOffset) || 5.5);

      // Iteratively solve Solar Return (Varsha Pravesh) when Sidereal Sun == natalSun.longitude
      let estMs = Date.UTC(targetYear, (bM || 1) - 1, bD || 1, 12 - utcOffset, 0, 0);
      for (let i = 0; i < 4; i++) {
        const localMs = estMs + utcOffset * 3600000;
        const ld = new Date(localMs);
        const dStr = `${ld.getUTCFullYear()}-${String(ld.getUTCMonth() + 1).padStart(2, '0')}-${String(ld.getUTCDate()).padStart(2, '0')}`;
        const tStr = `${String(ld.getUTCHours()).padStart(2, '0')}:${String(ld.getUTCMinutes()).padStart(2, '0')}`;
        const probe = calculateThirukanithaHoroscope({ name: 'Varsha', dob: dStr, dobTime: tStr, lat, lon, utcOffset });
        const pSun = probe.planets?.find((p) => p.id === 'sun');
        if (!pSun) break;
        let err = ((pSun.longitude - natalSun.longitude + 540) % 360) - 180;
        estMs -= (err / 0.9856) * 86400000;
      }

      const finalLocal = new Date(estMs + utcOffset * 3600000);
      const vpDate = `${finalLocal.getUTCFullYear()}-${String(finalLocal.getUTCMonth() + 1).padStart(2, '0')}-${String(finalLocal.getUTCDate()).padStart(2, '0')}`;
      const vpTime = `${String(finalLocal.getUTCHours()).padStart(2, '0')}:${String(finalLocal.getUTCMinutes()).padStart(2, '0')}`;
      const vpDispDate = `${String(finalLocal.getUTCDate()).padStart(2, '0')}-${String(finalLocal.getUTCMonth() + 1).padStart(2, '0')}-${finalLocal.getUTCFullYear()}`;
      const h24 = finalLocal.getUTCHours();
      const ap = h24 >= 12 ? 'PM' : 'AM';
      const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
      const vpDispTime = `${String(h12).padStart(2, '0')}:${String(finalLocal.getUTCMinutes()).padStart(2, '0')} ${ap}`;

      const varshaHoro = calculateThirukanithaHoroscope({
        name: 'Varsha',
        dob: vpDate,
        dobTime: vpTime,
        lat,
        lon,
        utcOffset,
      });

      const vPlanets = (varshaHoro.planets || []).filter((p) => !p.isMandi);
      const vLagna = vPlanets.find((p) => p.id === 'lagna');
      const vMoon = vPlanets.find((p) => p.id === 'moon');
      const varshaLagnaRasi = vLagna ? vLagna.rasi : 0;

      const completedAge = Math.max(0, targetYear - birthYear);
      const munthaRasi = (natalLagna.rasi + completedAge) % 12;
      const munthaHouse = ((munthaRasi - varshaLagnaRasi + 12) % 12) + 1;

      const munthaLord = RASI_LORDS[munthaRasi];
      const birthLagnaLord = RASI_LORDS[natalLagna.rasi];
      const varshaLagnaLord = RASI_LORDS[varshaLagnaRasi];
      // Select Varshesh (Year Lord) prioritizing Varsha Lagna Lord / Muntha Lord if well-placed
      const varshesh = varshaLagnaLord;

      // 1-Year Mudda Dasha (365.25 days scaled from Varsha Moon's Nakshatra)
      const nakIdx = vMoon ? vMoon.nakshatra : 0;
      const startLordIdx = nakIdx % 9;
      const nakSpan = 360 / 27;
      const moonFracElapsed = vMoon ? (vMoon.longitude % nakSpan) / nakSpan : 0;
      const muddaRows = [];
      let cursorMs = estMs;
      for (let i = 0; i < 9; i++) {
        const lord = DASHA_ORDER[(startLordIdx + i) % 9];
        const fullDays = (DASHA_YEARS_MAP[lord.id] / 120) * 365.25;
        const days = i === 0 ? fullDays * (1 - moonFracElapsed) : fullDays;
        const endMs = cursorMs + days * 86400000;
        muddaRows.push({
          ...lord,
          days: days.toFixed(1),
          start: fmtDateDDMMYYYY(cursorMs + utcOffset * 3600000),
          end: fmtDateDDMMYYYY(endMs + utcOffset * 3600000),
        });
        cursorMs = endMs;
      }

      return {
        vpDispDate,
        vpDispTime,
        completedAge,
        varshaLagnaRasi,
        munthaRasi,
        munthaHouse,
        munthaMeaning: MUNTHA_HOUSE_MEANINGS[munthaHouse],
        munthaLord,
        birthLagnaLord,
        varshaLagnaLord,
        varshesh,
        vPlanets,
        muddaRows,
      };
    } catch {
      return null;
    }
  }, [horoscope, parsedDob, meta, birthYear, targetYear]);

  if (!varshaData) {
    return (
      <div className="p-4 text-xs text-stone-500">
        {isTamil ? 'வருஷ பலன் கணக்கிட பிறந்த விவரங்கள் தேவை.' : 'Birth details are required to compute Tajika Varsha Palan.'}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Year Selector & Varsha Pravesh Summary */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-amber-50/70 dark:bg-stone-900/60 border border-amber-200 dark:border-stone-700 rounded-xl p-3.5">
        <div className="flex flex-wrap items-center gap-3 text-xs">
          <div className="flex items-center gap-2">
            <Calendar className="w-4 h-4 text-[#7A1A22] dark:text-amber-300" />
            <span className="font-bold text-stone-700 dark:text-stone-300">
              {isTamil ? 'ஆண்டு தேர்வு:' : 'Select Year:'}
            </span>
            <select
              value={targetYear}
              onChange={(e) => setTargetYear(Number(e.target.value))}
              className="px-3 py-1.5 rounded-lg border border-amber-300 dark:border-stone-600 bg-white dark:bg-[#16110E] font-black text-[#7A1A22] dark:text-amber-300 cursor-pointer"
            >
              {yearOptions.map((y) => (
                <option key={y} value={y}>{y}</option>
              ))}
            </select>
          </div>
          <span className="px-2.5 py-1 rounded-full bg-white dark:bg-stone-800 border border-amber-200 dark:border-stone-700 font-bold text-stone-700 dark:text-stone-200">
            {isTamil ? `வயது: ${varshaData.completedAge}` : `Completed Age: ${varshaData.completedAge} yrs`}
          </span>
        </div>

        <div className="text-xs font-semibold text-stone-700 dark:text-stone-300 flex items-center gap-1.5">
          <Clock className="w-3.5 h-3.5 text-amber-700" />
          <span>{isTamil ? 'வருஷ பிரவேசம்:' : 'Varsha Pravesh:'}</span>
          <strong className="text-[#7A1A22] dark:text-amber-300 font-mono">
            {varshaData.vpDispDate} · {varshaData.vpDispTime}
          </strong>
        </div>
      </div>

      {/* Key Tajika Pillars */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
        <div className="p-3 rounded-xl border border-amber-200 dark:border-stone-700 bg-white dark:bg-[#1E1815]">
          <div className="text-[10px] font-bold uppercase text-amber-800 dark:text-amber-400">
            {isTamil ? 'வருஷ லக்னம் (Varsha Lagna)' : 'Varsha Lagna (Annual Ascendant)'}
          </div>
          <div className="text-sm font-black text-[#7A1A22] dark:text-amber-300 mt-0.5">
            {isTamil ? RASHIS[varshaData.varshaLagnaRasi]?.ta : RASHIS[varshaData.varshaLagnaRasi]?.en}
          </div>
        </div>

        <div className="p-3 rounded-xl border border-emerald-200 dark:border-stone-700 bg-white dark:bg-[#1E1815]">
          <div className="text-[10px] font-bold uppercase text-emerald-800 dark:text-emerald-400">
            {isTamil ? 'முன்தா (Muntha)' : 'Muntha Sign & House'}
          </div>
          <div className="text-sm font-black text-emerald-700 dark:text-emerald-300 mt-0.5">
            {isTamil
              ? `${RASHIS[varshaData.munthaRasi]?.ta} (${varshaData.munthaHouse}-ம் வீடு)`
              : `${RASHIS[varshaData.munthaRasi]?.en} (House ${varshaData.munthaHouse})`}
          </div>
        </div>

        <div className="p-3 rounded-xl border border-indigo-200 dark:border-stone-700 bg-white dark:bg-[#1E1815]">
          <div className="text-[10px] font-bold uppercase text-indigo-800 dark:text-indigo-400">
            {isTamil ? 'வருஷாதிபதி (Varshesh)' : 'Varshesh (Year Lord)'}
          </div>
          <div className="text-sm font-black text-indigo-800 dark:text-indigo-300 mt-0.5">
            {isTamil ? varshaData.varshesh.ta : varshaData.varshesh.en}
          </div>
        </div>
      </div>

      {/* Muntha Annual Prediction */}
      <div className="p-3.5 rounded-xl bg-emerald-50/70 dark:bg-emerald-950/25 border border-emerald-200 dark:border-emerald-800/50 text-xs space-y-1">
        <div className="font-black text-emerald-900 dark:text-emerald-200 flex items-center gap-1.5">
          <Award className="w-4 h-4 text-emerald-600" />
          <span>
            {isTamil
              ? `முன்தா பலன் (${varshaData.munthaHouse}-ம் பாவம்):`
              : `Annual Muntha Guidance (House ${varshaData.munthaHouse}):`}
          </span>
        </div>
        <p className="text-stone-700 dark:text-stone-300">
          {isTamil ? varshaData.munthaMeaning?.ta : varshaData.munthaMeaning?.en}
        </p>
      </div>

      {/* Varsha Kundli (D1) & 1-Year Mudda Dasha Table */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        {/* Varsha Rasi Chart */}
        <div className="lg:col-span-5 bg-white dark:bg-[#1A1512] border border-amber-300 dark:border-stone-700 rounded-xl p-3">
          <div className="text-xs font-black text-[#7A1A22] dark:text-amber-300 uppercase border-b border-amber-200 dark:border-stone-800 pb-1.5 mb-2 flex justify-between">
            <span>{isTamil ? `வருஷ ஜாதக கட்டம் (${targetYear})` : `Varsha Kundli (${targetYear})`}</span>
            <span className="text-[10px] font-normal text-amber-700">Tajika D1</span>
          </div>
          <div className="grid grid-cols-4 grid-rows-4 gap-0.5 text-[9.5px] font-bold text-center h-56 border-2 border-amber-700/80 bg-amber-50/20 dark:bg-stone-900 p-0.5 rounded">
            {SOUTH_INDIAN_GRID.map((cell) => {
              const occ = varshaData.vPlanets.filter((p) => p.rasi === cell.rasi);
              const isLagna = cell.rasi === varshaData.varshaLagnaRasi;
              const isMuntha = cell.rasi === varshaData.munthaRasi;
              return (
                <div
                  key={`vp-${cell.rasi}`}
                  style={{ gridRowStart: cell.row + 1, gridColumnStart: cell.col + 1 }}
                  className={`border border-amber-300 dark:border-stone-700 flex flex-col justify-between p-1 overflow-hidden ${
                    isLagna ? 'bg-amber-100/80 dark:bg-amber-950/40' : 'bg-white dark:bg-[#1E1815]'
                  }`}
                >
                  <div className="flex justify-between items-center leading-none">
                    <span className="text-[7.5px] text-slate-400">{isTamil ? cell.ta : cell.en}</span>
                    {isMuntha && (
                      <span className="px-1 rounded bg-emerald-600 text-white text-[7px]">
                        {isTamil ? 'முன்' : 'Mun'}
                      </span>
                    )}
                  </div>
                  <div className="flex flex-wrap justify-center gap-x-1 leading-tight my-auto">
                    {occ.map((p) => (
                      <span key={p.id} className={p.id === 'lagna' ? 'text-[#7A1A22] dark:text-amber-300 font-black' : 'text-slate-800 dark:text-stone-200'}>
                        {isTamil ? (SHORT_TA[p.id] || p.id) : (SHORT_EN[p.id] || p.id)}
                        {p.isRetrograde ? (isTamil ? '(வ)' : '(R)') : ''}
                      </span>
                    ))}
                  </div>
                </div>
              );
            })}
            <div
              style={{ gridRowStart: 2, gridRowEnd: 4, gridColumnStart: 2, gridColumnEnd: 4 }}
              className="relative overflow-hidden border-2 border-amber-600 bg-amber-100/50 dark:bg-stone-900 flex flex-col items-center justify-center p-1 text-center"
            >
              <img src="/sri-yantra-center.png" alt="" aria-hidden="true" className="pointer-events-none select-none absolute inset-0 m-auto w-[78%] h-[78%] object-contain opacity-[0.14]" />
              <span className="relative z-10 text-xs font-black text-[#7A1A22] dark:text-amber-300">
                {isTamil ? 'வருஷ பலன்' : 'VARSHAPHAL'}
              </span>
              <span className="relative z-10 text-[9px] font-mono text-stone-700 dark:text-stone-300 mt-0.5">
                {varshaData.vpDispDate}
              </span>
            </div>
          </div>
        </div>

        {/* 1-Year Mudda Dasha Table */}
        <div className="lg:col-span-7 bg-white dark:bg-[#1E1815] border border-amber-200 dark:border-stone-700 rounded-xl overflow-hidden">
          <div className="bg-amber-100/80 dark:bg-stone-800 px-3 py-2 text-xs font-black text-[#7A1A22] dark:text-amber-300 border-b border-amber-200 dark:border-stone-700">
            {isTamil ? 'முத்தா தசை அட்டவணை (1 ஆண்டு — 365.25 நாட்கள்)' : 'Mudda Dasha Timeline (1-Year Tajika Cycle)'}
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs border-collapse">
              <thead>
                <tr className="bg-slate-50 dark:bg-stone-900 border-b border-slate-200 dark:border-stone-700 text-left font-bold">
                  <th className="px-3 py-2">#</th>
                  <th className="px-3 py-2">{isTamil ? 'கிரகம்' : 'Dasha Lord'}</th>
                  <th className="px-3 py-2">{isTamil ? 'நாட்கள்' : 'Days'}</th>
                  <th className="px-3 py-2">{isTamil ? 'துவக்கம்' : 'Start'}</th>
                  <th className="px-3 py-2">{isTamil ? 'முடிவு' : 'End'}</th>
                </tr>
              </thead>
              <tbody>
                {varshaData.muddaRows.map((row, idx) => (
                  <tr key={row.id} className="border-b border-slate-100 dark:border-stone-800">
                    <td className="px-3 py-1.5 text-stone-500">{idx + 1}</td>
                    <td className="px-3 py-1.5 font-bold text-[#7A1A22] dark:text-amber-300">{isTamil ? row.ta : row.en}</td>
                    <td className="px-3 py-1.5 font-mono text-[11px]">{row.days}</td>
                    <td className="px-3 py-1.5 font-mono text-[11px]">{row.start}</td>
                    <td className="px-3 py-1.5 font-mono text-[11px]">{row.end}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
