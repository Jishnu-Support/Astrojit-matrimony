import { lazy } from 'react';

export function isChunkLoadError(err) {
  const msg = String(err?.message || err || '');
  return (
    msg.includes('Failed to fetch dynamically imported module') ||
    msg.includes('Importing a module script failed') ||
    msg.includes('Loading chunk') ||
    msg.includes('Loading CSS chunk') ||
    msg.includes("reading 'default'")
  );
}

export function triggerStaleChunkReload() {
  const key = 'astrojit_chunk_reload_ts';
  try {
    const last = Number(sessionStorage.getItem(key) || 0);
    if (Date.now() - last > 15000) {
      sessionStorage.setItem(key, String(Date.now()));
      window.location.reload();
      return true;
    }
  } catch {
    // Ignore storage restriction errors in private browsing
  }
  return false;
}

export function lazyWithRetry(importer) {
  return lazy(() =>
    importer()
      .then((mod) => {
        if (!mod || !mod.default) {
          if (triggerStaleChunkReload()) return new Promise(() => {});
          throw new Error('Stale module bundle detected after deployment. Please reload.');
        }
        return mod;
      })
      .catch((err) => {
        if (isChunkLoadError(err) && triggerStaleChunkReload()) {
          return new Promise(() => {});
        }
        throw err;
      })
  );
}
