import React, { useEffect, useState, useRef } from 'react';
import { ExternalLink, Sparkles } from 'lucide-react';
import { API } from '../api';
import { useAuth } from '../context/AuthContext';

export default function AdBannerSlot({ placement = 'all', className = '' }) {
  const { role } = useAuth();
  const [ad, setAd] = useState(null);
  const trackedRef = useRef(false);

  useEffect(() => {
    trackedRef.current = false;
    API.getAds({ placement, role: role || 'client' })
      .then((res) => {
        const list = res?.ads || [];
        if (list.length > 0) {
          const picked = list[Math.floor(Math.random() * list.length)];
          setAd(picked);
          if (!trackedRef.current) {
            trackedRef.current = true;
            API.trackAdEvent(picked.id, 'impression').catch(() => {});
          }
        } else {
          setAd(null);
        }
      })
      .catch(() => {});
  }, [placement, role]);

  if (!ad) return null;

  const handleClick = () => {
    API.trackAdEvent(ad.id, 'click').catch(() => {});
  };

  return (
    <div className={`print:hidden no-print ${className}`}>
      <div className="rounded-2xl border border-amber-300/80 dark:border-amber-800/60 bg-gradient-to-r from-amber-50/90 via-white to-rose-50/70 dark:from-[#1E1815] dark:via-[#221A16] dark:to-amber-950/30 p-3.5 sm:p-4 shadow-xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          {ad.imageUrl ? (
            <img
              src={ad.imageUrl}
              alt={ad.title}
              className="w-14 h-14 rounded-xl object-cover border border-amber-200 dark:border-stone-700 shrink-0"
            />
          ) : (
            <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-[#7A1A22] to-amber-700 text-white flex items-center justify-center shrink-0">
              <Sparkles className="w-5 h-5" />
            </div>
          )}
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="px-1.5 py-0.2 rounded bg-amber-200/80 dark:bg-amber-900/60 text-amber-950 dark:text-amber-200 text-[9.5px] font-black uppercase tracking-wider">
                Sponsored · {ad.category}
              </span>
            </div>
            <h4 className="text-xs sm:text-sm font-black text-[#7A1A22] dark:text-amber-300 truncate mt-0.5">
              {ad.title}
            </h4>
            {ad.subtitle && (
              <p className="text-[11px] text-slate-600 dark:text-stone-300 line-clamp-2">
                {ad.subtitle}
              </p>
            )}
          </div>
        </div>

        <a
          href={ad.targetUrl || '#'}
          target={ad.targetUrl && ad.targetUrl.startsWith('http') ? '_blank' : '_self'}
          rel="noreferrer"
          onClick={handleClick}
          className="px-4 py-2 rounded-xl bg-[#7A1A22] hover:bg-[#5E1219] text-white text-xs font-bold flex items-center gap-1.5 shrink-0 shadow-xs transition-colors"
        >
          <span>{ad.ctaText || 'Learn More'}</span>
          <ExternalLink className="w-3.5 h-3.5" />
        </a>
      </div>
    </div>
  );
}
