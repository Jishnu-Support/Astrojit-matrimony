import React, { useState, useMemo, useEffect } from 'react';
import { Check, Plus, X } from 'lucide-react';
import { getOptionLabel, getOptionValue } from '../utils/matrimonyOptions';

const OTHER_SENTINEL = '__OTHER__';

/**
 * Flatten either flat option arrays or grouped [{ groupEn, groupTa, items }] option arrays.
 */
function flattenOptions(options = []) {
  const flat = [];
  for (const item of options) {
    if (item && Array.isArray(item.items)) {
      for (const sub of item.items) flat.push(sub);
    } else if (item != null) {
      flat.push(item);
    }
  }
  return flat;
}

/**
 * Standardized Select-from-List control with optional "Other (Specify)" inline fallback.
 * - Backward-compatible with existing saved profiles whose value is not in the preset list.
 * - Supports flat lists AND <optgroup> grouped lists.
 */
export function SelectOrOther({
  value = '',
  onChange,
  options = [],
  lang = 'en',
  placeholder = 'Select...',
  allowOther = true,
  otherLabel,
  otherPlaceholder = 'Specify...',
  required = false,
  className = '',
  disabled = false,
}) {
  const flat = useMemo(() => flattenOptions(options), [options]);

  const matchedOption = useMemo(() => {
    const raw = String(value ?? '').trim();
    if (!raw) return null;
    const low = raw.toLowerCase();
    return flat.find((o) => getOptionValue(o).toLowerCase() === low) || null;
  }, [flat, value]);

  const [isOtherMode, setIsOtherMode] = useState(() => {
    const raw = String(value ?? '').trim();
    return Boolean(allowOther && raw && !matchedOption);
  });

  useEffect(() => {
    const raw = String(value ?? '').trim();
    if (!raw) return;
    if (matchedOption) {
      setIsOtherMode(false);
    } else if (allowOther) {
      setIsOtherMode(true);
    }
  }, [value, matchedOption, allowOther]);

  const selectValue = isOtherMode
    ? OTHER_SENTINEL
    : matchedOption
    ? getOptionValue(matchedOption)
    : '';

  const resolvedOtherLabel =
    otherLabel ||
    (lang === 'ta'
      ? 'மற்றவை (குறிப்பிடுக)...'
      : lang === 'kn'
      ? 'ಇತರೆ (ನಮೂದಿಸಿ)...'
      : lang === 'hi'
      ? 'अन्य (लिखें)...'
      : 'Other (Specify)...');

  const isGrouped = options.length > 0 && Array.isArray(options[0]?.items);

  return (
    <div className="space-y-1.5">
      <select
        value={selectValue}
        disabled={disabled}
        required={required && !isOtherMode}
        onChange={(e) => {
          const picked = e.target.value;
          if (picked === OTHER_SENTINEL) {
            setIsOtherMode(true);
            if (matchedOption) onChange('');
          } else {
            setIsOtherMode(false);
            onChange(picked);
          }
        }}
        className={
          className ||
          'w-full px-3 py-2 border border-slate-200 dark:border-stone-700 rounded-xl text-xs bg-white dark:bg-[#1E1815] text-slate-800 dark:text-stone-200 font-medium focus:ring-2 focus:ring-rose-400'
        }
      >
        <option value="">{placeholder}</option>
        {isGrouped
          ? options.map((grp, gi) => (
              <optgroup
                key={gi}
                label={lang === 'ta' ? grp.groupTa || grp.groupEn : grp.groupEn}
              >
                {grp.items.map((opt) => {
                  const val = getOptionValue(opt);
                  return (
                    <option key={val} value={val}>
                      {getOptionLabel(opt, lang)}
                    </option>
                  );
                })}
              </optgroup>
            ))
          : options.map((opt) => {
              const val = getOptionValue(opt);
              return (
                <option key={val} value={val}>
                  {getOptionLabel(opt, lang)}
                </option>
              );
            })}
        {allowOther && <option value={OTHER_SENTINEL}>{resolvedOtherLabel}</option>}
      </select>

      {allowOther && isOtherMode && (
        <div className="relative">
          <input
            type="text"
            value={value || ''}
            required={required}
            disabled={disabled}
            placeholder={otherPlaceholder}
            onChange={(e) => onChange(e.target.value)}
            className="w-full px-3 py-1.5 pr-8 border border-rose-300 dark:border-rose-800/70 rounded-xl text-xs bg-rose-50/40 dark:bg-stone-900/70 text-slate-800 dark:text-stone-200 font-medium focus:ring-2 focus:ring-rose-400"
          />
          <button
            type="button"
            onClick={() => {
              setIsOtherMode(false);
              onChange('');
            }}
            title={lang === 'ta' ? 'பட்டியலுக்குத் திரும்பு' : 'Back to list'}
            className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-rose-600 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}
    </div>
  );
}

/**
 * Multi-Select Chip Picker (stores & reads clean comma-separated strings for backend compatibility).
 */
export function MultiSelectChips({
  value = '',
  onChange,
  options = [],
  lang = 'en',
  allowCustom = true,
  customPlaceholder = 'Add other...',
  accent = 'rose',
  compact = false,
  formatLabel,
}) {
  const [customDraft, setCustomDraft] = useState('');

  const selectedList = useMemo(() => {
    if (Array.isArray(value)) {
      return value.map((v) => String(v || '').trim()).filter(Boolean);
    }
    return String(value || '')
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
  }, [value]);

  const selectedLowerSet = useMemo(
    () => new Set(selectedList.map((s) => s.toLowerCase())),
    [selectedList]
  );

  const optionValueLowerSet = useMemo(
    () => new Set(options.map((o) => getOptionValue(o).toLowerCase())),
    [options]
  );

  const customSelected = useMemo(
    () => selectedList.filter((s) => !optionValueLowerSet.has(s.toLowerCase())),
    [selectedList, optionValueLowerSet]
  );

  const toggleItem = (val) => {
    const low = val.toLowerCase();
    let next;
    if (selectedLowerSet.has(low)) {
      next = selectedList.filter((s) => s.toLowerCase() !== low);
    } else {
      next = [...selectedList, val];
    }
    onChange(next.join(', '));
  };

  const handleAddCustom = () => {
    const trimmed = customDraft.trim();
    if (!trimmed) return;
    if (!selectedLowerSet.has(trimmed.toLowerCase())) {
      onChange([...selectedList, trimmed].join(', '));
    }
    setCustomDraft('');
  };

  const activeClasses =
    accent === 'violet'
      ? 'bg-violet-600 text-white border-violet-600'
      : accent === 'emerald'
      ? 'bg-emerald-600 text-white border-emerald-600'
      : accent === 'amber'
      ? 'bg-amber-600 text-white border-amber-600'
      : accent === 'indigo'
      ? 'bg-indigo-600 text-white border-indigo-600'
      : 'bg-rose-600 text-white border-rose-600';

  return (
    <div className="space-y-2 p-2.5 rounded-xl border border-slate-200 dark:border-stone-700 bg-white dark:bg-[#1E1815]">
      <div className="flex flex-wrap gap-1.5 max-h-32 overflow-y-auto pr-1">
        {options.map((opt) => {
          const val = getOptionValue(opt);
          const lbl = formatLabel ? formatLabel(val) : getOptionLabel(opt, lang);
          const active = selectedLowerSet.has(val.toLowerCase());
          return (
            <button
              key={val}
              type="button"
              onClick={() => toggleItem(val)}
              className={`inline-flex items-center gap-1 rounded-lg border transition-all cursor-pointer font-semibold ${
                compact ? 'px-2 py-0.5 text-[10.5px]' : 'px-2.5 py-1 text-[11px]'
              } ${
                active
                  ? activeClasses
                  : 'bg-slate-50 dark:bg-stone-900/70 text-slate-700 dark:text-stone-300 border-slate-200 dark:border-stone-700 hover:border-rose-300'
              }`}
            >
              {active && <Check className="w-3 h-3 shrink-0" />}
              <span>{lbl}</span>
            </button>
          );
        })}

        {customSelected.map((cs) => (
          <button
            key={`custom-${cs}`}
            type="button"
            onClick={() => toggleItem(cs)}
            className={`inline-flex items-center gap-1 rounded-lg border transition-all cursor-pointer font-semibold ${
              compact ? 'px-2 py-0.5 text-[10.5px]' : 'px-2.5 py-1 text-[11px]'
            } ${activeClasses}`}
          >
            <span>{cs}</span>
            <X className="w-3 h-3 shrink-0" />
          </button>
        ))}
      </div>

      {allowCustom && (
        <div className="flex items-center gap-1.5 pt-1 border-t border-slate-100 dark:border-stone-800">
          <input
            type="text"
            value={customDraft}
            onChange={(e) => setCustomDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                handleAddCustom();
              }
            }}
            placeholder={customPlaceholder}
            className="flex-1 px-2.5 py-1 border border-slate-200 dark:border-stone-700 rounded-lg text-[11px] bg-slate-50/70 dark:bg-stone-900/60 text-slate-800 dark:text-stone-200 focus:ring-1 focus:ring-rose-400"
          />
          <button
            type="button"
            onClick={handleAddCustom}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-900 dark:bg-stone-700 dark:hover:bg-stone-600 text-white text-[11px] font-bold cursor-pointer"
          >
            <Plus className="w-3 h-3" />
            <span>{lang === 'ta' ? 'சேர்' : 'Add'}</span>
          </button>
        </div>
      )}
    </div>
  );
}
