import React, { useState, useEffect, useMemo } from 'react';
import {
  MessageSquare,
  Send,
  Lock,
  ShieldCheck,
  Plus,
  CheckCircle2,
  Clock,
  AlertCircle,
  Search,
  Loader2,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useLang } from '../i18n';
import { API } from '../api';

const STATUS_META = {
  open: {
    en: 'Open',
    ta: 'திறந்தது',
    badge: 'bg-amber-100 text-amber-900 border-amber-300 dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-800',
  },
  in_progress: {
    en: 'Under Review',
    ta: 'பரிசீலனையில்',
    badge: 'bg-indigo-100 text-indigo-900 border-indigo-300 dark:bg-indigo-950/50 dark:text-indigo-300 dark:border-indigo-800',
  },
  resolved: {
    en: 'Resolved',
    ta: 'தீர்க்கப்பட்டது',
    badge: 'bg-emerald-100 text-emerald-900 border-emerald-300 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800',
  },
};

export default function FeedbackDesk() {
  const { user, role } = useAuth();
  const { lang } = useLang();
  const isTa = lang === 'ta';
  const tr = (en, ta) => (isTa ? ta : en);
  const isAdmin = role === 'company';

  const [tickets, setTickets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState({
    category: 'issue',
    module: 'general',
    subject: '',
    message: '',
  });

  const [statusFilter, setStatusFilter] = useState('all');
  const [roleFilter, setRoleFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [replyDrafts, setReplyDrafts] = useState({});
  const [replyingId, setReplyingId] = useState(null);

  const loadFeedback = () => {
    setLoading(true);
    API.getFeedback()
      .then((res) => setTickets(res?.feedbacks || []))
      .catch(() => {})
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadFeedback();
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.subject.trim() || !form.message.trim()) return;
    setSubmitting(true);
    try {
      const res = await API.createFeedback(form);
      if (res?.feedback) {
        setTickets((prev) => [res.feedback, ...prev]);
        setForm({ category: 'issue', module: 'general', subject: '', message: '' });
        setShowForm(false);
      }
    } catch (err) {
      alert(err.message || 'Failed to submit feedback');
    } finally {
      setSubmitting(false);
    }
  };

  const handleReply = async (ticketId, nextStatus = null) => {
    const msg = (replyDrafts[ticketId] || '').trim();
    if (!msg) return;
    setReplyingId(ticketId);
    try {
      const res = await API.replyFeedback(ticketId, { message: msg, ...(nextStatus ? { status: nextStatus } : {}) });
      if (res?.feedback) {
        setTickets((prev) => prev.map((t) => (t.id === ticketId ? res.feedback : t)));
        setReplyDrafts((prev) => ({ ...prev, [ticketId]: '' }));
      }
    } catch (err) {
      alert(err.message || 'Failed to send reply');
    } finally {
      setReplyingId(null);
    }
  };

  const handleStatusChange = async (ticketId, status) => {
    try {
      const res = await API.updateFeedbackStatus(ticketId, status);
      if (res?.feedback) {
        setTickets((prev) => prev.map((t) => (t.id === ticketId ? res.feedback : t)));
      }
    } catch (err) {
      alert(err.message || 'Failed to update status');
    }
  };

  const filteredTickets = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return tickets.filter((t) => {
      if (statusFilter !== 'all' && t.status !== statusFilter) return false;
      if (isAdmin && roleFilter !== 'all' && t.userRole !== roleFilter) return false;
      if (!q) return true;
      return (
        (t.subject || '').toLowerCase().includes(q) ||
        (t.message || '').toLowerCase().includes(q) ||
        (t.userName || '').toLowerCase().includes(q) ||
        (t.module || '').toLowerCase().includes(q)
      );
    });
  }, [tickets, statusFilter, roleFilter, searchQuery, isAdmin]);

  return (
    <div className="space-y-4">
      {/* Header Banner */}
      <div className="bg-white dark:bg-[#1E1815] border border-amber-200/80 dark:border-stone-700 rounded-2xl p-4 sm:p-5 shadow-xs space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-100 dark:bg-amber-950/50 text-[#7A1A22] dark:text-amber-300 border border-amber-200 dark:border-amber-800/50">
              <Lock className="w-3 h-3" />
              {isAdmin
                ? tr('Admin & Super Admin Private Inbox', 'நிர்வாகி தனிப்பட்ட கருத்துப் பெட்டி')
                : tr('Private Feedback · Visible Only to You & Astrojit Admins', 'தனிப்பட்ட கருத்து · உங்களுக்கும் Astrojit நிர்வாகிகளுக்கும் மட்டுமே தெரியும்')}
            </span>
            <h2 className="mt-1.5 text-lg sm:text-xl font-black text-slate-900 dark:text-stone-100 flex items-center gap-2">
              <MessageSquare className="w-5 h-5 text-[#7A1A22] dark:text-amber-300" />
              <span>
                {isAdmin
                  ? tr('Platform User Feedback Inbox', 'பயனர் கருத்துக்கள் & உதவி மையம்')
                  : tr('Feedback & Platform Support', 'தளம் குறித்த கருத்து & உதவி')}
              </span>
            </h2>
            <p className="text-xs text-slate-500 dark:text-stone-400 mt-0.5">
              {isAdmin
                ? tr('Review private issues or suggestions from Astrologers & Clients and reply officially as Astrojit.', 'ஜோதிடர்கள் மற்றும் வாடிக்கையாளர்களின் கருத்துக்களுக்கு Astrojit பெயரில் பதிலளிக்கவும்.')
                : tr('Report any issue, bug, or suggestion while using Astrojit. Our team will reply directly here.', 'Astrojit பயன்படுத்தும்போது ஏற்படும் சிக்கல்கள் அல்லது ஆலோசனைகளைப் பகிரவும்.')}
            </p>
          </div>

          {!isAdmin && (
            <button
              type="button"
              onClick={() => setShowForm((s) => !s)}
              className="px-4 py-2 rounded-xl bg-[#7A1A22] hover:bg-[#5E1219] text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer shadow-xs shrink-0"
            >
              <Plus className="w-4 h-4" />
              <span>{tr('Submit New Feedback', 'புதிய கருத்து அனுப்பு')}</span>
            </button>
          )}
        </div>

        {/* Filters & Search */}
        <div className="flex flex-col md:flex-row gap-2.5 items-stretch md:items-center pt-2 border-t border-amber-100 dark:border-stone-800">
          <div className="relative md:w-64">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={tr('Search feedback...', 'கருத்து தேடு...')}
              className="w-full pl-8 pr-3 py-1.5 rounded-xl border border-slate-300 dark:border-stone-600 bg-slate-50 dark:bg-[#16110E] text-xs"
            />
          </div>

          <div className="flex flex-wrap gap-1.5">
            {[
              { id: 'all', en: 'All', ta: 'அனைத்தும்' },
              { id: 'open', en: 'Open', ta: 'திறந்தது' },
              { id: 'in_progress', en: 'Under Review', ta: 'பரிசீலனையில்' },
              { id: 'resolved', en: 'Resolved', ta: 'தீர்க்கப்பட்டது' },
            ].map((st) => (
              <button
                key={st.id}
                type="button"
                onClick={() => setStatusFilter(st.id)}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border cursor-pointer ${
                  statusFilter === st.id
                    ? 'bg-[#7A1A22] text-white border-[#7A1A22]'
                    : 'bg-slate-50 dark:bg-stone-900 text-slate-600 dark:text-stone-300 border-slate-200 dark:border-stone-700'
                }`}
              >
                {isTa ? st.ta : st.en}
              </button>
            ))}

            {isAdmin && (
              <select
                value={roleFilter}
                onChange={(e) => setRoleFilter(e.target.value)}
                className="px-2.5 py-1 rounded-lg text-[11px] font-bold border border-slate-200 dark:border-stone-700 bg-slate-50 dark:bg-stone-900 text-slate-700 dark:text-stone-300 cursor-pointer"
              >
                <option value="all">{tr('All Roles', 'அனைத்து பயனர்கள்')}</option>
                <option value="astrologer">{tr('Astrologers', 'ஜோதிடர்கள்')}</option>
                <option value="client">{tr('Clients', 'வாடிக்கையாளர்கள்')}</option>
                <option value="vendor">{tr('Vendors', 'விற்பனையாளர்கள்')}</option>
              </select>
            )}
          </div>
        </div>
      </div>

      {/* New Feedback Submission Form (Non-Admin Users) */}
      {!isAdmin && showForm && (
        <form onSubmit={handleSubmit} className="bg-white dark:bg-[#1E1815] border-2 border-amber-300 dark:border-amber-800/60 rounded-2xl p-4 sm:p-5 shadow-sm space-y-3 text-xs">
          <div className="font-black text-sm text-[#7A1A22] dark:text-amber-300">
            {tr('Send Private Feedback to Astrojit', 'Astrojit-க்கு தனிப்பட்ட கருத்து அனுப்பவும்')}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="block text-[11px] font-bold text-slate-700 dark:text-stone-300">{tr('Feedback Type', 'கருத்து வகை')}</label>
              <select
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-stone-600 bg-slate-50 dark:bg-[#16110E]"
              >
                <option value="issue">{tr('Facing an Issue / Bug', 'தொழில்நுட்ப சிக்கல் / பிழை')}</option>
                <option value="suggestion">{tr('Feature Suggestion', 'புதிய வசதி ஆலோசனை')}</option>
                <option value="calculation">{tr('Astrology Calculation Query', 'ஜோதிட கணித கேள்வி')}</option>
                <option value="ui_print">{tr('UI / Print Layout Feedback', 'திரை / அச்சு வடிவமைப்பு')}</option>
                <option value="other">{tr('Other', 'மற்றவை')}</option>
              </select>
            </div>

            <div className="space-y-1">
              <label className="block text-[11px] font-bold text-slate-700 dark:text-stone-300">{tr('Platform Section', 'தளப் பிரிவு')}</label>
              <select
                value={form.module}
                onChange={(e) => setForm({ ...form, module: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-stone-600 bg-slate-50 dark:bg-[#16110E]"
              >
                <option value="general">{tr('General Platform', 'பொதுவான தளம்')}</option>
                <option value="horoscope">{tr('Horoscope & Print', 'ஜாதகம் & அச்சு')}</option>
                <option value="matchmaking">{tr('Marriage Matchmaking', 'திருமணப் பொருத்தம்')}</option>
                <option value="panchangam">{tr('Daily Panchangam / Muhurtham', 'பஞ்சாங்கம் / முகூர்த்தம்')}</option>
                <option value="library">{tr('Astrology Library & Vlogs', 'ஜோதிட நூலகம் & வீடியோ')}</option>
                <option value="matrimony">{tr('Matrimony Portal', 'மேட்ரிமோனி')}</option>
              </select>
            </div>

            <div className="sm:col-span-2 space-y-1">
              <label className="block text-[11px] font-bold text-slate-700 dark:text-stone-300">{tr('Subject *', 'தலைப்பு *')}</label>
              <input
                type="text"
                required
                value={form.subject}
                onChange={(e) => setForm({ ...form, subject: e.target.value })}
                placeholder={tr('Brief summary of your issue or feedback', 'உங்கள் கருத்து அல்லது சிக்கலின் சுருக்கம்')}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-stone-600 bg-slate-50 dark:bg-[#16110E]"
              />
            </div>

            <div className="sm:col-span-2 space-y-1">
              <label className="block text-[11px] font-bold text-slate-700 dark:text-stone-300">{tr('Detailed Feedback *', 'விரிவான விளக்கம் *')}</label>
              <textarea
                rows={4}
                required
                value={form.message}
                onChange={(e) => setForm({ ...form, message: e.target.value })}
                placeholder={tr('Describe what happened or what improvement you need...', 'என்ன சிக்கல் ஏற்பட்டது அல்லது என்ன மாற்றம் தேவை என்பதை எழுதவும்...')}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-stone-600 bg-slate-50 dark:bg-[#16110E]"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setShowForm(false)} className="px-4 py-2 rounded-xl border border-slate-300 dark:border-stone-700 font-bold cursor-pointer">
              {tr('Cancel', 'ரத்து')}
            </button>
            <button type="submit" disabled={submitting} className="px-5 py-2 rounded-xl bg-[#7A1A22] hover:bg-[#5E1219] text-white font-bold flex items-center gap-1.5 cursor-pointer disabled:opacity-50">
              {submitting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
              <span>{submitting ? tr('Sending...', 'அனுப்புகிறது...') : tr('Submit Feedback', 'சமர்ப்பி')}</span>
            </button>
          </div>
        </form>
      )}

      {/* Tickets List */}
      {loading ? (
        <div className="p-8 text-center text-xs text-slate-500 bg-white dark:bg-[#1E1815] rounded-2xl border border-slate-200 dark:border-stone-700">
          {tr('Loading feedback...', 'கருத்துக்கள் ஏற்றப்படுகின்றன...')}
        </div>
      ) : filteredTickets.length === 0 ? (
        <div className="p-8 text-center text-xs text-slate-500 bg-white dark:bg-[#1E1815] rounded-2xl border border-dashed border-amber-300 dark:border-stone-700 space-y-1.5">
          <MessageSquare className="w-7 h-7 text-amber-600/60 mx-auto" />
          <div className="font-bold text-slate-700 dark:text-stone-300">
            {isAdmin
              ? tr('No user feedback tickets found.', 'பயனர் கருத்துக்கள் எதுவும் இல்லை.')
              : tr('You have not submitted any feedback yet.', 'நீங்கள் இதுவரை கருத்து எதுவும் அனுப்பவில்லை.')}
          </div>
        </div>
      ) : (
        <div className="space-y-3.5">
          {filteredTickets.map((ticket) => {
            const st = STATUS_META[ticket.status] || STATUS_META.open;
            return (
              <div key={ticket.id} className="bg-white dark:bg-[#1E1815] border border-amber-200/80 dark:border-stone-700 rounded-2xl p-4 sm:p-5 shadow-2xs space-y-3">
                <div className="flex flex-wrap items-start justify-between gap-2 border-b border-amber-100 dark:border-stone-800 pb-2.5">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-black border ${st.badge}`}>
                        {isTa ? st.ta : st.en}
                      </span>
                      <span className="px-2 py-0.5 rounded bg-slate-100 dark:bg-stone-800 text-slate-700 dark:text-stone-300 text-[10px] font-bold uppercase">
                        {ticket.category} · {ticket.module}
                      </span>
                      {isAdmin && (
                        <span className="px-2 py-0.5 rounded bg-amber-50 dark:bg-amber-950/40 text-[#7A1A22] dark:text-amber-300 text-[10px] font-bold">
                          {ticket.userName} ({ticket.userRole})
                        </span>
                      )}
                    </div>
                    <h3 className="text-sm font-black text-[#7A1A22] dark:text-amber-300">{ticket.subject}</h3>
                    <div className="text-[10.5px] text-slate-400">
                      {new Date(ticket.createdAt).toLocaleString()}
                    </div>
                  </div>

                  {isAdmin && (
                    <select
                      value={ticket.status}
                      onChange={(e) => handleStatusChange(ticket.id, e.target.value)}
                      className="px-2.5 py-1 rounded-lg border border-amber-300 dark:border-stone-600 bg-amber-50/50 dark:bg-stone-900 text-[11px] font-bold cursor-pointer"
                    >
                      <option value="open">{tr('Open', 'திறந்தது')}</option>
                      <option value="in_progress">{tr('Under Review', 'பரிசீலனையில்')}</option>
                      <option value="resolved">{tr('Resolved', 'தீர்க்கப்பட்டது')}</option>
                    </select>
                  )}
                </div>

                {/* Original Feedback Message */}
                <div className="p-3 rounded-xl bg-amber-50/40 dark:bg-stone-900/60 border border-amber-200/60 dark:border-stone-800 text-xs text-slate-800 dark:text-stone-200 whitespace-pre-line leading-relaxed">
                  {ticket.message}
                </div>

                {/* Replies Thread */}
                {(ticket.replies || []).length > 0 && (
                  <div className="space-y-2 pl-3 sm:pl-4 border-l-2 border-amber-300 dark:border-amber-800">
                    {ticket.replies.map((rep) => {
                      const isAstrojitReply = rep.senderRole === 'astrojit';
                      return (
                        <div
                          key={rep.id}
                          className={`p-3 rounded-xl border text-xs space-y-1 ${
                            isAstrojitReply
                              ? 'bg-gradient-to-r from-[#7A1A22]/5 to-amber-50/80 dark:from-[#7A1A22]/20 dark:to-stone-900 border-amber-300 dark:border-amber-800/60'
                              : 'bg-slate-50 dark:bg-stone-900 border-slate-200 dark:border-stone-700'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-black text-[11px] flex items-center gap-1 text-[#7A1A22] dark:text-amber-300">
                              {isAstrojitReply && <ShieldCheck className="w-3.5 h-3.5 text-amber-600" />}
                              <span>{isAstrojitReply ? 'Astrojit' : (rep.senderName || user?.name || 'You')}</span>
                            </span>
                            <span className="text-[10px] text-slate-400">{new Date(rep.createdAt).toLocaleString()}</span>
                          </div>
                          <p className="text-slate-800 dark:text-stone-200 whitespace-pre-line leading-relaxed">{rep.message}</p>
                        </div>
                      );
                    })}
                  </div>
                )}

                {/* Reply Box */}
                <div className="flex flex-col sm:flex-row gap-2 pt-1">
                  <input
                    type="text"
                    value={replyDrafts[ticket.id] || ''}
                    onChange={(e) => setReplyDrafts((prev) => ({ ...prev, [ticket.id]: e.target.value }))}
                    placeholder={
                      isAdmin
                        ? tr('Reply officially as Astrojit...', 'Astrojit பெயரில் அதிகாரப்பூர்வமாக பதிலளிக்கவும்...')
                        : tr('Write a follow-up reply...', 'தொடர் பதில் எழுதவும்...')
                    }
                    className="flex-1 px-3 py-2 rounded-xl border border-slate-300 dark:border-stone-600 bg-slate-50 dark:bg-[#16110E] text-xs"
                  />
                  <button
                    type="button"
                    disabled={replyingId === ticket.id || !(replyDrafts[ticket.id] || '').trim()}
                    onClick={() => handleReply(ticket.id)}
                    className="px-4 py-2 rounded-xl bg-[#7A1A22] hover:bg-[#5E1219] disabled:opacity-50 text-white text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer shrink-0"
                  >
                    {replyingId === ticket.id ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
                    <span>{isAdmin ? tr('Reply as Astrojit', 'Astrojit பெயரில் அனுப்பு') : tr('Send Reply', 'பதில் அனுப்பு')}</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
