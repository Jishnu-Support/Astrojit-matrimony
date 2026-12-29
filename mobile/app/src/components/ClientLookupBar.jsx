import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Search, User, CheckCircle2, Loader2, X } from 'lucide-react';
import { API } from '@shared/api';
import { useAuth } from '@shared/context/AuthContext';
import { useLang } from '@shared/i18n';
import { resolveCityCoords } from '../utils/resolveCityCoords';

function normalizeClient(c) {
  const cityStr = c.city || c.birthPlace || c.placeName || c.place || '';
  const hasExplicitCoords = Number.isFinite(Number(c.lat || c.latitude)) && Number(c.lat || c.latitude) !== 0;
  const resolved = hasExplicitCoords
    ? {
        lat: Number(c.lat || c.latitude),
        lon: Number(c.lon || c.longitude),
        utcOffset: Number(c.utcOffset ?? c.timezoneOffset ?? 5.5),
      }
    : resolveCityCoords(cityStr);
  return {
    id: c.id || c._id || c.clientCode || `${c.name}-${c.mobile || c.dob}`,
    clientCode: c.clientCode || c.clientId || '',
    name: c.name || 'Native',
    mobile: c.mobile || c.phone || '',
    gender: c.gender || 'Male',
    dob: c.dob || c.birthDate || '',
    dobTime: c.dobTime || c.birthTime || c.time || '',
    city: cityStr || 'Chennai',
    state: c.state || resolved.state || 'Tamil Nadu',
    country: c.country || resolved.country || 'India',
    lat: resolved.lat,
    lon: resolved.lon,
    utcOffset: resolved.utcOffset,
    fatherName: c.fatherName || '',
    motherName: c.motherName || '',
    nativePlace: c.nativePlace || '',
    isSelf: Boolean(c.isSelf),
  };
}

function matchesQuery(c, q) {
  const lq = q.toLowerCase();
  const compact = lq.replace(/[\s-]+/g, '');
  const fields = [
    c.name,
    c.mobile,
    c.clientCode,
    c.city,
    c.dob,
    c.fatherName,
    c.motherName,
  ]
    .filter(Boolean)
    .map((v) => String(v).toLowerCase());

  if (fields.some((f) => f.includes(lq) || f.replace(/[\s-]+/g, '').includes(compact))) {
    return true;
  }
  const parts = lq.split(/[\s,]+/).filter(Boolean);
  if (parts.length > 1) {
    const joined = fields.join(' ');
    return parts.every((p) => joined.includes(p));
  }
  return false;
}

/**
 * Functional Client Lookup Search Bar for Horoscope, Match Making, Medical/Career/Business/Education Guidance.
 * Searches live backend (/astrologer/search-client), referred clients, and saved birth profiles.
 */
export default function ClientLookupBar({ onSelectClient, label }) {
  const { user, role } = useAuth();
  const { tr } = useLang();

  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [cachedPool, setCachedPool] = useState([]);
  const [searching, setSearching] = useState(false);
  const [searched, setSearched] = useState(false);
  const [selectedName, setSelectedName] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const debounceRef = useRef(null);

  // Pre-load local pool (referred clients + saved profiles) for instant offline/live matching
  useEffect(() => {
    let mounted = true;
    const loadPool = async () => {
      const merged = [];
      try {
        if (role === 'astrologer') {
          const refRes = await API.getReferredClients();
          const refList = refRes?.clients || refRes?.referredClients || (Array.isArray(refRes) ? refRes : []);
          refList.forEach((c) => merged.push(normalizeClient(c)));
        }
      } catch {}
      try {
        const profRes = await API.getClientProfiles();
        const profList = profRes?.profiles || (Array.isArray(profRes) ? profRes : []);
        profList.forEach((p) => merged.push(normalizeClient(p)));
      } catch {}
      if (mounted) setCachedPool(merged);
    };
    if (user) loadPool();
    return () => {
      mounted = false;
    };
  }, [user, role]);

  const runSearch = useCallback(
    async (rawText) => {
      const q = (rawText ?? query).trim();
      if (!q) {
        setResults([]);
        setSearched(false);
        setErrorMsg('');
        return;
      }

      setSearching(true);
      setSearched(true);
      setErrorMsg('');

      const byKey = new Map();
      const addItem = (raw) => {
        const item = normalizeClient(raw);
        const key = (item.clientCode || item.mobile || item.id || item.name).toString().toLowerCase();
        if (!byKey.has(key)) byKey.set(key, item);
      };

      try {
        // 1. Live backend search for Astrologer & Company (supports global CLI-XXXXXX + own clients)
        if (role === 'astrologer' || role === 'company') {
          try {
            const res = await API.searchClients(q);
            const serverList = res?.clients || res?.results || (Array.isArray(res) ? res : []);
            serverList.forEach(addItem);
          } catch (err) {
            // Keep going with local pool fallback
            if (!cachedPool.length) {
              setErrorMsg(err?.message || '');
            }
          }
        }

        // 2. Match against pre-loaded Referred Clients + Saved Birth Profiles
        cachedPool.filter((c) => matchesQuery(c, q)).forEach(addItem);

        // 3. Also check logged-in user's own profile if it matches the search term
        if (user && matchesQuery(normalizeClient(user), q)) {
          addItem({ ...user, isSelf: true });
        }

        setResults(Array.from(byKey.values()).slice(0, 10));
      } finally {
        setSearching(false);
      }
    },
    [query, role, cachedPool, user]
  );

  // Live debounced search when typing 2+ characters
  const handleInputChange = (val) => {
    setQuery(val);
    setSelectedName('');
    clearTimeout(debounceRef.current);
    if (!val.trim()) {
      setResults([]);
      setSearched(false);
      setErrorMsg('');
      return;
    }
    if (val.trim().length >= 2) {
      debounceRef.current = setTimeout(() => {
        runSearch(val);
      }, 320);
    }
  };

  const handlePick = (c) => {
    onSelectClient(c);
    setSelectedName(`${c.name}${c.city ? ` • ${c.city}` : ''}`);
    setResults([]);
    setSearched(false);
    setQuery('');
  };

  return (
    <div className="app-card-warm p-3.5 space-y-2.5">
      <div className="flex items-center justify-between gap-2">
        <div className="text-[10.5px] font-black uppercase tracking-wider text-[#7A1A22] dark:text-amber-300 flex items-center gap-1.5">
          <Search className="w-3.5 h-3.5 text-[#D97706]" />
          {label || tr('Client Lookup (Client ID, Mobile or Name)', 'வாடிக்கையாளர் தேடல் (Client ID, மொபைல், பெயர்)')}
        </div>
        {cachedPool.length > 0 && (
          <span className="text-[9.5px] font-extrabold px-2 py-0.5 rounded-full bg-white/80 dark:bg-stone-800 text-[#7A1A22] dark:text-amber-300 border border-[#E5C178]/70">
            {cachedPool.length} {tr('Saved', 'சேமிப்பு')}
          </span>
        )}
      </div>

      <div className="flex gap-2">
        <div className="relative flex-1">
          <input
            type="text"
            value={query}
            onChange={(e) => handleInputChange(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                runSearch(query);
              }
            }}
            placeholder={tr('Enter Client ID, mobile number, or name', 'வாடிக்கையாளர் ID, மொபைல் அல்லது பெயர்')}
            className="w-full px-3 pr-8 py-2.5 rounded-xl bg-white dark:bg-[#1E1714] border border-[#E5C178] dark:border-stone-700 text-xs font-bold text-stone-900 dark:text-stone-100 focus:outline-none focus:border-[#7A1A22]"
          />
          {query && (
            <button
              type="button"
              onClick={() => handleInputChange('')}
              aria-label="Clear search"
              className="absolute right-2 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-700 p-0.5"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
        <button
          type="button"
          disabled={searching}
          onClick={() => runSearch(query)}
          className="px-3.5 py-2.5 rounded-xl bg-[#7A1A22] text-[#F6E2B3] text-xs font-extrabold flex items-center gap-1 tap-scale shrink-0"
        >
          {searching ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Search className="w-3.5 h-3.5" />}
          {tr('Search', 'தேடு')}
        </button>
      </div>

      {selectedName && (
        <div className="px-2.5 py-1.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-[11px] font-bold text-emerald-700 dark:text-emerald-300 flex items-center gap-1.5">
          <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
          <span className="truncate">{tr('Loaded:', 'ஏற்றப்பட்டது:')} {selectedName}</span>
        </div>
      )}

      {results.length > 0 && (
        <div className="space-y-1.5 pt-1 max-h-60 overflow-y-auto">
          {results.map((c, idx) => (
            <button
              key={c.id || idx}
              type="button"
              onClick={() => handlePick(c)}
              className="w-full bg-white dark:bg-[#1E1714] border border-[#EFE2C6] dark:border-stone-700 rounded-xl px-3 py-2 flex items-center justify-between gap-2 text-left tap-scale"
            >
              <div className="flex items-center gap-2 min-w-0">
                <span className="w-7 h-7 rounded-lg bg-[#7A1A22]/10 dark:bg-amber-900/30 text-[#7A1A22] dark:text-amber-300 flex items-center justify-center shrink-0">
                  <User className="w-3.5 h-3.5" />
                </span>
                <div className="min-w-0">
                  <div className="text-xs font-extrabold text-[#4A1419] dark:text-amber-100 truncate flex items-center gap-1.5">
                    <span className="truncate">{c.name}</span>
                    {c.clientCode && (
                      <span className="text-[9px] font-mono px-1.5 py-0.5 rounded bg-amber-100 dark:bg-amber-900/40 text-amber-900 dark:text-amber-200 shrink-0">
                        {c.clientCode}
                      </span>
                    )}
                    {c.isSelf && (
                      <span className="text-[9px] px-1.5 py-0.5 rounded bg-emerald-100 dark:bg-emerald-900/40 text-emerald-800 dark:text-emerald-200 shrink-0">
                        {tr('You', 'நீங்கள்')}
                      </span>
                    )}
                  </div>
                  <div className="text-[10px] text-stone-500 dark:text-stone-400 truncate">
                    {c.mobile ? `${c.mobile} • ` : ''}{c.dob || '—'} {c.dobTime ? `• ${c.dobTime}` : ''} • {c.city}
                  </div>
                </div>
              </div>
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            </button>
          ))}
        </div>
      )}

      {searched && !searching && results.length === 0 && (
        <div className="text-[11px] font-semibold text-stone-600 dark:text-stone-400 px-1">
          {errorMsg || tr('No matching client found. Try Client ID (CLI-...), 10-digit mobile, or full name.', 'பொருந்தும் வாடிக்கையாளர் இல்லை. Client ID, மொபைல் அல்லது பெயரை முயற்சிக்கவும்.')}
        </div>
      )}
    </div>
  );
}
