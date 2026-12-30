import React, { createContext, useContext, useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { parseCoordinateToDec } from '../utils/mobilePerf';
import { importWithRetry } from '../utils/lazyWithRetry';
import { useAuth } from './AuthContext';
import { normalizeMaritalStatus, isMaritalStatusEligible } from '../utils/maritalStatusRules';

// Cached lazy-loaded modules with automatic deploy-safe retry & stale-chunk recovery
let _cachedGeoMod = null;
let _cachedAstroMod = null;
const loadGeoMod = () => {
  if (_cachedGeoMod) return Promise.resolve(_cachedGeoMod);
  return importWithRetry(() => import('../data/geoCoordinates')).then((m) => {
    _cachedGeoMod = m;
    return m;
  });
};
const loadAstroMod = () => {
  if (_cachedAstroMod) return Promise.resolve(_cachedAstroMod);
  return importWithRetry(() => import('../utils/thirukanithaEngine')).then((m) => {
    _cachedAstroMod = m;
    return m;
  });
};

const ClientBirthContext = createContext(null);

export function parse12HourTime(tStr) {
  if (!tStr) return { hour: '12', minute: '00', second: '00', period: 'AM' };
  const str = String(tStr).trim();
  const ampmMatch = str.match(/(AM|PM)/i);
  let period = ampmMatch ? ampmMatch[1].toUpperCase() : 'AM';
  const clean = str.replace(/(AM|PM)/i, '').trim();
  const parts = clean.split(':').map(p => p.trim());
  let h = parseInt(parts[0] || '12', 10);
  const m = String(parseInt(parts[1] || '0', 10)).padStart(2, '0');
  const s = String(parseInt(parts[2] || '0', 10)).padStart(2, '0');

  if (!ampmMatch && h >= 12) {
    period = 'PM';
    if (h > 12) h -= 12;
  } else if (!ampmMatch && h === 0) {
    h = 12;
    period = 'AM';
  } else if (h === 0) {
    h = 12;
  }
  return {
    hour: String(h).padStart(2, '0'),
    minute: m,
    second: s,
    period
  };
}

export function to24HourTime(hStr, mStr, sStr, period) {
  let h = parseInt(hStr || '12', 10);
  if (period === 'PM' && h < 12) h += 12;
  if (period === 'AM' && h === 12) h = 0;
  return `${String(h).padStart(2, '0')}:${mStr || '00'}:${sStr || '00'}`;
}

const DEFAULT_CLIENT_DATA = {
  name: '',
  dob: '',
  timeState: { hour: '12', minute: '00', second: '00', period: 'AM' },
  country: '',
  state: '',
  city: '',
  lat: '',
  lon: '',
  utcOffset: '',
  father: '',
  mother: '',
  nativePlace: '',
  mobile: '',
  gender: 'male',
  maritalStatus: '', // '' | 'unmarried' | 'married' (asked only for Female 18–60 & Male 21–60)
  chartStyle: 'south', // 'south' (South Indian Box) | 'north' (North Indian Diamond)
  selectedClient: null
};

const STORAGE_KEY_PREFIX = 'astrojit_shared_client_birth';

function clearAllBirthSessionStorage() {
  try {
    sessionStorage.removeItem(STORAGE_KEY_PREFIX);
    for (let i = sessionStorage.length - 1; i >= 0; i--) {
      const k = sessionStorage.key(i);
      if (k && k.startsWith(STORAGE_KEY_PREFIX)) {
        sessionStorage.removeItem(k);
      }
    }
  } catch (e) {
    // ignore
  }
}

export function getAuthIdentity(user, role) {
  return user && role
    ? `${role}:${user.id || user.mobile || user.email || user.username || 'user'}`
    : null;
}

export function ClientBirthProvider({ children }) {
  const { user, role, loading: authLoading } = useAuth();
  const authIdentity = getAuthIdentity(user, role);
  const storageKey = authIdentity ? `${STORAGE_KEY_PREFIX}_${authIdentity}` : null;
  const prevIdentityRef = useRef(authIdentity);
  // Tracks which authIdentity owns the current clientData state so Effect #2 can never
  // write stale data from a previous account into a new account's sessionStorage key.
  const committedIdentityRef = useRef(authIdentity);

  // Load initial state from account-scoped sessionStorage ONLY if authenticated
  const [clientData, setClientData] = useState(() => {
    try {
      // Always purge legacy unscoped key so data never leaks across accounts
      sessionStorage.removeItem(STORAGE_KEY_PREFIX);
      if (!storageKey) return DEFAULT_CLIENT_DATA;
      const saved = sessionStorage.getItem(storageKey);
      if (saved) {
        const parsed = JSON.parse(saved);
        // Discard any old demo or default data (e.g., Native, 1990-05-15, Salem)
        if (!parsed.name || parsed.name === 'Native' || parsed.dob === '1990-05-15' || parsed.city === 'Salem') {
          sessionStorage.removeItem(storageKey);
          return DEFAULT_CLIENT_DATA;
        }
        if (typeof parsed.country === 'object' && parsed.country !== null) {
          parsed.country = parsed.country.name || '';
        }
        if (typeof parsed.state === 'object' && parsed.state !== null) {
          parsed.state = parsed.state.name || '';
        }
        return { ...DEFAULT_CLIENT_DATA, ...parsed };
      }
    } catch (e) {
      // fallback
    }
    return DEFAULT_CLIENT_DATA;
  });

  const [calcKey, setCalcKey] = useState(1);
  const [geoReadyTick, setGeoReadyTick] = useState(() => (_cachedGeoMod ? 1 : 0));
  const [astroReadyTick, setAstroReadyTick] = useState(() => (_cachedAstroMod ? 1 : 0));

  // Lazy-load geoCoordinates ONLY when a city name actually needs coordinate resolution
  useEffect(() => {
    const cityStr = typeof clientData.city === 'object' && clientData.city !== null
      ? (clientData.city.name || '')
      : (clientData.city || '');
    if ((!clientData.lat || !clientData.lon) && cityStr && !_cachedGeoMod) {
      let active = true;
      loadGeoMod().then(() => {
        if (active) setGeoReadyTick((v) => v + 1);
      }).catch(() => {});
      return () => { active = false; };
    }
    return undefined;
  }, [clientData.city, clientData.lat, clientData.lon]);

  // Lazy-load thirukanithaEngine ONLY when a DOB is actually present
  useEffect(() => {
    if (clientData.dob && !_cachedAstroMod) {
      let active = true;
      loadAstroMod().then(() => {
        if (active) setAstroReadyTick((v) => v + 1);
      }).catch(() => {});
      return () => { active = false; };
    }
    return undefined;
  }, [clientData.dob]);

  // Strictly isolate birth/horoscope state per account: clear immediately on logout or account switch
  useEffect(() => {
    if (prevIdentityRef.current !== authIdentity) {
      prevIdentityRef.current = authIdentity;
      if (!authIdentity) {
        committedIdentityRef.current = null;
        if (!authLoading) {
          clearAllBirthSessionStorage();
        }
        setClientData(DEFAULT_CLIENT_DATA);
        setCalcKey((k) => k + 1);
      } else {
        // Switching to a different logged-in account: start clean (or load that account's own scoped session)
        let restored = DEFAULT_CLIENT_DATA;
        try {
          const saved = sessionStorage.getItem(storageKey);
          if (saved) {
            const parsed = JSON.parse(saved);
            if (parsed.name && parsed.name !== 'Native' && parsed.dob !== '1990-05-15' && parsed.city !== 'Salem') {
              restored = { ...DEFAULT_CLIENT_DATA, ...parsed };
            }
          }
        } catch (e) {
          restored = DEFAULT_CLIENT_DATA;
        }
        committedIdentityRef.current = null;
        setClientData(restored);
        setCalcKey((k) => k + 1);
      }
    }
  }, [authIdentity, storageKey, authLoading]);

  // Mark clientData as owned by the active authIdentity after the reset render commits
  useEffect(() => {
    if (authIdentity && committedIdentityRef.current !== authIdentity) {
      committedIdentityRef.current = authIdentity;
      return;
    }
    try {
      if (!storageKey) {
        if (!authLoading) {
          clearAllBirthSessionStorage();
        }
        return;
      }
      if (clientData.name || clientData.dob) {
        sessionStorage.setItem(storageKey, JSON.stringify(clientData));
      } else {
        sessionStorage.removeItem(storageKey);
      }
    } catch (e) {
      // ignore
    }
  }, [clientData, storageKey, authIdentity, authLoading]);

  // Compute activeBirthData for Thirukanitha Engine whenever clientData or calcKey updates
  const activeBirthData = useMemo(() => {
    const time24 = to24HourTime(
      clientData.timeState?.hour,
      clientData.timeState?.minute,
      clientData.timeState?.second,
      clientData.timeState?.period
    );
    const time12 = `${clientData.timeState?.hour || '12'}:${clientData.timeState?.minute || '00'}:${clientData.timeState?.second || '00'} ${clientData.timeState?.period || 'AM'}`;

    const safeCountry = typeof clientData.country === 'object' && clientData.country !== null
      ? clientData.country.name || ''
      : (clientData.country || '');

    const safeState = typeof clientData.state === 'object' && clientData.state !== null
      ? clientData.state.name || ''
      : (clientData.state || '');

    const cityStr = typeof clientData.city === 'object' && clientData.city !== null
      ? (clientData.city.name || '')
      : (clientData.city || '');

    // Auto-resolve exact coordinates from city name if lat/lon were not explicitly locked
    const autoGeo = (!clientData.lat || !clientData.lon) && cityStr && _cachedGeoMod?.resolveExactCity
      ? _cachedGeoMod.resolveExactCity(cityStr, safeCountry || 'India', safeState || 'Tamil Nadu')
      : null;

    const resolvedLat = clientData.lat
      ? parseCoordinateToDec(clientData.lat, 11.6643)
      : (autoGeo ? autoGeo.latDec : 11.6643);
    const resolvedLon = clientData.lon
      ? parseCoordinateToDec(clientData.lon, 78.1460)
      : (autoGeo ? autoGeo.lonDec : 78.1460);
    const resolvedUtcOffset = clientData.utcOffset
      || (autoGeo?.tz ? `${autoGeo.tz.replace(/^\+/, '')} UTC` : '05:30 UTC');

    return {
      name: clientData.name?.trim() || '',
      dob: clientData.dob || '',
      dobTime: time24,
      dobTime12: time12,
      country: autoGeo?.country || safeCountry,
      state: autoGeo?.state || safeState,
      placeName: cityStr,
      city: cityStr,
      lat: resolvedLat,
      lon: resolvedLon,
      utcOffset: resolvedUtcOffset,
      father: clientData.father?.trim() || '',
      mother: clientData.mother?.trim() || '',
      nativePlace: clientData.nativePlace?.trim() || '',
      mobile: clientData.mobile?.trim() || '',
      gender: clientData.gender || 'male',
      maritalStatus: isMaritalStatusEligible(clientData.dob, clientData.gender || 'male')
        ? normalizeMaritalStatus(clientData.maritalStatus)
        : '',
      chartStyle: clientData.chartStyle || 'south',
      clientId: clientData.selectedClient?.id || null,
      clientCode: clientData.selectedClient?.clientCode || null,
      referredAstrologer:
        clientData.selectedClient?.referredAstrologer ||
        (user?.role === 'client' ? user?.referredAstrologer || null : null),
    };
  }, [clientData, calcKey, user, geoReadyTick]);

  // Compute the live Thirukanitha Horoscope for this client so all modules can access results
  const calculatedHoroscope = useMemo(() => {
    if (!activeBirthData.dob || !_cachedAstroMod?.calculateThirukanithaHoroscope) return null;
    try {
      const [y, m, d] = activeBirthData.dob.split('-').map(Number);
      if (!y || !m || !d) return null;
      return _cachedAstroMod.calculateThirukanithaHoroscope({
        name: activeBirthData.name,
        dob: activeBirthData.dob,
        dobTime: activeBirthData.dobTime || '10:30',
        dobTime12: activeBirthData.dobTime12,
        country: activeBirthData.country,
        state: activeBirthData.state,
        city: activeBirthData.city,
        placeName: activeBirthData.placeName,
        lat: activeBirthData.lat,
        lon: activeBirthData.lon,
        utcOffset: activeBirthData.utcOffset,
        gender: activeBirthData.gender,
        father: activeBirthData.father,
        mother: activeBirthData.mother,
        nativePlace: activeBirthData.nativePlace,
        mobile: activeBirthData.mobile
      });
    } catch (err) {
      console.warn('Error calculating shared horoscope:', err);
      return null;
    }
  }, [activeBirthData, calcKey, astroReadyTick]);

  // Update a single field
  const updateField = useCallback((field, value) => {
    setClientData(prev => ({
      ...prev,
      [field]: value
    }));
  }, []);

  // Update multiple fields
  const updateFields = useCallback((fieldsObj) => {
    setClientData(prev => ({
      ...prev,
      ...fieldsObj
    }));
  }, []);

  // Select an existing client from search/lookup
  const selectClient = useCallback((client) => {
    if (!client) return;
    const timeParsed = parse12HourTime(client.dobTime12 || client.dobTime || '12:00:00 AM');
    const place = client.dobPlace || client.place || client.city || 'Salem';

    const safeCountry = typeof client.country === 'object' && client.country !== null
      ? client.country.name || 'India'
      : (client.country || 'India');

    const safeState = typeof client.state === 'object' && client.state !== null
      ? client.state.name || 'Tamil Nadu'
      : (client.state || 'Tamil Nadu');

    setClientData({
      name: client.name || '',
      dob: client.dob || '',
      timeState: timeParsed,
      country: safeCountry,
      state: safeState,
      city: place,
      lat: client.lat ? parseCoordinateToDec(client.lat, 11.6643) : 11.6643,
      lon: client.lon ? parseCoordinateToDec(client.lon, 78.1460) : 78.1460,
      utcOffset: client.utcOffset || '05:30 UTC',
      father: client.fatherName || client.father || '',
      mother: client.motherName || client.mother || '',
      nativePlace: client.nativePlace || '',
      mobile: client.mobile || '',
      gender: client.gender || 'male',
      maritalStatus: isMaritalStatusEligible(client.dob, client.gender || 'male')
        ? normalizeMaritalStatus(client.maritalStatus)
        : '',
      chartStyle: client.chartStyle || 'south',
      selectedClient: client
    });
    setCalcKey(k => k + 1);
  }, []);

  // Reset/Clear for new profile
  const clearClientData = useCallback(() => {
    setClientData({
      name: '',
      dob: '',
      timeState: { hour: '12', minute: '00', second: '00', period: 'AM' },
      country: '',
      state: '',
      city: '',
      lat: '',
      lon: '',
      utcOffset: '',
      father: '',
      mother: '',
      nativePlace: '',
      mobile: '',
      gender: 'male',
      maritalStatus: '',
      chartStyle: 'south',
      selectedClient: null
    });
    clearAllBirthSessionStorage();
    setCalcKey(k => k + 1);
  }, []);

  // Explicit recalculate / refresh (used when switching pagers/tabs or pressing Calculate)
  const refreshCalculations = useCallback(() => {
    setCalcKey(k => k + 1);
  }, []);

  return (
    <ClientBirthContext.Provider
      value={{
        clientData,
        calcKey,
        activeBirthData,
        calculatedHoroscope,
        updateField,
        updateFields,
        selectClient,
        clearClientData,
        refreshCalculations
      }}
    >
      {children}
    </ClientBirthContext.Provider>
  );
}

export function useClientBirth() {
  const ctx = useContext(ClientBirthContext);
  if (!ctx) {
    throw new Error('useClientBirth must be used within a ClientBirthProvider');
  }
  return ctx;
}
