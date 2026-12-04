import React, { useState, useMemo, useEffect } from 'react';
import {
  Printer,
  CheckSquare,
  Square,
  Monitor
} from 'lucide-react';
import { useLang } from '../i18n';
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
  { num: 1, ta: 'à®®à¯‡à®·à®®à¯', en: 'Aries', shortTa: 'à®®à¯‡à®·', shortEn: 'Ari' },
  { num: 2, ta: 'à®°à®¿à®·à®ªà®®à¯', en: 'Taurus', shortTa: 'à®°à®¿à®·', shortEn: 'Tau' },
  { num: 3, ta: 'à®®à®¿à®¤à¯à®©à®®à¯', en: 'Gemini', shortTa: 'à®®à®¿à®¤à¯', shortEn: 'Gem' },
  { num: 4, ta: 'à®•à®Ÿà®•à®®à¯', en: 'Cancer', shortTa: 'à®•à®Ÿ', shortEn: 'Can' },
  { num: 5, ta: 'à®šà®¿à®®à¯à®®à®®à¯', en: 'Leo', shortTa: 'à®šà®¿à®®à¯', shortEn: 'Leo' },
  { num: 6, ta: 'à®•à®©à¯à®©à®¿', en: 'Virgo', shortTa: 'à®•à®©à¯', shortEn: 'Vir' },
  { num: 7, ta: 'à®¤à¯à®²à®¾à®®à¯', en: 'Libra', shortTa: 'à®¤à¯à®²à®¾', shortEn: 'Lib' },
  { num: 8, ta: 'à®µà®¿à®°à¯à®šà¯à®šà®¿à®•à®®à¯', en: 'Scorpio', shortTa: 'à®µà®¿à®°à¯', shortEn: 'Sco' },
  { num: 9, ta: 'à®¤à®©à¯à®šà¯', en: 'Sagittarius', shortTa: 'à®¤à®©à¯', shortEn: 'Sag' },
  { num: 10, ta: 'à®®à®•à®°à®®à¯', en: 'Capricorn', shortTa: 'à®®à®•', shortEn: 'Cap' },
  { num: 11, ta: 'à®•à¯à®®à¯à®ªà®®à¯', en: 'Aquarius', shortTa: 'à®•à¯à®®à¯', shortEn: 'Aqu' },
  { num: 12, ta: 'à®®à¯€à®©à®®à¯', en: 'Pisces', shortTa: 'à®®à¯€à®©', shortEn: 'Pis' }
];

const PLANET_SHORT_EN = {
  lagna: 'Lag', sun: 'Sun', moon: 'Moo', mars: 'Mar',
  mercury: 'Mer', jupiter: 'Jup', venus: 'Ven', saturn: 'Sat',
  rahu: 'Rah', ketu: 'Ket', mandi: 'Man'
};

const PLANET_SHORT_TA = {
  lagna: 'à®²à®•à¯', sun: 'à®šà¯‚à®°à®¿', moon: 'à®šà®¨à¯', mars: 'à®šà¯†à®µà¯',
  mercury: 'à®ªà¯à®¤', jupiter: 'à®•à¯à®°à¯', venus: 'à®šà¯à®•à¯', saturn: 'à®šà®©à®¿',
  rahu: 'à®°à®¾à®•à¯', ketu: 'à®•à¯‡à®¤à¯', mandi: 'à®®à®¾à®¨à¯'
};

const PLANET_LORDS_TA = ['à®šà¯†à®µà¯', 'à®šà¯à®•à¯', 'à®ªà¯à®¤', 'à®šà®¨à¯', 'à®šà¯‚à®°à®¿', 'à®ªà¯à®¤', 'à®šà¯à®•à¯', 'à®šà¯†à®µà¯', 'à®•à¯à®°à¯', 'à®šà®©à®¿', 'à®šà®©à®¿', 'à®•à¯à®°à¯'];
const PLANET_LORDS_EN = ['Mars', 'Venus', 'Mercury', 'Moon', 'Sun', 'Mercury', 'Venus', 'Mars', 'Jupiter', 'Saturn', 'Saturn', 'Jupiter'];
const NAK_LORD_TA = {
  Ketu: 'à®•à¯‡à®¤à¯', Venus: 'à®šà¯à®•à¯à®•à®¿à®°à®©à¯', Sun: 'à®šà¯‚à®°à®¿à®¯à®©à¯', Moon: 'à®šà®¨à¯à®¤à®¿à®°à®©à¯',
  Mars: 'à®šà¯†à®µà¯à®µà®¾à®¯à¯', Rahu: 'à®°à®¾à®•à¯', Jupiter: 'à®•à¯à®°à¯', Saturn: 'à®šà®©à®¿', Mercury: 'à®ªà¯à®¤à®©à¯'
};

const RASI_SYMBOLS = [
  { glyph: 'â™ˆ', emblemEn: 'Ram', emblemTa: 'à®†à®Ÿà¯', img: '/rasi/aries.jpg' },
  { glyph: 'â™‰', emblemEn: 'Bull', emblemTa: 'à®Žà®°à¯à®¤à¯', img: '/rasi/taurus.svg' },
  { glyph: 'â™Š', emblemEn: 'Twins', emblemTa: 'à®‡à®°à®Ÿà¯à®Ÿà¯ˆà®¯à®°à¯', img: '/rasi/gemini.svg' },
  { glyph: 'â™‹', emblemEn: 'Crab', emblemTa: 'à®¨à®£à¯à®Ÿà¯', img: '/rasi/cancer.svg' },
  { glyph: 'â™Œ', emblemEn: 'Lion', emblemTa: 'à®šà®¿à®™à¯à®•à®®à¯', img: '/rasi/leo.svg' },
  { glyph: 'â™', emblemEn: 'Maiden', emblemTa: 'à®•à®©à¯à®©à®¿', img: '/rasi/virgo.svg' },
  { glyph: 'â™Ž', emblemEn: 'Scales', emblemTa: 'à®¤à¯à®²à®¾à®•à¯à®•à¯‹à®²à¯', img: '/rasi/libra.jpg' },
  { glyph: 'â™', emblemEn: 'Scorpion', emblemTa: 'à®¤à¯‡à®³à¯', img: '/rasi/scorpio.jpg' },
  { glyph: 'â™', emblemEn: 'Bow', emblemTa: 'à®µà®¿à®²à¯', img: '/rasi/sagittarius.jpg' },
  { glyph: 'â™‘', emblemEn: 'Crocodile', emblemTa: 'à®®à®•à®°à®®à¯', img: '/rasi/capricorn.jpg' },
  { glyph: 'â™’', emblemEn: 'Water Pot', emblemTa: 'à®•à¯à®Ÿà®®à¯', img: '/rasi/aquarius.jpg' },
  { glyph: 'â™“', emblemEn: 'Twin Fish', emblemTa: 'à®‡à®°à®Ÿà¯à®Ÿà¯ˆ à®®à¯€à®©à¯', img: '/rasi/pisces.jpg' }
];

const BHUKTI_PHALAM_MAP = {
  ketu: {
    en: 'Spiritual growth, research, pilgrimage, detachment, intuition, and sudden karmic shifts.',
    ta: 'à®†à®©à¯à®®à¯€à®• à®µà®³à®°à¯à®šà¯à®šà®¿, à®†à®°à®¾à®¯à¯à®šà¯à®šà®¿, à®ªà¯à®©à®¿à®¤à®ªà¯ à®ªà®¯à®£à®®à¯, à®‰à®³à¯à®³à¯à®£à®°à¯à®µà¯ à®®à®±à¯à®±à¯à®®à¯ à®¤à®¿à®Ÿà¯€à®°à¯ à®•à®°à¯à®® à®®à®¾à®±à¯à®±à®™à¯à®•à®³à¯.'
  },
  venus: {
    en: 'Marriage harmony, vehicles, comforts, artistic pursuits, wealth flow, and domestic happiness.',
    ta: 'à®¤à®¿à®°à¯à®®à®£ à®šà¯à®ªà®•à®¾à®°à®¿à®¯à®®à¯, à®µà®¾à®•à®©-à®šà¯Šà®¤à¯à®¤à¯ à®šà¯‡à®°à¯à®•à¯à®•à¯ˆ, à®•à®²à¯ˆ à®µà¯†à®±à¯à®±à®¿, à®¤à®© à®µà®°à®µà¯ à®®à®±à¯à®±à¯à®®à¯ à®‡à®²à¯à®²à®± à®šà¯à®•à®®à¯.'
  },
  sun: {
    en: 'Authority, government favor, father blessings, career recognition, and leadership elevation.',
    ta: 'à®…à®°à®šà¯ à®…à®©à¯à®•à¯‚à®²à®®à¯, à®¤à®²à¯ˆà®®à¯ˆà®ªà¯ à®ªà®¤à®µà®¿, à®¤à®¨à¯à®¤à¯ˆ à®†à®šà®¿, à®‰à®¤à¯à®¤à®¿à®¯à¯‹à®• à®‰à®¯à®°à¯à®µà¯ à®®à®±à¯à®±à¯à®®à¯ à®•à¯Œà®°à®µà®®à¯.'
  },
  moon: {
    en: 'Mental peace, maternal support, public goodwill, travel, and steady emotional well-being.',
    ta: 'à®®à®© à®…à®®à¯ˆà®¤à®¿, à®¤à®¾à®¯à®¾à®°à¯ à®†à®¤à®°à®µà¯, à®ªà¯Šà®¤à¯à®®à®•à¯à®•à®³à¯ à®¨à®©à¯à®®à®¤à®¿à®ªà¯à®ªà¯, à®ªà®¯à®£à®®à¯ à®®à®±à¯à®±à¯à®®à¯ à®šà¯à®ª à®¨à®²à®©à¯.'
  },
  mars: {
    en: 'Courage, land/property gains, technical skill, victory over rivals, and decisive action.',
    ta: 'à®¤à¯ˆà®°à®¿à®¯à®®à¯, à®ªà¯‚à®®à®¿-à®®à®©à¯ˆ à®²à®¾à®ªà®®à¯, à®¤à¯Šà®´à®¿à®²à¯à®¨à¯à®Ÿà¯à®ª à®µà¯†à®±à¯à®±à®¿, à®Žà®¤à®¿à®°à®¿ à®œà¯†à®¯à®®à¯ à®®à®±à¯à®±à¯à®®à¯ à®µà¯€à®°à®¿à®¯ à®šà¯†à®¯à®²à¯.'
  },
  rahu: {
    en: 'Foreign opportunities, unconventional gains, technology, sudden expansion, and ambition.',
    ta: 'à®µà¯†à®³à®¿à®¨à®¾à®Ÿà¯à®Ÿà¯ à®µà®¾à®¯à¯à®ªà¯à®ªà¯, à®¨à®µà¯€à®© à®¤à¯Šà®´à®¿à®²à¯à®¨à¯à®Ÿà¯à®ªà®®à¯, à®¤à®¿à®Ÿà¯€à®°à¯ à®µà®³à®°à¯à®šà¯à®šà®¿ à®®à®±à¯à®±à¯à®®à¯ à®ªà¯à®¤à®¿à®¯ à®®à¯à®¯à®±à¯à®šà®¿.'
  },
  jupiter: {
    en: 'Wisdom, progeny blessings, dharma, financial prosperity, higher learning, and auspicious rites.',
    ta: 'à®žà®¾à®©à®®à¯, à®ªà¯à®¤à¯à®¤à®¿à®° à®ªà®¾à®•à¯à®•à®¿à®¯à®®à¯, à®¤à®°à¯à®® à®šà®¿à®¨à¯à®¤à®©à¯ˆ, à®¤à®© à®µà®¿à®°à¯à®¤à¯à®¤à®¿, à®•à®²à¯à®µà®¿ à®®à®±à¯à®±à¯à®®à¯ à®šà¯à®ª à®•à®¾à®°à®¿à®¯à®™à¯à®•à®³à¯.'
  },
  saturn: {
    en: 'Disciplined hard work, long-term stability, service, karmic justice, and enduring rewards.',
    ta: 'à®‰à®´à¯ˆà®ªà¯à®ªà®¾à®²à¯ à®‰à®¯à®°à¯à®µà¯, à®¨à¯€à®£à¯à®Ÿà®•à®¾à®² à®¨à®¿à®²à¯ˆà®¤à¯à®¤à®©à¯à®®à¯ˆ, à®šà¯‡à®µà¯ˆ à®®à®©à®ªà¯à®ªà®¾à®©à¯à®®à¯ˆ à®®à®±à¯à®±à¯à®®à¯ à®¨à®¿à®²à¯ˆà®¯à®¾à®© à®ªà®²à®©à¯.'
  },
  mercury: {
    en: 'Intellect, commerce, communication, education, analytical mastery, and business gains.',
    ta: 'à®ªà¯à®¤à¯à®¤à®¿ à®•à¯‚à®°à¯à®®à¯ˆ, à®µà®¿à®¯à®¾à®ªà®¾à®° à®²à®¾à®ªà®®à¯, à®•à®²à¯à®µà®¿ à®µà¯†à®±à¯à®±à®¿, à®ªà¯‡à®šà¯à®šà¯à®¤à¯ à®¤à®¿à®±à®®à¯ˆ à®®à®±à¯à®±à¯à®®à¯ à®•à®£à®•à¯à®•à¯-à®µà®£à®¿à®•à®®à¯.'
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
  { id: 1, titleEn: '1. Birth Summary & Panchangam', titleTa: '1. à®œà®©à®© à®µà®¿à®µà®°à®•à¯ à®•à¯à®±à®¿à®ªà¯à®ªà¯ & à®ªà®žà¯à®šà®¾à®™à¯à®•à®®à¯' },
  { id: 2, titleEn: '2. Rasi (D1) & Navamsa (D9)', titleTa: '2. à®°à®¾à®šà®¿ (D1) & à®¨à®µà®¾à®®à¯à®šà®®à¯ (D9)' },
  { id: 3, titleEn: '3. Nirayana Planetary Positions', titleTa: '3. à®¨à®¿à®°à®¾à®¯à®£ à®•à®¿à®°à®• à®¨à®¿à®²à¯ˆà®•à®³à¯' },
  { id: 4, titleEn: '4. Bhava Chart & Hora Chart (D2)', titleTa: '4. à®ªà®¾à®µà®• à®•à®Ÿà¯à®Ÿà®®à¯ & à®“à®°à¯ˆ (D2)' },
  { id: 5, titleEn: '5. Drekkana (D3) & Chaturthamsa (D4)', titleTa: '5. à®¤à®¿à®°à¯‡à®•à¯à®•à®¾à®£à®®à¯ (D3) & à®šà®¤à¯à®°à¯à®¤à¯à®¤à®¾à®®à¯à®šà®®à¯ (D4)' },
  { id: 6, titleEn: '6. Shashtamsa (D6) & Saptamsa (D7)', titleTa: '6. à®·à®·à¯à®Ÿà®¾à®®à¯à®šà®®à¯ (D6) & à®šà®ªà¯à®¤à®¾à®®à¯à®šà®®à¯ (D7)' },
  { id: 7, titleEn: '7. Ashtamsa (D8) & Dasamsa (D10)', titleTa: '7. à®…à®·à¯à®Ÿà®¾à®®à¯à®šà®®à¯ (D8) & à®¤à®šà®¾à®®à¯à®šà®®à¯ (D10)' },
  { id: 8, titleEn: '8. Dwadasamsa (D12) & Shodasamsa (D16)', titleTa: '8. à®¤à¯à®µà®¾à®¤à®šà®¾à®®à¯à®šà®®à¯ (D12) & à®·à¯‹à®Ÿà®šà®¾à®®à¯à®šà®®à¯ (D16)' },
  { id: 9, titleEn: '9. Vimsamsa (D20) & Chaturvimsamsa (D24)', titleTa: '9. à®µà®¿à®®à¯à®šà®¾à®®à¯à®šà®®à¯ (D20) & à®šà®¤à¯à®°à¯à®µà®¿à®®à¯à®šà®¾à®®à¯à®šà®®à¯ (D24)' },
  { id: 10, titleEn: '10. Saptavimsamsa (D27) & Trimsamsa (D30)', titleTa: '10. à®šà®ªà¯à®¤à®µà®¿à®®à¯à®šà®¾à®®à¯à®šà®®à¯ (D27) & à®¤à®¿à®°à®¿à®®à¯à®šà®¾à®®à¯à®šà®®à¯ (D30)' },
  { id: 11, titleEn: '11. Khavedamsa (D40) & Akshavedamsa (D45)', titleTa: '11. à®•à®µà¯‡à®¤à®¾à®®à¯à®šà®®à¯ (D40) & à®…à®•à¯à®·à®µà¯‡à®¤à®¾à®®à¯à®šà®®à¯ (D45)' },
  { id: 12, titleEn: '12. Shashtiamsa (D60)', titleTa: '12. à®·à®·à¯à®Ÿà®¿à®¯à®¾à®®à¯à®šà®®à¯ (D60)' },
  { id: 13, titleEn: '13. Vimshottari Dasha, Bhuktis & 9 Antaras (120 Yrs)', titleTa: '13. à®µà®¿à®®à¯à®šà¯‹à®¤à¯à®¤à®°à®¿ à®¤à®¿à®šà¯ˆ, à®ªà¯à®•à¯à®¤à®¿ & 9 à®…à®¨à¯à®¤à®°à®™à¯à®•à®³à¯ (120 à®†)' },
  { id: 14, titleEn: '14. Sripati Bhava Sphutam & Shifts', titleTa: '14. à®¸à¯à®°à¯€à®ªà®¤à®¿ à®ªà®¾à®µ à®¸à¯à®ªà¯à®Ÿà®®à¯ & à®®à®¾à®±à¯à®±à®™à¯à®•à®³à¯' },
  { id: 15, titleEn: '15. Shadbala Analysis (7 Planets) with Bar Chart', titleTa: '15. à®·à®Ÿà¯à®ªà®²à®®à¯ à®†à®¯à¯à®µà¯ (7 à®•à®¿à®°à®•à®™à¯à®•à®³à¯) & à®µà®°à¯ˆà®ªà®Ÿà®®à¯' },
  { id: 16, titleEn: '16. Complete Bhava Bala (All 12 Houses) with Chart', titleTa: '16. à®®à¯à®´à¯à®®à¯ˆà®¯à®¾à®© à®ªà®¾à®µà®• à®ªà®²à®®à¯ (12 à®µà¯€à®Ÿà¯à®•à®³à¯) & à®µà®°à¯ˆà®ªà®Ÿà®®à¯' },
  { id: 17, titleEn: '17. Dasavarga & Dignity Strength Matrix', titleTa: '17. à®¤à®šà®µà®°à¯à®•à¯à®•à®®à¯ & à®ªà®²à®®à¯ à®…à®Ÿà¯à®Ÿà®µà®£à¯ˆ' },
  { id: 18, titleEn: '18. Shodashavarga 16-Division Sign Matrix', titleTa: '18. à®·à¯‹à®Ÿà®šà®µà®°à¯à®•à¯à®• 16 à®ªà®¿à®°à®¿à®µà¯ à®°à®¾à®šà®¿ à®…à®Ÿà¯à®Ÿà®µà®£à¯ˆ' },
  { id: 19, titleEn: '19. Ashtakavarga & Sarvashtakavarga (337 Bindus)', titleTa: '19. à®…à®·à¯à®Ÿà®•à®µà®°à¯à®•à¯à®•à®®à¯ & à®šà®°à¯à®µà®¾à®·à¯à®Ÿà®•à®µà®°à¯à®•à¯à®•à®®à¯ (337)' },
  { id: 20, titleEn: '20. Ashtakavarga Shodhana & Shodhya Pindas', titleTa: '20. à®…à®·à¯à®Ÿà®•à®µà®°à¯à®•à¯à®• à®šà¯‹à®¤à®©à¯ˆ & à®šà¯‹à®¤à®© à®ªà®¿à®£à¯à®Ÿà®®à¯' },
  { id: 21, titleEn: '21. 12-Sign Trikona & Ekadhipatya Reductions', titleTa: '21. 12 à®°à®¾à®šà®¿ à®¤à®¿à®°à®¿à®•à¯‹à®£ & à®à®•à®¾à®¤à®¿à®ªà®¤à¯à®¤à®¿à®¯ à®šà¯‹à®¤à®©à¯ˆ' },
  { id: 22, titleEn: '22. Birth Date Planetary Horas (Orai)', titleTa: '22. à®œà®©à®© à®¤à®¿à®© à®•à®¿à®°à®• à®¹à¯‹à®°à¯ˆà®•à®³à¯ (à®“à®°à¯ˆ)' },
  { id: 23, titleEn: '23. Upagrahas Chart & Gulikadi Five', titleTa: '23. à®‰à®ªà®•à®¿à®°à®• à®šà®•à¯à®•à®°à®®à¯ & à®•à¯à®³à®¿à®•à®¾à®¤à®¿ à®à®µà®°à¯' },
  { id: 24, titleEn: '24. Dhumadi Five Solar Upagrahas', titleTa: '24. à®¤à¯‚à®®à®¾à®¤à®¿ à®à®µà®°à¯ à®‰à®ªà®•à®¿à®°à®•à®™à¯à®•à®³à¯' },
  { id: 25, titleEn: '25. Special Lagnas & Auspicious Sphutas', titleTa: '25. à®šà®¿à®±à®ªà¯à®ªà¯ à®²à®•à¯à®©à®™à¯à®•à®³à¯ & à®šà¯à®ª à®¸à¯à®ªà¯à®Ÿà®™à¯à®•à®³à¯' },
  { id: 26, titleEn: '26. Sensitive & Karmic Points', titleTa: '26. à®¨à¯à®Ÿà¯à®ª à®•à®°à¯à®® à®ªà¯à®³à¯à®³à®¿à®•à®³à¯ (à®®à®¿à®°à¯à®¤à¯à®¯à¯, 64-à®®à¯ à®¨à®µà®¾à®®à¯à®šà®®à¯)' },
  { id: 27, titleEn: '27. Naisargika & Tatkalika Friendships', titleTa: '27. à®¨à¯ˆà®šà®°à¯à®•à®¿à®• & à®¤à®±à¯à®•à®¾à®² à®•à®¿à®°à®• à®¨à®Ÿà¯à®ªà¯' },
  { id: 28, titleEn: '28. Panchadha Maitri (5-Fold Relationships)', titleTa: '28. à®ªà®žà¯à®šà®¤à®¾ à®¨à®Ÿà¯à®ªà¯ (5-à®µà®•à¯ˆ à®•à®²à®ªà¯à®ªà¯)' },
  { id: 29, titleEn: '29. Planetary Avasthas & Mandala States', titleTa: '29. à®•à®¿à®°à®• à®…à®µà®¸à¯à®¤à¯ˆà®•à®³à¯ & à®®à®£à¯à®Ÿà®² à®¨à®¿à®²à¯ˆà®•à®³à¯' },
  { id: 30, titleEn: '30. Graha-to-Graha Aspect Angles Matrix', titleTa: '30. à®•à®¿à®°à®•-à®•à®¿à®°à®• à®ªà®¾à®°à¯à®µà¯ˆ à®•à¯‹à®£ à®…à®Ÿà¯à®Ÿà®µà®£à¯ˆ' },
  { id: 31, titleEn: '31. Bhava-Graha Aspect Strength & Virupas', titleTa: '31. à®ªà®¾à®µà®•-à®•à®¿à®°à®• à®ªà®¾à®°à¯à®µà¯ˆ à®µà®¿à®°à¯à®ªà®¾ à®ªà®²à®®à¯' },
  { id: 32, titleEn: '32. Pancha Pakshi (Birth Bird & Activities)', titleTa: '32. à®ªà®žà¯à®š à®ªà®Ÿà¯à®šà®¿ (à®œà®©à¯à®® à®ªà®Ÿà¯à®šà®¿ à®ªà®Ÿà®®à¯ & à®¤à¯Šà®´à®¿à®²à¯à®•à®³à¯)' },
  { id: 33, titleEn: '33. Pancha Pakshi 7-Day Weekly Timings', titleTa: '33. à®ªà®žà¯à®š à®ªà®Ÿà¯à®šà®¿ 7-à®¨à®¾à®³à¯ à®µà®¾à®° à®¨à¯‡à®° à®…à®Ÿà¯à®Ÿà®µà®£à¯ˆ' },
  { id: 34, titleEn: '34. Mahadasha Roles & 9 Tara Balas', titleTa: '34. à®®à®•à®¾à®¤à®¿à®šà¯ˆà®ªà¯ à®ªà®™à¯à®•à¯ & 9 à®¤à®¾à®°à®¾ à®ªà®²à®™à¯à®•à®³à¯' },
  { id: 35, titleEn: '35. Planetary Dignities, Aspects & Conjunctions', titleTa: '35. à®•à®¿à®°à®• à®¨à®¿à®²à¯ˆ, à®ªà®¾à®°à¯à®µà¯ˆ & à®šà¯‡à®°à¯à®•à¯à®•à¯ˆ' },
  { id: 36, titleEn: '36. Astro-Numerology (Chaldean System)', titleTa: '36. à®Žà®£à¯ à®•à®£à®¿à®¤à®®à¯ (à®šà®¾à®²à¯à®Ÿà®¿à®¯à®©à¯ à®®à¯à®±à¯ˆ)' },
  { id: 37, titleEn: '37. Jathaga Yogas (Classical Combinations)', titleTa: '37. à®œà®¾à®¤à®• à®¯à¯‹à®•à®™à¯à®•à®³à¯ (à®ªà®¾à®°à®®à¯à®ªà®°à®¿à®¯ à®…à®®à¯ˆà®ªà¯à®ªà¯à®•à®³à¯)' },
  { id: 38, titleEn: '38. Vimshottari Maha Dashas & Significations', titleTa: '38. à®µà®¿à®®à¯à®šà¯‹à®¤à¯à®¤à®°à®¿ à®®à®•à®¾à®¤à®¿à®šà¯ˆ & à®ªà¯à®•à¯à®¤à®¿ à®®à¯à®´à¯à®ªà¯ à®ªà®²à®©à¯à®•à®³à¯' }
];

// Compact South Indian Chart for Half-A4 Booklet
function A5SouthChart({ title, chartData, lagnaRasi, isTa, sizeClass = 'h-[40mm]', compact = false }) {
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
      <div className={`bg-[#7A1A22] text-amber-100 font-bold text-center tracking-wide uppercase truncate px-1.5 shrink-0 ${compact ? ' py-[2px]' : 'text-[13.5px] py-[3px]'}`}>
        {title}
      </div>
      <div className="grid grid-cols-4 grid-rows-4 flex-1 relative">
        {SOUTH_INDIAN_CELLS.map((cell) => {
          const items = getItemsForRasi(cell.rasi);
          const isLagna = cell.rasi === effectiveLagnaRasi;
          const sign = SIGN_NAMES[cell.rasi];
          return (
            <div
              key={cell.rasi}
              style={{ gridRowStart: cell.row + 1, gridColumnStart: cell.col + 1 }}
              className={`border border-stone-300 ${compact ? 'p-0.5' : 'p-1'} flex flex-col justify-between overflow-hidden ${
                isLagna ? 'bg-amber-50/90' : 'bg-white'
              }`}
            >
              <div className="flex justify-between items-center leading-none">
                <span className={`${compact ? '' : ''} text-stone-400 font-semibold`}>
                  {isTa ? sign?.shortTa : sign?.shortEn}
                </span>
                {isLagna && (
                  <span className={`${compact ? '' : ''} font-black text-[#7A1A22]`}>
                    {isTa ? 'à®²à®•à¯' : 'Lag'}
                  </span>
                )}
              </div>
              <div className={`flex flex-wrap gap-x-1 leading-[1.12] items-center justify-center my-auto`}>
                {isLagna && !items.some((it) => (typeof it === 'string' ? it : it?.id) === 'lagna') && (
                  <span className={`${compact ? '' : 'text-[13px]'} font-black text-[#7A1A22]`}>
                    {isTa ? 'à®²à®•à¯' : 'Lag'}
                  </span>
                )}
                {items.map((item, idx) => {
                  const id = typeof item === 'string' ? item : item?.id;
                  const lbl = isTa
                    ? (PLANET_SHORT_TA[id] || item?.shortTa || item?.labelTa || id)
                    : (PLANET_SHORT_EN[id] || item?.shortEn || item?.labelEn || id);
                  const isRetro = item?.isRetrograde;
                  const isLongLabel = String(lbl || '').length > 5;
                  return (
                    <span
                      key={idx}
                      className={`${compact ? (isLongLabel ? '' : '') : 'text-[13px]'} ${
                        id === 'lagna' ? 'font-black text-[#7A1A22]' : id === 'moon' ? 'font-bold text-indigo-800' : 'font-bold text-stone-900'
                      }`}
                    >
                      {lbl}{isRetro ? (isTa ? '(à®µ)' : '(R)') : ''}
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
          <span className={`relative z-10 ${compact ? '' : 'text-[14.5px]'} font-black text-[#7A1A22] leading-tight`}>{title}</span>
          {typeof effectiveLagnaRasi === 'number' && (
            <span className={`relative z-10 ${compact ? '' : ''} text-stone-600 font-semibold mt-0.5`}>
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
        <span className="px-1.5 py-[1px] rounded bg-amber-300 text-[#5C1017]  font-black flex items-center justify-center shrink-0">
          {String(num).padStart(2, '0')}
        </span>
        <span className="text-[13.5px] font-extrabold tracking-wide truncate uppercase">
          {isTa ? titleTa : titleEn}
        </span>
      </div>
      {badge && (
        <span className=" font-bold bg-black/20 border border-amber-200/40 px-1.5 py-[1px] rounded text-amber-100 shrink-0 ml-1">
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

  const [letterhead, setLetterhead] = useState(() => getInitialLetterhead(user, isTa));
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

  useEffect(() => {
    setLetterhead(getInitialLetterhead(user, isTa));
    const onUpdated = () => setLetterhead(getInitialLetterhead(user, isTa));
    window.addEventListener('astrojit-letterhead-updated', onUpdated);
    return () => window.removeEventListener('astrojit-letterhead-updated', onUpdated);
  }, [user, isTa]);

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
  const astrologerTitle =
    letterhead?.line1 ||
    user?.astrologerName ||
    user?.name ||
    (isTa ? 'à®¸à¯à®°à¯€ à®œà®¿à®·à¯à®£à¯ à®œà¯‹à®¤à®¿à®Ÿà®®à¯ & à®µà®¾à®¸à¯à®¤à¯ à®†à®°à®¾à®¯à¯à®šà¯à®šà®¿ à®®à¯ˆà®¯à®®à¯' : 'ASTROJIT VEDIC ASTROLOGY CENTRE');
  const rawLine2 = letterhead?.line2 || '';
  const isGenericSubtitle = rawLine2 === 'Authentic Vedic Natal Horoscope Dossier';
  const astrologerSubTitle = (!isGenericSubtitle && rawLine2)
    ? rawLine2
    : (user?.name ? `${isTa ? 'à®œà¯‹à®¤à®¿à®Ÿà®°à¯' : 'Astrologer'}: ${user.name}` : '');
  const astrologerAddress = [letterhead?.address1, letterhead?.address2].filter(Boolean).join(' â€¢ ');
  const astrologerContact = letterhead?.phoneEmail || [user?.phone, user?.email].filter(Boolean).join(' | ');
  const invocationText = letterhead?.invocation !== undefined
    ? letterhead.invocation
    : (isTa ? '|| à®¸à¯à®°à¯€ à®•à®£à¯‡à®šà®¾à®¯ à®¨à®®à®¹ ||' : '|| OM SRI GANESHAYA NAMAHA ||');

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
      pageMargin: '4mm'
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

    const isFemaleNative = (birthData?.gender || '').toLowerCase() === 'female' || (birthData?.gender || '').includes('à®ªà¯†à®£à¯');
    const nativeGenderStr = birthData?.gender ? (isTa ? (isFemaleNative ? 'à®ªà¯†à®£à¯' : 'à®†à®£à¯') : (isFemaleNative ? 'Female' : 'Male')) : '---';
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
            <div className=" font-bold text-amber-800 tracking-widest uppercase">{invocationText}</div>
            <div className="flex items-center justify-between gap-2 mt-1">
              <img src="/astrojit-logo.webp" alt="AstroJit" className="h-9 w-auto object-contain shrink-0" onError={e => { e.target.style.display = 'none'; }} />
              <div className="flex-1 text-center">
                <div className="text-[18px] font-black text-[#7A1A22] tracking-wide uppercase">
                  {isTa ? 'à®¸à¯à®°à¯€ à®¤à®¿à®°à¯à®•à¯à®•à®£à®¿à®¤ à®œà®¾à®¤à®•à®ªà¯ à®ªà¯à®¤à¯à®¤à®•à®®à¯' : 'VEDIC NATAL HOROSCOPE'}
                </div>
                <div className=" font-semibold text-stone-600">
                  {isTa ? 'à®ªà®°à®¾à®šà®° à®¤à®¿à®°à¯à®•à¯à®•à®£à®¿à®¤ à®®à¯à®±à¯ˆ â€¢ à®²à®¹à®¿à®°à®¿ à®…à®¯à®©à®¾à®®à¯à®šà®®à¯' : 'Parashari Thirukanitha Ephemeris â€¢ Lahiri Ayanamsha'}
                </div>
              </div>
              {(letterhead?.astrologerLogo || user?.pagerHeader?.astrologerLogo) && (
                <img
                  src={letterhead?.astrologerLogo || user?.pagerHeader?.astrologerLogo}
                  alt="Astrologer Logo"
                  className="h-9 w-auto object-contain rounded border border-amber-300 bg-white p-0.5 shrink-0"
                  onError={e => { e.target.style.display = 'none'; }}
                />
              )}
            </div>
          </div>

          <div className="grid grid-cols-12 gap-2.5 flex-1 items-center my-1.5">
            <div className="col-span-8 border border-[#7A1A22]/50 rounded-sm overflow-hidden bg-[#FDFBF7]">
              <div className="bg-[#7A1A22] text-amber-100 px-2.5 py-1  font-black uppercase tracking-wider">
                {isTa ? 'à®œà®¾à®¤à®•à®°à¯ à®…à®Ÿà®¿à®ªà¯à®ªà®Ÿà¯ˆ à®µà®¿à®µà®°à®™à¯à®•à®³à¯' : 'Native Birth Particulars'}
              </div>
              <table className="w-full border-collapse ">
                <tbody className="divide-y divide-amber-200/70">
                  {[
                    [isTa ? 'à®ªà¯†à®¯à®°à¯' : 'Name', nativeName],
                    [isTa ? 'à®ªà®¿à®±à®¨à¯à®¤ à®¤à¯‡à®¤à®¿ (D.O.B)' : 'Date of Birth (D.O.B)', dobDisplay],
                    [isTa ? 'à®¤à®±à¯à®ªà¯‹à®¤à¯ˆà®¯ à®µà®¯à®¤à¯' : 'Current Age', summary?.age ? `${summary.age.years} ${isTa ? 'à®†' : 'Yrs'} ${summary.age.months} ${isTa ? 'à®®à®¾' : 'M'} ${summary.age.days} ${isTa ? 'à®¨à®¾' : 'D'}` : '---'],
                    [isTa ? 'à®ªà®¿à®±à®¨à¯à®¤ à®¨à¯‡à®°à®®à¯' : 'Time of Birth', birthData?.dobTime12 || birthData?.dobTime || '---'],
                    [isTa ? 'à®ªà®¾à®²à®¿à®©à®®à¯' : 'Gender', nativeGenderStr],
                    [isTa ? 'à®ªà®¿à®±à®¨à¯à®¤ à®Šà®°à¯' : 'Place of Birth', birthData?.placeName || birthData?.city || '---'],
                    [isTa ? 'à®œà®©à¯à®® à®°à®¾à®šà®¿' : 'Rasi (Moon Sign)', `${isTa ? (summary?.moonSignTa || SIGN_NAMES[moonRasiIdx]?.ta) : (summary?.moonSignEn || SIGN_NAMES[moonRasiIdx]?.en)}`],
                    [isTa ? 'à®¨à®Ÿà¯à®šà®¤à¯à®¤à®¿à®°à®®à¯ & à®ªà®¾à®¤à®®à¯' : 'Nakshatra & Padam', `${isTa ? (summary?.nakshatraTa || '---') : (summary?.nakshatraEn || '---')} â€¢ ${isTa ? 'à®ªà®¾à®¤à®®à¯' : 'Padam'} ${summary?.moonPada || 1}`],
                    [isTa ? 'à®œà®©à¯à®® à®²à®•à¯à®©à®®à¯' : 'Lagnam (Ascendant)', `${isTa ? (summary?.lagnaTa || '---') : (summary?.lagnaEn || '---')}${summary?.lagnaDegInSign ? ` (${summary.lagnaDegInSign})` : ''}`]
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
              <div className=" font-black uppercase tracking-widest text-[#7A1A22] mb-1">
                {isTa ? 'à®œà®©à¯à®® à®°à®¾à®šà®¿ à®šà®¿à®©à¯à®©à®®à¯' : 'Janma Rasi Symbol'}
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
              <div className=" font-bold text-amber-800">
                ({isTa ? rasiMeta.emblemTa : rasiMeta.emblemEn})
              </div>
              <div className="mt-2 pt-1.5 border-t border-amber-300 w-full  text-stone-700 font-semibold">
                {isTa ? 'à®²à®•à¯à®©à®®à¯:' : 'Lagnam:'} <strong className="text-[#7A1A22]">{isTa ? (summary?.lagnaTa || '---') : (summary?.lagnaEn || '---')}</strong>
              </div>
            </div>
          </div>

          <div className="border-t border-amber-400/70 pt-1 text-center  font-bold text-[#7A1A22] shrink-0">
            {astrologerTitle} {astrologerContact ? `â€¢ ${astrologerContact}` : ''}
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
        fallbackGlyph: 'ðŸ•‰ï¸',
        titleTa: 'à®¸à¯à®°à¯€ à®®à®•à®¾ à®•à®£à®ªà®¤à®¿ à®¤à¯à®¤à®¿',
        titleEn: 'Sri Maha Ganapathi Invocation',
        sloganTa: 'à®µà®•à¯à®°à®¤à¯à®£à¯à®Ÿ à®®à®¹à®¾à®•à®¾à®¯ à®šà¯‚à®°à¯à®¯à®•à¯‹à®Ÿà®¿ à®šà®®à®ªà¯à®°à®ª | à®¨à®¿à®°à¯à®µà®¿à®•à¯à®©à®®à¯ à®•à¯à®°à¯ à®®à¯‡ à®¤à¯‡à®µ à®šà®°à¯à®µà®•à®¾à®°à¯à®¯à¯‡à®·à¯ à®šà®°à¯à®µà®¤à®¾ || â€” à®Žà®²à¯à®²à®¾ à®šà¯à®ª à®•à®¾à®°à®¿à®¯à®™à¯à®•à®³à®¿à®²à¯à®®à¯ à®¤à®Ÿà¯ˆà®•à®³à¯ à®¨à¯€à®™à¯à®•à®¿ à®µà¯†à®±à¯à®±à®¿ à®…à®°à¯à®³à¯à®®à¯ à®µà®¿à®¨à®¾à®¯à®•à®ªà¯ à®ªà¯†à®°à¯à®®à®¾à®©à¯ à®¤à®¿à®°à¯à®µà®Ÿà®¿ à®ªà¯‹à®±à¯à®±à®¿.',
        sloganEn: 'Vakratunda Mahakaya Suryakoti Samaprabha | Nirvighnam Kuru Me Deva Sarva-Karyeshu Sarvada || â€” May Lord Ganesha remove all obstacles and bless every endeavour with wisdom.'
      },
      {
        img: '/deity-murugan.jpg',
        fallbackGlyph: 'ðŸ”±',
        titleTa: 'à®¸à¯à®°à¯€ à®®à¯à®°à¯à®•à®ªà¯à®ªà¯†à®°à¯à®®à®¾à®©à¯ à®¤à¯à®¤à®¿',
        titleEn: 'Sri Murugan (Subramanya) Invocation',
        sloganTa: 'à®“à®®à¯ à®šà®°à®µà®£à®ªà®µ! à®¯à®¾à®®à®¿à®°à¯à®•à¯à®• à®ªà®¯à®®à¯‡à®©à¯ â€” à®žà®¾à®©à®µà¯‡à®²à¯ à®à®¨à¯à®¤à®¿ à®…à®©à¯à®ªà®°à¯à®•à®³à¯à®•à¯à®•à¯ à®†à®±à¯à®±à®²à¯à®®à¯, à®µà¯€à®°à®®à¯à®®à¯, à®®à®©à®¤à¯ à®¤à¯†à®³à®¿à®µà¯à®®à¯ à®…à®°à¯à®³à¯à®®à¯ à®•à®¨à¯à®¤à®µà¯‡à®³à¯ à®¤à®¿à®°à¯à®µà®Ÿà®¿ à®šà®°à®£à®®à¯.',
        sloganEn: 'Om Saravana Bhava! May Lord Muruganâ€™s sacred Vel illuminate spiritual wisdom, courage, protection, and righteous victory throughout life.'
      },
      {
        img: '/deity-lakshmi.jpg',
        fallbackGlyph: 'ðŸª·',
        titleTa: 'à®¸à¯à®°à¯€ à®®à®•à®¾à®²à®Ÿà¯à®šà¯à®®à®¿ à®¤à®¾à®¯à®¾à®°à¯ à®¤à¯à®¤à®¿',
        titleEn: 'Sri Mahalakshmi Invocation',
        sloganTa: 'à®“à®®à¯ à®¸à¯à®°à¯€à®®à¯ à®¹à¯à®°à¯€à®®à¯ à®•à¯à®²à¯€à®®à¯ à®®à®¹à®¾à®²à®•à¯à®·à¯à®®à¯à®¯à¯ˆ à®¨à®®à®¹ | à®¤à®©à®®à¯, à®¤à®¾à®©à¯à®¯à®®à¯, à®†à®°à¯‹à®•à¯à®•à®¿à®¯à®®à¯, à®à®¸à¯à®µà®°à¯à®¯à®®à¯ à®®à®±à¯à®±à¯à®®à¯ à®•à¯à®Ÿà¯à®®à¯à®ª à®šà¯à®ªà®¿à®Ÿà¯à®šà®®à¯ à®¨à®¿à®²à¯ˆà®¤à¯à®¤à®¿à®°à¯à®•à¯à®• à®…à®°à¯à®³à¯à®ªà¯à®°à®¿à®¯à¯à®®à¯ à®…à®©à¯à®©à¯ˆ.',
        sloganEn: 'Om Shreem Hreem Kleem Mahalakshmyai Namaha | May Goddess Mahalakshmi bestow enduring prosperity, harmony, abundance, and auspicious grace.'
      }
    ];

    pages.push({
      key: 'cover-page-2',
      render: () => (
        <div className="h-full flex flex-col justify-between">
          <A5SectionBanner num="ðŸ™" titleEn="Sacred Deity Invocations & Blessings" titleTa="à®®à®™à¯à®•à®³ à®‡à®±à¯ˆ à®µà®£à®•à¯à®•à®®à¯ & à®…à®°à¯à®³à¯à®µà®¾à®•à¯à®•à¯" isTa={isTa} />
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
                  <p className=" leading-snug text-stone-800 font-medium">
                    {isTa ? d.sloganTa : d.sloganEn}
                  </p>
                </div>
              </div>
            ))}
          </div>
          <div className="text-center  font-bold text-amber-900 tracking-wider shrink-0">
            {isTa ? '|| à®šà¯à®ªà®®à¯ à®®à®™à¯à®•à®³à®®à¯ à®ªà®µà®¤à¯ ||' : '|| SUBHAM MANGALAM BHAVATU ||'}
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
          <A5SectionBanner num="ðŸ›ï¸" titleEn="Astrologer & AstroJit Platform Details" titleTa="à®œà¯‹à®¤à®¿à®Ÿà®°à¯ & à®†à®¸à¯à®Ÿà¯à®°à¯‹à®œà®¿à®¤à¯ à®¨à®¿à®±à¯à®µà®© à®µà®¿à®µà®°à®™à¯à®•à®³à¯" isTa={isTa} />
          <div className="grid grid-cols-1 gap-2.5 flex-1 my-1">
            {/* Astrologer Details (Editable by Astrologer) */}
            <div className="border border-[#7A1A22]/60 rounded-sm bg-[#FDFBF7] flex flex-col overflow-hidden">
              <div className="bg-[#7A1A22] text-amber-100 px-2.5 py-1  font-black uppercase tracking-wide flex items-center justify-between">
                <span>{isTa ? 'à®œà¯‹à®¤à®¿à®Ÿà®°à¯ à®µà®¿à®µà®°à®™à¯à®•à®³à¯' : 'Astrologer Details'}</span>
                {(letterhead?.astrologerLogo || user?.pagerHeader?.astrologerLogo) && (
                  <img
                    src={letterhead?.astrologerLogo || user?.pagerHeader?.astrologerLogo}
                    alt="Astrologer"
                    className="h-5 w-5 rounded bg-white object-contain"
                    onError={e => { e.target.style.display = 'none'; }}
                  />
                )}
              </div>
              <div className="p-2.5 flex-1 flex flex-col justify-between  space-y-1.5">
                <div className="space-y-1.5">
                  <div>
                    <div className=" uppercase font-bold text-amber-800">{isTa ? 'à®®à¯ˆà®¯à®®à¯ / à®œà¯‹à®¤à®¿à®Ÿà®°à¯' : 'Centre / Astrologer'}</div>
                    <div className="text-[13.5px] font-black text-[#7A1A22] leading-tight">{astrologerTitle}</div>
                    {astrologerSubTitle && <div className=" font-bold text-stone-700 mt-0.5">{astrologerSubTitle}</div>}
                  </div>
                  <div className="border-t border-amber-200 pt-1">
                    <div className=" uppercase font-bold text-amber-800">{isTa ? 'à®®à¯à®•à®µà®°à®¿' : 'Address'}</div>
                    <div className="text-stone-800 leading-snug">{astrologerAddress || '---'}</div>
                  </div>
                  <div className="border-t border-amber-200 pt-1">
                    <div className=" uppercase font-bold text-amber-800">{isTa ? 'à®¤à¯Šà®Ÿà®°à¯à®ªà¯' : 'Contact'}</div>
                    <div className="font-mono text-stone-800 break-words">{astrologerContact || '---'}</div>
                  </div>
                </div>
                <div className="border-t border-amber-200 pt-1  italic text-stone-600">
                  {invocationText}
                </div>
              </div>
            </div>

            {/* Astrojit Company Details (Editable by Company Admin) */}
            <div className="border border-amber-600/70 rounded-sm bg-[#FFFDF7] flex flex-col overflow-hidden">
              <div className="bg-amber-800 text-amber-50 px-2.5 py-1  font-black uppercase tracking-wide flex items-center justify-between">
                <span>{isTa ? 'à®†à®¸à¯à®Ÿà¯à®°à¯‹à®œà®¿à®¤à¯ à®¨à®¿à®±à¯à®µà®© à®µà®¿à®µà®°à®™à¯à®•à®³à¯' : 'AstroJit Details'}</span>
                <img src="/astrojit-logo.webp" alt="AstroJit" className="h-5 w-auto object-contain bg-white/90 rounded px-1" onError={e => { e.target.style.display = 'none'; }} />
              </div>
              <div className="p-2.5 flex-1 flex flex-col justify-between  space-y-1.5">
                <div className="space-y-1.5">
                  <div>
                    <div className="text-[14px] font-black text-[#7A1A22]">{companyBranding?.companyName || 'AstroJit'}</div>
                    <div className=" font-semibold text-stone-700">{companyBranding?.poweredBy || 'Jishnu Infotech Private Limited'}</div>
                    {companyBranding?.tagline && <div className=" text-stone-600 mt-0.5 leading-snug">{companyBranding.tagline}</div>}
                  </div>
                  <div className="border-t border-amber-200 pt-1 grid grid-cols-2 gap-x-4 gap-y-0.5 ">
                    <div><strong>{isTa ? 'à®‡à®£à¯ˆà®¯à®®à¯:' : 'Web:'}</strong> {companyBranding?.website || '---'}</div>
                    <div><strong>{isTa ? 'à®®à®¿à®©à¯à®©à®žà¯à®šà®²à¯:' : 'Email:'}</strong> {companyBranding?.email || '---'}</div>
                    <div><strong>{isTa ? 'à®¤à¯Šà®²à¯ˆà®ªà¯‡à®šà®¿:' : 'Phone:'}</strong> <span className="font-mono">{companyBranding?.phone || '---'}</span></div>
                    <div><strong>{isTa ? 'à®®à¯à®•à®µà®°à®¿:' : 'Address:'}</strong> {companyBranding?.address || '---'}</div>
                  </div>
                </div>
                <div className="border-t border-amber-200 pt-1  text-stone-600">
                  <strong>{isTa ? 'à®®à¯à®±à¯ˆ:' : 'Engine:'}</strong> {companyBranding?.methodology || 'Thirukanitha Ephemeris (Lahiri Ayanamsa)'}
                </div>
              </div>
            </div>
          </div>
          <div className="text-center  text-stone-600 italic shrink-0">
            {companyBranding?.footerNote || (isTa ? 'à®†à®¸à¯à®Ÿà¯à®°à¯‹à®œà®¿à®¤à¯ à®¤à®¿à®°à¯à®•à¯à®•à®£à®¿à®¤ à®œà¯‹à®¤à®¿à®Ÿ à®®à¯†à®©à¯à®ªà¯Šà®°à¯à®³à¯ à®®à¯‚à®²à®®à¯ à®‰à®°à¯à®µà®¾à®•à¯à®•à®ªà¯à®ªà®Ÿà¯à®Ÿà®¤à¯' : 'Computer-generated Vedic Horoscope Dossier powered by AstroJit')}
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
        ? `${Math.abs(latNum).toFixed(4)}Â°${latNum >= 0 ? 'N' : 'S'}, ${Math.abs(lonNum).toFixed(4)}Â°${lonNum >= 0 ? 'E' : 'W'}`
        : '---';

      const isFemale = (birthData?.gender || '').toLowerCase() === 'female' || (birthData?.gender || '').includes('à®ªà¯†à®£à¯');
      const genderStr = birthData?.gender ? (isTa ? (isFemale ? 'à®ªà¯†à®£à¯' : 'à®†à®£à¯') : (isFemale ? 'Female' : 'Male')) : '---';
      const fatherStr = birthData?.fatherName || birthData?.father || '---';
      const motherStr = birthData?.motherName || birthData?.mother || '---';
      const lagnaDegSuffix = summary?.lagnaDegInSign ? ` ${summary.lagnaDegInSign}` : '';

      const birthRows = [
        [isTa ? 'à®ªà¯†à®¯à®°à¯ / à®ªà®¾à®²à®¿à®©à®®à¯' : 'Name / Gender', `${nativeName} (${genderStr}${summary?.age?.years !== undefined ? `, ${summary.age.years} ${isTa ? 'à®µà®¯à®¤à¯' : 'Yrs'}` : ''})`],
        [isTa ? 'à®¤à®¨à¯à®¤à¯ˆ / à®¤à®¾à®¯à¯ à®ªà¯†à®¯à®°à¯' : 'Father / Mother', `${fatherStr} / ${motherStr}`],
        [isTa ? 'à®ªà®¿à®±à®¨à¯à®¤ à®¤à¯‡à®¤à®¿ & à®¨à¯‡à®°à®®à¯' : 'Birth Date & Time', `${dobDisplay} â€¢ ${birthData?.dobTime12 || birthData?.dobTime || '---'}`],
        [isTa ? 'à®ªà®¿à®±à®¨à¯à®¤ à®Šà®°à¯ & à®…à®Ÿà¯à®šà®°à¯‡à®•à¯ˆ' : 'Place & Coordinates', `${birthData?.placeName || birthData?.city || '---'} (${latLonStr})`],
        [isTa ? 'à®¤à®®à®¿à®´à¯ à®¤à¯‡à®¤à®¿ / à®•à®¿à®´à®®à¯ˆ' : 'Tamil Date / Weekday', `${isTa ? (summary?.tamilDate?.textTa || summary?.tamilDate?.ta || '---') : (summary?.tamilDate?.textEn || summary?.tamilDate?.en || '---')} â€¢ ${isTa ? (summary?.weekday?.ta || '---') : (summary?.weekday?.en || '---')}`],
        [isTa ? 'à®…à®¯à®©à®¾à®®à¯à®šà®®à¯ (à®²à®¹à®¿à®°à®¿)' : 'Ayanamsha (Lahiri)', `${summary?.ayanamshaDMS || '---'} | ${isTa ? (summary?.ayanam?.ta || '---') : (summary?.ayanam?.en || '---')}`],
        [isTa ? 'à®œà®©à¯à®® à®²à®•à¯à®©à®®à¯ & à®…à®¤à®¿à®ªà®¤à®¿' : 'Janma Lagna & Lord', `${isTa ? (summary?.lagnaTa || '---') : (summary?.lagnaEn || '---')}${lagnaDegSuffix} (${isTa ? (lagnaRoles?.lordTa || '---') : (lagnaRoles?.lordEn || '---')})`],
        [isTa ? 'à®œà®©à¯à®® à®°à®¾à®šà®¿ & à®¨à®Ÿà¯à®šà®¤à¯à®¤à®¿à®°à®®à¯' : 'Rasi & Nakshatra', `${isTa ? (summary?.moonSignTa || '---') : (summary?.moonSignEn || '---')} â€¢ ${isTa ? (summary?.nakshatraTa || '---') : (summary?.nakshatraEn || '---')} (${isTa ? 'à®ªà®¾à®¤à®®à¯' : 'Pd'} ${summary?.moonPada || 1})`],
        [isTa ? 'à®¤à®¿à®¤à®¿ / à®ªà®•à¯à®·à®®à¯' : 'Tithi & Paksha', `${isTa ? (summary?.tithiNameTa || '---') : (summary?.tithiNameEn || '---')} (${(summary?.tithiNum || 1) <= 15 ? (isTa ? 'à®µà®³à®°à¯à®ªà®¿à®±à¯ˆ' : 'Shukla') : (isTa ? 'à®¤à¯‡à®¯à¯à®ªà®¿à®±à¯ˆ' : 'Krishna')})`],
        [isTa ? 'à®¨à®¿à®¤à¯à®¤à®¿à®¯ à®¯à¯‹à®•à®®à¯ / à®•à®°à®£à®®à¯' : 'Yoga & Karana', `${isTa ? (summary?.yogaKarana?.yogaTa || '---') : (summary?.yogaKarana?.yogaEn || '---')} / ${isTa ? (summary?.yogaKarana?.karanaTa || '---') : (summary?.yogaKarana?.karanaEn || '---')}`],
        [isTa ? 'à®¹à¯‹à®°à¯ˆ / à®šà¯‚à®°à®¿à®¯ à®‰à®¤à®¯à®®à¯-à®…à®¸à¯à®¤à®®à®©à®®à¯' : 'Hora & Sun Rise/Set', `${isTa ? (summary?.nakshatraHora?.horaTa || '---') : (summary?.nakshatraHora?.horaEn || '---')} (${horoscope?.orai?.birthSunriseSunset?.sunriseFormatted || '--'} â€“ ${horoscope?.orai?.birthSunriseSunset?.sunsetFormatted || '--'})`],
        [isTa ? 'à®µà®•à¯à®° à®•à®¿à®°à®•à®™à¯à®•à®³à¯' : 'Retrograde Planets', isTa ? (summary?.vakraNamesTa || 'à®‡à®²à¯à®²à¯ˆ') : (summary?.vakraNamesEn || 'None')],
        [isTa ? 'à®¯à¯‹à®•à®¿ / à®…à®µà®¯à¯‹à®•à®¿ / à®šà®•à®¯à¯‹à®•à®¿' : 'Yogi / Avayogi', `${isTa ? `${yogi?.yogiTa || '---'} / ${yogi?.avayogiTa || '---'}` : `${yogi?.yogiEn || '---'} / ${yogi?.avayogiEn || '---'}`}`],
        [isTa ? 'à®²à®•à¯à®© à®šà¯à®ªà®°à¯à®•à®³à¯ / à®…à®šà¯à®ªà®°à¯à®•à®³à¯' : 'Benefics / Malefics', `${isTa ? (lagnaRoles?.subharTa || '---') : (lagnaRoles?.subharEn || '---')} | ${isTa ? (lagnaRoles?.asubharTa || '---') : (lagnaRoles?.asubharEn || '---')}`],
        [isTa ? 'à®ªà®¾à®•à¯à®•à®¿à®¯ / à®ªà®¾à®¤à®•à®¾à®¤à®¿à®ªà®¤à®¿' : 'Bhagya / Badhaka Lord', `${isTa ? (lagnaRoles?.bhagyaTa || '---') : (lagnaRoles?.bhagyaEn || '---')} / ${isTa ? (lagnaRoles?.badhakaTa || '---') : (lagnaRoles?.badhakaEn || '---')}`],
        [isTa ? 'à®ªà¯‹à®¤à®•à®°à¯ / à®µà¯‡à®¤à®•à®°à¯' : 'Bodhagar / Vedhagar', `${isTa ? (fourRoles?.bhodhagarTa || '---') : (fourRoles?.bhodhagarEn || '---')} / ${isTa ? (fourRoles?.vedhagarTa || '---') : (fourRoles?.vedhagarEn || '---')}`],
        [isTa ? 'à®ªà®¾à®šà®•à®°à¯ / à®•à®¾à®°à®•à®°à¯' : 'Pasagar / Karagar', `${isTa ? (fourRoles?.pasagarTa || '---') : (fourRoles?.pasagarEn || '---')} / ${isTa ? (fourRoles?.karagarTa || '---') : (fourRoles?.karagarEn || '---')}`],
        [isTa ? 'à®œà®©à®© à®¤à®šà¯ˆ à®‡à®°à¯à®ªà¯à®ªà¯' : 'Birth Dasha Balance', isTa ? (dashaBal?.textTa || '---') : (dashaBal?.textEn || '---')]
      ];

      pages.push({
        key: 'sec-1',
        render: () => (
          <div className="h-full flex flex-col justify-between">
            {/* Cover Letterhead */}
            <div className="border-b-2 border-[#7A1A22] pb-1 mb-1 shrink-0">
              <div className="text-center  font-bold text-amber-800 tracking-widest uppercase">
                {invocationText}
              </div>
              <div className="flex items-center justify-between gap-2 mt-0.5">
                <img src="/astrojit-logo.webp" alt="AstroJit" className="h-10 w-auto object-contain shrink-0" onError={e => { e.target.style.display = 'none'; }} />
                <div className="text-center flex-1 min-w-0">
                  <div className="text-[15.5px] font-black text-[#7A1A22] leading-tight">{astrologerTitle}</div>
                  {astrologerSubTitle && <div className=" font-bold text-stone-800">{astrologerSubTitle}</div>}
                  {astrologerAddress && <div className=" text-stone-600 truncate">{astrologerAddress}</div>}
                  {astrologerContact && <div className=" font-mono text-stone-700 truncate">{astrologerContact}</div>}
                </div>
                {(letterhead?.astrologerLogo || user?.pagerHeader?.astrologerLogo) && (
                  <img
                    src={letterhead?.astrologerLogo || user?.pagerHeader?.astrologerLogo}
                    alt="Logo"
                    className="h-10 w-auto object-contain rounded border border-amber-300 bg-white p-0.5 shrink-0"
                    onError={e => { e.target.style.display = 'none'; }}
                  />
                )}
              </div>
            </div>

            <A5SectionBanner num="1" titleEn="Birth Summary & Panchangam" titleTa="à®œà®©à®© à®µà®¿à®µà®°à®•à¯ à®•à¯à®±à®¿à®ªà¯à®ªà¯ & à®ªà®žà¯à®šà®¾à®™à¯à®•à®®à¯" badge={isTa ? 'à®¤à®¿à®°à¯à®•à¯à®•à®£à®¿à®¤à®®à¯' : 'VEDIC DOSSIER'} isTa={isTa} />

            <div className="border border-stone-400 rounded-sm overflow-hidden flex-1">
              <div className="grid grid-cols-2 divide-x divide-stone-300 h-full">
                {[birthRows.slice(0, 9), birthRows.slice(9)].map((colRows, colIdx) => (
                  <table key={colIdx} className="w-full border-collapse ">
                    <tbody className="divide-y divide-stone-200">
                      {colRows.map(([lbl, val], idx) => (
                        <tr key={idx} className={idx % 2 === 0 ? 'bg-[#FDFBF7]' : 'bg-white'}>
                          <td className="py-[2.2px] px-1.5 font-bold text-[#7A1A22] w-[42%] border-r border-stone-200">{lbl}</td>
                          <td className="py-[2.2px] px-1.5 font-semibold text-stone-900">{val || '---'}</td>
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
            <div className=" text-stone-600 text-center border-t border-stone-200 pt-0.5 shrink-0">
              {footerNote || (isTa ? 'à®ªà®°à®¾à®šà®° à®¤à®¿à®°à¯à®•à¯à®•à®£à®¿à®¤ à®µà®°à¯à®•à¯à®•à®šà¯ à®šà®•à¯à®•à®°à®™à¯à®•à®³à¯ â€¢ à®²à®¹à®¿à®°à®¿ à®…à®¯à®©à®¾à®®à¯à®šà®®à¯' : 'Parashari Thirukanitha Divisional Vargas â€¢ Lahiri Ayanamsha')}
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
        'à®°à®¾à®šà®¿ (D1) & à®¨à®µà®¾à®®à¯à®šà®®à¯ (D9)',
        [
          [isTa ? 'à®°à®¾à®šà®¿ à®•à®Ÿà¯à®Ÿà®®à¯ (D1)' : 'Rasi Chart (D1)', 'D1', lagnaRasi],
          [isTa ? 'à®¨à®µà®¾à®®à¯à®š à®•à®Ÿà¯à®Ÿà®®à¯ (D9)' : 'Navamsa (D9)', 'D9', navLagna]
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
            <A5SectionBanner num="3" titleEn="Nirayana Planetary Positions" titleTa="à®¨à®¿à®°à®¾à®¯à®£ à®•à®¿à®°à®• à®¨à®¿à®²à¯ˆà®•à®³à¯ à®…à®Ÿà¯à®Ÿà®µà®£à¯ˆ" badge={`Lahiri ${summary?.ayanamshaDMS || ''}`} isTa={isTa} />
            <div className="border border-stone-400 rounded-sm overflow-hidden flex-1">
              <table className="w-full border-collapse  leading-tight">
                <thead>
                  <tr className="bg-[#FAF3E0] border-b border-stone-400 text-[#7A1A22] font-black text-left">
                    <th className="py-1 px-1">{isTa ? 'à®•à®¿à®°à®•à®®à¯' : 'Planet'}</th>
                    <th className="py-1 px-1">{isTa ? 'à®¨à®¿à®°à®¾à®¯à®£ à®ªà®¾à®•à¯ˆ' : 'Longitude'}</th>
                    <th className="py-1 px-1">{isTa ? 'à®°à®¾à®šà®¿ à®ªà®¾à®•à¯ˆ' : 'Deg in Sign'}</th>
                    <th className="py-1 px-1">{isTa ? 'à®°à®¾à®šà®¿' : 'Sign (Rasi)'}</th>
                    <th className="py-1 px-1">{isTa ? 'à®¨à®Ÿà¯à®šà®¤à¯à®¤à®¿à®°à®®à¯' : 'Nakshatra'}</th>
                    <th className="py-1 px-0.5 text-center">{isTa ? 'à®ªà®¾' : 'Pd'}</th>
                    <th className="py-1 px-1">{isTa ? 'à®¨à®Ÿà¯à®šà®¤à¯à®¤à®¿à®° à®…à®¤à®¿à®ªà®¤à®¿' : 'Nak. Lord'}</th>
                    <th className="py-1 px-1 text-center">D9</th>
                    <th className="py-1 px-1">{isTa ? 'à®¨à®¿à®²à¯ˆ' : 'Dignity'}</th>
                    <th className="py-1 px-0.5 text-center">{isTa ? 'à®ªà®¾à®µà®®à¯' : 'Bh'}</th>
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
                          {isTa ? (p.info?.ta || '---') : (p.info?.en || '---')}{p.isRetrograde ? (isTa ? ' (à®µ)' : ' (R)') : ''}
                        </td>
                        <td className="py-[2.5px] px-1 font-mono ">{p.dms || '---'}</td>
                        <td className="py-[2.5px] px-1 font-mono  text-stone-700">{p.degInSign || '---'}</td>
                        <td className="py-[2.5px] px-1 font-semibold">{isTa ? (rasiObj?.ta || '---') : (rasiObj?.en || '---')}</td>
                        <td className="py-[2.5px] px-1 font-semibold">{isTa ? (nakObj?.ta || '---') : (nakObj?.en || '---')}</td>
                        <td className="py-[2.5px] px-0.5 text-center font-mono">{p.pada || 1}</td>
                        <td className="py-[2.5px] px-1 text-stone-700">{isTa ? (NAK_LORD_TA[nakObj?.lord] || nakObj?.lord || '---') : (nakObj?.lord || '---')}</td>
                        <td className="py-[2.5px] px-1 text-center ">{isTa ? (navObj?.shortTa || '-') : (navObj?.shortEn || '-')}</td>
                        <td className="py-[2.5px] px-1  font-semibold">{isTa ? (p.dignityTa || '---') : (p.dignityEn || '---')}</td>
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
    // SECTIONS 4â€“12: DIVISIONAL CHARTS IN REQUESTED ORDER
    // =========================================================================
    if (has(4)) {
      renderDivisionalPairPage(4, 'sec-4', 'Bhava Chart & Hora Chart (D2)', 'à®ªà®¾à®µà®• à®•à®Ÿà¯à®Ÿà®®à¯ & à®“à®°à¯ˆ à®šà®•à¯à®•à®°à®®à¯ (D2)', [
        [isTa ? 'à®ªà®¾à®µà®• à®•à®Ÿà¯à®Ÿà®®à¯' : 'Bhava Chart', 'Bhava', lagnaRasi],
        [isTa ? 'à®“à®°à¯ˆ à®šà®•à¯à®•à®°à®®à¯ (D2)' : 'Hora Chart (D2)', 'D2', lagnaRasi]
      ]);
    }
    if (has(5)) {
      renderDivisionalPairPage(5, 'sec-5', 'Drekkana (D3) & Chaturthamsa (D4)', 'à®¤à®¿à®°à¯‡à®•à¯à®•à®¾à®£à®®à¯ (D3) & à®šà®¤à¯à®°à¯à®¤à¯à®¤à®¾à®®à¯à®šà®®à¯ (D4)', [
        [isTa ? 'à®¤à®¿à®°à¯‡à®•à¯à®•à®¾à®£à®®à¯ (D3)' : 'Drekkana (D3)', 'D3', lagnaRasi],
        [isTa ? 'à®šà®¤à¯à®°à¯à®¤à¯à®¤à®¾à®®à¯à®šà®®à¯ (D4)' : 'Chaturthamsa (D4)', 'D4', lagnaRasi]
      ]);
    }
    if (has(6)) {
      renderDivisionalPairPage(6, 'sec-6', 'Shashtamsa (D6) & Saptamsa (D7)', 'à®·à®·à¯à®Ÿà®¾à®®à¯à®šà®®à¯ (D6) & à®šà®ªà¯à®¤à®¾à®®à¯à®šà®®à¯ (D7)', [
        [isTa ? 'à®·à®·à¯à®Ÿà®¾à®®à¯à®šà®®à¯ (D6)' : 'Shashtamsa (D6)', 'D6', lagnaRasi],
        [isTa ? 'à®šà®ªà¯à®¤à®¾à®®à¯à®šà®®à¯ (D7)' : 'Saptamsa (D7)', 'D7', lagnaRasi]
      ]);
    }
    if (has(7)) {
      renderDivisionalPairPage(7, 'sec-7', 'Ashtamsa (D8) & Dasamsa (D10)', 'à®…à®·à¯à®Ÿà®¾à®®à¯à®šà®®à¯ (D8) & à®¤à®šà®¾à®®à¯à®šà®®à¯ (D10)', [
        [isTa ? 'à®…à®·à¯à®Ÿà®¾à®®à¯à®šà®®à¯ (D8)' : 'Ashtamsa (D8)', 'D8', lagnaRasi],
        [isTa ? 'à®¤à®šà®¾à®®à¯à®šà®®à¯ (D10)' : 'Dasamsa (D10)', 'D10', lagnaRasi]
      ]);
    }
    if (has(8)) {
      renderDivisionalPairPage(8, 'sec-8', 'Dwadasamsa (D12) & Shodasamsa (D16)', 'à®¤à¯à®µà®¾à®¤à®šà®¾à®®à¯à®šà®®à¯ (D12) & à®·à¯‹à®Ÿà®šà®¾à®®à¯à®šà®®à¯ (D16)', [
        [isTa ? 'à®¤à¯à®µà®¾à®¤à®šà®¾à®®à¯à®šà®®à¯ (D12)' : 'Dwadasamsa (D12)', 'D12', lagnaRasi],
        [isTa ? 'à®·à¯‹à®Ÿà®šà®¾à®®à¯à®šà®®à¯ (D16)' : 'Shodasamsa (D16)', 'D16', lagnaRasi]
      ]);
    }
    if (has(9)) {
      renderDivisionalPairPage(9, 'sec-9', 'Vimsamsa (D20) & Chaturvimsamsa (D24)', 'à®µà®¿à®®à¯à®šà®¾à®®à¯à®šà®®à¯ (D20) & à®šà®¤à¯à®°à¯à®µà®¿à®®à¯à®šà®¾à®®à¯à®šà®®à¯ (D24)', [
        [isTa ? 'à®µà®¿à®®à¯à®šà®¾à®®à¯à®šà®®à¯ (D20)' : 'Vimsamsa (D20)', 'D20', lagnaRasi],
        [isTa ? 'à®šà®¤à¯à®°à¯à®µà®¿à®®à¯à®šà®¾à®®à¯à®šà®®à¯ (D24)' : 'Chaturvimsamsa (D24)', 'D24', lagnaRasi]
      ]);
    }
    if (has(10)) {
      renderDivisionalPairPage(10, 'sec-10', 'Saptavimsamsa (D27) & Trimsamsa (D30)', 'à®šà®ªà¯à®¤à®µà®¿à®®à¯à®šà®¾à®®à¯à®šà®®à¯ (D27) & à®¤à®¿à®°à®¿à®®à¯à®šà®¾à®®à¯à®šà®®à¯ (D30)', [
        [isTa ? 'à®šà®ªà¯à®¤à®µà®¿à®®à¯à®šà®¾à®®à¯à®šà®®à¯ (D27)' : 'Saptavimsamsa (D27)', 'D27', lagnaRasi],
        [isTa ? 'à®¤à®¿à®°à®¿à®®à¯à®šà®¾à®®à¯à®šà®®à¯ (D30)' : 'Trimsamsa (D30)', 'D30', lagnaRasi]
      ]);
    }
    if (has(11)) {
      renderDivisionalPairPage(11, 'sec-11', 'Khavedamsa (D40) & Akshavedamsa (D45)', 'à®•à®µà¯‡à®¤à®¾à®®à¯à®šà®®à¯ (D40) & à®…à®•à¯à®·à®µà¯‡à®¤à®¾à®®à¯à®šà®®à¯ (D45)', [
        [isTa ? 'à®•à®µà¯‡à®¤à®¾à®®à¯à®šà®®à¯ (D40)' : 'Khavedamsa (D40)', 'D40', lagnaRasi],
        [isTa ? 'à®…à®•à¯à®·à®µà¯‡à®¤à®¾à®®à¯à®šà®®à¯ (D45)' : 'Akshavedamsa (D45)', 'D45', lagnaRasi]
      ]);
    }
    if (has(12)) {
      renderDivisionalPairPage(
        12,
        'sec-12',
        'Shashtiamsa (D60)',
        'à®·à®·à¯à®Ÿà®¿à®¯à®¾à®®à¯à®šà®®à¯ (D60)',
        [[isTa ? 'à®·à®·à¯à®Ÿà®¿à®¯à®¾à®®à¯à®šà®®à¯ (D60)' : 'Shashtiamsa (D60)', 'D60', lagnaRasi]],
        isTa
          ? 'D60 (à®·à®·à¯à®Ÿà®¿à®¯à®¾à®®à¯à®šà®®à¯) â€” à®ªà¯‚à®°à¯à®µ à®ªà¯à®£à¯à®£à®¿à®¯ à®•à®°à¯à®® à®µà®¿à®©à¯ˆà®•à®³à®¿à®©à¯ à®¨à¯à®Ÿà¯à®ªà®ªà¯ à®ªà®¿à®°à®¿à®µà¯'
          : 'D60 (Shashtiamsa) â€” Past-life Karma & Subtle Strength Division'
      );
    }

    // =========================================================================
    // SECTION 13: VIMSHOTTARI DASHA, BHUKTIS & ALL 9 ANTARAS (120 YEARS)
    // =========================================================================
    if (has(13)) {
      const totalMdCount = dashaTable.length;
      const currentAgeStr = summary?.age
        ? `${summary.age.years}${isTa ? 'à®†' : 'y'} ${summary.age.months}${isTa ? 'à®®à®¾' : 'm'} ${summary.age.days}${isTa ? 'à®¨à®¾' : 'd'}`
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
          return isTa ? ' â€¢ à®ªà®¿à®±à®ªà¯à®ªà¯à®•à¯à®•à¯ à®®à¯à®©à¯' : ' â€¢ Pre-birth';
        }
        const sYr = Math.max(0, Math.floor((sDt.getTime() - dobDt.getTime()) / (365.25 * 86400000)));
        const eYr = Math.max(0, Math.floor((eDt.getTime() - dobDt.getTime()) / (365.25 * 86400000)));
        if (sYr === eYr) {
          return ` â€¢ ${isTa ? 'à®µà®¯à®¤à¯' : 'Age'} ${sYr}`;
        }
        return ` â€¢ ${isTa ? 'à®µà®¯à®¤à¯' : 'Age'} ${sYr}â€“${eYr}`;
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
                    titleTa={`à®µà®¿à®®à¯à®šà¯‹à®¤à¯à®¤à®°à®¿: ${d.lord?.nameTa || ''} à®¤à®¿à®šà¯ˆ (${d.lord?.years || ''} à®†) & 9 à®…à®¨à¯à®¤à®°à®™à¯à®•à®³à¯`}
                    badge={`${dIdx + 1}/${totalMdCount} (${cIdx + 1}/${bhChunks.length})`}
                    isTa={isTa}
                  />
                  {isVeryFirstPage && (
                    <div className="grid grid-cols-4 gap-1.5 mb-1  bg-[#FAF3E0] border border-amber-300 p-1 rounded-sm shrink-0">
                      <div>
                        <span className="text-stone-500  block">{isTa ? 'à®¤à®±à¯à®ªà¯‹à®¤à¯ˆà®¯ à®µà®¯à®¤à¯' : 'Current Age'}</span>
                        <strong className="text-[#7A1A22]">{currentAgeStr}</strong>
                      </div>
                      <div>
                        <span className="text-stone-500  block">{isTa ? 'à®¨à®Ÿà®ªà¯à®ªà¯ à®¤à®šà¯ˆ' : 'Current Mahadasha'}</span>
                        <strong className="text-[#7A1A22]">{isTa ? curDasha?.mahadasha?.nameTa : curDasha?.mahadasha?.nameEn}</strong>{' '}
                        <span className=" text-stone-600">({curDasha?.dashaDaysRemaining ?? curDasha?.daysRemaining ?? '-'} {isTa ? 'à®¨à®¾' : 'd'})</span>
                      </div>
                      <div>
                        <span className="text-stone-500  block">{isTa ? 'à®¨à®Ÿà®ªà¯à®ªà¯ à®ªà¯à®•à¯à®¤à®¿' : 'Current Bhukti'}</span>
                        <strong className="text-[#7A1A22]">{isTa ? curDasha?.bhukti?.nameTa : curDasha?.bhukti?.nameEn}</strong>{' '}
                        <span className=" text-stone-600 font-mono">{curDasha?.startDate} â†’ {curDasha?.endDate}</span>
                      </div>
                      <div>
                        <span className="text-stone-500  block">{isTa ? 'à®¨à®Ÿà®ªà¯à®ªà¯ à®…à®¨à¯à®¤à®°à®®à¯' : 'Current Antara'}</span>
                        <strong className="text-[#7A1A22]">{isTa ? curDasha?.antara?.nameTa : curDasha?.antara?.nameEn}</strong>{' '}
                        <span className=" text-stone-600 font-mono">{curDasha?.antaraStartDate} â†’ {curDasha?.antaraEndDate}</span>
                      </div>
                    </div>
                  )}

                  <div className="bg-[#FAF3E0]/70 border border-stone-300 px-1.5 py-0.5 mb-1 flex justify-between items-center  font-black text-[#7A1A22] rounded-sm shrink-0">
                    <span>
                      {isTa ? `${d.lord?.nameTa} à®®à®•à®¾à®¤à®¿à®šà¯ˆ` : `${d.lord?.nameEn} Mahadasha`} ({d.lord?.years} {isTa ? 'à®†à®£à¯à®Ÿà¯à®•à®³à¯' : 'Yrs'})
                      {d.isBirthDasha ? (isTa ? ' â€¢ à®œà®©à®© à®¤à®šà¯ˆ' : ' â€¢ Birth Dasha') : ''}
                      {d.isOngoingToday ? (isTa ? ' â€¢ à®¨à®Ÿà®ªà¯à®ªà¯' : ' â€¢ Ongoing') : ''}
                      {mdAgeBadge}
                    </span>
                    <span className="font-mono text-stone-700">{d.startDate} â†’ {d.endDate}</span>
                  </div>

                  <div className="space-y-1 flex-1">
                    {bhGroup.map((b, bi) => {
                      const bName = isTa ? (b.bhuktiLord?.nameTa || b.lord?.nameTa || '---') : (b.bhuktiLord?.nameEn || b.lord?.nameEn || '---');
                      const antaras = b.antaras || [];
                      const bAgeStr = formatAgeRange(b.startDate, b.endDate);
                      return (
                        <div key={bi} className={`border rounded-sm overflow-hidden ${b.isOngoingToday ? 'border-[#7A1A22] bg-amber-50/40' : 'border-stone-400 bg-white'}`}>
                          <div className="bg-[#FAF3E0] border-b border-stone-300 px-1.5 py-[1.5px] flex justify-between items-center  font-black text-[#7A1A22]">
                            <span>{bName} {isTa ? 'à®ªà¯à®•à¯à®¤à®¿' : 'Bhukti'} ({isTa ? b.duration?.textTa : b.duration?.textEn}){bAgeStr}</span>
                            <span className="font-mono text-stone-700 ">{b.startDate} â†’ {b.endDate}</span>
                          </div>
                          <div className="grid grid-cols-3 divide-x divide-y divide-stone-200 ">
                            {antaras.map((an, ai) => (
                              <div key={ai} className={`px-1 py-[1.5px] flex justify-between items-center gap-1 ${an.isOngoingToday ? 'bg-amber-100 font-bold' : ''}`}>
                                <span className="font-bold text-[#7A1A22] truncate">{isTa ? an.lord?.nameTa : an.lord?.nameEn}</span>
                                <span className="font-mono text-stone-700 shrink-0">{an.startDate}â†’{an.endDate}</span>
                              </div>
                            ))}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
                <div className=" text-stone-600 italic mt-0.5 shrink-0">
                  {isTa ? `à®œà®©à®© à®¤à®šà¯ˆ à®‡à®°à¯à®ªà¯à®ªà¯: ${dashaBal?.textTa || '---'}` : `Birth Balance: ${dashaBal?.textEn || '---'}`}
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
              <A5SectionBanner num="14" titleEn="Sripati Bhava Sphutam & Shifts" titleTa="à®¸à¯à®°à¯€à®ªà®¤à®¿ à®ªà®¾à®µ à®†à®°à®®à¯à®ªà®®à¯, à®®à®¤à¯à®¤à®¿à®®à®®à¯, à®®à¯à®Ÿà®¿à®µà¯ & à®®à®¾à®±à¯à®±à®®à¯" isTa={isTa} />
              <div className="border border-stone-400 rounded-sm overflow-hidden mb-1.5">
                <table className="w-full border-collapse ">
                  <thead>
                    <tr className="bg-[#FAF3E0] border-b border-stone-400 text-[#7A1A22] font-black text-left">
                      <th className="py-1 px-1 text-center">{isTa ? 'à®ªà®¾à®µà®®à¯' : 'Bhava'}</th>
                      <th className="py-1 px-1">{isTa ? 'à®†à®°à®®à¯à®ªà®®à¯' : 'Start'}</th>
                      <th className="py-1 px-1">{isTa ? 'à®®à®¤à¯à®¤à®¿à®®à®®à¯' : 'Madhya'}</th>
                      <th className="py-1 px-1">{isTa ? 'à®®à¯à®Ÿà®¿à®µà¯' : 'End'}</th>
                      <th className="py-1 px-1">{isTa ? 'à®®à®¤à¯à®¤à®¿à®® à®°à®¾à®šà®¿ (à®…à®¤à®¿à®ªà®¤à®¿)' : 'Sign (Lord)'}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-200">
                    {bhavas.map((b, idx) => (
                      <tr key={idx} className={idx % 2 === 0 ? 'bg-white' : 'bg-stone-50/70'}>
                        <td className="py-0.5 px-1 text-center font-mono font-bold text-[#7A1A22]">{b.bhava || idx + 1}</td>
                        <td className="py-0.5 px-1 font-mono ">{b.startDMS || '---'}</td>
                        <td className="py-0.5 px-1 font-mono  font-bold">{b.madhyaDMS || '---'}</td>
                        <td className="py-0.5 px-1 font-mono ">{b.endDMS || '---'}</td>
                        <td className="py-0.5 px-1 font-semibold">
                          {isTa ? SIGN_NAMES[b.madhyaRasi]?.ta : SIGN_NAMES[b.madhyaRasi]?.en} ({isTa ? PLANET_LORDS_TA[b.madhyaRasi] : PLANET_LORDS_EN[b.madhyaRasi]})
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {shifts.length > 0 && (
                <div className="border border-amber-300 bg-[#FAF3E0]/80 p-1.5 rounded-sm  space-y-0.5">
                  <div className="font-black text-[#7A1A22]">{isTa ? 'à®ªà®¾à®µà®• à®•à®¿à®°à®• à®®à®¾à®±à¯à®±à®™à¯à®•à®³à¯ (Rasi â†’ Chalit)' : 'Bhava Chalit Shifts'}</div>
                  {shifts.map((sh, i) => (
                    <div key={i} className="leading-tight text-stone-800">â€¢ {isTa ? sh.explanationTa : sh.explanationEn}</div>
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
        const totalRow = gRows.find(r => /total|à®®à¯Šà®¤à¯à®¤|rupas|à®°à¯‚à®ªà®®à¯/i.test(String(r.labelEn || r.label || ''))) || gRows[gRows.length - 2] || gRows[gRows.length - 1];
        const sbVals = (totalRow?.vals || []).map(v => parseFloat(String(v).replace(/[^\d.]/g, '')) || 0);
        const maxSb = Math.max(10, ...sbVals);

        pages.push({
          key: 'sec-15',
          render: () => (
            <div className="h-full flex flex-col justify-between gap-1">
              <A5SectionBanner num="15" titleEn="Shadbala Analysis (7 Planets) with Bar Chart" titleTa="à®œà®¾à®¤à®•à®¤à¯à®¤à®¿à®²à¯ à®·à®Ÿà¯à®ªà®²à®®à¯ à®†à®¯à¯à®µà¯ (7 à®•à®¿à®°à®•à®™à¯à®•à®³à¯) & à®µà®°à¯ˆà®ªà®Ÿà®®à¯" isTa={isTa} />
              <div className="border border-stone-400 rounded-sm overflow-hidden flex-1">
                <table className="w-full border-collapse ">
                  <thead>
                    <tr className="bg-[#FAF3E0] border-b border-stone-400 text-[#7A1A22] font-black">
                      <th className="py-1 px-1 text-left">{isTa ? 'à®ªà®²à®®à¯ à®•à¯‚à®±à¯à®•à®³à¯' : 'Shadbala Component'}</th>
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
                  <div className=" font-black text-[#7A1A22] mb-0.5">{isTa ? 'à®·à®Ÿà¯à®ªà®² à®’à®ªà¯à®ªà¯€à®Ÿà¯à®Ÿà¯ à®µà®°à¯ˆà®ªà®Ÿà®®à¯ (à®°à¯‚à®ªà®®à¯)' : 'Shadbala Strength Bar Chart (Rupas)'}</div>
                  <div className="grid grid-cols-7 gap-1.5 items-end h-[18mm] pt-1">
                    {gHeaders.slice(0, 7).map((h, i) => {
                      const val = sbVals[i] || 0;
                      const pct = Math.max(8, Math.min(100, (val / maxSb) * 100));
                      return (
                        <div key={i} className="flex flex-col items-center justify-end h-full">
                          <span className=" font-mono font-bold text-stone-700 leading-none mb-0.5">{val.toFixed(1)}</span>
                          <div className="w-full max-w-[18px] bg-gradient-to-t from-[#7A1A22] to-amber-500 rounded-t-[2px]" style={{ height: `${pct}%` }} />
                          <span className=" font-bold text-[#7A1A22] mt-0.5 truncate max-w-full">{h}</span>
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
        const bTotalRow = bRows.find(r => /total|à®®à¯Šà®¤à¯à®¤|rupas|à®°à¯‚à®ªà®®à¯/i.test(String(r.labelEn || r.label || ''))) || bRows[bRows.length - 1];
        const bVals = (bTotalRow?.vals || []).map(v => parseFloat(String(v).replace(/[^\d.]/g, '')) || 0);
        const maxBb = Math.max(10, ...bVals);

        pages.push({
          key: 'sec-16',
          render: () => (
            <div className="h-full flex flex-col justify-between gap-1">
              <A5SectionBanner num="16" titleEn="Complete Bhava Bala (All 12 Houses) with Chart" titleTa="à®®à¯à®´à¯à®®à¯ˆà®¯à®¾à®© à®ªà®¾à®µà®• à®ªà®²à®®à¯ (12 à®µà¯€à®Ÿà¯à®•à®³à¯) & à®µà®°à¯ˆà®ªà®Ÿà®®à¯" isTa={isTa} />
              <div className="border border-stone-400 rounded-sm overflow-hidden flex-1">
                <table className="w-full border-collapse ">
                  <thead>
                    <tr className="bg-[#FAF3E0] border-b border-stone-400 text-[#7A1A22] font-black">
                      <th className="py-1 px-1 text-left">{isTa ? 'à®ªà®²à®®à¯' : 'Component'}</th>
                      {(bHeaders.length ? bHeaders : ['1','2','3','4','5','6','7','8','9','10','11','12']).map((h, i) => (
                        <th key={i} className="py-1 px-0.5 text-center">{String(h).replace(/à®ªà®¾à®µà®®à¯/g, '').trim()}</th>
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
                  <div className=" font-black text-[#7A1A22] mb-0.5">{isTa ? '12 à®ªà®¾à®µà®• à®ªà®² à®µà®°à¯ˆà®ªà®Ÿà®®à¯' : '12-House Bhava Bala Strength Chart'}</div>
                  <div className="grid grid-cols-12 gap-1 items-end h-[18mm] pt-1">
                    {bVals.slice(0, 12).map((val, i) => {
                      const pct = Math.max(8, Math.min(100, (val / maxBb) * 100));
                      return (
                        <div key={i} className="flex flex-col items-center justify-end h-full">
                          <span className=" font-mono font-bold text-stone-700 leading-none mb-0.5">{val.toFixed(1)}</span>
                          <div className="w-full max-w-[12px] bg-gradient-to-t from-amber-700 to-amber-400 rounded-t-[2px]" style={{ height: `${pct}%` }} />
                          <span className=" font-bold text-[#7A1A22] mt-0.5">H{i + 1}</span>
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
              <A5SectionBanner num="17" titleEn="Dasavarga & Dignity Strength Matrix" titleTa="à®•à®¿à®°à®•à®™à¯à®•à®³à®¿à®©à¯ à®¤à®šà®µà®°à¯à®•à¯à®•à®®à¯à®®à¯ à®ªà®²à®®à¯à®®à¯" isTa={isTa} />
            <div className="border border-stone-400 rounded-sm overflow-hidden flex-1">
              <table className="w-full border-collapse ">
                <thead>
                  <tr className="bg-[#FAF3E0] border-b border-stone-400 text-[#7A1A22] font-black">
                    <th className="py-1 px-1 text-left">{isTa ? 'à®µà®°à¯à®•à¯à®•à®®à¯' : 'Varga'}</th>
                    {headers.map((h, i) => <th key={i} className="py-1 px-0.5 text-center">{h}</th>)}
                    <th className="py-1 px-1 text-center bg-emerald-50 text-emerald-800">{isTa ? 'à®šà¯à®ª' : 'Subha'}</th>
                    <th className="py-1 px-1 text-center bg-rose-50 text-rose-800">{isTa ? 'à®…à®šà¯à®ª' : 'Asubha'}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-200">
                  {rows.map((r, idx) => (
                    <tr key={idx} className={idx % 2 === 0 ? 'bg-white' : 'bg-stone-50/70'}>
                      <td className="py-0.5 px-1 font-bold text-[#7A1A22]">{isTa ? r.nameTa : r.nameEn}</td>
                      {(r.dignities || []).map((dg, j) => {
                        const digLabel = isTa
                          ? dg
                          : (dg === 'à®‰' ? 'Ex' : dg === 'à®†' ? 'Own' : dg === 'à®¨' ? 'Fr' : dg === 'à®š' ? 'Neu' : dg === 'à®ª' ? 'En' : dg === 'à®¨à¯€' ? 'Db' : dg);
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
                      <td className="py-1 px-1 text-emerald-900">{isTa ? 'à®šà¯à®ª à®ªà®²à®®à¯ (Subha)' : 'Subha Points'}</td>
                      {dv.subhaTotals.slice(0, 10).map((t, j) => <td key={j} className="py-1 px-0.5 text-center font-mono text-emerald-800">{t}</td>)}
                      <td colSpan={2} className="py-1 px-1 text-center font-mono text-emerald-900">{dv.grandSubha}</td>
                    </tr>
                  )}
                  {dv.asubhaTotals && (
                    <tr className="bg-rose-50 border-t border-stone-300 font-black">
                      <td className="py-1 px-1 text-rose-900">{isTa ? 'à®…à®šà¯à®ª à®ªà®²à®®à¯ (Asubha)' : 'Asubha Points'}</td>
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
      }

      if (has(18) && shoda.length > 0) {
        pages.push({
          key: 'sec-18',
          render: () => (
            <div className="h-full flex flex-col">
              <A5SectionBanner num="18" titleEn="Shodashavarga 16-Division Sign Matrix" titleTa="à®·à¯‹à®Ÿà®šà®µà®°à¯à®•à¯à®• 16 à®ªà®¿à®°à®¿à®µà¯ à®°à®¾à®šà®¿ à®…à®Ÿà¯à®Ÿà®µà®£à¯ˆ" isTa={isTa} />
              <div className="border border-stone-400 rounded-sm overflow-hidden flex-1">
                <table className="w-full border-collapse ">
                  <thead>
                    <tr className="bg-[#FAF3E0] border-b border-stone-400 text-[#7A1A22] font-black">
                      <th className="py-1 px-1 text-left">{isTa ? 'à®µà®°à¯à®•à¯à®•à®®à¯' : 'Varga'}</th>
                      <th className="py-1 px-1 text-left">{isTa ? 'à®•à®¾à®°à®•à®¤à¯à®¤à¯à®µà®®à¯' : 'Domain'}</th>
                      {shodaKeys.map(k => (
                        <th key={k} className="py-1 px-0.5 text-center">{isTa ? PLANET_SHORT_TA[k] : PLANET_SHORT_EN[k]}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-200">
                    {shoda.map((sv, idx) => (
                      <tr key={idx} className={idx % 2 === 0 ? 'bg-white' : 'bg-stone-50/70'}>
                        <td className="py-[2px] px-1 font-bold text-[#7A1A22] whitespace-nowrap">{isTa ? (sv.nameTa || sv.key) : (sv.nameEn || sv.key)}</td>
                        <td className="py-[2px] px-1 text-stone-600  leading-tight">{isTa ? (sv.domainTa || '---') : (sv.domainEn || '---')}</td>
                        {shodaKeys.map(k => {
                          const cell = sv.planets?.[k];
                          return (
                            <td key={k} className="py-[2px] px-0.5 text-center font-semibold">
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
      const pindas = av.pindas?.length ? av.pindas : shodList;

      if (has(19)) {
        pages.push({
          key: 'sec-19a',
          render: () => (
            <div className="h-full flex flex-col justify-between">
              <div>
                <A5SectionBanner num="19" titleEn="Ashtakavarga & Sarvashtakavarga (337 Bindus)" titleTa="à®…à®·à¯à®Ÿà®•à®µà®°à¯à®•à¯à®•à®®à¯ & à®šà®°à¯à®µà®¾à®·à¯à®Ÿà®•à®µà®°à¯à®•à¯à®•à®®à¯ (337 à®ªà®°à®²à¯à®•à®³à¯)" badge="1/2" isTa={isTa} />
                <div className="border border-stone-400 rounded-sm overflow-hidden mb-1.5">
                  <table className="w-full border-collapse ">
                    <thead>
                      <tr className="bg-[#FAF3E0] border-b border-stone-400 text-[#7A1A22] font-black">
                        <th className="py-1 px-1 text-left">{isTa ? 'à®°à®¾à®šà®¿' : 'Rasi'}</th>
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
                        <td className="py-1 px-1 text-[#7A1A22]">{isTa ? 'à®®à¯Šà®¤à¯à®¤à®®à¯' : 'Total'}</td>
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
                <div className="grid grid-cols-2 gap-1  bg-[#FDFBF7] border border-stone-300 p-1 rounded-sm">
                  <div><strong>{isTa ? 'à®•à¯‡à®¨à¯à®¤à®¿à®°à®®à¯ / à®ªà®£à®ªà®°à®®à¯ / à®…à®ªà¯‹à®•à¯à®²à®¿à®®à®®à¯:' : 'Kendra / Panapara / Apoklima:'}</strong> {av.kendram} / {av.panaparam} / {av.apoklimam}</div>
                  <div><strong>{isTa ? 'à®‰à®ªà®šà®¯à®®à¯ / à®¤à®¿à®°à®¿à®•à¯‹à®£à®®à¯:' : 'Upachaya / Trikona:'}</strong> {av.upachayam} / {av.trikonam}</div>
                  <div><strong>{isTa ? 'à®µà®°à®µà¯ / à®šà¯†à®²à®µà¯:' : 'Income / Expense (11th/12th):'}</strong> {av.varavinam} / {av.selavinam}</div>
                  <div><strong>{isTa ? 'à®¤à®¿à®šà¯ˆ à®ªà®²à®®à¯ (à®•à®¿/à®¤à¯†/à®®à¯‡/à®µ):' : 'Dir (E/S/W/N):'}</strong> {av.east}/{av.south}/{av.west}/{av.north}</div>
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
              <A5SectionBanner num="19" titleEn="Sarvashtakavarga (SAV 337) Rasi & Bar Charts" titleTa="à®šà®°à¯à®µà®¾à®·à¯à®Ÿà®•à®µà®°à¯à®•à¯à®•à®®à¯ (SAV 337) à®šà®•à¯à®•à®° & à®µà®°à¯ˆà®ªà®Ÿà®®à¯" badge="2/2" isTa={isTa} />
              <div className="grid grid-cols-12 gap-2 flex-1 items-center">
                <div className="col-span-6 border border-[#7A1A22] bg-white flex flex-col rounded-[2px] overflow-hidden h-[82mm]">
                  <div className="bg-[#7A1A22] text-amber-100  font-bold text-center py-[3px] tracking-wide uppercase">
                    {isTa ? 'à®šà®°à¯à®µà®¾à®·à¯à®Ÿà®•à®µà®°à¯à®•à¯à®•à®®à¯ (SAV 337)' : 'Sarvashtakavarga (SAV 337)'}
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
                          <span className=" text-stone-500 self-start">{isTa ? sign?.shortTa : sign?.shortEn}</span>
                          <span className={`text-[16.5px] font-black my-auto ${Number(pts) >= 28 ? 'text-emerald-700' : 'text-[#7A1A22]'}`}>{pts}</span>
                        </div>
                      );
                    })}
                    <div
                      style={{ gridRowStart: 2, gridRowEnd: 4, gridColumnStart: 2, gridColumnEnd: 4 }}
                      className="border border-stone-300 bg-[#FDF9F0] flex flex-col items-center justify-center p-1 text-center"
                    >
                      <span className=" font-black text-[#7A1A22]">SAV</span>
                      <span className="text-[19px] font-black text-amber-800">{av.grandTotal || 337}</span>
                      <span className=" text-stone-600">{isTa ? 'à®®à¯Šà®¤à¯à®¤ à®ªà®°à®²à¯à®•à®³à¯' : 'Total Bindus'}</span>
                    </div>
                  </div>
                </div>
                <div className="col-span-6 border border-amber-300 bg-[#FDFBF7] p-2 rounded-sm h-[82mm] flex flex-col justify-between">
                  <div className=" font-black text-[#7A1A22] border-b border-amber-200 pb-0.5">
                    {isTa ? '12 à®°à®¾à®šà®¿ à®ªà®°à®²à¯ à®’à®ªà¯à®ªà¯€à®Ÿà¯ (28+ à®šà¯à®ªà®®à¯)' : '12-Rasi Bindu Distribution (28+ Strong)'}
                  </div>
                  <div className="space-y-1 flex-1 flex flex-col justify-center">
                    {SIGN_NAMES.map((s, rIdx) => {
                      const val = Number(sav[rIdx]) || 0;
                      const pct = Math.max(5, Math.min(100, (val / maxSav) * 100));
                      return (
                        <div key={rIdx} className="flex items-center gap-1.5 ">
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
        const grahasOnly = pindas.filter((s) => s.key !== 'lagna');
        pages.push({
          key: 'sec-20',
          render: () => (
            <div className="h-full flex flex-col justify-between">
              <div>
                <A5SectionBanner num="20" titleEn="Ashtakavarga Shodhana & Shodhya Pindas" titleTa="à®…à®·à¯à®Ÿà®µà®°à¯à®•à¯à®•à®šà¯ à®šà¯‹à®¤à®©à¯ˆ & à®šà¯‹à®¤à¯à®¯ à®ªà®¿à®£à¯à®Ÿà®®à¯" isTa={isTa} />
                <div className="border border-stone-400 rounded-sm overflow-hidden mb-1.5">
                  <table className="w-full border-collapse ">
                    <thead>
                      <tr className="bg-[#FAF3E0] border-b border-stone-400 text-[#7A1A22] font-black text-left">
                        <th className="py-1 px-1">{isTa ? 'à®•à®¿à®°à®•à®®à¯' : 'Planet'}</th>
                        <th className="py-1 px-1 text-center">{isTa ? 'à®®à¯‚à®² à®ªà®°à®²à¯' : 'Raw BAV'}</th>
                        <th className="py-1 px-1 text-center">{isTa ? 'à®¤à®¿à®°à®¿à®•à¯‹à®£' : 'Trikona'}</th>
                        <th className="py-1 px-1 text-center">{isTa ? 'à®šà¯‹à®¤à®¿à®¤à¯à®¤' : 'Shodhita'}</th>
                        <th className="py-1 px-1 text-center">{isTa ? 'à®°à®¾à®šà®¿ à®ªà®¿à®£à¯à®Ÿà®®à¯' : 'Rasi P'}</th>
                        <th className="py-1 px-1 text-center">{isTa ? 'à®•à®¿à®°à®• à®ªà®¿à®£à¯à®Ÿà®®à¯' : 'Graha P'}</th>
                        <th className="py-1 px-1 text-center bg-amber-100">{isTa ? 'à®šà¯‹à®¤à¯à®¤à®¿à®¯ à®ªà®¿à®£à¯à®Ÿà®®à¯' : 'Shodhya'}</th>
                        <th className="py-1 px-1">{isTa ? 'à®®à¯à®•à¯à®•à®¿à®¯ à®•à®¾à®°à®•à®¤à¯à®¤à¯à®µà®®à¯' : 'Primary Domain'}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-stone-200">
                      {pindas.map((pd, i) => (
                        <tr key={i} className={i % 2 === 0 ? 'bg-white' : 'bg-stone-50/70'}>
                          <td className="py-0.5 px-1 font-bold text-[#7A1A22] whitespace-nowrap">{isTa ? pd.nameTa : pd.nameEn}</td>
                          <td className="py-0.5 px-1 text-center font-mono">{pd.rawTotal}</td>
                          <td className="py-0.5 px-1 text-center font-mono">{pd.trikonaTotal}</td>
                          <td className="py-0.5 px-1 text-center font-mono font-bold text-emerald-700">{pd.ekadhipatyaTotal}</td>
                          <td className="py-0.5 px-1 text-center font-mono">{pd.rasiPinda}</td>
                          <td className="py-0.5 px-1 text-center font-mono">{pd.grahaPinda}</td>
                          <td className="py-0.5 px-1 text-center font-mono font-black bg-amber-50 text-[#7A1A22]">{pd.shodhyaPinda}</td>
                          <td className="py-0.5 px-1  text-stone-700 leading-tight">{isTa ? (pd.domainTa || '-') : (pd.domainEn || '-')}</td>
                        </tr>
                      ))}
                      <tr className="bg-[#FAF3E0] border-t-2 border-stone-400 font-black text-[#7A1A22]">
                        <td className="py-1 px-1 whitespace-nowrap">{isTa ? '7 à®•à®¿à®°à®•à®™à¯à®•à®³à®¿à®©à¯ à®•à¯‚à®Ÿà¯à®¤à®²à¯' : '7 Grahas Total'}</td>
                        <td className="py-1 px-1 text-center font-mono">{grahasOnly.reduce((s, x) => s + (Number(x.rawTotal) || 0), 0)}</td>
                        <td className="py-1 px-1 text-center font-mono">{grahasOnly.reduce((s, x) => s + (Number(x.trikonaTotal) || 0), 0)}</td>
                        <td className="py-1 px-1 text-center font-mono text-emerald-800">{grahasOnly.reduce((s, x) => s + (Number(x.ekadhipatyaTotal) || 0), 0)}</td>
                        <td className="py-1 px-1 text-center font-mono">{grahasOnly.reduce((s, x) => s + (Number(x.rasiPinda) || 0), 0)}</td>
                        <td className="py-1 px-1 text-center font-mono">{grahasOnly.reduce((s, x) => s + (Number(x.grahaPinda) || 0), 0)}</td>
                        <td className="py-1 px-1 text-center font-mono bg-[#7A1A22] text-amber-100">{grahasOnly.reduce((s, x) => s + (Number(x.shodhyaPinda) || 0), 0)}</td>
                        <td className="py-1 px-1  text-stone-600">{isTa ? '337 à®ªà®°à®²à¯à®•à®³à®¿à®©à¯ à®¤à¯‚à®¯ à®ªà®¿à®£à¯à®Ÿ à®ªà®²à®®à¯' : 'Purified Potency of 337 Bindus'}</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
                {shodList.length > 0 && (
                  <div className="border border-amber-300 bg-[#FAF3E0]/70 p-1.5 rounded-sm space-y-0.5  leading-tight">
                    <div className="font-black text-[#7A1A22] ">{isTa ? 'à®šà¯‹à®¤à¯à®¤à®¿à®¯ à®ªà®¿à®£à¯à®Ÿ à®ªà®²à®©à¯ & à®•à¯‹à®šà®¾à®° à®µà®¿à®¤à®¿' : 'Shodhya Pinda Astrological Insights'}</div>
                    {shodList.map((sh, i) => (
                      <div key={i}><strong>{isTa ? sh.nameTa : sh.nameEn} ({sh.shodhyaPinda}):</strong> {isTa ? sh.insightTa : sh.insightEn}</div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )
        });
      }

      if (has(21) && shodList.length > 0) {
        const chunkA = shodList.slice(0, 4);
        const chunkB = shodList.slice(4);
        const renderReductionChunk = (chunk, pageKey, badgeStr) => ({
          key: pageKey,
          render: () => (
            <div className="h-full flex flex-col">
              <A5SectionBanner num="21" titleEn="12-Sign Step-by-Step Reduction Breakdown" titleTa="12 à®°à®¾à®šà®¿ à®…à®·à¯à®Ÿà®µà®°à¯à®•à¯à®• à®šà¯‹à®¤à®©à¯ˆà®ªà¯ à®ªà®Ÿà®¿à®•à®³à¯" badge={badgeStr} isTa={isTa} />
              <div className="space-y-1.5 flex-1">
                {chunk.map((sh, idx) => (
                  <div key={idx} className="border border-stone-400 rounded-sm overflow-hidden">
                    <div className="bg-[#FAF3E0] border-b border-stone-300 px-1.5 py-0.5 flex justify-between items-center ">
                      <span className="font-black text-[#7A1A22]">{isTa ? sh.nameTa : sh.nameEn}</span>
                      <span className="font-mono font-bold text-stone-700">
                        {isTa ? `à®°à®¾à®šà®¿: ${sh.rasiPinda} â€¢ à®•à®¿à®°à®•: ${sh.grahaPinda} â€¢ à®šà¯‹à®¤à¯à®¤à®¿à®¯: ${sh.shodhyaPinda}` : `Rasi Pinda: ${sh.rasiPinda} â€¢ Graha Pinda: ${sh.grahaPinda} â€¢ Shodhya: ${sh.shodhyaPinda}`}
                      </span>
                    </div>
                    <table className="w-full border-collapse  text-center">
                      <thead>
                        <tr className="bg-stone-50 border-b border-stone-300 text-[#7A1A22] font-bold">
                          <th className="py-0.5 px-1 text-left w-28">{isTa ? 'à®ªà®Ÿà®¿à®¨à®¿à®²à¯ˆ' : 'Step'}</th>
                          {SIGN_NAMES.map((s, si) => (
                            <th key={si} className="py-0.5 px-0.5">{isTa ? s.shortTa : s.shortEn}</th>
                          ))}
                          <th className="py-0.5 px-1 bg-amber-50">{isTa ? 'à®®à¯Šà®¤à¯à®¤à®®à¯' : 'Total'}</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-stone-200 font-mono">
                        <tr className="bg-white">
                          <td className="py-[1.5px] px-1 text-left font-sans font-bold text-stone-800">{isTa ? '1. à®®à¯‚à®² à®ªà®°à®²à¯' : '1. Raw Bindus'}</td>
                          {(sh.rawPoints || []).map((v, si) => <td key={si} className="py-[1.5px] px-0.5">{v}</td>)}
                          <td className="py-[1.5px] px-1 font-bold bg-amber-50/50">{sh.rawTotal}</td>
                        </tr>
                        <tr className="bg-stone-50/50">
                          <td className="py-[1.5px] px-1 text-left font-sans font-bold text-stone-700">{isTa ? '2. à®¤à®¿à®°à®¿à®•à¯‹à®£ à®šà¯‹à®¤à®©à¯ˆ' : '2. Trikona'}</td>
                          {(sh.trikona || []).map((v, si) => <td key={si} className="py-[1.5px] px-0.5">{v}</td>)}
                          <td className="py-[1.5px] px-1 font-bold bg-amber-50/50">{sh.trikonaTotal}</td>
                        </tr>
                        <tr className="bg-emerald-50/50">
                          <td className="py-[1.5px] px-1 text-left font-sans font-bold text-emerald-800">{isTa ? '3. à®šà¯‹à®¤à®¿à®¤à¯à®¤ à®ªà®°à®²à¯' : '3. Shodhita'}</td>
                          {(sh.ekadhipatya || []).map((v, si) => <td key={si} className="py-[1.5px] px-0.5 font-bold text-emerald-800">{v}</td>)}
                          <td className="py-[1.5px] px-1 font-black text-emerald-900 bg-emerald-100/60">{sh.ekadhipatyaTotal}</td>
                        </tr>
                        <tr className="bg-white">
                          <td className="py-[1.5px] px-1 text-left font-sans font-bold text-stone-600">{isTa ? '4. à®°à®¾à®šà®¿ à®ªà¯†à®°à¯à®•à¯à®•à®²à¯' : '4. Rasi Ã— Gunaka'}</td>
                          {(sh.rasiProducts || []).map((v, si) => <td key={si} className="py-[1.5px] px-0.5">{v}</td>)}
                          <td className="py-[1.5px] px-1 font-bold bg-amber-50/50">{sh.rasiPinda}</td>
                        </tr>
                      </tbody>
                    </table>
                  </div>
                ))}
              </div>
            </div>
          )
        });
        if (chunkA.length > 0) pages.push(renderReductionChunk(chunkA, 'sec-21a', chunkB.length > 0 ? '1/2' : ''));
        if (chunkB.length > 0) pages.push(renderReductionChunk(chunkB, 'sec-21b', '2/2'));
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
              titleEn={`Birth Date Planetary Horas â€” ${subTitleEn}`}
              titleTa={`à®œà®©à®© à®¤à®¿à®© à®¹à¯‹à®°à¯ˆ â€” ${subTitleTa}`}
              badge={badgeStr}
              isTa={isTa}
            />
            {includeBirthBanner && (
              <div className="border border-amber-300 bg-[#FAF3E0] p-1.5 rounded-sm mb-1.5 ">
                <div className="flex justify-between font-black text-[#7A1A22]">
                  <span>{isTa ? 'à®œà®©à®© à®¹à¯‹à®°à¯ˆ:' : 'Birth Hora:'} {isTa ? bh.nameTa : bh.nameEn} ({bh.timeText})</span>
                  <span className="font-mono">{bSun.sunriseFormatted} â€“ {bSun.sunsetFormatted}</span>
                </div>
                <div className="text-stone-700">
                  <strong>{isTa ? 'à®¤à®©à¯à®®à¯ˆ:' : 'Nature:'}</strong> {isTa ? bh.natureTa : bh.natureEn}
                  {bSun.dinamanaFormatted ? ` â€¢ ${isTa ? 'à®¤à®¿à®©à®®à®¾à®©à®®à¯' : 'Day'}: ${bSun.dinamanaFormatted}` : ''}
                </div>
                <div className="text-stone-800 leading-tight"><strong>{isTa ? 'à®‰à®•à®¨à¯à®¤à®¤à¯:' : 'Suitable:'}</strong> {isTa ? bh.info?.suitableTa : bh.info?.suitableEn}</div>
              </div>
            )}
            <div className="border border-stone-400 rounded-sm overflow-hidden flex-1">
              <table className="w-full border-collapse  leading-tight">
                <thead>
                  <tr className="bg-[#FAF3E0] border-b border-stone-400 text-[#7A1A22] font-black text-left">
                    <th className="py-1 px-1 w-5 text-center">#</th>
                    <th className="py-1 px-1 whitespace-nowrap">{isTa ? 'à®•à®¾à®²à®®à¯ (Time)' : 'Time Range'}</th>
                    <th className="py-1 px-1 whitespace-nowrap">{isTa ? 'à®¹à¯‹à®°à®¾à®¤à®¿à®ªà®¤à®¿' : 'Hora Lord'}</th>
                    <th className="py-1 px-1 whitespace-nowrap">{isTa ? 'à®¤à®©à¯à®®à¯ˆ (Nature)' : 'Nature'}</th>
                    <th className="py-1 px-1">{isTa ? 'à®‰à®•à®¨à¯à®¤ à®¨à®±à¯à®šà¯†à®¯à®²à¯à®•à®³à¯ (Best Activities)' : 'Recommended Tasks'}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-200">
                  {list.map((hr, i) => (
                    <tr key={i} className={i % 2 === 0 ? 'bg-white' : 'bg-stone-50/70'}>
                      <td className="py-1 px-1 text-center font-mono font-bold">{hr.num}</td>
                      <td className="py-1 px-1 font-mono whitespace-nowrap">{hr.startFormatted}â€“{hr.endFormatted}</td>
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

      pages.push(renderHoraPage(orai.birthDayHoras || [], 'day', '1/2', 'Day Horas (1â€“12)', 'à®ªà®•à®²à¯ à®¹à¯‹à®°à¯ˆà®•à®³à¯ (1â€“12)', true));
      pages.push(renderHoraPage(orai.birthNightHoras || [], 'night', '2/2', 'Night Horas (1â€“12)', 'à®‡à®°à®µà¯ à®¹à¯‹à®°à¯ˆà®•à®³à¯ (1â€“12)', false));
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
                <A5SectionBanner num="23" titleEn="Upagrahas Chart & Gulikadi Five" titleTa="à®‰à®ªà®•à®¿à®°à®• à®šà®•à¯à®•à®°à®®à¯ & à®•à¯à®³à®¿à®•à®¾à®¤à®¿ à®à®µà®°à¯" isTa={isTa} />
              <div className="grid grid-cols-12 gap-2 mb-1.5 items-center">
                <div className="col-span-6 flex justify-center">
                  {renderChart(isTa ? 'à®‰à®ªà®•à®¿à®°à®• à®šà®•à¯à®•à®°à®®à¯' : 'Upagrahas Chart', 'Upagrahas', lagnaRasi, 'w-[66mm] h-[71mm]', true)}
                </div>
                <div className="col-span-6 border border-amber-300 bg-[#FAF3E0]/80 p-1.5 rounded-sm  leading-snug space-y-1">
                  <div className="font-black text-[#7A1A22]">{isTa ? 'à®•à¯à®³à®¿à®•à®¾à®¤à®¿ à®•à®£à®¿à®¤ à®µà®¿à®¤à®¿' : 'Gulikadi Parashara & Kalidasa Rule'}</div>
                  <div className="text-stone-700">
                    {(isTa ? up.verificationRule?.textTa : up.verificationRule?.textEn) ||
                      up.verificationRule?.formulaTa ||
                      (isTa
                        ? 'à®ªà®•à®²à¯ / à®‡à®°à®µà¯ 8 à®¯à®¾à®®à®™à¯à®•à®³à®¾à®•à®ªà¯ à®ªà®¿à®°à®¿à®¤à¯à®¤à¯ à®ªà®°à®¾à®šà®°à®°à¯ (à®†à®°à®®à¯à®ªà®®à¯) à®®à®±à¯à®±à¯à®®à¯ à®•à®¾à®³à®¿à®¤à®¾à®šà®°à¯ (à®®à¯à®Ÿà®¿à®µà¯) à®®à¯à®±à¯ˆà®¯à®¿à®²à¯ à®•à®£à®•à¯à®•à®¿à®Ÿà®ªà¯à®ªà®Ÿà¯à®•à®¿à®±à®¤à¯.'
                        : 'Day & Night divided into 8 equal parts; Parashara takes slot start, Kalidasa takes slot end.')}
                  </div>
                </div>
              </div>
              <div className="border border-stone-400 rounded-sm overflow-hidden">
                <table className="w-full border-collapse ">
                  <thead>
                    <tr className="bg-[#FAF3E0] border-b border-stone-400 text-[#7A1A22] font-bold text-left">
                      <th className="py-1 px-1">{isTa ? 'à®‰à®ªà®•à®¿à®°à®•à®®à¯ (à®¨à¯‡à®°à®®à¯)' : 'Upagraha (Slot)'}</th>
                      <th className="py-1 px-1">{isTa ? 'à®ªà®°à®¾à®šà®°à®°à¯' : 'Parashara Pos'}</th>
                      <th className="py-1 px-1">{isTa ? 'à®•à®¾à®³à®¿à®¤à®¾à®šà®°à¯' : 'Kalidasa Pos'}</th>
                      <th className="py-1 px-1">{isTa ? 'à®¨à®Ÿà¯à®šà®¤à¯à®¤à®¿à®°à®®à¯' : 'Nakshatra'}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-200">
                    {gulikaadi.map((g, i) => (
                      <tr key={i}>
                        <td className="py-1 px-1 font-bold text-[#7A1A22]">
                          {isTa ? g.nameTa : g.nameEn} ({isTa ? g.lordTa : g.lordEn})
                          {g.startTime && <span className="block font-mono  text-stone-500">{g.startTime}â€“{g.endTime}</span>}
                        </td>
                        <td className="py-1 px-1 font-semibold">{isTa ? g.parashara?.rasiTa : g.parashara?.rasiEn} <span className="font-mono ">{g.parashara?.degDMS}</span></td>
                        <td className="py-1 px-1 font-semibold">{isTa ? g.kalidasa?.rasiTa : g.kalidasa?.rasiEn} <span className="font-mono ">{g.kalidasa?.degDMS}</span></td>
                        <td className="py-1 px-1">{isTa ? g.parashara?.nakTa : g.parashara?.nakEn} ({g.parashara?.pada})</td>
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
              <A5SectionBanner num="24" titleEn="Dhumadi Five Solar Upagrahas" titleTa="à®¤à¯‚à®®à®¾à®¤à®¿ à®à®µà®°à¯ à®‰à®ªà®•à®¿à®°à®• à®µà®¿à®ªà®°à®™à¯à®•à®³à¯" isTa={isTa} />
              <div className="border border-stone-400 rounded-sm overflow-hidden flex-1">
                <table className="w-full border-collapse ">
                  <thead>
                    <tr className="bg-[#FAF3E0] border-b border-stone-400 text-[#7A1A22] font-bold text-left">
                      <th className="py-1.5 px-1.5">{isTa ? 'à®‰à®ªà®•à®¿à®°à®•à®®à¯' : 'Upagraha'}</th>
                      <th className="py-1.5 px-1">{isTa ? 'à®•à®£à®¿à®¤ à®šà¯‚à®¤à¯à®¤à®¿à®°à®®à¯' : 'Formula'}</th>
                      <th className="py-1.5 px-1">{isTa ? 'à®°à®¾à®šà®¿ & à®ªà®¾à®•à¯ˆ' : 'Rasi & Deg'}</th>
                      <th className="py-1.5 px-1">{isTa ? 'à®¨à®Ÿà¯à®šà®¤à¯à®¤à®¿à®°à®®à¯' : 'Nakshatra'}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-200">
                    {dhumadi.map((dm, i) => (
                      <tr key={i} className={i % 2 === 0 ? 'bg-white' : 'bg-stone-50/70'}>
                        <td className="py-1.5 px-1.5 font-bold text-[#7A1A22]">
                          {isTa ? dm.nameTa : dm.nameEn}
                          <span className="block  text-stone-500">{isTa ? dm.lordTa : dm.lordEn}</span>
                        </td>
                        <td className="py-1.5 px-1 text-stone-700 leading-tight">{isTa ? dm.formulaTa : dm.formulaEn}</td>
                        <td className="py-1.5 px-1 font-semibold">{isTa ? dm.rasiTa : dm.rasiEn} <span className="font-mono ">{dm.degDMS}</span></td>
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

      if (has(25)) {
        pages.push({
          key: 'sec-25',
          render: () => (
            <div className="h-full flex flex-col">
              <A5SectionBanner num="25" titleEn="Special Lagnas & Auspicious Sphutas" titleTa="à®šà®¿à®±à®ªà¯à®ªà¯ à®²à®•à¯à®©à®™à¯à®•à®³à¯ & à®šà¯à®ª à®¸à¯à®ªà¯à®Ÿà®™à¯à®•à®³à¯" isTa={isTa} />
            <div className="border border-stone-400 rounded-sm overflow-hidden flex-1">
              <table className="w-full border-collapse  leading-tight">
                <thead>
                  <tr className="bg-[#FAF3E0] border-b border-stone-400 text-[#7A1A22] font-black text-left">
                    <th className="py-1 px-1">{isTa ? 'à®¸à¯à®ªà¯à®Ÿà®®à¯ / à®²à®•à¯à®©à®®à¯' : 'Special Point'}</th>
                    <th className="py-1 px-1">{isTa ? 'à®…à®¤à®¿à®ªà®¤à®¿' : 'Lord'}</th>
                    <th className="py-1 px-1">{isTa ? 'à®°à®¾à®šà®¿ & à®ªà®¾à®•à¯ˆ' : 'Rasi & Deg'}</th>
                    <th className="py-1 px-1">{isTa ? 'à®¨à®Ÿà¯à®šà®¤à¯à®¤à®¿à®°à®®à¯' : 'Nakshatra'}</th>
                    <th className="py-1 px-1">{isTa ? 'à®®à¯à®•à¯à®•à®¿à®¯à®¤à¯à®¤à¯à®µà®®à¯ & à®ªà®²à®©à¯à®•à®³à¯' : 'Significance & Effects'}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-200">
                  {page12List.map((item, i) => {
                    const rasiStr = isTa
                      ? (item.rasiTa || item.planetTa || (item.subhaBalam ? `à®šà¯à®ª: ${item.subhaBalam}` : '---'))
                      : (item.rasiEn || item.planetEn || (item.subhaBalam ? `Subha: ${item.subhaBalam}` : '---'));
                    const rawDeg = isTa ? (item.degDMSTa || item.degDMS || '') : (item.degDMSEn || item.degDMS || '');
                    const degStr = rawDeg && rasiStr && rawDeg.toLowerCase().startsWith(String(rasiStr).toLowerCase())
                      ? rawDeg.slice(String(rasiStr).length).trim()
                      : rawDeg;
                    return (
                      <tr key={i} className={i % 2 === 0 ? 'bg-white' : 'bg-stone-50/70'}>
                        <td className="py-[2.5px] px-1 font-bold text-[#7A1A22] whitespace-nowrap">
                          {isTa ? (item.nameTa || item.labelTa || item.id) : (item.nameEn || item.labelEn || item.id)}
                        </td>
                        <td className="py-[2.5px] px-1 font-semibold whitespace-nowrap">
                          {isTa ? (item.lordTa || '-') : (item.lordEn || '-')}
                        </td>
                        <td className="py-[2.5px] px-1 whitespace-nowrap">
                          <span className="font-semibold">{rasiStr}</span>{' '}
                          {degStr && <span className="font-mono  text-stone-700">{degStr}</span>}
                        </td>
                        <td className="py-[2.5px] px-1 whitespace-nowrap">
                          {item.nakTa || item.nakEn
                            ? `${isTa ? item.nakTa : item.nakEn}${item.pada ? ` (${item.pada})` : ''}`
                            : '-'}
                        </td>
                        <td className="py-[2.5px] px-1 text-stone-700 leading-tight ">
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
      }

      if (has(26) && page12Karmic.length > 0) {
        pages.push({
          key: 'sec-26',
          render: () => (
            <div className="h-full flex flex-col">
              <A5SectionBanner num="26" titleEn="Sensitive & Karmic Points (Mrityu, 64th Navamsha, 22nd Drekkana)" titleTa="à®¨à¯à®Ÿà¯à®ª à®•à®°à¯à®® à®ªà¯à®³à¯à®³à®¿à®•à®³à¯ (64-à®®à¯ à®¨à®µà®¾à®®à¯à®šà®®à¯, 22-à®®à¯ à®¤à®¿à®°à¯‡à®•à¯à®•à®¾à®£à®®à¯, à®®à®¿à®°à¯à®¤à¯à®¯à¯ à®ªà®¾à®•à¯ˆ)" isTa={isTa} />
              <div className="border border-stone-400 rounded-sm overflow-hidden flex-1">
                <table className="w-full border-collapse ">
                  <thead>
                    <tr className="bg-[#FAF3E0] border-b border-stone-400 text-[#7A1A22] font-black text-left">
                      <th className="py-1 px-1.5">{isTa ? 'à®ªà¯à®³à¯à®³à®¿' : 'Point'}</th>
                      <th className="py-1 px-1">{isTa ? 'à®°à®¾à®šà®¿ / à®•à®¿à®°à®•à®®à¯' : 'Sign / Planets'}</th>
                      <th className="py-1 px-1">{isTa ? 'à®ªà®²à®©à¯ / à®•à¯à®±à®¿à®ªà¯à®ªà¯' : 'Significance'}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-200">
                    {page12Karmic.map((kp, i) => (
                      <tr key={i} className={i % 2 === 0 ? 'bg-white' : 'bg-stone-50/70'}>
                        <td className="py-1 px-1.5 font-bold text-[#7A1A22]">{isTa ? (kp.nameTa || kp.labelTa || kp.titleTa || kp.id) : (kp.nameEn || kp.labelEn || kp.titleEn || kp.id)}</td>
                        <td className="py-1 px-1 font-semibold">
                          {isTa ? (kp.rasiTa || kp.planetTa || kp.planetsTa || kp.valueTa || '---') : (kp.rasiEn || kp.planetEn || kp.planetsEn || kp.valueEn || '---')}
                          {(kp.lordTa || kp.lordEn) && <span className="block  text-stone-500">{isTa ? `à®…à®¤à®¿à®ªà®¤à®¿: ${kp.lordTa}` : `Lord: ${kp.lordEn}`}</span>}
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
          key: 'sec-27',
          render: () => (
            <div className="h-full flex flex-col">
              <A5SectionBanner num="27" titleEn="Naisargika & Tatkalika Friendships" titleTa="à®¨à¯ˆà®šà®°à¯à®•à®¿à®• & à®¤à®±à¯à®•à®¾à®² à®¨à®Ÿà¯à®ªà¯ à®¨à®¿à®²à¯ˆà®•à®³à¯" isTa={isTa} />
            <div className="space-y-1.5 flex-1">
              <div className="border border-stone-400 rounded-sm overflow-hidden">
                <div className="bg-[#FAF3E0] border-b border-stone-400 px-1.5 py-0.5  font-black text-[#7A1A22]">
                  {isTa ? 'à®¨à¯ˆà®šà®°à¯à®•à®¿à®• (à®¨à®¿à®²à¯ˆà®¯à®¾à®©) à®¨à®Ÿà¯à®ªà¯ & à®•à®¿à®°à®• à®¨à®¿à®²à¯ˆà®•à®³à¯' : 'Naisargika (Natural) Friendships & Planetary Dignities'}
                </div>
                <table className="w-full border-collapse  leading-tight">
                  <thead>
                    <tr className="bg-stone-50 border-b border-stone-300 text-[#7A1A22] font-bold text-left">
                      <th className="py-0.5 px-1">{isTa ? 'à®•à®¿à®°à®•à®®à¯' : 'Planet'}</th>
                      <th className="py-0.5 px-1">{isTa ? 'à®®à¯‚à®²à®¤à¯à®¤à®¿à®°à®¿à®•à¯‹à®£à®®à¯' : 'Moolatrikona'}</th>
                      <th className="py-0.5 px-1">{isTa ? 'à®‰à®šà¯à®š à®µà¯€à®Ÿà¯' : 'Exaltation'}</th>
                      <th className="py-0.5 px-1">{isTa ? 'à®¨à¯€à®š à®µà¯€à®Ÿà¯' : 'Debilitation'}</th>
                      <th className="py-0.5 px-1">{isTa ? 'à®†à®Ÿà¯à®šà®¿ à®µà¯€à®Ÿà¯' : 'Own Sign'}</th>
                      <th className="py-0.5 px-1">{isTa ? 'à®®à®¿à®¤à¯à®¤à¯à®°à¯ (à®¨à®£à¯à®ªà®°à¯à®•à®³à¯)' : 'Friends'}</th>
                      <th className="py-0.5 px-1">{isTa ? 'à®šà®®à®®à¯' : 'Neutral'}</th>
                      <th className="py-0.5 px-1">{isTa ? 'à®šà®¤à¯à®¤à¯à®°à¯ (à®ªà®•à¯ˆà®µà®°à¯à®•à®³à¯)' : 'Enemies'}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-200">
                    {naisargika.map((n, i) => (
                      <tr key={i} className={i % 2 === 0 ? 'bg-white' : 'bg-stone-50/50'}>
                        <td className="py-[1.5px] px-1 font-bold text-[#7A1A22] whitespace-nowrap">{isTa ? n.nameTa : n.nameEn}</td>
                        <td className="py-[1.5px] px-1">{isTa ? (n.moolatrikonaTa || n.moolatrikona || '-') : (n.moolatrikonaEn || n.moolatrikona || '-')}</td>
                        <td className="py-[1.5px] px-1">{isTa ? (n.exaltationTa || n.exaltation || '-') : (n.exaltationEn || n.exaltation || '-')}</td>
                        <td className="py-[1.5px] px-1">{isTa ? (n.debilitationTa || n.debilitation || '-') : (n.debilitationEn || n.debilitation || '-')}</td>
                        <td className="py-[1.5px] px-1">{isTa ? (n.ownTa || n.own || '-') : (n.ownEn || n.own || '-')}</td>
                        <td className="py-[1.5px] px-1 text-emerald-800">{isTa ? n.friendsTa : n.friendsEn}</td>
                        <td className="py-[1.5px] px-1">{isTa ? n.neutralsTa : n.neutralsEn}</td>
                        <td className="py-[1.5px] px-1 text-rose-800">{isTa ? n.enemiesTa : n.enemiesEn}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="border border-stone-400 rounded-sm overflow-hidden">
                <div className="bg-[#FAF3E0] border-b border-stone-400 px-1.5 py-0.5  font-black text-[#7A1A22]">
                  {isTa ? 'à®¤à®±à¯à®•à®¾à®² (à®œà®©à®© à®šà®•à¯à®•à®°) à®¨à®Ÿà¯à®ªà¯' : 'Tatkalika (Temporal) Friendship'}
                </div>
                <table className="w-full border-collapse  leading-tight">
                  <tbody className="divide-y divide-stone-200">
                    {tatkalika.map((tk, i) => (
                      <tr key={i} className={i % 2 === 0 ? 'bg-white' : 'bg-stone-50/50'}>
                        <td className="py-[1.5px] px-1 font-bold text-[#7A1A22] w-16 whitespace-nowrap">{isTa ? tk.nameTa : tk.nameEn}</td>
                        <td className="py-[1.5px] px-1"><strong>{isTa ? 'à®®à®¿à®¤à¯à®¤à¯à®°à¯:' : 'Friends:'}</strong> {isTa ? tk.friendsTa : tk.friendsEn}</td>
                        <td className="py-[1.5px] px-1"><strong>{isTa ? 'à®šà®¤à¯à®¤à¯à®°à¯:' : 'Enemies:'}</strong> {isTa ? tk.enemiesTa : tk.enemiesEn}</td>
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

      if (has(28)) {
        pages.push({
          key: 'sec-28',
          render: () => (
            <div className="h-full flex flex-col">
              <A5SectionBanner num="28" titleEn="Panchadha Maitri (5-Fold Combined Relationships)" titleTa="à®ªà®žà¯à®šà®¤à®¾ à®¨à®Ÿà¯à®ªà¯ (5-à®µà®•à¯ˆ à®•à®²à®ªà¯à®ªà¯ à®¨à®¿à®²à¯ˆà®•à®³à¯)" isTa={isTa} />
            <div className="border border-stone-400 rounded-sm overflow-hidden flex-1">
              <table className="w-full border-collapse ">
                <thead>
                  <tr className="bg-[#FAF3E0] border-b border-stone-400 text-[#7A1A22] font-black text-left">
                    <th className="py-1 px-1">{isTa ? 'à®•à®¿à®°à®•à®®à¯' : 'Planet'}</th>
                    <th className="py-1 px-1">{isTa ? 'à®…à®¤à®¿à®®à®¿à®¤à¯à®°à¯ / à®®à®¿à®¤à¯à®°à¯' : 'Great / Friend'}</th>
                    <th className="py-1 px-1">{isTa ? 'à®šà®®à®®à¯' : 'Neutral'}</th>
                    <th className="py-1 px-1">{isTa ? 'à®šà®¤à¯à®°à¯ / à®…à®¤à®¿à®šà®¤à¯à®°à¯' : 'Enemy / Great'}</th>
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
              <A5SectionBanner num="29" titleEn="Planetary Avasthas & Mandala States" titleTa="à®•à®¿à®°à®• à®…à®µà®¸à¯à®¤à¯ˆà®•à®³à¯ & à®®à®£à¯à®Ÿà®² à®¨à®¿à®²à¯ˆà®•à®³à¯" isTa={isTa} />
            <div className="border border-stone-400 rounded-sm overflow-hidden flex-1">
              <table className="w-full border-collapse ">
                <thead>
                  <tr className="bg-[#FAF3E0] border-b border-stone-400 text-[#7A1A22] font-black text-left">
                    <th className="py-1 px-1">{isTa ? 'à®•à®¿à®°à®•à®®à¯' : 'Planet'}</th>
                    <th className="py-1 px-1">{isTa ? 'à®°à®¾à®šà®¿ & à®ªà®¾à®•à¯ˆ' : 'Rasi & Deg'}</th>
                    <th className="py-1 px-1">{isTa ? 'à®ªà®¾à®²à®¾à®¤à®¿ / à®œà®¾à®•à¯à®°à®¤à®¾à®¤à®¿' : 'Baladi / Jagradadi'}</th>
                    <th className="py-1 px-1">{isTa ? 'à®¤à¯€à®ªà¯à®¤à®¾à®¤à®¿' : 'Deeptadi'}</th>
                    <th className="py-1 px-1">{isTa ? 'à®šà®¯à®©à®¾à®¤à®¿' : 'Shayanadi'}</th>
                    <th className="py-1 px-1">{isTa ? 'à®®à®£à¯à®Ÿà®²à®®à¯' : 'Mandala'}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-200">
                  {avasthas.map((av, i) => (
                    <tr key={i} className={i % 2 === 0 ? 'bg-white' : 'bg-stone-50/70'}>
                      <td className="py-1 px-1 font-bold text-[#7A1A22] whitespace-nowrap">{isTa ? av.nameTa : av.nameEn}</td>
                      <td className="py-1 px-1 font-semibold whitespace-nowrap">
                        {isTa ? (av.rasiNameTa || av.rasiName || '-') : (av.rasiNameEn || av.rasiName || '-')}{' '}
                        <span className="font-mono  text-stone-600">{av.degInSignFormatted || ''}</span>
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
              <A5SectionBanner num="30" titleEn="Graha-to-Graha Aspect Angles Matrix" titleTa="à®•à®¿à®°à®•à®™à¯à®•à®³à¯à®•à¯à®•à®¾à®© à®ªà®¾à®°à¯à®µà¯ˆ à®•à¯‹à®£à®™à¯à®•à®³à¯" isTa={isTa} />
            <div className="grid grid-cols-12 gap-1.5 flex-1">
              <div className="col-span-6 border border-stone-400 rounded-sm overflow-hidden">
                <table className="w-full border-collapse ">
                  <thead>
                    <tr className="bg-[#FAF3E0] border-b border-stone-400 text-[#7A1A22] font-black">
                      <th className="py-1 px-0.5 text-left">{isTa ? 'à®•à®¿à®°à®•à®®à¯' : 'Pl'}</th>
                      {gHeaders.map((h, i) => <th key={i} className="py-1 px-0.5 text-center">{(isTa ? h.nameTa : h.nameEn)?.slice(0, 2)}</th>)}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-200">
                    {gMatrix.map((row, idx) => (
                      <tr key={idx} className={idx % 2 === 0 ? 'bg-white' : 'bg-stone-50/70'}>
                        <td className="py-0.5 px-0.5 font-bold text-[#7A1A22]">{(isTa ? row.nameTa : row.nameEn)?.slice(0, 3)}</td>
                        {gHeaders.map((h, j) => (
                          <td key={j} className="py-0.5 px-0.5 text-center font-mono">{row.cells?.[h.id]?.angleFormatted || '--'}</td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="col-span-6 border border-stone-400 rounded-sm overflow-hidden">
                <div className="bg-[#FAF3E0] border-b border-stone-400 px-1.5 py-0.5  font-black text-[#7A1A22]">
                  {isTa ? 'à®®à¯à®´à¯ à®ªà®¾à®°à¯à®µà¯ˆ & à®ªà®•à¯à®¤à®¿ à®ªà®¾à®°à¯à®µà¯ˆ à®µà®¿à®ªà®°à®®à¯' : 'Full & Partial Aspects Cast Summary'}
                </div>
                <table className="w-full border-collapse ">
                  <tbody className="divide-y divide-stone-200">
                    {gMatrix.map((row, i) => (
                      <tr key={i}>
                        <td className="py-0.5 px-1 font-bold text-[#7A1A22] w-11">{isTa ? row.nameTa : row.nameEn}</td>
                        <td className="py-0.5 px-1"><strong>{isTa ? 'à®®à¯:' : 'F:'}</strong> {isTa ? row.fullAspectListTa : row.fullAspectListEn}</td>
                        <td className="py-0.5 px-1"><strong>{isTa ? 'à®ª:' : 'P:'}</strong> {isTa ? row.partialAspectListTa : row.partialAspectListEn}</td>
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
        pages.push({
          key: 'sec-31',
          render: () => (
            <div className="h-full flex flex-col">
              <A5SectionBanner num="31" titleEn="Bhava-Graha Aspect Strength & Virupas" titleTa="à®ªà®¾à®µà®•-à®•à®¿à®°à®• à®ªà®¾à®°à¯à®µà¯ˆ à®•à¯‹à®£à®™à¯à®•à®³à¯ & à®µà®¿à®°à¯à®ªà®¾ à®ªà®²à®®à¯" isTa={isTa} />
              <div className="border border-stone-400 rounded-sm overflow-hidden flex-1">
                <table className="w-full border-collapse ">
                  <thead>
                    <tr className="bg-[#FAF3E0] border-b border-stone-400 text-[#7A1A22] font-black text-left">
                      <th className="py-1 px-1">{isTa ? 'à®ªà®¾à®µà®•à®®à¯ & à®ªà®¾à®µ à®®à®¤à¯à®¤à®¿à®¯à®®à¯' : 'Bhava & Madhya'}</th>
                      <th className="py-1 px-1">{isTa ? 'à®µà®²à¯à®µà®¾à®© à®šà¯à®ª à®ªà®¾à®°à¯à®µà¯ˆ' : 'Strong Benefic'}</th>
                      <th className="py-1 px-1">{isTa ? 'à®µà®²à¯à®µà®¾à®© à®ªà®¾à®ª à®ªà®¾à®°à¯à®µà¯ˆ' : 'Strong Malefic'}</th>
                      <th className="py-1 px-1 text-center">{isTa ? 'à®šà¯à®ª' : 'Subha'}</th>
                      <th className="py-1 px-1 text-center">{isTa ? 'à®…à®šà¯à®ª' : 'Asubha'}</th>
                      <th className="py-1 px-1 text-right">{isTa ? 'à®¨à®¿à®•à®° à®ªà®²à®©à¯' : 'Verdict'}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-200">
                    {bMatrix.map((bm, i) => (
                      <tr key={i} className={i % 2 === 0 ? 'bg-white' : 'bg-stone-50/70'}>
                        <td className="py-0.5 px-1 font-bold text-[#7A1A22] whitespace-nowrap">
                          <div>{isTa ? (bm.nameTa || `${bm.bhavaNum}-à®®à¯ à®ªà®¾à®µà®®à¯`) : (bm.nameEn || `Bhava ${bm.bhavaNum}`)}</div>
                          <div className=" font-normal text-stone-600 font-mono">
                            {isTa ? (bm.rasiNameTa || bm.rasiName) : (bm.rasiNameEn || bm.rasiName)} {bm.madhyaFormatted ? `â€¢ ${bm.madhyaFormatted}` : ''}
                          </div>
                        </td>
                        <td className="py-0.5 px-1 text-emerald-800">{isTa ? (bm.strongBeneficAspectsTa || '-') : (bm.strongBeneficAspectsEn || '-')}</td>
                        <td className="py-0.5 px-1 text-rose-800">{isTa ? (bm.strongMaleficAspectsTa || '-') : (bm.strongMaleficAspectsEn || '-')}</td>
                        <td className="py-0.5 px-1 text-center font-mono font-bold text-emerald-800">{bm.totalSubhaVirupas ?? '-'}</td>
                        <td className="py-0.5 px-1 text-center font-mono font-bold text-rose-800">{bm.totalAsubhaVirupas ?? '-'}</td>
                        <td className="py-0.5 px-1 font-semibold text-right">{isTa ? bm.verdictTa : bm.verdictEn}</td>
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
                <A5SectionBanner num="32" titleEn="Pancha Pakshi (Birth Bird & Activities)" titleTa="à®ªà®žà¯à®š à®ªà®Ÿà¯à®šà®¿ à®µà®¿à®ªà®°à®®à¯ (à®œà®©à¯à®® à®ªà®Ÿà¯à®šà®¿ à®ªà®Ÿà®®à¯ & à®¤à¯Šà®´à®¿à®²à¯à®•à®³à¯)" isTa={isTa} />
                <div className="border border-amber-300 bg-[#FAF3E0] p-2 rounded-sm mb-2  flex items-center gap-3">
                  <PanchaPakshiBirdSvg birdEn={bird.en} />
                  <div className="flex-1 space-y-1">
                    <div className="flex justify-between font-black text-[#7A1A22] ">
                      <span>{isTa ? 'à®œà®©à¯à®® à®ªà®Ÿà¯à®šà®¿:' : 'Birth Bird:'} {isTa ? bird.ta : bird.en}</span>
                      <span>{isTa ? bird.pakshaTa : bird.pakshaEn}</span>
                    </div>
                    <div className="grid grid-cols-2 gap-x-2 gap-y-0.5">
                      <div><strong>{isTa ? 'à®ªà¯‚à®¤à®®à¯ / à®¨à®¿à®±à®®à¯:' : 'Elem / Color:'}</strong> {isTa ? `${bird.elementTa} / ${bird.colorTa}` : `${bird.elementEn} / ${bird.colorEn}`}</div>
                      <div><strong>{isTa ? 'à®¤à®¿à®šà¯ˆ / à®…à®¤à®¿à®ªà®¤à®¿:' : 'Dir / Lord:'}</strong> {isTa ? `${bird.directionTa} / ${bird.rulingPlanetTa}` : `${bird.directionEn} / ${bird.rulingPlanetEn}`}</div>
                      <div><strong>{isTa ? 'à®¨à®Ÿà¯à®ªà¯:' : 'Friends:'}</strong> {isTa ? bird.friendBirdsTa : bird.friendBirdsEn}</div>
                      <div><strong>{isTa ? 'à®ªà®•à¯ˆ:' : 'Enemies:'}</strong> {isTa ? bird.enemyBirdsTa : bird.enemyBirdsEn}</div>
                    </div>
                    <div><strong>{isTa ? 'à®…à®µà®¯à¯‹à®• à®¨à®¾à®Ÿà¯à®•à®³à¯:' : 'Unfavorable Days:'}</strong> {isTa ? bird.badDaysTa : bird.badDaysEn}</div>
                  </div>
                </div>
              {act.length > 0 && (
                <div className="border border-stone-400 rounded-sm overflow-hidden">
                  <div className="bg-[#FAF3E0] border-b border-stone-400 px-1.5 py-0.5  font-black text-[#7A1A22]">
                    {isTa ? 'à®ªà®žà¯à®š à®ªà®Ÿà¯à®šà®¿ 5 à®¤à¯Šà®´à®¿à®²à¯à®•à®³à¯ & à®ªà®²à®©à¯à®•à®³à¯' : 'Five Pakshi Activities & Potency'}
                  </div>
                  <table className="w-full border-collapse ">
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
              <A5SectionBanner num="33" titleEn="Pancha Pakshi 7-Day Weekly Timings" titleTa="à®ªà®žà¯à®š à®ªà®Ÿà¯à®šà®¿ à®µà®¾à®° à®šà¯à®ª & à®šà®¾à®µà¯ à®¨à¯‡à®° à®…à®Ÿà¯à®Ÿà®µà®£à¯ˆ" isTa={isTa} />
              <div className="border border-stone-400 rounded-sm overflow-hidden flex-1">
                <table className="w-full border-collapse  leading-tight">
                  <thead>
                    <tr className="bg-[#FAF3E0] border-b border-stone-400 text-[#7A1A22] font-black text-left">
                      <th className="py-1 px-1">{isTa ? 'à®•à®¿à®´à®®à¯ˆ' : 'Day'}</th>
                      <th className="py-1 px-0.5 text-center">{isTa ? 'à®œà®¾à®®à®®à¯ 1' : 'Yamam 1'}<br/><span className=" font-normal">06:00-08:24</span></th>
                      <th className="py-1 px-0.5 text-center">{isTa ? 'à®œà®¾à®®à®®à¯ 2' : 'Yamam 2'}<br/><span className=" font-normal">08:24-10:48</span></th>
                      <th className="py-1 px-0.5 text-center">{isTa ? 'à®œà®¾à®®à®®à¯ 3' : 'Yamam 3'}<br/><span className=" font-normal">10:48-13:12</span></th>
                      <th className="py-1 px-0.5 text-center">{isTa ? 'à®œà®¾à®®à®®à¯ 4' : 'Yamam 4'}<br/><span className=" font-normal">13:12-15:36</span></th>
                      <th className="py-1 px-0.5 text-center">{isTa ? 'à®œà®¾à®®à®®à¯ 5' : 'Yamam 5'}<br/><span className=" font-normal">15:36-18:00</span></th>
                      <th className="py-1 px-1">{isTa ? 'à®ªà¯Šà®©à¯à®©à®¾à®© à®šà¯à®ª à®¨à¯‡à®°à®™à¯à®•à®³à¯' : 'Golden Hours'}</th>
                      <th className="py-1 px-1">{isTa ? 'à®šà®¾à®µà¯ à®¨à¯‡à®°à®®à¯' : 'Saavu'}</th>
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
                        <td className="py-1 px-1 text-emerald-800 leading-tight font-mono ">{isTa ? w.goldenHoursTa : w.goldenHoursEn}</td>
                        <td className="py-1 px-1 text-rose-700 leading-tight font-mono ">{isTa ? w.saavuHoursTa : w.saavuHoursEn}</td>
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
            <A5SectionBanner num="34" titleEn="Mahadasha Roles & 9 Tara Balas" titleTa="à®®à®•à®¾à®¤à®šà¯ˆ à®ªà¯‹à®¤à®•à®™à¯à®•à®³à¯ & 9 à®¤à®¾à®°à®¾ à®ªà®²à®®à¯ (27 à®¨à®Ÿà¯à®šà®¤à¯à®¤à®¿à®°à®®à¯)" isTa={isTa} />
            <div className="grid grid-cols-12 gap-1.5 flex-1">
              <div className="col-span-5 border border-stone-400 rounded-sm overflow-hidden">
                <table className="w-full border-collapse ">
                  <thead>
                    <tr className="bg-[#FAF3E0] border-b border-stone-400 text-[#7A1A22] font-black text-left">
                      <th className="py-1 px-1">{isTa ? 'à®¤à®šà¯ˆ' : 'Dasha'}</th>
                      <th className="py-1 px-1">{isTa ? 'à®ªà¯‹à®•à®©à¯' : 'Bhogan'}</th>
                      <th className="py-1 px-1">{isTa ? 'à®µà¯‡à®¤à®•à®©à¯' : 'Vedhagan'}</th>
                      <th className="py-1 px-1">{isTa ? 'à®ªà®¾à®šà®•à®©à¯' : 'Pasagan'}</th>
                      <th className="py-1 px-1">{isTa ? 'à®•à®¾à®°à®•à®©à¯' : 'Karagan'}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-200">
                    {MAHADASHA_BHOGAN_VEDHAGAN_TABLE.map((r, i) => (
                      <tr key={i}>
                        <td className="py-0.5 px-1 font-bold text-[#7A1A22]">{isTa ? r.idTa : r.idEn}</td>
                        <td className="py-0.5 px-1">{isTa ? r.bhoganTa : r.bhoganEn}</td>
                        <td className="py-0.5 px-1">{isTa ? r.vedhaganTa : r.vedhaganEn}</td>
                        <td className="py-0.5 px-1">{isTa ? r.pasaganTa : r.pasaganEn}</td>
                        <td className="py-0.5 px-1">{isTa ? r.karaganTa : r.karaganEn}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="col-span-7 border border-stone-400 rounded-sm overflow-hidden">
                <div className="bg-[#FAF3E0] border-b border-stone-400 px-1.5 py-0.5  font-black text-[#7A1A22]">
                  {isTa ? 'à®¤à®¾à®°à®¾ à®ªà®²à®®à¯ (9 à®¤à®¾à®°à¯ˆà®•à®³à¯ â€” 27 à®¨à®Ÿà¯à®šà®¤à¯à®¤à®¿à®°à®®à¯)' : 'Tara Bala (9 Taras â€” 27 Stars)'}
                </div>
                <table className="w-full border-collapse  leading-tight">
                  <thead>
                    <tr className="bg-stone-50 border-b border-stone-300 text-[#7A1A22] font-bold text-left">
                      <th className="py-0.5 px-1">{isTa ? 'à®¤à®¾à®°à¯ˆ à®ªà¯†à®¯à®°à¯' : 'Tara Name'}</th>
                      <th className="py-0.5 px-1">{isTa ? 'à®¨à®Ÿà¯à®šà®¤à¯à®¤à®¿à®°à®™à¯à®•à®³à¯' : '27 Stars'}</th>
                      <th className="py-0.5 px-1">{isTa ? 'à®¤à®©à¯à®®à¯ˆ' : 'Quality'}</th>
                      <th className="py-0.5 px-1">{isTa ? 'à®œà¯‹à®¤à®¿à®Ÿà®ªà¯ à®ªà®²à®©à¯ & à®µà®´à®¿à®•à®¾à®Ÿà¯à®Ÿà¯à®¤à®²à¯' : 'Astrological Effect & Guidance'}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-200">
                    {tRows.map((tr, i) => (
                      <tr key={i}>
                        <td className="py-[2px] px-1 font-bold text-[#7A1A22] whitespace-nowrap">{isTa ? (tr.taraTa || tr.tara) : (tr.taraEn || tr.tara)}</td>
                        <td className="py-[2px] px-1">{isTa ? tr.starsListTa : tr.starsListEn}</td>
                        <td className="py-[2px] px-1 font-semibold whitespace-nowrap">{isTa ? (tr.qualityTa || tr.quality) : (tr.qualityEn || tr.quality)}</td>
                        <td className="py-[2px] px-1 text-stone-700">{isTa ? (tr.effectTa || tr.effect || '-') : (tr.effectEn || tr.effect || '-')}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
            {(pbt.auspiciousNoteTa || pbt.auspiciousNoteEn || pbt.inauspiciousNoteTa || pbt.inauspiciousNoteEn) && (
              <div className="mt-1 border border-amber-300 bg-[#FAF3E0]/70 px-2 py-0.5 rounded-sm  text-stone-800 shrink-0 space-y-0.5">
                {(pbt.auspiciousNoteTa || pbt.auspiciousNoteEn) && (
                  <div><strong className="text-emerald-800">{isTa ? 'à®šà¯à®ª à®µà®´à®¿à®•à®¾à®Ÿà¯à®Ÿà¯à®¤à®²à¯:' : 'Favorable Guidance:'}</strong> {isTa ? pbt.auspiciousNoteTa : pbt.auspiciousNoteEn}</div>
                )}
                {(pbt.inauspiciousNoteTa || pbt.inauspiciousNoteEn) && (
                  <div><strong className="text-rose-800">{isTa ? 'à®¤à®µà®¿à®°à¯à®•à¯à®• à®µà¯‡à®£à¯à®Ÿà®¿à®¯à®µà¯ˆ:' : 'Inauspicious Guidance:'}</strong> {isTa ? pbt.inauspiciousNoteTa : pbt.inauspiciousNoteEn}</div>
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
            <A5SectionBanner num="35" titleEn="Planetary Dignities, Aspects & Conjunctions" titleTa="à®•à®¿à®°à®•à®™à¯à®•à®³à®¿à®©à¯ à®¨à®¿à®²à¯ˆ, à®ªà®¾à®°à¯à®µà¯ˆ & à®šà¯‡à®°à¯à®•à¯à®•à¯ˆ" isTa={isTa} />
            <div className="grid grid-cols-12 gap-1.5 flex-1">
              <div className="col-span-5 border border-stone-400 rounded-sm overflow-hidden">
                <table className="w-full border-collapse ">
                  <thead>
                    <tr className="bg-[#FAF3E0] border-b border-stone-400 text-[#7A1A22] font-black text-left">
                      <th className="py-1 px-1">{isTa ? 'à®•à®¿à®°à®• à®¨à®¿à®²à¯ˆ à®µà®•à¯ˆ' : 'Dignity Category'}</th>
                      <th className="py-1 px-1">{isTa ? 'à®•à®¿à®°à®•à®™à¯à®•à®³à¯' : 'Planets'}</th>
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
                <div className="bg-[#FAF3E0] border-b border-stone-400 px-1.5 py-0.5  font-black text-[#7A1A22]">
                  {isTa ? 'à®ªà®¾à®°à¯à®µà¯ˆ & à®šà¯‡à®°à¯à®•à¯à®•à¯ˆ à®…à®Ÿà¯à®Ÿà®µà®£à¯ˆ' : 'Aspects & Conjunctions Table'}
                </div>
                <table className="w-full border-collapse ">
                  <tbody className="divide-y divide-stone-200">
                    {aspTable.map((a, i) => (
                      <tr key={i}>
                        <td className="py-0.5 px-1 font-bold text-[#7A1A22] w-12">{isTa ? a.grahaTa : a.grahaEn}</td>
                        <td className="py-0.5 px-1">{isTa ? a.rasiTa : a.rasiEn} ({isTa ? a.statusTa : a.statusEn})</td>
                        <td className="py-0.5 px-1"><strong>{isTa ? 'à®ªà®¾:' : 'Asp:'}</strong> {isTa ? (a.aspectsByTa || '-') : (a.aspectsByEn || '-')}</td>
                        <td className="py-0.5 px-1"><strong>{isTa ? 'à®šà¯‡:' : 'Cnj:'}</strong> {isTa ? (a.conjunctionsTa || '-') : (a.conjunctionsEn || '-')}</td>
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
        [isTa ? 'à®ªà¯†à®¯à®°à¯ à®Žà®£à¯ (à®šà®¾à®²à¯à®Ÿà®¿à®¯à®©à¯)' : 'Name Number (Chaldean)', (isTa ? (nm.engSumTa || nm.engSum) : (nm.engSumEn || nm.engSum)) || '---'],
        [isTa ? 'à®ªà®¿à®±à®¨à¯à®¤ à®¤à¯‡à®¤à®¿ & à®•à®¿à®´à®®à¯ˆ' : 'Birth Date & Day', (isTa ? (nm.dobTa || summary?.dobFormatted) : (nm.dobEng || summary?.dobFormatted)) || '---'],
        [isTa ? 'à®ªà®¿à®±à®ªà¯à®ªà¯ à®Žà®£à¯ (à®‰à®Ÿà®²à¯ à®Žà®£à¯)' : 'Birth Number (Psychic)', birthNumDisplay],
        [isTa ? 'à®µà®¿à®¤à®¿ à®Žà®£à¯ (à®‰à®¯à®¿à®°à¯ à®Žà®£à¯)' : 'Life Path Number', lifeNumDisplay],
        [isTa ? 'à®…à®¤à®¿à®°à¯à®·à¯à®Ÿ à®Žà®£à¯à®•à®³à¯ & à®¤à¯‡à®¤à®¿à®•à®³à¯' : 'Lucky Numbers & Dates', `${nm.luckyNums || '---'} â€¢ ${nm.luckyDates || '---'}`],
        [isTa ? 'à®…à®¤à®¿à®°à¯à®·à¯à®Ÿ à®¨à®¿à®±à®™à¯à®•à®³à¯' : 'Lucky Colours', isTa ? (nm.luckyColorsTa || nm.luckyColors) : (nm.luckyColorsEn || nm.luckyColors)],
        [isTa ? 'à®…à®¤à®¿à®°à¯à®·à¯à®Ÿ à®°à®¤à¯à®¤à®¿à®©à®®à¯' : 'Lucky Gemstone', isTa ? nm.luckyStonesTa : nm.luckyStonesEn],
        [isTa ? 'à®µà®´à®¿à®ªà®Ÿ à®µà¯‡à®£à¯à®Ÿà®¿à®¯ à®¤à¯†à®¯à¯à®µà®®à¯' : 'Ishta Devata', isTa ? nm.deityTa : nm.deityEn],
        [isTa ? 'à®šà¯†à®²à¯à®² à®µà¯‡à®£à¯à®Ÿà®¿à®¯ à®•à¯‹à®µà®¿à®²à¯à®•à®³à¯' : 'Recommended Temples', isTa ? nm.templesTa : nm.templesEn],
        [isTa ? 'à®¨à®Ÿà¯à®šà®¤à¯à®¤à®¿à®° à®¨à®¾à®® à®Žà®´à¯à®¤à¯à®¤à¯à®•à¯à®•à®³à¯' : 'Nakshatra Syllables', starSyllablesStr]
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
              <A5SectionBanner num="36" titleEn="Astro-Numerology (Chaldean System)" titleTa="à®Žà®£à¯ à®•à®£à®¿à®¤à®®à¯ (à®šà®¾à®²à¯à®Ÿà®¿à®¯à®©à¯ à®¨à®¿à®¯à¯‚à®®à®°à®¾à®²à®œà®¿)" isTa={isTa} />
              <div className="border border-stone-400 rounded-sm overflow-hidden mb-2">
                <table className="w-full border-collapse ">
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
                <div className="bg-[#FAF3E0] border-b border-stone-400 px-2 py-0.5  font-black text-[#7A1A22]">
                  {isTa ? 'à®šà®¾à®²à¯à®Ÿà®¿à®¯à®©à¯ à®Žà®£à¯ â€“ à®Žà®´à¯à®¤à¯à®¤à¯ à®…à®Ÿà¯à®Ÿà®µà®£à¯ˆ' : 'Chaldean Alphabet Matrix (1â€“8)'}
                </div>
                <div className="grid grid-cols-4 divide-x divide-y divide-stone-200 ">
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
                titleTa="à®œà®¾à®¤à®• à®¯à¯‹à®•à®™à¯à®•à®³à¯ (à®ªà®¾à®°à®®à¯à®ªà®°à®¿à®¯ à®…à®®à¯ˆà®ªà¯à®ªà¯à®•à®³à¯)"
                badge={`${idx + 1}/${yogaChunks.length} (${activeCnt}/${allYogas.length})`}
                isTa={isTa}
              />
              <div className="grid grid-cols-2 gap-1.5 flex-1 content-start">
                {list.map((yg, i) => (
                  <div key={i} className={`border px-1.5 py-1 rounded-sm  leading-snug ${yg.isPresent ? 'border-emerald-400 bg-emerald-50/40' : 'border-stone-300 bg-[#FDFBF7]'}`}>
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
                <span className="font-black text-[#7A1A22] ">
                  {bName} {isTa ? 'à®ªà¯à®•à¯à®¤à®¿' : 'Bhukti'}{' '}
                  <span className="font-semibold text-stone-600 ">({isTa ? b.duration?.textTa : b.duration?.textEn})</span>
                </span>
                <span className="font-mono  font-semibold text-stone-700 shrink-0">
                  {b.startDate} â†’ {b.endDate}
                </span>
              </div>
              <div className=" leading-snug text-stone-800">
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
                  titleTa={`à®µà®¿à®®à¯à®šà¯‹à®¤à¯à®¤à®°à®¿ à®ªà®²à®©à¯à®•à®³à¯: ${name || ''} à®®à®•à®¾à®¤à®¿à®šà¯ˆ`}
                  badge={`${idx + 1}/${list.length} â€¢ 1/2`}
                  isTa={isTa}
                />
                {idx === 0 && d20.moonCoordinates && (
                  <div className="border border-amber-300 bg-[#FAF3E0]/80 px-2 py-1 rounded-sm  leading-snug shrink-0">
                    <div className="font-black text-[#7A1A22]">
                      {isTa ? 'à®šà®¨à¯à®¤à®¿à®° à®¸à¯à®ªà¯à®Ÿà®®à¯ & à®œà®©à®© à®¤à®šà¯ˆ à®‡à®°à¯à®ªà¯à®ªà¯ à®•à®£à®¿à®¤à®®à¯' : 'Birth Moon Coordinates & Balance Math'}:{' '}
                      {d20.moonCoordinates.dms} â€¢ {isTa ? d20.moonCoordinates.nakNameTa : d20.moonCoordinates.nakNameEn} ({isTa ? 'à®ªà®¾à®¤à®®à¯' : 'Pd'} {d20.moonCoordinates.pada})
                    </div>
                    {d20.birthBalanceMathematics && (
                      <div className="text-stone-700">
                        {isTa ? 'à®•à®Ÿà®¨à¯à®¤ à®ªà®¾à®•à¯ˆ:' : 'Elapsed:'} {d20.birthBalanceMathematics.elapsedFractionPct}% â€¢{' '}
                        {isTa ? 'à®®à¯€à®¤à®®à¯:' : 'Remaining:'} {d20.birthBalanceMathematics.remainingFractionPct}% â€¢{' '}
                        <strong>{isTa ? d20.birthBalanceMathematics.engineBalance?.textTa : d20.birthBalanceMathematics.engineBalance?.textEn}</strong>
                      </div>
                    )}
                  </div>
                )}

                {/* Full Mahadasha Significations (Zero Truncation) */}
                <div className={`border p-2 rounded-sm  leading-snug shrink-0 ${row.isOngoingToday ? 'border-[#7A1A22] bg-amber-50/60' : 'border-stone-400 bg-[#FDFBF7]'}`}>
                  <div className="flex justify-between font-black text-[#7A1A22] border-b border-stone-200 pb-1 mb-1 ">
                    <span>
                      {name} ({yrs} {isTa ? 'à®†à®£à¯à®Ÿà¯à®•à®³à¯' : 'Years'})
                      {row.isOngoingToday ? (isTa ? ' â€¢ à®¨à®Ÿà®ªà¯à®ªà¯ à®¤à®šà¯ˆ' : ' â€¢ Ongoing') : ''}
                    </span>
                    <span className="font-mono text-stone-700">{row.startDate} â†’ {row.endDate}</span>
                  </div>
                  {(ph.natureTa || ph.natureEn) && (
                    <div className="text-stone-800 font-bold mb-0.5">{isTa ? ph.natureTa : ph.natureEn}</div>
                  )}
                  <div className="text-stone-900">{isTa ? (ph.phalanTa || '---') : (ph.phalanEn || '---')}</div>
                  {(ph.favorableHousesTa || ph.favorableHousesEn || ph.gemstoneTa) && (
                    <div className=" text-stone-700 mt-1 pt-0.5 border-t border-stone-200/80">
                      <strong>{isTa ? 'à®…à®©à¯à®•à¯‚à®² à®µà¯€à®Ÿà¯à®•à®³à¯:' : 'Favorable Houses:'}</strong> {isTa ? (ph.favorableHousesTa || '-') : (ph.favorableHousesEn || '-')} &bull;{' '}
                      <strong>{isTa ? 'à®°à®¤à¯à®¤à®¿à®©à®®à¯:' : 'Gem:'}</strong> {isTa ? (ph.gemstoneTa || '-') : (ph.gemstoneEn || '-')} &bull;{' '}
                      <strong>{isTa ? 'à®¤à¯†à®¯à¯à®µà®®à¯:' : 'Deity:'}</strong> {isTa ? (ph.deityTa || '-') : (ph.deityEn || '-')}
                    </div>
                  )}
                </div>

                {/* Bhuktis 1-4 */}
                <div className="flex-1 flex flex-col min-h-0">
                  <div className=" font-black text-[#7A1A22] mb-1">
                    {isTa ? `${name} à®®à®•à®¾à®¤à®¿à®šà¯ˆ â€” à®ªà¯à®•à¯à®¤à®¿ à®ªà®²à®©à¯à®•à®³à¯ (1â€“4)` : `${name} Mahadasha â€” Bhukti Significations (1â€“4)`}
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
                    titleEn={`${name || ''} Mahadasha â€” Bhukti Significations (5â€“9)`}
                    titleTa={`${name || ''} à®®à®•à®¾à®¤à®¿à®šà¯ˆ â€” à®ªà¯à®•à¯à®¤à®¿ à®ªà®²à®©à¯à®•à®³à¯ (5â€“9)`}
                    badge={`${idx + 1}/${list.length} â€¢ 2/2`}
                    isTa={isTa}
                  />
                  <div className="grid grid-cols-2 gap-2.5 flex-1 content-start">
                    {bhuktis.slice(4, 9).map((b, bi) => renderBhuktiCard(b, bi + 4))}
                  </div>
                </div>
                {isLast && (
                  <div className="text-center pt-1.5 shrink-0">
                    <span className="text-[13px] font-black text-[#7A1A22] tracking-widest border-b-2 border-[#7A1A22] pb-0.5">
                      {isTa ? '|| à®šà¯à®ªà®®à¯ ||' : '|| SUBHAM ||'}
                    </span>
                  </div>
                )}
              </div>
            )
          });
        }
      });
    }

    return pages.map((p, idx) => ({ ...p, pageNo: idx + 1, totalPages: pages.length }));
  }, [horoscope, selectedIds, isTa, birthData, chartStyle, letterhead, companyBranding, user, astrologerTitle, astrologerSubTitle, astrologerAddress, astrologerContact, invocationText, nativeName, dobDisplay, summary]);

  return (
    <div className="space-y-4">
      {/* TOP INTERACTIVE CONTROL BAR (Screen Only) */}
      <div className="bg-white/95 dark:bg-[#251E1A] p-4 rounded-2xl border border-amber-900/15 dark:border-amber-500/20 shadow-xs space-y-3 no-print">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-stone-200 dark:border-stone-800 pb-3">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#7A1A22] to-[#99222C] text-amber-100 flex items-center justify-center text-xl shadow-sm">
              ðŸ“–
            </div>
            <div>
              <h2 className="text-base font-black text-[#7A1A22] dark:text-[#E8838B] tracking-tight flex flex-wrap items-center gap-2">
                <span>{isTa ? 'à®®à¯à®´à¯à®®à¯ˆà®¯à®¾à®© 38-à®ªà®¿à®°à®¿à®µà¯ à®œà®¾à®¤à®• à®ªà¯à®¤à¯à®¤à®•à®®à¯' : 'Complete 38-Section Horoscope Booklet'}</span>
                <span className="text-xs px-2 py-0.5 rounded-full bg-amber-100 dark:bg-amber-950 text-amber-900 dark:text-amber-300 font-bold border border-amber-300 dark:border-amber-700/60">
                  {isTa ? 'Half A4 (A5: 148 Ã— 210 à®®à®¿.à®®à¯€)' : 'Half A4 (A5: 148 Ã— 210 mm)'}
                </span>
              </h2>
              <p className=" text-stone-600 dark:text-stone-400">
                {isTa
                  ? 'à®ªà®•à¯à®•à®™à¯à®•à®³à¯ 1â€“3 (à®®à¯à®•à®ªà¯à®ªà¯, à®‡à®±à¯ˆ à®µà®£à®•à¯à®•à®®à¯, à®œà¯‹à®¤à®¿à®Ÿà®°à¯ & à®†à®¸à¯à®Ÿà¯à®°à¯‹à®œà®¿à®¤à¯ à®µà®¿à®µà®°à®®à¯) + 38 à®œà®¾à®¤à®•à®ªà¯ à®ªà®¿à®°à®¿à®µà¯à®•à®³à¯ à®®à¯à®´à¯à®®à¯ˆà®¯à®¾à®•.'
                  : 'Pages 1â€“3 (Native Cover, Sacred Invocations, Astrologer & AstroJit Details) + all 38 complete Horoscope sections.'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <div className="px-3 py-1.5 rounded-xl bg-amber-50 dark:bg-amber-950/60 text-[#7A1A22] dark:text-amber-200 border border-amber-300 dark:border-amber-700 text-xs font-bold">
              {isTa
                ? `${selectedIds.length} à®ªà®¿à®°à®¿à®µà¯à®•à®³à¯ â€¢ ${generatedPages.length} A5 à®ªà®•à¯à®•à®™à¯à®•à®³à¯`
                : `${selectedIds.length} Sections â€¢ ${generatedPages.length} A5 Pages`}
            </div>

            <div className="flex items-center bg-stone-100 dark:bg-stone-800 p-0.5 rounded-xl border border-stone-200 dark:border-stone-700">
              <button
                type="button"
                onClick={() => setChartStyle('south')}
                className={`px-2.5 py-1 rounded-lg text-xs font-bold cursor-pointer ${
                  chartStyle === 'south' ? 'bg-amber-600 text-white' : 'text-stone-600 dark:text-stone-400'
                }`}
              >
                {isTa ? 'à®¤à¯†à®©à¯à®©à®¿à®¨à¯à®¤à®¿à®¯à®¾' : 'South'}
              </button>
              <button
                type="button"
                onClick={() => setChartStyle('north')}
                className={`px-2.5 py-1 rounded-lg text-xs font-bold cursor-pointer ${
                  chartStyle === 'north' ? 'bg-amber-600 text-white' : 'text-stone-600 dark:text-stone-400'
                }`}
              >
                {isTa ? 'à®µà®Ÿà®‡à®¨à¯à®¤à®¿à®¯à®¾' : 'North'}
              </button>
            </div>

            {onSwitchToOnePage && (
              <button
                type="button"
                onClick={onSwitchToOnePage}
                className="px-3 py-1.5 rounded-xl bg-stone-100 dark:bg-stone-800/80 hover:bg-stone-200 dark:hover:bg-stone-700 text-stone-700 dark:text-stone-300 border border-stone-300 dark:border-stone-600 text-xs font-bold cursor-pointer"
              >
                {isTa ? '1-à®ªà®•à¯à®• A4' : '1-Page A4'}
              </button>
            )}

            {onSwitchToScreen && (
              <button
                type="button"
                onClick={onSwitchToScreen}
                className="px-3 py-1.5 rounded-xl bg-stone-100 dark:bg-stone-800/80 hover:bg-stone-200 dark:hover:bg-stone-700 text-stone-700 dark:text-stone-300 border border-stone-300 dark:border-stone-600 text-xs font-bold cursor-pointer flex items-center gap-1"
              >
                <Monitor className="w-3.5 h-3.5" />
                <span>{isTa ? 'à®¤à®¿à®°à¯ˆ' : 'Screen'}</span>
              </button>
            )}

            <button
              type="button"
              onClick={handlePrint}
              className="px-4 py-1.5 rounded-xl bg-gradient-to-r from-[#7A1A22] to-[#99222C] hover:from-[#5C1017] hover:to-[#7A1A22] text-amber-100 text-xs font-bold cursor-pointer flex items-center gap-1.5 shadow-sm"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>{isTa ? 'à®…à®°à¯ˆ A4 à®…à®šà¯à®šà¯ / PDF' : 'Print / Save Half-A4 PDF'}</span>
            </button>
          </div>
        </div>

        {/* 38-Section Filter Checkboxes */}
        <div className="flex items-center gap-2 flex-wrap">
          <button type="button" onClick={selectAll} className="px-2.5 py-1 rounded-lg bg-amber-100 dark:bg-amber-900/40 hover:bg-amber-200 dark:hover:bg-amber-900/60 text-[#7A1A22] dark:text-amber-300  font-bold cursor-pointer">
            {isTa ? 'à®…à®©à¯ˆà®¤à¯à®¤à¯à®®à¯ (38)' : 'Select All (38)'}
          </button>
          <button type="button" onClick={selectCore} className="px-2.5 py-1 rounded-lg bg-stone-100 dark:bg-stone-800/80 hover:bg-stone-200 dark:hover:bg-stone-700 text-stone-700 dark:text-stone-300  font-bold cursor-pointer">
            {isTa ? 'à®®à¯à®•à¯à®•à®¿à®¯ à®ªà®¿à®°à®¿à®µà¯à®•à®³à¯' : 'Core Summary'}
          </button>
          <button type="button" onClick={clearAll} className="px-2.5 py-1 rounded-lg bg-stone-100 dark:bg-stone-800/80 hover:bg-stone-200 dark:hover:bg-stone-700 text-stone-500 dark:text-stone-400  font-bold cursor-pointer">
            {isTa ? 'à®…à®©à¯ˆà®¤à¯à®¤à¯à®®à¯ à®¨à¯€à®•à¯à®•à¯' : 'Clear All'}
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
                className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-left  font-semibold transition-all cursor-pointer ${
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

      {/* A4 MULTI-PAGE PRINT CANVAS (210 x 297 mm; Bordered Content Strictly on Top Half 144 mm, Bottom Half Blank) */}
      <div className="w-full overflow-x-auto pb-8">
        <div id="astrojit-horoscope-multipage" className="space-y-6 print:space-y-0">
          {generatedPages.length === 0 ? (
            <div className="bg-white dark:bg-[#1E1815] p-8 text-center text-stone-500 dark:text-stone-400 border border-stone-300 dark:border-stone-600 max-w-[210mm] mx-auto rounded-xl">
              {isTa ? 'à®Žà®¨à¯à®¤à®ªà¯ à®ªà®¿à®°à®¿à®µà¯à®®à¯ à®¤à¯‡à®°à¯à®¨à¯à®¤à¯†à®Ÿà¯à®•à¯à®•à®ªà¯à®ªà®Ÿà®µà®¿à®²à¯à®²à¯ˆ.' : 'No sections selected. Please select sections above.'}
            </div>
          ) : (
            generatedPages.map((pg) => (
              <div
                key={pg.key}
                className="bg-white text-black mx-auto shadow-xl p-2.5 print:p-0 print:shadow-none print:break-after-page half-a4-sheet flex flex-col justify-start"
                style={{
                  width: '210mm',
                  maxWidth: '210mm',
                  height: '297mm',
                  minHeight: '297mm',
                  maxHeight: '297mm',
                  boxSizing: 'border-box',
                  pageBreakAfter: 'always',
                  breakAfter: 'page',
                  fontFamily: isTa
                    ? "'Noto Serif Tamil', 'Source Serif 4', Georgia, serif"
                    : "'Source Serif 4', Georgia, serif"
                }}
              >
                {/* Maroon & Gold Traditional Outer Frame â€” lasts strictly for Top Half (~144mm) of the A4 page */}
                <div
                  className="border-[2px] border-[#7A1A22] p-[2px] flex flex-col shrink-0 overflow-hidden bg-white"
                  style={{ height: '144mm', maxHeight: '144mm' }}
                >
                  <div className="border border-amber-500/80 p-2 h-full flex flex-col justify-between bg-white">
                    {/* Running Page Header (Pages 2+) */}
                    {pg.pageNo > 1 && (
                      <div className="flex items-center justify-between gap-2 border-b border-amber-400/70 pb-0.5 mb-1  font-bold shrink-0">
                        <span className="text-[#7A1A22] shrink-0">{nativeName} â€¢ {dobDisplay}</span>
                        <span className="uppercase text-stone-600 text-center flex-1 leading-tight">{astrologerTitle}</span>
                        <span className="font-mono text-[#7A1A22] shrink-0">{pg.pageNo} / {pg.totalPages}</span>
                      </div>
                    )}

                    {/* Main Page Body */}
                    <div className="flex-1 overflow-hidden min-h-0">
                      {pg.render()}
                    </div>

                    {/* Running Page Footer */}
                    <div className="border-t border-amber-400/70 mt-1 pt-0.5 flex justify-between items-center  text-stone-600 font-mono shrink-0">
                      <span>{printedDateTime} â€¢ Thirukanitha Ephemeris (Lahiri)</span>
                      <span>AstroJit â€¢ Page {pg.pageNo} of {pg.totalPages}</span>
                    </div>
                  </div>
                </div>

                {/* Remaining bottom half of the A4 page intentionally left 100% blank */}
                <div className="flex-1 bg-white print:bg-white" aria-hidden="true" />
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
