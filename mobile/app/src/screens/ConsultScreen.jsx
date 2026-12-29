import React, { useState, useEffect } from 'react';
import { Video, Star, Clock, Calendar, CheckCircle2, MessageCircle, X, ExternalLink } from 'lucide-react';
import { API } from '@shared/api';

export default function ConsultScreen({ lang, user, astrologers, onRequireAuth }) {
  const tr = (en, ta) => (lang === 'ta' ? ta : en);

  const [subTab, setSubTab] = useState('astrologers');
  const [appointments, setAppointments] = useState([]);
  const [bookingAstro, setBookingAstro] = useState(null);
  const [slotDate, setSlotDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [slotTime, setSlotTime] = useState('11:00');
  const [notes, setNotes] = useState('');
  const [bookingLoading, setBookingLoading] = useState(false);
  const [bookingMsg, setBookingMsg] = useState('');

  useEffect(() => {
    if (user) {
      API.getMyAppointments()
        .then((res) => setAppointments(res?.appointments || res || []))
        .catch(() => {});
    }
  }, [user]);

  const list = astrologers?.length ? astrologers : [
    { id: 'astro-1', name: 'Balaji Astrologer', specialization: 'Thirukanitha & Matchmaking', experience: '15+ yrs', languages: 'Tamil, English', consultationFee: 499, isOnline: true },
    { id: 'astro-2', name: 'Dharshan R', specialization: 'Vedic Horoscope & Prasannam', experience: '10+ yrs', languages: 'Tamil, Telugu, English', consultationFee: 399, isOnline: true },
  ];

  const handleBook = async (e) => {
    e.preventDefault();
    if (!user) {
      onRequireAuth();
      return;
    }
    setBookingLoading(true);
    setBookingMsg('');
    try {
      await API.bookAppointment({
        astrologerId: bookingAstro.id || bookingAstro._id,
        astrologerName: bookingAstro.name,
        date: slotDate,
        time: slotTime,
        notes,
      });
      setBookingMsg(tr('Appointment requested successfully!', 'ஆலோசனை முன்பதிவு வெற்றிகரமாக அனுப்பப்பட்டது!'));
      const res = await API.getMyAppointments().catch(() => null);
      if (res) setAppointments(res.appointments || res || []);
      setTimeout(() => {
        setBookingAstro(null);
        setBookingMsg('');
        setSubTab('appointments');
      }, 1200);
    } catch (err) {
      setBookingMsg(err?.message || tr('Booking failed.', 'முன்பதிவு தோல்வி.'));
    } finally {
      setBookingLoading(false);
    }
  };

  return (
    <div className="px-4 pt-4 space-y-4 screen-enter">
      {/* Segment Switcher */}
      <div className="grid grid-cols-2 gap-1.5 bg-white p-1.5 rounded-2xl border border-[#EFE5D3]">
        <button
          type="button"
          onClick={() => setSubTab('astrologers')}
          className={`py-2.5 rounded-xl text-xs font-extrabold tap-scale ${
            subTab === 'astrologers' ? 'bg-[#7A1A22] text-[#F6E2B3] shadow-sm' : 'text-stone-600'
          }`}
        >
          {tr('Verified Astrologers', 'ஜோதிடர்கள்')}
        </button>
        <button
          type="button"
          onClick={() => setSubTab('appointments')}
          className={`py-2.5 rounded-xl text-xs font-extrabold tap-scale ${
            subTab === 'appointments' ? 'bg-[#7A1A22] text-[#F6E2B3] shadow-sm' : 'text-stone-600'
          }`}
        >
          {tr(`My Bookings (${appointments.length})`, `எனது பதிவுகள் (${appointments.length})`)}
        </button>
      </div>

      {/* Astrologers List */}
      {subTab === 'astrologers' && (
        <div className="space-y-3">
          {list.map((astro) => (
            <div key={astro.id || astro.username} className="app-card p-4">
              <div className="flex items-start gap-3">
                <div className="w-13 h-13 rounded-2xl bg-gradient-to-br from-[#7A1A22] to-[#A62631] text-[#F6E2B3] font-extrabold text-lg flex items-center justify-center shrink-0 shadow">
                  {(astro.name || 'A').charAt(0).toUpperCase()}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-sm font-extrabold text-stone-900 truncate">{astro.name}</h3>
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold shrink-0 ${
                      astro.isOnline !== false ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 'bg-stone-100 text-stone-500'
                    }`}>
                      {astro.isOnline !== false ? tr('● Online', '● ஆன்லைன்') : tr('Offline', 'ஆஃப்லைன்')}
                    </span>
                  </div>
                  <div className="text-[11px] text-stone-600 font-semibold mt-0.5">
                    {astro.specialization || tr('Vedic Astrology & Matchmaking', 'வேத ஜோதிடம் & பொருத்தம்')}
                  </div>
                  <div className="flex items-center gap-3 mt-1.5 text-[10px] text-stone-500 font-semibold">
                    <span className="inline-flex items-center gap-0.5 text-amber-600 font-bold">
                      <Star className="w-3 h-3 fill-amber-500 text-amber-500" /> 4.9
                    </span>
                    <span>{astro.experience || '10+ yrs'}</span>
                    <span>{astro.languages || 'Tamil, English'}</span>
                  </div>
                </div>
              </div>

              <div className="mt-3.5 pt-3 border-t border-[#F3ECE0] flex items-center justify-between">
                <div>
                  <div className="text-[10px] text-stone-400 font-bold uppercase">{tr('Consultation', 'ஆலோசனை கட்டணம்')}</div>
                  <div className="text-sm font-black text-[#7A1A22]">₹{astro.consultationFee || astro.fee || 499}</div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    if (!user) return onRequireAuth();
                    setBookingAstro(astro);
                  }}
                  className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-[#7A1A22] to-[#9E242E] text-[#F6E2B3] text-xs font-extrabold flex items-center gap-1.5 shadow tap-scale"
                >
                  <Video className="w-3.5 h-3.5" />
                  {tr('Book Video Call', 'வீடியோ ஆலோசனை')}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* My Appointments List */}
      {subTab === 'appointments' && (
        <div className="space-y-3">
          {!user ? (
            <div className="app-card p-6 text-center space-y-3">
              <p className="text-xs font-semibold text-stone-600">
                {tr('Sign in to view and join your booked consultations.', 'உங்கள் ஆலோசனைகளைப் பார்க்க உள்நுழையவும்.')}
              </p>
              <button
                type="button"
                onClick={onRequireAuth}
                className="px-5 py-2.5 rounded-xl bg-[#7A1A22] text-[#F6E2B3] text-xs font-extrabold tap-scale"
              >
                {tr('Sign In', 'உள்நுழை')}
              </button>
            </div>
          ) : appointments.length === 0 ? (
            <div className="app-card p-6 text-center text-xs font-semibold text-stone-500">
              {tr('No consultations booked yet. Choose an astrologer to book your first session.', 'இதுவரை ஆலோசனை எதுவும் பதிவு செய்யப்படவில்லை.')}
            </div>
          ) : (
            appointments.map((apt, idx) => (
              <div key={apt.id || idx} className="app-card p-4 space-y-2.5">
                <div className="flex items-center justify-between">
                  <div className="text-sm font-extrabold text-stone-900">
                    {apt.astrologerName || apt.clientName || tr('Astrology Session', 'ஜோதிட ஆலோசனை')}
                  </div>
                  <span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold bg-amber-50 text-amber-800 border border-amber-200 uppercase">
                    {apt.status || 'Scheduled'}
                  </span>
                </div>
                <div className="flex items-center gap-4 text-[11px] text-stone-500 font-semibold">
                  <span className="flex items-center gap-1"><Calendar className="w-3.5 h-3.5 text-[#7A1A22]" /> {apt.date || '—'}</span>
                  <span className="flex items-center gap-1"><Clock className="w-3.5 h-3.5 text-[#7A1A22]" /> {apt.time || '—'}</span>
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

      {/* Booking Bottom Sheet */}
      {bookingAstro && (
        <div
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-[2px] flex items-end justify-center"
          onClick={() => setBookingAstro(null)}
        >
          <div
            className="w-full max-w-md bg-[#FFFDF8] rounded-t-3xl p-5 pb-8 shadow-2xl sheet-enter"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="w-10 h-1 rounded-full bg-stone-300 mx-auto mb-3" />
            <div className="flex items-center justify-between mb-4">
              <div>
                <h4 className="text-base font-extrabold text-stone-900">{bookingAstro.name}</h4>
                <p className="text-xs text-stone-500">{tr('Select preferred consultation slot', 'ஆலோசனை நேரத்தைத் தேர்ந்தெடுக்கவும்')}</p>
              </div>
              <button type="button" onClick={() => setBookingAstro(null)} className="p-2 rounded-full bg-stone-100">
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleBook} className="space-y-3">
              <div className="grid grid-cols-2 gap-2.5">
                <div className="bg-[#FAF6EE] border border-[#E7DAC3] rounded-xl p-2.5">
                  <label className="text-[10px] font-bold uppercase text-stone-400 block">{tr('Date', 'தேதி')}</label>
                  <input type="date" value={slotDate} onChange={(e) => setSlotDate(e.target.value)} className="w-full text-xs font-bold bg-transparent mt-0.5 focus:outline-none" />
                </div>
                <div className="bg-[#FAF6EE] border border-[#E7DAC3] rounded-xl p-2.5">
                  <label className="text-[10px] font-bold uppercase text-stone-400 block">{tr('Time', 'நேரம்')}</label>
                  <input type="time" value={slotTime} onChange={(e) => setSlotTime(e.target.value)} className="w-full text-xs font-bold bg-transparent mt-0.5 focus:outline-none" />
                </div>
              </div>

              <textarea
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder={tr('Your question (Marriage, Career, Health, Muhurtham...)', 'உங்கள் கேள்வி (திருமணம், தொழில், உடல்நலம்...)')}
                className="w-full p-3 rounded-xl bg-[#FAF6EE] border border-[#E7DAC3] text-xs font-semibold focus:outline-none"
              />

              {bookingMsg && (
                <div className="p-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-bold text-emerald-700 flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4" /> {bookingMsg}
                </div>
              )}

              <button
                type="submit"
                disabled={bookingLoading}
                className="w-full py-3.5 rounded-xl bg-[#7A1A22] text-[#F6E2B3] font-extrabold text-sm shadow tap-scale"
              >
                {bookingLoading ? tr('Confirming...', 'உறுதிப்படுத்துகிறது...') : tr('Confirm Consultation Slot', 'நேரத்தை உறுதி செய்')}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
