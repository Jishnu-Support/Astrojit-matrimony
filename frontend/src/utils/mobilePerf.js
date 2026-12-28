/**
 * Detects mobile / iOS Safari browsers where WebKit enforces strict per-tab
 * RAM & GPU backing-store limits (Jetsam). Used to replace heavy 60fps Retina
 * canvases, full-viewport masked/blended GPU layers, and scroll-hijacking
 * libraries with lightweight, native, crash-free equivalents on mobile.
 */
export function isConstrainedMobileBrowser() {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') return false;
  const ua = navigator.userAgent || '';
  const isIOS =
    /iPad|iPhone|iPod/.test(ua) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const isMobileUA = /Android|webOS|BlackBerry|IEMobile|Opera Mini|Mobile/i.test(ua);
  const isSmallTouch =
    window.innerWidth < 768 &&
    Boolean(window.matchMedia?.('(pointer: coarse)').matches);
  return isIOS || isMobileUA || isSmallTouch;
}

/**
 * Lightweight pure coordinate parser (no 9 MB geoData.json dependency).
 * Parses numeric values, decimal strings, or DMS strings (e.g. `12° 43' 30" N`).
 */
export function parseCoordinateToDec(coord, fallback = 0) {
  if (typeof coord === 'number') return Number.isNaN(coord) ? fallback : coord;
  if (!coord) return fallback;
  const str = String(coord).trim();
  const isLeadingNeg = str.startsWith('-');
  const dmsMatch = str.match(/[+-]?([0-9.]+)[°\s]+([0-9.]+)?['\s]*([0-9.]+)?["\s]*([NSEWnsew])?/);
  if (dmsMatch) {
    const deg = parseFloat(dmsMatch[1] || '0');
    const min = parseFloat(dmsMatch[2] || '0');
    const sec = parseFloat(dmsMatch[3] || '0');
    const dir = (dmsMatch[4] || '').toUpperCase();
    let dec = deg + min / 60 + sec / 3600;
    if (dir === 'S' || dir === 'W' || (!dir && isLeadingNeg)) dec = -dec;
    return Number.isNaN(dec) ? fallback : dec;
  }
  const num = parseFloat(str);
  return Number.isNaN(num) ? fallback : num;
}
