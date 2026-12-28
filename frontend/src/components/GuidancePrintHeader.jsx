import React from 'react';
import {
  getInitialLetterhead,
  buildLetterheadFromReferredAstrologer,
  resolvePrintLetterheadFields,
  sanitizePublicLetterheadValue,
} from './LetterheadBrandingModal';
import { formatDobDDMMYYYY } from '../utils/dateUtils';
import { RASHIS, NAKSHATRAS } from '../utils/thirukanithaEngine';
import { useLang } from '../i18n';
import { RASHIS_KN, NAKSHATRAS_KN, WEEKDAYS_KN } from '../utils/kannadaVedicLabels';
import { lookupKannadaDict } from '../utils/kannadaDict';

/**
 * Resolve the 1-Pager print header for a client printout:
 * 1. Priority 1: That specific client's referred astrologer (`birthData.referredAstrologer` or logged-in client's `user.referredAstrologer`)
 *    — uses their saved 1-pager header (`pagerHeader`) if configured, else their name/qualification/address/contact.
 * 2. Priority 2: Logged-in astrologer / official Astrojit default letterhead (`getInitialLetterhead(user, isTa, birthData)`).
 */
export function resolveReferredAstrologerHeader(birthData, user, isTa) {
  const ref =
    birthData?.referredAstrologer ||
    (user?.role === 'client' ? user?.referredAstrologer : null);
  if (ref && (ref.name || ref.pagerHeader)) {
    return buildLetterheadFromReferredAstrologer(ref, isTa);
  }

  const fallback = getInitialLetterhead(user, isTa, birthData) || {};
  const hasSaved = Boolean(
    fallback.line1 || fallback.line2 || fallback.address1 || fallback.address2 || fallback.phoneEmail || fallback.astrologerLogo
  );
  if (hasSaved) {
    const isClient = user?.role === 'client';
    const isCompany = user?.role === 'company' || user?.role === 'admin' || user?.role === 'super_admin';
    const cleanName = sanitizePublicLetterheadValue(user?.name);
    return {
      line1: sanitizePublicLetterheadValue(fallback.line1) || (isClient || isCompany ? 'ASTROJIT' : (cleanName || 'ASTROJIT VEDIC ASTROLOGY CENTRE')),
      line2: sanitizePublicLetterheadValue(fallback.line2) || '',
      address1: sanitizePublicLetterheadValue(fallback.address1) || '',
      address2: sanitizePublicLetterheadValue(fallback.address2) || '',
      phoneEmail: sanitizePublicLetterheadValue(fallback.phoneEmail) || '',
      invocation: fallback.invocation || '',
      astrologerLogo: fallback.astrologerLogo || '',
      referredName: isClient || isCompany ? (sanitizePublicLetterheadValue(fallback.line1) || 'ASTROJIT') : (cleanName || sanitizePublicLetterheadValue(fallback.line1) || ''),
    };
  }

  const resolved = resolvePrintLetterheadFields(user, isTa, birthData);
  return {
    line1: resolved.line1 || 'ASTROJIT',
    line2: resolved.line2 || '',
    address1: resolved.address || '',
    address2: '',
    phoneEmail: resolved.phoneEmail || '',
    invocation: resolved.invocation || '',
    astrologerLogo: resolved.astrologerLogo || '',
    referredName: resolved.line1 || 'ASTROJIT',
  };
}

/**
 * Shared 1-Pager A4 Print Stylesheet (Classic Double-Border Serif Format).
 * Scoped to the container `printId` so on-screen dark/light UI stays untouched.
 */
export function GuidancePrintStyle({ printId, isTa = false }) {
  const { lang } = useLang() || {};
  const isKn = lang === 'kn';
  const fontFam = isTa
    ? "'Noto Serif Tamil', 'Source Serif 4', Georgia, serif"
    : isKn
      ? "'Noto Serif Kannada', 'Noto Sans Kannada', 'Nirmala UI', 'Tunga', Georgia, serif"
      : "'Source Serif 4', Georgia, serif";
  return (
    <style>{`
      @media print {
        @page { size: A4 portrait; margin: 10mm 9mm; }
        #${printId},
        #${printId}.astrojit-isolated-print-target {
          font-family: ${fontFam} !important;
          color: #000000 !important;
          background: #FFFFFF !important;
          border: none !important;
          padding: 0 !important;
          box-sizing: border-box !important;
        }
        .guidance-page-frame {
          position: fixed !important;
          top: 0 !important;
          right: 0 !important;
          bottom: 0 !important;
          left: 0 !important;
          border: 3px double #000000 !important;
          pointer-events: none !important;
          z-index: 9999 !important;
          box-sizing: border-box !important;
        }
        #${printId} .rounded-2xl {
          border-radius: 2px !important;
          border: 1px solid #000000 !important;
          background: #FFFFFF !important;
          color: #000000 !important;
          padding: 8px 10px !important;
          margin-bottom: 8px !important;
          box-shadow: none !important;
          break-inside: avoid !important;
          page-break-inside: avoid !important;
        }
        #${printId} .rounded-xl {
          border-radius: 2px !important;
          border: 1px solid #78716C !important;
          background: #FFFFFF !important;
          color: #000000 !important;
          padding: 6px 8px !important;
          margin-bottom: 6px !important;
          box-shadow: none !important;
          break-inside: avoid !important;
          page-break-inside: avoid !important;
        }
        #${printId} [class*="bg-gradient-to"]:not(.guidance-bar-fill):not(.mg-chart-center) {
          background: #FFFFFF !important;
          color: #000000 !important;
          border: 1.5px solid #000000 !important;
        }
        /* Crisp, uniform, B&W-friendly D1/D9 South Indian Chart matrices in print */
        #${printId} .mg-chart-grid {
          border: 1.5px solid #1F2937 !important;
          border-radius: 3px !important;
          background: #FFFFFF !important;
          width: 100% !important;
          max-width: 212px !important;
          grid-template-rows: repeat(4, minmax(51px, 1fr)) !important;
          box-sizing: border-box !important;
          -webkit-print-color-adjust: exact !important;
          print-color-adjust: exact !important;
        }
        #${printId} .mg-chart-cell {
          border: 0.75px solid #4B5563 !important;
          background: #FFFFFF !important;
          padding: 2px 3px !important;
          min-height: 51px !important;
          box-sizing: border-box !important;
        }
        #${printId} .mg-chart-center {
          border: 0.75px solid #4B5563 !important;
          background: #F9FAFB !important;
          color: #111827 !important;
          -webkit-print-color-adjust: exact !important;
          print-color-adjust: exact !important;
        }
        #${printId} .mg-chart-cell.mg-chart-7h {
          background: #E5E7EB !important;
          box-shadow: inset 0 0 0 1.5px #111827 !important;
          -webkit-print-color-adjust: exact !important;
          print-color-adjust: exact !important;
        }
        /* High-contrast progress bars that print cleanly in BOTH Color and Black & White (even with Background Graphics OFF) */
        #${printId} .guidance-bar-track {
          background: #F3F4F6 !important;
          border: 1px solid #374151 !important;
          border-radius: 9999px !important;
          overflow: hidden !important;
          box-sizing: border-box !important;
          -webkit-print-color-adjust: exact !important;
          print-color-adjust: exact !important;
        }
        #${printId} .guidance-bar-fill {
          display: block !important;
          height: 100% !important;
          border-radius: 9999px !important;
          border: none !important;
          border-top: 12px solid #374151 !important;
          background: #374151 !important;
          box-sizing: border-box !important;
          -webkit-print-color-adjust: exact !important;
          print-color-adjust: exact !important;
        }
        #${printId} .guidance-bar-fill.guidance-bar-love {
          background: #881337 !important;
          border-top-color: #881337 !important;
        }
        #${printId} .guidance-bar-fill.guidance-bar-arranged {
          background: #B45309 !important;
          border-top-color: #B45309 !important;
        }
        /* Ensure ALL light/muted screen texts (-100 to -500 and white) print in crisp dark ink */
        #${printId} [class*="text-white"],
        #${printId} [class*="text-"][class*="-100"],
        #${printId} [class*="text-"][class*="-200"],
        #${printId} [class*="text-"][class*="-300"],
        #${printId} [class*="text-"][class*="-400"],
        #${printId} [class*="text-"][class*="-500"] {
          color: #111827 !important;
          opacity: 1 !important;
        }
        /* Ensure dark badges (Asc, Active pills, etc.) print with sharp high contrast */
        #${printId} [class*="bg-indigo-600"]:not(.guidance-bar-fill),
        #${printId} [class*="bg-indigo-700"]:not(.guidance-bar-fill),
        #${printId} [class*="bg-indigo-800"]:not(.guidance-bar-fill),
        #${printId} [class*="bg-indigo-900"]:not(.guidance-bar-fill),
        #${printId} [class*="bg-blue-600"]:not(.guidance-bar-fill),
        #${printId} [class*="bg-blue-700"]:not(.guidance-bar-fill),
        #${printId} [class*="bg-blue-800"]:not(.guidance-bar-fill),
        #${printId} [class*="bg-rose-600"]:not(.guidance-bar-fill),
        #${printId} [class*="bg-rose-700"]:not(.guidance-bar-fill),
        #${printId} [class*="bg-rose-800"]:not(.guidance-bar-fill),
        #${printId} [class*="bg-emerald-600"]:not(.guidance-bar-fill),
        #${printId} [class*="bg-emerald-700"]:not(.guidance-bar-fill),
        #${printId} [class*="bg-emerald-800"]:not(.guidance-bar-fill),
        #${printId} [class*="bg-amber-600"]:not(.guidance-bar-fill),
        #${printId} [class*="bg-amber-700"]:not(.guidance-bar-fill),
        #${printId} [class*="bg-amber-800"]:not(.guidance-bar-fill),
        #${printId} [class*="bg-amber-900"]:not(.guidance-bar-fill),
        #${printId} [class*="bg-purple-600"]:not(.guidance-bar-fill),
        #${printId} [class*="bg-purple-700"]:not(.guidance-bar-fill),
        #${printId} [class*="bg-purple-800"]:not(.guidance-bar-fill),
        #${printId} [class*="bg-slate-700"]:not(.guidance-bar-fill),
        #${printId} [class*="bg-slate-800"]:not(.guidance-bar-fill),
        #${printId} [class*="bg-slate-900"]:not(.guidance-bar-fill),
        #${printId} [class*="bg-[#7A1A22]"]:not(.guidance-bar-fill),
        #${printId} [class*="bg-[#5C1219]"]:not(.guidance-bar-fill),
        #${printId} [class*="bg-[#1E1B4B]"]:not(.guidance-bar-fill),
        #${printId} [class*="bg-[#312E81]"]:not(.guidance-bar-fill),
        #${printId} [class*="bg-[#4C1D95]"]:not(.guidance-bar-fill) {
          background: #FEF3C7 !important;
          color: #7C2D12 !important;
          border: 1px solid #92400E !important;
          font-weight: 800 !important;
        }
        #${printId} h3,
        #${printId} h4 {
          color: #7A1A22 !important;
          border-bottom: 1px solid #000000 !important;
          padding-bottom: 3px !important;
          margin-bottom: 6px !important;
        }
        #${printId} .grid.md\\:grid-cols-2,
        #${printId} .grid.lg\\:grid-cols-2,
        #${printId} .grid.sm\\:grid-cols-2 {
          display: grid !important;
          grid-template-columns: repeat(2, minmax(0, 1fr)) !important;
          gap: 7px !important;
        }
        #${printId} .guidance-print-footer {
          break-before: avoid !important;
          page-break-before: avoid !important;
          break-inside: avoid !important;
          page-break-inside: avoid !important;
          margin-top: 6px !important;
          margin-bottom: 0 !important;
        }
        #${printId} .no-print {
          display: none !important;
        }
      }
    `}</style>
  );
}

/**
 * Print-Only 1-Pager Header Block (Referred Astrologer Header Box + Invocation + Title + 2-Column Client Details).
 */
export function GuidancePrintHeader({
  birthData,
  horoscope,
  user,
  isTa = false,
  titleEn,
  titleTa,
  titleKn,
  customDetails = null,
}) {
  const { lang } = useLang() || {};
  const isKn = lang === 'kn';
  const hdr = resolveReferredAstrologerHeader(birthData, user, isTa);
  const summary = horoscope?.summary || {};
  const nativeName = customDetails?.subjectName || birthData?.name || summary.name || (isTa ? 'வாடிக்கையாளர்' : isKn ? 'ಜಾತಕದಾರ' : 'Native');
  const displayClientCode = customDetails?.clientCode ?? birthData?.clientCode;
  const rawDob = String(birthData?.dob || '').trim();
  const dobFmt = (() => {
    if (!rawDob) return '—';
    const base = formatDobDDMMYYYY(rawDob, rawDob);
    const parts = rawDob.split(/[-/.]/);
    let y, m, d;
    if (parts.length === 3 && parts[0].length === 4) { [y, m, d] = parts.map(Number); }
    else if (parts.length === 3 && parts[2].length === 4) { [d, m, y] = parts.map(Number); }
    if (y && m >= 1 && m <= 12 && d >= 1 && d <= 31) {
      const dow = new Date(Date.UTC(y, m - 1, d)).getUTCDay();
      const daysEn = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
      const daysTa = ['ஞாயிறு', 'திங்கள்', 'செவ்வாய்', 'புதன்', 'வியாழன்', 'வெள்ளி', 'சனி'];
      return `${base} / ${isTa ? daysTa[dow] : isKn ? WEEKDAYS_KN[dow] : daysEn[dow]}`;
    }
    return base;
  })();
  const tobStr = birthData?.dobTime12 || birthData?.dobTime || birthData?.time || '—';
  const rawPlaceStr = String(
    birthData?.city ||
    birthData?.placeName ||
    birthData?.place ||
    birthData?.birthPlace ||
    ''
  ).trim();
  const rawCountryStr = typeof birthData?.country === 'object'
    ? String(birthData?.country?.name || '').trim()
    : String(birthData?.country || '').trim();
  const placeStr = rawPlaceStr
    ? (rawCountryStr && !rawPlaceStr.toLowerCase().includes(rawCountryStr.toLowerCase()) ? `${rawPlaceStr} / ${rawCountryStr}` : rawPlaceStr)
    : (rawCountryStr || '—');
  const moonPl = Array.isArray(horoscope?.planets)
    ? horoscope.planets.find((p) => p.id === 'moon')
    : null;
  const resolveRasiIdx = (numVal, strVal) => {
    if (typeof numVal === 'number' && numVal >= 0 && numVal < 12) return numVal;
    if (strVal) {
      const s = String(strVal).trim().toLowerCase();
      const idx = RASHIS.findIndex((r) => r.en.toLowerCase() === s || r.ta === strVal);
      if (idx >= 0) return idx;
    }
    return null;
  };
  const resolveNakIdx = (numVal, strVal) => {
    if (typeof numVal === 'number' && numVal >= 0 && numVal < 27) return numVal;
    if (strVal) {
      const s = String(strVal).trim().toLowerCase();
      const idx = NAKSHATRAS.findIndex((n) => n.en.toLowerCase() === s || n.ta === strVal);
      if (idx >= 0) return idx;
    }
    return null;
  };
  const lagnaIdx = resolveRasiIdx(
    typeof summary.lagnaRasi === 'number' ? summary.lagnaRasi : horoscope?.lagna?.rasi,
    summary.lagna || summary.lagnaEn || summary.lagnaTa
  );
  const rasiIdx = resolveRasiIdx(
    typeof summary.moonRasi === 'number' ? summary.moonRasi : (typeof summary.rasiIndex === 'number' ? summary.rasiIndex : moonPl?.rasi),
    summary.rasi || summary.rasiEn || summary.rasiTa
  );
  const nakIdx = resolveNakIdx(
    typeof summary.moonNak === 'number' ? summary.moonNak : summary.nakshatraIndex,
    summary.nakshatra || summary.nakshatraEn || summary.nakshatraTa
  );
  const padaNum = summary.moonPada ?? summary.pada ?? null;
  const lagnaName = lagnaIdx !== null ? (isTa ? RASHIS[lagnaIdx]?.ta : isKn ? RASHIS_KN[lagnaIdx] : RASHIS[lagnaIdx]?.en) : (isTa ? (summary.lagnaTa || summary.lagna || '—') : (summary.lagnaEn || summary.lagna || '—'));
  const rasiName = rasiIdx !== null ? (isTa ? RASHIS[rasiIdx]?.ta : isKn ? RASHIS_KN[rasiIdx] : RASHIS[rasiIdx]?.en) : (isTa ? (summary.rasiTa || summary.rasi || '—') : (summary.rasiEn || summary.rasi || '—'));
  const nakName = nakIdx !== null ? (isTa ? NAKSHATRAS[nakIdx]?.ta : isKn ? NAKSHATRAS_KN[nakIdx] : NAKSHATRAS[nakIdx]?.en) : (isTa ? (summary.nakshatraTa || summary.nakshatra || '—') : (summary.nakshatraEn || summary.nakshatra || '—'));
  const padaStr = padaNum ? (isTa ? ` - பாதம் ${padaNum}` : isKn ? ` - ಪಾದ ${padaNum}` : ` - Pada ${padaNum}`) : '';
  const resolvedTitle = isTa ? titleTa : isKn ? (titleKn || lookupKannadaDict(titleEn) || titleEn) : titleEn;

  return (
    <>
      {/* Repeats closed 4-sided 1-pager double-line border on EVERY printed A4 page */}
      <div className="hidden print:block guidance-page-frame" aria-hidden="true" />
      <div className="hidden print:block space-y-2 mb-3">
      {/* 1. 1-Pager Thin-Bordered Header Box: Left = Astrojit Logo | Center = Referred Astrologer Details | Right = Astrologer Logo */}
      <div className="border border-black px-2.5 py-2 flex items-center justify-between gap-2">
        <div className="w-[125px] shrink-0 flex items-center justify-start">
          <img
            src="/astrojit-print-logo.png"
            alt="Astrojit"
            className="w-auto object-contain block"
            style={{ maxHeight: '42px', maxWidth: '122px' }}
          />
        </div>
        <div data-no-translate="true" className="flex-1 text-center space-y-0.5 min-w-0 overflow-hidden px-1">
          {hdr.line1 && (
            <div className="text-base font-black tracking-tight text-black leading-tight break-words">
              {hdr.line1}
            </div>
          )}
          {hdr.line2 &&
            String(hdr.line2).trim().toLowerCase() !== String(hdr.line1 || '').trim().toLowerCase() && (
            <div className="text-xs font-bold text-black leading-tight break-words">
              {hdr.line2}
            </div>
          )}
          {(hdr.address1 || hdr.address2) && (
            <div className="text-[10px] text-stone-800 leading-tight break-words">
              {[hdr.address1, hdr.address2].filter(Boolean).join(' • ')}
            </div>
          )}
          {hdr.phoneEmail && (
            <div className="text-[9.5px] font-mono font-semibold text-black break-words">
              {hdr.phoneEmail}
            </div>
          )}
        </div>
        <div className="w-[125px] shrink-0 flex items-center justify-end">
          {hdr.astrologerLogo ? (
            <img
              src={hdr.astrologerLogo}
              alt="Astrologer Logo"
              className="w-auto object-contain block"
              style={{ maxHeight: '42px', maxWidth: '115px' }}
            />
          ) : null}
        </div>
      </div>

      <hr className="border-0 border-t border-black my-1.5" />

      {/* 2. Centered Report Title */}
      <div className="text-center">
        <h2 className="text-sm font-black tracking-wide uppercase inline-block border-b-2 border-black pb-0.5 text-black">
          {resolvedTitle}
        </h2>
      </div>

      {/* 3. Client Name + Two-Column Birth & Astrological Details (1-Pager Style) */}
      <div className="flex items-baseline justify-between px-1">
        <div data-no-translate="true" className="text-sm font-black tracking-tight text-black">
          {nativeName}
          {displayClientCode ? (
            <span className="ml-2 text-[9px] font-mono font-semibold text-stone-700">({displayClientCode})</span>
          ) : null}
        </div>
        <div className="text-[9.5px] font-mono text-stone-700">
          {isTa
            ? `அச்சு தேதி: ${formatDobDDMMYYYY(new Date().toISOString().slice(0, 10))}`
            : isKn
              ? `ದಿನಾಂಕ: ${formatDobDDMMYYYY(new Date().toISOString().slice(0, 10))}`
              : `Date: ${formatDobDDMMYYYY(new Date().toISOString().slice(0, 10))}`}
        </div>
      </div>

      {customDetails && (Array.isArray(customDetails.leftRows) || Array.isArray(customDetails.rightRows)) ? (
        <div className="grid grid-cols-2 gap-x-4 gap-y-0.5 text-[9.5px] px-1 border-t border-b border-black py-1.5 leading-snug">
          <div className="space-y-0.5">
            {(customDetails.leftRows || []).map((row, idx) => (
              <div key={idx} className="flex">
                <span className="w-28 font-bold shrink-0">{row.label}</span>
                <span className="mr-1">:</span>
                <span className={row.highlight ? 'font-bold text-[#7A1A22]' : 'font-bold'}>{row.value || '—'}</span>
              </div>
            ))}
          </div>
          <div className="space-y-0.5">
            {(customDetails.rightRows || []).map((row, idx) => (
              <div key={idx} className="flex">
                <span className="w-28 font-bold shrink-0">{row.label}</span>
                <span className="mr-1">:</span>
                <span className={row.highlight ? 'font-bold text-[#7A1A22]' : 'font-bold'}>{row.value || '—'}</span>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-x-4 gap-y-0.5 text-[9.5px] px-1 border-t border-b border-black py-1.5 leading-snug">
          <div className="space-y-0.5">
            <div className="flex"><span className="w-28 font-bold shrink-0">{isTa ? 'லக்னம்' : isKn ? 'ಲಗ್ನ' : 'Lagna'}</span><span className="mr-1">:</span><span className="font-bold text-[#7A1A22]">{lagnaName}</span></div>
            <div className="flex"><span className="w-28 font-bold shrink-0">{isTa ? 'ராசி' : isKn ? 'ರಾಶಿ (ಚಂದ್ರ)' : 'Rasi (Moon)'}</span><span className="mr-1">:</span><span className="font-bold">{rasiName}</span></div>
            <div className="flex"><span className="w-28 font-bold shrink-0">{isTa ? 'நட்சத்திரம்' : isKn ? 'ನಕ್ಷತ್ರ' : 'Nakshatra'}</span><span className="mr-1">:</span><span className="font-bold">{`${nakName}${padaStr}`}</span></div>
          </div>
          <div className="space-y-0.5">
            <div className="flex"><span className="w-28 font-bold shrink-0">{isTa ? 'பிறந்த தேதி' : isKn ? 'ಹುಟ್ಟಿದ ದಿನಾಂಕ' : 'Date of Birth'}</span><span className="mr-1">:</span><span className="font-bold">{dobFmt}</span></div>
            <div className="flex"><span className="w-28 font-bold shrink-0">{isTa ? 'பிறந்த நேரம்' : isKn ? 'ಹುಟ್ಟಿದ ಸಮಯ' : 'Time of Birth'}</span><span className="mr-1">:</span><span className="font-bold">{tobStr}</span></div>
            <div className="flex"><span className="w-28 font-bold shrink-0">{isTa ? 'பிறந்த ஊர்' : isKn ? 'ಹುಟ್ಟಿದ ಸ್ಥಳ' : 'Place of Birth'}</span><span className="mr-1">:</span><span data-no-translate="true" className="font-bold">{placeStr}</span></div>
          </div>
        </div>
      )}
      </div>
    </>
  );
}

/**
 * Standard Clean Print Footer (No signature line).
 */
export function GuidancePrintFooter({ isTa = false, leftNote = '' }) {
  const { lang } = useLang() || {};
  const isKn = lang === 'kn';
  const defaultNote = isTa
    ? 'திருக்கணித பஞ்சாங்கம் (லஹிரி அயனாம்சம்)'
    : isKn
      ? 'ತಿರುಕಣಿತ ಪಂಚಾಂಗ (ಲಹಿರಿ ಅಯನಾಂಶ)'
      : 'Thirukanitha Panchangam (Lahiri Ayanamsa)';
  return (
    <div className="guidance-print-footer hidden print:flex items-center justify-between border-t border-black pt-1.5 mt-2 mb-0 text-[8.5px] text-stone-800 break-inside-avoid">
      <span>{leftNote || defaultNote}</span>
      <span data-no-translate="true" className="font-bold text-black">Powered by Jishnu Infotech Pvt Ltd</span>
    </div>
  );
}
