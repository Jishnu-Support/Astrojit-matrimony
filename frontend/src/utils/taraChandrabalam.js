// Classical Tamil & Vedic Tara Balam (9-fold cycle) and Chandrabalam (Moon transit house) calculator

export const NAKSHATRA_LIST = [
  { idx: 0, en: 'Ashwini', ta: 'அஸ்வினி', rasiIdx: 0 },
  { idx: 1, en: 'Bharani', ta: 'பரணி', rasiIdx: 0 },
  { idx: 2, en: 'Krittika', ta: 'கார்த்திகை', rasiIdx: 0 },
  { idx: 3, en: 'Rohini', ta: 'ரோகிணி', rasiIdx: 1 },
  { idx: 4, en: 'Mrigashira', ta: 'மிருகசீரிஷம்', rasiIdx: 1 },
  { idx: 5, en: 'Ardra', ta: 'திருவாதிரை', rasiIdx: 2 },
  { idx: 6, en: 'Punarvasu', ta: 'புனர்பூசம்', rasiIdx: 2 },
  { idx: 7, en: 'Pushya', ta: 'பூசம்', rasiIdx: 3 },
  { idx: 8, en: 'Ashlesha', ta: 'ஆயில்யம்', rasiIdx: 3 },
  { idx: 9, en: 'Magha', ta: 'மகம்', rasiIdx: 4 },
  { idx: 10, en: 'Purva Phalguni', ta: 'பூரம்', rasiIdx: 4 },
  { idx: 11, en: 'Uttara Phalguni', ta: 'உத்திரம்', rasiIdx: 4 },
  { idx: 12, en: 'Hasta', ta: 'ஹஸ்தம்', rasiIdx: 5 },
  { idx: 13, en: 'Chitra', ta: 'சித்திரை', rasiIdx: 5 },
  { idx: 14, en: 'Swati', ta: 'சுவாதி', rasiIdx: 6 },
  { idx: 15, en: 'Vishakha', ta: 'விசாகம்', rasiIdx: 6 },
  { idx: 16, en: 'Anuradha', ta: 'அனுஷம்', rasiIdx: 7 },
  { idx: 17, en: 'Jyeshtha', ta: 'கேட்டை', rasiIdx: 7 },
  { idx: 18, en: 'Mula', ta: 'மூலம்', rasiIdx: 8 },
  { idx: 19, en: 'Purva Ashadha', ta: 'பூராடம்', rasiIdx: 8 },
  { idx: 20, en: 'Uttara Ashadha', ta: 'உத்திராடம்', rasiIdx: 8 },
  { idx: 21, en: 'Shravana', ta: 'திருவோணம்', rasiIdx: 9 },
  { idx: 22, en: 'Dhanishta', ta: 'அவிட்டம்', rasiIdx: 9 },
  { idx: 23, en: 'Shatabhisha', ta: 'சதயம்', rasiIdx: 10 },
  { idx: 24, en: 'Purva Bhadrapada', ta: 'பூரட்டாதி', rasiIdx: 10 },
  { idx: 25, en: 'Uttara Bhadrapada', ta: 'உத்திரட்டாதி', rasiIdx: 11 },
  { idx: 26, en: 'Revati', ta: 'ரேவதி', rasiIdx: 11 },
];

export const RASI_LIST = [
  { idx: 0, en: 'Mesha (Aries)', ta: 'மேஷம்' },
  { idx: 1, en: 'Vrishabha (Taurus)', ta: 'ரிஷபம்' },
  { idx: 2, en: 'Mithuna (Gemini)', ta: 'மிதுனம்' },
  { idx: 3, en: 'Karkata (Cancer)', ta: 'கடகம்' },
  { idx: 4, en: 'Simha (Leo)', ta: 'சிம்மம்' },
  { idx: 5, en: 'Kanya (Virgo)', ta: 'கன்னி' },
  { idx: 6, en: 'Tula (Libra)', ta: 'துலாம்' },
  { idx: 7, en: 'Vrishchika (Scorpio)', ta: 'விருச்சிகம்' },
  { idx: 8, en: 'Dhanus (Sagittarius)', ta: 'தனுசு' },
  { idx: 9, en: 'Makara (Capricorn)', ta: 'மகரம்' },
  { idx: 10, en: 'Kumbha (Aquarius)', ta: 'கும்பம்' },
  { idx: 11, en: 'Meena (Pisces)', ta: 'மீனம்' },
];

const TARA_TABLE = [
  { num: 1, en: 'Janma', ta: 'ஜன்ம தாரை', quality: 'neutral', descEn: 'Mixed; avoid major new starts', descTa: 'சமம்; புதிய சுப காரியங்களைத் தவிர்க்கவும்' },
  { num: 2, en: 'Sampat', ta: 'சம்பத் தாரை', quality: 'good', descEn: 'Wealth & prosperity — Very Auspicious', descTa: 'செல்வம் & வளம் — மிகவும் சுபம்' },
  { num: 3, en: 'Vipat', ta: 'விபத் தாரை', quality: 'avoid', descEn: 'Obstacles & delays — Avoid', descTa: 'தடைகள் & இடையூறுகள் — தவிர்க்கவும்' },
  { num: 4, en: 'Kshema', ta: 'க்ஷேம தாரை', quality: 'good', descEn: 'Safety, peace & well-being — Auspicious', descTa: 'நலம் & அமைதி — சுபம்' },
  { num: 5, en: 'Pratyak', ta: 'பிரத்யக் தாரை', quality: 'avoid', descEn: 'Opposition & friction — Avoid', descTa: 'எதிர்ப்பு & தாமதம் — தவிர்க்கவும்' },
  { num: 6, en: 'Sadhana', ta: 'சாதனா தாரை', quality: 'good', descEn: 'Success & fulfillment — Very Auspicious', descTa: 'காரிய சித்தி & வெற்றி — மிகவும் சுபம்' },
  { num: 7, en: 'Vadha (Naidhana)', ta: 'வதை தாரை', quality: 'avoid', descEn: 'Inauspicious / Risk — Strictly Avoid', descTa: 'தோஷம் / ஆபத்து — கண்டிப்பாக தவிர்க்கவும்' },
  { num: 8, en: 'Mitra', ta: 'மித்ர தாரை', quality: 'good', descEn: 'Supportive & friendly — Auspicious', descTa: 'நட்பு & உதவி — சுபம்' },
  { num: 9, en: 'Parama Mitra', ta: 'பரம மித்ர தாரை', quality: 'good', descEn: 'Supreme grace & harmony — Best', descTa: 'உத்தம பலன் — மிகச் சிறந்தது' },
];

export function resolveNakshatraIndex(nameOrIdx) {
  if (typeof nameOrIdx === 'number' && nameOrIdx >= 0 && nameOrIdx < 27) return nameOrIdx;
  if (!nameOrIdx) return -1;
  const s = String(nameOrIdx).trim().toLowerCase();
  const exact = NAKSHATRA_LIST.find(
    (n) => n.en.toLowerCase() === s || n.ta === String(nameOrIdx).trim()
  );
  if (exact) return exact.idx;
  const prefix = NAKSHATRA_LIST.find(
    (n) => n.en.toLowerCase().startsWith(s.slice(0, 4)) || n.ta.startsWith(String(nameOrIdx).trim().slice(0, 3))
  );
  return prefix ? prefix.idx : -1;
}

export function resolveRasiIndex(nameOrIdx) {
  if (typeof nameOrIdx === 'number' && nameOrIdx >= 0 && nameOrIdx < 12) return nameOrIdx;
  if (!nameOrIdx) return -1;
  const s = String(nameOrIdx).trim().toLowerCase();
  const match = RASI_LIST.find(
    (r) => r.en.toLowerCase().includes(s) || s.includes(r.en.split(' ')[0].toLowerCase()) || r.ta === String(nameOrIdx).trim()
  );
  return match ? match.idx : -1;
}

export function computeTaraBalam(janmaNakIdx, transitNakIdx) {
  if (janmaNakIdx < 0 || janmaNakIdx > 26 || transitNakIdx < 0 || transitNakIdx > 26) return null;
  const count = ((transitNakIdx - janmaNakIdx + 27) % 27) % 9; // 0..8 -> 1..9
  return TARA_TABLE[count];
}

export function computeChandrabalam(janmaRasiIdx, transitMoonRasiIdx) {
  if (janmaRasiIdx < 0 || janmaRasiIdx > 11 || transitMoonRasiIdx < 0 || transitMoonRasiIdx > 11) return null;
  const house = ((transitMoonRasiIdx - janmaRasiIdx + 12) % 12) + 1;
  const isChandrashtamam = house === 8;
  const isGood = [1, 3, 6, 7, 10, 11].includes(house);
  const quality = isChandrashtamam ? 'chandrashtamam' : isGood ? 'good' : 'neutral';
  return {
    house,
    isChandrashtamam,
    quality,
    labelEn: isChandrashtamam
      ? 'Chandrashtamam (8th Moon) — Avoid!'
      : isGood
      ? `Chandrabalam Good (${house}th Moon)`
      : `Moderate (${house}th Moon)`,
    labelTa: isChandrashtamam
      ? 'சந்திராஷ்டமம் (8-ம் சந்திரன்) — தவிர்க்கவும்!'
      : isGood
      ? `சந்திர பலம் நன்று (${house}-ம் சந்திரன்)`
      : `சம பலன் (${house}-ம் சந்திரன்)`,
  };
}
