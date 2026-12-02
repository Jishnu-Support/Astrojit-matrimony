import React from 'react';
import { getInitialLetterhead } from './LetterheadBrandingModal';
import { formatDobDDMMYYYY } from '../utils/dateUtils';
import { translateEntity } from '../matchmakingI18n';

const SOUTH_CELLS = [
  { row: 0, col: 0, rasi: 11 },
  { row: 0, col: 1, rasi: 0 },
  { row: 0, col: 2, rasi: 1 },
  { row: 0, col: 3, rasi: 2 },
  { row: 1, col: 3, rasi: 3 },
  { row: 2, col: 3, rasi: 4 },
  { row: 3, col: 3, rasi: 5 },
  { row: 3, col: 2, rasi: 6 },
  { row: 3, col: 1, rasi: 7 },
  { row: 3, col: 0, rasi: 8 },
  { row: 2, col: 0, rasi: 9 },
  { row: 1, col: 0, rasi: 10 }
];

function PrintMiniRasiChart({ chartCells = [], title, subtitle, isTa }) {
  const bySign = {};
  (chartCells || []).forEach((c) => {
    bySign[c.signIdx] = c;
  });

  const formatOcc = (o) => {
    if (typeof o === 'string') return o;
    if (o.code && o.code.includes('/')) {
      const [taPart, enPart] = o.code.split('/').map((s) => s.trim());
      if (isTa) return taPart === 'ASC' ? 'லக்' : taPart;
      return enPart === 'ல' ? 'Asc' : enPart;
    }
    return isTa ? (o.ta || o.shortTa || o.name || o.en || '') : (o.en || o.shortEn || o.name || o.ta || '');
  };

  return (
    <div className="border border-[#7A1A22] bg-white rounded-[2px] overflow-hidden">
      <div className="bg-[#7A1A22] text-amber-100 text-[11px] font-bold text-center py-0.5 px-1">
        {title}
      </div>
      <div className="grid grid-cols-4 grid-rows-4 h-[52mm] relative">
        {SOUTH_CELLS.map((cell) => {
          const c = bySign[cell.rasi] || {};
          const occ = c.occupants || c.planets || [];
          const hasDoshaOcc = occ.some((o) => o?.isDoshaHouse);
          const hasLagnaOcc = occ.some((o) => o?.isLagna);
          const isAfflicted = Boolean(c.isAfflicted || c.hasDosha || c.highlight || hasDoshaOcc);
          return (
            <div
              key={cell.rasi}
              style={{ gridRowStart: cell.row + 1, gridColumnStart: cell.col + 1 }}
              className={`border border-stone-300 p-1 flex flex-col justify-between text-[9.5px] leading-tight ${
                isAfflicted ? 'bg-rose-50' : (c.isLagna || hasLagnaOcc) ? 'bg-amber-50' : 'bg-white'
              }`}
            >
              <span className="text-[8.5px] text-stone-400">
                {isTa ? (c.signTamil || '').slice(0, 3) : (c.signName || '').slice(0, 3)}
              </span>
              <div className="flex flex-wrap gap-x-1 gap-y-0.5 justify-center items-center font-bold text-stone-900 my-auto">
                {occ.map((o, idx) => {
                  const lbl = formatOcc(o);
                  const isKeyPlanet = Boolean(o?.isMars || o?.isRahu || o?.isKetu || o?.isLagna || /mar|செவ்|rah|ராகு|ket|கேது|asc|ல/i.test(lbl));
                  return (
                    <span key={idx} className={isKeyPlanet ? 'text-[#7A1A22] font-black' : ''}>
                      {lbl}
                    </span>
                  );
                })}
              </div>
            </div>
          );
        })}
        <div
          style={{ gridRowStart: 2, gridRowEnd: 4, gridColumnStart: 2, gridColumnEnd: 4 }}
          className="border border-stone-300 bg-[#FDF9F0] flex flex-col items-center justify-center p-1 text-center"
        >
          <span className="text-[11px] font-black text-[#7A1A22]">{title}</span>
          {subtitle && <span className="text-[9.5px] text-stone-600 font-semibold mt-0.5">{subtitle}</span>}
        </div>
      </div>
    </div>
  );
}

export default function MatchmakingRequestA4Print({ req, user, lang = 'en', reviewDraft = null }) {
  if (!req) return null;

  const isTa = lang === 'ta';
  const letterhead = getInitialLetterhead(user, isTa);
  const astrologerTitle =
    letterhead?.line1 ||
    user?.astrologerName ||
    user?.name ||
    (isTa ? 'ஸ்ரீ ஜிஷ்ணு ஜோதிடம் & வாஸ்து ஆராய்ச்சி மையம்' : 'ASTROJIT VEDIC ASTROLOGY CENTRE');
  const rawLine2 = letterhead?.line2 || '';
  const astrologerSubTitle =
    rawLine2 && rawLine2 !== 'Authentic Vedic Natal Horoscope Dossier'
      ? rawLine2
      : user?.name
      ? `${isTa ? 'ஜோதிடர்' : 'Astrologer'}: ${user.name}`
      : '';
  const cleanEnLetterhead = (s = '') =>
    isTa
      ? s
      : String(s || '')
          .replace(/தொலைபேசி:/g, 'Phone:')
          .replace(/மின்னஞ்சல்:/g, 'Email:')
          .replace(/சென்னை\s*&\s*பெங்களூரு\s*கிளைகள்/g, 'Chennai & Bengaluru Branches')
          .replace(/தமிழ்நாடு/g, 'Tamil Nadu');

  const astrologerAddress = cleanEnLetterhead([letterhead?.address1, letterhead?.address2].filter(Boolean).join(' • '));
  const astrologerContact = cleanEnLetterhead(letterhead?.phoneEmail || [user?.phone, user?.email].filter(Boolean).join(' | '));
  const cleanTitle = cleanEnLetterhead(astrologerTitle);
  const cleanSubTitle = cleanEnLetterhead(astrologerSubTitle);
  const invocationText =
    letterhead?.invocation !== undefined
      ? letterhead.invocation
      : isTa
      ? '|| ஸ்ரீ கணேசாய நமஹ ||'
      : '|| OM SRI GANESHAYA NAMAHA ||';

  const report = req.matchReport || {};
  const tp = report.tamilPorutham || {};
  const poruthams = tp.poruthams || [];
  const kootas = report.kootas || [];
  const guja = report.gujaDashaAnalysis || {};
  const rk = report.rahuKetuAnalysis || {};
  const puthra = report.puthrasthanamAnalysis || {};
  const paksha = report.pakshaAnalysis || {};
  const marsVenus = report.marsVenusAnalysis || {};
  const shasht = report.shashtashtagamAnalysis || {};
  const chandran = report.chandranAnalysis || {};
  const guru = report.guruAnalysis || {};
  const dasaSandhi = report.dasaSandhiAnalysis || {};
  const matchNaks = report.matchingNakshatrasAnalysis || {};

  const girlInfo = req.girl || {};
  const boyInfo = req.boy || {};
  const girlTp = tp.girlDetails || report.girl || {};
  const boyTp = tp.boyDetails || report.boy || {};

  const girlNakStr = isTa
    ? (girlTp.nakshatraTamil || translateEntity('nakshatras', girlTp.nakshatra || girlTp.star, 'ta'))
    : (girlTp.nakshatra || girlTp.star || '');
  const girlRasiStr = isTa
    ? (girlTp.rashiTamil || translateEntity('rashis', girlTp.rashi || girlTp.rasi, 'ta'))
    : (girlTp.rashi || girlTp.rasi || '');
  const boyNakStr = isTa
    ? (boyTp.nakshatraTamil || translateEntity('nakshatras', boyTp.nakshatra || boyTp.star, 'ta'))
    : (boyTp.nakshatra || boyTp.star || '');
  const boyRasiStr = isTa
    ? (boyTp.rashiTamil || translateEntity('rashis', boyTp.rashi || boyTp.rasi, 'ta'))
    : (boyTp.rashi || boyTp.rasi || '');

  const activeReview =
    req.astrologerReview ||
    (reviewDraft && (reviewDraft.verdict || reviewDraft.suggestions || reviewDraft.remedies) ? reviewDraft : null);

  const txt = (v) => {
    if (v === null || v === undefined) return '';
    if (typeof v === 'string' || typeof v === 'number' || typeof v === 'boolean') return String(v);
    if (typeof v === 'object') {
      return isTa
        ? (v.ta || v.labelTa || v.verdictTa || v.en || v.labelEn || v.verdictEn || '')
        : (v.en || v.labelEn || v.verdictEn || v.ta || v.labelTa || v.verdictTa || '');
    }
    return '';
  };

  const getPoruthamRule = (p) => {
    if (isTa) return p.rule || p.desc || '---';
    const n = String(p.name || '').toLowerCase();
    const st = String(p.status || '').toLowerCase();
    const isUttamam = st.includes('uttamam');
    const isMadhyamam = st.includes('madhyamam');
    if (n.includes('dina')) {
      return isUttamam
        ? 'Auspicious Tarabalam count; bestows longevity, health, and mutual well-being.'
        : 'Inauspicious Tarabalam count from Bride to Groom Nakshatra.';
    }
    if (n.includes('gana')) {
      if (isUttamam) return 'Same Gana alignment; ensures natural affection and temperamental harmony.';
      if (isMadhyamam) return 'Moderate Gana compatibility or >14 stars distance classical cancellation applies.';
      return 'Gana mismatch without classical distance cancellation.';
    }
    if (n.includes('mahendra')) {
      return p.points > 0
        ? 'Auspicious Mahendra star interval; promotes progeny, wealth, and family growth.'
        : 'Mahendra Porutham not formed (star count outside 4, 7, 10, 13, 16, 19, 22, 25).';
    }
    if (n.includes('stree')) {
      return p.points > 0
        ? 'Favorable star distance (>7 / >13 stars); confers enduring prosperity and auspiciousness.'
        : 'Stree Deergham not formed (star interval below classical threshold).';
    }
    if (n.includes('yoni')) {
      if (isUttamam) return 'Compatible Yoni pairing; supports physical, emotional, and domestic harmony.';
      if (isMadhyamam) return 'Neutral / same-sex Yoni pairing; moderate compatibility.';
      return 'Hostile Yoni animals; requires remedial care.';
    }
    if (n.includes('rasi adhipathi') || n.includes('adhipathi')) {
      if (isUttamam) return 'Rasi lords are same or mutual friends; strengthens lifelong understanding.';
      if (isMadhyamam) return 'Rasi lords share neutral planetary relationship.';
      return 'Rasi lords are mutual enemies.';
    }
    if (n.includes('rasi')) {
      if (isUttamam) return 'Favorable Rasi distance (7, 3, 4, 10, 11, or Subha 6/8); supports family harmony.';
      if (isMadhyamam) return 'Moderate Rasi alignment.';
      return 'Unfavorable Rasi count between Bride and Groom Moon signs.';
    }
    if (n.includes('vashya')) {
      return p.points > 0
        ? 'Mutual Vashya attraction present between Moon signs.'
        : 'No direct Vashya attraction between Moon signs.';
    }
    if (n.includes('rajju')) {
      if (tp.rajjuAnalysis?.isArohaAvarohaException) {
        return 'Same Rajju limb, but opposite Aroha/Avaroha motion cancels Rajju Dosha into Uttamam.';
      }
      return isUttamam
        ? 'Different Rajju limbs; ensures Mangalya strength and longevity.'
        : `Same Rajju limb (${tp.rajjuAnalysis?.limbAfflicted || 'afflicted'}) with identical motion; Rajju Dosha present.`;
    }
    if (n.includes('vedha')) {
      return p.points > 0
        ? 'No Vedha (mutual obstruction) between Nakshatras; auspicious alignment.'
        : 'Vedha pair present between Nakshatras.';
    }
    if (n.includes('nadi')) {
      return p.points > 0
        ? 'Distinct Nadis (Vata/Pitta/Kapha); favorable for vitality and progeny.'
        : 'Same Nadi; Nadi Porutham not formed.';
    }
    if (n.includes('vriksha')) {
      return p.points > 0
        ? 'Favorable Vriksha (Tree) classification; supportive for progeny and lineage.'
        : 'Non-milky / dry Vriksha pair.';
    }
    return p.desc || (isTa ? p.rule : '') || '---';
  };

  const sectionHeader = (num, en, ta, badge = '') => (
    <div className="bg-[#7A1A22] text-amber-100 px-2.5 py-1 text-[12px] font-black uppercase tracking-wide flex justify-between items-center">
      <span>{num}. {isTa ? ta : en}</span>
      {badge && <span className="font-mono text-[11px] bg-black/20 px-1.5 py-0.2 rounded">{badge}</span>}
    </div>
  );

  const formatStarItems = (arr = []) =>
    (arr || [])
      .map((s) => {
        if (typeof s === 'string') return s;
        const name = isTa ? (s.starTamil || s.nakshatraTa || s.nameTamil || s.name) : (s.starName || s.nakshatraEn || s.name);
        const pada = isTa ? s.padaLabelTa : s.padaLabelEn;
        return pada && !/all|அனைத்து/i.test(pada) ? `${name} (${pada})` : name;
      })
      .filter(Boolean)
      .join(', ');

  const gujaRemedies = isTa ? (guja.remediesTamil || guja.remedies || []) : (guja.remedies || []);
  const rkRemedies = isTa ? (rk.remediesTamil || rk.remedies || []) : (rk.remedies || []);

  return (
    <div
      id="astrojit-matchmaking-req-a4"
      className="bg-white text-black mx-auto p-3 space-y-3"
      style={{
        width: '190mm',
        maxWidth: '190mm',
        boxSizing: 'border-box',
        fontFamily: isTa ? "'Noto Serif Tamil', 'Source Serif 4', Georgia, serif" : "'Source Serif 4', Georgia, serif"
      }}
    >
      {/* Letterhead */}
      <div className="border-b-2 border-[#7A1A22] pb-2 break-inside-avoid">
        <div className="text-center text-[11.5px] font-bold text-amber-800 tracking-widest uppercase">
          {invocationText}
        </div>
        <div className="flex items-center justify-between gap-3 mt-1">
          <img src="/astrojit-logo.webp" alt="AstroJit" className="h-11 w-auto object-contain shrink-0" onError={(e) => { e.target.style.display = 'none'; }} />
          <div className="text-center flex-1">
            <h1 className="text-[18px] font-black text-[#7A1A22] uppercase leading-tight">{cleanTitle}</h1>
            {cleanSubTitle && <div className="text-[12.5px] font-bold text-stone-700">{cleanSubTitle}</div>}
            {astrologerAddress && <div className="text-[11px] text-stone-600">{astrologerAddress}</div>}
            {astrologerContact && <div className="text-[11px] font-mono text-stone-700">{astrologerContact}</div>}
          </div>
          {(letterhead?.astrologerLogo || user?.pagerHeader?.astrologerLogo) && (
            <img
              src={letterhead?.astrologerLogo || user?.pagerHeader?.astrologerLogo}
              alt="Astrologer"
              className="h-11 w-auto object-contain rounded border border-amber-300 bg-white p-0.5 shrink-0"
              onError={(e) => { e.target.style.display = 'none'; }}
            />
          )}
        </div>
      </div>

      {/* Report Title & Client Metadata */}
      <div className="space-y-2 break-inside-avoid">
        <div className="bg-[#7A1A22] text-amber-100 px-3 py-1.5 rounded-sm flex items-center justify-between">
          <span className="text-[13.5px] font-black uppercase tracking-wide">
            {isTa ? 'திருமணப் பொருத்த முழு ஆய்வு அறிக்கை (12 பிரிவுகள்)' : 'COMPLETE VEDIC MARRIAGE MATCHMAKING REPORT (ALL 12 SECTIONS)'}
          </span>
          <span className="text-[11.5px] font-mono">
            {req.createdAt ? formatDobDDMMYYYY(req.createdAt.slice(0, 10)) : formatDobDDMMYYYY(new Date().toISOString().slice(0, 10))}
          </span>
        </div>

        <div className="border border-amber-300 bg-[#FAF3E0]/70 px-3 py-1.5 rounded-sm text-[12px] flex flex-wrap justify-between gap-2">
          <div><strong>{isTa ? 'வாடிக்கையாளர்:' : 'Client:'}</strong> {req.clientName || '---'} ({req.clientMobile || '---'})</div>
          <div><strong>{isTa ? 'நிலை:' : 'Status:'}</strong> <span className="uppercase font-bold text-[#7A1A22]">{req.status || 'completed'}</span></div>
          {req.clientQuery && (
            <div className="w-full border-t border-amber-200 pt-1 mt-0.5 text-stone-800">
              <strong>{isTa ? 'வாடிக்கையாளர் கேள்வி:' : 'Client Query:'}</strong> "{req.clientQuery}"
            </div>
          )}
        </div>
      </div>

      {/* Bride & Groom Birth + Vedic Profile Details */}
      <div className="grid grid-cols-2 gap-3 text-[11.5px] break-inside-avoid">
        <div className="border border-rose-300 rounded-sm overflow-hidden">
          <div className="bg-rose-900 text-amber-50 px-2.5 py-1 font-black text-[12px] uppercase">
            {isTa ? 'மணமகள் விவரம் (Bride)' : 'Bride (Female) Birth & Vedic Profile'}
          </div>
          <table className="w-full border-collapse">
            <tbody className="divide-y divide-stone-200">
              <tr><td className="py-1 px-2 font-bold text-[#7A1A22] w-[38%]">{isTa ? 'பெயர்' : 'Name'}</td><td className="py-1 px-2 font-bold">{girlInfo.name || '---'}</td></tr>
              <tr><td className="py-1 px-2 font-bold text-[#7A1A22]">{isTa ? 'பிறந்த தேதி' : 'Date of Birth'}</td><td className="py-1 px-2">{formatDobDDMMYYYY(girlInfo.dob)}</td></tr>
              <tr><td className="py-1 px-2 font-bold text-[#7A1A22]">{isTa ? 'பிறந்த நேரம்' : 'Time of Birth'}</td><td className="py-1 px-2">{girlInfo.dobTime || '---'}</td></tr>
              <tr><td className="py-1 px-2 font-bold text-[#7A1A22]">{isTa ? 'பிறந்த ஊர்' : 'Place'}</td><td className="py-1 px-2">{girlInfo.dobPlace || '---'}</td></tr>
              <tr><td className="py-1 px-2 font-bold text-[#7A1A22]">{isTa ? 'நட்சத்திரம் / ராசி' : 'Star / Rasi'}</td><td className="py-1 px-2 font-semibold">{girlNakStr || '---'}{girlTp.padam ? ` (Pd ${girlTp.padam})` : ''} / {girlRasiStr || '---'}</td></tr>
              <tr><td className="py-1 px-2 font-bold text-[#7A1A22]">{isTa ? 'கணம் / யோனி / நாடி' : 'Gana / Yoni / Nadi'}</td><td className="py-1 px-2">{girlTp.gana || '-'} / {girlTp.yoni || '-'} ({girlTp.yoniSex || '-'}) / {girlTp.nadi || '-'}</td></tr>
              <tr><td className="py-1 px-2 font-bold text-[#7A1A22]">{isTa ? 'பட்சி / மரம் / ரஜ்ஜு' : 'Bird / Tree / Rajju'}</td><td className="py-1 px-2">{girlTp.bird || '-'} / {girlTp.tree || '-'} / {girlTp.rajju || '-'} ({girlTp.rajjuDirection || '-'})</td></tr>
            </tbody>
          </table>
        </div>

        <div className="border border-indigo-300 rounded-sm overflow-hidden">
          <div className="bg-indigo-900 text-amber-50 px-2.5 py-1 font-black text-[12px] uppercase">
            {isTa ? 'மணமகன் விவரம் (Groom)' : 'Groom (Male) Birth & Vedic Profile'}
          </div>
          <table className="w-full border-collapse">
            <tbody className="divide-y divide-stone-200">
              <tr><td className="py-1 px-2 font-bold text-[#7A1A22] w-[38%]">{isTa ? 'பெயர்' : 'Name'}</td><td className="py-1 px-2 font-bold">{boyInfo.name || '---'}</td></tr>
              <tr><td className="py-1 px-2 font-bold text-[#7A1A22]">{isTa ? 'பிறந்த தேதி' : 'Date of Birth'}</td><td className="py-1 px-2">{formatDobDDMMYYYY(boyInfo.dob)}</td></tr>
              <tr><td className="py-1 px-2 font-bold text-[#7A1A22]">{isTa ? 'பிறந்த நேரம்' : 'Time of Birth'}</td><td className="py-1 px-2">{boyInfo.dobTime || '---'}</td></tr>
              <tr><td className="py-1 px-2 font-bold text-[#7A1A22]">{isTa ? 'பிறந்த ஊர்' : 'Place'}</td><td className="py-1 px-2">{boyInfo.dobPlace || '---'}</td></tr>
              <tr><td className="py-1 px-2 font-bold text-[#7A1A22]">{isTa ? 'நட்சத்திரம் / ராசி' : 'Star / Rasi'}</td><td className="py-1 px-2 font-semibold">{boyNakStr || '---'}{boyTp.padam ? ` (Pd ${boyTp.padam})` : ''} / {boyRasiStr || '---'}</td></tr>
              <tr><td className="py-1 px-2 font-bold text-[#7A1A22]">{isTa ? 'கணம் / யோனி / நாடி' : 'Gana / Yoni / Nadi'}</td><td className="py-1 px-2">{boyTp.gana || '-'} / {boyTp.yoni || '-'} ({boyTp.yoniSex || '-'}) / {boyTp.nadi || '-'}</td></tr>
              <tr><td className="py-1 px-2 font-bold text-[#7A1A22]">{isTa ? 'பட்சி / மரம் / ரஜ்ஜு' : 'Bird / Tree / Rajju'}</td><td className="py-1 px-2">{boyTp.bird || '-'} / {boyTp.tree || '-'} / {boyTp.rajju || '-'} ({boyTp.rajjuDirection || '-'})</td></tr>
            </tbody>
          </table>
        </div>
      </div>

      {/* Overall Compatibility Summary */}
      {report.totalScore !== undefined && (
        <div className="border border-[#7A1A22] bg-[#FAF3E0] rounded-sm p-2 flex items-center justify-between text-[12.5px] break-inside-avoid">
          <div>
            <div className="font-black text-[#7A1A22] text-[13.5px]">{isTa ? 'மொத்த பொருத்த மதிப்பீடு' : 'Overall Compatibility Summary'}</div>
            <div className="text-stone-800 font-semibold">
              {report.compatibility} ({report.percentage}%)
              {tp.totalScore !== undefined ? ` • ${isTa ? 'தமிழ் பொருத்தம்' : 'Tamil Porutham'}: ${tp.totalScore}/${tp.maxScore || 10}` : ''}
            </div>
          </div>
          <div className="text-right">
            <div className="text-[19px] font-black text-[#7A1A22]">{report.totalScore} / 36</div>
            <div className="text-[11px] text-stone-600">{isTa ? 'அஷ்டகூட குணங்கள்' : 'Ashtakoota Gunas'}</div>
          </div>
        </div>
      )}

      {/* 1. Tamil 10 / 12 Poruthams */}
      {poruthams.length > 0 && (
        <div className="border border-stone-400 rounded-sm overflow-hidden break-inside-avoid">
          {sectionHeader(1, 'Tamil 10 / 12 Classical Poruthams', 'தமிழ் தசப் பொருத்தம் (12 பொருத்தங்கள்)', `${tp.totalScore ?? 0} / ${tp.maxScore ?? 10}`)}
          <table className="w-full border-collapse text-[11.2px]">
            <thead>
              <tr className="bg-[#FAF3E0] border-b border-stone-300 text-[#7A1A22] font-black text-left">
                <th className="py-1 px-2">#</th>
                <th className="py-1 px-2">{isTa ? 'பொருத்தம்' : 'Porutham'}</th>
                <th className="py-1 px-2">{isTa ? 'நிலை' : 'Status'}</th>
                <th className="py-1 px-2 text-center">{isTa ? 'மதிப்பெண்' : 'Pts'}</th>
                <th className="py-1 px-2">{isTa ? 'விளக்கம் / விதி' : 'Rule & Detailed Explanation'}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-200">
              {poruthams.map((p, idx) => {
                const isGood = p.points > 0 || /uttamam|madhyamam|match|good/i.test(String(p.status || ''));
                return (
                  <tr key={idx} className={idx % 2 === 0 ? 'bg-white' : 'bg-stone-50/70'}>
                    <td className="py-1 px-2 font-mono w-6">{idx + 1}</td>
                    <td className="py-1 px-2 font-bold text-[#7A1A22]">{isTa ? (p.nameTamil || p.name) : (p.name || p.nameTamil)}</td>
                    <td className={`py-1 px-2 font-bold ${isGood ? 'text-emerald-700' : 'text-rose-700'}`}>{isTa ? (p.statusTamil || p.status) : (p.status || p.statusTamil)}</td>
                    <td className="py-1 px-2 text-center font-mono font-bold">{p.points ?? 0}/{p.maxPoints ?? 1}</td>
                    <td className="py-1 px-2 text-stone-700 leading-snug">{getPoruthamRule(p)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          <div className="bg-[#FDFBF7] border-t border-stone-300 px-2.5 py-1.5 text-[11.2px] grid grid-cols-3 gap-2">
            <div><strong>{isTa ? 'ரஜ்ஜு ஆய்வு:' : 'Rajju:'}</strong> {tp.rajjuAnalysis?.hasDosha ? `${isTa ? 'தோஷம்' : 'Dosha'} (${tp.rajjuAnalysis.limbAfflicted})` : (isTa ? 'சுபம் (இல்லை)' : 'Clear (No Dosha)')}</div>
            <div><strong>{isTa ? 'வேதை ஆய்வு:' : 'Vedha:'}</strong> {tp.vedhaAnalysis?.hasVedha ? (isTa ? 'வேதை உள்ளது' : 'Vedha Present') : (isTa ? 'சுபம் (இல்லை)' : 'Clear (No Vedha)')}</div>
            <div><strong>{isTa ? 'சுப ஷஷ்டாஷ்டகம்:' : 'Subha 6/8:'}</strong> {tp.subhaShashtashtakam?.isSubhaShashtashtakam ? (isTa ? 'உள்ளது' : 'Yes') : (isTa ? 'இல்லை' : 'No')}</div>
          </div>
        </div>
      )}

      {/* 2. Ashtakoota Guna Milan (36 Points) */}
      {kootas.length > 0 && (
        <div className="border border-stone-400 rounded-sm overflow-hidden break-inside-avoid">
          {sectionHeader(2, 'Ashtakoota Guna Milan Matrix (36 Points)', 'அஷ்டகூட குண மிலன் (36 புள்ளிகள்)', `${report.totalScore} / 36`)}
          <table className="w-full border-collapse text-[11.2px]">
            <thead>
              <tr className="bg-[#FAF3E0] border-b border-stone-300 text-[#7A1A22] font-black text-left">
                <th className="py-1 px-2">{isTa ? 'கூடம்' : 'Koota'}</th>
                <th className="py-1 px-2 text-center">{isTa ? 'மதிப்பெண்' : 'Score'}</th>
                <th className="py-1 px-2">{isTa ? 'விளக்கம்' : 'Significance'}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-200">
              {kootas.map((k, i) => (
                <tr key={i} className={i % 2 === 0 ? 'bg-white' : 'bg-stone-50/70'}>
                  <td className="py-1 px-2 font-bold text-[#7A1A22] w-32">{k.name || k.koota}</td>
                  <td className="py-1 px-2 text-center font-mono font-black w-20">{k.obtained} / {k.total ?? k.max}</td>
                  <td className="py-1 px-2 text-stone-700">{k.desc || '---'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* 3. Guja (Chevvai) Dosha & Dasha Sandhi Complete Section */}
      <div className="border border-stone-400 rounded-sm overflow-hidden bg-[#FDFBF7] break-inside-avoid">
        {sectionHeader(3, 'Chevvai (Guja) Dosha & Dasha Analysis', 'செவ்வாய் தோஷம் & தசா ஆய்வு', isTa ? guja?.doshaSamyam?.verdictTamil : guja?.doshaSamyam?.verdict)}
        <div className="p-2.5 space-y-2 text-[11.2px]">
          <div className="grid grid-cols-2 gap-3">
            {[
              { label: isTa ? 'மணமகள் (Bride)' : 'Bride (Female)', data: guja?.girl, cls: 'text-rose-900', chartTitle: isTa ? 'மணமகள் செவ்வாய் சக்கரம்' : 'Bride Kuja Chart' },
              { label: isTa ? 'மணமகன் (Groom)' : 'Groom (Male)', data: guja?.boy, cls: 'text-indigo-900', chartTitle: isTa ? 'மணமகன் செவ்வாய் சக்கரம்' : 'Groom Kuja Chart' }
            ].map((side, idx) => (
              <div key={idx} className="space-y-1">
                <div className={`font-black ${side.cls}`}>{side.label}: {isTa ? side.data?.verdictTamil : side.data?.verdict}</div>
                <div><strong>{isTa ? 'தோஷ நிலை:' : 'Dosha Level:'}</strong> {isTa ? side.data?.doshaLevelTamil : side.data?.doshaLevel}</div>
                <div><strong>{isTa ? 'லக்னம் / ராசி / செவ்வாய்:' : 'Lagna / Moon / Mars:'}</strong> {isTa ? `${side.data?.lagnaRasiTamil} / ${side.data?.moonRasiTamil} / ${side.data?.marsRasiTamil}` : `${side.data?.lagnaRasi} / ${side.data?.moonRasi} / ${side.data?.marsRasi}`}</div>
                <div><strong>{isTa ? 'சுக்கிரன் / குரு:' : 'Venus / Jupiter:'}</strong> {isTa ? `${side.data?.venusRasiTamil} / ${side.data?.jupiterRasiTamil}` : `${side.data?.venusRasi} / ${side.data?.jupiterRasi}`}</div>
                <div><strong>{isTa ? 'செவ்வாய் வீடுகள் (லக்/சந்/சுக்):' : 'Mars House (Lagna / Moon / Venus):'}</strong> {side.data?.houses?.lagna ?? '-'}H / {side.data?.houses?.moon ?? '-'}H / {side.data?.houses?.venus ?? '-'}H</div>
                <div><strong>{isTa ? 'ஜனன தசை இருப்பு:' : 'Birth Dasha Balance:'}</strong> {isTa ? side.data?.dashaBalanceTamil : side.data?.dashaBalance}</div>
                {side.data?.currentDasha && (
                  <div><strong>{isTa ? 'நடப்பு தசை:' : 'Current Dasha:'}</strong> {isTa ? side.data.currentDasha.lordTamil : side.data.currentDasha.lord} ({side.data.currentDasha.startDate} → {side.data.currentDasha.endDate})</div>
                )}
                {side.data?.gujaDasha && (
                  <div><strong>{isTa ? 'செவ்வாய் தசை:' : 'Kuja Dasha:'}</strong> {side.data.gujaDasha.startDate} → {side.data.gujaDasha.endDate} ({isTa ? side.data.gujaDasha.statusTamil : side.data.gujaDasha.status})</div>
                )}
                {side.data?.cancellations?.length > 0 && (
                  <div className="text-emerald-800"><strong>{isTa ? 'நிவர்த்தி:' : 'Exceptions:'}</strong> {side.data.cancellations.map(txt).filter(Boolean).join('; ')}</div>
                )}
                {side.data?.chartCells?.length > 0 && (
                  <PrintMiniRasiChart chartCells={side.data.chartCells} title={side.chartTitle} subtitle={isTa ? side.data?.lagnaRasiTamil : side.data?.lagnaRasi} isTa={isTa} />
                )}
              </div>
            ))}
          </div>
          {guja?.doshaSamyam?.summary && (
            <div className="border-t border-stone-200 pt-1 text-stone-800"><strong>{isTa ? 'தோஷ சாம்யம்:' : 'Dosha Samyam Summary:'}</strong> {guja.doshaSamyam.summary}</div>
          )}
          {gujaRemedies.length > 0 && (
            <div className="border-t border-stone-200 pt-1 text-stone-800">
              <strong>{isTa ? 'பரிகாரங்கள்:' : 'Remedial Measures:'}</strong> {gujaRemedies.join(' • ')}
            </div>
          )}
        </div>
      </div>

      {/* 4. Rahu - Ketu Dosha Complete Section */}
      <div className="border border-stone-400 rounded-sm overflow-hidden bg-[#FDFBF7] break-inside-avoid">
        {sectionHeader(4, 'Rahu – Ketu Sarpa Dosha Analysis', 'ராகு – கேது சர்ப்ப தோஷ ஆய்வு', isTa ? rk?.doshaSamyam?.verdictTamil : rk?.doshaSamyam?.verdict)}
        <div className="p-2.5 space-y-2 text-[11.2px]">
          <div className="grid grid-cols-2 gap-3">
            {[
              { label: isTa ? 'மணமகள் (Bride)' : 'Bride (Female)', data: rk?.girl, cls: 'text-rose-900', chartTitle: isTa ? 'மணமகள் ராகு-கேது சக்கரம்' : 'Bride Rahu-Ketu Chart' },
              { label: isTa ? 'மணமகன் (Groom)' : 'Groom (Male)', data: rk?.boy, cls: 'text-indigo-900', chartTitle: isTa ? 'மணமகன் ராகு-கேது சக்கரம்' : 'Groom Rahu-Ketu Chart' }
            ].map((side, idx) => (
              <div key={idx} className="space-y-1">
                <div className={`font-black ${side.cls}`}>{side.label}: {isTa ? side.data?.verdictTamil : side.data?.verdict}</div>
                <div><strong>{isTa ? 'சர்ப்ப அச்சு:' : 'Active Nodal Axis:'}</strong> {isTa ? side.data?.axisNameTamil : side.data?.axisName}</div>
                <div><strong>{isTa ? 'ராகு / கேது (லக்னத்திலிருந்து):' : 'Rahu / Ketu from Lagna:'}</strong> {side.data?.houses?.lagnaRahu ?? '-'}H / {side.data?.houses?.lagnaKetu ?? '-'}H</div>
                <div><strong>{isTa ? 'ராகு / கேது (சந்திரனிலிருந்து):' : 'Rahu / Ketu from Moon:'}</strong> {side.data?.houses?.moonRahu ?? '-'}H / {side.data?.houses?.moonKetu ?? '-'}H</div>
                <div><strong>{isTa ? 'ராகு / கேது (சுக்கிரனிலிருந்து):' : 'Rahu / Ketu from Venus:'}</strong> {side.data?.houses?.venusRahu ?? '-'}H / {side.data?.houses?.venusKetu ?? '-'}H</div>
                <div><strong>{isTa ? 'ராகு / கேது ராசிகள்:' : 'Rahu & Ketu Signs:'}</strong> {isTa ? `${side.data?.rahuRasiTamil} / ${side.data?.ketuRasiTamil}` : `${side.data?.rahuRasi} / ${side.data?.ketuRasi}`}</div>
                {side.data?.rahuDasha && (
                  <div><strong>{isTa ? 'ராகு தசை:' : 'Rahu Dasha:'}</strong> {side.data.rahuDasha.startDate} → {side.data.rahuDasha.endDate} (Age {side.data.rahuDasha.startAge}–{side.data.rahuDasha.endAge})</div>
                )}
                {side.data?.ketuDasha && (
                  <div><strong>{isTa ? 'கேது தசை:' : 'Ketu Dasha:'}</strong> {side.data.ketuDasha.startDate} → {side.data.ketuDasha.endDate} (Age {side.data.ketuDasha.startAge}–{side.data.ketuDasha.endAge})</div>
                )}
                {side.data?.cancellations?.length > 0 && (
                  <div className="text-emerald-800"><strong>{isTa ? 'நிவர்த்தி:' : 'Exceptions:'}</strong> {side.data.cancellations.map(txt).filter(Boolean).join('; ')}</div>
                )}
                {side.data?.chartCells?.length > 0 && (
                  <PrintMiniRasiChart chartCells={side.data.chartCells} title={side.chartTitle} subtitle={isTa ? side.data?.lagnaRasiTamil : side.data?.lagnaRasi} isTa={isTa} />
                )}
              </div>
            ))}
          </div>
          {rk?.doshaSamyam?.summary && (
            <div className="border-t border-stone-200 pt-1 text-stone-800"><strong>{isTa ? 'முடிவு:' : 'Summary:'}</strong> {rk.doshaSamyam.summary}</div>
          )}
          {rkRemedies.length > 0 && (
            <div className="border-t border-stone-200 pt-1 text-stone-800">
              <strong>{isTa ? 'பரிகாரங்கள்:' : 'Remedial Measures:'}</strong> {rkRemedies.join(' • ')}
            </div>
          )}
        </div>
      </div>

      {/* 5. Puthrasthanam (5th House Progeny) */}
      <div className="border border-stone-400 rounded-sm overflow-hidden bg-[#FDFBF7] break-inside-avoid">
        {sectionHeader(5, 'Puthrasthanam (5th House Progeny & Saptamsa D7)', 'புத்திர ஸ்தானம் (5-ம் பாவம் & சப்தாம்சம் D7)', `${puthra?.combinedScore ?? '-'}/100`)}
        <div className="p-2.5 text-[11.2px] space-y-1.5">
          <div className="grid grid-cols-2 gap-3">
            {[
              { label: isTa ? 'மணமகள் (Bride)' : 'Bride (Female)', data: puthra?.girl, cls: 'text-rose-900' },
              { label: isTa ? 'மணமகன் (Groom)' : 'Groom (Male)', data: puthra?.boy, cls: 'text-indigo-900' }
            ].map((side, idx) => (
              <div key={idx} className="space-y-0.5">
                <div className={`font-black ${side.cls}`}>{side.label}: {isTa ? side.data?.statusTa : side.data?.status} ({side.data?.score ?? '-'}/100)</div>
                <div><strong>{isTa ? 'லக்னம் / 5-ம் ராசி:' : 'Lagna / 5th Sign:'}</strong> {isTa ? `${side.data?.lagnaRasiTa} / ${side.data?.fifthRasiTa}` : `${side.data?.lagnaRasi} / ${side.data?.fifthRasi}`}</div>
                <div><strong>{isTa ? '5-ம் அதிபதி:' : '5th Lord:'}</strong> {isTa ? `${side.data?.fifthLordTa} (${side.data?.fifthLordHouse}H, ${side.data?.fifthLordDignityTa})` : `${side.data?.fifthLord} (${side.data?.fifthLordHouse}H, ${side.data?.fifthLordDignity})`}</div>
                <div><strong>{isTa ? '5-ல் உள்ள கிரகங்கள்:' : 'Planets in 5th:'}</strong> {(side.data?.planetsIn5th || []).length > 0 ? side.data.planetsIn5th.map(p => isTa ? p.ta : p.en).join(', ') : (isTa ? 'இல்லை' : 'None')}</div>
                <div><strong>{isTa ? 'குரு (புத்திரகாரகன்):' : 'Jupiter (Putrakaraka):'}</strong> {isTa ? `${side.data?.jupiterRasiTa} (${side.data?.jupiterHouse}H, ${side.data?.jupiterDignityTa})` : `${side.data?.jupiterRasi} (${side.data?.jupiterHouse}H, ${side.data?.jupiterDignity})`} • {isTa ? '5-ம் பார்வை:' : 'Aspects 5th:'} {side.data?.jupiterAspects5th ? (isTa ? 'ஆம்' : 'Yes') : (isTa ? 'இல்லை' : 'No')}</div>
                <div><strong>D7 (Saptamsa):</strong> {isTa ? `லக் ${side.data?.d7LagnaTa}, குரு ${side.data?.d7JupiterTa}, 5-ம் அதிபதி ${side.data?.d7FifthLordTa}` : `Lagna ${side.data?.d7Lagna}, Jup ${side.data?.d7Jupiter}, 5th Lord ${side.data?.d7FifthLord}`}</div>
                <div><strong>{isTa ? side.data?.sphutaNameTa : side.data?.sphutaNameEn}:</strong> {isTa ? side.data?.sphutaRasiTa : side.data?.sphutaRasi} ({side.data?.sphutaFavorable ? (isTa ? 'சுபம்' : 'Favorable') : (isTa ? 'சமம்' : 'Sensitive')})</div>
              </div>
            ))}
          </div>
          <div className="border-t border-stone-200 pt-1 text-stone-900 font-medium">{isTa ? (puthra?.verdictTa || puthra?.verdictEn) : (puthra?.verdictEn || '---')}</div>
        </div>
      </div>

      {/* 6. Paksha Match & 7. Mars-Venus Harmony */}
      <div className="grid grid-cols-2 gap-3 text-[11.2px] break-inside-avoid">
        <div className="border border-stone-400 rounded-sm overflow-hidden bg-[#FDFBF7]">
          {sectionHeader(6, 'Paksha Match (Lunar Phase)', 'பக்ஷ பொருத்தம்', isTa ? paksha?.statusTa : paksha?.status)}
          <div className="p-2.5 space-y-1">
            <div><strong>{isTa ? 'மணமகள்:' : 'Bride:'}</strong> {isTa ? paksha?.girl?.pakshaTa : paksha?.girl?.pakshaEn} • {isTa ? paksha?.girl?.tithiNameTa : paksha?.girl?.tithiNameEn} (#{paksha?.girl?.tithiNum ?? '-'}, {paksha?.girl?.illuminationPct ?? 0}%)</div>
            <div><strong>{isTa ? 'சந்திர ராசி / குரு பார்வை:' : 'Moon Rasi / Jup Aspect:'}</strong> {isTa ? paksha?.girl?.moonRasiTa : paksha?.girl?.moonRasi} • {paksha?.girl?.jupiterAspectsMoon ? (isTa ? 'குரு பார்வை உண்டு' : 'Jup Aspect Yes') : (isTa ? 'இல்லை' : 'No')} — {isTa ? paksha?.girl?.strengthTa : paksha?.girl?.strengthEn}</div>
            <div><strong>{isTa ? 'மணமகன்:' : 'Groom:'}</strong> {isTa ? paksha?.boy?.pakshaTa : paksha?.boy?.pakshaEn} • {isTa ? paksha?.boy?.tithiNameTa : paksha?.boy?.tithiNameEn} (#{paksha?.boy?.tithiNum ?? '-'}, {paksha?.boy?.illuminationPct ?? 0}%)</div>
            <div><strong>{isTa ? 'சந்திர ராசி / குரு பார்வை:' : 'Moon Rasi / Jup Aspect:'}</strong> {isTa ? paksha?.boy?.moonRasiTa : paksha?.boy?.moonRasi} • {paksha?.boy?.jupiterAspectsMoon ? (isTa ? 'குரு பார்வை உண்டு' : 'Jup Aspect Yes') : (isTa ? 'இல்லை' : 'No')} — {isTa ? paksha?.boy?.strengthTa : paksha?.boy?.strengthEn}</div>
            <div className="border-t border-stone-200 pt-1 text-stone-800 leading-snug">{isTa ? (paksha?.verdictTa || paksha?.verdictEn) : (paksha?.verdictEn || '---')}</div>
          </div>
        </div>

        <div className="border border-stone-400 rounded-sm overflow-hidden bg-[#FDFBF7]">
          {sectionHeader(7, 'Mars–Venus (Kuja–Sukra) Harmony', 'செவ்வாய்–சுக்கிரன் இணக்கம்', `${marsVenus?.combinedScore ?? '-'}/100`)}
          <div className="p-2.5 space-y-1">
            <div><strong>{isTa ? 'மணமகள்:' : 'Bride:'}</strong> {isTa ? `செவ் ${marsVenus?.girl?.marsRasiTa} (${marsVenus?.girl?.marsHouse}H, ${marsVenus?.girl?.marsDignityTa}) / சுக் ${marsVenus?.girl?.venusRasiTa} (${marsVenus?.girl?.venusHouse}H, ${marsVenus?.girl?.venusDignityTa})` : `Mars ${marsVenus?.girl?.marsRasi} (${marsVenus?.girl?.marsHouse}H, ${marsVenus?.girl?.marsDignity}) / Ven ${marsVenus?.girl?.venusRasi} (${marsVenus?.girl?.venusHouse}H, ${marsVenus?.girl?.venusDignity})`}</div>
            <div><strong>{isTa ? 'மணமகள் இணக்கம்:' : 'Bride Alignment:'}</strong> {isTa ? marsVenus?.girl?.relationTa : marsVenus?.girl?.relationEn} ({marsVenus?.girl?.score ?? '-'}/100)</div>
            <div><strong>{isTa ? 'மணமகன்:' : 'Groom:'}</strong> {isTa ? `செவ் ${marsVenus?.boy?.marsRasiTa} (${marsVenus?.boy?.marsHouse}H, ${marsVenus?.boy?.marsDignityTa}) / சுக் ${marsVenus?.boy?.venusRasiTa} (${marsVenus?.boy?.venusHouse}H, ${marsVenus?.boy?.venusDignityTa})` : `Mars ${marsVenus?.boy?.marsRasi} (${marsVenus?.boy?.marsHouse}H, ${marsVenus?.boy?.marsDignity}) / Ven ${marsVenus?.boy?.venusRasi} (${marsVenus?.boy?.venusHouse}H, ${marsVenus?.boy?.venusDignity})`}</div>
            <div><strong>{isTa ? 'மணமகன் இணக்கம்:' : 'Groom Alignment:'}</strong> {isTa ? marsVenus?.boy?.relationTa : marsVenus?.boy?.relationEn} ({marsVenus?.boy?.score ?? '-'}/100)</div>
            <div className="border-t border-stone-200 pt-1 text-stone-800 leading-snug">{isTa ? (marsVenus?.verdictTa || marsVenus?.verdictEn) : (marsVenus?.verdictEn || '---')}</div>
          </div>
        </div>
      </div>

      {/* 8. Shashtashtagam & 9. Chandran Match */}
      <div className="grid grid-cols-2 gap-3 text-[11.2px] break-inside-avoid">
        <div className="border border-stone-400 rounded-sm overflow-hidden bg-[#FDFBF7]">
          {sectionHeader(8, 'Shashtashtagam (6/8 Check)', 'ஷஷ்டாஷ்டகம் 6/8 ஆய்வு', `${shasht?.score ?? '-'}/100`)}
          <div className="p-2.5 space-y-1">
            <div><strong>{isTa ? 'ராசி அச்சு:' : 'Rasi Axis:'}</strong> {isTa ? `${shasht?.rasiAxis?.girlRasiTa} ↔ ${shasht?.rasiAxis?.boyRasiTa}: ${shasht?.rasiAxis?.statusTa}` : `${shasht?.rasiAxis?.girlRasi} ↔ ${shasht?.rasiAxis?.boyRasi}: ${shasht?.rasiAxis?.statusEn}`} ({shasht?.rasiAxis?.brideToGroom}/{shasht?.rasiAxis?.groomToBride})</div>
            <div><strong>{isTa ? 'லக்ன அச்சு:' : 'Lagna Axis:'}</strong> {isTa ? shasht?.lagnaAxis?.statusTa : shasht?.lagnaAxis?.statusEn} ({txt(shasht?.lagnaAxis?.lordRel)})</div>
            <div><strong>{isTa ? 'நவாம்ச (D9) அச்சு:' : 'Navamsa (D9) Axis:'}</strong> {isTa ? shasht?.navamsaAxis?.statusTa : shasht?.navamsaAxis?.statusEn} ({txt(shasht?.navamsaAxis?.lordRel)})</div>
            {(shasht?.cancellations || []).filter(c => c.active).length > 0 && (
              <div className="text-emerald-800"><strong>{isTa ? 'நிவர்த்தி:' : 'Exemptions:'}</strong> {(shasht.cancellations || []).filter(c => c.active).map(c => isTa ? c.labelTa : c.labelEn).join('; ')}</div>
            )}
            <div className="border-t border-stone-200 pt-1 text-stone-800 leading-snug">{isTa ? (shasht?.verdictTa || shasht?.verdictEn) : (shasht?.verdictEn || '---')}</div>
          </div>
        </div>

        <div className="border border-stone-400 rounded-sm overflow-hidden bg-[#FDFBF7]">
          {sectionHeader(9, 'Chandran (Moon) Compatibility', 'சந்திரன் மனப்பொருத்தம்', `${chandran?.combinedScore ?? '-'}/100`)}
          <div className="p-2.5 space-y-1">
            <div><strong>{isTa ? 'மணமகள்:' : 'Bride:'}</strong> {isTa ? chandran?.girl?.moonRasiTa : chandran?.girl?.moonRasi} ({chandran?.girl?.moonHouseFromLagna}H, {isTa ? chandran?.girl?.dignityTa : chandran?.girl?.dignityEn}, D9: {isTa ? chandran?.girl?.d9MoonRasiTa : chandran?.girl?.d9MoonRasi})</div>
            <div><strong>{isTa ? 'மணமகன்:' : 'Groom:'}</strong> {isTa ? chandran?.boy?.moonRasiTa : chandran?.boy?.moonRasi} ({chandran?.boy?.moonHouseFromLagna}H, {isTa ? chandran?.boy?.dignityTa : chandran?.boy?.dignityEn}, D9: {isTa ? chandran?.boy?.d9MoonRasiTa : chandran?.boy?.d9MoonRasi})</div>
            <div><strong>{isTa ? 'சந்திர தூரம்:' : 'Moon-to-Moon:'}</strong> {chandran?.moonToMoon ?? '-'} ({chandran?.moonToMoonGood ? (isTa ? 'சுபம்' : 'Good') : (isTa ? 'சமம்' : 'Moderate')}) • <strong>D9:</strong> {txt(chandran?.d9MoonRel) || '-'}</div>
            {(chandran?.girl?.yogas || []).length > 0 && (
              <div><strong>{isTa ? 'மணமகள் யோகங்கள்:' : 'Bride Yogas:'}</strong> {(chandran.girl.yogas || []).map(y => isTa ? y.ta : y.en).join(' • ')}</div>
            )}
            {(chandran?.boy?.yogas || []).length > 0 && (
              <div><strong>{isTa ? 'மணமகன் யோகங்கள்:' : 'Groom Yogas:'}</strong> {(chandran.boy.yogas || []).map(y => isTa ? y.ta : y.en).join(' • ')}</div>
            )}
            <div className="border-t border-stone-200 pt-1 text-stone-800 leading-snug">{isTa ? (chandran?.verdictTa || chandran?.verdictEn) : (chandran?.verdictEn || '---')}</div>
          </div>
        </div>
      </div>

      {/* 10. Guru Blessing & 11. Dasa Sandhi */}
      <div className="grid grid-cols-2 gap-3 text-[11.2px] break-inside-avoid">
        <div className="border border-stone-400 rounded-sm overflow-hidden bg-[#FDFBF7]">
          {sectionHeader(10, 'Guru (Jupiter) Blessing Match', 'குரு பலம் & ஆசி', `${guru?.combinedScore ?? '-'}/100`)}
          <div className="p-2.5 space-y-1">
            <div><strong>{isTa ? 'மணமகள் குரு:' : 'Bride Guru:'}</strong> {isTa ? guru?.girl?.jupRasiTa : guru?.girl?.jupRasi} ({guru?.girl?.jupHouseFromLagna}H, D9: {isTa ? guru?.girl?.d9JupRasiTa : guru?.girl?.d9JupRasi}, {isTa ? guru?.girl?.dignityTa : guru?.girl?.dignityEn})</div>
            <div><strong>{isTa ? 'மணமகன் குரு:' : 'Groom Guru:'}</strong> {isTa ? guru?.boy?.jupRasiTa : guru?.boy?.jupRasi} ({guru?.boy?.jupHouseFromLagna}H, D9: {isTa ? guru?.boy?.d9JupRasiTa : guru?.boy?.d9JupRasi}, {isTa ? guru?.boy?.dignityTa : guru?.boy?.dignityEn})</div>
            <div><strong>{isTa ? 'கோச்சார குரு:' : 'Transit Guru:'}</strong> {isTa ? guru?.transitJupRasiTa : guru?.transitJupRasi} • <strong>{isTa ? 'குரு பலம்:' : 'Gochara Balam:'}</strong> {guru?.gocharaBothReady ? (isTa ? 'இருவருக்கும்' : 'Both') : guru?.gocharaOneReady ? (isTa ? 'ஒருவருக்கு' : 'One Partner') : (isTa ? 'பார்க்கவும்' : 'Needs Check')}</div>
            <div><strong>{isTa ? 'குரு-குரு தூரம்:' : 'Guru-to-Guru:'}</strong> {guru?.guruToGuru ?? '-'} • {isTa ? 'மணமகள் குரு ஆசி:' : 'Bride Guru Blesses Groom:'} {guru?.brideGuruBlessesGroom ? (isTa ? 'ஆம்' : 'Yes') : (isTa ? 'இல்லை' : 'No')}</div>
            <div className="border-t border-stone-200 pt-1 text-stone-800 leading-snug">{isTa ? (guru?.verdictTa || guru?.verdictEn) : (guru?.verdictEn || '---')}</div>
          </div>
        </div>

        <div className="border border-stone-400 rounded-sm overflow-hidden bg-[#FDFBF7]">
          {sectionHeader(11, 'Dasa Sandhi (Junction Check)', 'தசா சந்தி ஆய்வு', `${dasaSandhi?.score ?? '-'}/100`)}
          <div className="p-2.5 space-y-1">
            <div><strong>{isTa ? 'மணமகள்:' : 'Bride:'}</strong> {isTa ? dasaSandhi?.girl?.currentDasha?.lordTa : dasaSandhi?.girl?.currentDasha?.lord} Dasha ({dasaSandhi?.girl?.currentDasha?.startDate} → {dasaSandhi?.girl?.currentDasha?.endDate}, {isTa ? 'அடுத்து:' : 'Next:'} {isTa ? dasaSandhi?.girl?.nextDasha?.lordTa : dasaSandhi?.girl?.nextDasha?.lord}) • {isTa ? dasaSandhi?.girl?.birthBalanceTa : dasaSandhi?.girl?.birthBalanceEn}</div>
            <div><strong>{isTa ? 'மணமகன்:' : 'Groom:'}</strong> {isTa ? dasaSandhi?.boy?.currentDasha?.lordTa : dasaSandhi?.boy?.currentDasha?.lord} Dasha ({dasaSandhi?.boy?.currentDasha?.startDate} → {dasaSandhi?.boy?.currentDasha?.endDate}, {isTa ? 'அடுத்து:' : 'Next:'} {isTa ? dasaSandhi?.boy?.nextDasha?.lordTa : dasaSandhi?.boy?.nextDasha?.lord}) • {isTa ? dasaSandhi?.boy?.birthBalanceTa : dasaSandhi?.boy?.birthBalanceEn}</div>
            <div><strong>{isTa ? 'சந்திப்பு நிலை:' : 'Junction Status:'}</strong> {isTa ? dasaSandhi?.statusLabelTa : dasaSandhi?.statusLabelEn}</div>
            {(dasaSandhi?.collisions || []).length > 0 && (
              <div className="space-y-0.5">
                <strong>{isTa ? 'அருகிலுள்ள தசா சந்திப்புகள்:' : 'Near Transitions:'}</strong>
                {dasaSandhi.collisions.map((c, ci) => (
                  <div key={ci} className="text-[10.5px] text-stone-700">
                    • {c.approxYear} ({c.gapLabel}): {isTa ? `${c.girlTransition?.fromTa}→${c.girlTransition?.toTa}` : `${c.girlTransition?.fromEn}→${c.girlTransition?.toEn}`} ({c.girlTransition?.dateStr}) &amp; {isTa ? `${c.boyTransition?.fromTa}→${c.boyTransition?.toTa}` : `${c.boyTransition?.fromEn}→${c.boyTransition?.toEn}`} ({c.boyTransition?.dateStr}) — {isTa ? c.severityTa : c.severityEn}
                  </div>
                ))}
              </div>
            )}
            <div className="border-t border-stone-200 pt-1 text-stone-800 leading-snug">{isTa ? (dasaSandhi?.verdictTa || dasaSandhi?.verdictEn) : (dasaSandhi?.verdictEn || '---')}</div>
          </div>
        </div>
      </div>

      {/* 12. Matching Nakshatras (Full 27-Star Breakdown) */}
      <div className="border border-stone-400 rounded-sm overflow-hidden bg-[#FDFBF7] break-inside-avoid">
        {sectionHeader(12, 'Matching Nakshatras (Complete 27-Star Compatibility)', 'பொருந்தும் நட்சத்திரங்கள் (முழு 27 நட்சத்திரப் பட்டியல்)')}
        <div className="p-2.5 grid grid-cols-2 gap-3 text-[11px]">
          <div className="space-y-1">
            <div className="font-black text-rose-900 border-b border-rose-200 pb-0.5">
              {isTa ? `மணமகள் (${girlNakStr}) பொருந்தும் நட்சத்திரங்கள்` : `Compatible Stars for Bride (${girlNakStr})`}
            </div>
            <div><strong className="text-emerald-800">{isTa ? `உத்தமம் (${matchNaks?.forGirl?.counts?.uttamam ?? 0}):` : `Uttamam (${matchNaks?.forGirl?.counts?.uttamam ?? 0}):`}</strong> {formatStarItems(matchNaks?.forGirl?.uttamam) || '---'}</div>
            <div><strong className="text-amber-800">{isTa ? `மத்திமம் (${matchNaks?.forGirl?.counts?.madhyamam ?? 0}):` : `Madhyamam (${matchNaks?.forGirl?.counts?.madhyamam ?? 0}):`}</strong> {formatStarItems(matchNaks?.forGirl?.madhyamam) || '---'}</div>
            <div><strong className="text-rose-800">{isTa ? `தவிர்க்க (${matchNaks?.forGirl?.counts?.avoid ?? 0}):` : `Avoid (${matchNaks?.forGirl?.counts?.avoid ?? 0}):`}</strong> {formatStarItems(matchNaks?.forGirl?.avoid) || '---'}</div>
          </div>
          <div className="space-y-1">
            <div className="font-black text-indigo-900 border-b border-indigo-200 pb-0.5">
              {isTa ? `மணமகன் (${boyNakStr}) பொருந்தும் நட்சத்திரங்கள்` : `Compatible Stars for Groom (${boyNakStr})`}
            </div>
            <div><strong className="text-emerald-800">{isTa ? `உத்தமம் (${matchNaks?.forBoy?.counts?.uttamam ?? 0}):` : `Uttamam (${matchNaks?.forBoy?.counts?.uttamam ?? 0}):`}</strong> {formatStarItems(matchNaks?.forBoy?.uttamam) || '---'}</div>
            <div><strong className="text-amber-800">{isTa ? `மத்திமம் (${matchNaks?.forBoy?.counts?.madhyamam ?? 0}):` : `Madhyamam (${matchNaks?.forBoy?.counts?.madhyamam ?? 0}):`}</strong> {formatStarItems(matchNaks?.forBoy?.madhyamam) || '---'}</div>
            <div><strong className="text-rose-800">{isTa ? `தவிர்க்க (${matchNaks?.forBoy?.counts?.avoid ?? 0}):` : `Avoid (${matchNaks?.forBoy?.counts?.avoid ?? 0}):`}</strong> {formatStarItems(matchNaks?.forBoy?.avoid) || '---'}</div>
          </div>
        </div>
      </div>

      {/* Astrologer Official Verdict, Suggestions & Remedies */}
      {activeReview && (
        <div className="border-2 border-[#7A1A22] rounded-sm p-2.5 bg-[#FAF3E0]/50 space-y-1 text-[12px] break-inside-avoid">
          <div className="font-black text-[#7A1A22] text-[11.5px] uppercase border-b border-amber-300 pb-0.5">
            {isTa ? 'ஜோதிடர் அதிகாரப்பூர்வ தீர்ப்பு & பரிகாரங்கள்' : 'Astrologer Official Verdict & Remedies'}
          </div>
          <div><strong>{isTa ? 'தீர்ப்பு:' : 'Verdict:'}</strong> <span className="font-black text-emerald-800">{activeReview.verdict}</span></div>
          {activeReview.suggestions && <div><strong>{isTa ? 'ஆலோசனை:' : 'Suggestions:'}</strong> {activeReview.suggestions}</div>}
          {activeReview.remedies && <div><strong>{isTa ? 'பரிந்துரைக்கப்பட்ட பரிகாரங்கள்:' : 'Prescribed Remedies:'}</strong> {activeReview.remedies}</div>}
        </div>
      )}

      {/* Footer */}
      <div className="border-t border-amber-400/70 pt-1.5 flex justify-between items-center text-[11px] text-stone-600 font-mono">
        <span>{formatDobDDMMYYYY(new Date().toISOString().slice(0, 10))} • Thirukanitha Ephemeris (Lahiri)</span>
        <span>AstroJit • Official A4 Matchmaking Report</span>
      </div>
    </div>
  );
}
