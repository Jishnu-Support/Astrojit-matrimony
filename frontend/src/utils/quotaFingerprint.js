// Shared canonical fingerprint normalizer — mirrors backend/server.js byte-for-byte
// Prevents accidental double-counting when time/date/place formats differ (e.g. "09:30" vs "09:30:00" vs "9:30 AM").

export function normQuotaText(v) {
  return String(v || '').trim().toLowerCase().replace(/\s+/g, ' ');
}

export function canonicalizeQuotaDob(raw) {
  const s = String(raw || '').trim();
  if (!s) return '';
  const iso = s.match(/^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})/);
  if (iso) {
    return `${iso[1]}-${iso[2].padStart(2, '0')}-${iso[3].padStart(2, '0')}`;
  }
  const dmy = s.match(/^(\d{1,2})[-/.](\d{1,2})[-/.](\d{4})$/);
  if (dmy) {
    return `${dmy[3]}-${dmy[2].padStart(2, '0')}-${dmy[1].padStart(2, '0')}`;
  }
  return normQuotaText(s);
}

export function canonicalizeQuotaTime24(raw) {
  const s = String(raw || '').trim().toUpperCase();
  if (!s) return '';
  const m = s.match(/^(\d{1,2}):(\d{2})(?::\d{2})?\s*(AM|PM)?$/i);
  if (!m) return normQuotaText(s);
  let hh = parseInt(m[1], 10);
  const mm = m[2];
  const mer = (m[3] || '').toUpperCase();
  if (mer === 'AM') {
    if (hh === 12) hh = 0;
  } else if (mer === 'PM') {
    if (hh < 12) hh += 12;
  }
  if (!Number.isFinite(hh) || hh < 0 || hh > 23) return normQuotaText(s);
  return `${String(hh).padStart(2, '0')}:${mm}`;
}

export function canonicalizeQuotaPlace(raw) {
  const s = String(raw || '').trim();
  if (!s) return '';
  const primaryCity = s.split(',')[0] || s;
  return normQuotaText(primaryCity);
}

export function buildCanonicalPersonFingerprint({ name = '', dob = '', dobTime = '', dobPlace = '' } = {}) {
  return [
    normQuotaText(name),
    canonicalizeQuotaDob(dob),
    canonicalizeQuotaTime24(dobTime),
    canonicalizeQuotaPlace(dobPlace),
  ].join('|');
}
