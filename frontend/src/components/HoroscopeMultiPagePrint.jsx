import React, { useState, useMemo, useEffect, useLayoutEffect, useRef } from 'react';
import {
  Printer,
  CheckSquare,
  Square,
  Monitor
} from 'lucide-react';
import { useLang } from '../i18n';
import { SHORT_PLANET_KN, SHORT_RASI_KN } from '../utils/kannadaVedicLabels';
import { useAuth } from '../context/AuthContext';
import { API } from '../api';
import { getInitialLetterhead } from './LetterheadBrandingModal';
import {
  calculateThirukanithaHoroscope,
  NAKSHATRAS,
  NAKSHATRA_SYLLABLES_TA,
  MAHADASHA_BHOGAN_VEDHAGAN_TABLE
} from '../utils/thirukanithaEngine';
import { printElementById } from '../utils/printHelper';
import NorthIndianChartGrid from './NorthIndianChartGrid';

// South Indian Chart Fixed Sign Layout (4x4 Grid)
const SOUTH_INDIAN_CELLS = [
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

const SIGN_NAMES = [
  { num: 1, ta: 'மேஷம்', en: 'Aries', shortTa: 'மேஷ', shortEn: 'Ari' },
  { num: 2, ta: 'ரிஷபம்', en: 'Taurus', shortTa: 'ரிஷ', shortEn: 'Tau' },
  { num: 3, ta: 'மிதுனம்', en: 'Gemini', shortTa: 'மிது', shortEn: 'Gem' },
  { num: 4, ta: 'கடகம்', en: 'Cancer', shortTa: 'கட', shortEn: 'Can' },
  { num: 5, ta: 'சிம்மம்', en: 'Leo', shortTa: 'சிம்', shortEn: 'Leo' },
  { num: 6, ta: 'கன்னி', en: 'Virgo', shortTa: 'கன்', shortEn: 'Vir' },
  { num: 7, ta: 'துலாம்', en: 'Libra', shortTa: 'துலா', shortEn: 'Lib' },
  { num: 8, ta: 'விருச்சிகம்', en: 'Scorpio', shortTa: 'விரு', shortEn: 'Sco' },
  { num: 9, ta: 'தனுசு', en: 'Sagittarius', shortTa: 'தனு', shortEn: 'Sag' },
  { num: 10, ta: 'மகரம்', en: 'Capricorn', shortTa: 'மக', shortEn: 'Cap' },
  { num: 11, ta: 'கும்பம்', en: 'Aquarius', shortTa: 'கும்', shortEn: 'Aqu' },
  { num: 12, ta: 'மீனம்', en: 'Pisces', shortTa: 'மீன', shortEn: 'Pis' }
];

const PLANET_SHORT_EN = {
  lagna: 'Lag', sun: 'Sun', moon: 'Moo', mars: 'Mar',
  mercury: 'Mer', jupiter: 'Jup', venus: 'Ven', saturn: 'Sat',
  rahu: 'Rah', ketu: 'Ket', mandi: 'Man'
};

const PLANET_SHORT_TA = {
  lagna: 'லக்', sun: 'சூரி', moon: 'சந்', mars: 'செவ்',
  mercury: 'புத', jupiter: 'குரு', venus: 'சுக்', saturn: 'சனி',
  rahu: 'ராகு', ketu: 'கேது', mandi: 'மாந்'
};

const PLANET_LORDS_TA = ['செவ்', 'சுக்', 'புத', 'சந்', 'சூரி', 'புத', 'சுக்', 'செவ்', 'குரு', 'சனி', 'சனி', 'குரு'];
const PLANET_LORDS_EN = ['Mars', 'Venus', 'Mercury', 'Moon', 'Sun', 'Mercury', 'Venus', 'Mars', 'Jupiter', 'Saturn', 'Saturn', 'Jupiter'];
const NAK_LORD_TA = {
  Ketu: 'கேது', Venus: 'சுக்கிரன்', Sun: 'சூரியன்', Moon: 'சந்திரன்',
  Mars: 'செவ்வாய்', Rahu: 'ராகு', Jupiter: 'குரு', Saturn: 'சனி', Mercury: 'புதன்'
};

const RASI_SYMBOLS = [
  { glyph: '♈', emblemEn: 'Ram', emblemTa: 'ஆடு', img: '/rasi/aries.jpg' },
  { glyph: '♉', emblemEn: 'Bull', emblemTa: 'எருது', img: '/rasi/taurus.svg' },
  { glyph: '♊', emblemEn: 'Twins', emblemTa: 'இரட்டையர்', img: '/rasi/gemini.svg' },
  { glyph: '♋', emblemEn: 'Crab', emblemTa: 'நண்டு', img: '/rasi/cancer.svg' },
  { glyph: '♌', emblemEn: 'Lion', emblemTa: 'சிங்கம்', img: '/rasi/leo.svg' },
  { glyph: '♍', emblemEn: 'Maiden', emblemTa: 'கன்னி', img: '/rasi/virgo.svg' },
  { glyph: '♎', emblemEn: 'Scales', emblemTa: 'துலாக்கோல்', img: '/rasi/libra.jpg' },
  { glyph: '♏', emblemEn: 'Scorpion', emblemTa: 'தேள்', img: '/rasi/scorpio.jpg' },
  { glyph: '♐', emblemEn: 'Bow', emblemTa: 'வில்', img: '/rasi/sagittarius.jpg' },
  { glyph: '♑', emblemEn: 'Crocodile', emblemTa: 'மகரம்', img: '/rasi/capricorn.jpg' },
  { glyph: '♒', emblemEn: 'Water Pot', emblemTa: 'குடம்', img: '/rasi/aquarius.jpg' },
  { glyph: '♓', emblemEn: 'Twin Fish', emblemTa: 'இரட்டை மீன்', img: '/rasi/pisces.jpg' }
];

export const BHUKTI_PHALAM_MAP = {
  ketu: {
    en: 'Spiritual growth, research, pilgrimage, detachment, intuition, and sudden karmic shifts.',
    ta: 'ஆன்மீக வளர்ச்சி, ஆராய்ச்சி, புனிதப் பயணம், உள்ளுணர்வு மற்றும் திடீர் கர்ம மாற்றங்கள்.'
  },
  venus: {
    en: 'Marriage harmony, vehicles, comforts, artistic pursuits, wealth flow, and domestic happiness.',
    ta: 'திருமண சுபகாரியம், வாகன-சொத்து சேர்க்கை, கலை வெற்றி, தன வரவு மற்றும் இல்லற சுகம்.'
  },
  sun: {
    en: 'Authority, government favor, father blessings, career recognition, and leadership elevation.',
    ta: 'அரசு அனுகூலம், தலைமைப் பதவி, தந்தை ஆசி, உத்தியோக உயர்வு மற்றும் கௌரவம்.'
  },
  moon: {
    en: 'Mental peace, maternal support, public goodwill, travel, and steady emotional well-being.',
    ta: 'மன அமைதி, தாயார் ஆதரவு, பொதுமக்கள் நன்மதிப்பு, பயணம் மற்றும் சுப நலன்.'
  },
  mars: {
    en: 'Courage, land/property gains, technical skill, victory over rivals, and decisive action.',
    ta: 'தைரியம், பூமி-மனை லாபம், தொழில்நுட்ப வெற்றி, எதிரி ஜெயம் மற்றும் வீரிய செயல்.'
  },
  rahu: {
    en: 'Foreign opportunities, unconventional gains, technology, sudden expansion, and ambition.',
    ta: 'வெளிநாட்டு வாய்ப்பு, நவீன தொழில்நுட்பம், திடீர் வளர்ச்சி மற்றும் புதிய முயற்சி.'
  },
  jupiter: {
    en: 'Wisdom, progeny blessings, dharma, financial prosperity, higher learning, and auspicious rites.',
    ta: 'ஞானம், புத்திர பாக்கியம், தர்ம சிந்தனை, தன விருத்தி, கல்வி மற்றும் சுப காரியங்கள்.'
  },
  saturn: {
    en: 'Disciplined hard work, long-term stability, service, karmic justice, and enduring rewards.',
    ta: 'உழைப்பால் உயர்வு, நீண்டகால நிலைத்தன்மை, சேவை மனப்பான்மை மற்றும் நிலையான பலன்.'
  },
  mercury: {
    en: 'Intellect, commerce, communication, education, analytical mastery, and business gains.',
    ta: 'புத்தி கூர்மை, வியாபார லாபம், கல்வி வெற்றி, பேச்சுத் திறமை மற்றும் கணக்கு-வணிகம்.'
  }
};

function PanchaPakshiBirdSvg({ birdEn = '' }) {
  const key = String(birdEn || '').toLowerCase();
  let birdImg = '/pakshi/hawk.jpg';
  if (key.includes('peacock')) birdImg = '/pakshi/peacock.jpg';
  else if (key.includes('owl')) birdImg = '/pakshi/owl.jpg';
  else if (key.includes('cock') || key.includes('rooster')) birdImg = '/pakshi/rooster.jpg';
  else if (key.includes('crow')) birdImg = '/pakshi/crow.jpg';

  return (
    <div className="w-20 h-20 rounded-full border-2 border-amber-500/80 bg-[#FFF8EB] shadow-md overflow-hidden shrink-0 flex items-center justify-center">
      <img
        src={birdImg}
        alt={birdEn || 'Birth Bird'}
        className="w-full h-full object-cover"
        onError={(e) => {
          e.currentTarget.style.display = 'none';
        }}
      />
    </div>
  );
}

// All 38 Requested Horoscope Booklet Sections (Pages 4+)
const HOROSCOPE_38_SECTIONS = [
  { id: 1, titleEn: '1. Birth Summary & Panchangam', titleTa: '1. ஜனன விவரக் குறிப்பு & பஞ்சாங்கம்' },
  { id: 2, titleEn: '2. Rasi (D1) & Navamsa (D9)', titleTa: '2. ராசி (D1) & நவாம்சம் (D9)' },
  { id: 3, titleEn: '3. Nirayana Planetary Positions', titleTa: '3. நிராயண கிரக நிலைகள்' },
  { id: 4, titleEn: '4. Bhava Chart & Hora Chart (D2)', titleTa: '4. பாவக கட்டம் & ஓரை (D2)' },
  { id: 5, titleEn: '5. Drekkana (D3) & Chaturthamsa (D4)', titleTa: '5. திரேக்காணம் (D3) & சதுர்த்தாம்சம் (D4)' },
  { id: 6, titleEn: '6. Shashtamsa (D6) & Saptamsa (D7)', titleTa: '6. ஷஷ்டாம்சம் (D6) & சப்தாம்சம் (D7)' },
  { id: 7, titleEn: '7. Ashtamsa (D8) & Dasamsa (D10)', titleTa: '7. அஷ்டாம்சம் (D8) & தசாம்சம் (D10)' },
  { id: 8, titleEn: '8. Dwadasamsa (D12) & Shodasamsa (D16)', titleTa: '8. துவாதசாம்சம் (D12) & ஷோடசாம்சம் (D16)' },
  { id: 9, titleEn: '9. Vimsamsa (D20) & Chaturvimsamsa (D24)', titleTa: '9. விம்சாம்சம் (D20) & சதுர்விம்சாம்சம் (D24)' },
  { id: 10, titleEn: '10. Saptavimsamsa (D27) & Trimsamsa (D30)', titleTa: '10. சப்தவிம்சாம்சம் (D27) & திரிம்சாம்சம் (D30)' },
  { id: 11, titleEn: '11. Khavedamsa (D40) & Akshavedamsa (D45)', titleTa: '11. கவேதாம்சம் (D40) & அக்ஷவேதாம்சம் (D45)' },
  { id: 12, titleEn: '12. Shashtiamsa (D60)', titleTa: '12. ஷஷ்டியாம்சம் (D60)' },
  { id: 13, titleEn: '13. Vimshottari Dasha, Bhuktis & 9 Antaras (120 Yrs)', titleTa: '13. விம்சோத்தரி திசை, புக்தி & 9 அந்தரங்கள் (120 ஆ)' },
  { id: 14, titleEn: '14. Sripati Bhava Sphutam & Shifts', titleTa: '14. ஸ்ரீபதி பாவ ஸ்புடம் & மாற்றங்கள்' },
  { id: 15, titleEn: '15. Shadbala Analysis (7 Planets) with Bar Chart', titleTa: '15. ஷட்பலம் ஆய்வு (7 கிரகங்கள்) & வரைபடம்' },
  { id: 16, titleEn: '16. Complete Bhava Bala (All 12 Houses) with Chart', titleTa: '16. முழுமையான பாவக பலம் (12 வீடுகள்) & வரைபடம்' },
  { id: 17, titleEn: '17. Dasavarga & Dignity Strength Matrix', titleTa: '17. தசவர்க்கம் & பலம் அட்டவணை' },
  { id: 18, titleEn: '18. Shodashavarga 16-Division Sign Matrix', titleTa: '18. ஷோடசவர்க்க 16 பிரிவு ராசி அட்டவணை' },
  { id: 19, titleEn: '19. Ashtakavarga & Sarvashtakavarga (337 Bindus)', titleTa: '19. அஷ்டகவர்க்கம் & சர்வாஷ்டகவர்க்கம் (337)' },
  { id: 20, titleEn: '20. Ashtakavarga Shodhana & Shodhya Pindas', titleTa: '20. அஷ்டகவர்க்க சோதனை & சோதன பிண்டம்' },
  { id: 21, titleEn: '21. 12-Sign Trikona & Ekadhipatya Reductions', titleTa: '21. 12 ராசி திரிகோண & ஏகாதிபத்திய சோதனை' },
  { id: 22, titleEn: '22. Birth Date Planetary Horas (Orai)', titleTa: '22. ஜனன தின கிரக ஹோரைகள் (ஓரை)' },
  { id: 23, titleEn: '23. Upagrahas Chart & Gulikadi Five', titleTa: '23. உபகிரக சக்கரம் & குளிகாதி ஐவர்' },
  { id: 24, titleEn: '24. Dhumadi Five Solar Upagrahas', titleTa: '24. தூமாதி ஐவர் உபகிரகங்கள்' },
  { id: 25, titleEn: '25. Special Lagnas & Auspicious Sphutas', titleTa: '25. சிறப்பு லக்னங்கள் & சுப ஸ்புடங்கள்' },
  { id: 26, titleEn: '26. Sensitive & Karmic Points', titleTa: '26. நுட்ப கர்ம புள்ளிகள் (மிருத்யு, 64-ம் நவாம்சம்)' },
  { id: 27, titleEn: '27. Naisargika & Tatkalika Friendships', titleTa: '27. நைசர்கிக & தற்கால கிரக நட்பு' },
  { id: 28, titleEn: '28. Panchadha Maitri (5-Fold Relationships)', titleTa: '28. பஞ்சதா நட்பு (5-வகை கலப்பு)' },
  { id: 29, titleEn: '29. Planetary Avasthas & Mandala States', titleTa: '29. கிரக அவஸ்தைகள் & மண்டல நிலைகள்' },
  { id: 30, titleEn: '30. Graha-to-Graha Aspect Angles Matrix', titleTa: '30. கிரக-கிரக பார்வை கோண அட்டவணை' },
  { id: 31, titleEn: '31. Bhava-Graha Aspect Strength & Virupas', titleTa: '31. பாவக-கிரக பார்வை விருபா பலம்' },
  { id: 32, titleEn: '32. Pancha Pakshi (Birth Bird & Activities)', titleTa: '32. பஞ்ச பட்சி (ஜன்ம பட்சி படம் & தொழில்கள்)' },
  { id: 33, titleEn: '33. Pancha Pakshi 7-Day Weekly Timings', titleTa: '33. பஞ்ச பட்சி 7-நாள் வார நேர அட்டவணை' },
  { id: 34, titleEn: '34. Mahadasha Roles & 9 Tara Balas', titleTa: '34. மகாதிசைப் பங்கு & 9 தாரா பலங்கள்' },
  { id: 35, titleEn: '35. Planetary Dignities, Aspects & Conjunctions', titleTa: '35. கிரக நிலை, பார்வை & சேர்க்கை' },
  { id: 36, titleEn: '36. Astro-Numerology (Chaldean System)', titleTa: '36. எண் கணிதம் (சால்டியன் முறை)' },
  { id: 37, titleEn: '37. Jathaga Yogas (Classical Combinations)', titleTa: '37. ஜாதக யோகங்கள் (பாரம்பரிய அமைப்புகள்)' },
  { id: 38, titleEn: '38. Vimshottari Maha Dashas & Significations', titleTa: '38. விம்சோத்தரி மகாதிசை & புக்தி முழுப் பலன்கள்' },
  { id: 39, titleEn: '39. Medical Astrology (Ayur Jyotish)', titleTa: '39. மருத்துவ ஜோதிடம் (ஆயுர் ஜோதிடம்)' }
];

// Compact South Indian Chart for Half-A4 Booklet
function A5SouthChart({ title, chartData, lagnaRasi, isTa, sizeClass = 'h-[40mm]', compact = false }) {
  const { lang } = useLang() || {};
  const isKn = !isTa && lang === 'kn';
  const getItemsForRasi = (rasi) => {
    const rawCell = Array.isArray(chartData)
      ? chartData.find(c => c.rasi === rasi) || chartData[rasi]
      : chartData?.[rasi];
    return Array.isArray(rawCell)
      ? rawCell
      : Array.isArray(rawCell?.occupants)
        ? rawCell.occupants
        : [];
  };

  let effectiveLagnaRasi = lagnaRasi;
  if (chartData) {
    for (let r = 0; r < 12; r++) {
      const arr = getItemsForRasi(r);
      if (arr.some(it => (typeof it === 'string' ? it : it?.id) === 'lagna')) {
        effectiveLagnaRasi = r;
        break;
      }
    }
  }

  return (
    <div className={`border border-[#7A1A22] bg-white flex flex-col rounded-[2px] overflow-hidden ${sizeClass}`}>
      <div className={`bg-[#7A1A22] text-amber-100 font-bold text-center tracking-wide uppercase truncate px-1.5 shrink-0 ${compact ? 'text-[10.8px] py-[2px]' : 'text-[13px] py-[2.5px]'}`}>
        {title}
      </div>
      <div
        className="grid grid-cols-4 flex-1 min-h-0 overflow-hidden relative"
        style={{ gridTemplateRows: 'repeat(4, minmax(0, 1fr))' }}
      >
        {SOUTH_INDIAN_CELLS.map((cell) => {
          const items = getItemsForRasi(cell.rasi);
          const isLagna = cell.rasi === effectiveLagnaRasi;
          const sign = SIGN_NAMES[cell.rasi];
          const totalCount = items.length + (isLagna && !items.some((it) => (typeof it === 'string' ? it : it?.id) === 'lagna') ? 1 : 0);
          const denseFontClass = compact
            ? totalCount >= 6
              ? 'text-[7.2px] leading-[1.02]'
              : totalCount >= 4
              ? 'text-[8.2px] leading-[1.05]'
              : 'text-[9.5px] leading-[1.1]'
            : totalCount >= 6
            ? 'text-[8.8px] leading-[1.05]'
            : totalCount >= 4
            ? 'text-[10.5px] leading-[1.08]'
            : 'text-[12.5px] leading-[1.12]';
          return (
            <div
              key={cell.rasi}
              style={{ gridRowStart: cell.row + 1, gridColumnStart: cell.col + 1 }}
              className={`border border-stone-300 ${compact ? 'p-[1.5px]' : 'p-[2.5px]'} flex flex-col justify-between min-h-0 min-w-0 overflow-hidden ${
                isLagna ? 'bg-amber-50/90' : 'bg-white'
              }`}
            >
              <div className="flex justify-between items-center leading-none shrink-0">
                <span data-no-translate="true" className={`${compact ? 'text-[8.5px]' : 'text-[10.5px]'} text-stone-400 font-semibold`}>
                  {isTa ? sign?.shortTa : isKn ? SHORT_RASI_KN[cell.rasi] : sign?.shortEn}
                </span>
                {isLagna && (
                  <span data-no-translate="true" className={`${compact ? 'text-[8.5px]' : 'text-[10.5px]'} font-black text-[#7A1A22]`}>
                    {isTa ? 'லக்' : isKn ? 'ಲಗ್ನ' : 'Lag'}
                  </span>
                )}
              </div>
              <div className={`flex flex-wrap ${totalCount >= 5 ? 'gap-x-0.5 gap-y-0' : 'gap-x-1 gap-y-0.5'} items-center justify-center content-center flex-1 min-h-0 overflow-hidden`}>
                {isLagna && !items.some((it) => (typeof it === 'string' ? it : it?.id) === 'lagna') && (
                  <span data-no-translate="true" className={`${denseFontClass} font-black text-[#7A1A22]`}>
                    {isTa ? 'லக்' : isKn ? 'ಲಗ್ನ' : 'Lag'}
                  </span>
                )}
                {items.map((item, idx) => {
                  const id = typeof item === 'string' ? item : item?.id;
                  const lbl = isTa
                    ? (PLANET_SHORT_TA[id] || item?.shortTa || item?.labelTa || id)
                    : isKn
                      ? (SHORT_PLANET_KN[id] || item?.shortEn || item?.labelEn || id)
                      : (PLANET_SHORT_EN[id] || item?.shortEn || item?.labelEn || id);
                  const isRetro = item?.isRetrograde;
                  const isLongLabel = String(lbl || '').length > 5;
                  return (
                    <span
                      key={idx}
                      className={`${compact && isLongLabel ? 'text-[7.2px] leading-tight text-center break-all' : denseFontClass} ${
                        id === 'lagna' ? 'font-black text-[#7A1A22]' : id === 'moon' ? 'font-bold text-indigo-800' : 'font-bold text-stone-900'
                      }`}
                    >
                      {lbl}{isRetro ? (isTa ? '(வ)' : '(R)') : ''}
                    </span>
                  );
                })}
              </div>
            </div>
          );
        })}
        {/* Center Box */}
        <div
          style={{ gridRowStart: 2, gridRowEnd: 4, gridColumnStart: 2, gridColumnEnd: 4 }}
          className="relative overflow-hidden border border-stone-300 bg-[#FDF9F0] flex flex-col items-center justify-center p-1 text-center"
        >
          <img
            src="/sri-yantra-center.png"
            alt=""
            aria-hidden="true"
            className="pointer-events-none select-none absolute inset-0 m-auto w-[84%] h-[84%] object-contain opacity-[0.14]"
          />
          <span className={`relative z-10 ${compact ? 'text-[10.8px]' : 'text-[14.5px]'} font-black text-[#7A1A22] leading-tight`}>{title}</span>
          {typeof effectiveLagnaRasi === 'number' && (
            <span className={`relative z-10 ${compact ? 'text-[9.5px]' : 'text-[12.5px]'} text-stone-600 font-semibold mt-0.5`}>
              {isTa ? SIGN_NAMES[effectiveLagnaRasi]?.ta : SIGN_NAMES[effectiveLagnaRasi]?.en}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}

// Professional Print Section Header Banner
function A5SectionBanner({ num, titleEn, titleTa, badge, isTa }) {
  return (
    <div className="flex items-center justify-between bg-gradient-to-r from-[#6E141B] via-[#831D25] to-[#9B2630] text-amber-50 px-2.5 py-1 rounded-[2px] mb-1.5 shrink-0 border-b border-amber-400">
      <div className="flex items-center gap-1.5 min-w-0">
        <span className="px-1.5 py-[1px] rounded bg-amber-300 text-[#5C1017] text-[12.5px] font-black flex items-center justify-center shrink-0">
          {String(num).padStart(2, '0')}
        </span>
        <span className="text-[13.5px] font-extrabold tracking-wide truncate uppercase">
          {isTa ? titleTa : titleEn}
        </span>
      </div>
      {badge && (
        <span className="text-[11.5px] font-bold bg-black/20 border border-amber-200/40 px-1.5 py-[1px] rounded text-amber-100 shrink-0 ml-1">
          {badge}
        </span>
      )}
    </div>
  );
}

export default function HoroscopeMultiPagePrint({
  birthData,
  horoscopeData = null,
  onSwitchToScreen,
  onSwitchToOnePage
}) {
  const { lang } = useLang();
  const isTa = lang === 'ta';
  const { user } = useAuth();

  const [letterhead, setLetterhead] = useState(() => getInitialLetterhead(user, isTa, birthData));
  const [companyBranding, setCompanyBranding] = useState({
    companyName: 'AstroJit',
    tagline: 'Authentic Vedic Astrology, Matchmaking & Panchangam Platform',
    poweredBy: 'Jishnu Infotech Private Limited',
    website: 'https://astrojit.co.in',
    email: 'support@astrojit.co.in',
    phone: '+91 95668 23219',
    address: 'Tamil Nadu, India',
    methodology: 'Thirukanitha Ephemeris (Lahiri Ayanamsa)',
    footerNote: 'Computer-generated Vedic Horoscope Dossier powered by AstroJit'
  });
  const [chartStyle, setChartStyle] = useState(() => birthData?.chartStyle || 'south');
  const [selectedIds, setSelectedIds] = useState(() => HOROSCOPE_38_SECTIONS.map(s => s.id));
  const [includeIndexPage, setIncludeIndexPage] = useState(true);
  const [includeDividerSlides, setIncludeDividerSlides] = useState(true);

  useEffect(() => {
    setLetterhead(getInitialLetterhead(user, isTa, birthData));
    const onUpdated = () => setLetterhead(getInitialLetterhead(user, isTa, birthData));
    window.addEventListener('astrojit-letterhead-updated', onUpdated);
    return () => window.removeEventListener('astrojit-letterhead-updated', onUpdated);
  }, [user, isTa, birthData?.referredAstrologer]);

  useEffect(() => {
    let active = true;
    const loadCompanyBranding = () => {
      API.getCompanyBranding()
        .then((res) => {
          if (active && res?.branding) setCompanyBranding((prev) => ({ ...prev, ...res.branding }));
        })
        .catch(() => {});
    };
    loadCompanyBranding();
    window.addEventListener('astrojit-company-branding-updated', loadCompanyBranding);
    return () => {
      active = false;
      window.removeEventListener('astrojit-company-branding-updated', loadCompanyBranding);
    };
  }, []);

  useEffect(() => {
    if (birthData?.chartStyle) setChartStyle(birthData.chartStyle);
  }, [birthData?.chartStyle]);

  const horoscope = useMemo(() => {
    return horoscopeData || calculateThirukanithaHoroscope(birthData || {});
  }, [horoscopeData, birthData]);

  // Letterhead Branding
  const isClientUser = user?.role === 'client';
  const astrologerTitle =
    letterhead?.line1 ||
    (!isClientUser ? (user?.astrologerName || user?.name) : '') ||
    (isClientUser ? 'ASTROJIT' : (isTa ? 'ஸ்ரீ ஜிஷ்ணு ஜோதிடம் & வாஸ்து ஆராய்ச்சி மையம்' : 'ASTROJIT VEDIC ASTROLOGY CENTRE'));
  const rawLine2 = letterhead?.line2 || '';
  const isGenericSubtitle = rawLine2 === 'Authentic Vedic Natal Horoscope Dossier';
  const astrologerSubTitle = (!isGenericSubtitle && rawLine2)
    ? rawLine2
    : (!isClientUser && user?.name ? `${isTa ? 'ஜோதிடர்' : 'Astrologer'}: ${user.name}` : '');
  const astrologerAddress = [letterhead?.address1, letterhead?.address2].filter(Boolean).join(' • ');
  const astrologerContact = letterhead?.phoneEmail || (!isClientUser ? [user?.phone, user?.email].filter(Boolean).join(' | ') : '');
  const invocationText = letterhead?.invocation !== undefined
    ? letterhead.invocation
    : (isTa ? '|| ஸ்ரீ கணேசாய நமஹ ||' : '|| OM SRI GANESHAYA NAMAHA ||');

  const summary = horoscope?.summary || {};
  const nativeName = birthData?.name || summary?.name || '---';
  const dobDisplay = useMemo(() => {
    const raw = birthData?.dob || summary?.dob || '';
    if (!raw) return '---';
    const parts = raw.split(/[-/.]/);
    return parts.length === 3 && parts[0].length === 4 ? `${parts[2]}-${parts[1]}-${parts[0]}` : raw;
  }, [birthData?.dob, summary?.dob]);

  const printedDateTime = useMemo(() => {
    const now = new Date();
    return `${String(now.getDate()).padStart(2, '0')}/${String(now.getMonth() + 1).padStart(2, '0')}/${now.getFullYear()}`;
  }, []);

  const handlePrint = () => {
    const safeName = (nativeName || 'Horoscope').replace(/\s+/g, '_');
    printElementById('astrojit-horoscope-multipage', `${safeName}_HalfA4_Booklet`, {
      pageSize: 'A4 portrait',
      pageMargin: '5mm 5mm 5mm 15mm'
    });
  };

  const toggleSection = (id) => {
    setSelectedIds(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]);
  };

  const selectAll = () => setSelectedIds(HOROSCOPE_38_SECTIONS.map(s => s.id));
  const selectCore = () => setSelectedIds([1, 2, 3, 13, 14, 15, 19, 32, 37, 38]);
  const clearAll = () => setSelectedIds([]);

  // Helper to convert arrays or keyed objects into arrays
  const toArr = (v) => (Array.isArray(v) ? v : v && typeof v === 'object' ? Object.values(v) : []).filter(Boolean);

  // Build Complete Professional A5 Booklet Pages covering ALL 20 Screen View Sections
  const generatedPages = useMemo(() => {
    const pages = [];
    const has = (id) => selectedIds.includes(id);
    const planets = horoscope?.planets || [];
    const lagnaRasi = summary?.lagnaRasi ?? 0;
    const charts = horoscope?.charts || {};
    const dashaTable = horoscope?.dashaTable || [];
    const curDasha = summary?.currentDashaToday || {};
    const dashaBal = summary?.dashaBalance || {};

    const renderChart = (title, key, lRasi, sizeClass = 'h-[92mm]', compact = false) => {
      if (chartStyle === 'north') {
        return (
          <div className={`flex flex-col justify-center overflow-hidden ${sizeClass}`}>
            <NorthIndianChartGrid
              centerTitle={title}
              centerSub={typeof lRasi === 'number' ? (isTa ? SIGN_NAMES[lRasi]?.ta : SIGN_NAMES[lRasi]?.en) : ''}
              chartData={charts[key]}
              lagnaRasi={lRasi}
              isTamil={isTa}
              isPrint={true}
              fitHeight={true}
            />
          </div>
        );
      }
      return <A5SouthChart title={title} chartData={charts[key]} lagnaRasi={lRasi} isTa={isTa} sizeClass={sizeClass} compact={compact} />;
    };

    const isFemaleNative = (birthData?.gender || '').toLowerCase() === 'female' || (birthData?.gender || '').includes('பெண்');
    const nativeGenderStr = birthData?.gender ? (isTa ? (isFemaleNative ? 'பெண்' : 'ஆண்') : (isFemaleNative ? 'Female' : 'Male')) : '---';
    const moonPlanet = planets.find(p => p.id === 'moon');
    const moonRasiIdx = typeof summary?.moonRasi === 'number' ? summary.moonRasi : (typeof moonPlanet?.rasi === 'number' ? moonPlanet.rasi : 0);
    const rasiMeta = RASI_SYMBOLS[moonRasiIdx] || RASI_SYMBOLS[0];

    // =========================================================================
    // COVER PAGE 1: NATIVE IDENTITY & RASI SYMBOL CARD
    // =========================================================================
    pages.push({
      key: 'cover-page-1',
      render: () => (
        <div className="h-full flex flex-col justify-between">
          <div className="border-b-2 border-[#7A1A22] pb-1.5 text-center shrink-0">
            <div className="text-[11.8px] font-bold text-amber-800 tracking-widest uppercase">{invocationText}</div>
            <div className="flex items-center justify-between gap-2 mt-1">
              <div className="w-[24mm] shrink-0 flex items-center justify-start">
                <img src="/astrojit-logo.webp" alt="AstroJit" className="h-9 max-w-[23mm] w-auto object-contain shrink-0" onError={e => { e.target.style.display = 'none'; }} />
              </div>
              <div className="flex-1 text-center min-w-0">
                <div className="text-[18px] font-black text-[#7A1A22] tracking-wide uppercase leading-tight">
                  {isTa ? 'ஸ்ரீ திருக்கணித ஜாதகப் புத்தகம்' : 'VEDIC NATAL HOROSCOPE'}
                </div>
                <div className="text-[11.5px] font-semibold text-stone-600 leading-tight">
                  {isTa ? 'பராசர திருக்கணித முறை • லஹிரி அயனாம்சம்' : 'Parashari Thirukanitha Ephemeris • Lahiri Ayanamsha'}
                </div>
              </div>
              <div className="w-[24mm] shrink-0 flex items-center justify-end">
                {(letterhead?.astrologerLogo || (!isClientUser && user?.pagerHeader?.astrologerLogo)) && (
                  <img
                    src={letterhead?.astrologerLogo || user?.pagerHeader?.astrologerLogo}
                    alt="Astrologer Logo"
                    className="h-9 max-w-[23mm] w-auto object-contain rounded border border-amber-300 bg-white p-0.5 shrink-0"
                    onError={e => { e.target.style.display = 'none'; }}
                  />
                )}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-12 gap-2.5 flex-1 items-center my-1.5">
            <div className="col-span-8 border border-[#7A1A22]/50 rounded-sm overflow-hidden bg-[#FDFBF7]">
              <div className="bg-[#7A1A22] text-amber-100 px-2.5 py-1 text-[13px] font-black uppercase tracking-wider">
                {isTa ? 'ஜாதகர் அடிப்படை விவரங்கள்' : 'Native Birth Particulars'}
              </div>
              <table className="w-full border-collapse text-[12.5px]">
                <tbody className="divide-y divide-amber-200/70">
                  {[
                    [isTa ? 'பெயர்' : 'Name', nativeName],
                    [isTa ? 'பிறந்த தேதி (D.O.B)' : 'Date of Birth (D.O.B)', dobDisplay],
                    [isTa ? 'தற்போதைய வயது' : 'Current Age', summary?.age ? `${summary.age.years} ${isTa ? 'ஆ' : 'Yrs'} ${summary.age.months} ${isTa ? 'மா' : 'M'} ${summary.age.days} ${isTa ? 'நா' : 'D'}` : '---'],
                    [isTa ? 'பிறந்த நேரம்' : 'Time of Birth', birthData?.dobTime12 || birthData?.dobTime || '---'],
                    [isTa ? 'பாலினம்' : 'Gender', nativeGenderStr],
                    [isTa ? 'பிறந்த ஊர்' : 'Place of Birth', birthData?.placeName || birthData?.city || '---'],
                    [isTa ? 'ஜன்ம ராசி' : 'Rasi (Moon Sign)', `${isTa ? (summary?.moonSignTa || SIGN_NAMES[moonRasiIdx]?.ta) : (summary?.moonSignEn || SIGN_NAMES[moonRasiIdx]?.en)}`],
                    [isTa ? 'நட்சத்திரம் & பாதம்' : 'Nakshatra & Padam', `${isTa ? (summary?.nakshatraTa || '---') : (summary?.nakshatraEn || '---')} • ${isTa ? 'பாதம்' : 'Padam'} ${summary?.moonPada || 1}`],
                    [isTa ? 'ஜன்ம லக்னம்' : 'Lagnam (Ascendant)', `${isTa ? (summary?.lagnaTa || '---') : (summary?.lagnaEn || '---')}${summary?.lagnaDegInSign ? ` (${summary.lagnaDegInSign})` : ''}`]
                  ].map(([lbl, val], idx) => (
                    <tr key={idx} className={idx % 2 === 0 ? 'bg-white' : 'bg-[#FAF3E0]/50'}>
                      <td className="py-1.5 px-2.5 font-bold text-[#7A1A22] w-[42%] border-r border-amber-200/70">{lbl}</td>
                      <td className="py-1.5 px-2.5 font-black text-stone-900">{val || '---'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="col-span-4 h-full flex flex-col justify-center items-center border-2 border-amber-500/80 rounded-sm bg-gradient-to-b from-[#FFFDF7] to-[#FAF0D7] p-2.5 text-center">
              <div className="text-[11.8px] font-black uppercase tracking-widest text-[#7A1A22] mb-1">
                {isTa ? 'ஜன்ம ராசி சின்னம்' : 'Janma Rasi Symbol'}
              </div>
              <div className="w-28 h-28 rounded-full border-2 border-[#7A1A22] bg-[#FFFDF7] shadow-md overflow-hidden flex items-center justify-center my-1">
                <img
                  src={rasiMeta.img}
                  alt={isTa ? rasiMeta.emblemTa : rasiMeta.emblemEn}
                  className="w-full h-full object-cover"
                  onError={(e) => {
                    e.currentTarget.style.display = 'none';
                    if (e.currentTarget.nextElementSibling) {
                      e.currentTarget.nextElementSibling.style.display = 'block';
                    }
                  }}
                />
                <span className="hidden text-[44px] leading-none text-[#7A1A22]" style={{ fontFamily: "'Segoe UI Symbol', 'Noto Sans Symbols', serif" }}>
                  {rasiMeta.glyph}
                </span>
              </div>
              <div className="text-[15.5px] font-black text-[#7A1A22] mt-1">
                {isTa ? (summary?.moonSignTa || SIGN_NAMES[moonRasiIdx]?.ta) : (summary?.moonSignEn || SIGN_NAMES[moonRasiIdx]?.en)}
              </div>
              <div className="text-[12px] font-bold text-amber-800">
                ({isTa ? rasiMeta.emblemTa : rasiMeta.emblemEn})
              </div>
              <div className="mt-2 pt-1.5 border-t border-amber-300 w-full text-[11.8px] text-stone-700 font-semibold">
                {isTa ? 'லக்னம்:' : 'Lagnam:'} <strong className="text-[#7A1A22]">{isTa ? (summary?.lagnaTa || '---') : (summary?.lagnaEn || '---')}</strong>
              </div>
            </div>
          </div>
        </div>
      )
    });

    // =========================================================================
    // COVER PAGE 2: SACRED INVOCATIONS (GANESHA, MURUGAN, LAKSHMI + SLOGANS)
    // =========================================================================
    const deityCards = [
      {
        img: '/deity-ganesha.jpg',
        fallbackGlyph: '🕉️',
        titleTa: 'ஸ்ரீ மகா கணபதி துதி',
        titleEn: 'Sri Maha Ganapathi Invocation',
        sloganTa: 'வக்ரதுண்ட மஹாகாய சூர்யகோடி சமப்ரப | நிர்விக்னம் குரு மே தேவ சர்வகார்யேஷு சர்வதா || — எல்லா சுப காரியங்களிலும் தடைகள் நீங்கி வெற்றி அருளும் விநாயகப் பெருமான் திருவடி போற்றி.',
        sloganEn: 'Vakratunda Mahakaya Suryakoti Samaprabha | Nirvighnam Kuru Me Deva Sarva-Karyeshu Sarvada || — May Lord Ganesha remove all obstacles and bless every endeavour with wisdom.'
      },
      {
        img: '/deity-murugan.jpg',
        fallbackGlyph: '🔱',
        titleTa: 'ஸ்ரீ முருகப்பெருமான் துதி',
        titleEn: 'Sri Murugan (Subramanya) Invocation',
        sloganTa: 'ஓம் சரவணபவ! யாமிருக்க பயமேன் — ஞானவேல் ஏந்தி அன்பர்களுக்கு ஆற்றலும், வீரமும், மனத் தெளிவும் அருளும் கந்தவேள் திருவடி சரணம்.',
        sloganEn: 'Om Saravana Bhava! May Lord Murugan’s sacred Vel illuminate spiritual wisdom, courage, protection, and righteous victory throughout life.'
      },
      {
        img: '/deity-lakshmi.jpg',
        fallbackGlyph: '🪷',
        titleTa: 'ஸ்ரீ மகாலட்சுமி தாயார் துதி',
        titleEn: 'Sri Mahalakshmi Invocation',
        sloganTa: 'ஓம் ஸ்ரீம் ஹ்ரீம் க்லீம் மஹாலக்ஷ்ம்யை நமஹ | தனம், தான்யம், ஆரோக்கியம், ஐஸ்வர்யம் மற்றும் குடும்ப சுபிட்சம் நிலைத்திருக்க அருள்புரியும் அன்னை.',
        sloganEn: 'Om Shreem Hreem Kleem Mahalakshmyai Namaha | May Goddess Mahalakshmi bestow enduring prosperity, harmony, abundance, and auspicious grace.'
      }
    ];

    pages.push({
      key: 'cover-page-2',
      render: () => (
        <div className="h-full flex flex-col justify-between">
          <A5SectionBanner num="🙏" titleEn="Sacred Deity Invocations & Blessings" titleTa="மங்கள இறை வணக்கம் & அருள்வாக்கு" isTa={isTa} />
          <div className="flex-1 flex flex-col justify-between gap-2 my-0.5">
            {deityCards.map((d, idx) => (
              <div key={idx} className="flex items-center gap-3 border border-amber-400/80 bg-gradient-to-r from-[#FFFDF7] to-[#FAF3E0]/70 rounded-sm p-2 flex-1">
                <div className="w-[74px] h-[74px] rounded-lg border-2 border-[#7A1A22]/70 bg-white overflow-hidden shrink-0 flex items-center justify-center shadow-xs">
                  <img
                    src={d.img}
                    alt={d.titleEn}
                    className="w-full h-full object-cover"
                    onError={(e) => {
                      e.target.style.display = 'none';
                      if (e.target.nextSibling) e.target.nextSibling.style.display = 'flex';
                    }}
                  />
                  <span style={{ display: 'none' }} className="text-3xl items-center justify-center">{d.fallbackGlyph}</span>
                </div>
                <div className="flex-1 min-w-0">
                  <div className="text-[13px] font-black text-[#7A1A22] border-b border-amber-300/70 pb-0.5 mb-1">
                    {isTa ? d.titleTa : d.titleEn}
                  </div>
                  <p className="text-[11.8px] leading-snug text-stone-800 font-medium">
                    {isTa ? d.sloganTa : d.sloganEn}
                  </p>
                </div>
              </div>
            ))}
          </div>
          <div className="text-center text-[11.2px] font-bold text-amber-900 tracking-wider shrink-0">
            {isTa ? '|| சுபம் மங்களம் பவது ||' : '|| SUBHAM MANGALAM BHAVATU ||'}
          </div>
        </div>
      )
    });

    // =========================================================================
    // COVER PAGE 3: ASTROLOGER DETAILS & ASTROJIT COMPANY DETAILS
    // =========================================================================
    pages.push({
      key: 'cover-page-3',
      render: () => (
        <div className="h-full flex flex-col justify-between">
          <A5SectionBanner num="🏛️" titleEn="Astrologer & AstroJit Platform Details" titleTa="ஜோதிடர் & ஆஸ்ட்ரோஜித் நிறுவன விவரங்கள்" isTa={isTa} />
          <div className="grid grid-cols-1 gap-2.5 flex-1 my-1">
            {/* Astrologer Details (Editable by Astrologer) */}
            <div className="border border-[#7A1A22]/60 rounded-sm bg-[#FDFBF7] flex flex-col overflow-hidden">
              <div className="bg-[#7A1A22] text-amber-100 px-2.5 py-1 text-[12.5px] font-black uppercase tracking-wide flex items-center justify-between">
                <span>{isTa ? 'ஜோதிடர் விவரங்கள்' : 'Astrologer Details'}</span>
                {(letterhead?.astrologerLogo || (!isClientUser && user?.pagerHeader?.astrologerLogo)) && (
                  <img
                    src={letterhead?.astrologerLogo || user?.pagerHeader?.astrologerLogo}
                    alt="Astrologer"
                    className="h-5 w-5 rounded bg-white object-contain"
                    onError={e => { e.target.style.display = 'none'; }}
                  />
                )}
              </div>
              <div className="p-2.5 flex-1 flex flex-col justify-between text-[12px] space-y-1.5">
                <div className="space-y-1.5">
                  <div>
                    <div className="text-[10.8px] uppercase font-bold text-amber-800">{isTa ? 'மையம் / ஜோதிடர்' : 'Centre / Astrologer'}</div>
                    <div className="text-[13.5px] font-black text-[#7A1A22] leading-tight">{astrologerTitle}</div>
                    {astrologerSubTitle && <div className="text-[12px] font-bold text-stone-700 mt-0.5">{astrologerSubTitle}</div>}
                  </div>
                  <div className="border-t border-amber-200 pt-1">
                    <div className="text-[10.8px] uppercase font-bold text-amber-800">{isTa ? 'முகவரி' : 'Address'}</div>
                    <div className="text-stone-800 leading-snug">{astrologerAddress || '---'}</div>
                  </div>
                  <div className="border-t border-amber-200 pt-1">
                    <div className="text-[10.8px] uppercase font-bold text-amber-800">{isTa ? 'தொடர்பு' : 'Contact'}</div>
                    <div className="font-mono text-stone-800 break-words">{astrologerContact || '---'}</div>
                  </div>
                </div>
                <div className="border-t border-amber-200 pt-1 text-[11px] italic text-stone-600">
                  {invocationText}
                </div>
              </div>
            </div>

            {/* Astrojit Company Details (Editable by Company Admin) */}
            <div className="border border-amber-600/70 rounded-sm bg-[#FFFDF7] flex flex-col overflow-hidden">
              <div className="bg-amber-800 text-amber-50 px-2.5 py-1 text-[12.5px] font-black uppercase tracking-wide flex items-center justify-between">
                <span>{isTa ? 'ஆஸ்ட்ரோஜித் நிறுவன விவரங்கள்' : 'AstroJit Details'}</span>
                <img src="/astrojit-logo.webp" alt="AstroJit" className="h-5 w-auto object-contain bg-white/90 rounded px-1" onError={e => { e.target.style.display = 'none'; }} />
              </div>
              <div className="p-2.5 flex-1 flex flex-col justify-between text-[12px] space-y-1.5">
                <div className="space-y-1.5">
                  <div>
                    <div className="text-[14px] font-black text-[#7A1A22]">{companyBranding?.companyName || 'AstroJit'}</div>
                    <div className="text-[11.5px] font-semibold text-stone-700">{companyBranding?.poweredBy || 'Jishnu Infotech Private Limited'}</div>
                    {companyBranding?.tagline && <div className="text-[11px] text-stone-600 mt-0.5 leading-snug">{companyBranding.tagline}</div>}
                  </div>
                  <div className="border-t border-amber-200 pt-1 grid grid-cols-2 gap-x-4 gap-y-0.5 text-[11.5px]">
                    <div><strong>{isTa ? 'இணையம்:' : 'Web:'}</strong> {companyBranding?.website || '---'}</div>
                    <div><strong>{isTa ? 'மின்னஞ்சல்:' : 'Email:'}</strong> {companyBranding?.email || '---'}</div>
                    <div><strong>{isTa ? 'தொலைபேசி:' : 'Phone:'}</strong> <span className="font-mono">{companyBranding?.phone || '---'}</span></div>
                    <div><strong>{isTa ? 'முகவரி:' : 'Address:'}</strong> {companyBranding?.address || '---'}</div>
                  </div>
                </div>
                <div className="border-t border-amber-200 pt-1 text-[10.8px] text-stone-600">
                  <strong>{isTa ? 'முறை:' : 'Engine:'}</strong> {companyBranding?.methodology || 'Thirukanitha Ephemeris (Lahiri Ayanamsa)'}
                </div>
              </div>
            </div>
          </div>
          <div className="text-center text-[11px] text-stone-600 italic shrink-0">
            {companyBranding?.footerNote || (isTa ? 'ஆஸ்ட்ரோஜித் திருக்கணித ஜோதிட மென்பொருள் மூலம் உருவாக்கப்பட்டது' : 'Computer-generated Vedic Horoscope Dossier powered by AstroJit')}
          </div>
        </div>
      )
    });

    // =========================================================================
    // SECTION 1: BIRTH SUMMARY & PANCHANGAM
    // =========================================================================
    if (has(1)) {
      const lagnaRoles = summary?.lagnaRoles || {};
      const fourRoles = summary?.grahaFourRoles || {};
      const yogi = summary?.yogiAvayogi || {};
      const latNum = birthData?.lat !== undefined ? Number(birthData.lat) : null;
      const lonNum = birthData?.lon !== undefined ? Number(birthData.lon) : null;
      const latLonStr = (latNum !== null && !isNaN(latNum) && lonNum !== null && !isNaN(lonNum))
        ? `${Math.abs(latNum).toFixed(4)}°${latNum >= 0 ? 'N' : 'S'}, ${Math.abs(lonNum).toFixed(4)}°${lonNum >= 0 ? 'E' : 'W'}`
        : '---';

      const isFemale = (birthData?.gender || '').toLowerCase() === 'female' || (birthData?.gender || '').includes('பெண்');
      const genderStr = birthData?.gender ? (isTa ? (isFemale ? 'பெண்' : 'ஆண்') : (isFemale ? 'Female' : 'Male')) : '---';
      const fatherStr = birthData?.fatherName || birthData?.father || '---';
      const motherStr = birthData?.motherName || birthData?.mother || '---';
      const lagnaDegSuffix = summary?.lagnaDegInSign ? ` ${summary.lagnaDegInSign}` : '';

      const birthRows = [
        [isTa ? 'பெயர் / பாலினம்' : 'Name / Gender', `${nativeName} (${genderStr}${summary?.age?.years !== undefined ? `, ${summary.age.years} ${isTa ? 'வயது' : 'Yrs'}` : ''})`],
        [isTa ? 'தந்தை / தாய் பெயர்' : 'Father / Mother', `${fatherStr} / ${motherStr}`],
        [isTa ? 'பிறந்த தேதி & நேரம்' : 'Birth Date & Time', `${dobDisplay} • ${birthData?.dobTime12 || birthData?.dobTime || '---'}`],
        [isTa ? 'பிறந்த ஊர் & அட்சரேகை' : 'Place & Coordinates', `${birthData?.placeName || birthData?.city || '---'} (${latLonStr})`],
        [isTa ? 'தமிழ் தேதி / கிழமை' : 'Tamil Date / Weekday', `${isTa ? (summary?.tamilDate?.textTa || summary?.tamilDate?.ta || '---') : (summary?.tamilDate?.textEn || summary?.tamilDate?.en || '---')} • ${isTa ? (summary?.weekday?.ta || '---') : (summary?.weekday?.en || '---')}`],
        [isTa ? 'அயனாம்சம் (லஹிரி)' : 'Ayanamsha (Lahiri)', `${summary?.ayanamshaDMS || '---'} | ${isTa ? (summary?.ayanam?.ta || '---') : (summary?.ayanam?.en || '---')}`],
        [isTa ? 'ஜன்ம லக்னம் & அதிபதி' : 'Janma Lagna & Lord', `${isTa ? (summary?.lagnaTa || '---') : (summary?.lagnaEn || '---')}${lagnaDegSuffix} (${isTa ? (lagnaRoles?.lordTa || '---') : (lagnaRoles?.lordEn || '---')})`],
        [isTa ? 'ஜன்ம ராசி & நட்சத்திரம்' : 'Rasi & Nakshatra', `${isTa ? (summary?.moonSignTa || '---') : (summary?.moonSignEn || '---')} • ${isTa ? (summary?.nakshatraTa || '---') : (summary?.nakshatraEn || '---')} (${isTa ? 'பாதம்' : 'Pd'} ${summary?.moonPada || 1})`],
        [isTa ? 'திதி / பக்ஷம்' : 'Tithi & Paksha', `${isTa ? (summary?.tithiNameTa || '---') : (summary?.tithiNameEn || '---')} (${(summary?.tithiNum || 1) <= 15 ? (isTa ? 'வளர்பிறை' : 'Shukla') : (isTa ? 'தேய்பிறை' : 'Krishna')})`],
        [isTa ? 'நித்திய யோகம் / கரணம்' : 'Yoga & Karana', `${isTa ? (summary?.yogaKarana?.yogaTa || '---') : (summary?.yogaKarana?.yogaEn || '---')} / ${isTa ? (summary?.yogaKarana?.karanaTa || '---') : (summary?.yogaKarana?.karanaEn || '---')}`],
        [isTa ? 'ஹோரை / சூரிய உதயம்-அஸ்தமனம்' : 'Hora & Sun Rise/Set', `${isTa ? (summary?.nakshatraHora?.horaTa || '---') : (summary?.nakshatraHora?.horaEn || '---')} (${horoscope?.orai?.birthSunriseSunset?.sunriseFormatted || '--'} – ${horoscope?.orai?.birthSunriseSunset?.sunsetFormatted || '--'})`],
        [isTa ? 'வக்ர கிரகங்கள்' : 'Retrograde Planets', isTa ? (summary?.vakraNamesTa || 'இல்லை') : (summary?.vakraNamesEn || 'None')],
        [isTa ? 'யோகி / அவயோகி / சகயோகி' : 'Yogi / Avayogi', `${isTa ? `${yogi?.yogiTa || '---'} / ${yogi?.avayogiTa || '---'}` : `${yogi?.yogiEn || '---'} / ${yogi?.avayogiEn || '---'}`}`],
        [isTa ? 'லக்ன சுபர்கள் / அசுபர்கள்' : 'Benefics / Malefics', `${isTa ? (lagnaRoles?.subharTa || '---') : (lagnaRoles?.subharEn || '---')} | ${isTa ? (lagnaRoles?.asubharTa || '---') : (lagnaRoles?.asubharEn || '---')}`],
        [isTa ? 'பாக்கிய / பாதகாதிபதி' : 'Bhagya / Badhaka Lord', `${isTa ? (lagnaRoles?.bhagyaTa || '---') : (lagnaRoles?.bhagyaEn || '---')} / ${isTa ? (lagnaRoles?.badhakaTa || '---') : (lagnaRoles?.badhakaEn || '---')}`],
        [isTa ? 'போதகர் / வேதகர்' : 'Bodhagar / Vedhagar', `${isTa ? (fourRoles?.bhodhagarTa || '---') : (fourRoles?.bhodhagarEn || '---')} / ${isTa ? (fourRoles?.vedhagarTa || '---') : (fourRoles?.vedhagarEn || '---')}`],
        [isTa ? 'பாசகர் / காரகர்' : 'Pasagar / Karagar', `${isTa ? (fourRoles?.pasagarTa || '---') : (fourRoles?.pasagarEn || '---')} / ${isTa ? (fourRoles?.karagarTa || '---') : (fourRoles?.karagarEn || '---')}`],
        [isTa ? 'ஜனன தசை இருப்பு' : 'Birth Dasha Balance', isTa ? (dashaBal?.textTa || '---') : (dashaBal?.textEn || '---')]
      ];

      pages.push({
        key: 'sec-1',
        render: () => (
          <div className="h-full flex flex-col">
            {/* Cover Letterhead */}
            <div className="border-b-2 border-[#7A1A22] pb-0.5 mb-1 shrink-0">
              <div className="text-center text-[10px] font-bold text-amber-800 tracking-widest uppercase leading-tight">
                {invocationText}
              </div>
              <div className="flex items-center justify-between gap-2 mt-0.5">
                <div className="w-[22mm] shrink-0 flex items-center justify-start">
                  <img src="/astrojit-logo.webp" alt="AstroJit" className="h-7 max-w-[21mm] w-auto object-contain shrink-0" onError={e => { e.target.style.display = 'none'; }} />
                </div>
                <div className="text-center flex-1 min-w-0 overflow-hidden">
                  <div className="text-[13px] font-black text-[#7A1A22] leading-tight truncate">{astrologerTitle}</div>
                  {astrologerSubTitle && <div className="text-[10.5px] font-bold text-stone-800 leading-tight truncate">{astrologerSubTitle}</div>}
                  {astrologerAddress && <div className="text-[9.5px] text-stone-600 leading-tight truncate">{astrologerAddress}</div>}
                  {astrologerContact && <div className="text-[9.5px] font-mono text-stone-700 leading-tight truncate">{astrologerContact}</div>}
                </div>
                <div className="w-[22mm] shrink-0 flex items-center justify-end">
                  {(letterhead?.astrologerLogo || (user?.role !== 'client' && user?.pagerHeader?.astrologerLogo)) && (
                    <img
                      src={letterhead?.astrologerLogo || user?.pagerHeader?.astrologerLogo}
                      alt="Logo"
                      className="h-7 max-w-[21mm] w-auto object-contain rounded border border-amber-300 bg-white p-0.5 shrink-0"
                      onError={e => { e.target.style.display = 'none'; }}
                    />
                  )}
                </div>
              </div>
            </div>

            <A5SectionBanner num="1" titleEn="Birth Summary & Panchangam" titleTa="ஜனன விவரக் குறிப்பு & பஞ்சாங்கம்" badge={isTa ? 'திருக்கணிதம்' : 'VEDIC DOSSIER'} isTa={isTa} />

            <div className="border border-stone-400 rounded-sm overflow-hidden flex-1 min-h-0">
              <div className="grid grid-cols-2 divide-x divide-stone-300 h-full">
                {[birthRows.slice(0, 9), birthRows.slice(9)].map((colRows, colIdx) => (
                  <table key={colIdx} className="w-full border-collapse text-[9.8px] leading-[1.22]">
                    <tbody className="divide-y divide-stone-200">
                      {colRows.map(([lbl, val], idx) => (
                        <tr key={idx} className={idx % 2 === 0 ? 'bg-[#FDFBF7]' : 'bg-white'}>
                          <td className="py-[1.5px] px-1.5 font-bold text-[#7A1A22] w-[40%] border-r border-stone-200 align-middle">{lbl}</td>
                          <td className="py-[1.5px] px-1.5 font-semibold text-stone-900 align-middle">{val || '---'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                ))}
              </div>
            </div>
          </div>
        )
      });
    }

    // =========================================================================
    // SECTION 2: RASI (D1) & NAVAMSA (D9)
    // =========================================================================
    const navLagna = planets.find(p => p.id === 'lagna')?.navamsa ?? lagnaRasi;
    const renderDivisionalPairPage = (secNum, key, titleEn, titleTa, list, footerNote) => {
      pages.push({
        key,
        render: () => (
          <div className="h-full flex flex-col justify-between">
            <A5SectionBanner num={secNum} titleEn={titleEn} titleTa={titleTa} isTa={isTa} />
            <div className={`grid ${list.length === 1 ? 'grid-cols-1 max-w-[95mm] mx-auto w-full' : 'grid-cols-2'} gap-3 flex-1 items-center px-1`}>
              {list.map(([t, k, lr], i) => (
                <React.Fragment key={i}>{renderChart(t, k, lr, 'h-[94mm]', false)}</React.Fragment>
              ))}
            </div>
            <div className="text-[11px] text-stone-600 text-center border-t border-stone-200 pt-0.5 shrink-0">
              {footerNote || (isTa ? 'பராசர திருக்கணித வர்க்கச் சக்கரங்கள் • லஹிரி அயனாம்சம்' : 'Parashari Thirukanitha Divisional Vargas • Lahiri Ayanamsha')}
            </div>
          </div>
        )
      });
    };

    if (has(2)) {
      renderDivisionalPairPage(
        2,
        'sec-2',
        'Rasi (D1) & Navamsa (D9)',
        'ராசி (D1) & நவாம்சம் (D9)',
        [
          [isTa ? 'ராசி கட்டம் (D1)' : 'Rasi Chart (D1)', 'D1', lagnaRasi],
          [isTa ? 'நவாம்ச கட்டம் (D9)' : 'Navamsa (D9)', 'D9', navLagna]
        ]
      );
    }

    // =========================================================================
    // SECTION 3: NIRAYANA PLANETARY POSITIONS TABLE (ALL PLANETS)
    // =========================================================================
    if (has(3)) {
      pages.push({
        key: 'sec-3',
        render: () => (
          <div className="h-full flex flex-col">
            <A5SectionBanner num="3" titleEn="Nirayana Planetary Positions" titleTa="நிராயண கிரக நிலைகள் அட்டவணை" badge={`Lahiri ${summary?.ayanamshaDMS || ''}`} isTa={isTa} />
            <div className="border border-stone-400 rounded-sm overflow-hidden flex-1">
              <table className="w-full border-collapse text-[10.8px] leading-tight">
                <thead>
                  <tr className="bg-[#FAF3E0] border-b border-stone-400 text-[#7A1A22] font-black text-left">
                    <th className="py-1 px-1">{isTa ? 'கிரகம்' : 'Planet'}</th>
                    <th className="py-1 px-1">{isTa ? 'நிராயண பாகை' : 'Longitude'}</th>
                    <th className="py-1 px-1">{isTa ? 'ராசி பாகை' : 'Deg in Sign'}</th>
                    <th className="py-1 px-1">{isTa ? 'ராசி' : 'Sign (Rasi)'}</th>
                    <th className="py-1 px-1">{isTa ? 'நட்சத்திரம்' : 'Nakshatra'}</th>
                    <th className="py-1 px-0.5 text-center">{isTa ? 'பா' : 'Pd'}</th>
                    <th className="py-1 px-1">{isTa ? 'நட்சத்திர அதிபதி' : 'Nak. Lord'}</th>
                    <th className="py-1 px-1 text-center">D9</th>
                    <th className="py-1 px-1">{isTa ? 'நிலை' : 'Dignity'}</th>
                    <th className="py-1 px-0.5 text-center">{isTa ? 'பாவம்' : 'Bh'}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-200">
                  {planets.map((p, idx) => {
                    const nakObj = NAKSHATRAS[p.nakshatra];
                    const rasiObj = SIGN_NAMES[p.rasi];
                    const navObj = SIGN_NAMES[p.navamsa];
                    return (
                      <tr key={idx} className={idx % 2 === 0 ? 'bg-white' : 'bg-stone-50/70'}>
                        <td className="py-[2.5px] px-1 font-bold text-[#7A1A22]">
                          {isTa ? (p.info?.ta || '---') : (p.info?.en || '---')}{p.isRetrograde ? (isTa ? ' (வ)' : ' (R)') : ''}
                        </td>
                        <td className="py-[2.5px] px-1 font-mono text-[10.2px]">{p.dms || '---'}</td>
                        <td className="py-[2.5px] px-1 font-mono text-[10.2px] text-stone-700">{p.degInSign || '---'}</td>
                        <td className="py-[2.5px] px-1 font-semibold">{isTa ? (rasiObj?.ta || '---') : (rasiObj?.en || '---')}</td>
                        <td className="py-[2.5px] px-1 font-semibold">{isTa ? (nakObj?.ta || '---') : (nakObj?.en || '---')}</td>
                        <td className="py-[2.5px] px-0.5 text-center font-mono">{p.pada || 1}</td>
                        <td className="py-[2.5px] px-1 text-stone-700">{isTa ? (NAK_LORD_TA[nakObj?.lord] || nakObj?.lord || '---') : (nakObj?.lord || '---')}</td>
                        <td className="py-[2.5px] px-1 text-center text-[10.2px]">{isTa ? (navObj?.shortTa || '-') : (navObj?.shortEn || '-')}</td>
                        <td className="py-[2.5px] px-1 text-[10.2px] font-semibold">{isTa ? (p.dignityTa || '---') : (p.dignityEn || '---')}</td>
                        <td className="py-[2.5px] px-0.5 text-center font-mono">{p.bhava || 1}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )
      });
    }

    // =========================================================================
    // SECTIONS 4–12: DIVISIONAL CHARTS IN REQUESTED ORDER
    // =========================================================================
    if (has(4)) {
      renderDivisionalPairPage(4, 'sec-4', 'Bhava Chart & Hora Chart (D2)', 'பாவக கட்டம் & ஓரை சக்கரம் (D2)', [
        [isTa ? 'பாவக கட்டம்' : 'Bhava Chart', 'Bhava', lagnaRasi],
        [isTa ? 'ஓரை சக்கரம் (D2)' : 'Hora Chart (D2)', 'D2', lagnaRasi]
      ]);
    }
    if (has(5)) {
      renderDivisionalPairPage(5, 'sec-5', 'Drekkana (D3) & Chaturthamsa (D4)', 'திரேக்காணம் (D3) & சதுர்த்தாம்சம் (D4)', [
        [isTa ? 'திரேக்காணம் (D3)' : 'Drekkana (D3)', 'D3', lagnaRasi],
        [isTa ? 'சதுர்த்தாம்சம் (D4)' : 'Chaturthamsa (D4)', 'D4', lagnaRasi]
      ]);
    }
    if (has(6)) {
      renderDivisionalPairPage(6, 'sec-6', 'Shashtamsa (D6) & Saptamsa (D7)', 'ஷஷ்டாம்சம் (D6) & சப்தாம்சம் (D7)', [
        [isTa ? 'ஷஷ்டாம்சம் (D6)' : 'Shashtamsa (D6)', 'D6', lagnaRasi],
        [isTa ? 'சப்தாம்சம் (D7)' : 'Saptamsa (D7)', 'D7', lagnaRasi]
      ]);
    }
    if (has(7)) {
      renderDivisionalPairPage(7, 'sec-7', 'Ashtamsa (D8) & Dasamsa (D10)', 'அஷ்டாம்சம் (D8) & தசாம்சம் (D10)', [
        [isTa ? 'அஷ்டாம்சம் (D8)' : 'Ashtamsa (D8)', 'D8', lagnaRasi],
        [isTa ? 'தசாம்சம் (D10)' : 'Dasamsa (D10)', 'D10', lagnaRasi]
      ]);
    }
    if (has(8)) {
      renderDivisionalPairPage(8, 'sec-8', 'Dwadasamsa (D12) & Shodasamsa (D16)', 'துவாதசாம்சம் (D12) & ஷோடசாம்சம் (D16)', [
        [isTa ? 'துவாதசாம்சம் (D12)' : 'Dwadasamsa (D12)', 'D12', lagnaRasi],
        [isTa ? 'ஷோடசாம்சம் (D16)' : 'Shodasamsa (D16)', 'D16', lagnaRasi]
      ]);
    }
    if (has(9)) {
      renderDivisionalPairPage(9, 'sec-9', 'Vimsamsa (D20) & Chaturvimsamsa (D24)', 'விம்சாம்சம் (D20) & சதுர்விம்சாம்சம் (D24)', [
        [isTa ? 'விம்சாம்சம் (D20)' : 'Vimsamsa (D20)', 'D20', lagnaRasi],
        [isTa ? 'சதுர்விம்சாம்சம் (D24)' : 'Chaturvimsamsa (D24)', 'D24', lagnaRasi]
      ]);
    }
    if (has(10)) {
      renderDivisionalPairPage(10, 'sec-10', 'Saptavimsamsa (D27) & Trimsamsa (D30)', 'சப்தவிம்சாம்சம் (D27) & திரிம்சாம்சம் (D30)', [
        [isTa ? 'சப்தவிம்சாம்சம் (D27)' : 'Saptavimsamsa (D27)', 'D27', lagnaRasi],
        [isTa ? 'திரிம்சாம்சம் (D30)' : 'Trimsamsa (D30)', 'D30', lagnaRasi]
      ]);
    }
    if (has(11)) {
      renderDivisionalPairPage(11, 'sec-11', 'Khavedamsa (D40) & Akshavedamsa (D45)', 'கவேதாம்சம் (D40) & அக்ஷவேதாம்சம் (D45)', [
        [isTa ? 'கவேதாம்சம் (D40)' : 'Khavedamsa (D40)', 'D40', lagnaRasi],
        [isTa ? 'அக்ஷவேதாம்சம் (D45)' : 'Akshavedamsa (D45)', 'D45', lagnaRasi]
      ]);
    }
    if (has(12)) {
      renderDivisionalPairPage(
        12,
        'sec-12',
        'Shashtiamsa (D60)',
        'ஷஷ்டியாம்சம் (D60)',
        [[isTa ? 'ஷஷ்டியாம்சம் (D60)' : 'Shashtiamsa (D60)', 'D60', lagnaRasi]],
        isTa
          ? 'D60 (ஷஷ்டியாம்சம்) — பூர்வ புண்ணிய கர்ம வினைகளின் நுட்பப் பிரிவு'
          : 'D60 (Shashtiamsa) — Past-life Karma & Subtle Strength Division'
      );
    }

    // =========================================================================
    // SECTION 13: VIMSHOTTARI DASHA, BHUKTIS & ALL 9 ANTARAS (120 YEARS)
    // =========================================================================
    if (has(13)) {
      const totalMdCount = dashaTable.length;
      const currentAgeStr = summary?.age
        ? `${summary.age.years}${isTa ? 'ஆ' : 'y'} ${summary.age.months}${isTa ? 'மா' : 'm'} ${summary.age.days}${isTa ? 'நா' : 'd'}`
        : '---';
      const parseDmy = (s) => {
        if (!s) return null;
        const p = String(s).trim().split(/[-/.]/).map(Number);
        if (p.length !== 3 || p.some(isNaN)) return null;
        return p[0] > 1000 ? new Date(p[0], p[1] - 1, p[2]) : new Date(p[2], p[1] - 1, p[0]);
      };
      const dobDt = parseDmy(birthData?.dob || summary?.dob);
      const formatAgeRange = (startStr, endStr) => {
        const sDt = parseDmy(startStr);
        const eDt = parseDmy(endStr);
        if (!dobDt || !sDt || !eDt) return '';
        if (eDt.getTime() <= dobDt.getTime()) {
          return isTa ? ' • பிறப்புக்கு முன்' : ' • Pre-birth';
        }
        const sYr = Math.max(0, Math.floor((sDt.getTime() - dobDt.getTime()) / (365.25 * 86400000)));
        const eYr = Math.max(0, Math.floor((eDt.getTime() - dobDt.getTime()) / (365.25 * 86400000)));
        if (sYr === eYr) {
          return ` • ${isTa ? 'வயது' : 'Age'} ${sYr}`;
        }
        return ` • ${isTa ? 'வயது' : 'Age'} ${sYr}–${eYr}`;
      };

      dashaTable.forEach((d, dIdx) => {
        const bhuktis = d.bhuktis || [];
        const bhChunks = [
          bhuktis.slice(0, 3),
          bhuktis.slice(3, 6),
          bhuktis.slice(6, 9)
        ].filter(c => c.length > 0);
        const mdAgeBadge = formatAgeRange(d.startDate, d.endDate);

        bhChunks.forEach((bhGroup, cIdx) => {
          const isVeryFirstPage = dIdx === 0 && cIdx === 0;
          pages.push({
            key: `sec-13-md${dIdx}-p${cIdx}`,
            render: () => (
              <div className="h-full flex flex-col justify-between">
                <div className="flex flex-col flex-1 min-h-0">
                  <A5SectionBanner
                    num="13"
                    titleEn={`Vimshottari: ${d.lord?.nameEn || ''} Mahadasha (${d.lord?.years || ''} Yrs) & 9 Antaras`}
                    titleTa={`விம்சோத்தரி: ${d.lord?.nameTa || ''} திசை (${d.lord?.years || ''} ஆ) & 9 அந்தரங்கள்`}
                    badge={`${dIdx + 1}/${totalMdCount} (${cIdx + 1}/${bhChunks.length})`}
                    isTa={isTa}
                  />
                  {isVeryFirstPage && (
                    <div className="grid grid-cols-4 gap-1.5 mb-1 text-[10.2px] bg-[#FAF3E0] border border-amber-300 p-1 rounded-sm shrink-0">
                      <div>
                        <span className="text-stone-500 text-[9.5px] block">{isTa ? 'தற்போதைய வயது' : 'Current Age'}</span>
                        <strong className="text-[#7A1A22]">{currentAgeStr}</strong>
                      </div>
                      <div>
                        <span className="text-stone-500 text-[9.5px] block">{isTa ? 'நடப்பு தசை' : 'Current Mahadasha'}</span>
                        <strong className="text-[#7A1A22]">{isTa ? curDasha?.mahadasha?.nameTa : curDasha?.mahadasha?.nameEn}</strong>{' '}
                        <span className="text-[9.5px] text-stone-600">({curDasha?.dashaDaysRemaining ?? curDasha?.daysRemaining ?? '-'} {isTa ? 'நா' : 'd'})</span>
                      </div>
                      <div>
                        <span className="text-stone-500 text-[9.5px] block">{isTa ? 'நடப்பு புக்தி' : 'Current Bhukti'}</span>
                        <strong className="text-[#7A1A22]">{isTa ? curDasha?.bhukti?.nameTa : curDasha?.bhukti?.nameEn}</strong>{' '}
                        <span className="text-[9.5px] text-stone-600 font-mono">{curDasha?.startDate} → {curDasha?.endDate}</span>
                      </div>
                      <div>
                        <span className="text-stone-500 text-[9.5px] block">{isTa ? 'நடப்பு அந்தரம்' : 'Current Antara'}</span>
                        <strong className="text-[#7A1A22]">{isTa ? curDasha?.antara?.nameTa : curDasha?.antara?.nameEn}</strong>{' '}
                        <span className="text-[9.5px] text-stone-600 font-mono">{curDasha?.antaraStartDate} → {curDasha?.antaraEndDate}</span>
                      </div>
                    </div>
                  )}

                  <div className="bg-[#FAF3E0]/70 border border-stone-300 px-1.5 py-0.5 mb-1 flex justify-between items-center text-[11px] font-black text-[#7A1A22] rounded-sm shrink-0">
                    <span>
                      {isTa ? `${d.lord?.nameTa} மகாதிசை` : `${d.lord?.nameEn} Mahadasha`} ({d.lord?.years} {isTa ? 'ஆண்டுகள்' : 'Yrs'})
                      {d.isBirthDasha ? (isTa ? ' • ஜனன தசை' : ' • Birth Dasha') : ''}
                      {d.isOngoingToday ? (isTa ? ' • நடப்பு' : ' • Ongoing') : ''}
                      {mdAgeBadge}
                    </span>
                    <span className="font-mono text-stone-700">{d.startDate} → {d.endDate}</span>
                  </div>

                  <div className="space-y-1 flex-1">
                    {bhGroup.map((b, bi) => {
                      const bName = isTa ? (b.bhuktiLord?.nameTa || b.lord?.nameTa || '---') : (b.bhuktiLord?.nameEn || b.lord?.nameEn || '---');
                      const antaras = b.antaras || [];
                      const bAgeStr = formatAgeRange(b.startDate, b.endDate);
                      return (
                        <div key={bi} className={`border rounded-sm overflow-hidden ${b.isOngoingToday ? 'border-[#7A1A22] bg-amber-50/40' : 'border-stone-400 bg-white'}`}>
                          <div className="bg-[#FAF3E0] border-b border-stone-300 px-1.5 py-[1.5px] flex justify-between items-center text-[10.5px] font-black text-[#7A1A22]">
                            <span>{bName} {isTa ? 'புக்தி' : 'Bhukti'} ({isTa ? b.duration?.textTa : b.duration?.textEn}){bAgeStr}</span>
                            <span className="font-mono text-stone-700 text-[10.2px]">{b.startDate} → {b.endDate}</span>
                          </div>
                          <div className="grid grid-cols-3 divide-x divide-y divide-stone-200 text-[9.2px]">
                            {antaras.map((an, ai) => (
                              <div key={ai} className={`px-1 py-[1.5px] flex justify-between items-center gap-1 ${an.isOngoingToday ? 'bg-amber-100 font-bold' : ''}`}>
                                <span className="font-bold text-[#7A1A22] truncate">{isTa ? an.lord?.nameTa : an.lord?.nameEn}</span>
                                <span className="font-mono text-stone-700 shrink-0">{an.startDate}→{an.endDate}</span>
                              </div>
                            ))}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
                <div className="text-[9.8px] text-stone-600 italic mt-0.5 shrink-0">
                  {isTa ? `ஜனன தசை இருப்பு: ${dashaBal?.textTa || '---'}` : `Birth Balance: ${dashaBal?.textEn || '---'}`}
                </div>
              </div>
            )
          });
        });
      });
    }

    // =========================================================================
    // SECTION 14: SRIPATI BHAVA SPHUTAM & BHAVA SHIFTS
    // =========================================================================
    if (has(14)) {
      const bhavas = horoscope?.sripatiBhavas || [];
      const shifts = horoscope?.bhavaShifts || [];
      pages.push({
        key: 'sec-14',
        render: () => (
          <div className="h-full flex flex-col justify-between">
            <div>
              <A5SectionBanner num="14" titleEn="Sripati Bhava Sphutam & Shifts" titleTa="ஸ்ரீபதி பாவ ஆரம்பம், மத்திமம், முடிவு & மாற்றம்" isTa={isTa} />
              <div className="border border-stone-400 rounded-sm overflow-hidden mb-1.5">
                <table className="w-full border-collapse text-[11.8px]">
                  <thead>
                    <tr className="bg-[#FAF3E0] border-b border-stone-400 text-[#7A1A22] font-black text-left">
                      <th className="py-1 px-1 text-center">{isTa ? 'பாவம்' : 'Bhava'}</th>
                      <th className="py-1 px-1">{isTa ? 'ஆரம்பம்' : 'Start'}</th>
                      <th className="py-1 px-1">{isTa ? 'மத்திமம்' : 'Madhya'}</th>
                      <th className="py-1 px-1">{isTa ? 'முடிவு' : 'End'}</th>
                      <th className="py-1 px-1">{isTa ? 'மத்திம ராசி (அதிபதி)' : 'Sign (Lord)'}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-200">
                    {bhavas.map((b, idx) => (
                      <tr key={idx} className={idx % 2 === 0 ? 'bg-white' : 'bg-stone-50/70'}>
                        <td className="py-0.5 px-1 text-center font-mono font-bold text-[#7A1A22]">{b.bhava || idx + 1}</td>
                        <td className="py-0.5 px-1 font-mono text-[11.2px]">{b.startDMS || '---'}</td>
                        <td className="py-0.5 px-1 font-mono text-[11.2px] font-bold">{b.madhyaDMS || '---'}</td>
                        <td className="py-0.5 px-1 font-mono text-[11.2px]">{b.endDMS || '---'}</td>
                        <td className="py-0.5 px-1 font-semibold">
                          {isTa ? SIGN_NAMES[b.madhyaRasi]?.ta : SIGN_NAMES[b.madhyaRasi]?.en} ({isTa ? PLANET_LORDS_TA[b.madhyaRasi] : PLANET_LORDS_EN[b.madhyaRasi]})
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {shifts.length > 0 && (
                <div className="border border-amber-300 bg-[#FAF3E0]/80 p-1.5 rounded-sm text-[11.5px] space-y-0.5">
                  <div className="font-black text-[#7A1A22]">{isTa ? 'பாவக கிரக மாற்றங்கள் (Rasi → Chalit)' : 'Bhava Chalit Shifts'}</div>
                  {shifts.map((sh, i) => (
                    <div key={i} className="leading-tight text-stone-800">• {isTa ? sh.explanationTa : sh.explanationEn}</div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )
      });
    }

    // =========================================================================
    // SECTION 15: SHADBALA ANALYSIS (7 PLANETS) WITH BAR CHART
    // SECTION 16: COMPLETE BHAVA BALA (ALL 12 HOUSES) WITH CHART
    // =========================================================================
    {
      const sb = horoscope?.shadbala || {};
      const gHeaders = (isTa ? (sb.grahaHeaders || []) : (sb.grahaHeadersEn || sb.grahaHeaders || [])).slice(1);
      const gRows = sb.grahaRows || [];
      const bHeaders = sb.bhavaHeaders || [];
      const bRows = sb.bhavaRows || [];

      if (has(15)) {
        const totalRow = gRows.find(r => /total|மொத்த|rupas|ரூபம்/i.test(String(r.labelEn || r.label || ''))) || gRows[gRows.length - 2] || gRows[gRows.length - 1];
        const sbVals = (totalRow?.vals || []).map(v => parseFloat(String(v).replace(/[^\d.]/g, '')) || 0);
        const maxSb = Math.max(10, ...sbVals);

        pages.push({
          key: 'sec-15',
          render: () => (
            <div className="h-full flex flex-col justify-between gap-1">
              <A5SectionBanner num="15" titleEn="Shadbala Analysis (7 Planets) with Bar Chart" titleTa="ஜாதகத்தில் ஷட்பலம் ஆய்வு (7 கிரகங்கள்) & வரைபடம்" isTa={isTa} />
              <div className="border border-stone-400 rounded-sm overflow-hidden flex-1">
                <table className="w-full border-collapse text-[11px]">
                  <thead>
                    <tr className="bg-[#FAF3E0] border-b border-stone-400 text-[#7A1A22] font-black">
                      <th className="py-1 px-1 text-left">{isTa ? 'பலம் கூறுகள்' : 'Shadbala Component'}</th>
                      {gHeaders.map((h, i) => <th key={i} className="py-1 px-0.5 text-center">{h}</th>)}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-200">
                    {gRows.map((row, idx) => (
                      <tr key={idx} className={idx % 2 === 0 ? 'bg-white' : 'bg-stone-50/70'}>
                        <td className="py-0.5 px-1 font-bold text-[#7A1A22]">{isTa ? row.label : (row.labelEn || row.label)}</td>
                        {(row.vals || []).map((v, j) => (
                          <td key={j} className="py-0.5 px-0.5 text-center font-mono">{v}</td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {/* Shadbala Bar Chart */}
              {gHeaders.length > 0 && sbVals.length > 0 && (
                <div className="border border-amber-300 bg-[#FDFBF7] px-2 py-1 rounded-sm shrink-0">
                  <div className="text-[10.2px] font-black text-[#7A1A22] mb-0.5">{isTa ? 'ஷட்பல ஒப்பீட்டு வரைபடம் (ரூபம்)' : 'Shadbala Strength Bar Chart (Rupas)'}</div>
                  <div className="grid grid-cols-7 gap-1.5 items-end h-[18mm] pt-1">
                    {gHeaders.slice(0, 7).map((h, i) => {
                      const val = sbVals[i] || 0;
                      const pct = Math.max(8, Math.min(100, (val / maxSb) * 100));
                      return (
                        <div key={i} className="flex flex-col items-center justify-end h-full">
                          <span className="text-[9.5px] font-mono font-bold text-stone-700 leading-none mb-0.5">{val.toFixed(1)}</span>
                          <div className="w-full max-w-[18px] bg-gradient-to-t from-[#7A1A22] to-amber-500 rounded-t-[2px]" style={{ height: `${pct}%` }} />
                          <span className="text-[9.8px] font-bold text-[#7A1A22] mt-0.5 truncate max-w-full">{h}</span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          )
        });

      }

      if (has(16) && bRows.length > 0) {
        const bTotalRow = bRows.find(r => /total|மொத்த|rupas|ரூபம்/i.test(String(r.labelEn || r.label || ''))) || bRows[bRows.length - 1];
        const bVals = (bTotalRow?.vals || []).map(v => parseFloat(String(v).replace(/[^\d.]/g, '')) || 0);
        const maxBb = Math.max(10, ...bVals);

        pages.push({
          key: 'sec-16',
          render: () => (
            <div className="h-full flex flex-col justify-between gap-1">
              <A5SectionBanner num="16" titleEn="Complete Bhava Bala (All 12 Houses) with Chart" titleTa="முழுமையான பாவக பலம் (12 வீடுகள்) & வரைபடம்" isTa={isTa} />
              <div className="border border-stone-400 rounded-sm overflow-hidden flex-1">
                <table className="w-full border-collapse text-[10.5px]">
                  <thead>
                    <tr className="bg-[#FAF3E0] border-b border-stone-400 text-[#7A1A22] font-black">
                      <th className="py-1 px-1 text-left">{isTa ? 'பலம்' : 'Component'}</th>
                      {(bHeaders.length ? bHeaders : ['1','2','3','4','5','6','7','8','9','10','11','12']).map((h, i) => (
                        <th key={i} className="py-1 px-0.5 text-center">{String(h).replace(/பாவம்/g, '').trim()}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-200">
                    {bRows.map((row, idx) => (
                      <tr key={idx} className={idx % 2 === 0 ? 'bg-white' : 'bg-stone-50/70'}>
                        <td className="py-0.5 px-1 font-bold text-[#7A1A22]">{isTa ? row.label : (row.labelEn || row.label)}</td>
                        {(row.vals || []).map((v, j) => (
                          <td key={j} className="py-0.5 px-0.5 text-center font-mono">{v}</td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {/* Bhava Bala Bar Chart */}
              {bVals.length > 0 && (
                <div className="border border-amber-300 bg-[#FDFBF7] px-2 py-1 rounded-sm shrink-0">
                  <div className="text-[10.2px] font-black text-[#7A1A22] mb-0.5">{isTa ? '12 பாவக பல வரைபடம்' : '12-House Bhava Bala Strength Chart'}</div>
                  <div className="grid grid-cols-12 gap-1 items-end h-[18mm] pt-1">
                    {bVals.slice(0, 12).map((val, i) => {
                      const pct = Math.max(8, Math.min(100, (val / maxBb) * 100));
                      return (
                        <div key={i} className="flex flex-col items-center justify-end h-full">
                          <span className="text-[9px] font-mono font-bold text-stone-700 leading-none mb-0.5">{val.toFixed(1)}</span>
                          <div className="w-full max-w-[12px] bg-gradient-to-t from-amber-700 to-amber-400 rounded-t-[2px]" style={{ height: `${pct}%` }} />
                          <span className="text-[9.5px] font-bold text-[#7A1A22] mt-0.5">H{i + 1}</span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          )
        });

      }
    }

    // =========================================================================
    // SECTION 17: DASAVARGA & DIGNITY STRENGTH MATRIX
    // SECTION 18: SHODASHAVARGA 16-DIVISION SIGN MATRIX
    // =========================================================================
    {
      const dv = horoscope?.dasavarga || {};
      const headers = isTa ? (dv.grahaHeadersTa || []) : (dv.grahaHeadersEn || []);
      const rows = dv.rows || [];
      const shoda = horoscope?.shodashavarga || [];
      const shodaKeys = ['lagna', 'sun', 'moon', 'mars', 'mercury', 'jupiter', 'venus', 'saturn', 'rahu', 'ketu', 'mandi'];
      if (has(17)) {
        pages.push({
          key: 'sec-17',
          render: () => (
            <div className="h-full flex flex-col">
              <A5SectionBanner num="17" titleEn="Dasavarga & Dignity Strength Matrix" titleTa="கிரகங்களின் தசவர்க்கமும் பலமும்" badge="1/2" isTa={isTa} />
            <div className="border border-stone-400 rounded-sm overflow-hidden flex-1">
              <table className="w-full border-collapse text-[11.2px]">
                <thead>
                  <tr className="bg-[#FAF3E0] border-b border-stone-400 text-[#7A1A22] font-black">
                    <th className="py-1 px-1 text-left">{isTa ? 'வர்க்கம்' : 'Varga'}</th>
                    {headers.map((h, i) => <th key={i} className="py-1 px-0.5 text-center">{h}</th>)}
                    <th className="py-1 px-1 text-center bg-emerald-50 text-emerald-800">{isTa ? 'சுப' : 'Subha'}</th>
                    <th className="py-1 px-1 text-center bg-rose-50 text-rose-800">{isTa ? 'அசுப' : 'Asubha'}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-200">
                  {rows.map((r, idx) => (
                    <tr key={idx} className={idx % 2 === 0 ? 'bg-white' : 'bg-stone-50/70'}>
                      <td className="py-0.5 px-1 font-bold text-[#7A1A22]">{isTa ? r.nameTa : r.nameEn}</td>
                      {(r.dignities || []).map((dg, j) => {
                        const digLabel = isTa
                          ? dg
                          : (dg === 'உ' ? 'Ex' : dg === 'ஆ' ? 'Own' : dg === 'ந' ? 'Fr' : dg === 'ச' ? 'Neu' : dg === 'ப' ? 'En' : dg === 'நீ' ? 'Db' : dg);
                        return (
                          <td key={j} className="py-0.5 px-0.5 text-center font-bold">
                            {digLabel}
                          </td>
                        );
                      })}
                      <td className="py-0.5 px-1 text-center font-mono font-bold text-emerald-700 bg-emerald-50/40">{r.subha}</td>
                      <td className="py-0.5 px-1 text-center font-mono font-bold text-rose-700 bg-rose-50/40">{r.asubha ?? (10 - (Number(r.subha) || 0))}</td>
                    </tr>
                  ))}
                  {dv.subhaTotals && (
                    <tr className="bg-emerald-50 border-t border-stone-400 font-black">
                      <td className="py-1 px-1 text-emerald-900">{isTa ? 'சுப பலம் (Subha)' : 'Subha Points'}</td>
                      {dv.subhaTotals.slice(0, 10).map((t, j) => <td key={j} className="py-1 px-0.5 text-center font-mono text-emerald-800">{t}</td>)}
                      <td colSpan={2} className="py-1 px-1 text-center font-mono text-emerald-900">{dv.grandSubha}</td>
                    </tr>
                  )}
                  {dv.asubhaTotals && (
                    <tr className="bg-rose-50 border-t border-stone-300 font-black">
                      <td className="py-1 px-1 text-rose-900">{isTa ? 'அசுப பலம் (Asubha)' : 'Asubha Points'}</td>
                      {dv.asubhaTotals.slice(0, 10).map((t, j) => <td key={j} className="py-1 px-0.5 text-center font-mono text-rose-800">{t}</td>)}
                      <td colSpan={2} className="py-1 px-1 text-center font-mono text-rose-900">{dv.grandAsubha}</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
          )
        });

        // Page 2 of Section 17: Dasavarga Rasi Placements
        pages.push({
          key: 'sec-17b',
          render: () => (
            <div className="h-full flex flex-col">
              <A5SectionBanner num="17" titleEn="Dasavarga Rasi Placements" titleTa="தசவர்க்க ராசி நிலைகள் (Rasi Placements)" badge="2/2" isTa={isTa} />
              <div className="border border-stone-400 rounded-sm overflow-hidden flex-1">
                <table className="w-full border-collapse text-[11px]">
                  <thead>
                    <tr className="bg-[#FAF3E0] border-b border-stone-400 text-[#7A1A22] font-black">
                      <th className="py-1.5 px-1.5 text-left">{isTa ? 'வர்க்கம்' : 'Varga'}</th>
                      {headers.map((h, i) => <th key={i} className="py-1.5 px-1 text-center">{h}</th>)}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-200">
                    {rows.map((r, idx) => (
                      <tr key={idx} className={idx % 2 === 0 ? 'bg-white' : 'bg-stone-50/70'}>
                        <td className="py-1 px-1.5 font-bold text-[#7A1A22] whitespace-nowrap">{isTa ? r.nameTa : r.nameEn}</td>
                        {(isTa ? (r.signsTa || []) : (r.signsEn || [])).map((sg, j) => (
                          <td key={j} className="py-1 px-1 text-center font-mono font-semibold text-stone-800">
                            <span className="inline-block px-1.5 py-0.5 rounded bg-amber-50/90 border border-amber-200/80 text-[10.5px]">
                              {sg}
                            </span>
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="mt-1 text-[9.5px] text-stone-600 flex justify-between px-0.5">
                <span>{isTa ? '10 வர்க்கங்கள் × 10 கிரக/லக்ன நிலைகள்' : '10 Vargas × 10 Entities (Sun to Lagna)'}</span>
                <span>{isTa ? 'திருக்கணித வர்க்க ராசி அட்டவணை' : 'Thirukanitha Varga Sign Matrix'}</span>
              </div>
            </div>
          )
        });
      }

      if (has(18) && shoda.length > 0) {
        pages.push({
          key: 'sec-18',
          render: () => (
            <div className="h-full flex flex-col">
              <A5SectionBanner num="18" titleEn="Shodashavarga 16-Division Sign Matrix" titleTa="ஷோடசவர்க்க 16 பிரிவு ராசி அட்டவணை" isTa={isTa} />
              <div className="border border-stone-400 rounded-sm overflow-hidden flex-1 min-h-0">
                <table className="w-full border-collapse text-[9px] leading-tight">
                  <thead>
                    <tr className="bg-[#FAF3E0] border-b border-stone-400 text-[#7A1A22] font-black">
                      <th className="py-0.5 px-1 text-left whitespace-nowrap">{isTa ? 'வர்க்கம்' : 'Varga'}</th>
                      <th className="py-0.5 px-1 text-left">{isTa ? 'காரகத்துவம்' : 'Domain'}</th>
                      {shodaKeys.map(k => (
                        <th key={k} className="py-0.5 px-0.5 text-center whitespace-nowrap">{isTa ? PLANET_SHORT_TA[k] : PLANET_SHORT_EN[k]}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-200">
                    {shoda.map((sv, idx) => (
                      <tr key={idx} className={idx % 2 === 0 ? 'bg-white' : 'bg-stone-50/70'}>
                        <td className="py-[1.5px] px-1 font-bold text-[#7A1A22] text-[8.6px] whitespace-nowrap">{isTa ? (sv.nameTa || sv.key) : (sv.nameEn || sv.key)}</td>
                        <td className="py-[1.5px] px-1 text-stone-600 text-[8.4px] leading-[1.15]">{isTa ? (sv.domainTa || '---') : (sv.domainEn || '---')}</td>
                        {shodaKeys.map(k => {
                          const cell = sv.planets?.[k];
                          return (
                            <td key={k} className="py-[1.5px] px-0.5 text-center font-semibold text-[8.6px] whitespace-nowrap">
                              {isTa ? (cell?.signShortTa || '-') : (cell?.signShortEn || '-')}
                            </td>
                          );
                        })}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )
        });

      }
    }

    // =========================================================================
    // SECTION 19: ASHTAKAVARGA & SARVASHTAKAVARGA (337 BINDUS) WITH CHARTS
    // SECTION 20: ASHTAKAVARGA SHODHANA & SHODHYA PINDAS
    // SECTION 21: 12-SIGN TRIKONA & EKADHIPATYA REDUCTIONS
    // =========================================================================
    {
      const av = horoscope?.ashtakavarga || {};
      const sav = av.savPoints || [];
      const bavPlanets = av.bavPlanets || [];
      const shodList = av.shodhana || [];
      const pindas = shodList.length ? shodList : (av.pindas || []);

      if (has(19)) {
        pages.push({
          key: 'sec-19a',
          render: () => (
            <div className="h-full flex flex-col justify-between">
              <div>
                <A5SectionBanner num="19" titleEn="Ashtakavarga & Sarvashtakavarga (337 Bindus)" titleTa="அஷ்டகவர்க்கம் & சர்வாஷ்டகவர்க்கம் (337 பரல்கள்)" badge="1/2" isTa={isTa} />
                <div className="border border-stone-400 rounded-sm overflow-hidden mb-1.5">
                  <table className="w-full border-collapse text-[11.8px]">
                    <thead>
                      <tr className="bg-[#FAF3E0] border-b border-stone-400 text-[#7A1A22] font-black">
                        <th className="py-1 px-1 text-left">{isTa ? 'ராசி' : 'Rasi'}</th>
                        {bavPlanets.map((bp, i) => <th key={i} className="py-1 px-0.5 text-center">{(isTa ? bp.nameTa : bp.nameEn)?.slice(0, 3)}</th>)}
                        <th className="py-1 px-1 text-center bg-amber-100">SAV</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-stone-200">
                      {SIGN_NAMES.map((s, rIdx) => (
                        <tr key={rIdx} className={rIdx % 2 === 0 ? 'bg-white' : 'bg-stone-50/70'}>
                          <td className="py-0.5 px-1 font-bold text-[#7A1A22]">{isTa ? s.shortTa : s.shortEn}</td>
                          {bavPlanets.map((bp, j) => (
                            <td key={j} className="py-0.5 px-0.5 text-center font-mono">{bp.points?.[rIdx] ?? '-'}</td>
                          ))}
                          <td className="py-0.5 px-1 text-center font-mono font-black bg-amber-50/70">{sav[rIdx] ?? '-'}</td>
                        </tr>
                      ))}
                      <tr className="bg-[#FAF3E0] border-t-2 border-stone-400 font-black">
                        <td className="py-1 px-1 text-[#7A1A22]">{isTa ? 'மொத்தம்' : 'Total'}</td>
                        {bavPlanets.map((bp, j) => {
                          const pSum = bp.total ?? (bp.points || []).reduce((acc, v) => acc + (Number(v) || 0), 0);
                          return <td key={j} className="py-1 px-0.5 text-center font-mono text-[#7A1A22]">{pSum}</td>;
                        })}
                        <td className="py-1 px-1 text-center font-mono bg-[#7A1A22] text-amber-100">
                          {sav.reduce((acc, v) => acc + (Number(v) || 0), 0) || 337}
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>
                <div className="grid grid-cols-2 gap-1 text-[11.2px] bg-[#FDFBF7] border border-stone-300 p-1 rounded-sm">
                  <div><strong>{isTa ? 'கேந்திரம் / பணபரம் / அபோக்லிமம்:' : 'Kendra / Panapara / Apoklima:'}</strong> {av.kendram} / {av.panaparam} / {av.apoklimam}</div>
                  <div><strong>{isTa ? 'உபசயம் / திரிகோணம்:' : 'Upachaya / Trikona:'}</strong> {av.upachayam} / {av.trikonam}</div>
                  <div><strong>{isTa ? 'வரவு / செலவு:' : 'Income / Expense (11th/12th):'}</strong> {av.varavinam} / {av.selavinam}</div>
                  <div><strong>{isTa ? 'திசை பலம் (கி/தெ/மே/வ):' : 'Dir (E/S/W/N):'}</strong> {av.east}/{av.south}/{av.west}/{av.north}</div>
                </div>
              </div>
            </div>
          )
        });

        // Page 2 of Section 19: SAV 337 Rasi Grid Chart + 12-Sign SAV Bar Chart
        const maxSav = Math.max(40, ...sav.map(x => Number(x) || 0));
        pages.push({
          key: 'sec-19b',
          render: () => (
            <div className="h-full flex flex-col justify-between gap-1.5">
              <A5SectionBanner num="19" titleEn="Sarvashtakavarga (SAV 337) Rasi & Bar Charts" titleTa="சர்வாஷ்டகவர்க்கம் (SAV 337) சக்கர & வரைபடம்" badge="2/2" isTa={isTa} />
              <div className="grid grid-cols-12 gap-2 flex-1 items-center">
                <div className="col-span-6 border border-[#7A1A22] bg-white flex flex-col rounded-[2px] overflow-hidden h-[82mm]">
                  <div className="bg-[#7A1A22] text-amber-100 text-[13px] font-bold text-center py-[3px] tracking-wide uppercase">
                    {isTa ? 'சர்வாஷ்டகவர்க்கம் (SAV 337)' : 'Sarvashtakavarga (SAV 337)'}
                  </div>
                  <div className="grid grid-cols-4 grid-rows-4 flex-1 relative">
                    {SOUTH_INDIAN_CELLS.map((cell) => {
                      const pts = sav[cell.rasi] ?? '-';
                      const isLagna = cell.rasi === lagnaRasi;
                      const sign = SIGN_NAMES[cell.rasi];
                      return (
                        <div
                          key={cell.rasi}
                          style={{ gridRowStart: cell.row + 1, gridColumnStart: cell.col + 1 }}
                          className={`border border-stone-300 p-1 flex flex-col justify-between items-center ${isLagna ? 'bg-amber-50' : 'bg-white'}`}
                        >
                          <span className="text-[10.8px] text-stone-500 self-start">{isTa ? sign?.shortTa : sign?.shortEn}</span>
                          <span className={`text-[16.5px] font-black my-auto ${Number(pts) >= 28 ? 'text-emerald-700' : 'text-[#7A1A22]'}`}>{pts}</span>
                        </div>
                      );
                    })}
                    <div
                      style={{ gridRowStart: 2, gridRowEnd: 4, gridColumnStart: 2, gridColumnEnd: 4 }}
                      className="border border-stone-300 bg-[#FDF9F0] flex flex-col items-center justify-center p-1 text-center"
                    >
                      <span className="text-[13px] font-black text-[#7A1A22]">SAV</span>
                      <span className="text-[19px] font-black text-amber-800">{av.grandTotal || 337}</span>
                      <span className="text-[10.8px] text-stone-600">{isTa ? 'மொத்த பரல்கள்' : 'Total Bindus'}</span>
                    </div>
                  </div>
                </div>
                <div className="col-span-6 border border-amber-300 bg-[#FDFBF7] p-2 rounded-sm h-[82mm] flex flex-col justify-between">
                  <div className="text-[11.8px] font-black text-[#7A1A22] border-b border-amber-200 pb-0.5">
                    {isTa ? '12 ராசி பரல் ஒப்பீடு (28+ சுபம்)' : '12-Rasi Bindu Distribution (28+ Strong)'}
                  </div>
                  <div className="space-y-1 flex-1 flex flex-col justify-center">
                    {SIGN_NAMES.map((s, rIdx) => {
                      const val = Number(sav[rIdx]) || 0;
                      const pct = Math.max(5, Math.min(100, (val / maxSav) * 100));
                      return (
                        <div key={rIdx} className="flex items-center gap-1.5 text-[10.2px]">
                          <span className="w-8 font-bold text-[#7A1A22] shrink-0">{isTa ? s.shortTa : s.shortEn}</span>
                          <div className="flex-1 bg-stone-200 h-2.5 rounded-xs overflow-hidden">
                            <div
                              className={`h-full ${val >= 28 ? 'bg-emerald-600' : 'bg-[#7A1A22]'}`}
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                          <span className="w-5 font-mono font-bold text-right shrink-0">{val}</span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          )
        });

      }

      if (has(20) && pindas.length > 0) {
        const grahasOnly = pindas.filter((s) => (s.key || s.id) !== 'lagna');
        pages.push({
          key: 'sec-20',
          render: () => (
            <div className="h-full flex flex-col justify-between overflow-hidden">
              <div>
                <A5SectionBanner num="20" titleEn="Ashtakavarga Shodhana & Shodhya Pindas" titleTa="அஷ்டவர்க்கச் சோதனை & சோத்ய பிண்டம்" isTa={isTa} />
                <div className="border border-stone-400 rounded-sm overflow-hidden mb-1.5">
                  <table className="w-full border-collapse text-[10.5px]">
                    <thead>
                      <tr className="bg-[#FAF3E0] border-b border-stone-400 text-[#7A1A22] font-black text-left">
                        <th className="py-[1.5px] px-1">{isTa ? 'கிரகம்' : 'Planet'}</th>
                        <th className="py-[1.5px] px-1 text-center">{isTa ? 'மூல பரல்' : 'Raw BAV'}</th>
                        <th className="py-[1.5px] px-1 text-center">{isTa ? 'திரிகோண' : 'Trikona'}</th>
                        <th className="py-[1.5px] px-1 text-center">{isTa ? 'சோதித்த' : 'Shodhita'}</th>
                        <th className="py-[1.5px] px-1 text-center">{isTa ? 'ராசி பிண்டம்' : 'Rasi P'}</th>
                        <th className="py-[1.5px] px-1 text-center">{isTa ? 'கிரக பிண்டம்' : 'Graha P'}</th>
                        <th className="py-[1.5px] px-1 text-center bg-amber-100">{isTa ? 'சோத்திய பிண்டம்' : 'Shodhya'}</th>
                        <th className="py-[1.5px] px-1">{isTa ? 'முக்கிய காரகத்துவம்' : 'Primary Domain'}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-stone-200">
                      {pindas.map((pd, i) => (
                        <tr key={i} className={i % 2 === 0 ? 'bg-white' : 'bg-stone-50/70'}>
                          <td className="py-[1px] px-1 font-bold text-[#7A1A22] whitespace-nowrap">{isTa ? pd.nameTa : pd.nameEn}</td>
                          <td className="py-[1px] px-1 text-center font-mono">{pd.rawTotal}</td>
                          <td className="py-[1px] px-1 text-center font-mono">{pd.trikonaTotal}</td>
                          <td className="py-[1px] px-1 text-center font-mono font-bold text-emerald-700">{pd.ekadhipatyaTotal}</td>
                          <td className="py-[1px] px-1 text-center font-mono">{pd.rasiPinda}</td>
                          <td className="py-[1px] px-1 text-center font-mono">{pd.grahaPinda}</td>
                          <td className="py-[1px] px-1 text-center font-mono font-black bg-amber-50 text-[#7A1A22]">{pd.shodhyaPinda}</td>
                          <td className="py-[1.5px] px-1 text-[9.5px] text-stone-700 leading-[1.18]">{isTa ? (pd.domainTa || '-') : (pd.domainEn || '-')}</td>
                        </tr>
                      ))}
                      <tr className="bg-[#FAF3E0] border-t-2 border-stone-400 font-black text-[#7A1A22]">
                        <td className="py-[1.5px] px-1 whitespace-nowrap">{isTa ? '7 கிரகங்களின் கூடுதல்' : '7 Grahas Total'}</td>
                        <td className="py-[1.5px] px-1 text-center font-mono">{grahasOnly.reduce((s, x) => s + (Number(x.rawTotal) || 0), 0)}</td>
                        <td className="py-[1.5px] px-1 text-center font-mono">{grahasOnly.reduce((s, x) => s + (Number(x.trikonaTotal) || 0), 0)}</td>
                        <td className="py-[1.5px] px-1 text-center font-mono text-emerald-800">{grahasOnly.reduce((s, x) => s + (Number(x.ekadhipatyaTotal) || 0), 0)}</td>
                        <td className="py-[1.5px] px-1 text-center font-mono">{grahasOnly.reduce((s, x) => s + (Number(x.rasiPinda) || 0), 0)}</td>
                        <td className="py-[1.5px] px-1 text-center font-mono">{grahasOnly.reduce((s, x) => s + (Number(x.grahaPinda) || 0), 0)}</td>
                        <td className="py-[1.5px] px-1 text-center font-mono bg-[#7A1A22] text-amber-100">{grahasOnly.reduce((s, x) => s + (Number(x.shodhyaPinda) || 0), 0)}</td>
                        <td className="py-[1.5px] px-1 text-[9.5px] text-stone-600">{isTa ? '337 பரல்களின் தூய பிண்ட பலம்' : 'Purified Potency of 337 Bindus'}</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
                <div className="border border-amber-300 bg-[#FAF3E0]/60 px-2.5 py-1.5 rounded-sm text-[10px] text-stone-700 leading-snug">
                  <strong className="text-[#7A1A22]">{isTa ? 'சோத்திய பிண்ட சூத்திரம்:' : 'Shodhya Pinda Formula:'}</strong>{' '}
                  {isTa
                    ? 'திரிகோண சோதனை + ஏகாதிபத்திய சோதனைக்குப் பின் கிடைக்கும் பரல்களை ராசி குணகம் (ராசி பிண்டம்) மற்றும் கிரக குணகம் (கிரக பிண்டம்) ஆகியவற்றுடன் பெருக்கிக் கூட்டினால் சோத்திய பிண்டம் கிடைக்கும்.'
                    : 'After Trikona & Ekadhipatya reductions, multiplying remaining bindus by Rasi Multipliers (Rasi Pinda) and Planet Multipliers (Graha Pinda) yields each planet’s Shodhya Pinda.'}
                </div>
              </div>
            </div>
          )
        });

        if (shodList.length > 0) {
          pages.push({
            key: 'sec-20-insights',
            render: () => (
              <div className="h-full flex flex-col justify-between overflow-hidden">
                <div>
                  <A5SectionBanner
                    num="20"
                    titleEn="Shodhya Pinda Astrological Insights & Transit Rules"
                    titleTa="சோத்திய பிண்ட பலன் & கோசார விதி"
                    badge={isTa ? 'பகுதி 2 / 2' : 'PART 2 / 2'}
                    isTa={isTa}
                  />
                  <div className="grid grid-cols-2 gap-2">
                    {shodList.map((sh, i) => (
                      <div
                        key={i}
                        className="border border-amber-300/80 bg-[#FAF3E0]/55 px-2.5 py-1.5 rounded-sm leading-[1.28]"
                      >
                        <div className="font-black text-[#7A1A22] text-[10.5px] mb-0.5 flex items-center justify-between">
                          <span>{isTa ? sh.nameTa : sh.nameEn}</span>
                          <span className="font-mono text-[10px] bg-amber-100 px-1.5 py-[0.5px] rounded text-[#7A1A22]">
                            {sh.shodhyaPinda}
                          </span>
                        </div>
                        <div className={`${isTa ? 'text-[9.6px]' : 'text-[10px]'} text-stone-800`}>
                          {isTa ? sh.insightTa : sh.insightEn}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )
          });
        }

      }

      if (has(21) && shodList.length > 0) {
        const chunks21 = [];
        for (let i = 0; i < shodList.length; i += 3) {
          chunks21.push(shodList.slice(i, i + 3));
        }
        const renderReductionChunk = (chunk, pageKey, badgeStr) => ({
          key: pageKey,
          render: () => (
            <div className="h-full flex flex-col">
              <A5SectionBanner num="21" titleEn="12-Sign Step-by-Step Reduction Breakdown" titleTa="12 ராசி அஷ்டவர்க்க சோதனைப் படிகள்" badge={badgeStr} isTa={isTa} />
              <div className="space-y-1 flex-1">
                {chunk.map((sh, idx) => (
                  <div key={idx} className="border border-stone-400 rounded-sm overflow-hidden">
                    <div className="bg-[#FAF3E0] border-b border-stone-300 px-1.5 py-[1px] flex justify-between items-center text-[10px]">
                      <span className="font-black text-[#7A1A22]">{isTa ? sh.nameTa : sh.nameEn}</span>
                      <span className="font-mono font-bold text-stone-700">
                        {isTa ? `ராசி: ${sh.rasiPinda} • கிரக: ${sh.grahaPinda} • சோத்திய: ${sh.shodhyaPinda}` : `Rasi Pinda: ${sh.rasiPinda} • Graha Pinda: ${sh.grahaPinda} • Shodhya: ${sh.shodhyaPinda}`}
                      </span>
                    </div>
                    <table className="w-full border-collapse text-[9.2px] text-center">
                      <thead>
                        <tr className="bg-stone-50 border-b border-stone-300 text-[#7A1A22] font-bold">
                          <th className="py-[1px] px-1 text-left w-28">{isTa ? 'படிநிலை' : 'Step'}</th>
                          {SIGN_NAMES.map((s, si) => (
                            <th key={si} className="py-[1px] px-0.5">{isTa ? s.shortTa : s.shortEn}</th>
                          ))}
                          <th className="py-[1px] px-1 bg-amber-50">{isTa ? 'மொத்தம்' : 'Total'}</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-stone-200 font-mono">
                        <tr className="bg-white">
                          <td className="py-[1px] px-1 text-left font-sans font-bold text-stone-800">{isTa ? '1. மூல பரல்' : '1. Raw Bindus'}</td>
                          {(sh.rawPoints || []).map((v, si) => <td key={si} className="py-[1px] px-0.5">{v}</td>)}
                          <td className="py-[1px] px-1 font-bold bg-amber-50/50">{sh.rawTotal}</td>
                        </tr>
                        <tr className="bg-stone-50/50">
                          <td className="py-[1px] px-1 text-left font-sans font-bold text-stone-700">{isTa ? '2. திரிகோண சோதனை' : '2. Trikona'}</td>
                          {(sh.trikona || []).map((v, si) => <td key={si} className="py-[1px] px-0.5">{v}</td>)}
                          <td className="py-[1px] px-1 font-bold bg-amber-50/50">{sh.trikonaTotal}</td>
                        </tr>
                        <tr className="bg-emerald-50/50">
                          <td className="py-[1px] px-1 text-left font-sans font-bold text-emerald-800">{isTa ? '3. சோதித்த பரல்' : '3. Shodhita'}</td>
                          {(sh.ekadhipatya || []).map((v, si) => <td key={si} className="py-[1px] px-0.5 font-bold text-emerald-800">{v}</td>)}
                          <td className="py-[1px] px-1 font-black text-emerald-900 bg-emerald-100/60">{sh.ekadhipatyaTotal}</td>
                        </tr>
                        <tr className="bg-white">
                          <td className="py-[1px] px-1 text-left font-sans font-bold text-stone-600">{isTa ? '4. ராசி பெருக்கல்' : '4. Rasi × Gunaka'}</td>
                          {(sh.rasiProducts || []).map((v, si) => <td key={si} className="py-[1px] px-0.5">{v}</td>)}
                          <td className="py-[1px] px-1 font-bold bg-amber-50/50">{sh.rasiPinda}</td>
                        </tr>
                      </tbody>
                    </table>
                  </div>
                ))}
              </div>
            </div>
          )
        });
        chunks21.forEach((chk, ci) => {
          pages.push(renderReductionChunk(chk, `sec-21-${ci}`, chunks21.length > 1 ? `${ci + 1}/${chunks21.length}` : ''));
        });
      }
    }

    // =========================================================================
    // SECTION 22: BIRTH DATE PLANETARY HORAS (ORAI)
    // =========================================================================
    if (has(22)) {
      const orai = horoscope?.orai || {};
      const bh = orai?.birthHora || {};
      const liveH = orai?.currentLiveHora || {};
      const bSun = orai?.birthSunriseSunset || {};
      const tSun = orai?.todaySunriseSunset || {};

      const renderHoraPage = (list, keySuffix, badgeStr, subTitleEn, subTitleTa, includeBirthBanner) => ({
        key: `sec-22-${keySuffix}`,
        render: () => (
          <div className="h-full flex flex-col">
            <A5SectionBanner
              num="22"
              titleEn={`Birth Date Planetary Horas — ${subTitleEn}`}
              titleTa={`ஜனன தின ஹோரை — ${subTitleTa}`}
              badge={badgeStr}
              isTa={isTa}
            />
            {includeBirthBanner && (
              <div className="border border-amber-300 bg-[#FAF3E0] p-1.5 rounded-sm mb-1.5 text-[11.2px]">
                <div className="flex justify-between font-black text-[#7A1A22]">
                  <span>{isTa ? 'ஜனன ஹோரை:' : 'Birth Hora:'} {isTa ? bh.nameTa : bh.nameEn} ({bh.timeText})</span>
                  <span className="font-mono">{bSun.sunriseFormatted} – {bSun.sunsetFormatted}</span>
                </div>
                <div className="text-stone-700">
                  <strong>{isTa ? 'தன்மை:' : 'Nature:'}</strong> {isTa ? bh.natureTa : bh.natureEn}
                  {bSun.dinamanaFormatted ? ` • ${isTa ? 'தினமானம்' : 'Day'}: ${bSun.dinamanaFormatted}` : ''}
                </div>
                <div className="text-stone-800 leading-tight"><strong>{isTa ? 'உகந்தது:' : 'Suitable:'}</strong> {isTa ? bh.info?.suitableTa : bh.info?.suitableEn}</div>
              </div>
            )}
            <div className="border border-stone-400 rounded-sm overflow-hidden flex-1">
              <table className="w-full border-collapse text-[10.2px] leading-tight">
                <thead>
                  <tr className="bg-[#FAF3E0] border-b border-stone-400 text-[#7A1A22] font-black text-left">
                    <th className="py-1 px-1 w-5 text-center">#</th>
                    <th className="py-1 px-1 whitespace-nowrap">{isTa ? 'காலம் (Time)' : 'Time Range'}</th>
                    <th className="py-1 px-1 whitespace-nowrap">{isTa ? 'ஹோராதிபதி' : 'Hora Lord'}</th>
                    <th className="py-1 px-1 whitespace-nowrap">{isTa ? 'தன்மை (Nature)' : 'Nature'}</th>
                    <th className="py-1 px-1">{isTa ? 'உகந்த நற்செயல்கள் (Best Activities)' : 'Recommended Tasks'}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-200">
                  {list.map((hr, i) => (
                    <tr key={i} className={i % 2 === 0 ? 'bg-white' : 'bg-stone-50/70'}>
                      <td className="py-1 px-1 text-center font-mono font-bold">{hr.num}</td>
                      <td className="py-1 px-1 font-mono whitespace-nowrap">{hr.startFormatted}–{hr.endFormatted}</td>
                      <td className="py-1 px-1 font-bold text-[#7A1A22] whitespace-nowrap">{isTa ? hr.info?.ta : hr.info?.en}</td>
                      <td className="py-1 px-1 font-semibold whitespace-nowrap">{isTa ? (hr.info?.natureTa || '-') : (hr.info?.natureEn || '-')}</td>
                      <td className="py-1 px-1 text-stone-700 leading-tight">{isTa ? (hr.info?.suitableTa || '-') : (hr.info?.suitableEn || '-')}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )
      });

      const dayHoras = orai.birthDayHoras || [];
      const nightHoras = orai.birthNightHoras || [];
      pages.push(renderHoraPage(dayHoras.slice(0, 4), 'day-1', '1/6', 'Day Horas (1–4)', 'பகல் ஹோரைகள் (1–4)', true));
      pages.push(renderHoraPage(dayHoras.slice(4, 8), 'day-2', '2/6', 'Day Horas (5–8)', 'பகல் ஹோரைகள் (5–8)', false));
      pages.push(renderHoraPage(dayHoras.slice(8), 'day-3', '3/6', 'Day Horas (9–12)', 'பகல் ஹோரைகள் (9–12)', false));
      pages.push(renderHoraPage(nightHoras.slice(0, 4), 'night-1', '4/6', 'Night Horas (1–4)', 'இரவு ஹோரைகள் (1–4)', false));
      pages.push(renderHoraPage(nightHoras.slice(4, 8), 'night-2', '5/6', 'Night Horas (5–8)', 'இரவு ஹோரைகள் (5–8)', false));
      pages.push(renderHoraPage(nightHoras.slice(8), 'night-3', '6/6', 'Night Horas (9–12)', 'இரவு ஹோரைகள் (9–12)', false));
    }

    // =========================================================================
    // SECTION 23: UPAGRAHAS CHART & GULIKADI FIVE
    // SECTION 24: DHUMADI FIVE SOLAR UPAGRAHAS
    // =========================================================================
    {
      const up = horoscope?.upagrahas || {};
      const gulikaadi = up.gulikaadi || [];
      const dhumadi = up.dhumadi || [];
      if (has(23)) {
        pages.push({
          key: 'sec-23',
          render: () => (
            <div className="h-full flex flex-col justify-between">
              <div>
                <A5SectionBanner num="23" titleEn="Upagrahas Chart & Gulikadi Five" titleTa="உபகிரக சக்கரம் & குளிகாதி ஐவர்" isTa={isTa} />
              <div className="grid grid-cols-12 gap-2 mb-1 items-center">
                <div className="col-span-6 flex justify-center">
                  {renderChart(isTa ? 'உபகிரக சக்கரம்' : 'Upagrahas Chart', 'Upagrahas', lagnaRasi, 'w-[68mm] h-[54mm]', true)}
                </div>
                <div className="col-span-6 border border-amber-300 bg-[#FAF3E0]/80 p-1.5 rounded-sm text-[10.5px] leading-snug space-y-1">
                  <div className="font-black text-[#7A1A22]">{isTa ? 'குளிகாதி கணித விதி' : 'Gulikadi Parashara & Kalidasa Rule'}</div>
                  <div className="text-stone-700">
                    {(isTa ? up.verificationRule?.textTa : up.verificationRule?.textEn) ||
                      up.verificationRule?.formulaTa ||
                      (isTa
                        ? 'பகல் / இரவு 8 யாமங்களாகப் பிரித்து பராசரர் (ஆரம்பம்) மற்றும் காளிதாசர் (முடிவு) முறையில் கணக்கிடப்படுகிறது.'
                        : 'Day & Night divided into 8 equal parts; Parashara takes slot start, Kalidasa takes slot end.')}
                  </div>
                </div>
              </div>
              <div className="border border-stone-400 rounded-sm overflow-hidden">
                <table className="w-full border-collapse text-[9.5px]">
                  <thead>
                    <tr className="bg-[#FAF3E0] border-b border-stone-400 text-[#7A1A22] font-bold text-left">
                      <th className="py-1 px-1">{isTa ? 'உபகிரகம்' : 'Upagraha'}</th>
                      <th className="py-1 px-1 text-center">{isTa ? 'அதிபதி' : 'Ruling Planet'}</th>
                      <th className="py-1 px-1">{isTa ? 'கண்ட நேரம்' : 'Khanda Period (Start → End)'}</th>
                      <th className="py-1 px-1">{isTa ? 'பராசரர் முறை (ஆரம்பம்)' : 'Parashara Method (Start)'}</th>
                      <th className="py-1 px-1">{isTa ? 'காளிதாசர் முறை (முடிவு)' : 'Kalidasa Method (End)'}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-200">
                    {gulikaadi.map((g, i) => (
                      <tr key={i} className={i % 2 === 0 ? 'bg-white' : 'bg-stone-50/70'}>
                        <td className="py-[2px] px-1 font-bold text-[#7A1A22] leading-tight">
                          {isTa ? g.nameTa : g.nameEn}
                          {g.slotNum != null && (
                            <span className="block font-normal text-[8.5px] text-stone-500">
                              {isTa ? `கண்டம் #${g.slotNum}` : `Khanda #${g.slotNum}`}
                            </span>
                          )}
                        </td>
                        <td className="py-[2px] px-1 text-center font-semibold text-amber-900">
                          {isTa ? g.lordTa : g.lordEn}
                        </td>
                        <td className="py-[2px] px-1 font-mono text-[8.8px] leading-tight whitespace-nowrap">
                          <span className="text-emerald-700 font-semibold">{g.startTime}</span>
                          <span className="text-stone-400 mx-0.5">→</span>
                          <span className="text-rose-700 font-semibold">{g.endTime}</span>
                        </td>
                        <td className="py-[2px] px-1 leading-tight">
                          <div className="font-semibold text-stone-800">
                            {isTa ? g.parashara?.rasiTa : g.parashara?.rasiEn}{' '}
                            <span className="font-mono text-[8.8px] text-[#7A1A22]">{g.parashara?.degDMS}</span>
                          </div>
                          <div className="text-[8.5px] text-stone-600">
                            {isTa ? g.parashara?.nakTa : g.parashara?.nakEn}{' '}
                            {g.parashara?.pada ? (isTa ? `பாதம் ${g.parashara.pada}` : `Pada ${g.parashara.pada}`) : ''}
                          </div>
                        </td>
                        <td className="py-[2px] px-1 leading-tight">
                          <div className="font-semibold text-stone-800">
                            {isTa ? g.kalidasa?.rasiTa : g.kalidasa?.rasiEn}{' '}
                            <span className="font-mono text-[8.8px] text-[#7A1A22]">{g.kalidasa?.degDMS}</span>
                          </div>
                          <div className="text-[8.5px] text-stone-600">
                            {isTa ? g.kalidasa?.nakTa : g.kalidasa?.nakEn}{' '}
                            {g.kalidasa?.pada ? (isTa ? `பாதம் ${g.kalidasa.pada}` : `Pada ${g.kalidasa.pada}`) : ''}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
          )
        });

      }

      if (has(24) && dhumadi.length > 0) {
        pages.push({
          key: 'sec-24',
          render: () => (
            <div className="h-full flex flex-col">
              <A5SectionBanner num="24" titleEn="Dhumadi Five Solar Upagrahas" titleTa="தூமாதி ஐவர் உபகிரக விபரங்கள்" isTa={isTa} />
              <div className="border border-stone-400 rounded-sm overflow-hidden flex-1">
                <table className="w-full border-collapse text-[11.8px]">
                  <thead>
                    <tr className="bg-[#FAF3E0] border-b border-stone-400 text-[#7A1A22] font-bold text-left">
                      <th className="py-1.5 px-1.5">{isTa ? 'உபகிரகம்' : 'Upagraha'}</th>
                      <th className="py-1.5 px-1">{isTa ? 'கணித சூத்திரம்' : 'Formula'}</th>
                      <th className="py-1.5 px-1">{isTa ? 'ராசி & பாகை' : 'Rasi & Deg'}</th>
                      <th className="py-1.5 px-1">{isTa ? 'நட்சத்திரம்' : 'Nakshatra'}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-200">
                    {dhumadi.map((dm, i) => (
                      <tr key={i} className={i % 2 === 0 ? 'bg-white' : 'bg-stone-50/70'}>
                        <td className="py-1.5 px-1.5 font-bold text-[#7A1A22]">
                          {isTa ? dm.nameTa : dm.nameEn}
                          <span className="block text-[10.8px] text-stone-500">{isTa ? dm.lordTa : dm.lordEn}</span>
                        </td>
                        <td className="py-1.5 px-1 text-stone-700 leading-tight">{isTa ? dm.formulaTa : dm.formulaEn}</td>
                        <td className="py-1.5 px-1 font-semibold">{isTa ? dm.rasiTa : dm.rasiEn} <span className="font-mono text-[10.8px]">{dm.degDMS}</span></td>
                        <td className="py-1.5 px-1">{isTa ? dm.nakTa : dm.nakEn} ({dm.pada})</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )
        });

      }
    }

    // =========================================================================
    // SECTION 25: SPECIAL LAGNAS & AUSPICIOUS SPHUTAS
    // SECTION 26: SENSITIVE & KARMIC POINTS
    // =========================================================================
    {
      const sp = horoscope?.specialLagnas || {};
      const page12List = [...toArr(sp.specialLagnas), ...toArr(sp.auspiciousSphutas)];
      const page12Karmic = toArr(sp.karmicPoints);

      if (has(25) && page12List.length > 0) {
        const spChunks = [page12List.slice(0, 6), page12List.slice(6)].filter((c) => c.length > 0);
        spChunks.forEach((spSlice, spIdx) => {
          pages.push({
            key: `sec-25-${spIdx}`,
            render: () => (
              <div className="h-full flex flex-col">
                <A5SectionBanner num="25" titleEn="Special Lagnas & Auspicious Sphutas" titleTa="சிறப்பு லக்னங்கள் & சுப ஸ்புடங்கள்" badge={spChunks.length > 1 ? `${spIdx + 1}/${spChunks.length}` : ''} isTa={isTa} />
                <div className="border border-stone-400 rounded-sm overflow-hidden flex-1">
                  <table className="w-full border-collapse text-[10.5px] leading-tight">
                    <thead>
                      <tr className="bg-[#FAF3E0] border-b border-stone-400 text-[#7A1A22] font-black text-left">
                        <th className="py-1 px-1">{isTa ? 'ஸ்புடம் / லக்னம்' : 'Special Point'}</th>
                        <th className="py-1 px-1">{isTa ? 'அதிபதி' : 'Lord'}</th>
                        <th className="py-1 px-1">{isTa ? 'ராசி & பாகை' : 'Rasi & Deg'}</th>
                        <th className="py-1 px-1">{isTa ? 'நட்சத்திரம்' : 'Nakshatra'}</th>
                        <th className="py-1 px-1">{isTa ? 'முக்கியத்துவம் & பலன்கள்' : 'Significance & Effects'}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-stone-200">
                      {spSlice.map((item, i) => {
                        const rasiStr = isTa
                          ? (item.rasiTa || item.planetTa || (item.subhaBalam ? `சுப: ${item.subhaBalam}` : '---'))
                          : (item.rasiEn || item.planetEn || (item.subhaBalam ? `Subha: ${item.subhaBalam}` : '---'));
                        const rawDeg = isTa ? (item.degDMSTa || item.degDMS || '') : (item.degDMSEn || item.degDMS || '');
                        const degStr = rawDeg && rasiStr && rawDeg.toLowerCase().startsWith(String(rasiStr).toLowerCase())
                          ? rawDeg.slice(String(rasiStr).length).trim()
                          : rawDeg;
                        return (
                          <tr key={i} className={i % 2 === 0 ? 'bg-white' : 'bg-stone-50/70'}>
                            <td className="py-1 px-1 font-bold text-[#7A1A22] whitespace-nowrap">
                              {isTa ? (item.nameTa || item.labelTa || item.id) : (item.nameEn || item.labelEn || item.id)}
                            </td>
                            <td className="py-1 px-1 font-semibold whitespace-nowrap">
                              {isTa ? (item.lordTa || '-') : (item.lordEn || '-')}
                            </td>
                            <td className="py-1 px-1 whitespace-nowrap">
                              <span className="font-semibold">{rasiStr}</span>{' '}
                              {degStr && <span className="font-mono text-[9.5px] text-stone-700">{degStr}</span>}
                            </td>
                            <td className="py-1 px-1 whitespace-nowrap">
                              {item.nakTa || item.nakEn
                                ? `${isTa ? item.nakTa : item.nakEn}${item.pada ? ` (${item.pada})` : ''}`
                                : '-'}
                            </td>
                            <td className="py-1 px-1 text-stone-700 leading-snug text-[10px]">
                              {isTa ? (item.purposeTa || item.notesTa || item.ratioTa || '---') : (item.purposeEn || item.notesEn || item.ratioEn || '---')}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            )
          });
        });
      }

      if (has(26) && page12Karmic.length > 0) {
        pages.push({
          key: 'sec-26',
          render: () => (
            <div className="h-full flex flex-col">
              <A5SectionBanner num="26" titleEn="Sensitive & Karmic Points (Mrityu, 64th Navamsha, 22nd Drekkana)" titleTa="நுட்ப கர்ம புள்ளிகள் (64-ம் நவாம்சம், 22-ம் திரேக்காணம், மிருத்யு பாகை)" isTa={isTa} />
              <div className="border border-stone-400 rounded-sm overflow-hidden flex-1">
                <table className="w-full border-collapse text-[11.8px]">
                  <thead>
                    <tr className="bg-[#FAF3E0] border-b border-stone-400 text-[#7A1A22] font-black text-left">
                      <th className="py-1 px-1.5">{isTa ? 'புள்ளி' : 'Point'}</th>
                      <th className="py-1 px-1">{isTa ? 'ராசி / கிரகம்' : 'Sign / Planets'}</th>
                      <th className="py-1 px-1">{isTa ? 'பலன் / குறிப்பு' : 'Significance'}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-200">
                    {page12Karmic.map((kp, i) => (
                      <tr key={i} className={i % 2 === 0 ? 'bg-white' : 'bg-stone-50/70'}>
                        <td className="py-1 px-1.5 font-bold text-[#7A1A22]">{isTa ? (kp.nameTa || kp.labelTa || kp.titleTa || kp.id) : (kp.nameEn || kp.labelEn || kp.titleEn || kp.id)}</td>
                        <td className="py-1 px-1 font-semibold">
                          {isTa ? (kp.rasiTa || kp.planetTa || kp.planetsTa || kp.valueTa || '---') : (kp.rasiEn || kp.planetEn || kp.planetsEn || kp.valueEn || '---')}
                          {(kp.lordTa || kp.lordEn) && <span className="block text-[12px] text-stone-500">{isTa ? `அதிபதி: ${kp.lordTa}` : `Lord: ${kp.lordEn}`}</span>}
                        </td>
                        <td className="py-1 px-1 text-stone-700 leading-tight">{isTa ? (kp.notesTa || kp.descTa || kp.noteTa || kp.nakTa || '---') : (kp.notesEn || kp.descEn || kp.noteEn || kp.nakEn || '---')}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )
        });

      }
    }

    // =========================================================================
    // SECTION 27: NAISARGIKA & TATKALIKA FRIENDSHIPS
    // SECTION 28: PANCHADHA MAITRI (5-FOLD COMBINED RELATIONSHIPS)
    // SECTION 29: PLANETARY AVASTHAS & MANDALA STATES
    // =========================================================================
    {
      const rel = horoscope?.planetaryRelationshipsAndAvasthas || {};
      const naisargika = rel.naisargikaList || [];
      const tatkalika = rel.tatkalikaData || [];
      const panchadha = rel.panchadhaData || [];
      const avasthas = rel.avasthasData || [];

      if (has(27)) {
        pages.push({
          key: 'sec-27a',
          render: () => (
            <div className="h-full flex flex-col">
              <A5SectionBanner num="27" titleEn="Naisargika (Natural) Friendships & Dignities" titleTa="நைசர்கிக (நிலையான) நட்பு & கிரக நிலைகள்" badge="1/2" isTa={isTa} />
              <div className="border border-stone-400 rounded-sm overflow-hidden flex-1">
                <table className="w-full border-collapse text-[10px] leading-tight">
                  <thead>
                    <tr className="bg-[#FAF3E0] border-b border-stone-400 text-[#7A1A22] font-bold text-left">
                      <th className="py-1 px-1">{isTa ? 'கிரகம்' : 'Planet'}</th>
                      <th className="py-1 px-1">{isTa ? 'மூலத்திரிகோணம்' : 'Moolatrikona'}</th>
                      <th className="py-1 px-1">{isTa ? 'உச்ச வீடு' : 'Exaltation'}</th>
                      <th className="py-1 px-1">{isTa ? 'நீச வீடு' : 'Debilitation'}</th>
                      <th className="py-1 px-1">{isTa ? 'ஆட்சி வீடு' : 'Own Sign'}</th>
                      <th className="py-1 px-1">{isTa ? 'மித்துரு (நண்பர்கள்)' : 'Friends'}</th>
                      <th className="py-1 px-1">{isTa ? 'சமம்' : 'Neutral'}</th>
                      <th className="py-1 px-1">{isTa ? 'சத்துரு (பகைவர்கள்)' : 'Enemies'}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-200">
                    {naisargika.map((n, i) => (
                      <tr key={i} className={i % 2 === 0 ? 'bg-white' : 'bg-stone-50/50'}>
                        <td className="py-1 px-1 font-bold text-[#7A1A22] whitespace-nowrap">{isTa ? n.nameTa : n.nameEn}</td>
                        <td className="py-1 px-1">{isTa ? (n.moolatrikonaTa || n.moolatrikona || '-') : (n.moolatrikonaEn || n.moolatrikona || '-')}</td>
                        <td className="py-1 px-1">{isTa ? (n.exaltationTa || n.exaltation || '-') : (n.exaltationEn || n.exaltation || '-')}</td>
                        <td className="py-1 px-1">{isTa ? (n.debilitationTa || n.debilitation || '-') : (n.debilitationEn || n.debilitation || '-')}</td>
                        <td className="py-1 px-1">{isTa ? (n.ownTa || n.own || '-') : (n.ownEn || n.own || '-')}</td>
                        <td className="py-1 px-1 text-emerald-800">{isTa ? n.friendsTa : n.friendsEn}</td>
                        <td className="py-1 px-1">{isTa ? n.neutralsTa : n.neutralsEn}</td>
                        <td className="py-1 px-1 text-rose-800">{isTa ? n.enemiesTa : n.enemiesEn}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )
        });
        pages.push({
          key: 'sec-27b',
          render: () => (
            <div className="h-full flex flex-col">
              <A5SectionBanner num="27" titleEn="Tatkalika (Temporal) Friendship" titleTa="தற்கால (ஜனன சக்கர) நட்பு நிலைகள்" badge="2/2" isTa={isTa} />
              <div className="border border-stone-400 rounded-sm overflow-hidden flex-1">
                <table className="w-full border-collapse text-[11px] leading-snug">
                  <thead>
                    <tr className="bg-[#FAF3E0] border-b border-stone-400 text-[#7A1A22] font-bold text-left">
                      <th className="py-1.5 px-1.5 w-20">{isTa ? 'கிரகம்' : 'Planet'}</th>
                      <th className="py-1.5 px-1.5">{isTa ? 'மித்துரு (நண்பர்கள்)' : 'Friends'}</th>
                      <th className="py-1.5 px-1.5">{isTa ? 'சத்துரு (பகைவர்கள்)' : 'Enemies'}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-200">
                    {tatkalika.map((tk, i) => (
                      <tr key={i} className={i % 2 === 0 ? 'bg-white' : 'bg-stone-50/50'}>
                        <td className="py-1.5 px-1.5 font-bold text-[#7A1A22] whitespace-nowrap">{isTa ? tk.nameTa : tk.nameEn}</td>
                        <td className="py-1.5 px-1.5 text-emerald-800">{isTa ? tk.friendsTa : tk.friendsEn}</td>
                        <td className="py-1.5 px-1.5 text-rose-800">{isTa ? tk.enemiesTa : tk.enemiesEn}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )
        });

      }

      if (has(28)) {
        pages.push({
          key: 'sec-28',
          render: () => (
            <div className="h-full flex flex-col">
              <A5SectionBanner num="28" titleEn="Panchadha Maitri (5-Fold Combined Relationships)" titleTa="பஞ்சதா நட்பு (5-வகை கலப்பு நிலைகள்)" isTa={isTa} />
            <div className="border border-stone-400 rounded-sm overflow-hidden flex-1">
              <table className="w-full border-collapse text-[11.2px]">
                <thead>
                  <tr className="bg-[#FAF3E0] border-b border-stone-400 text-[#7A1A22] font-black text-left">
                    <th className="py-1 px-1">{isTa ? 'கிரகம்' : 'Planet'}</th>
                    <th className="py-1 px-1">{isTa ? 'அதிமித்ரு / மித்ரு' : 'Great / Friend'}</th>
                    <th className="py-1 px-1">{isTa ? 'சமம்' : 'Neutral'}</th>
                    <th className="py-1 px-1">{isTa ? 'சத்ரு / அதிசத்ரு' : 'Enemy / Great'}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-200">
                  {panchadha.map((pc, i) => (
                    <tr key={i} className={i % 2 === 0 ? 'bg-white' : 'bg-stone-50/70'}>
                      <td className="py-1 px-1 font-bold text-[#7A1A22]">{isTa ? pc.nameTa : pc.nameEn}</td>
                      <td className="py-1 px-1 text-emerald-800">{isTa ? `${pc.adhiMithruTa} / ${pc.mithruTa}` : `${pc.adhiMithruEn} / ${pc.mithruEn}`}</td>
                      <td className="py-1 px-1">{isTa ? pc.samaTa : pc.samaEn}</td>
                      <td className="py-1 px-1 text-rose-800">{isTa ? `${pc.shatruTa} / ${pc.adhiShatruTa}` : `${pc.shatruEn} / ${pc.adhiShatruEn}`}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
          )
        });

      }

      if (has(29)) {
        pages.push({
          key: 'sec-29',
          render: () => (
            <div className="h-full flex flex-col">
              <A5SectionBanner num="29" titleEn="Planetary Avasthas & Mandala States" titleTa="கிரக அவஸ்தைகள் & மண்டல நிலைகள்" isTa={isTa} />
            <div className="border border-stone-400 rounded-sm overflow-hidden flex-1">
              <table className="w-full border-collapse text-[10.5px]">
                <thead>
                  <tr className="bg-[#FAF3E0] border-b border-stone-400 text-[#7A1A22] font-black text-left">
                    <th className="py-1 px-1">{isTa ? 'கிரகம்' : 'Planet'}</th>
                    <th className="py-1 px-1">{isTa ? 'ராசி & பாகை' : 'Rasi & Deg'}</th>
                    <th className="py-1 px-1">{isTa ? 'பாலாதி / ஜாக்ரதாதி' : 'Baladi / Jagradadi'}</th>
                    <th className="py-1 px-1">{isTa ? 'தீப்தாதி' : 'Deeptadi'}</th>
                    <th className="py-1 px-1">{isTa ? 'சயனாதி' : 'Shayanadi'}</th>
                    <th className="py-1 px-1">{isTa ? 'மண்டலம்' : 'Mandala'}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-200">
                  {avasthas.map((av, i) => (
                    <tr key={i} className={i % 2 === 0 ? 'bg-white' : 'bg-stone-50/70'}>
                      <td className="py-1 px-1 font-bold text-[#7A1A22] whitespace-nowrap">{isTa ? av.nameTa : av.nameEn}</td>
                      <td className="py-1 px-1 font-semibold whitespace-nowrap">
                        {isTa ? (av.rasiNameTa || av.rasiName || '-') : (av.rasiNameEn || av.rasiName || '-')}{' '}
                        <span className="font-mono text-[9.8px] text-stone-600">{av.degInSignFormatted || ''}</span>
                      </td>
                      <td className="py-1 px-1">{isTa ? `${av.baladi?.ta} (${av.baladi?.potency}) / ${av.jagradadi?.ta}` : `${av.baladi?.en} (${av.baladi?.potency}) / ${av.jagradadi?.en}`}</td>
                      <td className="py-1 px-1">{isTa ? av.deeptadi?.ta : av.deeptadi?.en}</td>
                      <td className="py-1 px-1">{isTa ? av.shayanadi?.ta : av.shayanadi?.en}</td>
                      <td className="py-1 px-1">{isTa ? av.mandalam?.ta : av.mandalam?.en}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )
      });
      }
    }

    // =========================================================================
    // SECTION 30: GRAHA-TO-GRAHA ASPECT ANGLES MATRIX
    // SECTION 31: BHAVA-GRAHA ASPECT STRENGTH & VIRUPAS
    // =========================================================================
    {
      const aa = horoscope?.aspectAnglesData || {};
      const gHeaders = aa.grahaHeaders || [];
      const gMatrix = aa.grahaMatrix || [];
      const bMatrix = aa.bhavaMatrix || [];

      if (has(30)) {
        pages.push({
          key: 'sec-30',
          render: () => (
            <div className="h-full flex flex-col">
              <A5SectionBanner num="30" titleEn="Graha-to-Graha Aspect Angles Matrix" titleTa="கிரகங்களுக்கான பார்வை கோணங்கள்" isTa={isTa} />
            <div className="grid grid-cols-12 gap-1.5 flex-1 min-h-0">
              <div className="col-span-6 border border-stone-400 rounded-sm overflow-hidden min-w-0 min-h-0">
                <table className="w-full border-collapse text-[9.6px] leading-[1.18]">
                  <thead>
                    <tr className="bg-[#FAF3E0] border-b border-stone-400 text-[#7A1A22] font-black">
                      <th className="py-0.5 px-0.5 text-left">{isTa ? 'கிரகம்' : 'Pl'}</th>
                      {gHeaders.map((h, i) => <th key={i} className="py-0.5 px-0.5 text-center">{(isTa ? h.nameTa : h.nameEn)?.slice(0, 2)}</th>)}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-200">
                    {gMatrix.map((row, idx) => (
                      <tr key={idx} className={idx % 2 === 0 ? 'bg-white' : 'bg-stone-50/70'}>
                        <td className="py-[2px] px-0.5 font-bold text-[#7A1A22]">{(isTa ? row.nameTa : row.nameEn)?.slice(0, 3)}</td>
                        {gHeaders.map((h, j) => (
                          <td key={j} className="py-[2px] px-0.5 text-center font-mono">{row.cells?.[h.id]?.angleFormatted || '--'}</td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="col-span-6 border border-stone-400 rounded-sm overflow-hidden min-w-0 min-h-0">
                <div className="bg-[#FAF3E0] border-b border-stone-400 px-1.5 py-0.5 text-[10px] leading-tight font-black text-[#7A1A22]">
                  {isTa ? 'முழு பார்வை & பகுதி பார்வை விபரம்' : 'Full & Partial Aspects Cast Summary'}
                </div>
                <table className="w-full border-collapse text-[9.2px] leading-[1.18]">
                  <tbody className="divide-y divide-stone-200">
                    {gMatrix.map((row, i) => (
                      <tr key={i} className={i % 2 === 0 ? 'bg-white' : 'bg-stone-50/60'}>
                        <td className="py-[2px] px-1 font-bold text-[#7A1A22] w-[18%] whitespace-nowrap align-top">{isTa ? row.nameTa : row.nameEn}</td>
                        <td className="py-[2px] px-1 w-[26%] align-top"><strong>{isTa ? 'மு:' : 'F:'}</strong> {isTa ? row.fullAspectListTa : row.fullAspectListEn}</td>
                        <td className="py-[2px] px-1 w-[56%] align-top"><strong>{isTa ? 'ப:' : 'P:'}</strong> {isTa ? row.partialAspectListTa : row.partialAspectListEn}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
          )
        });

      }

      if (has(31) && bMatrix.length > 0) {
        const bChunks = [bMatrix.slice(0, 6), bMatrix.slice(6)].filter((c) => c.length > 0);
        bChunks.forEach((bSlice, bIdx) => {
          pages.push({
            key: `sec-31-${bIdx}`,
            render: () => (
              <div className="h-full flex flex-col">
                <A5SectionBanner num="31" titleEn="Bhava-Graha Aspect Strength & Virupas" titleTa="பாவக-கிரக பார்வை கோணங்கள் & விருபா பலம்" badge={bChunks.length > 1 ? `${bIdx + 1}/${bChunks.length}` : ''} isTa={isTa} />
                <div className="border border-stone-400 rounded-sm overflow-hidden flex-1">
                  <table className="w-full border-collapse text-[10.5px]">
                    <thead>
                      <tr className="bg-[#FAF3E0] border-b border-stone-400 text-[#7A1A22] font-black text-left">
                        <th className="py-1 px-1">{isTa ? 'பாவகம் & பாவ மத்தியம்' : 'Bhava & Madhya'}</th>
                        <th className="py-1 px-1">{isTa ? 'வலுவான சுப பார்வை' : 'Strong Benefic'}</th>
                        <th className="py-1 px-1">{isTa ? 'வலுவான பாப பார்வை' : 'Strong Malefic'}</th>
                        <th className="py-1 px-1 text-center">{isTa ? 'சுப' : 'Subha'}</th>
                        <th className="py-1 px-1 text-center">{isTa ? 'அசுப' : 'Asubha'}</th>
                        <th className="py-1 px-1 text-right">{isTa ? 'நிகர பலன்' : 'Verdict'}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-stone-200">
                      {bSlice.map((bm, i) => (
                        <tr key={i} className={i % 2 === 0 ? 'bg-white' : 'bg-stone-50/70'}>
                          <td className="py-1 px-1 font-bold text-[#7A1A22] whitespace-nowrap">
                            <div>{isTa ? (bm.nameTa || `${bm.bhavaNum}-ம் பாவம்`) : (bm.nameEn || `Bhava ${bm.bhavaNum}`)}</div>
                            <div className="text-[9.5px] font-normal text-stone-600 font-mono">
                              {isTa ? (bm.rasiNameTa || bm.rasiName) : (bm.rasiNameEn || bm.rasiName)} {bm.madhyaFormatted ? `• ${bm.madhyaFormatted}` : ''}
                            </div>
                          </td>
                          <td className="py-1 px-1 text-emerald-800">{isTa ? (bm.strongBeneficAspectsTa || '-') : (bm.strongBeneficAspectsEn || '-')}</td>
                          <td className="py-1 px-1 text-rose-800">{isTa ? (bm.strongMaleficAspectsTa || '-') : (bm.strongMaleficAspectsEn || '-')}</td>
                          <td className="py-1 px-1 text-center font-mono font-bold text-emerald-800">{bm.totalSubhaVirupas ?? '-'}</td>
                          <td className="py-1 px-1 text-center font-mono font-bold text-rose-800">{bm.totalAsubhaVirupas ?? '-'}</td>
                          <td className="py-1 px-1 font-semibold text-right">{isTa ? bm.verdictTa : bm.verdictEn}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )
          });
        });
      }
    }

    // =========================================================================
    // SECTION 32: PANCHA PAKSHI (BIRTH BIRD & ACTIVITIES) WITH BIRD IMAGE
    // SECTION 33: PANCHA PAKSHI 7-DAY WEEKLY TIMINGS
    // =========================================================================
    {
      const pp = horoscope?.panchaPakshiData || {};
      const bird = pp.birthBird || {};
      const act = pp.activitiesList || [];
      const weekly = pp.weeklySchedule || [];
      if (has(32)) {
        pages.push({
          key: 'sec-32',
          render: () => (
            <div className="h-full flex flex-col justify-between">
              <div>
                <A5SectionBanner num="32" titleEn="Pancha Pakshi (Birth Bird & Activities)" titleTa="பஞ்ச பட்சி விபரம் (ஜன்ம பட்சி படம் & தொழில்கள்)" isTa={isTa} />
                <div className="border border-amber-300 bg-[#FAF3E0] p-2 rounded-sm mb-2 text-[11.8px] flex items-center gap-3">
                  <PanchaPakshiBirdSvg birdEn={bird.en} />
                  <div className="flex-1 space-y-1">
                    <div className="flex justify-between font-black text-[#7A1A22] text-[12.5px]">
                      <span>{isTa ? 'ஜன்ம பட்சி:' : 'Birth Bird:'} {isTa ? bird.ta : bird.en}</span>
                      <span>{isTa ? bird.pakshaTa : bird.pakshaEn}</span>
                    </div>
                    <div className="grid grid-cols-2 gap-x-2 gap-y-0.5">
                      <div><strong>{isTa ? 'பூதம் / நிறம்:' : 'Elem / Color:'}</strong> {isTa ? `${bird.elementTa} / ${bird.colorTa}` : `${bird.elementEn} / ${bird.colorEn}`}</div>
                      <div><strong>{isTa ? 'திசை / அதிபதி:' : 'Dir / Lord:'}</strong> {isTa ? `${bird.directionTa} / ${bird.rulingPlanetTa}` : `${bird.directionEn} / ${bird.rulingPlanetEn}`}</div>
                      <div><strong>{isTa ? 'நட்பு:' : 'Friends:'}</strong> {isTa ? bird.friendBirdsTa : bird.friendBirdsEn}</div>
                      <div><strong>{isTa ? 'பகை:' : 'Enemies:'}</strong> {isTa ? bird.enemyBirdsTa : bird.enemyBirdsEn}</div>
                    </div>
                    <div><strong>{isTa ? 'அவயோக நாட்கள்:' : 'Unfavorable Days:'}</strong> {isTa ? bird.badDaysTa : bird.badDaysEn}</div>
                  </div>
                </div>
              {act.length > 0 && (
                <div className="border border-stone-400 rounded-sm overflow-hidden">
                  <div className="bg-[#FAF3E0] border-b border-stone-400 px-1.5 py-0.5 text-[12px] font-black text-[#7A1A22]">
                    {isTa ? 'பஞ்ச பட்சி 5 தொழில்கள் & பலன்கள்' : 'Five Pakshi Activities & Potency'}
                  </div>
                  <table className="w-full border-collapse text-[11.8px]">
                    <tbody className="divide-y divide-stone-200">
                      {act.map((a, i) => (
                        <tr key={i}>
                          <td className="py-1.5 px-1.5 font-bold text-[#7A1A22] w-28">{isTa ? a.ta : a.en} ({a.potency})</td>
                          <td className="py-1.5 px-1.5">{isTa ? a.effectTa : a.effectEn}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
          )
        });

      }

      if (has(33) && weekly.length > 0) {
        pages.push({
          key: 'sec-33',
          render: () => (
            <div className="h-full flex flex-col">
              <A5SectionBanner num="33" titleEn="Pancha Pakshi 7-Day Weekly Timings" titleTa="பஞ்ச பட்சி வார சுப & சாவு நேர அட்டவணை" isTa={isTa} />
              <div className="border border-stone-400 rounded-sm overflow-hidden flex-1">
                <table className="w-full border-collapse text-[9.2px] leading-tight">
                  <thead>
                    <tr className="bg-[#FAF3E0] border-b border-stone-400 text-[#7A1A22] font-black text-left">
                      <th className="py-1 px-1">{isTa ? 'கிழமை' : 'Day'}</th>
                      <th className="py-1 px-0.5 text-center">{isTa ? 'ஜாமம் 1' : 'Yamam 1'}<br/><span className="text-[8.5px] font-normal">06:00-08:24</span></th>
                      <th className="py-1 px-0.5 text-center">{isTa ? 'ஜாமம் 2' : 'Yamam 2'}<br/><span className="text-[8.5px] font-normal">08:24-10:48</span></th>
                      <th className="py-1 px-0.5 text-center">{isTa ? 'ஜாமம் 3' : 'Yamam 3'}<br/><span className="text-[8.5px] font-normal">10:48-13:12</span></th>
                      <th className="py-1 px-0.5 text-center">{isTa ? 'ஜாமம் 4' : 'Yamam 4'}<br/><span className="text-[8.5px] font-normal">13:12-15:36</span></th>
                      <th className="py-1 px-0.5 text-center">{isTa ? 'ஜாமம் 5' : 'Yamam 5'}<br/><span className="text-[8.5px] font-normal">15:36-18:00</span></th>
                      <th className="py-1 px-1">{isTa ? 'பொன்னான சுப நேரங்கள்' : 'Golden Hours'}</th>
                      <th className="py-1 px-1">{isTa ? 'சாவு நேரம்' : 'Saavu'}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-200">
                    {weekly.map((w, i) => (
                      <tr key={i} className={w.isBadDay ? 'bg-rose-50/40' : i % 2 === 0 ? 'bg-white' : 'bg-stone-50/70'}>
                        <td className="py-1 px-1 font-bold text-[#7A1A22] whitespace-nowrap">{isTa ? w.weekdayTa : w.weekdayEn}</td>
                        {(w.dayYamams || []).map((y, yi) => (
                          <td key={yi} className="py-1 px-0.5 text-center font-semibold whitespace-nowrap">
                            {isTa ? y.ta : y.en} ({y.potency})
                          </td>
                        ))}
                        <td className="py-1 px-1 text-emerald-800 leading-tight font-mono text-[9px]">{isTa ? w.goldenHoursTa : w.goldenHoursEn}</td>
                        <td className="py-1 px-1 text-rose-700 leading-tight font-mono text-[9px]">{isTa ? w.saavuHoursTa : w.saavuHoursEn}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )
        });

      }
    }

    // =========================================================================
    // SECTION 34: MAHADASHA FUNCTIONAL ROLES & 9 TARA BALA (27 STARS)
    // =========================================================================
    if (has(34)) {
      const pbt = horoscope?.pasakarBodhakarTaraData || {};
      const tRows = pbt.taraRows || [];
      pages.push({
        key: 'sec-34',
        render: () => (
          <div className="h-full flex flex-col justify-between">
            <A5SectionBanner num="34" titleEn="Mahadasha Roles & 9 Tara Balas" titleTa="மகாதசை போதகங்கள் & 9 தாரா பலம் (27 நட்சத்திரம்)" isTa={isTa} />
            <div className="grid grid-cols-12 gap-1.5 flex-1 min-h-0">
              <div className="col-span-5 min-w-0 border border-stone-400 rounded-sm overflow-hidden">
                <table className="w-full table-fixed border-collapse text-[8.2px] leading-tight">
                  <thead>
                    <tr className="bg-[#FAF3E0] border-b border-stone-400 text-[#7A1A22] font-black text-left">
                      <th className="py-1 px-0.5 break-words">{isTa ? 'தசை' : 'Dasha'}</th>
                      <th className="py-1 px-0.5 break-words">{isTa ? 'போகன்' : 'Bhogan'}</th>
                      <th className="py-1 px-0.5 break-words">{isTa ? 'வேதகன்' : 'Vedhagan'}</th>
                      <th className="py-1 px-0.5 break-words">{isTa ? 'பாசகன்' : 'Pasagan'}</th>
                      <th className="py-1 px-0.5 break-words">{isTa ? 'காரகன்' : 'Karagan'}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-200">
                    {MAHADASHA_BHOGAN_VEDHAGAN_TABLE.map((r, i) => (
                      <tr key={i} className={i % 2 === 0 ? 'bg-white' : 'bg-stone-50/60'}>
                        <td className="py-[3px] px-0.5 font-bold text-[#7A1A22] break-words">{isTa ? r.idTa : r.idEn}</td>
                        <td className="py-[3px] px-0.5 break-words">{isTa ? r.bhoganTa : r.bhoganEn}</td>
                        <td className="py-[3px] px-0.5 break-words">{isTa ? r.vedhaganTa : r.vedhaganEn}</td>
                        <td className="py-[3px] px-0.5 break-words">{isTa ? r.pasaganTa : r.pasaganEn}</td>
                        <td className="py-[3px] px-0.5 break-words">{isTa ? r.karaganTa : r.karaganEn}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="col-span-7 min-w-0 border border-stone-400 rounded-sm overflow-hidden">
                <div className="bg-[#FAF3E0] border-b border-stone-400 px-1.5 py-0.5 text-[9.8px] font-black text-[#7A1A22]">
                  {isTa ? 'தாரா பலம் (9 தாரைகள் — 27 நட்சத்திரம்)' : 'Tara Bala (9 Taras — 27 Stars)'}
                </div>
                <table className="w-full border-collapse text-[8.5px] leading-[1.15]">
                  <thead>
                    <tr className="bg-stone-50 border-b border-stone-300 text-[#7A1A22] font-bold text-left">
                      <th className="py-0.5 px-1">{isTa ? 'தாரை பெயர்' : 'Tara Name'}</th>
                      <th className="py-0.5 px-1">{isTa ? 'நட்சத்திரங்கள்' : '27 Stars'}</th>
                      <th className="py-0.5 px-1">{isTa ? 'தன்மை' : 'Quality'}</th>
                      <th className="py-0.5 px-1">{isTa ? 'ஜோதிடப் பலன் & வழிகாட்டுதல்' : 'Astrological Effect & Guidance'}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-200">
                    {tRows.map((tr, i) => (
                      <tr key={i}>
                        <td className="py-[1.5px] px-1 font-bold text-[#7A1A22]">{isTa ? (tr.taraTa || tr.tara) : (tr.taraEn || tr.tara)}</td>
                        <td className="py-[1.5px] px-1">{isTa ? tr.starsListTa : tr.starsListEn}</td>
                        <td className="py-[1.5px] px-1 font-semibold whitespace-nowrap">{isTa ? (tr.qualityTa || tr.quality) : (tr.qualityEn || tr.quality)}</td>
                        <td className="py-[1.5px] px-1 text-stone-700">{isTa ? (tr.effectTa || tr.effect || '-') : (tr.effectEn || tr.effect || '-')}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
            {(pbt.auspiciousNoteTa || pbt.auspiciousNoteEn || pbt.inauspiciousNoteTa || pbt.inauspiciousNoteEn) && (
              <div className="mt-1 border border-amber-300 bg-[#FAF3E0]/70 px-2 py-0.5 rounded-sm text-[10.2px] text-stone-800 shrink-0 space-y-0.5">
                {(pbt.auspiciousNoteTa || pbt.auspiciousNoteEn) && (
                  <div><strong className="text-emerald-800">{isTa ? 'சுப வழிகாட்டுதல்:' : 'Favorable Guidance:'}</strong> {isTa ? pbt.auspiciousNoteTa : pbt.auspiciousNoteEn}</div>
                )}
                {(pbt.inauspiciousNoteTa || pbt.inauspiciousNoteEn) && (
                  <div><strong className="text-rose-800">{isTa ? 'தவிர்க்க வேண்டியவை:' : 'Inauspicious Guidance:'}</strong> {isTa ? pbt.inauspiciousNoteTa : pbt.inauspiciousNoteEn}</div>
                )}
              </div>
            )}
          </div>
        )
      });
    }

    // =========================================================================
    // SECTION 35: PLANETARY DIGNITIES, ASPECTS & CONJUNCTIONS
    // =========================================================================
    if (has(35)) {
      const d17 = horoscope?.dignitiesAspectsSection17Data || {};
      const digTable = d17.dignitiesTable || [];
      const aspTable = d17.aspectsTable || [];
      pages.push({
        key: 'sec-35',
        render: () => (
          <div className="h-full flex flex-col">
            <A5SectionBanner num="35" titleEn="Planetary Dignities, Aspects & Conjunctions" titleTa="கிரகங்களின் நிலை, பார்வை & சேர்க்கை" isTa={isTa} />
            <div className="grid grid-cols-12 gap-1.5 flex-1">
              <div className="col-span-5 border border-stone-400 rounded-sm overflow-hidden">
                <table className="w-full border-collapse text-[10.8px]">
                  <thead>
                    <tr className="bg-[#FAF3E0] border-b border-stone-400 text-[#7A1A22] font-black text-left">
                      <th className="py-1 px-1">{isTa ? 'கிரக நிலை வகை' : 'Dignity Category'}</th>
                      <th className="py-1 px-1">{isTa ? 'கிரகங்கள்' : 'Planets'}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-200">
                    {digTable.map((r, i) => (
                      <tr key={i}>
                        <td className="py-0.5 px-1 font-bold text-[#7A1A22]">{isTa ? r.labelTa : r.labelEn}</td>
                        <td className="py-0.5 px-1 font-semibold">{isTa ? r.valTa : r.valEn}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="col-span-7 border border-stone-400 rounded-sm overflow-hidden">
                <div className="bg-[#FAF3E0] border-b border-stone-400 px-1.5 py-0.5 text-[11.5px] font-black text-[#7A1A22]">
                  {isTa ? 'பார்வை & சேர்க்கை அட்டவணை' : 'Aspects & Conjunctions Table'}
                </div>
                <table className="w-full border-collapse text-[12px]">
                  <tbody className="divide-y divide-stone-200">
                    {aspTable.map((a, i) => (
                      <tr key={i}>
                        <td className="py-0.5 px-1 font-bold text-[#7A1A22] w-12">{isTa ? a.grahaTa : a.grahaEn}</td>
                        <td className="py-0.5 px-1">{isTa ? a.rasiTa : a.rasiEn} ({isTa ? a.statusTa : a.statusEn})</td>
                        <td className="py-0.5 px-1"><strong>{isTa ? 'பா:' : 'Asp:'}</strong> {isTa ? (a.aspectsByTa || '-') : (a.aspectsByEn || '-')}</td>
                        <td className="py-0.5 px-1"><strong>{isTa ? 'சே:' : 'Cnj:'}</strong> {isTa ? (a.conjunctionsTa || '-') : (a.conjunctionsEn || '-')}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )
      });
    }

    // =========================================================================
    // SECTION 36: ASTRO-NUMEROLOGY (CHALDEAN SYSTEM + LETTER TABLE)
    // =========================================================================
    if (has(36)) {
      const nm = horoscope?.numerologyData || {};
      const birthNumDisplay = (isTa ? (nm.dateNumTa || nm.dateNum) : (nm.dateNumEn || nm.dateNum))
        || (nm.rawDateNum ? `${nm.rawDateNum}${nm.datePlanetTa || nm.datePlanetEn ? ` (${isTa ? nm.datePlanetTa : nm.datePlanetEn})` : ''}` : '---');
      const lifeNumDisplay = (isTa ? (nm.yearNumTa || nm.yearNum) : (nm.yearNumEn || nm.yearNum))
        || (nm.rawLifeNum ? `${nm.rawLifeNum}${nm.lifePlanetTa || nm.lifePlanetEn ? ` (${isTa ? nm.lifePlanetTa : nm.lifePlanetEn})` : ''}` : '---');
      const nakSylEn = [
        'Chu, Che, Cho, La', 'Li, Lu, Le, Lo', 'A, I, U, E', 'O, Va, Vi, Vu',
        'Ve, Vo, Ka, Ki', 'Ku, Gha, Ng, Chha', 'Ke, Ko, Ha, Hi', 'Hu, He, Ho, Da',
        'Di, Du, De, Do', 'Ma, Mi, Mu, Me', 'Mo, Ta, Ti, Tu', 'Te, To, Pa, Pi',
        'Pu, Sha, Na, Tha', 'Pe, Po, Ra, Ri', 'Ru, Re, Ro, Ta', 'Ti, Tu, Te, To',
        'Na, Ni, Nu, Ne', 'No, Ya, Yi, Yu', 'Ye, Yo, Bha, Bhi', 'Bhu, Dha, Pha, Dha',
        'Bhe, Bho, Ja, Ji', 'Ju, Je, Jo, Gha', 'Ga, Gi, Gu, Ge', 'Go, Sa, Si, Su',
        'Se, So, Da, Di', 'Du, Tha, Jha, Da', 'De, Do, Cha, Chi'
      ];
      const moonNakIdx = summary?.moonNak ?? 0;
      const starSyllablesStr = isTa
        ? (NAKSHATRA_SYLLABLES_TA[moonNakIdx] || '---')
        : (nakSylEn[moonNakIdx] || '---');
      const rows = [
        [isTa ? 'பெயர் எண் (சால்டியன்)' : 'Name Number (Chaldean)', (isTa ? (nm.engSumTa || nm.engSum) : (nm.engSumEn || nm.engSum)) || '---'],
        [isTa ? 'பிறந்த தேதி & கிழமை' : 'Birth Date & Day', (isTa ? (nm.dobTa || summary?.dobFormatted) : (nm.dobEng || summary?.dobFormatted)) || '---'],
        [isTa ? 'பிறப்பு எண் (உடல் எண்)' : 'Birth Number (Psychic)', birthNumDisplay],
        [isTa ? 'விதி எண் (உயிர் எண்)' : 'Life Path Number', lifeNumDisplay],
        [isTa ? 'அதிர்ஷ்ட எண்கள் & தேதிகள்' : 'Lucky Numbers & Dates', `${nm.luckyNums || '---'} • ${nm.luckyDates || '---'}`],
        [isTa ? 'அதிர்ஷ்ட நிறங்கள்' : 'Lucky Colours', isTa ? (nm.luckyColorsTa || nm.luckyColors) : (nm.luckyColorsEn || nm.luckyColors)],
        [isTa ? 'அதிர்ஷ்ட ரத்தினம்' : 'Lucky Gemstone', isTa ? nm.luckyStonesTa : nm.luckyStonesEn],
        [isTa ? 'வழிபட வேண்டிய தெய்வம்' : 'Ishta Devata', isTa ? nm.deityTa : nm.deityEn],
        [isTa ? 'செல்ல வேண்டிய கோவில்கள்' : 'Recommended Temples', isTa ? nm.templesTa : nm.templesEn],
        [isTa ? 'நட்சத்திர நாம எழுத்துக்கள்' : 'Nakshatra Syllables', starSyllablesStr]
      ];
      const chaldean = [
        ['1', 'A, I, J, Q, Y'], ['2', 'B, K, R'], ['3', 'C, G, L, S'], ['4', 'D, M, T'],
        ['5', 'E, H, N, X'], ['6', 'U, V, W'], ['7', 'O, Z'], ['8', 'F, P']
      ];
      pages.push({
        key: 'sec-36',
        render: () => (
          <div className="h-full flex flex-col justify-between">
            <div>
              <A5SectionBanner num="36" titleEn="Astro-Numerology (Chaldean System)" titleTa="எண் கணிதம் (சால்டியன் நியூமராலஜி)" isTa={isTa} />
              <div className="border border-stone-400 rounded-sm overflow-hidden mb-2">
                <table className="w-full border-collapse text-[12px]">
                  <tbody className="divide-y divide-stone-200">
                    {rows.map(([k, v], i) => (
                      <tr key={i} className={i % 2 === 0 ? 'bg-[#FDFBF7]' : 'bg-white'}>
                        <td className="py-1 px-2 font-bold text-[#7A1A22] w-[42%] border-r border-stone-200">{k}</td>
                        <td className="py-1 px-2 font-semibold text-stone-900">{v || '---'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="border border-stone-400 rounded-sm overflow-hidden">
                <div className="bg-[#FAF3E0] border-b border-stone-400 px-2 py-0.5 text-[11.8px] font-black text-[#7A1A22]">
                  {isTa ? 'சால்டியன் எண் – எழுத்து அட்டவணை' : 'Chaldean Alphabet Matrix (1–8)'}
                </div>
                <div className="grid grid-cols-4 divide-x divide-y divide-stone-200 text-[11.8px]">
                  {chaldean.map(([num, lets]) => (
                    <div key={num} className="p-1 text-center">
                      <span className="font-black text-[#7A1A22]">{num}:</span> <span className="font-mono font-semibold">{lets}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )
      });
    }

    // =========================================================================
    // SECTION 37: JATHAGA YOGAS (CLASSICAL COMBINATIONS - FULL UNTRUNCATED)
    // =========================================================================
    if (has(37)) {
      const ygData = horoscope?.jathagaYogasSection19Data || {};
      const allYogas = ygData.yogas || [];
      const activeCnt = ygData.presentCount ?? allYogas.filter(y => y.isPresent).length;
      const yogaPageSize = 6;
      const yogaChunks = [];
      for (let i = 0; i < allYogas.length; i += yogaPageSize) {
        yogaChunks.push(allYogas.slice(i, i + yogaPageSize));
      }
      yogaChunks.forEach((list, idx) => {
        pages.push({
          key: `sec-37-${idx}`,
          render: () => (
            <div className="h-full flex flex-col">
              <A5SectionBanner
                num="37"
                titleEn="Jathaga Yogas (Classical Combinations)"
                titleTa="ஜாதக யோகங்கள் (பாரம்பரிய அமைப்புகள்)"
                badge={`${idx + 1}/${yogaChunks.length} (${activeCnt}/${allYogas.length})`}
                isTa={isTa}
              />
              <div className="grid grid-cols-2 gap-1.5 flex-1 content-start">
                {list.map((yg, i) => (
                  <div key={i} className={`border px-1.5 py-1 rounded-sm text-[10.5px] leading-snug ${yg.isPresent ? 'border-emerald-400 bg-emerald-50/40' : 'border-stone-300 bg-[#FDFBF7]'}`}>
                    <div className="flex justify-between font-black text-[#7A1A22]">
                      <span>{isTa ? yg.nameTa : yg.nameEn}</span>
                      <span className={`shrink-0 ml-1 ${yg.isPresent ? 'text-emerald-700' : 'text-stone-500'}`}>{isTa ? yg.strengthTa : yg.strengthEn}</span>
                    </div>
                    <div className="text-stone-600">{isTa ? yg.observationTa : yg.observationEn}</div>
                    <div className="text-stone-900 font-medium">{isTa ? yg.phalanTa : yg.phalanEn}</div>
                  </div>
                ))}
              </div>
            </div>
          )
        });

      });
    }

    // =========================================================================
    // SECTION 38: ALL 9 VIMSHOTTARI MAHA DASHAS & BHUKTI SIGNIFICATIONS (FULL)
    // =========================================================================
    if (has(38)) {
      const d20 = horoscope?.dashaSection20Data || {};
      const analytics = d20.dashaAnalytics || [];
      const list = analytics.length > 0 ? analytics : dashaTable;
      list.forEach((row, idx) => {
        const isLast = idx === list.length - 1;
        const lordId = (row.lord?.id || row.lordId || '').toLowerCase();
        const matchingDasha = dashaTable.find(
          d => (d.lord?.id || '').toLowerCase() === lordId || d.startDate === row.startDate
        ) || row;
        const bhuktis = matchingDasha?.bhuktis || [];
        const name = isTa ? (row.lordNameTa || row.lord?.nameTa) : (row.lordNameEn || row.lord?.nameEn);
        const yrs = row.fullYears || row.lord?.years;
        const ph = row.phalam || {};

        const renderBhuktiCard = (b, bi) => {
          const bLordObj = b.bhuktiLord || b.lord || {};
          const bId = (bLordObj.id || '').toLowerCase();
          const bName = isTa ? (bLordObj.nameTa || '---') : (bLordObj.nameEn || '---');
          const bPh = BHUKTI_PHALAM_MAP[bId] || {};
          return (
            <div
              key={bi}
              className={`border rounded-sm p-2 flex flex-col justify-between gap-1 ${
                b.isOngoingToday ? 'border-[#7A1A22] bg-amber-50/80' : 'border-stone-300 bg-[#FDFBF7]'
              }`}
            >
              <div className="flex items-center justify-between gap-1 border-b border-stone-200 pb-1">
                <span className="font-black text-[#7A1A22] text-[11.8px]">
                  {bName} {isTa ? 'புக்தி' : 'Bhukti'}{' '}
                  <span className="font-semibold text-stone-600 text-[10.8px]">({isTa ? b.duration?.textTa : b.duration?.textEn})</span>
                </span>
                <span className="font-mono text-[10.5px] font-semibold text-stone-700 shrink-0">
                  {b.startDate} → {b.endDate}
                </span>
              </div>
              <div className="text-[11px] leading-snug text-stone-800">
                {isTa ? (bPh.ta || '---') : (bPh.en || '---')}
              </div>
            </div>
          );
        };

        // Page 1 of Mahadasha: Mahadasha Significations + Bhuktis 1-4
        pages.push({
          key: `sec-38-${idx}-a`,
          render: () => (
            <div className="h-full flex flex-col justify-between gap-1.5">
              <div className="flex flex-col flex-1 min-h-0 gap-1.5">
                <A5SectionBanner
                  num="38"
                  titleEn={`Vimshottari Significations: ${name || ''} Mahadasha`}
                  titleTa={`விம்சோத்தரி பலன்கள்: ${name || ''} மகாதிசை`}
                  badge={`${idx + 1}/${list.length} • 1/2`}
                  isTa={isTa}
                />
                {idx === 0 && d20.moonCoordinates && (
                  <div className="border border-amber-300 bg-[#FAF3E0]/80 px-2 py-1 rounded-sm text-[10.8px] leading-snug shrink-0">
                    <div className="font-black text-[#7A1A22]">
                      {isTa ? 'சந்திர ஸ்புடம் & ஜனன தசை இருப்பு கணிதம்' : 'Birth Moon Coordinates & Balance Math'}:{' '}
                      {d20.moonCoordinates.dms} • {isTa ? d20.moonCoordinates.nakNameTa : d20.moonCoordinates.nakNameEn} ({isTa ? 'பாதம்' : 'Pd'} {d20.moonCoordinates.pada})
                    </div>
                    {d20.birthBalanceMathematics && (
                      <div className="text-stone-700">
                        {isTa ? 'கடந்த பாகை:' : 'Elapsed:'} {d20.birthBalanceMathematics.elapsedFractionPct}% •{' '}
                        {isTa ? 'மீதம்:' : 'Remaining:'} {d20.birthBalanceMathematics.remainingFractionPct}% •{' '}
                        <strong>{isTa ? d20.birthBalanceMathematics.engineBalance?.textTa : d20.birthBalanceMathematics.engineBalance?.textEn}</strong>
                      </div>
                    )}
                  </div>
                )}

                {/* Full Mahadasha Significations (Zero Truncation) */}
                <div className={`border p-2 rounded-sm text-[11.2px] leading-snug shrink-0 ${row.isOngoingToday ? 'border-[#7A1A22] bg-amber-50/60' : 'border-stone-400 bg-[#FDFBF7]'}`}>
                  <div className="flex justify-between font-black text-[#7A1A22] border-b border-stone-200 pb-1 mb-1 text-[12px]">
                    <span>
                      {name} ({yrs} {isTa ? 'ஆண்டுகள்' : 'Years'})
                      {row.isOngoingToday ? (isTa ? ' • நடப்பு தசை' : ' • Ongoing') : ''}
                    </span>
                    <span className="font-mono text-stone-700">{row.startDate} → {row.endDate}</span>
                  </div>
                  {(ph.natureTa || ph.natureEn) && (
                    <div className="text-stone-800 font-bold mb-0.5">{isTa ? ph.natureTa : ph.natureEn}</div>
                  )}
                  <div className="text-stone-900">{isTa ? (ph.phalanTa || '---') : (ph.phalanEn || '---')}</div>
                  {(ph.favorableHousesTa || ph.favorableHousesEn || ph.gemstoneTa) && (
                    <div className="text-[10.8px] text-stone-700 mt-1 pt-0.5 border-t border-stone-200/80">
                      <strong>{isTa ? 'அனுகூல வீடுகள்:' : 'Favorable Houses:'}</strong> {isTa ? (ph.favorableHousesTa || '-') : (ph.favorableHousesEn || '-')} &bull;{' '}
                      <strong>{isTa ? 'ரத்தினம்:' : 'Gem:'}</strong> {isTa ? (ph.gemstoneTa || '-') : (ph.gemstoneEn || '-')} &bull;{' '}
                      <strong>{isTa ? 'தெய்வம்:' : 'Deity:'}</strong> {isTa ? (ph.deityTa || '-') : (ph.deityEn || '-')}
                    </div>
                  )}
                </div>

                {/* Bhuktis 1-4 */}
                <div className="flex-1 flex flex-col min-h-0">
                  <div className="text-[11.2px] font-black text-[#7A1A22] mb-1">
                    {isTa ? `${name} மகாதிசை — புக்தி பலன்கள் (1–4)` : `${name} Mahadasha — Bhukti Significations (1–4)`}
                  </div>
                  <div className="grid grid-cols-2 gap-2 flex-1 content-start">
                    {bhuktis.slice(0, 4).map((b, bi) => renderBhuktiCard(b, bi))}
                  </div>
                </div>
              </div>
            </div>
          )
        });

        // Page 2 of Mahadasha: Bhuktis 5-9
        if (bhuktis.length > 4) {
          pages.push({
            key: `sec-38-${idx}-b`,
            render: () => (
              <div className="h-full flex flex-col justify-between">
                <div className="flex flex-col flex-1 min-h-0 gap-2">
                  <A5SectionBanner
                    num="38"
                    titleEn={`${name || ''} Mahadasha — Bhukti Significations (5–9)`}
                    titleTa={`${name || ''} மகாதிசை — புக்தி பலன்கள் (5–9)`}
                    badge={`${idx + 1}/${list.length} • 2/2`}
                    isTa={isTa}
                  />
                  <div className="grid grid-cols-2 gap-2.5 flex-1 content-start">
                    {bhuktis.slice(4, 9).map((b, bi) => renderBhuktiCard(b, bi + 4))}
                  </div>
                </div>
                {isLast && (
                  <div className="text-center pt-1.5 shrink-0">
                    <span className="text-[13px] font-black text-[#7A1A22] tracking-widest border-b-2 border-[#7A1A22] pb-0.5">
                      {isTa ? '|| சுபம் ||' : '|| SUBHAM ||'}
                    </span>
                  </div>
                )}
              </div>
            )
          });
        }
      });
    }

    // =========================================================================
    // SECTION 39: MEDICAL ASTROLOGY (AYUR JYOTISH) — 2 CLEAN HALF-A4 PAGES
    // =========================================================================
    if (selectedIds.includes(39)) {
      const MED_SIGN_LORDS = ['mars', 'venus', 'mercury', 'moon', 'sun', 'mercury', 'venus', 'mars', 'jupiter', 'saturn', 'saturn', 'jupiter'];
      const MED_SHAD_REQ = { sun: 5.0, moon: 6.0, mars: 5.0, mercury: 7.0, jupiter: 6.5, venus: 5.5, saturn: 5.0 };
      const MED_SIGN_BODY = [
        { en: 'Head, Brain, Eyes & Cranium', ta: 'தலை, மூளை, கண்கள்', dosha: 'pitta' },
        { en: 'Throat, Neck, Thyroid & Voice', ta: 'தொண்டை, கழுத்து, தைராய்டு', dosha: 'kapha' },
        { en: 'Lungs, Shoulders, Arms & Nerves', ta: 'நுரையீரல், தோள்பட்டை, நரம்பு', dosha: 'vata' },
        { en: 'Chest, Heart, Stomach & Fluids', ta: 'மார்பு, இதயம், வயிறு', dosha: 'kapha' },
        { en: 'Heart, Upper Spine & Circulation', ta: 'இதயம், முதுகெலும்பு, இரத்தம்', dosha: 'pitta' },
        { en: 'Digestion, Intestines & Metabolism', ta: 'செரிமானம், குடல், வளர்சிதை மாற்றம்', dosha: 'vata' },
        { en: 'Kidneys, Lower Back & Hormones', ta: 'சிறுநீரகம், கீழ் முதுகு, ஹார்மோன்', dosha: 'vata' },
        { en: 'Reproductive & Excretory Systems', ta: 'இனப்பெருக்க & கழிவு உறுப்புகள்', dosha: 'kapha' },
        { en: 'Hips, Thighs, Liver & Sciatic Nerves', ta: 'இடுப்பு, தொடை, கல்லீரல்', dosha: 'pitta' },
        { en: 'Knees, Bones, Joints, Teeth & Skin', ta: 'முழங்கால், எலும்பு, மூட்டு, தோல்', dosha: 'vata' },
        { en: 'Ankles, Calves & Blood Circulation', ta: 'கணுக்கால், இரத்த ஓட்டம்', dosha: 'vata' },
        { en: 'Feet, Lymphatic System & Sleep', ta: 'பாதங்கள், நிணநீர் & தூக்கம்', dosha: 'kapha' },
      ];
      const MED_PLANET_INFO = {
        sun: { en: 'Sun', ta: 'சூரியன்', dosha: 'pitta', sysEn: 'Heart, Eyesight, Bones & Immunity', sysTa: 'இதயம், கண், எலும்பு & நோய் எதிர்ப்பு', remEn: 'Morning sunlight, Surya Namaskar & balanced meals.', remTa: 'காலை சூரிய நமஸ்காரம் & சத்தான உணவு.' },
        moon: { en: 'Moon', ta: 'சந்திரன்', dosha: 'kapha', sysEn: 'Mind, Lungs, Blood & Hydration', sysTa: 'மனம், நுரையீரல், இரத்தம் & நீர்ச்சத்து', remEn: 'Hydration, pranayama & steady sleep routine.', remTa: 'போதுமான நீர், பிராணாயாமம் & சீரான தூக்கம்.' },
        mars: { en: 'Mars', ta: 'செவ்வாய்', dosha: 'pitta', sysEn: 'Blood Pressure, Muscles & Heat', sysTa: 'இரத்த அழுத்தம், தசை & உடல் சூடு', remEn: 'Avoid excess spice/heat; practice cooling breathwork.', remTa: 'அதிக காரம்/சூடு தவிர்த்தல் & உடற்பயிற்சி.' },
        mercury: { en: 'Mercury', ta: 'புதன்', dosha: 'vata', sysEn: 'Nervous System, Skin & Speech', sysTa: 'நரம்பு மண்டலம், தோல் & பேச்சு', remEn: 'Mindful rest, green vegetables & stress reduction.', remTa: 'பச்சை காய்கறிகள், ஓய்வு & மன அழுத்தக் குறைப்பு.' },
        jupiter: { en: 'Jupiter', ta: 'குரு', dosha: 'kapha', sysEn: 'Liver, Pancreas, Weight & Sugar', sysTa: 'கல்லீரல், கணையம், சர்க்கரை & எடை', remEn: 'Moderate sweets/fats, daily walking & light dinner.', remTa: 'இனிப்பு/கொழுப்பு குறைப்பு & தினசரி நடைப்பயிற்சி.' },
        venus: { en: 'Venus', ta: 'சுக்கிரன்', dosha: 'kapha', sysEn: 'Kidneys, Hormones, Eyes & Vitality', sysTa: 'சிறுநீரகம், ஹார்மோன் & கண் நலம்', remEn: 'Pure hydration, clean diet & balanced lifestyle.', remTa: 'சுத்தமான நீர், சீரான உணவு & ஆரோக்கிய வாழ்க்கை.' },
        saturn: { en: 'Saturn', ta: 'சனி', dosha: 'vata', sysEn: 'Joints, Bones, Teeth & Chronic Fatigue', sysTa: 'மூட்டு, எலும்பு, பல் & உடல் சோர்வு', remEn: 'Warm oil massage, gentle yoga & calcium-rich diet.', remTa: 'எண்ணெய் தேய்ப்பு, யோகா & கால்சியம் சத்து.' },
        rahu: { en: 'Rahu', ta: 'ராகு', dosha: 'vata', sysEn: 'Allergies, Anxiety & Unclear Symptoms', sysTa: 'ஒவ்வாமை, மனக்கவலை & நரம்பு அழுத்தம்', remEn: 'Fresh unprocessed foods, grounding meditation & regular checkups.', remTa: 'புதிய இயற்கை உணவு, தியானம் & மருத்துவ பரிசோதனை.' },
        ketu: { en: 'Ketu', ta: 'கேது', dosha: 'pitta', sysEn: 'Subtle Fevers, Immunity & Sleep', sysTa: 'மறைமுக காய்ச்சல், தூக்கம் & நோய் எதிர்ப்பு', remEn: 'Spiritual calmness, clean water & herbal wellness.', remTa: 'ஆன்மீக அமைதி, சுத்தமான நீர் & இயற்கை உணவு.' },
      };
      const normPid = (p) => {
        const raw = String(p?.id || p?.key || p?.nameEn || p?.name || '').toLowerCase();
        if (raw.includes('sun') || raw.includes('surya')) return 'sun';
        if (raw.includes('moon') || raw.includes('chandra')) return 'moon';
        if (raw.includes('mars') || raw.includes('kuja') || raw.includes('chev')) return 'mars';
        if (raw.includes('merc') || raw.includes('budh')) return 'mercury';
        if (raw.includes('jup') || raw.includes('guru')) return 'jupiter';
        if (raw.includes('ven') || raw.includes('shuk')) return 'venus';
        if (raw.includes('sat') || raw.includes('shani')) return 'saturn';
        if (raw.includes('rah')) return 'rahu';
        if (raw.includes('ket')) return 'ketu';
        return '';
      };

      const lagnaRasiIdx = typeof summary?.lagnaRasi === 'number' ? summary.lagnaRasi : 0;
      const moonRasiIdxLocal = typeof summary?.moonRasi === 'number' ? summary.moonRasi : 0;
      const lagnaDegVal = Number(summary?.lagnaLon ?? summary?.lagnaDeg ?? lagnaRasiIdx * 30) || 0;
      const planetsRaw = Array.isArray(horoscope?.planets) ? horoscope.planets : [];
      const normPlanets = planetsRaw.map((p) => ({ ...p, pid: normPid(p) })).filter((p) => p.pid && MED_PLANET_INFO[p.pid]);
      const moonObjMed = normPlanets.find((p) => p.pid === 'moon');
      const moonLonVal = Number(moonObjMed?.lon ?? moonObjMed?.siderealLon ?? summary?.moonLon ?? moonRasiIdxLocal * 30) || 0;

      const dScores = { vata: 0, pitta: 0, kapha: 0 };
      const addD = (d, w) => { if (d && dScores[d] !== undefined) dScores[d] += w; };
      addD(MED_SIGN_BODY[lagnaRasiIdx]?.dosha, 30);
      addD(MED_SIGN_BODY[moonRasiIdxLocal]?.dosha, 25);
      normPlanets.forEach((p) => {
        const w = (p.pid === 'sun' || p.pid === 'moon') ? 15 : ([1, 6, 8].includes(p.bhava) ? 12 : 8);
        addD(MED_PLANET_INFO[p.pid].dosha, w);
      });
      const dTotal = Math.max(1, dScores.vata + dScores.pitta + dScores.kapha);
      const vataPct = Math.round((dScores.vata / dTotal) * 100);
      const pittaPct = Math.round((dScores.pitta / dTotal) * 100);
      const kaphaPct = Math.max(0, 100 - vataPct - pittaPct);
      const dominantDosha = [
        { k: 'vata', v: vataPct, en: 'Vata (Air & Space)', ta: 'வாதம் (காற்று & ஆகாயம்)' },
        { k: 'pitta', v: pittaPct, en: 'Pitta (Fire & Water)', ta: 'பித்தம் (நெருப்பு & நீர்)' },
        { k: 'kapha', v: kaphaPct, en: 'Kapha (Earth & Water)', ta: 'கபம் (நிலம் & நீர்)' },
      ].sort((a, b) => b.v - a.v)[0];

      const drekPart = Math.floor((((lagnaDegVal % 30) + 30) % 30) / 10);
      const drek22Idx = (lagnaRasiIdx + 7 + drekPart * 4) % 12;
      const khareshaId = MED_SIGN_LORDS[drek22Idx];
      const nav64Idx = ((Math.floor((((moonLonVal % 360) + 360) % 360) / (30 / 9)) % 12) + 7) % 12;
      const nav64LordId = MED_SIGN_LORDS[nav64Idx];

      const healthHouses = [
        { bhava: 1, en: '1st (Vitality & Immunity)', ta: '1-ஆம் வீடு (உயிர்சக்தி)' },
        { bhava: 6, en: '6th (Roga / Acute Health)', ta: '6-ஆம் வீடு (ரோக ஸ்தானம்)' },
        { bhava: 8, en: '8th (Ayur / Chronic)', ta: '8-ஆம் வீடு (ஆயுள் ஸ்தானம்)' },
        { bhava: 12, en: '12th (Vyaya / Sleep)', ta: '12-ஆம் வீடு (விரயம் / தூக்கம்)' },
      ].map((h) => {
        const rIdx = (lagnaRasiIdx + h.bhava - 1) % 12;
        const occs = normPlanets.filter((p) => p.bhava === h.bhava || p.rasi === rIdx);
        const lordId = MED_SIGN_LORDS[rIdx] || 'sun';
        return {
          ...h,
          rasiLabel: isTa ? (SIGN_NAMES[rIdx]?.ta || '') : (SIGN_NAMES[rIdx]?.en || ''),
          lordLabel: isTa ? MED_PLANET_INFO[lordId]?.ta : MED_PLANET_INFO[lordId]?.en,
          bodyLabel: isTa ? MED_SIGN_BODY[rIdx]?.ta : MED_SIGN_BODY[rIdx]?.en,
          occLabel: occs.length ? occs.map((o) => (isTa ? MED_PLANET_INFO[o.pid].ta : MED_PLANET_INFO[o.pid].en)).join(', ') : (isTa ? 'இல்லை' : 'None'),
        };
      });

      const totalShadRow = horoscope?.shadbala?.grahaRows?.find((r) => r.isTotal);
      const medShadbala = ['sun', 'moon', 'mars', 'mercury', 'jupiter', 'venus', 'saturn'].map((pid, idx) => {
        const rupas = parseFloat(totalShadRow?.vals?.[idx] || 0);
        const req = MED_SHAD_REQ[pid] || 5.5;
        const pct = rupas > 0 ? Math.min(130, Math.round((rupas / req) * 100)) : 0;
        return {
          pid,
          name: isTa ? MED_PLANET_INFO[pid].ta : MED_PLANET_INFO[pid].en,
          sys: isTa ? MED_PLANET_INFO[pid].sysTa : MED_PLANET_INFO[pid].sysEn,
          rupas,
          req,
          pct,
          isLow: rupas > 0 && rupas < req,
        };
      });

      const watchpoints = [];
      const seenWp = new Set();
      normPlanets.forEach((p) => {
        const isDusthana = [6, 8, 12].includes(p.bhava);
        const dig = String(p.dignity || '').toLowerCase();
        const isWeak = dig.includes('debilitated') || dig.includes('enemy') || dig.includes('neecha');
        if ((isDusthana || isWeak || p.isRetrograde) && !seenWp.has(p.pid)) {
          seenWp.add(p.pid);
          watchpoints.push({
            pid: p.pid,
            name: isTa ? MED_PLANET_INFO[p.pid].ta : MED_PLANET_INFO[p.pid].en,
            house: p.bhava || '-',
            sys: isTa ? MED_PLANET_INFO[p.pid].sysTa : MED_PLANET_INFO[p.pid].sysEn,
            rem: isTa ? MED_PLANET_INFO[p.pid].remTa : MED_PLANET_INFO[p.pid].remEn,
          });
        }
      });

      pages.push({
        key: 'sec-39-a',
        render: () => (
          <div className="h-full flex flex-col">
            <A5SectionBanner
              num="39"
              titleEn="Medical Astrology (Ayur Jyotish) — Constitution & Health Houses"
              titleTa="மருத்துவ ஜோதிடம் (ஆயுர் ஜோதிடம்) — திரிதோஷம் & ஆரோக்கிய வீடுகள்"
              badge="Ayur Jyotish"
              isTa={isTa}
            />
            <div className="space-y-2.5 flex-1">
              <div className="p-2 rounded border border-amber-300/80 bg-[#FFFDF7]">
                <div className="flex items-center justify-between text-[11px] font-black text-[#7A1A22] mb-1.5">
                  <span>{isTa ? 'ஆயுர்வேத திரிதோஷ அமைப்பு' : 'Ayurvedic Tridosha Constitution (Prakriti)'}</span>
                  <span className="px-1.5 py-0.5 rounded bg-amber-100 text-amber-900 border border-amber-300 text-[10px]">
                    {isTa ? `முதன்மை: ${dominantDosha.ta}` : `Dominant: ${dominantDosha.en}`}
                  </span>
                </div>
                <div className="grid grid-cols-3 gap-2 text-[10.5px]">
                  {[
                    { label: isTa ? 'வாதம்' : 'Vata (Air)', pct: vataPct, bar: 'bg-sky-600' },
                    { label: isTa ? 'பித்தம்' : 'Pitta (Fire)', pct: pittaPct, bar: 'bg-amber-600' },
                    { label: isTa ? 'கபம்' : 'Kapha (Water)', pct: kaphaPct, bar: 'bg-emerald-600' },
                  ].map((d) => (
                    <div key={d.label} className="p-1.5 rounded bg-white border border-stone-200">
                      <div className="flex justify-between font-bold text-stone-800">
                        <span>{d.label}</span>
                        <span>{d.pct}%</span>
                      </div>
                      <div className="w-full h-1.5 bg-stone-200 rounded-full mt-1 overflow-hidden">
                        <div className={`h-full ${d.bar}`} style={{ width: `${d.pct}%` }} />
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2 text-[10.5px]">
                <div className="p-2 rounded border border-amber-300/80 bg-amber-50/40">
                  <div className="font-black text-[#7A1A22]">{isTa ? '22-ஆம் திரேக்காணம் (கரேசன்)' : '22nd Drekkana (Kharesha)'}</div>
                  <div className="text-stone-800 font-semibold mt-0.5">
                    {isTa ? SIGN_NAMES[drek22Idx]?.ta : SIGN_NAMES[drek22Idx]?.en} • {isTa ? 'அதிபதி:' : 'Lord:'}{' '}
                    <strong>{isTa ? MED_PLANET_INFO[khareshaId]?.ta : MED_PLANET_INFO[khareshaId]?.en}</strong>
                  </div>
                </div>
                <div className="p-2 rounded border border-amber-300/80 bg-amber-50/40">
                  <div className="font-black text-[#7A1A22]">{isTa ? '64-ஆம் நவாம்சம்' : '64th Navamsa Indicator'}</div>
                  <div className="text-stone-800 font-semibold mt-0.5">
                    {isTa ? SIGN_NAMES[nav64Idx]?.ta : SIGN_NAMES[nav64Idx]?.en} • {isTa ? 'அதிபதி:' : 'Lord:'}{' '}
                    <strong>{isTa ? MED_PLANET_INFO[nav64LordId]?.ta : MED_PLANET_INFO[nav64LordId]?.en}</strong>
                  </div>
                </div>
              </div>

              <table className="w-full border-collapse text-[10.5px] border border-stone-300">
                <thead>
                  <tr className="bg-[#FAF3E0] text-[#7A1A22] font-black">
                    <th className="p-1.5 border border-stone-300 text-left">{isTa ? 'ஆரோக்கிய வீடு' : 'Health House'}</th>
                    <th className="p-1.5 border border-stone-300 text-left">{isTa ? 'ராசி / அதிபதி' : 'Sign / Lord'}</th>
                    <th className="p-1.5 border border-stone-300 text-left">{isTa ? 'கிரகங்கள்' : 'Planets'}</th>
                    <th className="p-1.5 border border-stone-300 text-left">{isTa ? 'காலபுருஷ உடல் உறுப்பு' : 'Body System'}</th>
                  </tr>
                </thead>
                <tbody>
                  {healthHouses.map((h) => (
                    <tr key={h.bhava}>
                      <td className="p-1.5 border border-stone-300 font-bold text-[#7A1A22]">{isTa ? h.ta : h.en}</td>
                      <td className="p-1.5 border border-stone-300">{h.rasiLabel} ({h.lordLabel})</td>
                      <td className="p-1.5 border border-stone-300 font-semibold">{h.occLabel}</td>
                      <td className="p-1.5 border border-stone-300">{h.bodyLabel}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        ),
      });

      pages.push({
        key: 'sec-39-b',
        render: () => (
          <div className="h-full flex flex-col">
            <A5SectionBanner
              num="39"
              titleEn="Medical Astrology — Planetary Immunity & Wellness Guidance"
              titleTa="மருத்துவ ஜோதிடம் — கிரக ஆரோக்கிய பலம் & நல்வாழ்வு வழிகாட்டி"
              badge="Part 2"
              isTa={isTa}
            />
            <div className="space-y-2.5 flex-1">
              <table className="w-full border-collapse text-[10.5px] border border-stone-300">
                <thead>
                  <tr className="bg-[#FAF3E0] text-[#7A1A22] font-black">
                    <th className="p-1 border border-stone-300 text-left">{isTa ? 'கிரகம்' : 'Planet'}</th>
                    <th className="p-1 border border-stone-300 text-center">{isTa ? 'ஷட்பல ரூபா' : 'Shadbala'}</th>
                    <th className="p-1 border border-stone-300 text-center">{isTa ? 'நிலை' : 'Strength'}</th>
                    <th className="p-1 border border-stone-300 text-left">{isTa ? 'தொடர்புடைய உடல் அமைப்பு' : 'Associated Body Systems'}</th>
                  </tr>
                </thead>
                <tbody>
                  {medShadbala.map((row) => (
                    <tr key={row.pid}>
                      <td className="p-1 border border-stone-300 font-bold text-[#7A1A22]">{row.name}</td>
                      <td className="p-1 border border-stone-300 text-center font-mono">{row.rupas ? `${row.rupas.toFixed(2)} / ${row.req}` : '—'}</td>
                      <td className={`p-1 border border-stone-300 text-center font-bold ${row.isLow ? 'text-rose-700' : 'text-emerald-700'}`}>
                        {row.rupas ? `${row.pct}%` : '—'}
                      </td>
                      <td className="p-1 border border-stone-300">{row.sys}</td>
                    </tr>
                  ))}
                </tbody>
              </table>

              {watchpoints.length > 0 && (
                <div className="p-2 rounded border border-amber-300/80 bg-[#FFFDF7] space-y-1">
                  <div className="text-[11px] font-black text-[#7A1A22]">
                    {isTa ? 'கவனிக்க வேண்டிய உடல் அமைப்புகள் & வாழ்வியல் வழிகாட்டி' : 'Key Health Watchpoints & Wellness Guidance'}
                  </div>
                  {watchpoints.slice(0, 5).map((wp) => (
                    <div key={wp.pid} className="text-[10.2px] leading-snug border-t border-amber-200/70 pt-1">
                      <strong className="text-[#7A1A22]">{wp.name}</strong> ({isTa ? `வீடு ${wp.house}` : `H${wp.house}`} — {wp.sys}):{' '}
                      <span className="text-stone-700">{wp.rem}</span>
                    </div>
                  ))}
                </div>
              )}

              <div className="p-2 rounded border border-amber-400/70 bg-amber-50/70 text-[9.5px] text-amber-950 leading-snug">
                <strong>{isTa ? 'மருத்துவப் பொறுப்புத் துறப்பு:' : 'Medical Disclaimer:'}</strong>{' '}
                {isTa
                  ? 'மருத்துவ ஜோதிடம் பாரம்பரிய ஆன்மீக நல வழிகாட்டுதலுக்காக மட்டுமே; இது தகுதியான மருத்துவரின் பரிசோதனை அல்லது சிகிச்சைக்கு மாற்றாகாது.'
                  : 'Vedic Medical Astrology is strictly for traditional spiritual & educational awareness and is NOT a substitute for licensed medical diagnosis or treatment.'}
              </div>

              <div className="text-center pt-1">
                <span className="text-[13px] font-black text-[#7A1A22] tracking-widest border-b-2 border-[#7A1A22] pb-0.5">
                  {isTa ? '|| சுபம் ||' : '|| SUBHAM ||'}
                </span>
              </div>
            </div>
          </div>
        ),
      });
    }

    // =========================================================================
    // ASSEMBLE AUTO-NUMBERED INDEX (TOC) + PER-TITLE DIVIDER SLIDES (1 TO 39)
    // =========================================================================
    const getSecIdFromPage = (pg) => {
      const m = String(pg?.key || '').match(/^sec-(?:divider-)?(\d+)/);
      return m ? parseInt(m[1], 10) : null;
    };

    const coverPages = pages.filter((p) => String(p.key || '').startsWith('cover-'));
    const bodyPagesRaw = pages.filter((p) => !String(p.key || '').startsWith('cover-'));

    // Insert a dedicated Title Divider Slide before EACH AND EVERY selected section (01..38)
    const bodyWithDividers = [];
    const insertedSectionDividers = new Set();

    for (const pg of bodyPagesRaw) {
      const secId = getSecIdFromPage(pg);
      if (includeDividerSlides && secId && !insertedSectionDividers.has(secId)) {
        insertedSectionDividers.add(secId);
        const secMeta = HOROSCOPE_38_SECTIONS.find((s) => s.id === secId);
        if (secMeta) {
          const cleanTitle = (isTa ? secMeta.titleTa : secMeta.titleEn).replace(/^\d+\.\s*/, '');
          bodyWithDividers.push({
            key: `sec-divider-${secId}`,
            render: () => (
              <div className="h-full flex flex-col justify-between items-center text-center bg-gradient-to-b from-[#FFFDF7] via-[#FAF3E0]/70 to-[#FFFDF7] p-4 rounded-sm border border-amber-400/70">
                <div className="w-full flex items-center justify-between border-b border-amber-300/80 pb-1.5 text-[10.5px] font-bold text-amber-900/80">
                  <span>{invocationText}</span>
                  <span className="font-mono">{isTa ? `பிரிவு ${String(secId).padStart(2, '0')}` : `SECTION ${String(secId).padStart(2, '0')}`}</span>
                </div>

                <div className="my-auto py-4 px-3 space-y-3 max-w-[165mm]">
                  <div className="inline-flex items-center justify-center w-14 h-14 rounded-full bg-gradient-to-br from-[#7A1A22] to-[#99222C] text-amber-100 text-[20px] font-black shadow-md border-2 border-amber-400">
                    {String(secId).padStart(2, '0')}
                  </div>
                  <div className="text-[11px] font-extrabold uppercase tracking-[0.22em] text-amber-800">
                    {isTa ? `✦ பிரிவு ${String(secId).padStart(2, '0')} ✦` : `✦ SECTION ${String(secId).padStart(2, '0')} ✦`}
                  </div>
                  <div className="text-[20px] font-black text-[#7A1A22] leading-snug">
                    {cleanTitle}
                  </div>
                  <div className="w-28 h-[2px] bg-gradient-to-r from-transparent via-amber-500 to-transparent mx-auto" />
                </div>

                <div className="w-full text-center text-[10.5px] font-bold text-stone-700 tracking-wide border-t border-amber-300/80 pt-1.5">
                  {nativeName} • {dobDisplay} • {astrologerTitle}
                </div>
              </div>
            ),
          });
        }
      }
      bodyWithDividers.push(pg);
    }

    // Split Index entries into chunks of 20 items per Half-A4 page (10 left + 10 right) so zero clipping
    const selectedSectionsMeta = HOROSCOPE_38_SECTIONS.filter((s) => selectedIds.includes(s.id));
    const indexChunks = [];
    if (includeIndexPage && selectedSectionsMeta.length > 0) {
      for (let i = 0; i < selectedSectionsMeta.length; i += 20) {
        indexChunks.push(selectedSectionsMeta.slice(i, i + 20));
      }
    }

    // Reserve exact positions first so we can compute 100% accurate live page numbers for every section
    const indexPlaceholders = indexChunks.map((_, idx) => ({ key: `index-page-${idx + 1}`, render: () => null }));
    const assembled = [...coverPages, ...indexPlaceholders, ...bodyWithDividers];

    const sectionStartPageMap = {};
    assembled.forEach((p, idx) => {
      const sId = getSecIdFromPage(p);
      if (sId && !sectionStartPageMap[sId]) {
        sectionStartPageMap[sId] = idx + 1;
      }
    });

    // Now hydrate Index (Table of Contents) pages with exact live page numbers
    const indexPagesHydrated = indexChunks.map((chunk, idx) => ({
      key: `index-page-${idx + 1}`,
      render: () => (
        <div className="h-full flex flex-col">
          <A5SectionBanner
            num="IDX"
            titleEn={`Table of Contents / Index${indexChunks.length > 1 ? ` (${idx + 1}/${indexChunks.length})` : ''}`}
            titleTa={`பொருளடக்கம் / அட்டவணை${indexChunks.length > 1 ? ` (${idx + 1}/${indexChunks.length})` : ''}`}
            badge={`${selectedSectionsMeta.length} ${isTa ? 'பிரிவுகள்' : 'Sections'}`}
            isTa={isTa}
          />
          <div className="grid grid-cols-2 gap-x-3 gap-y-1 flex-1 content-start pt-0.5">
            {chunk.map((sec) => {
              const pgNum = sectionStartPageMap[sec.id] || '—';
              return (
                <div
                  key={sec.id}
                  className="flex items-center justify-between gap-1.5 border-b border-dotted border-amber-400/80 py-0.5 text-[10.5px]"
                >
                  <div className="flex items-center gap-1.5 min-w-0">
                    <span className="font-black text-[#7A1A22] shrink-0">
                      {String(sec.id).padStart(2, '0')}.
                    </span>
                    <span className="font-semibold text-stone-800 leading-tight">
                      {(isTa ? sec.titleTa : sec.titleEn).replace(/^\d+\.\s*/, '')}
                    </span>
                  </div>
                  <span className="font-mono font-black text-[#7A1A22] bg-amber-50 px-1.5 py-0.2 rounded border border-amber-300/70 shrink-0 text-[10px]">
                    {pgNum}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      ),
    }));

    const finalPages = [...coverPages, ...indexPagesHydrated, ...bodyWithDividers];
    return finalPages.map((p, idx) => ({ ...p, pageNo: idx + 1, totalPages: finalPages.length }));
  }, [horoscope, selectedIds, includeIndexPage, includeDividerSlides, isTa, birthData, chartStyle, letterhead, companyBranding, user, astrologerTitle, astrologerSubTitle, astrologerAddress, astrologerContact, invocationText, nativeName, dobDisplay, summary]);

  const pagesContainerRef = useRef(null);

  // Strict A5 Auto-Fit Guard: ensures every page body fits cleanly inside its exact 142mm A5 frame with zero clipping
  useLayoutEffect(() => {
    const root = pagesContainerRef.current;
    if (!root) return;
    const fitAllPages = () => {
      const slots = root.querySelectorAll('.a5-body-slot');
      slots.forEach((slot) => {
        const content = slot.firstElementChild;
        if (!content) return;
        content.style.zoom = '1';
        const availH = slot.clientHeight;
        const neededH = content.scrollHeight;
        if (availH > 0 && neededH > availH + 1) {
          const ratio = Math.max(0.72, Math.min(1, (availH - 1) / neededH));
          content.style.zoom = ratio.toFixed(4);
        }
      });
    };
    fitAllPages();
    const t = setTimeout(fitAllPages, 150);
    return () => clearTimeout(t);
  }, [generatedPages, lang]);

  return (
    <div className="space-y-4">
      {/* TOP INTERACTIVE CONTROL BAR (Screen Only) */}
      <div className="bg-white/95 dark:bg-[#251E1A] p-4 rounded-2xl border border-amber-900/15 dark:border-amber-500/20 shadow-xs space-y-3 no-print">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-stone-200 dark:border-stone-800 pb-3">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#7A1A22] to-[#99222C] text-amber-100 flex items-center justify-center text-xl shadow-sm">
              📖
            </div>
            <div>
              <h2 className="text-base font-black text-[#7A1A22] dark:text-[#E8838B] tracking-tight flex flex-wrap items-center gap-2">
                <span>{isTa ? 'முழுமையான 39-பிரிவு ஜாதக புத்தகம்' : 'Complete 39-Section Horoscope Booklet'}</span>
                <span className="text-xs px-2 py-0.5 rounded-full bg-amber-100 dark:bg-amber-950 text-amber-900 dark:text-amber-300 font-bold border border-amber-300 dark:border-amber-700/60">
                  {isTa ? 'Half A4 (A5: 148 × 210 மி.மீ)' : 'Half A4 (A5: 148 × 210 mm)'}
                </span>
              </h2>
              <p className="text-[13px] text-stone-600 dark:text-stone-400">
                {isTa
                  ? 'பக்கங்கள் 1–3 (முகப்பு, இறை வணக்கம், ஜோதிடர் & ஆஸ்ட்ரோஜித் விவரம்) + 39 ஜாதகப் பிரிவுகள் (மருத்துவ ஜோதிடம் உட்பட) முழுமையாக.'
                  : 'Pages 1–3 (Native Cover, Sacred Invocations, Astrologer & Astrojit Details) + all 39 complete Horoscope sections (including Medical Astrology).'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <div className="px-3 py-1.5 rounded-xl bg-amber-50 dark:bg-amber-950/60 text-[#7A1A22] dark:text-amber-200 border border-amber-300 dark:border-amber-700 text-xs font-bold">
              {isTa
                ? `${selectedIds.length} பிரிவுகள் • ${generatedPages.length} A5 பக்கங்கள்`
                : `${selectedIds.length} Sections • ${generatedPages.length} A5 Pages`}
            </div>

            <div className="flex items-center bg-stone-100 dark:bg-stone-800 p-0.5 rounded-xl border border-stone-200 dark:border-stone-700">
              <button
                type="button"
                onClick={() => setChartStyle('south')}
                className={`px-2.5 py-1 rounded-lg text-xs font-bold cursor-pointer ${
                  chartStyle === 'south' ? 'bg-amber-600 text-white' : 'text-stone-600 dark:text-stone-400'
                }`}
              >
                {isTa ? 'தென்னிந்தியா' : 'South'}
              </button>
              <button
                type="button"
                onClick={() => setChartStyle('north')}
                className={`px-2.5 py-1 rounded-lg text-xs font-bold cursor-pointer ${
                  chartStyle === 'north' ? 'bg-amber-600 text-white' : 'text-stone-600 dark:text-stone-400'
                }`}
              >
                {isTa ? 'வடஇந்தியா' : 'North'}
              </button>
            </div>

            {onSwitchToOnePage && (
              <button
                type="button"
                onClick={onSwitchToOnePage}
                className="px-3 py-1.5 rounded-xl bg-stone-100 dark:bg-stone-800/80 hover:bg-stone-200 dark:hover:bg-stone-700 text-stone-700 dark:text-stone-300 border border-stone-300 dark:border-stone-600 text-xs font-bold cursor-pointer"
              >
                {isTa ? '1-பக்க A4' : '1-Page A4'}
              </button>
            )}

            {onSwitchToScreen && (
              <button
                type="button"
                onClick={onSwitchToScreen}
                className="px-3 py-1.5 rounded-xl bg-stone-100 dark:bg-stone-800/80 hover:bg-stone-200 dark:hover:bg-stone-700 text-stone-700 dark:text-stone-300 border border-stone-300 dark:border-stone-600 text-xs font-bold cursor-pointer flex items-center gap-1"
              >
                <Monitor className="w-3.5 h-3.5" />
                <span>{isTa ? 'திரை' : 'Screen'}</span>
              </button>
            )}

            <button
              type="button"
              onClick={handlePrint}
              className="px-4 py-1.5 rounded-xl bg-gradient-to-r from-[#7A1A22] to-[#99222C] hover:from-[#5C1017] hover:to-[#7A1A22] text-amber-100 text-xs font-bold cursor-pointer flex items-center gap-1.5 shadow-sm"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>{isTa ? 'அரை A4 அச்சு / PDF' : 'Print / Save Half-A4 PDF'}</span>
            </button>
          </div>
        </div>

        {/* 38-Section Filter Checkboxes */}
        <div className="flex items-center gap-2 flex-wrap">
          <button type="button" onClick={selectAll} className="px-2.5 py-1 rounded-lg bg-amber-100 dark:bg-amber-900/40 hover:bg-amber-200 dark:hover:bg-amber-900/60 text-[#7A1A22] dark:text-amber-300 text-[13px] font-bold cursor-pointer">
            {isTa ? 'அனைத்தும் (38)' : 'Select All (38)'}
          </button>
          <button type="button" onClick={selectCore} className="px-2.5 py-1 rounded-lg bg-stone-100 dark:bg-stone-800/80 hover:bg-stone-200 dark:hover:bg-stone-700 text-stone-700 dark:text-stone-300 text-[13px] font-bold cursor-pointer">
            {isTa ? 'முக்கிய பிரிவுகள்' : 'Core Summary'}
          </button>
          <button type="button" onClick={clearAll} className="px-2.5 py-1 rounded-lg bg-stone-100 dark:bg-stone-800/80 hover:bg-stone-200 dark:hover:bg-stone-700 text-stone-500 dark:text-stone-400 text-[13px] font-bold cursor-pointer">
            {isTa ? 'அனைத்தும் நீக்கு' : 'Clear All'}
          </button>

          <span className="h-4 w-px bg-stone-300 dark:bg-stone-700 mx-1 hidden sm:inline-block" />

          <button
            type="button"
            onClick={() => setIncludeIndexPage((v) => !v)}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-[12px] font-bold cursor-pointer transition-all ${
              includeIndexPage
                ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-400 text-emerald-800 dark:text-emerald-300'
                : 'bg-white dark:bg-stone-900 border-stone-200 dark:border-stone-700 text-stone-500'
            }`}
          >
            {includeIndexPage ? <CheckSquare className="w-3.5 h-3.5" /> : <Square className="w-3.5 h-3.5" />}
            <span>{isTa ? 'பொருளடக்கம் (Index)' : 'Index (TOC)'}</span>
          </button>

          <button
            type="button"
            onClick={() => setIncludeDividerSlides((v) => !v)}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-[12px] font-bold cursor-pointer transition-all ${
              includeDividerSlides
                ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-400 text-emerald-800 dark:text-emerald-300'
                : 'bg-white dark:bg-stone-900 border-stone-200 dark:border-stone-700 text-stone-500'
            }`}
          >
            {includeDividerSlides ? <CheckSquare className="w-3.5 h-3.5" /> : <Square className="w-3.5 h-3.5" />}
            <span>{isTa ? 'தலைப்புப் பிரிவுப் பக்கங்கள்' : 'Title Divider Slides'}</span>
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-1.5">
          {HOROSCOPE_38_SECTIONS.map(sec => {
            const active = selectedIds.includes(sec.id);
            return (
              <button
                key={sec.id}
                type="button"
                onClick={() => toggleSection(sec.id)}
                className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-left text-[13px] font-semibold transition-all cursor-pointer ${
                  active
                    ? 'bg-amber-50/90 dark:bg-amber-950/30 border-amber-400 text-[#7A1A22] dark:text-amber-300'
                    : 'bg-white dark:bg-[#1E1815] border-stone-200 dark:border-stone-700 text-stone-500 dark:text-stone-400 hover:bg-stone-50 dark:hover:bg-stone-800'
                }`}
              >
                {active ? <CheckSquare className="w-3.5 h-3.5 text-[#7A1A22] dark:text-amber-300 shrink-0" /> : <Square className="w-3.5 h-3.5 text-stone-400 shrink-0" />}
                <span className="truncate">{isTa ? sec.titleTa : sec.titleEn}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* STRICT A5 / HALF-A4 MULTI-PAGE PRINT CANVAS (Exact 210 x 148 mm A5 Landscape Frame on Top Half of A4) */}
      <div className="w-full overflow-x-auto pb-8">
        <div id="astrojit-horoscope-multipage" ref={pagesContainerRef} className="space-y-6 print:space-y-0">
          {generatedPages.length === 0 ? (
            <div className="bg-white dark:bg-[#1E1815] p-8 text-center text-stone-500 dark:text-stone-400 border border-stone-300 dark:border-stone-600 max-w-[210mm] mx-auto rounded-xl">
              {isTa ? 'எந்தப் பிரிவும் தேர்ந்தெடுக்கப்படவில்லை.' : 'No sections selected. Please select sections above.'}
            </div>
          ) : (
            generatedPages.map((pg) => (
              <div
                key={pg.key}
                className="bg-white text-black mx-auto shadow-xl p-[3mm] print:p-0 print:shadow-none print:break-after-page half-a4-sheet flex flex-col justify-start"
                style={{
                  width: '210mm',
                  maxWidth: '210mm',
                  height: '148mm',
                  minHeight: '148mm',
                  maxHeight: '148mm',
                  overflow: 'hidden',
                  boxSizing: 'border-box',
                  pageBreakAfter: 'always',
                  breakAfter: 'page',
                  fontFamily:
                    lang === 'ta'
                      ? "'Noto Serif Tamil', 'Nirmala UI', Georgia, serif"
                      : lang === 'kn'
                      ? "'Noto Sans Kannada', 'Nirmala UI', sans-serif"
                      : lang === 'hi'
                      ? "'Noto Sans Devanagari', 'Nirmala UI', sans-serif"
                      : lang === 'te'
                      ? "'Noto Sans Telugu', 'Nirmala UI', sans-serif"
                      : lang === 'bn'
                      ? "'Noto Sans Bengali', 'Nirmala UI', sans-serif"
                      : "'Source Serif 4', Georgia, serif"
                }}
              >
                {/* Maroon & Gold Traditional Outer Frame — STRICT 142mm A5 height across every single page */}
                <div
                  className="border-[2px] border-[#7A1A22] p-[2px] flex flex-col shrink-0 overflow-hidden bg-white a5-strict-frame"
                  style={{ height: '142mm', minHeight: '142mm', maxHeight: '142mm', overflow: 'hidden', boxSizing: 'border-box' }}
                >
                  <div className="border border-amber-500/80 p-2 flex-1 min-h-0 flex flex-col justify-between bg-white overflow-hidden">
                    {/* Running Page Header (Pages 2+) */}
                    {pg.pageNo > 1 && (
                      <div className="flex items-center justify-between gap-2 border-b border-amber-400/70 pb-0.5 mb-1 text-[11px] font-bold shrink-0">
                        <span className="text-[#7A1A22] shrink-0">{nativeName} • {dobDisplay}</span>
                        <span className="uppercase text-stone-600 text-center flex-1 leading-tight truncate">{astrologerTitle}</span>
                        <span className="font-mono text-[#7A1A22] shrink-0">{pg.pageNo} / {pg.totalPages}</span>
                      </div>
                    )}

                    {/* Main Page Body — strictly bounded inside A5 height with automatic scale-to-fit */}
                    <div className="flex-1 min-h-0 overflow-hidden a5-body-slot">
                      <div className="h-full w-full">
                        {pg.render()}
                      </div>
                    </div>

                    {/* Running Page Footer */}
                    <div className="border-t border-amber-400/70 mt-1 pt-0.5 flex justify-between items-center text-[10.8px] text-stone-600 font-mono shrink-0">
                      <span>{printedDateTime} • {isTa ? 'திருக்கணித பஞ்சாங்கம் (லஹிரி)' : 'Thirukanitha Ephemeris (Lahiri)'}</span>
                      <span data-no-translate="true">
                        {isTa
                          ? `ஆஸ்ட்ரோஜித் • பக்கம் ${pg.pageNo} / ${pg.totalPages}`
                          : lang === 'kn'
                          ? `ಆಸ್ಟ್ರೋಜಿತ್ • ಪುಟ ${pg.pageNo} / ${pg.totalPages}`
                          : lang === 'hi'
                          ? `एस्ट्रोजित • पृष्ठ ${pg.pageNo} / ${pg.totalPages}`
                          : lang === 'te'
                          ? `ఆస్ట్రోజిత్ • పేజీ ${pg.pageNo} / ${pg.totalPages}`
                          : lang === 'bn'
                          ? `অ্যাস্ট্রোজিত • পৃষ্ঠা ${pg.pageNo} / ${pg.totalPages}`
                          : `AstroJit • Page ${pg.pageNo} / ${pg.totalPages}`}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
