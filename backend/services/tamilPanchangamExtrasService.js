/**
 * Tamil Panchangam Extras Master Data & Calculation Service
 * Strictly separate from the 27 Nithya Yogas.
 * Covers:
 *   1. Soolam (சூலம்) - Weekday-based direction & traditional pariharam
 *   2. Nokku Naal (நோக்கு நாள்) - Traditional 9-Nakshatra Mel / Keel / Sama groups
 *   3. Amirthathi Yogam (அமிர்தாதி யோகம்) - Weekday x Nakshatra (Amirtha, Siddha, Marana, Prabalarishta)
 *      with astronomical Nakshatra transition recalculation.
 */

const NAKSHATRA_NAMES_TA = [
  'அசுவினி', 'பரணி', 'கார்த்திகை', 'ரோகிணி', 'மிருகசீரிஷம்', 'திருவாதிரை',
  'புனர்பூசம்', 'பூசம்', 'ஆயில்யம்', 'மகம்', 'பூரம்', 'உத்திரம்',
  'அஸ்தம்', 'சித்திரை', 'சுவாதி', 'விசாகம்', 'அனுஷம்', 'கேட்டை',
  'மூலம்', 'பூராடம்', 'உத்திராடம்', 'திருவோணம்', 'அவிட்டம்', 'சதயம்',
  'பூரட்டாதி', 'உத்திரட்டாதி', 'ரேவதி'
];

const NAKSHATRA_NAMES_EN = [
  'Ashwini', 'Bharani', 'Krittika', 'Rohini', 'Mrigashira', 'Ardra',
  'Punarvasu', 'Pushya', 'Ashlesha', 'Magha', 'Purva Phalguni', 'Uttara Phalguni',
  'Hasta', 'Chitra', 'Swati', 'Vishakha', 'Anuradha', 'Jyeshtha',
  'Mula', 'Purva Ashadha', 'Uttara Ashadha', 'Shravana', 'Dhanishta', 'Shatabhisha',
  'Purva Bhadrapada', 'Uttara Bhadrapada', 'Revati'
];

// 1. SOOLAM MASTER TABLE (0 = Sunday .. 6 = Saturday)
const SOOLAM_MASTER = {
  0: { directionEn: 'West', directionTa: 'மேற்கு', pariharamEn: 'Jaggery', pariharamTa: 'வெல்லம்' },
  1: { directionEn: 'East', directionTa: 'கிழக்கு', pariharamEn: 'Curd', pariharamTa: 'தயிர்' },
  2: { directionEn: 'North', directionTa: 'வடக்கு', pariharamEn: 'Milk', pariharamTa: 'பால்' },
  3: { directionEn: 'North', directionTa: 'வடக்கு', pariharamEn: 'Milk', pariharamTa: 'பால்' },
  4: { directionEn: 'South', directionTa: 'தெற்கு', pariharamEn: 'Sesame Oil', pariharamTa: 'நல்லெண்ணெய்' },
  5: { directionEn: 'West', directionTa: 'மேற்கு', pariharamEn: 'Jaggery', pariharamTa: 'வெல்லம்' },
  6: { directionEn: 'East', directionTa: 'கிழக்கு', pariharamEn: 'Curd', pariharamTa: 'தயிர்' },
};

// 2. NOKKU NAAL MASTER TABLE (Traditional 9-Nakshatra Groups, 0-based indices)
const MEL_NOKKU_STARS = new Set([3, 5, 7, 11, 20, 21, 22, 23, 25]); // Rohini, Ardra, Pushya, U.Phalguni, U.Ashadha, Shravana, Dhanishta, Shatabhisha, U.Bhadra
const KEEL_NOKKU_STARS = new Set([1, 2, 8, 9, 10, 15, 18, 19, 24]); // Bharani, Krittika, Ashlesha, Magha, P.Phalguni, Vishakha, Mula, P.Ashadha, P.Bhadra
const SAMA_NOKKU_STARS = new Set([0, 4, 6, 12, 13, 14, 16, 17, 26]); // Ashwini, Mrigashira, Punarvasu, Hasta, Chitra, Swati, Anuradha, Jyeshtha, Revati

// 3. AMIRTHATHI YOGAM MASTER TABLE (Weekday 0..6 -> Nakshatra 0..26)
// Strictly separate from 27 Nithya Yogas.
const PRABALARISHTA_STARS = {
  0: new Set([1]),  // Sun: Bharani
  1: new Set([13]), // Mon: Chitra
  2: new Set([20]), // Tue: Uttara Ashadha
  3: new Set([22]), // Wed: Dhanishta
  4: new Set([23]), // Thu: Shatabhisha
  5: new Set([17]), // Fri: Jyeshtha
  6: new Set([26]), // Sat: Revati
};

const AMRITA_STARS = {
  0: new Set([7, 11, 12, 18, 20, 21, 25, 26]),
  1: new Set([3, 4, 6, 14, 21]),
  2: new Set([4, 11, 13, 18]),
  3: new Set([6, 10, 11, 19, 20, 24]),
  4: new Set([6, 9, 12, 14, 18]),
  5: new Set([0, 7, 12, 18, 26]),
  6: new Set([2, 3, 9, 14, 20, 23]),
};

const MARANA_STARS = {
  0: new Set([9, 15, 16, 17, 22]),
  1: new Set([0, 2, 9, 15, 19, 20, 24]),
  2: new Set([3, 5, 14, 15, 24]),
  3: new Set([0, 9, 12, 21]),
  4: new Set([2, 3, 4, 5]),
  5: new Set([3, 8, 9, 21]),
  6: new Set([5, 8, 16, 24]),
};

function getSoolam(weekdayIdx) {
  const entry = SOOLAM_MASTER[weekdayIdx] || SOOLAM_MASTER[0];
  return {
    directionEn: entry.directionEn,
    directionTa: entry.directionTa,
    pariharamEn: entry.pariharamEn,
    pariharamTa: entry.pariharamTa,
    labelEn: `${entry.directionEn} (Remedy: ${entry.pariharamEn})`,
    labelTa: `${entry.directionTa} (பரிகாரம்: ${entry.pariharamTa})`,
  };
}

function getNokkuNaalForStar(nakIdx0) {
  const idx = ((nakIdx0 % 27) + 27) % 27;
  if (MEL_NOKKU_STARS.has(idx)) {
    return {
      code: 'Mel',
      en: 'Mel Nokku Naal',
      ta: 'மேல் நோக்கு நாள்',
      shortTa: 'மேல்',
      descEn: 'Upward-looking star; auspicious for construction, planting tall trees, and elevation.',
      descTa: 'மேல் நோக்கு நட்சத்திரம்; கட்டிடம், மேல்நோக்கிய வளர்ச்சிப் பணிகளுக்கு உகந்தது.',
    };
  }
  if (KEEL_NOKKU_STARS.has(idx)) {
    return {
      code: 'Keel',
      en: 'Keel Nokku Naal',
      ta: 'கீழ் நோக்கு நாள்',
      shortTa: 'கீழ்',
      descEn: 'Downward-looking star; auspicious for digging wells, foundation, and underground work.',
      descTa: 'கீழ் நோக்கு நட்சத்திரம்; கிணறு தோண்டுதல், அஸ்திவாரம் மற்றும் நிலத்தடிப் பணிகளுக்கு உகந்தது.',
    };
  }
  return {
    code: 'Sama',
    en: 'Sama Nokku Naal',
    ta: 'சம நோக்கு நாள்',
    shortTa: 'சமம்',
    descEn: 'Level-looking star; auspicious for travel, vehicles, commerce, and balanced tasks.',
    descTa: 'சம நோக்கு நட்சத்திரம்; பயணம், வாகனம், வணிகம் மற்றும் சமநிலைப் பணிகளுக்கு உகந்தது.',
  };
}

function getAmirthathiYogamForStar(weekdayIdx, nakIdx0) {
  const w = ((weekdayIdx % 7) + 7) % 7;
  const idx = ((nakIdx0 % 27) + 27) % 27;

  if (PRABALARISHTA_STARS[w]?.has(idx)) {
    return {
      code: 'Prabalarishta',
      shortTa: 'பிரப',
      en: 'Prabalarishta Yogam',
      ta: 'பிரபலாரிஷ்ட யோகம்',
      isAuspicious: false,
      isMarana: true,
    };
  }
  if (AMRITA_STARS[w]?.has(idx)) {
    return {
      code: 'Amirtha',
      shortTa: 'அமிர்',
      en: 'Amirtha Yogam',
      ta: 'அமிர்த யோகம்',
      isAuspicious: true,
      isMarana: false,
    };
  }
  if (MARANA_STARS[w]?.has(idx)) {
    return {
      code: 'Marana',
      shortTa: 'மரண',
      en: 'Marana Yogam',
      ta: 'மரண யோகம்',
      isAuspicious: false,
      isMarana: true,
    };
  }
  return {
    code: 'Siddha',
    shortTa: 'சித்த',
    en: 'Siddha Yogam',
    ta: 'சித்த யோகம்',
    isAuspicious: true,
    isMarana: false,
  };
}

/**
 * Computes Soolam, Nokku Naal, and Amirthathi Yogam with Nakshatra transition recalculation.
 */
function computeTamilPanchangamExtras({ weekdayIdx, nakIdx0, nakStartTime = '', nakEndTime = '', sunriseStr = '' }) {
  const soolam = getSoolam(weekdayIdx);
  const currentNakIdx = ((nakIdx0 % 27) + 27) % 27;
  const nextNakIdx = (currentNakIdx + 1) % 27;

  const primaryNokku = getNokkuNaalForStar(currentNakIdx);
  const nextNokku = getNokkuNaalForStar(nextNakIdx);

  const primaryAmirthathi = getAmirthathiYogamForStar(weekdayIdx, currentNakIdx);
  const nextAmirthathi = getAmirthathiYogamForStar(weekdayIdx, nextNakIdx);

  const primaryRangeStart = nakStartTime || sunriseStr || '';
  const primaryRangeEnd = nakEndTime || '';

  return {
    soolam,
    nokkuNaal: {
      ...primaryNokku,
      nakNameEn: NAKSHATRA_NAMES_EN[currentNakIdx],
      nakNameTa: NAKSHATRA_NAMES_TA[currentNakIdx],
      startTime: primaryRangeStart,
      endTime: primaryRangeEnd,
      next: {
        ...nextNokku,
        nakNameEn: NAKSHATRA_NAMES_EN[nextNakIdx],
        nakNameTa: NAKSHATRA_NAMES_TA[nextNakIdx],
        startTime: primaryRangeEnd,
      },
    },
    amirthathiYogam: {
      ...primaryAmirthathi,
      nakNameEn: NAKSHATRA_NAMES_EN[currentNakIdx],
      nakNameTa: NAKSHATRA_NAMES_TA[currentNakIdx],
      startTime: primaryRangeStart,
      endTime: primaryRangeEnd,
      periods: [
        {
          ...primaryAmirthathi,
          nakNameEn: NAKSHATRA_NAMES_EN[currentNakIdx],
          nakNameTa: NAKSHATRA_NAMES_TA[currentNakIdx],
          startTime: primaryRangeStart,
          endTime: primaryRangeEnd,
        },
        ...(primaryRangeEnd
          ? [
              {
                ...nextAmirthathi,
                nakNameEn: NAKSHATRA_NAMES_EN[nextNakIdx],
                nakNameTa: NAKSHATRA_NAMES_TA[nextNakIdx],
                startTime: primaryRangeEnd,
                endTime: 'Next Sunrise',
              },
            ]
          : []),
      ],
    },
  };
}

module.exports = {
  SOOLAM_MASTER,
  MEL_NOKKU_STARS,
  KEEL_NOKKU_STARS,
  SAMA_NOKKU_STARS,
  PRABALARISHTA_STARS,
  AMRITA_STARS,
  MARANA_STARS,
  getSoolam,
  getNokkuNaalForStar,
  getAmirthathiYogamForStar,
  computeTamilPanchangamExtras,
};
