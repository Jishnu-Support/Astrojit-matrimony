import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Star, MessageSquare, Video, Mic, Award, MapPin, Clock,
  CheckCircle2, X, Quote, Sparkles,
} from 'lucide-react';
import { API } from '../api';
import { useLang } from '../i18n';
import { resolveShowcaseMediaUrl, resolveVideoSource } from '../utils/websiteShowcaseMedia';

function StarDisplay({ rating = 5, size = 'w-3.5 h-3.5' }) {
  const val = Math.round(Number(rating) || 5);
  return (
    <span className="inline-flex items-center gap-0.5">
      {[1, 2, 3, 4, 5].map((n) => (
        <Star
          key={n}
          className={`${size} ${
            n <= val ? 'fill-amber-400 text-amber-500' : 'text-slate-300 dark:text-slate-700'
          }`}
        />
      ))}
    </span>
  );
}

export default function PublicAstrologerFeedbackSection() {
  const { lang } = useLang();
  const isTa = lang === 'ta';
  const tr = (en, ta) => (isTa ? ta : en);

  const [items, setItems] = useState([]);
  const [summary, setSummary] = useState(null);
  const [activeFilter, setActiveFilter] = useState('all'); // 'all' | 'comment' | 'video' | 'audio'
  const [selectedItem, setSelectedItem] = useState(null);

  useEffect(() => {
    let alive = true;
    API.getPublicAstrologerFeedback()
      .then((res) => {
        if (!alive) return;
        setItems(Array.isArray(res?.feedback) ? res.feedback : []);
        setSummary(res?.summary || null);
      })
      .catch(() => {});
    return () => { alive = false; };
  }, []);

  if (items.length === 0) return null;

  const filtered =
    activeFilter === 'all' ? items : items.filter((f) => f.mediaType === activeFilter);

  const gridClass =
    filtered.length === 1
      ? 'grid grid-cols-1 max-w-xl mx-auto gap-5'
      : filtered.length === 2
      ? 'grid grid-cols-1 md:grid-cols-2 max-w-4xl mx-auto gap-5'
      : 'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5';

  return (
    <section id="astrologer-feedback-section" className="space-y-6">
      <div className="text-center max-w-3xl mx-auto space-y-2">
        <span className="inline-flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-widest text-amber-800 dark:text-amber-300 bg-amber-100/80 dark:bg-amber-950/60 border border-amber-300/70 dark:border-amber-700/60 px-3 py-1 rounded-full">
          <Award className="w-3.5 h-3.5" />
          <span>{tr('Astrologer Feedback', 'ஜோதிடர்களின் கருத்துக்கள்')}</span>
        </span>
        <h2 className="text-xl sm:text-3xl font-black text-slate-900 dark:text-stone-50">
          {tr('What Astrologers Say About Astrojit', 'அஸ்ட்ரோஜித் குறித்து ஜோதிடர்கள் கூறுவது')}
        </h2>
        <p className="text-xs sm:text-sm text-slate-600 dark:text-stone-400">
          {tr(
            'Hear directly from practicing Vedic astrologers using Astrojit in their daily consultations.',
            'தங்கள் தினசரி ஆலோசனைகளில் அஸ்ட்ரோஜித் தளத்தைப் பயன்படுத்தும் ஜோதிடர்களின் நேரடி அனுபவம் & கருத்துக்கள்.'
          )}
        </p>
        {summary && (
          <div className="inline-flex items-center gap-2 text-xs font-bold text-slate-600 dark:text-stone-300 pt-0.5">
            <StarDisplay rating={summary.averageRating} />
            <strong className="text-slate-900 dark:text-stone-100">
              {Number(summary.averageRating || 5).toFixed(1)} / 5.0
            </strong>
            <span>•</span>
            <span>
              {summary.total} {tr('Astrologer Review(s)', 'ஜோதிடர் கருத்துக்கள்')}
            </span>
          </div>
        )}
      </div>

      {/* Media Type Filter Pills */}
      <div className="flex flex-wrap items-center justify-center gap-2">
        {[
          { id: 'all', icon: Sparkles, label: `${tr('All Feedback', 'அனைத்தும்')} (${items.length})` },
          { id: 'comment', icon: MessageSquare, label: `${tr('Comments', 'எழுத்து கருத்து')} (${summary?.commentCount || 0})` },
          { id: 'video', icon: Video, label: `${tr('Video Reviews', 'வீடியோ')} (${summary?.videoCount || 0})` },
          { id: 'audio', icon: Mic, label: `${tr('Audio Reviews', 'ஆடியோ')} (${summary?.audioCount || 0})` },
        ].map((tab) => {
          const Icon = tab.icon;
          const active = activeFilter === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveFilter(tab.id)}
              className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-bold border transition-all cursor-pointer ${
                active
                  ? 'bg-amber-600 text-white border-amber-600 shadow-sm shadow-amber-500/20'
                  : 'bg-white dark:bg-[#0B1534]/80 text-slate-700 dark:text-stone-300 border-slate-200 dark:border-slate-700 hover:border-amber-400'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {filtered.length === 0 ? (
        <div className="text-center py-8 text-xs text-slate-500 dark:text-stone-400">
          {tr('No astrologer reviews in this category yet.', 'இந்தப் பிரிவில் இன்னும் கருத்துக்கள் இல்லை.')}
        </div>
      ) : (
        <div className={gridClass}>
          {filtered.map((item) => {
            const name = isTa && item.astrologerNameTa ? item.astrologerNameTa : item.astrologerName;
            const studio = isTa && item.studioTitleTa ? item.studioTitleTa : item.studioTitle;
            const bio = isTa && item.astrologerBioTa ? item.astrologerBioTa : item.astrologerBioEn || item.astrologerBioTa;
            const feedbackText = isTa && item.feedbackTa ? item.feedbackTa : item.feedbackEn || item.feedbackTa;
            const vSrc = item.mediaType === 'video' ? resolveVideoSource(item.mediaUrl) : null;

            return (
              <div
                key={item.id}
                className="rounded-3xl bg-white/92 dark:bg-[#0B1534]/88 backdrop-blur-xl border border-amber-200/80 dark:border-slate-700/80 p-5 flex flex-col justify-between gap-4 shadow-sm hover:shadow-md hover:border-amber-400 dark:hover:border-amber-500/70 transition-all"
              >
                <div className="space-y-3.5">
                  {/* Astrologer Profile Header (Photo + Name + Studio/Experience + Verified Badge) */}
                  <div className="flex items-start gap-3.5">
                    <div className="relative shrink-0">
                      <div className="w-16 h-16 rounded-2xl overflow-hidden bg-gradient-to-br from-amber-100 to-orange-100 dark:from-amber-950/60 dark:to-slate-800 border-2 border-amber-300/90 dark:border-amber-600/60 flex items-center justify-center shadow-2xs">
                        {item.photoUrl ? (
                          <img
                            src={resolveShowcaseMediaUrl(item.photoUrl)}
                            alt={name}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <span className="text-xl font-black text-amber-800 dark:text-amber-300">
                            {(name || 'A').charAt(0).toUpperCase()}
                          </span>
                        )}
                      </div>
                      {item.verified !== false && (
                        <span
                          title={tr('Verified Astrologer', 'சரிபார்க்கப்பட்ட ஜோதிடர்')}
                          className="absolute -bottom-1 -right-1 w-5 h-5 rounded-full bg-emerald-600 text-white flex items-center justify-center ring-2 ring-white dark:ring-[#0B1534]"
                        >
                          <CheckCircle2 className="w-3 h-3" />
                        </span>
                      )}
                    </div>

                    <div className="min-w-0 flex-1 space-y-0.5">
                      <h3 className="text-sm sm:text-base font-black text-slate-900 dark:text-stone-50 leading-snug">
                        {name}
                      </h3>
                      {studio && (
                        <div className="text-[11px] font-bold text-amber-800 dark:text-amber-300 leading-snug">
                          {studio}
                        </div>
                      )}
                      <div className="flex flex-wrap items-center gap-1.5 pt-0.5 text-[10.5px] text-slate-500 dark:text-stone-400">
                        {item.experience && (
                          <span className="inline-flex items-center gap-0.5 font-semibold">
                            <Clock className="w-3 h-3 text-amber-600" />
                            {item.experience}
                          </span>
                        )}
                        {item.city && (
                          <span className="inline-flex items-center gap-0.5 font-semibold">
                            <MapPin className="w-3 h-3 text-amber-600" />
                            {item.city}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Definable Astrologer Profile Description */}
                  {bio && (
                    <p className="text-[11.5px] text-slate-600 dark:text-stone-400 leading-relaxed line-clamp-2 bg-amber-50/55 dark:bg-slate-900/60 border border-amber-200/60 dark:border-slate-800 rounded-xl px-3 py-2">
                      {bio}
                    </p>
                  )}

                  {/* Platform Star Rating + Media Type Pill */}
                  <div className="flex items-center justify-between gap-2">
                    <div className="inline-flex items-center gap-1.5">
                      <StarDisplay rating={item.rating} />
                      <span className="text-xs font-black text-slate-900 dark:text-stone-100">
                        {Number(item.rating || 5).toFixed(1)}
                      </span>
                    </div>
                    <span
                      className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase ${
                        item.mediaType === 'video'
                          ? 'bg-rose-100 text-rose-800 dark:bg-rose-950/60 dark:text-rose-300'
                          : item.mediaType === 'audio'
                          ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
                          : 'bg-amber-100 text-amber-900 dark:bg-amber-950/50 dark:text-amber-300'
                      }`}
                    >
                      {item.mediaType === 'video' && <Video className="w-3 h-3" />}
                      {item.mediaType === 'audio' && <Mic className="w-3 h-3" />}
                      {item.mediaType === 'comment' && <MessageSquare className="w-3 h-3" />}
                      <span>
                        {item.mediaType === 'video'
                          ? (isTa ? 'வீடியோ' : 'Video')
                          : item.mediaType === 'audio'
                          ? (isTa ? 'ஆடியோ' : 'Audio')
                          : (isTa ? 'கருத்து' : 'Comment')}
                      </span>
                      {item.durationLabel && <span className="opacity-80">• {item.durationLabel}</span>}
                    </span>
                  </div>

                  {/* Video Player */}
                  {item.mediaType === 'video' && vSrc && (
                    <div className="rounded-2xl overflow-hidden bg-black border border-slate-200 dark:border-slate-800 shadow-xs">
                      {vSrc.kind === 'iframe' ? (
                        <iframe
                          src={vSrc.embedUrl}
                          title={`Astrologer video feedback by ${name}`}
                          className="w-full aspect-video"
                          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                          allowFullScreen
                        />
                      ) : (
                        <video
                          src={vSrc.src}
                          poster={item.thumbnailUrl ? resolveShowcaseMediaUrl(item.thumbnailUrl) : undefined}
                          controls
                          preload="metadata"
                          className="w-full max-h-56 object-contain"
                        />
                      )}
                    </div>
                  )}

                  {/* Audio Player */}
                  {item.mediaType === 'audio' && item.mediaUrl && (
                    <div className="p-3 rounded-2xl bg-gradient-to-r from-emerald-50 to-teal-50/70 dark:from-emerald-950/40 dark:to-slate-900 border border-emerald-200/80 dark:border-emerald-800/50 space-y-1.5">
                      <div className="flex items-center justify-between text-[10.5px] font-bold text-emerald-900 dark:text-emerald-300">
                        <span className="inline-flex items-center gap-1.5">
                          <Mic className="w-3.5 h-3.5 text-emerald-600" />
                          {isTa ? 'ஜோதிடரின் குரல் கருத்து' : 'Astrologer Voice Feedback'}
                        </span>
                        {item.durationLabel && <span>{item.durationLabel}</span>}
                      </div>
                      <audio
                        src={resolveShowcaseMediaUrl(item.mediaUrl)}
                        controls
                        preload="metadata"
                        className="w-full h-9"
                      />
                    </div>
                  )}

                  {/* Astrologer Written Feedback About Astrojit */}
                  {feedbackText && (
                    <div className="space-y-1">
                      {item.mediaType === 'comment' && (
                        <Quote className="w-4 h-4 text-amber-400/80" />
                      )}
                      <p className="text-xs sm:text-[13px] text-slate-700 dark:text-stone-200 leading-relaxed line-clamp-4">
                        {feedbackText}
                      </p>
                    </div>
                  )}
                </div>

                {/* Card Footer: View Full Profile & Feedback */}
                <div className="pt-2.5 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2">
                  <span className="text-[10.5px] font-bold text-emerald-700 dark:text-emerald-400">
                    {tr('Verified Astrojit Partner', 'சரிபார்க்கப்பட்ட அஸ்ட்ரோஜித் ஜோதிடர்')}
                  </span>
                  <button
                    type="button"
                    onClick={() => setSelectedItem(item)}
                    className="text-[11px] font-black text-amber-800 dark:text-amber-300 hover:text-amber-600 hover:underline cursor-pointer"
                  >
                    {tr('View Profile & Full Feedback →', 'முழு விவரம் காண்க →')}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Full Astrologer Profile & Feedback Modal (Portaled to document.body) */}
      {selectedItem &&
        typeof document !== 'undefined' &&
        createPortal(
          (() => {
            const name = isTa && selectedItem.astrologerNameTa ? selectedItem.astrologerNameTa : selectedItem.astrologerName;
            const studio = isTa && selectedItem.studioTitleTa ? selectedItem.studioTitleTa : selectedItem.studioTitle;
            const bio = isTa && selectedItem.astrologerBioTa ? selectedItem.astrologerBioTa : selectedItem.astrologerBioEn || selectedItem.astrologerBioTa;
            const feedbackText = isTa && selectedItem.feedbackTa ? selectedItem.feedbackTa : selectedItem.feedbackEn || selectedItem.feedbackTa;
            const vSrc = selectedItem.mediaType === 'video' ? resolveVideoSource(selectedItem.mediaUrl) : null;

            return (
              <div
                className="fixed inset-0 z-[90] flex items-center justify-center bg-black/65 backdrop-blur-xs p-3 sm:p-5"
                onClick={() => setSelectedItem(null)}
              >
                <div
                  className="w-full max-w-2xl max-h-[90vh] flex flex-col rounded-3xl bg-white dark:bg-[#0B1534] border border-amber-300/80 dark:border-slate-700 shadow-2xl overflow-hidden"
                  onClick={(e) => e.stopPropagation()}
                >
                  <div className="bg-gradient-to-r from-[#7A1A22] via-amber-950 to-indigo-950 text-white px-5 py-4 flex items-center justify-between gap-3 shrink-0">
                    <div className="flex items-center gap-3.5 min-w-0">
                      <div className="w-16 h-16 rounded-2xl overflow-hidden bg-white/10 border border-amber-300/60 shrink-0 flex items-center justify-center">
                        {selectedItem.photoUrl ? (
                          <img
                            src={resolveShowcaseMediaUrl(selectedItem.photoUrl)}
                            alt={name}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <span className="text-2xl font-black text-amber-200">
                            {(name || 'A').charAt(0).toUpperCase()}
                          </span>
                        )}
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <h3 className="text-base sm:text-lg font-black truncate">{name}</h3>
                          {selectedItem.verified !== false && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-500/25 border border-emerald-400/50 text-[10px] font-black text-emerald-200">
                              <CheckCircle2 className="w-3 h-3" />
                              {tr('Verified Astrologer', 'சரிபார்க்கப்பட்டது')}
                            </span>
                          )}
                        </div>
                        {studio && <div className="text-xs text-amber-200/90 truncate">{studio}</div>}
                        <div className="flex flex-wrap items-center gap-2 text-[11px] text-amber-100/80 mt-0.5">
                          {selectedItem.experience && <span>{selectedItem.experience}</span>}
                          {selectedItem.city && <span>• {selectedItem.city}</span>}
                        </div>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setSelectedItem(null)}
                      aria-label="Close modal"
                      className="p-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-white cursor-pointer shrink-0"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="flex-1 overflow-y-auto p-5 space-y-4">
                    <div className="flex items-center justify-between gap-2 p-3 rounded-2xl bg-amber-50/75 dark:bg-slate-900/70 border border-amber-200/80 dark:border-slate-800">
                      <span className="text-xs font-bold text-slate-700 dark:text-stone-300">
                        {tr('Rating for Astrojit Platform', 'அஸ்ட்ரோஜித் தளத்திற்கான மதிப்பீடு')}
                      </span>
                      <div className="inline-flex items-center gap-1.5">
                        <StarDisplay rating={selectedItem.rating} size="w-4 h-4" />
                        <strong className="text-sm text-slate-900 dark:text-stone-100">
                          {Number(selectedItem.rating || 5).toFixed(1)} / 5.0
                        </strong>
                      </div>
                    </div>

                    {bio && (
                      <div className="space-y-1">
                        <h4 className="text-[11px] font-black uppercase tracking-wider text-slate-500 dark:text-stone-400">
                          {tr('About the Astrologer', 'ஜோதிடர் அறிமுகம்')}
                        </h4>
                        <p className="text-xs sm:text-sm text-slate-700 dark:text-stone-200 leading-relaxed whitespace-pre-line">
                          {bio}
                        </p>
                      </div>
                    )}

                    {selectedItem.mediaType === 'video' && vSrc && (
                      <div className="rounded-2xl overflow-hidden bg-black border border-slate-200 dark:border-slate-800">
                        {vSrc.kind === 'iframe' ? (
                          <iframe
                            src={vSrc.embedUrl}
                            title={`Astrologer video feedback by ${name}`}
                            className="w-full aspect-video"
                            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                            allowFullScreen
                          />
                        ) : (
                          <video
                            src={vSrc.src}
                            poster={selectedItem.thumbnailUrl ? resolveShowcaseMediaUrl(selectedItem.thumbnailUrl) : undefined}
                            controls
                            className="w-full max-h-80 object-contain"
                          />
                        )}
                      </div>
                    )}

                    {selectedItem.mediaType === 'audio' && selectedItem.mediaUrl && (
                      <div className="p-3.5 rounded-2xl bg-emerald-50/80 dark:bg-emerald-950/35 border border-emerald-200 dark:border-emerald-800/50 space-y-2">
                        <div className="text-xs font-black text-emerald-900 dark:text-emerald-300 flex items-center gap-1.5">
                          <Mic className="w-4 h-4 text-emerald-600" />
                          <span>{tr('Astrologer Voice Feedback', 'ஜோதிடரின் குரல் கருத்து')}</span>
                        </div>
                        <audio
                          src={resolveShowcaseMediaUrl(selectedItem.mediaUrl)}
                          controls
                          className="w-full"
                        />
                      </div>
                    )}

                    {feedbackText && (
                      <div className="space-y-1">
                        <h4 className="text-[11px] font-black uppercase tracking-wider text-slate-500 dark:text-stone-400">
                          {tr('Feedback About Astrojit', 'அஸ்ட்ரோஜித் குறித்த கருத்து')}
                        </h4>
                        <p className="text-xs sm:text-sm text-slate-800 dark:text-stone-100 leading-relaxed whitespace-pre-line">
                          “{feedbackText}”
                        </p>
                      </div>
                    )}
                  </div>

                  <div className="px-5 py-3 border-t border-slate-200 dark:border-slate-800 bg-slate-50/90 dark:bg-slate-900/80 flex justify-end shrink-0">
                    <button
                      type="button"
                      onClick={() => setSelectedItem(null)}
                      className="px-4 py-1.5 rounded-xl bg-[#7A1A22] hover:bg-[#5E1319] text-amber-50 text-xs font-black cursor-pointer"
                    >
                      {tr('Close', 'மூடு')}
                    </button>
                  </div>
                </div>
              </div>
            );
          })(),
          document.body
        )}
    </section>
  );
}
