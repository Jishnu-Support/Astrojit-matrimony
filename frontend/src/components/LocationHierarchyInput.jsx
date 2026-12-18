import React, { useState, useEffect, useRef, useMemo } from 'react';
import { Globe, MapPin, Building, CheckCircle2, AlertTriangle } from 'lucide-react';
import { COUNTRIES, GEO_DATA, resolveExactCity } from '../data/geoCoordinates';

export default function LocationHierarchyInput({
  labelCountry = 'Country *',
  labelState = 'State / Province *',
  labelCity = 'City / Town *',
  placeholderState = 'State or Province',
  cityPlaceholder = 'Type city name (e.g. S, C, M...)',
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
  theme = 'amber' // 'amber' | 'indigo' | 'emerald'
}) {
  const [cityInput, setCityInput] = useState(city);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const wrapperRef = useRef(null);

  // Sync internal city input when parent changes externally
  useEffect(() => {
    setCityInput(city);
  }, [city]);

  // Available states for the selected country
  const availableStates = useMemo(() => {
    const states = Object.keys(GEO_DATA[country] || {});
    return states;
  }, [country]);

  // When country changes, ensure state is valid
  const handleCountryChange = (e) => {
    const newCountry = e.target.value;
    setCountry(newCountry);
    const countryObj = COUNTRIES.find(c => c.name === newCountry);
    const nextStates = Object.keys(GEO_DATA[newCountry] || {});
    const nextState = countryObj?.defaultState || nextStates[0] || '';
    setState(nextState);
    setCity('');
    setCityInput('');
    if (onLocationChange) {
      onLocationChange({ country: newCountry, state: nextState, city: '', lat: null, lon: null });
    }
  };

  // When state changes
  const handleStateChange = (e) => {
    const newState = e.target.value;
    setState(newState);
    setCity('');
    setCityInput('');
    if (onLocationChange) {
      onLocationChange({ country, state: newState, city: '', lat: null, lon: null });
    }
  };

  // Filter city suggestions based on user input (starting from 1 letter!)
  // Includes smart cross-state fallback if no match is found in the currently selected state
  const suggestions = useMemo(() => {
    const query = (cityInput || '').trim().toLowerCase();
    if (query.length < 1) return [];

    const stateCities = GEO_DATA[country]?.[state] || [];
    const startsInState = stateCities.filter(c => c.name.toLowerCase().startsWith(query));
    const containsInState = stateCities.filter(c => !c.name.toLowerCase().startsWith(query) && c.name.toLowerCase().includes(query));
    const inState = [...startsInState, ...containsInState];
    if (inState.length > 0) return inState.slice(0, 30);

    // Cross-state smart fallback within the selected country
    const otherHits = [];
    const allStates = GEO_DATA[country] || {};
    for (const [stName, cities] of Object.entries(allStates)) {
      if (stName === state) continue;
      for (const c of cities) {
        const low = (c.name || '').toLowerCase();
        if (low.startsWith(query) || low.includes(query)) {
          otherHits.push({ ...c, otherState: stName });
          if (otherHits.length >= 25) break;
        }
      }
      if (otherHits.length >= 25) break;
    }
    return otherHits;
  }, [country, state, cityInput]);

  // Live coordinate verification status for the currently typed city
  const matchedCityObj = useMemo(() => {
    if (!cityInput || !cityInput.trim()) return null;
    return resolveExactCity(cityInput, country, state);
  }, [cityInput, country, state]);

  // Handle selecting a city from suggestions
  const handleSelectSuggestion = (item) => {
    const selectedCity = item.name;
    const nextState = item.otherState || item.state || state;
    const nextCountry = item.country || country;

    if (nextCountry !== country && setCountry) setCountry(nextCountry);
    if (nextState !== state && setState) setState(nextState);
    setCity(selectedCity);
    setCityInput(selectedCity);
    setShowSuggestions(false);

    if (onLocationChange) {
      onLocationChange({
        country: nextCountry,
        state: nextState,
        city: selectedCity,
        lat: item.latDec !== undefined ? item.latDec : item.lat,
        lon: item.lonDec !== undefined ? item.lonDec : item.lon,
        tz: item.tz || '+05:30'
      });
    }
  };

  // Auto-lock exact city match on blur / outside click so users never accidentally leave coordinates empty
  const tryAutoLockCity = () => {
    const q = (cityInput || '').trim();
    if (!q) return;
    const exact = resolveExactCity(q, country, state);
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
  }, [cityInput, country, state]);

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
        {/* 1. Country Selection */}
        <div>
          <label className="text-slate-700 dark:text-stone-300 font-bold block mb-1 flex items-center gap-1">
            <Globe className={`w-3.5 h-3.5 ${accentColorClass}`} /> {labelCountry}
          </label>
          <select
            value={country}
            onChange={handleCountryChange}
            required={required}
            className={`w-full bg-slate-50 dark:bg-stone-900/70 border border-slate-300 dark:border-stone-600 rounded-xl px-2.5 py-2 text-slate-900 dark:text-stone-100 font-medium focus:outline-none ${borderFocusClass}`}
          >
            {COUNTRIES.map(c => (
              <option key={c.code} value={c.name}>
                {c.name}
              </option>
            ))}
          </select>
        </div>

        {/* 2. State / Province Selection */}
        <div>
          <label className="text-slate-700 dark:text-stone-300 font-bold block mb-1 flex items-center gap-1">
            <Building className={`w-3.5 h-3.5 ${accentColorClass}`} /> {labelState}
          </label>
          {availableStates.length > 0 ? (
            <select
              value={state}
              onChange={handleStateChange}
              required={required}
              className={`w-full bg-slate-50 dark:bg-stone-900/70 border border-slate-300 dark:border-stone-600 rounded-xl px-2.5 py-2 text-slate-900 dark:text-stone-100 font-medium focus:outline-none ${borderFocusClass}`}
            >
              {availableStates.map(st => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>
          ) : (
            <input
              type="text"
              value={state}
              onChange={handleStateChange}
              placeholder={placeholderState}
              required={required}
              className={`w-full bg-slate-50 dark:bg-stone-900/70 border border-slate-300 dark:border-stone-600 rounded-xl px-3 py-2 text-slate-900 dark:text-stone-100 font-medium focus:outline-none ${borderFocusClass}`}
            />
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
              const exact = resolveExactCity(val, country, state);
              if (exact && onLocationChange) {
                onLocationChange({
                  country: exact.country || country,
                  state: exact.state || state,
                  city: exact.name,
                  lat: exact.latDec,
                  lon: exact.lonDec,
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
                const exact = resolveExactCity(cityInput, country, state);
                handleSelectSuggestion(exact || suggestions[0]);
                if (e.key === 'Enter') e.preventDefault();
              }
            }}
            onFocus={() => {
              if (cityInput.trim().length >= 1) setShowSuggestions(true);
            }}
            placeholder={cityPlaceholder}
            required={required}
            autoComplete="off"
            className={`w-full bg-slate-50 dark:bg-stone-900/70 border rounded-xl px-3 py-2 text-slate-900 dark:text-stone-100 font-medium focus:outline-none ${
              cityInput.trim() && !matchedCityObj
                ? 'border-amber-500 dark:border-amber-500'
                : 'border-slate-300 dark:border-stone-600'
            } ${borderFocusClass}`}
          />

          {/* Live Coordinate Verification Badge */}
          {cityInput.trim().length > 0 && (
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
            <div className="absolute left-0 right-0 top-full mt-1 bg-white dark:bg-[#1E1815] border border-slate-300 dark:border-stone-600 rounded-xl shadow-xl z-20 max-h-56 overflow-y-auto divide-y divide-slate-100 dark:divide-stone-800 animate-in fade-in zoom-in-95 duration-100">
              <div className="p-1.5 bg-slate-50 dark:bg-stone-900/70 text-[10px] text-slate-500 dark:text-stone-400 font-bold uppercase tracking-wider flex items-center justify-between border-b border-slate-200 dark:border-stone-700">
                <span>{matchingCitiesLabel} ({suggestions.length})</span>
                <span className="text-[9px] text-slate-400">{clickToSelectLabel}</span>
              </div>
              {suggestions.map((item, idx) => {
                const isSelected = city.toLowerCase() === item.name.toLowerCase();
                return (
                  <button
                    key={`${item.name}-${idx}`}
                    type="button"
                    onClick={() => handleSelectSuggestion(item)}
                    className={`w-full text-left px-3 py-2 text-xs flex items-center justify-between hover:bg-slate-100 dark:hover:bg-stone-800 transition-colors cursor-pointer ${
                      isSelected ? 'bg-amber-50/70 dark:bg-amber-950/30 text-slate-950 dark:text-stone-50 font-bold' : 'text-slate-800 dark:text-stone-200'
                    }`}
                  >
                    <div className="flex items-center gap-1.5">
                      <MapPin className={`w-3.5 h-3.5 ${accentColorClass} shrink-0`} />
                      <span className="font-semibold">{item.name}</span>
                      {item.otherState && (
                        <span className="text-[10px] text-slate-400 font-normal">
                          ({item.otherState})
                        </span>
                      )}
                    </div>
                    {item.lat && item.lon && (
                      <span className="text-[10px] font-mono text-slate-400">
                        {typeof item.lat === 'number' ? `${item.lat.toFixed(2)}°N` : item.lat}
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
