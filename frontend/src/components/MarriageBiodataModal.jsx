import React, { useRef, useState, useMemo, useEffect } from 'react';
import {
  Printer, Share2, X, Sparkles, MapPin, Phone, Mail, CheckCircle2,
  Heart, BookOpen, Lock, User, Users, Briefcase, GraduationCap,
  Compass, ShieldCheck, Calendar, IndianRupee, FileText
} from 'lucide-react';
import { useLang } from '../i18n';
import { useAuth } from '../context/AuthContext';
import { formatNakshatra, formatRasi, formatDosha, formatMaritalStatus } from '../matrimonyLocalization';
import { printElementById } from '../utils/printHelper';
import { StandardPrintLetterhead } from './LetterheadBrandingModal';
import { formatDobDDMMYYYY, formatTime12Hour } from '../utils/dateUtils';
import { calculateThirukanithaHoroscope, RASHIS, NAKSHATRAS } from '../utils/thirukanithaEngine';
import { lookupCoordinates } from '../data/geoCoordinates';
import { getMatrimonyPhoto, handleMatrimonyPhotoError } from '../utils/matrimonyPhoto';

const SOUTH_INDIAN_GRID = [
  { row: 0, col: 0, rasi: 11, ta: 'மீனம்', en: 'Pis' },
  { row: 0, col: 1, rasi: 0, ta: 'மேஷம்', en: 'Ari' },
  { row: 0, col: 2, rasi: 1, ta: 'ரிஷபம்', en: 'Tau' },
  { row: 0, col: 3, rasi: 2, ta: 'மிதுனம்', en: 'Gem' },
  { row: 1, col: 3, rasi: 3, ta: 'கடகம்', en: 'Can' },
  { row: 2, col: 3, rasi: 4, ta: 'சிம்மம்', en: 'Leo' },
  { row: 3, col: 3, rasi: 5, ta: 'கன்னி', en: 'Vir' },
  { row: 3, col: 2, rasi: 6, ta: 'துலாம்', en: 'Lib' },
  { row: 3, col: 1, rasi: 7, ta: 'விருச்சிகம்', en: 'Sco' },
  { row: 3, col: 0, rasi: 8, ta: 'தனுசு', en: 'Sag' },
  { row: 2, col: 0, rasi: 9, ta: 'மகரம்', en: 'Cap' },
  { row: 1, col: 0, rasi: 10, ta: 'கும்பம்', en: 'Aqu' },
];

const SHORT_PLANET_TA = { lagna: 'லக்', sun: 'சூரி', moon: 'சந்', mars: 'செவ்', mercury: 'புத', jupiter: 'குரு', venus: 'சுக்', saturn: 'சனி', rahu: 'ராகு', ketu: 'கேது' };
const SHORT_PLANET_EN = { lagna: 'Asc', sun: 'Sun', moon: 'Moo', mars: 'Mar', mercury: 'Mer', jupiter: 'Jup', venus: 'Ven', saturn: 'Sat', rahu: 'Rah', ketu: 'Ket' };

const WEEKDAYS_EN = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const WEEKDAYS_TA = ['ஞாயிறு', 'திங்கள்', 'செவ்வாய்', 'புதன்', 'வியாழன்', 'வெள்ளி', 'சனி'];

function normalizeDobForEngine(raw) {
  if (!raw) return null;
  const s = String(raw).trim();
  if (/^\d{4}-\d{2}-\d{2}/.test(s)) return s.slice(0, 10);
  const dmy = s.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/);
  if (dmy) return `${dmy[3]}-${dmy[2].padStart(2, '0')}-${dmy[1].padStart(2, '0')}`;
  return null;
}

function getDobWeekday(raw, isTa = false) {
  const iso = normalizeDobForEngine(raw);
  if (!iso) return '';
  const [y, m, d] = iso.split('-').map(Number);
  if (!y || !m || !d) return '';
  const dt = new Date(y, m - 1, d);
  const idx = dt.getDay();
  return isTa ? (WEEKDAYS_TA[idx] || '') : (WEEKDAYS_EN[idx] || '');
}

function normalizeTimeForEngine(raw) {
  if (!raw) return '12:00';
  const s = String(raw).trim();
  const ampm = s.match(/^(\d{1,2}):(\d{2})(?::\d{2})?\s*(AM|PM)$/i);
  if (ampm) {
    let h = parseInt(ampm[1], 10);
    const m = ampm[2];
    const ap = ampm[3].toUpperCase();
    if (ap === 'PM' && h < 12) h += 12;
    if (ap === 'AM' && h === 12) h = 0;
    return `${String(h).padStart(2, '0')}:${m}`;
  }
  if (/^\d{1,2}:\d{2}/.test(s)) return s.slice(0, 5);
  return '12:00';
}

function formatIncomeDisplay(raw) {
  if (!raw) return '';
  const s = String(raw).trim();
  if (!s) return '';
  const cleaned = s.replace(/[₹,\s]/g, '');
  if (/^\d+(\.\d+)?$/.test(cleaned)) {
    const num = Number(cleaned);
    if (num >= 100000) {
      const lpa = num / 100000;
      const lpaText = Number.isInteger(lpa) ? `${lpa}` : lpa.toFixed(1).replace(/\.0$/, '');
      return `₹${num.toLocaleString('en-IN')} / yr (₹${lpaText} LPA)`;
    }
    return `₹${num.toLocaleString('en-IN')}`;
  }
  return s;
}

function MiniKundliBox({ titleTa, titleEn, centerTa, centerEn, planets = [], useNavamsa = false, isTa = false }) {
  const byRasi = Array.from({ length: 12 }, () => []);
  planets.forEach((p) => {
    if (p.isMandi) return;
    const r = useNavamsa ? (p.navamsa ?? p.div?.D9 ?? p.navamsaRasi) : p.rasi;
    if (typeof r === 'number' && r >= 0 && r < 12) byRasi[r].push(p);
  });

  return (
    <div className="bg-white border border-amber-300/90 rounded-xl p-2.5 shadow-2xs">
      <div className="text-[10.5px] font-black text-[#6E1721] uppercase tracking-wider border-b border-amber-200 pb-1 mb-2 flex items-center justify-between">
        <span>{isTa ? titleTa : titleEn}</span>
        <span className="text-[9px] text-amber-800 font-semibold tracking-normal">Thirukanitha</span>
      </div>
      <div className="grid grid-cols-4 grid-rows-4 gap-0.5 text-[9.5px] font-bold text-center h-44 border-2 border-[#7C2D12]/80 bg-amber-50/20 p-0.5 rounded">
        {SOUTH_INDIAN_GRID.map((cell) => {
          const occ = byRasi[cell.rasi] || [];
          const hasLagna = occ.some((p) => p.id === 'lagna');
          return (
            <div
              key={cell.rasi}
              style={{ gridRowStart: cell.row + 1, gridColumnStart: cell.col + 1 }}
              className={`border border-amber-300/90 flex flex-col justify-between p-0.5 overflow-hidden ${hasLagna ? 'bg-amber-50/90' : 'bg-white'}`}
            >
              <span className="text-[7.5px] text-slate-400 leading-none text-left">{isTa ? cell.ta : cell.en}</span>
              <div className="flex flex-wrap justify-center gap-x-1 leading-tight my-auto">
                {occ.map((p) => {
                  const lbl = isTa ? (SHORT_PLANET_TA[p.id] || p.id) : (SHORT_PLANET_EN[p.id] || p.id);
                  const retro = p.isRetrograde ? (isTa ? '(வ)' : '(R)') : '';
                  return (
                    <span key={p.id} className={p.id === 'lagna' ? 'text-[#8B1A26] font-black' : p.id === 'moon' ? 'text-indigo-800' : 'text-slate-900'}>
                      {lbl}{retro}
                    </span>
                  );
                })}
              </div>
            </div>
          );
        })}
        <div
          style={{ gridRowStart: 2, gridRowEnd: 4, gridColumnStart: 2, gridColumnEnd: 4 }}
          className="relative overflow-hidden border-2 border-amber-600/80 bg-amber-50/70 flex flex-col items-center justify-center p-1 text-center"
        >
          <img
            src="/sri-yantra-center.png"
            alt=""
            aria-hidden="true"
            className="pointer-events-none select-none absolute inset-0 m-auto w-[84%] h-[84%] object-contain opacity-[0.14]"
          />
          <span className="relative z-10 text-xs font-serif font-black text-[#7C1D24] tracking-wide">{isTa ? centerTa : centerEn}</span>
        </div>
      </div>
    </div>
  );
}

function SectionHeading({ icon: Icon, title }) {
  return (
    <div className="flex items-center gap-2 border-b border-amber-200/90 pb-1.5 mb-2.5">
      <span className="w-5 h-5 rounded-md bg-[#7C1D24]/10 text-[#7C1D24] flex items-center justify-center shrink-0">
        <Icon className="w-3.5 h-3.5" />
      </span>
      <h3 className="text-[11px] font-black text-[#6E1721] uppercase tracking-[0.08em]">
        {title}
      </h3>
    </div>
  );
}

function FieldCell({ label, value, sub, highlight = false, className = '' }) {
  return (
    <div className={className}>
      <span className="text-[9.5px] text-slate-500 uppercase tracking-wide font-semibold block leading-tight">
        {label}
      </span>
      <strong className={`text-[11.5px] leading-snug block mt-0.5 ${highlight ? 'text-[#7C1D24]' : 'text-slate-900'}`}>
        {value || '—'}
      </strong>
      {sub ? <span className="text-[10px] text-slate-500 block leading-tight mt-0.5">{sub}</span> : null}
    </div>
  );
}

export default function MarriageBiodataModal({ profile, isOpen, onClose }) {
  const { lang } = useLang();
  const { user } = useAuth();
  const printRef = useRef(null);
  const [includeHoroscope, setIncludeHoroscope] = useState(true);

  useEffect(() => {
    if (!isOpen) return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'Escape' && onClose) onClose();
    };
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [isOpen, onClose]);

  const horoscopeData = useMemo(() => {
    if (!profile) return null;
    const dob = normalizeDobForEngine(profile.dob);
    if (!dob) return null;
    try {
      const dobTime = normalizeTimeForEngine(profile.dobTime || profile.birthTime || profile.tob);
      const place = profile.dobPlace || profile.birthPlace || profile.pob || profile.city || 'Chennai';
      const coords = lookupCoordinates(place, profile.state || 'Tamil Nadu', profile.country || 'India');
      return calculateThirukanithaHoroscope({
        name: profile.fullName || profile.name || 'Candidate',
        dob,
        dobTime,
        lat: parseFloat(profile.lat) || coords?.latDec || 13.0827,
        lon: parseFloat(profile.lon) || coords?.lonDec || 80.2707,
        utcOffset: parseFloat(profile.utcOffset) || coords?.tz || 5.5,
      });
    } catch {
      return null;
    }
  }, [profile]);

  if (!isOpen || !profile) return null;

  const isTa = lang === 'ta';
  const tr = (en, ta, kn, hi) => {
    if (lang === 'ta') return ta || en;
    if (lang === 'kn') return kn || en;
    if (lang === 'hi') return hi || en;
    return en;
  };

  const displayName = profile.fullName || profile.name || 'Candidate';
  const isGroom = (profile.profileType || profile.gender || '').toLowerCase().includes('groom') || String(profile.gender || '').toLowerCase() === 'male';
  const photo = getMatrimonyPhoto(profile);

  const liveSummary = horoscopeData?.summary || null;
  const liveStarEn = liveSummary && typeof liveSummary.moonNak === 'number' ? NAKSHATRAS[liveSummary.moonNak]?.en : null;
  const liveRasiEn = liveSummary && typeof liveSummary.moonRasi === 'number' ? RASHIS[liveSummary.moonRasi]?.en : null;
  const liveLagnaEn = liveSummary && typeof liveSummary.lagnaRasi === 'number' ? RASHIS[liveSummary.lagnaRasi]?.en : null;
  const livePadam = liveSummary?.moonPada || null;

  const starRaw = liveStarEn || profile.nakshatra || profile.starNakshatra || '—';
  const rasiRaw = liveRasiEn || profile.rasi || profile.rasiMoonSign || '—';
  const lagnaRaw = liveLagnaEn || profile.lagna || profile.lagnamAscendant || '—';
  const star = starRaw !== '—' ? formatNakshatra(starRaw, lang) : '—';
  const rasi = rasiRaw !== '—' ? formatRasi(rasiRaw, lang) : '—';
  const lagna = lagnaRaw !== '—' ? formatRasi(lagnaRaw, lang) : '—';
  const padam = livePadam || profile.padam || profile.pada || 1;

  const doshaRaw = profile.manglikStatus || profile.manglikDosha || profile.chevvaiDosham || profile.doshaDetails || 'No Dosham';
  const dosha = formatDosha(doshaRaw, lang);
  const gotra = profile.gotra || '—';
  const kulam = profile.kulam || '';
  const religion = profile.religion || 'Hindu';
  const caste = profile.caste || '—';
  const subCaste = profile.subCaste || profile.sect || '';

  const dobFormatted = formatDobDDMMYYYY(profile.dob);
  const dobDay = getDobWeekday(profile.dob, isTa);
  const dobWithDay = dobFormatted !== '—' && dobDay ? `${dobFormatted} (${dobDay})` : dobFormatted;
  const birthTimeRaw = profile.dobTime || profile.birthTime || profile.tob || '';
  const birthTime12 = birthTimeRaw ? formatTime12Hour(birthTimeRaw) : '—';
  const birthPlaceFull = [profile.dobPlace || profile.birthPlace || profile.pob, profile.birthState, profile.birthCountry]
    .filter(Boolean)
    .filter((v, i, arr) => arr.indexOf(v) === i)
    .join(', ') || profile.city || '—';

  const formattedWeight = profile.weight
    ? (/^\d+(\.\d+)?$/.test(String(profile.weight).trim()) ? `${String(profile.weight).trim()} kg` : String(profile.weight).trim())
    : '';
  const formattedIncome = formatIncomeDisplay(profile.annualIncome);
  const workLocationFull = [profile.city || profile.workLocation, profile.state, profile.country]
    .filter(Boolean)
    .filter((v, i, arr) => arr.indexOf(v) === i)
    .join(', ') || 'India';

  const liveDashaBal = liveSummary?.dashaBalance || null;
  const dashaBalText = liveDashaBal
    ? (isTa ? liveDashaBal.textTa : liveDashaBal.textEn)
    : (profile.dashaBalanceAtBirth || '');

  const rawContactPhone = String(profile.mobile || profile.contact?.mobile || '').trim();
  const rawContactEmail = String(profile.email || profile.contact?.email || '').trim();
  const isOwnerViewer = Boolean(profile.isOwner || user?.role === 'company');
  const isContactLocked = !isOwnerViewer && (profile.contactUnlocked === false || rawContactPhone.includes('*'));
  const displayContactPhone = isContactLocked
    ? (rawContactPhone || '**********')
    : (/\d{7,}/.test(rawContactPhone) ? rawContactPhone : '—');
  const displayContactEmail = isContactLocked
    ? (rawContactEmail.includes('*') ? rawContactEmail : (rawContactEmail ? `${rawContactEmail[0]}***@${rawContactEmail.split('@')[1] || 'hidden'}` : '—'))
    : (rawContactEmail || '—');
  const rawWhatsappPhone = String(profile.whatsappNumber || profile.contact?.whatsapp || '').trim();
  const displayWhatsappPhone = !isContactLocked && /\d{7,}/.test(rawWhatsappPhone) && rawWhatsappPhone !== displayContactPhone ? rawWhatsappPhone : '';
  const rawAltPhone = String(profile.altMobile || '').trim();
  const displayAltPhone = !isContactLocked && /\d{7,}/.test(rawAltPhone) && rawAltPhone !== displayContactPhone ? rawAltPhone : '';
  const shouldBlurPhoto = !isOwnerViewer && (
    profile.photoProtected !== undefined
      ? Boolean(profile.photoProtected)
      : (/blur|private|accepted/i.test(String(profile.photoPrivacy || '')) && isContactLocked)
  );

  const prefs = profile.partnerPreferences || {};
  const prefMinAge = prefs.minAge || profile.partnerAgeMin;
  const prefMaxAge = prefs.maxAge || profile.partnerAgeMax;
  const prefMinH = prefs.minHeight || profile.partnerHeightMin;
  const prefMaxH = prefs.maxHeight || profile.partnerHeightMax;
  const hasPartnerPrefs = Boolean(
    prefMinAge || prefMaxAge || prefMinH || prefMaxH || prefs.maritalStatus ||
    prefs.caste || prefs.subCaste || prefs.gothramPreference || prefs.education ||
    prefs.employmentType || prefs.occupation || prefs.income || prefs.stateCity ||
    prefs.location || prefs.country || prefs.diet || prefs.horoscopeMatch ||
    prefs.doshaPreference || prefs.specialExpectations || profile.partnerExpectations
  );

  const handlePrint = () => {
    printElementById('printable-marriage-biodata-slip', `Biodata_${displayName || 'Matrimony'}`);
  };

  const handleWhatsAppShare = () => {
    const contactLine = isContactLocked
      ? tr('Protected (Unlock on AstroJit Matrimony)', 'பாதுகாக்கப்பட்டது (அஸ்ட்ரோஜித்தில் திறக்கவும்)')
      : displayContactPhone;
    const text = [
      '*AstroJit Vedic Marriage Bio-Data*',
      '',
      `*Name:* ${displayName} (${isGroom ? 'Groom' : 'Bride'})`,
      `*Profile ID:* ${profile.id || profile.matrimonyId}`,
      `*DOB:* ${dobWithDay}${profile.age ? ` (${profile.age} Yrs)` : ''}`,
      `*Height / Blood:* ${[profile.height, formattedWeight, profile.bloodGroup].filter(Boolean).join(' • ') || '—'}`,
      `*Star / Rasi:* ${star} (Padam ${padam}) / ${rasi}`,
      `*Caste / Gotram:* ${[religion, caste, subCaste].filter(Boolean).join(' • ')} | Gotra: ${gotra}${kulam ? ` | Kulam: ${kulam}` : ''}`,
      `*Education:* ${profile.highestEducation || profile.education || profile.degree || '—'}`,
      `*Profession:* ${profile.occupation || profile.jobTitle || '—'}${profile.company || profile.companyName ? ` at ${profile.company || profile.companyName}` : ''}`,
      formattedIncome ? `*Annual Income:* ${formattedIncome}` : null,
      `*Location:* ${workLocationFull}`,
      `*Contact:* ${contactLine}`,
      '',
      '_Verified on AstroJit Vedic Matrimony (www.astrojit.co.in)_',
    ].filter((line) => line !== null).join('\n');
    window.open(`https://api.whatsapp.com/send?text=${encodeURIComponent(text)}`, '_blank');
  };

  return (
    <div
      onClick={(e) => {
        if (e.target === e.currentTarget && onClose) onClose();
      }}
      className="fixed inset-0 z-[70] bg-slate-950/75 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4 print:p-0 print:bg-white print:static print:inset-auto"
    >
      <div className="bg-white dark:bg-[#1E1815] rounded-2xl sm:rounded-3xl max-w-4xl w-full max-h-[92vh] flex flex-col border border-amber-300 dark:border-amber-700/60 shadow-2xl overflow-hidden print:max-h-none print:block print:border-none print:shadow-none print:rounded-none print:max-w-none print:overflow-visible">

        {/* Top Control Bar (Always Sticky & Visible, Hidden on Print) */}
        <div className="shrink-0 bg-gradient-to-r from-[#5C1219] via-[#7C1D24] to-[#92400E] text-white p-3 sm:p-4 flex flex-wrap items-center justify-between gap-2 print:hidden">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-amber-300/20 border border-amber-300/40 flex items-center justify-center text-amber-200 shrink-0">
              <FileText className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-xs sm:text-sm font-black tracking-wide uppercase">
                {tr('Traditional Vedic Marriage Bio-Data', 'பாரம்பரிய வேத திருமண ஜாதக பயோடேட்டா')}
              </h3>
              <p className="text-[10px] text-amber-200/90">
                {tr('Executive print-ready dossier for prospective families & elders', 'அச்சு எடுக்க மற்றும் குடும்பத்தினருடன் பகிரத் தயாரான முழு வடிவம்')}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {horoscopeData && (
              <button
                type="button"
                onClick={() => setIncludeHoroscope((prev) => !prev)}
                className={`font-bold px-3 py-1.5 rounded-xl text-xs flex items-center gap-1.5 shadow-xs transition-colors cursor-pointer ${
                  includeHoroscope
                    ? 'bg-amber-300 text-amber-950 hover:bg-amber-200'
                    : 'bg-white/15 text-white hover:bg-white/25 border border-white/30'
                }`}
              >
                <BookOpen className="w-3.5 h-3.5" />
                <span>{includeHoroscope ? tr('Biodata + Horoscope PDF', 'பயோடேட்டா + ஜாதகம் PDF') : tr('Biodata Only', 'பயோடேட்டா மட்டும்')}</span>
              </button>
            )}
            <button
              onClick={handlePrint}
              className="bg-white text-[#7C1D24] hover:bg-amber-50 font-bold px-3 py-1.5 rounded-xl text-xs flex items-center gap-1.5 shadow-xs transition-colors cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>{tr('Print / Save PDF', 'அச்சு / PDF பதிவிறக்கு')}</span>
            </button>
            <button
              onClick={handleWhatsAppShare}
              className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold px-3 py-1.5 rounded-xl text-xs flex items-center gap-1.5 shadow-xs transition-colors cursor-pointer"
            >
              <Share2 className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">WhatsApp</span>
            </button>
            <button
              onClick={onClose}
              aria-label="Close Bio-Data"
              className="text-white/90 hover:text-white p-1.5 rounded-lg bg-white/10 hover:bg-white/20 transition-colors cursor-pointer ml-1"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Scrollable Body Wrapper (Full Height on Print) */}
        <div className="flex-1 overflow-y-auto bg-slate-100/80 dark:bg-stone-950/60 print:bg-white print:overflow-visible">
          {/* Printable Bio-Data Canvas */}
          <div
            id="printable-marriage-biodata-slip"
            ref={printRef}
            className="p-4 sm:p-7 bg-[#FFFDF7] space-y-4 print:p-5 text-slate-900 border-[6px] border-double border-amber-500/85 m-2 sm:m-4 rounded-2xl shadow-sm print:border-amber-700 print:m-0 print:rounded-none print:shadow-none"
          >
            {/* Print-Only Letterhead (Client's Referred Astrologer or Official Astrojit Default) */}
            <StandardPrintLetterhead
              user={user}
              isTa={lang === 'ta'}
              borderClass="border-amber-700"
              compact
              hideInvocation
            />

            {/* 1. ROYAL INVOCATION & HEADER */}
            <div className="text-center space-y-1 border-b-2 border-amber-400/70 pb-3 relative">
              <div className="text-xs sm:text-sm font-serif font-bold text-amber-900 tracking-[0.14em]">
                || श्री गणेशाय नमः || ॐ नमः शिवाय ||
              </div>
              <div className="text-[11px] sm:text-xs font-serif font-bold text-[#7C1D24]">
                || ஸ்ரீ மஹா கணபதியே நம: || குலதெய்வம் துணை ||
              </div>
              <h1 className="text-xl sm:text-2xl font-serif font-black tracking-[0.06em] text-slate-900 uppercase pt-1">
                {tr('Vedic Marriage Bio-Data', 'திருமண ஜாதகக் குறிப்பு (பயோடேட்டா)')}
              </h1>
              <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 pt-1 text-[10.5px] font-semibold text-amber-900">
                <span>
                  AstroJit ID: <strong className="font-mono font-black text-[#7C1D24]">{profile.id || profile.matrimonyId}</strong>
                </span>
                <span className="text-amber-400">•</span>
                <span className="uppercase tracking-wider text-slate-700 font-bold">
                  {isGroom ? tr('Groom Profile', 'மணமகன் சுயவிவரம்') : tr('Bride Profile', 'மணமகள் சுயவிவரம்')}
                </span>
                {(profile.isVerified || profile.account?.isVerified) && (
                  <>
                    <span className="text-amber-400">•</span>
                    <span className="inline-flex items-center gap-1 text-emerald-800 font-bold">
                      <ShieldCheck className="w-3 h-3 text-emerald-600" />
                      {tr('Vedic Verified', 'சான்றளிக்கப்பட்டது')}
                    </span>
                  </>
                )}
              </div>
            </div>

            {/* 2. EXECUTIVE CANDIDATE HERO CARD */}
            <div className="bg-white border border-amber-200/90 rounded-xl p-4 shadow-2xs space-y-3">
              <div className="flex flex-col sm:flex-row items-center sm:items-start gap-4 sm:gap-5">
                {/* Framed Portrait */}
                <div className="shrink-0 flex flex-col items-center">
                  <div className="w-32 h-40 sm:w-36 sm:h-44 rounded-xl overflow-hidden border-2 border-amber-500/80 shadow-sm bg-slate-100">
                    <img
                      src={photo}
                      onError={handleMatrimonyPhotoError(profile)}
                      alt={displayName}
                      className={`w-full h-full object-cover object-top ${shouldBlurPhoto ? 'blur-md scale-110' : ''}`}
                    />
                  </div>
                  {(profile.age || profile.height) && (
                    <span className="mt-1.5 text-[10px] font-bold text-amber-950 bg-amber-50 border border-amber-200 px-2.5 py-0.5 rounded-full">
                      {[profile.age ? `${profile.age} ${tr('Yrs', 'வயது')}` : null, profile.height].filter(Boolean).join(' • ')}
                    </span>
                  )}
                </div>

                {/* Formal Identity & Executive Summary Grid */}
                <div className="flex-1 w-full space-y-2.5">
                  <div className="border-b border-amber-100 pb-2 text-center sm:text-left">
                    <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
                      <h2 className="text-xl sm:text-2xl font-serif font-black text-slate-900 tracking-tight">
                        {displayName}
                      </h2>
                      <span className={`text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full border ${
                        isGroom ? 'bg-indigo-50 text-indigo-900 border-indigo-200' : 'bg-rose-50 text-rose-900 border-rose-200'
                      }`}>
                        {isGroom ? tr('Groom', 'மணமகன்') : tr('Bride', 'மணமகள்')}
                      </span>
                    </div>
                    <p className="text-xs text-slate-600 font-medium mt-1">
                      {[religion, caste !== '—' ? caste : null, subCaste].filter(Boolean).join(' • ')}
                      {gotra !== '—' ? <> • <strong className="text-slate-900">{tr('Gotra', 'கோத்திரம்')}: {gotra}</strong></> : null}
                      {kulam ? <> • <strong className="text-slate-900">{tr('Kulam', 'குலம்')}: {kulam}</strong></> : null}
                    </p>
                  </div>

                  {/* Clean Vector-Icon Key Facts */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-2 text-xs">
                    <div className="flex items-start gap-2">
                      <Calendar className="w-3.5 h-3.5 text-[#7C1D24] mt-0.5 shrink-0" />
                      <div>
                        <span className="text-[9.5px] uppercase tracking-wide text-slate-500 font-semibold block">{tr('Date of Birth & Age', 'பிறந்த தேதி & வயது')}</span>
                        <strong className="text-slate-900">{dobWithDay}{profile.age ? ` • ${profile.age} ${tr('Yrs', 'வயது')}` : ''}</strong>
                      </div>
                    </div>

                    <div className="flex items-start gap-2">
                      <User className="w-3.5 h-3.5 text-[#7C1D24] mt-0.5 shrink-0" />
                      <div>
                        <span className="text-[9.5px] uppercase tracking-wide text-slate-500 font-semibold block">{tr('Height, Weight & Blood Group', 'உயரம், எடை & இரத்த வகை')}</span>
                        <strong className="text-slate-900">
                          {[profile.height, formattedWeight, profile.bloodGroup].filter(Boolean).join(' • ') || '—'}
                        </strong>
                      </div>
                    </div>

                    <div className="flex items-start gap-2">
                      <GraduationCap className="w-3.5 h-3.5 text-[#7C1D24] mt-0.5 shrink-0" />
                      <div>
                        <span className="text-[9.5px] uppercase tracking-wide text-slate-500 font-semibold block">{tr('Qualification', 'கல்வித் தகுதி')}</span>
                        <strong className="text-slate-900">
                          {profile.highestEducation || profile.education || profile.degree || '—'}
                          {profile.specialization ? ` (${profile.specialization})` : ''}
                        </strong>
                        {profile.college && <span className="text-[10px] text-slate-500 block">{profile.college}</span>}
                      </div>
                    </div>

                    <div className="flex items-start gap-2">
                      <Briefcase className="w-3.5 h-3.5 text-[#7C1D24] mt-0.5 shrink-0" />
                      <div>
                        <span className="text-[9.5px] uppercase tracking-wide text-slate-500 font-semibold block">{tr('Profession & Organization', 'பணி & நிறுவனம்')}</span>
                        <strong className="text-slate-900">
                          {profile.occupation || profile.jobTitle || '—'}
                          {profile.company || profile.companyName ? ` — ${profile.company || profile.companyName}` : ''}
                        </strong>
                        {profile.employmentType && <span className="text-[10px] text-slate-500 block">{profile.employmentType}</span>}
                      </div>
                    </div>

                    <div className="flex items-start gap-2">
                      <IndianRupee className="w-3.5 h-3.5 text-emerald-700 mt-0.5 shrink-0" />
                      <div>
                        <span className="text-[9.5px] uppercase tracking-wide text-slate-500 font-semibold block">{tr('Annual Income', 'ஆண்டு வருமானம்')}</span>
                        <strong className="text-emerald-800">{formattedIncome || tr('Confidential / On Request', 'கோரிக்கையின் பேரில்')}</strong>
                      </div>
                    </div>

                    <div className="flex items-start gap-2">
                      <MapPin className="w-3.5 h-3.5 text-[#7C1D24] mt-0.5 shrink-0" />
                      <div>
                        <span className="text-[9.5px] uppercase tracking-wide text-slate-500 font-semibold block">{tr('Work Location', 'பணிபுரியும் இடம்')}</span>
                        <strong className="text-slate-900">{workLocationFull}</strong>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {profile.aboutMe && (
                <div className="pt-2.5 border-t border-amber-100 text-[11.5px] text-slate-700 leading-relaxed">
                  <span className="text-[9.5px] font-black uppercase tracking-wider text-[#7C1D24] mr-1.5">
                    {tr('Profile Summary:', 'சுய அறிமுகம்:')}
                  </span>
                  <span className="italic">{profile.aboutMe}</span>
                </div>
              )}
            </div>

            {/* 3. PERSONAL, COMMUNITY & LIFESTYLE DETAILS */}
            <div className="bg-white border border-amber-200/90 rounded-xl p-3.5 shadow-2xs">
              <SectionHeading icon={User} title={tr('Personal, Community & Lifestyle Details', 'தனிப்பட்ட, சமூகம் & வாழ்க்கை முறை விவரங்கள்')} />
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-x-3 gap-y-2.5">
                <FieldCell label={tr('Marital Status', 'திருமண நிலை')} value={formatMaritalStatus(profile.maritalStatus || 'Never Married', lang)} />
                <FieldCell label={tr('Physical Status', 'உடல் நிலை')} value={profile.physicalStatus || 'Normal'} />
                <FieldCell label={tr('Blood Group', 'இரத்த வகை')} value={profile.bloodGroup || '—'} highlight={Boolean(profile.bloodGroup)} />
                <FieldCell label={tr('Mother Tongue', 'தாய்மொழி')} value={profile.motherTongue || '—'} />
                <FieldCell label={tr('Religion & Caste', 'மதம் & சாதி')} value={[religion, caste !== '—' ? caste : null].filter(Boolean).join(' • ')} />
                <FieldCell label={tr('Sub-Caste / Sect', 'உட்பிரிவு')} value={subCaste || '—'} />
                <FieldCell label={tr('Gothram', 'கோத்திரம்')} value={gotra} />
                <FieldCell label={tr('Kulam / Kootam', 'குலம் / கூட்டம்')} value={kulam || '—'} />
                <FieldCell label={tr('Kuladeivam', 'குலதெய்வம்')} value={profile.kuladeivam || '—'} />
                <FieldCell label={tr('Eating Habits', 'உணவுப் பழக்கம்')} value={profile.eatingHabits || '—'} />
                <FieldCell
                  label={tr('Drinking / Smoking', 'மது / புகை பழக்கம்')}
                  value={[profile.drinkingHabits, profile.smokingHabits && profile.smokingHabits !== profile.drinkingHabits ? profile.smokingHabits : null].filter(Boolean).join(' / ') || 'No'}
                />
                <FieldCell
                  label={tr('Visa & Relocation', 'விசா & இடமாற்றம்')}
                  value={[profile.residentialStatus, profile.willingToRelocate].filter(Boolean).join(' • ') || '—'}
                />
                {profile.languagesKnown && (
                  <FieldCell className="col-span-2" label={tr('Languages Known', 'தெரிந்த மொழிகள்')} value={profile.languagesKnown} />
                )}
                {profile.hobbies && (
                  <FieldCell className="col-span-2" label={tr('Hobbies & Interests', 'விருப்பங்கள் & பொழுதுபோக்கு')} value={profile.hobbies} />
                )}
              </div>
            </div>

            {/* 4. ASTROLOGICAL COORDINATES + SOUTH INDIAN RASI CHART (D1) */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              {/* Box 1: Astrological Coordinates */}
              <div className="bg-amber-50/50 border border-amber-300/90 rounded-xl p-3.5 flex flex-col justify-between">
                <div>
                  <SectionHeading icon={Compass} title={tr('Vedic Horoscope Coordinates', 'வேத ஜாதகக் குறிப்புகள்')} />
                  <div className="grid grid-cols-2 gap-x-3 gap-y-2.5">
                    <FieldCell label={tr('Date of Birth', 'பிறந்த தேதி')} value={dobWithDay} />
                    <FieldCell label={tr('Birth Time', 'பிறந்த நேரம்')} value={birthTime12} />
                    <FieldCell className="col-span-2" label={tr('Birth Place', 'பிறந்த இடம்')} value={birthPlaceFull} />
                    <FieldCell label={tr('Star / Nakshatra', 'நட்சத்திரம்')} value={`${star} (${tr(`Padam ${padam}`, `பாதம் ${padam}`)})`} highlight />
                    <FieldCell label={tr('Rasi (Moon Sign)', 'ராசி')} value={rasi} highlight />
                    <FieldCell label={tr('Lagnam (Ascendant)', 'லக்னம்')} value={lagna} />
                    <FieldCell label={tr('Chevvai / Manglik', 'செவ்வாய் தோஷம்')} value={dosha} />
                    {profile.rahuKetuDosham && (
                      <FieldCell label={tr('Rahu-Ketu Dosham', 'ராகு-கேது தோஷம்')} value={profile.rahuKetuDosham} />
                    )}
                    {dashaBalText && (
                      <FieldCell className={profile.rahuKetuDosham ? '' : 'col-span-2'} label={tr('Birth Dasha Balance', 'பிறப்பு தசா இருப்பு')} value={dashaBalText} />
                    )}
                  </div>
                </div>
                {profile.horoscopeDocUrl && (
                  <div className="pt-2 mt-2 border-t border-amber-200/80 print:hidden">
                    <a
                      href={profile.horoscopeDocUrl}
                      download={profile.horoscopeDocName || 'Jathagam'}
                      target="_blank"
                      rel="noreferrer"
                      className="text-[11px] text-[#7C1D24] hover:underline font-bold inline-flex items-center gap-1"
                    >
                      <FileText className="w-3.5 h-3.5" />
                      <span>{tr('View / Download Attached Jathagam', 'இணைத்த ஜாதகத்தை பார்க்க / பதிவிறக்க')}</span>
                    </a>
                  </div>
                )}
              </div>

              {/* Box 2: South Indian Rasi Chart (D1) */}
              {horoscopeData?.planets?.length ? (
                <MiniKundliBox
                  titleTa="ராசிக் கட்டம் (தென்னிந்திய முறை)"
                  titleEn="South Indian Rasi Chart (D1)"
                  centerTa="ராசி"
                  centerEn="RASI (D1)"
                  planets={horoscopeData.planets}
                  useNavamsa={false}
                  isTa={isTa}
                />
              ) : (
                <div className="bg-white border border-amber-300/90 rounded-xl p-3 flex flex-col justify-center items-center text-center text-xs text-slate-500">
                  <Compass className="w-6 h-6 text-amber-500 mb-1" />
                  <p className="font-semibold text-slate-700">{tr('South Indian Rasi Chart', 'ராசிக் கட்டம்')}</p>
                  <p className="text-[10.5px] mt-0.5">{tr('Provide Date, Time & Place of Birth for exact Thirukanitha chart.', 'துல்லிய ஜாதகக் கட்டத்திற்கு பிறந்த தேதி, நேரம் மற்றும் இடம் தேவை.')}</p>
                </div>
              )}
            </div>

            {/* 5. FAMILY BACKGROUND & ANCESTRY */}
            <div className="bg-white border border-amber-200/90 rounded-xl p-3.5 shadow-2xs space-y-2.5">
              <SectionHeading icon={Users} title={tr('Family Background & Ancestry', 'குடும்ப விவரங்கள் & பூர்வீகம்')} />
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-x-3 gap-y-2.5">
                <FieldCell
                  label={tr("Father's Name", 'தந்தை பெயர்')}
                  value={profile.fatherName || '—'}
                  sub={profile.fatherOccupation}
                />
                <FieldCell
                  label={tr("Mother's Name", 'தாய் பெயர்')}
                  value={profile.motherName || '—'}
                  sub={profile.motherOccupation}
                />
                <FieldCell
                  label={tr('Brothers & Sisters', 'உடன்பிறப்புகள்')}
                  value={`${profile.brothersCount || 0} ${tr('Bro', 'சகோ')}${profile.brothersMarried ? ` (${profile.brothersMarried} ${tr('Married', 'திருமணம்')})` : ''}, ${profile.sistersCount || 0} ${tr('Sis', 'சகோதரி')}${profile.sistersMarried ? ` (${profile.sistersMarried} ${tr('Married', 'திருமணம்')})` : ''}`}
                />
                <FieldCell
                  label={tr('Native Place / Origin', 'பூர்வீகம் / சொந்த ஊர்')}
                  value={profile.nativePlace || profile.familyOrigin || profile.city || '—'}
                />
                <FieldCell
                  label={tr('Family Type & Values', 'குடும்ப வகை & பண்பு')}
                  value={[profile.familyType || 'Nuclear', profile.familyStatus, profile.familyValues || 'Moderate'].filter(Boolean).join(' • ')}
                />
                {profile.maternalUncle && (
                  <FieldCell label={tr('Maternal Uncle (Thaimaman)', 'தாய்மாமன்')} value={profile.maternalUncle} />
                )}
                {profile.familyAssets && (
                  <FieldCell className="col-span-2" label={tr('Family Property / Assets', 'குடும்ப சொத்து விவரம்')} value={profile.familyAssets} />
                )}
              </div>

              {Array.isArray(profile.photoGallery) && profile.photoGallery.length > 0 && (
                <div className="pt-2.5 border-t border-amber-100 flex flex-wrap items-center gap-2">
                  <span className="text-[9.5px] font-bold uppercase tracking-wider text-slate-400 mr-1">
                    {tr('Additional Photos:', 'கூடுதல் புகைப்படங்கள்:')}
                  </span>
                  {profile.photoGallery.map((gUrl, idx) => (
                    <img
                      key={idx}
                      src={gUrl}
                      alt={`Photo ${idx + 1}`}
                      className={`w-14 h-16 rounded-lg object-cover object-top border border-amber-200 ${shouldBlurPhoto ? 'blur-sm' : ''}`}
                    />
                  ))}
                </div>
              )}
            </div>

            {/* 6. PARTNER PREFERENCES & EXPECTATIONS */}
            {hasPartnerPrefs && (
              <div className="bg-white border border-amber-200/90 rounded-xl p-3.5 shadow-2xs space-y-2.5">
                <SectionHeading icon={Heart} title={tr('Partner Preferences & Expectations', 'வாழ்க்கைத் துணை எதிர்பார்ப்புகள்')} />
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-x-3 gap-y-2">
                  {(prefMinAge || prefMaxAge) && (
                    <FieldCell label={tr('Preferred Age', 'வயது வரம்பு')} value={`${prefMinAge || '—'} – ${prefMaxAge || '—'} ${tr('Yrs', 'வயது')}`} />
                  )}
                  {(prefMinH || prefMaxH) && (
                    <FieldCell label={tr('Preferred Height', 'உயர வரம்பு')} value={`${prefMinH || '—'} – ${prefMaxH || '—'}`} />
                  )}
                  {prefs.maritalStatus && (
                    <FieldCell label={tr('Marital Status', 'திருமண நிலை')} value={prefs.maritalStatus} />
                  )}
                  {(prefs.religion || prefs.caste || prefs.subCaste) && (
                    <FieldCell
                      label={tr('Community & Caste', 'சமூகம் & சாதி')}
                      value={[prefs.religion, prefs.caste, prefs.subCaste].filter(Boolean).join(' • ')}
                    />
                  )}
                  {prefs.gothramPreference && (
                    <FieldCell label={tr('Gothram / Kulam Pref', 'கோத்திரம் / குலம்')} value={prefs.gothramPreference} />
                  )}
                  {prefs.education && (
                    <FieldCell label={tr('Education', 'கல்வி')} value={prefs.education} />
                  )}
                  {(prefs.employmentType || prefs.occupation) && (
                    <FieldCell label={tr('Profession', 'பணி')} value={[prefs.employmentType, prefs.occupation].filter(Boolean).join(' • ')} />
                  )}
                  {prefs.income && (
                    <FieldCell label={tr('Minimum Income', 'குறைந்தபட்ச வருமானம்')} value={prefs.income} />
                  )}
                  {(prefs.stateCity || prefs.location || prefs.country) && (
                    <FieldCell label={tr('Preferred Location', 'விருப்ப இடம்')} value={[prefs.stateCity || prefs.location, prefs.country].filter(Boolean).join(', ')} />
                  )}
                  {(prefs.diet || prefs.smoking || prefs.drinking) && (
                    <FieldCell label={tr('Diet & Lifestyle', 'உணவு & பழக்கம்')} value={[prefs.diet, prefs.smoking ? `Smoking: ${prefs.smoking}` : null].filter(Boolean).join(' • ')} />
                  )}
                  {(prefs.horoscopeMatch || prefs.minPorutham || prefs.doshaPreference) && (
                    <FieldCell
                      className="col-span-2"
                      label={tr('Horoscope & Dosha Preference', 'ஜாதக & தோஷ விருப்பம்')}
                      value={[prefs.horoscopeMatch, prefs.minPorutham, prefs.doshaPreference].filter(Boolean).join(' • ')}
                    />
                  )}
                </div>
                {(prefs.specialExpectations || profile.partnerExpectations) && (
                  <p className="text-[11px] text-slate-700 pt-2 border-t border-amber-100 leading-relaxed">
                    <strong className="text-[#7C1D24] uppercase text-[9.5px] tracking-wider mr-1.5">{tr('Note:', 'குறிப்பு:')}</strong>
                    {prefs.specialExpectations || profile.partnerExpectations}
                  </p>
                )}
              </div>
            )}

            {/* 7. FORMAL CONTACT DETAILS FOR ALLIANCE DISCUSSION */}
            <div className="bg-amber-50/50 border border-amber-300/90 rounded-xl p-3.5 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 text-xs">
              <div className="space-y-1">
                <span className="text-[10px] text-[#7C1D24] block font-black uppercase tracking-wider">
                  {tr('Contact Details for Alliance Discussion', 'திருமணத் தொடர்பு விவரங்கள்')}
                </span>
                {profile.contactPerson && (
                  <p className="text-[11px] text-slate-700 font-semibold">
                    {tr('Contact Person', 'தொடர்பு நபர்')}: <strong className="text-slate-900">{profile.contactPerson}</strong>
                    {profile.contactPersonRelation ? ` (${profile.contactPersonRelation})` : ''}
                    {profile.bestTimeToCall ? ` • ${tr('Best Time', 'உகந்த நேரம்')}: ${profile.bestTimeToCall}` : ''}
                  </p>
                )}
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-sm font-bold text-slate-900">
                  <span className="inline-flex items-center gap-1.5">
                    <Phone className="w-3.5 h-3.5 text-[#7C1D24]" />
                    <span>{displayContactPhone}</span>
                  </span>
                  {displayWhatsappPhone && (
                    <span className="text-xs font-semibold text-emerald-800">WhatsApp: {displayWhatsappPhone}</span>
                  )}
                  {displayAltPhone && (
                    <span className="text-xs font-semibold text-slate-600">Alt: {displayAltPhone}</span>
                  )}
                  {isContactLocked && (
                    <span className="inline-flex items-center gap-1 text-[10px] font-sans font-bold text-amber-800 bg-amber-100 border border-amber-300 px-2 py-0.5 rounded-full">
                      <Lock className="w-2.5 h-2.5" /> {tr('Protected — Accept Interest or Unlock', 'பாதுகாக்கப்பட்டது — விருப்பம் ஏற்கப்பட்டதும் தெரியும்')}
                    </span>
                  )}
                </div>
                <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[11px] text-slate-600">
                  <span className="inline-flex items-center gap-1">
                    <Mail className="w-3 h-3 text-amber-800" />
                    <span>{displayContactEmail}</span>
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="w-3 h-3 text-amber-800" />
                    <span>{profile.currentResidence || workLocationFull}</span>
                  </span>
                </div>
              </div>

              <div className="sm:text-right shrink-0 border-t sm:border-t-0 sm:border-l border-amber-200/90 pt-2 sm:pt-0 sm:pl-4">
                <div className="inline-flex items-center gap-1 text-[10px] font-black uppercase tracking-wider text-emerald-800">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                  <span>AstroJit Vedic Matrimony</span>
                </div>
                <span className="text-[11px] font-bold text-[#7C1D24] block">www.astrojit.co.in</span>
                <span className="text-[9.5px] text-slate-500 block">{tr('Thirukanitha Authenticated', 'திருக்கணிதச் சான்றளிக்கப்பட்டது')}</span>
              </div>
            </div>

            {/* Footer Blessing */}
            <div className="text-center pt-2 text-[10px] text-amber-900/90 font-serif italic border-t border-amber-200/90">
              || சுபமஸ்து • கல்யாண ப்ராப்திரஸ்து • சர்வ மங்களா மாங்கல்யே சிவே சர்வார்த்த சாதிகே ||
            </div>

            {/* PAGE 2: COMBINED HOROSCOPE SUMMARY (PRINT-READY A4 PAGE) */}
            {includeHoroscope && horoscopeData && (
              <div className="pt-6 mt-6 border-t-4 border-double border-amber-400 space-y-4 print:break-before-page print:pt-2 print:mt-0 print:border-t-0">
                <div className="flex justify-center print:hidden">
                  <span className="text-[10px] font-black uppercase tracking-wider px-3 py-0.5 rounded-full bg-amber-100 text-amber-900 border border-amber-300">
                    {tr('Page 2 (Prints on Separate Sheet) • Complete Horoscope Summary', 'பக்கம் 2 (தனிப் பக்கமாக அச்சாகும்) • முழு ஜாதக சுருக்கம்')}
                  </span>
                </div>
                <div className="text-center border-b-2 border-amber-300 pb-2.5">
                  <div className="text-xs font-serif font-bold text-[#7C1D24]">
                    || ஸ்ரீ மஹா கணபதியே நம: ||
                  </div>
                  <h2 className="text-base sm:text-lg font-serif font-black uppercase text-slate-900 tracking-wide">
                    {tr(`Thirukanitha Horoscope Summary — ${displayName}`, `திருக்கணித ஜாதக சுருக்கம் — ${displayName}`)}
                  </h2>
                  <p className="text-[10.5px] text-amber-900 font-semibold mt-0.5">
                    {tr('DOB', 'பிறந்த தேதி')}: {dobWithDay} • {tr('Time', 'நேரம்')}: {birthTime12} • {tr('Place', 'இடம்')}: {birthPlaceFull}
                  </p>
                </div>

                {/* Rasi (D1) & Navamsa (D9) Side-by-Side */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <MiniKundliBox
                    titleTa="ராசி கட்டம் (D1)"
                    titleEn="Rasi Chart (D1)"
                    centerTa="ராசி"
                    centerEn="RASI (D1)"
                    planets={horoscopeData.planets || []}
                    useNavamsa={false}
                    isTa={isTa}
                  />
                  <MiniKundliBox
                    titleTa="நவாம்ச கட்டம் (D9)"
                    titleEn="Navamsa Chart (D9)"
                    centerTa="நவாம்சம்"
                    centerEn="NAVAMSA (D9)"
                    planets={horoscopeData.planets || []}
                    useNavamsa={true}
                    isTa={isTa}
                  />
                </div>

                {/* Planetary Positions Table */}
                <div className="bg-white border border-amber-300/90 rounded-xl overflow-hidden">
                  <div className="bg-amber-100/80 px-3 py-1.5 text-[10.5px] font-black text-[#6E1721] uppercase tracking-wider border-b border-amber-200">
                    {tr('Planetary Longitudes & Star Positions (Nirayana)', 'கிரக பாதசாரம் & நட்சத்திர நிலை')}
                  </div>
                  <table className="w-full text-[10.5px] border-collapse">
                    <thead>
                      <tr className="bg-amber-50/70 text-amber-950 font-bold border-b border-amber-200 text-left">
                        <th className="py-1.5 px-2.5">{tr('Planet', 'கிரகம்')}</th>
                        <th className="py-1.5 px-2">{tr('Rasi', 'ராசி')}</th>
                        <th className="py-1.5 px-2">{tr('Navamsa', 'நவாம்சம்')}</th>
                        <th className="py-1.5 px-2">{tr('Degree', 'பாகை')}</th>
                        <th className="py-1.5 px-2">{tr('Nakshatra & Pada', 'நட்சத்திரம் & பாதம்')}</th>
                        <th className="py-1.5 px-2">{tr('Status', 'நிலை')}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {(horoscopeData.planets || []).filter((p) => !p.isMandi).map((p) => {
                        const rInfo = RASHIS[p.rasi];
                        const d9Idx = p.navamsa ?? p.div?.D9;
                        const d9Info = typeof d9Idx === 'number' ? RASHIS[d9Idx] : null;
                        const nInfo = (p.nakshatra !== undefined && p.nakshatra !== null) ? NAKSHATRAS[p.nakshatra] : p.nakshatraInfo;
                        return (
                          <tr key={p.id} className="border-b border-amber-100 text-slate-800">
                            <td className="py-1 px-2.5 font-bold">
                              {isTa ? (p.info?.ta || p.id) : (p.info?.en || p.id)}
                              {p.isRetrograde ? (isTa ? ' (வ)' : ' (R)') : ''}
                            </td>
                            <td className="py-1 px-2">{isTa ? (rInfo?.ta || '') : (rInfo?.en || '')}</td>
                            <td className="py-1 px-2">{isTa ? (d9Info?.ta || '—') : (d9Info?.en || '—')}</td>
                            <td className="py-1 px-2 font-mono text-[10px]">{p.degInSign || '—'}</td>
                            <td className="py-1 px-2">
                              {isTa ? (nInfo?.ta || '—') : (nInfo?.en || '—')} ({isTa ? `பா ${p.pada || 1}` : `Pd ${p.pada || 1}`})
                            </td>
                            <td className="py-1 px-2">
                              {p.isRetrograde ? (
                                <span className="text-amber-800 font-semibold">{tr('Retrograde', 'வக்ரம்')}</span>
                              ) : p.id === 'lagna' ? (
                                <span className="text-[#7C1D24] font-semibold">{tr('Ascendant', 'லக்னம்')}</span>
                              ) : (
                                <span className="text-slate-600">{tr('Direct', 'நேர்கதி')}</span>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>

                {/* Dasha Balance & Mahadasha Timeline */}
                {(() => {
                  const dashaList = horoscopeData.dashaTable || horoscopeData.dashaTimeline || [];
                  const dBal = horoscopeData.summary?.dashaBalance || horoscopeData.dashaBalance;
                  const curDasha = horoscopeData.summary?.currentDashaToday;
                  if (!dashaList.length) return null;
                  return (
                    <div className="bg-amber-50/50 border border-amber-300/90 rounded-xl p-3 space-y-2">
                      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-amber-200 pb-1.5">
                        <span className="text-[10.5px] font-black text-[#6E1721] uppercase tracking-wider">
                          {tr('Vimshottari Mahadasha Periods', 'விம்சோத்தரி மகா தசை விவரம்')}
                        </span>
                        {dBal && (
                          <span className="text-[10px] font-bold text-[#7C1D24]">
                            {tr('Birth Dasha Balance', 'ஜனன தசை இருப்பு')}: {isTa
                              ? (dBal.textTa || `${dBal.lord?.nameTa || dBal.lordTa || ''} (${dBal.years}ஆ ${dBal.months}மா ${dBal.days}நா)`)
                              : (dBal.textEn || `${dBal.lord?.nameEn || dBal.lordEn || ''} (${dBal.years}y ${dBal.months}m ${dBal.days}d)`)}
                          </span>
                        )}
                      </div>
                      {curDasha && (
                        <div className="text-[10.5px] font-bold text-amber-950 bg-amber-100/80 border border-amber-300 rounded-lg px-2.5 py-1 flex flex-wrap items-center justify-between gap-1">
                          <span>
                            {tr('Current Running Dasha', 'நடப்பு தசை - புத்தி')}: {isTa ? curDasha.textTa : curDasha.textEn}
                          </span>
                          <span className="font-mono text-[10px] text-amber-900">
                            {curDasha.startDate} – {curDasha.endDate}
                          </span>
                        </div>
                      )}
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-1.5 text-[10px]">
                        {dashaList.slice(0, 9).map((d, idx) => {
                          const lordLabel = isTa
                            ? (d.lord?.nameTa || d.lordTa || (typeof d.lord === 'string' ? d.lord : ''))
                            : (d.lord?.nameEn || d.lordEn || (typeof d.lord === 'string' ? d.lord : ''));
                          return (
                            <div
                              key={idx}
                              className={`border rounded-lg px-2 py-1 flex items-center justify-between gap-1 ${
                                d.isOngoingToday
                                  ? 'bg-amber-100/90 border-amber-500 ring-1 ring-amber-400/50'
                                  : 'bg-white border-amber-200'
                              }`}
                            >
                              <span className="font-bold text-slate-900">
                                {lordLabel}{d.isOngoingToday ? ' ★' : ''}
                              </span>
                              <span className="font-mono text-[9.5px] text-slate-600">{d.startDate} – {d.endDate}</span>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  );
                })()}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
