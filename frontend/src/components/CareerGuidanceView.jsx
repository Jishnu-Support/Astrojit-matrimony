import React, { useMemo, useState, useEffect } from 'react';
import {
  Briefcase, Building2, Globe2, Landmark, GraduationCap, TrendingUp,
  Award, Compass, Clock, ShieldAlert, Sparkles, Printer, CheckCircle2,
  BarChart3, Target, Layers
} from 'lucide-react';
import { RASHIS, NAKSHATRAS } from '../utils/thirukanithaEngine';
import { printElementById } from '../utils/printHelper';
import { useAuth } from '../context/AuthContext';
import { getInitialLetterhead } from './LetterheadBrandingModal';
import { formatDobDDMMYYYY } from '../utils/dateUtils';
import NorthIndianChartGrid from './NorthIndianChartGrid';

const SIGN_LORDS = [
  'mars', 'venus', 'mercury', 'moon', 'sun', 'mercury',
  'venus', 'mars', 'jupiter', 'saturn', 'saturn', 'jupiter'
];

const SHADBALA_REQ_RUPAS = {
  sun: 5.0,
  moon: 6.0,
  mars: 5.0,
  mercury: 7.0,
  jupiter: 6.5,
  venus: 5.5,
  saturn: 5.0,
};

const SOUTH_CELLS = [
  { row: 0, col: 0, rasi: 11 },
  { row: 0, col: 1, rasi: 0 },
  { row: 0, col: 2, rasi: 1 },
  { row: 0, col: 3, rasi: 2 },
  { row: 1, col: 3, rasi: 3 },
  { row: 2, col: 3, rasi: 4 },
  { row: 3, col: 3, rasi: 5 },
  { row: 3, col: 2, rasi: 6 },
  { row: 3, col: 1, rasi: 7 },
  { row: 3, col: 0, rasi: 8 },
  { row: 2, col: 0, rasi: 9 },
  { row: 1, col: 0, rasi: 10 },
];

const SHORT_PLANET_TA = {
  lagna: 'லக்', sun: 'சூரி', moon: 'சந்', mars: 'செவ்', mercury: 'புத',
  jupiter: 'குரு', venus: 'சுக்', saturn: 'சனி', rahu: 'ராகு', ketu: 'கேது', mandi: 'மாந்',
};
const SHORT_PLANET_EN = {
  lagna: 'Asc', sun: 'Sun', moon: 'Moo', mars: 'Mar', mercury: 'Mer',
  jupiter: 'Jup', venus: 'Ven', saturn: 'Sat', rahu: 'Rah', ketu: 'Ket', mandi: 'Man',
};

const PLANET_CAREER_PROFILES = {
  sun: {
    en: 'Sun', ta: 'சூரியன்',
    domainEn: 'Government, Administration, Leadership & Medicine',
    domainTa: 'அரசுப் பணி, நிர்வாகம், தலைமைப் பொறுப்பு & மருத்துவம்',
    industriesEn: ['Government / IAS / IPS / Civil Services', 'Executive Leadership & CEO Roles', 'Medicine, Surgery & Healthcare Administration', 'Politics, Public Policy & Defence', 'Gold, Energy & Power Sector'],
    industriesTa: ['அரசுப் பணி / IAS / IPS / நிர்வாகம்', 'தலைமை நிர்வாகி & உயர்பதவிகள்', 'மருத்துவம் & சுகாதார நிர்வாகம்', 'அரசியல், பொதுக் கொள்கை & பாதுகாப்பு', 'தங்கம், மின்சாரம் & எரிசக்தி துறை'],
    educationEn: 'Public Administration, Medicine (MBBS), Political Science, MBA Leadership, Aerospace',
    educationTa: 'பொது நிர்வாகம், மருத்துவம் (MBBS), அரசியல் அறிவியல், MBA தலைமைத்துவம்',
    workStyleEn: 'Authoritative, independent decision-maker who thrives in respected leadership roles.',
    workStyleTa: 'தன்னம்பிக்கை & அதிகாரத்துடன் தலைமைப் பொறுப்புகளில் சிறந்து விளங்குவார்.',
    remedyEn: 'Offer morning Arghya to Sun, recite Aditya Hridayam on Sundays, and respect mentors/father.',
    remedyTa: 'ஞாயிற்றுக்கிழமை ஆதித்ய ஹ்ருதயம் பாராயணம், காலை சூரிய வழிபாடு & கோதுமை தானம்.',
    luckyDayEn: 'Sunday', luckyDayTa: 'ஞாயிறு',
    luckyDirEn: 'East', luckyDirTa: 'கிழக்கு',
    luckyColorEn: 'Gold, Saffron, Ruby Red', luckyColorTa: 'தங்க நிறம், காவி, சிவப்பு',
  },
  moon: {
    en: 'Moon', ta: 'சந்திரன்',
    domainEn: 'Hospitality, Healthcare, Public Relations, Exports & Counselling',
    domainTa: 'விருந்தோம்பல், மருத்துவம், மக்கள் தொடர்பு, ஏற்றுமதி & ஆலோசனை',
    industriesEn: ['Hospitality, Hotels, Food & Dairy Business', 'Nursing, Psychology, Psychiatry & Care', 'Shipping, Marine, Travel & Tourism', 'Public Relations, HR & Customer Experience', 'Water, Beverages, Pearls & Textiles'],
    industriesTa: ['ஹோட்டல், உணவு & பால் சார்ந்த தொழில்', 'மருத்துவம், உளவியல் & மக்கள் சேவை', 'கப்பல், சுற்றுலா & பயணத் துறை', 'மனித வளம் (HR) & மக்கள் தொடர்பு', 'குடிநீர், முத்து & ஜவுளி வணிகம்'],
    educationEn: 'Psychology, Hotel Management, Nursing, Marine Engineering, Mass Communication, HR',
    educationTa: 'உளவியல், ஹோட்டல் மேலாண்மை, செவிலியர், கடல்சார் பொறியியல், மக்கள் தொடர்பு',
    workStyleEn: 'Empathetic, people-centric, creative communicator suited to public-facing roles.',
    workStyleTa: 'மக்களுடன் எளிதில் பழகும் திறன், கற்பனை வளம் & சேவை மனப்பான்மை.',
    remedyEn: 'Meditate on Mondays, worship Lord Shiva / Goddess Parvati, and donate white rice/milk.',
    remedyTa: 'திங்கட்கிழமை சிவபெருமான் / அம்பிகை வழிபாடு, தியானம் & பால்/அரிசி தானம்.',
    luckyDayEn: 'Monday', luckyDayTa: 'திங்கள்',
    luckyDirEn: 'North-West', luckyDirTa: 'வடமேற்கு',
    luckyColorEn: 'Pearl White, Silver, Cream', luckyColorTa: 'வெள்ளை, வெள்ளி, கிரீம்',
  },
  mars: {
    en: 'Mars', ta: 'செவ்வாய்',
    domainEn: 'Engineering, Real Estate, Defence, Surgery & Technical Operations',
    domainTa: 'பொறியியல், ரியல் எஸ்டேட், பாதுகாப்பு, அறுவை சிகிச்சை & தொழில்நுட்பம்',
    industriesEn: ['Mechanical, Civil, Electrical & Hardware Engineering', 'Real Estate, Land Development & Construction', 'Police, Army, Fire Safety & Defence Services', 'Surgery, Sports Medicine & Athletics', 'Manufacturing, Metals, Fire & Chemicals'],
    industriesTa: ['இயந்திரவியல், சிவில், மின் பொறியியல்', 'ரியல் எஸ்டேட், நிலம் & கட்டுமானத் தொழில்', 'காவல், ராணுவம் & பாதுகாப்புத் துறை', 'அறுவை சிகிச்சை & விளையாட்டுத் துறை', 'தொழிற்சாலை, உலோகம் & வேதியியல் துறை'],
    educationEn: 'B.E / B.Tech (Mechanical, Civil, ECE), Architecture, Surgery, Sports Science, Defence',
    educationTa: 'பொறியியல் (B.E/B.Tech), கட்டிடக்கலை, அறுவை சிகிச்சை, பாதுகாப்புத் துறை',
    workStyleEn: 'Action-oriented, fearless executor who excels in high-energy, target-driven environments.',
    workStyleTa: 'தைரியம், வேகம் & இலக்கை அடையும் துடிப்புடன் செயல்படுவார்.',
    remedyEn: 'Recite Subrahmanya Kavacham / Hanuman Chalisa on Tuesdays and practice calm decision-making.',
    remedyTa: 'செவ்வாய்க்கிழமை முருகன் / அனுமன் வழிபாடு & துவரம் பருப்பு தானம்.',
    luckyDayEn: 'Tuesday', luckyDayTa: 'செவ்வாய்',
    luckyDirEn: 'South', luckyDirTa: 'தெற்கு',
    luckyColorEn: 'Coral Red, Terracotta, Warm Orange', luckyColorTa: 'பவள சிவப்பு, ஆரஞ்சு',
  },
  mercury: {
    en: 'Mercury', ta: 'புதன்',
    domainEn: 'IT & Software, Finance, Business Trade, Analytics & Communication',
    domainTa: 'ஐடி & மென்பொருள், நிதி, வணிகம், தரவு பகுப்பாய்வு & தகவல் தொடர்பு',
    industriesEn: ['Software Engineering, AI, Data Science & IT', 'Chartered Accountancy, Banking, FinTech & Auditing', 'Business Trading, E-Commerce & Digital Marketing', 'Journalism, Publishing, Content & Media', 'Astrology, Mathematics, Consulting & Telecom'],
    industriesTa: ['மென்பொருள், ஐடி, AI & தரவு அறிவியல்', 'பட்டய கணக்காளர் (CA), வங்கி & நிதி', 'வணிகம், இ-காமர்ஸ் & டிஜிட்டல் மார்க்கெட்டிங்', 'இதழியல், ஊடகம் & எழுத்துத் துறை', 'ஜோதிடம், கணிதம் & ஆலோசனைத் துறை'],
    educationEn: 'Computer Science, IT, B.Com / CA / CFA, Data Analytics, MBA Marketing, Journalism',
    educationTa: 'கணினி அறிவியல், B.Com / CA / CFA, தரவு பகுப்பாய்வு, MBA மார்க்கெட்டிங்',
    workStyleEn: 'Sharp intellect, adaptable multitasker who excels in logic, numbers, and negotiation.',
    workStyleTa: 'கூர்மையான அறிவு, கணக்குத் திறன் & வியாபார சாதுர்யத்துடன் செயல்படுவார்.',
    remedyEn: 'Chant Vishnu Sahasranamam on Wednesdays and support students / donate green gram.',
    remedyTa: 'புதன்கிழமை விஷ்ணு சஹஸ்ரநாமம் பாராயணம் & மாணவர்களுக்கு கல்வி உதவி.',
    luckyDayEn: 'Wednesday', luckyDayTa: 'புதன்',
    luckyDirEn: 'North', luckyDirTa: 'வடக்கு',
    luckyColorEn: 'Emerald Green, Mint, Pastel Yellow', luckyColorTa: 'மரகதப் பச்சை, இளம் மஞ்சள்',
  },
  jupiter: {
    en: 'Jupiter', ta: 'குரு',
    domainEn: 'Education, Law, Banking, Advisory, Management & Spirituality',
    domainTa: 'கல்வி, சட்டம், வங்கி, ஆலோசனை, மேலாண்மை & ஆன்மீகம்',
    industriesEn: ['Teaching, Professors, EdTech & Training', 'Law, Judiciary, Legal Advisory & Compliance', 'Banking, Wealth Management & Financial Planning', 'Senior Management, Consulting & Ethics', 'Vedic Sciences, Temple Administration & NGOs'],
    industriesTa: ['ஆசிரியர், பேராசிரியர் & கல்வித் துறை', 'சட்டம், நீதித்துறை & சட்ட ஆலோசனை', 'வங்கி, செல்வ மேலாண்மை & நிதி ஆலோசனை', 'மூத்த நிர்வாகம் & ஆலோசனை சேவை', 'வேத ஜோதிடம், ஆன்மீகம் & சமூக சேவை'],
    educationEn: 'LLB / Law, MBA Finance, M.Ed / PhD, Economics, Chartered Wealth Management',
    educationTa: 'சட்டம் (LLB), MBA நிதி, முனைவர் பட்டம், பொருளாதாரம், கல்வி மேலாண்மை',
    workStyleEn: 'Wise, ethical mentor who earns deep trust and steady long-term growth.',
    workStyleTa: 'நேர்மை, அறிவாற்றல் & வழிகாட்டும் திறனால் நீண்டகால உயர்வு பெறுவார்.',
    remedyEn: 'Worship Lord Dakshinamurthy / Guru on Thursdays and donate yellow sweets or chickpeas.',
    remedyTa: 'வியாழக்கிழமை தட்சிணாமூர்த்தி வழிபாடு & கொண்டைக்கடலை / மஞ்சள் தானம்.',
    luckyDayEn: 'Thursday', luckyDayTa: 'வியாழன்',
    luckyDirEn: 'North-East', luckyDirTa: 'வடகிழக்கு',
    luckyColorEn: 'Golden Yellow, Saffron, Cream', luckyColorTa: 'மஞ்சள், தங்க நிறம், கிரீம்',
  },
  venus: {
    en: 'Venus', ta: 'சுக்கிரன்',
    domainEn: 'Design, Luxury, Media, Fashion, Architecture & Hospitality',
    domainTa: 'வடிவமைப்பு, ஆடம்பரம், ஊடகம், ஆடை, கட்டிடக்கலை & கலைத்துறை',
    industriesEn: ['UI/UX Design, Architecture & Interior Design', 'Cinema, Music, Arts, Photography & Media', 'Fashion, Jewellery, Cosmetics & Luxury Retail', 'Automobiles, Event Management & Wedding Industry', 'Boutique Hospitality, Wellness & Diplomacy'],
    industriesTa: ['UI/UX, கட்டிடக்கலை & உள்துறை வடிவமைப்பு', 'சினிமா, இசை, கலை & ஊடகத் துறை', 'ஆடை, நகை, அழகுசாதன & ஆடம்பர வணிகம்', 'வாகனத் துறை & நிகழ்வு மேலாண்மை', 'விருந்தோம்பல், ஆரோக்கியம் & தூதரக சேவை'],
    educationEn: 'Architecture, Fashion / Graphic Design, Fine Arts, Film & Media, Hospitality, Luxury MBA',
    educationTa: 'கட்டிடக்கலை, பேஷன் / கிராபிக் வடிவமைப்பு, நுண்கலை, ஊடகம், ஹோட்டல் மேலாண்மை',
    workStyleEn: 'Aesthetic, diplomatic, relationship-builder who attracts prosperity through charm and taste.',
    workStyleTa: 'கலை உணர்வு, இனிமையான அணுகுமுறை & அழகியல் திறனால் வளர்ச்சி பெறுவார்.',
    remedyEn: 'Worship Goddess Mahalakshmi on Fridays and maintain harmony with colleagues/partners.',
    remedyTa: 'வெள்ளிக்கிழமை மகாலட்சுமி வழிபாடு & வெள்ளை மொச்சை / இனிப்பு தானம்.',
    luckyDayEn: 'Friday', luckyDayTa: 'வெள்ளி',
    luckyDirEn: 'South-East', luckyDirTa: 'தென்கிழக்கு',
    luckyColorEn: 'Pure White, Rose Pink, Silver', luckyColorTa: 'வெள்ளை, இளஞ்சிவப்பு, வெள்ளி',
  },
  saturn: {
    en: 'Saturn', ta: 'சனி',
    domainEn: 'Operations, Manufacturing, Infrastructure, Law, Oil/Mining & Systems',
    domainTa: 'தொழிற்சாலை, உள்கட்டமைப்பு, சட்டம், சுரங்கம், சேவை & அமைப்பு மேலாண்மை',
    industriesEn: ['Heavy Engineering, Manufacturing & Steel/Iron', 'Infrastructure, Logistics, Supply Chain & Operations', 'IT Infrastructure, DevOps, Cybersecurity & Systems', 'Law, Labour Welfare, Judiciary & Public Service', 'Agriculture, Mining, Oil/Gas & Real Estate'],
    industriesTa: ['தொழிற்சாலை, இரும்பு & கனரக பொறியியல்', 'உள்கட்டமைப்பு, சரக்கு போக்குவரத்து & செயல்பாடுகள்', 'ஐடி அமைப்பு, DevOps & சைபர் பாதுகாப்பு', 'சட்டம், தொழிலாளர் நலம் & பொதுச் சேவை', 'விவசாயம், சுரங்கம், எண்ணெய் & ரியல் எஸ்டேட்'],
    educationEn: 'Industrial / Mechanical Engineering, Law, Supply Chain MBA, Systems & Cloud Engineering',
    educationTa: 'தொழில்துறை பொறியியல், சட்டம், சப்ளை செயின் MBA, கணினி அமைப்பு பொறியியல்',
    workStyleEn: 'Disciplined, patient builder whose career compounds steadily into lasting authority.',
    workStyleTa: 'கடின உழைப்பு, ஒழுக்கம் & பொறுமையால் நிலையான பெரிய வெற்றியை அடைவார்.',
    remedyEn: 'Serve elders/workers, light sesame oil lamp on Saturdays, and recite Hanuman Chalisa.',
    remedyTa: 'சனிக்கிழமை எள் தீபம் ஏற்றி ஆஞ்சநேயர் வழிபாடு & உழைப்பாளர்களுக்கு உதவி.',
    luckyDayEn: 'Saturday', luckyDayTa: 'சனி',
    luckyDirEn: 'West', luckyDirTa: 'மேற்கு',
    luckyColorEn: 'Royal Blue, Indigo, Charcoal', luckyColorTa: 'நீலம், கருநீலம்',
  },
  rahu: {
    en: 'Rahu', ta: 'ராகு',
    domainEn: 'Foreign / MNCs, Emerging Tech (AI), Aviation, Research & Digital Media',
    domainTa: 'வெளிநாடு / MNC, நவீன தொழில்நுட்பம் (AI), விமானம், ஆராய்ச்சி & டிஜிட்டல் ஊடகம்',
    industriesEn: ['Multinational Corporations (MNC) & Overseas Careers', 'AI, Blockchain, Space Tech & Cutting-Edge Software', 'Aviation, Import–Export & Global Trade', 'Cinema, Viral Digital Media & Influencer Marketing', 'Pharmaceuticals, Chemicals & Deep Research'],
    industriesTa: ['வெளிநாட்டு வேலை & பன்னாட்டு நிறுவனங்கள் (MNC)', 'AI, பிளாக்செயின் & நவீன மென்பொருள்', 'விமானத் துறை, ஏற்றுமதி–இறக்குமதி வணிகம்', 'டிஜிட்டல் ஊடகம், சினிமா & விளம்பரம்', 'மருந்து உற்பத்தி & ஆழமான ஆராய்ச்சி'],
    educationEn: 'AI & Robotics, International Business, Aviation, Biotechnology, Digital Media',
    educationTa: 'AI & ரோபாட்டிக்ஸ், சர்வதேச வணிகம், விமானவியல், உயிரி தொழில்நுட்பம்',
    workStyleEn: 'Unconventional, ambitious innovator who achieves breakthroughs in global or modern fields.',
    workStyleTa: 'புதுமையான சிந்தனை & சர்வதேச வாய்ப்புகளில் பெரிய முன்னேற்றம் காண்பார்.',
    remedyEn: 'Worship Goddess Durga on Tuesdays/Fridays and avoid shortcuts in professional ethics.',
    remedyTa: 'துர்க்கை அம்மன் வழிபாடு & நேர்மையான தொழில் ஒழுக்கத்தைப் பின்பற்றுதல்.',
    luckyDayEn: 'Wednesday / Saturday', luckyDayTa: 'புதன் / சனி',
    luckyDirEn: 'South-West', luckyDirTa: 'தென்மேற்கு',
    luckyColorEn: 'Smoky Blue, Slate Grey', luckyColorTa: 'புகை நீலம், சாம்பல்',
  },
  ketu: {
    en: 'Ketu', ta: 'கேது',
    domainEn: 'Research, Coding/Algorithms, Healing, Occult, Audit & Deep Specialization',
    domainTa: 'ஆராய்ச்சி, கணினி நிரலாக்கம், மருத்துவம், ஆன்மீகம் & நுண் நிபுணத்துவம்',
    industriesEn: ['Deep Research, PhD, Mathematics & Algorithms', 'Coding, Low-Level Systems & Cybersecurity', 'Alternative Healing, Ayurveda, Yoga & Microsurgery', 'Vedic Astrology, Vastu, Teaching & Spiritual Guidance', 'Forensic Audit, Investigation & Quality Assurance'],
    industriesTa: ['ஆழமான ஆராய்ச்சி, கணிதம் & நுண் அறிவியல்', 'கணினி நிரலாக்கம் & சைபர் பாதுகாப்பு', 'ஆயுர்வேதம், யோகா & நுண் மருத்துவம்', 'வேத ஜோதிடம், வாஸ்து & ஆன்மீக வழிகாட்டுதல்', 'தணிக்கை, புலனாய்வு & தரக் கட்டுப்பாடு'],
    educationEn: 'Pure Sciences, Research/PhD, Cybersecurity, Ayurveda, Forensic Audit, Metaphysics',
    educationTa: 'ஆராய்ச்சி / PhD, சைபர் பாதுகாப்பு, ஆயுர்வேதம், தணிக்கை, ஜோதிட சாஸ்திரம்',
    workStyleEn: 'Deeply focused specialist who excels behind the scenes in precision and mastery.',
    workStyleTa: 'ஆழ்ந்த கவனம் & நுணுக்கமான நிபுணத்துவம் கொண்ட துறைகளில் சிறந்து விளங்குவார்.',
    remedyEn: 'Worship Lord Ganesha daily and share specialized knowledge generously.',
    remedyTa: 'தினமும் விநாயகர் வழிபாடு & அறிவைப் பிறருக்குப் பகிர்தல்.',
    luckyDayEn: 'Tuesday / Thursday', luckyDayTa: 'செவ்வாய் / வியாழன்',
    luckyDirEn: 'North-East', luckyDirTa: 'வடகிழக்கு',
    luckyColorEn: 'Saffron, Mustard, Earthy Gold', luckyColorTa: 'காவி, மஞ்சள், பொன் நிறம்',
  },
};

function CareerSouthIndianChart({ title, subtitle, chartBoxes, lagnaRasi, highlightHouse10Rasi, isTa }) {
  const byRasi = useMemo(() => {
    const map = {};
    (chartBoxes || []).forEach((b) => {
      map[b.rasi] = b.occupants || [];
    });
    return map;
  }, [chartBoxes]);

  return (
    <div className="w-full max-w-[330px] print:max-w-[270px] mx-auto border-2 border-amber-900/35 dark:border-amber-700/50 rounded-xl overflow-hidden bg-white dark:bg-[#1A1412] shadow-2xs">
      <div className="grid grid-cols-4 grid-rows-4 w-full aspect-square text-[11px] leading-tight">
        {[0, 1, 2, 3].map((r) =>
          [0, 1, 2, 3].map((c) => {
            if ((r === 1 || r === 2) && (c === 1 || c === 2)) {
              if (r === 1 && c === 1) {
                return (
                  <div
                    key="center"
                    className="col-span-2 row-span-2 flex flex-col items-center justify-center bg-amber-50/70 dark:bg-amber-950/30 border border-amber-900/20 dark:border-amber-700/30 p-2 text-center"
                  >
                    <span className="font-black text-xs text-[#7A1A22] dark:text-amber-300">{title}</span>
                    {subtitle && (
                      <span className="text-[10px] font-semibold text-stone-600 dark:text-stone-400 mt-0.5">{subtitle}</span>
                    )}
                    <span className="mt-1 px-2 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 text-[9px] font-bold">
                      {isTa ? '10-ம் வீடு (கர்மம்) சிறப்பிப்பு' : '10th House (Karma) Highlighted'}
                    </span>
                  </div>
                );
              }
              return null;
            }
            const cell = SOUTH_CELLS.find((x) => x.row === r && x.col === c);
            if (!cell) return null;
            const occ = byRasi[cell.rasi] || [];
            const isAsc = cell.rasi === lagnaRasi;
            const is10th = cell.rasi === highlightHouse10Rasi;
            return (
              <div
                key={`${r}-${c}`}
                className={`border border-amber-900/20 dark:border-amber-700/30 p-1 flex flex-col justify-between overflow-hidden ${
                  is10th
                    ? 'bg-emerald-50/80 dark:bg-emerald-950/30'
                    : isAsc
                    ? 'bg-amber-50/80 dark:bg-amber-950/25'
                    : ''
                }`}
              >
                <div className="flex flex-wrap gap-0.5">
                  {occ.map((p, idx) => {
                    const pid = typeof p === 'string' ? p : p.id;
                    const label = isTa ? (SHORT_PLANET_TA[pid] || pid) : (SHORT_PLANET_EN[pid] || pid);
                    const isLagna = pid === 'lagna';
                    return (
                      <span
                        key={idx}
                        className={`px-1 rounded text-[9.5px] font-bold ${
                          isLagna
                            ? 'bg-[#7A1A22] text-amber-100'
                            : 'text-slate-900 dark:text-stone-100'
                        }`}
                      >
                        {label}
                      </span>
                    );
                  })}
                </div>
                <div className="flex items-center justify-between text-[8px] font-bold text-stone-500 dark:text-stone-400">
                  <span>{is10th ? '10H' : isAsc ? '1H' : ''}</span>
                  <span>{isTa ? RASHIS[cell.rasi]?.ta?.slice(0, 3) : RASHIS[cell.rasi]?.en?.slice(0, 3)}</span>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}

export default function CareerGuidanceView({ horoscope, birthData, lang = 'en' }) {
  const { user } = useAuth();
  const isTa = lang === 'ta';
  const letterhead = useMemo(() => getInitialLetterhead(user, isTa), [user, isTa]);
  const [chartStyle, setChartStyle] = useState(() => birthData?.chartStyle || 'south');

  useEffect(() => {
    if (birthData?.chartStyle) setChartStyle(birthData.chartStyle);
  }, [birthData?.chartStyle]);

  const analysis = useMemo(() => {
    if (!horoscope) return null;
    const summary = horoscope.summary || {};
    const planets = horoscope.planets || [];
    const byId = {};
    planets.forEach((p) => {
      if (p?.id) byId[p.id] = p;
    });

    const lagnaRasi = summary.lagnaRasi ?? byId.lagna?.rasi ?? 0;
    const moonRasi = summary.moonRasi ?? byId.moon?.rasi ?? 0;
    const moonNakIdx = summary.moonNak ?? byId.moon?.nakshatra ?? 0;
    const houseRasi = (h) => (lagnaRasi + h - 1) % 12;
    const houseLord = (h) => SIGN_LORDS[houseRasi(h)];
    const houseOfRasi = (r) => ((r - lagnaRasi + 12) % 12) + 1;

    const savArray = horoscope.ashtakavarga?.sav || horoscope.ashtakavarga?.sarvashtakavarga || [];
    const getSavBindus = (rasiIdx) => {
      const val = savArray[rasiIdx];
      return typeof val === 'number' ? val : 28;
    };

    const shadbalaRows = horoscope.shadbala?.planets || horoscope.shadbala || [];
    const shadbalaMap = {};
    if (Array.isArray(shadbalaRows)) {
      shadbalaRows.forEach((row) => {
        const key = String(row.id || row.planet || '').toLowerCase();
        if (key) shadbalaMap[key] = row;
      });
    }

    const dignityScore = (p) => {
      if (!p) return 50;
      const k = String(p.dignityKey || '').toLowerCase();
      if (k === 'utcha' || k === 'exalted') return 95;
      if (k === 'moolatrikona' || k === 'aatchi' || k === 'own') return 85;
      if (k === 'natpu' || k === 'friend') return 72;
      if (k === 'samam' || k === 'neutral') return 58;
      if (k === 'pagai' || k === 'enemy') return 42;
      if (k === 'neecham' || k === 'debilitated') return 28;
      return 60;
    };

    // 1. Key Career Houses (2, 6, 7, 9, 10, 11, 12)
    const careerHouseDefs = [
      { h: 10, roleEn: 'Karma Bhava — Profession, Authority & Fame', roleTa: 'கர்ம ஸ்தானம் — தொழில், பதவி & புகழ்' },
      { h: 6, roleEn: 'Seva Bhava — Job, Competition & Daily Service', roleTa: 'உத்தியோக ஸ்தானம் — வேலை, போட்டி & சேவை' },
      { h: 7, roleEn: 'Vyapara Bhava — Business, Clients & Partnerships', roleTa: 'வியாபார ஸ்தானம் — தொழில், கூட்டாண்மை & வாடிக்கையாளர்கள்' },
      { h: 11, roleEn: 'Labha Bhava — Income, Gains & Professional Network', roleTa: 'லாப ஸ்தானம் — வருமானம், லாபம் & வளர்ச்சி' },
      { h: 2, roleEn: 'Dhana Bhava — Wealth Accumulation & Speech', roleTa: 'தன ஸ்தானம் — செல்வ சேமிப்பு & பேச்சுத் திறன்' },
      { h: 9, roleEn: 'Bhagya Bhava — Higher Education, Luck & Mentors', roleTa: 'பாக்கிய ஸ்தானம் — உயர்கல்வி, அதிர்ஷ்டம் & குரு அருள்' },
      { h: 12, roleEn: 'Videsha Bhava — Overseas Career, MNCs & Exports', roleTa: 'வெளிநாட்டு ஸ்தானம் — வெளிநாட்டு வேலை & MNC' },
    ];

    const houseAnalysis = careerHouseDefs.map((def) => {
      const rasiIdx = houseRasi(def.h);
      const lordId = SIGN_LORDS[rasiIdx];
      const lordPlanet = byId[lordId];
      const lordHouse = lordPlanet ? houseOfRasi(lordPlanet.rasi) : 1;
      const occupants = planets.filter((p) => p.id !== 'lagna' && p.id !== 'mandi' && p.rasi === rasiIdx);
      const bindus = getSavBindus(rasiIdx);
      const strength = Math.round(
        Math.min(100, Math.max(25, dignityScore(lordPlanet) * 0.6 + (bindus / 35) * 40))
      );
      return {
        ...def,
        rasiIdx,
        rasiEn: RASHIS[rasiIdx]?.en || '---',
        rasiTa: RASHIS[rasiIdx]?.ta || '---',
        lordId,
        lordEn: PLANET_CAREER_PROFILES[lordId]?.en || lordId,
        lordTa: PLANET_CAREER_PROFILES[lordId]?.ta || lordId,
        lordHouse,
        lordSignEn: RASHIS[lordPlanet?.rasi]?.en || '---',
        lordSignTa: RASHIS[lordPlanet?.rasi]?.ta || '---',
        dignityEn: lordPlanet?.dignityEn || 'Neutral',
        dignityTa: lordPlanet?.dignityTa || 'சமம்',
        occupants,
        bindus,
        strength,
      };
    });

    // 2. D10 Dasamsa Analysis
    const d10Boxes = horoscope.charts?.D10 || [];
    const d10ByPlanet = {};
    let d10LagnaRasi = lagnaRasi;
    d10Boxes.forEach((box) => {
      (box.occupants || []).forEach((occ) => {
        const pid = typeof occ === 'string' ? occ : occ.id;
        if (pid === 'lagna') d10LagnaRasi = box.rasi;
        else if (pid) d10ByPlanet[pid] = box.rasi;
      });
    });
    const d10House10Rasi = (d10LagnaRasi + 9) % 12;
    const d10LagnaLord = SIGN_LORDS[d10LagnaRasi];
    const d10TenthLord = SIGN_LORDS[d10House10Rasi];
    const d10TenthOccupants = (d10Boxes.find((b) => b.rasi === d10House10Rasi)?.occupants || [])
      .map((o) => (typeof o === 'string' ? o : o.id))
      .filter((id) => id && id !== 'lagna' && id !== 'mandi');

    // 3. Jaimini Amatyakaraka (AmK — 2nd highest degree within sign among 7 classical planets Sun..Saturn)
    const sevenPlanets = ['sun', 'moon', 'mars', 'mercury', 'jupiter', 'venus', 'saturn']
      .map((id) => byId[id])
      .filter(Boolean)
      .map((p) => {
        const lon = typeof p.longitude === 'number' ? p.longitude : (typeof p.lon === 'number' ? p.lon : 0);
        const degInSign = lon % 30;
        return { ...p, degInSignNum: degInSign };
      })
      .sort((a, b) => b.degInSignNum - a.degInSignNum);
    const atmakaraka = sevenPlanets[0] || byId.sun;
    const amatyakaraka = sevenPlanets[1] || byId.mercury;
    const amkId = amatyakaraka?.id || 'mercury';

    // 4. Career Path Suitability Scores (Job vs Business vs Govt vs Foreign)
    const h10 = houseAnalysis.find((x) => x.h === 10);
    const h6 = houseAnalysis.find((x) => x.h === 6);
    const h7 = houseAnalysis.find((x) => x.h === 7);
    const h11 = houseAnalysis.find((x) => x.h === 11);
    const h9 = houseAnalysis.find((x) => x.h === 9);
    const h12 = houseAnalysis.find((x) => x.h === 12);

    const saturnScore = dignityScore(byId.saturn);
    const sunScore = dignityScore(byId.sun);
    const marsScore = dignityScore(byId.mars);
    const mercScore = dignityScore(byId.mercury);
    const jupScore = dignityScore(byId.jupiter);
    const rahuHouse = byId.rahu ? houseOfRasi(byId.rahu.rasi) : 0;

    const jobScore = Math.min(98, Math.max(35, Math.round(
      h6.strength * 0.42 + h10.strength * 0.33 + saturnScore * 0.25 + (h10.lordHouse === 6 ? 8 : 0)
    )));
    const businessScore = Math.min(98, Math.max(35, Math.round(
      h7.strength * 0.35 + h11.strength * 0.3 + mercScore * 0.2 + h10.strength * 0.15 + ([7, 11, 2].includes(h10.lordHouse) ? 8 : 0)
    )));
    const govtScore = Math.min(98, Math.max(30, Math.round(
      sunScore * 0.38 + jupScore * 0.22 + marsScore * 0.18 + h10.strength * 0.22 + (h10.occupants.some((p) => ['sun', 'jupiter', 'mars'].includes(p.id)) ? 8 : 0)
    )));
    const foreignScore = Math.min(98, Math.max(30, Math.round(
      h12.strength * 0.38 + h9.strength * 0.32 + h10.strength * 0.15 + ([9, 12, 10].includes(rahuHouse) ? 16 : 6) + ([9, 12].includes(h10.lordHouse) ? 8 : 0)
    )));

    const pathCards = [
      {
        id: 'job',
        score: jobScore,
        titleEn: 'Corporate Job & Service',
        titleTa: 'நிறுவன வேலை & உத்தியோகம்',
        icon: Briefcase,
        color: 'indigo',
        reasonEn: `6th House (${h6.rasiEn}, ${h6.bindus} Bindus) ruled by ${h6.lordEn} in ${h6.lordHouse}H (${h6.dignityEn}) & Saturn (${byId.saturn?.dignityEn || 'Neutral'}).`,
        reasonTa: `6-ம் வீடு (${h6.rasiTa}, ${h6.bindus} பரல்கள்) அதிபதி ${h6.lordTa} ${h6.lordHouse}-ம் வீட்டில் (${h6.dignityTa}) & சனி பலம்.`,
      },
      {
        id: 'business',
        score: businessScore,
        titleEn: 'Business & Entrepreneurship',
        titleTa: 'சுயதொழில் & வியாபாரம்',
        icon: Building2,
        color: 'amber',
        reasonEn: `7th House (${h7.rasiEn}) + 11th Gains (${h11.bindus} Bindus) & Mercury (${byId.mercury?.dignityEn || 'Neutral'}) indicate independent enterprise strength.`,
        reasonTa: `7-ம் வியாபார வீடு (${h7.rasiTa}) + 11-ம் லாப வீடு (${h11.bindus} பரல்கள்) & புதன் பலம் சுயதொழில் திறனைக் காட்டுகிறது.`,
      },
      {
        id: 'govt',
        score: govtScore,
        titleEn: 'Government & Administration',
        titleTa: 'அரசுப் பணி & நிர்வாகம்',
        icon: Landmark,
        color: 'rose',
        reasonEn: `Sun (${byId.sun?.dignityEn || 'Neutral'}, ${byId.sun ? houseOfRasi(byId.sun.rasi) : '-'}H), Jupiter & 10th House authority determine public-sector rise.`,
        reasonTa: `சூரியன் (${byId.sun?.dignityTa || 'சமம்'}, ${byId.sun ? houseOfRasi(byId.sun.rasi) : '-'}-ம் வீடு), குரு & 10-ம் வீட்டு பலம் அரசுப் பணி வாய்ப்பை நிர்ணயிக்கிறது.`,
      },
      {
        id: 'foreign',
        score: foreignScore,
        titleEn: 'Foreign / Overseas & MNCs',
        titleTa: 'வெளிநாட்டு வேலை & MNC',
        icon: Globe2,
        color: 'emerald',
        reasonEn: `12th House (${h12.rasiEn}), 9th Long-Travel (${h9.rasiEn}) & Rahu in ${rahuHouse}H signal global/remote opportunities.`,
        reasonTa: `12-ம் வெளிநாட்டு வீடு (${h12.rasiTa}), 9-ம் வீடு (${h9.rasiTa}) & ராகு ${rahuHouse}-ம் வீட்டில் உள்ள நிலை வெளிநாட்டு வாய்ப்பைக் காட்டுகிறது.`,
      },
    ].sort((a, b) => b.score - a.score);

    // 5. Primary Career-Influencing Planets (Deduplicated ordered list)
    const primaryDriverIds = Array.from(
      new Set([
        h10.lordId,
        ...h10.occupants.map((p) => p.id),
        amkId,
        d10TenthLord,
        d10LagnaLord,
        ...d10TenthOccupants,
      ].filter((id) => PLANET_CAREER_PROFILES[id]))
    ).slice(0, 4);

    // 6. Classical Career & Wealth Yogas
    const careerYogas = [];
    const l9 = houseLord(9);
    const l10 = houseLord(10);
    const p9 = byId[l9];
    const p10 = byId[l10];
    if (p9 && p10 && (p9.rasi === p10.rasi || (houseOfRasi(p9.rasi) === 10 && houseOfRasi(p10.rasi) === 9))) {
      careerYogas.push({
        nameEn: 'Dharma-Karmadhipati Raja Yoga',
        nameTa: 'தர்ம-கர்மாதிபதி ராஜ யோகம்',
        descEn: `9th Lord (${PLANET_CAREER_PROFILES[l9]?.en}) and 10th Lord (${PLANET_CAREER_PROFILES[l10]?.en}) unite to grant high authority, reputation, and career fortune.`,
        descTa: `9-ம் அதிபதி (${PLANET_CAREER_PROFILES[l9]?.ta}) & 10-ம் அதிபதி (${PLANET_CAREER_PROFILES[l10]?.ta}) இணைவதால் உயர்பதவி, புகழ் & தொழில் வளர்ச்சி உண்டாகும்.`,
      });
    }
    if (byId.sun && byId.mercury && byId.sun.rasi === byId.mercury.rasi) {
      careerYogas.push({
        nameEn: 'Budhaditya Yoga (Intellectual Mastery)',
        nameTa: 'புதாதித்ய யோகம் (அறிவாற்றல் யோகம்)',
        descEn: 'Sun–Mercury conjunction bestows sharp analytical intelligence, leadership communication, and executive recognition.',
        descTa: 'சூரியன்–புதன் சேர்க்கை கூர்மையான அறிவு, பேச்சுத் திறன் & நிர்வாகத் திறமையை வழங்கும்.',
      });
    }
    const beneficsIn10 = h10.occupants.filter((p) => ['jupiter', 'venus', 'mercury', 'moon'].includes(p.id));
    if (beneficsIn10.length > 0) {
      careerYogas.push({
        nameEn: 'Amala Yoga (Spotless Career Reputation)',
        nameTa: 'அமல யோகம் (களங்கமற்ற தொழில் புகழ்)',
        descEn: `Natural benefic (${beneficsIn10.map((p) => PLANET_CAREER_PROFILES[p.id]?.en).join(', ')}) in the 10th House confers ethical standing, trust, and lasting fame.`,
        descTa: `10-ம் வீட்டில் சுப கிரகம் (${beneficsIn10.map((p) => PLANET_CAREER_PROFILES[p.id]?.ta).join(', ')}) இருப்பதால் நேர்மையான புகழ் & உயர்வு கிடைக்கும்.`,
      });
    }
    if (byId.jupiter && byId.moon) {
      const jupFromMoon = ((byId.jupiter.rasi - byId.moon.rasi + 12) % 12) + 1;
      if ([1, 4, 7, 10].includes(jupFromMoon)) {
        careerYogas.push({
          nameEn: 'Gaja Kesari Yoga (Leadership & Respect)',
          nameTa: 'கஜகேசரி யோகம் (தலைமை & மரியாதை)',
          descEn: 'Jupiter in Kendra from Moon grants wisdom, advisory authority, and lasting professional respect.',
          descTa: 'சந்திரனுக்கு கேந்திரத்தில் குரு இருப்பதால் அறிவாற்றல், ஆலோசனைத் திறன் & சமூக மரியாதை கிட்டும்.',
        });
      }
    }
    const kendras = [1, 4, 7, 10];
    [
      { id: 'mars', en: 'Ruchaka Mahapurusha Yoga', ta: 'ருசக மகாபுருஷ யோகம்' },
      { id: 'mercury', en: 'Bhadra Mahapurusha Yoga', ta: 'பத்ர மகாபுருஷ யோகம்' },
      { id: 'jupiter', en: 'Hamsa Mahapurusha Yoga', ta: 'ஹம்ச மகாபுருஷ யோகம்' },
      { id: 'venus', en: 'Malavya Mahapurusha Yoga', ta: 'மாளவ்ய மகாபுருஷ யோகம்' },
      { id: 'saturn', en: 'Sasa Mahapurusha Yoga', ta: 'சச மகாபுருஷ யோகம்' },
    ].forEach((m) => {
      const pl = byId[m.id];
      if (pl && kendras.includes(houseOfRasi(pl.rasi)) && ['utcha', 'aatchi', 'moolatrikona'].includes(String(pl.dignityKey || '').toLowerCase())) {
        careerYogas.push({
          nameEn: m.en,
          nameTa: m.ta,
          descEn: `${PLANET_CAREER_PROFILES[m.id].en} in own/exalted sign in a Kendra (${houseOfRasi(pl.rasi)}H) creates extraordinary professional stature.`,
          descTa: `கேந்திரத்தில் (${houseOfRasi(pl.rasi)}-ம் வீடு) ஆட்சி/உச்ச ${PLANET_CAREER_PROFILES[m.id].ta} மிக உயர்ந்த தொழில் அந்தஸ்தை வழங்கும்.`,
        });
      }
    });
    if (h10.bindus >= 30) {
      careerYogas.push({
        nameEn: `Strong Karma Ashtakavarga (${h10.bindus} Bindus)`,
        nameTa: `வலுவான கர்ம அஷ்டகவர்க்கம் (${h10.bindus} பரல்கள்)`,
        descEn: '30+ Sarvashtakavarga Bindus in the 10th House promise strong career momentum and reliable professional rewards.',
        descTa: '10-ம் வீட்டில் 30-க்கு மேல் பரல்கள் இருப்பதால் தொழிலில் நிலையான வளர்ச்சியும் வெற்றியும் கிட்டும்.',
      });
    }

    // 7. Career Timing Windows (Vimshottari Mahadasha + Exact Current Bhukti Sub-Periods)
    const careerFavorableLords = new Set([h10.lordId, h11.lordId, h9.lordId, houseLord(2), amkId, d10TenthLord]);
    const currentDasha = summary.currentDashaToday || {};
    const dashaTable = Array.isArray(horoscope.dashaTable) ? horoscope.dashaTable : [];
    const currentIdx = Math.max(0, dashaTable.findIndex((d) => d.isOngoingToday));
    const activeMdRow = dashaTable[currentIdx] || null;
    const rawBhuktis = Array.isArray(activeMdRow?.bhuktis) ? activeMdRow.bhuktis : [];
    const curBhIdx = Math.max(0, rawBhuktis.findIndex((b) => b.isOngoingToday || !b.isPastToday));
    const upcomingBhuktis = rawBhuktis.slice(curBhIdx, curBhIdx + 6).map((b) => {
      const bObj = b.bhuktiLord && typeof b.bhuktiLord === 'object' ? b.bhuktiLord : null;
      const bKey = String(bObj?.id || '').toLowerCase();
      const isGolden = careerFavorableLords.has(bKey);
      return {
        bKey,
        nameEn: bObj?.nameEn || PLANET_CAREER_PROFILES[bKey]?.en || '---',
        nameTa: bObj?.nameTa || PLANET_CAREER_PROFILES[bKey]?.ta || '---',
        startDate: b.startDate || '',
        endDate: b.endDate || '',
        isOngoingToday: Boolean(b.isOngoingToday),
        isGolden,
        tipEn: isGolden
          ? 'Strong window for promotion, salary hike, interview success, or strategic role upgrade.'
          : 'Focus on upskilling, certifications, and steady performance delivery.',
        tipTa: isGolden
          ? 'பதவி உயர்வு, சம்பள உயர்வு, நேர்முகத் தேர்வு வெற்றி அல்லது சிறந்த வேலை மாற்றத்திற்கு ஏற்ற காலம்.'
          : 'புதிய திறன் மேம்பாடு, சான்றிதழ்கள் & நிலையான பணியில் கவனம் செலுத்தும் காலம்.',
      };
    });

    // 7b. 10th Lord Nakshatra & Star-Lord Micro-Analysis + Career Bloom Timing
    const tenthLordPlanet = byId[h10.lordId];
    const tenthLordNakIdx = tenthLordPlanet?.nakshatra ?? moonNakIdx;
    const tenthLordNak = NAKSHATRAS[tenthLordNakIdx] || NAKSHATRAS[0];
    const tenthLordPada = tenthLordPlanet?.pada ?? 1;
    const starLordKey = String(tenthLordNak?.lord || 'mercury').toLowerCase();
    const starLordProfile = PLANET_CAREER_PROFILES[starLordKey] || PLANET_CAREER_PROFILES.mercury;
    const isLateBloom = h10.lordId === 'saturn' || h10.occupants.some((p) => p.id === 'saturn' || p.id === 'rahu');
    const isEarlyBloom = ['mercury', 'sun', 'mars', 'jupiter'].includes(h10.lordId) && h10.strength >= 70;
    const careerBloomEn = isLateBloom
      ? 'Compounding / Maturing Rise (Peak authority & stability accelerates strongly after age 32–36)'
      : isEarlyBloom
      ? 'Early-Blooming Trajectory (Quick early recognition & rapid promotions in 20s–30s)'
      : 'Steady Mid-Career Ascent (Consistent progression peaking from age 28–42)';
    const careerBloomTa = isLateBloom
      ? 'படிப்படியான பெரிய உயர்வு (32–36 வயதிற்குப் பிறகு மிக வலுவான பதவியும் நிலைத்தன்மையும் கிட்டும்)'
      : isEarlyBloom
      ? 'இளம் வயது வளர்ச்சி (20–30 வயதுகளிலேயே விரைவான அங்கீகாரமும் பதவி உயர்வும் கிட்டும்)'
      : 'சீரான நடுவயது உயர்வு (28–42 வயதுகளில் தொடர்ச்சியான தொழில் முன்னேற்றம்)';

    // 7c. Income Flow Pattern & Planetary Shadbala Career Strength
    const h2 = houseAnalysis.find((x) => x.h === 2);
    const incomePattern =
      h11.strength >= 72 && h2.strength >= 68
        ? {
            en: 'Multiple Income Streams (Salary + Bonus / Investments / Consulting)',
            ta: 'பல்வேறு வருமான வழிகள் (சம்பளம் + போனஸ் / முதலீடு / ஆலோசனை)',
          }
        : jobScore >= businessScore
        ? {
            en: 'Steady Structured Salary & Periodic Promotions (High Predictability)',
            ta: 'நிலையான மாத சம்பளம் & தொடர் பதவி உயர்வு (நம்பகமான வருமானம்)',
          }
        : {
            en: 'Performance / Commission / Consulting-Driven High Upside Income',
            ta: 'திறமை & ஆலோசனை அடிப்படையிலான வளரும் வருமானம்',
          };

    const shadbalaCareerList = ['sun', 'moon', 'mars', 'mercury', 'jupiter', 'venus', 'saturn'].map((pid) => {
      const row = shadbalaMap[pid] || {};
      const req = SHADBALA_REQ_RUPAS[pid] || 5.0;
      const rupas = Number(row.totalRupas ?? row.rupas ?? row.strengthRupas ?? (dignityScore(byId[pid]) / 100) * (req * 1.25));
      const pct = Math.min(100, Math.round((rupas / (req * 1.35)) * 100));
      return {
        id: pid,
        en: PLANET_CAREER_PROFILES[pid].en,
        ta: PLANET_CAREER_PROFILES[pid].ta,
        domainEn: PLANET_CAREER_PROFILES[pid].domainEn,
        domainTa: PLANET_CAREER_PROFILES[pid].domainTa,
        rupas: Number(rupas.toFixed(2)),
        req,
        pct,
        strong: rupas >= req,
      };
    });

    // 7d. Competitive Exams & Higher Studies Suitability (5th Intellect, 6th Competition, 9th Higher Studies)
    const h5Rasi = houseRasi(5);
    const h5Lord = SIGN_LORDS[h5Rasi];
    const h5Strength = Math.round(Math.min(100, Math.max(25, dignityScore(byId[h5Lord]) * 0.6 + (getSavBindus(h5Rasi) / 35) * 40)));
    const examScore = Math.min(98, Math.max(35, Math.round(h6.strength * 0.35 + h5Strength * 0.25 + sunScore * 0.2 + mercScore * 0.2)));
    const higherStudiesScore = Math.min(98, Math.max(35, Math.round(h9.strength * 0.4 + h5Strength * 0.3 + jupScore * 0.3)));
    const abroadMsScore = Math.min(98, Math.max(30, Math.round(h9.strength * 0.35 + h12.strength * 0.35 + ([9, 12, 5].includes(rahuHouse) ? 24 : 12))));
    const studyExamCards = [
      {
        titleEn: 'Competitive Exams (UPSC / TNPSC / Bank)',
        titleTa: 'போட்டித் தேர்வுகள் (UPSC / TNPSC / வங்கி)',
        score: examScore,
        noteEn: `6th Competition (${h6.strength}%), 5th Intellect (${h5Strength}%) & Sun/Mercury determine exam-cracking focus.`,
        noteTa: `6-ம் போட்டி வீடு (${h6.strength}%), 5-ம் அறிவு வீடு (${h5Strength}%) & சூரியன்/புதன் பலம் தேர்வு வெற்றியைத் தீர்மானிக்கிறது.`,
      },
      {
        titleEn: 'Post-Graduation / PhD / Specialization',
        titleTa: 'முதுகலை / PhD / உயர் சிறப்புப் படிப்பு',
        score: higherStudiesScore,
        noteEn: `9th Higher Learning (${h9.rasiEn}, ${h9.strength}%) & Jupiter (${byId.jupiter?.dignityEn || 'Neutral'}) support deep academic mastery.`,
        noteTa: `9-ம் உயர்கல்வி வீடு (${h9.rasiTa}, ${h9.strength}%) & குரு பலம் உயர்கல்விக்கு ஆதரவாக உள்ளது.`,
      },
      {
        titleEn: 'Abroad MS / Overseas Scholarship',
        titleTa: 'வெளிநாட்டு உயர்கல்வி (MS / MBA Abroad)',
        score: abroadMsScore,
        noteEn: `9th + 12th Overseas Axis (${h12.rasiEn}) & Rahu in ${rahuHouse}H signal international university prospects.`,
        noteTa: `9 & 12-ம் வெளிநாட்டு அச்சு (${h12.rasiTa}) மற்றும் ராகு ${rahuHouse}-ம் வீட்டு நிலை வெளிநாட்டுக் கல்வி வாய்ப்பைக் காட்டுகிறது.`,
      },
    ];

    const upcomingDashas = dashaTable.slice(currentIdx, currentIdx + 5).map((d) => {
      const lordObj = d.lord && typeof d.lord === 'object' ? d.lord : null;
      const lordKey = String(lordObj?.id || d.planetId || (typeof d.lord === 'string' ? d.lord : '') || d.nameEn || '').toLowerCase();
      const lordNameEn = lordObj?.nameEn || d.nameEn || PLANET_CAREER_PROFILES[lordKey]?.en || (typeof d.lord === 'string' ? d.lord : '---');
      const lordNameTa = lordObj?.nameTa || d.nameTa || PLANET_CAREER_PROFILES[lordKey]?.ta || lordNameEn;
      const isGolden = careerFavorableLords.has(lordKey);
      return {
        ...d,
        lordKey,
        lordNameEn,
        lordNameTa,
        isGolden,
        careerNoteEn: isGolden
          ? 'High-Growth Career Window — favorable for promotion, major role switch, or business expansion.'
          : 'Skill Consolidation Phase — focus on steady execution, certifications, and long-term networking.',
        careerNoteTa: isGolden
          ? 'உயர்வு தரும் பொற்காலம் — பதவி உயர்வு, புதிய வேலை மாற்றம் அல்லது தொழில் விரிவாக்கத்திற்கு உகந்தது.'
          : 'திறன் மேம்பாட்டுக் காலம் — நிலையான உழைப்பு, புதிய திறன்கள் & திட்டமிடலில் கவனம் செலுத்தவும்.',
      };
    });

    // 8. Obstacles & Risk Alerts
    const obstacles = [];
    if ([6, 8, 12].includes(h10.lordHouse)) {
      obstacles.push({
        en: `10th Lord (${h10.lordEn}) is placed in Dusthana (${h10.lordHouse}H) — career success comes through persistence, service/research, or overseas links rather than easy shortcuts.`,
        ta: `10-ம் அதிபதி (${h10.lordTa}) ${h10.lordHouse}-ம் மறைவு ஸ்தானத்தில் உள்ளதால் தொடர் முயற்சி, சேவை/ஆராய்ச்சி அல்லது வெளிநாட்டுத் தொடர்பு மூலம் முன்னேற்றம் கிட்டும்.`,
      });
    }
    if (['neecham', 'debilitated', 'pagai', 'enemy'].includes(String(byId[h10.lordId]?.dignityKey || '').toLowerCase())) {
      obstacles.push({
        en: `10th Lord (${h10.lordEn}) has reduced dignity (${h10.dignityEn}) — strengthen skills continuously and perform ${h10.lordEn} remedies for smoother breakthroughs.`,
        ta: `10-ம் அதிபதி (${h10.lordTa}) பலவீன நிலையில் (${h10.dignityTa}) உள்ளதால் திறன் மேம்பாடு மற்றும் ${h10.lordTa} பரிகாரம் நன்மை தரும்.`,
      });
    }
    if (h10.bindus < 25) {
      obstacles.push({
        en: `10th House has ${h10.bindus} Ashtakavarga Bindus (below 25) — avoid impulsive job resignations without a confirmed offer in hand.`,
        ta: `10-ம் வீட்டில் ${h10.bindus} பரல்கள் (25-க்கு கீழ்) உள்ளதால் உறுதியான மாற்று வாய்ப்பு இல்லாமல் அவசரமாக வேலையை விட வேண்டாம்.`,
      });
    }
    if (horoscope.gocharam?.sadeSati?.isActive) {
      obstacles.push({
        en: `Active Saturn Transit (${horoscope.gocharam.sadeSati.titleEn || 'Sade Sati'}) — rewards disciplined hard work and patience; avoid high-risk debt.`,
        ta: `தற்போதைய சனி பெயர்ச்சி (${horoscope.gocharam.sadeSati.titleTa || 'ஏழரைச் சனி'}) — ஒழுக்கமான உழைப்பிற்குப் பலன் தரும்; அதிக கடன் அபாயம் தவிர்க்கவும்.`,
      });
    }
    if (obstacles.length === 0) {
      obstacles.push({
        en: 'No major structural career affliction detected. Maintain consistency and leverage your Golden Dasha windows for peak growth.',
        ta: 'தொழில் ஸ்தானத்தில் பெரிய தோஷங்கள் இல்லை. சீரான முயற்சியும் நல்ல தசா காலங்களைப் பயன்படுத்துவதும் உயர்வு தரும்.',
      });
    }

    const primaryProfile = PLANET_CAREER_PROFILES[h10.lordId] || PLANET_CAREER_PROFILES.mercury;
    const amkProfile = PLANET_CAREER_PROFILES[amkId] || PLANET_CAREER_PROFILES.jupiter;
    const moonNak = NAKSHATRAS[moonNakIdx] || NAKSHATRAS[0];

    return {
      lagnaRasi,
      moonRasi,
      moonNak,
      houseAnalysis,
      h10,
      d10Boxes,
      d10LagnaRasi,
      d10House10Rasi,
      d10LagnaLord,
      d10TenthLord,
      d10TenthOccupants,
      atmakaraka,
      amatyakaraka,
      amkId,
      amkProfile,
      primaryProfile,
      pathCards,
      primaryDriverIds,
      careerYogas,
      currentDasha,
      upcomingBhuktis,
      upcomingDashas,
      tenthLordNak,
      tenthLordPada,
      starLordProfile,
      careerBloomEn,
      careerBloomTa,
      incomePattern,
      shadbalaCareerList,
      studyExamCards,
      obstacles,
      shadbalaMap,
      planets: planets.filter((p) => p.id !== 'lagna' && p.id !== 'mandi'),
      houseOfRasi,
    };
  }, [horoscope]);

  if (!horoscope || !analysis) {
    return (
      <div className="bg-white dark:bg-[#1E1815] border border-amber-200 dark:border-stone-700 rounded-2xl p-8 text-center space-y-2">
        <Briefcase className="w-10 h-10 text-amber-600 mx-auto" />
        <h3 className="text-sm font-black text-slate-900 dark:text-stone-100">
          {isTa ? 'தொழில் & வேலை வழிகாட்டுதல் (Career Guidance)' : 'Vedic Career Guidance & D10 Dasamsa Dossier'}
        </h3>
        <p className="text-xs text-slate-500 dark:text-stone-400">
          {isTa
            ? 'மேலே உள்ள படிவத்தில் பிறந்த விவரங்களை உள்ளிட்டு "ஜாதகம் கணிக்க & பார்க்க" என்பதைக் கிளிக் செய்யவும்.'
            : 'Enter birth details above and click "Calculate & View Horoscope" to generate the complete 10-section Career Guidance analysis.'}
        </p>
      </div>
    );
  }

  const nativeName = birthData?.name || horoscope?.summary?.name || 'Native';
  const handlePrint = () => {
    const safeName = String(nativeName).replace(/\s+/g, '_');
    printElementById('printable-career-guidance', `${safeName}_Career_Guidance_D10_A4`, {
      pageSize: 'A4 portrait',
      pageMargin: '6mm',
      printType: 'horoscopeOnePage',
    });
  };

  const topPath = analysis.pathCards[0];

  return (
    <div className="space-y-4">
      {/* Action Toolbar */}
      <div className="bg-white dark:bg-[#1E1815] border border-amber-200/80 dark:border-amber-800/40 rounded-2xl p-3.5 shadow-xs flex flex-wrap items-center justify-between gap-2 no-print">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#7A1A22] to-amber-700 text-amber-100 flex items-center justify-center shadow-xs">
            <Briefcase className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-xs sm:text-sm font-black text-slate-900 dark:text-stone-100">
              {isTa ? 'வேத ஜோதிட தொழில் & வேலை வழிகாட்டுதல் (D10 தசாம்சம்)' : 'Vedic Career Guidance & D10 Dasamsa Dossier'}
            </h3>
            <p className="text-[11px] text-slate-500 dark:text-stone-400">
              {nativeName} • {isTa ? '10 பிரிவுகள் கொண்ட முழு தொழில் ஆய்வு' : '10-Section Complete Professional, Education & Timing Analysis'}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1 bg-stone-100 dark:bg-stone-900 p-1 rounded-xl border border-stone-200 dark:border-stone-800">
            <button
              type="button"
              onClick={() => setChartStyle('south')}
              className={`px-2.5 py-1 rounded-lg text-xs font-bold cursor-pointer ${
                chartStyle === 'south' ? 'bg-amber-600 text-white' : 'text-stone-600 dark:text-stone-400'
              }`}
            >
              {isTa ? 'தென்னிந்தியா' : 'South Indian'}
            </button>
            <button
              type="button"
              onClick={() => setChartStyle('north')}
              className={`px-2.5 py-1 rounded-lg text-xs font-bold cursor-pointer ${
                chartStyle === 'north' ? 'bg-amber-600 text-white' : 'text-stone-600 dark:text-stone-400'
              }`}
            >
              {isTa ? 'வடஇந்தியா' : 'North Indian'}
            </button>
          </div>
          <button
            type="button"
            onClick={handlePrint}
            className="px-4 py-2 rounded-xl bg-gradient-to-r from-[#7A1A22] to-[#99222C] hover:from-[#5C1017] hover:to-[#7A1A22] text-amber-100 text-xs font-bold shadow-sm cursor-pointer inline-flex items-center gap-1.5"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>{isTa ? 'A4 தொழில் அறிக்கை அச்சு / PDF' : 'Print / Save Career A4 PDF'}</span>
          </button>
        </div>
      </div>

      {/* Printable Career Guidance Dossier */}
      <div id="printable-career-guidance" className="space-y-4 text-xs">
        {/* Print-only Studio Letterhead Header */}
        <div className="hidden print:block border-b-2 border-[#7A1A22] pb-2 mb-2 text-center">
          <div className="text-[10px] font-bold tracking-widest uppercase text-amber-800">
            {letterhead?.invocation || (isTa ? '|| ஓம் ஸ்ரீ கணேசாய நமஹ ||' : '|| OM SRI GANESHAYAH NAMAHA ||')}
          </div>
          <div className="text-base font-black text-black mt-0.5">
            {letterhead?.line1 || user?.name || 'ASTROJIT VEDIC ASTROLOGY CENTRE'}
          </div>
          {letterhead?.line2 && <div className="text-[11px] font-semibold text-stone-700">{letterhead.line2}</div>}
          <div className="text-[10px] text-stone-600 mt-0.5">
            {isTa ? 'முழு தொழில் & வேலை வழிகாட்டுதல் அறிக்கை (D10 தசாம்சம்)' : 'COMPLETE VEDIC CAREER GUIDANCE & D10 DASAMSA REPORT'} • {nativeName} ({birthData?.dob ? formatDobDDMMYYYY(birthData.dob) : ''})
          </div>
        </div>

        {/* SECTION 1: EXECUTIVE CAREER PILLARS & TOP PATH */}
        <div className="bg-gradient-to-br from-[#5C1219] via-[#7A1A22] to-[#92242D] text-white rounded-2xl p-5 shadow-md space-y-4 break-inside-avoid">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-400/20 border border-amber-300/40 text-amber-200 text-[10px] font-black uppercase tracking-wider">
                <Target className="w-3 h-3" /> {isTa ? 'முதன்மை தொழில் பாதை' : 'Primary Career Direction'}
              </span>
              <h2 className="text-lg sm:text-xl font-black text-amber-100 mt-1">
                {isTa ? topPath.titleTa : topPath.titleEn} ({topPath.score}%)
              </h2>
              <p className="text-xs text-amber-100/85 mt-0.5 max-w-2xl">
                {isTa ? analysis.primaryProfile.domainTa : analysis.primaryProfile.domainEn}
              </p>
            </div>
            <div className="bg-black/25 border border-amber-300/30 rounded-xl px-4 py-2.5 text-center shrink-0">
              <div className="text-[10px] uppercase tracking-wider text-amber-200/80 font-bold">
                {isTa ? '10-ம் வீட்டு பலம்' : '10th House Power'}
              </div>
              <div className="text-2xl font-black text-amber-300">{analysis.h10.strength}%</div>
              <div className="text-[10px] text-amber-100/80">{analysis.h10.bindus} {isTa ? 'பரல்கள்' : 'SAV Bindus'}</div>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-[11px]">
            <div className="bg-white/10 rounded-xl p-2.5 border border-white/15">
              <div className="text-amber-200/80 text-[10px] font-bold uppercase">{isTa ? '10-ம் அதிபதி (கர்மம்)' : '10th Lord (Karma)'}</div>
              <div className="font-black text-white mt-0.5">{isTa ? analysis.h10.lordTa : analysis.h10.lordEn}</div>
              <div className="text-amber-100/80 text-[10px]">{analysis.h10.lordHouse}H • {isTa ? analysis.h10.dignityTa : analysis.h10.dignityEn}</div>
            </div>
            <div className="bg-white/10 rounded-xl p-2.5 border border-white/15">
              <div className="text-amber-200/80 text-[10px] font-bold uppercase">{isTa ? 'D10 தசாம்ச லக்னம்' : 'D10 Dasamsa Lagna'}</div>
              <div className="font-black text-white mt-0.5">{isTa ? RASHIS[analysis.d10LagnaRasi]?.ta : RASHIS[analysis.d10LagnaRasi]?.en}</div>
              <div className="text-amber-100/80 text-[10px]">{isTa ? '10-ம் அதிபதி:' : 'D10 10L:'} {isTa ? PLANET_CAREER_PROFILES[analysis.d10TenthLord]?.ta : PLANET_CAREER_PROFILES[analysis.d10TenthLord]?.en}</div>
            </div>
            <div className="bg-white/10 rounded-xl p-2.5 border border-white/15">
              <div className="text-amber-200/80 text-[10px] font-bold uppercase">{isTa ? 'அமாத்தியகாரகர் (AmK)' : 'Amatyakaraka (AmK)'}</div>
              <div className="font-black text-white mt-0.5">{isTa ? analysis.amkProfile.ta : analysis.amkProfile.en}</div>
              <div className="text-amber-100/80 text-[10px]">{isTa ? 'ஜைமினி தொழில் காரகர்' : 'Jaimini Career Significator'}</div>
            </div>
            <div className="bg-white/10 rounded-xl p-2.5 border border-white/15">
              <div className="text-amber-200/80 text-[10px] font-bold uppercase">{isTa ? 'நடப்பு தசை–புக்தி' : 'Current Dasha–Bhukti'}</div>
              <div className="font-black text-white mt-0.5 truncate">
                {isTa
                  ? `${analysis.currentDasha.mahadasha?.nameTa || '---'} / ${analysis.currentDasha.bhukti?.nameTa || '---'}`
                  : `${analysis.currentDasha.mahadasha?.nameEn || '---'} / ${analysis.currentDasha.bhukti?.nameEn || '---'}`}
              </div>
              <div className="text-amber-100/80 text-[10px]">{analysis.currentDasha.endDate ? `Till ${analysis.currentDasha.endDate}` : 'Active'}</div>
            </div>
          </div>
        </div>

        {/* SECTION 2: JOB vs BUSINESS vs GOVT vs FOREIGN SUITABILITY MATRIX */}
        <div className="bg-white dark:bg-[#1E1815] border border-slate-200 dark:border-stone-700 rounded-2xl p-4 sm:p-5 shadow-xs space-y-3 break-inside-avoid">
          <h4 className="font-black text-sm text-slate-900 dark:text-stone-100 flex items-center gap-2 border-b border-slate-100 dark:border-stone-800 pb-2">
            <BarChart3 className="w-4 h-4 text-amber-600" />
            <span>{isTa ? '1. வேலை vs சுயதொழில் vs அரசுப் பணி vs வெளிநாடு பொருத்த அளவு' : '1. Career Path Suitability — Job vs. Business vs. Govt vs. Foreign'}</span>
          </h4>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {analysis.pathCards.map((card, idx) => {
              const IconComp = card.icon;
              const barColor =
                card.score >= 75 ? 'bg-emerald-600' : card.score >= 58 ? 'bg-amber-500' : 'bg-slate-400';
              return (
                <div
                  key={card.id}
                  className={`p-3.5 rounded-xl border space-y-2 ${
                    idx === 0
                      ? 'bg-amber-50/60 dark:bg-amber-950/20 border-amber-300 dark:border-amber-700/60'
                      : 'bg-slate-50/70 dark:bg-stone-900/60 border-slate-200 dark:border-stone-800'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 font-black text-slate-900 dark:text-stone-100">
                      <IconComp className="w-4 h-4 text-[#7A1A22] dark:text-amber-400 shrink-0" />
                      <span>{isTa ? card.titleTa : card.titleEn}</span>
                      {idx === 0 && (
                        <span className="px-1.5 py-0.5 rounded bg-emerald-600 text-white text-[9px] font-black uppercase">
                          {isTa ? 'சிறந்தது' : 'BEST FIT'}
                        </span>
                      )}
                    </div>
                    <span className="font-mono font-black text-sm text-[#7A1A22] dark:text-amber-300">{card.score}%</span>
                  </div>
                  <div className="w-full h-2 rounded-full bg-slate-200 dark:bg-stone-800 overflow-hidden">
                    <div className={`h-full rounded-full ${barColor}`} style={{ width: `${card.score}%` }} />
                  </div>
                  <p className="text-[11px] text-slate-600 dark:text-stone-400 leading-relaxed">
                    {isTa ? card.reasonTa : card.reasonEn}
                  </p>
                </div>
              );
            })}
          </div>
        </div>

        {/* SECTION 3: D1 RASI & D10 DASAMSA SIDE-BY-SIDE */}
        <div className="bg-white dark:bg-[#1E1815] border border-slate-200 dark:border-stone-700 rounded-2xl p-4 sm:p-5 shadow-xs space-y-3 break-inside-avoid">
          <h4 className="font-black text-sm text-slate-900 dark:text-stone-100 flex items-center gap-2 border-b border-slate-100 dark:border-stone-800 pb-2">
            <Layers className="w-4 h-4 text-amber-600" />
            <span>{isTa ? '2. ராசி கட்டம் (D1) & தொழில் தசாம்ச கட்டம் (D10 Dasamsa)' : '2. Birth Chart (D1) & Career Divisional Chart (D10 Dasamsa)'}</span>
          </h4>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {chartStyle === 'south' ? (
              <>
                <CareerSouthIndianChart
                  title={isTa ? 'ராசி கட்டம் (D1)' : 'Rasi Chart (D1)'}
                  subtitle={`${isTa ? 'லக்னம்:' : 'Lagna:'} ${isTa ? RASHIS[analysis.lagnaRasi]?.ta : RASHIS[analysis.lagnaRasi]?.en}`}
                  chartBoxes={horoscope.charts?.D1}
                  lagnaRasi={analysis.lagnaRasi}
                  highlightHouse10Rasi={analysis.h10.rasiIdx}
                  isTa={isTa}
                />
                <CareerSouthIndianChart
                  title={isTa ? 'தசாம்ச கட்டம் (D10)' : 'Dasamsa Chart (D10)'}
                  subtitle={`${isTa ? 'D10 லக்னம்:' : 'D10 Lagna:'} ${isTa ? RASHIS[analysis.d10LagnaRasi]?.ta : RASHIS[analysis.d10LagnaRasi]?.en}`}
                  chartBoxes={analysis.d10Boxes}
                  lagnaRasi={analysis.d10LagnaRasi}
                  highlightHouse10Rasi={analysis.d10House10Rasi}
                  isTa={isTa}
                />
              </>
            ) : (
              <>
                <div className="w-full max-w-[330px] print:max-w-[270px] mx-auto aspect-square border-2 border-amber-900/35 dark:border-amber-700/50 rounded-xl bg-white dark:bg-[#1A1412] p-1.5 flex items-center justify-center overflow-hidden">
                  <NorthIndianChartGrid
                    centerTitle={isTa ? 'ராசி கட்டம் (D1)' : 'Rasi Chart (D1)'}
                    centerSub={isTa ? RASHIS[analysis.lagnaRasi]?.ta : RASHIS[analysis.lagnaRasi]?.en}
                    chartData={horoscope.charts?.D1}
                    lagnaRasi={analysis.lagnaRasi}
                    isTamil={isTa}
                    fitHeight={true}
                  />
                </div>
                <div className="w-full max-w-[330px] print:max-w-[270px] mx-auto aspect-square border-2 border-amber-900/35 dark:border-amber-700/50 rounded-xl bg-white dark:bg-[#1A1412] p-1.5 flex items-center justify-center overflow-hidden">
                  <NorthIndianChartGrid
                    centerTitle={isTa ? 'தசாம்ச கட்டம் (D10)' : 'Dasamsa Chart (D10)'}
                    centerSub={isTa ? RASHIS[analysis.d10LagnaRasi]?.ta : RASHIS[analysis.d10LagnaRasi]?.en}
                    chartData={analysis.d10Boxes}
                    lagnaRasi={analysis.d10LagnaRasi}
                    isTamil={isTa}
                    fitHeight={true}
                  />
                </div>
              </>
            )}
          </div>
          <div className="p-3 rounded-xl bg-amber-50/70 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-800/50 text-[11px] text-slate-700 dark:text-stone-300 leading-relaxed">
            <strong>{isTa ? 'D10 தசாம்ச சிறப்பு ஆய்வு:' : 'D10 Dasamsa Interpretation:'}</strong>{' '}
            {isTa
              ? `D10 தசாம்ச லக்னம் ${RASHIS[analysis.d10LagnaRasi]?.ta} (அதிபதி: ${PLANET_CAREER_PROFILES[analysis.d10LagnaLord]?.ta}) மற்றும் D10 10-ம் வீடு ${RASHIS[analysis.d10House10Rasi]?.ta} (அதிபதி: ${PLANET_CAREER_PROFILES[analysis.d10TenthLord]?.ta}). இது தொழில் அந்தஸ்து, தலைமைத் திறன் மற்றும் நீண்டகால தொழில் வளர்ச்சியைத் துல்லியமாகக் காட்டுகிறது.`
              : `Your D10 Dasamsa Lagna is ${RASHIS[analysis.d10LagnaRasi]?.en} (Lord: ${PLANET_CAREER_PROFILES[analysis.d10LagnaLord]?.en}) and D10 10th House falls in ${RASHIS[analysis.d10House10Rasi]?.en} (Lord: ${PLANET_CAREER_PROFILES[analysis.d10TenthLord]?.en}). This governs your real-world authority, career stature, and long-term professional trajectory.`}
          </div>
        </div>

        {/* SECTION 4: RECOMMENDED INDUSTRIES, ROLES & EDUCATION STREAMS */}
        <div className="bg-white dark:bg-[#1E1815] border border-slate-200 dark:border-stone-700 rounded-2xl p-4 sm:p-5 shadow-xs space-y-3 break-inside-avoid">
          <h4 className="font-black text-sm text-slate-900 dark:text-stone-100 flex items-center gap-2 border-b border-slate-100 dark:border-stone-800 pb-2">
            <GraduationCap className="w-4 h-4 text-amber-600" />
            <span>{isTa ? '3. பொருத்தமான தொழில்கள், துறைகள் & கல்விப் பிரிவுகள்' : '3. Best-Suited Professions, Industries & Education Streams'}</span>
          </h4>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {analysis.primaryDriverIds.map((pid, idx) => {
              const prof = PLANET_CAREER_PROFILES[pid];
              if (!prof) return null;
              const roleTag =
                idx === 0
                  ? (isTa ? 'முதன்மை 10-ம் அதிபதி' : 'Primary 10th Lord')
                  : pid === analysis.amkId
                  ? (isTa ? 'அமாத்தியகாரகர் (AmK)' : 'Jaimini Amatyakaraka')
                  : pid === analysis.d10TenthLord
                  ? (isTa ? 'D10 கர்ம அதிபதி' : 'D10 10th Lord')
                  : (isTa ? 'துணை தொழில் காரகர்' : 'Supporting Career Driver');
              return (
                <div key={pid} className="p-3.5 rounded-xl border border-slate-200 dark:border-stone-800 bg-slate-50/70 dark:bg-stone-900/60 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-black text-slate-900 dark:text-stone-100 text-xs">
                      {isTa ? prof.ta : prof.en} — {isTa ? prof.domainTa : prof.domainEn}
                    </span>
                    <span className="px-2 py-0.5 rounded-full bg-amber-100 dark:bg-amber-950/60 text-amber-900 dark:text-amber-300 text-[9.5px] font-bold shrink-0">
                      {roleTag}
                    </span>
                  </div>
                  <ul className="space-y-1 text-[11px] text-slate-700 dark:text-stone-300 list-disc list-inside">
                    {(isTa ? prof.industriesTa : prof.industriesEn).map((ind, i) => (
                      <li key={i}>{ind}</li>
                    ))}
                  </ul>
                  <div className="pt-1.5 border-t border-slate-200/80 dark:border-stone-800 text-[10.5px] text-indigo-800 dark:text-indigo-300">
                    <strong>{isTa ? 'பரிந்துரைக்கப்பட்ட கல்வி:' : 'Recommended Education:'}</strong>{' '}
                    {isTa ? prof.educationTa : prof.educationEn}
                  </div>
                  <div className="text-[10.5px] text-slate-600 dark:text-stone-400">
                    <strong>{isTa ? 'பணி பாணி:' : 'Work Style:'}</strong> {isTa ? prof.workStyleTa : prof.workStyleEn}
                  </div>
                </div>
              );
            })}
          </div>
          {/* Competitive Exams & Higher Studies Suitability Meter */}
          <div className="pt-3 border-t border-slate-100 dark:border-stone-800 space-y-2">
            <div className="text-[11px] font-black text-[#7A1A22] dark:text-amber-300 uppercase tracking-wide">
              {isTa ? 'போட்டித் தேர்வுகள் & உயர்கல்வி பொருத்த அளவு (5-ம் & 9-ம் வீடு)' : 'Competitive Exams & Higher Studies Suitability (5th & 9th Houses)'}
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
              {analysis.studyExamCards.map((c, ci) => (
                <div key={ci} className="p-3 rounded-xl border border-slate-200 dark:border-stone-800 bg-slate-50/70 dark:bg-stone-900/60 space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-black text-slate-900 dark:text-stone-100 text-[11px]">{isTa ? c.titleTa : c.titleEn}</span>
                    <span className="font-mono font-black text-xs text-indigo-700 dark:text-indigo-300">{c.score}%</span>
                  </div>
                  <div className="w-full h-1.5 rounded-full bg-slate-200 dark:bg-stone-800 overflow-hidden">
                    <div className={`h-full rounded-full ${c.score >= 72 ? 'bg-emerald-600' : c.score >= 55 ? 'bg-amber-500' : 'bg-slate-400'}`} style={{ width: `${c.score}%` }} />
                  </div>
                  <p className="text-[10.5px] text-slate-600 dark:text-stone-400 leading-relaxed">{isTa ? c.noteTa : c.noteEn}</p>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* SECTION 5: 7 CAREER HOUSES DEEP TABLE */}
        <div className="bg-white dark:bg-[#1E1815] border border-slate-200 dark:border-stone-700 rounded-2xl p-4 sm:p-5 shadow-xs space-y-3 break-inside-avoid">
          <h4 className="font-black text-sm text-slate-900 dark:text-stone-100 flex items-center gap-2 border-b border-slate-100 dark:border-stone-800 pb-2">
            <Compass className="w-4 h-4 text-amber-600" />
            <span>{isTa ? '4. ஏழு தொழில் & செல்வ பாவங்களின் விரிவான ஆய்வு (2, 6, 7, 9, 10, 11, 12)' : '4. Seven Career & Wealth Houses Analysis (2nd, 6th, 7th, 9th, 10th, 11th, 12th)'}</span>
          </h4>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-[11px] border-collapse">
              <thead>
                <tr className="bg-slate-100 dark:bg-stone-900 border-b border-slate-200 dark:border-stone-700 text-slate-600 dark:text-stone-400 font-bold">
                  <th className="py-2 px-2.5">{isTa ? 'பாவம்' : 'House'}</th>
                  <th className="py-2 px-2.5">{isTa ? 'ராசி' : 'Sign'}</th>
                  <th className="py-2 px-2.5">{isTa ? 'அதிபதி & நிலை' : 'Lord & Placement'}</th>
                  <th className="py-2 px-2.5">{isTa ? 'உள்ள கிரகங்கள்' : 'Occupants'}</th>
                  <th className="py-2 px-2.5 text-center">{isTa ? 'பரல்கள்' : 'SAV'}</th>
                  <th className="py-2 px-2.5 text-right">{isTa ? 'பலம்' : 'Strength'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-stone-800">
                {analysis.houseAnalysis.map((row) => (
                  <tr key={row.h} className={row.h === 10 ? 'bg-amber-50/60 dark:bg-amber-950/20 font-semibold' : ''}>
                    <td className="py-2 px-2.5">
                      <div className="font-black text-slate-900 dark:text-stone-100">{row.h}H</div>
                      <div className="text-[10px] text-slate-500 dark:text-stone-400">{isTa ? row.roleTa : row.roleEn}</div>
                    </td>
                    <td className="py-2 px-2.5 font-bold text-slate-800 dark:text-stone-200">{isTa ? row.rasiTa : row.rasiEn}</td>
                    <td className="py-2 px-2.5">
                      <span className="font-bold text-amber-800 dark:text-amber-300">{isTa ? row.lordTa : row.lordEn}</span>{' '}
                      <span className="text-slate-500 dark:text-stone-400">
                        → {row.lordHouse}H ({isTa ? row.lordSignTa : row.lordSignEn}, {isTa ? row.dignityTa : row.dignityEn})
                      </span>
                    </td>
                    <td className="py-2 px-2.5 text-slate-700 dark:text-stone-300">
                      {row.occupants.length > 0
                        ? row.occupants.map((o) => (isTa ? PLANET_CAREER_PROFILES[o.id]?.ta : PLANET_CAREER_PROFILES[o.id]?.en) || o.id).join(', ')
                        : '—'}
                    </td>
                    <td className="py-2 px-2.5 text-center font-mono font-bold">
                      <span className={row.bindus >= 30 ? 'text-emerald-700 dark:text-emerald-400' : row.bindus < 25 ? 'text-rose-600' : 'text-slate-700 dark:text-stone-300'}>
                        {row.bindus}
                      </span>
                    </td>
                    <td className="py-2 px-2.5 text-right font-mono font-black text-indigo-700 dark:text-indigo-300">
                      {row.strength}%
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* SECTION 6: CAREER & WEALTH YOGAS */}
        <div className="bg-white dark:bg-[#1E1815] border border-slate-200 dark:border-stone-700 rounded-2xl p-4 sm:p-5 shadow-xs space-y-3 break-inside-avoid">
          <h4 className="font-black text-sm text-slate-900 dark:text-stone-100 flex items-center gap-2 border-b border-slate-100 dark:border-stone-800 pb-2">
            <Award className="w-4 h-4 text-amber-600" />
            <span>{isTa ? '5. தொழில் & செல்வ யோகங்கள் (Career & Dhana Yogas)' : '5. Active Career & Wealth Yogas'}</span>
          </h4>
          {analysis.careerYogas.length === 0 ? (
            <p className="text-xs text-slate-500 dark:text-stone-400">
              {isTa
                ? 'தனிப்பட்ட ராஜயோகங்கள் இல்லாவிட்டாலும், தொடர் முயற்சி மற்றும் D10 தசாம்ச பலத்தால் சிறந்த தொழில் வளர்ச்சி கிட்டும்.'
                : 'Growth comes primarily through steady skill-building, strong D10 Dasamsa timing, and consistent execution.'}
            </p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
              {analysis.careerYogas.map((y, idx) => (
                <div key={idx} className="p-3 rounded-xl bg-emerald-50/70 dark:bg-emerald-950/20 border border-emerald-200 dark:border-emerald-800/50 space-y-1">
                  <div className="font-black text-emerald-900 dark:text-emerald-300 flex items-center gap-1.5">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                    <span>{isTa ? y.nameTa : y.nameEn}</span>
                  </div>
                  <p className="text-[11px] text-slate-700 dark:text-stone-300 leading-relaxed">{isTa ? y.descTa : y.descEn}</p>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* SECTION 7: CAREER TIMING & BREAKTHROUGH DASHA + BHUKTI WINDOWS */}
        <div className="bg-white dark:bg-[#1E1815] border border-slate-200 dark:border-stone-700 rounded-2xl p-4 sm:p-5 shadow-xs space-y-4 break-inside-avoid">
          <h4 className="font-black text-sm text-slate-900 dark:text-stone-100 flex items-center gap-2 border-b border-slate-100 dark:border-stone-800 pb-2">
            <Clock className="w-4 h-4 text-amber-600" />
            <span>{isTa ? '6. தொழில் உயர்வு & மாற்ற காலங்கள் (நடப்பு புக்தி & மகாதிசை)' : '6. Career Timing & Breakthrough Windows (Exact Bhukti & Mahadasha)'}</span>
          </h4>

          {/* 10th Lord Nakshatra & Career Bloom Micro-Analysis */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-[11px]">
            <div className="p-3 rounded-xl bg-indigo-50/70 dark:bg-indigo-950/20 border border-indigo-200 dark:border-indigo-800/50 space-y-1">
              <div className="font-black text-indigo-900 dark:text-indigo-300">
                {isTa ? '10-ம் அதிபதி நட்சத்திர & நட்சத்திர அதிபதி நுண் ஆய்வு' : '10th Lord Nakshatra & Star-Lord Micro-Analysis'}
              </div>
              <div className="text-slate-700 dark:text-stone-300">
                <strong>{isTa ? 'நட்சத்திரம்:' : 'Nakshatra:'}</strong>{' '}
                {isTa ? analysis.tenthLordNak.ta : analysis.tenthLordNak.en} ({isTa ? `பாதம் ${analysis.tenthLordPada}` : `Pada ${analysis.tenthLordPada}`}) •{' '}
                <strong>{isTa ? 'அதிபதி:' : 'Star Lord:'}</strong> {isTa ? analysis.starLordProfile.ta : analysis.starLordProfile.en}
              </div>
              <div className="text-slate-600 dark:text-stone-400">
                <strong>{isTa ? 'நுண் தொழில் துறை:' : 'Niche Focus:'}</strong> {isTa ? analysis.starLordProfile.domainTa : analysis.starLordProfile.domainEn}
              </div>
            </div>
            <div className="p-3 rounded-xl bg-amber-50/70 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-800/50 space-y-1">
              <div className="font-black text-amber-900 dark:text-amber-300">
                {isTa ? 'வளர்ச்சி வேகம் & வருமான அமைப்பு' : 'Career Bloom Trajectory & Income Pattern'}
              </div>
              <div className="text-slate-700 dark:text-stone-300">
                <strong>{isTa ? 'வளர்ச்சி:' : 'Trajectory:'}</strong> {isTa ? analysis.careerBloomTa : analysis.careerBloomEn}
              </div>
              <div className="text-slate-600 dark:text-stone-400">
                <strong>{isTa ? 'வருமான முறை:' : 'Income Flow:'}</strong> {isTa ? analysis.incomePattern.ta : analysis.incomePattern.en}
              </div>
            </div>
          </div>

          {/* Exact Upcoming Bhukti (Antardasha) Windows inside Current Mahadasha */}
          {analysis.upcomingBhuktis?.length > 0 && (
            <div className="space-y-1.5">
              <div className="text-[11px] font-black text-[#7A1A22] dark:text-amber-300 uppercase tracking-wide">
                {isTa ? 'நடப்பு மகாதிசையில் துல்லியமான புக்தி (பதவி உயர்வு / வேலை மாற்ற) காலங்கள்' : 'Exact Upcoming Bhukti (Promotion / Job-Switch) Windows'}
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                {analysis.upcomingBhuktis.map((b, bi) => (
                  <div
                    key={bi}
                    className={`p-2.5 rounded-xl border text-[11px] ${
                      b.isOngoingToday
                        ? 'bg-amber-50/90 dark:bg-amber-950/30 border-amber-400 dark:border-amber-700'
                        : b.isGolden
                        ? 'bg-emerald-50/60 dark:bg-emerald-950/20 border-emerald-200 dark:border-emerald-800/50'
                        : 'bg-slate-50/70 dark:bg-stone-900/60 border-slate-200 dark:border-stone-800'
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-1">
                      <span className="font-black text-slate-900 dark:text-stone-100">
                        {isTa ? `${b.nameTa} புக்தி` : `${b.nameEn} Bhukti`}
                      </span>
                      <span className="font-mono text-[10px] text-slate-500 dark:text-stone-400">
                        {b.startDate} – {b.endDate}
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5 mt-1">
                      {b.isOngoingToday && (
                        <span className="px-1.5 py-0.5 rounded bg-[#7A1A22] text-amber-100 text-[9px] font-black">
                          {isTa ? 'நடப்பு' : 'ACTIVE NOW'}
                        </span>
                      )}
                      {b.isGolden && (
                        <span className="px-1.5 py-0.5 rounded bg-emerald-600 text-white text-[9px] font-black">
                          {isTa ? 'பதவி உயர்வு காலம்' : 'PROMOTION / SWITCH'}
                        </span>
                      )}
                    </div>
                    <p className="text-[10.5px] text-slate-600 dark:text-stone-400 mt-1">{isTa ? b.tipTa : b.tipEn}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="space-y-2">
            <div className="text-[11px] font-black text-slate-700 dark:text-stone-300 uppercase tracking-wide">
              {isTa ? 'நீண்டகால மகாதிசை தொழில் கட்டங்கள்' : 'Long-Term Mahadasha Career Phases'}
            </div>
            {analysis.upcomingDashas.map((d, idx) => (
              <div
                key={idx}
                className={`p-3 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-2 ${
                  d.isOngoingToday
                    ? 'bg-amber-50/80 dark:bg-amber-950/25 border-amber-300 dark:border-amber-700'
                    : d.isGolden
                    ? 'bg-emerald-50/50 dark:bg-emerald-950/15 border-emerald-200 dark:border-emerald-800/40'
                    : 'bg-slate-50/70 dark:bg-stone-900/60 border-slate-200 dark:border-stone-800'
                }`}
              >
                <div className="space-y-0.5">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="font-black text-slate-900 dark:text-stone-100">
                      {isTa ? d.lordNameTa : d.lordNameEn} {isTa ? 'மகாதிசை' : 'Mahadasha'}
                    </span>
                    <span className="font-mono text-[10.5px] text-slate-500 dark:text-stone-400">
                      ({d.startDate} – {d.endDate})
                    </span>
                    {d.isOngoingToday && (
                      <span className="px-2 py-0.5 rounded-full bg-[#7A1A22] text-amber-100 text-[9px] font-black">
                        {isTa ? 'நடப்பு' : 'CURRENT'}
                      </span>
                    )}
                    {d.isGolden && (
                      <span className="px-2 py-0.5 rounded-full bg-emerald-600 text-white text-[9px] font-black">
                        {isTa ? 'உயர்வு காலம்' : 'GOLDEN WINDOW'}
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] text-slate-600 dark:text-stone-400">
                    {isTa ? d.careerNoteTa : d.careerNoteEn}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* SECTION 7: PLANETARY SHADBALA CAREER STRENGTH MATRIX */}
        <div className="bg-white dark:bg-[#1E1815] border border-slate-200 dark:border-stone-700 rounded-2xl p-4 sm:p-5 shadow-xs space-y-3 break-inside-avoid">
          <h4 className="font-black text-sm text-slate-900 dark:text-stone-100 flex items-center gap-2 border-b border-slate-100 dark:border-stone-800 pb-2">
            <TrendingUp className="w-4 h-4 text-amber-600" />
            <span>{isTa ? '7. ஷட்பல கிரக தொழில் பலம் (Planetary Shadbala Strength)' : '7. Planetary Shadbala Career Strength Matrix'}</span>
          </h4>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 text-[11px]">
            {analysis.shadbalaCareerList.map((pl) => (
              <div key={pl.id} className="p-2.5 rounded-xl border border-slate-200 dark:border-stone-800 bg-slate-50/70 dark:bg-stone-900/60 space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="font-black text-slate-900 dark:text-stone-100">{isTa ? pl.ta : pl.en}</span>
                  <span className={`font-mono text-[10px] font-black px-1.5 py-0.5 rounded ${pl.strong ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300' : 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300'}`}>
                    {pl.rupas} / {pl.req} R
                  </span>
                </div>
                <div className="w-full h-1.5 rounded-full bg-slate-200 dark:bg-stone-800 overflow-hidden">
                  <div className={`h-full rounded-full ${pl.strong ? 'bg-emerald-600' : 'bg-amber-500'}`} style={{ width: `${pl.pct}%` }} />
                </div>
                <p className="text-[10px] text-slate-500 dark:text-stone-400 line-clamp-2">{isTa ? pl.domainTa : pl.domainEn}</p>
              </div>
            ))}
          </div>
        </div>

        {/* SECTION 8: OBSTACLES & VEDIC CAREER REMEDIES */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 break-inside-avoid">
          <div className="bg-white dark:bg-[#1E1815] border border-rose-200 dark:border-rose-800/50 rounded-2xl p-4 space-y-2.5 shadow-xs">
            <h4 className="font-black text-sm text-rose-900 dark:text-rose-300 flex items-center gap-2 border-b border-rose-100 dark:border-rose-900/40 pb-2">
              <ShieldAlert className="w-4 h-4 text-rose-600" />
              <span>{isTa ? '7. தொழில் தடைகள் & கவனிக்க வேண்டியவை' : '7. Career Obstacles & Strategic Alerts'}</span>
            </h4>
            <ul className="space-y-2 text-[11px] text-slate-700 dark:text-stone-300">
              {analysis.obstacles.map((ob, idx) => (
                <li key={idx} className="flex items-start gap-2">
                  <span className="text-rose-600 font-black mt-0.5">•</span>
                  <span className="leading-relaxed">{isTa ? ob.ta : ob.en}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="bg-white dark:bg-[#1E1815] border border-amber-200 dark:border-amber-800/50 rounded-2xl p-4 space-y-2.5 shadow-xs">
            <h4 className="font-black text-sm text-amber-900 dark:text-amber-300 flex items-center gap-2 border-b border-amber-100 dark:border-amber-900/40 pb-2">
              <Sparkles className="w-4 h-4 text-amber-600" />
              <span>{isTa ? '8. வேத பரிகாரங்கள் & அதிர்ஷ்ட பணி வழிகாட்டி' : '8. Personalized Career Remedies & Lucky Work Guide'}</span>
            </h4>
            <div className="space-y-2 text-[11px] text-slate-700 dark:text-stone-300">
              <div>
                <strong className="text-amber-900 dark:text-amber-300">{isTa ? '10-ம் அதிபதி பரிகாரம்:' : '10th Lord Remedy:'}</strong>{' '}
                {isTa ? analysis.primaryProfile.remedyTa : analysis.primaryProfile.remedyEn}
              </div>
              {analysis.amkId !== analysis.h10.lordId && (
                <div>
                  <strong className="text-amber-900 dark:text-amber-300">{isTa ? 'அமாத்தியகாரகர் பரிகாரம்:' : 'Amatyakaraka Remedy:'}</strong>{' '}
                  {isTa ? analysis.amkProfile.remedyTa : analysis.amkProfile.remedyEn}
                </div>
              )}
              <div className="grid grid-cols-3 gap-2 pt-1.5 border-t border-amber-100 dark:border-stone-800">
                <div className="p-2 rounded-lg bg-amber-50/70 dark:bg-stone-900">
                  <span className="text-[9.5px] uppercase font-bold text-slate-400 block">{isTa ? 'சிறந்த நாள்' : 'Lucky Day'}</span>
                  <span className="font-bold text-slate-900 dark:text-stone-100">{isTa ? analysis.primaryProfile.luckyDayTa : analysis.primaryProfile.luckyDayEn}</span>
                </div>
                <div className="p-2 rounded-lg bg-amber-50/70 dark:bg-stone-900">
                  <span className="text-[9.5px] uppercase font-bold text-slate-400 block">{isTa ? 'பணி திசை' : 'Desk Direction'}</span>
                  <span className="font-bold text-slate-900 dark:text-stone-100">{isTa ? analysis.primaryProfile.luckyDirTa : analysis.primaryProfile.luckyDirEn}</span>
                </div>
                <div className="p-2 rounded-lg bg-amber-50/70 dark:bg-stone-900">
                  <span className="text-[9.5px] uppercase font-bold text-slate-400 block">{isTa ? 'அதிர்ஷ்ட நிறம்' : 'Power Colors'}</span>
                  <span className="font-bold text-slate-900 dark:text-stone-100">{isTa ? analysis.primaryProfile.luckyColorTa : analysis.primaryProfile.luckyColorEn}</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Disclaimer */}
        <div className="p-3 rounded-xl bg-amber-50/70 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-800/50 text-[10.5px] text-amber-950 dark:text-amber-200 leading-relaxed">
          <strong>{isTa ? 'பொறுப்புத் துறப்பு:' : 'Disclaimer:'}</strong>{' '}
          {isTa
            ? 'வேத ஜோதிட தொழில் வழிகாட்டுதல் திருக்கணித (லஹிரி) கணிப்புகளின் அடிப்படையில் பாரம்பரிய வழிகாட்டுதலுக்காக மட்டுமே வழங்கப்படுகிறது. கல்வி மற்றும் தொழில் முடிவுகளுக்கு தனிப்பட்ட திறன் மற்றும் தொழில்முறை ஆலோசனையையும் இணைத்து முடிவெடுக்கவும்.'
            : 'Vedic Career Guidance is generated via Thirukanitha (Lahiri) Ephemeris for traditional astrological guidance. Combine these insights with your personal aptitude, education, and professional counselling.'}
        </div>
      </div>
    </div>
  );
}
