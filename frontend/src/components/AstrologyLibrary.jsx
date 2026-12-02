import React, { useState, useMemo, useEffect } from 'react';
import {
  BookOpen,
  Search,
  Bookmark,
  Share2,
  Sparkles,
  ExternalLink,
  Copy,
  Check,
  Video,
  PlayCircle,
  Plus,
  X,
  Trash2,
  Heart,
  Calendar,
  FileText,
  Upload,
  Film,
  Loader2,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useLang } from '../i18n';
import { API } from '../api';
import ProtectedBookReaderModal from './ProtectedBookReaderModal';
import AdBannerSlot from './AdBannerSlot';
import {
  LIBRARY_CATEGORIES,
  LIBRARY_BOOKS,
  LIBRARY_VIDEOS,
  RASI_REFERENCE,
  NAKSHATRA_REFERENCE,
  GRAHA_REFERENCE,
  LIBRARY_ARTICLES,
} from '../data/astrologyLibraryData';

function toYoutubeEmbed(url) {
  if (!url) return '';
  const m = String(url).match(/(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/)([A-Za-z0-9_-]{6,})/);
  return m ? `https://www.youtube.com/embed/${m[1]}?autoplay=1` : '';
}

export default function AstrologyLibrary({ onNavigate }) {
  const { user, role } = useAuth();
  const { lang } = useLang();
  const isTa = lang === 'ta';
  const tr = (en, ta) => (isTa ? ta : en);
  const canPublishVlog = role === 'astrologer' || role === 'company';

  const [category, setCategory] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [bookmarksOnly, setBookmarksOnly] = useState(false);
  const [bookmarks, setBookmarks] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('astrojit_library_bookmarks') || '[]');
    } catch {
      return [];
    }
  });
  const [todayPanchang, setTodayPanchang] = useState(null);
  const [copiedSankalpam, setCopiedSankalpam] = useState(false);

  const [customBooks, setCustomBooks] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('astrojit_library_custom_books') || '[]');
    } catch {
      return [];
    }
  });
  const [customVideos, setCustomVideos] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('astrojit_library_custom_videos') || '[]');
    } catch {
      return [];
    }
  });
  const [showAddBook, setShowAddBook] = useState(false);
  const [showAddVideo, setShowAddVideo] = useState(false);
  const [newBook, setNewBook] = useState({ title: '', author: '', url: '', summary: '' });
  const [newVideo, setNewVideo] = useState({ title: '', speaker: '', url: '', duration: '' });
  const [activeBook, setActiveBook] = useState(null);
  const [activeVideo, setActiveVideo] = useState(null);

  // Shared Astrologer Vlogs / Videos / Insights state (persisted in backend)
  const [vlogs, setVlogs] = useState([]);
  const [vlogsLoading, setVlogsLoading] = useState(false);
  const [vlogFilter, setVlogFilter] = useState('all');
  const [showPostVlog, setShowPostVlog] = useState(false);
  const [postingVlog, setPostingVlog] = useState(false);
  const [vlogForm, setVlogForm] = useState({
    title: '',
    titleTa: '',
    postType: 'video',
    category: 'rasi_palan',
    language: 'Both',
    videoUrl: '',
    duration: '',
    description: '',
  });
  const [vlogVideoFile, setVlogVideoFile] = useState(null);
  const [vlogVideoPreview, setVlogVideoPreview] = useState('');

  const handleVideoFileSelect = (file) => {
    if (!file) return;
    if (file.size > 100 * 1024 * 1024) {
      alert(tr('Video file must be under 100 MB.', 'வீடியோ கோப்பு 100 MB-க்குள் இருக்க வேண்டும்.'));
      return;
    }
    if (vlogVideoPreview) URL.revokeObjectURL(vlogVideoPreview);
    const previewUrl = URL.createObjectURL(file);
    setVlogVideoFile(file);
    setVlogVideoPreview(previewUrl);
  };

  useEffect(() => {
    setVlogsLoading(true);
    API.getVlogs()
      .then((res) => setVlogs(res?.vlogs || []))
      .catch(() => {})
      .finally(() => setVlogsLoading(false));
  }, []);

  const handlePublishVlog = async (e) => {
    e.preventDefault();
    if (!vlogForm.title.trim() || !vlogForm.description.trim()) return;
    if (vlogForm.postType === 'video' && !vlogVideoFile) {
      alert(tr('Please upload a video file (MP4, WebM, MOV).', 'தயவுசெய்து வீடியோ கோப்பைப் பதிவேற்றவும்.'));
      return;
    }
    setPostingVlog(true);
    try {
      let uploadedUrl = '';
      if (vlogForm.postType === 'video' && vlogVideoFile) {
        const upRes = await API.uploadVlogVideo(vlogVideoFile);
        uploadedUrl = upRes.videoUrl;
      }
      const res = await API.createVlog({ ...vlogForm, videoUrl: uploadedUrl });
      if (res?.vlog) {
        setVlogs((prev) => [res.vlog, ...prev]);
        if (vlogVideoPreview) URL.revokeObjectURL(vlogVideoPreview);
        setVlogVideoFile(null);
        setVlogVideoPreview('');
        setVlogForm({
          title: '',
          titleTa: '',
          postType: 'video',
          category: 'rasi_palan',
          language: 'Both',
          videoUrl: '',
          duration: '',
          description: '',
        });
        setShowPostVlog(false);
      }
    } catch (err) {
      alert(err.message || 'Failed to publish post');
    } finally {
      setPostingVlog(false);
    }
  };

  const handleLikeVlog = async (id) => {
    try {
      const res = await API.toggleVlogLike(id);
      if (res?.vlog) {
        setVlogs((prev) => prev.map((v) => (v.id === id ? res.vlog : v)));
      }
    } catch {}
  };

  const handleDeleteVlog = async (id) => {
    try {
      await API.deleteVlog(id);
      setVlogs((prev) => prev.filter((v) => v.id !== id));
    } catch {}
  };

  const handleAddBook = (e) => {
    e.preventDefault();
    if (!newBook.title.trim()) return;
    const item = {
      id: `custom-book-${Date.now()}`,
      isCustom: true,
      titleEn: newBook.title.trim(),
      titleTa: newBook.title.trim(),
      authorEn: newBook.author.trim() || 'Astrologer Note',
      authorTa: newBook.author.trim() || 'ஜோதிடர் குறிப்பு',
      pages: 'PDF / Custom',
      summaryEn: newBook.summary.trim() || 'Custom uploaded book / PDF reference.',
      summaryTa: newBook.summary.trim() || 'தனிப்பட்ட நூல் / PDF குறிப்பு.',
      url: newBook.url.trim(),
      notesEn: newBook.summary.trim(),
      notesTa: newBook.summary.trim(),
    };
    const next = [item, ...customBooks];
    setCustomBooks(next);
    localStorage.setItem('astrojit_library_custom_books', JSON.stringify(next));
    setNewBook({ title: '', author: '', url: '', summary: '' });
    setShowAddBook(false);
  };

  const handleDeleteCustomBook = (id) => {
    const next = customBooks.filter((b) => b.id !== id);
    setCustomBooks(next);
    localStorage.setItem('astrojit_library_custom_books', JSON.stringify(next));
  };

  const handleAddVideo = (e) => {
    e.preventDefault();
    if (!newVideo.title.trim() || !newVideo.url.trim()) return;
    const url = newVideo.url.trim();
    const item = {
      id: `custom-vid-${Date.now()}`,
      isCustom: true,
      titleEn: newVideo.title.trim(),
      titleTa: newVideo.title.trim(),
      speakerEn: newVideo.speaker.trim() || 'AstroJit Clinic',
      speakerTa: newVideo.speaker.trim() || 'ஆஸ்ட்ரோஜித்',
      duration: newVideo.duration.trim() || 'Video',
      summaryEn: 'Custom astrology video lesson.',
      summaryTa: 'தனிப்பட்ட ஜோதிட வீடியோ பாடம்.',
      url,
      embedUrl: toYoutubeEmbed(url),
    };
    const next = [item, ...customVideos];
    setCustomVideos(next);
    localStorage.setItem('astrojit_library_custom_videos', JSON.stringify(next));
    setNewVideo({ title: '', speaker: '', url: '', duration: '' });
    setShowAddVideo(false);
  };

  const handleDeleteCustomVideo = (id) => {
    const next = customVideos.filter((v) => v.id !== id);
    setCustomVideos(next);
    localStorage.setItem('astrojit_library_custom_videos', JSON.stringify(next));
  };

  useEffect(() => {
    const todayStr = new Date().toISOString().slice(0, 10);
    API.getPanchangam(todayStr, { lat: 13.0827, lon: 80.2707, utcOffset: 5.5, city: 'Chennai', reckoning: 'thirukanitha' })
      .then((res) => setTodayPanchang(res))
      .catch(() => {});
  }, []);

  const toggleBookmark = (id) => {
    setBookmarks((prev) => {
      const next = prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id];
      localStorage.setItem('astrojit_library_bookmarks', JSON.stringify(next));
      return next;
    });
  };

  const q = searchQuery.trim().toLowerCase();

  const filteredRasis = useMemo(() => {
    if (category !== 'all' && category !== 'basics') return [];
    if (!q) return RASI_REFERENCE;
    return RASI_REFERENCE.filter(
      (r) => r.en.toLowerCase().includes(q) || r.ta.includes(q) || r.lordEn.toLowerCase().includes(q) || r.lordTa.includes(q)
    );
  }, [category, q]);

  const filteredNakshatras = useMemo(() => {
    if (category !== 'all' && category !== 'basics') return [];
    if (!q) return NAKSHATRA_REFERENCE;
    return NAKSHATRA_REFERENCE.filter(
      (n) =>
        n.en.toLowerCase().includes(q) ||
        n.ta.includes(q) ||
        n.lordEn.toLowerCase().includes(q) ||
        n.lordTa.includes(q) ||
        n.syllablesEn.toLowerCase().includes(q) ||
        n.syllablesTa.includes(q)
    );
  }, [category, q]);

  const filteredGrahas = useMemo(() => {
    if (category !== 'all' && category !== 'grahas') return [];
    if (!q) return GRAHA_REFERENCE;
    return GRAHA_REFERENCE.filter(
      (g) =>
        g.nameEn.toLowerCase().includes(q) ||
        g.nameTa.includes(q) ||
        g.karakaEn.toLowerCase().includes(q) ||
        g.karakaTa.includes(q) ||
        g.templeEn.toLowerCase().includes(q) ||
        g.templeTa.includes(q)
    );
  }, [category, q]);

  const filteredVlogs = useMemo(() => {
    if (category !== 'all' && category !== 'vlogs') return [];
    return vlogs.filter((v) => {
      if (vlogFilter !== 'all' && v.category !== vlogFilter) return false;
      if (bookmarksOnly && !bookmarks.includes(v.id)) return false;
      if (!q) return true;
      return (
        (v.title || '').toLowerCase().includes(q) ||
        (v.titleTa || '').includes(q) ||
        (v.description || '').toLowerCase().includes(q) ||
        (v.authorName || '').toLowerCase().includes(q)
      );
    });
  }, [category, vlogs, vlogFilter, bookmarksOnly, bookmarks, q]);

  const filteredBooks = useMemo(() => {
    if (category !== 'all' && category !== 'books') return [];
    const list = [...customBooks, ...LIBRARY_BOOKS];
    return list.filter((b) => {
      if (bookmarksOnly && !bookmarks.includes(b.id)) return false;
      if (!q) return true;
      return (
        b.titleEn.toLowerCase().includes(q) ||
        b.titleTa.includes(q) ||
        b.authorEn.toLowerCase().includes(q) ||
        b.authorTa.includes(q) ||
        b.summaryEn.toLowerCase().includes(q) ||
        b.summaryTa.includes(q)
      );
    });
  }, [category, customBooks, bookmarksOnly, bookmarks, q]);

  const filteredVideos = useMemo(() => {
    if (category !== 'all' && category !== 'videos') return [];
    const list = [...customVideos, ...LIBRARY_VIDEOS];
    return list.filter((v) => {
      if (bookmarksOnly && !bookmarks.includes(v.id)) return false;
      if (!q) return true;
      return (
        v.titleEn.toLowerCase().includes(q) ||
        v.titleTa.includes(q) ||
        v.speakerEn.toLowerCase().includes(q) ||
        v.speakerTa.includes(q) ||
        v.summaryEn.toLowerCase().includes(q) ||
        v.summaryTa.includes(q)
      );
    });
  }, [category, customVideos, bookmarksOnly, bookmarks, q]);

  const filteredArticles = useMemo(() => {
    return LIBRARY_ARTICLES.filter((a) => {
      if (category !== 'all' && a.category !== category) return false;
      if (bookmarksOnly && !bookmarks.includes(a.id)) return false;
      if (!q) return true;
      return (
        a.titleEn.toLowerCase().includes(q) ||
        a.titleTa.includes(q) ||
        a.summaryEn.toLowerCase().includes(q) ||
        a.summaryTa.includes(q) ||
        a.contentEn.toLowerCase().includes(q) ||
        a.contentTa.includes(q) ||
        a.tags.some((t) => t.includes(q))
      );
    });
  }, [category, bookmarksOnly, bookmarks, q]);

  const sankalpamText = useMemo(() => {
    if (!todayPanchang) return '';
    const tithi = todayPanchang?.tithi?.name || 'Shukla/Krishna Tithi';
    const nak = todayPanchang?.nakshatra?.name || 'Nakshatra';
    const vaar = todayPanchang?.vaara?.name || 'Vaara';
    const yoga = todayPanchang?.yoga?.name || 'Yoga';
    const karana = todayPanchang?.karana?.name || 'Karana';
    const samvat = todayPanchang?.astronomicalData?.vikramSamvat || '2083';
    if (isTa) {
      return `சுப சோபன முஹூர்த்தே ஆத்ய பிரம்மண: த்விதீய பரார்த்தே ஸ்வேத வராஹ கல்பே வைவஸ்வத மன்வந்தரே அஷ்டாவிம்சதிதமே கலியுகே பிரபவாதி சஷ்டி சம்வத்ஸராணாம் மத்யே (விக்கிரம சம்வத் ${samvat}) ... ${vaar} சுப வாஸரே, ${tithi} புண்ய திதௌ, ${nak} சுப நட்சத்திரே, ${yoga} சுப யோகே, ${karana} கரணே ஏவங்குண விசேஷண விசிஷ்டாயாம் சுப திதௌ மம ஆத்மந: சுபமஸ்து ||`;
    }
    return `Subha Sobhana Muhurte Adya Brahmanah Dwitiya Parardhe Sweta Varaha Kalpe Vaivaswata Manvantare Kaliyuge Prathama Pade (Vikram Samvat ${samvat}), ${vaar}, ${tithi} Punya Tithau, ${nak} Subha Nakshatre, ${yoga} Subha Yoge, ${karana} Karane, Evanguna Viseshana Visishtayam Subha Tithau...`;
  }, [todayPanchang, isTa]);

  const handleCopySankalpam = () => {
    if (!sankalpamText) return;
    navigator.clipboard?.writeText(sankalpamText);
    setCopiedSankalpam(true);
    setTimeout(() => setCopiedSankalpam(false), 1800);
  };

  const handleShareArticle = (art) => {
    const text = `*AstroJit Vedic Library*\n\n*${isTa ? art.titleTa : art.titleEn}*\n${isTa ? art.contentTa : art.contentEn}`;
    window.open(`https://api.whatsapp.com/send?text=${encodeURIComponent(text)}`, '_blank');
  };

  return (
    <div id="printable-astrology-library" className="space-y-5">
      {/* Header & Search */}
      <div className="bg-white dark:bg-[#1E1815] border border-amber-200/80 dark:border-stone-700 rounded-2xl p-4 sm:p-5 shadow-xs space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-100 dark:bg-amber-950/50 text-[#7A1A22] dark:text-amber-300 border border-amber-200 dark:border-amber-800/50">
              <BookOpen className="w-3.5 h-3.5" />
              {tr('Vedic & Tamil Astrology Knowledge Base', 'வேத & தமிழ் ஜோதிட நூலகம்')}
            </span>
            <h2 className="mt-1.5 text-lg sm:text-xl font-black text-slate-900 dark:text-stone-100">
              {tr('AstroJit Reference Library', 'ஆஸ்ட்ரோஜித் ஜோதிட நூலகம்')}
            </h2>
            <p className="text-xs text-slate-500 dark:text-stone-400">
              {tr(
                'Rasis, 27 Nakshatras & Naming Syllables, Navagrahas, Porutham Rules, Yogas, Remedies & Daily Sankalpam.',
                'ராசிகள், 27 நட்சத்திரங்கள் & பெயர் எழுத்துக்கள், நவக்கிரகங்கள், பொருத்த விதிகள், யோகங்கள், பரிகாரம் & தினசரி சங்கல்பம்.'
              )}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 no-print">
            <button
              type="button"
              onClick={() => setBookmarksOnly((b) => !b)}
              className={`px-3 py-2 rounded-xl text-xs font-bold border flex items-center gap-1.5 cursor-pointer ${
                bookmarksOnly
                  ? 'bg-amber-600 text-white border-amber-600'
                  : 'bg-slate-50 dark:bg-stone-900 text-slate-700 dark:text-stone-300 border-slate-200 dark:border-stone-700'
              }`}
            >
              <Bookmark className="w-3.5 h-3.5" />
              <span>{tr(`Saved (${bookmarks.length})`, `சேமித்தவை (${bookmarks.length})`)}</span>
            </button>
          </div>
        </div>

        {/* Search + Category Pills */}
        <div className="flex flex-col md:flex-row gap-3 items-stretch md:items-center no-print">
          <div className="relative md:w-72 shrink-0">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={tr('Search star, rasi, yoga, dosha, mantra...', 'நட்சத்திரம், ராசி, யோகம், தோஷம் தேடு...')}
              className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-300 dark:border-stone-600 bg-slate-50 dark:bg-[#16110E] text-xs font-medium text-slate-900 dark:text-stone-100 focus:outline-none focus:border-[#7A1A22]"
            />
          </div>

          <div className="flex flex-wrap gap-1.5">
            {LIBRARY_CATEGORIES.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => setCategory(c.id)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-colors cursor-pointer flex items-center gap-1 ${
                  category === c.id
                    ? 'bg-[#7A1A22] text-white border-[#7A1A22]'
                    : 'bg-slate-50 dark:bg-stone-900 text-slate-700 dark:text-stone-300 border-slate-200 dark:border-stone-700 hover:bg-amber-50 dark:hover:bg-stone-800'
                }`}
              >
                <span>{c.icon}</span>
                <span>{isTa ? c.ta : c.en}</span>
              </button>
            ))}
          </div>
        </div>
      </div>

      <AdBannerSlot placement="library" />

      {/* Live Auto-Sankalpam Card */}
      {(category === 'all' || category === 'mantras') && sankalpamText && (
        <div className="bg-gradient-to-r from-amber-50 via-white to-rose-50/70 dark:from-amber-950/35 dark:via-[#1E1815] dark:to-rose-950/25 border border-amber-300 dark:border-amber-800/60 rounded-2xl p-4 shadow-2xs space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-xs sm:text-sm font-black text-[#7A1A22] dark:text-amber-300 flex items-center gap-1.5">
              <Sparkles className="w-4 h-4 text-amber-600" />
              <span>{tr("Today's Auto-Generated Daily Sankalpam", 'இன்றைய தினசரி சுப சங்கல்பம் (தானியங்கி)')}</span>
            </h3>
            <button
              type="button"
              onClick={handleCopySankalpam}
              className="px-2.5 py-1 rounded-lg bg-white dark:bg-stone-900 border border-amber-300 dark:border-stone-700 text-[11px] font-bold text-[#7A1A22] dark:text-amber-300 flex items-center gap-1 cursor-pointer no-print"
            >
              {copiedSankalpam ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copiedSankalpam ? tr('Copied', 'நகலெடுக்கப்பட்டது') : tr('Copy', 'நகலெடு')}</span>
            </button>
          </div>
          <p className="text-xs text-slate-800 dark:text-stone-200 leading-relaxed font-medium">
            {sankalpamText}
          </p>
        </div>
      )}

      {/* ASTROLOGER VLOGS, VIDEOS & INSIGHTS FEED */}
      {(category === 'all' || category === 'vlogs') && (
        <div className="bg-white dark:bg-[#1E1815] border border-amber-200/80 dark:border-stone-700 rounded-2xl p-4 shadow-2xs space-y-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-amber-100 dark:border-stone-800 pb-2.5">
            <div>
              <h3 className="text-sm font-black text-[#7A1A22] dark:text-amber-300 flex items-center gap-2">
                <Video className="w-4 h-4 text-amber-600" />
                <span>{tr('Astrologer Vlogs, Videos & Insights', 'ஜோதிடர் வீடியோ பதிவுகள் & விளக்கங்கள்')}</span>
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-stone-400">
                {tr(
                  'Verified AstroJit astrologers share Rasi Palan, Peyarchi updates, Porutham tips & spiritual guidance.',
                  'ஆஸ்ட்ரோஜித் ஜோதிடர்களின் ராசி பலன், பெயர்ச்சி, பொருத்தம் & ஆன்மீகப் பதிவுகள்.'
                )}
              </p>
            </div>

            {canPublishVlog && (
              <button
                type="button"
                onClick={() => setShowPostVlog((s) => !s)}
                className="px-3.5 py-1.5 rounded-xl bg-[#7A1A22] hover:bg-[#5E1219] text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer shadow-xs no-print"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>{tr('Post Vlog / Video / Insight', 'புதிய வீடியோ / பதிவு வெளியிடு')}</span>
              </button>
            )}
          </div>

          {/* Vlog Sub-Filter Pills */}
          <div className="flex flex-wrap gap-1.5 no-print">
            {[
              { id: 'all', en: 'All Posts', ta: 'அனைத்தும்' },
              { id: 'rasi_palan', en: 'Rasi Palan', ta: 'ராசி பலன்' },
              { id: 'peyarchi', en: 'Peyarchi / Transit', ta: 'பெயர்ச்சி' },
              { id: 'porutham', en: 'Marriage & Porutham', ta: 'திருமணப் பொருத்தம்' },
              { id: 'panchangam', en: 'Panchangam & Muhurtham', ta: 'பஞ்சாங்கம்' },
              { id: 'vastu', en: 'Vastu & Pariharam', ta: 'வாஸ்து & பரிகாரம்' },
            ].map((vf) => (
              <button
                key={vf.id}
                type="button"
                onClick={() => setVlogFilter(vf.id)}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border cursor-pointer ${
                  vlogFilter === vf.id
                    ? 'bg-amber-600 text-white border-amber-600'
                    : 'bg-slate-50 dark:bg-stone-900 text-slate-600 dark:text-stone-300 border-slate-200 dark:border-stone-700'
                }`}
              >
                {isTa ? vf.ta : vf.en}
              </button>
            ))}
          </div>

          {/* Astrologer Publish Studio Form */}
          {canPublishVlog && showPostVlog && (
            <form onSubmit={handlePublishVlog} className="p-4 sm:p-5 rounded-2xl bg-gradient-to-br from-amber-50/90 via-white to-rose-50/50 dark:from-stone-900 dark:via-[#1B1512] dark:to-stone-900 border-2 border-amber-300/80 dark:border-amber-800/50 space-y-4 text-xs shadow-sm no-print">
              <div className="flex items-center justify-between border-b border-amber-200/80 dark:border-stone-800 pb-2.5">
                <div className="flex items-center gap-2">
                  <span className="p-1.5 rounded-lg bg-[#7A1A22] text-white">
                    <Film className="w-4 h-4" />
                  </span>
                  <div>
                    <div className="font-black text-sm text-[#7A1A22] dark:text-amber-300">
                      {tr('Astrologer Vlog & Insight Studio', 'ஜோதிடர் வீடியோ & பதிவு ஸ்டுடியோ')}
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-stone-400">
                      {tr('Upload a video file directly from your device or publish a written prediction.', 'உங்கள் சாதனத்திலிருந்து நேரடியாக வீடியோ பதிவேற்றவும் அல்லது கட்டுரை வெளியிடவும்.')}
                    </div>
                  </div>
                </div>
                <button type="button" onClick={() => setShowPostVlog(false)} className="p-1 text-slate-400 hover:text-slate-700 cursor-pointer">
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="block text-[11px] font-bold text-slate-700 dark:text-stone-300">{tr('Title (English) *', 'தலைப்பு (English) *')}</label>
                  <input
                    type="text"
                    required
                    value={vlogForm.title}
                    onChange={(e) => setVlogForm({ ...vlogForm, title: e.target.value })}
                    placeholder={tr('e.g. Guru Peyarchi 2026 Predictions', 'எ.கா. குரு பெயர்ச்சி 2026 பலன்கள்')}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-stone-600 bg-white dark:bg-[#16110E] focus:outline-none focus:border-[#7A1A22]"
                  />
                </div>
                <div className="space-y-1">
                  <label className="block text-[11px] font-bold text-slate-700 dark:text-stone-300">{tr('Title (Tamil - Optional)', 'தலைப்பு (தமிழ் - விருப்பம்)')}</label>
                  <input
                    type="text"
                    value={vlogForm.titleTa}
                    onChange={(e) => setVlogForm({ ...vlogForm, titleTa: e.target.value })}
                    placeholder={tr('e.g. குரு பெயர்ச்சி 2026 சிறப்பு பலன்கள்', 'தமிழ் தலைப்பு')}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-stone-600 bg-white dark:bg-[#16110E] focus:outline-none focus:border-[#7A1A22]"
                  />
                </div>
                <div className="space-y-1">
                  <label className="block text-[11px] font-bold text-slate-700 dark:text-stone-300">{tr('Post Format', 'பதிவு வகை')}</label>
                  <select
                    value={vlogForm.postType}
                    onChange={(e) => setVlogForm({ ...vlogForm, postType: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-stone-600 bg-white dark:bg-[#16110E] cursor-pointer"
                  >
                    <option value="video">{tr('Video Vlog (Upload File)', 'வீடியோ பதிவு (கோப்பு பதிவேற்றம்)')}</option>
                    <option value="article">{tr('Written Insight / Article', 'கட்டுரை / விளக்கப் பதிவு')}</option>
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="block text-[11px] font-bold text-slate-700 dark:text-stone-300">{tr('Topic Category', 'தலைப்பு பிரிவு')}</label>
                  <select
                    value={vlogForm.category}
                    onChange={(e) => setVlogForm({ ...vlogForm, category: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-stone-600 bg-white dark:bg-[#16110E] cursor-pointer"
                  >
                    <option value="rasi_palan">{tr('Rasi Palan', 'ராசி பலன்')}</option>
                    <option value="peyarchi">{tr('Peyarchi / Transit', 'பெயர்ச்சி பலன்')}</option>
                    <option value="porutham">{tr('Marriage & Porutham', 'திருமணப் பொருத்தம்')}</option>
                    <option value="panchangam">{tr('Panchangam & Muhurtham', 'பஞ்சாங்கம் & முகூர்த்தம்')}</option>
                    <option value="vastu">{tr('Vastu & Pariharam', 'வாஸ்து & பரிகாரம்')}</option>
                  </select>
                </div>

                {vlogForm.postType === 'video' && (
                  <div className="sm:col-span-2 space-y-2">
                    <label className="block text-[11px] font-bold text-slate-700 dark:text-stone-300">
                      {tr('Upload Video File (MP4, WebM, MOV · Max 100 MB) *', 'வீடியோ கோப்பைப் பதிவேற்றவும் (MP4, WebM, MOV · அதிகபட்சம் 100 MB) *')}
                    </label>
                    {!vlogVideoFile ? (
                      <label className="flex flex-col items-center justify-center gap-1.5 p-5 rounded-xl border-2 border-dashed border-amber-400 dark:border-amber-700 bg-white/80 dark:bg-[#16110E] hover:bg-amber-50/70 dark:hover:bg-stone-800/60 cursor-pointer transition-colors">
                        <Upload className="w-6 h-6 text-[#7A1A22] dark:text-amber-300" />
                        <span className="font-bold text-[#7A1A22] dark:text-amber-300">
                          {tr('Click to select a video from your computer / phone', 'கணினி / மொபைலிலிருந்து வீடியோவைத் தேர்ந்தெடுக்கவும்')}
                        </span>
                        <span className="text-[11px] text-slate-500">MP4, WebM, MOV, OGG</span>
                        <input
                          type="file"
                          accept="video/mp4,video/webm,video/ogg,video/quicktime"
                          className="hidden"
                          onChange={(e) => handleVideoFileSelect(e.target.files?.[0])}
                        />
                      </label>
                    ) : (
                      <div className="p-3 rounded-xl bg-white dark:bg-[#16110E] border border-emerald-300 dark:border-emerald-800 space-y-2">
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2 min-w-0">
                            <Film className="w-4 h-4 text-emerald-600 shrink-0" />
                            <span className="font-bold text-slate-800 dark:text-stone-200 truncate">{vlogVideoFile.name}</span>
                            <span className="text-[11px] font-mono text-slate-500 shrink-0">
                              ({(vlogVideoFile.size / (1024 * 1024)).toFixed(1)} MB{vlogForm.duration ? ` · ${vlogForm.duration}` : ''})
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              if (vlogVideoPreview) URL.revokeObjectURL(vlogVideoPreview);
                              setVlogVideoFile(null);
                              setVlogVideoPreview('');
                              setVlogForm((f) => ({ ...f, duration: '' }));
                            }}
                            className="text-rose-600 hover:underline font-bold text-[11px] cursor-pointer shrink-0"
                          >
                            {tr('Remove', 'நீக்கு')}
                          </button>
                        </div>
                        {vlogVideoPreview && (
                          <video
                            src={vlogVideoPreview}
                            controls
                            className="w-full max-h-56 rounded-lg bg-black"
                            onLoadedMetadata={(e) => {
                              const secs = Math.round(e.currentTarget.duration || 0);
                              if (secs > 0) {
                                const mm = String(Math.floor(secs / 60)).padStart(2, '0');
                                const ss = String(secs % 60).padStart(2, '0');
                                setVlogForm((f) => ({ ...f, duration: `${mm}:${ss}` }));
                              }
                            }}
                          />
                        )}
                      </div>
                    )}
                  </div>
                )}

                <div className="sm:col-span-2 space-y-1">
                  <label className="block text-[11px] font-bold text-slate-700 dark:text-stone-300">{tr('Detailed Description / Notes *', 'விரிவான விளக்கம் / குறிப்புகள் *')}</label>
                  <textarea
                    rows={3}
                    required
                    value={vlogForm.description}
                    onChange={(e) => setVlogForm({ ...vlogForm, description: e.target.value })}
                    placeholder={tr('Write key points, remedies, or timing details for clients...', 'முக்கியப் பலன்கள், பரிகாரம் மற்றும் நேர விவரங்களை எழுதவும்...')}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-stone-600 bg-white dark:bg-[#16110E] focus:outline-none focus:border-[#7A1A22]"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-1">
                <button type="button" onClick={() => setShowPostVlog(false)} className="px-4 py-2 rounded-xl border border-slate-300 dark:border-stone-700 text-slate-600 dark:text-stone-300 font-bold cursor-pointer">
                  {tr('Cancel', 'ரத்து')}
                </button>
                <button type="submit" disabled={postingVlog} className="px-5 py-2 rounded-xl bg-[#7A1A22] hover:bg-[#5E1219] text-white font-bold cursor-pointer disabled:opacity-50 flex items-center gap-2 shadow-xs">
                  {postingVlog && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>{postingVlog ? tr('Uploading & Publishing...', 'பதிவேற்றி வெளியிடுகிறது...') : tr('Publish Post', 'வெளியிடு')}</span>
                </button>
              </div>
            </form>
          )}

          {vlogsLoading ? (
            <p className="text-xs text-slate-500 py-3">{tr('Loading astrologer vlogs...', 'பதிவுகள் ஏற்றப்படுகின்றன...')}</p>
          ) : filteredVlogs.length === 0 ? (
            <div className="p-6 rounded-2xl bg-amber-50/40 dark:bg-stone-900/40 border border-dashed border-amber-300 dark:border-stone-700 text-center space-y-1.5">
              <Video className="w-7 h-7 text-amber-600/70 mx-auto" />
              <div className="text-xs font-bold text-slate-700 dark:text-stone-300">
                {canPublishVlog
                  ? tr('No astrologer vlogs published yet.', 'இதுவரை ஜோதிடர் பதிவுகள் எதுவும் இல்லை.')
                  : tr('No astrologer vlogs published yet.', 'விரைவில் ஜோதிடர்களின் வீடியோ & பதிவுகள் இங்கே வெளியிடப்படும்.')}
              </div>
              {canPublishVlog && (
                <div className="text-[11px] text-slate-500">
                  {tr('Click "+ Post Vlog / Video / Insight" above to upload your first video or article.', 'உங்கள் முதல் வீடியோ அல்லது பதிவை வெளியிட மேலே உள்ள பொத்தானை அழுத்தவும்.')}
                </div>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {filteredVlogs.map((v) => {
                const isSaved = bookmarks.includes(v.id);
                const isLiked = Array.isArray(v.likedBy) && user?.id && v.likedBy.includes(user.id);
                const canDelete = role === 'company' || (user?.id && v.authorId === user.id);
                const authorInitial = (v.authorName || 'A').charAt(0).toUpperCase();
                return (
                  <div key={v.id} className="rounded-2xl border border-amber-200/90 dark:border-stone-700 bg-white dark:bg-[#191411] overflow-hidden shadow-xs hover:shadow-md transition-shadow flex flex-col justify-between">
                    {v.videoUrl && (
                      <div className="relative aspect-video bg-black border-b border-amber-100 dark:border-stone-800">
                        <video
                          src={v.videoUrl}
                          controls
                          preload="metadata"
                          className="w-full h-full object-contain bg-black"
                        />
                        {v.duration && (
                          <span className="absolute top-2 right-2 px-2 py-0.5 rounded bg-black/75 text-white font-mono text-[10px] font-bold pointer-events-none">
                            {v.duration}
                          </span>
                        )}
                      </div>
                    )}

                    <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                      <div className="space-y-2">
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex items-center gap-2 min-w-0">
                            <span className="w-7 h-7 rounded-full bg-gradient-to-br from-[#7A1A22] to-amber-700 text-white text-xs font-black flex items-center justify-center shrink-0">
                              {authorInitial}
                            </span>
                            <div className="min-w-0">
                              <div className="text-xs font-bold text-slate-800 dark:text-stone-200 truncate">{v.authorName}</div>
                              <div className="text-[10px] text-slate-500">{new Date(v.createdAt).toLocaleDateString()}</div>
                            </div>
                          </div>

                          <div className="flex items-center gap-1 shrink-0 no-print">
                            <span className="px-2 py-0.5 rounded-full bg-amber-100 dark:bg-amber-950/60 text-[#7A1A22] dark:text-amber-300 text-[10px] font-bold">
                              {v.category.replace('_', ' ')}
                            </span>
                            {canDelete && (
                              <button type="button" onClick={() => handleDeleteVlog(v.id)} className="p-1 rounded-lg border border-rose-200 text-rose-600 hover:bg-rose-50 cursor-pointer">
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => toggleBookmark(v.id)}
                              className={`p-1 rounded-lg border cursor-pointer ${
                                isSaved ? 'bg-amber-100 border-amber-400 text-amber-800' : 'bg-white dark:bg-stone-900 border-slate-200 dark:border-stone-700 text-slate-400'
                              }`}
                            >
                              <Bookmark className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>

                        <h4 className="text-sm font-black text-[#7A1A22] dark:text-amber-300 leading-snug">
                          {isTa ? (v.titleTa || v.title) : v.title}
                        </h4>
                        <p className="text-xs text-slate-600 dark:text-stone-300 leading-relaxed whitespace-pre-line">
                          {isTa ? (v.descriptionTa || v.description) : v.description}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2 pt-2.5 border-t border-amber-100 dark:border-stone-800 no-print">
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => handleLikeVlog(v.id)}
                            className={`px-2.5 py-1 rounded-lg border text-[11px] font-bold flex items-center gap-1 cursor-pointer ${
                              isLiked ? 'bg-rose-100 border-rose-300 text-rose-700' : 'bg-slate-50 dark:bg-stone-900 border-slate-200 dark:border-stone-700 text-slate-600 dark:text-stone-300'
                            }`}
                          >
                            <Heart className="w-3 h-3" />
                            <span>{v.likes || 0}</span>
                          </button>
                          {v.videoUrl && (
                            <button
                              type="button"
                              onClick={() => setActiveVideo({ titleEn: v.title, titleTa: v.titleTa || v.title, rawUrl: v.videoUrl })}
                              className="px-2.5 py-1 rounded-lg bg-amber-50 dark:bg-stone-800 border border-amber-200 dark:border-stone-700 text-[#7A1A22] dark:text-amber-300 text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                            >
                              <PlayCircle className="w-3.5 h-3.5" />
                              <span>{tr('Expand', 'பெரிதாக்கு')}</span>
                            </button>
                          )}
                        </div>

                        {role === 'client' && onNavigate && (
                          <button
                            type="button"
                            onClick={() => onNavigate('appointments')}
                            className="px-2.5 py-1 rounded-lg bg-[#7A1A22] hover:bg-[#5E1219] text-white text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                          >
                            <Calendar className="w-3 h-3" />
                            <span>{tr('Book Consultation', 'ஆலோசனை முன்பதிவு')}</span>
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* BOOKS & CLASSICAL TEXTS SECTION */}
      {(category === 'all' || category === 'books') && (
        <div className="bg-white dark:bg-[#1E1815] border border-amber-200/80 dark:border-stone-700 rounded-2xl p-4 shadow-2xs space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-amber-100 dark:border-stone-800 pb-2.5">
            <h3 className="text-sm font-black text-[#7A1A22] dark:text-amber-300 flex items-center gap-2">
              <BookOpen className="w-4 h-4 text-amber-600" />
              <span>{tr('Classical Astrology Books & PDFs', 'ஜோதிட மூல நூல்கள் & PDF புத்தகங்கள்')}</span>
            </h3>
            <button
              type="button"
              onClick={() => setShowAddBook((s) => !s)}
              className="px-3 py-1.5 rounded-xl bg-amber-100 dark:bg-amber-950/60 hover:bg-amber-200 text-[#7A1A22] dark:text-amber-300 border border-amber-300 dark:border-amber-800 text-xs font-bold flex items-center gap-1 cursor-pointer no-print"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{tr('Add Book / PDF', 'புத்தகம் சேர்')}</span>
            </button>
          </div>

          {showAddBook && (
            <form onSubmit={handleAddBook} className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 p-3 rounded-xl bg-amber-50/60 dark:bg-stone-900 border border-amber-200 dark:border-stone-700 text-xs no-print">
              <input
                type="text"
                required
                value={newBook.title}
                onChange={(e) => setNewBook({ ...newBook, title: e.target.value })}
                placeholder={tr('Book / PDF Title *', 'புத்தகத்தின் பெயர் *')}
                className="px-3 py-2 rounded-lg border border-slate-300 dark:border-stone-600 bg-white dark:bg-[#16110E]"
              />
              <input
                type="text"
                value={newBook.author}
                onChange={(e) => setNewBook({ ...newBook, author: e.target.value })}
                placeholder={tr('Author / Source', 'ஆசிரியர் பெயர்')}
                className="px-3 py-2 rounded-lg border border-slate-300 dark:border-stone-600 bg-white dark:bg-[#16110E]"
              />
              <input
                type="url"
                value={newBook.url}
                onChange={(e) => setNewBook({ ...newBook, url: e.target.value })}
                placeholder={tr('PDF / Book URL (optional)', 'PDF இணைய முகவரி (விருப்பம்)')}
                className="px-3 py-2 rounded-lg border border-slate-300 dark:border-stone-600 bg-white dark:bg-[#16110E]"
              />
              <input
                type="text"
                value={newBook.summary}
                onChange={(e) => setNewBook({ ...newBook, summary: e.target.value })}
                placeholder={tr('Summary / Notes', 'சுருக்கம் / குறிப்புகள்')}
                className="px-3 py-2 rounded-lg border border-slate-300 dark:border-stone-600 bg-white dark:bg-[#16110E]"
              />
              <div className="sm:col-span-2 flex justify-end gap-2">
                <button type="button" onClick={() => setShowAddBook(false)} className="px-3 py-1.5 rounded-lg border border-slate-300 text-slate-600 font-bold cursor-pointer">
                  {tr('Cancel', 'ரத்து')}
                </button>
                <button type="submit" className="px-3.5 py-1.5 rounded-lg bg-[#7A1A22] text-white font-bold cursor-pointer">
                  {tr('Save Book', 'சேமி')}
                </button>
              </div>
            </form>
          )}

          {filteredBooks.length === 0 ? (
            <p className="text-xs text-slate-500 italic py-2">{tr('No books match this filter.', 'பொருத்தமான நூல்கள் இல்லை.')}</p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {filteredBooks.map((book) => {
                const isSaved = bookmarks.includes(book.id);
                return (
                  <div key={book.id} className="p-3.5 rounded-xl border border-amber-200/80 dark:border-stone-700 bg-amber-50/35 dark:bg-stone-900/50 flex flex-col justify-between gap-2.5">
                    <div className="space-y-1">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded bg-amber-100 dark:bg-amber-950/60 text-amber-900 dark:text-amber-300">
                            {book.pages}
                          </span>
                          <h4 className="text-sm font-black text-[#7A1A22] dark:text-amber-300 mt-1">
                            {isTa ? book.titleTa : book.titleEn}
                          </h4>
                          <p className="text-[11px] font-semibold text-slate-600 dark:text-stone-400">
                            {tr('By:', 'ஆசிரியர்:')} {isTa ? book.authorTa : book.authorEn}
                          </p>
                        </div>
                        <div className="flex items-center gap-1 no-print">
                          {book.isCustom && (
                            <button
                              type="button"
                              onClick={() => handleDeleteCustomBook(book.id)}
                              className="p-1.5 rounded-lg border border-rose-200 text-rose-600 hover:bg-rose-50 cursor-pointer"
                              title={tr('Remove', 'நீக்கு')}
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => toggleBookmark(book.id)}
                            className={`p-1.5 rounded-lg border cursor-pointer ${
                              isSaved ? 'bg-amber-100 border-amber-400 text-amber-800' : 'bg-white dark:bg-stone-900 border-slate-200 dark:border-stone-700 text-slate-400'
                            }`}
                          >
                            <Bookmark className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                      <p className="text-xs text-slate-700 dark:text-stone-300 leading-relaxed">
                        {isTa ? book.summaryTa : book.summaryEn}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-amber-200/60 dark:border-stone-800 no-print">
                      <button
                        type="button"
                        onClick={() => setActiveBook(book)}
                        className="px-3 py-1.5 rounded-lg bg-[#7A1A22] hover:bg-[#5E1219] text-white text-[11px] font-bold flex items-center gap-1.5 cursor-pointer"
                      >
                        <BookOpen className="w-3.5 h-3.5" />
                        <span>{book.isProtectedBook ? tr('Read Book (In-Portal)', 'நூலைப் படி (தளத்திற்குள்)') : tr('Read Notes', 'குறிப்புகளைப் படி')}</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* VIDEO LESSONS SECTION */}
      {(category === 'all' || category === 'videos') && (
        <div className="bg-white dark:bg-[#1E1815] border border-amber-200/80 dark:border-stone-700 rounded-2xl p-4 shadow-2xs space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-amber-100 dark:border-stone-800 pb-2.5">
            <h3 className="text-sm font-black text-[#7A1A22] dark:text-amber-300 flex items-center gap-2">
              <Video className="w-4 h-4 text-amber-600" />
              <span>{tr('Astrology & Panchangam Video Lessons', 'ஜோதிட & பஞ்சாங்க வீடியோ பாடங்கள்')}</span>
            </h3>
            <button
              type="button"
              onClick={() => setShowAddVideo((s) => !s)}
              className="px-3 py-1.5 rounded-xl bg-amber-100 dark:bg-amber-950/60 hover:bg-amber-200 text-[#7A1A22] dark:text-amber-300 border border-amber-300 dark:border-amber-800 text-xs font-bold flex items-center gap-1 cursor-pointer no-print"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{tr('Add Video', 'வீடியோ சேர்')}</span>
            </button>
          </div>

          {showAddVideo && (
            <form onSubmit={handleAddVideo} className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 p-3 rounded-xl bg-amber-50/60 dark:bg-stone-900 border border-amber-200 dark:border-stone-700 text-xs no-print">
              <input
                type="text"
                required
                value={newVideo.title}
                onChange={(e) => setNewVideo({ ...newVideo, title: e.target.value })}
                placeholder={tr('Video Title *', 'வீடியோ தலைப்பு *')}
                className="px-3 py-2 rounded-lg border border-slate-300 dark:border-stone-600 bg-white dark:bg-[#16110E]"
              />
              <input
                type="url"
                required
                value={newVideo.url}
                onChange={(e) => setNewVideo({ ...newVideo, url: e.target.value })}
                placeholder={tr('YouTube / Video URL *', 'YouTube / வீடியோ இணைப்பு *')}
                className="px-3 py-2 rounded-lg border border-slate-300 dark:border-stone-600 bg-white dark:bg-[#16110E]"
              />
              <input
                type="text"
                value={newVideo.speaker}
                onChange={(e) => setNewVideo({ ...newVideo, speaker: e.target.value })}
                placeholder={tr('Speaker / Channel', 'பேச்சாளர் / சேனல்')}
                className="px-3 py-2 rounded-lg border border-slate-300 dark:border-stone-600 bg-white dark:bg-[#16110E]"
              />
              <input
                type="text"
                value={newVideo.duration}
                onChange={(e) => setNewVideo({ ...newVideo, duration: e.target.value })}
                placeholder={tr('Duration (e.g. 15:30)', 'நேரம் (எ.கா. 15:30)')}
                className="px-3 py-2 rounded-lg border border-slate-300 dark:border-stone-600 bg-white dark:bg-[#16110E]"
              />
              <div className="sm:col-span-2 flex justify-end gap-2">
                <button type="button" onClick={() => setShowAddVideo(false)} className="px-3 py-1.5 rounded-lg border border-slate-300 text-slate-600 font-bold cursor-pointer">
                  {tr('Cancel', 'ரத்து')}
                </button>
                <button type="submit" className="px-3.5 py-1.5 rounded-lg bg-[#7A1A22] text-white font-bold cursor-pointer">
                  {tr('Save Video', 'சேமி')}
                </button>
              </div>
            </form>
          )}

          {filteredVideos.length === 0 ? (
            <p className="text-xs text-slate-500 italic py-2">{tr('No videos match this filter.', 'பொருத்தமான வீடியோக்கள் இல்லை.')}</p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {filteredVideos.map((vid) => {
                const isSaved = bookmarks.includes(vid.id);
                return (
                  <div key={vid.id} className="p-3.5 rounded-xl border border-amber-200/80 dark:border-stone-700 bg-slate-50/70 dark:bg-stone-900/50 flex flex-col justify-between gap-2.5">
                    <div className="space-y-1">
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-start gap-2.5">
                          <div className="w-10 h-10 rounded-xl bg-[#7A1A22] text-white flex items-center justify-center shrink-0 mt-0.5">
                            <PlayCircle className="w-5 h-5" />
                          </div>
                          <div>
                            <h4 className="text-sm font-black text-[#7A1A22] dark:text-amber-300">
                              {isTa ? vid.titleTa : vid.titleEn}
                            </h4>
                            <p className="text-[11px] font-semibold text-slate-600 dark:text-stone-400">
                              {isTa ? vid.speakerTa : vid.speakerEn} · <span className="font-mono">{vid.duration}</span>
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center gap-1 no-print">
                          {vid.isCustom && (
                            <button
                              type="button"
                              onClick={() => handleDeleteCustomVideo(vid.id)}
                              className="p-1.5 rounded-lg border border-rose-200 text-rose-600 hover:bg-rose-50 cursor-pointer"
                              title={tr('Remove', 'நீக்கு')}
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => toggleBookmark(vid.id)}
                            className={`p-1.5 rounded-lg border cursor-pointer ${
                              isSaved ? 'bg-amber-100 border-amber-400 text-amber-800' : 'bg-white dark:bg-stone-900 border-slate-200 dark:border-stone-700 text-slate-400'
                            }`}
                          >
                            <Bookmark className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                      <p className="text-xs text-slate-700 dark:text-stone-300 leading-relaxed">
                        {isTa ? vid.summaryTa : vid.summaryEn}
                      </p>
                    </div>

                    <div className="flex items-center justify-between pt-2 border-t border-slate-200/70 dark:border-stone-800 no-print">
                      {vid.embedUrl ? (
                        <button
                          type="button"
                          onClick={() => setActiveVideo(vid)}
                          className="px-3 py-1 rounded-lg bg-[#7A1A22] hover:bg-[#5E1219] text-white text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                        >
                          <PlayCircle className="w-3.5 h-3.5" />
                          <span>{tr('Play Video', 'வீடியோ பார்')}</span>
                        </button>
                      ) : (
                        <a
                          href={vid.url}
                          target="_blank"
                          rel="noreferrer"
                          className="px-3 py-1 rounded-lg bg-[#7A1A22] hover:bg-[#5E1219] text-white text-[11px] font-bold flex items-center gap-1"
                        >
                          <PlayCircle className="w-3.5 h-3.5" />
                          <span>{tr('Watch Video', 'வீடியோ பார்')}</span>
                        </a>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Articles & Rulebook Cards */}
      {filteredArticles.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          {filteredArticles.map((art) => {
            const isSaved = bookmarks.includes(art.id);
            return (
              <div
                key={art.id}
                className="bg-white dark:bg-[#1E1815] border border-amber-200/80 dark:border-stone-700 rounded-2xl p-4 shadow-2xs flex flex-col justify-between gap-3"
              >
                <div className="space-y-1.5">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="text-sm font-black text-[#7A1A22] dark:text-amber-300">
                      {isTa ? art.titleTa : art.titleEn}
                    </h3>
                    <button
                      type="button"
                      onClick={() => toggleBookmark(art.id)}
                      className={`p-1.5 rounded-lg border cursor-pointer shrink-0 no-print ${
                        isSaved
                          ? 'bg-amber-100 border-amber-400 text-amber-800'
                          : 'bg-slate-50 dark:bg-stone-900 border-slate-200 dark:border-stone-700 text-slate-400'
                      }`}
                      title={tr('Bookmark', 'சேமி')}
                    >
                      <Bookmark className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <p className="text-[11px] font-semibold text-amber-800 dark:text-amber-400">
                    {isTa ? art.summaryTa : art.summaryEn}
                  </p>
                  <p className="text-xs text-slate-700 dark:text-stone-300 leading-relaxed">
                    {isTa ? art.contentTa : art.contentEn}
                  </p>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-amber-100 dark:border-stone-800 no-print">
                  {onNavigate && art.actionTab ? (
                    <button
                      type="button"
                      onClick={() => onNavigate(art.actionTab)}
                      className="text-[11px] font-bold text-indigo-700 dark:text-indigo-300 hover:underline flex items-center gap-1 cursor-pointer"
                    >
                      <ExternalLink className="w-3 h-3" />
                      <span>{tr('Open in Tool', 'கருவியில் திற')}</span>
                    </button>
                  ) : <span />}
                  <button
                    type="button"
                    onClick={() => handleShareArticle(art)}
                    className="px-2.5 py-1 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800/50 text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                  >
                    <Share2 className="w-3 h-3" />
                    <span>WhatsApp</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* 12 Rasis Reference Table */}
      {filteredRasis.length > 0 && !bookmarksOnly && (
        <div className="bg-white dark:bg-[#1E1815] border border-amber-200/80 dark:border-stone-700 rounded-2xl overflow-hidden shadow-2xs">
          <div className="bg-amber-100/80 dark:bg-stone-800 px-4 py-2.5 font-black text-xs sm:text-sm text-[#7A1A22] dark:text-amber-300 border-b border-amber-200 dark:border-stone-700">
            {tr('12 Rasis (Zodiac Signs) — Lords, Elements, Directions & Gems', '12 ராசிகள் — அதிபதி, தத்துவம், திசை & ரத்தினம்')}
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs border-collapse">
              <thead>
                <tr className="bg-slate-50 dark:bg-stone-900 border-b border-slate-200 dark:border-stone-700 text-left font-bold">
                  <th className="px-3 py-2">#</th>
                  <th className="px-3 py-2">{tr('Rasi', 'ராசி')}</th>
                  <th className="px-3 py-2">{tr('Lord', 'அதிபதி')}</th>
                  <th className="px-3 py-2">{tr('Element', 'தத்துவம்')}</th>
                  <th className="px-3 py-2">{tr('Direction', 'திசை')}</th>
                  <th className="px-3 py-2">{tr('Gemstone', 'ரத்தினம்')}</th>
                  <th className="px-3 py-2">{tr('Lucky Color', 'நிறம்')}</th>
                </tr>
              </thead>
              <tbody>
                {filteredRasis.map((r) => (
                  <tr key={r.num} className="border-b border-slate-100 dark:border-stone-800 hover:bg-amber-50/40 dark:hover:bg-stone-800/40">
                    <td className="px-3 py-2 font-bold text-slate-500">{r.num}</td>
                    <td className="px-3 py-2 font-black text-[#7A1A22] dark:text-amber-300">{isTa ? r.ta : r.en}</td>
                    <td className="px-3 py-2 font-semibold">{isTa ? r.lordTa : r.lordEn}</td>
                    <td className="px-3 py-2">{isTa ? r.elemTa : r.elemEn}</td>
                    <td className="px-3 py-2">{isTa ? r.dirTa : r.dirEn}</td>
                    <td className="px-3 py-2">{isTa ? r.gemTa : r.gemEn}</td>
                    <td className="px-3 py-2">{isTa ? r.colorTa : r.colorEn}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 27 Nakshatras & Baby Naming Syllables Table */}
      {filteredNakshatras.length > 0 && !bookmarksOnly && (
        <div className="bg-white dark:bg-[#1E1815] border border-amber-200/80 dark:border-stone-700 rounded-2xl overflow-hidden shadow-2xs">
          <div className="bg-amber-100/80 dark:bg-stone-800 px-4 py-2.5 font-black text-xs sm:text-sm text-[#7A1A22] dark:text-amber-300 border-b border-amber-200 dark:border-stone-700">
            {tr('27 Nakshatras — Lords, Gana, Yoni, Nadi, Rajju, Nokku Naal & Naming Syllables', '27 நட்சத்திரங்கள் — அதிபதி, கணம், யோனி, நாடி, ரஜ்ஜு, நோக்கு & பெயர் எழுத்துக்கள்')}
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs border-collapse">
              <thead>
                <tr className="bg-slate-50 dark:bg-stone-900 border-b border-slate-200 dark:border-stone-700 text-left font-bold">
                  <th className="px-2.5 py-2">#</th>
                  <th className="px-2.5 py-2">{tr('Nakshatra', 'நட்சத்திரம்')}</th>
                  <th className="px-2.5 py-2">{tr('Lord', 'அதிபதி')}</th>
                  <th className="px-2.5 py-2">{tr('Gana', 'கணம்')}</th>
                  <th className="px-2.5 py-2">{tr('Yoni', 'யோனி')}</th>
                  <th className="px-2.5 py-2">{tr('Nadi', 'நாடி')}</th>
                  <th className="px-2.5 py-2">{tr('Rajju', 'ரஜ்ஜு')}</th>
                  <th className="px-2.5 py-2">{tr('Nokku', 'நோக்கு')}</th>
                  <th className="px-2.5 py-2">{tr('4-Pada Aksharas', 'பாத எழுத்துக்கள்')}</th>
                </tr>
              </thead>
              <tbody>
                {filteredNakshatras.map((n) => (
                  <tr key={n.num} className="border-b border-slate-100 dark:border-stone-800 hover:bg-amber-50/40 dark:hover:bg-stone-800/40">
                    <td className="px-2.5 py-1.5 font-bold text-slate-500">{n.num}</td>
                    <td className="px-2.5 py-1.5 font-black text-[#7A1A22] dark:text-amber-300">{isTa ? n.ta : n.en}</td>
                    <td className="px-2.5 py-1.5 font-semibold">{isTa ? n.lordTa : n.lordEn}</td>
                    <td className="px-2.5 py-1.5">{isTa ? n.ganaTa : n.ganaEn}</td>
                    <td className="px-2.5 py-1.5">{isTa ? n.yoniTa : n.yoniEn}</td>
                    <td className="px-2.5 py-1.5">{isTa ? n.nadiTa : n.nadiEn}</td>
                    <td className="px-2.5 py-1.5">{isTa ? n.rajjuTa : n.rajjuEn}</td>
                    <td className="px-2.5 py-1.5">{isTa ? n.nokkuTa : n.nokkuEn}</td>
                    <td className="px-2.5 py-1.5 font-mono text-[11px] font-bold text-indigo-800 dark:text-amber-200">{isTa ? n.syllablesTa : n.syllablesEn}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 9 Grahas & Navagraha Temples Table */}
      {filteredGrahas.length > 0 && !bookmarksOnly && (
        <div className="bg-white dark:bg-[#1E1815] border border-amber-200/80 dark:border-stone-700 rounded-2xl overflow-hidden shadow-2xs">
          <div className="bg-amber-100/80 dark:bg-stone-800 px-4 py-2.5 font-black text-xs sm:text-sm text-[#7A1A22] dark:text-amber-300 border-b border-amber-200 dark:border-stone-700">
            {tr('9 Grahas — Own, Exaltation, Debilitation, Dasha Years & Parihara Temples', 'நவக்கிரகங்கள் — ஆட்சி, உச்சம், நீசம், தசை ஆண்டுகள் & பரிகார தலங்கள்')}
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs border-collapse">
              <thead>
                <tr className="bg-slate-50 dark:bg-stone-900 border-b border-slate-200 dark:border-stone-700 text-left font-bold">
                  <th className="px-3 py-2">{tr('Planet', 'கிரகம்')}</th>
                  <th className="px-3 py-2">{tr('Dasha', 'தசை')}</th>
                  <th className="px-3 py-2">{tr('Own Sign', 'ஆட்சி')}</th>
                  <th className="px-3 py-2">{tr('Exaltation', 'உச்சம்')}</th>
                  <th className="px-3 py-2">{tr('Debilitation', 'நீசம்')}</th>
                  <th className="px-3 py-2">{tr('Karakatvas', 'காரகத்துவம்')}</th>
                  <th className="px-3 py-2">{tr('Navagraha Temple', 'நவக்கிரக தலம்')}</th>
                </tr>
              </thead>
              <tbody>
                {filteredGrahas.map((g, idx) => (
                  <tr key={idx} className="border-b border-slate-100 dark:border-stone-800 hover:bg-amber-50/40 dark:hover:bg-stone-800/40">
                    <td className="px-3 py-2 font-black text-[#7A1A22] dark:text-amber-300">{isTa ? g.nameTa : g.nameEn}</td>
                    <td className="px-3 py-2 font-bold">{g.dashaYrs} {tr('yrs', 'ஆ')}</td>
                    <td className="px-3 py-2">{isTa ? g.ownTa : g.ownEn}</td>
                    <td className="px-3 py-2 text-emerald-700 dark:text-emerald-300 font-semibold">{isTa ? g.exaltTa : g.exaltEn}</td>
                    <td className="px-3 py-2 text-rose-700 dark:text-rose-300 font-semibold">{isTa ? g.debilTa : g.debilEn}</td>
                    <td className="px-3 py-2">{isTa ? g.karakaTa : g.karakaEn}</td>
                    <td className="px-3 py-2 font-semibold">{isTa ? g.templeTa : g.templeEn}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Protected In-Portal Book Reader Modal (Canvas-rendered, no download) */}
      {activeBook?.isProtectedBook && (
        <ProtectedBookReaderModal book={activeBook} onClose={() => setActiveBook(null)} />
      )}

      {/* Custom Book Notes Modal */}
      {activeBook && !activeBook.isProtectedBook && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 no-print">
          <div className="bg-white dark:bg-[#1E1815] border border-amber-300 dark:border-stone-700 rounded-2xl max-w-xl w-full p-5 shadow-2xl space-y-3">
            <div className="flex items-start justify-between gap-2 border-b border-amber-200 dark:border-stone-800 pb-2.5">
              <div>
                <h3 className="text-base font-black text-[#7A1A22] dark:text-amber-300">{isTa ? activeBook.titleTa : activeBook.titleEn}</h3>
                <p className="text-xs text-slate-500">{isTa ? activeBook.authorTa : activeBook.authorEn} · {activeBook.pages}</p>
              </div>
              <button type="button" onClick={() => setActiveBook(null)} className="p-1 text-slate-400 hover:text-slate-700 cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>
            <p className="text-xs text-slate-700 dark:text-stone-300 leading-relaxed">{isTa ? activeBook.summaryTa : activeBook.summaryEn}</p>
            {(activeBook.notesEn || activeBook.notesTa) && (
              <div className="p-3 rounded-xl bg-amber-50/70 dark:bg-stone-900 border border-amber-200 dark:border-stone-700 text-xs text-slate-800 dark:text-stone-200">
                {isTa ? activeBook.notesTa : activeBook.notesEn}
              </div>
            )}
            <div className="flex justify-end gap-2 pt-2">
              {activeBook.url && (
                <a href={activeBook.url} target="_blank" rel="noreferrer" className="px-3.5 py-2 rounded-xl bg-[#7A1A22] text-white text-xs font-bold flex items-center gap-1.5">
                  <ExternalLink className="w-3.5 h-3.5" />
                  <span>{tr('Open Full Book / PDF', 'முழு நூல் / PDF திற')}</span>
                </a>
              )}
              <button type="button" onClick={() => setActiveBook(null)} className="px-3.5 py-2 rounded-xl border border-slate-300 dark:border-stone-700 text-xs font-bold cursor-pointer">
                {tr('Close', 'மூடு')}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Video Player Modal */}
      {activeVideo && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-center justify-center p-4 no-print">
          <div className="bg-white dark:bg-[#1E1815] border border-amber-300 dark:border-stone-700 rounded-2xl max-w-3xl w-full overflow-hidden shadow-2xl">
            <div className="flex items-center justify-between px-4 py-3 border-b border-amber-200 dark:border-stone-800">
              <h3 className="text-sm font-black text-[#7A1A22] dark:text-amber-300 truncate">{isTa ? activeVideo.titleTa : activeVideo.titleEn}</h3>
              <button type="button" onClick={() => setActiveVideo(null)} className="p-1 text-slate-400 hover:text-slate-700 cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="aspect-video bg-black">
              {activeVideo.embedUrl ? (
                <iframe
                  src={activeVideo.embedUrl}
                  title={activeVideo.titleEn}
                  className="w-full h-full"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                />
              ) : (
                <video src={activeVideo.rawUrl} controls autoPlay className="w-full h-full" />
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
