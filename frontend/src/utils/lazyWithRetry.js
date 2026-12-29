import { lazy } from 'react';

const RELOAD_STATE_KEY = 'astrojit_chunk_reload_state';
const RELOAD_WINDOW_MS = 60000; // 60s window
const MAX_AUTO_RELOADS_PER_WINDOW = 2;
let reloadInProgress = false;

export const CURRENT_BUILD_ID =
  typeof __APP_BUILD_ID__ !== 'undefined' ? String(__APP_BUILD_ID__) : 'dev';

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

export function isChunkLoadError(err) {
  if (!err) return false;
  const name = String(err?.name || '').toLowerCase();
  const msg = String(err?.message || err || '').toLowerCase();
  return (
    name === 'chunkloaderror' ||
    msg.includes('failed to fetch dynamically imported module') ||
    msg.includes('error loading dynamically imported module') ||
    msg.includes('importing a module script failed') ||
    msg.includes('failed to load module script') ||
    msg.includes('unable to preload css') ||
    msg.includes('loading chunk') ||
    msg.includes('loading css chunk') ||
    msg.includes('chunkloaderror') ||
    msg.includes("reading 'default'") ||
    msg.includes('stale module bundle') ||
    msg.includes('module load timed out') ||
    // iOS Safari / WebKit often reports missing dynamic ESM chunks as "Load failed"
    (name === 'typeerror' && (msg === 'load failed' || msg === 'failed to fetch'))
  );
}

/**
 * Clears browser Cache Storage & requests a Service Worker update with a hard upper timeout
 * so a stalled PWA Service Worker can NEVER block navigation or freeze Suspense loaders.
 */
export async function clearClientCachesAndUpdateSw({ timeoutMs = 800 } = {}) {
  const work = (async () => {
    try {
      if (typeof window !== 'undefined' && 'caches' in window) {
        const keys = await window.caches.keys();
        await Promise.all(keys.map((k) => window.caches.delete(k).catch(() => {})));
      }
    } catch {
      // ignore storage/cache access restrictions
    }
    try {
      if (typeof navigator !== 'undefined' && 'serviceWorker' in navigator) {
        const regs = await navigator.serviceWorker.getRegistrations();
        await Promise.all(regs.map((r) => r.update().catch(() => {})));
      }
    } catch {
      // ignore SW errors
    }
  })();

  await Promise.race([work, wait(timeoutMs)]);
}

export function cleanCacheBustParamFromUrl() {
  try {
    if (typeof window === 'undefined' || !window.history?.replaceState) return;
    const url = new URL(window.location.href);
    if (url.searchParams.has('_ajv')) {
      url.searchParams.delete('_ajv');
      const clean = `${url.pathname}${url.search}${url.hash}`;
      window.history.replaceState(null, '', clean || '/');
    }
  } catch {
    // ignore URL parsing errors
  }
}

function performCacheBustedNavigation() {
  try {
    const url = new URL(window.location.href);
    url.searchParams.set('_ajv', String(Date.now()));
    window.location.replace(url.toString());
  } catch {
    window.location.reload();
  }
  // Failsafe if replace() is ignored/blocked by an embedded webview or PWA shell
  setTimeout(() => {
    try {
      window.location.reload();
    } catch {
      // ignore
    }
  }, 1800);
}

export function triggerStaleChunkReload({ force = false } = {}) {
  if (typeof window === 'undefined') return false;
  if (reloadInProgress && !force) return true;

  if (!force) {
    try {
      const now = Date.now();
      const raw = sessionStorage.getItem(RELOAD_STATE_KEY);
      let state = { ts: 0, count: 0 };
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed.ts === 'number' && typeof parsed.count === 'number') {
          state = parsed;
        }
      }
      if (now - state.ts > RELOAD_WINDOW_MS) {
        state = { ts: now, count: 0 };
      }
      if (state.count >= MAX_AUTO_RELOADS_PER_WINDOW) {
        return false;
      }
      state.count += 1;
      state.ts = now;
      sessionStorage.setItem(RELOAD_STATE_KEY, JSON.stringify(state));
    } catch {
      // Ignore private browsing sessionStorage restrictions
    }
  }

  reloadInProgress = true;
  // Reset guard if navigation fails to unload within 6 seconds (never deadlock future clicks)
  setTimeout(() => {
    reloadInProgress = false;
  }, 6000);

  clearClientCachesAndUpdateSw({ timeoutMs: 800 }).finally(() => {
    performCacheBustedNavigation();
  });
  return true;
}

async function hasNewBuildDeployed() {
  if (typeof window === 'undefined' || !CURRENT_BUILD_ID || CURRENT_BUILD_ID === 'dev') return false;
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 2500);
    const res = await fetch(`/version.json?t=${Date.now()}`, {
      cache: 'no-store',
      signal: controller.signal,
    }).finally(() => clearTimeout(timer));
    if (!res.ok) return false;
    const data = await res.json().catch(() => null);
    return Boolean(data?.buildId && data.buildId !== 'dev' && data.buildId !== CURRENT_BUILD_ID);
  } catch {
    return false;
  }
}

function importWithTimeout(importer, timeoutMs) {
  if (!timeoutMs || timeoutMs <= 0) return importer();
  return new Promise((resolve, reject) => {
    let settled = false;
    const timer = setTimeout(() => {
      if (!settled) {
        settled = true;
        reject(new Error('Module load timed out — please retry or refresh.'));
      }
    }, timeoutMs);
    Promise.resolve()
      .then(() => importer())
      .then((mod) => {
        if (!settled) {
          settled = true;
          clearTimeout(timer);
          resolve(mod);
        }
      })
      .catch((err) => {
        if (!settled) {
          settled = true;
          clearTimeout(timer);
          reject(err);
        }
      });
  });
}

/**
 * Resilient wrapper for any dynamic `import()` (both React components & non-UI engines).
 * - Bounds each attempt with a 15s timeout so flaky mobile connections never hang Suspense forever.
 * - Immediately checks `/version.json` on first chunk error so post-deploy stale tabs reload instantly.
 * - Retries transient network blips before triggering a safe cache-busting reload.
 */
export async function importWithRetry(importer, { retries = 2, reloadOnFailure = true, timeoutMs = 15000 } = {}) {
  let lastErr = null;
  for (let attempt = 0; attempt <= retries; attempt += 1) {
    try {
      const mod = await importWithTimeout(importer, timeoutMs);
      if (mod) return mod;
      lastErr = new Error('Stale module bundle detected after deployment. Please reload.');
    } catch (err) {
      lastErr = err;
      if (!isChunkLoadError(err)) {
        throw err;
      }
      // On first chunk failure, check if a new deploy already replaced the old chunk hashes
      if (attempt === 0 && reloadOnFailure) {
        const isStaleDeploy = await hasNewBuildDeployed();
        if (isStaleDeploy && triggerStaleChunkReload()) {
          return new Promise(() => {});
        }
      }
    }
    if (attempt < retries) {
      await wait(attempt === 0 ? 350 : 800);
    }
  }

  if (reloadOnFailure && isChunkLoadError(lastErr) && triggerStaleChunkReload()) {
    return new Promise(() => {});
  }
  throw lastErr;
}

export function lazyWithRetry(importer) {
  return lazy(() =>
    importWithRetry(importer, { retries: 2, reloadOnFailure: true, timeoutMs: 15000 }).then((mod) => {
      if (!mod || !mod.default) {
        if (triggerStaleChunkReload()) return new Promise(() => {});
        throw new Error('Stale module bundle detected after deployment. Please reload.');
      }
      return mod;
    })
  );
}

let versionWatcherStarted = false;

/**
 * Lightweight background check against `/version.json` on tab focus & every 4 min.
 * Detects fresh deploys cleanly before users click stale lazy tabs or PWA shortcuts.
 */
export function startBuildVersionWatcher() {
  if (versionWatcherStarted || typeof window === 'undefined') return;
  if (!CURRENT_BUILD_ID || CURRENT_BUILD_ID === 'dev') return;
  versionWatcherStarted = true;

  let checking = false;
  let notified = false;
  let lastCheckAt = 0;

  const checkForUpdate = async () => {
    if (checking || notified || document.visibilityState === 'hidden') return;
    const now = Date.now();
    if (now - lastCheckAt < 30000) return;
    lastCheckAt = now;
    checking = true;
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 5000);
      const res = await fetch(`/version.json?t=${now}`, {
        cache: 'no-store',
        signal: controller.signal,
      }).finally(() => clearTimeout(timer));
      if (!res.ok) return;
      const data = await res.json().catch(() => null);
      const latestId = data?.buildId;
      if (latestId && latestId !== 'dev' && latestId !== CURRENT_BUILD_ID) {
        notified = true;
        window.__ASTROJIT_UPDATE_AVAILABLE__ = latestId;
        window.dispatchEvent(new CustomEvent('astrojit:update-available', { detail: { buildId: latestId } }));
      }
    } catch {
      // ignore transient offline/network checks
    } finally {
      checking = false;
    }
  };

  window.addEventListener('focus', checkForUpdate);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') checkForUpdate();
  });
  setInterval(checkForUpdate, 4 * 60 * 1000);
}
