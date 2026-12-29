/**
 * Detects mobile / iOS Safari browsers where WebKit enforces strict per-tab
 * RAM & GPU backing-store limits (Jetsam). Used to replace heavy 60fps Retina
 * canvases, full-viewport masked/blended GPU layers, stacked backdrop-filters,
 * and scroll-hijacking libraries with lightweight, native, crash-free equivalents.
 */
let cachedMobileFlag = null;

export function isConstrainedMobileBrowser() {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') return false;
  if (cachedMobileFlag !== null) return cachedMobileFlag;

  const ua = navigator.userAgent || '';
  const plat = navigator.platform || '';
  const touchPoints = Number(navigator.maxTouchPoints || 0);

  // Catch iPhone / iPad / iPod even when Safari "Request Desktop Website" spoofs UA to Macintosh
  const isIOS =
    /iPad|iPhone|iPod/i.test(ua) ||
    /iPad|iPhone|iPod/i.test(plat) ||
    (touchPoints > 1 && /Macintosh|MacIntel/i.test(`${ua} ${plat}`));

  // Catch Android & iOS third-party browsers (Chrome/Firefox/Edge on iOS use WebKit under the hood)
  const isMobileUA =
    /Android|webOS|BlackBerry|IEMobile|Opera Mini|Mobile|CriOS|FxiOS|EdgiOS|OPiOS/i.test(ua);

  // Catch all touch-primary phones & tablets regardless of viewport width (landscape / desktop-mode 980px)
  const isTouchPrimary = Boolean(
    window.matchMedia?.('(hover: none) and (pointer: coarse)').matches
  );
  const isCoarseSmall =
    window.innerWidth <= 1024 &&
    Boolean(window.matchMedia?.('(pointer: coarse)').matches);

  cachedMobileFlag = Boolean(isIOS || isMobileUA || isTouchPrimary || isCoarseSmall);
  return cachedMobileFlag;
}

/**
 * Stamps `astrojit-mobile-lite` onto <html> synchronously before first paint so
 * CSS immediately disables heavy GPU backdrop-filter / blur layers on iOS/mobile
 * even when "Request Desktop Website" is active.
 */
export function applyMobileLiteRootClass() {
  if (typeof document === 'undefined') return false;
  const mobile = isConstrainedMobileBrowser();
  if (mobile) {
    document.documentElement.classList.add('astrojit-mobile-lite');
  }
  return mobile;
}

// Run eagerly on module load so <html> is tagged before React mounts Light/Dark views
applyMobileLiteRootClass();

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
