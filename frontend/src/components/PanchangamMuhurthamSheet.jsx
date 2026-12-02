import React, { useState, useEffect, useCallback } from 'react';
import {
  Search,
  MapPin,
  Printer,
  Download,
  FileSpreadsheet,
  Sparkles,
  Calendar,
  Clock,
  X,
  CheckCircle2,
} from 'lucide-react';
import { API } from '../api';
import LocationHierarchyInput from './LocationHierarchyInput';
import { lookupCoordinates } from '../data/geoCoordinates';
import { printElementById } from '../utils/printHelper';

const TAMIL_MONTH_OPTIONS = [
  { index: 0, en: 'Chithirai (Apr–May)', ta: 'சித்திரை (ஏப்–மே)' },
  { index: 1, en: 'Vaikasi (May–Jun)', ta: 'வைகாசி (மே–ஜூன்)' },
  { index: 2, en: 'Aani (Jun–Jul)', ta: 'ஆனி (ஜூன்–ஜூலை)' },
  { index: 3, en: 'Aadi (Jul–Aug)', ta: 'ஆடி (ஜூலை–ஆக)' },
  { index: 4, en: 'Avani (Aug–Sep)', ta: 'ஆவணி (ஆக–செப்)' },
  { index: 5, en: 'Purattasi (Sep–Oct)', ta: 'புரட்டாசி (செப்–அக்)' },
  { index: 6, en: 'Aippasi (Oct–Nov)', ta: 'ஐப்பசி (அக்–நவ)' },
  { index: 7, en: 'Karthigai (Nov–Dec)', ta: 'கார்த்திகை (நவ–டிச)' },
  { index: 8, en: 'Margazhi (Dec–Jan)', ta: 'மார்கழி (டிச–ஜன)' },
  { index: 9, en: 'Thai (Jan–Feb)', ta: 'தை (ஜன–பிப்)' },
  { index: 10, en: 'Maasi (Feb–Mar)', ta: 'மாசி (பிப்–மார்)' },
  { index: 11, en: 'Panguni (Mar–Apr)', ta: 'பங்குனி (மார்–ஏப்)' },
];

const YEAR_OPTIONS = Array.from({ length: 11 }, (_, idx) => 2025 + idx);

const TIMEZONE_OPTIONS = [
  { labelEn: 'Asia/Kolkata (IST, UTC+05:30)', labelTa: 'ஆசியா/கொல்கத்தா (IST, UTC+05:30)', value: 'Asia/Kolkata', offset: 5.5 },
  { labelEn: 'Asia/Colombo (SLT, UTC+05:30)', labelTa: 'ஆசியா/கொழும்பு (SLT, UTC+05:30)', value: 'Asia/Colombo', offset: 5.5 },
  { labelEn: 'Asia/Singapore (SGT, UTC+08:00)', labelTa: 'ஆசியா/சிங்கப்பூர் (SGT, UTC+08:00)', value: 'Asia/Singapore', offset: 8.0 },
  { labelEn: 'Asia/Kuala_Lumpur (MYT, UTC+08:00)', labelTa: 'ஆசியா/கோலாலம்பூர் (MYT, UTC+08:00)', value: 'Asia/Kuala_Lumpur', offset: 8.0 },
  { labelEn: 'Asia/Dubai (GST, UTC+04:00)', labelTa: 'ஆசியா/துபாய் (GST, UTC+04:00)', value: 'Asia/Dubai', offset: 4.0 },
  { labelEn: 'Europe/London (GMT/BST, UTC+00:00)', labelTa: 'ஐரோப்பா/லண்டன் (GMT/BST, UTC+00:00)', value: 'Europe/London', offset: 0.0 },
  { labelEn: 'America/New_York (EST, UTC-05:00)', labelTa: 'அமெரிக்கா/நியூயார்க் (EST, UTC-05:00)', value: 'America/New_York', offset: -5.0 },
  { labelEn: 'America/Los_Angeles (PST, UTC-08:00)', labelTa: 'அமெரிக்கா/லாஸ் ஏஞ்சல்ஸ் (PST, UTC-08:00)', value: 'America/Los_Angeles', offset: -8.0 },
  { labelEn: 'Australia/Sydney (AEST, UTC+10:00)', labelTa: 'ஆஸ்திரேலியா/சிட்னி (AEST, UTC+10:00)', value: 'Australia/Sydney', offset: 10.0 },
];

const PLANET_CODES = [
  { key: 'Sun', en: 'Su', ta: 'சூ' },
  { key: 'Mars', en: 'Ma', ta: 'செ' },
  { key: 'Mercury', en: 'Me', ta: 'பு' },
  { key: 'Jupiter', en: 'Ju', ta: 'கு' },
  { key: 'Venus', en: 'Ve', ta: 'சு' },
  { key: 'Saturn', en: 'Sa', ta: 'சனி' },
  { key: 'Rahu', en: 'Ra', ta: 'ரா' },
  { key: 'Ketu', en: 'Ke', ta: 'கே' },
];

function resolveTimezoneNameByOffset(offset) {
  const n = Number(offset);
  const match = TIMEZONE_OPTIONS.find((item) => Math.abs(item.offset - n) < 0.01);
  return match ? match.value : 'Asia/Kolkata';
}

function formatLocalizedTime(str, isTa) {
  if (!str) return '';
  if (!isTa) return String(str);
  return String(str)
    .replace(/\bAM\b/g, 'மு.ப')
    .replace(/\bPM\b/g, 'பி.ப');
}

export default function PanchangamMuhurthamSheet({ lang = 'en', defaultLocation = null }) {
  const isTa = lang === 'ta';
  const tr = useCallback((enText, taText) => (isTa ? taText : enText), [isTa]);

  const currentYear = new Date().getFullYear();
  const initialYear = YEAR_OPTIONS.includes(currentYear) ? currentYear : 2026;
  const initialCity = defaultLocation?.city || 'Chennai';
  const initialCoords = lookupCoordinates(initialCity, defaultLocation?.state || 'Tamil Nadu', defaultLocation?.country || 'India');

  const [year, setYear] = useState(initialYear);
  const [tamilMonthIndex, setTamilMonthIndex] = useState(0); // Chithirai default
  const [country, setCountry] = useState(defaultLocation?.country || 'India');
  const [state, setState] = useState(defaultLocation?.state || 'Tamil Nadu');
  const [city, setCity] = useState(initialCity);
  const [lat, setLat] = useState(String(initialCoords?.latDec ?? 13.0827));
  const [lon, setLon] = useState(String(initialCoords?.lonDec ?? 80.2707));
  const [timezone, setTimezone] = useState('Asia/Kolkata');
  const [utcOffset, setUtcOffset] = useState(initialCoords?.tz ?? 5.5);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [sheet, setSheet] = useState(null);
  const [selectedRow, setSelectedRow] = useState(null);

  const loadSheet = useCallback(async (override = null) => {
    setLoading(true);
    setError('');
    try {
      const targetYear = Number(override?.year ?? year);
      const targetMonthIdx = Number(override?.tamilMonthIndex ?? tamilMonthIndex);
      const payload = {
        year: targetYear,
        tamilMonthIndex: targetMonthIdx,
        country: override?.country ?? country,
        state: override?.state ?? state,
        city: override?.city ?? city,
        lat: parseFloat(override?.lat ?? lat) || 13.0827,
        lon: parseFloat(override?.lon ?? lon) || 80.2707,
        utcOffset: Number(override?.utcOffset ?? utcOffset) || 5.5,
        timezone: override?.timezone ?? timezone,
      };
      const data = await API.getPanchangamMuhurthamSheet(payload);
      setSheet(data);
    } catch (err) {
      setError(err.message || tr('Failed to calculate Panchangam Muhurtham sheet.', 'பஞ்சாங்க முகூர்த்த அட்டவணை கணக்கிடுவதில் பிழை.'));
    } finally {
      setLoading(false);
    }
  }, [year, tamilMonthIndex, country, state, city, lat, lon, utcOffset, timezone, tr]);

  useEffect(() => {
    loadSheet({ year: initialYear, tamilMonthIndex: 0 });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleLocationSelected = ({ country: nextC, state: nextS, city: nextCity, lat: nextLat, lon: nextLon }) => {
    const resolved = lookupCoordinates(nextCity, nextS, nextC);
    const parsedLat = Number.isFinite(nextLat) ? nextLat : resolved?.latDec;
    const parsedLon = Number.isFinite(nextLon) ? nextLon : resolved?.lonDec;
    const nextOffset = resolved?.tz ?? utcOffset;
    const nextTz = resolveTimezoneNameByOffset(nextOffset);
    if (Number.isFinite(parsedLat)) setLat(String(Number(parsedLat).toFixed(4)));
    if (Number.isFinite(parsedLon)) setLon(String(Number(parsedLon).toFixed(4)));
    setUtcOffset(nextOffset);
    setTimezone(nextTz);
  };

  const handleTimezoneSelect = (tzValue) => {
    setTimezone(tzValue);
    const found = TIMEZONE_OPTIONS.find((item) => item.value === tzValue);
    if (found) setUtcOffset(found.offset);
  };

  const handlePrint = () => {
    const mName = sheet?.config?.tamilMonthEn || 'Panchangam';
    printElementById('printable-panchangam-sheet', `Panchangam_Muhurtham_${mName}_${year}`, {
      pageSize: 'A4 landscape',
      pageMargin: '5mm',
    });
  };

  const handleExportCsv = () => {
    if (!sheet) return;
    const rows = [];
    const pushRows = (catLabel, list) => {
      (list || []).forEach((r) => {
        rows.push([
          catLabel,
          isTa ? r.tamilDayStr : r.tamilDateEn,
          isTa ? r.engDateTa : r.engDateEn,
          isTa ? r.weekdayTa : r.weekdayEn,
          isTa ? r.tithiTa : r.tithiEn,
          isTa ? `${r.nakTa} பா.${r.pada}` : `${r.nakEn} P${r.pada}`,
          isTa ? r.tamilYogaTa : r.tamilYogaEn,
          isTa ? r.spanTa : r.spanEn,
          r.thaliWindow || '-',
          isTa ? r.lagnaTa : r.lagnaEn,
        ]);
      });
    };
    pushRows(tr('Marriage & Auspicious', 'திருமணம் / சுபம்'), sheet.tables?.marriage);
    pushRows(tr('Shanthi Muhurtham', 'சாந்தி முகூர்த்தம்'), sheet.tables?.shanthi);
    pushRows(tr('Grihapravesam', 'கிரகப்பிரவேசம்'), sheet.tables?.grihapravesam);
    pushRows(tr('Kumbabhishekam', 'கும்பாபிஷேகம்'), sheet.tables?.kumbabhishekam);
    pushRows(tr('Ear Piercing', 'காது குத்த'), sheet.tables?.kathuKuthu);
    pushRows(tr('New Vehicle', 'புது வாகனம் ஏற'), sheet.tables?.vehicle);
    pushRows(tr('Debt Repayment', 'கடன் தீர்க்க'), sheet.tables?.debtRepay);
    pushRows(tr('Subha Delivery', 'ஆபரேஷன் குழந்தை பெற'), sheet.tables?.delivery);

    const headers = isTa
      ? ['பிரிவு', 'தமிழ் தேதி', 'ஆங்கில தேதி', 'வாரம்', 'திதி', 'நட்சத்திரம்', 'யோகம்', 'நேரம்', 'தாலி கட்ட நேரம்', 'லக்னம்']
      : ['Category', 'Tamil Date', 'Eng Date', 'Day', 'Tithi', 'Nakshatra', 'Yoga', 'Time Span', 'Thali / Pushkara Window', 'Lagna'];
    const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const csv = '\uFEFF' + [headers.map(esc).join(','), ...rows.map((r) => r.map(esc).join(','))].join('\r\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Panchangam_Muhurtham_${sheet.config?.tamilMonthEn}_${year}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  // Helper to get planets sitting in a given South-Indian Rasi index (0..11)
  const getPlanetsInRasi = (rasiIdx) => {
    const init = sheet?.gochara?.initialPositions || {};
    return PLANET_CODES
      .filter((p) => init[p.key] === rasiIdx)
      .map((p) => (isTa ? p.ta : p.en))
      .join(' ');
  };

  const monthTitle = isTa
    ? `${sheet?.config?.tamilMonthTa || ''} மாதம்`
    : `${sheet?.config?.tamilMonthEn || ''} Month`;

  return (
    <div className="space-y-4">
      {/* Header & Controls Card */}
      <div className="bg-white dark:bg-[#1E1815] border border-slate-200 dark:border-stone-700/80 rounded-2xl p-4 sm:p-5 shadow-xs space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold bg-amber-50 dark:bg-amber-950/50 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-800/60">
                <Sparkles className="w-3.5 h-3.5" />
                {tr('Thirukanitha (Drik) • Pushkara Navamsam', 'திருக்கணிதம் (திருக்) • புஷ்கர நவாம்சம்')}
              </span>
              {sheet?.config?.fromDate && (
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-slate-100 dark:bg-stone-800 text-slate-700 dark:text-stone-300">
                  <Calendar className="w-3.5 h-3.5" />
                  {sheet.config.fromDate} → {sheet.config.toDate} ({sheet.config.totalDays} {tr('days', 'நாட்கள்')})
                </span>
              )}
            </div>
            <h2 className="mt-2 text-lg sm:text-xl font-black text-slate-900 dark:text-stone-100">
              {tr('Panchangam - Muhurtham', 'பஞ்சாங்கம் - முகூர்த்தம்')}
            </h2>
          </div>

          {sheet && (
            <div className="flex flex-wrap items-center gap-2">
              <button type="button" onClick={handlePrint} className="px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold shadow-xs cursor-pointer flex items-center gap-1.5">
                <Download className="w-3.5 h-3.5" />
                {tr('Download PDF', 'PDF பதிவிறக்கம்')}
              </button>
              <button type="button" onClick={handlePrint} className="px-3.5 py-2 rounded-xl border border-slate-200 dark:border-stone-700 bg-slate-50 dark:bg-stone-900 text-slate-700 dark:text-stone-200 text-xs font-bold cursor-pointer flex items-center gap-1.5">
                <Printer className="w-3.5 h-3.5" />
                {tr('Print', 'அச்சிடு')}
              </button>
              <button type="button" onClick={handleExportCsv} className="px-3.5 py-2 rounded-xl border border-emerald-200 dark:border-emerald-800/60 bg-emerald-50 dark:bg-emerald-950/35 text-emerald-700 dark:text-emerald-300 text-xs font-bold cursor-pointer flex items-center gap-1.5">
                <FileSpreadsheet className="w-3.5 h-3.5" />
                {tr('Export CSV', 'CSV ஏற்றுமதி')}
              </button>
            </div>
          )}
        </div>

        {/* Year + Tamil Month + Location Controls */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3 items-end pt-3 border-t border-slate-200 dark:border-stone-800">
          <div className="lg:col-span-2 space-y-1">
            <label className="block text-[11px] font-bold uppercase text-slate-500 dark:text-stone-400">{tr('Year', 'ஆண்டு')}</label>
            <select
              value={year}
              onChange={(e) => {
                const yVal = Number(e.target.value);
                setYear(yVal);
                loadSheet({ year: yVal });
              }}
              className="w-full px-3 py-2.5 rounded-xl border border-slate-300 dark:border-stone-600 bg-slate-50 dark:bg-[#16110E] text-sm font-bold text-slate-900 dark:text-stone-100 cursor-pointer"
            >
              {YEAR_OPTIONS.map((yr) => <option key={yr} value={yr}>{yr}</option>)}
            </select>
          </div>

          <div className="lg:col-span-4 space-y-1">
            <label className="block text-[11px] font-bold uppercase text-slate-500 dark:text-stone-400">{tr('Tamil Month', 'தமிழ் மாதம்')}</label>
            <select
              value={tamilMonthIndex}
              onChange={(e) => {
                const mIdx = Number(e.target.value);
                setTamilMonthIndex(mIdx);
                loadSheet({ tamilMonthIndex: mIdx });
              }}
              className="w-full px-3 py-2.5 rounded-xl border border-slate-300 dark:border-stone-600 bg-slate-50 dark:bg-[#16110E] text-sm font-bold text-slate-900 dark:text-stone-100 cursor-pointer"
            >
              {TAMIL_MONTH_OPTIONS.map((mOpt) => (
                <option key={mOpt.index} value={mOpt.index}>{isTa ? mOpt.ta : mOpt.en}</option>
              ))}
            </select>
          </div>

          <div className="lg:col-span-2 space-y-1">
            <label className="block text-[11px] font-bold uppercase text-slate-500 dark:text-stone-400">{tr('Latitude', 'அட்சரேகை')}</label>
            <input type="number" step="0.0001" value={lat} onChange={(e) => setLat(e.target.value)} className="w-full px-3 py-2.5 rounded-xl border border-slate-300 dark:border-stone-600 bg-slate-50 dark:bg-[#16110E] text-sm font-mono font-semibold text-slate-900 dark:text-stone-100" />
          </div>

          <div className="lg:col-span-2 space-y-1">
            <label className="block text-[11px] font-bold uppercase text-slate-500 dark:text-stone-400">{tr('Longitude', 'தீர்க்கரேகை')}</label>
            <input type="number" step="0.0001" value={lon} onChange={(e) => setLon(e.target.value)} className="w-full px-3 py-2.5 rounded-xl border border-slate-300 dark:border-stone-600 bg-slate-50 dark:bg-[#16110E] text-sm font-mono font-semibold text-slate-900 dark:text-stone-100" />
          </div>

          <div className="lg:col-span-2">
            <button type="button" onClick={() => loadSheet()} disabled={loading} className="w-full px-4 py-2.5 rounded-xl bg-amber-600 hover:bg-amber-700 disabled:opacity-60 text-white text-sm font-bold shadow-xs cursor-pointer flex items-center justify-center gap-2">
              <Search className="w-4 h-4" />
              {loading ? tr('Calculating...', 'கணக்கிடுகிறது...') : tr('Calculate', 'கணக்கிடு')}
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 items-end">
          <div className="lg:col-span-9">
            <LocationHierarchyInput
              labelCountry={tr('Country *', 'நாடு *')}
              labelState={tr('State / Province *', 'மாநிலம் *')}
              labelCity={tr('City', 'நகரம்')}
              placeholderState={tr('State or Province', 'மாநிலம்')}
              cityPlaceholder={tr('Search city...', 'நகரம்...')}
              matchingCitiesLabel={tr('Matching Cities', 'பொருந்தும் நகரங்கள்')}
              clickToSelectLabel={tr('Click to select', 'தேர்வு')}
              country={country}
              setCountry={setCountry}
              state={state}
              setState={setState}
              city={city}
              setCity={setCity}
              onLocationChange={handleLocationSelected}
              required={false}
              theme="amber"
            />
          </div>
          <div className="lg:col-span-3 space-y-1">
            <label className="block text-[11px] font-bold uppercase text-slate-500 dark:text-stone-400 flex items-center gap-1">
              <MapPin className="w-3 h-3 text-amber-600" /> {tr('Timezone', 'நேர மண்டலம்')}
            </label>
            <select value={timezone} onChange={(e) => handleTimezoneSelect(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-stone-600 bg-slate-50 dark:bg-[#16110E] text-xs font-semibold text-slate-900 dark:text-stone-100 cursor-pointer">
              {TIMEZONE_OPTIONS.map((tzOpt) => <option key={tzOpt.value} value={tzOpt.value}>{isTa ? tzOpt.labelTa : tzOpt.labelEn}</option>)}
            </select>
          </div>
        </div>

        {error && (
          <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 text-xs font-semibold">
            {error}
          </div>
        )}
      </div>

      {/* TRADITIONAL 3-COLUMN PANCHANGAM SHEET */}
      {sheet && (
        <div id="printable-panchangam-sheet" className="bg-white dark:bg-[#1A1512] border-2 border-slate-700 dark:border-stone-600 rounded-xl overflow-hidden shadow-md text-[11px] text-slate-900 dark:text-stone-100">
          <div className="grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x-2 divide-slate-700 dark:divide-stone-600">
            {/* ==================== LEFT PANEL (6 cols -> 9-Column Muhurtham + Homam Lists) ==================== */}
            <div className="lg:col-span-6 flex flex-col justify-between divide-y divide-slate-700 dark:divide-stone-600 min-w-0">
              <div>
                {/* Header */}
                <div className="bg-amber-100/90 dark:bg-stone-800 px-3 py-1.5 text-center font-black text-sm border-b border-slate-700 dark:border-stone-600 text-amber-950 dark:text-amber-300">
                  {monthTitle}
                </div>

                {/* 9-Column Header */}
                <div className="overflow-x-auto">
                  <table className="w-full border-collapse text-[10px]">
                    <thead>
                      <tr className="bg-slate-100 dark:bg-stone-900 border-b border-slate-700 dark:border-stone-600 font-bold text-center">
                        <th className="px-0.5 py-1 border-r border-slate-400 dark:border-stone-700">{tr('Date', 'தேதி')}</th>
                        <th className="px-0.5 py-1 border-r border-slate-400 dark:border-stone-700">{tr('Eng', 'ஆங்')}</th>
                        <th className="px-0.5 py-1 border-r border-slate-400 dark:border-stone-700">{tr('Day', 'வாரம்')}</th>
                        <th className="px-0.5 py-1 border-r border-slate-400 dark:border-stone-700">{tr('Tithi', 'திதி')}</th>
                        <th className="px-0.5 py-1 border-r border-slate-400 dark:border-stone-700">{tr('Star', 'நட்')}</th>
                        <th className="px-0.5 py-1 border-r border-slate-400 dark:border-stone-700">{tr('Yoga', 'யோகம்')}</th>
                        <th className="px-0.5 py-1 border-r border-slate-400 dark:border-stone-700">{tr('Nokku/Sool', 'நோக்கு/சூலம்')}</th>
                        <th className="px-0.5 py-1 border-r border-slate-400 dark:border-stone-700">{tr('Span', 'நேரம்')}</th>
                        <th className="px-0.5 py-1 border-r border-slate-400 dark:border-stone-700 text-indigo-800 dark:text-amber-300">{tr('Thali / Pushkara', 'தாலி கட்ட நேரம்')}</th>
                        <th className="px-0.5 py-1">{tr('Lagna', 'லக்னம்')}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {/* Sub-header 1: Marriage & Auspicious */}
                      <tr>
                        <td colSpan={10} className="px-2 py-1 font-black bg-emerald-50/90 dark:bg-emerald-950/30 border-b border-slate-400 dark:border-stone-700 text-emerald-950 dark:text-emerald-200 leading-snug">
                          {tr(
                            'Marriage / Seemantham / Upanayanam / Vasalkal / Griharambam / Mangalya Gold Melting / New Vehicle / Vidyarambam / Business Start / Borrowing',
                            'திருமணம் / சீமந்தம் / உபநயனம் / வாசல்கால் வைக்க / கிரக ஆரம்பம் / மாங்கல்யப் பொன் உருக்கு / புது வண்டி வாங்க / வித்யாரம்பம் / தொழில் தொடங்க / கடன் வாங்க'
                          )}
                        </td>
                      </tr>
                      {sheet.tables.marriage.length === 0 ? (
                        <tr><td colSpan={10} className="px-2 py-2 text-center text-slate-400 italic">{tr('No Marriage Muhurthams in this month', 'இம்மாதத்தில் திருமண முகூர்த்தம் இல்லை')}</td></tr>
                      ) : (
                        sheet.tables.marriage.map((r) => (
                          <tr key={`mar-${r.isoDate}`} onClick={() => setSelectedRow(r)} className="hover:bg-amber-50/70 dark:hover:bg-stone-800/70 cursor-pointer border-b border-slate-200 dark:border-stone-800 text-center">
                            <td className="px-1 py-1 border-r border-slate-300 dark:border-stone-700 font-black">{r.tamilDayStr}</td>
                            <td className="px-1 py-1 border-r border-slate-300 dark:border-stone-700 whitespace-nowrap">{isTa ? r.engDateTa : r.engDateEn}</td>
                            <td className="px-1 py-1 border-r border-slate-300 dark:border-stone-700">{isTa ? r.weekdayTa : r.weekdayEn}</td>
                            <td className="px-1 py-1 border-r border-slate-300 dark:border-stone-700">{isTa ? r.tithiShortTa : r.tithiEn.split(' ')[0]}</td>
                            <td className="px-1 py-1 border-r border-slate-300 dark:border-stone-700">{isTa ? r.nakShortTa : r.nakEn.slice(0, 4)}</td>
                            <td className="px-1 py-1 border-r border-slate-300 dark:border-stone-700">{isTa ? r.tamilYogaShortTa : r.tamilYogaEn.slice(0, 5)}</td>
                            <td className="px-1 py-1 border-r border-slate-300 dark:border-stone-700 whitespace-nowrap text-[10px]">{isTa ? `${r.nokkuShortTa || ''}/${(r.soolamDirTa || '').slice(0, 2)}` : `${(r.nokkuEn || '').split(' ')[0]}/${(r.soolamDirEn || '').slice(0, 1)}`}</td>
                            <td className="px-1 py-1 border-r border-slate-300 dark:border-stone-700 whitespace-nowrap">{(isTa ? r.spanTa : r.spanEn).replace(/^(காலை |Morning )/, '')}</td>
                            <td className="px-1 py-1 border-r border-slate-300 dark:border-stone-700 font-black text-indigo-700 dark:text-amber-300 whitespace-nowrap">{r.thaliWindow}</td>
                            <td className="px-1 py-1 whitespace-nowrap font-bold">{isTa ? r.lagnaTa : r.lagnaEn}</td>
                          </tr>
                        ))
                      )}

                      {/* Agni Warning Footnote */}
                      {sheet.agniNakshatram?.activeInMonth && (
                        <tr>
                          <td colSpan={10} className="px-2 py-1 text-[10px] font-semibold bg-rose-50/80 dark:bg-rose-950/30 text-rose-900 dark:text-rose-200 border-b border-slate-400 dark:border-stone-700">
                            {tr(
                              `(Agni Nakshatram begins ${sheet.agniNakshatram.start.ddMmYyyy}; avoid Griharambam, Grihapravesam, Kumbabhishekam & Vasalkal during Kathiri.)`,
                              `(அக்னி நட்சத்திரம் ${sheet.agniNakshatram.start.tamilMonthTa} ${sheet.agniNakshatram.start.tamilDay} முதல் ஆரம்பமாவதால் அக்காலத்தில் கிரகாரம்பம், கிரகப்பிரவேசம், கும்பாபிஷேகம், வாசல்கால் வைப்பதைத் தவிர்ப்பது நல்லது.)`
                            )}
                          </td>
                        </tr>
                      )}

                      {/* Sub-header 2: Shanthi Muhurtham */}
                      <tr>
                        <td colSpan={7} className="px-2 py-1 font-black bg-slate-100/90 dark:bg-stone-800/80 border-b border-slate-400 dark:border-stone-700">
                          {tr('Shanthi Muhurtham', 'சாந்தி முகூர்த்தம்')}
                        </td>
                        <td colSpan={3} className="px-2 py-1 font-bold text-center bg-slate-100/90 dark:bg-stone-800/80 border-b border-slate-400 dark:border-stone-700">
                          {tr('Night', 'இரவு')}
                        </td>
                      </tr>
                      {sheet.tables.shanthi.map((r) => (
                        <tr key={`sha-${r.isoDate}`} onClick={() => setSelectedRow(r)} className="hover:bg-amber-50/70 dark:hover:bg-stone-800/70 cursor-pointer border-b border-slate-200 dark:border-stone-800 text-center">
                          <td className="px-1 py-1 border-r border-slate-300 dark:border-stone-700 font-black">{r.tamilDayStr}</td>
                          <td className="px-1 py-1 border-r border-slate-300 dark:border-stone-700 whitespace-nowrap">{isTa ? r.engDateTa : r.engDateEn}</td>
                          <td className="px-1 py-1 border-r border-slate-300 dark:border-stone-700">{isTa ? r.weekdayTa : r.weekdayEn}</td>
                          <td className="px-1 py-1 border-r border-slate-300 dark:border-stone-700">{isTa ? r.tithiShortTa : r.tithiEn.split(' ')[0]}</td>
                          <td className="px-1 py-1 border-r border-slate-300 dark:border-stone-700">{isTa ? r.nakShortTa : r.nakEn.slice(0, 4)}</td>
                          <td className="px-1 py-1 border-r border-slate-300 dark:border-stone-700">{isTa ? r.tamilYogaShortTa : r.tamilYogaEn.slice(0, 5)}</td>
                          <td className="px-1 py-1 border-r border-slate-300 dark:border-stone-700 whitespace-nowrap text-[10px]">{isTa ? `${r.nokkuShortTa || ''}/${(r.soolamDirTa || '').slice(0, 2)}` : `${(r.nokkuEn || '').split(' ')[0]}/${(r.soolamDirEn || '').slice(0, 1)}`}</td>
                          <td className="px-1 py-1 border-r border-slate-300 dark:border-stone-700 whitespace-nowrap">{(isTa ? r.spanTa : r.spanEn).replace(/^(இரவு |Night )/, '')}</td>
                          <td className="px-1 py-1 border-r border-slate-300 dark:border-stone-700 font-black text-indigo-700 dark:text-amber-300 whitespace-nowrap">{r.thaliWindow}</td>
                          <td className="px-1 py-1 whitespace-nowrap font-semibold">{isTa ? r.lagnaTa : r.lagnaEn}</td>
                        </tr>
                      ))}

                      {/* Sub-header 3: Grihapravesam */}
                      <tr>
                        <td colSpan={7} className="px-2 py-1 font-black bg-slate-100/90 dark:bg-stone-800/80 border-b border-slate-400 dark:border-stone-700">
                          {tr('Grihapravesam (Housewarming)', 'கிரகப்பிரவேசம்')}
                        </td>
                        <td colSpan={3} className="px-2 py-1 font-bold text-center bg-slate-100/90 dark:bg-stone-800/80 border-b border-slate-400 dark:border-stone-700">
                          {tr('Early Morning', 'அதிகாலை')}
                        </td>
                      </tr>
                      {sheet.tables.grihapravesam.length === 0 ? (
                        <tr><td colSpan={10} className="px-2 py-1 text-center text-slate-400 italic">—</td></tr>
                      ) : (
                        sheet.tables.grihapravesam.map((r) => (
                          <tr key={`gri-${r.isoDate}`} onClick={() => setSelectedRow(r)} className="hover:bg-amber-50/70 dark:hover:bg-stone-800/70 cursor-pointer border-b border-slate-200 dark:border-stone-800 text-center">
                            <td className="px-1 py-1 border-r border-slate-300 dark:border-stone-700 font-black">{r.tamilDayStr}</td>
                            <td className="px-1 py-1 border-r border-slate-300 dark:border-stone-700 whitespace-nowrap">{isTa ? r.engDateTa : r.engDateEn}</td>
                            <td className="px-1 py-1 border-r border-slate-300 dark:border-stone-700">{isTa ? r.weekdayTa : r.weekdayEn}</td>
                            <td className="px-1 py-1 border-r border-slate-300 dark:border-stone-700">{isTa ? r.tithiShortTa : r.tithiEn.split(' ')[0]}</td>
                            <td className="px-1 py-1 border-r border-slate-300 dark:border-stone-700">{isTa ? r.nakShortTa : r.nakEn.slice(0, 4)}</td>
                            <td className="px-1 py-1 border-r border-slate-300 dark:border-stone-700">{isTa ? r.tamilYogaShortTa : r.tamilYogaEn.slice(0, 5)}</td>
                            <td className="px-1 py-1 border-r border-slate-300 dark:border-stone-700 whitespace-nowrap text-[10px]">{isTa ? `${r.nokkuShortTa || ''}/${(r.soolamDirTa || '').slice(0, 2)}` : `${(r.nokkuEn || '').split(' ')[0]}/${(r.soolamDirEn || '').slice(0, 1)}`}</td>
                            <td className="px-1 py-1 border-r border-slate-300 dark:border-stone-700 whitespace-nowrap">{(isTa ? r.spanTa : r.spanEn).replace(/^(அதிகாலை |Early Morning )/, '')}</td>
                            <td className="px-1 py-1 border-r border-slate-300 dark:border-stone-700 font-black text-indigo-700 dark:text-amber-300 whitespace-nowrap">{r.thaliWindow}</td>
                            <td className="px-1 py-1 whitespace-nowrap font-semibold">{isTa ? r.lagnaTa : r.lagnaEn}</td>
                          </tr>
                        ))
                      )}

                      {/* Sub-header 4: Kumbabhishekam */}
                      <tr>
                        <td colSpan={7} className="px-2 py-1 font-black bg-slate-100/90 dark:bg-stone-800/80 border-b border-slate-400 dark:border-stone-700">
                          {tr('Kumbabhishekam', 'கும்பாபிஷேகம்')}
                        </td>
                        <td colSpan={3} className="px-2 py-1 font-bold text-center bg-slate-100/90 dark:bg-stone-800/80 border-b border-slate-400 dark:border-stone-700">
                          {tr('Morning', 'காலை')}
                        </td>
                      </tr>
                      {sheet.tables.kumbabhishekam.length === 0 ? (
                        <tr><td colSpan={10} className="px-2 py-1 text-center text-slate-400 italic">—</td></tr>
                      ) : (
                        sheet.tables.kumbabhishekam.map((r) => (
                          <tr key={`kum-${r.isoDate}`} onClick={() => setSelectedRow(r)} className="hover:bg-amber-50/70 dark:hover:bg-stone-800/70 cursor-pointer border-b border-slate-200 dark:border-stone-800 text-center">
                            <td className="px-1 py-1 border-r border-slate-300 dark:border-stone-700 font-black">{r.tamilDayStr}</td>
                            <td className="px-1 py-1 border-r border-slate-300 dark:border-stone-700 whitespace-nowrap">{isTa ? r.engDateTa : r.engDateEn}</td>
                            <td className="px-1 py-1 border-r border-slate-300 dark:border-stone-700">{isTa ? r.weekdayTa : r.weekdayEn}</td>
                            <td className="px-1 py-1 border-r border-slate-300 dark:border-stone-700">{isTa ? r.tithiShortTa : r.tithiEn.split(' ')[0]}</td>
                            <td className="px-1 py-1 border-r border-slate-300 dark:border-stone-700">{isTa ? r.nakShortTa : r.nakEn.slice(0, 4)}</td>
                            <td className="px-1 py-1 border-r border-slate-300 dark:border-stone-700">{isTa ? r.tamilYogaShortTa : r.tamilYogaEn.slice(0, 5)}</td>
                            <td className="px-1 py-1 border-r border-slate-300 dark:border-stone-700 whitespace-nowrap text-[10px]">{isTa ? `${r.nokkuShortTa || ''}/${(r.soolamDirTa || '').slice(0, 2)}` : `${(r.nokkuEn || '').split(' ')[0]}/${(r.soolamDirEn || '').slice(0, 1)}`}</td>
                            <td className="px-1 py-1 border-r border-slate-300 dark:border-stone-700 whitespace-nowrap">{(isTa ? r.spanTa : r.spanEn).replace(/^(காலை |Morning )/, '')}</td>
                            <td className="px-1 py-1 border-r border-slate-300 dark:border-stone-700 font-black text-indigo-700 dark:text-amber-300 whitespace-nowrap">{r.thaliWindow}</td>
                            <td className="px-1 py-1 whitespace-nowrap font-semibold">{isTa ? r.lagnaTa : r.lagnaEn}</td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Bottom-Left Mini Tables Grid: Homam Lists + Agni & Vastu */}
              <div className="grid grid-cols-3 divide-x divide-slate-500 dark:divide-stone-700 text-[10px]">
                <div className="divide-y divide-slate-500 dark:divide-stone-700">
                  <div className="p-1.5">
                    <div className="font-black underline mb-1">{tr('Ganapathi Homam', 'கணபதி ஹோமத்திற்கு')}</div>
                    {sheet.tables.ganapathiHomam.map((d) => (
                      <div key={`gh-${d.isoDate}`} onClick={() => setSelectedRow(d)} className="cursor-pointer hover:underline leading-tight">
                        {isTa ? `${d.tamilDateTa} ${d.engDateTa} ${d.weekdayTa}` : `${d.tamilDateEn} • ${d.engDateEn} ${d.weekdayEn}`}
                      </div>
                    ))}
                  </div>
                  <div className="p-1.5">
                    <div className="font-black underline mb-1">{tr('Sudarshana Homam', 'சுதர்ஸன ஹோமத்திற்கு')}</div>
                    {sheet.tables.sudarshanaHomam.map((d) => (
                      <div key={`sh-${d.isoDate}`} onClick={() => setSelectedRow(d)} className="cursor-pointer hover:underline leading-tight">
                        {isTa ? `${d.tamilDateTa} ${d.engDateTa} ${d.weekdayTa}` : `${d.tamilDateEn} • ${d.engDateEn} ${d.weekdayEn}`}
                      </div>
                    ))}
                  </div>
                </div>

                <div className="flex flex-col justify-between divide-y divide-slate-500 dark:divide-stone-700">
                  <div className="p-1.5">
                    <div className="font-black underline mb-1">{tr('Dosha Parihara Shanthi', 'தோஷ பரிகார சாந்திக்கு')}</div>
                    {sheet.tables.doshaParihara.map((d) => (
                      <div key={`dp-${d.isoDate}`} onClick={() => setSelectedRow(d)} className="cursor-pointer hover:underline leading-tight">
                        {isTa ? `${d.tamilDateTa} ${d.engDateTa} ${d.weekdayTa}` : `${d.tamilDateEn} • ${d.engDateEn} ${d.weekdayEn}`}
                      </div>
                    ))}
                  </div>
                  {sheet.agniNakshatram && (
                    <div className="p-1.5 bg-amber-50/70 dark:bg-amber-950/30 text-center">
                      <div className="font-black">{tr('Agni Nakshatram Starts', 'அக்னி ஆரம்பம்')}</div>
                      <div className="font-semibold">
                        {isTa
                          ? `${sheet.agniNakshatram.start.tamilMonthTa} ${sheet.agniNakshatram.start.tamilDay}. (${sheet.agniNakshatram.start.ddMmYyyy}) ${sheet.agniNakshatram.start.weekdayTa}`
                          : `${sheet.agniNakshatram.start.ddMmYyyy} (${sheet.agniNakshatram.start.weekdayEn})`}
                      </div>
                      <div>
                        {isTa
                          ? `${sheet.agniNakshatram.start.timeTa} முதல்`
                          : `From ${sheet.agniNakshatram.start.timeEn}`}
                      </div>
                    </div>
                  )}
                </div>

                <div className="flex flex-col justify-between divide-y divide-slate-500 dark:divide-stone-700">
                  <div className="p-1.5">
                    <div className="font-black underline mb-1">{tr('Thila Homam / Pitru Puja', 'திலஹோமம் / பித்ரு பூஜை செய்ய')}</div>
                    {sheet.tables.thilaHomam.map((d) => (
                      <div key={`th-${d.isoDate}`} onClick={() => setSelectedRow(d)} className="cursor-pointer hover:underline leading-tight">
                        {isTa ? `${d.tamilDateTa} ${d.engDateTa} ${d.weekdayTa}` : `${d.tamilDateEn} • ${d.engDateEn} ${d.weekdayEn}`}
                      </div>
                    ))}
                  </div>
                  <div className="p-1.5 bg-emerald-50/70 dark:bg-emerald-950/30 text-center">
                    <div className="font-black text-xs">{tr('Vastu Day', 'வாஸ்து நாள்')}</div>
                    {sheet.vastuInfo ? (
                      <>
                        <div className="font-semibold">
                          {isTa
                            ? `${sheet.vastuInfo.tamilMonthTa} ${sheet.vastuInfo.tamilDay}. (${sheet.vastuInfo.gregorianDDMMYYYY}) ${sheet.vastuInfo.weekdayTa}`
                            : `${sheet.vastuInfo.tamilMonthEn} ${sheet.vastuInfo.tamilDay} (${sheet.vastuInfo.gregorianDDMMYYYY}) ${sheet.vastuInfo.weekdayEn}`}
                        </div>
                        <div className="font-black mt-0.5">{tr('Vastu Time', 'வாஸ்து நேரம்')}</div>
                        <div>{isTa ? sheet.vastuInfo.timeTa : sheet.vastuInfo.timeEn}</div>
                      </>
                    ) : (
                      <div className="text-slate-500 dark:text-stone-400">{tr('None in this month', 'இம்மாதம் இல்லை')}</div>
                    )}
                  </div>
                </div>
              </div>
            </div>

            {/* ==================== MIDDLE PANEL (3 cols -> Kaathu Kuthu / Vehicle / Debt / Delivery) ==================== */}
            <div className="lg:col-span-3 flex flex-col divide-y divide-slate-700 dark:divide-stone-600 min-w-0">
              <div className="bg-amber-100/90 dark:bg-stone-800 px-3 py-1.5 text-center font-black text-sm border-b border-slate-700 dark:border-stone-600 text-amber-950 dark:text-amber-300">
                {monthTitle}
              </div>

              <table className="w-full border-collapse text-[10.5px]">
                <thead>
                  <tr className="bg-slate-100 dark:bg-stone-900 border-b border-slate-700 dark:border-stone-600 text-center font-bold">
                    <th className="p-1 border-r border-slate-400 dark:border-stone-700">{tr('Tamil Date', 'தமிழ் தேதி')}</th>
                    <th className="p-1 border-r border-slate-400 dark:border-stone-700">{tr('Eng Date', 'ஆங்கில தேதி')}</th>
                    <th className="p-1 border-r border-slate-400 dark:border-stone-700">{tr('Day', 'வாரம்')}</th>
                    <th className="p-1">{tr('Time', 'நேரம்')}</th>
                  </tr>
                </thead>
                <tbody>
                  {[
                    { key: 'kathuKuthu', titleEn: 'Ear Piercing', titleTa: 'காது குத்த', slotEn: 'Morning', slotTa: 'காலை' },
                    { key: 'vehicle', titleEn: 'New Vehicle', titleTa: 'புது வாகனம் ஏற', slotEn: 'Morning', slotTa: 'காலை' },
                    { key: 'debtRepay', titleEn: 'Debt Repayment', titleTa: 'கடன் தீர்க்க', slotEn: 'Midday', slotTa: 'பகல்' },
                  ].map((sec) => (
                    <React.Fragment key={sec.key}>
                      <tr className="bg-slate-100/80 dark:bg-stone-800/80 border-b border-slate-400 dark:border-stone-700 font-black">
                        <td colSpan={3} className="px-2 py-1">{isTa ? sec.titleTa : sec.titleEn}</td>
                        <td className="px-2 py-1 text-center">{isTa ? sec.slotTa : sec.slotEn}</td>
                      </tr>
                      {(sheet.tables[sec.key] || []).map((r) => (
                        <tr key={`${sec.key}-${r.isoDate}`} onClick={() => setSelectedRow(r)} className="hover:bg-amber-50/70 dark:hover:bg-stone-800/70 cursor-pointer border-b border-slate-200 dark:border-stone-800 text-center">
                          <td className="px-1 py-0.5 border-r border-slate-300 dark:border-stone-700 font-black">{r.tamilDayStr}</td>
                          <td className="px-1 py-0.5 border-r border-slate-300 dark:border-stone-700">{isTa ? r.engDateTa : r.engDateEn}</td>
                          <td className="px-1 py-0.5 border-r border-slate-300 dark:border-stone-700">{isTa ? r.weekdayTa : r.weekdayEn}</td>
                          <td className="px-1 py-0.5 font-bold text-indigo-700 dark:text-amber-300">{r.thaliWindow}</td>
                        </tr>
                      ))}
                    </React.Fragment>
                  ))}
                </tbody>
              </table>

              {/* Elective Childbirth / Cesarean Section Table */}
              <div className="bg-amber-50/80 dark:bg-stone-800 px-2 py-1.5 text-center font-black text-xs border-b border-slate-700 dark:border-stone-600">
                {tr('Elective Delivery (Childbirth Muhurtham)', 'ஆபரேஷன் செய்து குழந்தை பெற')}
              </div>
              <div className="overflow-x-auto flex-1">
                <table className="w-full border-collapse text-[10.5px]">
                  <thead>
                    <tr className="bg-slate-100 dark:bg-stone-900 border-b border-slate-700 dark:border-stone-600 text-center font-bold">
                      <th className="p-1 border-r border-slate-400 dark:border-stone-700">{tr('Date', 'தேதி')}</th>
                      <th className="p-1 border-r border-slate-400 dark:border-stone-700">{tr('Eng', 'ஆங்')}</th>
                      <th className="p-1 border-r border-slate-400 dark:border-stone-700">{tr('Day', 'வாரம்')}</th>
                      <th className="p-1 border-r border-slate-400 dark:border-stone-700">{tr('Star', 'நட்')}</th>
                      <th className="p-1 border-r border-slate-400 dark:border-stone-700">{tr('Time', 'நேரம்')}</th>
                      <th className="p-1">{tr('Lagna', 'லக்')}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {sheet.tables.delivery.map((r) => (
                      <tr key={`del-${r.isoDate}`} onClick={() => setSelectedRow(r)} className="hover:bg-amber-50/70 dark:hover:bg-stone-800/70 cursor-pointer border-b border-slate-200 dark:border-stone-800 text-center">
                        <td className="px-1 py-0.5 border-r border-slate-300 dark:border-stone-700 font-black">{r.tamilDayStr}</td>
                        <td className="px-1 py-0.5 border-r border-slate-300 dark:border-stone-700 whitespace-nowrap">{isTa ? r.engDateTa : r.engDateEn}</td>
                        <td className="px-1 py-0.5 border-r border-slate-300 dark:border-stone-700">{isTa ? r.weekdayTa : r.weekdayEn}</td>
                        <td className="px-1 py-0.5 border-r border-slate-300 dark:border-stone-700">{isTa ? r.nakShortTa : r.nakEn.slice(0, 4)}</td>
                        <td className="px-1 py-0.5 border-r border-slate-300 dark:border-stone-700 font-bold text-indigo-700 dark:text-amber-300 whitespace-nowrap">{r.thaliWindow}</td>
                        <td className="px-1 py-0.5 font-semibold whitespace-nowrap">{isTa ? r.pushkaraDetail?.rasiShortTa : r.pushkaraDetail?.rasiEn?.slice(0, 4)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* ==================== RIGHT PANEL (3 cols -> Observances + Monthly South Indian Gochara Chart) ==================== */}
            <div className="lg:col-span-3 flex flex-col justify-between divide-y divide-slate-700 dark:divide-stone-600 min-w-0">
              <div className="flex-1 flex flex-col">
                <div className="bg-amber-100/90 dark:bg-stone-800 px-3 py-1.5 text-center font-black text-sm border-b border-slate-700 dark:border-stone-600 text-amber-950 dark:text-amber-300">
                  {tr(`${sheet.config.tamilMonthEn} Special Observances`, `${sheet.config.tamilMonthTa} மாத முக்கிய விசேஷங்கள்`)}
                </div>
                <div className="p-3 space-y-2 text-[11px] leading-relaxed">
                  {sheet.observances.map((obs, idx) => (
                    <div key={idx} className="pb-1.5 border-b border-dashed border-slate-200 dark:border-stone-800 last:border-b-0">
                      <span className="font-black text-amber-800 dark:text-amber-300">{isTa ? obs.titleTa : obs.titleEn}: </span>
                      <span>{isTa ? obs.descTa : obs.descEn}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* South Indian Monthly Planetary Transit Rasi Chakra */}
              <div className="p-3 bg-slate-50/70 dark:bg-stone-900/60">
                <div className="text-center font-black text-xs mb-2 text-slate-800 dark:text-stone-200">
                  {tr('Monthly Planetary Positions & Rasi Transits', 'மாத கோச்சார ராசி சக்கரம் & கிரகப் பெயர்ச்சி')}
                </div>
                <div className="grid grid-cols-4 border-2 border-slate-700 dark:border-stone-500 text-[10px] bg-white dark:bg-[#16110E]">
                  {/* Row 1: Meenam(11), Mesham(0), Rishabam(1), Mithunam(2) */}
                  {[11, 0, 1, 2].map((rIdx) => (
                    <div key={rIdx} className="min-h-[42px] p-1 border border-slate-400 dark:border-stone-700 flex flex-col justify-between">
                      <span className="text-[8px] opacity-50">{rIdx + 1}</span>
                      <span className="font-black text-center text-indigo-800 dark:text-amber-300">{getPlanetsInRasi(rIdx)}</span>
                    </div>
                  ))}
                  {/* Row 2: Kumbam(10) | CENTER TRANSITS BOX (2x2 col/row span) | Kadagam(3) */}
                  <div className="min-h-[42px] p-1 border border-slate-400 dark:border-stone-700 flex flex-col justify-between">
                    <span className="text-[8px] opacity-50">11</span>
                    <span className="font-black text-center text-indigo-800 dark:text-amber-300">{getPlanetsInRasi(10)}</span>
                  </div>
                  <div className="col-span-2 row-span-2 p-1.5 border border-slate-500 dark:border-stone-600 flex flex-col justify-center items-center text-center bg-amber-50/40 dark:bg-stone-900/80">
                    {sheet.gochara?.transits?.length === 0 ? (
                      <span className="text-[9px] text-slate-400">{tr('No major ingresses', 'பெயர்ச்சி இல்லை')}</span>
                    ) : (
                      sheet.gochara.transits.slice(0, 6).map((t, i) => (
                        <div key={i} className="font-bold text-[9.5px] leading-snug text-slate-800 dark:text-stone-200">
                          {isTa ? t.labelTa : t.labelEn}
                        </div>
                      ))
                    )}
                  </div>
                  <div className="min-h-[42px] p-1 border border-slate-400 dark:border-stone-700 flex flex-col justify-between">
                    <span className="text-[8px] opacity-50">4</span>
                    <span className="font-black text-center text-indigo-800 dark:text-amber-300">{getPlanetsInRasi(3)}</span>
                  </div>
                  {/* Row 3: Magaram(9) | CENTER CONTINUES | Simham(4) */}
                  <div className="min-h-[42px] p-1 border border-slate-400 dark:border-stone-700 flex flex-col justify-between">
                    <span className="text-[8px] opacity-50">10</span>
                    <span className="font-black text-center text-indigo-800 dark:text-amber-300">{getPlanetsInRasi(9)}</span>
                  </div>
                  <div className="min-h-[42px] p-1 border border-slate-400 dark:border-stone-700 flex flex-col justify-between">
                    <span className="text-[8px] opacity-50">5</span>
                    <span className="font-black text-center text-indigo-800 dark:text-amber-300">{getPlanetsInRasi(4)}</span>
                  </div>
                  {/* Row 4: Dhanusu(8), Viruchigam(7), Thulam(6), Kanni(5) */}
                  {[8, 7, 6, 5].map((rIdx) => (
                    <div key={rIdx} className="min-h-[42px] p-1 border border-slate-400 dark:border-stone-700 flex flex-col justify-between">
                      <span className="text-[8px] opacity-50">{rIdx + 1}</span>
                      <span className="font-black text-center text-indigo-800 dark:text-amber-300">{getPlanetsInRasi(rIdx)}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* THIRUKANITHA PUSHKARA NAVAMSA & PANCHANGAM INSPECTOR MODAL */}
      {selectedRow && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5 overflow-y-auto">
          <div className="bg-white dark:bg-[#1E1815] border border-slate-200 dark:border-stone-700 rounded-2xl max-w-3xl w-full shadow-2xl overflow-hidden my-auto max-h-[92vh] flex flex-col">
            <div className="px-5 py-4 border-b border-slate-200 dark:border-stone-700 flex items-center justify-between bg-slate-50 dark:bg-stone-900/80">
              <div>
                <div className="text-[11px] font-bold uppercase tracking-wider text-indigo-600 dark:text-amber-400">
                  {tr('Panchangam - Muhurtham • Thirukanitha Pushkara Navamsam', 'பஞ்சாங்கம் - முகூர்த்தம் • திருக்கணித புஷ்கர நவாம்சம்')}
                </div>
                <h3 className="text-base sm:text-lg font-black text-slate-900 dark:text-stone-100 mt-0.5">
                  {selectedRow.isoDate} — {isTa ? selectedRow.tamilDateTa : selectedRow.tamilDateEn} ({isTa ? selectedRow.weekdayFullTa : selectedRow.weekdayFullEn})
                </h3>
              </div>
              <button type="button" onClick={() => setSelectedRow(null)} className="p-2 rounded-xl border border-slate-200 dark:border-stone-700 cursor-pointer"><X className="w-4 h-4" /></button>
            </div>

            <div className="p-5 overflow-y-auto space-y-4 text-xs">
              {/* Primary Pushkara Window Highlight */}
              {selectedRow.pushkaraDetail && (
                <div className="p-3.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/35 border border-emerald-200 dark:border-emerald-800/70 space-y-1">
                  {selectedRow.spanEn && (
                    <div className="text-[11px] font-bold text-slate-700 dark:text-stone-300">
                      {tr('Ceremony Lagnam Span', 'முகூர்த்த லக்ன நேரம்')}:{' '}
                      <span className="font-black text-emerald-800 dark:text-emerald-200">{isTa ? selectedRow.spanTa : selectedRow.spanEn}</span>
                    </div>
                  )}
                  <div className="font-black text-emerald-900 dark:text-emerald-200 flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                    {tr('Recommended Thirukanitha Pushkara Navamsam Window:', 'பரிந்துரைக்கப்பட்ட திருக்கணித புஷ்கர நவாம்ச நேரம்:')}
                    <span className="ml-1 text-indigo-700 dark:text-amber-300">
                      {formatLocalizedTime(selectedRow.pushkaraDetail.startExact, isTa)} – {formatLocalizedTime(selectedRow.pushkaraDetail.endExact, isTa)}
                    </span>
                  </div>
                  <div className="text-[11px] text-slate-700 dark:text-stone-300">
                    {isTa
                      ? `லக்னம்: ${selectedRow.pushkaraDetail.rasiTa} → நவாம்சம்: ${selectedRow.pushkaraDetail.navamsaTa} (பிரிவு #${selectedRow.pushkaraDetail.pushkaraDivNum}) • கால அளவு: ${selectedRow.pushkaraDetail.durationTa}`
                      : `Lagna: ${selectedRow.pushkaraDetail.rasiEn} → Navamsa: ${selectedRow.pushkaraDetail.navamsaEn} (Division #${selectedRow.pushkaraDetail.pushkaraDivNum}) • Duration: ${selectedRow.pushkaraDetail.durationEn}`}
                    {selectedRow.pushkaraDetail.isVargottama && (
                      <span className="ml-2 px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 font-bold text-[10px]">
                        {tr('Vargottama', 'வர்க்கோத்தமம்')}
                      </span>
                    )}
                  </div>
                  <div className="font-mono text-[10px] text-slate-500 dark:text-stone-400">
                    {tr('Sidereal Entry', 'தொடக்க பாகை')}: {selectedRow.pushkaraDetail.entryLongitude}° → {tr('Exit', 'முடிவு')}: {selectedRow.pushkaraDetail.exitLongitude}° (Lahiri {selectedRow.pushkaraDetail.ayanamsaDeg}°)
                  </div>
                </div>
              )}

              {/* Daily Panchangam Angas & Excluded Periods */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-stone-900 border border-slate-200 dark:border-stone-800">
                  <div className="text-[10px] font-bold uppercase text-slate-500">{tr('Tithi', 'திதி')}</div>
                  <div className="font-bold mt-0.5">{isTa ? selectedRow.tithiTa : selectedRow.tithiEn}</div>
                  <div className="text-[10px] text-indigo-700 dark:text-amber-300 flex items-center gap-1"><Clock className="w-3 h-3" /> {formatLocalizedTime(selectedRow.tithiEnds, isTa)}</div>
                </div>
                <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-stone-900 border border-slate-200 dark:border-stone-800">
                  <div className="text-[10px] font-bold uppercase text-slate-500">{tr('Nakshatra', 'நட்சத்திரம்')}</div>
                  <div className="font-bold mt-0.5">{isTa ? `${selectedRow.nakTa} பா.${selectedRow.pada}` : `${selectedRow.nakEn} P${selectedRow.pada}`}</div>
                  <div className="text-[10px] text-indigo-700 dark:text-amber-300 flex items-center gap-1"><Clock className="w-3 h-3" /> {formatLocalizedTime(selectedRow.nakEnds, isTa)}</div>
                </div>
                <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-stone-900 border border-slate-200 dark:border-stone-800">
                  <div className="text-[10px] font-bold uppercase text-slate-500">{tr('Amirthathi Yogam', 'அமிர்தாதி யோகம்')}</div>
                  <div className="font-bold mt-0.5">{isTa ? selectedRow.tamilYogaTa : selectedRow.tamilYogaEn}</div>
                </div>
                <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-stone-900 border border-slate-200 dark:border-stone-800">
                  <div className="text-[10px] font-bold uppercase text-slate-500">{tr('Soolam & Pariharam', 'சூலம் & பரிகாரம்')}</div>
                  <div className="font-bold mt-0.5">{isTa ? selectedRow.soolamTa : selectedRow.soolamEn}</div>
                </div>
                <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-stone-900 border border-slate-200 dark:border-stone-800">
                  <div className="text-[10px] font-bold uppercase text-slate-500">{tr('Nokku Naal', 'நோக்கு நாள்')}</div>
                  <div className="font-bold mt-0.5">{isTa ? selectedRow.nokkuTa : selectedRow.nokkuEn}</div>
                </div>
                <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-stone-900 border border-slate-200 dark:border-stone-800">
                  <div className="text-[10px] font-bold uppercase text-slate-500">{tr('Sun Times', 'சூரிய நேரம்')}</div>
                  <div className="font-semibold">{tr('Rise', 'உதயம்')}: {formatLocalizedTime(selectedRow.sunrise, isTa)}</div>
                  <div className="font-semibold">{tr('Set', 'அஸ்தமனம்')}: {formatLocalizedTime(selectedRow.sunset, isTa)}</div>
                </div>
              </div>

              <div className="p-3 rounded-xl bg-amber-50/70 dark:bg-amber-950/25 border border-amber-200 dark:border-amber-800/50 flex flex-wrap gap-4 font-mono text-[11px]">
                <span><strong>{tr('Rahu Kalam', 'ராகு காலம்')}:</strong> {formatLocalizedTime(selectedRow.rahuKalam, isTa)}</span>
                <span><strong>{tr('Yamagandam', 'எமகண்டம்')}:</strong> {formatLocalizedTime(selectedRow.yamagandam, isTa)}</span>
                <span><strong>{tr('Gulikai', 'குளிகை')}:</strong> {formatLocalizedTime(selectedRow.gulikai, isTa)}</span>
              </div>

              {/* All Pushkara Intervals on that 24h Day */}
              <div>
                <div className="font-black text-slate-800 dark:text-stone-200 mb-2">
                  {tr('All Pushkara Navamsa Lagna Windows on This Date:', 'இந்நாளின் அனைத்து புஷ்கர நவாம்ச லக்ன நேரங்கள்:')}
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 max-h-56 overflow-y-auto pr-1">
                  {(selectedRow.allPushkaraWindows || []).map((w, i) => (
                    <div key={i} className="p-2 rounded-lg border border-slate-200 dark:border-stone-700 bg-slate-50 dark:bg-stone-900/70">
                      <div className="font-black text-indigo-700 dark:text-amber-300">
                        {formatLocalizedTime(w.startExact, isTa)} – {formatLocalizedTime(w.endExact, isTa)}
                      </div>
                      <div className="font-semibold">{isTa ? `${w.rasiTa} → ${w.navamsaTa}` : `${w.rasiEn} → ${w.navamsaEn}`} (#{w.pushkaraDivNum})</div>
                      <div className="font-mono text-[10px] text-slate-500">{w.entryLongitude}° → {w.exitLongitude}°</div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
