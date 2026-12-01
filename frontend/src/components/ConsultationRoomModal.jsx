import React, { useState, useEffect, useRef } from 'react';
import { Video, MessageSquare, Send, X, ExternalLink, Copy, Check, Calendar, Clock } from 'lucide-react';
import { API } from '../api';
import { formatDobDDMMYYYY } from '../utils/dateUtils';

export default function ConsultationRoomModal({ appointment, currentUser, lang = 'en', onClose }) {
  const isTa = lang === 'ta';
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const chatEndRef = useRef(null);

  const isVideo = !appointment?.appointmentType || appointment.appointmentType === 'online';
  const roomName = `Astrojit-${appointment?.id || 'Session'}`.replace(/[^a-zA-Z0-9_-]/g, '');
  const displayName = encodeURIComponent(currentUser?.name || (currentUser?.role === 'astrologer' ? 'Astrologer' : 'Client'));
  const jitsiUrl = `https://meet.jit.si/${roomName}#config.prejoinPageEnabled=false&userInfo.displayName="${displayName}"`;

  const loadMessages = async () => {
    if (!appointment?.id) return;
    try {
      const res = await API.getAppointmentMessages(appointment.id);
      if (Array.isArray(res?.messages)) {
        setMessages(res.messages);
      }
    } catch {
      // ignore transient polling error
    }
  };

  useEffect(() => {
    if (!appointment?.id) return;
    loadMessages();
    const timer = setInterval(loadMessages, 3000);
    return () => clearInterval(timer);
  }, [appointment?.id]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length]);

  if (!appointment) return null;

  const handleSend = async (e) => {
    e.preventDefault();
    if (!text.trim() || sending) return;
    setSending(true);
    try {
      const res = await API.sendAppointmentMessage(appointment.id, text.trim());
      if (Array.isArray(res?.messages)) {
        setMessages(res.messages);
      }
      setText('');
    } catch (err) {
      alert((isTa ? 'செய்தி அனுப்ப முடியவில்லை: ' : 'Failed to send message: ') + err.message);
    } finally {
      setSending(false);
    }
  };

  const handleCopyRoomLink = () => {
    navigator.clipboard?.writeText(`https://meet.jit.si/${roomName}`);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2000);
  };

  const peerName =
    currentUser?.role === 'client'
      ? (appointment.memberAstrologerName || appointment.astrologerName || 'Astrologer')
      : (appointment.clientName || 'Client');

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 backdrop-blur-xs p-2 sm:p-4">
      <div className="bg-white dark:bg-[#1E1815] border border-slate-200 dark:border-stone-700 rounded-2xl w-full max-w-6xl h-[90vh] flex flex-col shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="px-4 py-3 bg-gradient-to-r from-[#7A1A22] to-[#99222C] text-white flex flex-wrap items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2.5">
            {isVideo ? <Video className="w-5 h-5 text-amber-300" /> : <MessageSquare className="w-5 h-5 text-amber-300" />}
            <div>
              <h3 className="text-sm sm:text-base font-black leading-tight">
                {isTa ? `தனிப்பட்ட ஆலோசனை அறை — ${peerName}` : `Private Consultation Room — ${peerName}`}
              </h3>
              <div className="text-[11px] text-amber-100/90 flex items-center gap-2 flex-wrap">
                <span>ID: {appointment.id}</span>
                <span>•</span>
                <span className="inline-flex items-center gap-1"><Calendar className="w-3 h-3" /> {formatDobDDMMYYYY(appointment.date)}</span>
                <span>•</span>
                <span className="inline-flex items-center gap-1"><Clock className="w-3 h-3" /> {appointment.slotTime}</span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {isVideo && (
              <>
                <button
                  type="button"
                  onClick={handleCopyRoomLink}
                  className="px-2.5 py-1 rounded-lg bg-white/15 hover:bg-white/25 text-xs font-bold flex items-center gap-1 cursor-pointer"
                >
                  {copiedLink ? <Check className="w-3.5 h-3.5 text-emerald-300" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copiedLink ? (isTa ? 'நகலெடுக்கப்பட்டது' : 'Copied') : (isTa ? 'இணைப்பு' : 'Copy Link')}</span>
                </button>
                <a
                  href={`https://meet.jit.si/${roomName}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-2.5 py-1 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-black flex items-center gap-1"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  <span>{isTa ? 'புதிய தாவலில் திற' : 'Open Video Tab'}</span>
                </a>
              </>
            )}
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg bg-white/15 hover:bg-white/25 text-white cursor-pointer"
              title={isTa ? 'மூடு' : 'Close'}
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className={`flex-1 min-h-0 grid ${isVideo ? 'grid-cols-1 lg:grid-cols-12' : 'grid-cols-1'} divide-y lg:divide-y-0 lg:divide-x divide-slate-200 dark:divide-stone-700`}>
          {/* Live Video Frame */}
          {isVideo && (
            <div className="lg:col-span-8 bg-slate-950 flex flex-col min-h-[300px] lg:min-h-0">
              <iframe
                title={`Astrojit Video Room ${appointment.id}`}
                src={jitsiUrl}
                allow="camera; microphone; fullscreen; display-capture; autoplay"
                className="w-full h-full border-0 flex-1"
              />
            </div>
          )}

          {/* Live Consultation Chat */}
          <div className={`${isVideo ? 'lg:col-span-4' : 'col-span-1'} flex flex-col min-h-0 bg-slate-50 dark:bg-[#171311]`}>
            <div className="px-3.5 py-2.5 border-b border-slate-200 dark:border-stone-800 bg-white dark:bg-[#1E1815] flex items-center justify-between text-xs">
              <span className="font-bold text-slate-800 dark:text-stone-100 flex items-center gap-1.5">
                <MessageSquare className="w-3.5 h-3.5 text-indigo-600" />
                {isTa ? 'நேரலை உரையாடல் (Chat)' : 'Live Consultation Chat'}
              </span>
              <span className="text-[10px] font-semibold text-emerald-700 dark:text-emerald-400">
                ● {isTa ? 'பாதுகாப்பானது' : 'Private'}
              </span>
            </div>

            {appointment.clientQuery && (
              <div className="mx-3 mt-2.5 p-2.5 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/50 text-[11px] text-amber-950 dark:text-amber-200">
                <strong>{isTa ? 'கேள்வி:' : 'Topic / Query:'}</strong> {appointment.clientQuery}
              </div>
            )}

            <div className="flex-1 overflow-y-auto p-3 space-y-2.5 text-xs">
              {messages.length === 0 ? (
                <div className="text-center py-8 text-slate-400 text-[11px]">
                  {isTa ? 'உரையாடலைத் தொடங்க கீழே செய்தி அனுப்பவும்.' : 'Send a message below to start the consultation chat.'}
                </div>
              ) : (
                messages.map((m) => {
                  const isMine = m.senderRole === currentUser?.role;
                  return (
                    <div key={m.id} className={`flex flex-col ${isMine ? 'items-end' : 'items-start'}`}>
                      <div className={`max-w-[85%] rounded-2xl px-3 py-2 shadow-2xs ${
                        isMine
                          ? 'bg-indigo-600 text-white rounded-br-xs'
                          : 'bg-white dark:bg-[#251E1A] text-slate-800 dark:text-stone-100 border border-slate-200 dark:border-stone-700 rounded-bl-xs'
                      }`}>
                        <div className={`text-[10px] font-bold mb-0.5 ${isMine ? 'text-indigo-100' : 'text-amber-700 dark:text-amber-400'}`}>
                          {m.senderName}
                        </div>
                        <div className="whitespace-pre-wrap leading-relaxed">{m.text}</div>
                      </div>
                      <span className="text-[9.5px] text-slate-400 mt-0.5 px-1">
                        {m.createdAt ? new Date(m.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : ''}
                      </span>
                    </div>
                  );
                })
              )}
              <div ref={chatEndRef} />
            </div>

            <form onSubmit={handleSend} className="p-2.5 border-t border-slate-200 dark:border-stone-800 bg-white dark:bg-[#1E1815] flex gap-2">
              <input
                type="text"
                value={text}
                onChange={(e) => setText(e.target.value)}
                placeholder={isTa ? 'செய்தியைத் தட்டச்சு செய்க...' : 'Type your message...'}
                className="flex-1 bg-slate-50 dark:bg-stone-900 border border-slate-300 dark:border-stone-600 rounded-xl px-3 py-2 text-xs text-slate-900 dark:text-stone-100 focus:outline-none focus:border-indigo-500"
              />
              <button
                type="submit"
                disabled={sending || !text.trim()}
                className="px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs flex items-center gap-1 cursor-pointer disabled:opacity-50"
              >
                <Send className="w-3.5 h-3.5" />
                <span>{isTa ? 'அனுப்பு' : 'Send'}</span>
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
