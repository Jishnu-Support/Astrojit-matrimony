import React, { useState, useEffect, useMemo, useCallback } from 'react';
import {
  Calendar,
  List,
  Search,
  MapPin,
  Sun,
  Sunset,
  Clock,
  CheckCircle2,
  AlertTriangle,
  ShieldCheck,
  Filter,
  Printer,
  Download,
  FileSpreadsheet,
  ChevronLeft,
  ChevronRight,
  X,
  Sparkles,
  RotateCcw,
} from 'lucide-react';
import { API } from '../api';
import LocationHierarchyInput from './LocationHierarchyInput';
import { lookupCoordinates } from '../data/geoCoordinates';
import { printElementById } from '../utils/printHelper';

const TIMEZONE_OPTIONS = [
  { labelEn: 'Asia/Kolkata (IST, UTC+05:30)', labelTa: 'ஆசியா/கொல்கத்தா (IST, UTC+05:30)', value: 'Asia/Kolkata', offset: 5.5 },
  { labelEn: 'Asia/Colombo (SLT, UTC+05:30)', labelTa: 'ஆசியா/கொழும்பு (SLT, UTC+05:30)', value: 'Asia/Colombo', offset: 5.5 },
  { labelEn: 'Asia/Singapore (SGT, UTC+08:00)', labelTa: 'ஆசியா/சிங்கப்பூர் (SGT, UTC+08:00)', value: 'Asia/Singapore', offset: 8.0 },
  { labelEn: 'Asia/Kuala_Lumpur (MYT, UTC+08:00)', labelTa: 'ஆசியா/கோலாலம்பூர் (MYT, UTC+08:00)', value: 'Asia/Kuala_Lumpur', offset: 8.0 },
  { labelEn: 'Asia/Dubai (GST, UTC+04:00)', labelTa: 'ஆசியா/துபாய் (GST, UTC+04:00)', value: 'Asia/Dubai', offset: 4.0 },
  { labelEn: 'Europe/London (GMT/BST, UTC+00:00)', labelTa: 'ஐரோப்பா/லண்டன் (GMT/BST, UTC+00:00)', value: 'Europe/London', offset: 0.0 },
  { labelEn: 'Europe/Paris (CET, UTC+01:00)', labelTa: 'ஐரோப்பா/பாரிஸ் (CET, UTC+01:00)', value: 'Europe/Paris', offset: 1.0 },
  { labelEn: 'America/New_York (EST, UTC-05:00)', labelTa: 'அமெரிக்கா/நியூயார்க் (EST, UTC-05:00)', value: 'America/New_York', offset: -5.0 },
  { labelEn: 'America/Chicago (CST, UTC-06:00)', labelTa: 'அமெரிக்கா/சிகாகோ (CST, UTC-06:00)', value: 'America/Chicago', offset: -6.0 },
  { labelEn: 'America/Los_Angeles (PST, UTC-08:00)', labelTa: 'அமெரிக்கா/லாஸ் ஏஞ்சல்ஸ் (PST, UTC-08:00)', value: 'America/Los_Angeles', offset: -8.0 },
  { labelEn: 'Australia/Sydney (AEST, UTC+10:00)', labelTa: 'ஆஸ்திரேலியா/சிட்னி (AEST, UTC+10:00)', value: 'Australia/Sydney', offset: 10.0 },
  { labelEn: 'Pacific/Auckland (NZST, UTC+12:00)', labelTa: 'பசிபிக்/ஆக்லாந்து (NZST, UTC+12:00)', value: 'Pacific/Auckland', offset: 12.0 },
];

const YEAR_OPTIONS = Array.from({ length: 11 }, (_, idx) => 2025 + idx);

const MONTH_NAMES_EN = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

const MONTH_NAMES_TA = [
  'ஜனவரி', 'பிப்ரவரி', 'மார்ச்', 'ஏப்ரல்', 'மே', 'ஜூன்',
  'ஜூலை', 'ஆகஸ்ட்', 'செப்டம்பர்', 'அக்டோபர்', 'நவம்பர்', 'டிசம்பர்',
];

const WEEKDAY_HEADERS = [
  { en: 'Sun', ta: 'ஞாயி' },
  { en: 'Mon', ta: 'திங்' },
  { en: 'Tue', ta: 'செவ்' },
  { en: 'Wed', ta: 'புத' },
  { en: 'Thu', ta: 'வியா' },
  { en: 'Fri', ta: 'வெள்' },
  { en: 'Sat', ta: 'சனி' },
];

function formatTimezoneOffset(offsetNum) {
  const num = Number(offsetNum) || 0;
  const sign = num >= 0 ? '+' : '-';
  const abs = Math.abs(num);
  const h = Math.floor(abs);
  const m = Math.round((abs - h) * 60);
  return `UTC${sign}${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

function resolveTimezoneNameByOffset(offset) {
  const n = Number(offset);
  const match = TIMEZONE_OPTIONS.find((item) => Math.abs(item.offset - n) < 0.01);
  return match ? match.value : 'Asia/Kolkata';
}

function formatLocalizedTime(timeStr, isTa) {
  if (!timeStr) return '';
  if (!isTa) return String(timeStr);
  return String(timeStr)
    .replace(/\(Next day\)/gi, '(அடுத்த நாள்)')
    .replace(/\bAM\b/g, 'மு.ப')
    .replace(/\bPM\b/g, 'பி.ப');
}

function formatEndTimeText(item, isTa) {
  if (!item) return '';
  if (!isTa) return item.endDetailEn || (item.endsAt ? `Ends ${item.endsAt}` : '');
  const raw = item.endDetailTa || (item.endsAt ? `${item.endsAt} வரை` : '');
  return formatLocalizedTime(raw, true);
}

export default function MarriageMuhurthamFinder({ lang = 'en', defaultLocation = null }) {
  const isTa = lang === 'ta';
  const tr = useCallback((enText, taText) => (isTa ? taText : enText), [isTa]);

  const currentYear = new Date().getFullYear();
  const initialCity = defaultLocation?.city || 'Chennai';
  const initialCoords = lookupCoordinates(initialCity, defaultLocation?.state || 'Tamil Nadu', defaultLocation?.country || 'India');

  const [searchMode, setSearchMode] = useState('year'); // 'year' | 'range'
  const [selectedYear, setSelectedYear] = useState(
    YEAR_OPTIONS.includes(currentYear) ? currentYear : 2026
  );
  const [fromDate, setFromDate] = useState(`${YEAR_OPTIONS.includes(currentYear) ? currentYear : 2026}-01-01`);
  const [toDate, setToDate] = useState(`${YEAR_OPTIONS.includes(currentYear) ? currentYear : 2026}-06-30`);

  const [country, setCountry] = useState(defaultLocation?.country || 'India');
  const [state, setState] = useState(defaultLocation?.state || 'Tamil Nadu');
  const [city, setCity] = useState(initialCity);
  const [lat, setLat] = useState(String(initialCoords?.latDec ?? 13.0827));
  const [lon, setLon] = useState(String(initialCoords?.lonDec ?? 80.2707));
  const [timezone, setTimezone] = useState('Asia/Kolkata');
  const [utcOffset, setUtcOffset] = useState(initialCoords?.tz ?? 5.5);

  const [viewMode, setViewMode] = useState('list'); // 'list' | 'calendar'
  const [calendarMonthIndex, setCalendarMonthIndex] = useState(0);

  const [filterMonth, setFilterMonth] = useState('all');
  const [filterWeekday, setFilterWeekday] = useState('all');
  const [filterNakshatra, setFilterNakshatra] = useState('all');
  const [filterTithi, setFilterTithi] = useState('all');

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState(null);
  const [selectedDay, setSelectedDay] = useState(null);

  const runSearch = useCallback(async (overrideParams = null) => {
    setLoading(true);
    setError('');
    try {
      const mode = overrideParams?.searchMode ?? searchMode;
      const yr = Number(overrideParams?.selectedYear ?? selectedYear);
      const from = overrideParams?.fromDate ?? fromDate;
      const to = overrideParams?.toDate ?? toDate;
      const locCountry = overrideParams?.country ?? country;
      const locState = overrideParams?.state ?? state;
      const locCity = overrideParams?.city ?? city;
      const locLat = parseFloat(overrideParams?.lat ?? lat);
      const locLon = parseFloat(overrideParams?.lon ?? lon);
      const locTz = overrideParams?.timezone ?? timezone;
      const locOffset = Number(overrideParams?.utcOffset ?? utcOffset);

      if (mode === 'range') {
        if (!from || !to) {
          throw new Error(tr('Please select both From Date and To Date.', 'தொடக்க மற்றும் முடிவு தேதிகளைத் தேர்ந்தெடுக்கவும்.'));
        }
        if (from > to) {
          throw new Error(tr('From Date must be on or before To Date.', 'தொடக்க தேதி முடிவு தேதியை விட முந்தையதாக இருக்க வேண்டும்.'));
        }
      }

      const payload = {
        ...(mode === 'year' ? { year: yr } : { fromDate: from, toDate: to }),
        country: locCountry,
        state: locState,
        city: locCity,
        lat: Number.isFinite(locLat) ? locLat : 13.0827,
        lon: Number.isFinite(locLon) ? locLon : 80.2707,
        utcOffset: Number.isFinite(locOffset) ? locOffset : 5.5,
        timezone: locTz || 'Asia/Kolkata',
      };

      const data = await API.findMarriageMuhurthamDates(payload);
      setResult(data);
      setFilterMonth('all');
      setFilterWeekday('all');
      setFilterNakshatra('all');
      setFilterTithi('all');

      const firstSuitableIso = data?.suitableDates?.[0]?.isoDate || data?.conditionalDates?.[0]?.isoDate || data?.searchRange?.fromDate;
      if (firstSuitableIso) {
        const [yStr, mStr] = firstSuitableIso.split('-');
        setCalendarMonthIndex(`${yStr}-${mStr}`);
      }
    } catch (err) {
      setError(err.message || tr('Failed to calculate Muhurtham dates.', 'முகூர்த்த நாட்கள் கணக்கிடுவதில் பிழை ஏற்பட்டது.'));
    } finally {
      setLoading(false);
    }
  }, [searchMode, selectedYear, fromDate, toDate, country, state, city, lat, lon, timezone, utcOffset, tr]);

  useEffect(() => {
    runSearch({ searchMode: 'year', selectedYear });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleYearChange = (newYear) => {
    const yrNum = Number(newYear);
    setSelectedYear(yrNum);
    setSearchMode('year');
    runSearch({ searchMode: 'year', selectedYear: yrNum });
  };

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

  const allResultRows = useMemo(() => {
    if (!result) return [];
    return [...(result.suitableDates || []), ...(result.conditionalDates || [])];
  }, [result]);

  const filterOptions = useMemo(() => {
    const months = new Map();
    const weekdays = new Map();
    const nakshatras = new Map();
    const tithis = new Map();

    allResultRows.forEach((row) => {
      months.set(row.tamilMonthEn, isTa ? row.tamilMonthTa : row.tamilMonthEn);
      weekdays.set(row.weekday.en, isTa ? row.weekday.ta : row.weekday.en);
      nakshatras.set(row.nakshatra.nameEn, isTa ? row.nakshatra.nameTa : row.nakshatra.nameEn);
      tithis.set(row.tithi.nameEn, isTa ? row.tithi.nameTa : row.tithi.nameEn);
    });

    return {
      months: Array.from(months.entries()),
      weekdays: Array.from(weekdays.entries()),
      nakshatras: Array.from(nakshatras.entries()),
      tithis: Array.from(tithis.entries()),
    };
  }, [allResultRows, isTa]);

  const applyFilters = useCallback(
    (rows) =>
      rows.filter((row) => {
        if (filterMonth !== 'all' && row.tamilMonthEn !== filterMonth) return false;
        if (filterWeekday !== 'all' && row.weekday?.en !== filterWeekday) return false;
        if (filterNakshatra !== 'all' && row.nakshatra?.nameEn !== filterNakshatra) return false;
        if (filterTithi !== 'all' && row.tithi?.nameEn !== filterTithi) return false;
        return true;
      }),
    [filterMonth, filterWeekday, filterNakshatra, filterTithi]
  );

  const filteredSuitable = useMemo(
    () => applyFilters(result?.suitableDates || []),
    [result, applyFilters]
  );
  const filteredConditional = useMemo(
    () => applyFilters(result?.conditionalDates || []),
    [result, applyFilters]
  );

  const hasActiveFilters =
    filterMonth !== 'all' ||
    filterWeekday !== 'all' ||
    filterNakshatra !== 'all' ||
    filterTithi !== 'all';

  const clearFilters = () => {
    setFilterMonth('all');
    setFilterWeekday('all');
    setFilterNakshatra('all');
    setFilterTithi('all');
  };

  const searchMonthsList = useMemo(() => {
    if (!result?.searchRange?.fromDate || !result?.searchRange?.toDate) return [];
    const [startY, startM] = result.searchRange.fromDate.split('-').map(Number);
    const [endY, endM] = result.searchRange.toDate.split('-').map(Number);
    const list = [];
    let y = startY;
    let m = startM;
    while (y < endY || (y === endY && m <= endM)) {
      list.push(`${y}-${String(m).padStart(2, '0')}`);
      m += 1;
      if (m > 12) {
        m = 1;
        y += 1;
      }
      if (list.length > 48) break;
    }
    return list;
  }, [result]);

  const activeCalendarYm = useMemo(() => {
    if (typeof calendarMonthIndex === 'string' && searchMonthsList.includes(calendarMonthIndex)) {
      return calendarMonthIndex;
    }
    return searchMonthsList[0] || `${selectedYear}-01`;
  }, [calendarMonthIndex, searchMonthsList, selectedYear]);

  const calendarGridData = useMemo(() => {
    const [yStr, mStr] = String(activeCalendarYm).split('-');
    const yearNum = Number(yStr) || selectedYear;
    const monthNum = Number(mStr) || 1;
    const firstDow = new Date(Date.UTC(yearNum, monthNum - 1, 1)).getUTCDay();
    const daysInMonth = new Date(Date.UTC(yearNum, monthNum, 0)).getUTCDate();

    const suitableMap = new Map();
    const conditionalMap = new Map();
    filteredSuitable.forEach((d) => suitableMap.set(d.isoDate, d));
    filteredConditional.forEach((d) => conditionalMap.set(d.isoDate, d));

    const cells = [];
    for (let i = 0; i < firstDow; i += 1) cells.push(null);
    for (let day = 1; day <= daysInMonth; day += 1) {
      const iso = `${yearNum}-${String(monthNum).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
      cells.push({
        day,
        iso,
        suitable: suitableMap.get(iso) || null,
        conditional: conditionalMap.get(iso) || null,
      });
    }
    return {
      yearNum,
      monthNum,
      monthLabel: isTa ? MONTH_NAMES_TA[monthNum - 1] : MONTH_NAMES_EN[monthNum - 1],
      cells,
    };
  }, [activeCalendarYm, selectedYear, filteredSuitable, filteredConditional, isTa]);

  const stepCalendarMonth = (delta) => {
    const idx = searchMonthsList.indexOf(activeCalendarYm);
    if (idx === -1) return;
    const nextIdx = idx + delta;
    if (nextIdx >= 0 && nextIdx < searchMonthsList.length) {
      setCalendarMonthIndex(searchMonthsList[nextIdx]);
    }
  };

  const handlePrintOrPdf = () => {
    const titleCity = (result?.location?.city || city || 'Location').replace(/\s+/g, '_');
    const titleRange = result?.searchRange?.year
      ? String(result.searchRange.year)
      : `${result?.searchRange?.fromDate || fromDate}_to_${result?.searchRange?.toDate || toDate}`;
    printElementById(
      'printable-muhurtham-report',
      `Marriage_Muhurtham_Dates_${titleCity}_${titleRange}`,
      { pageSize: 'A4 landscape', pageMargin: '6mm' }
    );
  };

  const handleExportCsv = () => {
    if (!result) return;
    const headers = isTa
      ? [
          'மதிப்பீடு',
          'ஆங்கிலத் தேதி',
          'தமிழ் தேதி',
          'கிழமை',
          'திதி',
          'திதி முடிவு நேரம்',
          'நட்சத்திரம்',
          'பாதம்',
          'நட்சத்திரம் முடிவு நேரம்',
          'யோகம்',
          'யோகம் முடிவு நேரம்',
          'கரணம்',
          'கரணம் முடிவு நேரம்',
          'சூரிய உதயம்',
          'சூரிய அஸ்தமனம்',
          'பொருந்திய விதிகள் / ஜோதிடர் பரிசீலனைக் குறிப்புகள்',
        ]
      : [
          'Assessment',
          'Gregorian Date',
          'Tamil Date',
          'Weekday',
          'Tithi',
          'Tithi Ends At',
          'Nakshatra',
          'Pada',
          'Nakshatra Ends At',
          'Yoga',
          'Yoga Ends At',
          'Karana',
          'Karana Ends At',
          'Sunrise',
          'Sunset',
          'Conditions / Astrologer Review Notes',
        ];

    const csvEscape = (val) => `"${String(val ?? '').replace(/"/g, '""')}"`;

    const allExportRows = [
      ...filteredSuitable.map((r) => ({ ...r, category: tr('Suitable', 'திருமணத்திற்கு உகந்தது') })),
      ...filteredConditional.map((r) => ({ ...r, category: tr('Conditional (Astrologer Review)', 'நிபந்தனைக்குட்பட்டது (ஆய்வு தேவை)') })),
    ];

    const lines = [
      headers.map(csvEscape).join(','),
      ...allExportRows.map((row) =>
        [
          row.category,
          row.gregorianDate,
          isTa ? row.tamilDateLabelTa : row.tamilDateLabelEn,
          isTa ? row.weekday?.ta : row.weekday?.en,
          isTa ? row.tithi?.nameTa : row.tithi?.nameEn,
          formatLocalizedTime(row.tithi?.endsAt, isTa),
          isTa ? row.nakshatra?.nameTa : row.nakshatra?.nameEn,
          row.nakshatra?.pada,
          formatLocalizedTime(row.nakshatra?.endsAt, isTa),
          isTa ? row.yoga?.nameTa : row.yoga?.nameEn,
          formatLocalizedTime(row.yoga?.endsAt, isTa),
          isTa ? row.karana?.nameTa : row.karana?.nameEn,
          formatLocalizedTime(row.karana?.endsAt, isTa),
          formatLocalizedTime(row.sunrise, isTa),
          formatLocalizedTime(row.sunset, isTa),
          row.assessment === 'Conditional'
            ? (row.conditionalReasons || []).map((c) => (isTa ? c.ta : c.en)).join('; ')
            : (row.passedConditions || []).map((c) => (isTa ? c.ta : c.en)).join('; '),
        ]
          .map(csvEscape)
          .join(',')
      ),
    ];

    const bom = '\uFEFF';
    const blob = new Blob([bom + lines.join('\r\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    const rangeTag = result.searchRange?.year || `${result.searchRange?.fromDate}_to_${result.searchRange?.toDate}`;
    link.download = `Marriage_Muhurtham_Dates_${(result.location?.city || city).replace(/\s+/g, '_')}_${rangeTag}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const methodBadgeText = tr(
    `${result?.config?.method || 'Thirukanitha (Drik)'} • ${result?.config?.ayanamsa || 'Lahiri / Chitrapaksha'}`,
    'திருக்கணிதம் (திருக்) • லாஹிரி / சித்ராபக்ஷ அயனாம்சம்'
  );

  return (
    <div className="space-y-4 sm:space-y-5">
      {/* Header Card */}
      <div className="bg-white dark:bg-[#1E1815] border border-slate-200 dark:border-stone-700/80 rounded-2xl p-4 sm:p-5 shadow-xs">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold bg-amber-50 dark:bg-amber-950/50 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-800/60">
                <Sparkles className="w-3.5 h-3.5" />
                {methodBadgeText}
              </span>
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800/60">
                <ShieldCheck className="w-3.5 h-3.5" />
                {tr(
                  `Tamil Classical Ruleset v${result?.config?.rulesetVersion || '1.1.0'}`,
                  `தமிழ் பாரம்பரிய முகூர்த்த விதிகள் v${result?.config?.rulesetVersion || '1.1.0'}`
                )}
              </span>
            </div>
            <h2 className="mt-2 text-lg sm:text-xl font-black text-slate-900 dark:text-stone-100">
              {tr('Marriage Muhurtham Dates', 'திருமண முகூர்த்த நாட்கள்')}
            </h2>
          </div>

          {result && (
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handlePrintOrPdf}
                className="px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold shadow-xs transition-colors cursor-pointer flex items-center gap-1.5"
              >
                <Download className="w-3.5 h-3.5" />
                {tr('Download PDF', 'PDF பதிவிறக்கம்')}
              </button>
              <button
                type="button"
                onClick={handlePrintOrPdf}
                className="px-3.5 py-2 rounded-xl border border-slate-200 dark:border-stone-700 bg-slate-50 dark:bg-stone-900 hover:bg-slate-100 dark:hover:bg-stone-800 text-slate-700 dark:text-stone-200 text-xs font-bold transition-colors cursor-pointer flex items-center gap-1.5"
              >
                <Printer className="w-3.5 h-3.5" />
                {tr('Print', 'அச்சிடு')}
              </button>
              <button
                type="button"
                onClick={handleExportCsv}
                className="px-3.5 py-2 rounded-xl border border-emerald-200 dark:border-emerald-800/60 bg-emerald-50 dark:bg-emerald-950/35 hover:bg-emerald-100 dark:hover:bg-emerald-900/40 text-emerald-700 dark:text-emerald-300 text-xs font-bold transition-colors cursor-pointer flex items-center gap-1.5"
              >
                <FileSpreadsheet className="w-3.5 h-3.5" />
                {tr('Export CSV', 'CSV ஏற்றுமதி')}
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Search Controls Card */}
      <div className="bg-white dark:bg-[#1E1815] border border-slate-200 dark:border-stone-700/80 rounded-2xl p-4 sm:p-5 shadow-xs space-y-4">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-end">
          <div className="lg:col-span-4 space-y-1.5">
            <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-stone-400">
              {tr('Search Option', 'தேடல் முறை')}
            </label>
            <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-slate-100 dark:bg-stone-900 border border-slate-200 dark:border-stone-700">
              <button
                type="button"
                onClick={() => setSearchMode('year')}
                className={`px-3 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                  searchMode === 'year'
                    ? 'bg-white dark:bg-[#1E1815] text-indigo-700 dark:text-amber-300 shadow-xs'
                    : 'text-slate-600 dark:text-stone-400 hover:text-slate-900 dark:hover:text-stone-200'
                }`}
              >
                {tr('Option A: Year', 'ஆண்டு தேர்வு (A)')}
              </button>
              <button
                type="button"
                onClick={() => setSearchMode('range')}
                className={`px-3 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                  searchMode === 'range'
                    ? 'bg-white dark:bg-[#1E1815] text-indigo-700 dark:text-amber-300 shadow-xs'
                    : 'text-slate-600 dark:text-stone-400 hover:text-slate-900 dark:hover:text-stone-200'
                }`}
              >
                {tr('Option B: Date Range', 'தேதி இடைவெளி (B)')}
              </button>
            </div>
          </div>

          {searchMode === 'year' ? (
            <div className="lg:col-span-5 space-y-1.5">
              <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-stone-400">
                {tr('Select Year (Searches Jan 1 – Dec 31 automatically)', 'ஆண்டு தேர்வு (ஜன 1 – டிச 31 தானாகத் தேடும்)')}
              </label>
              <select
                value={selectedYear}
                onChange={(e) => handleYearChange(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-stone-600 bg-slate-50 dark:bg-[#16110E] text-sm font-bold text-slate-900 dark:text-stone-100 focus:ring-2 focus:ring-indigo-500 outline-none cursor-pointer"
              >
                {YEAR_OPTIONS.map((yr) => (
                  <option key={yr} value={yr}>
                    {tr(`${yr} (01-01-${yr} to 31-12-${yr})`, `${yr} (01-01-${yr} முதல் 31-12-${yr} வரை)`)}
                  </option>
                ))}
              </select>
            </div>
          ) : (
            <>
              <div className="lg:col-span-3 space-y-1.5">
                <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-stone-400">
                  {tr('From Date', 'தொடக்க தேதி')}
                </label>
                <input
                  type="date"
                  value={fromDate}
                  onChange={(e) => setFromDate(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-300 dark:border-stone-600 bg-slate-50 dark:bg-[#16110E] text-sm font-semibold text-slate-900 dark:text-stone-100 focus:ring-2 focus:ring-indigo-500 outline-none"
                />
              </div>
              <div className="lg:col-span-3 space-y-1.5">
                <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-stone-400">
                  {tr('To Date', 'முடிவு தேதி')}
                </label>
                <input
                  type="date"
                  value={toDate}
                  onChange={(e) => setToDate(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-300 dark:border-stone-600 bg-slate-50 dark:bg-[#16110E] text-sm font-semibold text-slate-900 dark:text-stone-100 focus:ring-2 focus:ring-indigo-500 outline-none"
                />
              </div>
            </>
          )}

          <div className={searchMode === 'year' ? 'lg:col-span-3' : 'lg:col-span-2'}>
            <button
              type="button"
              onClick={() => runSearch()}
              disabled={loading}
              className="w-full px-4 py-2.5 rounded-xl bg-amber-600 hover:bg-amber-700 disabled:opacity-60 text-white text-sm font-bold shadow-xs transition-all cursor-pointer flex items-center justify-center gap-2"
            >
              <Search className="w-4 h-4" />
              {loading
                ? tr('Calculating...', 'கணக்கிடுகிறது...')
                : tr('Search Muhurtham', 'முகூர்த்தம் தேடு')}
            </button>
          </div>
        </div>

        {/* Wedding Location Section */}
        <div className="pt-3 border-t border-slate-200 dark:border-stone-800 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-700 dark:text-stone-200 flex items-center gap-1.5">
              <MapPin className="w-4 h-4 text-amber-600 dark:text-amber-400" />
              {tr('Wedding Location, Coordinates & Timezone', 'திருமண இடம், அட்ச-தீர்க்க ரேகைகள் & நேர மண்டலம்')}
            </span>
          </div>

          <LocationHierarchyInput
            labelCountry={tr('Country *', 'நாடு *')}
            labelState={tr('State / Province *', 'மாநிலம் *')}
            labelCity={tr('Wedding City', 'திருமண நகரம்')}
            placeholderState={tr('State or Province', 'மாநிலம் அல்லது மாகாணம்')}
            cityPlaceholder={tr('Search wedding city...', 'நகரத்தைத் தேடவும்...')}
            matchingCitiesLabel={tr('Matching Cities', 'பொருந்தும் நகரங்கள்')}
            clickToSelectLabel={tr('Click to select', 'தேர்வு செய்யவும்')}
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

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-stone-400 mb-1">
                {tr('Latitude', 'அட்சரேகை')}
              </label>
              <input
                type="number"
                step="0.0001"
                value={lat}
                onChange={(e) => setLat(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-stone-600 bg-slate-50 dark:bg-[#16110E] text-sm font-mono font-semibold text-slate-900 dark:text-stone-100 focus:ring-2 focus:ring-indigo-500 outline-none"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-stone-400 mb-1">
                {tr('Longitude', 'தீர்க்கரேகை')}
              </label>
              <input
                type="number"
                step="0.0001"
                value={lon}
                onChange={(e) => setLon(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-stone-600 bg-slate-50 dark:bg-[#16110E] text-sm font-mono font-semibold text-slate-900 dark:text-stone-100 focus:ring-2 focus:ring-indigo-500 outline-none"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-stone-400 mb-1">
                {tr('Timezone', 'நேர மண்டலம்')}
              </label>
              <select
                value={timezone}
                onChange={(e) => handleTimezoneSelect(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-stone-600 bg-slate-50 dark:bg-[#16110E] text-sm font-semibold text-slate-900 dark:text-stone-100 focus:ring-2 focus:ring-indigo-500 outline-none cursor-pointer"
              >
                {TIMEZONE_OPTIONS.map((tzOpt) => (
                  <option key={tzOpt.value} value={tzOpt.value}>
                    {isTa ? tzOpt.labelTa : tzOpt.labelEn}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {error && (
          <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800/70 text-rose-700 dark:text-rose-300 text-xs font-semibold flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}
      </div>

      {/* Results Section */}
      {result && (
        <>
          {/* Search Summary Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
            <div className="bg-white dark:bg-[#1E1815] border border-slate-200 dark:border-stone-700/80 rounded-xl p-3.5 shadow-xs">
              <div className="text-[11px] font-bold uppercase text-slate-500 dark:text-stone-400">
                {tr('Search Period', 'தேடல் காலம்')}
              </div>
              <div className="mt-1 text-sm font-black text-slate-900 dark:text-stone-100">
                {result.searchRange?.year
                  ? tr(`${result.searchRange.year} (Jan 1 – Dec 31)`, `${result.searchRange.year} (ஜன 1 – டிச 31)`)
                  : `${result.searchRange?.fromDate} → ${result.searchRange?.toDate}`}
              </div>
            </div>

            <div className="bg-white dark:bg-[#1E1815] border border-slate-200 dark:border-stone-700/80 rounded-xl p-3.5 shadow-xs">
              <div className="text-[11px] font-bold uppercase text-slate-500 dark:text-stone-400">
                {tr('Wedding Location', 'திருமண இடம்')}
              </div>
              <div className="mt-1 text-sm font-black text-slate-900 dark:text-stone-100 truncate">
                {result.location?.city}{result.location?.state ? `, ${result.location.state}` : ''}
              </div>
              <div className="text-[10px] font-mono text-slate-500 dark:text-stone-400 mt-0.5">
                {Number(result.location?.lat).toFixed(2)}°, {Number(result.location?.lon).toFixed(2)}° • {isTa ? (TIMEZONE_OPTIONS.find((t) => t.value === result.location?.timezone)?.labelTa?.split(' (')[0] || result.location?.timezone) : result.location?.timezone} ({formatTimezoneOffset(result.location?.utcOffset)})
              </div>
            </div>

            <div className="bg-white dark:bg-[#1E1815] border border-slate-200 dark:border-stone-700/80 rounded-xl p-3.5 shadow-xs">
              <div className="text-[11px] font-bold uppercase text-slate-500 dark:text-stone-400">
                {tr('Total Dates Checked', 'சோதிக்கப்பட்ட நாட்கள்')}
              </div>
              <div className="mt-1 text-2xl font-black text-slate-900 dark:text-stone-100">
                {result.summary?.totalDatesChecked ?? 0}
              </div>
            </div>

            <div className="bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800/60 rounded-xl p-3.5 shadow-xs">
              <div className="text-[11px] font-bold uppercase text-emerald-700 dark:text-emerald-300">
                {tr('Suitable Muhurtham Dates', 'உகந்த முகூர்த்த நாட்கள்')}
              </div>
              <div className="mt-1 text-2xl font-black text-emerald-700 dark:text-emerald-300">
                {result.summary?.totalSuitable ?? 0}
              </div>
            </div>

            <div className="bg-amber-50/70 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/60 rounded-xl p-3.5 shadow-xs">
              <div className="text-[11px] font-bold uppercase text-amber-700 dark:text-amber-300">
                {tr('Conditional Dates', 'நிபந்தனை நாட்கள்')}
              </div>
              <div className="mt-1 text-2xl font-black text-amber-700 dark:text-amber-300">
                {result.summary?.totalConditional ?? 0}
              </div>
            </div>
          </div>

          {/* Filter Bar + View Switcher */}
          <div className="bg-white dark:bg-[#1E1815] border border-slate-200 dark:border-stone-700/80 rounded-2xl p-4 shadow-xs space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-bold text-slate-700 dark:text-stone-200">
                <Filter className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
                <span>{tr('Filters', 'வடிகட்டிகள்')}</span>
                {hasActiveFilters && (
                  <button
                    type="button"
                    onClick={clearFilters}
                    className="ml-1 px-2 py-0.5 rounded-md bg-slate-100 dark:bg-stone-800 hover:bg-slate-200 dark:hover:bg-stone-700 text-[11px] font-semibold text-slate-600 dark:text-stone-300 cursor-pointer inline-flex items-center gap-1"
                  >
                    <RotateCcw className="w-3 h-3" />
                    {tr('Reset', 'மீட்டமை')}
                  </button>
                )}
              </div>

              <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-stone-900 border border-slate-200 dark:border-stone-700">
                <button
                  type="button"
                  onClick={() => setViewMode('list')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
                    viewMode === 'list'
                      ? 'bg-white dark:bg-[#1E1815] text-indigo-700 dark:text-amber-300 shadow-xs'
                      : 'text-slate-600 dark:text-stone-400 hover:text-slate-900 dark:hover:text-stone-200'
                  }`}
                >
                  <List className="w-3.5 h-3.5" />
                  {tr('List View', 'பட்டியல் பார்வை')}
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode('calendar')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
                    viewMode === 'calendar'
                      ? 'bg-white dark:bg-[#1E1815] text-indigo-700 dark:text-amber-300 shadow-xs'
                      : 'text-slate-600 dark:text-stone-400 hover:text-slate-900 dark:hover:text-stone-200'
                  }`}
                >
                  <Calendar className="w-3.5 h-3.5" />
                  {tr('Calendar View', 'நாட்காட்டி பார்வை')}
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
              <select
                value={filterMonth}
                onChange={(e) => setFilterMonth(e.target.value)}
                className="px-3 py-2 rounded-xl border border-slate-300 dark:border-stone-600 bg-slate-50 dark:bg-[#16110E] text-xs font-semibold text-slate-900 dark:text-stone-100 outline-none cursor-pointer"
              >
                <option value="all">{tr('All Tamil Months', 'அனைத்து தமிழ் மாதங்கள்')}</option>
                {filterOptions.months.map(([val, label]) => (
                  <option key={val} value={val}>{label}</option>
                ))}
              </select>

              <select
                value={filterWeekday}
                onChange={(e) => setFilterWeekday(e.target.value)}
                className="px-3 py-2 rounded-xl border border-slate-300 dark:border-stone-600 bg-slate-50 dark:bg-[#16110E] text-xs font-semibold text-slate-900 dark:text-stone-100 outline-none cursor-pointer"
              >
                <option value="all">{tr('All Weekdays', 'அனைத்து கிழமைகள்')}</option>
                {filterOptions.weekdays.map(([val, label]) => (
                  <option key={val} value={val}>{label}</option>
                ))}
              </select>

              <select
                value={filterNakshatra}
                onChange={(e) => setFilterNakshatra(e.target.value)}
                className="px-3 py-2 rounded-xl border border-slate-300 dark:border-stone-600 bg-slate-50 dark:bg-[#16110E] text-xs font-semibold text-slate-900 dark:text-stone-100 outline-none cursor-pointer"
              >
                <option value="all">{tr('All Nakshatras', 'அனைத்து நட்சத்திரங்கள்')}</option>
                {filterOptions.nakshatras.map(([val, label]) => (
                  <option key={val} value={val}>{label}</option>
                ))}
              </select>

              <select
                value={filterTithi}
                onChange={(e) => setFilterTithi(e.target.value)}
                className="px-3 py-2 rounded-xl border border-slate-300 dark:border-stone-600 bg-slate-50 dark:bg-[#16110E] text-xs font-semibold text-slate-900 dark:text-stone-100 outline-none cursor-pointer"
              >
                <option value="all">{tr('All Tithis', 'அனைத்து திதிகள்')}</option>
                {filterOptions.tithis.map(([val, label]) => (
                  <option key={val} value={val}>{label}</option>
                ))}
              </select>
            </div>
          </div>

          {/* CALENDAR VIEW */}
          {viewMode === 'calendar' && (
            <div className="bg-white dark:bg-[#1E1815] border border-slate-200 dark:border-stone-700/80 rounded-2xl p-4 sm:p-5 shadow-xs space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => stepCalendarMonth(-1)}
                    disabled={searchMonthsList.indexOf(activeCalendarYm) <= 0}
                    className="p-2 rounded-xl border border-slate-200 dark:border-stone-700 hover:bg-slate-100 dark:hover:bg-stone-800 disabled:opacity-40 cursor-pointer"
                  >
                    <ChevronLeft className="w-4 h-4 text-slate-700 dark:text-stone-200" />
                  </button>
                  <div className="text-sm sm:text-base font-black text-slate-900 dark:text-stone-100 min-w-[160px] text-center">
                    {calendarGridData.monthLabel} {calendarGridData.yearNum}
                  </div>
                  <button
                    type="button"
                    onClick={() => stepCalendarMonth(1)}
                    disabled={searchMonthsList.indexOf(activeCalendarYm) >= searchMonthsList.length - 1}
                    className="p-2 rounded-xl border border-slate-200 dark:border-stone-700 hover:bg-slate-100 dark:hover:bg-stone-800 disabled:opacity-40 cursor-pointer"
                  >
                    <ChevronRight className="w-4 h-4 text-slate-700 dark:text-stone-200" />
                  </button>
                </div>

                <div className="flex flex-wrap items-center gap-3 text-[11px] font-bold">
                  <span className="inline-flex items-center gap-1.5 text-emerald-700 dark:text-emerald-300">
                    <span className="w-3 h-3 rounded-full bg-emerald-500 inline-block" />
                    {tr('Suitable', 'உகந்த முகூர்த்தம்')}
                  </span>
                  <span className="inline-flex items-center gap-1.5 text-amber-700 dark:text-amber-300">
                    <span className="w-3 h-3 rounded-full bg-amber-500 inline-block" />
                    {tr('Conditional (Review)', 'நிபந்தனைக்குட்பட்டது')}
                  </span>
                  <select
                    value={activeCalendarYm}
                    onChange={(e) => setCalendarMonthIndex(e.target.value)}
                    className="px-2.5 py-1 rounded-lg border border-slate-300 dark:border-stone-600 bg-slate-50 dark:bg-[#16110E] text-xs font-semibold text-slate-800 dark:text-stone-200 cursor-pointer"
                  >
                    {searchMonthsList.map((ym) => {
                      const [yy, mm] = ym.split('-').map(Number);
                      return (
                        <option key={ym} value={ym}>
                          {(isTa ? MONTH_NAMES_TA : MONTH_NAMES_EN)[mm - 1]} {yy}
                        </option>
                      );
                    })}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-7 gap-1.5 sm:gap-2">
                {WEEKDAY_HEADERS.map((wd) => (
                  <div
                    key={wd.en}
                    className="text-center py-1.5 text-[11px] font-bold uppercase text-slate-500 dark:text-stone-400"
                  >
                    {isTa ? wd.ta : wd.en}
                  </div>
                ))}

                {calendarGridData.cells.map((cell, idx) => {
                  if (!cell) {
                    return <div key={`empty-${idx}`} className="min-h-[68px] sm:min-h-[82px] rounded-xl bg-slate-50/40 dark:bg-stone-900/20" />;
                  }
                  const match = cell.suitable || cell.conditional;
                  const isSuit = Boolean(cell.suitable);
                  const isCond = Boolean(cell.conditional);
                  return (
                    <button
                      key={cell.iso}
                      type="button"
                      disabled={!match}
                      onClick={() => match && setSelectedDay(match)}
                      className={`min-h-[68px] sm:min-h-[82px] p-1.5 sm:p-2 rounded-xl border text-left transition-all flex flex-col justify-between ${
                        isSuit
                          ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-400 dark:border-emerald-700 hover:shadow-md cursor-pointer'
                          : isCond
                            ? 'bg-amber-50 dark:bg-amber-950/40 border-amber-400 dark:border-amber-700 hover:shadow-md cursor-pointer'
                            : 'bg-white dark:bg-[#16110E] border-slate-200/80 dark:border-stone-800 text-slate-400 dark:text-stone-600 cursor-default'
                      }`}
                    >
                      <div className="flex items-center justify-between w-full">
                        <span className={`text-xs sm:text-sm font-black ${
                          isSuit
                            ? 'text-emerald-900 dark:text-emerald-200'
                            : isCond
                              ? 'text-amber-900 dark:text-amber-200'
                              : 'text-slate-400 dark:text-stone-500'
                        }`}>
                          {cell.day}
                        </span>
                        {isSuit && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />}
                        {isCond && <AlertTriangle className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0" />}
                      </div>

                      {match ? (
                        <div className="space-y-0.5 overflow-hidden">
                          <div className="text-[10px] font-bold truncate text-slate-800 dark:text-stone-200">
                            {isTa ? match.tamilDateLabelTa : match.tamilDateLabelEn}
                          </div>
                          <div className="text-[9px] truncate text-slate-600 dark:text-stone-400">
                            {isTa ? match.nakshatra?.nameTa : match.nakshatra?.nameEn}
                          </div>
                        </div>
                      ) : (
                        <div className="text-[9px] opacity-40">—</div>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* CONFIRMED SUITABLE DATES TABLE */}
          <div className="bg-white dark:bg-[#1E1815] border border-emerald-200 dark:border-emerald-800/60 rounded-2xl shadow-xs overflow-hidden">
            <div className="px-4 py-3 sm:px-5 bg-emerald-50/80 dark:bg-emerald-950/35 border-b border-emerald-200 dark:border-emerald-800/60 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
                <div>
                  <h3 className="text-sm sm:text-base font-black text-emerald-950 dark:text-emerald-100">
                    {tr('Suitable Marriage Muhurtham Dates', 'உகந்த திருமண முகூர்த்த நாட்கள்')}
                  </h3>
                </div>
              </div>
              <span className="px-2.5 py-1 rounded-full text-xs font-black bg-emerald-600 text-white">
                {filteredSuitable.length} {tr('Dates', 'நாட்கள்')}
              </span>
            </div>

            {filteredSuitable.length === 0 ? (
              <div className="p-8 text-center text-sm text-slate-500 dark:text-stone-400">
                {tr(
                  'No confirmed suitable Muhurtham dates matched the selected period or filters.',
                  'தேர்ந்தெடுக்கப்பட்ட காலம் அல்லது வடிகட்டிகளுக்கு உகந்த முகூர்த்த நாட்கள் இல்லை.'
                )}
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-slate-50 dark:bg-stone-900/80 border-b border-slate-200 dark:border-stone-700 text-[11px] font-bold uppercase text-slate-600 dark:text-stone-300">
                      <th className="px-3 py-2.5 whitespace-nowrap">{tr('Gregorian Date', 'ஆங்கிலத் தேதி')}</th>
                      <th className="px-3 py-2.5 whitespace-nowrap">{tr('Tamil Date', 'தமிழ் தேதி')}</th>
                      <th className="px-3 py-2.5 whitespace-nowrap">{tr('Weekday', 'கிழமை')}</th>
                      <th className="px-3 py-2.5 whitespace-nowrap">{tr('Tithi & End', 'திதி & முடிவு')}</th>
                      <th className="px-3 py-2.5 whitespace-nowrap">{tr('Nakshatra, Pada & End', 'நட்சத்திரம், பாதம் & முடிவு')}</th>
                      <th className="px-3 py-2.5 whitespace-nowrap">{tr('Yoga & End', 'யோகம் & முடிவு')}</th>
                      <th className="px-3 py-2.5 whitespace-nowrap">{tr('Karana & End', 'கரணம் & முடிவு')}</th>
                      <th className="px-3 py-2.5 whitespace-nowrap">{tr('Sunrise / Sunset', 'உதயம் / அஸ்தமனம்')}</th>
                      <th className="px-3 py-2.5 whitespace-nowrap">{tr('Assessment', 'மதிப்பீடு')}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-stone-800">
                    {filteredSuitable.map((row) => (
                      <tr
                        key={row.isoDate}
                        onClick={() => setSelectedDay(row)}
                        className="hover:bg-emerald-50/50 dark:hover:bg-emerald-950/20 cursor-pointer transition-colors"
                      >
                        <td className="px-3 py-2.5 font-black text-slate-900 dark:text-stone-100 whitespace-nowrap">
                          {row.gregorianDate}
                        </td>
                        <td className="px-3 py-2.5 whitespace-nowrap font-bold text-slate-800 dark:text-stone-200">
                          {isTa ? row.tamilDateLabelTa : row.tamilDateLabelEn}
                        </td>
                        <td className="px-3 py-2.5 whitespace-nowrap font-bold text-slate-900 dark:text-stone-100">
                          {isTa ? row.weekday?.ta : row.weekday?.en}
                        </td>
                        <td className="px-3 py-2.5 whitespace-nowrap">
                          <div className="font-bold text-slate-900 dark:text-stone-100">
                            {isTa ? row.tithi?.nameTa : row.tithi?.nameEn}
                          </div>
                          <div className="text-[10px] text-indigo-700 dark:text-amber-300 font-semibold">
                            {formatEndTimeText(row.tithi, isTa)}
                          </div>
                        </td>
                        <td className="px-3 py-2.5 whitespace-nowrap">
                          <div className="font-bold text-slate-900 dark:text-stone-100">
                            {isTa ? `${row.nakshatra?.nameTa} • பாதம் ${row.nakshatra?.pada}` : `${row.nakshatra?.nameEn} • Pada ${row.nakshatra?.pada}`}
                          </div>
                          <div className="text-[10px] text-indigo-700 dark:text-amber-300 font-semibold">
                            {formatEndTimeText(row.nakshatra, isTa)}
                          </div>
                        </td>
                        <td className="px-3 py-2.5 whitespace-nowrap">
                          <div className="font-semibold text-slate-800 dark:text-stone-200">
                            {isTa ? row.yoga?.nameTa : row.yoga?.nameEn}
                          </div>
                          <div className="text-[10px] text-slate-500 dark:text-stone-400">
                            {formatLocalizedTime(row.yoga?.endsAt, isTa)}
                          </div>
                        </td>
                        <td className="px-3 py-2.5 whitespace-nowrap">
                          <div className="font-semibold text-slate-800 dark:text-stone-200">
                            {isTa ? row.karana?.nameTa : row.karana?.nameEn}
                          </div>
                          <div className="text-[10px] text-slate-500 dark:text-stone-400">
                            {formatLocalizedTime(row.karana?.endsAt, isTa)}
                          </div>
                        </td>
                        <td className="px-3 py-2.5 whitespace-nowrap text-[11px] font-mono text-slate-700 dark:text-stone-300">
                          <div>{tr('Sunrise', 'உதயம்')}: {formatLocalizedTime(row.sunrise, isTa)}</div>
                          <div>{tr('Sunset', 'அஸ்தமனம்')}: {formatLocalizedTime(row.sunset, isTa)}</div>
                        </td>
                        <td className="px-3 py-2.5 whitespace-nowrap">
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold bg-emerald-100 dark:bg-emerald-900/50 text-emerald-800 dark:text-emerald-200">
                            <CheckCircle2 className="w-3 h-3" />
                            {tr('Suitable', 'உகந்தது')}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* SEPARATE SECTION: CONDITIONAL DATES */}
          {filteredConditional.length > 0 && (
            <div className="bg-white dark:bg-[#1E1815] border border-amber-200 dark:border-amber-800/60 rounded-2xl shadow-xs overflow-hidden">
              <div className="px-4 py-3 sm:px-5 bg-amber-50/80 dark:bg-amber-950/35 border-b border-amber-200 dark:border-amber-800/60 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <AlertTriangle className="w-5 h-5 text-amber-600 dark:text-amber-400" />
                  <div>
                    <h3 className="text-sm sm:text-base font-black text-amber-950 dark:text-amber-100">
                      {tr('Conditional Dates — Astrologer Review Required', 'நிபந்தனைக்குட்பட்ட நாட்கள் — ஜோதிடர் பரிசீலனை தேவை')}
                    </h3>
                  </div>
                </div>
                <span className="px-2.5 py-1 rounded-full text-xs font-black bg-amber-600 text-white">
                  {filteredConditional.length} {tr('Conditional', 'நிபந்தனை நாட்கள்')}
                </span>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-slate-50 dark:bg-stone-900/80 border-b border-slate-200 dark:border-stone-700 text-[11px] font-bold uppercase text-slate-600 dark:text-stone-300">
                      <th className="px-3 py-2.5 whitespace-nowrap">{tr('Gregorian Date', 'ஆங்கிலத் தேதி')}</th>
                      <th className="px-3 py-2.5 whitespace-nowrap">{tr('Tamil Date', 'தமிழ் தேதி')}</th>
                      <th className="px-3 py-2.5 whitespace-nowrap">{tr('Weekday', 'கிழமை')}</th>
                      <th className="px-3 py-2.5 whitespace-nowrap">{tr('Tithi & End', 'திதி & முடிவு')}</th>
                      <th className="px-3 py-2.5 whitespace-nowrap">{tr('Nakshatra, Pada & End', 'நட்சத்திரம், பாதம் & முடிவு')}</th>
                      <th className="px-3 py-2.5 whitespace-nowrap">{tr('Sunrise / Sunset', 'உதயம் / அஸ்தமனம்')}</th>
                      <th className="px-3 py-2.5">{tr('Condition Requiring Astrologer Review', 'ஜோதிடர் பரிசீலனைக் காரணம்')}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-stone-800">
                    {filteredConditional.map((row) => (
                      <tr
                        key={row.isoDate}
                        onClick={() => setSelectedDay(row)}
                        className="hover:bg-amber-50/50 dark:hover:bg-amber-950/20 cursor-pointer transition-colors"
                      >
                        <td className="px-3 py-2.5 font-black text-slate-900 dark:text-stone-100 whitespace-nowrap">
                          {row.gregorianDate}
                        </td>
                        <td className="px-3 py-2.5 whitespace-nowrap font-bold text-slate-900 dark:text-stone-100">
                          {isTa ? row.tamilDateLabelTa : row.tamilDateLabelEn}
                        </td>
                        <td className="px-3 py-2.5 whitespace-nowrap font-bold text-slate-900 dark:text-stone-100">
                          {isTa ? row.weekday?.ta : row.weekday?.en}
                        </td>
                        <td className="px-3 py-2.5 whitespace-nowrap">
                          <div className="font-semibold text-slate-900 dark:text-stone-100">
                            {isTa ? row.tithi?.nameTa : row.tithi?.nameEn}
                          </div>
                          <div className="text-[10px] text-indigo-700 dark:text-amber-300">
                            {formatEndTimeText(row.tithi, isTa)}
                          </div>
                        </td>
                        <td className="px-3 py-2.5 whitespace-nowrap">
                          <div className="font-semibold text-slate-900 dark:text-stone-100">
                            {isTa ? `${row.nakshatra?.nameTa} • பாதம் ${row.nakshatra?.pada}` : `${row.nakshatra?.nameEn} • Pada ${row.nakshatra?.pada}`}
                          </div>
                          <div className="text-[10px] text-indigo-700 dark:text-amber-300">
                            {formatEndTimeText(row.nakshatra, isTa)}
                          </div>
                        </td>
                        <td className="px-3 py-2.5 whitespace-nowrap font-mono text-[11px] text-slate-700 dark:text-stone-300">
                          <div>{tr('Sunrise', 'உதயம்')}: {formatLocalizedTime(row.sunrise, isTa)}</div>
                          <div>{tr('Sunset', 'அஸ்தமனம்')}: {formatLocalizedTime(row.sunset, isTa)}</div>
                        </td>
                        <td className="px-3 py-2.5">
                          <ul className="space-y-1">
                            {(row.conditionalReasons || []).map((cond, idx) => (
                              <li key={idx} className="text-[11px] font-medium text-amber-800 dark:text-amber-200">
                                • {isTa ? cond.ta : cond.en}
                              </li>
                            ))}
                          </ul>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </>
      )}

      {/* DETAILED DATE VIEW MODAL */}
      {selectedDay && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5 overflow-y-auto">
          <div className="bg-white dark:bg-[#1E1815] border border-slate-200 dark:border-stone-700 rounded-2xl max-w-3xl w-full shadow-2xl overflow-hidden my-auto max-h-[92vh] flex flex-col">
            <div className="px-5 py-4 border-b border-slate-200 dark:border-stone-700 flex items-center justify-between bg-slate-50 dark:bg-stone-900/80">
              <div>
                <div className="text-[11px] font-bold uppercase tracking-wider text-indigo-600 dark:text-amber-400">
                  {tr('Marriage Muhurtham Panchangam', 'திருமண முகூர்த்த பஞ்சாங்கம்')}
                </div>
                <h3 className="text-base sm:text-lg font-black text-slate-900 dark:text-stone-100 mt-0.5">
                  {selectedDay.gregorianDate} — {isTa ? selectedDay.tamilDateLabelTa : selectedDay.tamilDateLabelEn}
                </h3>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    printElementById(
                      'printable-muhurtham-detail',
                      `Marriage_Muhurtham_${selectedDay.gregorianDate}`,
                      { pageSize: 'A4 portrait', pageMargin: '8mm' }
                    )
                  }
                  className="px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold cursor-pointer flex items-center gap-1.5"
                >
                  <Printer className="w-3.5 h-3.5" />
                  {tr('Print / PDF', 'PDF / அச்சிடு')}
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedDay(null)}
                  className="p-2 rounded-xl border border-slate-200 dark:border-stone-700 hover:bg-slate-200 dark:hover:bg-stone-800 text-slate-600 dark:text-stone-300 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="p-5 overflow-y-auto space-y-4">
              {/* Assessment Banner */}
              <div
                className={`p-3.5 rounded-xl border flex flex-wrap items-center justify-between gap-2 ${
                  selectedDay.assessment === 'Suitable'
                    ? 'bg-emerald-50 dark:bg-emerald-950/35 border-emerald-200 dark:border-emerald-800/70 text-emerald-900 dark:text-emerald-200'
                    : 'bg-amber-50 dark:bg-amber-950/35 border-amber-200 dark:border-amber-800/70 text-amber-900 dark:text-amber-200'
                }`}
              >
                <div className="flex items-center gap-2">
                  {selectedDay.assessment === 'Suitable' ? (
                    <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
                  ) : (
                    <AlertTriangle className="w-5 h-5 text-amber-600 dark:text-amber-400" />
                  )}
                  <div>
                    <div className="text-xs font-black">
                      {tr('Final Assessment', 'இறுதி மதிப்பீடு')}: {isTa ? selectedDay.assessmentTa?.replace(/\s*\(Suitable\)\s*/i, '') : selectedDay.assessment}
                    </div>
                    <div className="text-[11px] opacity-85">
                      {methodBadgeText} • {result?.location?.city}
                    </div>
                  </div>
                </div>
              </div>

              {/* Panchangam Attributes Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div className="p-3 rounded-xl bg-slate-50 dark:bg-stone-900/70 border border-slate-200 dark:border-stone-800 space-y-1">
                  <div className="text-[10px] font-bold uppercase text-slate-500 dark:text-stone-400">
                    {tr('Gregorian Date & Weekday', 'ஆங்கிலத் தேதி & கிழமை')}
                  </div>
                  <div className="font-bold text-slate-900 dark:text-stone-100">{selectedDay.gregorianDate}</div>
                  <div className="text-slate-700 dark:text-stone-300">
                    {isTa ? selectedDay.weekday?.ta : selectedDay.weekday?.en}
                  </div>
                </div>

                <div className="p-3 rounded-xl bg-slate-50 dark:bg-stone-900/70 border border-slate-200 dark:border-stone-800 space-y-1">
                  <div className="text-[10px] font-bold uppercase text-slate-500 dark:text-stone-400">
                    {tr('Tamil Date & Year', 'தமிழ் தேதி & ஆண்டு')}
                  </div>
                  <div className="font-bold text-slate-900 dark:text-stone-100">
                    {isTa ? selectedDay.tamilDateLabelTa : selectedDay.tamilDateLabelEn}
                  </div>
                  <div className="text-slate-700 dark:text-stone-300">
                    {isTa ? selectedDay.tamilYearTa : selectedDay.tamilYearEn}
                  </div>
                </div>

                <div className="p-3 rounded-xl bg-slate-50 dark:bg-stone-900/70 border border-slate-200 dark:border-stone-800 space-y-1">
                  <div className="text-[10px] font-bold uppercase text-slate-500 dark:text-stone-400 flex items-center gap-1">
                    <Sun className="w-3.5 h-3.5 text-amber-500" /> {tr('Sunrise', 'சூரிய உதயம்')}
                  </div>
                  <div className="font-bold text-slate-900 dark:text-stone-100">
                    {formatLocalizedTime(selectedDay.sunrise, isTa)}
                  </div>
                </div>

                <div className="p-3 rounded-xl bg-slate-50 dark:bg-stone-900/70 border border-slate-200 dark:border-stone-800 space-y-1">
                  <div className="text-[10px] font-bold uppercase text-slate-500 dark:text-stone-400 flex items-center gap-1">
                    <Sunset className="w-3.5 h-3.5 text-orange-500" /> {tr('Sunset', 'சூரிய அஸ்தமனம்')}
                  </div>
                  <div className="font-bold text-slate-900 dark:text-stone-100">
                    {formatLocalizedTime(selectedDay.sunset, isTa)}
                  </div>
                </div>

                <div className="p-3 rounded-xl bg-slate-50 dark:bg-stone-900/70 border border-slate-200 dark:border-stone-800 space-y-1">
                  <div className="text-[10px] font-bold uppercase text-slate-500 dark:text-stone-400">
                    {tr('Tithi & Transition Time', 'திதி & முடிவு நேரம்')}
                  </div>
                  <div className="font-bold text-slate-900 dark:text-stone-100">
                    {isTa ? selectedDay.tithi?.nameTa : selectedDay.tithi?.nameEn}
                  </div>
                  <div className="text-indigo-700 dark:text-amber-300 font-semibold flex items-center gap-1">
                    <Clock className="w-3 h-3" /> {formatEndTimeText(selectedDay.tithi, isTa)}
                  </div>
                </div>

                <div className="p-3 rounded-xl bg-slate-50 dark:bg-stone-900/70 border border-slate-200 dark:border-stone-800 space-y-1">
                  <div className="text-[10px] font-bold uppercase text-slate-500 dark:text-stone-400">
                    {tr('Nakshatra, Pada & Transition Time', 'நட்சத்திரம், பாதம் & முடிவு நேரம்')}
                  </div>
                  <div className="font-bold text-slate-900 dark:text-stone-100">
                    {isTa
                      ? `${selectedDay.nakshatra?.nameTa} — பாதம் ${selectedDay.nakshatra?.pada}`
                      : `${selectedDay.nakshatra?.nameEn} — Pada ${selectedDay.nakshatra?.pada}`}
                  </div>
                  <div className="text-indigo-700 dark:text-amber-300 font-semibold flex items-center gap-1">
                    <Clock className="w-3 h-3" /> {formatEndTimeText(selectedDay.nakshatra, isTa)}
                  </div>
                </div>

                <div className="p-3 rounded-xl bg-slate-50 dark:bg-stone-900/70 border border-slate-200 dark:border-stone-800 space-y-1">
                  <div className="text-[10px] font-bold uppercase text-slate-500 dark:text-stone-400">
                    {tr('Yoga & Transition Time', 'யோகம் & முடிவு நேரம்')}
                  </div>
                  <div className="font-bold text-slate-900 dark:text-stone-100">
                    {isTa ? selectedDay.yoga?.nameTa : selectedDay.yoga?.nameEn}
                  </div>
                  <div className="text-indigo-700 dark:text-amber-300 font-semibold flex items-center gap-1">
                    <Clock className="w-3 h-3" /> {formatEndTimeText(selectedDay.yoga, isTa)}
                  </div>
                </div>

                <div className="p-3 rounded-xl bg-slate-50 dark:bg-stone-900/70 border border-slate-200 dark:border-stone-800 space-y-1">
                  <div className="text-[10px] font-bold uppercase text-slate-500 dark:text-stone-400">
                    {tr('Karana & Transition Time', 'கரணம் & முடிவு நேரம்')}
                  </div>
                  <div className="font-bold text-slate-900 dark:text-stone-100">
                    {isTa ? selectedDay.karana?.nameTa : selectedDay.karana?.nameEn}
                  </div>
                  <div className="text-indigo-700 dark:text-amber-300 font-semibold flex items-center gap-1">
                    <Clock className="w-3 h-3" /> {formatEndTimeText(selectedDay.karana, isTa)}
                  </div>
                </div>
              </div>

              {selectedDay.conditionalReasons?.length > 0 && (
                <div className="p-3.5 rounded-xl bg-amber-50 dark:bg-amber-950/35 border border-amber-200 dark:border-amber-800/70 space-y-1.5">
                  <div className="text-xs font-black text-amber-900 dark:text-amber-200">
                    {tr('Conditions Requiring Astrologer Review', 'ஜோதிடர் பரிசீலனைக் காரணங்கள்')}
                  </div>
                  <ul className="space-y-1 text-xs text-amber-900 dark:text-amber-200">
                    {selectedDay.conditionalReasons.map((c, idx) => (
                      <li key={idx}>• {isTa ? c.ta : c.en}</li>
                    ))}
                  </ul>
                </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                <div className="p-3.5 rounded-xl border border-emerald-200 dark:border-emerald-800/60 bg-emerald-50/40 dark:bg-emerald-950/20 space-y-1.5">
                  <div className="font-black text-emerald-800 dark:text-emerald-300">
                    {tr('Passed Conditions', 'பொருந்திய சுப அம்சங்கள்')}
                  </div>
                  <ul className="space-y-1 text-[11px] text-slate-700 dark:text-stone-300">
                    {(selectedDay.passedConditions || []).map((item, idx) => (
                      <li key={idx}>✓ {isTa ? item.ta : item.en}</li>
                    ))}
                  </ul>
                </div>

                <div className="p-3.5 rounded-xl border border-slate-200 dark:border-stone-700 bg-slate-50/60 dark:bg-stone-900/40 space-y-1.5">
                  <div className="font-black text-slate-800 dark:text-stone-200">
                    {tr('Applied Marriage Rules', 'பயன்படுத்தப்பட்ட விதிகள்')}
                  </div>
                  <ul className="space-y-1 text-[11px] text-slate-700 dark:text-stone-300">
                    {(selectedDay.rulesApplied || []).map((r, idx) => (
                      <li key={idx}>• {isTa ? r.ruleTa : r.ruleEn}</li>
                    ))}
                  </ul>
                </div>
              </div>

              <div className="p-3.5 rounded-xl border border-slate-200 dark:border-stone-700 bg-slate-50/60 dark:bg-stone-900/40 space-y-1.5">
                <div className="text-xs font-black text-slate-800 dark:text-stone-200">
                  {tr('Exclusions Checked', 'விலக்கு விதிகள் சரிபார்ப்பு')}
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-[11px]">
                  {(selectedDay.exclusionsChecked || []).map((ex, idx) => (
                    <div
                      key={idx}
                      className={`px-2.5 py-1.5 rounded-lg border ${
                        ex.status === 'conditional'
                          ? 'bg-amber-50 dark:bg-amber-950/30 border-amber-200 dark:border-amber-800 text-amber-800 dark:text-amber-200'
                          : 'bg-white dark:bg-[#16110E] border-slate-200 dark:border-stone-800 text-slate-700 dark:text-stone-300'
                      }`}
                    >
                      <div className="font-semibold">{isTa ? ex.ruleTa : ex.ruleEn}</div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/60 text-[11px] text-amber-900 dark:text-amber-200 font-semibold">
                {isTa ? selectedDay.disclaimerTa : selectedDay.disclaimerEn}
              </div>
            </div>
          </div>

          {/* Isolated Single-Date Printable Sheet */}
          <div id="printable-muhurtham-detail" className="hidden">
            <div style={{ fontFamily: 'sans-serif', padding: '16px', color: '#111827', background: '#ffffff' }}>
              <div style={{ borderBottom: '2px solid #b45309', paddingBottom: '10px', marginBottom: '14px' }}>
                <div style={{ fontSize: '18px', fontWeight: 800, color: '#78350f' }}>
                  ASTROJIT — {tr('Marriage Muhurtham Panchangam', 'திருமண முகூர்த்த பஞ்சாங்கம்')}
                </div>
                <div style={{ fontSize: '11px', color: '#4b5563', marginTop: '4px' }}>
                  {methodBadgeText} • {tr('Location', 'இடம்')}: {result?.location?.city}, {result?.location?.state} ({result?.location?.timezone})
                </div>
              </div>

              <div style={{ marginBottom: '12px', padding: '10px', background: '#ecfdf5', border: '1px solid #a7f3d0', borderRadius: '8px' }}>
                <strong>{tr('Assessment', 'மதிப்பீடு')}:</strong> {isTa ? selectedDay.assessmentTa?.replace(/\s*\(Suitable\)\s*/i, '') : selectedDay.assessment}
              </div>

              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '12px', marginBottom: '14px' }}>
                <tbody>
                  <tr>
                    <td style={{ padding: '6px', border: '1px solid #e5e7eb', fontWeight: 700 }}>{tr('Gregorian Date', 'ஆங்கிலத் தேதி')}</td>
                    <td style={{ padding: '6px', border: '1px solid #e5e7eb' }}>{selectedDay.gregorianDate}</td>
                    <td style={{ padding: '6px', border: '1px solid #e5e7eb', fontWeight: 700 }}>{tr('Tamil Date', 'தமிழ் தேதி')}</td>
                    <td style={{ padding: '6px', border: '1px solid #e5e7eb' }}>{isTa ? selectedDay.tamilDateLabelTa : selectedDay.tamilDateLabelEn}</td>
                  </tr>
                  <tr>
                    <td style={{ padding: '6px', border: '1px solid #e5e7eb', fontWeight: 700 }}>{tr('Weekday', 'கிழமை')}</td>
                    <td style={{ padding: '6px', border: '1px solid #e5e7eb' }}>{isTa ? selectedDay.weekday?.ta : selectedDay.weekday?.en}</td>
                    <td style={{ padding: '6px', border: '1px solid #e5e7eb', fontWeight: 700 }}>{tr('Sunrise / Sunset', 'சூரிய உதயம் / அஸ்தமனம்')}</td>
                    <td style={{ padding: '6px', border: '1px solid #e5e7eb' }}>{formatLocalizedTime(selectedDay.sunrise, isTa)} / {formatLocalizedTime(selectedDay.sunset, isTa)}</td>
                  </tr>
                  <tr>
                    <td style={{ padding: '6px', border: '1px solid #e5e7eb', fontWeight: 700 }}>{tr('Tithi', 'திதி')}</td>
                    <td style={{ padding: '6px', border: '1px solid #e5e7eb' }}>{isTa ? selectedDay.tithi?.nameTa : selectedDay.tithi?.nameEn} — {formatLocalizedTime(selectedDay.tithi?.endsAt, isTa)}</td>
                    <td style={{ padding: '6px', border: '1px solid #e5e7eb', fontWeight: 700 }}>{tr('Nakshatra & Pada', 'நட்சத்திரம் & பாதம்')}</td>
                    <td style={{ padding: '6px', border: '1px solid #e5e7eb' }}>{isTa ? `${selectedDay.nakshatra?.nameTa} பாதம் ${selectedDay.nakshatra?.pada}` : `${selectedDay.nakshatra?.nameEn} Pada ${selectedDay.nakshatra?.pada}`} — {formatLocalizedTime(selectedDay.nakshatra?.endsAt, isTa)}</td>
                  </tr>
                  <tr>
                    <td style={{ padding: '6px', border: '1px solid #e5e7eb', fontWeight: 700 }}>{tr('Yoga', 'யோகம்')}</td>
                    <td style={{ padding: '6px', border: '1px solid #e5e7eb' }}>{isTa ? selectedDay.yoga?.nameTa : selectedDay.yoga?.nameEn} — {formatLocalizedTime(selectedDay.yoga?.endsAt, isTa)}</td>
                    <td style={{ padding: '6px', border: '1px solid #e5e7eb', fontWeight: 700 }}>{tr('Karana', 'கரணம்')}</td>
                    <td style={{ padding: '6px', border: '1px solid #e5e7eb' }}>{isTa ? selectedDay.karana?.nameTa : selectedDay.karana?.nameEn} — {formatLocalizedTime(selectedDay.karana?.endsAt, isTa)}</td>
                  </tr>
                </tbody>
              </table>

              <div style={{ fontSize: '12px', marginBottom: '10px' }}>
                <strong>{tr('Passed Conditions', 'பொருந்திய சுப அம்சங்கள்')}:</strong>
                <ul style={{ marginTop: '4px', paddingLeft: '18px' }}>
                  {(selectedDay.passedConditions || []).map((p, i) => (
                    <li key={i}>{isTa ? p.ta : p.en}</li>
                  ))}
                </ul>
              </div>

              <div style={{ fontSize: '11px', padding: '8px', background: '#fffbeb', border: '1px solid #fde68a', borderRadius: '6px', color: '#78350f' }}>
                {isTa ? selectedDay.disclaimerTa : selectedDay.disclaimerEn}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ISOLATED FULL REPORT FOR PRINT / PDF */}
      {result && (
        <div id="printable-muhurtham-report" className="hidden">
          <div style={{ fontFamily: 'sans-serif', padding: '14px', color: '#111827', background: '#ffffff' }}>
            <div style={{ borderBottom: '2px solid #b45309', paddingBottom: '8px', marginBottom: '10px' }}>
              <div style={{ fontSize: '17px', fontWeight: 800, color: '#78350f' }}>
                ASTROJIT — {tr('Marriage Muhurtham Dates Report', 'திருமண முகூர்த்த நாட்கள் அறிக்கை')}
              </div>
              <div style={{ fontSize: '11px', color: '#374151', marginTop: '3px' }}>
                {tr('Period', 'காலம்')}: {result.searchRange?.year ? `${result.searchRange.year} (01-01-${result.searchRange.year} – 31-12-${result.searchRange.year})` : `${result.searchRange?.fromDate} – ${result.searchRange?.toDate}`}
                {' | '}{tr('Location', 'இடம்')}: {result.location?.city}{result.location?.state ? `, ${result.location.state}` : ''} ({Number(result.location?.lat).toFixed(2)}, {Number(result.location?.lon).toFixed(2)}, {result.location?.timezone})
                {' | '}{methodBadgeText}
              </div>
              <div style={{ fontSize: '11px', color: '#111827', marginTop: '3px', fontWeight: 700 }}>
                {tr('Checked', 'சோதிக்கப்பட்டவை')}: {result.summary?.totalDatesChecked} | {tr('Suitable', 'உகந்த நாட்கள்')}: {filteredSuitable.length} | {tr('Conditional', 'நிபந்தனை நாட்கள்')}: {filteredConditional.length}
              </div>
            </div>

            <div style={{ fontSize: '13px', fontWeight: 800, color: '#065f46', marginBottom: '6px' }}>
              {tr('Confirmed Suitable Muhurtham Dates', 'உகந்த திருமண முகூர்த்த நாட்கள்')} ({filteredSuitable.length})
            </div>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '10px', marginBottom: '14px' }}>
              <thead>
                <tr style={{ background: '#ecfdf5' }}>
                  <th style={{ border: '1px solid #d1d5db', padding: '5px', textAlign: 'left' }}>{tr('Gregorian Date', 'ஆங்கிலத் தேதி')}</th>
                  <th style={{ border: '1px solid #d1d5db', padding: '5px', textAlign: 'left' }}>{tr('Tamil Date', 'தமிழ் தேதி')}</th>
                  <th style={{ border: '1px solid #d1d5db', padding: '5px', textAlign: 'left' }}>{tr('Weekday', 'கிழமை')}</th>
                  <th style={{ border: '1px solid #d1d5db', padding: '5px', textAlign: 'left' }}>{tr('Tithi & End', 'திதி & முடிவு')}</th>
                  <th style={{ border: '1px solid #d1d5db', padding: '5px', textAlign: 'left' }}>{tr('Nakshatra & Pada', 'நட்சத்திரம் & பாதம்')}</th>
                  <th style={{ border: '1px solid #d1d5db', padding: '5px', textAlign: 'left' }}>{tr('Yoga & End', 'யோகம் & முடிவு')}</th>
                  <th style={{ border: '1px solid #d1d5db', padding: '5px', textAlign: 'left' }}>{tr('Karana & End', 'கரணம் & முடிவு')}</th>
                  <th style={{ border: '1px solid #d1d5db', padding: '5px', textAlign: 'left' }}>{tr('Sunrise / Sunset', 'உதயம் / அஸ்தமனம்')}</th>
                </tr>
              </thead>
              <tbody>
                {filteredSuitable.map((r) => (
                  <tr key={r.isoDate}>
                    <td style={{ border: '1px solid #e5e7eb', padding: '4px', fontWeight: 700 }}>{r.gregorianDate}</td>
                    <td style={{ border: '1px solid #e5e7eb', padding: '4px' }}>{isTa ? r.tamilDateLabelTa : r.tamilDateLabelEn}</td>
                    <td style={{ border: '1px solid #e5e7eb', padding: '4px' }}>{isTa ? r.weekday?.ta : r.weekday?.en}</td>
                    <td style={{ border: '1px solid #e5e7eb', padding: '4px' }}>{isTa ? r.tithi?.nameTa : r.tithi?.nameEn} • {formatLocalizedTime(r.tithi?.endsAt, isTa)}</td>
                    <td style={{ border: '1px solid #e5e7eb', padding: '4px' }}>{isTa ? `${r.nakshatra?.nameTa} பா.${r.nakshatra?.pada}` : `${r.nakshatra?.nameEn} P${r.nakshatra?.pada}`} • {formatLocalizedTime(r.nakshatra?.endsAt, isTa)}</td>
                    <td style={{ border: '1px solid #e5e7eb', padding: '4px' }}>{isTa ? r.yoga?.nameTa : r.yoga?.nameEn} • {formatLocalizedTime(r.yoga?.endsAt, isTa)}</td>
                    <td style={{ border: '1px solid #e5e7eb', padding: '4px' }}>{isTa ? r.karana?.nameTa : r.karana?.nameEn} • {formatLocalizedTime(r.karana?.endsAt, isTa)}</td>
                    <td style={{ border: '1px solid #e5e7eb', padding: '4px' }}>{formatLocalizedTime(r.sunrise, isTa)} / {formatLocalizedTime(r.sunset, isTa)}</td>
                  </tr>
                ))}
              </tbody>
            </table>

            {filteredConditional.length > 0 && (
              <>
                <div style={{ fontSize: '13px', fontWeight: 800, color: '#92400e', marginBottom: '6px' }}>
                  {tr('Conditional Dates Requiring Astrologer Review', 'நிபந்தனைக்குட்பட்ட நாட்கள் — ஜோதிடர் பரிசீலனை தேவை')} ({filteredConditional.length})
                </div>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '10px', marginBottom: '12px' }}>
                  <thead>
                    <tr style={{ background: '#fffbeb' }}>
                      <th style={{ border: '1px solid #d1d5db', padding: '5px', textAlign: 'left' }}>{tr('Gregorian Date', 'ஆங்கிலத் தேதி')}</th>
                      <th style={{ border: '1px solid #d1d5db', padding: '5px', textAlign: 'left' }}>{tr('Tamil Date', 'தமிழ் தேதி')}</th>
                      <th style={{ border: '1px solid #d1d5db', padding: '5px', textAlign: 'left' }}>{tr('Weekday', 'கிழமை')}</th>
                      <th style={{ border: '1px solid #d1d5db', padding: '5px', textAlign: 'left' }}>{tr('Tithi & Nakshatra', 'திதி & நட்சத்திரம்')}</th>
                      <th style={{ border: '1px solid #d1d5db', padding: '5px', textAlign: 'left' }}>{tr('Condition for Astrologer Review', 'ஜோதிடர் பரிசீலனைக் காரணம்')}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredConditional.map((r) => (
                      <tr key={r.isoDate}>
                        <td style={{ border: '1px solid #e5e7eb', padding: '4px', fontWeight: 700 }}>{r.gregorianDate}</td>
                        <td style={{ border: '1px solid #e5e7eb', padding: '4px' }}>{isTa ? r.tamilDateLabelTa : r.tamilDateLabelEn}</td>
                        <td style={{ border: '1px solid #e5e7eb', padding: '4px' }}>{isTa ? r.weekday?.ta : r.weekday?.en}</td>
                        <td style={{ border: '1px solid #e5e7eb', padding: '4px' }}>
                          {isTa ? r.tithi?.nameTa : r.tithi?.nameEn} ({formatLocalizedTime(r.tithi?.endsAt, isTa)}) | {isTa ? r.nakshatra?.nameTa : r.nakshatra?.nameEn} {isTa ? `பா.${r.nakshatra?.pada}` : `P${r.nakshatra?.pada}`} ({formatLocalizedTime(r.nakshatra?.endsAt, isTa)})
                        </td>
                        <td style={{ border: '1px solid #e5e7eb', padding: '4px' }}>
                          {(r.conditionalReasons || []).map((c) => (isTa ? c.ta : c.en)).join('; ')}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </>
            )}

            <div style={{ fontSize: '10px', padding: '8px', background: '#fffbeb', border: '1px solid #fde68a', borderRadius: '6px', color: '#78350f' }}>
              {tr(
                'Note: Identifies suitable Panchangam-based dates only. Exact Muhurtha Lagna and wedding ceremony timing are outside this module’s scope.',
                'குறிப்பு: இப்பிரிவு பஞ்சாங்க அடிப்படையிலான உகந்த திருமண நாட்களை மட்டுமே கண்டறிகிறது. துல்லியமான முகூர்த்த லக்னம் மற்றும் மணநேரம் தனியாகக் கணிக்கப்பட வேண்டும்.'
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
