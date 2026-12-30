import React from 'react';
import { Info } from 'lucide-react';
import { useLang } from '../i18n';

const DISCLAIMERS = {
  horoscope: {
    en: 'Disclaimer: Horoscope charts, dashas, and predictions are computed mathematically using Thirukanitha Ephemeris (Lahiri Ayanamsha) strictly from the entered birth details. Positions may vary slightly from Vakya Panchangam; intended for spiritual & informational guidance only.',
    ta: 'பொறுப்புத் துறப்பு: ஜாதகக் கட்டங்கள், தசா–புக்திகள் மற்றும் பலன்கள் நீங்கள் வழங்கிய பிறப்பு விவரங்களின் அடிப்படையில் திருக்கணித பஞ்சாங்கம் (லஹிரி அயனாம்சம்) மூலம் கணித ரீதியாக கணிக்கப்படுகின்றன. வாக்கிய பஞ்சாங்கத்துடன் சிறிய வேறுபாடு இருக்கலாம்; இது ஆன்மீக மற்றும் தகவல் வழிகாட்டுதலுக்காக மட்டுமே.',
  },
  matchmaking: {
    en: 'Disclaimer: All marriage matchmaking scores (12 Poruthams, 36-Guna Ashtakoota, Paavasamyam & Doshas) are computed mathematically via Thirukanitha (Lahiri Ayanamsha) for traditional guidance only. Final marriage decisions rest with the families and a qualified astrologer.',
    ta: 'பொறுப்புத் துறப்பு: அனைத்துத் திருமணப் பொருத்த மதிப்பெண்களும் (12 பொருத்தங்கள், 36 குண அஷ்டகூடம், பாவசாம்யம் & தோஷங்கள்) திருக்கணித முறைப்படி பாரம்பரிய வழிகாட்டுதலுக்காக மட்டுமே கணிக்கப்படுகின்றன. இறுதி முடிவு குடும்பத்தினர் மற்றும் தகுதியான ஜோதிடரின் ஆலோசனைக்கு உட்பட்டது.',
  },
  panchangam: {
    en: 'Disclaimer: Daily Panchangam and auspicious Muhurtham timings are computed via Thirukanitha Ephemeris for the selected location. Please confirm major ceremonies (Marriage, Housewarming) with your family priest or astrologer.',
    ta: 'பொறுப்புத் துறப்பு: தினசரி பஞ்சாங்கம் மற்றும் சுப முகூர்த்த நேரங்கள் தேர்ந்தெடுக்கப்பட்ட ஊருக்கான திருக்கணித முறைப்படி கணிக்கப்படுகின்றன. திருமணம், கிரகப்பிரவேசம் போன்ற முக்கிய நிகழ்வுகளை உங்கள் குடும்ப புரோகிதர் அல்லது ஜோதிடரிடம் உறுதிப்படுத்திக் கொள்ளவும்.',
  },
  numerology: {
    en: 'Disclaimer: Name, Business Title, and Vehicle Number analyses are based on traditional Chaldean numerology for guidance only and do not guarantee financial, business, or personal outcomes.',
    ta: 'பொறுப்புத் துறப்பு: பெயர், தொழில் பெயர் மற்றும் வாகன எண் ஆய்வுகள் பாரம்பரிய கால்டியன் எண் கணித வழிகாட்டுதலுக்காக மட்டுமே; நிதி, தொழில் அல்லது தனிப்பட்ட முடிவுகளுக்கு எந்த உத்தரவாதமும் வழங்கப்படாது.',
  },
  medical: {
    en: 'Medical Disclaimer: Vedic Medical Astrology insights are strictly for traditional spiritual awareness and educational reference — NOT a substitute for professional medical diagnosis, advice, or treatment. Always consult a licensed physician for health concerns.',
    ta: 'மருத்துவப் பொறுப்புத் துறப்பு: மருத்துவ ஜோதிடக் குறிப்புகள் பாரம்பரிய ஆன்மீக விழிப்புணர்விற்காக மட்டுமே — இவை தகுதியான மருத்துவரின் பரிசோதனை அல்லது சிகிச்சைக்கு மாற்றாகாது. உடல்நலக் குறைபாடுகளுக்கு எப்போதும் பதிவுபெற்ற மருத்துவரை அணுகவும்.',
  },
  finance: {
    en: 'Financial & SEBI Disclaimer: Vedic Finance & Investment Guidance is computed mathematically via Thirukanitha (Lahiri Ayanamsha) strictly for traditional astrological timing, risk-temperament awareness, and educational reference — NOT SEBI-registered investment advice, stock tips, or guaranteed market returns. Investments in equity markets and mutual funds are subject to market risks; always consult a SEBI-registered financial adviser before making investment decisions.',
    ta: 'நிதி & SEBI பொறுப்புத் துறப்பு: வேத நிதி & முதலீட்டு வழிகாட்டுதல் திருக்கணித (லஹிரி) கணிப்புகளின் அடிப்படையில் பாரம்பரிய கால நிர்ணயம் மற்றும் தனிநபர் அபாய விழிப்புணர்விற்காக மட்டுமே வழங்கப்படுகிறது — இது SEBI பதிவுபெற்ற முதலீட்டு ஆலோசனையோ, பங்கு பரிந்துரையோ அல்லது லாப உத்தரவாதமோ அல்ல. பங்குச் சந்தை & மியூச்சுவல் ஃபண்ட் முதலீடுகள் சந்தை அபாயங்களுக்கு உட்பட்டவை; முதலீட்டு முடிவுகளுக்கு எப்போதும் தகுதியான நிதி ஆலோசகரை அணுகவும்.',
  },
  prasannam: {
    en: 'Disclaimer: Jamakol, Prashna, Pancha Pakshi, and Gocharam calculations are generated from live Thirukanitha planetary positions for traditional spiritual guidance only.',
    ta: 'பொறுப்புத் துறப்பு: ஜாமக்கோள், பிரசன்னம், பஞ்ச பட்சி மற்றும் கோச்சாரக் கணக்கீடுகள் நேரடி திருக்கணித கிரக நிலைகளின் அடிப்படையில் பாரம்பரிய ஆன்மீக வழிகாட்டுதலுக்காக மட்டுமே வழங்கப்படுகின்றன.',
  },
  babyNaming: {
    en: 'Disclaimer: Nakshatra-based baby naming suggestions are provided for cultural and astrological reference only. Final name selection is solely the parents’ choice.',
    ta: 'பொறுப்புத் துறப்பு: நட்சத்திர அடிப்படையிலான குழந்தை பெயர் பரிந்துரைகள் பாரம்பரிய மற்றும் ஜோதிட வழிகாட்டுதலுக்காக மட்டுமே. இறுதிப் பெயர் தேர்வு பெற்றோரின் விருப்பத்திற்கு உட்பட்டது.',
  },
  consultation: {
    en: 'Disclaimer: Predictions, interpretations, and remedies shared during consultations are solely the independent views of the consulting astrologer. Astrojit does not provide medical, legal, or financial advice.',
    ta: 'பொறுப்புத் துறப்பு: ஆலோசனையின் போது வழங்கப்படும் கணிப்புகள் மற்றும் பரிகாரப் பரிந்துரைகள் சம்பந்தப்பட்ட ஜோதிடரின் தனிப்பட்ட கருத்துகள் மட்டுமே. ஆஸ்ட்ரோஜித் மருத்துவ, சட்ட அல்லது நிதி ஆலோசனைகளை வழங்குவதில்லை.',
  },
  subscription: {
    en: 'Disclaimer: Digital subscription plans activate immediately upon successful payment. By proceeding, you agree to Astrojit’s Terms & Conditions, Privacy Policy, and Refund & Cancellation Policy.',
    ta: 'பொறுப்புத் துறப்பு: டிஜிட்டல் சந்தா திட்டங்கள் கட்டணம் செலுத்தியவுடன் உடனடியாகச் செயல்படுத்தப்படும். தொடர்வதன் மூலம் ஆஸ்ட்ரோஜித்தின் விதிமுறைகள், தனியுரிமை மற்றும் பணம் திரும்பக் கொள்கையை ஏற்கிறீர்கள்.',
  },
};

export default function TabDisclaimer({ variant = 'horoscope', className = '' }) {
  const { lang } = useLang();
  const isTa = lang === 'ta';
  const entry = DISCLAIMERS[variant] || DISCLAIMERS.horoscope;

  return (
    <div
      className={`mt-4 px-3.5 py-2.5 rounded-xl border border-amber-300/80 dark:border-amber-700/60 bg-amber-50/70 dark:bg-amber-950/25 text-[11.5px] leading-relaxed text-stone-700 dark:text-stone-300 flex items-start gap-2 break-inside-avoid ${className}`}
    >
      <Info className="w-4 h-4 text-amber-700 dark:text-amber-400 shrink-0 mt-0.5" />
      <span>{isTa ? entry.ta : entry.en}</span>
    </div>
  );
}
