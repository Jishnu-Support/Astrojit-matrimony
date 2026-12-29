import React, { useState, useEffect } from 'react';
import { Video, Heart, Plus, X, CheckCircle2, RefreshCw } from 'lucide-react';
import { API } from '@shared/api';
import { useAuth } from '@shared/context/AuthContext';
import { useLang } from '@shared/i18n';
import CelestialDayBackdrop from '@shared/components/CelestialDayBackdrop';

export default function VlogsMobileScreen() {
  const { role } = useAuth();
  const { tr } = useLang();

  const [vlogs, setVlogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [videoUrl, setVideoUrl] = useState('');
  const [saving, setSaving] = useState(false);

  const loadVlogs = async () => {
    setLoading(true);
    try {
      const res = await API.getVlogs();
      setVlogs(res?.vlogs || (Array.isArray(res) ? res : []));
    } catch {
      setVlogs([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadVlogs(); }, []);

  const handleLike = async (id) => {
    try {
      await API.toggleVlogLike(id);
      loadVlogs();
    } catch {}
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!title.trim()) return;
    setSaving(true);
    try {
      await API.createVlog({ title: title.trim(), content: content.trim(), videoUrl: videoUrl.trim() });
      setTitle('');
      setContent('');
      setVideoUrl('');
      setShowCreate(false);
      loadVlogs();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="px-3.5 pt-3.5 space-y-4 screen-enter">
      <div className="relative rounded-3xl overflow-hidden border-2 border-[#E9C884] p-4 shadow-sm">
        <CelestialDayBackdrop sunLeftPct={65} />
        <div className="relative z-10 flex items-start justify-between gap-2">
          <div>
            <span className="px-2.5 py-0.5 rounded-full bg-white/80 text-[10px] font-black text-[#7A1A22] uppercase">
              {tr('Vedic Insights', 'ஜோதிட பதிவுகள்')}
            </span>
            <h2 className="text-lg font-black text-[#4A1419] mt-1">{tr('Astrologer Vlogs & Insights', 'ஜோதிடர் காணொளிகள் & கட்டுரைகள்')}</h2>
          </div>
          <div className="flex gap-1.5">
            {(role === 'astrologer' || role === 'company') && (
              <button type="button" onClick={() => setShowCreate(true)} className="px-3 py-1.5 rounded-xl bg-[#7A1A22] text-[#F6E2B3] text-xs font-extrabold flex items-center gap-1 tap-scale">
                <Plus className="w-3.5 h-3.5" /> {tr('Post', 'பதிவிடு')}
              </button>
            )}
            <button type="button" onClick={loadVlogs} className="p-2 rounded-xl bg-white/85 text-[#7A1A22] tap-scale">
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            </button>
          </div>
        </div>
      </div>

      {loading ? (
        <div className="py-10 text-center text-xs font-bold text-[#7A1A22] animate-pulse">{tr('Loading vlogs...', 'ஏற்றப்படுகிறது...')}</div>
      ) : vlogs.length === 0 ? (
        <div className="app-card p-6 text-center text-xs font-bold text-stone-500">
          {tr('No astrologer vlogs published yet.', 'இதுவரை ஜோதிட பதிவுகள் எதுவும் வெளியிடப்படவில்லை.')}
        </div>
      ) : (
        <div className="space-y-3">
          {vlogs.map((v, idx) => (
            <div key={v.id || idx} className="app-card p-4 space-y-2">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="text-sm font-black text-[#4A1419]">{v.title}</h3>
                  <div className="text-[10.5px] font-semibold text-stone-500">{v.authorName || 'Astrojit Astrologer'}</div>
                </div>
                <button
                  type="button"
                  onClick={() => handleLike(v.id)}
                  className="px-2.5 py-1 rounded-full bg-rose-50 text-rose-700 text-xs font-extrabold flex items-center gap-1 tap-scale shrink-0"
                >
                  <Heart className="w-3.5 h-3.5" /> {v.likesCount ?? v.likes?.length ?? 0}
                </button>
              </div>
              {v.content && <p className="text-xs text-stone-600 leading-relaxed">{v.content}</p>}
              {v.videoUrl && (
                <a href={v.videoUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#7A1A22] text-[#F6E2B3] text-[11px] font-extrabold tap-scale">
                  <Video className="w-3.5 h-3.5" /> {tr('Watch Video', 'வீடியோ பார்க்க')}
                </a>
              )}
            </div>
          ))}
        </div>
      )}

      {showCreate && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-[2px] flex items-end justify-center" onClick={() => setShowCreate(false)}>
          <div className="w-full max-w-md bg-[#FFFDF8] rounded-t-3xl p-5 pb-8 shadow-2xl sheet-enter" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-3">
              <h4 className="text-base font-black text-[#4A1419]">{tr('Publish Vlog / Insight', 'புதிய பதிவு வெளியிடு')}</h4>
              <button type="button" onClick={() => setShowCreate(false)} className="p-2 rounded-full bg-stone-100"><X className="w-4 h-4" /></button>
            </div>
            <form onSubmit={handleCreate} className="space-y-3">
              <input type="text" value={title} onChange={(e) => setTitle(e.target.value)} placeholder={tr('Title *', 'தலைப்பு *')} className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF6EE] border border-[#E7DAC3] text-xs font-bold" />
              <textarea rows={3} value={content} onChange={(e) => setContent(e.target.value)} placeholder={tr('Astrology insight / description...', 'விளக்கம்...')} className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF6EE] border border-[#E7DAC3] text-xs font-semibold" />
              <input type="url" value={videoUrl} onChange={(e) => setVideoUrl(e.target.value)} placeholder={tr('YouTube / Video URL (optional)', 'வீடியோ இணைப்பு (விருப்பம்)')} className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF6EE] border border-[#E7DAC3] text-xs font-bold" />
              <button type="submit" disabled={saving} className="w-full py-3.5 rounded-xl bg-[#7A1A22] text-[#F6E2B3] font-extrabold text-sm shadow tap-scale">
                {saving ? tr('Publishing...', 'வெளியிடுகிறது...') : tr('Publish Insight', 'வெளியிடு')}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
