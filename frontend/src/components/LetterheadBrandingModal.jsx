import React, { useState, useEffect } from 'react';
import { FileText, Check, RotateCcw, X, Eye, Building2, Phone, MapPin, Sparkles, Image, Upload, Trash2 } from 'lucide-react';
import { API } from '../api';
import { useAuth } from '../context/AuthContext';

export const DEFAULT_LETTERHEAD_TA = {
  line1: 'அஸ்ட்ரோஜித் ஜோதிட & வாஸ்து ஆராய்ச்சி மையம்',
  line2: 'திருக்கணித பஞ்சாங்கம் • பாரம்பரிய வேத ஜோதிட சேவை',
  address1: 'தமிழ்நாடு, இந்தியா',
  address2: 'https://astrojit.co.in',
  phoneEmail: 'தொலைபேசி: +91 95668 23219 | மின்னஞ்சல்: support@astrojit.co.in',
  invocation: '|| ஓம் ஸ்ரீ கணேசாய நமஹ ||',
  astrologerLogo: ''
};

export const DEFAULT_LETTERHEAD_EN = {
  line1: 'ASTROJIT VEDIC ASTROLOGY & RESEARCH CENTRE',
  line2: 'Thirukanitha Panchangam • Authentic Vedic Horoscope Services',
  address1: 'Tamil Nadu, India',
  address2: 'https://astrojit.co.in',
  phoneEmail: 'Phone: +91 95668 23219 | Email: support@astrojit.co.in',
  invocation: '|| Om Sri Ganeshayah Namaha ||',
  astrologerLogo: ''
};

export const EMPTY_LETTERHEAD = {
  line1: '',
  line2: '',
  address1: '',
  address2: '',
  phoneEmail: '',
  invocation: '',
  astrologerLogo: ''
};

export function hasLetterheadDetails(user) {
  const ph = user?.pagerHeader;
  if (ph && (ph.line1 || ph.line2 || ph.address1 || ph.address2 || ph.phoneEmail || ph.invocation || ph.astrologerLogo)) {
    return true;
  }
  try {
    const saved = localStorage.getItem('astrojit_letterhead');
    if (saved) {
      const p = JSON.parse(saved);
      if (p && typeof p === 'object' && (p.line1 || p.line2 || p.address1 || p.address2 || p.phoneEmail || p.invocation || p.astrologerLogo)) {
        return true;
      }
    }
  } catch {
    // ignore
  }
  return false;
}

export const OFFICIAL_ASTROJIT_LETTERHEAD_TA = {
  line1: 'ASTROJIT',
  line2: 'அஸ்ட்ரோஜித் — பாரம்பரிய சுத்த திருக்கணித ஜோதிட தளம்',
  address1: 'Powered by Jishnu Infotech Private Limited',
  address2: '',
  phoneEmail: '+91 95668 23219 • https://astrojit.co.in/',
  invocation: '|| ஓம் ஸ்ரீ கணேசாய நமஹ ||',
  astrologerLogo: '',
  astrologerName: 'ASTROJIT'
};

export const OFFICIAL_ASTROJIT_LETTERHEAD_EN = {
  line1: 'ASTROJIT',
  line2: 'ASTROJIT — Traditional Thirukanitha Vedic Astrology',
  address1: 'Powered by Jishnu Infotech Private Limited',
  address2: '',
  phoneEmail: '+91 95668 23219 • https://astrojit.co.in/',
  invocation: '|| OM SRI GANESHAYA NAMAH ||',
  astrologerLogo: '',
  astrologerName: 'ASTROJIT'
};

function withLetterheadAliases(lh, isTa = false) {
  const base = { ...EMPTY_LETTERHEAD, ...(lh || {}) };
  return {
    ...base,
    studioName: base.studioName || base.line1 || '',
    centerName: base.centerName || base.line1 || '',
    tagline: base.tagline || base.line2 || '',
    astrologerName: base.astrologerName || base.line2 || '',
    phone: base.phone || base.phoneEmail || '',
    website: base.website || base.address2 || '',
    logoUrl: base.logoUrl || base.astrologerLogo || '',
    isOfficialDefault: Boolean(base.isOfficialDefault),
    isReferredAstrologer: Boolean(base.isReferredAstrologer),
    referredName: base.referredName || base.line1 || (isTa ? 'ASTROJIT' : 'ASTROJIT'),
  };
}

export function buildLetterheadFromReferredAstrologer(ref, isTa = false) {
  if (!ref || !(ref.name || ref.pagerHeader)) return null;
  const ph = ref.pagerHeader || {};
  const hasCustomPh = Boolean(
    ph.line1 || ph.line2 || ph.address1 || ph.address2 || ph.phoneEmail || ph.invocation || ph.astrologerLogo
  );
  const cityState = [ref.city, ref.state].filter(Boolean).join(', ');
  const fallbackAddress = ref.address
    ? (cityState && !String(ref.address).toLowerCase().includes(String(ref.city || '').toLowerCase())
        ? `${ref.address}, ${cityState}`
        : ref.address)
    : cityState;
  const rawPhone = ref.phone || ref.mobile || '';
  const formattedPhone = rawPhone
    ? `+91 ${String(rawPhone).replace(/^\+?91\s*/, '')}`
    : '';
  const fallbackContact = [formattedPhone, ref.email || ''].filter(Boolean).join(' • ');
  const defaultInvocation = isTa ? '|| ஓம் ஸ்ரீ கணேசாய நமஹ ||' : '|| OM SRI GANESHAYA NAMAH ||';

  if (hasCustomPh) {
    return withLetterheadAliases({
      line1: ph.line1 || ref.name || '',
      line2: ph.line2 || ref.qualification || '',
      address1: ph.address1 || fallbackAddress,
      address2: ph.address2 || '',
      phoneEmail: ph.phoneEmail || fallbackContact,
      invocation: ph.invocation !== undefined && ph.invocation !== '' ? ph.invocation : defaultInvocation,
      astrologerLogo: ph.astrologerLogo || '',
      astrologerName: ref.name || ph.line2 || '',
      isReferredAstrologer: true,
      referredName: ref.name || ph.line1 || '',
    }, isTa);
  }

  return withLetterheadAliases({
    line1: ref.name || '',
    line2: ref.qualification || (isTa ? 'பாரம்பரிய வேத ஜோதிட ஆலோசகர்' : 'Vedic Astrology Consultant'),
    address1: fallbackAddress,
    address2: '',
    phoneEmail: fallbackContact,
    invocation: defaultInvocation,
    astrologerLogo: '',
    astrologerName: ref.name || '',
    isReferredAstrologer: true,
    referredName: ref.name || '',
  }, isTa);
}

export function getInitialLetterhead(user, isTa, birthData = null) {
  // For logged-in clients:
  // 1) If the client has a referred astrologer, ALWAYS show that referred astrologer's letterhead.
  // 2) If there is no astrologer referral for the client, ALWAYS show the official Astrojit default letterhead
  //    (never leaking a previously logged-in astrologer's localStorage letterhead).
  if (user?.role === 'client') {
    const refAstro = user?.referredAstrologer || birthData?.referredAstrologer || null;
    if (refAstro && (refAstro.name || refAstro.pagerHeader)) {
      return buildLetterheadFromReferredAstrologer(refAstro, isTa);
    }
    return withLetterheadAliases(
      { ...(isTa ? OFFICIAL_ASTROJIT_LETTERHEAD_TA : OFFICIAL_ASTROJIT_LETTERHEAD_EN), isOfficialDefault: true },
      isTa
    );
  }

  if (
    user?.pagerHeader &&
    (user.pagerHeader.line1 ||
      user.pagerHeader.line2 ||
      user.pagerHeader.address1 ||
      user.pagerHeader.address2 ||
      user.pagerHeader.phoneEmail ||
      user.pagerHeader.astrologerLogo ||
      user.pagerHeader.invocation)
  ) {
    return withLetterheadAliases({
      line1: user.pagerHeader.line1 || '',
      line2: user.pagerHeader.line2 || '',
      address1: user.pagerHeader.address1 || '',
      address2: user.pagerHeader.address2 || '',
      phoneEmail: user.pagerHeader.phoneEmail || '',
      invocation: user.pagerHeader.invocation || '',
      astrologerLogo: user.pagerHeader.astrologerLogo || '',
      astrologerName: user.name || user.pagerHeader.line2 || '',
    }, isTa);
  }

  try {
    const saved = localStorage.getItem('astrojit_letterhead');
    if (saved) {
      const parsed = JSON.parse(saved);
      if (parsed && typeof parsed === 'object' && (parsed.line1 || parsed.line2 || parsed.address1 || parsed.address2 || parsed.phoneEmail || parsed.invocation || parsed.astrologerLogo)) {
        if (parsed.line2) {
          parsed.line2 = parsed.line2
            .replace(/Thirukanitha\s+Parashara\s+/gi, '')
            .replace(/திருக்கணித\s+பராசர\s+முறைப்படி\s+அமைக்கப்பட்ட\s+/gi, '');
        }
        return withLetterheadAliases({ ...EMPTY_LETTERHEAD, ...parsed }, isTa);
      }
    }
  } catch {}

  // Leave blank by default when astrologer has not entered any details
  return withLetterheadAliases({ ...EMPTY_LETTERHEAD }, isTa);
}

const INTERNAL_ADMIN_HANDLES = new Set(['jit_admin', 'admin', 'super_admin', 'company_admin', 'astrojit_admin']);

export function sanitizePublicLetterheadValue(value) {
  const s = String(value || '').trim();
  if (!s) return '';
  if (INTERNAL_ADMIN_HANDLES.has(s.toLowerCase())) return '';
  return s;
}

/**
 * Resolve display-ready letterhead fields for any print view.
 * - For clients: referred astrologer letterhead if available, else official Astrojit default.
 * - For astrologers/company: their saved letterhead if configured, else clean fallback.
 */
export function resolvePrintLetterheadFields(user, isTa = false, birthData = null) {
  const lh = getInitialLetterhead(user, isTa, birthData) || {};
  const isClient = user?.role === 'client';
  const isCompany = user?.role === 'company' || user?.role === 'admin' || user?.role === 'super_admin';
  const def = isTa ? OFFICIAL_ASTROJIT_LETTERHEAD_TA : OFFICIAL_ASTROJIT_LETTERHEAD_EN;
  const cleanUserName = sanitizePublicLetterheadValue(user?.name);
  const cleanUserPhone = sanitizePublicLetterheadValue(user?.phone || user?.mobile);
  const cleanUserEmail = sanitizePublicLetterheadValue(user?.email);
  const cleanUserContact = [cleanUserPhone, cleanUserEmail].filter(Boolean).join(' • ');
  const hasContent = Boolean(
    lh.line1 || lh.line2 || lh.address1 || lh.address2 || lh.phoneEmail || lh.astrologerLogo
  );

  if (hasContent) {
    const cleanPhoneEmail = sanitizePublicLetterheadValue(lh.phoneEmail);
    return {
      invocation: lh.invocation || (isTa ? '|| ஓம் ஸ்ரீ கணேசாய நமஹ ||' : '|| OM SRI GANESHAYA NAMAH ||'),
      line1: sanitizePublicLetterheadValue(lh.line1) || (isClient || isCompany ? def.line1 : (cleanUserName || def.line1)),
      line2: sanitizePublicLetterheadValue(lh.line2) || '',
      address: [lh.address1, lh.address2].map(sanitizePublicLetterheadValue).filter(Boolean).join(' • '),
      phoneEmail: cleanPhoneEmail || (!isClient && !isCompany ? cleanUserContact : ''),
      astrologerLogo: lh.astrologerLogo || '',
      isReferredAstrologer: Boolean(lh.isReferredAstrologer),
      isOfficialDefault: Boolean(lh.isOfficialDefault),
    };
  }

  return {
    invocation: def.invocation,
    line1: isClient || isCompany ? def.line1 : (cleanUserName || def.line1),
    line2: isClient || isCompany ? def.line2 : (sanitizePublicLetterheadValue(user?.qualification) || def.line2),
    address: isClient || isCompany ? def.address1 : ([user?.city, user?.state].map(sanitizePublicLetterheadValue).filter(Boolean).join(', ') || def.address1),
    phoneEmail: isClient || isCompany ? def.phoneEmail : (cleanUserContact || def.phoneEmail),
    astrologerLogo: '',
    isReferredAstrologer: false,
    isOfficialDefault: isClient || isCompany,
  };
}

/**
 * Standard Printable Letterhead Banner (Left: Astrojit Logo | Center: Referred Astrologer or Astrojit Default | Right: Astrologer Logo).
 * Drops cleanly into any printable report container across Client, Astrologer, and Company portals.
 */
export function StandardPrintLetterhead({
  user,
  isTa = false,
  birthData = null,
  reportTitle = '',
  reportSubtitle = '',
  printOnly = true,
  borderClass = 'border-black',
  compact = false,
  hideInvocation = false,
}) {
  const hdr = resolvePrintLetterheadFields(user, isTa, birthData);

  return (
    <div className={`${printOnly ? 'hidden print:block' : 'block'} border-b-2 ${borderClass} ${compact ? 'pb-1.5 mb-2' : 'pb-2 mb-3'} bg-white text-black break-inside-avoid`}>
      {!hideInvocation && hdr.invocation && (
        <div className="text-center text-[9px] font-bold text-stone-800 tracking-[0.14em] uppercase mb-0.5 break-words">
          {hdr.invocation}
        </div>
      )}
      <div className="flex items-center justify-between gap-2">
        <div className={`${compact ? 'w-[28mm]' : 'w-[36mm]'} shrink-0 flex items-center justify-start`}>
          <img
            src="/astrojit-logo.webp"
            alt="AstroJit"
            className={`${compact ? 'h-9 max-w-[27mm]' : 'h-12 max-w-[35mm]'} w-auto object-contain shrink-0`}
            onError={(e) => { e.currentTarget.style.display = 'none'; }}
          />
        </div>
        <div className="flex-1 text-center min-w-0 px-1 space-y-0.5 overflow-hidden">
          <div className={`${compact ? 'text-[12px]' : 'text-[13.5px]'} font-black text-black uppercase tracking-wide leading-tight break-words`}>
            {hdr.line1}
          </div>
          {hdr.line2 &&
            String(hdr.line2).trim().toLowerCase() !== String(hdr.line1 || '').trim().toLowerCase() && (
            <div className="text-[9.5px] font-bold text-stone-800 leading-tight break-words">
              {hdr.line2}
            </div>
          )}
          {hdr.address && (
            <div className="text-[8.5px] font-medium text-stone-700 leading-tight break-words">
              {hdr.address}
            </div>
          )}
          {hdr.phoneEmail && (
            <div className="text-[8.5px] font-semibold text-black leading-tight tabular-nums break-words">
              {hdr.phoneEmail}
            </div>
          )}
        </div>
        <div className={`${compact ? 'w-[28mm]' : 'w-[36mm]'} shrink-0 flex items-center justify-end`}>
          {hdr.astrologerLogo && (
            <img
              src={hdr.astrologerLogo}
              alt="Astrologer Logo"
              className={`${compact ? 'h-9 max-w-[27mm]' : 'h-12 max-w-[35mm]'} w-auto object-contain bg-white shrink-0`}
              onError={(e) => { e.currentTarget.style.display = 'none'; }}
            />
          )}
        </div>
      </div>
      {(reportTitle || reportSubtitle) && (
        <div className="mt-1.5 pt-1 border-t border-stone-300 flex items-center justify-between gap-2 text-[9.5px]">
          <div className="font-black text-[#7A1A22] uppercase tracking-wide min-w-0">{reportTitle}</div>
          {reportSubtitle && <div className="text-stone-700 font-semibold text-right shrink-0">{reportSubtitle}</div>}
        </div>
      )}
    </div>
  );
}

/**
 * Standalone HTML string letterhead generator for popup print windows (e.g. Vastu A3 Blueprint).
 */
export function buildPrintLetterheadHtml(user, isTa = false, origin = '', birthData = null) {
  const hdr = resolvePrintLetterheadFields(user, isTa, birthData);
  const esc = (s) =>
    String(s || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  const baseOrigin = origin || (typeof window !== 'undefined' ? window.location.origin : '');
  const leftLogoUrl = `${baseOrigin}/astrojit-logo.webp`;
  const rightLogoHtml = hdr.astrologerLogo
    ? `<img src="${esc(hdr.astrologerLogo)}" alt="Astrologer Logo" style="max-height:44px;max-width:126px;width:auto;object-fit:contain;background:#fff;" />`
    : '';
  return `
    <div style="width:100%;flex-shrink:0;box-sizing:border-box;border-bottom:1.5px solid #1c1917;padding:3px 6px 5px 6px;margin-bottom:4px;background:#ffffff;color:#000000;font-family:'Segoe UI','Noto Sans Tamil',sans-serif;">
      ${hdr.invocation ? `<div style="text-align:center;font-size:9px;font-weight:800;letter-spacing:1.3px;color:#292524;text-transform:uppercase;margin-bottom:2px;">${esc(hdr.invocation)}</div>` : ''}
      <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;">
        <div style="width:134px;flex-shrink:0;display:flex;align-items:center;justify-content:flex-start;">
          <img src="${esc(leftLogoUrl)}" alt="AstroJit" style="max-height:44px;max-width:130px;width:auto;object-fit:contain;" onerror="this.style.display='none'" />
        </div>
        <div style="flex:1;text-align:center;min-width:0;overflow:hidden;">
          <div style="font-size:15px;font-weight:900;color:#000;letter-spacing:0.4px;text-transform:uppercase;line-height:1.15;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${esc(hdr.line1)}</div>
          ${hdr.line2 ? `<div style="font-size:10.5px;font-weight:700;color:#292524;line-height:1.18;margin-top:1px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${esc(hdr.line2)}</div>` : ''}
          ${hdr.address ? `<div style="font-size:9.5px;color:#44403c;line-height:1.18;margin-top:1px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${esc(hdr.address)}</div>` : ''}
          ${hdr.phoneEmail ? `<div style="font-size:9.5px;font-weight:700;color:#000;line-height:1.18;margin-top:1px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${esc(hdr.phoneEmail)}</div>` : ''}
        </div>
        <div style="width:134px;flex-shrink:0;display:flex;align-items:center;justify-content:flex-end;">
          ${rightLogoHtml}
        </div>
      </div>
    </div>
  `;
}

export default function LetterheadBrandingModal({
  isOpen,
  onClose,
  letterhead,
  onSave,
  isTa
}) {
  const { user, setUser } = useAuth();
  const [form, setForm] = useState(() => letterhead || { ...EMPTY_LETTERHEAD });
  const [saving, setSaving] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');

  useEffect(() => {
    if (letterhead) {
      setForm(letterhead);
    }
  }, [letterhead]);

  if (!isOpen) return null;

  const handleReset = () => {
    const def = isTa ? { ...DEFAULT_LETTERHEAD_TA } : { ...DEFAULT_LETTERHEAD_EN };
    setForm(def);
  };

  const handleSave = async (e) => {
    if (e) e.preventDefault();
    setSaving(true);
    setSuccessMsg('');

    try {
      // 1. Save to localStorage for instant universal persistence
      localStorage.setItem('astrojit_letterhead', JSON.stringify(form));
      window.dispatchEvent(new Event('astrojit-letterhead-updated'));

      // 2. Call parent onSave for immediate live view update
      if (onSave) {
        onSave(form);
      }

      // 3. If authenticated user exists, sync with backend user profile
      if (user && API.updateUserProfile) {
        try {
          const res = await API.updateUserProfile({
            pagerHeader: form,
            brandLine1: form.line1,
            brandLine2: form.line2,
            address1: form.address1,
            address2: form.address2,
            phoneEmail: form.phoneEmail
          });
          if (res?.user && setUser) {
            setUser(res.user);
          }
        } catch (apiErr) {
          console.warn('Backend sync skipped or failed:', apiErr.message);
        }
      }

      setSuccessMsg(
        isTa
          ? 'லெட்டர்ஹெட் விவரங்கள் அச்சிடலுக்கு வெற்றிகரமாக செயல்படுத்தப்பட்டது!'
          : 'Letterhead branding details successfully applied to print layout!'
      );

      setTimeout(() => {
        setSuccessMsg('');
        if (onClose) onClose();
      }, 1200);
    } catch (err) {
      alert((isTa ? 'பிழை ஏற்பட்டது: ' : 'Error saving letterhead: ') + err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5 overflow-y-auto no-print">
      <div className="bg-white dark:bg-stone-900 border border-slate-300 dark:border-stone-700 rounded-2xl w-full max-w-2xl shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-200 my-auto">
        {/* Card Header matching user uploaded image */}
        <div className="p-4 sm:p-5 border-b border-slate-100 dark:border-stone-800 bg-amber-50/40 dark:bg-stone-800/40 flex items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-100 dark:bg-amber-900/40 text-amber-700 dark:text-amber-400 flex items-center justify-center shrink-0 border border-amber-300 dark:border-amber-700">
              <FileText className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-bold text-base sm:text-lg text-slate-900 dark:text-stone-100">
                  {isTa ? '1-பேஜர் லெட்டர்ஹெட் அமைப்புகள் (தலைப்பு விவரங்கள்)' : '1-Pager Letterhead Branding Details'}
                </h3>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-100 dark:bg-amber-950/60 text-amber-900 dark:text-amber-300 border border-amber-300 dark:border-amber-700">
                  {isTa ? 'அச்சுடன் இணைக்கப்பட்டது' : '1-Pager Synced'}
                </span>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="text-stone-400 hover:text-stone-700 dark:hover:text-stone-200 p-1 rounded-lg hover:bg-stone-100 dark:hover:bg-stone-800 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSave} className="p-4 sm:p-6 space-y-4 max-h-[75vh] overflow-y-auto">
          {/* Invocation */}
          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-stone-300 mb-1 flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-amber-600" />
              <span>{isTa ? 'தெய்வீக மந்திரம் / சுலோகம் (Invocation)' : 'Auspicious Invocation Line'}</span>
            </label>
            <input
              type="text"
              value={form.invocation || ''}
              onChange={(e) => setForm(prev => ({ ...prev, invocation: e.target.value }))}
              placeholder="|| Om Sri Ganeshayah Namaha ||"
              className="w-full bg-slate-50 dark:bg-stone-800 border border-slate-300 dark:border-stone-700 rounded-xl p-2.5 text-xs font-medium text-slate-900 dark:text-stone-100 focus:bg-white focus:border-amber-600 focus:ring-1 focus:ring-amber-500 transition-colors"
            />
          </div>

          {/* Line 1: Organization / Center Name */}
          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-stone-300 mb-1 flex items-center gap-1.5">
              <Building2 className="w-3.5 h-3.5 text-amber-600" />
              <span>{isTa ? 'ஜோதிட நிலையம் / நிறுவனம் (Line 1 Large)' : 'Organization / Center Name (Line 1 Large)'}</span>
            </label>
            <input
              type="text"
              value={form.line1 || ''}
              onChange={(e) => setForm(prev => ({ ...prev, line1: e.target.value }))}
              placeholder="ஸ்ரீ பாலாஜி ஜோதிட நிலையம் • திருக்கணித பஞ்சாங்கம்"
              className="w-full bg-slate-50 dark:bg-stone-800 border border-slate-300 dark:border-stone-700 rounded-xl p-2.5 text-xs font-bold text-slate-900 dark:text-stone-100 focus:bg-white focus:border-amber-600 focus:ring-1 focus:ring-amber-500 transition-colors"
            />
          </div>

          {/* Line 2: Astrologer Name */}
          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-stone-300 mb-1">
              {isTa ? 'ஜோதிடர் பெயர்' : 'Astrologer Name'}
            </label>
            <input
              type="text"
              value={form.line2 || ''}
              onChange={(e) => setForm(prev => ({ ...prev, line2: e.target.value }))}
              placeholder="SAI BALAJI ASTROLOGICAL RESEARCH CENTRE"
              className="w-full bg-slate-50 dark:bg-stone-800 border border-slate-300 dark:border-stone-700 rounded-xl p-2.5 text-xs font-semibold text-slate-800 dark:text-stone-200 focus:bg-white focus:border-amber-600 focus:ring-1 focus:ring-amber-500 transition-colors"
            />
          </div>

          {/* Grid: Address 1 & Address 2 */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-stone-300 mb-1 flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-stone-500" />
                <span>{isTa ? 'முதன்மை முகவரி (Address Line 1)' : 'Primary Address & City (Address Line 1)'}</span>
              </label>
              <input
                type="text"
                value={form.address1 || ''}
                onChange={(e) => setForm(prev => ({ ...prev, address1: e.target.value }))}
                placeholder="Salem, தமிழ்நாடு - 636001"
                className="w-full bg-slate-50 dark:bg-stone-800 border border-slate-300 dark:border-stone-700 rounded-xl p-2.5 text-xs text-slate-800 dark:text-stone-200 focus:bg-white focus:border-amber-600 transition-colors"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-stone-300 mb-1 flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-stone-500" />
                <span>{isTa ? 'கிளைகள் / முகவரி 2 (Address Line 2)' : 'Branches / Secondary Address (Address Line 2)'}</span>
              </label>
              <input
                type="text"
                value={form.address2 || ''}
                onChange={(e) => setForm(prev => ({ ...prev, address2: e.target.value }))}
                placeholder="சென்னை & பெங்களூரு கிளைகள்"
                className="w-full bg-slate-50 dark:bg-stone-800 border border-slate-300 dark:border-stone-700 rounded-xl p-2.5 text-xs text-slate-800 dark:text-stone-200 focus:bg-white focus:border-amber-600 transition-colors"
              />
            </div>
          </div>

          {/* Contact Details (Phone & Email) */}
          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-stone-300 mb-1 flex items-center gap-1.5">
              <Phone className="w-3.5 h-3.5 text-emerald-600" />
              <span>{isTa ? 'தொடர்பு விவரங்கள் (Phone & Email Line)' : 'Contact Details (Phone & Email Line)'}</span>
            </label>
            <input
              type="text"
              value={form.phoneEmail || ''}
              onChange={(e) => setForm(prev => ({ ...prev, phoneEmail: e.target.value }))}
              placeholder="தொலைபேசி: +91 98765 43210 | மின்னஞ்சல்: astro@astrojit.com"
              className="w-full bg-slate-50 dark:bg-stone-800 border border-slate-300 dark:border-stone-700 rounded-xl p-2.5 text-xs text-slate-800 dark:text-stone-200 focus:bg-white focus:border-amber-600 transition-colors"
            />
          </div>

          {/* Astrologer Custom Logo Upload */}
          <div className="p-3.5 rounded-2xl bg-amber-50/70 dark:bg-stone-800/60 border border-amber-900/15 dark:border-amber-500/20 space-y-2.5">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold text-slate-800 dark:text-stone-200 flex items-center gap-1.5">
                <Image className="w-4 h-4 text-amber-700 dark:text-amber-400" />
                <span>{isTa ? 'ஜோதிடர் சொந்த லோகோ (வலது புறம் அச்சிடப்படும்)' : 'Astrologer Custom Logo (Printed on Right Side)'}</span>
              </label>
              {form.astrologerLogo && (
                <button
                  type="button"
                  onClick={() => setForm(prev => ({ ...prev, astrologerLogo: '' }))}
                  className="text-[11px] font-bold text-rose-600 hover:text-rose-800 flex items-center gap-1 cursor-pointer transition-colors"
                >
                  <Trash2 className="w-3 h-3" />
                  <span>{isTa ? 'லோகோவை நீக்கு' : 'Remove Logo'}</span>
                </button>
              )}
            </div>

            <div className="flex items-center gap-3">
              {form.astrologerLogo ? (
                <div className="w-14 h-14 rounded-xl border-2 border-amber-400 dark:border-amber-600 bg-white p-1 flex items-center justify-center shrink-0 shadow-xs">
                  <img
                    src={form.astrologerLogo}
                    alt="Astrologer Logo"
                    className="max-w-full max-h-full object-contain"
                  />
                </div>
              ) : (
                <div className="w-14 h-14 rounded-xl border-2 border-dashed border-stone-300 dark:border-stone-700 bg-white/70 dark:bg-stone-900/50 flex flex-col items-center justify-center text-stone-400 text-[10px] shrink-0 font-bold">
                  <Upload className="w-4 h-4 mb-0.5" />
                  <span>Logo</span>
                </div>
              )}

              <div className="flex-1 space-y-1">
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp,image/svg+xml"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) {
                      const reader = new FileReader();
                      reader.onload = (ev) => {
                        setForm(prev => ({ ...prev, astrologerLogo: ev.target?.result || '' }));
                      };
                      reader.readAsDataURL(file);
                    }
                  }}
                  className="w-full text-xs text-stone-600 dark:text-stone-300 file:mr-2.5 file:py-1 file:px-3 file:rounded-xl file:border-0 file:text-xs file:font-bold file:bg-[#7A1A22] file:text-amber-100 hover:file:bg-[#5C1017] cursor-pointer"
                />
                <p className="text-[10px] text-stone-500">
                  {isTa
                    ? 'PNG, JPG அல்லது SVG படம் (பரிந்துரை: சதுர வடிவம், தெளிவான லோகோ)'
                    : 'PNG, JPG, or SVG image (Recommended: square format with transparent or white background)'}
                </p>
              </div>
            </div>
          </div>

          {/* LIVE PREVIEW BOX - Dual Logos (Astrojit on Left, Astrologer on Right) */}
          <div className="pt-2">
            <div className="flex items-center gap-1.5 text-[11px] font-bold text-slate-600 dark:text-stone-400 uppercase tracking-wider mb-2">
              <Eye className="w-3.5 h-3.5 text-indigo-500" />
              <span>{isTa ? 'நேரடி அச்சு மாதிரி (Live Preview on 1-Pager Header):' : 'LIVE PREVIEW AS PRINTED ON 1-PAGER HEADER:'}</span>
            </div>

            <div className="p-3 bg-[#FAF6EE] border-[1.5px] border-black rounded-none shadow-2xs space-y-1">
              <div className="text-[10px] font-black text-[#7A1A22] text-center tracking-widest">
                {form.invocation || '|| ஓம் ஸ்ரீ கணேசாய நமஹ ||'}
              </div>

              <div className="flex items-center justify-between gap-2 px-1">
                {/* Left: Astrojit Logo */}
                <div className="w-24 shrink-0 flex items-center gap-1.5 text-left">
                  <img
                    src="/astrojit-logo.webp"
                    alt="Astrojit"
                    className="w-7 h-7 object-contain shrink-0"
                    onError={e => { e.target.style.display = 'none'; }}
                  />
                  <div>
                    <div className="text-[12px] font-black tracking-tight text-[#7A1A22] leading-none">ASTROJIT</div>
                    <div className="text-[8px] font-bold text-stone-600 uppercase">
                      {isTa ? 'வேத ஜோதிடம்' : 'Vedic Astrology'}
                    </div>
                  </div>
                </div>

                {/* Center: Details */}
                <div className="text-center flex-1 px-1">
                  <div className="text-xs sm:text-sm font-black tracking-tight text-black leading-tight">
                    {form.line1 || (isTa ? 'ஸ்ரீ பாலாஜி ஜோதிட நிலையம் • திருக்கணித பஞ்சாங்கம்' : 'ASTROJIT VEDIC ASTROLOGY')}
                  </div>
                  {form.line2 && (
                    <div className="text-[9.5px] font-bold text-stone-800 leading-snug">
                      {form.line2}
                    </div>
                  )}
                  {(form.address1 || form.address2) && (
                    <div className="text-[8px] text-stone-700 leading-tight">
                      {[form.address1, form.address2].filter(Boolean).join(' • ')}
                    </div>
                  )}
                  {form.phoneEmail && (
                    <div className="text-[8px] font-mono text-stone-800 pt-0.5">
                      {form.phoneEmail}
                    </div>
                  )}
                </div>

                {/* Right: Astrologer Logo */}
                <div className="w-24 shrink-0 flex items-center justify-end gap-1.5 text-right">
                  {form.astrologerLogo ? (
                    <img
                      src={form.astrologerLogo}
                      alt="Astrologer Logo"
                      className="w-8 h-8 object-contain rounded border border-amber-900/30 bg-white p-0.5 shadow-2xs shrink-0"
                    />
                  ) : (
                    <div className="text-right">
                      <span className="inline-block px-1.5 py-0.5 text-[8.5px] font-bold bg-amber-100 text-[#7A1A22] border border-black">
                        {isTa ? 'லஹிரி' : 'Lahiri'}
                      </span>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Feedback messages */}
          {successMsg && (
            <div className="p-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-300 dark:border-emerald-700 text-xs font-bold text-emerald-800 dark:text-emerald-300 flex items-center gap-2">
              <Check className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>{successMsg}</span>
            </div>
          )}

          {/* Actions Bar */}
          <div className="flex items-center justify-between gap-3 pt-3 border-t border-slate-100 dark:border-stone-800">
            <button
              type="button"
              onClick={handleReset}
              className="px-3 py-2 text-xs font-bold text-stone-600 dark:text-stone-400 hover:text-stone-900 dark:hover:text-stone-100 rounded-xl hover:bg-stone-100 dark:hover:bg-stone-800 transition-colors flex items-center gap-1.5 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>{isTa ? 'இயல்புநிலைக்கு மீட்டமை' : 'Reset Defaults'}</span>
            </button>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 text-xs font-bold text-stone-700 dark:text-stone-300 rounded-xl border border-stone-300 dark:border-stone-700 hover:bg-stone-100 dark:hover:bg-stone-800 transition-colors cursor-pointer"
              >
                {isTa ? 'மூடுக' : 'Close'}
              </button>

              <button
                type="submit"
                disabled={saving}
                className="px-5 py-2 text-xs font-bold text-white bg-[#7A1A22] hover:bg-[#92202a] active:scale-95 rounded-xl shadow-md transition-all flex items-center gap-2 cursor-pointer disabled:opacity-50"
              >
                <Check className="w-4 h-4" />
                <span>{saving ? (isTa ? 'சேமிக்கிறது...' : 'Saving...') : (isTa ? 'சேமித்து செயல்படுத்து' : 'Save & Apply to Printout')}</span>
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
