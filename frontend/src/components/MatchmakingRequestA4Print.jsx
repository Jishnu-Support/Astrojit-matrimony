import React from 'react';
import { getInitialLetterhead } from './LetterheadBrandingModal';
import { formatDobDDMMYYYY } from '../utils/dateUtils';
import { translateEntity } from '../matchmakingI18n';
import { NAKSHATRAS } from '../utils/thirukanithaEngine';

const PAAVA_MALEFICS = [
  { name: 'Mars', en: 'Mars', ta: 'செவ்வாய்' },
  { name: 'Saturn', en: 'Saturn', ta: 'சனி' },
  { name: 'Sun', en: 'Sun', ta: 'சூரியன்' },
  { name: 'Rahu', en: 'Rahu', ta: 'ராகு' },
];
const PAAVA_HOUSES = new Set([1, 2, 4, 7, 8, 12]);
const PAAVA_DIGNIFIED = {
  Mars: new Set([0, 7, 9]),
  Saturn: new Set([6, 9, 10]),
  Sun: new Set([0, 4]),
};

function computePersonPaavaPrint(person = {}) {
  const cells = person.chartCells || [];
  const planetSignMap = {};
  cells.forEach((cell) => {
    (cell.occupants || []).forEach((occ) => {
      if (occ?.name) planetSignMap[occ.name] = cell.signIdx;
    });
  });

  const lagnaIdx = typeof person.lagnaRasiIdx === 'number' ? person.lagnaRasiIdx : planetSignMap.Lagna;
  const moonIdx = typeof person.moonRasiIdx === 'number' ? person.moonRasiIdx : planetSignMap.Moon;
  const venusIdx = typeof person.venusRasiIdx === 'number' ? person.venusRasiIdx : planetSignMap.Venus;
  const jupiterIdx = typeof person.jupiterRasiIdx === 'number' ? person.jupiterRasiIdx : planetSignMap.Jupiter;

  const isJupProtected = (pIdx) => {
    if (typeof jupiterIdx !== 'number' || typeof pIdx !== 'number') return false;
    const h = ((pIdx - jupiterIdx + 12) % 12) + 1;
    return h === 1 || h === 5 || h === 7 || h === 9;
  };

  const evalRef = (refIdx, weight) => {
    if (typeof refIdx !== 'number') return { hits: [], score: 0 };
    const hits = [];
    let score = 0;
    PAAVA_MALEFICS.forEach((mp) => {
      const pIdx = planetSignMap[mp.name];
      if (typeof pIdx === 'number') {
        const house = ((pIdx - refIdx + 12) % 12) + 1;
        if (PAAVA_HOUSES.has(house)) {
          const cancelled = Boolean(PAAVA_DIGNIFIED[mp.name]?.has(pIdx)) || isJupProtected(pIdx);
          const eff = cancelled ? 0 : weight;
          score += eff;
          hits.push({ ...mp, house, weight: eff, cancelled });
        }
      }
    });
    return { hits, score: Number(score.toFixed(1)) };
  };

  const fromLagna = evalRef(lagnaIdx, 1.0);
  const fromMoon = evalRef(moonIdx, 0.5);
  const fromVenus = evalRef(venusIdx, 0.5);
  const totalPoints = Number((fromLagna.score + fromMoon.score + fromVenus.score).toFixed(1));
  return { name: person.name, fromLagna, fromMoon, fromVenus, totalPoints };
}

function resolveStarAndPadaPrint(person = {}, fallback = {}) {
  const starName = person.star || fallback.nakshatra || fallback.star || '';
  const starTa = person.starTamil || fallback.nakshatraTamil || '';
  let starIdx = typeof person.starIdx === 'number' ? person.starIdx : -1;
  if (starIdx < 0 && starName) {
    const norm = starName.trim().toLowerCase();
    starIdx = NAKSHATRAS.findIndex(
      (n) => n.en.toLowerCase() === norm || norm.includes(n.en.toLowerCase()) || n.en.toLowerCase().includes(norm)
    );
  }
  if (starIdx < 0 && starTa) {
    const normTa = starTa.trim();
    starIdx = NAKSHATRAS.findIndex((n) => n.ta === normTa);
  }
  if (starIdx < 0) starIdx = 0;
  const pada = Math.max(1, Math.min(4, Number(person.pada || fallback.pada || 1)));
  const nakObj = NAKSHATRAS[starIdx] || NAKSHATRAS[0];
  return { starIdx, starEn: nakObj.en, starTa: nakObj.ta, pada, absPada: starIdx * 4 + (pada - 1) };
}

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

const SHORT_MAP_TA = {
  lagna: 'லக்', ascendant: 'லக்', sun: 'சூரி', moon: 'சந்', mars: 'செவ்',
  mercury: 'புத', jupiter: 'குரு', venus: 'சுக்', saturn: 'சனி', rahu: 'ராகு', ketu: 'கேது',
};
const SHORT_MAP_EN = {
  lagna: 'Asc', ascendant: 'Asc', sun: 'Sun', moon: 'Moo', mars: 'Mar',
  mercury: 'Mer', jupiter: 'Jup', venus: 'Ven', saturn: 'Sat', rahu: 'Rah', ketu: 'Ket',
};
const RASI_NAMES_TA = ['மேஷம்', 'ரிஷபம்', 'மிதுனம்', 'கடகம்', 'சிம்மம்', 'கன்னி', 'துலாம்', 'விருச்சிகம்', 'தனுசு', 'மகரம்', 'கும்பம்', 'மீனம்'];
const RASI_NAMES_EN = ['Ari', 'Tau', 'Gem', 'Can', 'Leo', 'Vir', 'Lib', 'Sco', 'Sag', 'Cap', 'Aqu', 'Pis'];

function PrintMiniRasiChart({ chartCells = [], title, subtitle, isTa, highlightRasiIdx = null }) {
  const bySign = {};
  (chartCells || []).forEach((c) => {
    const idx = c.signIdx ?? c.rasi;
    if (typeof idx === 'number') bySign[idx] = c;
  });

  const formatOcc = (o) => {
    if (typeof o === 'string') return o;
    if (o.code && o.code.includes('/')) {
      const [taPart, enPart] = o.code.split('/').map((s) => s.trim());
      if (isTa) return taPart === 'ASC' ? 'லக்' : taPart;
      return enPart === 'ல' ? 'Asc' : enPart;
    }
    const key = (o.id || o.name || '').toLowerCase();
    const mapped = isTa ? SHORT_MAP_TA[key] : SHORT_MAP_EN[key];
    return isTa ? (o.ta || o.shortTa || mapped || o.short || o.name || o.en || '') : (o.short || o.en || o.shortEn || mapped || o.name || o.ta || '');
  };

  return (
    <div className="border border-[#7A1A22] bg-white rounded-[2px] overflow-hidden">
      <div className="bg-[#7A1A22] text-amber-100 text-[10.5px] font-bold text-center py-0.5 px-1">
        {title}
      </div>
      <div className="grid grid-cols-4 grid-rows-4 h-[48mm] relative">
        {SOUTH_CELLS.map((cell) => {
          const c = bySign[cell.rasi] || {};
          const occ = c.occupants || c.planets || [];
          const hasDoshaOcc = occ.some((o) => o?.isDoshaHouse);
          const hasLagnaOcc = occ.some((o) => o?.isLagna || o?.id === 'lagna' || o?.id === 'ascendant');
          const isAfflicted = Boolean(c.isAfflicted || c.hasDosha || c.highlight || hasDoshaOcc);
          const isCustomHighlight = highlightRasiIdx === cell.rasi;
          return (
            <div
              key={cell.rasi}
              style={{ gridRowStart: cell.row + 1, gridColumnStart: cell.col + 1 }}
              className={`border border-stone-300 p-1 flex flex-col justify-between text-[9px] leading-tight ${
                isCustomHighlight ? 'bg-amber-100/90 ring-1 ring-inset ring-amber-600' : isAfflicted ? 'bg-rose-50' : (c.isLagna || hasLagnaOcc) ? 'bg-amber-50' : 'bg-white'
              }`}
            >
              <span className="text-[8px] text-stone-400">
                {isTa ? (c.signTamil || RASI_NAMES_TA[cell.rasi] || '').slice(0, 3) : (c.signName || RASI_NAMES_EN[cell.rasi] || '').slice(0, 3)}
              </span>
              <div className="flex flex-wrap gap-x-1 gap-y-0.5 justify-center items-center font-bold text-stone-900 my-auto">
                {occ.map((o, idx) => {
                  const lbl = formatOcc(o);
                  const isKeyPlanet = Boolean(o?.isMars || o?.isRahu || o?.isKetu || o?.isLagna || o?.isJupiter || o?.isMoon || o?.isVenus || /mar|செவ்|rah|ராகு|ket|கேது|asc|லக்|jup|குரு|moo|சந்|ven|சுக்/i.test(lbl));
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
          <span className="text-[10.5px] font-black text-[#7A1A22]">{title}</span>
          {subtitle && <span className="text-[9px] text-stone-600 font-semibold mt-0.5">{subtitle}</span>}
        </div>
      </div>
    </div>
  );
}

export default function MatchmakingRequestA4Print({ req, user, lang = 'en', reviewDraft = null, elementId = 'astrojit-matchmaking-req-a4' }) {
  if (!req) return null;

  const isTa = lang === 'ta';
  const isClientUser = user?.role === 'client';
  const letterhead = getInitialLetterhead(user, isTa, req);
  const astrologerTitle =
    letterhead?.line1 ||
    (!isClientUser ? (user?.astrologerName || user?.name) : '') ||
    (isClientUser ? 'ASTROJIT' : (isTa ? 'ஸ்ரீ ஜிஷ்ணு ஜோதிடம் & வாஸ்து ஆராய்ச்சி மையம்' : 'ASTROJIT VEDIC ASTROLOGY CENTRE'));
  const rawLine2 = letterhead?.line2 || '';
  const astrologerSubTitle =
    rawLine2 && rawLine2 !== 'Authentic Vedic Natal Horoscope Dossier'
      ? rawLine2
      : !isClientUser && user?.name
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
  const astrologerContact = cleanEnLetterhead(
    letterhead?.phoneEmail || (!isClientUser ? [user?.phone, user?.email].filter(Boolean).join(' | ') : '')
  );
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

  // 13. Paavasamyam calculation (matching PaavasamyamMatchCard.jsx)
  const girlPaava = computePersonPaavaPrint(guja.girl || {});
  const boyPaava = computePersonPaavaPrint(guja.boy || {});
  const paavaDiff = Number(Math.abs(boyPaava.totalPoints - girlPaava.totalPoints).toFixed(1));
  const paavaSignedDiff = Number((boyPaava.totalPoints - girlPaava.totalPoints).toFixed(1));
  let paavaVerdictEn = 'Balanced (Paavasamyam Achieved)';
  let paavaVerdictTa = 'உத்தமம் — பாவசாம்யம் சமநிலையில் உள்ளது';
  let paavaSummaryEn = 'Bride and Groom carry balanced malefic strength across Lagna, Moon, and Venus (1, 2, 4, 7, 8, 12 houses).';
  let paavaSummaryTa = 'மணமகள் மற்றும் மணமகன் ஜாதகங்களில் லக்னம், சந்திரன், சுக்கிரன் வழியான பாவ கிரக பலம் சமநிலையில் உள்ளது.';
  if (paavaSignedDiff < -1.5 || paavaDiff > 3.0) {
    paavaVerdictEn = paavaSignedDiff < -1.5 ? 'Imbalanced — Bride Paava Exceeds Groom' : 'Imbalanced — Remedies Advised';
    paavaVerdictTa = paavaSignedDiff < -1.5 ? 'கவனம் தேவை — மணமகள் பாவம் அதிகம் (பரிகாரம் பரிந்துரை)' : 'கவனம் தேவை — பாவசாம்ய வேறுபாடு (பரிகாரம் பரிந்துரை)';
    paavaSummaryEn = paavaSignedDiff < -1.5
      ? `Bride Paava (${girlPaava.totalPoints}) exceeds Groom (${boyPaava.totalPoints}) by ${paavaDiff} pts. Classical Paavasamyam requires Groom Paava >= Bride Paava (within 1.5 pts); consult for Pariharam.`
      : `Paava point difference is ${paavaDiff} pts. Consult for suitable Pariharam before marriage.`;
    paavaSummaryTa = paavaSignedDiff < -1.5
      ? `மணமகள் பாவ புள்ளிகள் (${girlPaava.totalPoints}) மணமகனை விட (${boyPaava.totalPoints}) ${paavaDiff} புள்ளிகள் அதிகம். சாஸ்திரப்படி மணமகன் பாவம் >= மணமகள் பாவம் இருக்க வேண்டும்; பரிகாரம் பரிந்துரைக்கப்படுகிறது.`
      : `இரு ஜாதகங்களுக்கும் இடையே ${paavaDiff} பாவ புள்ளிகள் வேறுபாடு உள்ளது. திருமணத்திற்கு முன் தகுந்த பரிகாரம் பரிந்துரைக்கப்படுகிறது.`;
  } else if (paavaDiff > 1.0) {
    paavaVerdictEn = paavaSignedDiff >= 0 ? 'Acceptable (Groom >= Bride Paava)' : 'Moderate Match (Minor Variance)';
    paavaVerdictTa = paavaSignedDiff >= 0 ? 'ஏற்புடையது (மணமகன் பாவம் >= மணமகள் பாவம்)' : 'மத்திமம் (சிறிய பாவ வேறுபாடு)';
    paavaSummaryEn = `Mild Paava difference (${paavaDiff} pts), acceptable in classical matchmaking when other Poruthams align.`;
    paavaSummaryTa = `சிறிய அளவிலான (${paavaDiff} புள்ளிகள்) பாவ வேறுபாடு உள்ளது; மற்ற பொருத்தங்கள் நன்றாக இருந்தால் ஏற்கத்தக்கது.`;
  }

  // 14. Vainasigam (88th Pada / 22nd Star) calculation (matching VainasigamMatchCard.jsx)
  const vGirl = resolveStarAndPadaPrint(guja.girl || {}, tp.girlDetails || report.girl || {});
  const vBoy = resolveStarAndPadaPrint(guja.boy || {}, tp.boyDetails || report.boy || {});
  const brideToGroomPada = ((vBoy.absPada - vGirl.absPada + 108) % 108) + 1;
  const groomToBridePada = ((vGirl.absPada - vBoy.absPada + 108) % 108) + 1;
  const brideToGroomStar = ((vBoy.starIdx - vGirl.starIdx + 27) % 27) + 1;
  const groomToBrideStar = ((vGirl.starIdx - vBoy.starIdx + 27) % 27) + 1;
  const hasExact88B2G = brideToGroomPada === 88;
  const hasExact88G2B = groomToBridePada === 88;
  const has22Star = brideToGroomStar === 22 || groomToBrideStar === 22;
  let vainVerdictEn = 'Porunthum — No Vainasigam (88th Pada) Dosham';
  let vainVerdictTa = 'பொருந்தும் — வைநாசிகம் (88-ம் பாத தோஷம்) இல்லை';
  let vainSummaryEn = 'Neither Bride-to-Groom nor Groom-to-Bride Nakshatra Pada falls on the 88th Pada (22nd star, 4th Pada).';
  let vainSummaryTa = 'மணமகள்–மணமகன் இருவரது நட்சத்திர பாதங்களும் 88-வது பாதத்தில் (22-ம் நட்சத்திரம்) அமையாததால் வைநாசிக தோஷம் இல்லை.';
  if (hasExact88B2G || hasExact88G2B) {
    vainVerdictEn = 'Vainasigam Dosham Present (88th Pada Match)';
    vainVerdictTa = 'வைநாசிக தோஷம் உள்ளது (88-ம் பாத தோஷம்)';
    vainSummaryEn = `${hasExact88B2G ? 'Groom’s Pada is the 88th Pada from Bride’s Pada' : 'Bride’s Pada is the 88th Pada from Groom’s Pada'} (22nd Nakshatra). Classical texts advise avoiding this match or performing remedial Shanti.`;
    vainSummaryTa = `${hasExact88B2G ? 'மணமகளின் நட்சத்திர பாதத்திலிருந்து மணமகன் பாதம் 88-வது பாதமாகவும்' : 'மணமகன் நட்சத்திர பாதத்திலிருந்து மணமகள் பாதம் 88-வது பாதமாகவும்'} (22-ம் நட்சத்திரம்) அமைவதால் வைநாசிக தோஷம் உள்ளது.`;
  } else if (has22Star) {
    vainVerdictEn = '22nd Nakshatra Proximity (Not Exact 88th Pada)';
    vainVerdictTa = '22-ம் நட்சத்திரம் அமைந்துள்ளது (துல்லிய 88-ம் பாதம் அல்ல)';
    vainSummaryEn = 'Stars are 22nd apart, though not the exact 88th Pada. Verify carefully with Dinam, Mahendram, and Vedhai Poruthams.';
    vainSummaryTa = 'நட்சத்திர எண்ணிக்கையில் 22-வதாக அமைந்தாலும் 88-வது பாதமாக இல்லை; தினம், மகேந்திரம் மற்றும் வேதைப் பொருத்தங்களுடன் ஒப்பிட்டுப் பார்க்கவும்.';
  }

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
      id={elementId}
      className="bg-white text-black mx-auto p-3 space-y-3"
      style={{
        width: '190mm',
        maxWidth: '190mm',
        boxSizing: 'border-box',
        fontFamily: isTa ? "'Noto Serif Tamil', 'Source Serif 4', Georgia, serif" : "'Source Serif 4', Georgia, serif"
      }}
    >
      {/* Letterhead (Symmetrical Left Astrojit Logo | Centered Referred Astrologer/Astrojit Details | Right Astrologer Logo) */}
      <div className="border-b-2 border-[#7A1A22] pb-2 break-inside-avoid">
        <div className="text-center text-[11px] font-bold text-amber-800 tracking-widest uppercase">
          {invocationText}
        </div>
        <div className="flex items-center justify-between gap-2 mt-1">
          <div className="w-[34mm] shrink-0 flex items-center justify-start">
            <img src="/astrojit-logo.webp" alt="AstroJit" className="h-11 max-w-[33mm] w-auto object-contain shrink-0" onError={(e) => { e.target.style.display = 'none'; }} />
          </div>
          <div className="text-center flex-1 min-w-0 overflow-hidden px-1 space-y-0.5">
            <h1 className="text-[16px] font-black text-[#7A1A22] uppercase leading-tight break-words">{cleanTitle}</h1>
            {cleanSubTitle && <div className="text-[12px] font-bold text-stone-700 leading-tight break-words">{cleanSubTitle}</div>}
            {astrologerAddress && <div className="text-[10.5px] text-stone-600 leading-tight break-words">{astrologerAddress}</div>}
            {astrologerContact && <div className="text-[10.5px] font-mono text-stone-700 leading-tight break-words">{astrologerContact}</div>}
          </div>
          <div className="w-[34mm] shrink-0 flex items-center justify-end">
            {(letterhead?.astrologerLogo || (!isClientUser && user?.pagerHeader?.astrologerLogo)) && (
              <img
                src={letterhead?.astrologerLogo || user?.pagerHeader?.astrologerLogo}
                alt="Astrologer"
                className="h-11 max-w-[33mm] w-auto object-contain rounded border border-amber-300 bg-white p-0.5 shrink-0"
                onError={(e) => { e.target.style.display = 'none'; }}
              />
            )}
          </div>
        </div>
      </div>

      {/* Report Title & Client Metadata */}
      <div className="space-y-2 break-inside-avoid">
        <div className="bg-[#7A1A22] text-amber-100 px-3 py-1.5 rounded-sm flex items-center justify-between">
          <span className="text-[13.5px] font-black uppercase tracking-wide">
            {isTa ? 'திருமணப் பொருத்த முழு ஆய்வு அறிக்கை (14 பிரிவுகள்)' : 'COMPLETE VEDIC MARRIAGE MATCHMAKING REPORT (ALL 14 SECTIONS)'}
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
              <tr><td className="py-1 px-2 font-bold text-[#7A1A22]">{isTa ? 'கணம் / யோனி / நாடி' : 'Gana / Yoni / Nadi'}</td><td className="py-1 px-2">{translateEntity('ganas', girlTp.gana, lang) || '-'} / {translateEntity('animals', girlTp.animal || girlTp.yoni, lang) || '-'} ({girlTp.yoniSex === 'Male' ? (isTa ? 'ஆண்' : 'Male') : girlTp.yoniSex === 'Female' ? (isTa ? 'பெண்' : 'Female') : (girlTp.yoniSex || '-')}) / {translateEntity('nadis', girlTp.nadi, lang) || '-'}</td></tr>
              <tr><td className="py-1 px-2 font-bold text-[#7A1A22]">{isTa ? 'பட்சி / விருட்சம் / ரஜ்ஜு' : 'Bird / Tree / Rajju'}</td><td className="py-1 px-2">{translateEntity('birds', girlTp.bird, lang) || '-'} / {translateEntity('trees', girlTp.tree || girlTp.vriksha, lang) || '-'}{girlTp.milkyTree ? (isTa ? ' (பால் மரம்)' : ' (Milky)') : ''} / {translateEntity('rajjuLimbs', girlTp.rajju, lang) || '-'} ({translateEntity('rajjuDirections', girlTp.rajjuDirection, lang) || '-'})</td></tr>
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
              <tr><td className="py-1 px-2 font-bold text-[#7A1A22]">{isTa ? 'கணம் / யோனி / நாடி' : 'Gana / Yoni / Nadi'}</td><td className="py-1 px-2">{translateEntity('ganas', boyTp.gana, lang) || '-'} / {translateEntity('animals', boyTp.animal || boyTp.yoni, lang) || '-'} ({boyTp.yoniSex === 'Male' ? (isTa ? 'ஆண்' : 'Male') : boyTp.yoniSex === 'Female' ? (isTa ? 'பெண்' : 'Female') : (boyTp.yoniSex || '-')}) / {translateEntity('nadis', boyTp.nadi, lang) || '-'}</td></tr>
              <tr><td className="py-1 px-2 font-bold text-[#7A1A22]">{isTa ? 'பட்சி / விருட்சம் / ரஜ்ஜு' : 'Bird / Tree / Rajju'}</td><td className="py-1 px-2">{translateEntity('birds', boyTp.bird, lang) || '-'} / {translateEntity('trees', boyTp.tree || boyTp.vriksha, lang) || '-'}{boyTp.milkyTree ? (isTa ? ' (பால் மரம்)' : ' (Milky)') : ''} / {translateEntity('rajjuLimbs', boyTp.rajju, lang) || '-'} ({translateEntity('rajjuDirections', boyTp.rajjuDirection, lang) || '-'})</td></tr>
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
            <div><strong>{isTa ? 'ரஜ்ஜு ஆய்வு:' : 'Rajju:'}</strong> {tp.rajjuAnalysis?.hasDosha ? `${isTa ? 'தோஷம்' : 'Dosha'} (${isTa ? ({ siro: 'சிரசு', head: 'சிரசு', kanta: 'கண்டம்', neck: 'கண்டம்', udhara: 'உதரம்', stomach: 'உதரம்', kati: 'கடி', thigh: 'கடி', pada: 'பாதம்', foot: 'பாதம்' }[String(tp.rajjuAnalysis.limbAfflicted || '').toLowerCase()] || tp.rajjuAnalysis.limbAfflicted) : tp.rajjuAnalysis.limbAfflicted})` : (isTa ? 'சுபம் (இல்லை)' : 'Clear (No Dosha)')}</div>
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
              {kootas.map((k, i) => {
                const rawName = String(k.name || k.koota || '').trim();
                const normKey = rawName.toLowerCase().replace(/[^a-z]/g, '');
                const ASHTAKOOTA_TA = {
                  varna: { nameTa: 'வர்ணம்', descTa: 'தொழில் மற்றும் ஆன்மீக மனப்பான்மை பொருத்தம்' },
                  vashya: { nameTa: 'வசியம்', descTa: 'இருவரிடையேயான பரஸ்பர ஈர்ப்பு மற்றும் பிணைப்பு' },
                  tara: { nameTa: 'தாரா (தினப் பொருத்தம்)', descTa: 'ஆரோக்கியம், ஆயுள் மற்றும் அதிர்ஷ்ட ஒற்றுமை' },
                  yoni: { nameTa: 'யோனி', descTa: 'உடல் நலம் மற்றும் தாம்பத்ய இணக்கம்' },
                  grahamaitri: { nameTa: 'கிரக மைத்ரி', descTa: 'நட்பு, மனப்பொருத்தம் மற்றும் அறிவுசார் புரிதல்' },
                  maitri: { nameTa: 'கிரக மைத்ரி', descTa: 'நட்பு, மனப்பொருத்தம் மற்றும் அறிவுசார் புரிதல்' },
                  gana: { nameTa: 'கணம்', descTa: 'குணாதிசயம் மற்றும் நடத்தை ஒற்றுமை' },
                  bhakoot: { nameTa: 'பகூடம் (ராசிப் பொருத்தம்)', descTa: 'குடும்ப நலம், செல்வம் மற்றும் உணர்ச்சிப் பிணைப்பு' },
                  bhakoota: { nameTa: 'பகூடம் (ராசிப் பொருத்தம்)', descTa: 'குடும்ப நலம், செல்வம் மற்றும் உணர்ச்சிப் பிணைப்பு' },
                  nadi: { nameTa: 'நாடி', descTa: 'மரபணு, உடல் நலம் மற்றும் சந்ததி விருத்தி' },
                };
                const taInfo = ASHTAKOOTA_TA[normKey];
                const kName = isTa ? (k.nameTa || k.nameTamil || taInfo?.nameTa || rawName) : rawName;
                const kDesc = isTa ? (k.descTa || k.descTamil || taInfo?.descTa || k.desc || '---') : (k.desc || '---');
                return (
                  <tr key={i} className={i % 2 === 0 ? 'bg-white' : 'bg-stone-50/70'}>
                    <td className="py-1 px-2 font-bold text-[#7A1A22] w-36">{kName}</td>
                    <td className="py-1 px-2 text-center font-mono font-black w-20">{k.obtained} / {k.total ?? k.max}</td>
                    <td className="py-1 px-2 text-stone-700">{kDesc}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* 3. Guja (Chevvai) Dosha & Dasha Sandhi Complete Section */}
      <div className="border border-stone-400 rounded-sm overflow-hidden bg-[#FDFBF7] break-inside-avoid">
        {sectionHeader(3, 'Chevvai (Guja) Dosha & Dasha Analysis', 'செவ்வாய் தோஷம் & தசா ஆய்வு', isTa ? guja?.doshaSamyam?.verdictTamil : guja?.doshaSamyam?.verdict)}
        <div className="p-2.5 space-y-2 text-[11px]">
          <div className="grid grid-cols-2 gap-3">
            {[
              { label: isTa ? 'மணமகள்' : 'Bride (Female)', data: guja?.girl, cls: 'text-rose-900', chartTitle: isTa ? 'மணமகள் செவ்வாய் சக்கரம்' : 'Bride Kuja Chart' },
              { label: isTa ? 'மணமகன்' : 'Groom (Male)', data: guja?.boy, cls: 'text-indigo-900', chartTitle: isTa ? 'மணமகன் செவ்வாய் சக்கரம்' : 'Groom Kuja Chart' }
            ].map((side, idx) => (
              <div key={idx} className="space-y-1 border border-stone-200 rounded p-2 bg-white">
                <div className={`font-black ${side.cls}`}>{side.label}: {isTa ? side.data?.verdictTamil : side.data?.verdict}</div>
                <div><strong>{isTa ? 'தோஷ நிலை:' : 'Dosha Level:'}</strong> {isTa ? side.data?.doshaLevelTamil : side.data?.doshaLevel} ({side.data?.hasDosha ? (isTa ? 'தோஷம் உண்டு' : 'Dosha Present') : (isTa ? 'தோஷம் இல்லை' : 'No Dosha')})</div>
                <div><strong>{isTa ? 'லக்னம் / ராசி / செவ்வாய்:' : 'Lagna / Moon / Mars:'}</strong> {isTa ? `${side.data?.lagnaRasiTamil} / ${side.data?.moonRasiTamil} / ${side.data?.marsRasiTamil}` : `${side.data?.lagnaRasi} / ${side.data?.moonRasi} / ${side.data?.marsRasi}`}</div>
                <div><strong>{isTa ? 'சுக்கிரன் / குரு:' : 'Venus / Jupiter:'}</strong> {isTa ? `${side.data?.venusRasiTamil} / ${side.data?.jupiterRasiTamil}` : `${side.data?.venusRasi} / ${side.data?.jupiterRasi}`}</div>
                <div><strong>{isTa ? 'செவ்வாய் வீடுகள் (லக்/சந்/சுக்):' : 'Mars House (Lagna / Moon / Venus):'}</strong> {side.data?.houses?.lagna ?? '-'}H / {side.data?.houses?.moon ?? '-'}H / {side.data?.houses?.venus ?? '-'}H</div>
                <div><strong>{isTa ? 'நட்சத்திரம் / பாதம்:' : 'Birth Star:'}</strong> {(() => {
                  const s = isTa ? (side.data?.starTamil || side.data?.nakshatraTamil || side.data?.star || side.data?.nakshatra) : (side.data?.star || side.data?.nakshatra);
                  return s ? `${s}${side.data?.pada ? ` (${side.data.pada})` : ''}` : '-';
                })()}</div>
                <div><strong>{isTa ? 'ஜனன தசை இருப்பு:' : 'Birth Dasha Balance:'}</strong> {isTa ? side.data?.dashaBalanceTamil : side.data?.dashaBalance}</div>
                {side.data?.currentDasha && (
                  <div><strong>{isTa ? 'நடப்பு தசை:' : 'Current Dasha:'}</strong> {isTa ? side.data.currentDasha.lordTamil : side.data.currentDasha.lord} ({side.data.currentDasha.startDate} → {side.data.currentDasha.endDate})</div>
                )}
                {side.data?.gujaDasha && (
                  <div><strong>{isTa ? 'செவ்வாய் தசை:' : 'Kuja Dasha:'}</strong> {side.data.gujaDasha.startDate} → {side.data.gujaDasha.endDate} ({isTa ? side.data.gujaDasha.statusTamil : side.data.gujaDasha.status})</div>
                )}
                {side.data?.cancellations?.length > 0 && (
                  <div className="text-emerald-800"><strong>{isTa ? 'நிவர்த்தி காரணங்கள்:' : 'Dosha Exceptions:'}</strong> {side.data.cancellations.map(txt).filter(Boolean).join('; ')}</div>
                )}
                {side.data?.chartCells?.length > 0 && (
                  <PrintMiniRasiChart
                    chartCells={side.data.chartCells}
                    title={isTa ? 'ராசிக் கட்டம்' : 'Rasi Kundli'}
                    subtitle={`${isTa ? (side.data?.starTamil || side.data?.star || '') : (side.data?.star || '')}${side.data?.pada ? ` (${side.data.pada})` : ''} • ${isTa ? (side.data?.moonRasiTamil || side.data?.moonRasi || '') : (side.data?.moonRasi || '')}`}
                    isTa={isTa}
                  />
                )}
              </div>
            ))}
          </div>
          {(guja?.gujaDashaSamaCheck?.message || guja?.gujaDashaSamaCheck?.messageTamil || guja?.dasaSandhi?.summary || guja?.dasaSandhi?.summaryTamil) && (
            <div className="grid grid-cols-2 gap-2 border-t border-stone-200 pt-1 text-[10.8px]">
              {(guja?.gujaDashaSamaCheck?.message || guja?.gujaDashaSamaCheck?.messageTamil) && (
                <div><strong>{isTa ? 'செவ்வாய் தசா ஒப்பீடு:' : 'Kuja Dasha Sama Check:'}</strong> {isTa ? (guja.gujaDashaSamaCheck.messageTamil || guja.gujaDashaSamaCheck.message) : guja.gujaDashaSamaCheck.message}</div>
              )}
              {(guja?.dasaSandhi?.summary || guja?.dasaSandhi?.summaryTamil) && (
                <div><strong>{isTa ? 'தசா சந்தி குறிப்பு:' : 'Dasa Sandhi Note:'}</strong> {isTa ? (guja.dasaSandhi.summaryTamil || guja.dasaSandhi.summary) : guja.dasaSandhi.summary}</div>
              )}
            </div>
          )}
          {(guja?.doshaSamyam?.summary || guja?.doshaSamyam?.summaryTamil) && (
            <div className="border-t border-stone-200 pt-1 text-stone-800"><strong>{isTa ? 'தோஷ சாம்யம்:' : 'Dosha Samyam Summary:'}</strong> {isTa ? (guja.doshaSamyam.summaryTamil || guja.doshaSamyam.summary) : guja.doshaSamyam.summary}</div>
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
        <div className="p-2.5 space-y-2 text-[11px]">
          <div className="grid grid-cols-2 gap-3">
            {[
              { label: isTa ? 'மணமகள்' : 'Bride (Female)', data: rk?.girl, cls: 'text-rose-900', chartTitle: isTa ? 'மணமகள் ராகு-கேது சக்கரம்' : 'Bride Rahu-Ketu Chart' },
              { label: isTa ? 'மணமகன்' : 'Groom (Male)', data: rk?.boy, cls: 'text-indigo-900', chartTitle: isTa ? 'மணமகன் ராகு-கேது சக்கரம்' : 'Groom Rahu-Ketu Chart' }
            ].map((side, idx) => (
              <div key={idx} className="space-y-1 border border-stone-200 rounded p-2 bg-white">
                <div className={`font-black ${side.cls}`}>{side.label}: {isTa ? side.data?.verdictTamil : side.data?.verdict}</div>
                <div><strong>{isTa ? 'தோஷ நிலை:' : 'Dosha Level:'}</strong> {isTa ? (side.data?.doshaLevelTamil || side.data?.verdictTamil) : (side.data?.doshaLevel || side.data?.verdict)}</div>
                <div><strong>{isTa ? 'சர்ப்ப அச்சு:' : 'Active Nodal Axis:'}</strong> {isTa ? side.data?.axisNameTamil : side.data?.axisName}</div>
                <div><strong>{isTa ? 'ராகு / கேது (லக்னத்திலிருந்து):' : 'Rahu / Ketu from Lagna:'}</strong> {side.data?.houses?.lagnaRahu ?? '-'}H / {side.data?.houses?.lagnaKetu ?? '-'}H</div>
                <div><strong>{isTa ? 'ராகு / கேது (சந்திரனிலிருந்து):' : 'Rahu / Ketu from Moon:'}</strong> {side.data?.houses?.moonRahu ?? '-'}H / {side.data?.houses?.moonKetu ?? '-'}H</div>
                <div><strong>{isTa ? 'ராகு / கேது (சுக்கிரனிலிருந்து):' : 'Rahu / Ketu from Venus:'}</strong> {side.data?.houses?.venusRahu ?? '-'}H / {side.data?.houses?.venusKetu ?? '-'}H</div>
                <div><strong>{isTa ? 'ராகு / கேது ராசிகள்:' : 'Rahu & Ketu Signs:'}</strong> {isTa ? `${side.data?.rahuRasiTamil} / ${side.data?.ketuRasiTamil}` : `${side.data?.rahuRasi} / ${side.data?.ketuRasi}`}</div>
                {side.data?.kalaSarpaYoga && (
                  <div className="text-rose-800 font-bold"><strong>{isTa ? 'கால சர்ப்ப யோகம்:' : 'Kala Sarpa Yoga:'}</strong> {isTa ? (side.data.kalaSarpaYoga.nameTa || 'உண்டு') : (side.data.kalaSarpaYoga.nameEn || 'Present')}</div>
                )}
                {side.data?.rahuDasha && (
                  <div><strong>{isTa ? 'ராகு தசை:' : 'Rahu Dasha:'}</strong> {side.data.rahuDasha.startDate} → {side.data.rahuDasha.endDate} (Age {side.data.rahuDasha.startAge}–{side.data.rahuDasha.endAge})</div>
                )}
                {side.data?.ketuDasha && (
                  <div><strong>{isTa ? 'கேது தசை:' : 'Ketu Dasha:'}</strong> {side.data.ketuDasha.startDate} → {side.data.ketuDasha.endDate} (Age {side.data.ketuDasha.startAge}–{side.data.ketuDasha.endAge})</div>
                )}
                {side.data?.cancellations?.length > 0 && (
                  <div className="text-emerald-800"><strong>{isTa ? 'நிவர்த்தி காரணங்கள்:' : 'Dosha Exceptions:'}</strong> {side.data.cancellations.map(txt).filter(Boolean).join('; ')}</div>
                )}
                {side.data?.chartCells?.length > 0 && (
                  <PrintMiniRasiChart
                    chartCells={side.data.chartCells}
                    title={isTa ? 'ராசிக் கட்டம்' : 'Rasi Kundli'}
                    subtitle={`${isTa ? (side.data?.starTamil || side.data?.star || '') : (side.data?.star || '')}${side.data?.pada ? ` (${side.data.pada})` : ''} • ${isTa ? (side.data?.moonRasiTamil || side.data?.moonRasi || '') : (side.data?.moonRasi || '')}`}
                    isTa={isTa}
                  />
                )}
              </div>
            ))}
          </div>
          {(rk?.doshaSamyam?.summary || rk?.doshaSamyam?.summaryTamil) && (
            <div className="border-t border-stone-200 pt-1 text-stone-800"><strong>{isTa ? 'சர்ப்ப தோஷ முடிவு:' : 'Sarpa Dosha Summary:'}</strong> {isTa ? (rk.doshaSamyam.summaryTamil || rk.doshaSamyam.summary) : rk.doshaSamyam.summary}</div>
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
        <div className="p-2.5 text-[11px] space-y-2">
          <div className="grid grid-cols-2 gap-3">
            {[
              { label: isTa ? 'மணமகள்' : 'Bride (Female)', data: puthra?.girl, cls: 'text-rose-900', chartTitle: isTa ? 'மணமகள் புத்திர ஸ்தான சக்கரம்' : 'Bride 5th House Chart' },
              { label: isTa ? 'மணமகன்' : 'Groom (Male)', data: puthra?.boy, cls: 'text-indigo-900', chartTitle: isTa ? 'மணமகன் புத்திர ஸ்தான சக்கரம்' : 'Groom 5th House Chart' }
            ].map((side, idx) => (
              <div key={idx} className="space-y-1 border border-stone-200 rounded p-2 bg-white">
                <div className={`font-black ${side.cls}`}>{side.label}: {isTa ? side.data?.statusTa : side.data?.status} ({side.data?.score ?? '-'}/100)</div>
                <div><strong>{isTa ? 'லக்னம் / 5-ம் ராசி:' : 'Lagna / 5th Sign:'}</strong> {isTa ? `${side.data?.lagnaRasiTa} / ${side.data?.fifthRasiTa}` : `${side.data?.lagnaRasi} / ${side.data?.fifthRasi}`}</div>
                <div><strong>{isTa ? '5-ம் அதிபதி:' : '5th Lord & Placement:'}</strong> {isTa ? `${side.data?.fifthLordTa} (${side.data?.fifthLordHouse}-ம் வீடு, ${side.data?.fifthLordDignityTa})` : `${side.data?.fifthLord} (H${side.data?.fifthLordHouse}, ${side.data?.fifthLordDignity})`}</div>
                <div><strong>{isTa ? '5-ல் உள்ள கிரகங்கள்:' : 'Planets in 5th House:'}</strong> {(side.data?.planetsIn5th || []).length > 0 ? side.data.planetsIn5th.map(p => isTa ? p.ta : p.en).join(', ') : (isTa ? 'இல்லை' : 'None')}</div>
                <div><strong>{isTa ? 'குரு (புத்திரகாரகன்):' : 'Putrakaraka Jupiter:'}</strong> {isTa ? `${side.data?.jupiterRasiTa} (${side.data?.jupiterHouse}-ம் வீடு, ${side.data?.jupiterDignityTa})` : `${side.data?.jupiterRasi} (H${side.data?.jupiterHouse}, ${side.data?.jupiterDignity})`} • {isTa ? '5-ம் பார்வை:' : 'Aspects 5th:'} {side.data?.jupiterAspects5th ? (isTa ? 'ஆம்' : 'Yes') : (isTa ? 'இல்லை' : 'No')}</div>
                <div><strong>D7 (Saptamsa):</strong> {isTa ? `லக் ${side.data?.d7LagnaTa}, குரு ${side.data?.d7JupiterTa}, 5-ம் அதிபதி ${side.data?.d7FifthLordTa}` : `Lagna ${side.data?.d7Lagna}, Jup ${side.data?.d7Jupiter}, 5th Lord ${side.data?.d7FifthLord}`}</div>
                <div><strong>{isTa ? side.data?.sphutaNameTa : side.data?.sphutaNameEn}:</strong> {isTa ? side.data?.sphutaRasiTa : side.data?.sphutaRasi} ({side.data?.sphutaFavorable ? (isTa ? 'சுபம்' : 'Favorable') : (isTa ? 'சமம்' : 'Sensitive')})</div>
                {side.data?.chartBoxes?.length > 0 && (
                  <PrintMiniRasiChart
                    chartCells={side.data.chartBoxes}
                    title={side.chartTitle}
                    subtitle={isTa ? `5-ம் வீடு: ${side.data?.fifthRasiTa}` : `5th House: ${side.data?.fifthRasi}`}
                    highlightRasiIdx={side.data?.fifthRasiIdx}
                    isTa={isTa}
                  />
                )}
              </div>
            ))}
          </div>
          <div className="border-t border-stone-200 pt-1 text-stone-900 font-medium">{isTa ? (puthra?.verdictTa || puthra?.verdictEn) : (puthra?.verdictEn || '---')}</div>
        </div>
      </div>

      {/* 6. Paksha Match (Valarpirai / Theipirai) — Separated Bride & Groom */}
      <div className="border border-stone-400 rounded-sm overflow-hidden bg-[#FDFBF7] break-inside-avoid">
        {sectionHeader(6, 'Paksha Match (Valarpirai / Theipirai Lunar Phase)', 'பக்ஷ பொருத்தம் (வளர்பிறை / தேய்பிறை ஆய்வு)', isTa ? paksha?.statusTa : paksha?.status)}
        <div className="p-2.5 space-y-2 text-[11px]">
          <div className="grid grid-cols-2 gap-3">
            {[
              { label: isTa ? 'மணமகள்' : 'Bride (Female)', data: paksha?.girl, borderCls: 'border-rose-200 bg-rose-50/30', titleCls: 'text-rose-900' },
              { label: isTa ? 'மணமகன்' : 'Groom (Male)', data: paksha?.boy, borderCls: 'border-indigo-200 bg-indigo-50/30', titleCls: 'text-indigo-900' }
            ].map((side, idx) => (
              <div key={idx} className={`border rounded p-2 space-y-0.5 ${side.borderCls}`}>
                <div className={`font-black border-b border-black/10 pb-0.5 mb-1 ${side.titleCls}`}>{side.label}</div>
                <div><strong>{isTa ? 'பக்ஷம் (பிறை):' : 'Paksha (Phase):'}</strong> {isTa ? side.data?.pakshaTa : side.data?.pakshaEn}</div>
                <div><strong>{isTa ? 'திதி & ஒளி:' : 'Tithi & Illumination:'}</strong> {isTa ? side.data?.tithiNameTa : side.data?.tithiNameEn} (#{side.data?.tithiNum ?? '-'} · {side.data?.illuminationPct ?? 0}%)</div>
                <div><strong>{isTa ? 'சந்திர ராசி:' : 'Moon Rasi:'}</strong> {isTa ? side.data?.moonRasiTa : side.data?.moonRasi}</div>
                <div><strong>{isTa ? 'குரு பார்வை:' : 'Jupiter Aspect on Moon:'}</strong> {side.data?.jupiterAspectsMoon ? (isTa ? 'உண்டு (சுபம்)' : 'Yes (Auspicious)') : (isTa ? 'இல்லை' : 'No')}</div>
                <div><strong>{isTa ? 'சந்திர பலம்:' : 'Lunar Strength:'}</strong> {isTa ? side.data?.strengthTa : side.data?.strengthEn}</div>
              </div>
            ))}
          </div>
          <div className="border-t border-stone-200 pt-1 text-stone-800 leading-snug">
            <strong>{isTa ? 'பக்ஷ பொருத்த விளக்கம்:' : 'Paksha Compatibility Explanation:'}</strong> {isTa ? (paksha?.verdictTa || paksha?.verdictEn) : (paksha?.verdictEn || '---')}
          </div>
        </div>
      </div>

      {/* 7. Mars-Venus Harmony (Full-width with Charts & Detailed Explanation) */}
      <div className="border border-stone-400 rounded-sm overflow-hidden bg-[#FDFBF7] break-inside-avoid">
        {sectionHeader(7, 'Mars–Venus (Kuja–Sukra) Harmony', 'செவ்வாய்–சுக்கிரன் இணக்கம்', `${marsVenus?.combinedScore ?? '-'}/100`)}
        <div className="p-2.5 space-y-2 text-[11px]">
          <div className="grid grid-cols-2 gap-3">
            {[
              { label: isTa ? 'மணமகள்' : 'Bride (Female)', data: marsVenus?.girl, cls: 'text-rose-900', chartTitle: isTa ? 'மணமகள் செவ்வாய்–சுக்கிரன் சக்கரம்' : 'Bride Mars–Venus Chart' },
              { label: isTa ? 'மணமகன்' : 'Groom (Male)', data: marsVenus?.boy, cls: 'text-indigo-900', chartTitle: isTa ? 'மணமகன் செவ்வாய்–சுக்கிரன் சக்கரம்' : 'Groom Mars–Venus Chart' }
            ].map((side, idx) => (
              <div key={idx} className="space-y-1 border border-stone-200 rounded p-2 bg-white">
                <div className={`font-black ${side.cls}`}>{side.label}: {isTa ? side.data?.statusTa : side.data?.status} ({side.data?.score ?? '-'}/100)</div>
                <div><strong>{isTa ? 'செவ்வாய் நிலை:' : 'Mars Placement:'}</strong> {isTa ? `${side.data?.marsRasiTa} (${side.data?.marsHouse}-ம் வீடு, ${side.data?.marsDignityTa})` : `${side.data?.marsRasi} (H${side.data?.marsHouse}, ${side.data?.marsDignity})`}</div>
                <div><strong>{isTa ? 'சுக்கிரன் நிலை:' : 'Venus Placement:'}</strong> {isTa ? `${side.data?.venusRasiTa} (${side.data?.venusHouse}-ம் வீடு, ${side.data?.venusDignityTa})` : `${side.data?.venusRasi} (H${side.data?.venusHouse}, ${side.data?.venusDignity})`}</div>
                <div><strong>{isTa ? 'செவ்வாய்–சுக்கிரன் இணக்கம்:' : 'Mars–Venus Alignment:'}</strong> {isTa ? side.data?.relationTa : side.data?.relationEn}</div>
                {side.data?.chartBoxes?.length > 0 && (
                  <PrintMiniRasiChart
                    chartCells={side.data.chartBoxes}
                    title={side.chartTitle}
                    subtitle={isTa ? `லக்னம்: ${side.data?.lagnaRasiTa}` : `Asc: ${side.data?.lagnaRasi}`}
                    highlightRasiIdx={side.data?.lagnaRasiIdx}
                    isTa={isTa}
                  />
                )}
              </div>
            ))}
          </div>
          <div className="border-t border-stone-200 pt-1 text-stone-800 leading-snug">
            <strong>{isTa ? 'விரிவான விளக்கம்:' : 'Detailed Explanation:'}</strong> {isTa ? (marsVenus?.verdictTa || marsVenus?.verdictEn) : (marsVenus?.verdictEn || '---')}
          </div>
        </div>
      </div>

      {/* 8. Shashtashtagam (6/8 Check) — Detailed Analysis */}
      <div className="border border-stone-400 rounded-sm overflow-hidden bg-[#FDFBF7] break-inside-avoid">
        {sectionHeader(8, 'Shashtashtagam (6/8 Relationship Check)', 'ஷஷ்டாஷ்டகம் 6/8 ஆய்வு', `${shasht?.score ?? '-'}/100`)}
        <div className="p-2.5 space-y-1.5 text-[11px]">
          <div className="grid grid-cols-3 gap-2">
            <div className="border border-stone-200 rounded p-2 bg-white space-y-0.5">
              <div className="font-black text-[#7A1A22]">{isTa ? '1. சந்திர ராசி அச்சு' : '1. Moon Rasi Axis'}</div>
              <div>{isTa ? `${shasht?.rasiAxis?.girlRasiTa} ↔ ${shasht?.rasiAxis?.boyRasiTa}` : `${shasht?.rasiAxis?.girlRasi} ↔ ${shasht?.rasiAxis?.boyRasi}`}</div>
              <div><strong>{isTa ? 'எண்ணிக்கை:' : 'Count:'}</strong> {shasht?.rasiAxis?.brideToGroom ?? '-'} / {shasht?.rasiAxis?.groomToBride ?? '-'}</div>
              <div><strong>{isTa ? 'நிலை:' : 'Status:'}</strong> {isTa ? shasht?.rasiAxis?.statusTa : shasht?.rasiAxis?.statusEn}</div>
            </div>
            <div className="border border-stone-200 rounded p-2 bg-white space-y-0.5">
              <div className="font-black text-[#7A1A22]">{isTa ? '2. லக்ன அச்சு' : '2. Lagna Axis'}</div>
              <div>{isTa ? `${shasht?.lagnaAxis?.girlLagnaTa || '-'} ↔ ${shasht?.lagnaAxis?.boyLagnaTa || '-'}` : `${shasht?.lagnaAxis?.girlLagna || '-'} ↔ ${shasht?.lagnaAxis?.boyLagna || '-'}`}</div>
              <div><strong>{isTa ? 'அதிபதி தொடர்பு:' : 'Lord Rel:'}</strong> {txt(shasht?.lagnaAxis?.lordRel) || '-'}</div>
              <div><strong>{isTa ? 'நிலை:' : 'Status:'}</strong> {isTa ? shasht?.lagnaAxis?.statusTa : shasht?.lagnaAxis?.statusEn}</div>
            </div>
            <div className="border border-stone-200 rounded p-2 bg-white space-y-0.5">
              <div className="font-black text-[#7A1A22]">{isTa ? '3. நவாம்ச (D9) அச்சு' : '3. Navamsa (D9) Axis'}</div>
              <div><strong>{isTa ? 'அதிபதி தொடர்பு:' : 'D9 Lord Rel:'}</strong> {txt(shasht?.navamsaAxis?.lordRel) || '-'}</div>
              <div><strong>{isTa ? 'நிலை:' : 'Status:'}</strong> {isTa ? shasht?.navamsaAxis?.statusTa : shasht?.navamsaAxis?.statusEn}</div>
            </div>
          </div>
          {(shasht?.cancellations || []).filter(c => c.active).length > 0 && (
            <div className="text-emerald-800 bg-emerald-50 border border-emerald-200 rounded px-2 py-1">
              <strong>{isTa ? 'தோஷ நிவர்த்தி (Exceptions):' : 'Active Shashtashtagam Exemptions:'}</strong> {(shasht.cancellations || []).filter(c => c.active).map(c => isTa ? c.labelTa : c.labelEn).join(' • ')}
            </div>
          )}
          <div className="border-t border-stone-200 pt-1 text-stone-800 leading-snug">
            <strong>{isTa ? 'விளக்கம்:' : 'Detailed Explanation:'}</strong> {isTa ? (shasht?.verdictTa || shasht?.verdictEn) : (shasht?.verdictEn || '---')}
          </div>
        </div>
      </div>

      {/* 9. Chandran (Moon) Compatibility Analysis (with Charts & Explanation) */}
      <div className="border border-stone-400 rounded-sm overflow-hidden bg-[#FDFBF7] break-inside-avoid">
        {sectionHeader(9, 'Chandran (Moon) Compatibility Analysis', 'சந்திரன் மனப்பொருத்த ஆய்வு', `${chandran?.combinedScore ?? '-'}/100`)}
        <div className="p-2.5 space-y-2 text-[11px]">
          <div className="grid grid-cols-2 gap-3">
            {[
              { label: isTa ? 'மணமகள்' : 'Bride (Female)', data: chandran?.girl, cls: 'text-rose-900', chartTitle: isTa ? 'மணமகள் சந்திர சக்கரம்' : 'Bride Chandran Chart' },
              { label: isTa ? 'மணமகன்' : 'Groom (Male)', data: chandran?.boy, cls: 'text-indigo-900', chartTitle: isTa ? 'மணமகன் சந்திர சக்கரம்' : 'Groom Chandran Chart' }
            ].map((side, idx) => (
              <div key={idx} className="space-y-1 border border-stone-200 rounded p-2 bg-white">
                <div className={`font-black ${side.cls}`}>{side.label}: {isTa ? side.data?.statusTa : side.data?.status} ({side.data?.score ?? '-'}/100)</div>
                <div><strong>{isTa ? 'சந்திர ராசி & வீடு:' : 'Moon Rasi & House:'}</strong> {isTa ? side.data?.moonRasiTa : side.data?.moonRasi} ({side.data?.moonHouseFromLagna ?? '-'}H, {isTa ? side.data?.dignityTa : side.data?.dignityEn})</div>
                <div><strong>{isTa ? 'நவாம்ச (D9) சந்திரன்:' : 'D9 Moon Rasi:'}</strong> {isTa ? side.data?.d9MoonRasiTa : side.data?.d9MoonRasi} • <strong>{isTa ? 'ஒளி:' : 'Light:'}</strong> {side.data?.illuminationPct ?? '-'}%</div>
                {(side.data?.yogas || []).length > 0 && (
                  <div><strong>{isTa ? 'சந்திர யோகங்கள்:' : 'Lunar Yogas:'}</strong> {(side.data.yogas || []).map(y => isTa ? y.ta : y.en).join(' • ')}</div>
                )}
                {side.data?.chartBoxes?.length > 0 && (
                  <PrintMiniRasiChart
                    chartCells={side.data.chartBoxes}
                    title={side.chartTitle}
                    subtitle={isTa ? `சந்திரன்: ${side.data?.moonRasiTa}` : `Moon: ${side.data?.moonRasi}`}
                    highlightRasiIdx={side.data?.moonRasiIdx}
                    isTa={isTa}
                  />
                )}
              </div>
            ))}
          </div>
          <div className="border-t border-stone-200 pt-1 text-stone-800 space-y-0.5">
            <div><strong>{isTa ? 'சந்திர தூரம் & D9 தொடர்பு:' : 'Moon-to-Moon & D9 Relation:'}</strong> {chandran?.moonToMoon ?? '-'} ({chandran?.moonToMoonGood ? (isTa ? 'சுபம்' : 'Favorable') : (isTa ? 'சமம்' : 'Moderate')}) • <strong>D9:</strong> {txt(chandran?.d9MoonRel) || '-'}</div>
            <div><strong>{isTa ? 'மனப்பொருத்த விளக்கம்:' : 'Compatibility Explanation:'}</strong> {isTa ? (chandran?.verdictTa || chandran?.verdictEn) : (chandran?.verdictEn || '---')}</div>
          </div>
        </div>
      </div>

      {/* 10. Guru (Jupiter) Blessing Analysis (with Charts & Explanation) */}
      <div className="border border-stone-400 rounded-sm overflow-hidden bg-[#FDFBF7] break-inside-avoid">
        {sectionHeader(10, 'Guru (Jupiter) Blessing Analysis', 'குரு பலம் & ஆசி ஆய்வு', `${guru?.combinedScore ?? '-'}/100`)}
        <div className="p-2.5 space-y-2 text-[11px]">
          <div className="grid grid-cols-2 gap-3">
            {[
              { label: isTa ? 'மணமகள்' : 'Bride (Female)', data: guru?.girl, cls: 'text-rose-900', chartTitle: isTa ? 'மணமகள் குரு சக்கரம்' : 'Bride Guru Chart' },
              { label: isTa ? 'மணமகன்' : 'Groom (Male)', data: guru?.boy, cls: 'text-indigo-900', chartTitle: isTa ? 'மணமகன் குரு சக்கரம்' : 'Groom Guru Chart' }
            ].map((side, idx) => (
              <div key={idx} className="space-y-1 border border-stone-200 rounded p-2 bg-white">
                <div className={`font-black ${side.cls}`}>{side.label}: {isTa ? side.data?.statusTa : side.data?.status} ({side.data?.score ?? '-'}/100)</div>
                <div><strong>{isTa ? 'குரு ராசி & வீடு:' : 'Guru Rasi & House:'}</strong> {isTa ? side.data?.jupRasiTa : side.data?.jupRasi} ({side.data?.jupHouseFromLagna ?? '-'}H Asc / {side.data?.jupHouseFromMoon ?? '-'}H Moon)</div>
                <div><strong>{isTa ? 'பலம் & நவாம்சம் (D9):' : 'Dignity & D9 Guru:'}</strong> {isTa ? side.data?.dignityTa : side.data?.dignityEn} • D9: {isTa ? side.data?.d9JupRasiTa : side.data?.d9JupRasi}</div>
                {side.data?.chartBoxes?.length > 0 && (
                  <PrintMiniRasiChart
                    chartCells={side.data.chartBoxes}
                    title={side.chartTitle}
                    subtitle={isTa ? `குரு: ${side.data?.jupRasiTa}` : `Guru: ${side.data?.jupRasi}`}
                    highlightRasiIdx={side.data?.jupRasiIdx}
                    isTa={isTa}
                  />
                )}
              </div>
            ))}
          </div>
          <div className="border-t border-stone-200 pt-1 text-stone-800 space-y-0.5">
            <div>
              <strong>{isTa ? 'கோச்சார குரு:' : 'Transit Guru:'}</strong> {isTa ? guru?.transitJupRasiTa : guru?.transitJupRasi} • <strong>{isTa ? 'குரு பலம்:' : 'Gochara Balam:'}</strong> {guru?.gocharaBothReady ? (isTa ? 'இருவருக்கும் உண்டு' : 'Both Partners') : guru?.gocharaOneReady ? (isTa ? 'ஒருவருக்கு உண்டு' : 'One Partner') : (isTa ? 'பார்க்கவும்' : 'Needs Check')} • <strong>{isTa ? 'குரு-குரு தூரம்:' : 'Guru-to-Guru:'}</strong> {guru?.guruToGuru ?? '-'} • <strong>{isTa ? 'மணமகள் குரு ஆசி:' : 'Bride Guru Blesses Groom:'}</strong> {guru?.brideGuruBlessesGroom ? (isTa ? 'ஆம்' : 'Yes') : (isTa ? 'இல்லை' : 'No')}
            </div>
            <div><strong>{isTa ? 'குரு ஆசி விளக்கம்:' : 'Blessing Explanation:'}</strong> {isTa ? (guru?.verdictTa || guru?.verdictEn) : (guru?.verdictEn || '---')}</div>
          </div>
        </div>
      </div>

      {/* 11. Dasa Sandhi Porunthum (Detailed Content) */}
      <div className="border border-stone-400 rounded-sm overflow-hidden bg-[#FDFBF7] break-inside-avoid">
        {sectionHeader(11, 'Dasa Sandhi Porunthum (45-Year Transition Scan)', 'தசா சந்தி பொருத்தம் (45-ஆண்டு தசா மாற்ற ஆய்வு)', `${dasaSandhi?.score ?? '-'}/100`)}
        <div className="p-2.5 space-y-2 text-[11px]">
          <div className="grid grid-cols-2 gap-3">
            {[
              { label: isTa ? 'மணமகள்' : 'Bride (Female)', data: dasaSandhi?.girl, cls: 'text-rose-900' },
              { label: isTa ? 'மணமகன்' : 'Groom (Male)', data: dasaSandhi?.boy, cls: 'text-indigo-900' }
            ].map((side, idx) => (
              <div key={idx} className="border border-stone-200 rounded p-2 bg-white space-y-1">
                <div className={`font-black ${side.cls}`}>{side.label}</div>
                <div><strong>{isTa ? 'நடப்பு தசை:' : 'Current Dasha:'}</strong> {isTa ? side.data?.currentDasha?.lordTa : side.data?.currentDasha?.lord} ({side.data?.currentDasha?.startDate} → {side.data?.currentDasha?.endDate})</div>
                <div><strong>{isTa ? 'அடுத்த தசை:' : 'Next Dasha:'}</strong> {isTa ? side.data?.nextDasha?.lordTa : side.data?.nextDasha?.lord} • <strong>{isTa ? 'ஜனன இருப்பு:' : 'Birth Balance:'}</strong> {isTa ? side.data?.birthBalanceTa : side.data?.birthBalanceEn}</div>
                {(side.data?.upcomingTransitions || []).length > 0 && (
                  <div className="pt-0.5 border-t border-stone-100 space-y-0.5 text-[10.2px]">
                    <div className="font-bold text-stone-700">{isTa ? 'வரவிருக்கும் தசா மாற்றங்கள்:' : 'Upcoming Dasha Transitions:'}</div>
                    {side.data.upcomingTransitions.slice(0, 4).map((tr, ti) => (
                      <div key={ti} className="flex justify-between gap-1">
                        <span>{isTa ? `${tr.fromTa} → ${tr.toTa}` : `${tr.fromEn} → ${tr.toEn}`}</span>
                        <span className="font-mono text-stone-600">{tr.dateStr} ({isTa ? `வயது ${tr.ageAtTransition}` : `Age ${tr.ageAtTransition}`})</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
          <div><strong>{isTa ? 'சந்திப்பு நிலை:' : 'Junction Status:'}</strong> {isTa ? dasaSandhi?.statusLabelTa : dasaSandhi?.statusLabelEn}</div>
          {(dasaSandhi?.collisions || []).length > 0 && (
            <div className="bg-amber-50 border border-amber-200 rounded p-2 space-y-0.5">
              <strong>{isTa ? 'அருகிலுள்ள தசா சந்திப்புகள்:' : 'Detected Near Dasha Transitions:'}</strong>
              {dasaSandhi.collisions.map((c, ci) => (
                <div key={ci} className="text-[10.5px] text-stone-800">
                  • {c.approxYear} ({c.gapLabel}): {isTa ? `${c.girlTransition?.fromTa}→${c.girlTransition?.toTa}` : `${c.girlTransition?.fromEn}→${c.girlTransition?.toEn}`} ({c.girlTransition?.dateStr}) &amp; {isTa ? `${c.boyTransition?.fromTa}→${c.boyTransition?.toTa}` : `${c.boyTransition?.fromEn}→${c.boyTransition?.toEn}`} ({c.boyTransition?.dateStr}) — {isTa ? c.severityTa : c.severityEn}
                </div>
              ))}
            </div>
          )}
          <div className="border-t border-stone-200 pt-1 text-stone-800 leading-snug">
            <strong>{isTa ? 'தசா சந்தி விளக்கம்:' : 'Detailed Explanation:'}</strong> {isTa ? (dasaSandhi?.verdictTa || dasaSandhi?.verdictEn) : (dasaSandhi?.verdictEn || '---')}
          </div>
        </div>
      </div>

      {/* 12. Matching Nakshatras (Full 27-Star Breakdown + Explanation) */}
      <div className="border border-stone-400 rounded-sm overflow-hidden bg-[#FDFBF7] break-inside-avoid">
        {sectionHeader(12, 'Matching Nakshatras (Complete 27-Star Compatibility)', 'பொருந்தும் நட்சத்திரங்கள் (முழு 27 நட்சத்திரப் பட்டியல்)')}
        <div className="p-2.5 space-y-2 text-[11px]">
          <div className="bg-amber-50/80 border border-amber-200 rounded px-2.5 py-1.5 text-[10.5px] text-stone-800 leading-snug">
            <strong>{isTa ? 'பொருத்த அளவுகோல்:' : 'Compatibility Classification Guide:'}</strong>{' '}
            {isTa
              ? 'உத்தமம் (8–10 பொருத்தங்கள், ரஜ்ஜு & வேதை சுபம்), மத்திமம் (6–7.5 பொருத்தங்கள், நடுநிலை இணக்கம்), தவிர்க்க (ரஜ்ஜு தோஷம், வேதை அல்லது குறைந்த பொருத்தம்).'
              : 'Uttamam (8–10 Poruthams with clear Rajju & Vedha — highly auspicious), Madhyamam (6–7.5 Poruthams — moderate compatibility), Avoid (Rajju Dosha, Vedha obstruction, or low Porutham score).'}
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1 border border-rose-200 rounded p-2 bg-white">
              <div className="font-black text-rose-900 border-b border-rose-200 pb-0.5">
                {isTa ? `மணமகள் (${girlNakStr}) பொருந்தும் நட்சத்திரங்கள்` : `Compatible Stars for Bride (${girlNakStr})`}
              </div>
              <div><strong className="text-emerald-800">{isTa ? `உத்தமம் (${matchNaks?.forGirl?.counts?.uttamam ?? 0}):` : `Uttamam (${matchNaks?.forGirl?.counts?.uttamam ?? 0}):`}</strong> {formatStarItems(matchNaks?.forGirl?.uttamam) || '---'}</div>
              <div><strong className="text-amber-800">{isTa ? `மத்திமம் (${matchNaks?.forGirl?.counts?.madhyamam ?? 0}):` : `Madhyamam (${matchNaks?.forGirl?.counts?.madhyamam ?? 0}):`}</strong> {formatStarItems(matchNaks?.forGirl?.madhyamam) || '---'}</div>
              <div><strong className="text-rose-800">{isTa ? `தவிர்க்க (${matchNaks?.forGirl?.counts?.avoid ?? 0}):` : `Avoid (${matchNaks?.forGirl?.counts?.avoid ?? 0}):`}</strong> {formatStarItems(matchNaks?.forGirl?.avoid) || '---'}</div>
            </div>
            <div className="space-y-1 border border-indigo-200 rounded p-2 bg-white">
              <div className="font-black text-indigo-900 border-b border-indigo-200 pb-0.5">
                {isTa ? `மணமகன் (${boyNakStr}) பொருந்தும் நட்சத்திரங்கள்` : `Compatible Stars for Groom (${boyNakStr})`}
              </div>
              <div><strong className="text-emerald-800">{isTa ? `உத்தமம் (${matchNaks?.forBoy?.counts?.uttamam ?? 0}):` : `Uttamam (${matchNaks?.forBoy?.counts?.uttamam ?? 0}):`}</strong> {formatStarItems(matchNaks?.forBoy?.uttamam) || '---'}</div>
              <div><strong className="text-amber-800">{isTa ? `மத்திமம் (${matchNaks?.forBoy?.counts?.madhyamam ?? 0}):` : `Madhyamam (${matchNaks?.forBoy?.counts?.madhyamam ?? 0}):`}</strong> {formatStarItems(matchNaks?.forBoy?.madhyamam) || '---'}</div>
              <div><strong className="text-rose-800">{isTa ? `தவிர்க்க (${matchNaks?.forBoy?.counts?.avoid ?? 0}):` : `Avoid (${matchNaks?.forBoy?.counts?.avoid ?? 0}):`}</strong> {formatStarItems(matchNaks?.forBoy?.avoid) || '---'}</div>
            </div>
          </div>
        </div>
      </div>

      {/* 13. Paavasamyam (Malefic Balance across Lagna, Moon & Venus) */}
      <div className="border border-stone-400 rounded-sm overflow-hidden bg-[#FDFBF7] break-inside-avoid">
        {sectionHeader(
          13,
          'Paavasamyam (Malefic Balance — Lagna, Moon & Venus)',
          'பாவசாம்ய பொருத்தம் (லக்னம், சந்திரன், சுக்கிரன்)',
          isTa ? `வேறுபாடு: ${paavaDiff} புள்ளிகள்` : `Diff: ${paavaDiff} pts`
        )}
        <div className="p-2.5 space-y-2 text-[11px]">
          <div className="grid grid-cols-2 gap-3">
            {[
              { label: isTa ? `மணமகள் (${girlInfo.name || 'Bride'})` : `Bride (${girlInfo.name || 'Bride'})`, data: girlPaava, border: 'border-rose-200', titleCls: 'text-rose-900' },
              { label: isTa ? `மணமகன் (${boyInfo.name || 'Groom'})` : `Groom (${boyInfo.name || 'Groom'})`, data: boyPaava, border: 'border-indigo-200', titleCls: 'text-indigo-900' },
            ].map((side, si) => {
              const fmtHits = (hits) =>
                hits.length > 0
                  ? hits.map((h) => `${isTa ? h.ta : h.en} (${h.house}H${h.cancelled ? (isTa ? ' நிவர்த்தி' : ' Cancelled') : ''})`).join(', ')
                  : (isTa ? 'இல்லை' : 'None');
              return (
                <div key={si} className={`border ${side.border} rounded p-2 bg-white space-y-1`}>
                  <div className={`font-black ${side.titleCls} border-b ${side.border} pb-0.5 flex justify-between`}>
                    <span>{side.label}</span>
                    <span>{side.data.totalPoints} {isTa ? 'புள்ளிகள்' : 'Pts'}</span>
                  </div>
                  <div><strong>{isTa ? 'லக்னத்திலிருந்து (×1.0):' : 'From Lagna (×1.0):'}</strong> {side.data.fromLagna.score} — {fmtHits(side.data.fromLagna.hits)}</div>
                  <div><strong>{isTa ? 'சந்திரனிலிருந்து (×0.5):' : 'From Moon (×0.5):'}</strong> {side.data.fromMoon.score} — {fmtHits(side.data.fromMoon.hits)}</div>
                  <div><strong>{isTa ? 'சுக்கிரனிலிருந்து (×0.5):' : 'From Venus (×0.5):'}</strong> {side.data.fromVenus.score} — {fmtHits(side.data.fromVenus.hits)}</div>
                </div>
              );
            })}
          </div>
          <div className="border-t border-stone-200 pt-1 text-stone-800 leading-snug">
            <strong>{isTa ? 'பாவசாம்ய தீர்ப்பு:' : 'Paavasamyam Verdict:'}</strong>{' '}
            <span className="font-black text-[#7A1A22]">{isTa ? paavaVerdictTa : paavaVerdictEn}</span> — {isTa ? paavaSummaryTa : paavaSummaryEn}
          </div>
        </div>
      </div>

      {/* 14. Vainasigam (88th Pada / 22nd Star Dosham Check) */}
      <div className="border border-stone-400 rounded-sm overflow-hidden bg-[#FDFBF7] break-inside-avoid">
        {sectionHeader(
          14,
          'Vainasigam (88th Pada / 22nd Star Dosham Check)',
          'வைநாசிகப் பொருத்தம் (88-ம் பாத தோஷ ஆய்வு)',
          isTa ? vainVerdictTa : vainVerdictEn
        )}
        <div className="p-2.5 space-y-2 text-[11px]">
          <div className="grid grid-cols-2 gap-3">
            <div className="border border-rose-200 rounded p-2 bg-white space-y-0.5">
              <div className="font-black text-rose-900 border-b border-rose-200 pb-0.5 flex justify-between">
                <span>{isTa ? 'மணமகள் → மணமகன் (முதன்மை)' : 'Bride → Groom (Primary)'}</span>
                <span>{isTa ? `${brideToGroomPada}-ம் பாதம்` : `Pada #${brideToGroomPada}`}</span>
              </div>
              <div><strong>{isTa ? 'மணமகள் நட்சத்திரம்:' : 'Bride Star:'}</strong> {isTa ? vGirl.starTa : vGirl.starEn} ({isTa ? `பாதம் ${vGirl.pada}` : `Pada ${vGirl.pada}`})</div>
              <div><strong>{isTa ? 'நட்சத்திர எண்ணிக்கை:' : 'Star Count:'}</strong> {brideToGroomStar} / 27 ({isTa ? '22-வது தவிர்க்கவும்' : 'Avoid 22nd'})</div>
            </div>
            <div className="border border-indigo-200 rounded p-2 bg-white space-y-0.5">
              <div className="font-black text-indigo-900 border-b border-indigo-200 pb-0.5 flex justify-between">
                <span>{isTa ? 'மணமகன் → மணமகள் (எதிர்)' : 'Groom → Bride (Reverse)'}</span>
                <span>{isTa ? `${groomToBridePada}-ம் பாதம்` : `Pada #${groomToBridePada}`}</span>
              </div>
              <div><strong>{isTa ? 'மணமகன் நட்சத்திரம்:' : 'Groom Star:'}</strong> {isTa ? vBoy.starTa : vBoy.starEn} ({isTa ? `பாதம் ${vBoy.pada}` : `Pada ${vBoy.pada}`})</div>
              <div><strong>{isTa ? 'நட்சத்திர எண்ணிக்கை:' : 'Star Count:'}</strong> {groomToBrideStar} / 27 ({isTa ? '22-வது தவிர்க்கவும்' : 'Avoid 22nd'})</div>
            </div>
          </div>
          <div className="border-t border-stone-200 pt-1 text-stone-800 leading-snug">
            <strong>{isTa ? 'வைநாசிக விளக்கம்:' : 'Vainasigam Explanation:'}</strong> {isTa ? vainSummaryTa : vainSummaryEn}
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

      {/* Official Matchmaking Disclaimer (Print + Screen) */}
      <div className="border border-amber-400/80 rounded-sm p-2 bg-amber-50/70 text-[10.5px] text-amber-950 leading-snug break-inside-avoid">
        <strong>{isTa ? 'பொறுப்புத் துறப்பு:' : 'Disclaimer:'}</strong>{' '}
        {isTa
          ? 'அனைத்துத் திருமணப் பொருத்த மதிப்பெண்களும் (12 பொருத்தங்கள், 36 குண அஷ்டகூடம், பாவசாம்யம் & தோஷங்கள்) திருக்கணித முறைப்படி (லஹிரி அயனாம்சம்) பாரம்பரிய வழிகாட்டுதலுக்காக மட்டுமே கணிக்கப்படுகின்றன. இறுதி முடிவு குடும்பத்தினர் மற்றும் தகுதியான ஜோதிடரின் ஆலோசனைக்கு உட்பட்டது.'
          : 'All marriage matchmaking scores (12 Poruthams, 36-Guna Ashtakoota, Paavasamyam & Doshas) are computed mathematically via Thirukanitha Ephemeris (Lahiri Ayanamsha) for traditional guidance only. Final marriage decisions rest with the families and a qualified astrologer.'}
      </div>

      {/* Footer */}
      <div className="border-t border-amber-400/70 pt-1.5 flex justify-between items-center text-[11px] text-stone-600 font-mono">
        <span>{formatDobDDMMYYYY(new Date().toISOString().slice(0, 10))} • {isTa ? 'திருக்கணித பஞ்சாங்கம் (லஹிரி)' : 'Thirukanitha Ephemeris (Lahiri)'}</span>
        <span>{isTa ? 'அஸ்ட்ரோஜித் • அதிகாரப்பூர்வ A4 திருமணப் பொருத்த அறிக்கை' : 'Astrojit • Official A4 Matchmaking Report'}</span>
      </div>
    </div>
  );
}
