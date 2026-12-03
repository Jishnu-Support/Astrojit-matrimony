import React, { useState, useMemo } from 'react';
import {
  Compass,
  Clock,
  Sparkles,
  Printer,
  RefreshCw,
  CheckCircle2,
  AlertTriangle,
  XCircle,
} from 'lucide-react';
import { useLang } from '../i18n';
import { useAuth } from '../context/AuthContext';
import { calculateThirukanithaHoroscope, RASHIS, NAKSHATRAS } from '../utils/thirukanithaEngine';
import { lookupCoordinates } from '../data/geoCoordinates';
import LocationHierarchyInput from './LocationHierarchyInput';
import { getInitialLetterhead } from './LetterheadBrandingModal';
import { printElementById } from '../utils/printHelper';
import { NAKSHATRA_LIST, computeTaraBalam } from '../utils/taraChandrabalam';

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

const SHORT_TA = { lagna: 'உதயம்', sun: 'சூரி', moon: 'சந்', mars: 'செவ்', mercury: 'புத', jupiter: 'குரு', venus: 'சுக்', saturn: 'சனி', rahu: 'ராகு', ketu: 'கேது' };
const SHORT_EN = { lagna: 'Uday', sun: 'Sun', moon: 'Moo', mars: 'Mar', mercury: 'Mer', jupiter: 'Jup', venus: 'Ven', saturn: 'Sat', rahu: 'Rah', ketu: 'Ket' };

const HORA_SEQUENCE = [
  { en: 'Sun', ta: 'சூரிய ஹோரை' },
  { en: 'Venus', ta: 'சுக்கிர ஹோரை' },
  { en: 'Mercury', ta: 'புத ஹோரை' },
  { en: 'Moon', ta: 'சந்திர ஹோரை' },
  { en: 'Saturn', ta: 'சனி ஹோரை' },
  { en: 'Jupiter', ta: 'குரு ஹோரை' },
  { en: 'Mars', ta: 'செவ்வாய் ஹோரை' },
];

const WEEKDAY_HORA_START = [0, 3, 6, 2, 5, 1, 4]; // Sun, Mon, Tue, Wed, Thu, Fri, Sat -> index in HORA_SEQUENCE

// Jamakol 8-Jama Planetary Sequence (Day & Night)
const JAMAKOL_GRAHAS = [
  { id: 'sun', en: 'Sur', ta: 'சூரி' },
  { id: 'moon', en: 'Cha', ta: 'சந்' },
  { id: 'mars', en: 'Sev', ta: 'செவ்' },
  { id: 'mercury', en: 'Bud', ta: 'புத' },
  { id: 'jupiter', en: 'Gur', ta: 'குரு' },
  { id: 'venus', en: 'Suk', ta: 'சுக்' },
  { id: 'saturn', en: 'San', ta: 'சனி' },
  { id: 'pambu', en: 'Pam', ta: 'பாம்பு' },
];

function computeJamakolData(dateStr, timeStr, udayaRasi, arudaRasi, kavippuRasi) {
  const [y, m, d] = dateStr.split('-').map(Number);
  const [hh, mm] = timeStr.split(':').map(Number);
  const dow = new Date(y, m - 1, d).getDay();
  const hr = hh + (mm || 0) / 60;
  const isDay = hr >= 6 && hr < 18;
  const elapsed = isDay ? hr - 6 : (hr >= 18 ? hr - 18 : hr + 6);
  const jamaNum = Math.min(8, Math.max(1, Math.floor(elapsed / 1.5) + 1)); // 1..8

  const startHour = isDay ? 6 + (jamaNum - 1) * 1.5 : (18 + (jamaNum - 1) * 1.5) % 24;
  const endHour = (startHour + 1.5) % 24;
  const fmtH = (val) => {
    const h24 = Math.floor(val) % 24;
    const min = Math.round((val - Math.floor(val)) * 60) % 60;
    const ap = h24 >= 12 ? 'PM' : 'AM';
    const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
    return `${String(h12).padStart(2, '0')}:${String(min).padStart(2, '0')} ${ap}`;
  };

  // Jama Lord from weekday sequence
  const weekdayLords = [0, 1, 2, 3, 4, 5, 6]; // Sun..Sat indices in JAMAKOL_GRAHAS
  const jamaLordIdx = (weekdayLords[dow] + jamaNum - 1) % 7;
  const jamaLord = JAMAKOL_GRAHAS[jamaLordIdx];

  // Outer 8 Jamakol Grahas placed anticlockwise across the 12 signs starting from (udayaRasi + jamaNum - 1)
  const outerByRasi = Array.from({ length: 12 }, () => []);
  const anchorRasi = (udayaRasi - (jamaNum - 1) + 24) % 12;
  JAMAKOL_GRAHAS.forEach((g, idx) => {
    const r = (anchorRasi - idx + 24) % 12; // anticlockwise
    outerByRasi[r].push(g);
  });

  // Kavippu & Aarudam relationship interpretation
  const kavippuCoversUdaya = kavippuRasi === udayaRasi;
  const kavippuCoversAruda = kavippuRasi === arudaRasi;
  const notesEn = [];
  const notesTa = [];
  if (kavippuCoversUdaya) {
    notesEn.push('Kavippu covers Udayam — questioner faces mental stress or hidden obstruction; patience advised.');
    notesTa.push('கவிப்பு உதயத்தைக் கவிப்பதால் கேள்வியாளருக்கு மன அழுத்தம் அல்லது மறைமுகத் தடை இருக்கலாம்.');
  } else if (kavippuCoversAruda) {
    notesEn.push('Kavippu covers Aarudam — delay or hidden complication in the desired outcome; perform Pariharam.');
    notesTa.push('கவிப்பு ஆரூடத்தைக் கவிப்பதால் எதிர்பார்க்கும் காரியத்தில் தாமதம் அல்லது தடை ஏற்படலாம்.');
  } else {
    notesEn.push('Both Udayam & Aarudam are free from direct Kavippu — clear path toward resolution.');
    notesTa.push('உதயம் மற்றும் ஆரூடம் இரண்டும் கவிப்பில் சிக்கவில்லை — காரியம் தடையின்றி நிறைவேற வாய்ப்புள்ளது.');
  }

  return {
    isDay,
    jamaNum,
    jamaSpan: `${fmtH(startHour)} – ${fmtH(endHour)}`,
    jamaLord,
    outerByRasi,
    kavippuCoversUdaya,
    kavippuCoversAruda,
    notesEn,
    notesTa,
  };
}

function getCurrentDateTime() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  const hh = String(now.getHours()).padStart(2, '0');
  const mm = String(now.getMinutes()).padStart(2, '0');
  return { date: `${y}-${m}-${d}`, time: `${hh}:${mm}` };
}

function getHoraLord(dateStr, timeStr) {
  const [y, m, d] = dateStr.split('-').map(Number);
  const [hh, mm] = timeStr.split(':').map(Number);
  const dow = new Date(y, m - 1, d).getDay();
  const hrFloat = hh + (mm || 0) / 60;
  // Approximate sunrise at 06:00 local time for Hora index
  const hoursSinceSunrise = Math.floor((hrFloat - 6 + 24) % 24);
  const startIdx = WEEKDAY_HORA_START[dow] ?? 0;
  return HORA_SEQUENCE[(startIdx + hoursSinceSunrise) % 7];
}

export default function PrasannamView() {
  const { lang } = useLang();
  const { user } = useAuth();
  const isTa = lang === 'ta';
  const tr = (en, ta) => (isTa ? ta : en);

  const initialDT = getCurrentDateTime();
  const defaultCity = user?.city || 'Chennai';
  const defaultCoords = lookupCoordinates(defaultCity, 'Tamil Nadu', 'India');

  const [clientName, setClientName] = useState('');
  const [question, setQuestion] = useState('');
  const [category, setCategory] = useState('general');
  const [arudaNumber, setArudaNumber] = useState(1);
  const [janmaNakIdx, setJanmaNakIdx] = useState(-1);
  const [date, setDate] = useState(initialDT.date);
  const [time, setTime] = useState(initialDT.time);
  const [country, setCountry] = useState('India');
  const [state, setState] = useState('Tamil Nadu');
  const [city, setCity] = useState(defaultCity);
  const [lat, setLat] = useState(defaultCoords?.latDec || 13.0827);
  const [lon, setLon] = useState(defaultCoords?.lonDec || 80.2707);
  const [utcOffset, setUtcOffset] = useState(defaultCoords?.tz || 5.5);

  const captureNow = () => {
    const dt = getCurrentDateTime();
    setDate(dt.date);
    setTime(dt.time);
  };

  const handleLocationChange = ({ country: c, state: s, city: ci }) => {
    const coords = lookupCoordinates(ci, s, c);
    if (coords) {
      setLat(coords.latDec);
      setLon(coords.lonDec);
      setUtcOffset(coords.tz);
    }
  };

  const prasannaData = useMemo(() => {
    try {
      const horo = calculateThirukanithaHoroscope({
        name: clientName || 'Prasannam',
        dob: date,
        dobTime: time,
        lat: Number(lat) || 13.0827,
        lon: Number(lon) || 80.2707,
        utcOffset: Number(utcOffset) || 5.5,
      });

      const planets = (horo.planets || []).filter((p) => !p.isMandi);
      const udayaP = planets.find((p) => p.id === 'lagna');
      const moonP = planets.find((p) => p.id === 'moon');
      const sunP = planets.find((p) => p.id === 'sun');
      const udayaRasi = udayaP ? udayaP.rasi : 0;

      const safeArudaNum = Math.max(1, Math.min(108, parseInt(arudaNumber, 10) || 1));
      const arudaRasi = (safeArudaNum - 1) % 12;
      // Traditional Jamakkol Kavippu offset from Sun/Udaya & Aruda
      const kavippuRasi = (udayaRasi + ((arudaRasi - udayaRasi + 12) % 12) + 2) % 12;

      const hora = getHoraLord(date, time);
      const jamakol = computeJamakolData(date, time, udayaRasi, arudaRasi, kavippuRasi);
      const tara = janmaNakIdx >= 0 && moonP?.nakshatra >= 0 ? computeTaraBalam(janmaNakIdx, moonP.nakshatra) : null;

      // Evaluate Karya Siddhi indicators
      const beneficIds = new Set(['jupiter', 'venus', 'mercury']);
      const kendraTrikona = new Set([1, 4, 5, 7, 9, 10]);
      const upachaya = new Set([3, 6, 11]);
      let score = 50;
      const reasonsEn = [];
      const reasonsTa = [];

      const beneficsInGood = planets.filter((p) => beneficIds.has(p.id) && kendraTrikona.has(((p.rasi - udayaRasi + 12) % 12) + 1));
      if (beneficsInGood.length > 0) {
        score += beneficsInGood.length * 12;
        reasonsEn.push(`${beneficsInGood.map((p) => p.info?.en).join(', ')} in Kendra/Trikona from Udaya Lagna (Supportive).`);
        reasonsTa.push(`உதய லக்னத்திலிருந்து கேந்திர/திரிகோணத்தில் ${beneficsInGood.map((p) => p.info?.ta).join(', ')} (சுப பலம்).`);
      }

      if (moonP && sunP) {
        const diff = (moonP.longitude - sunP.longitude + 360) % 360;
        const isWaxing = diff < 180;
        if (isWaxing) {
          score += 12;
          reasonsEn.push('Moon is in Shukla Paksha (Waxing) — strengthens growth & fulfillment.');
          reasonsTa.push('வளர்பிறை சந்திரன் — காரிய வளர்ச்சிக்கும் வெற்றிக்கும் சாதகம்.');
        } else {
          score -= 5;
          reasonsEn.push('Moon is in Krishna Paksha (Waning) — steady effort advised.');
          reasonsTa.push('தேய்பிறை சந்திரன் — நிதானத்துடன் செயல்படவும்.');
        }
      }

      const arudaHouseFromUdaya = ((arudaRasi - udayaRasi + 12) % 12) + 1;
      if ([1, 2, 4, 5, 7, 9, 10, 11].includes(arudaHouseFromUdaya)) {
        score += 10;
        reasonsEn.push(`Aruda Lagna is in the ${arudaHouseFromUdaya}th house from Udaya Lagna (Favorable alignment).`);
        reasonsTa.push(`உதய லக்னத்திற்கு ${arudaHouseFromUdaya}-ம் வீட்டில் ஆரூட லக்னம் (நல்ல இணைப்பு).`);
      } else {
        score -= 10;
        reasonsEn.push(`Aruda Lagna is in the ${arudaHouseFromUdaya}th house from Udaya Lagna (Obstacles / Delay possible).`);
        reasonsTa.push(`உதய லக்னத்திற்கு ${arudaHouseFromUdaya}-ம் வீட்டில் ஆரூட லக்னம் (தடை / தாமதம் இருக்கலாம்).`);
      }

      const maleficsInUpachaya = planets.filter((p) => ['mars', 'saturn', 'rahu'].includes(p.id) && upachaya.has(((p.rasi - udayaRasi + 12) % 12) + 1));
      if (maleficsInUpachaya.length > 0) {
        score += 8;
        reasonsEn.push(`${maleficsInUpachaya.map((p) => p.info?.en).join(', ')} in Upachaya (3/6/11) — helps overcome resistance.`);
        reasonsTa.push(`உபஜெய ஸ்தானத்தில் (3/6/11) ${maleficsInUpachaya.map((p) => p.info?.ta).join(', ')} — தடைகளை வெல்லும் ஆற்றல்.`);
      }

      if (tara) {
        if (tara.quality === 'good') score += 10;
        if (tara.quality === 'avoid') score -= 12;
      }

      score = Math.max(15, Math.min(98, score));
      const verdict =
        score >= 70
          ? { key: 'good', en: 'Auspicious · Karya Siddhi (Success)', ta: 'சுபம் · காரிய சித்தி (வெற்றி)' }
          : score >= 50
          ? { key: 'moderate', en: 'Moderate · Achievable with Effort / Slight Delay', ta: 'மத்திமம் · முயற்சியால் வெற்றி / சிறிது தாமதம்' }
          : { key: 'caution', en: 'Obstacles Indicated · Wait or Perform Pariharam', ta: 'தடைகள் உள்ளன · பொறுமை & பரிகாரம் அவசியம்' };

      return {
        horo,
        planets,
        udayaRasi,
        arudaRasi,
        kavippuRasi,
        moonP,
        hora,
        jamakol,
        tara,
        score,
        verdict,
        reasonsEn,
        reasonsTa,
      };
    } catch {
      return null;
    }
  }, [clientName, date, time, lat, lon, utcOffset, arudaNumber, janmaNakIdx]);

  const lh = getInitialLetterhead();

  const renderChart = (useNavamsa = false) => {
    if (!prasannaData) return null;
    const byRasi = Array.from({ length: 12 }, () => []);
    prasannaData.planets.forEach((p) => {
      const r = useNavamsa ? p.navamsaRasi : p.rasi;
      if (r >= 0 && r < 12) byRasi[r].push(p);
    });

    return (
      <div className="bg-white dark:bg-[#1A1512] border border-amber-300 dark:border-stone-700 rounded-xl p-3">
        <div className="text-xs font-black text-[#7A1A22] dark:text-amber-300 uppercase border-b border-amber-200 dark:border-stone-800 pb-1.5 mb-2 flex items-center justify-between">
          <span>{useNavamsa ? tr('Prasanna Navamsa (D9)', 'பிரசன்ன நவாம்சம் (D9)') : tr('Prasanna Rasi (D1) — Udaya, Aruda & Kavippu', 'பிரசன்ன ராசி (D1) — உதயம், ஆரூடம் & கவிப்பு')}</span>
          <span className="text-[10px] font-normal text-amber-700 dark:text-amber-400">Thirukanitha</span>
        </div>
        <div className="grid grid-cols-4 grid-rows-4 gap-0.5 text-[10px] font-bold text-center aspect-square w-full border-2 border-amber-700/80 bg-amber-50/20 dark:bg-stone-900 p-0.5 rounded">
          {SOUTH_INDIAN_GRID.map((cell) => {
            const occ = byRasi[cell.rasi] || [];
            const isUdaya = !useNavamsa && cell.rasi === prasannaData.udayaRasi;
            const isAruda = !useNavamsa && cell.rasi === prasannaData.arudaRasi;
            const isKavippu = !useNavamsa && cell.rasi === prasannaData.kavippuRasi;
            return (
              <div
                key={cell.rasi}
                style={{ gridRowStart: cell.row + 1, gridColumnStart: cell.col + 1 }}
                className={`border border-amber-300 dark:border-stone-700 flex flex-col justify-between p-1 overflow-hidden ${
                  isUdaya ? 'bg-amber-100/80 dark:bg-amber-950/50' : isAruda ? 'bg-emerald-50/90 dark:bg-emerald-950/35' : 'bg-white dark:bg-[#1E1815]'
                }`}
              >
                <div className="flex items-center justify-between gap-0.5 leading-none">
                  <span className="text-[8px] text-slate-400">{isTa ? cell.ta : cell.en}</span>
                  <div className="flex gap-0.5">
                    {isAruda && <span className="px-1 rounded bg-emerald-600 text-white text-[7.5px]">{isTa ? 'ஆரூ' : 'Ar'}</span>}
                    {isKavippu && <span className="px-1 rounded bg-rose-600 text-white text-[7.5px]">{isTa ? 'கவி' : 'Kav'}</span>}
                  </div>
                </div>
                <div className="flex flex-wrap justify-center gap-x-1 leading-tight my-auto">
                  {occ.map((p) => {
                    const lbl = isTa ? (SHORT_TA[p.id] || p.id) : (SHORT_EN[p.id] || p.id);
                    const retro = p.isRetrograde ? (isTa ? '(வ)' : '(R)') : '';
                    return (
                      <span key={p.id} className={p.id === 'lagna' ? 'text-[#7A1A22] dark:text-amber-300 font-black' : p.id === 'moon' ? 'text-indigo-700 dark:text-indigo-300' : 'text-slate-800 dark:text-stone-200'}>
                        {lbl}{retro}
                      </span>
                    );
                  })}
                </div>
              </div>
            );
          })}
          <div
            style={{ gridRowStart: 2, gridRowEnd: 4, gridColumnStart: 2, gridColumnEnd: 4 }}
            className="relative overflow-hidden border-2 border-amber-600 bg-amber-100/50 dark:bg-stone-900 flex flex-col items-center justify-center p-1.5 text-center"
          >
            <img src="/sri-yantra-center.png" alt="" aria-hidden="true" className="pointer-events-none select-none absolute inset-0 m-auto w-[80%] h-[80%] object-contain opacity-[0.14]" />
            <span className="relative z-10 text-xs font-black text-[#7A1A22] dark:text-amber-300">
              {useNavamsa ? tr('NAVAMSA (D9)', 'நவாம்சம்') : tr('PRASANNAM (D1)', 'பிரசன்னம்')}
            </span>
            {!useNavamsa && (
              <span className="relative z-10 text-[9.5px] font-bold text-stone-700 dark:text-stone-300 mt-0.5">
                {date} · {time}
              </span>
            )}
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-4">
      {/* Header & Inputs Card */}
      <div className="bg-white dark:bg-[#1E1815] border border-amber-200/80 dark:border-stone-700 rounded-2xl p-4 sm:p-5 shadow-xs space-y-4 print:hidden">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-100 dark:bg-amber-950/50 text-[#7A1A22] dark:text-amber-300 border border-amber-200 dark:border-amber-800/50">
              <Compass className="w-3.5 h-3.5" />
              {tr('Horary / Prashna Kundli · Thirukanitha', 'பிரசன்ன ஜாதகம் · திருக்கணிதம்')}
            </span>
            <h2 className="mt-1.5 text-lg sm:text-xl font-black text-slate-900 dark:text-stone-100">
              {tr('Prasannam (Horary Consultation Chart)', 'பிரசன்ன ஜாதகம் (ஆரூட & உதய கணிதம்)')}
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={captureNow}
              className="px-3.5 py-2 rounded-xl border border-amber-300 dark:border-amber-700 bg-amber-50 dark:bg-amber-950/40 text-[#7A1A22] dark:text-amber-300 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>{tr('Capture Current Moment', 'தற்போதைய நேரம்')}</span>
            </button>
            <button
              type="button"
              onClick={() => printElementById('printable-prasannam-report', `Prasannam_${clientName || date}`, { pageSize: 'A4 portrait', pageMargin: '8mm' })}
              className="px-4 py-2 rounded-xl bg-[#7A1A22] hover:bg-[#5E1219] text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer shadow-xs"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>{tr('Print / A4 PDF', 'A4 அச்சு / PDF')}</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs pt-2 border-t border-amber-100 dark:border-stone-800">
          <div>
            <label className="block text-[11px] font-bold text-slate-600 dark:text-stone-400 mb-1">{tr('Client / Questioner Name', 'கேள்வியாளர் பெயர்')}</label>
            <input type="text" value={clientName} onChange={(e) => setClientName(e.target.value)} placeholder={tr('Optional name', 'பெயர் (விருப்பம்)')} className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-stone-600 bg-slate-50 dark:bg-[#16110E]" />
          </div>
          <div>
            <label className="block text-[11px] font-bold text-slate-600 dark:text-stone-400 mb-1">{tr('Question Category', 'கேள்வி பிரிவு')}</label>
            <select value={category} onChange={(e) => setCategory(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-stone-600 bg-slate-50 dark:bg-[#16110E]">
              <option value="general">{tr('General Query', 'பொதுவான கேள்வி')}</option>
              <option value="marriage">{tr('Marriage / Alliance', 'திருமணம் / வரன்')}</option>
              <option value="career">{tr('Job / Business / Finance', 'தொழில் / வேலை / பணம்')}</option>
              <option value="health">{tr('Health / Recovery', 'ஆரோக்கியம் / நலம்')}</option>
              <option value="property">{tr('Property / Legal / Travel', 'சொத்து / வழக்கு / பயணம்')}</option>
            </select>
          </div>
          <div>
            <label className="block text-[11px] font-bold text-slate-600 dark:text-stone-400 mb-1">{tr('Aruda Number (1–108)', 'ஆரூட எண் (1–108)')}</label>
            <input type="number" min={1} max={108} value={arudaNumber} onChange={(e) => setArudaNumber(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-stone-600 bg-slate-50 dark:bg-[#16110E] font-mono font-bold" />
          </div>
          <div>
            <label className="block text-[11px] font-bold text-slate-600 dark:text-stone-400 mb-1">{tr('Client Janma Star (Optional)', 'ஜென்ம நட்சத்திரம் (விருப்பம்)')}</label>
            <select value={janmaNakIdx} onChange={(e) => setJanmaNakIdx(Number(e.target.value))} className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-stone-600 bg-slate-50 dark:bg-[#16110E]">
              <option value={-1}>{tr('-- Optional --', '-- விருப்பம் --')}</option>
              {NAKSHATRA_LIST.map((n) => <option key={n.idx} value={n.idx}>{isTa ? n.ta : n.en}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-[11px] font-bold text-slate-600 dark:text-stone-400 mb-1">{tr('Question Date', 'தேதி')}</label>
            <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-stone-600 bg-slate-50 dark:bg-[#16110E]" />
          </div>
          <div>
            <label className="block text-[11px] font-bold text-slate-600 dark:text-stone-400 mb-1">{tr('Question Time', 'நேரம்')}</label>
            <input type="time" value={time} onChange={(e) => setTime(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-stone-600 bg-slate-50 dark:bg-[#16110E]" />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-[11px] font-bold text-slate-600 dark:text-stone-400 mb-1">{tr('Specific Question / Notes', 'கேள்வி விவரம்')}</label>
            <input type="text" value={question} onChange={(e) => setQuestion(e.target.value)} placeholder={tr('Enter the client question...', 'கேள்வியை இங்கே எழுதவும்...')} className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-stone-600 bg-slate-50 dark:bg-[#16110E]" />
          </div>
        </div>

        <LocationHierarchyInput
          country={country} setCountry={setCountry}
          state={state} setState={setState}
          city={city} setCity={setCity}
          onLocationChange={handleLocationChange}
          required={false}
          theme="amber"
        />
      </div>

      {/* Printable & Screen Prasannam Results */}
      {prasannaData && (
        <div id="printable-prasannam-report" className="space-y-4">
          {/* Print Letterhead */}
          <div className="hidden print:block text-center border-b-2 border-[#7A1A22] pb-2 mb-2">
            <div className="text-[10px] font-bold text-[#7A1A22]">|| ஸ்ரீ கணேசாய நமஹ ||</div>
            <div className="text-base font-black uppercase text-[#7A1A22]">{lh.centerName || 'ASTROJIT PRASANNAM REPORT'}</div>
            <div className="text-xs font-bold mt-0.5">
              {tr('Prasannam (Horary) Consultation', 'பிரசன்ன ஜாதக அறிக்கை')} — {date} {time} ({city})
            </div>
            {(clientName || question) && (
              <div className="text-[11px] mt-1">
                {clientName ? <strong>{clientName}: </strong> : null}
                {question}
              </div>
            )}
          </div>

          {/* Key Prasanna Indicators Strip */}
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5 text-xs">
            <div className="p-3 rounded-xl bg-white dark:bg-[#1E1815] border border-amber-200 dark:border-stone-700">
              <div className="text-[10px] font-bold uppercase text-amber-800 dark:text-amber-400">{tr('Udaya Lagna', 'உதய லக்னம்')}</div>
              <div className="text-sm font-black text-[#7A1A22] dark:text-amber-300 mt-0.5">
                {isTa ? RASHIS[prasannaData.udayaRasi]?.ta : RASHIS[prasannaData.udayaRasi]?.en}
              </div>
            </div>
            <div className="p-3 rounded-xl bg-white dark:bg-[#1E1815] border border-emerald-200 dark:border-stone-700">
              <div className="text-[10px] font-bold uppercase text-emerald-800 dark:text-emerald-400">{tr(`Aruda (#${arudaNumber})`, `ஆரூடம் (#${arudaNumber})`)}</div>
              <div className="text-sm font-black text-emerald-700 dark:text-emerald-300 mt-0.5">
                {isTa ? RASHIS[prasannaData.arudaRasi]?.ta : RASHIS[prasannaData.arudaRasi]?.en}
              </div>
            </div>
            <div className="p-3 rounded-xl bg-white dark:bg-[#1E1815] border border-rose-200 dark:border-stone-700">
              <div className="text-[10px] font-bold uppercase text-rose-800 dark:text-rose-400">{tr('Kavippu', 'கவிப்பு')}</div>
              <div className="text-sm font-black text-rose-700 dark:text-rose-300 mt-0.5">
                {isTa ? RASHIS[prasannaData.kavippuRasi]?.ta : RASHIS[prasannaData.kavippuRasi]?.en}
              </div>
            </div>
            <div className="p-3 rounded-xl bg-white dark:bg-[#1E1815] border border-amber-200 dark:border-stone-700">
              <div className="text-[10px] font-bold uppercase text-amber-800 dark:text-amber-400">{tr('Hora Lord', 'ஹோரை')}</div>
              <div className="text-sm font-black text-slate-900 dark:text-stone-100 mt-0.5">
                {isTa ? prasannaData.hora.ta : `${prasannaData.hora.en} Hora`}
              </div>
            </div>
            <div className="p-3 rounded-xl bg-white dark:bg-[#1E1815] border border-indigo-200 dark:border-stone-700">
              <div className="text-[10px] font-bold uppercase text-indigo-800 dark:text-indigo-300">{tr('Prasanna Star', 'பிரசன்ன நட்சத்திரம்')}</div>
              <div className="text-sm font-black text-indigo-900 dark:text-indigo-200 mt-0.5">
                {prasannaData.moonP ? (isTa ? NAKSHATRAS[prasannaData.moonP.nakshatra]?.ta : NAKSHATRAS[prasannaData.moonP.nakshatra]?.en) : '—'}
              </div>
            </div>
          </div>

          {/* Karya Siddhi Verdict Card */}
          <div className={`rounded-2xl border p-4 space-y-2 ${
            prasannaData.verdict.key === 'good'
              ? 'bg-emerald-50/80 dark:bg-emerald-950/30 border-emerald-300 dark:border-emerald-800/50'
              : prasannaData.verdict.key === 'moderate'
              ? 'bg-amber-50/80 dark:bg-amber-950/30 border-amber-300 dark:border-amber-800/50'
              : 'bg-rose-50/80 dark:bg-rose-950/30 border-rose-300 dark:border-rose-800/50'
          }`}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 font-black text-sm text-slate-900 dark:text-stone-100">
                {prasannaData.verdict.key === 'good' ? <CheckCircle2 className="w-5 h-5 text-emerald-600" /> : prasannaData.verdict.key === 'moderate' ? <AlertTriangle className="w-5 h-5 text-amber-600" /> : <XCircle className="w-5 h-5 text-rose-600" />}
                <span>{tr('Karya Siddhi Verdict:', 'காரிய சித்தி பலன்:')} {isTa ? prasannaData.verdict.ta : prasannaData.verdict.en}</span>
              </div>
              <span className="px-3 py-1 rounded-full bg-white dark:bg-stone-900 border border-black/10 font-black text-xs">
                {prasannaData.score}%
              </span>
            </div>
            <ul className="list-disc pl-5 text-xs text-slate-700 dark:text-stone-300 space-y-1">
              {(isTa ? prasannaData.reasonsTa : prasannaData.reasonsEn).map((r, i) => <li key={i}>{r}</li>)}
              {prasannaData.tara && (
                <li>
                  <strong>{tr('Client Tara Balam:', 'ஜென்ம தாரா பலம்:')}</strong>{' '}
                  {isTa ? `${prasannaData.tara.ta} — ${prasannaData.tara.descTa}` : `${prasannaData.tara.en} — ${prasannaData.tara.descEn}`}
                </li>
              )}
            </ul>
          </div>

          {/* Prasanna Rasi (D1) Square Chart */}
          <div className="flex justify-center">
            <div className="w-full max-w-[440px]">
              {renderChart(false)}
            </div>
          </div>

          {/* JAMAKOL AARUDAM (DUAL-RING CHART & 8-JAMA ANALYSIS) */}
          {prasannaData.jamakol && (
            <div className="bg-white dark:bg-[#1E1815] border-2 border-amber-300 dark:border-amber-800/60 rounded-2xl p-4 space-y-3.5 shadow-xs">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-amber-200 dark:border-stone-800 pb-2.5">
                <div>
                  <span className="text-[10.5px] font-black uppercase tracking-wider text-amber-800 dark:text-amber-400">
                    {tr('Traditional Tamil Horary System', 'பாரம்பரிய தமிழ் பிரசன்ன முறை')}
                  </span>
                  <h3 className="text-sm sm:text-base font-black text-[#7A1A22] dark:text-amber-300">
                    {tr('Jamakol Aarudam (ஜாமக்கோள் ஆரூடம்) — Dual-Ring Chart', 'ஜாமக்கோள் ஆரூடம் — உள்வட்டம் & வெளிவட்டம்')}
                  </h3>
                </div>
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span className="px-2.5 py-1 rounded-lg bg-amber-100 dark:bg-amber-950/50 font-black text-[#7A1A22] dark:text-amber-300">
                    {prasannaData.jamakol.isDay ? tr(`Day Jama ${prasannaData.jamakol.jamaNum}/8`, `பகல் ஜாமம் ${prasannaData.jamakol.jamaNum}/8`) : tr(`Night Jama ${prasannaData.jamakol.jamaNum}/8`, `இரவு ஜாமம் ${prasannaData.jamakol.jamaNum}/8`)}
                  </span>
                  <span className="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-stone-800 font-mono text-[11px] font-bold">
                    {prasannaData.jamakol.jamaSpan}
                  </span>
                  <span className="px-2.5 py-1 rounded-lg bg-emerald-100 dark:bg-emerald-950/50 font-bold text-emerald-900 dark:text-emerald-300">
                    {tr('Jama Lord:', 'ஜாம அதிபதி:')} {isTa ? prasannaData.jamakol.jamaLord.ta : prasannaData.jamakol.jamaLord.en}
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
                {/* Dual-Ring Jamakol Chart */}
                <div className="lg:col-span-7 flex justify-center">
                  <div className="grid grid-cols-4 grid-rows-4 gap-0.5 text-[10px] font-bold text-center aspect-square w-full max-w-[440px] border-2 border-[#7A1A22] bg-amber-50/30 dark:bg-stone-900 p-0.5 rounded-lg">
                    {SOUTH_INDIAN_GRID.map((cell) => {
                      const innerOcc = prasannaData.planets.filter((p) => p.rasi === cell.rasi);
                      const outerOcc = prasannaData.jamakol.outerByRasi[cell.rasi] || [];
                      const isUdaya = cell.rasi === prasannaData.udayaRasi;
                      const isAruda = cell.rasi === prasannaData.arudaRasi;
                      const isKavippu = cell.rasi === prasannaData.kavippuRasi;
                      return (
                        <div
                          key={`jk-${cell.rasi}`}
                          style={{ gridRowStart: cell.row + 1, gridColumnStart: cell.col + 1 }}
                          className={`border border-amber-400/70 dark:border-stone-700 flex flex-col justify-between overflow-hidden ${
                            isKavippu ? 'bg-rose-50/90 dark:bg-rose-950/30' : isUdaya ? 'bg-amber-100/70 dark:bg-amber-950/40' : 'bg-white dark:bg-[#1E1815]'
                          }`}
                        >
                          {/* Outer Ring Strip: Jamakol Grahas & Udaya/Aruda/Kavippu */}
                          <div className="bg-[#7A1A22]/10 dark:bg-amber-950/50 border-b border-amber-300/60 dark:border-stone-700 px-1 py-0.5 flex flex-wrap items-center justify-center gap-x-1 text-[8.5px] font-black text-[#7A1A22] dark:text-amber-300 leading-tight">
                            {isUdaya && <span className="px-1 rounded bg-[#7A1A22] text-white">{isTa ? 'உத' : 'UD'}</span>}
                            {isAruda && <span className="px-1 rounded bg-emerald-700 text-white">{isTa ? 'ஆரூ' : 'AR'}</span>}
                            {isKavippu && <span className="px-1 rounded bg-rose-700 text-white">{isTa ? 'கவி' : 'KV'}</span>}
                            {outerOcc.map((og) => (
                              <span key={og.id}>{isTa ? og.ta : og.en}</span>
                            ))}
                          </div>
                          {/* Inner Box: Gochara Planets */}
                          <div className="p-1 flex flex-wrap justify-center gap-x-1 items-center my-auto text-[9.5px]">
                            {innerOcc.map((p) => (
                              <span key={p.id} className={p.id === 'lagna' ? 'text-indigo-800 dark:text-indigo-300 font-black' : 'text-slate-800 dark:text-stone-200'}>
                                {isTa ? (SHORT_TA[p.id] || p.id) : (SHORT_EN[p.id] || p.id)}
                              </span>
                            ))}
                          </div>
                          <div className="text-[7.5px] text-slate-400 px-1 text-right leading-none pb-0.5">
                            {isTa ? cell.ta : cell.en}
                          </div>
                        </div>
                      );
                    })}
                    <div
                      style={{ gridRowStart: 2, gridRowEnd: 4, gridColumnStart: 2, gridColumnEnd: 4 }}
                      className="relative overflow-hidden border-2 border-[#7A1A22] bg-amber-100/50 dark:bg-stone-900 flex flex-col items-center justify-center p-2 text-center"
                    >
                      <img src="/sri-yantra-center.png" alt="" aria-hidden="true" className="pointer-events-none select-none absolute inset-0 m-auto w-[78%] h-[78%] object-contain opacity-[0.14]" />
                      <span className="relative z-10 text-xs font-black text-[#7A1A22] dark:text-amber-300">
                        {tr('JAMAKOL AARUDAM', 'ஜாமக்கோள் ஆரூடம்')}
                      </span>
                      <span className="relative z-10 text-[9.5px] text-stone-700 dark:text-stone-300 mt-0.5 font-semibold">
                        {tr('Top Strip: Outer Jamakol', 'மேல்: வெளிவட்டம்')}
                      </span>
                      <span className="relative z-10 text-[9.5px] text-stone-600 dark:text-stone-400">
                        {tr('Center: Inner Gochara', 'உள்: கோச்சாரம்')}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Jamakol Interpretation & Legend */}
                <div className="lg:col-span-5 space-y-2.5 text-xs">
                  <div className="p-3 rounded-xl bg-amber-50/70 dark:bg-stone-900 border border-amber-200 dark:border-stone-700 space-y-1.5">
                    <div className="font-black text-[#7A1A22] dark:text-amber-300">
                      {tr('Kavippu & Aarudam Reading', 'கவிப்பு & ஆரூட பலன்')}
                    </div>
                    <ul className="list-disc pl-4 space-y-1 text-slate-700 dark:text-stone-300">
                      {(isTa ? prasannaData.jamakol.notesTa : prasannaData.jamakol.notesEn).map((n, idx) => (
                        <li key={idx}>{n}</li>
                      ))}
                    </ul>
                  </div>

                  <div className="p-3 rounded-xl bg-slate-50 dark:bg-stone-900 border border-slate-200 dark:border-stone-700 space-y-1 text-[11px]">
                    <div className="font-bold text-slate-800 dark:text-stone-200">{tr('Chart Legend', 'குறியீடுகள்')}</div>
                    <div className="flex flex-wrap gap-2">
                      <span><strong className="text-[#7A1A22]">{isTa ? 'உத' : 'UD'}:</strong> {tr('Udayam', 'உதயம்')}</span>
                      <span><strong className="text-emerald-700">{isTa ? 'ஆரூ' : 'AR'}:</strong> {tr('Aarudam', 'ஆரூடம்')}</span>
                      <span><strong className="text-rose-700">{isTa ? 'கவி' : 'KV'}:</strong> {tr('Kavippu', 'கவிப்பு')}</span>
                      <span><strong>{isTa ? 'பாம்பு' : 'Pam'}:</strong> {tr('Pambu (Rahu)', 'பாம்பு (ராகு)')}</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Planetary Positions Table */}
          <div className="bg-white dark:bg-[#1E1815] border border-amber-200 dark:border-stone-700 rounded-xl overflow-hidden">
            <div className="bg-amber-100/80 dark:bg-stone-800 px-3 py-2 text-xs font-black text-[#7A1A22] dark:text-amber-300 border-b border-amber-200 dark:border-stone-700">
              {tr('Planetary Positions at Question Moment', 'பிரசன்ன நேர கிரக நிலைகள்')}
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-xs border-collapse">
                <thead>
                  <tr className="bg-slate-50 dark:bg-stone-900 border-b border-slate-200 dark:border-stone-700 text-left font-bold">
                    <th className="px-3 py-1.5">{tr('Planet', 'கிரகம்')}</th>
                    <th className="px-3 py-1.5">{tr('Rasi', 'ராசி')}</th>
                    <th className="px-3 py-1.5">{tr('Degree', 'பாகை')}</th>
                    <th className="px-3 py-1.5">{tr('Nakshatra & Pada', 'நட்சத்திரம் & பாதம்')}</th>
                  </tr>
                </thead>
                <tbody>
                  {prasannaData.planets.map((p) => (
                    <tr key={p.id} className="border-b border-slate-100 dark:border-stone-800">
                      <td className="px-3 py-1.5 font-bold">
                        {isTa ? (p.info?.ta || p.id) : (p.info?.en || p.id)}
                        {p.isRetrograde ? (isTa ? ' (வ)' : ' (R)') : ''}
                      </td>
                      <td className="px-3 py-1.5">{isTa ? RASHIS[p.rasi]?.ta : RASHIS[p.rasi]?.en}</td>
                      <td className="px-3 py-1.5 font-mono text-[11px]">{p.degInSign || '—'}</td>
                      <td className="px-3 py-1.5">
                        {isTa ? NAKSHATRAS[p.nakshatra]?.ta : NAKSHATRAS[p.nakshatra]?.en} ({isTa ? `பா ${p.pada || 1}` : `Pd ${p.pada || 1}`})
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
