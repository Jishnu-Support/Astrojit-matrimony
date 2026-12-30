/**
 * Shared Age & Marital Status Eligibility Rules for Horoscope Intake & Matrimony Autofill
 *
 * Rules:
 *  - Female: ask Married / Unmarried ONLY when 18 <= age <= 60
 *  - Male:   ask Married / Unmarried ONLY when 21 <= age <= 60
 *  - Above 60 years of age for both genders: do NOT ask / not eligible
 *  - Matrimony autofill: strictly ONLY clients explicitly marked 'unmarried'
 *    AND within the eligible age window (Female 18–60, Male 21–60).
 */

function getTodayIstParts() {
  try {
    const now = new Date();
    const istMs = now.getTime() + 5.5 * 60 * 60 * 1000;
    const ist = new Date(istMs);
    return {
      y: ist.getUTCFullYear(),
      m: ist.getUTCMonth() + 1,
      d: ist.getUTCDate(),
    };
  } catch {
    const now = new Date();
    return { y: now.getFullYear(), m: now.getMonth() + 1, d: now.getDate() };
  }
}

export function calculateExactAge(dob) {
  if (!dob) return null;
  const raw = String(dob).trim();
  let y = 0;
  let m = 0;
  let d = 0;

  const iso = raw.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
  const dmy = raw.match(/^(\d{1,2})[-/](\d{1,2})[-/](\d{4})$/);
  if (iso) {
    y = parseInt(iso[1], 10);
    m = parseInt(iso[2], 10);
    d = parseInt(iso[3], 10);
  } else if (dmy) {
    d = parseInt(dmy[1], 10);
    m = parseInt(dmy[2], 10);
    y = parseInt(dmy[3], 10);
  } else {
    const parsed = new Date(raw);
    if (Number.isNaN(parsed.getTime())) return null;
    y = parsed.getFullYear();
    m = parsed.getMonth() + 1;
    d = parsed.getDate();
  }

  if (!y || !m || !d || m < 1 || m > 12 || d < 1 || d > 31) return null;

  const today = getTodayIstParts();
  let age = today.y - y;
  if (today.m < m || (today.m === m && today.d < d)) {
    age -= 1;
  }
  if (age < 0 || age > 130) return null;
  return age;
}

export function isFemaleGender(gender) {
  const g = String(gender || '').trim().toLowerCase();
  return g === 'female' || g === 'f' || g === 'bride' || g === 'woman' || g === 'girl';
}

export function normalizeMaritalStatus(raw) {
  const s = String(raw || '').trim().toLowerCase();
  if (!s) return '';
  if (s === 'unmarried' || s === 'never married' || s === 'single') return 'unmarried';
  if (s === 'married') return 'married';
  return '';
}

/**
 * True ONLY when Female (18 <= age <= 60) or Male (21 <= age <= 60).
 */
export function isMaritalStatusEligible(dob, gender = 'male') {
  const age = calculateExactAge(dob);
  if (age === null) return false;
  if (age > 60) return false;
  const minAge = isFemaleGender(gender) ? 18 : 21;
  return age >= minAge;
}

/**
 * True ONLY when the client is explicitly marked Unmarried AND satisfies age eligibility.
 */
export function isUnmarriedMatrimonyEligible(client) {
  if (!client) return false;
  const status = normalizeMaritalStatus(client.maritalStatus);
  if (status !== 'unmarried') return false;
  return isMaritalStatusEligible(client.dob, client.gender || client.profileType || 'male');
}
