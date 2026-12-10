import React, { useState, useEffect } from 'react';
import { Bell, Check, Sparkles, MessageCircle, ShieldCheck, Share2, Copy, ExternalLink, Globe } from 'lucide-react';
import { API } from '../api';
import { useAuth } from '../context/AuthContext';
import { useLang } from '../i18n';
import Logo from './Logo';

const WHATSAPP_LANGUAGES = [
  { id: 'en', label: 'English' },
  { id: 'ta', label: 'தமிழ்' },
  { id: 'kn', label: 'ಕನ್ನಡ' },
  { id: 'hi', label: 'हिन्दी' },
  { id: 'te', label: 'తెలుగు' },
  { id: 'bn', label: 'বাংলা' },
];

export default function AlertsSubscriptionModal({ isOpen, onClose, panchang }) {
  const { user } = useAuth();
  const { lang, t } = useLang();
  const [mobile, setMobile] = useState(user?.mobile || '');
  const [receivePanchang, setReceivePanchang] = useState(true);
  const [receiveRahuKalam, setReceiveRahuKalam] = useState(true);
  const [receiveHoroscope, setReceiveHoroscope] = useState(true);
  const [loading, setLoading] = useState(false);
  const [previewMsg, setPreviewMsg] = useState(null);
  const [directUrl, setDirectUrl] = useState('');
  const [shareUrl, setShareUrl] = useState('');
  const [copied, setCopied] = useState(false);
  const [waTemplates, setWaTemplates] = useState(null);
  const [shareLang, setShareLang] = useState(lang || 'en');

  useEffect(() => {
    setShareLang(lang || 'en');
  }, [lang, isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    let mounted = true;
    API.getWhatsappTemplate()
      .then((res) => {
        if (mounted && res?.templates) setWaTemplates(res.templates);
      })
      .catch(() => {});
    return () => {
      mounted = false;
    };
  }, [isOpen]);

  if (!isOpen) return null;

  const handleSubscribe = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await API.subscribeAlerts({
        mobile,
        receivePanchangam: receivePanchang,
        receiveRahuKalam,
        receiveHoroscopeTips: receiveHoroscope,
        lang: shareLang,
      });

      setPreviewMsg(res.messagePreview);
      setDirectUrl(res.whatsappDirectUrl);
      setShareUrl(res.whatsappShareUrl);

      // Open WhatsApp directly in new tab/app
      if (res.whatsappDirectUrl) {
        window.open(res.whatsappDirectUrl, '_blank');
      }
    } catch (err) {
      alert('Subscription failed: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = () => {
    if (previewMsg) {
      navigator.clipboard.writeText(previewMsg);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    }
  };

  const renderWhatsappTemplate = (tpl, targetLang = shareLang) => {
    const isTa = targetLang === 'ta';
    const map = {
      '{{date}}': panchang?.formattedDate || new Date().toLocaleDateString(),
      '{{tamilDate}}': isTa ? (panchang?.tamilDate?.fullTa || panchang?.tamilDate?.fullEn || '') : (panchang?.tamilDate?.fullEn || ''),
      '{{city}}': panchang?.city || 'Chennai',
      '{{vaara}}': panchang?.vaar?.name || panchang?.weekday?.name || '',
      '{{vaaraLord}}': panchang?.vaar?.lord || panchang?.weekday?.lord || '',
      '{{tithi}}': panchang?.tithi?.name || '',
      '{{tithiEnd}}': panchang?.tithi?.endTime || '',
      '{{paksha}}': panchang?.tithi?.paksha || '',
      '{{nakshatra}}': panchang?.nakshatra?.name || '',
      '{{nakshatraEnd}}': panchang?.nakshatra?.endTime || '',
      '{{nakshatraLord}}': panchang?.nakshatra?.lord || '',
      '{{yoga}}': panchang?.yoga?.name || '',
      '{{karana}}': panchang?.karana?.name || '',
      '{{amirthathiYogam}}': isTa ? (panchang?.amirthathiYogam?.ta || panchang?.amirthathiYogam?.en || '') : (panchang?.amirthathiYogam?.en || ''),
      '{{nokkuNaal}}': isTa ? (panchang?.nokkuNaal?.ta || panchang?.nokkuNaal?.en || '') : (panchang?.nokkuNaal?.en || ''),
      '{{soolam}}': isTa ? (panchang?.soolam?.labelTa || panchang?.soolam?.labelEn || '') : (panchang?.soolam?.labelEn || ''),
      '{{nallaNeramMorning}}': panchang?.nallaNeram?.morning || '',
      '{{nallaNeramEvening}}': panchang?.nallaNeram?.evening || '',
      '{{gowriMorning}}': panchang?.gowriNallaNeram?.morning || '',
      '{{gowriEvening}}': panchang?.gowriNallaNeram?.evening || '',
      '{{abhijit}}': panchang?.timings?.abhijitMuhurat || '',
      '{{brahmaMuhurat}}': panchang?.timings?.brahmaMuhurat || '',
      '{{amritKalam}}': panchang?.timings?.amritKalam || '',
      '{{rahu}}': panchang?.timings?.rahuKalam || panchang?.rahuKalam || '',
      '{{yamagandam}}': panchang?.timings?.yamagandam || panchang?.yamagandam || '',
      '{{kuligai}}': panchang?.timings?.gulikaKalam || panchang?.gulikaKalam || '',
      '{{sunrise}}': panchang?.sunMoonTimes?.sunrise || '',
      '{{sunset}}': panchang?.sunMoonTimes?.sunset || '',
      '{{moonrise}}': panchang?.sunMoonTimes?.moonrise || '',
      '{{moonset}}': panchang?.sunMoonTimes?.moonset || '',
      '{{url}}': 'https://astrojit.co.in/',
    };
    let out = String(tpl || '');
    for (const [k, v] of Object.entries(map)) {
      out = out.split(k).join(v);
    }
    return out;
  };

  const handleQuickShare = () => {
    let cleanPhone = (mobile || user?.mobile || '').replace(/\D/g, '');
    if (cleanPhone.length === 10) cleanPhone = '91' + cleanPhone;
    const customTpl = waTemplates?.[shareLang] || waTemplates?.en;
    const defaultText = `🌟 Astrojit Daily Vedic Panchangam & Kundli\nDate: ${panchang?.formattedDate || new Date().toLocaleDateString()}\nVaara: ${panchang?.vaar?.name || ''}\nTithi: ${panchang?.tithi?.name || ''}\nNakshatra: ${panchang?.nakshatra?.name || ''}\nAbhijit Muhurat: ${panchang?.timings?.abhijitMuhurat || ''}\nRahu Kalam: ${panchang?.timings?.rahuKalam || ''}\nhttps://astrojit.co.in/`;
    const fallbackText = previewMsg || (customTpl ? renderWhatsappTemplate(customTpl, shareLang) : defaultText);
    const url = cleanPhone
      ? `https://api.whatsapp.com/send?phone=${cleanPhone}&text=${encodeURIComponent(fallbackText)}`
      : `https://api.whatsapp.com/send?text=${encodeURIComponent(fallbackText)}`;
    window.open(url, '_blank');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-3 sm:p-4 overflow-y-auto">
      <div className="bg-white dark:bg-[#1E1815] border border-slate-200 dark:border-stone-700 rounded-3xl max-w-lg w-full p-5 sm:p-6 shadow-2xl my-6">
        <div className="flex justify-between items-center pb-3 border-b border-slate-100 dark:border-stone-800">
          <div>
            <h3 className="text-base sm:text-lg font-bold text-slate-900 dark:text-stone-100 flex items-center gap-2">
              <MessageCircle className="w-5 h-5 text-emerald-600" />
              <span>{lang === 'ta' ? 'வாட்ஸ்அப் பஞ்சாங்க அறிவிப்புகள்' : lang === 'kn' ? 'ವಾಟ್ಸಾಪ್ ಪಂಚಾಂಗ ಎಚ್ಚರಿಕೆಗಳು' : 'WhatsApp Daily Panchangam Alerts'}</span>
            </h3>
            <p className="text-xs text-slate-500 dark:text-stone-400">
              {lang === 'ta' ? 'தினசரி காலை பஞ்சாங்கம், அபிஜித் முகூர்த்தம் & இராகு கால எச்சரிக்கை' : lang === 'kn' ? 'ದೈನಂದಿನ ಬೆಳಗಿನ ಪಂಚಾಂಗ, ಅಭಿಜಿತ್ ಮುಹೂರ್ತ ಮತ್ತು ರಾಹು ಕಾಲದ ಮಾಹಿತಿ' : 'Instant morning Panchang, Abhijit Muhurat & Rahu alerts on your mobile'}
            </p>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-700 dark:hover:text-stone-200 text-lg font-bold px-2 py-1 rounded-lg hover:bg-slate-100 dark:hover:bg-stone-800 transition-colors cursor-pointer">
            ✕
          </button>
        </div>

        {previewMsg ? (
          <div className="mt-4 space-y-4">
            <div className="bg-emerald-50 dark:bg-emerald-950/35 border border-emerald-300 dark:border-emerald-700/60 p-3 rounded-2xl flex items-center gap-2.5 text-xs text-emerald-950 dark:text-emerald-200 font-medium">
              <ShieldCheck className="w-5 h-5 text-emerald-600 shrink-0" />
              <div>
                <strong className="block text-emerald-900 dark:text-emerald-300 font-bold">
                  {lang === 'ta' ? 'வாட்ஸ்அப் செய்தி தயாராக உள்ளது!' : lang === 'kn' ? 'ವಾಟ್ಸಾಪ್ ಸಂದೇಶ ಸಿದ್ಧವಾಗಿದೆ!' : 'WhatsApp Dispatch Activated & Ready!'}
                </strong>
                <span>
                  {lang === 'ta' ? 'கீழே உள்ள பொத்தானை அழுத்தி வாட்ஸ்அப்பில் நேரடியாகத் திறக்கலாம்.' : lang === 'kn' ? 'ಕೆಳಗಿನ ಬಟನ್ ಕ್ಲಿಕ್ ಮಾಡಿ ವಾಟ್ಸಾಪ್‌ನಲ್ಲಿ ತಕ್ಷಣ ತೆರೆಯಿರಿ.' : 'Click below to open WhatsApp chat or share with family & friends.'}
                </span>
              </div>
            </div>

            {/* Direct WhatsApp Action Buttons */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
              {directUrl && (
                <a
                  href={directUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold px-4 py-2.5 rounded-xl text-xs flex items-center justify-center gap-2 shadow-xs transition-all cursor-pointer text-center"
                >
                  <MessageCircle className="w-4 h-4" />
                  <span>{lang === 'ta' ? 'வாட்ஸ்அப்பில் திறக்கவும்' : lang === 'kn' ? 'ವಾಟ್ಸಾಪ್‌ನಲ್ಲಿ ತೆರೆಯಿರಿ' : 'Open in WhatsApp'}</span>
                </a>
              )}

              <a
                href={shareUrl || `https://api.whatsapp.com/send?text=${encodeURIComponent(previewMsg)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="bg-teal-600 hover:bg-teal-700 text-white font-bold px-4 py-2.5 rounded-xl text-xs flex items-center justify-center gap-2 shadow-xs transition-all cursor-pointer text-center"
              >
                <Share2 className="w-4 h-4" />
                <span>{lang === 'ta' ? 'வாட்ஸ்அப்பில் பகிரவும்' : lang === 'kn' ? 'ವಾಟ್ಸಾಪ್‌ನಲ್ಲಿ ಹಂಚಿಕೊಳ್ಳಿ' : 'Share to Any Chat/Group'}</span>
              </a>
            </div>

            {/* WhatsApp Message Preview UI */}
            <div className="bg-[#EFEAE2] border border-[#d1d7db] rounded-2xl p-4 text-xs font-sans shadow-xs space-y-2">
              <div className="flex items-center justify-between pb-2 border-b border-slate-300 dark:border-stone-600">
                <div className="flex items-center gap-2">
                  <Logo size="xs" iconOnly={true} />
                  <div>
                    <div className="font-bold text-slate-900 dark:text-stone-100 text-xs">Astrojit Official Dispatch</div>
                    <div className="text-[10px] text-slate-500 dark:text-stone-400">Verified Service • Daily Panchangam</div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleCopy}
                  className="bg-white dark:bg-[#1E1815] hover:bg-slate-100 dark:hover:bg-stone-800 text-slate-700 dark:text-stone-300 px-2.5 py-1 rounded-lg border border-slate-300 dark:border-stone-600 text-[11px] font-bold flex items-center gap-1 cursor-pointer transition-colors"
                >
                  {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5 text-slate-600 dark:text-stone-400" />}
                  <span>{copied ? (lang === 'ta' ? 'நகலெடுக்கப்பட்டது!' : 'Copied!') : (lang === 'ta' ? 'நகலெடு' : 'Copy Text')}</span>
                </button>
              </div>

              <div className="bg-white dark:bg-[#1E1815] p-3.5 rounded-xl text-slate-900 dark:text-stone-100 whitespace-pre-line leading-relaxed text-[11px] font-mono border-l-4 border-emerald-500 shadow-2xs max-h-56 overflow-y-auto">
                {previewMsg}
              </div>
            </div>

            <div className="flex justify-end pt-1">
              <button
                onClick={onClose}
                className="bg-slate-100 dark:bg-stone-800/80 hover:bg-slate-200 dark:hover:bg-stone-700 text-slate-700 dark:text-stone-300 font-bold px-6 py-2 rounded-xl text-xs transition-colors cursor-pointer"
              >
                {lang === 'ta' ? 'மூடுக' : lang === 'kn' ? 'ಮುಚ್ಚಿ' : 'Done & Close'}
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubscribe} className="space-y-4 mt-3 text-xs">
            <div>
              <label className="text-slate-800 dark:text-stone-200 font-bold block mb-1">
                {lang === 'ta' ? 'வாட்ஸ்அப் மொபைல் எண் *' : lang === 'kn' ? 'ವಾಟ್ಸಾಪ್ ಮೊಬೈಲ್ ಸಂಖ್ಯೆ *' : 'WhatsApp / SMS Mobile Number *'}
              </label>
              <div className="relative">
                <span className="absolute left-3 top-2.5 text-slate-500 dark:text-stone-400 font-semibold text-xs">+91</span>
                <input
                  type="tel"
                  required
                  value={mobile.length > 10 ? mobile.slice(-10) : mobile}
                  onChange={(e) => setMobile(e.target.value)}
                  placeholder="9876543210"
                  className="w-full bg-slate-50 dark:bg-stone-900/70 border border-slate-300 dark:border-stone-600 rounded-xl pl-12 pr-3 py-2 text-slate-900 dark:text-stone-100 focus:outline-none focus:border-emerald-500 font-medium"
                />
              </div>
              <span className="text-[10px] text-slate-400 mt-1 block">
                {lang === 'ta' ? 'உங்கள் எண்ணுக்கு தினசரி காலை 6:00 மணிக்கு பஞ்சாங்கம் அனுப்பப்படும்' : lang === 'kn' ? 'ನಿಮ್ಮ ಸಂಖ್ಯೆಗೆ ಪ್ರತಿದಿನ ಬೆಳಿಗ್ಗೆ 6:00 ಗಂಟೆಗೆ ಪಂಚಾಂಗ ತಲುಪಲಿದೆ' : 'Daily sunrise alert will be dispatched to this WhatsApp number'}
              </span>
            </div>

            <div className="space-y-2.5 bg-slate-50 dark:bg-stone-900/70 p-3.5 rounded-2xl border border-slate-200 dark:border-stone-700">
              <span className="text-slate-700 dark:text-stone-300 font-bold block text-[11px] uppercase tracking-wider">
                {lang === 'ta' ? 'அறிவிப்பு விருப்பங்களைத் தேர்ந்தெடுக்கவும்:' : lang === 'kn' ? 'ಎಚ್ಚರಿಕೆ ಆದ್ಯತೆಗಳನ್ನು ಆಯ್ಕೆಮಾಡಿ:' : 'Select Alert Preferences:'}
              </span>

              <label className="flex items-center gap-2.5 text-slate-700 dark:text-stone-300 cursor-pointer font-medium">
                <input
                  type="checkbox"
                  checked={receivePanchang}
                  onChange={(e) => setReceivePanchang(e.target.checked)}
                  className="accent-emerald-600 w-4 h-4 rounded cursor-pointer"
                />
                <span>{lang === 'ta' ? 'தினசரி காலை பஞ்சாங்கம் & திதி (காலை 06:00)' : lang === 'kn' ? 'ದೈನಂದಿನ ಬೆಳಗಿನ ಪಂಚಾಂಗ ಮತ್ತು ತಿಥಿ (ಬೆಳಿಗ್ಗೆ 06:00)' : 'Daily Morning Panchangam & Tithi at 06:00 AM'}</span>
              </label>

              <label className="flex items-center gap-2.5 text-slate-700 dark:text-stone-300 cursor-pointer font-medium">
                <input
                  type="checkbox"
                  checked={receiveRahuKalam}
                  onChange={(e) => setReceiveRahuKalam(e.target.checked)}
                  className="accent-emerald-600 w-4 h-4 rounded cursor-pointer"
                />
                <span>{lang === 'ta' ? 'இராகு கால எச்சரிக்கை (தொடங்குவதற்கு 30 நிமிடங்களுக்கு முன்)' : lang === 'kn' ? 'ರಾಹು ಕಾಲ ಮುನ್ನೆಚ್ಚರಿಕೆ (30 ನಿಮಿಷಗಳ ಮೊದಲು)' : 'Rahu Kalam Pre-Warning (30 mins before onset)'}</span>
              </label>

              <label className="flex items-center gap-2.5 text-slate-700 dark:text-stone-300 cursor-pointer font-medium">
                <input
                  type="checkbox"
                  checked={receiveHoroscope}
                  onChange={(e) => setReceiveHoroscope(e.target.checked)}
                  className="accent-emerald-600 w-4 h-4 rounded cursor-pointer"
                />
                <span>{lang === 'ta' ? 'சுப முகூர்த்தம் & நவரத்தின வழிகாட்டுதல்' : lang === 'kn' ? 'ಶುಭ ಮುಹೂರ್ತ ಮತ್ತು ರತ್ನ ಸಲಹೆಗಳು' : 'Auspicious Abhijit Muhurat & Astrological Tips'}</span>
              </label>
            </div>

            {/* WhatsApp Message Language Selector */}
            <div className="bg-slate-50 dark:bg-stone-900/70 p-3 rounded-2xl border border-slate-200 dark:border-stone-700 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-slate-700 dark:text-stone-300 font-bold text-[11px] uppercase tracking-wider flex items-center gap-1.5">
                  <Globe className="w-3.5 h-3.5 text-emerald-600" />
                  <span>
                    {lang === 'ta'
                      ? 'வாட்ஸ்அப் செய்தி மொழி:'
                      : lang === 'kn'
                      ? 'ವಾಟ್ಸಾಪ್ ಸಂದೇಶ ಭಾಷೆ:'
                      : lang === 'hi'
                      ? 'व्हाट्सएप संदेश भाषा:'
                      : lang === 'te'
                      ? 'వాట్సాప్ సందేశ భాష:'
                      : lang === 'bn'
                      ? 'হোয়াটসঅ্যাপ বার্তার ভাষা:'
                      : 'WhatsApp Message Language:'}
                  </span>
                </span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {WHATSAPP_LANGUAGES.map((l) => (
                  <button
                    key={l.id}
                    type="button"
                    onClick={() => setShareLang(l.id)}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-all cursor-pointer border ${
                      shareLang === l.id
                        ? 'bg-emerald-600 text-white border-emerald-600 shadow-xs'
                        : 'bg-white dark:bg-stone-800 text-slate-700 dark:text-stone-300 border-slate-200 dark:border-stone-700 hover:border-emerald-400 hover:bg-emerald-50/50'
                    }`}
                  >
                    {l.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2 pt-3 border-t border-slate-100 dark:border-stone-800">
              <button
                type="button"
                onClick={handleQuickShare}
                className="px-3.5 py-2 rounded-xl bg-teal-50 dark:bg-teal-950/35 hover:bg-teal-100 text-teal-800 dark:text-teal-300 border border-teal-200 dark:border-teal-800/50 transition-colors font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Share2 className="w-3.5 h-3.5" />
                <span>{lang === 'ta' ? 'உடனடி பகிர்வு' : lang === 'kn' ? 'ತಕ್ಷಣ ಹಂಚಿಕೊಳ್ಳಿ' : 'Instant WhatsApp Share'}</span>
              </button>

              <div className="flex items-center gap-2 justify-end">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 rounded-xl bg-slate-100 dark:bg-stone-800/80 text-slate-700 dark:text-stone-300 hover:bg-slate-200 dark:hover:bg-stone-700 transition-colors cursor-pointer"
                >
                  {t('cancelBtn') || 'Cancel'}
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold transition-all shadow-md cursor-pointer flex items-center justify-center gap-1.5 disabled:opacity-50"
                >
                  {loading ? <Sparkles className="w-3.5 h-3.5 animate-spin" /> : <MessageCircle className="w-4 h-4" />}
                  <span>{lang === 'ta' ? 'வாட்ஸ்அப் எச்சரிக்கையை இயக்குக' : lang === 'kn' ? 'ವಾಟ್ಸಾಪ್ ಎಚ್ಚರಿಕೆ ಸಕ್ರಿಯಗೊಳಿಸಿ' : 'Activate Free WhatsApp Alerts'}</span>
                </button>
              </div>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
