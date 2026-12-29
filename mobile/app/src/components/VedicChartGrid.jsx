import React from 'react';
import { useLang } from '@shared/i18n';
import { SOUTH_INDIAN_GRID, RASI_SHORT_EN, RASI_SHORT_TA } from '../data/mobileData';

const PLANET_COLORS = {
  lagna: '#7A1A22',
  sun: '#D97706',
  moon: '#2563EB',
  mars: '#DC2626',
  mercury: '#059669',
  jupiter: '#B45309',
  venus: '#DB2777',
  saturn: '#334155',
  rahu: '#6D28D9',
  ketu: '#7C2D12',
  mandi: '#475569',
};

function getPlanetColor(idOrLabel) {
  const key = String(idOrLabel || '').toLowerCase();
  for (const [k, color] of Object.entries(PLANET_COLORS)) {
    if (key.includes(k) || key.startsWith(k.slice(0, 3))) return color;
  }
  return '#44403C';
}

/**
 * Authentic South Indian 4x4 Vedic Chart Grid for Mobile.
 * Supports:
 *  - thirukanithaEngine chart arrays: [{ rasi: 0..11, occupants: [{ id, isLagna, isRetrograde, labelEn, labelTa }] }]
 *  - Sarvashtakavarga Bindu chart mode via `binduValues` (Array(12) of numbers/strings)
 */
export default function VedicChartGrid({
  title = 'Rasi (D1)',
  subtitle = 'South Indian',
  chartData,
  binduValues = null,
  lagnaRasi = -1,
  lang: langProp,
}) {
  const { lang: ctxLang, tr } = useLang();
  const lang = langProp || ctxLang || 'en';
  const buckets = Array.from({ length: 12 }, () => []);
  let detectedLagna = lagnaRasi;

  if (Array.isArray(chartData)) {
    chartData.forEach((cell, idx) => {
      // Standard thirukanithaEngine format: { rasi: 0..11, occupants: [...] }
      if (cell && typeof cell === 'object' && Array.isArray(cell.occupants)) {
        const signIdx = typeof cell.rasi === 'number' ? cell.rasi : idx;
        if (signIdx >= 0 && signIdx < 12) {
          cell.occupants.forEach((occ) => {
            if (occ.isLagna) detectedLagna = signIdx;
            const text = lang === 'ta'
              ? (occ.labelTa || occ.labelEn || occ.id || '')
              : (occ.labelEn || occ.labelTa || occ.id || '');
            if (text) {
              buckets[signIdx].push({
                id: occ.id || text,
                text: occ.isRetrograde ? `${text}(R)` : text,
                isLagna: Boolean(occ.isLagna),
              });
            }
          });
        }
      } else if (Array.isArray(cell)) {
        cell.forEach((item) => {
          const text = typeof item === 'string'
            ? item
            : (lang === 'ta' ? (item.labelTa || item.ta || item.labelEn || '') : (item.labelEn || item.en || ''));
          if (text) buckets[idx].push({ id: item?.id || text, text, isLagna: Boolean(item?.isLagna) });
        });
      }
    });
  }

  return (
    <div className="bg-[#FFFDF8] border-2 border-[#7A1A22]/80 rounded-2xl overflow-hidden shadow-sm">
      <div className="grid grid-cols-4 grid-rows-4 aspect-square">
        {SOUTH_INDIAN_GRID.map((signIdx, cellIdx) => {
          if (cellIdx === 5) {
            return (
              <div
                key="center"
                className="col-span-2 row-span-2 bg-gradient-to-br from-[#FAF3E3] to-[#FFFDF8] border border-[#D9A94E]/55 flex flex-col items-center justify-center p-2 text-center"
              >
                <img src="/astrojit-emblem.webp" alt="Astrojit" className="w-8 h-8 opacity-25 mb-1" />
                <div className="text-[13px] font-black text-[#7A1A22] tracking-wide leading-tight">
                  {title}
                </div>
                <div className="text-[10px] font-bold text-amber-800/80 mt-0.5">
                  {subtitle}
                </div>
              </div>
            );
          }
          if (cellIdx === 6 || cellIdx === 9 || cellIdx === 10) return null;

          const isLagna = signIdx === detectedLagna;
          const items = buckets[signIdx] || [];
          const signLabel = lang === 'ta' ? RASI_SHORT_TA[signIdx] : RASI_SHORT_EN[signIdx];
          const bindu = Array.isArray(binduValues) ? Number(binduValues[signIdx]) : null;

          return (
            <div
              key={cellIdx}
              className={`relative border border-[#D9A94E]/55 p-1.5 flex flex-col justify-between overflow-hidden ${
                bindu !== null
                  ? bindu >= 30
                    ? 'bg-emerald-50/90'
                    : bindu >= 28
                    ? 'bg-amber-50/70'
                    : 'bg-rose-50/65'
                  : isLagna
                  ? 'bg-[#7A1A22]/[0.08]'
                  : 'bg-white/90'
              }`}
            >
              <div className="flex items-center justify-between gap-0.5">
                <span className="text-[8.5px] font-extrabold uppercase tracking-wider text-stone-400">
                  {signLabel}
                </span>
                {isLagna && (
                  <span className="text-[7.5px] font-black px-1 py-0.2 rounded bg-[#7A1A22] text-[#F6E2B3]">
                    {lang === 'ta' ? 'லக்' : 'ASC'}
                  </span>
                )}
              </div>

              {bindu !== null ? (
                <div className="my-auto text-center">
                  <div className={`text-xl font-black leading-none ${
                    bindu >= 30 ? 'text-emerald-700' : bindu >= 28 ? 'text-amber-800' : 'text-rose-700'
                  }`}>
                    {bindu}
                  </div>
                  <div className="text-[8px] font-bold text-stone-500 mt-0.5">
                    {bindu >= 30 ? tr('Strong', 'வலிமை') : bindu >= 28 ? tr('Good', 'சமம்') : tr('Low', 'கவனம்')}
                  </div>
                </div>
              ) : (
                <div className="flex flex-wrap gap-x-1 gap-y-0.5 items-center justify-center my-auto py-0.5">
                  {items.map((occ, i) => (
                    <span
                      key={i}
                      style={{ color: getPlanetColor(occ.id) }}
                      className={`text-[10.5px] leading-tight ${occ.isLagna ? 'font-black underline' : 'font-extrabold'}`}
                    >
                      {occ.text}
                    </span>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
