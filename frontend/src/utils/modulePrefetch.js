/**
 * Hover/Touch Prefetcher for Top-Level Lazy Views
 * Everyday dashboard modules are statically imported inside each Dashboard for
 * instant 0 ms tab switching with zero "Loading module..." flash.
 * Only heavy standalone pages (Matrimony Portal) remain lazy and warm on hover/touch.
 */

const prefetchedIds = new Set();

const LAZY_PAGE_LOADERS = {
  matrimony: [() => import('../pages/AstroJitMatrimonyPage')],
};

export function prefetchModule(modId) {
  if (!modId || prefetchedIds.has(modId)) return;
  const loaders = LAZY_PAGE_LOADERS[modId];
  if (!loaders || loaders.length === 0) return;
  prefetchedIds.add(modId);
  for (const load of loaders) {
    try {
      Promise.resolve(load()).catch(() => {
        prefetchedIds.delete(modId);
      });
    } catch {
      prefetchedIds.delete(modId);
    }
  }
}
