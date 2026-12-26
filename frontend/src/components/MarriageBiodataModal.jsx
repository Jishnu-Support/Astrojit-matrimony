import React, { useRef, useState, useMemo, useEffect } from 'react';
import { Printer, Download, Share2, X, Sparkles, MapPin, Phone, Mail, Award, CheckCircle2, Heart, BookOpen, Lock } from 'lucide-react';
import { useLang } from '../i18n';
import { formatNakshatra, formatRasi, formatDosha } from '../matrimonyLocalization';
import { printElementById } from '../utils/printHelper';
import { formatDobDDMMYYYY } from '../utils/dateUtils';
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

function normalizeDobForEngine(raw) {
  if (!raw) return null;
  const s = String(raw).trim();
  if (/^\d{4}-\d{2}-\d{2}/.test(s)) return s.slice(0, 10);
  const dmy = s.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/);
  if (dmy) return `${dmy[3]}-${dmy[2].padStart(2, '0')}-${dmy[1].padStart(2, '0')}`;
  return null;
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

function MiniKundliBox({ titleTa, titleEn, centerTa, centerEn, planets = [], useNavamsa = false, isTa = false }) {
  const byRasi = Array.from({ length: 12 }, () => []);
  planets.forEach((p) => {
    if (p.isMandi) return;
    const r = useNavamsa ? (p.navamsa ?? p.div?.D9 ?? p.navamsaRasi) : p.rasi;
    if (typeof r === 'number' && r >= 0 && r < 12) byRasi[r].push(p);
  });

  return (
    <div className="bg-white border border-amber-300 rounded-xl p-2.5">
      <div className="text-[11px] font-black text-amber-950 uppercase tracking-wider border-b border-amber-200 pb-1 mb-2 flex items-center justify-between">
        <span>{isTa ? titleTa : titleEn}</span>
        <span className="text-[9.5px] text-amber-700 font-normal">Thirukanitha</span>
      </div>
      <div className="grid grid-cols-4 grid-rows-4 gap-0.5 text-[9.5px] font-bold text-center h-44 border-2 border-amber-700/80 bg-amber-50/20 p-0.5 rounded">
        {SOUTH_INDIAN_GRID.map((cell) => {
          const occ = byRasi[cell.rasi] || [];
          const hasLagna = occ.some((p) => p.id === 'lagna');
          return (
            <div
              key={cell.rasi}
              style={{ gridRowStart: cell.row + 1, gridColumnStart: cell.col + 1 }}
              className={`border border-amber-300 flex flex-col justify-between p-0.5 overflow-hidden ${hasLagna ? 'bg-amber-50' : 'bg-white'}`}
            >
              <span className="text-[7.5px] text-slate-400 leading-none text-left">{isTa ? cell.ta : cell.en}</span>
              <div className="flex flex-wrap justify-center gap-x-1 leading-tight my-auto">
                {occ.map((p) => {
                  const lbl = isTa ? (SHORT_PLANET_TA[p.id] || p.id) : (SHORT_PLANET_EN[p.id] || p.id);
                  const retro = p.isRetrograde ? (isTa ? '(வ)' : '(R)') : '';
                  return (
                    <span key={p.id} className={p.id === 'lagna' ? 'text-rose-800 font-black' : p.id === 'moon' ? 'text-indigo-800' : 'text-slate-900'}>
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
          className="relative overflow-hidden border-2 border-amber-600 bg-amber-100/50 flex flex-col items-center justify-center p-1 text-center"
        >
          <img
            src="/sri-yantra-center.png"
            alt=""
            aria-hidden="true"
            className="pointer-events-none select-none absolute inset-0 m-auto w-[84%] h-[84%] object-contain opacity-[0.14]"
          />
          <span className="relative z-10 text-xs font-black text-rose-800">{isTa ? centerTa : centerEn}</span>
        </div>
      </div>
    </div>
  );
}

export default function MarriageBiodataModal({ profile, isOpen, onClose }) {
  const { lang, t } = useLang();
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
      const dobTime = normalizeTimeForEngine(profile.dobTime || profile.birthTime);
      const place = profile.dobPlace || profile.birthPlace || profile.city || 'Chennai';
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

  // Unilingual helper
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

  const star = liveStarEn || profile.nakshatra || profile.starNakshatra || '—';
  const rasi = liveRasiEn || profile.rasi || profile.rasiMoonSign || '—';
  const lagna = liveLagnaEn || profile.lagna || profile.lagnamAscendant || '—';
  const padam = livePadam || profile.padam || profile.pada || 1;
  const dosha = profile.manglikStatus || profile.manglikDosha || profile.doshaDetails || 'No Dosham (Normal)';
  const gotra = profile.gotra || '—';
  const kulam = profile.kulam || '';
  const religion = profile.religion || 'Hindu';
  const caste = profile.caste || '—';
  const subCaste = profile.subCaste || profile.sect || '';
  const rawContactPhone = String(profile.mobile || profile.contact?.mobile || '').trim();
  const isContactLocked = profile.contactUnlocked === false || rawContactPhone.includes('*');
  const displayContactPhone = isContactLocked
    ? (rawContactPhone || '**********')
    : (/\d{7,}/.test(rawContactPhone) ? rawContactPhone : '—');
  const rawWhatsappPhone = String(profile.contact?.whatsapp || '').trim();
  const displayWhatsappPhone = !isContactLocked && /\d{7,}/.test(rawWhatsappPhone) && rawWhatsappPhone !== displayContactPhone ? rawWhatsappPhone : '';
  const shouldBlurPhoto = /blur/i.test(String(profile.photoPrivacy || '')) && isContactLocked;
  const formattedWeight = profile.weight
    ? (/^\d+(\.\d+)?$/.test(String(profile.weight).trim()) ? `${String(profile.weight).trim()} kg` : String(profile.weight).trim())
    : '';

  const handlePrint = () => {
    printElementById('printable-marriage-biodata-slip', `Biodata_${displayName || 'Matrimony'}`);
  };

  const handleWhatsAppShare = () => {
    const contactLine = isContactLocked
      ? tr('Protected (Unlock on AstroJit Matrimony)', 'பாதுகாக்கப்பட்டது (அஸ்ட்ரோஜித்தில் திறக்கவும்)')
      : displayContactPhone;
    const text = `*AstroJit Vedic Marriage Bio-Data*\n\n*Name:* ${displayName}\n*Profile ID:* ${profile.id || profile.matrimonyId}\n*DOB:* ${formatDobDDMMYYYY(profile.dob)}\n*Star / Rasi:* ${star} / ${rasi}\n*Gotram:* ${gotra}${kulam ? `\n*Kulam:* ${kulam}` : ''}\n*Education:* ${profile.highestEducation || profile.degree || '—'}\n*Occupation:* ${profile.occupation || profile.jobTitle || '—'}\n*Location:* ${profile.city || profile.workLocation || '—'}\n*Contact:* ${contactLine}\n\n_Verified through AstroJit Vedic Matrimony_`;
    window.open(`https://api.whatsapp.com/send?text=${encodeURIComponent(text)}`, '_blank');
  };

  return (
    <div
      onClick={(e) => {
        if (e.target === e.currentTarget && onClose) onClose();
      }}
      className="fixed inset-0 z-[70] bg-slate-950/75 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4 print:p-0 print:bg-white print:static print:inset-auto"
    >
      <div className="bg-white dark:bg-[#1E1815] rounded-2xl sm:rounded-3xl max-w-3xl w-full max-h-[92vh] flex flex-col border border-amber-300 dark:border-amber-700/60 shadow-2xl overflow-hidden print:max-h-none print:block print:border-none print:shadow-none print:rounded-none print:max-w-none print:overflow-visible">
        
        {/* Top Control Bar (Always Sticky & Visible, Hidden on Print) */}
        <div className="shrink-0 bg-gradient-to-r from-amber-700 via-rose-700 to-amber-800 text-white p-3 sm:p-4 flex flex-wrap items-center justify-between gap-2 print:hidden">
          <div className="flex items-center gap-2">
            <span className="text-xl">📜</span>
            <div>
              <h3 className="text-xs sm:text-sm font-black tracking-wide uppercase">
                {tr('Traditional Vedic Marriage Bio-Data', 'பாரம்பரிய வேத திருமண ஜாதக பயோடேட்டா')}
              </h3>
              <p className="text-[10px] text-amber-200">
                {tr('Ready to print or share with prospective families & elders', 'அச்சு எடுக்க மற்றும் உறவினர்களுடன் பகிரத் தயாரான வடிவம்')}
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
              className="bg-white dark:bg-[#1E1815] text-rose-800 dark:text-rose-300 hover:bg-amber-50 dark:hover:bg-stone-800/70 font-bold px-3 py-1.5 rounded-xl text-xs flex items-center gap-1.5 shadow-xs transition-colors cursor-pointer"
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
        <div className="flex-1 overflow-y-auto print:overflow-visible">
        {/* Printable Bio-Data Canvas */}
        <div id="printable-marriage-biodata-slip" ref={printRef} className="p-4 sm:p-8 bg-[#FFFDF9] space-y-5 print:p-6 text-slate-900 border-8 border-double border-amber-300/80 m-2 sm:m-4 rounded-2xl print:border-amber-700 print:m-0 print:rounded-none">
          
          {/* Vedic Invocation Header */}
          <div className="text-center space-y-1 border-b-2 border-amber-300/80 pb-3">
            <div className="text-base sm:text-lg font-serif font-black text-amber-900 tracking-widest">
              || श्री गणेशाय नमः || ॐ नमः शिवाय ||
            </div>
            <div className="text-xs sm:text-sm font-serif font-bold text-rose-800">
              || ஸ்ரீ மஹா கணபதியே நம: || குலதெய்வம் துணை ||
            </div>
            <h1 className="text-lg sm:text-2xl font-black tracking-tight text-slate-900 uppercase pt-1">
              {tr('Vedic Marriage Bio-Data', 'திருமண ஜாதகக் குறிப்பு (பயோடேட்டா)')}
            </h1>
            <p className="text-[10px] sm:text-xs text-amber-800 font-semibold">
              AstroJit Matrimony ID: <span className="font-mono font-black text-rose-700">{profile.id || profile.matrimonyId}</span>
            </p>
          </div>

          {/* Top Profile Summary Card with Photo */}
          <div className="flex flex-col sm:flex-row items-center sm:items-start gap-4 sm:gap-6 bg-white p-4 rounded-xl border border-amber-200 shadow-2xs">
            <div className="w-32 h-40 sm:w-36 sm:h-44 rounded-xl overflow-hidden border-2 border-amber-400 shadow-md shrink-0 bg-slate-100">
              <img src={photo} onError={handleMatrimonyPhotoError(profile)} alt={displayName} className={`w-full h-full object-cover object-top ${shouldBlurPhoto ? 'blur-md scale-110' : ''}`} />
            </div>

            <div className="flex-1 space-y-1.5 text-center sm:text-left">
              <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
                <h2 className="text-xl sm:text-2xl font-black text-slate-900">{displayName}</h2>
                <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                  isGroom ? 'bg-indigo-100 text-indigo-900 border border-indigo-200' : 'bg-pink-100 text-pink-900 border border-pink-200'
                }`}>
                  {isGroom ? tr('Groom (மணமகன்)', 'மணமகன்') : tr('Bride (மணமகள்)', 'மணமகள்')}
                </span>
                {(profile.isVerified || profile.account?.isVerified) && (
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-blue-100 text-blue-800 border border-blue-200 flex items-center gap-1">
                    <CheckCircle2 className="w-3 h-3 text-blue-600" /> {tr('Vedic Verified', 'சான்றளிக்கப்பட்டது')}
                  </span>
                )}
              </div>

              <p className="text-xs text-slate-600 font-medium">
                {religion} • {caste} {subCaste ? `• ${subCaste}` : ''} • <strong className="text-slate-900">Gotra: {gotra}</strong>{kulam ? <> • <strong className="text-slate-900">{tr('Kulam', 'குலம்')}: {kulam}</strong></> : null}
              </p>

              <p className="text-xs text-slate-700 font-semibold">
                🎓 {profile.highestEducation || profile.degree || 'Graduate'} {profile.specialization ? `(${profile.specialization})` : ''}
              </p>

              <p className="text-xs text-slate-800 font-bold">
                💼 {profile.occupation || profile.jobTitle || 'Professional'} {profile.company || profile.companyName ? `at ${profile.company || profile.companyName}` : ''}
              </p>

              <p className="text-xs text-emerald-800 font-bold">
                💰 {tr('Annual Income', 'ஆண்டு வருமானம்')}: {profile.annualIncome || 'Confidential / On Request'}
              </p>

              <p className="text-xs text-slate-600">
                📍 {tr('Work Location', 'பணிபுரியும் இடம்')}: {profile.city || profile.workLocation || 'India'}
              </p>
            </div>
          </div>

          {/* 2-Column: Horoscopes & Details */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            
            {/* Box 1: Astrological Coordinates (Jathagam) */}
            <div className="bg-amber-50/60 border border-amber-300 rounded-xl p-3.5 space-y-2.5">
              <h3 className="text-xs font-black text-amber-950 uppercase tracking-wider border-b border-amber-200 pb-1 flex items-center gap-1.5">
                <span>🕉️</span> {tr('Astrological Coordinates', 'ஜாதகக் குறிப்புகள்')}
              </h3>

              <div className="grid grid-cols-2 gap-2 text-xs">
                <div>
                  <span className="text-[10px] text-amber-900/70 block font-semibold">{tr('Date of Birth', 'பிறந்த தேதி')}</span>
                  <strong className="text-slate-900">{formatDobDDMMYYYY(profile.dob)}</strong>
                </div>
                <div>
                  <span className="text-[10px] text-amber-900/70 block font-semibold">{tr('Birth Time & Place', 'பிறந்த நேரம் & இடம்')}</span>
                  <strong className="text-slate-900">{profile.dobTime || profile.birthTime || '—'}, {profile.dobPlace || profile.birthPlace || '—'}</strong>
                </div>
                <div>
                  <span className="text-[10px] text-amber-900/70 block font-semibold">{tr('Star / Nakshatra', 'நட்சத்திரம்')}</span>
                  <strong className="text-rose-900">{star} (Padam {padam})</strong>
                </div>
                <div>
                  <span className="text-[10px] text-amber-900/70 block font-semibold">{tr('Rasi (Moon Sign)', 'ராசி')}</span>
                  <strong className="text-rose-900">{rasi}</strong>
                </div>
                <div>
                  <span className="text-[10px] text-amber-900/70 block font-semibold">{tr('Lagnam (Ascendant)', 'லக்னம்')}</span>
                  <strong className="text-slate-900">{lagna}</strong>
                </div>
                <div>
                  <span className="text-[10px] text-amber-900/70 block font-semibold">{tr('Gothram', 'கோத்திரம்')}</span>
                  <strong className="text-slate-900">{gotra}</strong>
                </div>
                <div className="col-span-2">
                  <span className="text-[10px] text-amber-900/70 block font-semibold">{tr('Chevvai / Manglik Status', 'செவ்வாய் தோஷம்')}</span>
                  <strong className="text-slate-900">{dosha}</strong>
                </div>
              </div>
            </div>

            {/* Box 2: South Indian Traditional Rasi Kattam (Chart) */}
            {horoscopeData?.planets?.length ? (
              <MiniKundliBox
                titleTa="ராசிக் கட்டம் (தென்னிந்திய முறை)"
                titleEn="South Indian Rasi Chart (D1)"
                centerTa="ராசி"
                centerEn="RASI (D1)"
                planets={horoscopeData.planets}
                useNavamsa={false}
                isTa={lang === 'ta'}
              />
            ) : (
            <div className="bg-white border border-amber-300 rounded-xl p-3 space-y-2">
              <h3 className="text-xs font-black text-amber-950 uppercase tracking-wider border-b border-amber-200 pb-1 flex items-center justify-between">
                <span>{tr('South Indian Rasi Chart', 'ராசிக் கட்டம் (தென்னிந்திய முறை)')}</span>
                <span className="text-[10px] text-amber-700 font-normal">Thirukanitha</span>
              </h3>

              {/* 4x4 Traditional Vedic Kundli Grid */}
              <div className="grid grid-cols-4 grid-rows-4 gap-1 text-[10px] font-bold text-center h-44 border-2 border-amber-700/80 bg-amber-50/20 p-1 rounded">
                {/* Row 1: Pisces, Aries, Taurus, Gemini */}
                <div className="border border-amber-300 flex flex-col justify-between p-1 bg-white">
                  <span className="text-[8px] text-slate-400">மீனம்</span>
                  <span className="text-amber-800 text-[9px]">{lagna.includes('Meena') ? 'லக்னம்' : ''}</span>
                </div>
                <div className="border border-amber-300 flex flex-col justify-between p-1 bg-white">
                  <span className="text-[8px] text-slate-400">மேஷம்</span>
                  <span className="text-amber-800 text-[9px]">{rasi.includes('Mesha') ? 'சந்திரன்' : ''}</span>
                </div>
                <div className="border border-amber-300 flex flex-col justify-between p-1 bg-white">
                  <span className="text-[8px] text-slate-400">ரிஷபம்</span>
                  <span className="text-amber-800 text-[9px]">{rasi.includes('Vrishabha') ? 'சந்திரன்' : ''}</span>
                </div>
                <div className="border border-amber-300 flex flex-col justify-between p-1 bg-white">
                  <span className="text-[8px] text-slate-400">மிதுனம்</span>
                  <span className="text-amber-800 text-[9px]">{rasi.includes('Mithuna') ? 'சந்திரன்' : ''}</span>
                </div>

                {/* Row 2: Aquarius, Center-Span, Cancer */}
                <div className="border border-amber-300 flex flex-col justify-between p-1 bg-white">
                  <span className="text-[8px] text-slate-400">கும்பம்</span>
                  <span className="text-amber-800 text-[9px]">{rasi.includes('Kumbha') ? 'சந்திரன்' : ''}</span>
                </div>
                <div className="col-span-2 row-span-2 relative overflow-hidden border-2 border-amber-600 bg-amber-100/50 flex flex-col items-center justify-center p-1 text-center">
                  <img
                    src="/sri-yantra-center.png"
                    alt=""
                    aria-hidden="true"
                    className="pointer-events-none select-none absolute inset-0 m-auto w-[84%] h-[84%] object-contain opacity-[0.14]"
                  />
                  <span className="relative z-10 text-sm font-black text-rose-800">ராசி</span>
                  <span className="relative z-10 text-[9px] font-bold text-amber-900 mt-0.5">சுப யோகம்</span>
                  <span className="relative z-10 text-[8px] text-slate-500 font-mono mt-0.5">{star}</span>
                </div>
                <div className="border border-amber-300 flex flex-col justify-between p-1 bg-white">
                  <span className="text-[8px] text-slate-400">கடகம்</span>
                  <span className="text-amber-800 text-[9px]">{rasi.includes('Karkata') ? 'சந்திரன்' : ''}</span>
                </div>

                {/* Row 3: Capricorn, Center-Span, Leo */}
                <div className="border border-amber-300 flex flex-col justify-between p-1 bg-white">
                  <span className="text-[8px] text-slate-400">மகரம்</span>
                  <span className="text-amber-800 text-[9px]">{rasi.includes('Makara') ? 'சந்திரன்' : ''}</span>
                </div>
                <div className="border border-amber-300 flex flex-col justify-between p-1 bg-white">
                  <span className="text-[8px] text-slate-400">சிம்மம்</span>
                  <span className="text-amber-800 text-[9px]">{rasi.includes('Simha') ? 'சந்திரன்/சூரியன்' : ''}</span>
                </div>

                {/* Row 4: Sagittarius, Scorpio, Libra, Virgo */}
                <div className="border border-amber-300 flex flex-col justify-between p-1 bg-white">
                  <span className="text-[8px] text-slate-400">தனுசு</span>
                  <span className="text-amber-800 text-[9px]">{rasi.includes('Dhanus') ? 'சந்திரன்' : ''}</span>
                </div>
                <div className="border border-amber-300 flex flex-col justify-between p-1 bg-white">
                  <span className="text-[8px] text-slate-400">விருச்சிகம்</span>
                  <span className="text-amber-800 text-[9px]">{rasi.includes('Vrishchika') ? 'சந்திரன்' : ''}</span>
                </div>
                <div className="border border-amber-300 flex flex-col justify-between p-1 bg-white">
                  <span className="text-[8px] text-slate-400">துலாம்</span>
                  <span className="text-amber-800 text-[9px]">{rasi.includes('Tula') ? 'சந்திரன்' : ''}</span>
                </div>
                <div className="border border-amber-300 flex flex-col justify-between p-1 bg-white">
                  <span className="text-[8px] text-slate-400">கன்னி</span>
                  <span className="text-amber-800 text-[9px]">{rasi.includes('Kanya') ? 'சந்திரன்' : ''}</span>
                </div>
              </div>
            </div>
            )}
          </div>

          {/* Box 3: Family Details & Background */}
          <div className="bg-white border border-amber-200 rounded-xl p-3.5 space-y-2">
            <h3 className="text-xs font-black text-slate-900 uppercase tracking-wider border-b border-slate-200 pb-1 flex items-center gap-1.5">
              <span>👨‍👩‍👧‍👦</span> {tr('Family Background & Ancestry', 'குடும்ப விவரங்கள் & பின்னணி')}
            </h3>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
              <div>
                <span className="text-[10px] text-slate-400 block font-semibold">{tr("Father's Name", 'தந்தை பெயர்')}</span>
                <strong className="text-slate-900">{profile.fatherName || '—'}</strong>
                <span className="text-[10px] text-slate-500 block">{profile.fatherOccupation}</span>
              </div>
              <div>
                <span className="text-[10px] text-slate-400 block font-semibold">{tr("Mother's Name", 'தாய் பெயர்')}</span>
                <strong className="text-slate-900">{profile.motherName || '—'}</strong>
                <span className="text-[10px] text-slate-500 block">{profile.motherOccupation}</span>
              </div>
              <div>
                <span className="text-[10px] text-slate-400 block font-semibold">{tr('Brothers & Sisters', 'உடன்பிறப்புகள்')}</span>
                <strong className="text-slate-900">
                  {profile.brothersCount || 0} {tr('Bro', 'சகோ')}{profile.brothersMarried ? ` (${profile.brothersMarried} ${tr('Married', 'திருமணம்')})` : ''}, {profile.sistersCount || 0} {tr('Sis', 'சகோதரி')}{profile.sistersMarried ? ` (${profile.sistersMarried} ${tr('Married', 'திருமணம்')})` : ''}
                </strong>
              </div>
              <div>
                <span className="text-[10px] text-slate-400 block font-semibold">{tr('Native Place / Origin', 'பூர்வீகம் / சொந்த ஊர்')}</span>
                <strong className="text-slate-900">{profile.nativePlace || profile.familyOrigin || 'Tamil Nadu'}</strong>
              </div>
              {kulam && (
                <div>
                  <span className="text-[10px] text-slate-400 block font-semibold">{tr('Kulam / Kootam', 'குலம் / கூட்டம்')}</span>
                  <strong className="text-slate-900">{kulam}</strong>
                </div>
              )}
              {profile.kuladeivam && (
                <div>
                  <span className="text-[10px] text-slate-400 block font-semibold">{tr('Kuladeivam', 'குலதெய்வம்')}</span>
                  <strong className="text-slate-900">{profile.kuladeivam}</strong>
                </div>
              )}
              {profile.maternalUncle && (
                <div>
                  <span className="text-[10px] text-slate-400 block font-semibold">{tr('Maternal Uncle (Thaimaman)', 'தாய்மாமன்')}</span>
                  <strong className="text-slate-900">{profile.maternalUncle}</strong>
                </div>
              )}
              {(profile.familyStatus || profile.familyType) && (
                <div>
                  <span className="text-[10px] text-slate-400 block font-semibold">{tr('Family Status & Type', 'குடும்ப நிலை')}</span>
                  <strong className="text-slate-900">{[profile.familyStatus, profile.familyType].filter(Boolean).join(' • ')}</strong>
                </div>
              )}
              {profile.familyAssets && (
                <div>
                  <span className="text-[10px] text-slate-400 block font-semibold">{tr('Family Property / Assets', 'குடும்ப சொத்து')}</span>
                  <strong className="text-slate-900">{profile.familyAssets}</strong>
                </div>
              )}
            </div>

            {(profile.weight || profile.bloodGroup || profile.residentialStatus || profile.willingToRelocate || profile.dashaBalanceAtBirth || profile.horoscopeDocUrl) && (
              <div className="pt-2 border-t border-slate-100 grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                {(formattedWeight || profile.bloodGroup) && (
                  <div>
                    <span className="text-[10px] text-slate-400 block font-semibold">{tr('Weight & Blood Group', 'எடை & இரத்த வகை')}</span>
                    <strong className="text-slate-900">{[formattedWeight, profile.bloodGroup].filter(Boolean).join(' • ')}</strong>
                  </div>
                )}
                {(profile.residentialStatus || profile.willingToRelocate) && (
                  <div>
                    <span className="text-[10px] text-slate-400 block font-semibold">{tr('Visa & Relocation', 'விசா & இடமாற்றம்')}</span>
                    <strong className="text-slate-900">{[profile.residentialStatus, profile.willingToRelocate].filter(Boolean).join(' • ')}</strong>
                  </div>
                )}
                {profile.dashaBalanceAtBirth && (
                  <div>
                    <span className="text-[10px] text-slate-400 block font-semibold">{tr('Dasha Balance at Birth', 'பிறப்பு தசா இருப்பு')}</span>
                    <strong className="text-slate-900">{profile.dashaBalanceAtBirth}</strong>
                  </div>
                )}
                {profile.horoscopeDocUrl && (
                  <div className="no-print">
                    <span className="text-[10px] text-slate-400 block font-semibold">{tr('Scanned Jathagam', 'இணைத்த ஜாதகம்')}</span>
                    <a
                      href={profile.horoscopeDocUrl}
                      download={profile.horoscopeDocName || 'Jathagam'}
                      target="_blank"
                      rel="noreferrer"
                      className="text-amber-700 hover:underline font-bold"
                    >
                      📄 {tr('View / Download', 'பார்க்க / பதிவிறக்கம்')}
                    </a>
                  </div>
                )}
              </div>
            )}

            {Array.isArray(profile.photoGallery) && profile.photoGallery.length > 0 && (
              <div className="pt-2 border-t border-slate-100 flex flex-wrap gap-2">
                {profile.photoGallery.map((gUrl, idx) => (
                  <img
                    key={idx}
                    src={gUrl}
                    alt={`Photo ${idx + 1}`}
                    className={`w-16 h-16 rounded-lg object-cover border border-amber-200 ${shouldBlurPhoto ? 'blur-sm' : ''}`}
                  />
                ))}
              </div>
            )}
          </div>

          {/* Box 4: Contact & Residence */}
          <div className="bg-amber-50/40 border border-amber-200 rounded-xl p-3.5 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 text-xs">
            <div>
              <span className="text-[10px] text-amber-900/80 block font-bold uppercase">{tr('Direct Contact Details for Alliance Discussion', 'தொடர்பு முகவரி மற்றும் எண்கள்')}</span>
              <p className="font-mono text-sm font-bold text-slate-900 flex flex-wrap items-center gap-1.5">
                <span>📞 {displayContactPhone} {displayWhatsappPhone ? `(WhatsApp: ${displayWhatsappPhone})` : ''}</span>
                {isContactLocked && (
                  <span className="inline-flex items-center gap-1 text-[10px] font-sans font-bold text-amber-800 bg-amber-100 border border-amber-300 px-2 py-0.5 rounded-full">
                    <Lock className="w-2.5 h-2.5" /> {tr('Protected — Accept Interest or Unlock', 'பாதுகாக்கப்பட்டது — விருப்பம் ஏற்கப்பட்டதும் தெரியும்')}
                  </span>
                )}
              </p>
              <p className="text-[11px] text-slate-600">
                ✉️ {profile.email || profile.contact?.email || '—'} • 🏠 {profile.currentResidence || profile.city || 'India'}
              </p>
            </div>

            <div className="text-right shrink-0 print:block">
              <span className="text-[10px] text-slate-400 block">Verified on AstroJit Platform</span>
              <span className="text-[11px] font-bold text-rose-800">www.astrojit.co.in</span>
            </div>
          </div>

          {/* Footer Blessing */}
          <div className="text-center pt-2 text-[10px] text-amber-900/80 font-serif italic border-t border-amber-200">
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
              <div className="text-center border-b-2 border-amber-300 pb-2">
                <div className="text-xs font-serif font-bold text-rose-800">
                  || ஸ்ரீ மஹா கணபதியே நம: ||
                </div>
                <h2 className="text-base sm:text-lg font-black uppercase text-slate-900 tracking-tight">
                  {tr(`Thirukanitha Horoscope Summary — ${displayName}`, `திருக்கணித ஜாதக சுருக்கம் — ${displayName}`)}
                </h2>
                <p className="text-[10.5px] text-amber-900 font-semibold">
                  {tr('DOB', 'பிறந்த தேதி')}: {formatDobDDMMYYYY(profile.dob)} • {tr('Time', 'நேரம்')}: {profile.dobTime || profile.birthTime || '12:00'} • {tr('Place', 'இடம்')}: {profile.dobPlace || profile.birthPlace || profile.city || 'Chennai'}
                </p>
              </div>

              {/* Rasi (D1) & Navamsa (D9) Side-by-Side */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <MiniKundliBox
                  titleTa="ராசி கட்டம் (D1)"
                  titleEn="Rasi Chart (D1)"
                  centerTa="ராசி"
                  centerEn="RASI (D1)"
                  planets={horoscopeData.planets || []}
                  useNavamsa={false}
                  isTa={lang === 'ta'}
                />
                <MiniKundliBox
                  titleTa="நவாம்ச கட்டம் (D9)"
                  titleEn="Navamsa Chart (D9)"
                  centerTa="நவாம்சம்"
                  centerEn="NAVAMSA (D9)"
                  planets={horoscopeData.planets || []}
                  useNavamsa={true}
                  isTa={lang === 'ta'}
                />
              </div>

              {/* Planetary Positions Table */}
              <div className="bg-white border border-amber-300 rounded-xl overflow-hidden">
                <div className="bg-amber-100/80 px-3 py-1.5 text-[11px] font-black text-amber-950 uppercase border-b border-amber-200">
                  {tr('Planetary Longitudes & Star Positions (Nirayana)', 'கிரக பாதசாரம் & நட்சத்திர நிலை')}
                </div>
                <table className="w-full text-[10.5px] border-collapse">
                  <thead>
                    <tr className="bg-amber-50/70 text-amber-950 font-bold border-b border-amber-200 text-left">
                      <th className="py-1 px-2">{tr('Planet', 'கிரகம்')}</th>
                      <th className="py-1 px-2">{tr('Rasi', 'ராசி')}</th>
                      <th className="py-1 px-2">{tr('Degree', 'பாகை')}</th>
                      <th className="py-1 px-2">{tr('Nakshatra & Pada', 'நட்சத்திரம் & பாதம்')}</th>
                      <th className="py-1 px-2">{tr('Status', 'நிலை')}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(horoscopeData.planets || []).filter((p) => !p.isMandi).map((p) => {
                      const rInfo = RASHIS[p.rasi];
                      const nInfo = (p.nakshatra !== undefined && p.nakshatra !== null) ? NAKSHATRAS[p.nakshatra] : p.nakshatraInfo;
                      return (
                        <tr key={p.id} className="border-b border-amber-100 text-slate-800">
                          <td className="py-1 px-2 font-bold">
                            {lang === 'ta' ? (p.info?.ta || p.id) : (p.info?.en || p.id)}
                            {p.isRetrograde ? (lang === 'ta' ? ' (வ)' : ' (R)') : ''}
                          </td>
                          <td className="py-1 px-2">{lang === 'ta' ? (rInfo?.ta || '') : (rInfo?.en || '')}</td>
                          <td className="py-1 px-2 font-mono text-[10px]">{p.degInSign || '—'}</td>
                          <td className="py-1 px-2">
                            {lang === 'ta' ? (nInfo?.ta || '—') : (nInfo?.en || '—')} ({lang === 'ta' ? `பா ${p.pada || 1}` : `Pd ${p.pada || 1}`})
                          </td>
                          <td className="py-1 px-2">
                            {p.isRetrograde ? (
                              <span className="text-amber-800 font-semibold">{tr('Retrograde', 'வக்ரம்')}</span>
                            ) : p.id === 'lagna' ? (
                              <span className="text-rose-800 font-semibold">{tr('Ascendant', 'லக்னம்')}</span>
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
                if (!dashaList.length) return null;
                return (
                  <div className="bg-amber-50/50 border border-amber-300 rounded-xl p-2.5 space-y-1.5">
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-amber-200 pb-1">
                      <span className="text-[11px] font-black text-amber-950 uppercase">
                        {tr('Vimshottari Mahadasha Periods', 'விம்சோத்தரி மகா தசை விவரம்')}
                      </span>
                      {dBal && (
                        <span className="text-[10px] font-bold text-rose-800">
                          {tr('Birth Dasha Balance', 'ஜனன தசை இருப்பு')}: {lang === 'ta'
                            ? (dBal.textTa || `${dBal.lord?.nameTa || dBal.lordTa || ''} (${dBal.years}ஆ ${dBal.months}மா ${dBal.days}நா)`)
                            : (dBal.textEn || `${dBal.lord?.nameEn || dBal.lordEn || ''} (${dBal.years}y ${dBal.months}m ${dBal.days}d)`)}
                        </span>
                      )}
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-1.5 text-[10px]">
                      {dashaList.slice(0, 9).map((d, idx) => {
                        const lordLabel = lang === 'ta'
                          ? (d.lord?.nameTa || d.lordTa || (typeof d.lord === 'string' ? d.lord : ''))
                          : (d.lord?.nameEn || d.lordEn || (typeof d.lord === 'string' ? d.lord : ''));
                        return (
                          <div
                            key={idx}
                            className={`border rounded px-2 py-1 flex items-center justify-between gap-1 ${
                              d.isOngoingToday
                                ? 'bg-amber-100/80 border-amber-500 ring-1 ring-amber-400/50'
                                : 'bg-white border-amber-200'
                            }`}
                          >
                            <span className="font-bold text-slate-900">
                              {lordLabel}{d.isOngoingToday ? (lang === 'ta' ? ' ★' : ' ★') : ''}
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
