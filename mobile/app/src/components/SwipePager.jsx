import React, { useRef, useEffect } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

/**
 * Native-feeling Horizontal Swipe Pager for sub-modules (replaces long vertical scrolling).
 * Supports touch swipe left/right, scroll-snap, pill tab bar, and programmatic index sync
 * (e.g. jumping from the Right Sidebar drawer).
 */
export default function SwipePager({ tabs, activeIndex, onChangeIndex, children }) {
  const trackRef = useRef(null);
  const pillRefs = useRef([]);
  const isProgrammatic = useRef(false);

  // Sync horizontal scroll position when activeIndex changes via tap or Right Drawer
  useEffect(() => {
    const el = trackRef.current;
    if (!el) return;
    const targetLeft = activeIndex * el.clientWidth;
    if (Math.abs(el.scrollLeft - targetLeft) > 8) {
      isProgrammatic.current = true;
      el.scrollTo({ left: targetLeft, behavior: 'smooth' });
      const timer = setTimeout(() => {
        isProgrammatic.current = false;
      }, 320);
      return () => clearTimeout(timer);
    }
  }, [activeIndex]);

  // Keep active pill scrolled into view
  useEffect(() => {
    const pill = pillRefs.current[activeIndex];
    if (pill && pill.scrollIntoView) {
      pill.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
    }
  }, [activeIndex]);

  const handleScroll = () => {
    if (isProgrammatic.current) return;
    const el = trackRef.current;
    if (!el || !el.clientWidth) return;
    const idx = Math.round(el.scrollLeft / el.clientWidth);
    if (idx !== activeIndex && idx >= 0 && idx < tabs.length) {
      onChangeIndex(idx);
    }
  };

  const slides = React.Children.toArray(children);

  return (
    <div className="flex flex-col w-full">
      {/* Sticky Sub-Module Pill Bar */}
      <div className="sticky top-[56px] z-30 bg-[#FAF6EE]/95 backdrop-blur-sm border-b border-[#EFE2C6] px-3 py-2">
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
          {tabs.map((tab, idx) => {
            const active = idx === activeIndex;
            return (
              <button
                key={tab.id || idx}
                ref={(node) => { pillRefs.current[idx] = node; }}
                type="button"
                onClick={() => onChangeIndex(idx)}
                className={`shrink-0 px-3 py-1.5 rounded-full text-[11px] font-extrabold transition-all tap-scale ${
                  active
                    ? 'bg-[#7A1A22] text-[#F6E2B3] shadow-xs'
                    : 'bg-white text-stone-600 border border-[#EAE0CC]'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Swipe hint + Step/Slide indicator */}
        <div className="flex items-center justify-between mt-1.5 px-1 text-[10px] font-bold text-stone-400">
          <button
            type="button"
            disabled={activeIndex === 0}
            onClick={() => onChangeIndex(Math.max(0, activeIndex - 1))}
            className="inline-flex items-center gap-0.5 text-[#7A1A22] disabled:opacity-30 tap-scale"
          >
            <ChevronLeft className="w-3.5 h-3.5" />
            <span>{activeIndex > 0 ? tabs[activeIndex - 1]?.label : ''}</span>
          </button>

          <div className="flex items-center gap-1">
            {tabs.map((_, i) => (
              <span
                key={i}
                className={`h-1.5 rounded-full transition-all ${
                  i === activeIndex ? 'w-4 bg-[#7A1A22]' : 'w-1.5 bg-[#D9C6A5]'
                }`}
              />
            ))}
          </div>

          <button
            type="button"
            disabled={activeIndex === tabs.length - 1}
            onClick={() => onChangeIndex(Math.min(tabs.length - 1, activeIndex + 1))}
            className="inline-flex items-center gap-0.5 text-[#7A1A22] disabled:opacity-30 tap-scale"
          >
            <span>{activeIndex < tabs.length - 1 ? tabs[activeIndex + 1]?.label : ''}</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Horizontal Swipe Snap Track */}
      <div
        ref={trackRef}
        onScroll={handleScroll}
        className="flex overflow-x-auto snap-x snap-mandatory no-scrollbar w-full"
        style={{ scrollSnapType: 'x mandatory', WebkitOverflowScrolling: 'touch' }}
      >
        {slides.map((slide, idx) => (
          <div
            key={idx}
            className="w-full shrink-0 snap-start px-3.5 pt-3 pb-4"
            style={{ scrollSnapStop: 'always' }}
          >
            {slide}
          </div>
        ))}
      </div>
    </div>
  );
}
