import React, { useState, useEffect } from 'react';
import { Bell, Check, Sparkles, MessageCircle, ShieldCheck, Share2, Copy, ExternalLink, Globe } from 'lucide-react';
import { API } from '../api';
import { useAuth } from '../context/AuthContext';
import { useLang } from '../i18n';
import { renderLocalizedWhatsappTemplate } from '../utils/multiLangDict';
import Logo from './Logo';

const MODAL_STRINGS = {
  en: {
    title: 'WhatsApp Daily Panchangam Alerts',
    subtitle: 'Instant morning Panchang, Abhijit Muhurat & Rahu alerts on your mobile',
    mobileLabel: 'WhatsApp / SMS Mobile Number *',
    mobileHint: 'Daily sunrise alert will be dispatched to this WhatsApp number',
    prefsTitle: 'Select Alert Preferences:',
    pref1: 'Daily Morning Panchangam & Tithi at 06:00 AM',
    pref2: 'Rahu Kalam Pre-Warning (30 mins before onset)',
    pref3: 'Auspicious Abhijit Muhurat & Astrological Tips',
    langLabel: 'WhatsApp Message Language:',
    quickShare: 'Instant WhatsApp Share',
    cancel: 'Cancel',
    activate: 'Activate Free WhatsApp Alerts',
    readyTitle: 'WhatsApp Dispatch Activated & Ready!',
    readyDesc: 'Click below to open WhatsApp chat or share with family & friends.',
    copy: 'Copy Text',
    copied: 'Copied!',
    done: 'Done & Close',
  },
  ta: {
    title: 'வாட்ஸ்அப் தினசரி பஞ்சாங்க அறிவிப்புகள்',
    subtitle: 'தினசரி காலை பஞ்சாங்கம், அபிஜித் முகூர்த்தம் & இராகு கால எச்சரிக்கை',
    mobileLabel: 'வாட்ஸ்அப் / எஸ்எம்எஸ் மொபைல் எண் *',
    mobileHint: 'உங்கள் எண்ணுக்கு தினசரி காலை 6:00 மணிக்கு பஞ்சாங்கம் அனுப்பப்படும்',
    prefsTitle: 'அறிவிப்பு விருப்பங்களைத் தேர்ந்தெடுக்கவும்:',
    pref1: 'தினசரி காலை பஞ்சாங்கம் & திதி (காலை 06:00)',
    pref2: 'இராகு கால எச்சரிக்கை (தொடங்குவதற்கு 30 நிமிடங்களுக்கு முன்)',
    pref3: 'சுப அபிஜித் முகூர்த்தம் & ஜோதிட வழிகாட்டுதல்',
    langLabel: 'வாட்ஸ்அப் செய்தி மொழி:',
    quickShare: 'உடனடி வாட்ஸ்அப் பகிர்வு',
    cancel: 'ரத்து செய்',
    activate: 'இலவச வாட்ஸ்அப் எச்சரிக்கையை இயக்குக',
    readyTitle: 'வாட்ஸ்அப் செய்தி தயாராக உள்ளது!',
    readyDesc: 'கீழே உள்ள பொத்தானை அழுத்தி வாட்ஸ்அப்பில் நேரடியாகத் திறக்கலாம்.',
    copy: 'நகலெடு',
    copied: 'நகலெடுக்கப்பட்டது!',
    done: 'மூடுக',
  },
  kn: {
    title: 'ವಾಟ್ಸಾಪ್ ದೈನಂದಿನ ಪಂಚಾಂಗ ಎಚ್ಚರಿಕೆಗಳು',
    subtitle: 'ದೈನಂದಿನ ಬೆಳಗಿನ ಪಂಚಾಂಗ, ಅಭಿಜಿತ್ ಮುಹೂರ್ತ ಮತ್ತು ರಾಹು ಕಾಲದ ಮಾಹಿತಿ',
    mobileLabel: 'ವಾಟ್ಸಾಪ್ / ಎಸ್‌ಎಂಎಸ್ ಮೊಬೈಲ್ ಸಂಖ್ಯೆ *',
    mobileHint: 'ನಿಮ್ಮ ಸಂಖ್ಯೆಗೆ ಪ್ರತಿದಿನ ಸೂರ್ಯೋದಯಕ್ಕೆ ಪಂಚಾಂಗ ತಲುಪಲಿದೆ',
    prefsTitle: 'ಎಚ್ಚರಿಕೆ ಆದ್ಯತೆಗಳನ್ನು ಆಯ್ಕೆಮಾಡಿ:',
    pref1: 'ದೈನಂದಿನ ಬೆಳಗಿನ ಪಂಚಾಂಗ ಮತ್ತು ತಿಥಿ (ಬೆಳಿಗ್ಗೆ 06:00)',
    pref2: 'ರಾಹು ಕಾಲ ಮುನ್ನೆಚ್ಚರಿಕೆ (30 ನಿಮಿಷಗಳ ಮೊದಲು)',
    pref3: 'ಶುಭ ಅಭಿಜಿತ್ ಮುಹೂರ್ತ ಮತ್ತು ಜ್ಯೋತಿಷ್ಯ ಸಲಹೆಗಳು',
    langLabel: 'ವಾಟ್ಸಾಪ್ ಸಂದೇಶ ಭಾಷೆ:',
    quickShare: 'ತಕ್ಷಣ ವಾಟ್ಸಾಪ್ ಹಂಚಿಕೆ',
    cancel: 'ರದ್ದುಮಾಡಿ',
    activate: 'ಉಚಿತ ವಾಟ್ಸಾಪ್ ಎಚ್ಚರಿಕೆ ಸಕ್ರಿಯಗೊಳಿಸಿ',
    readyTitle: 'ವಾಟ್ಸಾಪ್ ಸಂದೇಶ ಸಿದ್ಧವಾಗಿದೆ!',
    readyDesc: 'ವಾಟ್ಸಾಪ್‌ನಲ್ಲಿ ತಕ್ಷಣ ತೆರೆಯಲು ಕೆಳಗಿನ ಬಟನ್ ಕ್ಲಿಕ್ ಮಾಡಿ.',
    copy: 'ನಕಲಿಸಿ',
    copied: 'ನಕಲಿಸಲಾಗಿದೆ!',
    done: 'ಮುಚ್ಚಿ',
  },
  hi: {
    title: 'व्हाट्सएप दैनिक पंचांग अलर्ट',
    subtitle: 'अपने मोबाइल पर तुरंत प्रातः पंचांग, अभिजीत मुहूर्त व राहु काल अलर्ट पाएं',
    mobileLabel: 'व्हाट्सएप / एसएमएस मोबाइल नंबर *',
    mobileHint: 'दैनिक सूर्योदय अलर्ट इस व्हाट्सएप नंबर पर भेजा जाएगा',
    prefsTitle: 'अलर्ट प्राथमिकताएं चुनें:',
    pref1: 'दैनिक प्रातः पंचांग व तिथि (सुबह 06:00 बजे)',
    pref2: 'राहु काल पूर्व-चेतावनी (शुरू होने से 30 मिनट पहले)',
    pref3: 'शुभ अभिजीत मुहूर्त एवं ज्योतिषीय सुझाव',
    langLabel: 'व्हाट्सएप संदेश भाषा:',
    quickShare: 'तुरंत व्हाट्सएप शेयर',
    cancel: 'रद्द करें',
    activate: 'मुफ्त व्हाट्सएप अलर्ट सक्रिय करें',
    readyTitle: 'व्हाट्सएप संदेश तैयार है!',
    readyDesc: 'व्हाट्सएप खोलने या परिवार व मित्रों से साझा करने के लिए नीचे क्लिक करें।',
    copy: 'कॉपी करें',
    copied: 'कॉपी हो गया!',
    done: 'बंद करें',
  },
  te: {
    title: 'వాట్సాప్ రోజువారీ పంచాంగం అలర్ట్‌లు',
    subtitle: 'మీ మొబైల్‌లో ఉదయం పంచాంగం, అభిజిత్ ముహూర్తం & రాహు కాలం హెచ్చరికలు',
    mobileLabel: 'వాట్సాప్ / ఎస్ఎంఎస్ మొబైల్ నంబర్ *',
    mobileHint: 'రోజువారీ సూర్యోదయ అలర్ట్ ఈ వాట్సాప్ నంబర్‌కు పంపబడుతుంది',
    prefsTitle: 'అలర్ట్ ప్రాధాన్యతలను ఎంచుకోండి:',
    pref1: 'రోజువారీ ఉదయం పంచాంగం & తిథి (ఉదయం 06:00)',
    pref2: 'రాహు కాలం ముందస్తు హెచ్చరిక (30 నిమిషాల ముందు)',
    pref3: 'శుభ అభిజిత్ ముహూర్తం & జ్యోతిష్య సూచనలు',
    langLabel: 'వాట్సాప్ సందేశ భాష:',
    quickShare: 'తక్షణ వాట్సాప్ షేర్',
    cancel: 'రద్దు చేయండి',
    activate: 'ఉచిత వాట్సాప్ అలర్ట్‌లను ప్రారంభించండి',
    readyTitle: 'వాట్సాప్ సందేశం సిద్ధంగా ఉంది!',
    readyDesc: 'వాట్సాప్ తెరవడానికి లేదా కుటుంబంతో పంచుకోవడానికి క్రింద క్లిక్ చేయండి.',
    copy: 'కాపీ చేయండి',
    copied: 'కాపీ అయింది!',
    done: 'మూసివేయండి',
  },
  bn: {
    title: 'হোয়াটসঅ্যাপ দৈনিক পঞ্জিকা সতর্কতা',
    subtitle: 'আপনার মোবাইলে প্রতিদিনের পঞ্জিকা, অভিজিৎ মুহূর্ত ও রাহু কালের বার্তা',
    mobileLabel: 'হোয়াটসঅ্যাপ / এসএমএস মোবাইল নম্বর *',
    mobileHint: 'প্রতিদিন সূর্যোদয়ে এই হোয়াটসঅ্যাপ নম্বরে বার্তা পাঠানো হবে',
    prefsTitle: 'সতর্কতার পছন্দসমূহ নির্বাচন করুন:',
    pref1: 'দৈনিক সকালের পঞ্জিকা ও তিথি (সকাল ০৬:০০)',
    pref2: 'রাহু কাল পূর্ব-সতর্কতা (৩০ মিনিট আগে)',
    pref3: 'শুভ অভিজিৎ মুহূর্ত ও জ্যোতিষ পরামর্শ',
    langLabel: 'হোয়াটসঅ্যাপ বার্তার ভাষা:',
    quickShare: 'তাৎক্ষণিক হোয়াটসঅ্যাপ শেয়ার',
    cancel: 'বাতিল',
    activate: 'বিনামূল্যে হোয়াটসঅ্যাপ সতর্কতা চালু করুন',
    readyTitle: 'হোয়াটসঅ্যাপ বার্তা প্রস্তুত!',
    readyDesc: 'হোয়াটসঅ্যাপ খুলতে বা শেয়ার করতে নিচে ক্লিক করুন।',
    copy: 'কপি করুন',
    copied: 'কপি হয়েছে!',
    done: 'বন্ধ করুন',
  },
};

const WHATSAPP_LANGUAGES = [
  { id: 'en', label: 'English' },
  { id: 'ta', label: 'தமிழ்' },
  { id: 'kn', label: 'ಕನ್ನಡ' },
  { id: 'hi', label: 'हिन्दी' },
  { id: 'te', label: 'తెలుగు' },
  { id: 'bn', label: 'বাংলা' },
];

function FormattedWaLine({ line }) {
  const tokens = line.split(/(\*[^*]+\*|_[^_]+_|https?:\/\/[^\s]+)/g);
  return (
    <>
      {tokens.map((tok, i) => {
        if (tok.startsWith('*') && tok.endsWith('*') && tok.length > 2) {
          return <strong key={i} className="font-bold text-slate-900 dark:text-white">{tok.slice(1, -1)}</strong>;
        }
        if (tok.startsWith('_') && tok.endsWith('_') && tok.length > 2) {
          return <em key={i} className="italic text-slate-700 dark:text-stone-300">{tok.slice(1, -1)}</em>;
        }
        if (/^https?:\/\//.test(tok)) {
          return <span key={i} className="text-sky-600 dark:text-sky-400 underline break-all">{tok}</span>;
        }
        return <React.Fragment key={i}>{tok}</React.Fragment>;
      })}
    </>
  );
}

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
    if (!isOpen) {
      setPreviewMsg(null);
      return;
    }
    let mounted = true;
    API.getWhatsappTemplate()
      .then((res) => {
        if (mounted && res?.templates) setWaTemplates(res.templates);
      })
      .catch(() => {});

    const onTemplateUpdated = (ev) => {
      if (mounted && ev?.detail) {
        setWaTemplates(ev.detail);
      }
    };
    window.addEventListener('astrojit:whatsapp-template-updated', onTemplateUpdated);
    return () => {
      mounted = false;
      window.removeEventListener('astrojit:whatsapp-template-updated', onTemplateUpdated);
    };
  }, [isOpen]);

  if (!isOpen) return null;

  const ui = MODAL_STRINGS[shareLang] || MODAL_STRINGS.en;

  const buildLocalWhatsappMessage = (targetLang = shareLang) => {
    const customTpl = waTemplates?.[targetLang] || waTemplates?.en;
    if (customTpl) {
      return renderLocalizedWhatsappTemplate(customTpl, panchang, targetLang);
    }
    const fallbackTpl = `🌟 Astrojit Daily Vedic Panchangam & Kundli\nDate: {{date}}\nVaara: {{vaara}}\nTithi: {{tithi}}\nNakshatra: {{nakshatra}}\nAbhijit Muhurat: {{abhijit}}\nRahu Kalam: {{rahu}}\n{{url}}`;
    return renderLocalizedWhatsappTemplate(fallbackTpl, panchang, targetLang);
  };

  const handleSubscribe = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await API.subscribeAlerts({
        mobile,
        receivePanchangam: receivePanchang,
        receiveRahuKalam,
        receiveHoroscopeTips: receiveHoroscope,
        lang: shareLang,
      });

      const localizedMsg = buildLocalWhatsappMessage(shareLang);
      let cleanPhone = (mobile || user?.mobile || '').replace(/\D/g, '');
      if (cleanPhone.length === 10) cleanPhone = '91' + cleanPhone;
      const dUrl = cleanPhone
        ? `https://api.whatsapp.com/send?phone=${cleanPhone}&text=${encodeURIComponent(localizedMsg)}`
        : `https://api.whatsapp.com/send?text=${encodeURIComponent(localizedMsg)}`;
      const sUrl = `https://api.whatsapp.com/send?text=${encodeURIComponent(localizedMsg)}`;

      setPreviewMsg(localizedMsg);
      setDirectUrl(dUrl);
      setShareUrl(sUrl);

      if (dUrl) {
        window.open(dUrl, '_blank');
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

  const handleQuickShare = () => {
    let cleanPhone = (mobile || user?.mobile || '').replace(/\D/g, '');
    if (cleanPhone.length === 10) cleanPhone = '91' + cleanPhone;
    const fallbackText = previewMsg || buildLocalWhatsappMessage(shareLang);
    const url = cleanPhone
      ? `https://api.whatsapp.com/send?phone=${cleanPhone}&text=${encodeURIComponent(fallbackText)}`
      : `https://api.whatsapp.com/send?text=${encodeURIComponent(fallbackText)}`;
    window.open(url, '_blank');
  };

  return (
    <div data-no-translate="true" className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-3 sm:p-4 overflow-y-auto">
      <div className="bg-white dark:bg-[#1E1815] border border-slate-200 dark:border-stone-700 rounded-3xl max-w-xl w-full p-5 sm:p-6 shadow-2xl my-6">
        <div className="flex justify-between items-center pb-3 border-b border-slate-100 dark:border-stone-800">
          <div>
            <h3 className="text-base sm:text-lg font-bold text-slate-900 dark:text-stone-100 flex items-center gap-2">
              <MessageCircle className="w-5 h-5 text-emerald-600" />
              <span>{ui.title}</span>
            </h3>
            <p className="text-xs text-slate-500 dark:text-stone-400">
              {ui.subtitle}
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
                  {ui.readyTitle}
                </strong>
                <span>
                  {ui.readyDesc}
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
                  <span>{copied ? ui.copied : ui.copy}</span>
                </button>
              </div>

              <div className="bg-white dark:bg-[#005C4B] p-3.5 rounded-2xl rounded-tl-xs text-slate-800 dark:text-stone-100 leading-relaxed text-xs font-sans border border-black/5 dark:border-emerald-900/40 shadow-2xs max-h-60 overflow-y-auto break-words">
                {previewMsg.split('\n').map((line, idx) => (
                  <div key={idx} className={line === '' ? 'h-2' : ''}>
                    <FormattedWaLine line={line} />
                  </div>
                ))}
              </div>
            </div>

            <div className="flex justify-end pt-1">
              <button
                onClick={onClose}
                className="bg-slate-100 dark:bg-stone-800/80 hover:bg-slate-200 dark:hover:bg-stone-700 text-slate-700 dark:text-stone-300 font-bold px-6 py-2 rounded-xl text-xs transition-colors cursor-pointer"
              >
                {ui.done}
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubscribe} className="space-y-4 mt-3 text-xs">
            <div>
              <label className="text-slate-800 dark:text-stone-200 font-bold block mb-1">
                {ui.mobileLabel}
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
                {ui.mobileHint}
              </span>
            </div>

            <div className="space-y-2.5 bg-slate-50 dark:bg-stone-900/70 p-3.5 rounded-2xl border border-slate-200 dark:border-stone-700">
              <span className="text-slate-700 dark:text-stone-300 font-bold block text-[11px] uppercase tracking-wider">
                {ui.prefsTitle}
              </span>

              <label className="flex items-center gap-2.5 text-slate-700 dark:text-stone-300 cursor-pointer font-medium">
                <input
                  type="checkbox"
                  checked={receivePanchang}
                  onChange={(e) => setReceivePanchang(e.target.checked)}
                  className="accent-emerald-600 w-4 h-4 rounded cursor-pointer"
                />
                <span>{ui.pref1}</span>
              </label>

              <label className="flex items-center gap-2.5 text-slate-700 dark:text-stone-300 cursor-pointer font-medium">
                <input
                  type="checkbox"
                  checked={receiveRahuKalam}
                  onChange={(e) => setReceiveRahuKalam(e.target.checked)}
                  className="accent-emerald-600 w-4 h-4 rounded cursor-pointer"
                />
                <span>{ui.pref2}</span>
              </label>

              <label className="flex items-center gap-2.5 text-slate-700 dark:text-stone-300 cursor-pointer font-medium">
                <input
                  type="checkbox"
                  checked={receiveHoroscope}
                  onChange={(e) => setReceiveHoroscope(e.target.checked)}
                  className="accent-emerald-600 w-4 h-4 rounded cursor-pointer"
                />
                <span>{ui.pref3}</span>
              </label>
            </div>

            {/* WhatsApp Message Language Selector */}
            <div className="bg-slate-50 dark:bg-stone-900/70 p-3 rounded-2xl border border-slate-200 dark:border-stone-700 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-slate-700 dark:text-stone-300 font-bold text-[11px] uppercase tracking-wider flex items-center gap-1.5">
                  <Globe className="w-3.5 h-3.5 text-emerald-600" />
                  <span>{ui.langLabel}</span>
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

            {/* Live Synced Daily Panchangam Alert Format Preview */}
            {(() => {
              const liveMsg = buildLocalWhatsappMessage(shareLang);
              return (
                <div className="rounded-2xl overflow-hidden border border-slate-200 dark:border-stone-700 shadow-xs">
                  <div className="bg-[#075E54] dark:bg-[#1F2C34] px-3.5 py-2 flex items-center justify-between text-white">
                    <div className="flex items-center gap-2">
                      <span className="text-sm">🕉️</span>
                      <div>
                        <div className="text-[11px] font-bold leading-tight">
                          {shareLang === 'ta'
                            ? 'தினசரி பஞ்சாங்க எச்சரிக்கை முன்னோட்டம்'
                            : 'Daily Panchangam Alert Preview'}
                        </div>
                        <div className="text-[9.5px] text-emerald-200/90 leading-tight">
                          Astrojit Official Dispatch • {shareLang.toUpperCase()}
                        </div>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        navigator.clipboard.writeText(liveMsg);
                        setCopied(true);
                        setTimeout(() => setCopied(false), 2000);
                      }}
                      className="px-2 py-1 rounded-lg bg-white/15 hover:bg-white/25 text-white text-[10px] font-bold flex items-center gap-1 cursor-pointer transition-colors"
                    >
                      {copied ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                      <span>{copied ? ui.copied : ui.copy}</span>
                    </button>
                  </div>
                  <div className="bg-[#EFEAE2] dark:bg-[#0B141A] p-3 max-h-52 overflow-y-auto">
                    <div className="bg-white dark:bg-[#005C4B] rounded-2xl rounded-tl-xs p-3 shadow-sm border border-black/5 dark:border-emerald-900/40 text-[11.5px] text-slate-800 dark:text-stone-100 leading-relaxed font-sans break-words">
                      {liveMsg.split('\n').map((line, idx) => (
                        <div key={idx} className={line === '' ? 'h-1.5' : ''}>
                          <FormattedWaLine line={line} />
                        </div>
                      ))}
                      <div className="flex items-center justify-end gap-1 pt-1 text-[9.5px] text-slate-400 dark:text-emerald-200/70">
                        <span>{new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                        <span className="text-sky-500 font-bold">✓✓</span>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })()}

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2 pt-3 border-t border-slate-100 dark:border-stone-800">
              <button
                type="button"
                onClick={handleQuickShare}
                className="px-3.5 py-2 rounded-xl bg-teal-50 dark:bg-teal-950/35 hover:bg-teal-100 text-teal-800 dark:text-teal-300 border border-teal-200 dark:border-teal-800/50 transition-colors font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Share2 className="w-3.5 h-3.5" />
                <span>{ui.quickShare}</span>
              </button>

              <div className="flex items-center gap-2 justify-end">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 rounded-xl bg-slate-100 dark:bg-stone-800/80 text-slate-700 dark:text-stone-300 hover:bg-slate-200 dark:hover:bg-stone-700 transition-colors cursor-pointer"
                >
                  {ui.cancel}
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold transition-all shadow-md cursor-pointer flex items-center justify-center gap-1.5 disabled:opacity-50"
                >
                  {loading ? <Sparkles className="w-3.5 h-3.5 animate-spin" /> : <MessageCircle className="w-4 h-4" />}
                  <span>{ui.activate}</span>
                </button>
              </div>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
