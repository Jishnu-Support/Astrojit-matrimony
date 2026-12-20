/**
 * Formats any Date of Birth string (YYYY-MM-DD, DD-MM-YYYY, DD/MM/YYYY, ISO string)
 * into canonical DD-MM-YYYY display format.
 */
export function formatDobDDMMYYYY(rawDob, fallback = '—') {
  if (!rawDob) return fallback;
  const s = String(rawDob).trim();
  if (!s) return fallback;
  const datePart = s.includes('T') ? s.split('T')[0] : s;
  const parts = datePart.split(/[-/.]/);
  if (parts.length === 3) {
    if (parts[0].length === 4) {
      return `${parts[2].padStart(2, '0')}-${parts[1].padStart(2, '0')}-${parts[0]}`;
    }
    if (parts[2].length === 4) {
      return `${parts[0].padStart(2, '0')}-${parts[1].padStart(2, '0')}-${parts[2]}`;
    }
  }
  return s;
}

export function getTodayIsoLocal() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function isFutureDob(rawDob) {
  if (!rawDob) return false;
  const s = String(rawDob).trim();
  const datePart = s.includes('T') ? s.split('T')[0] : s;
  const parts = datePart.split(/[-/.]/);
  let iso = datePart;
  if (parts.length === 3 && parts[2].length === 4) {
    iso = `${parts[2]}-${parts[1].padStart(2, '0')}-${parts[0].padStart(2, '0')}`;
  }
  return /^\d{4}-\d{2}-\d{2}$/.test(iso) && iso > getTodayIsoLocal();
}

/**
 * Formats any 24-hour (HH:MM or HH:MM:SS) or 12-hour time string into clean 12-hour AM/PM display format.
 * Preserves seconds if present (e.g. "13:00:00" -> "01:00:00 PM", "00:57:00" -> "12:57:00 AM", "22:29" -> "10:29 PM").
 */
export function formatTime12Hour(rawTime, fallback = '—') {
  if (!rawTime) return fallback;
  const s = String(rawTime).trim();
  if (!s) return fallback;

  // Already has AM/PM
  const ampmMatch = s.match(/^(\d{1,2}):(\d{2})(?::(\d{2}))?\s*(AM|PM)$/i);
  if (ampmMatch) {
    const h = Number(ampmMatch[1]);
    const m = ampmMatch[2];
    const sec = ampmMatch[3];
    const period = ampmMatch[4].toUpperCase();
    const hh = String(h === 0 ? 12 : h > 12 ? h % 12 : h).padStart(2, '0');
    return sec !== undefined ? `${hh}:${m}:${sec} ${period}` : `${hh}:${m} ${period}`;
  }

  // 24-hour HH:MM or HH:MM:SS
  const m24 = s.match(/^(\d{1,2}):(\d{2})(?::(\d{2}))?$/);
  if (m24) {
    const h24 = Number(m24[1]);
    const min = m24[2];
    const sec = m24[3];
    if (Number.isNaN(h24) || h24 < 0 || h24 > 23) return s;
    const period = h24 >= 12 ? 'PM' : 'AM';
    const h12 = h24 % 12 || 12;
    const hh = String(h12).padStart(2, '0');
    return sec !== undefined ? `${hh}:${min}:${sec} ${period}` : `${hh}:${min} ${period}`;
  }

  return s;
}
