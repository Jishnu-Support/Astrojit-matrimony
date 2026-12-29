import React, { useEffect, useState } from 'react';
import { Sparkles, X, Maximize2 } from 'lucide-react';
import { API } from '../api';
import { useLang } from '../i18n';
import {
  FESTIVAL_THEMES,
  getTodayIstDate,
  getAutoFestivalsForDate,
  resolveFestivalLocalizedText
} from '../data/festivalCalendar';

const DISMISS_PREFIX = 'astrojit_fest_dismiss_';

export default function FestivalGreetingBanner({ audience = 'all', compact = false, previewItem = null }) {
  const { lang } = useLang();
  const [greetings, setGreetings] = useState([]);
  const [dismissedIds, setDismissedIds] = useState({});
  const [lightboxImage, setLightboxImage] = useState(null);

  useEffect(() => {
    if (previewItem) {
      setGreetings([{ ...previewItem, _isPreview: true }]);
      return;
    }

    let cancelled = false;
    (async () => {
      try {
        const data = await API.getActiveFestivalGreetings(audience);
        if (cancelled || !data) return;

        const today = data.today || getTodayIstDate();
        const customList = (data.customGreetings || []).map((g) => ({
          ...g,
          _source: 'custom',
          _today: today
        }));

        const autoList = data.autoCalendarEnabled !== false
          ? getAutoFestivalsForDate(today, data.disabledAutoIds || []).map((f) => ({
              ...f,
              displayMode: 'banner',
              _source: 'auto',
              _today: today
            }))
          : [];

        const combined = [...customList, ...autoList];

        // Check localStorage dismissals for today
        const dismissed = {};
        combined.forEach((item) => {
          try {
            if (localStorage.getItem(`${DISMISS_PREFIX}${item.id}_${today}`) === '1') {
              dismissed[item.id] = true;
            }
          } catch {}
        });

        setDismissedIds(dismissed);
        setGreetings(combined);
      } catch {
        // Silent fail — never disrupt dashboard or login page
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [audience, previewItem]);

  const dismissGreeting = (item) => {
    if (item._isPreview) return;
    const today = item._today || getTodayIstDate();
    try {
      localStorage.setItem(`${DISMISS_PREFIX}${item.id}_${today}`, '1');
    } catch {}
    setDismissedIds((prev) => ({ ...prev, [item.id]: true }));
  };

  const visibleItems = greetings.filter((g) => !dismissedIds[g.id]);
  if (visibleItems.length === 0) return null;

  const popupItem = visibleItems.find((g) => g.displayMode === 'popup');
  const bannerItems = visibleItems.filter((g) => g.displayMode !== 'popup');

  return (
    <>
      {/* Inline Festive Banner(s) */}
      {bannerItems.map((item) => {
        const theme = FESTIVAL_THEMES[item.theme] || FESTIVAL_THEMES.gold;
        const { title, message } = resolveFestivalLocalizedText(item, lang);
        return (
          <div
            key={item.id}
            className={`relative overflow-hidden rounded-2xl bg-gradient-to-r ${theme.banner} border shadow-md ${
              compact ? 'px-3.5 py-2.5' : 'px-4 py-3.5 sm:px-5 sm:py-4'
            }`}
          >
            {/* Subtle festive ambient shimmer */}
            <div
              className="pointer-events-none absolute -right-10 -top-10 w-36 h-36 rounded-full"
              style={{ background: 'radial-gradient(circle, rgba(252,211,77,0.18) 0%, transparent 70%)' }}
            />
            <div
              className="pointer-events-none absolute -left-8 -bottom-10 w-32 h-32 rounded-full"
              style={{ background: 'radial-gradient(circle, rgba(253,230,138,0.14) 0%, transparent 70%)' }}
            />

            <div className="relative z-10 flex items-center gap-3 sm:gap-4">
              {/* Optional Poster Thumbnail or Festive Emoji Medallion */}
              {item.imageUrl ? (
                <button
                  type="button"
                  onClick={() => setLightboxImage({ url: item.imageUrl, title })}
                  title="View Festival Poster"
                  className="relative group shrink-0 w-14 h-14 sm:w-16 sm:h-16 rounded-xl overflow-hidden border border-amber-300/60 shadow-sm cursor-pointer"
                >
                  <img
                    src={item.imageUrl}
                    alt={title}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                  />
                  <span className="absolute inset-0 bg-black/25 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                    <Maximize2 className="w-4 h-4 text-white" />
                  </span>
                </button>
              ) : (
                <div
                  className={`shrink-0 flex items-center justify-center rounded-xl bg-white/10 border border-amber-300/35 shadow-inner ${
                    compact ? 'w-10 h-10 text-xl' : 'w-12 h-12 text-2xl'
                  }`}
                >
                  {item.emoji || '🪔'}
                </div>
              )}

              {/* Greeting Text */}
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className={`inline-flex items-center gap-1 text-[10px] font-extrabold uppercase tracking-wider px-2 py-0.5 rounded-full border ${theme.badge}`}>
                    <Sparkles className="w-3 h-3" />
                    {lang === 'ta' ? 'பண்டிகை நல்வாழ்த்துக்கள்' : 'Astrojit Festival Wishes'}
                  </span>
                </div>
                <h3 className={`font-black tracking-tight mt-0.5 ${compact ? 'text-sm' : 'text-sm sm:text-base'}`}>
                  {title}
                </h3>
                <p className={`opacity-90 leading-snug mt-0.5 ${compact ? 'text-xs' : 'text-xs sm:text-sm'}`}>
                  {message}
                </p>
              </div>

              {/* Dismiss Button */}
              {!item._isPreview && (
                <button
                  type="button"
                  onClick={() => dismissGreeting(item)}
                  aria-label="Dismiss festival greeting"
                  className="shrink-0 p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white/80 hover:text-white transition-colors cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>
        );
      })}

      {/* Celebratory Popup Mode (when Super Admin sets displayMode = 'popup') */}
      {popupItem && !popupItem._isPreview && (() => {
        const theme = FESTIVAL_THEMES[popupItem.theme] || FESTIVAL_THEMES.gold;
        const { title, message } = resolveFestivalLocalizedText(popupItem, lang);
        return (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-xs p-4">
            <div className={`relative w-full max-w-md rounded-3xl overflow-hidden bg-gradient-to-b ${theme.banner} border shadow-2xl`}>
              <button
                type="button"
                onClick={() => dismissGreeting(popupItem)}
                aria-label="Close festival popup"
                className="absolute top-3 right-3 z-20 p-2 rounded-full bg-black/40 hover:bg-black/60 text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>

              {popupItem.imageUrl && (
                <div className="w-full max-h-72 overflow-hidden bg-black/20">
                  <img
                    src={popupItem.imageUrl}
                    alt={title}
                    className="w-full h-full object-contain max-h-72 mx-auto"
                  />
                </div>
              )}

              <div className="p-6 text-center space-y-3">
                {!popupItem.imageUrl && (
                  <div className="w-16 h-16 mx-auto rounded-2xl bg-white/10 border border-amber-300/40 flex items-center justify-center text-4xl">
                    {popupItem.emoji || '🪔'}
                  </div>
                )}
                <div className="inline-flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-widest px-3 py-1 rounded-full border bg-amber-400/20 text-amber-200 border-amber-300/40">
                  <Sparkles className="w-3 h-3" />
                  {lang === 'ta' ? 'அஸ்ட்ரோஜித் நல்வாழ்த்துக்கள்' : 'Astrojit Wishes You'}
                </div>
                <h2 className="text-xl sm:text-2xl font-black tracking-tight">{title}</h2>
                <p className="text-sm opacity-90 leading-relaxed">{message}</p>
                <button
                  type="button"
                  onClick={() => dismissGreeting(popupItem)}
                  className={`mt-2 w-full py-2.5 rounded-xl font-black text-sm shadow-sm cursor-pointer transition-colors ${theme.button}`}
                >
                  {lang === 'ta' ? 'நன்றி 🙏' : 'Thank You 🙏'}
                </button>
              </div>
            </div>
          </div>
        );
      })()}

      {/* Full Poster Lightbox */}
      {lightboxImage && (
        <div
          onClick={() => setLightboxImage(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-xs p-4 cursor-pointer"
        >
          <div className="relative max-w-lg w-full" onClick={(e) => e.stopPropagation()}>
            <button
              type="button"
              onClick={() => setLightboxImage(null)}
              className="absolute -top-3 -right-3 p-2 rounded-full bg-white text-slate-900 shadow-lg cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
            <img
              src={lightboxImage.url}
              alt={lightboxImage.title}
              className="w-full rounded-2xl shadow-2xl border border-amber-300/50"
            />
          </div>
        </div>
      )}
    </>
  );
}
