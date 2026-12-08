import React, { useState, useEffect, useRef, useCallback } from 'react';
import { createPortal } from 'react-dom';
import {
  Video, VideoOff, Mic, MicOff, MonitorUp, PhoneOff, PhoneCall,
  MessageSquare, Send, X, ExternalLink, Copy, Check, Calendar, Clock, RefreshCw, AlertCircle
} from 'lucide-react';
import { API } from '../api';
import { formatDobDDMMYYYY } from '../utils/dateUtils';

const RTC_CONFIG = {
  iceServers: [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun1.l.google.com:19302' }
  ]
};

export default function ConsultationRoomModal({ appointment, currentUser, lang = 'en', onClose }) {
  const isTa = lang === 'ta';
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const chatEndRef = useRef(null);

  // WebRTC state
  const [callState, setCallState] = useState('idle'); // 'idle' | 'connecting' | 'waiting' | 'connected' | 'error'
  const [mediaError, setMediaError] = useState('');
  const [micOn, setMicOn] = useState(true);
  const [camOn, setCamOn] = useState(true);
  const [screenSharing, setScreenSharing] = useState(false);
  const [remoteConnected, setRemoteConnected] = useState(false);

  const localVideoRef = useRef(null);
  const remoteVideoRef = useRef(null);
  const pcRef = useRef(null);
  const localStreamRef = useRef(null);
  const screenStreamRef = useRef(null);
  const lastSignalSeqRef = useRef(0);
  const pendingIceRef = useRef([]);

  const isVideo = !appointment?.appointmentType || appointment.appointmentType === 'online';
  const isCaller = currentUser?.role === 'astrologer' || currentUser?.role === 'company';

  const resolveGoogleMeetInfo = () => {
    let raw = appointment?.googleMeetLink || currentUser?.googleMeetLink || '';
    if (!raw && isCaller) {
      try {
        const prefs = JSON.parse(localStorage.getItem('astrojit_astro_prefs') || '{}');
        raw = prefs.googleMeetLink || '';
      } catch {}
    }
    const clean = String(raw || '').trim();
    if (!clean) return { url: '', code: '' };
    if (/^https?:\/\//i.test(clean)) {
      const code = clean.replace(/^https?:\/\/meet\.google\.com\//i, '').split(/[?#]/)[0].trim();
      return { url: clean, code };
    }
    const code = clean.replace(/^meet\.google\.com\//i, '').replace(/\s+/g, '');
    return { url: `https://meet.google.com/${code}`, code };
  };

  const googleMeet = resolveGoogleMeetInfo();
  const [videoMode, setVideoMode] = useState('google_meet'); // 'google_meet' | 'webrtc'

  const peerName =
    currentUser?.role === 'client'
      ? (appointment?.memberAstrologerName || appointment?.astrologerName || 'Astrologer')
      : (appointment?.clientName || 'Client');

  const cleanupMediaAndPeer = useCallback(() => {
    try {
      if (pcRef.current) {
        pcRef.current.onicecandidate = null;
        pcRef.current.ontrack = null;
        pcRef.current.onconnectionstatechange = null;
        pcRef.current.close();
        pcRef.current = null;
      }
      if (localStreamRef.current) {
        localStreamRef.current.getTracks().forEach((t) => t.stop());
        localStreamRef.current = null;
      }
      if (screenStreamRef.current) {
        screenStreamRef.current.getTracks().forEach((t) => t.stop());
        screenStreamRef.current = null;
      }
      if (localVideoRef.current) localVideoRef.current.srcObject = null;
      if (remoteVideoRef.current) remoteVideoRef.current.srcObject = null;
    } catch {
      // ignore cleanup errors
    }
    pendingIceRef.current = [];
    setRemoteConnected(false);
    setScreenSharing(false);
  }, []);

  const createPeerConnection = useCallback((stream) => {
    if (pcRef.current) {
      pcRef.current.close();
    }
    const pc = new RTCPeerConnection(RTC_CONFIG);
    pcRef.current = pc;

    if (stream) {
      stream.getTracks().forEach((track) => pc.addTrack(track, stream));
    }

    pc.onicecandidate = (evt) => {
      if (evt.candidate && appointment?.id) {
        API.sendAppointmentRtcSignal(appointment.id, 'ice', evt.candidate).catch(() => {});
      }
    };

    pc.ontrack = (evt) => {
      const [remoteStream] = evt.streams || [];
      if (remoteVideoRef.current && remoteStream) {
        remoteVideoRef.current.srcObject = remoteStream;
        setRemoteConnected(true);
        setCallState('connected');
      }
    };

    pc.onconnectionstatechange = () => {
      const st = pc.connectionState;
      if (st === 'connected') {
        setRemoteConnected(true);
        setCallState('connected');
      } else if (st === 'disconnected' || st === 'failed' || st === 'closed') {
        setRemoteConnected(false);
        setCallState((prev) => (prev === 'idle' ? 'idle' : 'waiting'));
      }
    };

    return pc;
  }, [appointment?.id]);

  const sendOffer = useCallback(async () => {
    const pc = pcRef.current;
    if (!pc || !appointment?.id) return;
    try {
      const offer = await pc.createOffer();
      await pc.setLocalDescription(offer);
      await API.sendAppointmentRtcSignal(appointment.id, 'offer', offer);
      setCallState('waiting');
    } catch {
      // ignore offer creation error
    }
  }, [appointment?.id]);

  const startCall = useCallback(async () => {
    if (!isVideo || !appointment?.id) return;
    setMediaError('');
    setCallState('connecting');

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setCallState('error');
      setMediaError(
        isTa
          ? 'உங்கள் உலாவியில் (HTTP IP வழியாக) நேரடி கேமரா அனுமதிக்கப்படவில்லை. localhost அல்லது HTTPS வழியாக திறக்கவும், அல்லது கீழே உள்ள "Open Video Tab" பொத்தானைப் பயன்படுத்தவும்.'
          : 'Browser blocked direct camera access on non-HTTPS LAN IP. Use http://localhost:3005 or HTTPS for built-in video, or click "Open Video Tab" above.'
      );
      return;
    }

    try {
      cleanupMediaAndPeer();
      const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
      localStreamRef.current = stream;
      setMicOn(true);
      setCamOn(true);

      if (localVideoRef.current) {
        localVideoRef.current.srcObject = stream;
      }

      createPeerConnection(stream);

      if (isCaller) {
        await sendOffer();
      } else {
        await API.sendAppointmentRtcSignal(appointment.id, 'ready', null).catch(() => {});
        setCallState('waiting');
      }
    } catch (err) {
      setCallState('error');
      const msg = err?.name === 'NotAllowedError'
        ? (isTa ? 'கேமரா / மைக்ரோஃபோன் அனுமதி மறுக்கப்பட்டது. உலாவி அமைப்பில் அனுமதி வழங்கவும்.' : 'Camera/Microphone permission denied. Please allow access in your browser and click Retry.')
        : (err?.message || (isTa ? 'கேமரா இணைக்க முடியவில்லை.' : 'Unable to access camera/microphone.'));
      setMediaError(msg);
    }
  }, [isVideo, appointment?.id, isTa, cleanupMediaAndPeer, createPeerConnection, isCaller, sendOffer]);

  // Start WebRTC only when user switches to built-in WebRTC mode
  useEffect(() => {
    if (!appointment?.id || !isVideo || videoMode !== 'webrtc') return;
    startCall();
    return () => {
      API.sendAppointmentRtcSignal(appointment.id, 'bye', null).catch(() => {});
      cleanupMediaAndPeer();
    };
  }, [appointment?.id, isVideo, videoMode, startCall, cleanupMediaAndPeer]);

  // Poll WebRTC signals from peer
  useEffect(() => {
    if (!appointment?.id || !isVideo) return;
    let active = true;

    const pollSignals = async () => {
      if (!active) return;
      try {
        const res = await API.getAppointmentRtcSignals(appointment.id, lastSignalSeqRef.current);
        const list = Array.isArray(res?.signals) ? res.signals : [];
        if (typeof res?.latestSeq === 'number' && res.latestSeq > lastSignalSeqRef.current) {
          lastSignalSeqRef.current = res.latestSeq;
        }
        for (const sig of list) {
          if (sig.seq > lastSignalSeqRef.current) lastSignalSeqRef.current = sig.seq;
          const pc = pcRef.current;

          if (sig.type === 'ready' && isCaller && pc) {
            await sendOffer();
          } else if (sig.type === 'offer' && sig.payload && pc) {
            await pc.setRemoteDescription(new RTCSessionDescription(sig.payload));
            for (const cand of pendingIceRef.current) {
              await pc.addIceCandidate(new RTCIceCandidate(cand)).catch(() => {});
            }
            pendingIceRef.current = [];
            const answer = await pc.createAnswer();
            await pc.setLocalDescription(answer);
            await API.sendAppointmentRtcSignal(appointment.id, 'answer', answer);
          } else if (sig.type === 'answer' && sig.payload && pc) {
            if (pc.signalingState !== 'stable') {
              await pc.setRemoteDescription(new RTCSessionDescription(sig.payload));
              for (const cand of pendingIceRef.current) {
                await pc.addIceCandidate(new RTCIceCandidate(cand)).catch(() => {});
              }
              pendingIceRef.current = [];
            }
          } else if (sig.type === 'ice' && sig.payload && pc) {
            if (pc.remoteDescription) {
              await pc.addIceCandidate(new RTCIceCandidate(sig.payload)).catch(() => {});
            } else {
              pendingIceRef.current.push(sig.payload);
            }
          } else if (sig.type === 'bye') {
            setRemoteConnected(false);
            if (remoteVideoRef.current) remoteVideoRef.current.srcObject = null;
            setCallState('waiting');
          }
        }
      } catch {
        // ignore transient signaling error
      }
    };

    const timer = setInterval(pollSignals, 1500);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, [appointment?.id, isVideo, isCaller, sendOffer]);

  // Toggle mic
  const toggleMic = () => {
    const stream = localStreamRef.current;
    if (!stream) return;
    const next = !micOn;
    stream.getAudioTracks().forEach((t) => { t.enabled = next; });
    setMicOn(next);
  };

  // Toggle camera
  const toggleCam = () => {
    const stream = localStreamRef.current;
    if (!stream) return;
    const next = !camOn;
    stream.getVideoTracks().forEach((t) => { t.enabled = next; });
    setCamOn(next);
  };

  // Toggle screen share
  const toggleScreenShare = async () => {
    const pc = pcRef.current;
    if (!pc) return;
    try {
      if (!screenSharing) {
        const scr = await navigator.mediaDevices.getDisplayMedia({ video: true });
        screenStreamRef.current = scr;
        const scrTrack = scr.getVideoTracks()[0];
        const sender = pc.getSenders().find((s) => s.track && s.track.kind === 'video');
        if (sender && scrTrack) await sender.replaceTrack(scrTrack);
        if (localVideoRef.current) localVideoRef.current.srcObject = scr;
        setScreenSharing(true);
        scrTrack.onended = async () => {
          const camTrack = localStreamRef.current?.getVideoTracks()?.[0];
          if (sender && camTrack) await sender.replaceTrack(camTrack);
          if (localVideoRef.current) localVideoRef.current.srcObject = localStreamRef.current;
          setScreenSharing(false);
        };
      } else {
        screenStreamRef.current?.getTracks().forEach((t) => t.stop());
        const camTrack = localStreamRef.current?.getVideoTracks()?.[0];
        const sender = pc.getSenders().find((s) => s.track && s.track.kind === 'video');
        if (sender && camTrack) await sender.replaceTrack(camTrack);
        if (localVideoRef.current) localVideoRef.current.srcObject = localStreamRef.current;
        setScreenSharing(false);
      }
    } catch {
      // user cancelled screen share
    }
  };

  // Chat polling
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
    if (!googleMeet.url) return;
    navigator.clipboard?.writeText(googleMeet.url);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2000);
  };

  const handleOpenGoogleMeet = () => {
    if (!googleMeet.url) return;
    window.open(googleMeet.url, 'AstroJitGoogleMeet', 'width=1080,height=720,noopener,noreferrer');
  };

  const handleCloseModal = () => {
    if (appointment?.id) {
      API.sendAppointmentRtcSignal(appointment.id, 'bye', null).catch(() => {});
    }
    cleanupMediaAndPeer();
    onClose();
  };

  const modalContent = (
    <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-slate-950/80 backdrop-blur-xs p-2 sm:p-4">
      <div className="bg-white dark:bg-[#1E1815] border border-slate-200 dark:border-stone-700 rounded-2xl w-full max-w-6xl h-[92vh] flex flex-col shadow-2xl overflow-hidden">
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
            {isVideo && googleMeet.url && (
              <>
                <button
                  type="button"
                  onClick={handleCopyRoomLink}
                  className="px-2.5 py-1 rounded-lg bg-white/15 hover:bg-white/25 text-xs font-bold flex items-center gap-1 cursor-pointer"
                >
                  {copiedLink ? <Check className="w-3.5 h-3.5 text-emerald-300" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copiedLink ? (isTa ? 'நகலெடுக்கப்பட்டது' : 'Copied') : (isTa ? 'Meet இணைப்பு' : 'Copy Meet Link')}</span>
                </button>
                <button
                  type="button"
                  onClick={handleOpenGoogleMeet}
                  className="px-2.5 py-1 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-black flex items-center gap-1 cursor-pointer"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  <span>{isTa ? 'Google Meet திற' : 'Join Google Meet'}</span>
                </button>
              </>
            )}
            <button
              type="button"
              onClick={handleCloseModal}
              className="p-1.5 rounded-lg bg-white/15 hover:bg-white/25 text-white cursor-pointer"
              title={isTa ? 'மூடு' : 'Close'}
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className={`flex-1 min-h-0 grid ${isVideo ? 'grid-cols-1 lg:grid-cols-12' : 'grid-cols-1'} divide-y lg:divide-y-0 lg:divide-x divide-slate-200 dark:divide-stone-700`}>
          {/* Video Stage: Google Meet Room (Primary) or Built-in WebRTC */}
          {isVideo && videoMode === 'google_meet' && (
            <div className="lg:col-span-8 bg-gradient-to-br from-slate-900 via-[#1b1724] to-slate-950 flex flex-col items-center justify-center p-6 text-center text-white min-h-[320px] lg:min-h-0">
              <div className="max-w-md w-full bg-white/5 border border-white/15 rounded-2xl p-6 space-y-4 shadow-2xl">
                <div className="w-14 h-14 rounded-2xl bg-emerald-500/20 border border-emerald-400/40 flex items-center justify-center mx-auto">
                  <Video className="w-7 h-7 text-emerald-300" />
                </div>
                <div>
                  <h4 className="text-base font-black text-white">
                    {isTa ? 'Google Meet வீடியோ ஆலோசனை' : 'Google Meet Video Consultation'}
                  </h4>
                  <p className="text-xs text-slate-300 mt-1 leading-relaxed">
                    {isTa
                      ? 'Google Meet உங்கள் உலாவியில் பாதுகாப்பான தனி சாளரத்தில் திறக்கும். நேரலை உரையாடல் (Chat) இங்கே தொடர்ந்து செயல்படும்.'
                      : 'Google Meet opens in a dedicated window alongside this portal so your Live Consultation Chat and query remain visible.'}
                  </p>
                </div>

                {googleMeet.url ? (
                  <div className="space-y-3">
                    <div className="bg-slate-950/70 border border-emerald-500/30 rounded-xl px-3.5 py-2.5 text-xs flex items-center justify-between gap-2">
                      <div className="text-left min-w-0">
                        <div className="text-[10px] uppercase font-bold text-emerald-300">
                          {isTa ? 'Google Meet குறியீடு (ID)' : 'Google Meet ID'}
                        </div>
                        <div className="font-mono font-bold text-white truncate">
                          {googleMeet.code || googleMeet.url}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={handleCopyRoomLink}
                        className="px-2.5 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-[11px] font-bold shrink-0 cursor-pointer flex items-center gap-1"
                      >
                        {copiedLink ? <Check className="w-3.5 h-3.5 text-emerald-300" /> : <Copy className="w-3.5 h-3.5" />}
                        <span>{copiedLink ? (isTa ? 'நகல்' : 'Copied') : (isTa ? 'நகலெடு' : 'Copy')}</span>
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={handleOpenGoogleMeet}
                      className="w-full py-2.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-black text-xs sm:text-sm flex items-center justify-center gap-2 shadow-lg cursor-pointer transition-colors"
                    >
                      <ExternalLink className="w-4 h-4" />
                      <span>{isTa ? 'Google Meet-இல் இணைக' : 'Join Google Meet Now'}</span>
                    </button>
                  </div>
                ) : (
                  <div className="bg-amber-500/15 border border-amber-400/40 rounded-xl p-3.5 text-xs text-amber-200 leading-relaxed">
                    {isCaller
                      ? (isTa
                          ? 'உங்கள் ஜோதிடர் சுயவிவரத்தில் (Profile) Google Meet இணைப்பு / ID-ஐ இன்னும் சேர்க்கவில்லை. தயவுசெய்து Profile-இல் சேமிக்கவும்.'
                          : 'No Google Meet Link / ID is configured yet. Please add your Google Meet Link or ID in your Astrologer Profile.')
                      : (isTa
                          ? 'ஜோதிடர் இன்னும் Google Meet இணைப்பைச் சேர்க்கவில்லை. கீழே உள்ள நேரலை உரையாடல் மூலம் தொடர்பு கொள்ளலாம்.'
                          : 'The astrologer has not added a Google Meet link yet. You can use Live Consultation Chat or Built-in Video below.')}
                  </div>
                )}

                <div className="pt-2 border-t border-white/10">
                  <button
                    type="button"
                    onClick={() => setVideoMode('webrtc')}
                    className="text-[11px] font-bold text-indigo-300 hover:text-indigo-200 underline cursor-pointer"
                  >
                    {isTa ? 'அல்லது உள்-போர்டல் நேரடி வீடியோவைப் பயன்படுத்தவும் (WebRTC)' : 'Or use Built-in Portal Video (WebRTC)'}
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Native WebRTC Video Stage (Fallback / Optional Mode) */}
          {isVideo && videoMode === 'webrtc' && (
            <div className="lg:col-span-8 bg-slate-900 relative flex flex-col min-h-[300px] lg:min-h-0 overflow-hidden">
              {/* Remote Video */}
              <video
                ref={remoteVideoRef}
                autoPlay
                playsInline
                className="w-full h-full object-cover flex-1 bg-slate-950"
              />

              {/* Status / Waiting / Error Overlay when remote video isn't connected yet */}
              {!remoteConnected && (
                <div className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center bg-gradient-to-b from-slate-900/90 to-slate-950/95 text-white pointer-events-auto">
                  {callState === 'error' ? (
                    <div className="max-w-md space-y-3 bg-slate-800/80 border border-amber-500/40 rounded-2xl p-5">
                      <AlertCircle className="w-9 h-9 text-amber-400 mx-auto" />
                      <h4 className="text-sm font-black text-amber-300">
                        {isTa ? 'நேரடி வீடியோ அணுகல் தேவை' : 'Camera / Secure Context Notice'}
                      </h4>
                      <p className="text-xs text-slate-200 leading-relaxed">{mediaError}</p>
                      <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                        <button
                          type="button"
                          onClick={startCall}
                          className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                        >
                          <RefreshCw className="w-3.5 h-3.5" />
                          <span>{isTa ? 'மீண்டும் முயற்சி' : 'Retry Camera'}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => { cleanupMediaAndPeer(); setVideoMode('google_meet'); }}
                          className="px-3.5 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-black flex items-center gap-1.5 cursor-pointer"
                        >
                          <ExternalLink className="w-3.5 h-3.5" />
                          <span>{isTa ? 'Google Meet-க்கு மாறு' : 'Switch to Google Meet'}</span>
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-2.5 max-w-sm">
                      <div className="w-16 h-16 rounded-full bg-indigo-600/25 border-2 border-indigo-400/50 flex items-center justify-center mx-auto">
                        <Video className="w-7 h-7 text-indigo-300 animate-pulse" />
                      </div>
                      <div className="text-sm font-bold">
                        {callState === 'connecting'
                          ? (isTa ? 'கேமரா & மைக்ரோஃபோன் இணைக்கப்படுகிறது...' : 'Connecting camera & microphone...')
                          : (isTa ? `${peerName} வீடியோவில் இணையும் வரை காத்திருக்கிறது...` : `Waiting for ${peerName} to join video...`)}
                      </div>
                      <p className="text-[11px] text-slate-400">
                        {isTa
                          ? 'இருவரும் இந்த ஆலோசனை அறையைத் திறந்தவுடன் நேரடி வீடியோ தானாக இணையும்.'
                          : 'Live video connects automatically as soon as both participants open this room.'}
                      </p>
                    </div>
                  )}
                </div>
              )}

              {/* Local Picture-in-Picture Self View */}
              <div className="absolute bottom-16 right-3 w-32 sm:w-44 aspect-video rounded-xl overflow-hidden border-2 border-white/30 bg-slate-950 shadow-xl z-10">
                <video
                  ref={localVideoRef}
                  autoPlay
                  muted
                  playsInline
                  className="w-full h-full object-cover"
                />
                <span className="absolute bottom-1 left-1.5 text-[9px] font-bold px-1.5 py-0.5 rounded bg-black/60 text-white">
                  {isTa ? 'நீங்கள்' : 'You'}
                </span>
              </div>

              {/* Call Controls Bar */}
              <div className="absolute bottom-3 left-1/2 -translate-x-1/2 z-20 flex items-center gap-2 bg-slate-950/85 border border-white/15 backdrop-blur-md px-3.5 py-2 rounded-full shadow-2xl">
                <button
                  type="button"
                  onClick={toggleMic}
                  className={`p-2.5 rounded-full transition-colors cursor-pointer ${
                    micOn ? 'bg-slate-800 hover:bg-slate-700 text-white' : 'bg-rose-600 hover:bg-rose-700 text-white'
                  }`}
                  title={micOn ? 'Mute Mic' : 'Unmute Mic'}
                >
                  {micOn ? <Mic className="w-4 h-4" /> : <MicOff className="w-4 h-4" />}
                </button>
                <button
                  type="button"
                  onClick={toggleCam}
                  className={`p-2.5 rounded-full transition-colors cursor-pointer ${
                    camOn ? 'bg-slate-800 hover:bg-slate-700 text-white' : 'bg-rose-600 hover:bg-rose-700 text-white'
                  }`}
                  title={camOn ? 'Turn Off Camera' : 'Turn On Camera'}
                >
                  {camOn ? <Video className="w-4 h-4" /> : <VideoOff className="w-4 h-4" />}
                </button>
                <button
                  type="button"
                  onClick={toggleScreenShare}
                  className={`p-2.5 rounded-full transition-colors cursor-pointer ${
                    screenSharing ? 'bg-indigo-600 text-white' : 'bg-slate-800 hover:bg-slate-700 text-white'
                  }`}
                  title={screenSharing ? 'Stop Screen Share' : 'Share Screen (Horoscope)'}
                >
                  <MonitorUp className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={startCall}
                  className="p-2.5 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white transition-colors cursor-pointer"
                  title="Reconnect Video"
                >
                  <PhoneCall className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={handleCloseModal}
                  className="p-2.5 rounded-full bg-rose-600 hover:bg-rose-700 text-white transition-colors cursor-pointer"
                  title="Leave Call"
                >
                  <PhoneOff className="w-4 h-4" />
                </button>
              </div>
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
                          : 'bg-white dark:bg-[#241D19] text-slate-800 dark:text-stone-100 border border-slate-200 dark:border-stone-700 rounded-bl-xs'
                      }`}>
                        <div className="text-[10px] opacity-75 font-bold mb-0.5">{m.senderName}</div>
                        <div className="whitespace-pre-wrap leading-relaxed">{m.text}</div>
                      </div>
                    </div>
                  );
                })
              )}
              <div ref={chatEndRef} />
            </div>

            <form onSubmit={handleSend} className="p-2.5 border-t border-slate-200 dark:border-stone-800 bg-white dark:bg-[#1E1815] flex items-center gap-2">
              <input
                type="text"
                value={text}
                onChange={(e) => setText(e.target.value)}
                placeholder={isTa ? 'செய்தியைத் தட்டச்சு செய்க...' : 'Type your message...'}
                className="flex-1 px-3 py-2 rounded-xl border border-slate-200 dark:border-stone-700 bg-slate-50 dark:bg-stone-900 text-xs text-slate-900 dark:text-stone-100 focus:outline-none focus:border-indigo-500"
              />
              <button
                type="submit"
                disabled={sending || !text.trim()}
                className="px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold disabled:opacity-50 cursor-pointer flex items-center gap-1"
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

  return createPortal(modalContent, document.body);
}
