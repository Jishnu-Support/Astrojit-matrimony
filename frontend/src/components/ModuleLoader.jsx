import React, { useEffect, useState } from 'react';
import { triggerStaleChunkReload } from '../utils/lazyWithRetry';

/**
 * Full-page Suspense loader with automatic 7-second slow-network recovery action
 * so users are never stuck indefinitely on "LOADING..." over weak mobile data or after a deploy.
 */
export function PageLoader({ message = 'Loading...' }) {
  const [isSlow, setIsSlow] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setIsSlow(true), 7000);
    return () => clearTimeout(timer);
  }, []);

  return (
    <div className="min-h-[50vh] flex flex-col items-center justify-center py-12 px-6 text-[#0A1C3E] dark:text-amber-300">
      <div className="rounded-2xl bg-white px-5 py-3 shadow-sm dark:shadow-lg ring-1 ring-amber-200/70 dark:ring-amber-400/30 mb-3">
        <img
          src="/astrojit-loading-banner.webp?v=4"
          alt="Astrojit — Astrology • Consultation • Guidance"
          className="w-[min(70vw,240px)] h-auto object-contain animate-pulse"
        />
      </div>
      <span className="text-[11px] font-bold tracking-[0.16em] uppercase opacity-80">
        {message}
      </span>
      {isSlow && (
        <div className="mt-4 flex flex-col items-center gap-2 text-center">
          <p className="text-xs text-slate-600 dark:text-stone-300 max-w-xs">
            Taking longer than usual — your network may be slow or a new update was just deployed.
          </p>
          <button
            type="button"
            onClick={() => triggerStaleChunkReload({ force: true })}
            className="px-4 py-1.5 rounded-lg bg-[#7A1A22] hover:bg-[#5C1017] text-white text-xs font-bold shadow-sm cursor-pointer transition-colors"
          >
            Reload Latest Version
          </button>
        </div>
      )}
    </div>
  );
}

/**
 * Tab/Module Suspense loader with automatic 7-second slow-network recovery action.
 */
export function TabLoader({ message = 'Loading module...' }) {
  const [isSlow, setIsSlow] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setIsSlow(true), 7000);
    return () => clearTimeout(timer);
  }, []);

  return (
    <div className="py-12 px-4 flex flex-col items-center justify-center gap-3 text-center">
      <div className="flex items-center gap-2.5 text-xs font-bold text-indigo-700 dark:text-amber-400">
        <span className="inline-block w-4 h-4 rounded-full border-2 border-indigo-600/30 border-t-indigo-700 dark:border-amber-400/30 dark:border-t-amber-300 animate-spin" />
        <span>{message}</span>
      </div>
      {isSlow && (
        <div className="flex flex-col items-center gap-2">
          <p className="text-[11px] text-slate-500 dark:text-stone-400 max-w-xs">
            Module is taking longer than expected. Tap below to refresh cleanly.
          </p>
          <button
            type="button"
            onClick={() => triggerStaleChunkReload({ force: true })}
            className="px-3.5 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold shadow-xs cursor-pointer transition-colors"
          >
            Refresh Module
          </button>
        </div>
      )}
    </div>
  );
}
