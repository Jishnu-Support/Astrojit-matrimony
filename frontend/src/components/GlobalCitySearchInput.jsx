import React, { useState, useEffect, useRef, useMemo } from 'react';
import { Globe, MapPin, Loader2, X, CheckCircle2 } from 'lucide-react';
import { API } from '../api';
import { GEO_DATA, parseCoordinateToDec } from '../data/geoCoordinates';

const POPULAR_LOCAL_KEYS = [
  ['Chennai', 'Tamil Nadu', 'India'],
  ['Hosur', 'Tamil Nadu', 'India'],
  ['Coimbatore', 'Tamil Nadu', 'India'],
  ['Madurai', 'Tamil Nadu', 'India'],
  ['Salem', 'Tamil Nadu', 'India'],
  ['Bengaluru', 'Karnataka', 'India'],
  ['Hyderabad', 'Telangana', 'India'],
  ['Mumbai', 'Maharashtra', 'India'],
  ['New Delhi', 'Delhi', 'India'],
  ['Kochi', 'Kerala', 'India'],
  ['Singapore', 'Singapore', 'Singapore'],
  ['Dubai', 'Dubai', 'United Arab Emirates'],
  ['Kuala Lumpur', 'Federal Territory', 'Malaysia'],
  ['London', 'England', 'United Kingdom'],
  ['Toronto', 'Ontario', 'Canada'],
  ['Sydney', 'New South Wales', 'Australia'],
];

const LOCAL_ALIASES = {
  bangalore: 'bengaluru',
  madras: 'chennai',
  bombay: 'mumbai',
  calcutta: 'kolkata',
  trivandrum: 'thiruvananthapuram',
  cochin: 'kochi',
  trichy: 'tiruchirappalli',
  pondicherry: 'puducherry',
  mysore: 'mysuru',
  usa: 'united states',
  uk: 'united kingdom',
  uae: 'united arab emirates',
};

let flatLocalIndex = null;
let popularLocalCache = null;

function parseTzToHours(tzVal, fallback = 5.5) {
  if (typeof tzVal === 'number' && Number.isFinite(tzVal)) return tzVal;
  if (!tzVal) return fallback;
  const str = String(tzVal).replace(/^UTC/i, '').replace(/^GMT/i, '').trim();
  const match = str.match(/^([+-]?)(\d{1,2})(?::?(\d{2}))?$/);
  if (!match) {
    const n = parseFloat(str);
    return Number.isFinite(n) ? n : fallback;
  }
  const sign = match[1] === '-' ? -1 : 1;
  const hrs = parseInt(match[2], 10) || 0;
  const mins = parseInt(match[3] || '0', 10) || 0;
  return sign * (hrs + mins / 60);
}

export function formatUtcLabel(offsetHours) {
  const num = Number(offsetHours);
  if (!Number.isFinite(num)) return 'UTC+05:30';
  const sign = num >= 0 ? '+' : '-';
  const abs = Math.abs(num);
  const hrs = Math.floor(abs);
  const mins = Math.round((abs - hrs) * 60);
  return `UTC${sign}${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}`;
}

export function formatCoordPair(lat, lon) {
  const la = Number(lat);
  const lo = Number(lon);
  if (!Number.isFinite(la) || !Number.isFinite(lo)) return '';
  const latDir = la >= 0 ? 'N' : 'S';
  const lonDir = lo >= 0 ? 'E' : 'W';
  return `${Math.abs(la).toFixed(2)}°${latDir}, ${Math.abs(lo).toFixed(2)}°${lonDir}`;
}

function normalizeQuery(str) {
  return String(str || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

function getLocalCityIndex() {
  if (flatLocalIndex) return flatLocalIndex;
  const items = [];
  for (const [country, statesObj] of Object.entries(GEO_DATA || {})) {
    const cLower = normalizeQuery(country);
    const pr = country === 'India' ? 1 : 2;
    for (const [state, cities] of Object.entries(statesObj || {})) {
      const sLower = normalizeQuery(state);
      for (const c of cities || []) {
        const lat = parseCoordinateToDec(c.latDec !== undefined ? c.latDec : c.lat, NaN);
        const lon = parseCoordinateToDec(c.lonDec !== undefined ? c.lonDec : c.lon, NaN);
        if (!Number.isFinite(lat) || !Number.isFinite(lon)) continue;
        const utcOffset = parseTzToHours(c.utcOffset !== undefined ? c.utcOffset : c.tz, country === 'India' ? 5.5 : Math.round(lon / 15));
        const name = c.name || '';
        items.push({
          name,
          state,
          country,
          lat: Number(lat.toFixed(5)),
          lon: Number(lon.toFixed(5)),
          utcOffset,
          tzLabel: formatUtcLabel(utcOffset),
          displayName: [name, state, country].filter(Boolean).join(', '),
          _nl: normalizeQuery(name),
          _sl: sLower,
          _cl: cLower,
          _pr: pr,
        });
      }
    }
  }
  flatLocalIndex = items;

  const pop = [];
  for (const [cName, sName, coName] of POPULAR_LOCAL_KEYS) {
    const nl = normalizeQuery(cName);
    const hit = items.find((x) => x._nl === nl && x.country === coName && x.state === sName)
      || items.find((x) => x._nl === nl && x.country === coName);
    if (hit) pop.push(hit);
  }
  popularLocalCache = pop;
  return flatLocalIndex;
}

function searchLocalCities(rawQuery, limit = 15) {
  const index = getLocalCityIndex();
  const cleaned = normalizeQuery(rawQuery).replace(/[,]+/g, ' ').replace(/\s+/g, ' ').trim();
  if (!cleaned) return (popularLocalCache || []).slice(0, limit);

  const rawTokens = cleaned.split(' ').filter(Boolean);
  const fullAliased = LOCAL_ALIASES[cleaned] || cleaned;
  const tokens = rawTokens.map((t) => LOCAL_ALIASES[t] || t);
  const primary = tokens.length === 1 ? fullAliased : tokens[0];
  const rest = tokens.length > 1 ? tokens.slice(1) : [];

  const exact = [];
  const prefix = [];
  const contains = [];

  for (let i = 0; i < index.length; i++) {
    const item = index[i];
    if (rest.length === 0) {
      if (item._nl === fullAliased || item._nl === cleaned) {
        exact.push(item);
      } else if (item._nl.startsWith(fullAliased) || item._nl.startsWith(cleaned)) {
        if (prefix.length < 80) prefix.push(item);
      } else if (fullAliased.length >= 3 && (item._nl.includes(fullAliased) || item._nl.includes(cleaned))) {
        if (contains.length < 60) contains.push(item);
      }
    } else {
      if (item._nl === cleaned || item._nl === fullAliased) {
        exact.push(item);
      } else if (item._nl.startsWith(cleaned) || item._nl.startsWith(fullAliased)) {
        if (prefix.length < 60) prefix.push(item);
      } else if (item._nl.startsWith(primary) || item._nl.includes(primary)) {
        const hay = `${item._nl} ${item._sl} ${item._cl}`;
        if (rest.every((tok) => hay.includes(tok)) && contains.length < 60) {
          contains.push(item);
        }
      }
    }
  }

  const cmp = (a, b) => (a._pr - b._pr) || (a.name.length - b.name.length) || a.name.localeCompare(b.name);
  exact.sort(cmp);
  prefix.sort(cmp);
  contains.sort(cmp);

  return [...exact, ...prefix, ...contains].slice(0, limit);
}

/**
 * Unified Global Birth City / Place Autocomplete (Tier 1 + Tier 2)
 * - Instant 0ms local lookup across 53,000+ cities in India & 12 major countries
 * - Seamless debounced backend lookup across all 250 countries / 148,000+ cities worldwide
 * - Automatically captures exact Latitude, Longitude, State, Country, and standard UTC offset
 */
export default function GlobalCitySearchInput({
  value = '',
  lat,
  lon,
  utcOffset,
  state = '',
  country = '',
  coordLocked = false,
  onChangeText,
  onSelectCity,
  placeholder = 'Search any city worldwide (e.g., Hosur, Dubai, London, New York)...',
  required = false,
  accent = 'rose', // 'rose' | 'indigo' | 'amber'
  showCoordBadge = true,
  inputClassName = '',
  lang = 'en',
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [remoteResults, setRemoteResults] = useState([]);
  const [loadingRemote, setLoadingRemote] = useState(false);
  const [highlightIdx, setHighlightIdx] = useState(-1);
  const [selectedMeta, setSelectedMeta] = useState(null);
  const boxRef = useRef(null);
  const abortRef = useRef(null);

  // Sync external prefilled coordinates/place (e.g., saved client loaded or reset)
  useEffect(() => {
    if (!value) {
      setSelectedMeta(null);
    }
  }, [value]);

  // Close dropdown on click outside
  useEffect(() => {
    function handleOutside(e) {
      if (boxRef.current && !boxRef.current.contains(e.target)) {
        setIsOpen(false);
      }
    }
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  // Tier 1: Instant local suggestions
  const localResults = useMemo(() => searchLocalCities(value, 15), [value]);

  // Tier 2: Debounced worldwide backend search (148,000+ cities across 250 countries)
  useEffect(() => {
    if (!isOpen) return;
    const q = String(value || '').trim();

    if (abortRef.current) {
      abortRef.current.abort();
    }

    const controller = new AbortController();
    abortRef.current = controller;

    const delay = q.length === 0 ? 50 : 180;
    const timer = setTimeout(async () => {
      setLoadingRemote(true);
      try {
        const res = await API.searchGlobalCities(q, 25, controller.signal);
        if (!controller.signal.aborted && Array.isArray(res?.cities)) {
          setRemoteResults(res.cities);
        }
      } catch (err) {
        if (err?.name !== 'AbortError') {
          // Gracefully degrade to Tier-1 local index if backend is momentarily unreachable
          setRemoteResults([]);
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoadingRemote(false);
        }
      }
    }, delay);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [value, isOpen]);

  // Merge Tier-2 worldwide results (preferred for exact UTC offset & 250-country coverage) + Tier-1 instant local hits
  const mergedResults = useMemo(() => {
    const out = [];
    const seen = new Set();
    const addItem = (item) => {
      if (!item?.name) return;
      const key = `${normalizeQuery(item.name)}|${normalizeQuery(item.state || '')}|${normalizeQuery(item.country || '')}`;
      if (seen.has(key)) return;
      seen.add(key);
      out.push(item);
    };

    // Backend results first when available (includes all 250 countries & accurate US/CA/AU state UTC offsets)
    for (const r of remoteResults) addItem(r);
    for (const l of localResults) addItem(l);

    return out.slice(0, 30);
  }, [remoteResults, localResults]);

  useEffect(() => {
    setHighlightIdx(mergedResults.length > 0 ? 0 : -1);
  }, [mergedResults.length, value]);

  const handlePick = (cityObj) => {
    if (!cityObj) return;
    const resolvedLat = Number(cityObj.lat);
    const resolvedLon = Number(cityObj.lon);
    const resolvedTz = Number.isFinite(Number(cityObj.utcOffset)) ? Number(cityObj.utcOffset) : 5.5;
    const picked = {
      name: cityObj.name,
      state: cityObj.state || '',
      country: cityObj.country || '',
      countryCode: cityObj.countryCode || '',
      lat: Number.isFinite(resolvedLat) ? resolvedLat : 13.0827,
      lon: Number.isFinite(resolvedLon) ? resolvedLon : 80.2707,
      utcOffset: resolvedTz,
      tzLabel: cityObj.tzLabel || formatUtcLabel(resolvedTz),
      displayName: cityObj.displayName || [cityObj.name, cityObj.state, cityObj.country].filter(Boolean).join(', '),
    };
    setSelectedMeta(picked);
    setIsOpen(false);
    if (onSelectCity) onSelectCity(picked);
  };

  const handleKeyDown = (e) => {
    if (!isOpen && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) {
      setIsOpen(true);
      return;
    }
    if (!isOpen) return;
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setHighlightIdx((prev) => (mergedResults.length ? (prev + 1) % mergedResults.length : -1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setHighlightIdx((prev) => (mergedResults.length ? (prev - 1 + mergedResults.length) % mergedResults.length : -1));
    } else if (e.key === 'Enter' && highlightIdx >= 0 && mergedResults[highlightIdx]) {
      e.preventDefault();
      handlePick(mergedResults[highlightIdx]);
    } else if (e.key === 'Escape') {
      setIsOpen(false);
    }
  };

  const handleBlur = () => {
    // Allow click mousedown on dropdown items to fire first, then auto-match exact city if typed manually
    setTimeout(() => {
      if (!boxRef.current || boxRef.current.contains(document.activeElement)) return;
      const q = normalizeQuery(value);
      if (q && (!selectedMeta || normalizeQuery(selectedMeta.name) !== q)) {
        const exact = mergedResults.find((c) => normalizeQuery(c.name) === q);
        if (exact) {
          handlePick(exact);
        }
      }
      setIsOpen(false);
    }, 150);
  };

  const accentStyles = accent === 'indigo'
    ? {
        border: 'border-indigo-200 dark:border-indigo-800/50 focus:border-indigo-500',
        dropdownBorder: 'border-indigo-200 dark:border-indigo-800/60',
        rowHover: 'hover:bg-indigo-50/90 dark:hover:bg-indigo-950/35',
        rowActive: 'bg-indigo-50/95 dark:bg-indigo-950/50',
        pillBg: 'bg-indigo-50 text-indigo-700 border-indigo-200/80',
        iconColor: 'text-indigo-500',
      }
    : accent === 'amber'
    ? {
        border: 'border-amber-200 dark:border-amber-800/50 focus:border-amber-500',
        dropdownBorder: 'border-amber-200 dark:border-amber-800/60',
        rowHover: 'hover:bg-amber-50/90 dark:hover:bg-amber-950/35',
        rowActive: 'bg-amber-50/95 dark:bg-amber-950/50',
        pillBg: 'bg-amber-50 text-amber-800 border-amber-200/80',
        iconColor: 'text-amber-600',
      }
    : {
        border: 'border-rose-200 dark:border-rose-800/50 focus:border-rose-500',
        dropdownBorder: 'border-rose-200 dark:border-rose-800/60',
        rowHover: 'hover:bg-rose-50/90 dark:hover:bg-rose-950/35',
        rowActive: 'bg-rose-50/95 dark:bg-rose-950/50',
        pillBg: 'bg-rose-50 text-rose-700 border-rose-200/80',
        iconColor: 'text-rose-500',
      };

  const effectiveLat = Number.isFinite(Number(lat)) ? Number(lat) : selectedMeta?.lat;
  const effectiveLon = Number.isFinite(Number(lon)) ? Number(lon) : selectedMeta?.lon;
  const effectiveTz = Number.isFinite(Number(utcOffset)) ? Number(utcOffset) : (selectedMeta?.utcOffset ?? 5.5);
  const metaRegion = [state || selectedMeta?.state, country || selectedMeta?.country].filter(Boolean).join(', ');
  const isVerifiedCoord = Boolean(selectedMeta || coordLocked) && Boolean(String(value || '').trim()) && Number.isFinite(effectiveLat) && Number.isFinite(effectiveLon);

  const resolvedInputClass = (() => {
    const baseDefault = `w-full pl-3 pr-8 py-2 bg-white dark:bg-[#1E1815] text-slate-900 dark:text-stone-100 border ${accentStyles.border} rounded-xl text-sm font-medium outline-none transition-colors placeholder:text-slate-400`;
    if (!inputClassName || !String(inputClassName).trim()) return baseDefault;
    const custom = String(inputClassName).trim();
    const safeguards = [];
    if (!/\bw-/.test(custom)) safeguards.push('w-full');
    if (!/(^|\s)border(\s|$)/.test(custom)) safeguards.push('border');
    if (!/\brounded/.test(custom)) safeguards.push('rounded-xl');
    if (!/\b(px-|pl-|p-)/.test(custom)) safeguards.push('pl-3');
    if (!/\b(pr-|px-|p-)/.test(custom)) safeguards.push('pr-8');
    if (!/\b(py-|pt-|pb-|p-)/.test(custom)) safeguards.push('py-2');
    if (!/\boutline-/.test(custom)) safeguards.push('outline-none');
    return `${safeguards.join(' ')} ${custom}`.trim();
  })();

  return (
    <div className="relative" ref={boxRef}>
      <div className="relative">
        <input
          type="text"
          value={value}
          onFocus={() => setIsOpen(true)}
          onBlur={handleBlur}
          onKeyDown={handleKeyDown}
          onChange={(e) => {
            const nextVal = e.target.value;
            setSelectedMeta(null);
            setIsOpen(true);
            if (onChangeText) onChangeText(nextVal);
          }}
          placeholder={placeholder}
          required={required}
          autoComplete="off"
          className={resolvedInputClass}
        />

        <div className="absolute right-2.5 top-1/2 -translate-y-1/2 flex items-center gap-1">
          {loadingRemote && isOpen ? (
            <Loader2 className={`w-3.5 h-3.5 animate-spin ${accentStyles.iconColor}`} />
          ) : value ? (
            <button
              type="button"
              tabIndex={-1}
              onMouseDown={(e) => {
                e.preventDefault();
                setSelectedMeta(null);
                if (onChangeText) onChangeText('');
                setIsOpen(true);
              }}
              className="p-0.5 text-slate-400 hover:text-slate-600 dark:hover:text-stone-200 rounded-full cursor-pointer"
              title={lang === 'ta' ? 'அழி' : 'Clear city'}
            >
              <X className="w-3.5 h-3.5" />
            </button>
          ) : (
            <Globe className={`w-3.5 h-3.5 opacity-60 ${accentStyles.iconColor}`} />
          )}
        </div>
      </div>

      {/* Subtle verified coordinate & timezone readout */}
      {showCoordBadge && isVerifiedCoord && (
        <div className="mt-1 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[10px] font-medium text-emerald-700 dark:text-emerald-400 leading-tight px-0.5">
          <CheckCircle2 className="w-3 h-3 shrink-0 text-emerald-600 dark:text-emerald-400" />
          <span className="font-mono">{formatCoordPair(effectiveLat, effectiveLon)}</span>
          <span className="text-slate-400">•</span>
          <span className="font-mono">{formatUtcLabel(effectiveTz)}</span>
          {metaRegion && (
            <>
              <span className="text-slate-400">•</span>
              <span className="text-slate-500 dark:text-stone-400 truncate max-w-[200px]" title={metaRegion}>
                {metaRegion}
              </span>
            </>
          )}
        </div>
      )}

      {/* Worldwide autocomplete dropdown */}
      {isOpen && (
        <div
          className={`absolute left-0 right-0 top-[calc(100%+4px)] bg-white dark:bg-[#1E1815] border ${accentStyles.dropdownBorder} rounded-xl shadow-xl z-50 overflow-hidden`}
        >
          <div className="px-3 py-1.5 bg-slate-50/90 dark:bg-stone-900/90 border-b border-slate-100 dark:border-stone-800 flex items-center justify-between text-[10px] font-semibold text-slate-500 dark:text-stone-400">
            <span className="flex items-center gap-1">
              <Globe className={`w-3 h-3 ${accentStyles.iconColor}`} />
              {String(value || '').trim()
                ? (lang === 'ta' ? 'உலகளாவிய நகரங்கள் (250 நாடுகள்)' : 'Worldwide Cities (250 Countries)')
                : (lang === 'ta' ? 'பிரபல நகரங்கள் — எந்த உலக நகரத்தையும் தட்டச்சு செய்க' : 'Popular Cities — type any city worldwide')}
            </span>
            {loadingRemote && (
              <span className="text-[10px] text-slate-400">{lang === 'ta' ? 'தேடுகிறது...' : 'Searching...'}</span>
            )}
          </div>

          <div className="max-h-60 overflow-y-auto">
            {mergedResults.length > 0 ? (
              mergedResults.map((c, idx) => {
                const isActive = idx === highlightIdx;
                const subtitle = [c.state, c.country].filter(Boolean).join(', ');
                return (
                  <button
                    key={`${c.name}-${c.state || ''}-${c.country || ''}-${idx}`}
                    type="button"
                    onMouseDown={(e) => {
                      e.preventDefault();
                      handlePick(c);
                    }}
                    onMouseEnter={() => setHighlightIdx(idx)}
                    className={`w-full text-left px-3 py-2 text-xs transition-colors flex items-center justify-between gap-2 border-b border-slate-50 dark:border-stone-800/70 last:border-0 cursor-pointer ${
                      isActive ? accentStyles.rowActive : accentStyles.rowHover
                    }`}
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        <MapPin className={`w-3 h-3 shrink-0 ${accentStyles.iconColor}`} />
                        <span className="font-bold text-slate-800 dark:text-stone-100 truncate">{c.name}</span>
                        {c.countryCode && (
                          <span className="text-[9px] font-bold uppercase px-1 py-0.5 rounded bg-slate-100 dark:bg-stone-800 text-slate-500 dark:text-stone-400 shrink-0">
                            {c.countryCode}
                          </span>
                        )}
                      </div>
                      {subtitle && (
                        <div className="text-[10px] text-slate-500 dark:text-stone-400 truncate pl-4 mt-0.5">
                          {subtitle}
                        </div>
                      )}
                    </div>
                    <div className="text-right shrink-0">
                      <div className="text-[10px] font-mono text-slate-600 dark:text-stone-300">
                        {formatCoordPair(c.lat, c.lon)}
                      </div>
                      <div className="text-[9px] font-mono text-slate-400">
                        {c.tzLabel || formatUtcLabel(c.utcOffset)}
                      </div>
                    </div>
                  </button>
                );
              })
            ) : (
              <div className="px-3 py-4 text-center text-xs text-slate-500 dark:text-stone-400">
                {loadingRemote
                  ? (lang === 'ta' ? 'உலகளாவிய நகரங்களைத் தேடுகிறது...' : 'Searching worldwide cities...')
                  : (lang === 'ta'
                      ? `"${value}" நகரம் கிடைக்கவில்லை. நகரம் அல்லது நாட்டின் பெயரை முயற்சிக்கவும்.`
                      : `No matching city found for "${value}". Try another spelling or include country (e.g. "Dubai UAE").`)}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
