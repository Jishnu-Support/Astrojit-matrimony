import { calculateThirukanithaHoroscope, RASHIS, NAKSHATRAS } from './thirukanithaEngine';
import { lookupCoordinates } from '../data/geoCoordinates';

const OPEN_PREF_RE = /^(any|open|doesn'?t\s*matter|does\s*not\s*matter|no\s*bar|flexible|all|not\s*applicable|none|-|—)$/i;

function isOpenPref(val) {
  const s = String(val ?? '').trim();
  if (!s) return true;
  return OPEN_PREF_RE.test(s) || /doesn'?t matter|any \/ open|caste no bar|any location|any sub-caste/i.test(s);
}

export function computeProfileAge(profile) {
  if (!profile) return null;
  if (Number.isFinite(Number(profile.age)) && Number(profile.age) >= 18 && Number(profile.age) <= 90) {
    return Number(profile.age);
  }
  const raw = String(profile.dob || '').trim();
  if (!raw) return null;
  let y, m, d;
  const iso = raw.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
  const dmy = raw.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{4})/);
  if (iso) {
    y = +iso[1]; m = +iso[2]; d = +iso[3];
  } else if (dmy) {
    d = +dmy[1]; m = +dmy[2]; y = +dmy[3];
  } else {
    return null;
  }
  const now = new Date();
  let age = now.getFullYear() - y;
  if (now.getMonth() + 1 < m || (now.getMonth() + 1 === m && now.getDate() < d)) age -= 1;
  return age >= 15 && age <= 100 ? age : null;
}

export function parseHeightToInches(heightStr) {
  const s = String(heightStr || '').trim();
  if (!s) return null;
  const ftIn = s.match(/(\d)\s*['’ft]+\s*(\d{1,2})?/i);
  if (ftIn) {
    const ft = parseInt(ftIn[1], 10);
    const inc = parseInt(ftIn[2] || '0', 10);
    if (ft >= 3 && ft <= 8) return ft * 12 + inc;
  }
  const cm = s.match(/(\d{3})\s*cm/i);
  if (cm) return Math.round(parseInt(cm[1], 10) / 2.54);
  return null;
}

export function extractPartnerPrefs(profile = {}) {
  const p = profile || {};
  const np = p.partnerPreferences && typeof p.partnerPreferences === 'object' ? p.partnerPreferences : {};
  return {
    ageMin: np.ageMin ?? p.partnerAgeMin ?? '',
    ageMax: np.ageMax ?? p.partnerAgeMax ?? '',
    heightMin: np.heightMin ?? p.partnerHeightMin ?? '',
    heightMax: np.heightMax ?? p.partnerHeightMax ?? '',
    maritalStatus: np.maritalStatus ?? p.partnerMaritalStatus ?? '',
    religion: np.religion ?? p.partnerReligion ?? '',
    caste: np.caste ?? p.partnerCaste ?? '',
    subCaste: np.subCaste ?? p.partnerSubCaste ?? '',
    gothramPreference: np.gothramPreference ?? p.partnerGothramPreference ?? '',
    motherTongue: np.motherTongue ?? p.partnerMotherTongue ?? '',
    education: np.education ?? p.partnerEducation ?? '',
    occupation: np.occupation ?? p.partnerOccupation ?? '',
    income: np.income ?? p.partnerIncome ?? '',
    country: np.country ?? p.partnerLocationCountry ?? '',
    stateCity: np.stateCity ?? np.location ?? p.partnerLocationStateCity ?? '',
    diet: np.diet ?? p.partnerDiet ?? '',
    smoking: np.smoking ?? p.partnerSmoking ?? '',
    drinking: np.drinking ?? p.partnerDrinking ?? '',
    horoscopeMatch: np.horoscopeMatch ?? p.partnerHoroscopeMatch ?? p.horoscopeMatchingPreference ?? '',
    minPorutham: np.minPorutham ?? p.partnerMinPorutham ?? '',
    doshaPreference: np.doshaPreference ?? p.partnerDoshaPreference ?? '',
    preferredStars: np.preferredStars ?? p.partnerPreferredStars ?? '',
    specialExpectations: np.specialExpectations ?? p.partnerExpectations ?? '',
  };
}

function normalizeToken(str) {
  return String(str || '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
}

function tokenOverlap(a, b) {
  const ta = normalizeToken(a).split(' ').filter((w) => w.length >= 3);
  const tb = normalizeToken(b).split(' ').filter((w) => w.length >= 3);
  if (!ta.length || !tb.length) return false;
  return ta.some((w) => tb.includes(w));
}

function normalizeStarName(s) {
  return String(s || '')
    .toLowerCase()
    .replace(/\(.*?\)/g, '')
    .replace(/pada\s*\d|p\d|பாதம்/gi, '')
    .replace(/[^a-z]/g, '')
    .trim();
}

/**
 * Evaluate how well `candidate` satisfies `seeker`'s partner expectations.
 * Returns individual criterion rows + matchedCount / totalEvaluated / percentage.
 */
export function evaluateDirectionExpectations(seeker = {}, candidate = {}, matchResult = null) {
  const prefs = extractPartnerPrefs(seeker);
  const items = [];

  const candAge = computeProfileAge(candidate);
  const candHeight = candidate.height || '';
  const candHeightIn = parseHeightToInches(candHeight);
  const candMarital = candidate.maritalStatus || 'Never Married';
  const candReligion = candidate.religion || '';
  const candCaste = candidate.caste || '';
  const candSubCaste = candidate.subCaste || '';
  const candGotra = candidate.gotra || candidate.gothram || '';
  const seekerGotra = seeker.gotra || seeker.gothram || '';
  const candTongue = candidate.motherTongue || '';
  const candEdu = [candidate.highestEducation, candidate.degree, candidate.specialization].filter(Boolean).join(' · ');
  const candOcc = [candidate.occupation, candidate.jobTitle, candidate.employmentStatus].filter(Boolean).join(' · ');
  const candDiet = candidate.eatingHabits || candidate.diet || '';
  const candSmoke = candidate.smokingHabits || 'No';
  const candDrink = candidate.drinkingHabits || 'No';
  const candLoc = [candidate.city, candidate.state, candidate.country, candidate.workLocationCity, candidate.workLocationCountry].filter(Boolean).join(', ');
  const candStar = candidate.starNakshatra || candidate.nakshatra || '';

  // 1. Age Preference
  const ageMinNum = Number(prefs.ageMin);
  const ageMaxNum = Number(prefs.ageMax);
  if (Number.isFinite(ageMinNum) && ageMinNum > 0 || Number.isFinite(ageMaxNum) && ageMaxNum > 0) {
    const minA = ageMinNum > 0 ? ageMinNum : 18;
    const maxA = ageMaxNum > 0 ? ageMaxNum : 70;
    const prefText = `${minA} – ${maxA} yrs`;
    let status = 'open';
    let noteEn = 'Age not available';
    let noteTa = 'வயது குறிப்பிடப்படவில்லை';
    if (candAge != null) {
      if (candAge >= minA && candAge <= maxA) {
        status = 'match';
        noteEn = `Within preferred range (${candAge} yrs)`;
        noteTa = `விருப்ப வயதிற்குள் உள்ளது (${candAge} வயது)`;
      } else if (Math.abs(candAge - minA) <= 2 || Math.abs(candAge - maxA) <= 2) {
        status = 'partial';
        noteEn = `Close to preferred range (${candAge} yrs)`;
        noteTa = `விருப்ப வரம்பிற்கு அருகில் (${candAge} வயது)`;
      } else {
        status = 'mismatch';
        noteEn = `Outside preferred range (${candAge} yrs)`;
        noteTa = `விருப்ப வயது வரம்பிற்கு வெளியே (${candAge} வயது)`;
      }
    }
    items.push({
      id: 'age',
      labelEn: 'Age Range',
      labelTa: 'வயது வரம்பு',
      expected: prefText,
      actual: candAge != null ? `${candAge} yrs` : '—',
      status,
      noteEn,
      noteTa,
    });
  }

  // 2. Height Preference
  const hMinIn = parseHeightToInches(prefs.heightMin);
  const hMaxIn = parseHeightToInches(prefs.heightMax);
  if (hMinIn || hMaxIn) {
    const prefText = [prefs.heightMin, prefs.heightMax].filter(Boolean).join(' – ');
    let status = 'open';
    let noteEn = 'Height not listed';
    let noteTa = 'உயரம் இல்லை';
    if (candHeightIn != null) {
      const okMin = !hMinIn || candHeightIn >= hMinIn;
      const okMax = !hMaxIn || candHeightIn <= hMaxIn;
      if (okMin && okMax) {
        status = 'match';
        noteEn = 'Matches preferred height';
        noteTa = 'உயர விருப்பத்திற்குப் பொருத்தம்';
      } else if ((!hMinIn || candHeightIn >= hMinIn - 2) && (!hMaxIn || candHeightIn <= hMaxIn + 2)) {
        status = 'partial';
        noteEn = 'Within ~2 inches of preference';
        noteTa = 'விருப்ப உயரத்திற்கு மிக அருகில்';
      } else {
        status = 'mismatch';
        noteEn = 'Outside preferred height range';
        noteTa = 'விருப்ப உயர வரம்பிற்கு வெளியே';
      }
    }
    items.push({
      id: 'height',
      labelEn: 'Height',
      labelTa: 'உயரம்',
      expected: prefText,
      actual: candHeight || '—',
      status,
      noteEn,
      noteTa,
    });
  }

  // 3. Marital Status
  if (prefs.maritalStatus && !isOpenPref(prefs.maritalStatus)) {
    const pLow = prefs.maritalStatus.toLowerCase();
    const cLow = candMarital.toLowerCase();
    const bothUnmarried = (pLow.includes('never') || pLow.includes('unmarried')) && (cLow.includes('never') || cLow.includes('unmarried'));
    const status = bothUnmarried || cLow === pLow || cLow.includes(pLow) ? 'match' : 'mismatch';
    items.push({
      id: 'marital',
      labelEn: 'Marital Status',
      labelTa: 'திருமண நிலை',
      expected: prefs.maritalStatus,
      actual: candMarital || '—',
      status,
      noteEn: status === 'match' ? 'Exact match' : 'Different marital status',
      noteTa: status === 'match' ? 'துல்லியப் பொருத்தம்' : 'திருமண நிலை வேறுபடுகிறது',
    });
  }

  // 4. Religion & Caste / Sub-Caste
  if (!isOpenPref(prefs.religion) || !isOpenPref(prefs.caste)) {
    const relPref = prefs.religion || seeker.religion || '';
    const castePref = prefs.caste || '';
    const relMatch = isOpenPref(relPref) || !candReligion || normalizeToken(relPref) === normalizeToken(candReligion);
    let casteMatch = true;
    let castePartial = false;

    if (!isOpenPref(castePref)) {
      const cpLow = castePref.toLowerCase();
      if (cpLow.includes('same caste')) {
        const sCaste = seeker.caste || '';
        casteMatch = !sCaste || !candCaste || normalizeToken(sCaste) === normalizeToken(candCaste) || tokenOverlap(sCaste, candCaste);
      } else {
        casteMatch = Boolean(candCaste) && (normalizeToken(castePref) === normalizeToken(candCaste) || tokenOverlap(castePref, candCaste));
      }
    }
    if (casteMatch && !isOpenPref(prefs.subCaste) && prefs.subCaste.toLowerCase().includes('strictly')) {
      const sSub = seeker.subCaste || '';
      if (sSub && candSubCaste && normalizeToken(sSub) !== normalizeToken(candSubCaste)) {
        castePartial = true;
      }
    }

    const status = !relMatch || !casteMatch ? 'mismatch' : castePartial ? 'partial' : 'match';
    items.push({
      id: 'community',
      labelEn: 'Religion & Caste',
      labelTa: 'மதம் & சமூகம்',
      expected: [relPref, castePref, !isOpenPref(prefs.subCaste) ? prefs.subCaste : ''].filter(Boolean).join(' • ') || 'Open',
      actual: [candReligion, candCaste, candSubCaste].filter(Boolean).join(' • ') || '—',
      status,
      noteEn: status === 'match' ? 'Community & caste aligned' : status === 'partial' ? 'Same caste; different sub-caste' : 'Community / caste differs',
      noteTa: status === 'match' ? 'மதம் & சமூகம் பொருந்துகிறது' : status === 'partial' ? 'அதே சாதி; உட்பிரிவு வேறு' : 'சமூகம் வேறுபடுகிறது',
    });
  }

  // 5. Gothram Exclusion Check (Classical Hindu Alliance Rule)
  if (seekerGotra && candGotra && !isOpenPref(seekerGotra) && !isOpenPref(candGotra)) {
    const sameGotra = normalizeToken(seekerGotra) === normalizeToken(candGotra);
    const excludeSame = !prefs.gothramPreference || /exclude|different/i.test(prefs.gothramPreference);
    const status = sameGotra && excludeSame ? 'mismatch' : 'match';
    items.push({
      id: 'gotra',
      labelEn: 'Gothram Compatibility',
      labelTa: 'கோத்திரம் பொருத்தம்',
      expected: prefs.gothramPreference || 'Different Gothram',
      actual: `${candGotra} (vs ${seekerGotra})`,
      status,
      noteEn: sameGotra ? 'Caution: Same Gothram detected' : 'Different Gothram (Auspicious)',
      noteTa: sameGotra ? 'கவனம்: ஒரே கோத்திரம்' : 'வேறு கோத்திரம் (சுபம்)',
    });
  }

  // 6. Mother Tongue
  if (prefs.motherTongue && !isOpenPref(prefs.motherTongue)) {
    const status = !candTongue
      ? 'open'
      : normalizeToken(prefs.motherTongue) === normalizeToken(candTongue) || tokenOverlap(prefs.motherTongue, candTongue)
      ? 'match'
      : 'mismatch';
    items.push({
      id: 'tongue',
      labelEn: 'Mother Tongue',
      labelTa: 'தாய்மொழி',
      expected: prefs.motherTongue,
      actual: candTongue || '—',
      status,
      noteEn: status === 'match' ? 'Same mother tongue' : status === 'open' ? 'Not specified' : 'Different mother tongue',
      noteTa: status === 'match' ? 'அதே தாய்மொழி' : status === 'open' ? 'குறிப்பிடப்படவில்லை' : 'தாய்மொழி வேறு',
    });
  }

  // 7. Education Preference
  if (prefs.education && !isOpenPref(prefs.education)) {
    const pe = prefs.education.toLowerCase();
    const ce = candEdu.toLowerCase();
    let status = 'open';
    if (ce) {
      if (pe.includes('any graduate') || pe.includes('diploma')) {
        status = 'match';
      } else if (pe.includes('post-graduate') || pe.includes('master')) {
        status = /\bm\.|mba|mca|md|ms\b|phd|post|ca\b|llm/i.test(ce) ? 'match' : 'partial';
      } else if (pe.includes('engineering') || pe.includes('it')) {
        status = /b\.?e|b\.?tech|m\.?e|m\.?tech|mca|bca|cs|it|software|computer/i.test(ce) ? 'match' : 'partial';
      } else if (pe.includes('medical') || pe.includes('mbbs')) {
        status = /mbbs|md|ms|bds|mds|pharm|bams|bhms|bsms|nursing|medical/i.test(ce) ? 'match' : 'mismatch';
      } else if (tokenOverlap(pe, ce)) {
        status = 'match';
      } else {
        status = 'partial';
      }
    }
    items.push({
      id: 'education',
      labelEn: 'Education',
      labelTa: 'கல்வித் தகுதி',
      expected: prefs.education,
      actual: candEdu || '—',
      status,
      noteEn: status === 'match' ? 'Meets education expectation' : status === 'partial' ? 'Related / review degree' : status === 'open' ? 'Not listed' : 'Different education stream',
      noteTa: status === 'match' ? 'கல்வித் தகுதி பொருந்துகிறது' : status === 'partial' ? 'தொடர்புடைய கல்வி' : status === 'open' ? 'குறிப்பிடப்படவில்லை' : 'கல்வித் துறை வேறு',
    });
  }

  // 8. Occupation Preference
  if (prefs.occupation && !isOpenPref(prefs.occupation)) {
    const po = prefs.occupation.toLowerCase();
    const co = candOcc.toLowerCase();
    let status = 'open';
    if (co) {
      if (po.includes('any field') || po.includes('both ok')) status = 'match';
      else if (tokenOverlap(po, co)) status = 'match';
      else status = 'partial';
    }
    items.push({
      id: 'occupation',
      labelEn: 'Profession / Occupation',
      labelTa: 'பணி / தொழில்',
      expected: prefs.occupation,
      actual: candOcc || '—',
      status,
      noteEn: status === 'match' ? 'Matches preferred profession' : status === 'partial' ? 'Different domain (review)' : 'Not specified',
      noteTa: status === 'match' ? 'தொழில் விருப்பம் பொருந்துகிறது' : status === 'partial' ? 'வேறு துறை' : 'குறிப்பிடப்படவில்லை',
    });
  }

  // 9. Diet & Lifestyle Habits
  const hasDietPref = prefs.diet && !isOpenPref(prefs.diet);
  const hasHabitPref = (prefs.smoking && /strict|non/i.test(prefs.smoking)) || (prefs.drinking && /strict|non/i.test(prefs.drinking));
  if (hasDietPref || hasHabitPref) {
    let ok = true;
    let partial = false;
    if (hasDietPref && candDiet) {
      const pd = prefs.diet.toLowerCase();
      const cd = candDiet.toLowerCase();
      if (pd.includes('veg') && !pd.includes('non') && cd.includes('non-veg')) ok = false;
      else if (pd.includes('veg') && !pd.includes('non') && cd.includes('egg')) partial = true;
    }
    if (prefs.smoking && /strict|non/i.test(prefs.smoking) && /yes|regular/i.test(candSmoke)) ok = false;
    if (prefs.drinking && /strict|non/i.test(prefs.drinking) && /yes|regular/i.test(candDrink)) ok = false;

    const status = !ok ? 'mismatch' : partial ? 'partial' : 'match';
    items.push({
      id: 'lifestyle',
      labelEn: 'Diet & Habits',
      labelTa: 'உணவு & பழக்கவழக்கம்',
      expected: [hasDietPref ? prefs.diet : '', prefs.smoking, prefs.drinking].filter(Boolean).join(' • '),
      actual: [candDiet || '—', `Smoke: ${candSmoke}`, `Drink: ${candDrink}`].join(' • '),
      status,
      noteEn: status === 'match' ? 'Lifestyle & habits aligned' : status === 'partial' ? 'Minor diet variation' : 'Diet / habit mismatch',
      noteTa: status === 'match' ? 'உணவு & பழக்கம் பொருந்துகிறது' : status === 'partial' ? 'சிறிய உணவு வேறுபாடு' : 'உணவு / பழக்கம் வேறுபடுகிறது',
    });
  }

  // 10. Location / Country Preference
  if (!isOpenPref(prefs.stateCity) || !isOpenPref(prefs.country)) {
    const locPref = [prefs.stateCity, prefs.country].filter((x) => !isOpenPref(x)).join(', ');
    if (locPref) {
      const status = !candLoc
        ? 'open'
        : tokenOverlap(locPref, candLoc)
        ? 'match'
        : candidate.willingToRelocate && /yes|open/i.test(candidate.willingToRelocate)
        ? 'partial'
        : 'mismatch';
      items.push({
        id: 'location',
        labelEn: 'Preferred Location',
        labelTa: 'விருப்ப இடம்',
        expected: locPref,
        actual: [candidate.city, candidate.state, candidate.country].filter(Boolean).join(', ') || '—',
        status,
        noteEn: status === 'match' ? 'Location matches preference' : status === 'partial' ? 'Different city, open to relocate' : status === 'open' ? 'Location not listed' : 'Different location',
        noteTa: status === 'match' ? 'இடம் பொருந்துகிறது' : status === 'partial' ? 'இடமாற்றத்திற்கு சம்மதம்' : status === 'open' ? 'குறிப்பிடப்படவில்லை' : 'இடம் வேறு',
      });
    }
  }

  // 11. Horoscope Porutham & Dosha Expectation
  const poruthamPts = matchResult?.tamilPoruthams?.totalPoints;
  const chevvaiOk = matchResult?.chevvaiDoshaMatch?.isCompatible !== false;
  if (prefs.minPorutham || prefs.doshaPreference || poruthamPts != null) {
    const minMatch = String(prefs.minPorutham || '').match(/(\d+)/);
    const minReq = minMatch ? parseInt(minMatch[1], 10) : 6;
    let status = 'match';
    if (poruthamPts != null && poruthamPts < minReq) status = 'mismatch';
    else if (!chevvaiOk && /no dosha|matching dosha|strict/i.test(prefs.doshaPreference || '')) status = 'mismatch';
    else if (!chevvaiOk) status = 'partial';

    items.push({
      id: 'horoscope_pref',
      labelEn: 'Porutham & Dosha Rule',
      labelTa: 'பொருத்தம் & தோஷ எதிர்பார்ப்பு',
      expected: [prefs.minPorutham || `Min ${minReq}/10 Poruthams`, prefs.doshaPreference || 'Dosha Compatible'].filter(Boolean).join(' • '),
      actual: `${poruthamPts ?? '—'}/10 Poruthams • ${chevvaiOk ? 'Dosha Compatible' : 'Chevvai Caution'}`,
      status,
      noteEn: status === 'match' ? 'Satisfies astrological criteria' : status === 'partial' ? 'Review Chevvai / Dosha with astrologer' : 'Below minimum Porutham or Dosha preference',
      noteTa: status === 'match' ? 'ஜாதக எதிர்பார்ப்பு பூர்த்தி' : status === 'partial' ? 'ஜோதிடர் ஆலோசனை பரிந்துரை' : 'பொருத்தம் / தோஷம் குறைவு',
    });
  }

  // 12. Preferred Birth Stars (Nakshatra)
  if (prefs.preferredStars && !isOpenPref(prefs.preferredStars)) {
    const prefStarTokens = String(prefs.preferredStars).split(',').map(normalizeStarName).filter(Boolean);
    const candStarNorm = normalizeStarName(candStar);
    const hit = Boolean(candStarNorm) && prefStarTokens.some((ps) => ps === candStarNorm || ps.includes(candStarNorm) || candStarNorm.includes(ps));
    items.push({
      id: 'stars',
      labelEn: 'Preferred Birth Stars',
      labelTa: 'விருப்ப நட்சத்திரங்கள்',
      expected: prefs.preferredStars,
      actual: candStar || '—',
      status: !candStarNorm ? 'open' : hit ? 'match' : 'mismatch',
      noteEn: hit ? 'Star is in preferred list!' : candStarNorm ? 'Not in saved preferred stars' : 'Birth star not listed',
      noteTa: hit ? 'விருப்ப நட்சத்திரப் பட்டியலில் உள்ளது!' : candStarNorm ? 'விருப்ப நட்சத்திரத்தில் இல்லை' : 'நட்சத்திரம் இல்லை',
    });
  }

  const evaluated = items.filter((it) => it.status !== 'open');
  const scoreSum = evaluated.reduce((acc, it) => acc + (it.status === 'match' ? 1 : it.status === 'partial' ? 0.5 : 0), 0);
  const matchedCount = evaluated.filter((it) => it.status === 'match').length;
  const percentage = evaluated.length > 0 ? Math.round((scoreSum / evaluated.length) * 100) : 100;

  return {
    items,
    matchedCount,
    totalEvaluated: evaluated.length,
    percentage,
    specialNotes: prefs.specialExpectations || '',
  };
}

/**
 * Side-by-Side Profile & Lifestyle Comparison Matrix
 */
export function buildProfileComparisonSections(boy = {}, girl = {}, lang = 'en') {
  const isTa = lang === 'ta';
  const boyAge = computeProfileAge(boy);
  const girlAge = computeProfileAge(girl);
  const ageDiff = boyAge != null && girlAge != null ? Math.abs(boyAge - girlAge) : null;
  const boyGotra = boy.gotra || boy.gothram || '';
  const girlGotra = girl.gotra || girl.gothram || '';
  const sameGotra = Boolean(boyGotra && girlGotra && !isOpenPref(boyGotra) && !isOpenPref(girlGotra) && normalizeToken(boyGotra) === normalizeToken(girlGotra));

  const formatSiblings = (p) => {
    const b = Number(p.brothersCount || 0);
    const s = Number(p.sistersCount || 0);
    if (!b && !s && !p.siblings) return '—';
    if (p.siblings && !b && !s) return p.siblings;
    const parts = [];
    if (b) parts.push(`${b} ${isTa ? 'சகோதரர்' : b > 1 ? 'Brothers' : 'Brother'}${p.brothersMarried ? ` (${p.brothersMarried} ${isTa ? 'திருமணமானவர்' : 'married'})` : ''}`);
    if (s) parts.push(`${s} ${isTa ? 'சகோதரி' : s > 1 ? 'Sisters' : 'Sister'}${p.sistersMarried ? ` (${p.sistersMarried} ${isTa ? 'திருமணமானவர்' : 'married'})` : ''}`);
    return parts.join(', ') || 'Only Child';
  };

  return [
    {
      titleEn: 'Basic & Physical Profile',
      titleTa: 'அடிப்படை & தோற்ற விவரம்',
      rows: [
        {
          labelEn: 'Age',
          labelTa: 'வயது',
          boy: boyAge != null ? `${boyAge} ${isTa ? 'வயது' : 'yrs'}` : '—',
          girl: girlAge != null ? `${girlAge} ${isTa ? 'வயது' : 'yrs'}` : '—',
          badge: ageDiff != null ? `${ageDiff} ${isTa ? 'வருட இடைவெளி' : 'yr gap'}` : null,
          badgeTone: ageDiff != null && ageDiff <= 7 ? 'emerald' : 'amber',
        },
        {
          labelEn: 'Height / Weight',
          labelTa: 'உயரம் / எடை',
          boy: [boy.height, boy.weight].filter(Boolean).join(' • ') || '—',
          girl: [girl.height, girl.weight].filter(Boolean).join(' • ') || '—',
        },
        {
          labelEn: 'Complexion / Blood Group',
          labelTa: 'நிறம் / இரத்த வகை',
          boy: [boy.complexion, boy.bloodGroup].filter(Boolean).join(' • ') || '—',
          girl: [girl.complexion, girl.bloodGroup].filter(Boolean).join(' • ') || '—',
        },
        {
          labelEn: 'Marital Status',
          labelTa: 'திருமண நிலை',
          boy: boy.maritalStatus || 'Never Married',
          girl: girl.maritalStatus || 'Never Married',
        },
        {
          labelEn: 'Mother Tongue',
          labelTa: 'தாய்மொழி',
          boy: boy.motherTongue || '—',
          girl: girl.motherTongue || '—',
          badge: boy.motherTongue && girl.motherTongue && normalizeToken(boy.motherTongue) === normalizeToken(girl.motherTongue)
            ? (isTa ? 'ஒரே மொழி' : 'Same Tongue')
            : null,
          badgeTone: 'emerald',
        },
      ],
    },
    {
      titleEn: 'Community, Gothram & Lineage',
      titleTa: 'சமூகம், கோத்திரம் & குலதெய்வம்',
      rows: [
        {
          labelEn: 'Religion & Caste',
          labelTa: 'மதம் & சாதி',
          boy: [boy.religion, boy.caste].filter(Boolean).join(' • ') || '—',
          girl: [girl.religion, girl.caste].filter(Boolean).join(' • ') || '—',
          badge: boy.caste && girl.caste && normalizeToken(boy.caste) === normalizeToken(girl.caste)
            ? (isTa ? 'ஒரே சமூகம்' : 'Same Caste')
            : null,
          badgeTone: 'emerald',
        },
        {
          labelEn: 'Sub-Caste / Sect',
          labelTa: 'உட்பிரிவு',
          boy: boy.subCaste || boy.sect || '—',
          girl: girl.subCaste || girl.sect || '—',
        },
        {
          labelEn: 'Gothram / Kulam',
          labelTa: 'கோத்திரம் / குலம்',
          boy: [boyGotra, boy.kulam].filter(Boolean).join(' • ') || '—',
          girl: [girlGotra, girl.kulam].filter(Boolean).join(' • ') || '—',
          badge: sameGotra
            ? (isTa ? 'கவனம்: ஒரே கோத்திரம்' : 'Same Gothram!')
            : (boyGotra && girlGotra ? (isTa ? 'வேறு கோத்திரம் ✓' : 'Different ✓') : null),
          badgeTone: sameGotra ? 'rose' : 'emerald',
        },
        {
          labelEn: 'Kuladeivam',
          labelTa: 'குலதெய்வம்',
          boy: boy.kuladeivam || '—',
          girl: girl.kuladeivam || '—',
        },
      ],
    },
    {
      titleEn: 'Education & Career',
      titleTa: 'கல்வி & தொழில்',
      rows: [
        {
          labelEn: 'Qualification',
          labelTa: 'கல்வித் தகுதி',
          boy: [boy.highestEducation, boy.degree, boy.specialization].filter(Boolean).join(' · ') || '—',
          girl: [girl.highestEducation, girl.degree, girl.specialization].filter(Boolean).join(' · ') || '—',
        },
        {
          labelEn: 'Occupation & Organization',
          labelTa: 'பணி & நிறுவனம்',
          boy: [boy.occupation || boy.jobTitle, boy.companyName].filter(Boolean).join(' @ ') || '—',
          girl: [girl.occupation || girl.jobTitle, girl.companyName].filter(Boolean).join(' @ ') || '—',
        },
        {
          labelEn: 'Annual Income',
          labelTa: 'ஆண்டு வருமானம்',
          boy: boy.annualIncome || '—',
          girl: girl.annualIncome || '—',
        },
        {
          labelEn: 'Work Location',
          labelTa: 'பணி இடம்',
          boy: [boy.workLocationCity || boy.city, boy.workLocationCountry || boy.country].filter(Boolean).join(', ') || '—',
          girl: [girl.workLocationCity || girl.city, girl.workLocationCountry || girl.country].filter(Boolean).join(', ') || '—',
        },
      ],
    },
    {
      titleEn: 'Lifestyle, Habits & Residence',
      titleTa: 'வாழ்க்கை முறை & வசிப்பிடம்',
      rows: [
        {
          labelEn: 'Diet',
          labelTa: 'உணவு பழக்கம்',
          boy: boy.eatingHabits || boy.diet || '—',
          girl: girl.eatingHabits || girl.diet || '—',
          badge: boy.eatingHabits && girl.eatingHabits && normalizeToken(boy.eatingHabits) === normalizeToken(girl.eatingHabits)
            ? (isTa ? 'ஒரே உணவு முறை' : 'Aligned')
            : null,
          badgeTone: 'emerald',
        },
        {
          labelEn: 'Smoking / Drinking',
          labelTa: 'புகை / மது பழக்கம்',
          boy: `${boy.smokingHabits || 'No'} / ${boy.drinkingHabits || 'No'}`,
          girl: `${girl.smokingHabits || 'No'} / ${girl.drinkingHabits || 'No'}`,
        },
        {
          labelEn: 'Current City & Citizenship',
          labelTa: 'தற்போதைய ஊர் & குடியுரிமை',
          boy: [boy.city, boy.state, boy.citizenship].filter(Boolean).join(', ') || '—',
          girl: [girl.city, girl.state, girl.citizenship].filter(Boolean).join(', ') || '—',
        },
        {
          labelEn: 'Languages & Hobbies',
          labelTa: 'மொழிகள் & பொழுதுபோக்கு',
          boy: [boy.languagesKnown, boy.hobbies].filter(Boolean).join(' • ') || '—',
          girl: [girl.languagesKnown, girl.hobbies].filter(Boolean).join(' • ') || '—',
        },
      ],
    },
    {
      titleEn: 'Family Background',
      titleTa: 'குடும்ப விவரம்',
      rows: [
        {
          labelEn: 'Father / Occupation',
          labelTa: 'தந்தை / தொழில்',
          boy: [boy.fatherName, boy.fatherOccupation].filter(Boolean).join(' — ') || '—',
          girl: [girl.fatherName, girl.fatherOccupation].filter(Boolean).join(' — ') || '—',
        },
        {
          labelEn: 'Mother / Occupation',
          labelTa: 'தாய் / தொழில்',
          boy: [boy.motherName, boy.motherOccupation].filter(Boolean).join(' — ') || '—',
          girl: [girl.motherName, girl.motherOccupation].filter(Boolean).join(' — ') || '—',
        },
        {
          labelEn: 'Siblings',
          labelTa: 'சகோதர/சகோதரிகள்',
          boy: formatSiblings(boy),
          girl: formatSiblings(girl),
        },
        {
          labelEn: 'Family Type & Values',
          labelTa: 'குடும்ப அமைப்பு & மதிப்பு',
          boy: [boy.familyType, boy.familyStatus, boy.familyValues].filter(Boolean).join(' • ') || '—',
          girl: [girl.familyType, girl.familyStatus, girl.familyValues].filter(Boolean).join(' • ') || '—',
        },
        {
          labelEn: 'Native Place & Assets',
          labelTa: 'பூர்வீகம் & சொத்து',
          boy: [boy.nativePlace || boy.familyOrigin, boy.familyAssets].filter(Boolean).join(' • ') || '—',
          girl: [girl.nativePlace || girl.familyOrigin, girl.familyAssets].filter(Boolean).join(' • ') || '—',
        },
      ],
    },
  ];
}

function normalizeIsoDate(raw) {
  const s = String(raw || '').trim();
  if (/^\d{4}-\d{2}-\d{2}/.test(s)) return s.slice(0, 10);
  const dmy = s.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/);
  if (dmy) return `${dmy[3]}-${dmy[2].padStart(2, '0')}-${dmy[1].padStart(2, '0')}`;
  return null;
}

function normalizeTime24(raw) {
  const s = String(raw || '').trim();
  if (!s) return '06:30';
  const ampm = s.match(/^(\d{1,2}):(\d{2})(?::(\d{2}))?\s*(AM|PM)$/i);
  if (ampm) {
    let h = parseInt(ampm[1], 10);
    const m = ampm[2];
    const ap = ampm[4].toUpperCase();
    if (ap === 'PM' && h < 12) h += 12;
    if (ap === 'AM' && h === 12) h = 0;
    return `${String(h).padStart(2, '0')}:${m}`;
  }
  if (/^\d{1,2}:\d{2}/.test(s)) return s.slice(0, 5);
  return '06:30';
}

/**
 * Compute full Thirukanitha D1 & D9 charts + current Dasha for a Matrimony profile.
 */
export function computeHoroscopeForProfile(profile = {}) {
  const dobIso = normalizeIsoDate(profile.dob);
  if (!dobIso) return null;
  const time24 = normalizeTime24(profile.birthTime || profile.dobTime || profile.tob || profile.time);
  const place = profile.birthPlace || profile.dobPlace || profile.pob || profile.city || 'Chennai';
  let lat = Number(profile.lat);
  let lon = Number(profile.lon);
  let tz = Number(profile.utcOffset);
  if (!Number.isFinite(lat) || !Number.isFinite(lon)) {
    const geo = lookupCoordinates(place) || lookupCoordinates(profile.city) || { lat: 13.0827, lon: 80.2707, tz: 5.5 };
    lat = geo.lat;
    lon = geo.lon;
    if (!Number.isFinite(tz)) tz = geo.tz ?? 5.5;
  }
  if (!Number.isFinite(tz)) tz = 5.5;

  try {
    const horo = calculateThirukanithaHoroscope({
      name: profile.name || 'Member',
      dob: dobIso,
      dobTime: time24,
      lat,
      lon,
      utcOffset: tz,
      placeName: place,
      city: place,
    });
    if (!horo) return null;

    const planets = horo.planets || [];
    const activeMd = (horo.dashaTable || []).find((d) => d.isOngoingToday);
    const activeBh = activeMd?.bhuktis?.find((b) => b.isOngoingToday);
    const lagnaRasi = horo.summary?.lagnaRasi ?? horo.lagna?.rasi ?? 0;
    const moonPlanet = planets.find((p) => p.id === 'moon');
    const moonRasi = horo.summary?.moonRasi ?? moonPlanet?.rasi ?? 0;
    const moonNakIdx = horo.summary?.moonNak ?? moonPlanet?.nakshatra ?? 0;
    const moonPada = horo.summary?.moonPada ?? moonPlanet?.pada ?? 1;

    // 7th House Rasi & Occupants (Kalathra Sthana)
    const seventhRasi = (lagnaRasi + 6) % 12;
    const seventhOccupants = planets.filter((p) => p.id !== 'lagna' && p.id !== 'mandi' && p.rasi === seventhRasi);
    const venus = planets.find((p) => p.id === 'venus');
    const jupiter = planets.find((p) => p.id === 'jupiter');

    const mdNameEn = activeMd?.lord?.nameEn || activeMd?.lord?.en || activeMd?.mahadashaLord?.en || '';
    const mdNameTa = activeMd?.lord?.nameTa || activeMd?.lord?.ta || activeMd?.mahadashaLord?.ta || '';
    const bhNameEn = activeBh?.bhuktiLord?.nameEn || activeBh?.bhuktiLord?.en || '';
    const bhNameTa = activeBh?.bhuktiLord?.nameTa || activeBh?.bhuktiLord?.ta || '';

    return {
      horo,
      d1Boxes: horo.charts?.D1 || [],
      d9Boxes: horo.charts?.D9 || [],
      planets,
      lagnaRasi,
      lagnaEn: RASHIS[lagnaRasi]?.en || '—',
      lagnaTa: RASHIS[lagnaRasi]?.ta || '—',
      moonRasi,
      moonRasiEn: RASHIS[moonRasi]?.en || '—',
      moonRasiTa: RASHIS[moonRasi]?.ta || '—',
      nakshatraEn: `${NAKSHATRAS[moonNakIdx]?.en || '—'} – Pada ${moonPada}`,
      nakshatraTa: `${NAKSHATRAS[moonNakIdx]?.ta || '—'} – ${moonPada}-ம் பாதம்`,
      dashaBalanceEn: horo.summary?.dashaBalance?.textEn || '—',
      dashaBalanceTa: horo.summary?.dashaBalance?.textTa || '—',
      currentDashaEn: mdNameEn
        ? `${mdNameEn} Dasha${bhNameEn ? ` / ${bhNameEn} Bhukti` : ''}`
        : '—',
      currentDashaTa: mdNameTa
        ? `${mdNameTa} தசை${bhNameTa ? ` / ${bhNameTa} புத்தி` : ''}`
        : '—',
      seventhRasiEn: RASHIS[seventhRasi]?.en || '—',
      seventhRasiTa: RASHIS[seventhRasi]?.ta || '—',
      seventhOccupantsEn: seventhOccupants.length ? seventhOccupants.map((p) => p.info?.en || p.nameEn || p.en || p.id).join(', ') : 'Empty (Unoccupied)',
      seventhOccupantsTa: seventhOccupants.length ? seventhOccupants.map((p) => p.info?.ta || p.nameTa || p.ta || p.id).join(', ') : 'கிரகமில்லை',
      venusEn: venus ? `${RASHIS[venus.rasi]?.en || ''} (H${((venus.rasi - lagnaRasi + 12) % 12) + 1})` : '—',
      venusTa: venus ? `${RASHIS[venus.rasi]?.ta || ''} (${((venus.rasi - lagnaRasi + 12) % 12) + 1}-ம் வீடு)` : '—',
      jupiterEn: jupiter ? `${RASHIS[jupiter.rasi]?.en || ''} (H${((jupiter.rasi - lagnaRasi + 12) % 12) + 1})` : '—',
      jupiterTa: jupiter ? `${RASHIS[jupiter.rasi]?.ta || ''} (${((jupiter.rasi - lagnaRasi + 12) % 12) + 1}-ம் வீடு)` : '—',
      tithiEn: horo.summary?.tithiNameEn || '—',
      tithiTa: horo.summary?.tithiNameTa || '—',
    };
  } catch {
    return null;
  }
}
