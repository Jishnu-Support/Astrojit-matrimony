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
