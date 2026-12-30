import React, { useState, useEffect, useRef, useMemo } from 'react';
import {
  Search,
  User,
  Calendar,
  Clock,
  Globe,
  Building,
  MapPin,
  Sparkles,
  Lock,
  Key,
  Share2,
  PlusCircle,
  CheckCircle,
  X,
  Phone,
  Users,
  Eye,
  EyeOff,
  UserPlus,
  Compass,
  AlertTriangle,
  Heart
} from 'lucide-react';
import { useLang } from '../i18n';
import { useAuth } from '../context/AuthContext';
import { useClientBirth, to24HourTime } from '../context/ClientBirthContext';
import { API } from '../api';
import ClientRegistrationReceiptModal from './ClientRegistrationReceiptModal';
import GlobalCitySearchInput from './GlobalCitySearchInput';
import { COUNTRIES, GEO_DATA, parseCoordinateToDec, lookupCoordinates, resolveExactCity, rememberGeoCity } from '../data/geoCoordinates';
import { clean10DigitMobile } from '../utils/phoneUtils';
import { formatDobDDMMYYYY, getTodayIsoLocal, isFutureDob } from '../utils/dateUtils';
import { calculateThirukanithaHoroscope, RASHIS, NAKSHATRAS } from '../utils/thirukanithaEngine';
import { calculateExactAge, isMaritalStatusEligible, normalizeMaritalStatus } from '../utils/maritalStatusRules';

const HOURS_12 = Array.from({ length: 12 }, (_, i) => String(i + 1).padStart(2, '0'));
const MINUTES_60 = Array.from({ length: 60 }, (_, i) => String(i).padStart(2, '0'));
const SECONDS_60 = Array.from({ length: 60 }, (_, i) => String(i).padStart(2, '0'));

export default function BirthDetailsIntakeCard({
  module = 'horoscope', // 'horoscope' | 'search' | 'matchmaking' | 'medical' | 'career' | 'business' | 'education' | 'marriage-guidance'
  onCalculate,
  hideClientLookup = false,
  onClientSaved
}) {
  const { lang } = useLang();
  const { user, subscription, getFeatureQuota } = useAuth();
  const isTa = lang === 'ta';

  const moduleQuotaInfo = (() => {
    const mapMod = {
      medical: { cat: 'module', key: 'medical' },
      career: { cat: 'module', key: 'career' },
      business: { cat: 'module', key: 'business' },
      finance: { cat: 'module', key: 'finance' },
      education: { cat: 'module', key: 'education' },
      'marriage-guidance': { cat: 'module', key: 'marriageGuidance' },
    };
    if (mapMod[module] && getFeatureQuota) {
      return getFeatureQuota(mapMod[module].cat, mapMod[module].key);
    }
    if (module === 'horoscope' || module === 'search') {
      const scrQ = getFeatureQuota ? getFeatureQuota('horoscope', 'screen') : null;
      const maxH = Number(subscription?.entitlements?.maxHoroscopesPerMonth || 0);
      const usedH = Number(subscription?.usageThisMonth?.horoscopes || 0);
      const isPerMonth = subscription?.quotaPeriod?.mode === 'per_month';
      const hasScr = Boolean(scrQ && !scrQ.unlimited && scrQ.limit > 0);
      if (hasScr && maxH > 0) {
        return scrQ.limit <= maxH
          ? scrQ
          : { limit: maxH, used: usedH, remaining: Math.max(0, maxH - usedH), unlimited: false, exhausted: usedH >= maxH, isPerMonth };
      }
      if (hasScr) return scrQ;
      if (maxH > 0) return { limit: maxH, used: usedH, remaining: Math.max(0, maxH - usedH), unlimited: false, exhausted: usedH >= maxH, isPerMonth };
    }
    return { limit: 0, used: 0, remaining: null, unlimited: true, exhausted: false };
  })();

  const {
    clientData,
    updateField,
    updateFields,
    selectClient,
    clearClientData,
    refreshCalculations
  } = useClientBirth();

  const shouldHideLookup = Boolean(hideClientLookup || user?.role === 'client');
  const selectedExistingClient = clientData.selectedClient;
  const isExistingClientSelected = Boolean(selectedExistingClient?.id || selectedExistingClient?.clientCode);

  // Search state for previous clients
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [isSearching, setIsSearching] = useState(false);
  const [searchError, setSearchError] = useState('');
  const [showDropdown, setShowDropdown] = useState(false);
  const searchBoxRef = useRef(null);
  const searchAbortRef = useRef(null);
  const searchSeqRef = useRef(0);

  // City search autocomplete state + Worldwide 250-country cascading geo state
  const [cityInput, setCityInput] = useState(clientData.city || 'Hosur');
  const [showCityDropdown, setShowCityDropdown] = useState(false);
  const [worldCountries, setWorldCountries] = useState(COUNTRIES);
  const [remoteStates, setRemoteStates] = useState([]);
  const [loadingStates, setLoadingStates] = useState(false);
  const [remoteStateCities, setRemoteStateCities] = useState([]);
  const [worldSearchCities, setWorldSearchCities] = useState([]);
  const [loadingCities, setLoadingCities] = useState(false);
  const cityBoxRef = useRef(null);
  const cityBlurTimerRef = useRef(null);

  useEffect(() => {
    return () => {
      if (cityBlurTimerRef.current) {
        clearTimeout(cityBlurTimerRef.current);
        cityBlurTimerRef.current = null;
      }
    };
  }, []);

  // Hydrate full 250-country list from backend (cached globally across app)
  useEffect(() => {
    let active = true;
    API.getWorldCountries()
      .then((list) => {
        if (active && Array.isArray(list) && list.length > 0) {
          setWorldCountries(list);
        }
      })
      .catch(() => {});
    return () => { active = false; };
  }, []);

  // Sync internal city input when clientData.city changes externally
  useEffect(() => {
    if (clientData.city !== undefined && clientData.city !== cityInput) {
      setCityInput(clientData.city || '');
    }
  }, [clientData.city]);

  // UI feedback & modals
  const [actionFeedback, setActionFeedback] = useState(null);
  const [receiptModalData, setReceiptModalData] = useState(null);
  const [isRegistering, setIsRegistering] = useState(false);

  // Prefetch astrologer/company client list once per session so Previous Client Lookup filters in <1ms!
  useEffect(() => {
    if (shouldHideLookup) return;
    if (user?.role === 'astrologer' || user?.role === 'company') {
      API.prefetchClientsForLookup?.(user.role);
    }
  }, [shouldHideLookup, user?.role, user?.id]);

  // Cancel any in-flight search request cleanly on unmount
  useEffect(() => {
    return () => {
      if (searchTimeoutRef.current) clearTimeout(searchTimeoutRef.current);
      if (searchAbortRef.current) searchAbortRef.current.abort();
    };
  }, []);

  // Live 4-field global match list (DOB + Birth Time + Gender + Place of Birth — irrespective of astrologer)
  // Lists matching existing clients so the astrologer can click one to autofill.
  // Never shows when an existing client is already selected/loaded via search or click.
  const [matchingClients, setMatchingClients] = useState([]);
  const [duplicateMatch, setDuplicateMatch] = useState(null);

  useEffect(() => {
    if (selectedExistingClient?.id || selectedExistingClient?.clientCode) {
      setMatchingClients([]);
      setDuplicateMatch(null);
      return;
    }

    const dobVal = (clientData.dob || '').trim();
    const genderVal = (clientData.gender || '').trim().toLowerCase();
    const placeVal = (typeof clientData.city === 'object' ? clientData.city?.name : (clientData.city || cityInput || '')).trim();
    const time24Val = to24HourTime(
      clientData.timeState?.hour || '12',
      clientData.timeState?.minute || '00',
      clientData.timeState?.second || '00',
      clientData.timeState?.period || 'AM'
    );

    if (!dobVal || !genderVal || !placeVal || !time24Val) {
      setMatchingClients([]);
      setDuplicateMatch(null);
      return;
    }

    let cancelled = false;
    const dupController = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const res = await API.checkDuplicateClient({
          dob: dobVal,
          dobTime: time24Val,
          gender: genderVal,
          dobPlace: placeVal,
        }, dupController.signal);
        if (cancelled) return;
        const list = Array.isArray(res?.matches)
          ? res.matches
          : (res?.exists && res?.client ? [{ ...res.client, referredByName: res.referredByName || '' }] : []);
        setMatchingClients(list);
        if (!list.length) setDuplicateMatch(null);
      } catch {
        // ignore network hiccups or aborted calls during live typing
      }
    }, 450);

    return () => {
      cancelled = true;
      clearTimeout(timer);
      dupController.abort();
    };
  }, [
    selectedExistingClient?.id,
    selectedExistingClient?.clientCode,
    clientData.dob,
    clientData.gender,
    clientData.city,
    cityInput,
    clientData.timeState?.hour,
    clientData.timeState?.minute,
    clientData.timeState?.second,
    clientData.timeState?.period,
  ]);

  // Client account registration with password prompt
  const [showPasswordModal, setShowPasswordModal] = useState(false);
  const [clientPasswordInput, setClientPasswordInput] = useState('Client@123');
  const [showPasswordText, setShowPasswordText] = useState(false);
  const [sendWhatsAppOnCreate, setSendWhatsAppOnCreate] = useState(true);

  // Client multi-profile state
  const [clientProfiles, setClientProfiles] = useState([]);
  const [activeProfileId, setActiveProfileId] = useState('primary');
  const [isSavingProfile, setIsSavingProfile] = useState(false);

  // Close search and city dropdowns on click outside
  useEffect(() => {
    function handleClickOutside(e) {
      if (searchBoxRef.current && !searchBoxRef.current.contains(e.target)) {
        setShowDropdown(false);
      }
      if (cityBoxRef.current && !cityBoxRef.current.contains(e.target)) {
        setShowCityDropdown(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Fetch client profiles when in client portal view
  useEffect(() => {
    if (shouldHideLookup) {
      async function loadProfiles() {
        try {
          const res = await API.getClientProfiles();
          if (res && res.profiles) {
            setClientProfiles(res.profiles);
          }
        } catch (err) {
          // ignore
        }
      }
      loadProfiles();
    }
  }, [shouldHideLookup]);

  const currentCountry = typeof clientData.country === 'object' && clientData.country !== null
    ? clientData.country.name || 'India'
    : (clientData.country || 'India');

  const currentState = typeof clientData.state === 'object' && clientData.state !== null
    ? clientData.state.name || 'Tamil Nadu'
    : (clientData.state || 'Tamil Nadu');

  const formatTzForIntake = (tzStr, utcOffsetNum) => {
    if (tzStr && typeof tzStr === 'string') {
      const cleaned = tzStr.replace(/^UTC/i, '').trim();
      return `${cleaned.startsWith('+') ? cleaned.slice(1) : cleaned} UTC`;
    }
    if (Number.isFinite(Number(utcOffsetNum))) {
      const num = Number(utcOffsetNum);
      const sign = num < 0 ? '-' : '';
      const abs = Math.abs(num);
      const hrs = Math.floor(abs);
      const mins = Math.round((abs - hrs) * 60);
      return `${sign}${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')} UTC`;
    }
    return '05:30 UTC';
  };

  // Load full state list for any of the 250 countries in background (instant local seed + full backend merge)
  useEffect(() => {
    if (!currentCountry) {
      setRemoteStates([]);
      setLoadingStates(false);
      return;
    }
    const localStates = Object.keys(GEO_DATA[currentCountry] || {});
    let active = true;
    if (localStates.length === 0) setLoadingStates(true);
    API.getWorldStates(currentCountry)
      .then((states) => {
        if (active) setRemoteStates(Array.isArray(states) ? states : []);
      })
      .catch(() => {
        if (active) setRemoteStates([]);
      })
      .finally(() => {
        if (active) setLoadingStates(false);
      });
    return () => { active = false; };
  }, [currentCountry]);

  // Country, State, City cascading lists (instant local seed merged with full backend states)
  const availableStates = useMemo(() => {
    const local = Object.keys(GEO_DATA[currentCountry] || {});
    const merged = [];
    const seen = new Set();
    for (const s of [...local, ...remoteStates]) {
      const k = String(s || '').trim().toLowerCase();
      if (k && !seen.has(k)) {
        seen.add(k);
        merged.push(s);
      }
    }
    if (currentState && !seen.has(String(currentState).trim().toLowerCase())) {
      return [currentState, ...merged];
    }
    return merged;
  }, [currentCountry, remoteStates, currentState]);

  // Fetch full state city list from backend (instant local seed + live backend merge for all 148,000+ cities)
  useEffect(() => {
    if (!currentCountry) {
      setRemoteStateCities([]);
      return;
    }
    const localStateCities = GEO_DATA[currentCountry]?.[currentState] || [];
    const q = (cityInput || '').trim();
    const isFullLocalState = currentCountry === 'India' && currentState === 'Tamil Nadu';
    const needsRemote =
      localStateCities.length === 0 ||
      (!isFullLocalState && (showCityDropdown || q.length >= 2)) ||
      (showCityDropdown && q.length >= 2 && !localStateCities.some(c => (c.name || '').toLowerCase().includes(q.toLowerCase())));
    if (!needsRemote) {
      setRemoteStateCities([]);
      setLoadingCities(false);
      return;
    }
    const controller = new AbortController();
    const timer = setTimeout(() => {
      if (localStateCities.length === 0) setLoadingCities(true);
      API.getWorldCities(currentCountry, currentState, q, 80, controller.signal)
        .then((cities) => {
          if (!controller.signal.aborted) {
            setRemoteStateCities(Array.isArray(cities) ? cities : []);
          }
        })
        .catch(() => {})
        .finally(() => {
          if (!controller.signal.aborted) setLoadingCities(false);
        });
    }, q ? 140 : 20);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [currentCountry, currentState, cityInput, showCityDropdown]);

  // Worldwide city search directly wired into the City / Place box (all 250 countries, 148,000+ cities)
  useEffect(() => {
    const q = (cityInput || '').trim();
    if (!showCityDropdown || q.length < 2) {
      setWorldSearchCities([]);
      return;
    }
    const controller = new AbortController();
    const timer = setTimeout(() => {
      setLoadingCities(true);
      API.searchGlobalCities(q, 25, controller.signal)
        .then((res) => {
          if (!controller.signal.aborted && Array.isArray(res?.cities)) {
            setWorldSearchCities(res.cities);
          }
        })
        .catch(() => {})
        .finally(() => {
          if (!controller.signal.aborted) setLoadingCities(false);
        });
    }, 160);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [cityInput, showCityDropdown]);

  const availableCities = useMemo(() => {
    const local = GEO_DATA[currentCountry]?.[currentState] || [];
    if (remoteStateCities.length === 0) return local;
    const seen = new Set(local.map((c) => String(c.name || '').toLowerCase()));
    return [...local, ...remoteStateCities.filter((c) => !seen.has(String(c.name || '').toLowerCase()))];
  }, [currentCountry, currentState, remoteStateCities]);

  // 3-Tier City Suggestions inside City / Place:
  // 1) Current Country + State (instant seed + full backend) -> 2) Other States in Same Country -> 3) Worldwide Matches (250 Countries)
  const citySuggestions = useMemo(() => {
    const q = (cityInput || '').trim().toLowerCase();
    const stateCities = GEO_DATA[currentCountry]?.[currentState] || [];

    // Empty query: show merged cities in the currently selected Country & State
    if (!q) {
      const mergedEmpty = [];
      const seenEmpty = new Set();
      for (const c of [...stateCities, ...remoteStateCities]) {
        const k = String(c.name || '').toLowerCase();
        if (k && !seenEmpty.has(k)) {
          seenEmpty.add(k);
          mergedEmpty.push(c);
          if (mergedEmpty.length >= 60) break;
        }
      }
      return mergedEmpty;
    }

    const merged = [];
    const seen = new Set();
    const pushUnique = (item) => {
      const key = `${String(item.name || '').toLowerCase()}|${String(item.otherState || item.state || currentState || '').toLowerCase()}|${String(item.country || currentCountry || '').toLowerCase()}`;
      if (seen.has(key)) return;
      seen.add(key);
      merged.push(item);
    };

    // Tier 1: Matching cities in selected Country + State (local seed + backend full list)
    const combinedState = [...stateCities, ...remoteStateCities];
    if (combinedState.length > 0) {
      const startsInState = combinedState.filter(c => (c.name || '').toLowerCase().startsWith(q));
      const containsInState = combinedState.filter(c => !(c.name || '').toLowerCase().startsWith(q) && (c.name || '').toLowerCase().includes(q));
      [...startsInState, ...containsInState].slice(0, 30).forEach(pushUnique);
    }

    // Tier 2: Cross-state matches in selected Country (if user typed a city from another state)
    const allStates = GEO_DATA[currentCountry] || {};
    let crossCount = 0;
    for (const [stName, cities] of Object.entries(allStates)) {
      if (stName === currentState) continue;
      for (const c of cities) {
        const low = (c.name || '').toLowerCase();
        if (low.startsWith(q) || low.includes(q)) {
          pushUnique({ ...c, otherState: stName, country: currentCountry });
          crossCount++;
          if (crossCount >= 15) break;
        }
      }
      if (crossCount >= 15) break;
    }

    // Tier 3: Worldwide matches across ALL 250 countries (auto-fills Country, State, Lat/Lon & UTC)
    for (const wc of worldSearchCities) {
      const isDifferentCountry = wc.country && wc.country.toLowerCase() !== (currentCountry || '').toLowerCase();
      const isDifferentState = wc.state && wc.state.toLowerCase() !== (currentState || '').toLowerCase();
      pushUnique({
        ...wc,
        otherState: isDifferentState ? wc.state : undefined,
        isWorldwide: Boolean(isDifferentCountry),
      });
      if (merged.length >= 60) break;
    }

    return merged;
  }, [cityInput, currentCountry, currentState, remoteStateCities, worldSearchCities]);

  const hasValidCoords = Boolean(
    clientData.lat !== '' &&
    clientData.lat !== null &&
    clientData.lat !== undefined &&
    clientData.lon !== '' &&
    clientData.lon !== null &&
    clientData.lon !== undefined &&
    !Number.isNaN(Number(parseCoordinateToDec(clientData.lat, NaN))) &&
    !Number.isNaN(Number(parseCoordinateToDec(clientData.lon, NaN)))
  );

  // Search debounce timer ref
  const searchTimeoutRef = useRef(null);

  // Instant local matcher over prefetched session clients (mirrors backend /api/astrologer/search-client rules)
  const filterClientsLocally = (rawQ, list) => {
    if (!Array.isArray(list) || !rawQ) return [];
    const query = rawQ.toLowerCase();
    const compactQ = rawQ.replace(/[\s-]+/g, '').toLowerCase();
    const cleanQMob = clean10DigitMobile(rawQ);
    const parts = query.split(/[\s,+/]+/).filter(Boolean);

    return list.filter((c) => {
      const cc = String(c.clientCode || '').toLowerCase();
      const ccCompact = cc.replace(/[\s-]+/g, '');
      const m = String(c.mobile || '').toLowerCase();
      const cCleanMob = clean10DigitMobile(c.mobile || c.username || '');
      const n = String(c.name || '').toLowerCase();
      const dob = String(c.dob || '').toLowerCase();
      const pob = String(c.dobPlace || c.pob || c.birthPlace || c.place || c.city || c.nativePlace || '').toLowerCase();
      const fn = String(c.fatherName || '').toLowerCase();
      const mn = String(c.motherName || '').toLowerCase();
      const combined = `${cc} ${n} ${fn} ${mn} ${dob} ${pob} ${m}`;

      if (compactQ && ccCompact && (ccCompact === compactQ || ccCompact.includes(compactQ))) return true;
      if (cleanQMob && (cCleanMob.includes(cleanQMob) || m.includes(cleanQMob))) return true;
      if (cc.includes(query) || m.includes(query) || n.includes(query) || dob.includes(query) || pob.includes(query) || fn.includes(query) || mn.includes(query) || combined.includes(query)) {
        return true;
      }
      if (parts.length > 1) {
        return parts.every((part) => combined.includes(part));
      }
      return false;
    });
  };

  // Core search executor: instant local results + abortable, timeout-protected server sync
  const performClientSearch = async (queryText, { forceRemote = false } = {}) => {
    const q = (typeof queryText === 'string' ? queryText : searchQuery).trim();
    if (searchAbortRef.current) {
      searchAbortRef.current.abort();
      searchAbortRef.current = null;
    }

    if (!q) {
      setSearchResults([]);
      setSearchError('');
      setShowDropdown(false);
      setIsSearching(false);
      return;
    }

    const seq = ++searchSeqRef.current;
    const compactQ = q.replace(/[\s-]+/g, '').toLowerCase();
    const isGlobalClientIdQuery = /^cli\d{2,}$/i.test(compactQ);

    // 1. Check instant local session cache first (<1ms — zero "Searching..." spinner!)
    const cachedList = !forceRemote ? API.getCachedLookupClients?.(user?.role) : null;
    if (Array.isArray(cachedList)) {
      const localHits = filterClientsLocally(q, cachedList);
      setSearchResults(localHits);
      setSearchError('');
      setShowDropdown(true);
      // For normal queries (name/mobile/place) when cache is warm and not a cross-astrologer CLI-... ID,
      // results are already 100% authoritative — no waiting on network at all!
      if (!isGlobalClientIdQuery) {
        setIsSearching(false);
        return;
      }
      if (localHits.length > 0) {
        setIsSearching(false);
      }
    }

    setSearchError('');
    setShowDropdown(true);
    if (!Array.isArray(cachedList) || isGlobalClientIdQuery || forceRemote) {
      setIsSearching(true);
    }

    const controller = new AbortController();
    searchAbortRef.current = controller;

    try {
      const res = await API.searchClients(q, controller.signal);
      if (seq !== searchSeqRef.current || controller.signal.aborted) return;
      const list = Array.isArray(res) ? res : (res?.clients || []);
      setSearchResults(list);
      setSearchError('');
      setShowDropdown(true);
    } catch (err) {
      if (err?.name === 'AbortError' || seq !== searchSeqRef.current) return;
      console.warn('Real-time client search error:', err);
      setSearchError(
        err?.isTimeout
          ? (isTa ? 'தேடல் நேரம் முடிந்தது — மீண்டும் முயற்சிக்கவும்.' : 'Search timed out — tap Search to retry.')
          : (isTa ? 'தேடலில் பிழை ஏற்பட்டது — மீண்டும் முயற்சிக்கவும்.' : 'Could not reach server — tap Search to retry.')
      );
      if (!Array.isArray(cachedList)) {
        setSearchResults([]);
      }
    } finally {
      if (seq === searchSeqRef.current) {
        setIsSearching(false);
        if (searchAbortRef.current === controller) searchAbortRef.current = null;
      }
    }
  };

  // Immediate search trigger: instant local match + gentle 180ms debounced server fetch
  const handleSearchInputChange = (e) => {
    const val = e.target.value;
    setSearchQuery(val);
    setSearchError('');

    if (searchTimeoutRef.current) {
      clearTimeout(searchTimeoutRef.current);
    }

    const trimmed = val.trim();
    if (!trimmed) {
      if (searchAbortRef.current) {
        searchAbortRef.current.abort();
        searchAbortRef.current = null;
      }
      searchSeqRef.current += 1;
      setSearchResults([]);
      setShowDropdown(false);
      setIsSearching(false);
      return;
    }

    const compactQ = trimmed.replace(/[\s-]+/g, '').toLowerCase();
    const isGlobalClientIdQuery = /^cli\d{2,}$/i.test(compactQ);
    const cachedList = API.getCachedLookupClients?.(user?.role);

    if (Array.isArray(cachedList)) {
      const instantHits = filterClientsLocally(trimmed, cachedList);
      setSearchResults(instantHits);
      setShowDropdown(true);
      if (!isGlobalClientIdQuery) {
        setIsSearching(false);
        return;
      }
    }

    setShowDropdown(true);
    setIsSearching(true);

    searchTimeoutRef.current = setTimeout(() => {
      performClientSearch(trimmed);
    }, 180);
  };

  // Handle manual search (pressing Enter or clicking Search button — always refreshes from server cleanly)
  const handleClientSearch = async (e) => {
    if (e && e.preventDefault) e.preventDefault();
    if (searchTimeoutRef.current) {
      clearTimeout(searchTimeoutRef.current);
    }
    API.invalidateClientLookupCache?.();
    await performClientSearch(searchQuery, { forceRemote: true });
    if (user?.role === 'astrologer' || user?.role === 'company') {
      API.prefetchClientsForLookup?.(user.role);
    }
  };

  const handleSelectClient = async (c) => {
    if (searchTimeoutRef.current) {
      clearTimeout(searchTimeoutRef.current);
    }
    setShowDropdown(false);
    setIsSearching(false);

    // Enforce module-specific quota BEFORE loading client into Horoscope/Guidance state (including 'search' history tab)
    const trackedMod = ['medical', 'career', 'business', 'education', 'marriage-guidance', 'horoscope', 'search'].includes(module);
    if (user && trackedMod) {
      try {
        await API.consumeHoroscopeQuota({
          name: (c.name || '').trim(),
          dob: (c.dob || '').trim(),
          dobTime: (c.dobTime || '').trim(),
          dobPlace: (c.dobPlace || c.city || c.nativePlace || '').trim(),
          module: module || 'horoscope',
        });
        window.dispatchEvent(new Event('astrojit-subscription-updated'));
      } catch (err) {
        const msg = err?.message || (moduleQuotaInfo?.isPerMonth
          ? (isTa
              ? 'இந்தப் பகுதியின் மாதாந்திர வரம்பு முடிந்துவிட்டது. தொடர உங்கள் சந்தா திட்டத்தை மேம்படுத்தவும்.'
              : 'Monthly limit reached for this feature on your plan. Please upgrade to continue.')
          : (isTa
              ? 'இந்தப் பகுதியின் தொகுப்பு வரம்பு முடிந்துவிட்டது. தொடர உங்கள் சந்தா திட்டத்தை மேம்படுத்தவும்.'
              : 'Pack limit reached for this feature on your plan. Please upgrade to continue.'));
        window.dispatchEvent(new CustomEvent('astrojit:medical-calculated', { detail: { ready: false, module } }));
        window.dispatchEvent(new CustomEvent('astrojit:career-calculated', { detail: { ready: false, module } }));
        window.dispatchEvent(new CustomEvent('astrojit:guidance-calculated', { detail: { ready: false, module } }));
        setActionFeedback({ type: 'error', message: msg });
        alert(msg);
        setTimeout(() => setActionFeedback(null), 5000);
        return;
      }
    }

    setMatchingClients([]);
    setDuplicateMatch(null);
    selectClient(c);
    setSearchQuery(`${c.name} (${c.clientCode || c.mobile || formatDobDDMMYYYY(c.dob, '')})`);

    window.dispatchEvent(new CustomEvent('astrojit:medical-calculated', { detail: { ready: true, module } }));
    window.dispatchEvent(new CustomEvent('astrojit:career-calculated', { detail: { ready: true, module } }));
    window.dispatchEvent(new CustomEvent('astrojit:guidance-calculated', { detail: { ready: true, module } }));
    setActionFeedback({
      type: 'success',
      message: isTa
        ? `வாடிக்கையாளர் "${c.name}" விவரங்கள் அனைத்து மாடியூல்களிலும் தானாக புதுப்பிக்கப்பட்டது!`
        : `Client "${c.name}" details loaded and synchronized across Horoscope, Client Horoscope History & Matchmaking!`
    });
    setTimeout(() => setActionFeedback(null), 4000);
  };

  const handleClearForNewProfile = () => {
    if (searchTimeoutRef.current) {
      clearTimeout(searchTimeoutRef.current);
    }
    clearClientData();
    window.dispatchEvent(new CustomEvent('astrojit:medical-calculated', { detail: { ready: false, module } }));
    window.dispatchEvent(new CustomEvent('astrojit:career-calculated', { detail: { ready: false, module } }));
    window.dispatchEvent(new CustomEvent('astrojit:guidance-calculated', { detail: { ready: false, module } }));
    setSearchQuery('');
    setSearchResults([]);
    setShowDropdown(false);
    setIsSearching(false);
    setActiveProfileId('new');
    setActionFeedback({
      type: 'info',
      message: isTa
        ? 'படிவம் அழிக்கப்பட்டது! புதிய விவரங்களை உள்ளிட்டு "Calculate & View" அல்லது "Save Client" கொடுக்கவும்.'
        : 'Form cleared! Enter new details; they will sync across all three modules.'
    });
    setTimeout(() => setActionFeedback(null), 4000);
  };

  const handleCountryChange = async (cName) => {
    if (!cName) {
      updateFields({
        country: '',
        state: '',
        city: '',
        lat: '',
        lon: '',
        utcOffset: ''
      });
      setCityInput('');
      return;
    }
    const localStates = Object.keys(GEO_DATA[cName] || {});
    if (localStates.length > 0) {
      const countryMeta = COUNTRIES.find(c => c.name === cName);
      const firstState = (countryMeta?.defaultState && localStates.includes(countryMeta.defaultState))
        ? countryMeta.defaultState
        : localStates[0];
      const cities = GEO_DATA[cName]?.[firstState] || [];
      const firstCity = (countryMeta?.defaultCity && cities.find(c => c.name === countryMeta.defaultCity)) || cities[0];

      setCityInput(firstCity ? firstCity.name : '');
      updateFields({
        country: cName,
        state: firstState,
        city: firstCity ? firstCity.name : '',
        lat: firstCity ? firstCity.latDec : '',
        lon: firstCity ? firstCity.lonDec : '',
        utcOffset: firstCity ? formatTzForIntake(firstCity.tz, firstCity.utcOffset) : '05:30 UTC'
      });
      return;
    }

    // Worldwide 250-country path via backend API
    const meta = worldCountries.find(c => c.name === cName);
    setCityInput('');
    updateFields({
      country: cName,
      state: '',
      city: '',
      lat: meta?.lat ?? '',
      lon: meta?.lon ?? '',
      utcOffset: meta ? formatTzForIntake(meta.tz, meta.utcOffset) : '00:00 UTC'
    });
    try {
      const states = await API.getWorldStates(cName);
      const firstState = states[0] || '';
      const cities = await API.getWorldCities(cName, firstState, '', 40);
      const firstCity = cities[0] || null;
      setRemoteStates(states);
      setRemoteStateCities(cities);
      setCityInput(firstCity ? firstCity.name : '');
      updateFields({
        country: cName,
        state: firstState || firstCity?.state || '',
        city: firstCity ? firstCity.name : '',
        lat: firstCity ? firstCity.latDec : (meta?.lat ?? ''),
        lon: firstCity ? firstCity.lonDec : (meta?.lon ?? ''),
        utcOffset: firstCity
          ? formatTzForIntake(firstCity.tz, firstCity.utcOffset)
          : (meta ? formatTzForIntake(meta.tz, meta.utcOffset) : '00:00 UTC')
      });
    } catch {
      // keep country centroid fallback
    }
  };

  const handleStateChange = async (sName) => {
    if (!sName) {
      updateFields({
        state: '',
        city: '',
        lat: '',
        lon: '',
        utcOffset: ''
      });
      setCityInput('');
      return;
    }
    const localCities = GEO_DATA[currentCountry]?.[sName] || [];
    if (localCities.length > 0) {
      const firstCity = localCities[0];
      setCityInput(firstCity ? firstCity.name : '');
      updateFields({
        state: sName,
        city: firstCity ? firstCity.name : '',
        lat: firstCity ? firstCity.latDec : clientData.lat,
        lon: firstCity ? firstCity.lonDec : clientData.lon,
        utcOffset: firstCity ? formatTzForIntake(firstCity.tz, firstCity.utcOffset) : clientData.utcOffset
      });
      return;
    }

    setCityInput('');
    updateFields({ state: sName, city: '' });
    try {
      const cities = await API.getWorldCities(currentCountry, sName, '', 40);
      setRemoteStateCities(cities);
      const firstCity = cities[0] || null;
      setCityInput(firstCity ? firstCity.name : '');
      updateFields({
        state: sName,
        city: firstCity ? firstCity.name : '',
        lat: firstCity ? firstCity.latDec : clientData.lat,
        lon: firstCity ? firstCity.lonDec : clientData.lon,
        utcOffset: firstCity ? formatTzForIntake(firstCity.tz, firstCity.utcOffset) : clientData.utcOffset
      });
    } catch {
      // ignore
    }
  };

  const handleSelectCitySuggestion = (c) => {
    const cityName = c.name;
    const nextState = c.otherState || c.state || currentState;
    const nextCountry = c.country || currentCountry;

    const latVal = c.latDec !== undefined ? c.latDec : c.lat;
    const lonVal = c.lonDec !== undefined ? c.lonDec : c.lon;
    const tzVal = formatTzForIntake(c.tz || c.tzLabel, c.utcOffset);
    rememberGeoCity({ ...c, name: cityName, state: nextState, country: nextCountry, latDec: latVal, lonDec: lonVal });

    setCityInput(cityName);
    setShowCityDropdown(false);

    updateFields({
      country: nextCountry,
      state: nextState,
      city: cityName,
      lat: latVal,
      lon: lonVal,
      utcOffset: tzVal
    });
  };

  // Auto-lock exact city match when user types a city name and blurs / tabs out without clicking dropdown
  const tryAutoLockCity = () => {
    const q = (cityInput || '').trim();
    if (!q) return null;
    const low = q.toLowerCase();
    const exact =
      resolveExactCity(q, currentCountry, currentState) ||
      remoteStateCities.find((c) => (c.name || '').toLowerCase() === low) ||
      worldSearchCities.find((c) => (c.name || '').toLowerCase() === low);
    if (exact) {
      handleSelectCitySuggestion(exact);
      return exact;
    }
    return null;
  };

  const handleCityChange = (cityName) => {
    if (!cityName) {
      updateFields({ city: '', lat: '', lon: '', utcOffset: '' });
      setCityInput('');
      return;
    }
    const cObj = availableCities.find(c => c.name.toLowerCase() === cityName.toLowerCase()) || lookupCoordinates(currentCountry, currentState, cityName);
    let newLat = clientData.lat;
    let newLon = clientData.lon;
    let newTz = clientData.utcOffset;

    if (cObj) {
      newLat = cObj.latDec !== undefined ? cObj.latDec : cObj.lat;
      newLon = cObj.lonDec !== undefined ? cObj.lonDec : cObj.lon;
      if (cObj.tz) {
        const raw = cObj.tz.trim();
        newTz = `${raw.startsWith('+') ? raw.slice(1) : raw} UTC`;
      }
    }

    setCityInput(cityName);
    updateFields({
      city: cityName,
      lat: newLat,
      lon: newLon,
      utcOffset: newTz
    });
  };

  const handleCalculateClick = async (e) => {
    if (e) e.preventDefault();
    if (!clientData.name?.trim() || !clientData.dob?.trim() || !clientData.timeState?.hour) {
      setActionFeedback({
        type: 'error',
        message: isTa
          ? 'தயவுசெய்து பெயர், பிறந்த தேதி, பிறந்த நேரம் மற்றும் பிறந்த ஊரை கட்டாயம் உள்ளிடவும்.'
          : 'Please enter mandatory Name, Date of Birth, Time of Birth, and Place of Birth.'
      });
      setTimeout(() => setActionFeedback(null), 4000);
      return;
    }
    if (isFutureDob(clientData.dob)) {
      const msg = isTa
        ? 'பிறந்த தேதி எதிர்காலத் தேதியாக இருக்கக் கூடாது. இன்றைய அல்லது கடந்த தேதியை மட்டும் உள்ளிடவும்.'
        : 'Date of Birth cannot be a future date. Only present or past dates are allowed.';
      setActionFeedback({ type: 'error', message: msg });
      alert(msg);
      setTimeout(() => setActionFeedback(null), 4000);
      return;
    }

    // Mandatory City / Place + Pre-Generate Coordinate Guard
    const typedCity = (cityInput || clientData.city || '').trim();
    if (!typedCity) {
      const msg = isTa
        ? 'பிறந்த ஊர் (City / Place) கட்டாயம் தேவை. துல்லியமான லக்னம் மற்றும் ஜாதகக் கணிப்பிற்கு ஊரைத் தேர்ந்தெடுக்கவும்.'
        : 'Birth City / Place is mandatory. Please select or enter a city for accurate Lagna & Horoscope calculations.';
      setActionFeedback({ type: 'error', message: msg });
      setShowCityDropdown(true);
      setTimeout(() => setActionFeedback(null), 5000);
      return;
    }
    const exactMatch = resolveExactCity(typedCity, currentCountry, currentState);
    if (exactMatch) {
      handleSelectCitySuggestion(exactMatch);
    } else if (!hasValidCoords) {
      const msg = isTa
        ? `"${typedCity}" ஊருக்கான அட்சாம்சம்/தீர்க்காம்சம் தேர்ந்தெடுக்கப்படவில்லை. துல்லியமான லக்னத்திற்கு பட்டியலிலிருந்து ஊரைத் தேர்ந்தெடுக்கவும்.`
        : `Coordinates not locked for "${typedCity}". Please select a city from the dropdown (or enter Lat/Lon) for accurate Lagna.`;
      setActionFeedback({ type: 'error', message: msg });
      setShowCityDropdown(true);
      setTimeout(() => setActionFeedback(null), 5000);
      return;
    }

    // Enforce monthly horoscope quota & record generation in Activity Logs (for all roles)
    let quotaRes = null;
    if (user) {
      try {
        const dobTime24 = to24HourTime(
          clientData.hour12,
          clientData.minute,
          clientData.second,
          clientData.ampm
        );
        quotaRes = await API.consumeHoroscopeQuota({
          name: clientData.name.trim(),
          dob: clientData.dob.trim(),
          dobTime: dobTime24,
          dobPlace: (clientData.city || clientData.nativePlace || '').trim(),
          module: module || 'horoscope',
        });
        window.dispatchEvent(new Event('astrojit-subscription-updated'));
      } catch (err) {
        const msg = err?.message || (moduleQuotaInfo?.isPerMonth
          ? (isTa
              ? 'மாதாந்திர ஜாதக வரம்பு முடிந்துவிட்டது. தொடர உங்கள் சந்தா திட்டத்தை மேம்படுத்தவும்.'
              : 'Monthly Horoscope limit reached on your plan. Please upgrade to continue.')
          : (isTa
              ? 'தொகுப்பு ஜாதக வரம்பு முடிந்துவிட்டது. தொடர உங்கள் சந்தா திட்டத்தை மேம்படுத்தவும்.'
              : 'Pack Horoscope limit reached on your plan. Please upgrade to continue.'));
        setActionFeedback({ type: 'error', message: msg });
        alert(msg);
        setTimeout(() => setActionFeedback(null), 5000);
        return;
      }
    }

    refreshCalculations();
    window.dispatchEvent(new CustomEvent('astrojit:medical-calculated', { detail: { ready: true, module } }));
    window.dispatchEvent(new CustomEvent('astrojit:career-calculated', { detail: { ready: true, module } }));
    window.dispatchEvent(new CustomEvent('astrojit:guidance-calculated', { detail: { ready: true, module } }));
    if (onCalculate) onCalculate();
    const quotaSuffix = quotaRes && !quotaRes.unlimited && quotaRes.limit > 0
      ? ` (${quotaRes.used} / ${quotaRes.limit} ${isTa ? 'பயன்படுத்தப்பட்டது' : 'used'})`
      : '';
    setActionFeedback({
      type: 'success',
      message: (isTa
        ? 'திருக்கணித ஜாதகக் கணிப்பு வெற்றிகரமாக புதுப்பிக்கப்பட்டது!'
        : 'Horoscope calculations refreshed across all modules!') + quotaSuffix
    });
    setTimeout(() => setActionFeedback(null), 3500);
  };

  const handleCreateClientAccount = () => {
    if (!clientData.name?.trim()) {
      alert(isTa ? 'தயவுசெய்து முழு பெயரை உள்ளிடவும்.' : 'Please enter Full Name.');
      return;
    }
    if (isFutureDob(clientData.dob)) {
      alert(isTa ? 'பிறந்த தேதி எதிர்காலத் தேதியாக இருக்கக் கூடாது. இன்றைய அல்லது கடந்த தேதியை மட்டும் உள்ளிடவும்.' : 'Date of Birth cannot be a future date. Only present or past dates are allowed.');
      return;
    }
    const cleanMobile = clean10DigitMobile(clientData.mobile);
    if (!cleanMobile || cleanMobile.length !== 10) {
      alert(isTa ? 'தயவுசெய்து சரியான 10-இலக்க மொபைல் எண்ணை உள்ளிடவும்.' : 'Please enter a valid 10-digit mobile number.');
      return;
    }
    setShowPasswordModal(true);
  };

  const handleConfirmCreateAccount = async () => {
    const cleanMobile = clean10DigitMobile(clientData.mobile);
    if (!clientPasswordInput.trim() || clientPasswordInput.length < 6) {
      alert(isTa ? 'கடவுச்சொல் குறைந்தது 6 எழுத்துக்களாக இருக்க வேண்டும்.' : 'Password must be at least 6 characters.');
      return;
    }
    setIsRegistering(true);
    setShowPasswordModal(false);

    try {
      const time12Str = `${clientData.timeState?.hour || '12'}:${clientData.timeState?.minute || '00'}:${clientData.timeState?.second || '00'} ${clientData.timeState?.period || 'AM'}`;
      const time24Str = to24HourTime(clientData.timeState?.hour, clientData.timeState?.minute, clientData.timeState?.second, clientData.timeState?.period);
      const placeStr = (typeof clientData.city === 'object' ? clientData.city?.name : (clientData.city || clientData.nativePlace || clientData.place || clientData.placeName || 'Salem')).trim();
      const dobStr = (clientData.dob || '1995-01-01').trim();

      const payload = {
        name: clientData.name.trim(),
        mobile: cleanMobile,
        username: cleanMobile,
        password: clientPasswordInput.trim(),
        initialPassword: clientPasswordInput.trim(),
        dob: dobStr,
        dobTime: time24Str || time12Str,
        dobTime12: time12Str,
        dobPlace: placeStr,
        city: placeStr,
        gender: clientData.gender || 'male',
        maritalStatus: isMaritalStatusEligible(dobStr, clientData.gender || 'male')
          ? normalizeMaritalStatus(clientData.maritalStatus)
          : '',
        fatherName: clientData.father?.trim() || '',
        motherName: clientData.mother?.trim() || '',
        nativePlace: clientData.nativePlace?.trim() || placeStr,
        country: currentCountry || 'India',
        state: currentState || 'Tamil Nadu',
        lat: clientData.lat || '11.6643',
        lon: clientData.lon || '78.1460',
        utcOffset: clientData.utcOffset || '05:30 UTC',
        gotra: '',
        astrologicalSnapshot: (() => {
          try {
            const h = calculateThirukanithaHoroscope({
              name: clientData.name.trim(),
              dob: dobStr,
              dobTime: time24Str || time12Str,
              lat: parseFloat(clientData.lat) || 11.6643,
              lon: parseFloat(clientData.lon) || 78.1460,
              utcOffset: clientData.utcOffset || '05:30 UTC',
              placeName: placeStr,
              gender: clientData.gender || 'male',
            });
            const s = h?.summary || {};
            return {
              starBasis: 'moon',
              starBasisLabel: 'Moon Star (Chandra Nakshatra)',
              nakshatra: s.nakshatraEn || NAKSHATRAS[s.moonNak]?.en || '',
              pada: s.moonPada || 1,
              moonSign: s.moonSignEn || RASHIS[s.moonRasi]?.en || '',
              lagna: s.lagnaEn || RASHIS[s.lagnaRasi]?.en || '',
              dashaBalance: s.birthDashaBalance?.textEn || '',
            };
          } catch (e) {
            return {};
          }
        })(),
      };

      const registerFn = API.registerClientFromAstrologer || API.registerClientByAstrologer;
      const res = await registerFn(payload);

      // Notify parent components and global event listeners immediately
      if (typeof onClientSaved === 'function') {
        try {
          onClientSaved(res);
        } catch (callbackErr) {
          console.error('onClientSaved callback error:', callbackErr);
        }
      }
      window.dispatchEvent(new CustomEvent('astrojit:client-registered', { detail: res }));
      window.dispatchEvent(new CustomEvent('astrojit:refresh-referred-clients', { detail: res }));

      const receiptPayload = res.receipt || {
        client: res.client || payload,
        credentials: {
          username: cleanMobile,
          initialPassword: clientPasswordInput.trim(),
          portalUrl: `${window.location.origin}/login`
        },
        astrologer: user || {},
        loginUrl: `${window.location.origin}/login`
      };

      if (res.client) {
        selectClient(res.client);
      }

      setReceiptModalData(receiptPayload);

      // WhatsApp Message Formulation
      const cleanPhone = cleanMobile.replace(/[^0-9]/g, '');
      const phoneParam = cleanPhone.length === 10 ? `91${cleanPhone}` : cleanPhone;
      const loginUrl = `${window.location.origin}/login`;
      const waText = `🕉️ *ASTROJIT VEDIC ASTROLOGY - CLIENT REGISTRATION & LOGIN CREDENTIALS*

வணக்கம் / Greetings *${payload.name}*,
உங்கள் வேத ஜாதகக் கணக்கு வெற்றிகரமாக உருவாக்கப்பட்டுள்ளது!
Your Astrojit Client Portal account has been created successfully.

----------------------------------------
🔐 *YOUR LOGIN DETAILS*
*Portal URL:* ${loginUrl}
*Username (Mobile):* ${cleanMobile}
*Password:* ${clientPasswordInput.trim()}

----------------------------------------
👤 *NATIVE DETAILS*
*DOB:* ${formatDobDDMMYYYY(dobStr)} | ${time12Str}
*Place:* ${placeStr}
*Client Code:* ${receiptPayload.clientCode || 'CLI-' + cleanMobile.slice(-4)}

*Astrologer:* ${receiptPayload.astrologer?.name || user?.name || 'Astrojit Astrologer'}
*Contact:* ${receiptPayload.astrologer?.mobile || user?.mobile || ''}

_You can log in anytime to view your complete Vedic Horoscope, Predictions, Daily Panchangam, and Matchmaking services._
Shubham Bhavatu! 🙏`;

      const waUrl = `https://api.whatsapp.com/send?phone=${phoneParam}&text=${encodeURIComponent(waText)}`;

      // WhatsApp auto-open if enabled
      if (sendWhatsAppOnCreate) {
        window.open(waUrl, '_blank');
      }

      refreshCalculations();
      setActionFeedback({
        type: 'success',
        message: isTa
          ? `வாடிக்கையாளர் கணக்கு வெற்றிகரமாக உருவாக்கப்பட்டது! (${cleanMobile})`
          : `Client account created successfully for ${payload.name} (${cleanMobile})!`,
        whatsappUrl: waUrl
      });
      setTimeout(() => setActionFeedback(null), 8000);
    } catch (err) {
      if (err?.data?.alreadySaved && err?.data?.client) {
        selectClient(err.data.client);
        setDuplicateMatch({ client: err.data.client, referredByName: err.data.referredByName || '' });
        const msg = isTa
          ? 'இந்த நபர் ஏற்கனவே பதிவு செய்யப்பட்டுள்ளார். அவரது விவரங்கள் தானாக நிரப்பப்பட்டுள்ளன — நகல் பதிவு அனுமதிக்கப்படாது.'
          : 'This person is already registered. Their details have been auto-filled — duplicate entry is not allowed.';
        setActionFeedback({ type: 'info', message: msg });
        alert(msg);
      } else {
        alert(isTa ? `கணக்கு உருவாக்க முடியவில்லை: ${err.message}` : `Failed to create account: ${err.message}`);
      }
    } finally {
      setIsRegistering(false);
    }
  };

  const handleSaveClientProfile = async () => {
    if (!clientData.name?.trim()) {
      alert(isTa ? 'தயவுசெய்து முழு பெயரை உள்ளிடவும்.' : 'Please enter Full Name.');
      return;
    }
    if (isFutureDob(clientData.dob)) {
      alert(isTa ? 'பிறந்த தேதி எதிர்காலத் தேதியாக இருக்கக் கூடாது. இன்றைய அல்லது கடந்த தேதியை மட்டும் உள்ளிடவும்.' : 'Date of Birth cannot be a future date. Only present or past dates are allowed.');
      return;
    }
    setIsRegistering(true);

    try {
      const time12Str = `${clientData.timeState?.hour || '12'}:${clientData.timeState?.minute || '00'}:${clientData.timeState?.second || '00'} ${clientData.timeState?.period || 'AM'}`;
      const time24Str = to24HourTime(clientData.timeState?.hour, clientData.timeState?.minute, clientData.timeState?.second, clientData.timeState?.period);
      const placeStr = (typeof clientData.city === 'object' ? clientData.city?.name : (clientData.city || clientData.nativePlace || clientData.place || clientData.placeName || 'Salem')).trim();
      const dobStr = (clientData.dob || '1995-01-01').trim();

      const resolvedPlace = resolveExactCity(placeStr, currentCountry, currentState);
      const payload = {
        name: clientData.name.trim(),
        mobile: '',
        username: '',
        dob: dobStr,
        dobTime: time24Str || time12Str,
        dobTime12: time12Str,
        dobPlace: placeStr,
        city: placeStr,
        gender: clientData.gender || 'male',
        maritalStatus: isMaritalStatusEligible(dobStr, clientData.gender || 'male')
          ? normalizeMaritalStatus(clientData.maritalStatus)
          : '',
        fatherName: clientData.father?.trim() || '',
        motherName: clientData.mother?.trim() || '',
        nativePlace: clientData.nativePlace?.trim() || placeStr,
        country: resolvedPlace?.country || currentCountry || 'India',
        state: resolvedPlace?.state || currentState || 'Tamil Nadu',
        lat: clientData.lat || (resolvedPlace ? String(resolvedPlace.latDec) : '11.6643'),
        lon: clientData.lon || (resolvedPlace ? String(resolvedPlace.lonDec) : '78.1460'),
        utcOffset: clientData.utcOffset || (resolvedPlace?.tz ? `${resolvedPlace.tz.replace(/^\+/, '')} UTC` : '05:30 UTC'),
        gotra: '',
        astrologicalSnapshot: (() => {
          try {
            const h = calculateThirukanithaHoroscope({
              name: clientData.name.trim(),
              dob: dobStr,
              dobTime: time24Str || time12Str,
              lat: parseFloat(clientData.lat) || 11.6643,
              lon: parseFloat(clientData.lon) || 78.1460,
              utcOffset: clientData.utcOffset || '05:30 UTC',
              placeName: placeStr,
              gender: clientData.gender || 'male',
            });
            const s = h?.summary || {};
            return {
              starBasis: 'moon',
              starBasisLabel: 'Moon Star (Chandra Nakshatra)',
              nakshatra: s.nakshatraEn || NAKSHATRAS[s.moonNak]?.en || '',
              pada: s.moonPada || 1,
              moonSign: s.moonSignEn || RASHIS[s.moonRasi]?.en || '',
              lagna: s.lagnaEn || RASHIS[s.lagnaRasi]?.en || '',
              dashaBalance: s.birthDashaBalance?.textEn || '',
            };
          } catch (e) {
            return {};
          }
        })(),
      };

      const registerFn = API.registerClientFromAstrologer || API.registerClientByAstrologer;
      const res = await registerFn(payload);

      // Notify parent components and global event listeners immediately
      if (typeof onClientSaved === 'function') {
        try {
          onClientSaved(res);
        } catch (callbackErr) {
          console.error('onClientSaved callback error:', callbackErr);
        }
      }
      window.dispatchEvent(new CustomEvent('astrojit:client-registered', { detail: res }));
      window.dispatchEvent(new CustomEvent('astrojit:refresh-referred-clients', { detail: res }));

      const savedClient = res.client || payload;
      const clientCode = savedClient.clientCode || res.receipt?.clientCode || '';

      updateField('clientCode', clientCode);
      if (res.client) {
        selectClient(res.client);
      }

      refreshCalculations();
      setActionFeedback({
        type: 'success',
        message: isTa
          ? `வாடிக்கையாளர் சுயவிவரம் வெற்றிகரமாக சேமிக்கப்பட்டது! (Client ID: ${clientCode})`
          : `Client profile saved successfully with Client ID: ${clientCode}! (Mobile number can be added later in Referrals)`,
      });
      setTimeout(() => setActionFeedback(null), 6000);
    } catch (err) {
      if (err?.data?.alreadySaved && err?.data?.client) {
        selectClient(err.data.client);
        setDuplicateMatch({ client: err.data.client, referredByName: err.data.referredByName || '' });
        const msg = isTa
          ? 'இந்த நபர் ஏற்கனவே பதிவு செய்யப்பட்டுள்ளார். அவரது விவரங்கள் தானாக நிரப்பப்பட்டுள்ளன — நகல் பதிவு அனுமதிக்கப்படாது.'
          : 'This person is already registered. Their details have been auto-filled — duplicate entry is not allowed.';
        setActionFeedback({ type: 'info', message: msg });
        alert(msg);
      } else {
        alert(isTa ? `சுயவிவரம் சேமிக்க முடியவில்லை: ${err.message}` : `Failed to save profile: ${err.message}`);
      }
    } finally {
      setIsRegistering(false);
    }
  };

  const handleUpdateClientProfile = async () => {
    if (!clientData.name?.trim()) {
      alert(isTa ? 'தயவுசெய்து முழு பெயரை உள்ளிடவும்.' : 'Please enter Full Name.');
      return;
    }
    if (isFutureDob(clientData.dob)) {
      alert(isTa ? 'பிறந்த தேதி எதிர்காலத் தேதியாக இருக்கக் கூடாது. இன்றைய அல்லது கடந்த தேதியை மட்டும் உள்ளிடவும்.' : 'Date of Birth cannot be a future date. Only present or past dates are allowed.');
      return;
    }
    const targetId = selectedExistingClient?.id || selectedExistingClient?.clientCode;
    if (!targetId) {
      return handleSaveClientProfile();
    }
    setIsRegistering(true);

    try {
      const time12Str = `${clientData.timeState?.hour || '12'}:${clientData.timeState?.minute || '00'}:${clientData.timeState?.second || '00'} ${clientData.timeState?.period || 'AM'}`;
      const time24Str = to24HourTime(clientData.timeState?.hour, clientData.timeState?.minute, clientData.timeState?.second, clientData.timeState?.period);
      const placeStr = (typeof clientData.city === 'object' ? clientData.city?.name : (clientData.city || clientData.nativePlace || clientData.place || clientData.placeName || 'Salem')).trim();
      const dobStr = (clientData.dob || '1995-01-01').trim();
      const cleanMobile = clean10DigitMobile(clientData.mobile || '');

      const payload = {
        name: clientData.name.trim(),
        mobile: cleanMobile || '',
        dob: dobStr,
        dobTime: time24Str || time12Str,
        dobTime12: time12Str,
        dobPlace: placeStr,
        city: placeStr,
        gender: clientData.gender || 'male',
        maritalStatus: isMaritalStatusEligible(dobStr, clientData.gender || 'male')
          ? normalizeMaritalStatus(clientData.maritalStatus)
          : '',
        fatherName: clientData.father?.trim() || '',
        motherName: clientData.mother?.trim() || '',
        nativePlace: clientData.nativePlace?.trim() || placeStr,
        country: currentCountry || 'India',
        state: currentState || 'Tamil Nadu',
        lat: clientData.lat || '11.6643',
        lon: clientData.lon || '78.1460',
      };

      const res = await API.updateClientByAstrologer(targetId, payload);
      if (typeof onClientSaved === 'function') {
        try {
          onClientSaved(res);
        } catch (callbackErr) {
          console.error('onClientSaved callback error:', callbackErr);
        }
      }
      window.dispatchEvent(new CustomEvent('astrojit:refresh-referred-clients', { detail: res }));

      if (res.client) {
        selectClient(res.client);
      }

      refreshCalculations();
      setActionFeedback({
        type: 'success',
        message: isTa
          ? `வாடிக்கையாளர் "${payload.name}" சுயவிவரம் வெற்றிகரமாக புதுப்பிக்கப்பட்டது!`
          : `Client profile "${payload.name}" updated successfully!`,
      });
      setTimeout(() => setActionFeedback(null), 6000);
    } catch (err) {
      if (err?.data?.alreadySaved && err?.data?.client) {
        selectClient(err.data.client);
        setDuplicateMatch({ client: err.data.client, referredByName: err.data.referredByName || '' });
        const msg = isTa
          ? 'இந்த நபர் ஏற்கனவே பதிவு செய்யப்பட்டுள்ளார். அவரது விவரங்கள் தானாக நிரப்பப்பட்டுள்ளன — நகல் பதிவு அனுமதிக்கப்படாது.'
          : 'This person is already registered. Their details have been auto-filled — duplicate entry is not allowed.';
        setActionFeedback({ type: 'info', message: msg });
        alert(msg);
      } else {
        alert(isTa ? `சுயவிவரம் புதுப்பிக்க முடியவில்லை: ${err.message}` : `Failed to update profile: ${err.message}`);
      }
    } finally {
      setIsRegistering(false);
    }
  };

  const hasValidMobile = Boolean(clean10DigitMobile(clientData.mobile)?.length === 10);
  const exactAge = calculateExactAge(clientData.dob);
  const showMaritalStatusField = isMaritalStatusEligible(clientData.dob, clientData.gender || 'male');
  const currentMaritalStatus = showMaritalStatusField ? normalizeMaritalStatus(clientData.maritalStatus) : '';

  return (
    <div id="birth-intake-card" className="bg-white/95 dark:bg-[#251E1A] p-4 sm:p-6 rounded-2xl border border-amber-900/15 dark:border-amber-500/20 shadow-xs space-y-4 text-xs">
      {/* Header & Client Lookup Strip */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 border-b border-amber-900/10 dark:border-amber-500/15 pb-3">
        <div className="flex items-center gap-2.5">
          <span className="text-xl">
            {module === 'search' || module === 'matchmaking' ? '🔍' : '📝'}
          </span>
          <div>
            <div className="flex items-center gap-2.5 flex-wrap">
              <h2 className="text-sm sm:text-base font-bold text-[#7A1A22] dark:text-[#E8838B]">
                {module === 'search'
                  ? (isTa ? 'வாடிக்கையாளர் ஜாதக வரலாறு (Client Horoscope History)' : 'Client Horoscope History')
                  : module === 'matchmaking'
                  ? (isTa ? 'வாடிக்கையாளர் தேடல் (Client Lookup for Matchmaking)' : 'Client Lookup for Matchmaking')
                  : (isTa ? 'பிறப்பு விவரங்கள்' : 'Birth Details')}
              </h2>

              {/* + New Profile Button - available for Horoscope, Medical & Guidance modules */}
              {module !== 'search' && module !== 'matchmaking' && (
                <button
                  type="button"
                  onClick={handleClearForNewProfile}
                  className="px-3 py-1 rounded-xl bg-gradient-to-r from-amber-600 to-amber-700 hover:from-amber-700 hover:to-amber-800 text-white text-xs font-black shadow-xs hover:shadow-md transition-all cursor-pointer flex items-center gap-1.5"
                  title={isTa ? 'படிவத்தை அழித்து புதிய விவரங்களை உள்ளிடவும்' : 'Clear all fields to enter a new client profile'}
                >
                  <PlusCircle className="w-3.5 h-3.5" />
                  <span>{isTa ? '+ புதிய சுயவிவரம் (New Profile)' : '+ New Profile'}</span>
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Action feedback banner */}
      {actionFeedback && (
        <div className={`p-3 rounded-xl border text-xs flex items-center justify-between ${
          actionFeedback.type === 'error'
            ? 'bg-rose-50 text-rose-800 border-rose-200'
            : actionFeedback.type === 'success'
            ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
            : 'bg-amber-50 text-amber-900 border-amber-200'
        }`}>
          <div className="flex items-center gap-2 font-medium">
            <span>{actionFeedback.type === 'error' ? '⚠️' : actionFeedback.type === 'success' ? '✓' : 'ℹ️'}</span>
            <span>{actionFeedback.message}</span>
          </div>
          <div className="flex items-center gap-2">
            {actionFeedback.whatsappUrl && (
              <a
                href={actionFeedback.whatsappUrl}
                target="_blank"
                rel="noreferrer"
                className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-[11px] flex items-center gap-1 shadow-2xs"
              >
                <span>📲</span>
                <span>{isTa ? 'வாட்ஸ்அப் அனுப்புக' : 'WhatsApp Client'}</span>
              </a>
            )}
            <button onClick={() => setActionFeedback(null)} className="text-stone-400 hover:text-stone-700 ml-1 font-bold cursor-pointer">
              ✕
            </button>
          </div>
        </div>
      )}

      {/* Previous Client Lookup Bar */}
      {!shouldHideLookup && (
        <div ref={searchBoxRef} className="relative z-20">
          <label className="block text-[11px] font-bold text-stone-700 dark:text-stone-300 mb-1">
            🔍 {isTa ? 'முந்தைய வாடிக்கையாளர் தேடல் (Client ID CLI-..., மொபைல், பெயர், பிறந்த தேதி, இடம்):' : 'Previous Client Lookup (Search by Client ID CLI-..., Mobile No., Name, D.O.B or Place):'}
          </label>
          <div className="flex items-center gap-2">
            <div className="relative flex-1">
              <input
                type="text"
                value={searchQuery}
                onChange={handleSearchInputChange}
                onFocus={() => { if (searchQuery.trim().length > 0) performClientSearch(searchQuery); }}
                onKeyDown={(e) => { if (e.key === 'Enter') handleClientSearch(e); }}
                placeholder={isTa ? 'Client ID (CLI-...), மொபைல் அல்லது பெயர் + தேதி உள்ளிடவும்...' : 'Enter Client ID (CLI-...), Mobile No., Name + D.O.B + Place...'}
                className="w-full pl-9 pr-8 py-2 rounded-xl border border-stone-300 dark:border-stone-700 bg-[#FAF6EF] dark:bg-[#1A1513] text-stone-900 dark:text-stone-100 text-xs focus:ring-2 focus:ring-[#7A1A22] outline-none"
              />
              <Search className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => {
                    if (searchTimeoutRef.current) clearTimeout(searchTimeoutRef.current);
                    setSearchQuery('');
                    setSearchResults([]);
                    setShowDropdown(false);
                    setIsSearching(false);
                  }}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-600"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
            <button
              type="button"
              onClick={handleClientSearch}
              disabled={isSearching}
              className="px-4 py-2 rounded-xl bg-[#7A1A22] hover:bg-[#99222C] text-white text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 shrink-0"
            >
              {isSearching ? <Sparkles className="w-3.5 h-3.5 animate-spin" /> : <Search className="w-3.5 h-3.5" />}
              <span>{isTa ? 'தேடுக' : 'Search'}</span>
            </button>
          </div>

          {/* Search Dropdown Results */}
          {showDropdown && searchQuery.trim().length > 0 && (
            <div className="absolute left-0 right-0 top-full mt-1.5 z-20 bg-white dark:bg-[#1E1815] rounded-2xl border border-amber-900/20 dark:border-amber-500/20 shadow-2xl max-h-72 overflow-y-auto divide-y divide-amber-900/10 dark:divide-amber-500/10">
              {isSearching && searchResults.length === 0 ? (
                <div className="p-4 text-center text-xs text-stone-500 flex items-center justify-center gap-2">
                  <Sparkles className="w-3.5 h-3.5 animate-spin text-[#7A1A22]" />
                  <span>{isTa ? 'தேடப்படுகிறது...' : `Searching...`}</span>
                </div>
              ) : searchError && searchResults.length === 0 ? (
                <div className="p-4 text-center text-xs text-rose-700 dark:text-rose-300 flex flex-col items-center gap-2">
                  <span>{searchError}</span>
                  <button
                    type="button"
                    onClick={handleClientSearch}
                    className="px-3 py-1 rounded-lg bg-[#7A1A22] hover:bg-[#99222C] text-white text-[11px] font-bold cursor-pointer"
                  >
                    {isTa ? 'மீண்டும் தேடுக' : 'Retry Search'}
                  </button>
                </div>
              ) : searchResults.length === 0 ? (
                <div className="p-4 text-center text-xs text-stone-500">
                  {isTa ? `"${searchQuery}" க்கு வாடிக்கையாளர் கிடைக்கவில்லை` : `No clients found matching "${searchQuery}"`}
                </div>
              ) : (
                searchResults.map(c => (
                  <button
                    key={c.id || c.mobile}
                    type="button"
                    onClick={() => handleSelectClient(c)}
                    className="w-full text-left p-2.5 sm:p-3 hover:bg-amber-50/70 dark:hover:bg-stone-800 transition-colors flex items-center justify-between gap-3 text-xs cursor-pointer group"
                  >
                    <div>
                      <div className="font-bold text-[#7A1A22] dark:text-amber-300 group-hover:underline flex items-center gap-1.5 flex-wrap">
                        <User className="w-3.5 h-3.5" />
                        <span>{c.name}</span>
                        {c.clientCode && (
                          <span className="text-[10px] font-mono font-bold bg-amber-100 text-amber-900 px-1.5 py-0.2 rounded border border-amber-300">
                            {c.clientCode}
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] text-stone-500 dark:text-stone-400 flex flex-wrap items-center gap-2 mt-0.5">
                        {c.mobile ? <span>📱 {c.mobile}</span> : <span className="text-amber-700 dark:text-amber-400 italic">No mobile</span>}
                        {c.dob && (
                          <>
                            <span>•</span>
                            <span>📅 {formatDobDDMMYYYY(c.dob)} {c.dobTime ? `(${c.dobTime})` : ''}</span>
                          </>
                        )}
                        {(c.dobPlace || c.nativePlace || c.city) && (
                          <>
                            <span>•</span>
                            <span>📍 {c.dobPlace || c.nativePlace || c.city}</span>
                          </>
                        )}
                      </div>
                    </div>
                    <span className="px-2.5 py-1 rounded-lg bg-indigo-50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300 text-[10px] font-bold shrink-0">
                      {isTa ? 'தேர்வு செய்க' : 'Select'}
                    </span>
                  </button>
                ))
              )}
            </div>
          )}
        </div>
      )}

      {/* Main Manual Intake Form - rendered for Horoscope, Medical & all Life Guidance modules */}
      {module !== 'search' && module !== 'matchmaking' && (
        <form onSubmit={handleCalculateClick} className="space-y-3 pt-1">
        {/* ROW 1: Name, DOB, 12-Hour AM/PM Time */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {/* Full Name */}
          <div>
            <label className="block font-bold mb-1 opacity-90 text-stone-800 dark:text-stone-200">
              <User className="w-3.5 h-3.5 inline mr-1 text-[#7A1A22] dark:text-amber-400" />
              {isTa ? 'பெயர்' : 'Full Name'} <span className="text-rose-600">*</span>
            </label>
            <input
              type="text"
              value={clientData.name}
              onChange={e => {
                if (['career', 'business', 'finance', 'education', 'marriage-guidance'].includes(module)) {
                  window.dispatchEvent(new CustomEvent('astrojit:career-calculated', { detail: { ready: false, module } }));
                  window.dispatchEvent(new CustomEvent('astrojit:guidance-calculated', { detail: { ready: false, module } }));
                }
                updateField('name', e.target.value);
              }}
              placeholder={isTa ? 'முழு பெயரை உள்ளிடவும்' : 'Enter Full Name'}
              required
              className="w-full bg-[#FAF6EF] dark:bg-[#1A1513] text-stone-900 dark:text-stone-100 border border-stone-300 dark:border-stone-700 rounded-xl px-3 py-2 text-xs font-semibold focus:outline-none focus:border-[#7A1A22] dark:focus:border-amber-500"
            />
          </div>

          {/* Date of Birth */}
          <div>
            <label className="block font-bold mb-1 opacity-90 text-stone-800 dark:text-stone-200">
              <Calendar className="w-3.5 h-3.5 inline mr-1 text-[#7A1A22] dark:text-amber-400" />
              {isTa ? 'பிறந்த தேதி' : 'Date of Birth'} <span className="text-rose-600">*</span>
            </label>
            <input
              type="date"
              max={getTodayIsoLocal()}
              value={clientData.dob}
              onChange={e => {
                if (isFutureDob(e.target.value)) {
                  alert(isTa ? 'பிறந்த தேதி எதிர்காலத் தேதியாக இருக்கக் கூடாது.' : 'Date of Birth cannot be a future date.');
                  return;
                }
                if (module === 'medical') {
                  window.dispatchEvent(new CustomEvent('astrojit:medical-calculated', { detail: { ready: false, module } }));
                }
                if (['career', 'business', 'finance', 'education', 'marriage-guidance'].includes(module)) {
                  window.dispatchEvent(new CustomEvent('astrojit:career-calculated', { detail: { ready: false, module } }));
                  window.dispatchEvent(new CustomEvent('astrojit:guidance-calculated', { detail: { ready: false, module } }));
                }
                const nextDob = e.target.value;
                updateFields({
                  dob: nextDob,
                  ...(isMaritalStatusEligible(nextDob, clientData.gender || 'male') ? {} : { maritalStatus: '' }),
                });
              }}
              required
              className="w-full bg-[#FAF6EF] dark:bg-[#1A1513] text-stone-900 dark:text-stone-100 border border-stone-300 dark:border-stone-700 rounded-xl px-3 py-2 text-xs font-semibold focus:outline-none focus:border-[#7A1A22] dark:focus:border-amber-500"
            />
          </div>

          {/* 12-Hour AM/PM Time (Hours, Mins, Secs, Period) */}
          <div>
            <label className="block font-bold mb-1 opacity-90 text-stone-800 dark:text-stone-200">
              <Clock className="w-3.5 h-3.5 inline mr-1 text-[#7A1A22] dark:text-amber-400" />
              {isTa ? 'பிறந்த நேரம் (12 மணி AM/PM)' : 'Birth Time (12-Hour AM/PM)'} <span className="text-rose-600">*</span>
            </label>
            <div className="flex flex-wrap items-center gap-1">
              <select
                value={clientData.timeState?.hour || '12'}
                onChange={e => updateField('timeState', { ...clientData.timeState, hour: e.target.value })}
                className="bg-[#FAF6EF] dark:bg-[#1A1513] text-stone-900 dark:text-stone-100 border border-stone-300 dark:border-stone-700 rounded-lg px-2 py-2 text-xs font-mono font-bold focus:outline-none"
              >
                {HOURS_12.map(h => <option key={h} value={h}>{h}</option>)}
              </select>
              <span className="font-bold text-stone-400">:</span>
              <select
                value={clientData.timeState?.minute || '00'}
                onChange={e => updateField('timeState', { ...clientData.timeState, minute: e.target.value })}
                className="bg-[#FAF6EF] dark:bg-[#1A1513] text-stone-900 dark:text-stone-100 border border-stone-300 dark:border-stone-700 rounded-lg px-2 py-2 text-xs font-mono font-bold focus:outline-none"
              >
                {MINUTES_60.map(m => <option key={m} value={m}>{m}</option>)}
              </select>
              <span className="font-bold text-stone-400">:</span>
              <select
                value={clientData.timeState?.second || '00'}
                onChange={e => updateField('timeState', { ...clientData.timeState, second: e.target.value })}
                className="bg-[#FAF6EF] dark:bg-[#1A1513] text-stone-900 dark:text-stone-100 border border-stone-300 dark:border-stone-700 rounded-lg px-2 py-2 text-xs font-mono font-bold focus:outline-none"
              >
                {SECONDS_60.map(s => <option key={s} value={s}>{s}</option>)}
              </select>

              <button
                type="button"
                onClick={() => updateField('timeState', {
                  ...clientData.timeState,
                  period: clientData.timeState?.period === 'AM' ? 'PM' : 'AM'
                })}
                className={`px-3 py-2 rounded-lg text-xs font-black transition-all cursor-pointer ${
                  clientData.timeState?.period === 'AM'
                    ? 'bg-amber-600 text-white shadow-xs'
                    : 'bg-indigo-900 text-amber-200 shadow-xs'
                }`}
              >
                {clientData.timeState?.period || 'AM'}
              </button>
            </div>
          </div>
        </div>

        {/* ROW 1.5: Gender, Optional Marital Status (Female 18–60 / Male 21–60) & Chart Format */}
        <div className={`grid grid-cols-1 ${showMaritalStatusField ? 'sm:grid-cols-3' : 'sm:grid-cols-2'} gap-3 bg-amber-50/60 dark:bg-stone-900/60 p-2.5 rounded-xl border border-amber-900/10 dark:border-amber-500/15`}>
          {/* Gender Selector */}
          <div>
            <label className="block font-bold mb-1 opacity-90 text-stone-800 dark:text-stone-200">
              <User className="w-3.5 h-3.5 inline mr-1 text-[#7A1A22] dark:text-amber-400" />
              {isTa ? 'பாலினம்' : 'Gender'}
            </label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => updateFields({
                  gender: 'male',
                  ...(isMaritalStatusEligible(clientData.dob, 'male') ? {} : { maritalStatus: '' }),
                })}
                className={`py-1.5 px-3 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                  (clientData.gender || 'male') === 'male'
                    ? 'bg-[#7A1A22] text-amber-100 shadow-xs'
                    : 'bg-white dark:bg-stone-800 text-stone-700 dark:text-stone-300 border border-stone-300 dark:border-stone-700 hover:bg-stone-50'
                }`}
              >
                <span>👨</span>
                <span>{isTa ? 'ஆண்' : 'Male'}</span>
              </button>
              <button
                type="button"
                onClick={() => updateFields({
                  gender: 'female',
                  ...(isMaritalStatusEligible(clientData.dob, 'female') ? {} : { maritalStatus: '' }),
                })}
                className={`py-1.5 px-3 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                  clientData.gender === 'female'
                    ? 'bg-[#7A1A22] text-amber-100 shadow-xs'
                    : 'bg-white dark:bg-stone-800 text-stone-700 dark:text-stone-300 border border-stone-300 dark:border-stone-700 hover:bg-stone-50'
                }`}
              >
                <span>👩</span>
                <span>{isTa ? 'பெண்' : 'Female'}</span>
              </button>
            </div>
          </div>

          {/* Marital Status (Shown ONLY for Female 18–60 and Male 21–60; Optional) */}
          {showMaritalStatusField && (
            <div>
              <label className="block font-bold mb-1 opacity-90 text-stone-800 dark:text-stone-200 flex items-center justify-between gap-1">
                <span>
                  <Heart className="w-3.5 h-3.5 inline mr-1 text-rose-600 dark:text-rose-400" />
                  {isTa ? 'திருமண நிலை' : 'Marital Status'}
                  <span className="ml-1 text-[10px] font-semibold text-stone-500 dark:text-stone-400">
                    ({isTa ? 'விருப்பம்' : 'Optional'})
                  </span>
                </span>
                {exactAge !== null && (
                  <span className="text-[10px] font-bold text-amber-800 dark:text-amber-300">
                    {isTa ? `${exactAge} வயது` : `${exactAge} yrs`}
                  </span>
                )}
              </label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => updateField('maritalStatus', currentMaritalStatus === 'unmarried' ? '' : 'unmarried')}
                  className={`py-1.5 px-2.5 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-1 ${
                    currentMaritalStatus === 'unmarried'
                      ? 'bg-emerald-700 text-white shadow-xs'
                      : 'bg-white dark:bg-stone-800 text-stone-700 dark:text-stone-300 border border-stone-300 dark:border-stone-700 hover:bg-stone-50'
                  }`}
                  title={isTa ? 'மேட்ரிமோனி தானியங்கு நிரப்புதலுக்கு தகுதியானவர்' : 'Eligible for Matrimony autofill (tap again to clear)'}
                >
                  <span>{isTa ? 'திருமணமாகாதவர்' : 'Unmarried'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => updateField('maritalStatus', currentMaritalStatus === 'married' ? '' : 'married')}
                  className={`py-1.5 px-2.5 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-1 ${
                    currentMaritalStatus === 'married'
                      ? 'bg-slate-700 text-white shadow-xs'
                      : 'bg-white dark:bg-stone-800 text-stone-700 dark:text-stone-300 border border-stone-300 dark:border-stone-700 hover:bg-stone-50'
                  }`}
                  title={isTa ? 'திருமணமானவர் (மேட்ரிமோனி பட்டியலில் வராது)' : 'Married (excluded from Matrimony autofill; tap again to clear)'}
                >
                  <span>{isTa ? 'திருமணமானவர்' : 'Married'}</span>
                </button>
              </div>
            </div>
          )}

          {/* Chart Format / Style (South Indian / North Indian) */}
          <div>
            <label className="block font-bold mb-1 opacity-90 text-stone-800 dark:text-stone-200">
              <Compass className="w-3.5 h-3.5 inline mr-1 text-amber-700 dark:text-amber-400" />
              {isTa ? 'ஜாதக சக்கர வடிவம்' : 'Chart Format / System'}
            </label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => updateField('chartStyle', 'south')}
                className={`py-1.5 px-2.5 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                  (clientData.chartStyle || 'south') === 'south'
                    ? 'bg-amber-600 text-white shadow-xs font-black'
                    : 'bg-white dark:bg-stone-800 text-stone-700 dark:text-stone-300 border border-stone-300 dark:border-stone-700 hover:bg-stone-50'
                }`}
                title={isTa ? 'தென்னிந்திய கட்டச் சக்கரம்' : 'South Indian Square Box Chart'}
              >
                <span>⏹️</span>
                <span>{isTa ? 'தென்னிந்தியா' : 'South Indian'}</span>
              </button>
              <button
                type="button"
                onClick={() => updateField('chartStyle', 'north')}
                className={`py-1.5 px-2.5 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                  clientData.chartStyle === 'north'
                    ? 'bg-amber-600 text-white shadow-xs font-black'
                    : 'bg-white dark:bg-stone-800 text-stone-700 dark:text-stone-300 border border-stone-300 dark:border-stone-700 hover:bg-stone-50'
                }`}
                title={isTa ? 'வடஇந்திய வைரச் சக்கரம் (குண்டலி)' : 'North Indian Diamond Chart (Kundli)'}
              >
                <span>💠</span>
                <span>{isTa ? 'வடஇந்தியா' : 'North Indian'}</span>
              </button>
            </div>
          </div>
        </div>

        {/* ROW 2: Country (All 250 Countries), State, City/Place (with integrated Worldwide Search) */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {/* Country */}
          <div>
            <label className="block font-bold mb-1 opacity-90 text-stone-800 dark:text-stone-200">
              <Globe className="w-3.5 h-3.5 inline mr-1 text-[#7A1A22] dark:text-amber-400" />
              {isTa ? 'நாடு' : 'Country'}
              <span className="ml-1 text-[10px] font-semibold text-amber-700 dark:text-amber-400">
                ({worldCountries.length})
              </span>
            </label>
            <select
              value={currentCountry}
              onChange={e => handleCountryChange(e.target.value)}
              className="w-full bg-[#FAF6EF] dark:bg-[#1A1513] text-stone-900 dark:text-stone-100 border border-stone-300 dark:border-stone-700 rounded-xl px-3 py-2 text-xs font-semibold focus:outline-none"
            >
              <option value="">{isTa ? '-- நாடு தேர்ந்தெடுக்கவும் --' : '-- Select Country --'}</option>
              {currentCountry && !worldCountries.some(c => (c.name || c) === currentCountry) && (
                <option value={currentCountry}>{currentCountry}</option>
              )}
              {worldCountries.some(c => c.isPinned) ? (
                <>
                  <optgroup label={isTa ? 'முக்கிய நாடுகள்' : 'Popular Countries'}>
                    {worldCountries.filter(c => c.isPinned).map(c => (
                      <option key={`pin-${c.code || c.name}`} value={c.name}>{c.name}</option>
                    ))}
                  </optgroup>
                  <optgroup label={isTa ? 'அனைத்து நாடுகள் (A–Z)' : 'All Countries Worldwide (A–Z)'}>
                    {worldCountries.filter(c => !c.isPinned).map(c => (
                      <option key={c.code || c.name} value={c.name}>{c.name}</option>
                    ))}
                  </optgroup>
                </>
              ) : (
                worldCountries.map(c => {
                  const cName = typeof c === 'object' && c !== null ? c.name : c;
                  const cCode = typeof c === 'object' && c !== null ? c.code : c;
                  return (
                    <option key={cCode || cName} value={cName}>
                      {cName}
                    </option>
                  );
                })
              )}
            </select>
          </div>

          {/* State */}
          <div>
            <label className="block font-bold mb-1 opacity-90 text-stone-800 dark:text-stone-200">
              <Building className="w-3.5 h-3.5 inline mr-1 text-[#7A1A22] dark:text-amber-400" />
              {isTa ? 'மாநிலம்' : 'State / Province'}
              {loadingStates && (
                <span className="ml-1.5 text-[10px] text-amber-600 font-semibold">
                  {isTa ? 'ஏற்றுகிறது...' : 'Loading...'}
                </span>
              )}
            </label>
            <select
              value={currentState}
              onChange={e => handleStateChange(e.target.value)}
              className="w-full bg-[#FAF6EF] dark:bg-[#1A1513] text-stone-900 dark:text-stone-100 border border-stone-300 dark:border-stone-700 rounded-xl px-3 py-2 text-xs font-semibold focus:outline-none"
            >
              <option value="">
                {availableStates.length === 0 && !loadingStates
                  ? (isTa ? '-- மாநிலம் இல்லை (அனைத்து ஊர்கள்) --' : '-- All Regions / Cities --')
                  : (isTa ? '-- மாநிலம் தேர்ந்தெடுக்கவும் --' : '-- Select State --')}
              </option>
              {availableStates.map(s => {
                const sName = typeof s === 'object' && s !== null ? s.name || String(s) : s;
                return (
                  <option key={sName} value={sName}>
                    {sName}
                  </option>
                );
              })}
            </select>
          </div>

          {/* City / Place - Manual search by letter with instant results dropdown */}
          <div ref={cityBoxRef} className="relative">
            <div className="flex justify-between items-center mb-1">
              <label className="block font-bold opacity-90 text-stone-800 dark:text-stone-200">
                <MapPin className="w-3.5 h-3.5 inline mr-1 text-[#7A1A22] dark:text-amber-400" />
                {isTa ? 'பிறந்த இடம்' : 'City / Place'}
                <span className="text-rose-600 dark:text-rose-400 ml-0.5">*</span>
              </label>
              {showCityDropdown && (citySuggestions.length > 0 || loadingCities) && (
                <span className="text-[10px] text-amber-700 dark:text-amber-400 font-bold">
                  {loadingCities ? (isTa ? 'தேடுகிறது...' : 'Searching...') : `${citySuggestions.length} ${isTa ? 'ஊர்கள்' : 'cities'}`}
                </span>
              )}
            </div>

            <div className="relative">
              <input
                type="text"
                required
                value={cityInput}
                onChange={e => {
                  const val = e.target.value;
                  setCityInput(val);
                  setShowCityDropdown(true);

                  // Check exact match across local GEO_DATA, current state cities, or worldwide matches
                  const lowVal = val.trim().toLowerCase();
                  const exact =
                    resolveExactCity(val, currentCountry, currentState) ||
                    remoteStateCities.find((c) => (c.name || '').toLowerCase() === lowVal) ||
                    worldSearchCities.find((c) => (c.name || '').toLowerCase() === lowVal);
                  if (exact) {
                    const tzVal = formatTzForIntake(exact.tz || exact.tzLabel, exact.utcOffset);
                    updateFields({
                      country: exact.country || currentCountry,
                      state: exact.state || currentState,
                      city: exact.name,
                      lat: exact.latDec !== undefined ? exact.latDec : exact.lat,
                      lon: exact.lonDec !== undefined ? exact.lonDec : exact.lon,
                      utcOffset: tzVal
                    });
                  } else {
                    // Clear stale coordinates from previous city until user selects or finishes typing an exact match
                    updateFields({ city: val, lat: '', lon: '' });
                  }
                }}
                onBlur={() => {
                  if (cityBlurTimerRef.current) clearTimeout(cityBlurTimerRef.current);
                  cityBlurTimerRef.current = setTimeout(() => {
                    cityBlurTimerRef.current = null;
                    tryAutoLockCity();
                  }, 150);
                }}
                onKeyDown={e => {
                  if ((e.key === 'Enter' || e.key === 'Tab') && showCityDropdown && citySuggestions.length > 0) {
                    const lowVal = cityInput.trim().toLowerCase();
                    const exact =
                      resolveExactCity(cityInput, currentCountry, currentState) ||
                      remoteStateCities.find((c) => (c.name || '').toLowerCase() === lowVal) ||
                      worldSearchCities.find((c) => (c.name || '').toLowerCase() === lowVal);
                    handleSelectCitySuggestion(exact || citySuggestions[0]);
                    if (e.key === 'Enter') e.preventDefault();
                  }
                }}
                onFocus={() => setShowCityDropdown(true)}
                placeholder={isTa ? 'உலகின் எந்த ஊரையும் தேடுங்கள் (எ.கா. Hosur, Doha, London, São Paulo)...' : 'Search any city worldwide (e.g. Hosur, Doha, London, São Paulo)...'}
                className={`w-full bg-[#FAF6EF] dark:bg-[#1A1513] text-stone-900 dark:text-stone-100 border rounded-xl px-3 py-2 pr-8 text-xs font-semibold focus:outline-none shadow-2xs ${
                  cityInput.trim() && !hasValidCoords
                    ? 'border-amber-500 dark:border-amber-500 focus:border-amber-600'
                    : 'border-stone-300 dark:border-stone-700 focus:border-[#7A1A22] dark:focus:border-amber-500'
                }`}
                autoComplete="off"
              />

              {cityInput && (
                <button
                  type="button"
                  onClick={() => {
                    setCityInput('');
                    updateFields({ city: '', lat: '', lon: '' });
                    setShowCityDropdown(true);
                  }}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-700 dark:hover:text-stone-200 text-xs font-bold cursor-pointer"
                  title="Clear"
                >
                  ✕
                </button>
              )}
            </div>

            {/* Live Coordinate Lock Verification Badge */}
            {cityInput.trim().length > 0 && (
              hasValidCoords ? (
                <div className="mt-1 flex items-center gap-1 text-[10px] font-bold text-emerald-700 dark:text-emerald-400">
                  <CheckCircle className="w-3 h-3 shrink-0" />
                  <span className="truncate">
                    {(() => {
                      const latD = parseCoordinateToDec(clientData.lat, 0);
                      const lonD = parseCoordinateToDec(clientData.lon, 0);
                      return `${isTa ? 'அட்சாம்சம் உறுதி:' : 'Coordinates locked:'} ${Math.abs(latD).toFixed(4)}°${latD >= 0 ? 'N' : 'S'}, ${Math.abs(lonD).toFixed(4)}°${lonD >= 0 ? 'E' : 'W'}`;
                    })()}
                  </span>
                </div>
              ) : (
                <div className="mt-1 flex items-center gap-1 text-[10px] font-bold text-amber-700 dark:text-amber-400">
                  <AlertTriangle className="w-3 h-3 shrink-0" />
                  <span>
                    {isTa
                      ? 'துல்லியமான லக்னத்திற்கு பட்டியலிலிருந்து ஊரைத் தேர்ந்தெடுக்கவும்'
                      : 'Select a city from the dropdown to lock exact Lat/Lon'}
                  </span>
                </div>
              )
            )}

            {/* Instant Letter-by-Letter Auto-Suggestions Dropdown */}
            {showCityDropdown && citySuggestions.length > 0 && (
              <div className="absolute left-0 right-0 top-full mt-1 bg-white dark:bg-[#1E1815] border border-amber-900/20 dark:border-amber-500/30 rounded-xl shadow-2xl z-20 max-h-56 overflow-y-auto divide-y divide-stone-100 dark:divide-stone-800 animate-in fade-in zoom-in-95 duration-100">
                <div className="p-1.5 bg-amber-50/70 dark:bg-stone-900/80 text-[10px] text-amber-900 dark:text-amber-300 font-bold uppercase tracking-wider flex items-center justify-between border-b border-amber-100 dark:border-stone-800">
                  <span>
                    {cityInput.trim()
                      ? `${isTa ? 'பொருந்தும் ஊர்கள்' : 'Matching Cities'} (${citySuggestions.length})`
                      : `${currentState} (${citySuggestions.length})`}
                  </span>
                  <span className="text-[9px] text-stone-400">
                    {isTa ? 'கிளிக் செய்து தேர்ந்தெடுக்கவும்' : 'Click to select'}
                  </span>
                </div>
                {citySuggestions.map((item, idx) => {
                  const isSelected = (clientData.city || '').toLowerCase() === item.name.toLowerCase() && (!item.country || item.country === currentCountry);
                  const latNum = item.latDec !== undefined ? Number(item.latDec) : Number(item.lat);
                  const lonNum = item.lonDec !== undefined ? Number(item.lonDec) : Number(item.lon);
                  const subRegion = item.isWorldwide
                    ? [item.state, item.country].filter(Boolean).join(', ')
                    : (item.otherState || '');
                  return (
                    <button
                      key={`${item.name}-${item.state || ''}-${item.country || ''}-${idx}`}
                      type="button"
                      onClick={() => handleSelectCitySuggestion(item)}
                      className={`w-full text-left px-3 py-2 text-xs flex items-center justify-between gap-2 hover:bg-amber-50/80 dark:hover:bg-stone-800 transition-colors cursor-pointer ${
                        isSelected
                          ? 'bg-amber-100/70 dark:bg-amber-900/30 font-bold text-stone-950 dark:text-stone-100'
                          : 'text-stone-800 dark:text-stone-200'
                      }`}
                    >
                      <div className="flex items-center gap-1.5 min-w-0">
                        {item.isWorldwide ? (
                          <Globe className="w-3.5 h-3.5 text-indigo-600 dark:text-amber-400 shrink-0" />
                        ) : (
                          <MapPin className="w-3.5 h-3.5 text-[#7A1A22] dark:text-amber-400 shrink-0" />
                        )}
                        <span className="font-semibold truncate">{item.name}</span>
                        {subRegion && (
                          <span className={`text-[10px] truncate font-normal ${item.isWorldwide ? 'text-indigo-700 dark:text-amber-300 font-semibold' : 'text-amber-700 dark:text-amber-400'}`}>
                            ({subRegion})
                          </span>
                        )}
                      </div>
                      <span className="text-[10px] font-mono text-stone-500 dark:text-stone-400 shrink-0">
                        {Number.isFinite(latNum) && Number.isFinite(lonNum)
                          ? `${Math.abs(latNum).toFixed(2)}°${latNum >= 0 ? 'N' : 'S'}, ${Math.abs(lonNum).toFixed(2)}°${lonNum >= 0 ? 'E' : 'W'}`
                          : ''}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* ROW 3: Latitude, Longitude, UTC Offset */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label className="block font-bold mb-1 opacity-90 text-stone-800 dark:text-stone-200">
              {isTa ? 'அட்சரேகை (°N)' : 'Latitude (°N)'}
            </label>
            <input
              type="text"
              value={clientData.lat !== undefined && clientData.lat !== null ? clientData.lat : ''}
              onChange={e => updateField('lat', e.target.value)}
              placeholder="11.6643"
              className="w-full bg-[#FAF6EF] dark:bg-[#1A1513] text-stone-900 dark:text-stone-100 border border-stone-300 dark:border-stone-700 rounded-xl px-3 py-2 text-xs font-mono font-bold focus:outline-none placeholder:text-stone-400 placeholder:font-normal"
            />
          </div>

          <div>
            <label className="block font-bold mb-1 opacity-90 text-stone-800 dark:text-stone-200">
              {isTa ? 'தீர்க்கரேகை (°E)' : 'Longitude (°E)'}
            </label>
            <input
              type="text"
              value={clientData.lon !== undefined && clientData.lon !== null ? clientData.lon : ''}
              onChange={e => updateField('lon', e.target.value)}
              placeholder="78.1460"
              className="w-full bg-[#FAF6EF] dark:bg-[#1A1513] text-stone-900 dark:text-stone-100 border border-stone-300 dark:border-stone-700 rounded-xl px-3 py-2 text-xs font-mono font-bold focus:outline-none placeholder:text-stone-400 placeholder:font-normal"
            />
          </div>

          <div>
            <label className="block font-bold mb-1 opacity-90 text-stone-800 dark:text-stone-200">
              {isTa ? 'நேர மண்டலம் (UTC)' : 'UTC Offset (Timezone)'}
            </label>
            <input
              type="text"
              value={clientData.utcOffset || ''}
              onChange={e => updateField('utcOffset', e.target.value)}
              placeholder="05:30 UTC"
              className="w-full bg-[#FAF6EF] dark:bg-[#1A1513] text-stone-900 dark:text-stone-100 border border-stone-300 dark:border-stone-700 rounded-xl px-3 py-2 text-xs font-mono font-bold focus:outline-none placeholder:text-stone-400 placeholder:font-normal"
            />
          </div>
        </div>

        {/* ROW 4: Father, Mother, Native Place, Mobile No. (All Optional) */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div>
            <label className="block font-bold mb-1 opacity-90 text-stone-800 dark:text-stone-200">
              <User className="w-3.5 h-3.5 inline mr-1 text-purple-700 dark:text-purple-400" />
              {isTa ? 'தந்தை பெயர் (விருப்பத்தேர்வு)' : "Father's Name (Optional)"}
            </label>
            <input
              type="text"
              value={clientData.father}
              onChange={e => updateField('father', e.target.value)}
              placeholder={isTa ? 'தந்தை பெயர் (விருப்பத்தேர்வு)' : "Father's Name (Optional)"}
              className="w-full bg-[#FAF6EF] dark:bg-[#1A1513] text-stone-900 dark:text-stone-100 border border-stone-300 dark:border-stone-700 rounded-xl px-3 py-2 text-xs font-semibold focus:outline-none"
            />
          </div>

          <div>
            <label className="block font-bold mb-1 opacity-90 text-stone-800 dark:text-stone-200">
              <User className="w-3.5 h-3.5 inline mr-1 text-rose-600 dark:text-rose-400" />
              {isTa ? 'தாய் பெயர் (விருப்பத்தேர்வு)' : "Mother's Name (Optional)"}
            </label>
            <input
              type="text"
              value={clientData.mother}
              onChange={e => updateField('mother', e.target.value)}
              placeholder={isTa ? 'தாய் பெயர் (விருப்பத்தேர்வு)' : "Mother's Name (Optional)"}
              className="w-full bg-[#FAF6EF] dark:bg-[#1A1513] text-stone-900 dark:text-stone-100 border border-stone-300 dark:border-stone-700 rounded-xl px-3 py-2 text-xs font-semibold focus:outline-none"
            />
          </div>

          <div>
            <label className="block font-bold mb-1 opacity-90 text-stone-800 dark:text-stone-200">
              <MapPin className="w-3.5 h-3.5 inline mr-1 text-emerald-700 dark:text-emerald-400" />
              {isTa ? 'சொந்த ஊர் (விருப்பத்தேர்வு)' : 'Native Place / Town (Optional)'}
            </label>
            <GlobalCitySearchInput
              value={clientData.nativePlace}
              onChangeText={(txt) => updateField('nativePlace', txt)}
              onSelectCity={(c) => updateField('nativePlace', c.name)}
              placeholder={isTa ? 'சொந்த ஊரைத் தேர்ந்தெடுக்கவும்...' : 'Select or search native place (Optional)'}
              accent="amber"
              showCoordBadge={false}
              lang={lang}
              inputClassName="w-full bg-[#FAF6EF] dark:bg-[#1A1513] text-stone-900 dark:text-stone-100 border border-stone-300 dark:border-stone-700 rounded-xl pl-3 pr-8 py-2 text-xs font-semibold focus:outline-none focus:border-[#7A1A22] dark:focus:border-amber-500"
            />
          </div>

          <div>
            <label className="block font-bold mb-1 opacity-90 text-stone-800 dark:text-stone-200">
              <Phone className="w-3.5 h-3.5 inline mr-1 text-blue-700 dark:text-blue-400" />
              {isTa ? 'வாடிக்கையாளர் மொபைல் (விருப்பத்தேர்வு)' : 'Client Mobile No. (Optional)'}
            </label>
            <div className="flex items-center">
              <span className="bg-stone-200 dark:bg-stone-800 px-2.5 py-2 rounded-l-xl text-xs font-bold text-stone-600 dark:text-stone-400 border border-r-0 border-stone-300 dark:border-stone-700">
                +91
              </span>
              <input
                type="tel"
                maxLength={10}
                value={clean10DigitMobile(clientData.mobile)}
                onChange={e => updateField('mobile', clean10DigitMobile(e.target.value))}
                placeholder="Optional (10 digits)"
                className="w-full bg-[#FAF6EF] dark:bg-[#1A1513] text-stone-900 dark:text-stone-100 border border-stone-300 dark:border-stone-700 rounded-r-xl px-3 py-2 text-xs font-mono font-bold focus:outline-none"
              />
            </div>
          </div>
        </div>

        {/* LIVE 4-FIELD GLOBAL MATCHING CLIENTS LIST (CLICK TO AUTO-FILL) */}
        {!isExistingClientSelected && matchingClients.length > 0 && (
          <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/40 border-2 border-amber-400 dark:border-amber-600 text-xs space-y-2">
            <div className="flex items-center gap-2 font-black text-amber-950 dark:text-amber-100">
              <CheckCircle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
              <span>
                {isTa
                  ? `ஒரே பிறப்பு விவரங்கள் (பிறந்த தேதி, நேரம், பாலினம் & பிறந்த ஊர்) கொண்ட வாடிக்கையாளர் (${matchingClients.length}) — விவரங்களை நிரப்ப கிளிக் செய்யவும்:`
                  : `Matching Registered Client${matchingClients.length > 1 ? 's' : ''} Found (DOB, Birth Time, Gender & Place of Birth) — Click to Auto-Fill:`}
              </span>
            </div>
            <div className="space-y-1.5 max-h-52 overflow-y-auto pr-1">
              {matchingClients.map((m) => (
                <button
                  key={m.id || m.clientCode || `${m.name}-${m.dob}`}
                  type="button"
                  onClick={() => handleSelectClient(m)}
                  className="w-full text-left p-2.5 rounded-lg bg-white dark:bg-[#1E1815] hover:bg-amber-100/80 dark:hover:bg-amber-900/30 border border-amber-300/80 dark:border-amber-700/60 transition-all cursor-pointer flex flex-col sm:flex-row sm:items-center justify-between gap-2 shadow-xs"
                >
                  <div className="space-y-0.5 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-black text-stone-900 dark:text-amber-100 text-xs">{m.name}</span>
                      {m.clientCode && (
                        <span className="px-1.5 py-0.5 rounded bg-amber-100 dark:bg-amber-900/50 text-amber-900 dark:text-amber-200 font-mono text-[10px] font-bold border border-amber-300/60">
                          {m.clientCode}
                        </span>
                      )}
                      {m.referredByName && (
                        <span className="text-[10px] font-semibold text-stone-500 dark:text-stone-400">
                          • {isTa ? `ஜோதிடர்: ${m.referredByName}` : `Astrologer: ${m.referredByName}`}
                        </span>
                      )}
                    </div>
                    <div className="text-[11px] text-stone-600 dark:text-stone-300 flex flex-wrap gap-x-2.5 gap-y-0.5">
                      <span>{formatDobDDMMYYYY(m.dob, m.dob)}</span>
                      <span>• {m.dobTime12 || m.dobTime}</span>
                      <span className="capitalize">• {m.gender || 'male'}</span>
                      <span>• {m.dobPlace || m.city || m.nativePlace || '-'}</span>
                      {m.fatherName && <span>• {isTa ? 'தந்தை:' : 'Father:'} {m.fatherName}</span>}
                      {m.mobile && <span>• +91 {m.mobile}</span>}
                    </div>
                  </div>
                  <span className="shrink-0 px-2.5 py-1 rounded-lg bg-[#7A1A22] text-amber-100 text-[10px] font-bold">
                    {isTa ? 'தானாக நிரப்ப கிளிக் செய்க' : 'Click to Auto-Fill'}
                  </span>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* EXACT DUPLICATE SUBMIT FALLBACK BANNER (ONLY IF NOT ALREADY SELECTED) */}
        {!isExistingClientSelected && duplicateMatch?.client && matchingClients.length === 0 && (
          <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/40 border-2 border-amber-400 dark:border-amber-600 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div className="flex items-start gap-2.5">
              <CheckCircle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
              <div className="space-y-0.5">
                <div className="font-black text-amber-950 dark:text-amber-100">
                  {isTa
                    ? `ஏற்கனவே பதிவு செய்யப்பட்டுள்ளது: ${duplicateMatch.client.name} ${duplicateMatch.client.clientCode ? `(${duplicateMatch.client.clientCode})` : ''}`
                    : `Already Registered: ${duplicateMatch.client.name} ${duplicateMatch.client.clientCode ? `(${duplicateMatch.client.clientCode})` : ''}`}
                </div>
                <div className="text-[11px] text-amber-900/80 dark:text-amber-200/80 font-medium">
                  {duplicateMatch.referredByName && (
                    <span className="font-bold text-amber-950 dark:text-amber-100">
                      {isTa ? `பரிந்துரைத்த ஜோதிடர்: ${duplicateMatch.referredByName}` : `Mapped Astrologer: ${duplicateMatch.referredByName}`}
                    </span>
                  )}
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => handleSelectClient(duplicateMatch.client)}
              className="shrink-0 px-3 py-1.5 rounded-lg bg-[#7A1A22] text-amber-100 text-[11px] font-bold cursor-pointer"
            >
              {isTa ? 'விவரங்களை நிரப்புக' : 'Load Client Details'}
            </button>
          </div>
        )}

        {/* BOTTOM ACTION BUTTONS */}
        <div className="flex flex-col sm:flex-row items-center justify-end gap-3 pt-2 border-t border-amber-900/10 dark:border-amber-500/15">
          <div className="flex items-center gap-2 w-full sm:w-auto justify-end flex-wrap">
            {/* Button 1: Module-Aware Calculate Button */}
            <button
              type="submit"
              className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#7A1A22] to-[#99222C] hover:from-[#5C1017] hover:to-[#7A1A22] text-amber-100 text-xs font-bold shadow-md shadow-red-950/20 transition-all cursor-pointer flex items-center gap-1.5"
            >
              <Sparkles className="w-3.5 h-3.5 text-amber-300" />
              <span>
                {module === 'medical'
                  ? (isTa ? 'மருத்துவ ஜோதிடம் கணிக்க' : 'Calculate Medical Astrology')
                  : module === 'career'
                  ? (isTa ? 'தொழில் வழிகாட்டல் கணிக்க' : 'Calculate Career Guidance')
                  : module === 'business'
                  ? (isTa ? 'வணிக வழிகாட்டல் கணிக்க' : 'Calculate Business Guidance')
                  : module === 'finance'
                  ? (isTa ? 'நிதி & முதலீட்டு வழிகாட்டல் கணிக்க' : 'Calculate Finance Guidance')
                  : module === 'education'
                  ? (isTa ? 'கல்வி வழிகாட்டல் கணிக்க' : 'Calculate Education Guidance')
                  : module === 'marriage-guidance'
                  ? (isTa ? 'திருமண வழிகாட்டல் கணிக்க' : 'Calculate Marriage Guidance')
                  : (isTa ? 'ஜாதகம் கணிக்க & பார்க்க' : 'Calculate & View Horoscope')}
              </span>
              {!moduleQuotaInfo.unlimited && moduleQuotaInfo.limit > 0 && (
                <span className={`ml-1 px-1.5 py-0.5 rounded-md text-[10px] font-mono font-black ${
                  moduleQuotaInfo.exhausted
                    ? 'bg-rose-600 text-white'
                    : 'bg-black/20 text-amber-100'
                }`}>
                  {moduleQuotaInfo.used}/{moduleQuotaInfo.limit}
                </span>
              )}
            </button>

            {/* Button 2 FOR ASTROLOGER: Restrict duplicate if matched to existing registered person; otherwise Save/Update */}
            {!shouldHideLookup && (
              !isExistingClientSelected && duplicateMatch?.client ? (
                <button
                  type="button"
                  disabled
                  className="px-4 py-2.5 rounded-xl bg-amber-100 dark:bg-amber-950/60 border border-amber-400 dark:border-amber-700 text-amber-900 dark:text-amber-200 text-xs font-extrabold cursor-not-allowed flex items-center gap-1.5"
                  title={
                    isTa
                      ? 'இந்த நபர் ஏற்கனவே பதிவு செய்யப்பட்டுள்ளார் — நகல் பதிவு தடுக்கப்பட்டுள்ளது'
                      : 'This person is already registered — duplicate entry is restricted'
                  }
                >
                  <Lock className="w-3.5 h-3.5 text-amber-600" />
                  <span>{isTa ? 'ஏற்கனவே பதிவு செய்யப்பட்டது' : 'Already Registered (Duplicate Restricted)'}</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={
                    isExistingClientSelected
                      ? handleUpdateClientProfile
                      : hasValidMobile
                        ? handleCreateClientAccount
                        : handleSaveClientProfile
                  }
                  disabled={isRegistering}
                  className="px-4 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold shadow-md shadow-emerald-950/20 transition-all cursor-pointer flex items-center gap-1.5 disabled:opacity-50"
                  title={
                    isExistingClientSelected
                      ? 'Update selected client profile'
                      : hasValidMobile
                        ? 'Create client login account with mobile and share credentials'
                        : 'Save client profile to database and referrals without mobile number'
                  }
                >
                  {isExistingClientSelected ? (
                    <>
                      <CheckCircle className="w-3.5 h-3.5" />
                      <span>
                        {isRegistering
                          ? isTa ? 'புதுப்பிக்கப்படுகிறது...' : 'Updating...'
                          : isTa ? 'சுயவிவரத்தை புதுப்பிக்க' : 'Update Client Profile'}
                      </span>
                    </>
                  ) : hasValidMobile ? (
                    <>
                      <PlusCircle className="w-3.5 h-3.5" />
                      <span>{isRegistering ? (isTa ? 'சேமிக்கப்படுகிறது...' : 'Saving...') : (isTa ? 'கிளையண்ட் கணக்கு & பகிர்வு' : 'Create Client Account & Share')}</span>
                    </>
                  ) : (
                    <>
                      <CheckCircle className="w-3.5 h-3.5" />
                      <span>{isRegistering ? (isTa ? 'சேமிக்கப்படுகிறது...' : 'Saving...') : (isTa ? 'சுயவிவரத்தை சேமிக்க' : 'Save Client Profile')}</span>
                    </>
                  )}
                </button>
              )
            )}
          </div>
        </div>
      </form>
      )}

      {/* Password Modal when Astrologer clicks 'Create Client Account & Share' */}
      {showPasswordModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
          <div className="bg-white dark:bg-[#1E1815] border border-amber-900/20 dark:border-amber-500/20 rounded-3xl max-w-md w-full p-6 shadow-2xl space-y-4 animate-in fade-in zoom-in duration-200">
            <div className="flex items-center justify-between pb-3 border-b border-amber-900/10 dark:border-amber-500/15">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-amber-500 to-amber-700 text-white flex items-center justify-center shadow-md">
                  <Key className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-black text-[#7A1A22] dark:text-[#E8838B]">
                    {isTa ? 'வாடிக்கையாளர் உள்நுழைவு கடவுச்சொல்' : 'Set Client Login Password'}
                  </h3>
                  <p className="text-[11px] text-stone-500 dark:text-stone-400">
                    {isTa ? 'புதிய வாடிக்கையாளர் கணக்கிற்கான கடவுச்சொல்லை அமைக்கவும்' : 'Set credentials for client portal login'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowPasswordModal(false)}
                className="w-8 h-8 rounded-full hover:bg-stone-100 dark:hover:bg-stone-800 flex items-center justify-center text-stone-500 transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Client Summary Box */}
            <div className="p-3 rounded-2xl bg-amber-50/80 dark:bg-stone-800/60 border border-amber-900/15 dark:border-amber-500/20 space-y-1.5 text-xs">
              <div className="flex justify-between items-center">
                <span className="text-stone-500 dark:text-stone-400 font-medium">{isTa ? 'வாடிக்கையாளர் பெயர்:' : 'Client Name:'}</span>
                <span className="font-bold text-stone-900 dark:text-stone-100">{clientData.name}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-stone-500 dark:text-stone-400 font-medium">{isTa ? 'உள்நுழைவு மொபைல் (பயனர்பெயர்):' : 'Username (Mobile):'}</span>
                <span className="font-mono font-black text-amber-800 dark:text-amber-400 bg-white dark:bg-stone-900 px-2 py-0.5 rounded-lg border border-amber-900/15">
                  {clean10DigitMobile(clientData.mobile)}
                </span>
              </div>
            </div>

            {/* Password Input */}
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-stone-800 dark:text-stone-200 flex items-center gap-1.5">
                <Lock className="w-3.5 h-3.5 text-amber-600" />
                <span>{isTa ? 'கடவுச்சொல் (Password):' : 'Client Password:'}</span>
              </label>
              <div className="relative">
                <input
                  type={showPasswordText ? 'text' : 'password'}
                  value={clientPasswordInput}
                  onChange={(e) => setClientPasswordInput(e.target.value)}
                  placeholder={isTa ? 'கடவுச்சொல்லை உள்ளிடவும் (குறைந்தது 6 எழுத்துக்கள்)' : 'Enter password (min 6 characters)'}
                  className="w-full px-3.5 py-2.5 pr-10 rounded-xl border border-stone-300 dark:border-stone-700 bg-stone-50 dark:bg-stone-900 text-stone-900 dark:text-stone-100 font-mono text-xs focus:ring-2 focus:ring-amber-500 outline-none transition-all"
                />
                <button
                  type="button"
                  onClick={() => setShowPasswordText(!showPasswordText)}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-600 dark:hover:text-stone-200 p-1 cursor-pointer"
                  title={showPasswordText ? 'Hide password' : 'Show password'}
                >
                  {showPasswordText ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              <p className="text-[10px] text-stone-500 dark:text-stone-400 leading-tight">
                {isTa
                  ? 'வாடிக்கையாளர் இந்த 10-இலக்க மொபைல் எண்ணை பயனர்பெயராகவும், இந்த கடவுச்சொல்லையும் பயன்படுத்தி உள்நுழையலாம்.'
                  : 'The client will use their 10-digit mobile number as username and this password to log in to the Client Portal.'}
              </p>
            </div>

            {/* WhatsApp Notification Option */}
            <label className="flex items-start gap-2.5 p-2.5 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-500/30 rounded-xl cursor-pointer">
              <input
                type="checkbox"
                checked={sendWhatsAppOnCreate}
                onChange={(e) => setSendWhatsAppOnCreate(e.target.checked)}
                className="mt-0.5 w-4 h-4 text-emerald-600 rounded focus:ring-emerald-500 cursor-pointer"
              />
              <div className="text-xs">
                <span className="font-bold text-emerald-900 dark:text-emerald-200 flex items-center gap-1.5">
                  <span className="text-sm">📲</span>
                  <span>{isTa ? 'வாட்ஸ்அப்பில் உள்நுழைவு விவரங்களை உடனடியாக அனுப்பவும்' : 'Send login credentials to client via WhatsApp immediately'}</span>
                </span>
                <p className="text-[10.5px] text-emerald-700 dark:text-emerald-400 mt-0.5">
                  {isTa ? 'உருவாக்கியவுடன் லாகின் இணைப்பு, பயனர்பெயர் மற்றும் கடவுச்சொல்லுடன் வாட்ஸ்அப் திறக்கப்படும்' : 'Opens WhatsApp with portal URL, username, and password ready to send'}
                </p>
              </div>
            </label>

            {/* Dialog Action Buttons */}
            <div className="flex items-center justify-end gap-2 pt-2 border-t border-amber-900/10 dark:border-amber-500/15">
              <button
                type="button"
                onClick={() => setShowPasswordModal(false)}
                className="px-4 py-2 rounded-xl border border-stone-300 dark:border-stone-700 text-stone-700 dark:text-stone-300 text-xs font-bold hover:bg-stone-100 dark:hover:bg-stone-800 transition-colors cursor-pointer"
              >
                {isTa ? 'ரத்து செய்' : 'Cancel'}
              </button>
              <button
                type="button"
                onClick={handleConfirmCreateAccount}
                disabled={isRegistering}
                className="px-5 py-2 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-700 hover:from-emerald-700 hover:to-teal-800 text-white text-xs font-black shadow-md shadow-emerald-950/20 transition-all cursor-pointer flex items-center gap-1.5"
              >
                <CheckCircle className="w-4 h-4" />
                <span>{isRegistering ? (isTa ? 'உருவாக்கப்படுகிறது...' : 'Creating...') : (isTa ? 'கணக்கை உருவாக்கு & ரசீது காட்டு' : 'Create Account & Generate Receipt')}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Registration Receipt Modal with WhatsApp & Print */}
      {receiptModalData && (
        <ClientRegistrationReceiptModal
          data={receiptModalData}
          onClose={() => setReceiptModalData(null)}
        />
      )}
    </div>
  );
}
