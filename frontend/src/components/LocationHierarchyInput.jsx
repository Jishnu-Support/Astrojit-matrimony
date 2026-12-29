import React, { useState, useEffect, useRef, useMemo } from 'react';
import { Globe, MapPin, Building, CheckCircle2, AlertTriangle } from 'lucide-react';
import { COUNTRIES, GEO_DATA, resolveExactCity, rememberGeoCity } from '../data/geoCoordinates';
import { API } from '../api';

export default function LocationHierarchyInput({
  labelCountry = 'Country *',
  labelState = 'State / Province *',
  labelCity = 'City / Town *',
  placeholderState = 'State or Province',
  cityPlaceholder = 'Search any city worldwide (e.g. Hosur, Doha, London, São Paulo)...',
  matchingCitiesLabel = 'Matching Cities',
  clickToSelectLabel = 'Click to select',
  country = 'India',
  setCountry,
  state = 'Tamil Nadu',
  setState,
  city = '',
  setCity,
  onLocationChange,
  required = true,
  showCoordBadge = true,
  theme = 'amber', // 'amber' | 'indigo' | 'emerald'
}) {
  const [cityInput, setCityInput] = useState(city);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [worldCountries, setWorldCountries] = useState(COUNTRIES);
  const [remoteStates, setRemoteStates] = useState([]);
  const [loadingStates, setLoadingStates] = useState(false);
  const [remoteStateCities, setRemoteStateCities] = useState([]);
  const [worldSearchCities, setWorldSearchCities] = useState([]);
  const [lockedRemoteCity, setLockedRemoteCity] = useState(null);
  const wrapperRef = useRef(null);

  // Sync internal city input when parent changes externally
  useEffect(() => {
    setCityInput(city);
  }, [city]);

  // Hydrate all 250 countries from cached backend geo endpoint
  useEffect(() => {
    let active = true;
    API.getWorldCountries()
      .then((list) => {
        if (active && Array.isArray(list) && list.length > 0) setWorldCountries(list);
      })
      .catch(() => {});
    return () => { active = false; };
  }, []);

  // Load full state list for any country (instant local seed + backend merge for all 250 countries)
  useEffect(() => {
    if (!country) {
      setRemoteStates([]);
      setLoadingStates(false);
      return;
    }
    const localStates = Object.keys(GEO_DATA[country] || {});
    let active = true;
    if (localStates.length === 0) setLoadingStates(true);
    API.getWorldStates(country)
      .then((st) => {
        if (active) setRemoteStates(Array.isArray(st) ? st : []);
      })
      .catch(() => {
        if (active) setRemoteStates([]);
      })
      .finally(() => {
        if (active) setLoadingStates(false);
      });
    return () => { active = false; };
  }, [country]);

  // Available states for the selected country (instant local seed merged with full backend states)
  const availableStates = useMemo(() => {
    const local = Object.keys(GEO_DATA[country] || {});
    const merged = [];
    const seen = new Set();
    for (const s of [...local, ...remoteStates]) {
      const k = String(s || '').trim().toLowerCase();
      if (k && !seen.has(k)) {
        seen.add(k);
        merged.push(s);
      }
    }
    if (state && !seen.has(String(state).trim().toLowerCase())) {
      return [state, ...merged];
    }
    return merged;
  }, [country, remoteStates, state]);

  // Fetch full cities for selected country/state on demand (merged with instant core seed)
  useEffect(() => {
    const localCities = GEO_DATA[country]?.[state] || [];
    const q = (cityInput || '').trim();
    const isFullLocalState = country === 'India' && state === 'Tamil Nadu';
    const needsRemote =
      country &&
      (localCities.length === 0 ||
        (!isFullLocalState && (showSuggestions || q.length >= 2)) ||
        (showSuggestions && q.length >= 2 && !localCities.some(c => (c.name || '').toLowerCase().includes(q.toLowerCase()))));
    if (!needsRemote) {
      setRemoteStateCities([]);
      return;
    }
    const controller = new AbortController();
    const timer = setTimeout(() => {
      API.getWorldCities(country, state, q, 60, controller.signal)
        .then((cities) => {
          if (!controller.signal.aborted) setRemoteStateCities(Array.isArray(cities) ? cities : []);
        })
        .catch(() => {});
    }, q ? 140 : 20);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [country, state, cityInput, showSuggestions]);

  // When country changes, ensure state is valid (instant for 13 local countries, API-backed for other 237 countries)
  const handleCountryChange = async (e) => {
    const newCountry = e.target.value;
    setCountry(newCountry);
    setLockedRemoteCity(null);
    const countryObj = COUNTRIES.find(c => c.name === newCountry);
    const localStates = Object.keys(GEO_DATA[newCountry] || {});
    if (localStates.length > 0) {
      const nextState = (countryObj?.defaultState && localStates.includes(countryObj.defaultState))
        ? countryObj.defaultState
        : localStates[0];
      setState(nextState);
      setCity('');
      setCityInput('');
      if (onLocationChange) {
        onLocationChange({ country: newCountry, state: nextState, city: '', lat: null, lon: null });
      }
      return;
    }

    setState('');
    setCity('');
    setCityInput('');
    const meta = worldCountries.find(c => c.name === newCountry);
    if (onLocationChange) {
      onLocationChange({ country: newCountry, state: '', city: '', lat: meta?.lat ?? null, lon: meta?.lon ?? null, tz: meta?.tz || '+00:00' });
    }
    try {
      const states = await API.getWorldStates(newCountry);
      setRemoteStates(states);
      const nextState = states[0] || '';
      if (nextState) setState(nextState);
      const cities = await API.getWorldCities(newCountry, nextState, '', 40);
      setRemoteStateCities(cities);
      const firstCity = cities[0] || null;
      if (firstCity) {
        setCity(firstCity.name);
        setCityInput(firstCity.name);
        setLockedRemoteCity(firstCity);
        if (onLocationChange) {
          onLocationChange({
            country: newCountry,
            state: nextState || firstCity.state || '',
            city: firstCity.name,
            lat: firstCity.latDec ?? firstCity.lat,
            lon: firstCity.lonDec ?? firstCity.lon,
            tz: firstCity.tz || meta?.tz || '+00:00',
          });
        }
      }
    } catch {
      // ignore
    }
  };

  // When state changes
  const handleStateChange = (e) => {
    const newState = e.target.value;
    setState(newState);
    setCity('');
    setCityInput('');
    setLockedRemoteCity(null);
    if (onLocationChange) {
      onLocationChange({ country, state: newState, city: '', lat: null, lon: null });
    }
  };

  // Worldwide city search directly wired into the City / Town box (all 250 countries, 148,000+ cities)
  useEffect(() => {
    const q = (cityInput || '').trim();
    if (!showSuggestions || q.length < 2) {
      setWorldSearchCities([]);
      return;
    }
    const controller = new AbortController();
    const timer = setTimeout(() => {
      API.searchGlobalCities(q, 20, controller.signal)
        .then((res) => {
          if (!controller.signal.aborted && Array.isArray(res?.cities)) {
            setWorldSearchCities(res.cities);
          }
        })
        .catch(() => {});
    }, 160);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [cityInput, showSuggestions]);

  // 3-Tier City Suggestions inside City / Town:
  // 1) Current Country + State -> 2) Other States in Same Country -> 3) Worldwide Matches (250 Countries)
  const suggestions = useMemo(() => {
    const query = (cityInput || '').trim().toLowerCase();
    const stateCities = GEO_DATA[country]?.[state] || [];

    if (query.length < 1) {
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
      const key = `${String(item.name || '').toLowerCase()}|${String(item.otherState || item.state || state || '').toLowerCase()}|${String(item.country || country || '').toLowerCase()}`;
      if (seen.has(key)) return;
      seen.add(key);
      merged.push(item);
    };

    const combinedState = [...stateCities, ...remoteStateCities];
    if (combinedState.length > 0) {
      const startsInState = combinedState.filter(c => (c.name || '').toLowerCase().startsWith(query));
      const containsInState = combinedState.filter(c => !(c.name || '').toLowerCase().startsWith(query) && (c.name || '').toLowerCase().includes(query));
      [...startsInState, ...containsInState].slice(0, 25).forEach(pushUnique);
    }

    // Cross-state matches within the selected country
    const allStates = GEO_DATA[country] || {};
    let crossCount = 0;
    for (const [stName, cities] of Object.entries(allStates)) {
      if (stName === state) continue;
      for (const c of cities) {
        const low = (c.name || '').toLowerCase();
        if (low.startsWith(query) || low.includes(query)) {
          pushUnique({ ...c, otherState: stName, country });
          crossCount++;
          if (crossCount >= 15) break;
        }
      }
      if (crossCount >= 15) break;
    }

    // Worldwide matches across all 250 countries (auto-fills Country, State, Lat/Lon & UTC)
    for (const wc of worldSearchCities) {
      const isDifferentCountry = wc.country && wc.country.toLowerCase() !== (country || '').toLowerCase();
      const isDifferentState = wc.state && wc.state.toLowerCase() !== (state || '').toLowerCase();
      pushUnique({
        ...wc,
        otherState: isDifferentState ? wc.state : undefined,
        isWorldwide: Boolean(isDifferentCountry),
      });
      if (merged.length >= 45) break;
    }

    return merged;
  }, [country, state, cityInput, remoteStateCities, worldSearchCities]);

  // Live coordinate verification status for the currently typed city
  const matchedCityObj = useMemo(() => {
    const q = (cityInput || '').trim();
    if (!q) return null;
    const low = q.toLowerCase();
    const localExact = resolveExactCity(q, country, state);
    if (localExact) return localExact;
    if (lockedRemoteCity && (lockedRemoteCity.name || '').toLowerCase() === low) {
      return {
        ...lockedRemoteCity,
        latDec: lockedRemoteCity.latDec !== undefined ? lockedRemoteCity.latDec : Number(lockedRemoteCity.lat),
        lonDec: lockedRemoteCity.lonDec !== undefined ? lockedRemoteCity.lonDec : Number(lockedRemoteCity.lon),
      };
    }
    const remoteExact =
      remoteStateCities.find((c) => (c.name || '').toLowerCase() === low) ||
      worldSearchCities.find((c) => (c.name || '').toLowerCase() === low);
    if (remoteExact) {
      return {
        ...remoteExact,
        latDec: remoteExact.latDec !== undefined ? remoteExact.latDec : Number(remoteExact.lat),
        lonDec: remoteExact.lonDec !== undefined ? remoteExact.lonDec : Number(remoteExact.lon),
      };
    }
    return null;
  }, [cityInput, country, state, lockedRemoteCity, remoteStateCities, worldSearchCities]);

  // Handle selecting a city from suggestions or global search
  const handleSelectSuggestion = (item) => {
    const selectedCity = item.name;
    const nextState = item.otherState || item.state || state;
    const nextCountry = item.country || country;
    const latNum = item.latDec !== undefined ? Number(item.latDec) : Number(item.lat);
    const lonNum = item.lonDec !== undefined ? Number(item.lonDec) : Number(item.lon);
    const tzVal = item.tz || (item.tzLabel ? String(item.tzLabel).replace(/^UTC/i, '') : '+05:30');

    if (nextCountry && nextCountry !== country && setCountry) setCountry(nextCountry);
    if (nextState !== undefined && nextState !== state && setState) setState(nextState);
    setCity(selectedCity);
    setCityInput(selectedCity);
    setLockedRemoteCity({ ...item, latDec: latNum, lonDec: lonNum, tz: tzVal });
    rememberGeoCity({ ...item, name: selectedCity, state: nextState, country: nextCountry, latDec: latNum, lonDec: lonNum, tz: tzVal });
    setShowSuggestions(false);

    if (onLocationChange) {
      onLocationChange({
        country: nextCountry,
        state: nextState,
        city: selectedCity,
        lat: Number.isFinite(latNum) ? latNum : item.lat,
        lon: Number.isFinite(lonNum) ? lonNum : item.lon,
        tz: tzVal
      });
    }
  };

  // Auto-lock exact city match on blur / outside click so users never accidentally leave coordinates empty
  const tryAutoLockCity = () => {
    const q = (cityInput || '').trim();
    if (!q) return;
    const low = q.toLowerCase();
    const exact =
      resolveExactCity(q, country, state) ||
      remoteStateCities.find((c) => (c.name || '').toLowerCase() === low) ||
      worldSearchCities.find((c) => (c.name || '').toLowerCase() === low);
    if (exact) {
      handleSelectSuggestion(exact);
    }
  };

  // Close dropdown on outside click (and auto-lock if exact match typed)
  useEffect(() => {
    function handleClickOutside(e) {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target)) {
        setShowSuggestions(false);
        tryAutoLockCity();
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [cityInput, country, state, remoteStateCities, worldSearchCities]);

  const borderFocusClass =
    theme === 'indigo'
      ? 'focus:border-indigo-500'
      : theme === 'emerald'
      ? 'focus:border-emerald-500'
      : 'focus:border-amber-500';

  const accentColorClass =
    theme === 'indigo'
      ? 'text-indigo-600'
      : theme === 'emerald'
      ? 'text-emerald-600'
      : 'text-amber-600';

  return (
    <div ref={wrapperRef} className="space-y-2.5">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
        {/* 1. Country Selection (All 250 Countries) */}
        <div>
          <label className="text-slate-700 dark:text-stone-300 font-bold block mb-1 flex items-center gap-1">
            <Globe className={`w-3.5 h-3.5 ${accentColorClass}`} /> {labelCountry}
            <span className="text-[10px] font-semibold text-slate-400">({worldCountries.length})</span>
          </label>
          <select
            value={country}
            onChange={handleCountryChange}
            required={required}
            className={`w-full bg-slate-50 dark:bg-stone-900/70 border border-slate-300 dark:border-stone-600 rounded-xl px-2.5 py-2 text-slate-900 dark:text-stone-100 font-medium focus:outline-none ${borderFocusClass}`}
          >
            {country && !worldCountries.some(c => c.name === country) && (
              <option value={country}>{country}</option>
            )}
            {worldCountries.some(c => c.isPinned) ? (
              <>
                <optgroup label="Popular Countries">
                  {worldCountries.filter(c => c.isPinned).map(c => (
                    <option key={`pin-${c.code}`} value={c.name}>{c.name}</option>
                  ))}
                </optgroup>
                <optgroup label="All Countries Worldwide (A–Z)">
                  {worldCountries.filter(c => !c.isPinned).map(c => (
                    <option key={c.code} value={c.name}>{c.name}</option>
                  ))}
                </optgroup>
              </>
            ) : (
              worldCountries.map(c => (
                <option key={c.code} value={c.name}>
                  {c.name}
                </option>
              ))
            )}
          </select>
        </div>

        {/* 2. State / Province Selection */}
        <div>
          <label className="text-slate-700 dark:text-stone-300 font-bold block mb-1 flex items-center gap-1">
            <Building className={`w-3.5 h-3.5 ${accentColorClass}`} /> {labelState}
            {loadingStates && <span className="text-[10px] text-amber-600">Loading...</span>}
          </label>
          {availableStates.length > 0 || loadingStates ? (
            <select
              value={state}
              onChange={handleStateChange}
              required={required}
              disabled={loadingStates && availableStates.length === 0}
              className={`w-full bg-slate-50 dark:bg-stone-900/70 border border-slate-300 dark:border-stone-600 rounded-xl px-2.5 py-2 text-slate-900 dark:text-stone-100 font-medium focus:outline-none ${borderFocusClass}`}
            >
              {loadingStates && availableStates.length === 0 ? (
                <option value="">Loading states...</option>
              ) : (
                availableStates.map(st => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))
              )}
            </select>
          ) : (
            <select
              value={state}
              onChange={handleStateChange}
              className={`w-full bg-slate-50 dark:bg-stone-900/70 border border-slate-300 dark:border-stone-600 rounded-xl px-2.5 py-2 text-slate-900 dark:text-stone-100 font-medium focus:outline-none ${borderFocusClass}`}
            >
              <option value="">All Regions / Cities</option>
              {state && <option value={state}>{state}</option>}
            </select>
          )}
        </div>

        {/* 3. City / Birth Place with Instant 1-Letter Auto-Suggestions */}
        <div className="relative">
          <label className="text-slate-700 dark:text-stone-300 font-bold block mb-1 flex items-center gap-1">
            <MapPin className={`w-3.5 h-3.5 ${accentColorClass}`} /> {labelCity}
          </label>
          <input
            type="text"
            value={cityInput}
            onChange={(e) => {
              const val = e.target.value;
              setCityInput(val);
              setCity(val);
              setShowSuggestions(true);
              const lowVal = val.trim().toLowerCase();
              const exact =
                resolveExactCity(val, country, state) ||
                remoteStateCities.find((c) => (c.name || '').toLowerCase() === lowVal) ||
                worldSearchCities.find((c) => (c.name || '').toLowerCase() === lowVal);
              if (exact && onLocationChange) {
                setLockedRemoteCity(exact);
                onLocationChange({
                  country: exact.country || country,
                  state: exact.state || state,
                  city: exact.name,
                  lat: exact.latDec !== undefined ? exact.latDec : exact.lat,
                  lon: exact.lonDec !== undefined ? exact.lonDec : exact.lon,
                  tz: exact.tz || '+05:30'
                });
              }
            }}
            onBlur={() => {
              setTimeout(() => {
                tryAutoLockCity();
              }, 140);
            }}
            onKeyDown={(e) => {
              if ((e.key === 'Enter' || e.key === 'Tab') && showSuggestions && suggestions.length > 0) {
                const lowVal = cityInput.trim().toLowerCase();
                const exact =
                  resolveExactCity(cityInput, country, state) ||
                  remoteStateCities.find((c) => (c.name || '').toLowerCase() === lowVal) ||
                  worldSearchCities.find((c) => (c.name || '').toLowerCase() === lowVal);
                handleSelectSuggestion(exact || suggestions[0]);
                if (e.key === 'Enter') e.preventDefault();
              }
            }}
            onFocus={() => setShowSuggestions(true)}
            placeholder={cityPlaceholder}
            required={required}
            autoComplete="off"
            className={`w-full bg-slate-50 dark:bg-stone-900/70 border rounded-xl px-3 py-2 text-slate-900 dark:text-stone-100 font-medium focus:outline-none ${
              showCoordBadge && cityInput.trim() && !matchedCityObj
                ? 'border-amber-500 dark:border-amber-500'
                : 'border-slate-300 dark:border-stone-600'
            } ${borderFocusClass}`}
          />

          {/* Live Coordinate Verification Badge */}
          {showCoordBadge && cityInput.trim().length > 0 && (
            matchedCityObj ? (
              <div className="mt-1 flex items-center gap-1 text-[10px] font-bold text-emerald-700 dark:text-emerald-400">
                <CheckCircle2 className="w-3 h-3 shrink-0" />
                <span className="truncate">
                  {matchedCityObj.name} ({Math.abs(matchedCityObj.latDec).toFixed(2)}°{matchedCityObj.latDec >= 0 ? 'N' : 'S'}, {Math.abs(matchedCityObj.lonDec).toFixed(2)}°{matchedCityObj.lonDec >= 0 ? 'E' : 'W'})
                </span>
              </div>
            ) : (
              <div className="mt-1 flex items-center gap-1 text-[10px] font-bold text-amber-700 dark:text-amber-400">
                <AlertTriangle className="w-3 h-3 shrink-0" />
                <span>Select a city from the list to lock exact Lat/Lon</span>
              </div>
            )
          )}

          {/* Instant Auto-Suggestion Dropdown Popup */}
          {showSuggestions && suggestions.length > 0 && (
            <div className="absolute left-0 right-0 top-full mt-1 bg-white dark:bg-[#1E1815] border border-slate-300 dark:border-stone-600 rounded-xl shadow-xl z-40 max-h-56 overflow-y-auto divide-y divide-slate-100 dark:divide-stone-800 animate-in fade-in zoom-in-95 duration-100">
              <div className="p-1.5 bg-slate-50 dark:bg-stone-900/70 text-[10px] text-slate-500 dark:text-stone-400 font-bold uppercase tracking-wider flex items-center justify-between border-b border-slate-200 dark:border-stone-700">
                <span>{matchingCitiesLabel} ({suggestions.length})</span>
                <span className="text-[9px] text-slate-400">{clickToSelectLabel}</span>
              </div>
              {suggestions.map((item, idx) => {
                const isSelected = city.toLowerCase() === item.name.toLowerCase() && (!item.country || item.country === country);
                const latNum = item.latDec !== undefined ? Number(item.latDec) : Number(item.lat);
                const subRegion = item.isWorldwide
                  ? [item.state, item.country].filter(Boolean).join(', ')
                  : (item.otherState || '');
                return (
                  <button
                    key={`${item.name}-${item.state || ''}-${item.country || ''}-${idx}`}
                    type="button"
                    onClick={() => handleSelectSuggestion(item)}
                    className={`w-full text-left px-3 py-2 text-xs flex items-center justify-between gap-2 hover:bg-slate-100 dark:hover:bg-stone-800 transition-colors cursor-pointer ${
                      isSelected ? 'bg-amber-50/70 dark:bg-amber-950/30 text-slate-950 dark:text-stone-50 font-bold' : 'text-slate-800 dark:text-stone-200'
                    }`}
                  >
                    <div className="flex items-center gap-1.5 min-w-0">
                      {item.isWorldwide ? (
                        <Globe className={`w-3.5 h-3.5 ${accentColorClass} shrink-0`} />
                      ) : (
                        <MapPin className={`w-3.5 h-3.5 ${accentColorClass} shrink-0`} />
                      )}
                      <span className="font-semibold truncate">{item.name}</span>
                      {subRegion && (
                        <span className={`text-[10px] truncate ${item.isWorldwide ? 'text-indigo-700 dark:text-amber-300 font-semibold' : 'text-slate-400 font-normal'}`}>
                          ({subRegion})
                        </span>
                      )}
                    </div>
                    {Number.isFinite(latNum) && (
                      <span className="text-[10px] font-mono text-slate-400 shrink-0">
                        {Math.abs(latNum).toFixed(2)}°{latNum >= 0 ? 'N' : 'S'}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
