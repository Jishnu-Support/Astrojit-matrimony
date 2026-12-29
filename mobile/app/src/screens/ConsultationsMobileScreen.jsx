import React, { useState, useEffect, lazy, Suspense } from 'react';
import {
  Video, Calendar, Clock, CheckCircle2, RefreshCw, Star, ExternalLink, X, Radio,
  MessageCircle, Check, XCircle
} from 'lucide-react';
import { API } from '@shared/api';
import { useAuth } from '@shared/context/AuthContext';
import { useLang } from '@shared/i18n';
import CelestialDayBackdrop from '@shared/components/CelestialDayBackdrop';

const ConsultationRoomModal = lazy(() => import('@shared/components/ConsultationRoomModal'));

export default function ConsultationsMobileScreen() {
  const { user, role } = useAuth();
  const { lang, tr } = useLang();

  const isAstrologer = role === 'astrologer';
  const [subTab, setSubTab] = useState(isAstrologer ? 'appointments' : 'astrologers');
  const [appointments, setAppointments] = useState([]);
  const [astrologers, setAstrologers] = useState([]);
  const [isOnline, setIsOnline] = useState(user?.isOnline !== false);
  const [loading, setLoading] = useState(false);
  const [activeRoomApt, setActiveRoomApt] = useState(null);

  // Booking bottom sheet for clients
  const [bookingAstro, setBookingAstro] = useState(null);
  const [slotDate, setSlotDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [slotTime, setSlotTime] = useState('11:00');
  const [notes, setNotes] = useState('');
  const [bookingMsg, setBookingMsg] = useState('');

  const refreshData = async () => {
    setLoading(true);
    try {
      const [aptsRes, astrosRes] = await Promise.all([
        API.getMyAppointments().catch(() => ({ appointments: [] })),
        API.getAvailableAstrologers().catch(() => ({ astrologers: [] })),
      ]);
      setAppointments(aptsRes?.appointments || (Array.isArray(aptsRes) ? aptsRes : []));
      setAstrologers(astrosRes?.astrologers || (Array.isArray(astrosRes) ? astrosRes : []));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    refreshData();
  }, []);

  const toggleOnlineStatus = async () => {
    const next = !isOnline;
    setIsOnline(next);
    try {
      await API.updateAstrologerStatus({ isOnline: next, status: next ? 'online' : 'offline' });
    } catch {}
  };

  const handleRespondApt = async (aptId, action) => {
    try {
      if (action === 'complete') {
        await API.completeAppointment({ appointmentId: aptId });
      } else {
        await API.respondAppointment({ appointmentId: aptId, status: action });
      }
      refreshData();
    } catch {}
  };

  const handleBook = async (e) => {
    e.preventDefault();
    setBookingMsg('');
    try {
      const [hStr, mStr] = String(slotTime || '11:00').split(':');
      const h = parseInt(hStr, 10);
      const formatted12h = Number.isNaN(h)
        ? slotTime
        : `${h % 12 || 12}:${String(mStr || '00').padStart(2, '0')} ${h >= 12 ? 'PM' : 'AM'}`;

      await API.bookAppointment({
        astrologerId: bookingAstro.id || bookingAstro._id,
        astrologerName: bookingAstro.name,
        appointmentType: 'online',
        date: slotDate,
        slotTime: formatted12h,
        time: formatted12h,
        queryArea: 'Horoscope',
        consultationTopic: notes || 'Vedic Horoscope Consultation',
        clientQuery: notes || 'Vedic Horoscope Consultation',
        notes,
        clientId: user?.id || user?._id,
        clientName: user?.name || 'Client',
      });
      setBookingMsg(tr('Consultation booked successfully!', 'ஆலோசனை வெற்றிகரமாக பதிவு செய்யப்பட்டது!'));
      refreshData();
      setTimeout(() => {
        setBookingAstro(null);
        setBookingMsg('');
        setSubTab('appointments');
      }, 1100);
    } catch (err) {
      setBookingMsg(err?.message || tr('Booking failed.', 'முன்பதிவு தோல்வி.'));
    }
  };

  return (
    <div className="px-3.5 pt-3.5 space-y-4 screen-enter">
      {/* Golden Sunrise Header (exact same theme as Home & Horoscope!) */}
      <div className="relative rounded-3xl overflow-hidden border-2 border-[#E9C884] p-4 shadow-sm">
        <CelestialDayBackdrop sunLeftPct={70} />
        <div className="relative z-10 flex items-start justify-between gap-2">
          <div>
            <span className="px-2.5 py-0.5 rounded-full bg-white/80 text-[10px] font-black text-[#7A1A22] uppercase">
              {isAstrologer ? tr('Astrologer Desk', 'ஜோதிடர் ஆலோசனை') : tr('Live Consultations', 'நேரடி ஆலோசனை')}
            </span>
            <h2 className="text-lg font-black text-[#4A1419] mt-1.5">
              {isAstrologer ? tr('Consultation & Appointments', 'ஆலோசனை & முன்பதிவுகள்') : tr('My Appointments', 'எனது முன்பதிவுகள்')}
            </h2>
            <p className="text-[11px] font-semibold text-[#6B3A18] mt-0.5">
              {tr(`${appointments.length} scheduled sessions • Google Meet ready`, `${appointments.length} முன்பதிவுகள் • Google Meet தயார்`)}
            </p>
          </div>

          {isAstrologer ? (
            <button
              type="button"
              onClick={toggleOnlineStatus}
              className={`px-3 py-1.5 rounded-full text-[10.5px] font-black flex items-center gap-1.5 shadow-xs tap-scale shrink-0 ${
                isOnline ? 'bg-emerald-600 text-white' : 'bg-stone-700 text-stone-200'
              }`}
            >
              <Radio className="w-3.5 h-3.5" />
              {isOnline ? tr('Online', 'ஆன்லைன்') : tr('Offline', 'ஆஃப்லைன்')}
            </button>
          ) : (
            <button
              type="button"
              onClick={refreshData}
              className="p-2 rounded-xl bg-white/85 text-[#7A1A22] tap-scale shrink-0"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            </button>
          )}
        </div>
      </div>

      {/* Segment Switcher */}
      {!isAstrologer && (
        <div className="grid grid-cols-2 gap-1.5 bg-white p-1.5 rounded-2xl border border-[#EFE2C6]">
          <button
            type="button"
            onClick={() => setSubTab('astrologers')}
            className={`py-2.5 rounded-xl text-xs font-extrabold tap-scale ${
              subTab === 'astrologers' ? 'bg-[#7A1A22] text-[#F6E2B3] shadow-xs' : 'text-stone-600'
            }`}
          >
            {tr('Verified Astrologers', 'ஜோதிடர்கள்')}
          </button>
          <button
            type="button"
            onClick={() => setSubTab('appointments')}
            className={`py-2.5 rounded-xl text-xs font-extrabold tap-scale ${
              subTab === 'appointments' ? 'bg-[#7A1A22] text-[#F6E2B3] shadow-xs' : 'text-stone-600'
            }`}
          >
            {tr(`My Bookings (${appointments.length})`, `எனது பதிவுகள் (${appointments.length})`)}
          </button>
        </div>
      )}

      {/* Client: Astrologer List */}
      {!isAstrologer && subTab === 'astrologers' && (
        <div className="space-y-3">
          {astrologers.map((astro, idx) => (
            <div key={astro.id || idx} className="app-card p-4 space-y-3">
              <div className="flex items-start gap-3">
                <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-[#7A1A22] to-[#A62631] text-[#F6E2B3] font-black text-base flex items-center justify-center shrink-0">
                  {(astro.name || 'A').charAt(0).toUpperCase()}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-sm font-extrabold text-[#4A1419] truncate">{astro.name}</h3>
                    <span className="px-2 py-0.5 rounded-full text-[9.5px] font-extrabold bg-emerald-50 text-emerald-700 border border-emerald-200">
                      {tr('● Online', '● ஆன்லைன்')}
                    </span>
                  </div>
                  <div className="text-[11px] text-stone-500 mt-0.5">{astro.specialization || tr('Vedic Astrology', 'வேத ஜோதிடம்')}</div>
                  <div className="flex items-center gap-3 mt-1 text-[10px] text-stone-500 font-bold">
                    <span className="text-amber-600 inline-flex items-center gap-0.5"><Star className="w-3 h-3 fill-amber-500 text-amber-500" /> 4.9</span>
                    <span>{astro.experience || '5+ yrs'}</span>
                    <span>₹{astro.consultationFee || astro.fee || 499}</span>
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setBookingAstro(astro)}
                className="w-full py-2.5 rounded-xl bg-gradient-to-r from-[#7A1A22] to-[#9E242E] text-[#F6E2B3] text-xs font-extrabold flex items-center justify-center gap-1.5 shadow tap-scale"
              >
                <Video className="w-3.5 h-3.5" />
                {tr('Book Video Consultation', 'வீடியோ ஆலோசனை முன்பதிவு')}
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Appointments List */}
      {(isAstrologer || subTab === 'appointments') && (
        <div className="space-y-3">
          {appointments.length === 0 ? (
            <div className="app-card p-6 text-center space-y-2">
              <Calendar className="w-8 h-8 text-[#D9A94E] mx-auto" />
              <div className="text-xs font-bold text-stone-500">
                {tr('No consultation appointments scheduled yet.', 'இதுவரை ஆலோசனை முன்பதிவுகள் எதுவும் இல்லை.')}
              </div>
            </div>
          ) : (
            appointments.map((apt, idx) => (
              <div key={apt.id || idx} className="app-card p-4 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="text-sm font-black text-[#4A1419] truncate">
                    {isAstrologer ? (apt.clientName || 'Client') : (apt.astrologerName || 'Astrologer')}
                  </div>
                  <span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold bg-amber-50 text-amber-800 border border-amber-200 uppercase">
                    {apt.status || 'Scheduled'}
                  </span>
                </div>
                <div className="flex items-center gap-4 text-[11px] text-stone-500 font-semibold">
                  <span className="flex items-center gap-1"><Calendar className="w-3.5 h-3.5 text-[#7A1A22]" /> {apt.date || '—'}</span>
                  <span className="flex items-center gap-1"><Clock className="w-3.5 h-3.5 text-[#7A1A22]" /> {apt.time || '—'}</span>
                </div>
                {apt.notes && <p className="text-[11px] text-stone-600 bg-[#FAF6EE] p-2.5 rounded-xl">{apt.notes}</p>}

                {/* Astrologer Accept / Decline / Complete Actions */}
                {isAstrologer && (apt.status === 'pending' || apt.status === 'requested') && (
                  <div className="grid grid-cols-2 gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => handleRespondApt(apt.id || apt._id, 'accepted')}
                      className="py-2 rounded-xl bg-emerald-600 text-white text-xs font-extrabold flex items-center justify-center gap-1 tap-scale"
                    >
                      <Check className="w-3.5 h-3.5" /> {tr('Accept', 'ஏற்றுக்கொள்')}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleRespondApt(apt.id || apt._id, 'rejected')}
                      className="py-2 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-extrabold flex items-center justify-center gap-1 tap-scale"
                    >
                      <XCircle className="w-3.5 h-3.5" /> {tr('Decline', 'நிராகரி')}
                    </button>
                  </div>
                )}

                <div className="flex gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => setActiveRoomApt(apt)}
                    className="flex-1 py-2.5 rounded-xl bg-[#7A1A22] text-[#F6E2B3] text-xs font-extrabold flex items-center justify-center gap-1.5 tap-scale"
                  >
                    <MessageCircle className="w-3.5 h-3.5" />
                    {tr('Consultation Room / Chat', 'ஆலோசனை அறை / உரையாடல்')}
                  </button>
                  {isAstrologer && apt.status === 'accepted' && (
                    <button
                      type="button"
                      onClick={() => handleRespondApt(apt.id || apt._id, 'complete')}
                      className="px-3 py-2.5 rounded-xl bg-amber-100 text-amber-900 text-xs font-extrabold tap-scale shrink-0"
                    >
                      {tr('Complete', 'முடி')}
                    </button>
                  )}
                </div>

                {apt.meetLink && (
                  <a
                    href={apt.meetLink}
                    target="_blank"
                    rel="noreferrer"
                    className="w-full py-2.5 rounded-xl bg-emerald-600 text-white text-xs font-extrabold flex items-center justify-center gap-1.5 tap-scale"
                  >
                    <Video className="w-4 h-4" />
                    {tr('Join Google Meet', 'Google Meet-இல் இணையவும்')}
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                )}
              </div>
            ))
          )}
        </div>
      )}

      {/* Client Slot Booking Bottom Sheet */}
      {bookingAstro && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-[2px] flex items-end justify-center" onClick={() => setBookingAstro(null)}>
          <div className="w-full max-w-md bg-[#FFFDF8] rounded-t-3xl p-5 pb-8 shadow-2xl sheet-enter" onClick={(e) => e.stopPropagation()}>
            <div className="w-10 h-1 rounded-full bg-stone-300 mx-auto mb-3" />
            <div className="flex items-center justify-between mb-4">
              <div>
                <h4 className="text-base font-black text-[#4A1419]">{bookingAstro.name}</h4>
                <p className="text-xs text-stone-500">{tr('Select consultation date & time', 'ஆலோசனை தேதி & நேரம்')}</p>
              </div>
              <button type="button" onClick={() => setBookingAstro(null)} className="p-2 rounded-full bg-stone-100"><X className="w-4 h-4" /></button>
            </div>
            <form onSubmit={handleBook} className="space-y-3">
              <div className="grid grid-cols-2 gap-2.5">
                <input type="date" value={slotDate} onChange={(e) => setSlotDate(e.target.value)} className="px-3 py-2.5 rounded-xl bg-[#FAF6EE] border border-[#E7DAC3] text-xs font-bold" />
                <input type="time" value={slotTime} onChange={(e) => setSlotTime(e.target.value)} className="px-3 py-2.5 rounded-xl bg-[#FAF6EE] border border-[#E7DAC3] text-xs font-bold" />
              </div>
              <textarea rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder={tr('Your question...', 'உங்கள் கேள்வி...')} className="w-full p-3 rounded-xl bg-[#FAF6EE] border border-[#E7DAC3] text-xs font-semibold" />
              {bookingMsg && <div className="p-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-bold text-emerald-700 flex items-center gap-1.5"><CheckCircle2 className="w-4 h-4" /> {bookingMsg}</div>}
              <button type="submit" className="w-full py-3.5 rounded-xl bg-[#7A1A22] text-[#F6E2B3] font-extrabold text-sm shadow tap-scale">
                {tr('Confirm Booking', 'முன்பதிவை உறுதி செய்')}
              </button>
            </form>
          </div>
        </div>
      )}
      {/* In-App Consultation Room Modal (Chat + WebRTC / Meet) */}
      {activeRoomApt && (
        <Suspense fallback={null}>
          <ConsultationRoomModal
            appointment={activeRoomApt}
            currentUser={user}
            lang={lang}
            onClose={() => setActiveRoomApt(null)}
          />
        </Suspense>
      )}
    </div>
  );
}
