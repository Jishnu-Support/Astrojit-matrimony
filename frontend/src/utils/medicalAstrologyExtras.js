/**
 * Classical Ayur Jyotish (Medical Astrology) Computation Helpers:
 * 1. D6 (Shashtamsa) & D30 (Trimsamsa) Health Divisional Analysis (BPHS Ch. 6)
 * 2. Maraka (2nd & 7th) & Badhaka Planet Indicators
 * 3. Ashtakavarga Health Resilience Score (SAV of Houses 1, 6, 8, 12)
 * 4. 27-Nakshatra Body Part, Healing Deity & Sacred Tree (Sthala Vriksham)
 * 5. Personalized Medical Checkup & Surgery Muhurtham Guidance
 */

const SIGN_LORDS = [
  'mars', 'venus', 'mercury', 'moon', 'sun', 'mercury',
  'venus', 'mars', 'jupiter', 'saturn', 'saturn', 'jupiter',
];

const PLANET_LABELS = {
  sun: { en: 'Sun', ta: 'சூரியன்' },
  moon: { en: 'Moon', ta: 'சந்திரன்' },
  mars: { en: 'Mars', ta: 'செவ்வாய்' },
  mercury: { en: 'Mercury', ta: 'புதன்' },
  jupiter: { en: 'Jupiter', ta: 'குரு' },
  venus: { en: 'Venus', ta: 'சுக்கிரன்' },
  saturn: { en: 'Saturn', ta: 'சனி' },
  rahu: { en: 'Rahu', ta: 'ராகு' },
  ketu: { en: 'Ketu', ta: 'கேது' },
};

// Complete 27-Nakshatra Classical Body Part (Nakshatra Anga), Sacred Tree (Sthala Vriksham) & Healing Guidance
export const NAKSHATRA_MEDICAL_MAP = [
  { en: 'Ashwini', ta: 'அசுவினி', bodyEn: 'Knees & Top of Feet', bodyTa: 'முழங்கால் & பாதத்தின் மேல் பகுதி', treeEn: 'Strychnine / Etti (Strychnos nux-vomica)', treeTa: 'எட்டி மரம்', remedyEn: 'Ashwini Kumaras prayer; morning brisk walk & light herbal breakfast.', remedyTa: 'அசுவினி குமாரர் வழிபாடு; காலை நடைப்பயிற்சி & எளிய மூலிகை உணவு.' },
  { en: 'Bharani', ta: 'பரணி', bodyEn: 'Head & Sole of Feet', bodyTa: 'தலை & உள்ளங்கால்', treeEn: 'Indian Gooseberry / Nelli (Amla)', treeTa: 'நெல்லி மரம்', remedyEn: 'Include Amla/Vitamin C in diet; practice cooling Pranayama.', remedyTa: 'உணவில் நெல்லிக்காய் சேர்த்தல்; குளிர்ச்சியான பிராணாயாமம்.' },
  { en: 'Krittika', ta: 'கார்த்திகை', bodyEn: 'Head, Eyes & Waist', bodyTa: 'தலை, கண்கள் & இடுப்பு', treeEn: 'Cluster Fig / Atthi (Ficus racemosa)', treeTa: 'அத்தி மரம்', remedyEn: 'Avoid excess spice/heat; Subrahmanya or Surya prayer at dawn.', remedyTa: 'அதிக காரம் தவிர்த்தல்; காலை முருகன் / சூரிய வழிபாடு.' },
  { en: 'Rohini', ta: 'ரோகிணி', bodyEn: 'Forehead, Ankles & Shins', bodyTa: 'நெற்றி, கணுக்கால் & முன்கால்', treeEn: 'Jamun / Naval (Syzygium cumini)', treeTa: 'நாவல் மரம்', remedyEn: 'Balanced hydration, avoid excess sweets; Krishna / Chandra prayer.', remedyTa: 'சீரான நீர் அருந்துதல், இனிப்பு கட்டுப்பாடு; கிருஷ்ணர் வழிபாடு.' },
  { en: 'Mrigashira', ta: 'மிருகசீரிஷம்', bodyEn: 'Eyebrows, Eyes & Calves', bodyTa: 'புருவம், கண்கள் & கெண்டைக்கால்', treeEn: 'Cutch Tree / Karungali (Acacia catechu)', treeTa: 'கருங்காலி மரம்', remedyEn: 'Protect throat & eyes; gentle evening stretching & sound sleep.', remedyTa: 'தொண்டை & கண் பாதுகாப்பு; மாலை யோகா & ஆழ்ந்த தூக்கம்.' },
  { en: 'Ardra', ta: 'திருவாதிரை', bodyEn: 'Eyes, Hair & Back of Head', bodyTa: 'கண்கள், முடி & பிடரி', treeEn: 'Black Ebony / Karungali / Thandri', treeTa: 'செங்கருங்காலி மரம்', remedyEn: 'Rudra / Shiva prayer; Bhramari Pranayama for nervous calm.', remedyTa: 'ருத்ர / சிவ வழிபாடு; மன அமைதிக்கு பிராமரி பிராணாயாமம்.' },
  { en: 'Punarvasu', ta: 'புனர்பூசம்', bodyEn: 'Fingers, Nose & Shoulders', bodyTa: 'விரல்கள், மூக்கு & தோள்பட்டை', treeEn: 'Bamboo / Moongil (Bambusa)', treeTa: 'மூங்கில் மரம்', remedyEn: 'Warm sattvic food; Sri Rama / Guru prayer for steady immunity.', remedyTa: 'சூடான சத்விக உணவு; ஸ்ரீ ராமர் / குரு வழிபாடு.' },
  { en: 'Pushya', ta: 'பூசம்', bodyEn: 'Mouth, Face & Chest', bodyTa: 'வாய், முகம் & மார்பு', treeEn: 'Sacred Fig / Arasu (Peepal)', treeTa: 'அரச மரம்', remedyEn: 'Warm herbal drinks; morning circumambulation near Peepal tree.', remedyTa: 'வெதுவெதுப்பான மூலிகை பானம்; காலை அரச மரம் வலம் வருதல்.' },
  { en: 'Ashlesha', ta: 'ஆயில்யம்', bodyEn: 'Nails, Joints & Knees', bodyTa: 'நகங்கள், மூட்டுகள் & முழங்கால்', treeEn: 'Punnai (Calophyllum inophyllum)', treeTa: 'புன்னை மரம்', remedyEn: 'Detox-friendly light dinners; Naga / Subrahmanya peace prayer.', remedyTa: 'இரவு எளிய உணவு; நாக / சுப்ரமணிய வழிபாடு.' },
  { en: 'Magha', ta: 'மகம்', bodyEn: 'Nose, Lips & Heart', bodyTa: 'மூக்கு, உதடு & இதயம்', treeEn: 'Banyan / Aalamaram (Ficus benghalensis)', treeTa: 'ஆலமரம்', remedyEn: 'Heart-friendly diet & morning sunlight; Pitru / Surya gratitude.', remedyTa: 'இதய நல உணவு & காலை சூரிய ஒளி; முன்னோர் / சூரிய வழிபாடு.' },
  { en: 'Purva Phalguni', ta: 'பூரம்', bodyEn: 'Right Hand, Reproductive & Lower Back', bodyTa: 'வலது கை & கீழ் முதுகு', treeEn: 'Flame of the Forest / Palasu (Butea)', treeTa: 'பலாச (புரசு) மரம்', remedyEn: 'Moderate rich foods; Andal / Lakshmi prayer & gentle core yoga.', remedyTa: 'கொழுப்பு உணவு கட்டுப்பாடு; ஆண்டாள் / மகாலட்சுமி வழிபாடு.' },
  { en: 'Uttara Phalguni', ta: 'உத்திரம்', bodyEn: 'Left Hand, Intestines & Spine', bodyTa: 'இடது கை, குடல் & முதுகெலும்பு', treeEn: 'Alari / Arali (Ficus microcarpa)', treeTa: 'அலரி / இத்தி மரம்', remedyEn: 'High-fiber meals & hydration; Surya / Aryaman wellness prayer.', remedyTa: 'நார்ச்சத்து உணவு & நீர்; சூரிய வழிபாடு.' },
  { en: 'Hasta', ta: 'அஸ்தம்', bodyEn: 'Palms, Fingers & Digestive Tract', bodyTa: 'உள்ளங்கை, விரல்கள் & செரிமானம்', treeEn: 'Hog Plum / Velam (Spondias)', treeTa: 'வேல மரம்', remedyEn: 'Mindful eating & hand mudras (Apana/Prana Mudra); Savitr prayer.', remedyTa: 'அமைதியான உணவு & முத்திரை பயிற்சி; சவித்ரு வழிபாடு.' },
  { en: 'Chitra', ta: 'சித்திரை', bodyEn: 'Forehead, Neck & Lower Abdomen', bodyTa: 'நெற்றி, கழுத்து & அடிவயிறு', treeEn: 'Bael / Vilvam (Aegle marmelos)', treeTa: 'வில்வ மரம்', remedyEn: 'Bilva leaf tea/prayer (Shiva); keep kidneys well-hydrated.', remedyTa: 'வில்வ வழிபாடு (சிவன்); சிறுநீரக நலனுக்கு போதிய நீர்.' },
  { en: 'Swati', ta: 'சுவாதி', bodyEn: 'Chest, Teeth & Skin', bodyTa: 'மார்பு, பற்கள் & சருமம்', treeEn: 'Arjuna / Marudham (Terminalia arjuna)', treeTa: 'மருத மரம்', remedyEn: 'Deep breathing (Anulom Vilom) & Vayu/Hanuman prayer for vitality.', remedyTa: 'அனுலோம் விலோம் & ஆஞ்சநேயர் வழிபாடு.' },
  { en: 'Vishakha', ta: 'விசாகம்', bodyEn: 'Arms, Chest & Urinary Tract', bodyTa: 'கைகள், மார்பு & சிறுநீர் பாதை', treeEn: 'Wood Apple / Vila (Limonia)', treeTa: 'விளா மரம்', remedyEn: 'Avoid dehydration & anger; Murugan / Indra-Agni prayer.', remedyTa: 'நீர் வறட்சி & கோபம் தவிர்த்தல்; முருகன் வழிபாடு.' },
  { en: 'Anuradha', ta: 'அனுஷம்', bodyEn: 'Stomach, Chest & Bones', bodyTa: 'வயிறு, மார்பு & எலும்புகள்', treeEn: 'Spanish Cherry / Magizham (Mimusops)', treeTa: 'மகிழ மரம்', remedyEn: 'Regular meal timings & warm sesame oil massage; Mitra prayer.', remedyTa: 'நேரத்திற்கு உணவு & நல்லெண்ணெய் மசாஜ்; மித்ர வழிபாடு.' },
  { en: 'Jyeshtha', ta: 'கேட்டை', bodyEn: 'Neck, Tongue & Right Side', bodyTa: 'கழுத்து, நாக்கு & வலது பக்கம்', treeEn: 'Pine / Pirai (Streblus asper)', treeTa: 'பிராய் மரம்', remedyEn: 'Protect nervous calm & sleep; Vishnu / Indra prayer.', remedyTa: 'நரம்பு அமைதி & தூக்கம் காத்தல்; விஷ்ணு வழிபாடு.' },
  { en: 'Mula', ta: 'மூலம்', bodyEn: 'Feet, Hips & Sciatic Nerve', bodyTa: 'பாதம், இடுப்பு & நரம்புகள்', treeEn: 'Sal / Acha (Shorea robusta)', treeTa: 'ஆச்சா மரம்', remedyEn: 'Gentle hip/back yoga & warm grounding foods; Ganesha prayer.', remedyTa: 'இடுப்பு/முதுகு யோகா & சூடான உணவு; விநாயகர் வழிபாடு.' },
  { en: 'Purva Ashadha', ta: 'பூராடம்', bodyEn: 'Thighs, Back & Blood Vessels', bodyTa: 'தொடை, முதுகு & இரத்த நாளங்கள்', treeEn: 'Rattan / Vanji (Salix tetrasperma)', treeTa: 'வஞ்சி மரம்', remedyEn: 'Stay hydrated & active; Apas / Varuna & Lakshmi prayer.', remedyTa: 'சுறுசுறுப்பான நடை & நீர் அருந்துதல்; மகாலட்சுமி வழிபாடு.' },
  { en: 'Uttara Ashadha', ta: 'உத்திராடம்', bodyEn: 'Waist, Thighs & Bones', bodyTa: 'இடுப்பு, தொடை & எலும்புகள்', treeEn: 'Jackfruit / Pala (Artocarpus)', treeTa: 'பலா மரம்', remedyEn: 'Morning sunlight & posture care; Vishwadevas / Surya prayer.', remedyTa: 'காலை சூரிய ஒளி & நேர்நிலை; சூரிய வழிபாடு.' },
  { en: 'Shravana', ta: 'திருவோணம்', bodyEn: 'Ears, Knees & Lymphatic System', bodyTa: 'காதுகள், முழங்கால் & நிணநீர்', treeEn: 'Crown Flower / Erukku (Calotropis)', treeTa: 'எருக்கு மரம்', remedyEn: 'Protect ears & joints; Vishnu / Venkateswara prayer & meditation.', remedyTa: 'காது & மூட்டு பாதுகாப்பு; பெருமாள் வழிபாடு.' },
  { en: 'Dhanishta', ta: 'அவிட்டம்', bodyEn: 'Back, Ankles & Hemoglobin', bodyTa: 'முதுகு, கணுக்கால் & இரத்தம்', treeEn: 'Shami / Vanni (Prosopis cineraria)', treeTa: 'வன்னி மரம்', remedyEn: 'Iron-rich greens & brisk exercise; Shiva / Vasu prayer.', remedyTa: 'இரும்புச்சத்து கீரை & உடற்பயிற்சி; சிவ வழிபாடு.' },
  { en: 'Shatabhisha', ta: 'சதயம்', bodyEn: 'Right Thigh, Calves & Nervous System', bodyTa: 'வலது தொடை, கெண்டைக்கால் & நரம்பு', treeEn: 'Kadamba / Kadambu (Neolamarckia)', treeTa: 'கடம்பு மரம்', remedyEn: 'Herbal detox teas & consistent sleep; Dhanvantari / Varuna prayer.', remedyTa: 'மூலிகை கஷாயம் & சீரான தூக்கம்; தன்வந்திரி வழிபாடு.' },
  { en: 'Purva Bhadrapada', ta: 'பூரட்டாதி', bodyEn: 'Ribs, Sides & Feet', bodyTa: 'விலா எலும்பு, பக்கவாட்டு & பாதம்', treeEn: 'Mango / Maamaram (Mangifera indica)', treeTa: 'மாமரம்', remedyEn: 'Avoid late-night strain; Shiva / Dakshinamurthy calm meditation.', remedyTa: 'இரவு கண் விழித்தல் தவிர்த்தல்; தட்சிணாமூர்த்தி தியானம்.' },
  { en: 'Uttara Bhadrapada', ta: 'உத்திரட்டாதி', bodyEn: 'Shins, Feet & Deep Sleep', bodyTa: 'முன்கால், பாதம் & ஆழ்ந்த தூக்கம்', treeEn: 'Neem / Vembu (Azadirachta indica)', treeTa: 'வேப்ப மரம்', remedyEn: 'Neem/turmeric immunity care & Yoga Nidra; Shiva / Shani prayer.', remedyTa: 'வேம்பு/மஞ்சள் நோய் எதிர்ப்பு & யோக நித்ரா; சிவ வழிபாடு.' },
  { en: 'Revati', ta: 'ரேவதி', bodyEn: 'Ankles, Feet & Immune Balance', bodyTa: 'கணுக்கால், பாதம் & நோய் எதிர்ப்பு', treeEn: 'Mahua / Iluppai (Madhuca longifolia)', treeTa: 'இலுப்பை மரம்', remedyEn: 'Warm foot oil massage before bed; Vishnu / Pushan prayer.', remedyTa: 'தூங்கும் முன் பாதத்திற்கு எண்ணெய்; விஷ்ணு வழிபாடு.' },
];

// Parashara D6 (Shashtamsa) sign index from sidereal longitude
function calcD6Sign(lon) {
  const norm = ((Number(lon) || 0) % 360 + 360) % 360;
  const rasi = Math.floor(norm / 30);
  const degInSign = norm % 30;
  const part = Math.min(5, Math.floor(degInSign / 5)); // 0..5
  const isOdd = rasi % 2 === 0; // Aries=0 is odd sign (1st)
  return ((isOdd ? 0 : 6) + part) % 12;
}

// Parashara D30 (Trimsamsa) sign index & ruler from sidereal longitude
function calcD30Sign(lon) {
  const norm = ((Number(lon) || 0) % 360 + 360) % 360;
  const rasi = Math.floor(norm / 30);
  const d = norm % 30;
  const isOdd = rasi % 2 === 0;
  if (isOdd) {
    if (d < 5) return { signIdx: 0, lord: 'mars' };
    if (d < 10) return { signIdx: 10, lord: 'saturn' };
    if (d < 18) return { signIdx: 8, lord: 'jupiter' };
    if (d < 25) return { signIdx: 2, lord: 'mercury' };
    return { signIdx: 6, lord: 'venus' };
  }
  if (d < 5) return { signIdx: 1, lord: 'venus' };
  if (d < 12) return { signIdx: 5, lord: 'mercury' };
  if (d < 20) return { signIdx: 11, lord: 'jupiter' };
  if (d < 25) return { signIdx: 9, lord: 'saturn' };
  return { signIdx: 7, lord: 'mars' };
}

export function computeExtendedAyurJyotish({ horoscope, normalizedPlanets, lagnaRasi, moonRasi, lagnaDeg, moonLon, isTa, RASHIS }) {
  // 1. D6 (Shashtamsa) & D30 (Trimsamsa)
  const d6LagnaSign = calcD6Sign(lagnaDeg);
  const d6SixthSign = (d6LagnaSign + 5) % 12;
  const d6SixthLord = SIGN_LORDS[d6SixthSign];
  const d6PlanetsIn6812 = normalizedPlanets
    .map((p) => {
      const pLon = Number(p.longitude ?? p.lon ?? p.siderealLon ?? (p.rasi * 30 + (p.deg || 15))) || 0;
      const d6Sign = calcD6Sign(pLon);
      const d6Bhava = ((d6Sign - d6LagnaSign + 12) % 12) + 1;
      return { pid: p.pid, d6Sign, d6Bhava };
    })
    .filter((x) => [6, 8, 12].includes(x.d6Bhava));

  const d30Lagna = calcD30Sign(lagnaDeg);
  const d30Moon = calcD30Sign(moonLon);
  const d30SensitivePlanets = normalizedPlanets
    .map((p) => {
      const pLon = Number(p.longitude ?? p.lon ?? p.siderealLon ?? (p.rasi * 30 + (p.deg || 15))) || 0;
      const d30 = calcD30Sign(pLon);
      return { pid: p.pid, ...d30 };
    })
    .filter((x) => x.lord === 'mars' || x.lord === 'saturn');

  const d6d30 = {
    d6LagnaName: isTa ? RASHIS[d6LagnaSign]?.ta : RASHIS[d6LagnaSign]?.en,
    d6SixthLordName: isTa ? PLANET_LABELS[d6SixthLord]?.ta : PLANET_LABELS[d6SixthLord]?.en,
    d6PlanetsIn6812: d6PlanetsIn6812.map((x) => `${isTa ? PLANET_LABELS[x.pid]?.ta : PLANET_LABELS[x.pid]?.en} (H${x.d6Bhava})`),
    d30LagnaName: isTa ? RASHIS[d30Lagna.signIdx]?.ta : RASHIS[d30Lagna.signIdx]?.en,
    d30LagnaLordName: isTa ? PLANET_LABELS[d30Lagna.lord]?.ta : PLANET_LABELS[d30Lagna.lord]?.en,
    d30MoonName: isTa ? RASHIS[d30Moon.signIdx]?.ta : RASHIS[d30Moon.signIdx]?.en,
    d30MoonLordName: isTa ? PLANET_LABELS[d30Moon.lord]?.ta : PLANET_LABELS[d30Moon.lord]?.en,
    d30SensitiveCount: d30SensitivePlanets.length,
    d30SensitiveList: d30SensitivePlanets.map((x) => isTa ? PLANET_LABELS[x.pid]?.ta : PLANET_LABELS[x.pid]?.en),
  };

  // 2. Maraka (2nd & 7th Lords) & Badhaka Planet Indicators
  const sign2 = (lagnaRasi + 1) % 12;
  const sign7 = (lagnaRasi + 6) % 12;
  const maraka2Lord = SIGN_LORDS[sign2];
  const maraka7Lord = SIGN_LORDS[sign7];
  const lagnaModality = lagnaRasi % 3; // 0=Movable(Chara), 1=Fixed(Sthira), 2=Dual(Dwiswabhava)
  const badhakaHouseNum = lagnaModality === 0 ? 11 : lagnaModality === 1 ? 9 : 7;
  const badhakaSign = (lagnaRasi + badhakaHouseNum - 1) % 12;
  const badhakaLord = SIGN_LORDS[badhakaSign];

  const findHouseOf = (pid) => {
    const found = normalizedPlanets.find((p) => p.pid === pid);
    return found?.bhava || '—';
  };

  const marakaBadhaka = {
    maraka2: {
      sign: isTa ? RASHIS[sign2]?.ta : RASHIS[sign2]?.en,
      lord: isTa ? PLANET_LABELS[maraka2Lord]?.ta : PLANET_LABELS[maraka2Lord]?.en,
      house: findHouseOf(maraka2Lord),
    },
    maraka7: {
      sign: isTa ? RASHIS[sign7]?.ta : RASHIS[sign7]?.en,
      lord: isTa ? PLANET_LABELS[maraka7Lord]?.ta : PLANET_LABELS[maraka7Lord]?.en,
      house: findHouseOf(maraka7Lord),
    },
    badhaka: {
      modalityEn: lagnaModality === 0 ? 'Movable (Chara)' : lagnaModality === 1 ? 'Fixed (Sthira)' : 'Dual (Dwiswabhava)',
      modalityTa: lagnaModality === 0 ? 'சர லக்னம்' : lagnaModality === 1 ? 'ஸ்திர லக்னம்' : 'உபய லக்னம்',
      houseNum: badhakaHouseNum,
      sign: isTa ? RASHIS[badhakaSign]?.ta : RASHIS[badhakaSign]?.en,
      lord: isTa ? PLANET_LABELS[badhakaLord]?.ta : PLANET_LABELS[badhakaLord]?.en,
      placedHouse: findHouseOf(badhakaLord),
    },
  };

  // 3. Ashtakavarga Health Resilience Score (SAV of 1st, 6th, 8th & 12th Houses)
  const savPoints = Array.isArray(horoscope?.ashtakavarga?.savPoints) ? horoscope.ashtakavarga.savPoints : null;
  const getSav = (bhava) => {
    const rIdx = (lagnaRasi + bhava - 1) % 12;
    return savPoints ? Number(savPoints[rIdx] ?? 28) : 28;
  };
  const sav1 = getSav(1);
  const sav6 = getSav(6);
  const sav8 = getSav(8);
  const sav12 = getSav(12);
  // Classical resilience score: higher 1st house SAV + 1st >= 6th + balanced 8th/12th
  const rawScore = 50 + (sav1 - 28) * 3 + (sav1 >= sav6 ? 12 : -6) + (sav8 >= 24 ? 8 : -5) + (sav12 <= 30 ? 8 : -5);
  const resilienceScore = Math.max(25, Math.min(98, Math.round(rawScore)));
  const ashtakavargaHealth = {
    available: Boolean(savPoints),
    resilienceScore,
    houses: [
      { bhava: 1, bindus: sav1, labelEn: '1st (Vitality)', labelTa: '1-ம் வீடு (உயிர்சக்தி)', good: sav1 >= 28 },
      { bhava: 6, bindus: sav6, labelEn: '6th (Immunity)', labelTa: '6-ம் வீடு (நோய் எதிர்ப்பு)', good: sav1 >= sav6 },
      { bhava: 8, bindus: sav8, labelEn: '8th (Longevity)', labelTa: '8-ம் வீடு (ஆயுள்)', good: sav8 >= 24 },
      { bhava: 12, bindus: sav12, labelEn: '12th (Recovery)', labelTa: '12-ம் வீடு (ஓய்வு/மீட்பு)', good: sav12 <= 30 },
    ],
  };

  // 4. Nakshatra-Based Body Part & Herbal Tree (Sthala Vriksham)
  const moonNakIdx = typeof horoscope?.summary?.moonNak === 'number'
    ? ((horoscope.summary.moonNak % 27) + 27) % 27
    : Math.floor((((moonLon % 360) + 360) % 360) / (360 / 27)) % 27;
  const nakshatraRemedy = NAKSHATRA_MEDICAL_MAP[moonNakIdx] || NAKSHATRA_MEDICAL_MAP[0];

  // 5. Auspicious Days & Medical Muhurtham Guidance (personalized with Chandrashtamam Rasi)
  const chandrashtamamRasiIdx = (moonRasi + 7) % 12; // 8th sign from Moon Rasi
  const medicalMuhurtham = {
    chandrashtamamRasi: isTa ? RASHIS[chandrashtamamRasiIdx]?.ta : RASHIS[chandrashtamamRasiIdx]?.en,
    bestWeekdaysEn: 'Monday, Wednesday, Thursday & Friday (routine checkups & starting treatment); Tuesday/Saturday for planned surgery if chart permits.',
    bestWeekdaysTa: 'திங்கள், புதன், வியாழன் & வெள்ளி (பரிசோதனை & மருந்து தொடங்க உகந்தது); திட்டமிட்ட அறுவை சிகிச்சைக்கு செவ்வாய்/சனி (ஜாதக பலம் பொறுத்து).',
    bestNakshatrasEn: 'Ashwini, Rohini, Mrigashira, Punarvasu, Pushya, Hasta, Anuradha, Shravana, Dhanishta, Shatabhisha & Revati.',
    bestNakshatrasTa: 'அசுவினி, ரோகிணி, மிருகசீரிஷம், புனர்பூசம், பூசம், அஸ்தம், அனுஷம், திருவோணம், அவிட்டம், சதயம் & ரேவதி.',
    avoidEn: `Avoid your Chandrashtamam days (Moon in ${RASHIS[chandrashtamamRasiIdx]?.en}), Rikta Tithis (Chaturthi, Navami, Chaturdashi), Amavasya, and Moon transiting the zodiac sign of the organ being treated.`,
    avoidTa: `உங்கள் சந்திராஷ்டம நாட்கள் (சந்திரன் ${RASHIS[chandrashtamamRasiIdx]?.ta} ராசியில்), ரிக்தா திதிகள் (சதுர்த்தி, நவமி, சதுர்தசி), அமாவாசை & சிகிச்சை பெறும் உறுப்புக்குரிய ராசியில் சந்திரன் சஞ்சரிக்கும் நாட்களைத் தவிர்க்கவும்.`,
  };

  return {
    d6d30,
    marakaBadhaka,
    ashtakavargaHealth,
    nakshatraRemedy,
    medicalMuhurtham,
  };
}
