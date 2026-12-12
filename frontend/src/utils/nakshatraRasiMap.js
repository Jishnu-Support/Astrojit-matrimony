/**
 * Exact Vedic Sidereal mapping between the 27 Nakshatras (0..26) and 12 Rasis (0..11).
 * - Each Nakshatra belongs to 1 Rasi (18 single-sign stars) or 2 Rasis (9 dual-sign stars).
 * - Each Rasi contains at most 3 Nakshatras (2.25 stars = 9 Padas).
 */
export const NAK_TO_RASIS = [
  [0], [0], [0, 1],        // 0 Ashwini, 1 Bharani, 2 Krittika
  [1], [1, 2], [2],        // 3 Rohini, 4 Mrigashira, 5 Ardra
  [2, 3], [3], [3],        // 6 Punarvasu, 7 Pushya, 8 Ashlesha
  [4], [4], [4, 5],        // 9 Magha, 10 Purva Phalguni, 11 Uttara Phalguni
  [5], [5, 6], [6],        // 12 Hasta, 13 Chitra, 14 Swati
  [6, 7], [7], [7],        // 15 Vishakha, 16 Anuradha, 17 Jyeshtha
  [8], [8], [8, 9],        // 18 Mula, 19 Purva Ashadha, 20 Uttara Ashadha
  [9], [9, 10], [10],      // 21 Shravana, 22 Dhanishta, 23 Shatabhisha
  [10, 11], [11], [11],    // 24 Purva Bhadrapada, 25 Uttara Bhadrapada, 26 Revati
];

export function filterRasiListByNakIndex(rasiList, nakIdx) {
  if (nakIdx < 0 || !NAK_TO_RASIS[nakIdx]) return rasiList;
  const allowed = new Set(NAK_TO_RASIS[nakIdx]);
  return rasiList.filter((r, i) => allowed.has(typeof r === 'object' && r.idx !== undefined ? r.idx : i));
}

export function filterNakListByRasiIndex(nakList, rasiIdx) {
  if (rasiIdx < 0) return nakList;
  return nakList.filter((n, i) => {
    const idx = typeof n === 'object' && n.idx !== undefined ? n.idx : i;
    return (NAK_TO_RASIS[idx] || []).includes(rasiIdx);
  });
}

export function getValidRasiIndicesForNak(nakIdx) {
  return nakIdx >= 0 && NAK_TO_RASIS[nakIdx] ? NAK_TO_RASIS[nakIdx] : [];
}
