import React from 'react';
import { getInitialLetterhead } from './LetterheadBrandingModal';
import { formatDobDDMMYYYY } from '../utils/dateUtils';
import { RASHIS, NAKSHATRAS } from '../utils/thirukanithaEngine';

/**
 * Resolve the 1-Pager print header for a client printout:
 * 1. Priority 1: That specific client's referred astrologer (`birthData.referredAstrologer`)
 *    — uses their saved 1-pager header (`pagerHeader`) if configured, else their name/qualification/address/contact.
 * 2. Priority 2: Logged-in astrologer / official letterhead (`getInitialLetterhead(user, isTa)`).
 */
export function resolveReferredAstrologerHeader(birthData, user, isTa) {
  const ref = birthData?.referredAstrologer;
  if (ref && (ref.name || ref.pagerHeader)) {
    const ph = ref.pagerHeader || {};
    const hasCustomPh = Boolean(
      ph.line1 || ph.line2 || ph.address1 || ph.address2 || ph.phoneEmail || ph.astrologerLogo
    );
    if (hasCustomPh) {
      return {
        line1: ph.line1 || ref.name || '',
        line2: ph.line2 || ref.qualification || '',
        address1: ph.address1 || [ref.city, ref.state].filter(Boolean).join(', '),
        address2: ph.address2 || '',
        phoneEmail:
          ph.phoneEmail ||
          [ref.mobile ? `+91 ${String(ref.mobile).replace(/^\+?91\s*/, '')}` : '', ref.email]
            .filter(Boolean)
            .join(' • '),
        invocation: ph.invocation || '',
        astrologerLogo: ph.astrologerLogo || '',
        referredName: ref.name || ph.line1 || '',
      };
    }
    return {
      line1: ref.name || '',
      line2:
        ref.qualification ||
        (isTa ? 'பாரம்பரிய வேத ஜோதிட ஆலோசகர்' : 'Vedic Astrology Consultant'),
      address1: [ref.city, ref.state].filter(Boolean).join(', '),
      address2: '',
      phoneEmail: [
        ref.mobile ? `+91 ${String(ref.mobile).replace(/^\+?91\s*/, '')}` : '',
        ref.email || '',
      ]
        .filter(Boolean)
        .join(' • '),
      invocation: '',
      astrologerLogo: '',
      referredName: ref.name || '',
    };
  }

  const fallback = getInitialLetterhead(user, isTa) || {};
  return {
    line1: fallback.line1 || user?.name || 'ASTROJIT VEDIC ASTROLOGY CENTRE',
    line2: fallback.line2 || '',
    address1: fallback.address1 || '',
    address2: fallback.address2 || '',
    phoneEmail: fallback.phoneEmail || '',
    invocation: fallback.invocation || '',
    astrologerLogo: fallback.astrologerLogo || '',
    referredName: user?.name || fallback.line1 || '',
  };
}

/**
 * Shared 1-Pager A4 Print Stylesheet (Classic Double-Border Serif Format).
 * Scoped to the container `printId` so on-screen dark/light UI stays untouched.
 */
export function GuidancePrintStyle({ printId, isTa = false }) {
  const fontFam = isTa
    ? "'Noto Serif Tamil', 'Source Serif 4', Georgia, serif"
    : "'Source Serif 4', Georgia, serif";
  return (
    <style>{`
      @media print {
        @page { size: A4 portrait; margin: 13mm 11mm; }
        #${printId},
        #${printId}.astrojit-isolated-print-target {
          font-family: ${fontFam} !important;
          color: #000000 !important;
          background: #FFFFFF !important;
          border: none !important;
          padding: 12px 16px 24px 16px !important;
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
        #${printId} [class*="bg-gradient-to"] {
          background: #FFFFFF !important;
          color: #000000 !important;
          border: 1.5px solid #000000 !important;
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
        #${printId} [class*="bg-indigo-600"],
        #${printId} [class*="bg-indigo-700"],
        #${printId} [class*="bg-indigo-800"],
        #${printId} [class*="bg-indigo-900"],
        #${printId} [class*="bg-blue-600"],
        #${printId} [class*="bg-blue-700"],
        #${printId} [class*="bg-blue-800"],
        #${printId} [class*="bg-rose-600"],
        #${printId} [class*="bg-rose-700"],
        #${printId} [class*="bg-rose-800"],
        #${printId} [class*="bg-emerald-600"],
        #${printId} [class*="bg-emerald-700"],
        #${printId} [class*="bg-emerald-800"],
        #${printId} [class*="bg-amber-600"],
        #${printId} [class*="bg-amber-700"],
        #${printId} [class*="bg-amber-800"],
        #${printId} [class*="bg-amber-900"],
        #${printId} [class*="bg-purple-600"],
        #${printId} [class*="bg-purple-700"],
        #${printId} [class*="bg-purple-800"],
        #${printId} [class*="bg-slate-700"],
        #${printId} [class*="bg-slate-800"],
        #${printId} [class*="bg-slate-900"],
        #${printId} [class*="bg-[#7A1A22]"],
        #${printId} [class*="bg-[#5C1219]"],
        #${printId} [class*="bg-[#1E1B4B]"],
        #${printId} [class*="bg-[#312E81]"],
        #${printId} [class*="bg-[#4C1D95]"] {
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
}) {
  const hdr = resolveReferredAstrologerHeader(birthData, user, isTa);
  const summary = horoscope?.summary || {};
  const nativeName = birthData?.name || summary.name || (isTa ? 'வாடிக்கையாளர்' : 'Native');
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
      return `${base} / ${isTa ? daysTa[dow] : daysEn[dow]}`;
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
  const lagnaName = lagnaIdx !== null ? (isTa ? RASHIS[lagnaIdx]?.ta : RASHIS[lagnaIdx]?.en) : (isTa ? (summary.lagnaTa || summary.lagna || '—') : (summary.lagnaEn || summary.lagna || '—'));
  const rasiName = rasiIdx !== null ? (isTa ? RASHIS[rasiIdx]?.ta : RASHIS[rasiIdx]?.en) : (isTa ? (summary.rasiTa || summary.rasi || '—') : (summary.rasiEn || summary.rasi || '—'));
  const nakName = nakIdx !== null ? (isTa ? NAKSHATRAS[nakIdx]?.ta : NAKSHATRAS[nakIdx]?.en) : (isTa ? (summary.nakshatraTa || summary.nakshatra || '—') : (summary.nakshatraEn || summary.nakshatra || '—'));
  const padaStr = padaNum ? (isTa ? ` - பாதம் ${padaNum}` : ` - Pada ${padaNum}`) : '';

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
        <div className="flex-1 text-center space-y-0.5 min-w-0">
          {hdr.line1 && (
            <div className="text-base font-black tracking-tight text-black leading-tight">
              {hdr.line1}
            </div>
          )}
          {hdr.line2 && (
            <div className="text-xs font-bold text-black leading-tight">
              {hdr.line2}
            </div>
          )}
          {(hdr.address1 || hdr.address2) && (
            <div className="text-[10px] text-stone-800 leading-tight">
              {[hdr.address1, hdr.address2].filter(Boolean).join(' • ')}
            </div>
          )}
          {hdr.phoneEmail && (
            <div className="text-[9.5px] font-mono font-semibold text-black">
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
          {isTa ? titleTa : titleEn}
        </h2>
      </div>

      {/* 3. Client Name + Two-Column Birth & Astrological Details (1-Pager Style) */}
      <div className="flex items-baseline justify-between px-1">
        <div className="text-sm font-black tracking-tight text-black">
          {nativeName}
          {birthData?.clientCode ? (
            <span className="ml-2 text-[9px] font-mono font-semibold text-stone-700">({birthData.clientCode})</span>
          ) : null}
        </div>
        <div className="text-[9.5px] font-mono text-stone-700">
          {isTa ? `அச்சு தேதி: ${formatDobDDMMYYYY(new Date().toISOString().slice(0, 10))}` : `Date: ${formatDobDDMMYYYY(new Date().toISOString().slice(0, 10))}`}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-x-4 gap-y-0.5 text-[9.5px] px-1 border-t border-b border-black py-1.5 leading-snug">
        <div className="space-y-0.5">
          <div className="flex"><span className="w-28 font-bold shrink-0">{isTa ? 'லக்னம்' : 'Lagna'}</span><span className="mr-1">:</span><span className="font-bold text-[#7A1A22]">{lagnaName}</span></div>
          <div className="flex"><span className="w-28 font-bold shrink-0">{isTa ? 'ராசி' : 'Rasi (Moon)'}</span><span className="mr-1">:</span><span className="font-bold">{rasiName}</span></div>
          <div className="flex"><span className="w-28 font-bold shrink-0">{isTa ? 'நட்சத்திரம்' : 'Nakshatra'}</span><span className="mr-1">:</span><span className="font-bold">{`${nakName}${padaStr}`}</span></div>
        </div>
        <div className="space-y-0.5">
          <div className="flex"><span className="w-28 font-bold shrink-0">{isTa ? 'பிறந்த தேதி' : 'Date of Birth'}</span><span className="mr-1">:</span><span className="font-bold">{dobFmt}</span></div>
          <div className="flex"><span className="w-28 font-bold shrink-0">{isTa ? 'பிறந்த நேரம்' : 'Time of Birth'}</span><span className="mr-1">:</span><span className="font-bold">{tobStr}</span></div>
          <div className="flex"><span className="w-28 font-bold shrink-0">{isTa ? 'பிறந்த ஊர்' : 'Place of Birth'}</span><span className="mr-1">:</span><span className="font-bold">{placeStr}</span></div>
        </div>
      </div>
      </div>
    </>
  );
}

/**
 * Standard Clean Print Footer (No signature line).
 */
export function GuidancePrintFooter({ isTa = false }) {
  return (
    <div className="hidden print:flex items-center justify-between border-t border-black pt-1.5 mt-3 mb-2 text-[8.5px] text-stone-800 break-inside-avoid">
      <span>{isTa ? 'திருக்கணித பஞ்சாங்கம் (லஹிரி அயனாம்சம்)' : 'Thirukanitha Panchangam (Lahiri Ayanamsa)'}</span>
      <span className="font-bold text-black">Powered by Jishnu Infotech Pvt Ltd</span>
    </div>
  );
}
