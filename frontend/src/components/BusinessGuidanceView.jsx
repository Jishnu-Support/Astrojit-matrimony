import React, { useMemo, useState, useEffect } from 'react';
import {
  Building2, Handshake, Users, Globe2, TrendingUp, Award, Compass,
  Clock, ShieldAlert, Sparkles, Printer, CheckCircle2, BarChart3,
  Target, Layers, Store, Wallet
} from 'lucide-react';
import { RASHIS } from '../utils/thirukanithaEngine';
import { printElementById } from '../utils/printHelper';
import { useAuth } from '../context/AuthContext';
import { getInitialLetterhead } from './LetterheadBrandingModal';
import { formatDobDDMMYYYY } from '../utils/dateUtils';
import NorthIndianChartGrid from './NorthIndianChartGrid';
import GuidanceExtrasPanel from './GuidanceExtrasPanel';

const SIGN_LORDS = [
  'mars', 'venus', 'mercury', 'moon', 'sun', 'mercury',
  'venus', 'mars', 'jupiter', 'saturn', 'saturn', 'jupiter'
];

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

const PLANET_BUSINESS_PROFILES = {
  sun: {
    en: 'Sun', ta: 'சூரியன்',
    sectorEn: 'Government Contracting, Gold/Bullion, Healthcare & Power/Solar',
    sectorTa: 'அரசு ஒப்பந்தம், தங்க நகை, மருத்துவமனை & சூரிய சக்தி / மின்சாரம்',
    venturesEn: ['Government Tenders & Infrastructure Contracting', 'Gold, Jewellery & Precious Metals Trading', 'Multi-Speciality Clinics, Hospitals & Pharma', 'Solar Energy, Power & Luxury Brand Agencies'],
    venturesTa: ['அரசு ஒப்பந்தம் & உள்கட்டமைப்பு பணிகள்', 'தங்கம், நகை & மதிப்புமிக்க உலோக வணிகம்', 'மருத்துவமனை, கிளினிக் & மருந்து வணிகம்', 'சூரிய சக்தி (Solar), மின்சாரம் & பிராண்ட் ஏஜென்சி'],
    capitalStyleEn: 'High-status, brand-led ventures with strong leadership control.',
    capitalStyleTa: 'உயர் மதிப்பு, வலுவான பிராண்ட் மற்றும் நேரடி நிர்வாகம் கொண்ட தொழில்.',
    remedyEn: 'Recite Aditya Hridayam on Sundays, keep office entrance brightly lit facing East.',
    remedyTa: 'ஞாயிற்றுக்கிழமை ஆதித்ய ஹ்ருதயம் பாராயணம் & கிழக்கு நோக்கிய பிரகாசமான அலுவலக அமைப்பு.',
    luckyDayEn: 'Sunday', luckyDayTa: 'ஞாயிறு',
    shopDirEn: 'East', shopDirTa: 'கிழக்கு',
    brandColorEn: 'Royal Gold, Deep Maroon, Saffron', brandColorTa: 'தங்க நிறம், மெரூன், காவி',
  },
  moon: {
    en: 'Moon', ta: 'சந்திரன்',
    sectorEn: 'Food & Restaurants, Dairy, Hospitality, Travel & FMCG Retail',
    sectorTa: 'உணவகம், பால் & பண்ணை, ஹோட்டல், சுற்றுலா & அன்றாட நுகர்வோர் வணிகம்',
    venturesEn: ['Restaurants, Cloud Kitchens, Catering & Sweet Marts', 'Dairy, Beverages, Packaged Water & Organics', 'Hotels, Resorts, Travel & Pilgrimage Agencies', 'Textiles, Pearls, Cosmetics & Home Essentials'],
    venturesTa: ['உணவகம், கேட்டரிங் & இனிப்பகம்', 'பால், குடிநீர் & இயற்கை உணவுப் பொருட்கள்', 'ஹோட்டல், ரிசார்ட் & சுற்றுலா ஏஜென்சி', 'ஜவுளி, அழகுசாதன & வீட்டு உபயோக வணிகம்'],
    capitalStyleEn: 'Fast-moving consumer cash-flow businesses driven by repeat customer loyalty.',
    capitalStyleTa: 'தினசரி பணப்புழக்கம் மற்றும் வாடிக்கையாளர் நம்பிக்கையால் வளரும் வணிகம்.',
    remedyEn: 'Offer milk/water prayers on Mondays and keep a clean water source in the North-East.',
    remedyTa: 'திங்கட்கிழமை சிவபெருமான் வழிபாடு & அலுவலக வடகிழக்கில் சுத்தமான நீர் அமைப்பு.',
    luckyDayEn: 'Monday', luckyDayTa: 'திங்கள்',
    shopDirEn: 'North-West', shopDirTa: 'வடமேற்கு',
    brandColorEn: 'Pearl White, Silver, Sky Blue', brandColorTa: 'வெள்ளை, வெள்ளி, வானநீலம்',
  },
  mars: {
    en: 'Mars', ta: 'செவ்வாய்',
    sectorEn: 'Real Estate, Construction, Hardware, Manufacturing & Fitness',
    sectorTa: 'ரியல் எஸ்டேட், கட்டுமானம், ஹார்டுவேர், தொழிற்சாலை & உடற்பயிற்சி மையம்',
    venturesEn: ['Real Estate Promotion, Land Plots & Construction', 'Hardware, Electricals, Steel & Machinery Trading', 'Industrial Manufacturing, Fabrication & Auto Workshops', 'Gyms, Sports Academies, Security & Fire-Safety Services'],
    venturesTa: ['ரியல் எஸ்டேட், மனை வணிகம் & கட்டுமானம்', 'ஹார்டுவேர், எலக்ட்ரிக்கல், இரும்பு & இயந்திர வணிகம்', 'தொழிற்சாலை உற்பத்தி & வாகன பணிமனை', 'உடற்பயிற்சி கூடம், பாதுகாப்பு & தீயணைப்பு சேவை'],
    capitalStyleEn: 'Asset-backed, high-margin ventures with bold execution and land/machinery equity.',
    capitalStyleTa: 'சொத்து & இயந்திர அடிப்படையிலான அதிக லாபம் தரும் துணிச்சலான தொழில்.',
    remedyEn: 'Worship Lord Murugan / Hanuman on Tuesdays and maintain calm financial discipline.',
    remedyTa: 'செவ்வாய்க்கிழமை முருகன் / அனுமன் வழிபாடு & அவசர முதலீடுகளைத் தவிர்த்தல்.',
    luckyDayEn: 'Tuesday', luckyDayTa: 'செவ்வாய்',
    shopDirEn: 'South / East', shopDirTa: 'தெற்கு / கிழக்கு',
    brandColorEn: 'Crimson Red, Terracotta, Warm Orange', brandColorTa: 'சிவப்பு, ஆரஞ்சு, செங்கல் நிறம்',
  },
  mercury: {
    en: 'Mercury', ta: 'புதன்',
    sectorEn: 'IT / SaaS, E-Commerce, Trading, Finance, Marketing & Agencies',
    sectorTa: 'ஐடி / மென்பொருள், இ-காமர்ஸ், வணிகம், நிதி, டிஜிட்டல் மார்க்கெட்டிங் & ஏஜென்சி',
    venturesEn: ['Software / SaaS Products, IT Consulting & App Studios', 'E-Commerce, Wholesale Distribution & Commission Trading', 'Digital Marketing, Branding, Printing & Media Agencies', 'Accounting, Tax Consulting, Stock Broking & EdTech'],
    venturesTa: ['மென்பொருள் / ஐடி நிறுவனம் & ஆப் உருவாக்கம்', 'இ-காமர்ஸ், மொத்த வணிகம் & கமிஷன் வியாபாரம்', 'டிஜிட்டல் மார்க்கெட்டிங், அச்சகம் & ஊடக ஏஜென்சி', 'கணக்கியல், வரி ஆலோசனை & கல்வித் தொழில்நுட்பம்'],
    capitalStyleEn: 'Scalable, asset-light, smart-margin commercial ventures with rapid turnover.',
    capitalStyleTa: 'குறைந்த முதலீட்டில் விரைவாக வளரும் அறிவுசார் மற்றும் வணிகத் தொழில்.',
    remedyEn: 'Recite Vishnu Sahasranamam on Wednesdays and keep accounts crystal-clear.',
    remedyTa: 'புதன்கிழமை விஷ்ணு சஹஸ்ரநாமம் பாராயணம் & துல்லியமான கணக்குப் பராமரிப்பு.',
    luckyDayEn: 'Wednesday', luckyDayTa: 'புதன்',
    shopDirEn: 'North', shopDirTa: 'வடக்கு',
    brandColorEn: 'Emerald Green, Teal, Crisp White', brandColorTa: 'மரகதப் பச்சை, டீல், வெள்ளை',
  },
  jupiter: {
    en: 'Jupiter', ta: 'குரு',
    sectorEn: 'Education Institutes, Finance/Gold, Advisory, Legal & Organic',
    sectorTa: 'கல்வி நிறுவனம், நிதி/தங்கம், ஆலோசனை, சட்டம் & பாரம்பரிய வணிகம்',
    venturesEn: ['Schools, Coaching Centres, Academies & Skill Institutes', 'Financial Advisory, Chit/NBFC Services & Gold Loans', 'Legal, Vastu, Astrology & Management Consultancy', 'Wholesale Grains, Ghee, Spices & Temple/Spiritual Goods'],
    venturesTa: ['பள்ளி, பயிற்சி மையம் & கல்வி நிறுவனம்', 'நிதி ஆலோசனை, தங்க வணிகம் & முதலீட்டு சேவை', 'சட்டம், வாஸ்து, ஜோதிடம் & மேலாண்மை ஆலோசனை', 'தானியம், நெய், மசாலா & ஆன்மீகப் பொருட்கள் வணிகம்'],
    capitalStyleEn: 'Trust-based, ethical, long-term compounding businesses with high goodwill.',
    capitalStyleTa: 'நம்பிக்கை, நேர்மை & நற்பெயரால் நீண்டகாலம் நிலைக்கும் வணிகம்.',
    remedyEn: 'Worship Lord Dakshinamurthy / Kubera on Thursdays and donate to educational causes.',
    remedyTa: 'வியாழக்கிழமை தட்சிணாமூர்த்தி / குபேர வழிபாடு & கல்வி தானம்.',
    luckyDayEn: 'Thursday', luckyDayTa: 'வியாழன்',
    shopDirEn: 'North-East', shopDirTa: 'வடகிழக்கு',
    brandColorEn: 'Golden Yellow, Royal Amber, Cream', brandColorTa: 'மஞ்சள், தங்க நிறம், கிரீம்',
  },
  venus: {
    en: 'Venus', ta: 'சுக்கிரன்',
    sectorEn: 'Fashion, Jewellery, Interiors, Events, Automobiles & Beauty',
    sectorTa: 'ஆடை & நகை, உள்துறை வடிவமைப்பு, திருமண நிகழ்வு, வாகனம் & அழகுக்கலை',
    venturesEn: ['Boutiques, Saree/Silk Showrooms & Designer Jewellery', 'Interior Design, Architecture & Luxury Furnishing', 'Wedding Planning, Event Management & Photography', 'Car Dealerships, Salons, Spas & Cosmetics Brands'],
    venturesTa: ['பட்டு / ஆடை ஷோரூம் & வடிவமைப்பு நகை வணிகம்', 'உள்துறை வடிவமைப்பு (Interiors) & கட்டிடக்கலை', 'திருமண நிகழ்வு மேலாண்மை & புகைப்பட ஸ்டுடியோ', 'வாகன வணிகம், அழகு நிலையம் & அழகுசாதன பிராண்ட்'],
    capitalStyleEn: 'High-margin aesthetic & lifestyle brands that thrive on presentation and luxury appeal.',
    capitalStyleTa: 'அழகியல், நவீன தோற்றம் & உயர் லாபம் தரும் வாழ்க்கைமுறை வணிகம்.',
    remedyEn: 'Worship Goddess Mahalakshmi on Fridays and keep the shop/office spotless and fragrant.',
    remedyTa: 'வெள்ளிக்கிழமை மகாலட்சுமி வழிபாடு & கடை/அலுவலகத்தை சுத்தமாகவும் நறுமணமாகவும் வைத்தல்.',
    luckyDayEn: 'Friday', luckyDayTa: 'வெள்ளி',
    shopDirEn: 'South-East / North', shopDirTa: 'தென்கிழக்கு / வடக்கு',
    brandColorEn: 'Ivory White, Rose Gold, Pastel Pink', brandColorTa: 'வெள்ளை, ரோஸ் கோல்டு, இளஞ்சிவப்பு',
  },
  saturn: {
    en: 'Saturn', ta: 'சனி',
    sectorEn: 'Manufacturing, Logistics, Steel/Cement, Agro & Service Contracts',
    sectorTa: 'உற்பத்தி தொழிற்சாலை, சரக்கு போக்குவரத்து, இரும்பு/சிமெண்ட், விவசாயம் & சேவை ஒப்பந்தம்',
    venturesEn: ['Industrial Manufacturing, Iron/Steel, Cement & Granite', 'Logistics, Fleet Transport, Warehousing & Cold Storage', 'Agriculture, Oil/Petroleum, Timber & Recycling', 'Facility Management, Staffing & Long-Term AMC Contracts'],
    venturesTa: ['தொழிற்சாலை உற்பத்தி, இரும்பு, சிமெண்ட் & கிரானைட்', 'சரக்கு போக்குவரத்து, கிடங்கு & குளிர்பதன சேமிப்பு', 'விவசாயம், எண்ணெய், மரம் & மறுசுழற்சி தொழில்', 'பணியாளர் சேவை & நீண்டகால பராமரிப்பு ஒப்பந்தம்'],
    capitalStyleEn: 'Steady, industrial, long-horizon enterprises that build massive generational wealth.',
    capitalStyleTa: 'பொறுமை & உழைப்பால் தலைமுறை தாண்டியும் நிலைக்கும் பெரிய தொழில்துறை.',
    remedyEn: 'Treat staff fairly, light sesame oil lamp on Saturdays, and recite Hanuman Chalisa.',
    remedyTa: 'பணியாளர்களை நியாயமாக நடத்துதல் & சனிக்கிழமை எள் தீபம் ஏற்றி ஆஞ்சநேயர் வழிபாடு.',
    luckyDayEn: 'Saturday', luckyDayTa: 'சனி',
    shopDirEn: 'West / North', shopDirTa: 'மேற்கு / வடக்கு',
    brandColorEn: 'Navy Blue, Charcoal, Slate Silver', brandColorTa: 'கருநீலம், சாம்பல், வெள்ளி',
  },
  rahu: {
    en: 'Rahu', ta: 'ராகு',
    sectorEn: 'Import–Export, AI/Tech Startups, Online Media & Global Trade',
    sectorTa: 'ஏற்றுமதி–இறக்குமதி, AI/டெக் ஸ்டார்ட்அப், ஆன்லைன் ஊடகம் & சர்வதேச வணிகம்',
    venturesEn: ['Import–Export & Cross-Border E-Commerce', 'AI, SaaS Startups, Crypto/FinTech & Automation', 'Digital Media Production, Influencing & Ad Networks', 'Chemicals, Pharma, Electronics & Aviation Services'],
    venturesTa: ['ஏற்றுமதி–இறக்குமதி & சர்வதேச இ-காமர்ஸ்', 'AI, டெக் ஸ்டார்ட்அப் & ஆட்டோமேஷன்', 'டிஜிட்டல் ஊடகம், விளம்பர நெட்வொர்க் & ஸ்டுடியோ', 'மருந்து, எலக்ட்ரானிக்ஸ் & நவீன தொழில்நுட்ப வணிகம்'],
    capitalStyleEn: 'Disruptive, high-growth modern ventures with rapid scaling potential.',
    capitalStyleTa: 'நவீன தொழில்நுட்பம் & சர்வதேச சந்தையில் வேகமாக விரிவடையும் தொழில்.',
    remedyEn: 'Worship Goddess Durga on Tuesdays/Fridays and ensure strict legal/tax compliance.',
    remedyTa: 'துர்க்கை அம்மன் வழிபாடு & முழுமையான சட்ட/வரி ஒழுங்கைக் கடைப்பிடித்தல்.',
    luckyDayEn: 'Wednesday / Saturday', luckyDayTa: 'புதன் / சனி',
    shopDirEn: 'South-West / North', shopDirTa: 'தென்மேற்கு / வடக்கு',
    brandColorEn: 'Electric Blue, Metallic Grey, Black', brandColorTa: 'நீலம், சாம்பல், கருப்பு',
  },
  ketu: {
    en: 'Ketu', ta: 'கேது',
    sectorEn: 'Niche Consulting, Software/Security, Ayurveda & Spiritual Brands',
    sectorTa: 'சிறப்பு ஆலோசனை, மென்பொருள்/பாதுகாப்பு, ஆயுர்வேதம் & ஆன்மீக பிராண்ட்',
    venturesEn: ['Specialized Technical / Cybersecurity / Audit Firms', 'Ayurveda, Siddha, Herbal Products & Wellness Centres', 'Astrology, Vastu, Publishing & Spiritual E-Commerce', 'Precision Electronics, Micro-Components & Research Labs'],
    venturesTa: ['சைபர் பாதுகாப்பு, தணிக்கை & நுண் தொழில்நுட்ப நிறுவனம்', 'ஆயுர்வேதம், சித்தா & மூலிகை பொருட்கள் வணிகம்', 'ஜோதிடம், வாஸ்து, பதிப்பகம் & ஆன்மீக இ-காமர்ஸ்', 'நுண் மின்னணு உபகரணங்கள் & ஆராய்ச்சி மையம்'],
    capitalStyleEn: 'High-expertise boutique businesses with low overhead and deep specialization.',
    capitalStyleTa: 'ஆழ்ந்த நிபுணத்துவம் மற்றும் குறைந்த செலவில் அதிக மதிப்பு தரும் சிறப்பு வணிகம்.',
    remedyEn: 'Worship Lord Ganesha before launching any venture or signing agreements.',
    remedyTa: 'எந்தவொரு புதிய வணிகம் அல்லது ஒப்பந்தத்திற்கு முன்பும் விநாயகர் வழிபாடு.',
    luckyDayEn: 'Tuesday / Thursday', luckyDayTa: 'செவ்வாய் / வியாழன்',
    shopDirEn: 'North-East', shopDirTa: 'வடகிழக்கு',
    brandColorEn: 'Saffron, Ochre Gold, Earthy Brown', brandColorTa: 'காவி, பொன் மஞ்சள், பழுப்பு',
  },
};

function BusinessSouthIndianChart({ title, subtitle, chartBoxes, lagnaRasi, house7Rasi, house11Rasi, isTa }) {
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
                    <div className="mt-1.5 flex flex-wrap justify-center gap-1 text-[8.5px] font-bold">
                      <span className="px-1.5 py-0.5 rounded-full bg-indigo-100 dark:bg-indigo-950/60 text-indigo-800 dark:text-indigo-300">
                        {isTa ? '7H வியாபாரம்' : '7H Business'}
                      </span>
                      <span className="px-1.5 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300">
                        {isTa ? '11H லாபம்' : '11H Profit'}
                      </span>
                    </div>
                  </div>
                );
              }
              return null;
            }
            const cell = SOUTH_CELLS.find((x) => x.row === r && x.col === c);
            if (!cell) return null;
            const occ = byRasi[cell.rasi] || [];
            const isAsc = cell.rasi === lagnaRasi;
            const is7 = cell.rasi === house7Rasi;
            const is11 = cell.rasi === house11Rasi;
            return (
              <div
                key={`${r}-${c}`}
                className={`border border-amber-900/20 dark:border-amber-700/30 p-1 flex flex-col justify-between overflow-hidden ${
                  is11
                    ? 'bg-emerald-50/80 dark:bg-emerald-950/30'
                    : is7
                    ? 'bg-indigo-50/80 dark:bg-indigo-950/30'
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
                  <span>{is11 ? '11H' : is7 ? '7H' : isAsc ? '1H' : ''}</span>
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

export default function BusinessGuidanceView({ horoscope, birthData, lang = 'en' }) {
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
    const houseRasi = (h) => (lagnaRasi + h - 1) % 12;
    const houseLord = (h) => SIGN_LORDS[houseRasi(h)];
    const houseOfRasi = (r) => ((r - lagnaRasi + 12) % 12) + 1;

    const savArray = horoscope.ashtakavarga?.sav || horoscope.ashtakavarga?.sarvashtakavarga || [];
    const getSavBindus = (rasiIdx) => {
      const val = savArray[rasiIdx];
      return typeof val === 'number' ? val : 28;
    };

    const dignityScore = (p) => {
      if (!p) return 55;
      const k = String(p.dignityKey || '').toLowerCase();
      if (k === 'utcha' || k === 'exalted') return 95;
      if (k === 'moolatrikona' || k === 'aatchi' || k === 'own') return 86;
      if (k === 'natpu' || k === 'friend') return 74;
      if (k === 'samam' || k === 'neutral') return 58;
      if (k === 'pagai' || k === 'enemy') return 42;
      if (k === 'neecham' || k === 'debilitated') return 28;
      return 60;
    };

    // 7 Key Business & Wealth Houses (7, 11, 2, 10, 3, 4, 12)
    const bizHouseDefs = [
      { h: 7, roleEn: 'Vyapara Bhava — Business, Clients & Partnerships', roleTa: 'வியாபார ஸ்தானம் — தொழில், வாடிக்கையாளர் & கூட்டாண்மை' },
      { h: 11, roleEn: 'Labha Bhava — Net Profit, Scaling & Revenue', roleTa: 'லாப ஸ்தானம் — நிகர லாபம், வருமானம் & விரிவாக்கம்' },
      { h: 2, roleEn: 'Dhana Bhava — Seed Capital, Cash Reserves & Family Wealth', roleTa: 'தன ஸ்தானம் — மூலதனம், கையிருப்பு & குடும்பச் செல்வம்' },
      { h: 10, roleEn: 'Karma Bhava — Market Reputation, Brand & Operations', roleTa: 'கர்ம ஸ்தானம் — சந்தை நற்பெயர், பிராண்ட் & நிர்வாகம்' },
      { h: 3, roleEn: 'Parakrama Bhava — Initiative, Sales, Marketing & Risk Appetite', roleTa: 'தைரிய ஸ்தானம் — விற்பனை, விளம்பரம் & துணிச்சல்' },
      { h: 4, roleEn: 'Sukha Bhava — Office, Shop Premises, Vehicles & Fixed Assets', roleTa: 'சுக ஸ்தானம் — கடை/அலுவலகம், வாகனம் & நிலையான சொத்து' },
      { h: 12, roleEn: 'Vyaya / Videsha — Investments, CapEx & Export–Import', roleTa: 'முதலீட்டு ஸ்தானம் — மூலதன செலவு & ஏற்றுமதி–இறக்குமதி' },
    ];

    const houseAnalysis = bizHouseDefs.map((def) => {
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
        lordEn: PLANET_BUSINESS_PROFILES[lordId]?.en || lordId,
        lordTa: PLANET_BUSINESS_PROFILES[lordId]?.ta || lordId,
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

    const h7 = houseAnalysis.find((x) => x.h === 7);
    const h11 = houseAnalysis.find((x) => x.h === 11);
    const h2 = houseAnalysis.find((x) => x.h === 2);
    const h10 = houseAnalysis.find((x) => x.h === 10);
    const h3 = houseAnalysis.find((x) => x.h === 3);
    const h4 = houseAnalysis.find((x) => x.h === 4);
    const h12 = houseAnalysis.find((x) => x.h === 12);

    const mercScore = dignityScore(byId.mercury);
    const jupScore = dignityScore(byId.jupiter);
    const rahuHouse = byId.rahu ? houseOfRasi(byId.rahu.rasi) : 0;

    // Overall Business Readiness Index
    const overallScore = Math.min(98, Math.max(38, Math.round(
      h7.strength * 0.25 + h11.strength * 0.25 + h2.strength * 0.15 + h10.strength * 0.15 + mercScore * 0.2
    )));

    // 4 Business Mode Suitability Cards (Solo vs Partnership vs Family Business vs Franchise/Export)
    const maleficsIn7 = h7.occupants.filter((p) => ['saturn', 'mars', 'rahu', 'ketu', 'sun'].includes(p.id));
    const soloScore = Math.min(98, Math.max(45, Math.round(
      h10.strength * 0.35 + h3.strength * 0.3 + h11.strength * 0.2 + mercScore * 0.15 + (maleficsIn7.length > 0 ? 10 : 0)
    )));
    const partnerScore = Math.min(96, Math.max(28, Math.round(
      h7.strength * 0.55 + jupScore * 0.25 + h11.strength * 0.2 - (maleficsIn7.length * 12) - ([6, 8, 12].includes(h7.lordHouse) ? 12 : 0)
    )));
    const familyBizScore = Math.min(96, Math.max(35, Math.round(
      h2.strength * 0.45 + h4.strength * 0.35 + jupScore * 0.2
    )));
    const exportFranchiseScore = Math.min(97, Math.max(35, Math.round(
      h12.strength * 0.32 + h3.strength * 0.25 + h11.strength * 0.23 + ([3, 7, 10, 11, 12].includes(rahuHouse) ? 18 : 8)
    )));

    const modeCards = [
      {
        id: 'solo',
        score: soloScore,
        titleEn: 'Solo Proprietorship / Founder-Led',
        titleTa: 'தனி உரிமையாளர் / சுயதொழில்',
        icon: Store,
        reasonEn: `3rd Initiative (${h3.strength}%) + 10th Brand (${h10.strength}%) & Mercury (${byId.mercury?.dignityEn || 'Neutral'}) favor full independent control.`,
        reasonTa: `3-ம் தைரிய வீடு (${h3.strength}%), 10-ம் வீடு (${h10.strength}%) & புதன் பலம் தனித்து முடிவெடுக்கும் சுயதொழிலுக்குச் சாதகம்.`,
      },
      {
        id: 'partnership',
        score: partnerScore,
        titleEn: 'Business Partnership / Co-Founders',
        titleTa: 'கூட்டாண்மைத் தொழில் (Partnership)',
        icon: Handshake,
        reasonEn: maleficsIn7.length > 0 || [6, 8, 12].includes(h7.lordHouse)
          ? `7th House carries ${maleficsIn7.length > 0 ? 'strong malefic intensity' : 'Dusthana lord placement'} — use written legal MoUs & clear equity splits if partnering.`
          : `Clean 7th House (${h7.rasiEn}, ${h7.bindus} Bindus) supports harmonious, profitable business partnerships.`,
        reasonTa: maleficsIn7.length > 0 || [6, 8, 12].includes(h7.lordHouse)
          ? `7-ம் வீட்டில் கவனம் தேவை — கூட்டாண்மை இருந்தால் தெளிவான எழுத்துப்பூர்வ ஒப்பந்தம் (MoU) அவசியம்.`
          : `வலுவான 7-ம் வீடு (${h7.rasiTa}, ${h7.bindus} பரல்கள்) நல்ல கூட்டாண்மை மற்றும் லாபகரமான ஒப்பந்தங்களுக்கு உகந்தது.`,
      },
      {
        id: 'family',
        score: familyBizScore,
        titleEn: 'Family Business / Legacy Enterprise',
        titleTa: 'குடும்பத் தொழில் & பாரம்பரிய வணிகம்',
        icon: Users,
        reasonEn: `2nd Family Wealth (${h2.bindus} Bindus) & 4th Assets (${h4.bindus} Bindus) indicate strength in expanding established family trades.`,
        reasonTa: `2-ம் குடும்பச் செல்வ வீடு (${h2.bindus} பரல்கள்) & 4-ம் சொத்து வீடு (${h4.bindus} பரல்கள்) குடும்பத் தொழிலை விரிவாக்க உதவும்.`,
      },
      {
        id: 'export',
        score: exportFranchiseScore,
        titleEn: 'Franchise, Distribution & Export–Import',
        titleTa: 'பிரான்சைஸ், விநியோகம் & ஏற்றுமதி–இறக்குமதி',
        icon: Globe2,
        reasonEn: `12th Foreign/Investment (${h12.bindus} Bindus), 3rd Trade & Rahu (${rahuHouse}H) boost multi-city distribution & global commerce.`,
        reasonTa: `12-ம் வெளிநாட்டு/முதலீட்டு வீடு (${h12.bindus} பரல்கள்), 3-ம் வணிக வீடு & ராகு (${rahuHouse}H) பல நகர & சர்வதேச வணிகத்திற்குச் சாதகம்.`,
      },
    ].sort((a, b) => b.score - a.score);

    // D10 Dasamsa Business Context
    const d10Boxes = horoscope.charts?.D10 || [];
    let d10LagnaRasi = lagnaRasi;
    d10Boxes.forEach((box) => {
      (box.occupants || []).forEach((occ) => {
        const pid = typeof occ === 'string' ? occ : occ.id;
        if (pid === 'lagna') d10LagnaRasi = box.rasi;
      });
    });
    const d10House7Rasi = (d10LagnaRasi + 6) % 12;
    const d10House11Rasi = (d10LagnaRasi + 10) % 12;
    const d10SeventhLord = SIGN_LORDS[d10House7Rasi];

    // Primary Business-Driving Planets (7th Lord, 11th Lord, Mercury, 10th Lord, 7th occupants)
    const businessDrivers = Array.from(
      new Set([
        h7.lordId,
        h11.lordId,
        'mercury',
        ...h7.occupants.map((p) => p.id),
        h10.lordId,
        d10SeventhLord,
      ].filter((id) => PLANET_BUSINESS_PROFILES[id]))
    ).slice(0, 4);

    // Business & Wealth Yogas
    const bizYogas = [];
    const l2 = houseLord(2);
    const l11 = houseLord(11);
    const l7 = houseLord(7);
    const l9 = houseLord(9);
    if (byId[l2] && byId[l11] && (byId[l2].rasi === byId[l11].rasi || houseOfRasi(byId[l2].rasi) === 11 || houseOfRasi(byId[l11].rasi) === 2)) {
      bizYogas.push({
        nameEn: 'Maha Dhana Yoga (Wealth Accumulation)',
        nameTa: 'மகா தன யோகம் (செல்வ சேர்க்கை)',
        descEn: `2nd Lord (${PLANET_BUSINESS_PROFILES[l2]?.en}) and 11th Lord (${PLANET_BUSINESS_PROFILES[l11]?.en}) connect to generate strong business cash-flow and lasting reserves.`,
        descTa: `2-ம் அதிபதி (${PLANET_BUSINESS_PROFILES[l2]?.ta}) & 11-ம் அதிபதி (${PLANET_BUSINESS_PROFILES[l11]?.ta}) தொடர்பு சிறந்த வியாபார லாபத்தையும் செல்வ சேமிப்பையும் தரும்.`,
      });
    }
    if (byId.moon && byId.mars && byId.moon.rasi === byId.mars.rasi) {
      bizYogas.push({
        nameEn: 'Chandra–Mangala Financial Yoga',
        nameTa: 'சந்திர–மங்கள தன யோகம்',
        descEn: 'Moon–Mars conjunction grants sharp commercial instincts, bold pricing power, and lucrative business returns.',
        descTa: 'சந்திரன்–செவ்வாய் சேர்க்கை கூர்மையான வியாபார அறிவு & அதிக லாப ஈட்டும் திறனை வழங்கும்.',
      });
    }
    if (byId.sun && byId.mercury && byId.sun.rasi === byId.mercury.rasi) {
      bizYogas.push({
        nameEn: 'Budhaditya Commercial Intelligence Yoga',
        nameTa: 'புதாதித்ய வணிக அறிவாற்றல் யோகம்',
        descEn: 'Sun–Mercury conjunction creates strong negotiation skill, brand authority, and smart financial decisions.',
        descTa: 'சூரியன்–புதன் சேர்க்கை சிறந்த பேச்சுவார்த்தை, பிராண்ட் மதிப்பு & புத்திசாலித்தனமான வணிக முடிவுகளைத் தரும்.',
      });
    }
    if (h11.bindus >= 30) {
      bizYogas.push({
        nameEn: `High Profit Ashtakavarga (11H: ${h11.bindus} Bindus)`,
        nameTa: `அதிக லாப அஷ்டகவர்க்கம் (11-ம் வீடு: ${h11.bindus} பரல்கள்)`,
        descEn: '30+ Bindus in the 11th House of Gains indicate high revenue scaling potential and reliable profit margins.',
        descTa: '11-ம் லாப வீட்டில் 30+ பரல்கள் இருப்பதால் தொடர்ச்சியான லாபமும் வணிக விரிவாக்கமும் கிட்டும்.',
      });
    }
    if (h11.bindus > h12.bindus) {
      bizYogas.push({
        nameEn: `Positive Net Cash-Flow Ratio (11H ${h11.bindus} > 12H ${h12.bindus})`,
        nameTa: `நேர்மறை லாப விகிதம் (11H ${h11.bindus} > 12H ${h12.bindus})`,
        descEn: '11th House (Income) outscores 12th House (Expenses), signaling natural profitability and healthy capital retention.',
        descTa: '12-ம் செலவு வீட்டை விட 11-ம் லாப வீடு வலுவாக உள்ளதால் வியாபாரத்தில் நிலையான நிகர லாபம் தங்கும்.',
      });
    }
    if (byId[l9] && byId[l7] && (byId[l9].rasi === byId[l7].rasi || [1, 4, 7, 10].includes(houseOfRasi(byId[l9].rasi)))) {
      bizYogas.push({
        nameEn: 'Lakshmi / Bhagya Vyapara Support',
        nameTa: 'லட்சுமி / பாக்கிய வியாபார யோகம்',
        descEn: '9th Lord of Fortune supports your business ventures with timely opportunities, loyal clients, and goodwill.',
        descTa: '9-ம் பாக்கிய அதிபதி பலத்தால் வியாபாரத்தில் சரியான நேரத்தில் நல்ல வாய்ப்புகளும் வாடிக்கையாளர் ஆதரவும் கிட்டும்.',
      });
    }

    // Business Launch & Scaling Timing (Upcoming Bhuktis + Mahadashas)
    const bizFavorableLords = new Set([h7.lordId, h11.lordId, h2.lordId, h10.lordId, 'mercury', 'jupiter', 'venus']);
    const dashaTable = Array.isArray(horoscope.dashaTable) ? horoscope.dashaTable : [];
    const currentIdx = Math.max(0, dashaTable.findIndex((d) => d.isOngoingToday));
    const activeMdRow = dashaTable[currentIdx] || null;
    const rawBhuktis = Array.isArray(activeMdRow?.bhuktis) ? activeMdRow.bhuktis : [];
    const curBhIdx = Math.max(0, rawBhuktis.findIndex((b) => b.isOngoingToday || !b.isPastToday));
    const upcomingBhuktis = rawBhuktis.slice(curBhIdx, curBhIdx + 6).map((b) => {
      const bObj = b.bhuktiLord && typeof b.bhuktiLord === 'object' ? b.bhuktiLord : null;
      const bKey = String(bObj?.id || '').toLowerCase();
      const isLaunchWindow = bizFavorableLords.has(bKey);
      return {
        bKey,
        nameEn: bObj?.nameEn || PLANET_BUSINESS_PROFILES[bKey]?.en || '---',
        nameTa: bObj?.nameTa || PLANET_BUSINESS_PROFILES[bKey]?.ta || '---',
        startDate: b.startDate || '',
        endDate: b.endDate || '',
        isOngoingToday: Boolean(b.isOngoingToday),
        isLaunchWindow,
        noteEn: isLaunchWindow
          ? 'Favorable for business launch, new branch/product rollout, or scaling revenue.'
          : 'Focus on cost control, operational efficiency, and avoiding heavy unsecured debt.',
        noteTa: isLaunchWindow
          ? 'புதிய தொழில் தொடக்கம், கிளை விரிவாக்கம் அல்லது புதிய தயாரிப்பு அறிமுகத்திற்கு ஏற்ற காலம்.'
          : 'செலவுக் கட்டுப்பாடு, செயல்பாட்டுத் திறன் மேம்பாடு & அதிக கடன் தவிர்ப்பதில் கவனம் செலுத்தவும்.',
      };
    });

    // Business Risks & Financial Cautions
    const risks = [];
    if (h12.bindus >= h11.bindus) {
      risks.push({
        en: `12th House Expenses (${h12.bindus} Bindus) match or exceed 11th House Gains (${h11.bindus}) — maintain strict working-capital controls and avoid impulse CapEx.`,
        ta: `12-ம் செலவு வீடு (${h12.bindus} பரல்கள்) 11-ம் லாப வீட்டை (${h11.bindus}) விட அதிகம்/சமம் — பணப்புழக்கக் கட்டுப்பாடும் செலவு மேலாண்மையும் மிக அவசியம்.`,
      });
    }
    if (maleficsIn7.length > 0 || [6, 8, 12].includes(h7.lordHouse)) {
      risks.push({
        en: 'Partnership Sensitivity Alert: Avoid informal verbal partnerships; keep ownership solo or backed by clear legal agreements & audited accounts.',
        ta: 'கூட்டாண்மை எச்சரிக்கை: வாய்மொழி கூட்டாண்மையைத் தவிர்க்கவும்; தனி உரிமையாளர் அல்லது தெளிவான சட்ட ஒப்பந்தத்துடன் செயல்படவும்.',
      });
    }
    if (horoscope.gocharam?.sadeSati?.isActive) {
      risks.push({
        en: `Active Saturn Transit (${horoscope.gocharam.sadeSati.titleEn || 'Sade Sati'}) — expand organically from profits rather than heavy leveraged loans.`,
        ta: `தற்போதைய சனி பெயர்ச்சி (${horoscope.gocharam.sadeSati.titleTa || 'ஏழரைச் சனி'}) — அதிக கடன் வாங்காமல் லாபத்திலிருந்து படிப்படியாக விரிவாக்கம் செய்யவும்.`,
      });
    }
    if (risks.length === 0) {
      risks.push({
        en: 'Balanced business chart with healthy profit-to-expense ratio. Scale steadily during your Launch/Expansion Bhukti windows.',
        ta: 'சீரான வியாபார அமைப்பு & நல்ல லாப விகிதம் உள்ளது. சாதகமான புக்தி காலங்களில் திட்டமிட்டு விரிவாக்கம் செய்யலாம்.',
      });
    }

    // Lucky Business Numbers from DOB
    const dobDigits = String(birthData?.dob || '').replace(/\D/g, '');
    const dayNum = dobDigits.length >= 8 ? parseInt(dobDigits.slice(-2), 10) : 1;
    const reduce9 = (n) => ((n - 1) % 9) + 1;
    const birthRoot = reduce9(isNaN(dayNum) || dayNum <= 0 ? 1 : dayNum);
    const luckyBizNumbers = Array.from(new Set([birthRoot, reduce9(birthRoot + 2), 5, 6])).join(', ');

    const primaryBizProfile = PLANET_BUSINESS_PROFILES[h7.lordId] || PLANET_BUSINESS_PROFILES.mercury;
    const profitProfile = PLANET_BUSINESS_PROFILES[h11.lordId] || PLANET_BUSINESS_PROFILES.jupiter;

    // 6th House (Rina / Debt / Staff / Credit Recovery) Check
    const h6Rasi = houseRasi(6);
    const h6Lord = SIGN_LORDS[h6Rasi];
    const h6Bindus = getSavBindus(h6Rasi);
    const h6Occupants = planets.filter((p) => p.id !== 'lagna' && p.id !== 'mandi' && p.rasi === h6Rasi);
    const highCreditRisk = h6Bindus >= h11.bindus || h6Occupants.some((p) => ['rahu', 'ketu', 'saturn'].includes(p.id));
    const creditStaffCheck = {
      h6RasiEn: RASHIS[h6Rasi]?.en || '---',
      h6RasiTa: RASHIS[h6Rasi]?.ta || '---',
      h6LordEn: PLANET_BUSINESS_PROFILES[h6Lord]?.en || h6Lord,
      h6LordTa: PLANET_BUSINESS_PROFILES[h6Lord]?.ta || h6Lord,
      h6Bindus,
      creditPolicyEn: highCreditRisk
        ? 'Strict Advance / Cash-and-Carry Policy — Avoid long unsecured customer credit to prevent stuck receivables.'
        : 'Controlled Credit Terms (15–30 Days) — Good recovery strength, keep invoices documented.',
      creditPolicyTa: highCreditRisk
        ? 'கண்டிப்பான ரொக்கம் / முன்பணம் முறை — நீண்டகால கடன் விற்பனையைத் தவிர்த்தால் பணம் சிக்காமல் இருக்கும்.'
        : 'கட்டுப்படுத்தப்பட்ட கடன் முறை (15–30 நாட்கள்) — வசூல் பலம் நன்றாக உள்ளது; ரசீது/ஒப்பந்தம் அவசியம்.',
      staffAdviceEn: dignityScore(byId[h6Lord]) >= 65
        ? 'Strong 6th House supports loyal staff & smooth team delegation; reward performers fairly.'
        : 'Closely supervise operations, inventory, and cash counters; use clear SOPs and audits.',
      staffAdviceTa: dignityScore(byId[h6Lord]) >= 65
        ? 'வலுவான 6-ம் வீடு நம்பகமான பணியாளர்களைத் தரும்; திறமையானவர்களுக்கு உரிய ஊக்கம் அளிக்கவும்.'
        : 'கடை/அலுவலக பணப்புழக்கம், இருப்பு & பணியாளர்களை நேரடியாகக் கண்காணிப்பது அவசியம்.',
      debtAdviceEn: h11.bindus > h6Bindus
        ? 'Manageable working-capital loans are sustainable if EMI stays under 25% of monthly profit.'
        : 'Prefer self-funded / bootstrap growth; avoid heavy high-interest business loans.',
      debtAdviceTa: h11.bindus > h6Bindus
        ? 'மாத லாபத்தில் 25%-க்குள் EMI இருந்தால் தொழில் கடனைச் சீராகக் கையாள முடியும்.'
        : 'அதிக வட்டி தொழில் கடனைத் தவிர்த்து, சுய முதலீடு மற்றும் லாபத்திலிருந்து வளரவும்.',
    };

    return {
      lagnaRasi,
      overallScore,
      houseAnalysis,
      h7,
      h11,
      h2,
      h10,
      d10Boxes,
      d10LagnaRasi,
      d10House7Rasi,
      d10House11Rasi,
      modeCards,
      businessDrivers,
      bizYogas,
      upcomingBhuktis,
      risks,
      creditStaffCheck,
      luckyBizNumbers,
      primaryBizProfile,
      profitProfile,
      currentDasha: summary.currentDashaToday || {},
    };
  }, [horoscope, birthData?.dob]);

  if (!horoscope || !analysis) {
    return (
      <div className="bg-white dark:bg-[#1E1815] border border-amber-200 dark:border-stone-700 rounded-2xl p-8 text-center space-y-2">
        <Building2 className="w-10 h-10 text-amber-600 mx-auto" />
        <h3 className="text-sm font-black text-slate-900 dark:text-stone-100">
          {isTa ? 'வியாபார & சுயதொழில் வழிகாட்டுதல் (Business Guidance)' : 'Vedic Business & Entrepreneurship Guidance Dossier'}
        </h3>
        <p className="text-xs text-slate-500 dark:text-stone-400">
          {isTa
            ? 'மேலே உள்ள படிவத்தில் பிறந்த விவரங்களை உள்ளிட்டு "ஜாதகம் கணிக்க & பார்க்க" என்பதைக் கிளிக் செய்யவும்.'
            : 'Enter birth details above and click "Calculate & View Horoscope" to generate the complete Business & Entrepreneurship analysis.'}
        </p>
      </div>
    );
  }

  const nativeName = birthData?.name || horoscope?.summary?.name || 'Native';
  const handlePrint = () => {
    const safeName = String(nativeName).replace(/\s+/g, '_');
    printElementById('printable-business-guidance', `${safeName}_Business_Guidance_A4`, {
      pageSize: 'A4 portrait',
      pageMargin: '6mm',
      printType: 'business',
    });
  };

  const topMode = analysis.modeCards[0];

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <div className="bg-white dark:bg-[#1E1815] border border-amber-200/80 dark:border-amber-800/40 rounded-2xl p-3.5 shadow-xs flex flex-wrap items-center justify-between gap-2 no-print">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-amber-600 to-[#7A1A22] text-amber-50 flex items-center justify-center shadow-xs">
            <Building2 className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-xs sm:text-sm font-black text-slate-900 dark:text-stone-100">
              {isTa ? 'வேத ஜோதிட வியாபார & சுயதொழில் வழிகாட்டுதல்' : 'Vedic Business & Entrepreneurship Guidance Dossier'}
            </h3>
            <p className="text-[11px] text-slate-500 dark:text-stone-400">
              {nativeName} • {isTa ? '7-ம் வியாபார வீடு, 11-ம் லாப வீடு & D10 முழு ஆய்வு' : '7th Business, 11th Profit, Partnership, Cash-Flow & Launch Timing'}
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
            <span>{isTa ? 'A4 வியாபார அறிக்கை அச்சு / PDF' : 'Print / Save Business A4 PDF'}</span>
          </button>
        </div>
      </div>

      {/* Printable Business Guidance Dossier */}
      <div id="printable-business-guidance" className="space-y-4 text-xs">
        {/* Print-only Studio Letterhead */}
        <div className="hidden print:block border-b-2 border-[#7A1A22] pb-2 mb-2 text-center">
          <div className="text-[10px] font-bold tracking-widest uppercase text-amber-800">
            {letterhead?.invocation || (isTa ? '|| ஓம் ஸ்ரீ கணேசாய நமஹ ||' : '|| OM SRI GANESHAYAH NAMAHA ||')}
          </div>
          <div className="text-base font-black text-black mt-0.5">
            {letterhead?.line1 || user?.name || 'ASTROJIT VEDIC ASTROLOGY CENTRE'}
          </div>
          {letterhead?.line2 && <div className="text-[11px] font-semibold text-stone-700">{letterhead.line2}</div>}
          <div className="text-[10px] text-stone-600 mt-0.5">
            {isTa ? 'முழு வியாபார & சுயதொழில் வழிகாட்டுதல் அறிக்கை' : 'COMPLETE VEDIC BUSINESS & ENTREPRENEURSHIP REPORT'} • {nativeName} ({birthData?.dob ? formatDobDDMMYYYY(birthData.dob) : ''})
          </div>
        </div>

        {/* EXECUTIVE BUSINESS HERO BANNER */}
        <div className="bg-gradient-to-br from-[#4A1C0A] via-[#7A1A22] to-[#8C3B0C] text-white rounded-2xl p-5 shadow-md space-y-4 break-inside-avoid">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-400/20 border border-amber-300/40 text-amber-200 text-[10px] font-black uppercase tracking-wider">
                <Target className="w-3 h-3" /> {isTa ? 'சிறந்த வியாபார அமைப்பு' : 'Recommended Business Structure'}
              </span>
              <h2 className="text-lg sm:text-xl font-black text-amber-100 mt-1">
                {isTa ? topMode.titleTa : topMode.titleEn} ({topMode.score}%)
              </h2>
              <p className="text-xs text-amber-100/85 mt-0.5 max-w-2xl">
                {isTa ? analysis.primaryBizProfile.sectorTa : analysis.primaryBizProfile.sectorEn}
              </p>
            </div>
            <div className="bg-black/25 border border-amber-300/30 rounded-xl px-4 py-2.5 text-center shrink-0">
              <div className="text-[10px] uppercase tracking-wider text-amber-200/80 font-bold">
                {isTa ? 'வியாபார தயார்நிலை' : 'Business Readiness'}
              </div>
              <div className="text-2xl font-black text-amber-300">{analysis.overallScore}%</div>
              <div className="text-[10px] text-amber-100/80">11H: {analysis.h11.bindus} {isTa ? 'பரல்கள்' : 'SAV Bindus'}</div>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-[11px]">
            <div className="bg-white/10 rounded-xl p-2.5 border border-white/15">
              <div className="text-amber-200/80 text-[10px] font-bold uppercase">{isTa ? '7-ம் வியாபார அதிபதி' : '7th Business Lord'}</div>
              <div className="font-black text-white mt-0.5">{isTa ? analysis.h7.lordTa : analysis.h7.lordEn}</div>
              <div className="text-amber-100/80 text-[10px]">{analysis.h7.lordHouse}H • {isTa ? analysis.h7.dignityTa : analysis.h7.dignityEn}</div>
            </div>
            <div className="bg-white/10 rounded-xl p-2.5 border border-white/15">
              <div className="text-amber-200/80 text-[10px] font-bold uppercase">{isTa ? '11-ம் லாப அதிபதி' : '11th Profit Lord'}</div>
              <div className="font-black text-white mt-0.5">{isTa ? analysis.h11.lordTa : analysis.h11.lordEn}</div>
              <div className="text-amber-100/80 text-[10px]">{analysis.h11.lordHouse}H • {analysis.h11.bindus} {isTa ? 'பரல்கள்' : 'SAV'}</div>
            </div>
            <div className="bg-white/10 rounded-xl p-2.5 border border-white/15">
              <div className="text-amber-200/80 text-[10px] font-bold uppercase">{isTa ? '2-ம் மூலதன அதிபதி' : '2nd Capital Lord'}</div>
              <div className="font-black text-white mt-0.5">{isTa ? analysis.h2.lordTa : analysis.h2.lordEn}</div>
              <div className="text-amber-100/80 text-[10px]">{analysis.h2.lordHouse}H • {analysis.h2.bindus} {isTa ? 'பரல்கள்' : 'SAV'}</div>
            </div>
            <div className="bg-white/10 rounded-xl p-2.5 border border-white/15">
              <div className="text-amber-200/80 text-[10px] font-bold uppercase">{isTa ? 'நடப்பு தசை–புக்தி' : 'Active Dasha–Bhukti'}</div>
              <div className="font-black text-white mt-0.5 truncate">
                {isTa
                  ? `${analysis.currentDasha.mahadasha?.nameTa || '---'} / ${analysis.currentDasha.bhukti?.nameTa || '---'}`
                  : `${analysis.currentDasha.mahadasha?.nameEn || '---'} / ${analysis.currentDasha.bhukti?.nameEn || '---'}`}
              </div>
              <div className="text-amber-100/80 text-[10px]">{analysis.currentDasha.endDate ? `Till ${analysis.currentDasha.endDate}` : 'Active'}</div>
            </div>
          </div>
        </div>

        {/* SECTION 1: SOLO vs PARTNERSHIP vs FAMILY vs FRANCHISE/EXPORT */}
        <div className="bg-white dark:bg-[#1E1815] border border-slate-200 dark:border-stone-700 rounded-2xl p-4 sm:p-5 shadow-xs space-y-3 break-inside-avoid">
          <h4 className="font-black text-sm text-slate-900 dark:text-stone-100 flex items-center gap-2 border-b border-slate-100 dark:border-stone-800 pb-2">
            <BarChart3 className="w-4 h-4 text-amber-600" />
            <span>{isTa ? '1. தனி உரிமை vs கூட்டாண்மை vs குடும்பத் தொழில் vs ஏற்றுமதி பொருத்தம்' : '1. Business Structure — Solo vs. Partnership vs. Family Business vs. Franchise/Export'}</span>
          </h4>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {analysis.modeCards.map((card, idx) => {
              const IconComp = card.icon;
              const barColor =
                card.score >= 75 ? 'bg-emerald-600' : card.score >= 58 ? 'bg-amber-500' : 'bg-rose-500';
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

        {/* SECTION 2: SQUARE D1 & D10 BUSINESS CHARTS */}
        <div className="bg-white dark:bg-[#1E1815] border border-slate-200 dark:border-stone-700 rounded-2xl p-4 sm:p-5 shadow-xs space-y-3 break-inside-avoid">
          <h4 className="font-black text-sm text-slate-900 dark:text-stone-100 flex items-center gap-2 border-b border-slate-100 dark:border-stone-800 pb-2">
            <Layers className="w-4 h-4 text-amber-600" />
            <span>{isTa ? '2. வியாபார கட்டங்கள் — ராசி (D1) & தசாம்சம் (D10)' : '2. Business Charts — Birth Chart (D1) & Dasamsa (D10)'}</span>
          </h4>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {chartStyle === 'south' ? (
              <>
                <BusinessSouthIndianChart
                  title={isTa ? 'ராசி கட்டம் (D1)' : 'Rasi Chart (D1)'}
                  subtitle={`${isTa ? 'லக்னம்:' : 'Lagna:'} ${isTa ? RASHIS[analysis.lagnaRasi]?.ta : RASHIS[analysis.lagnaRasi]?.en}`}
                  chartBoxes={horoscope.charts?.D1}
                  lagnaRasi={analysis.lagnaRasi}
                  house7Rasi={analysis.h7.rasiIdx}
                  house11Rasi={analysis.h11.rasiIdx}
                  isTa={isTa}
                />
                <BusinessSouthIndianChart
                  title={isTa ? 'தசாம்ச கட்டம் (D10)' : 'Dasamsa Chart (D10)'}
                  subtitle={`${isTa ? 'D10 லக்னம்:' : 'D10 Lagna:'} ${isTa ? RASHIS[analysis.d10LagnaRasi]?.ta : RASHIS[analysis.d10LagnaRasi]?.en}`}
                  chartBoxes={analysis.d10Boxes}
                  lagnaRasi={analysis.d10LagnaRasi}
                  house7Rasi={analysis.d10House7Rasi}
                  house11Rasi={analysis.d10House11Rasi}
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
        </div>

        {/* SECTION 3: MOST PROFITABLE BUSINESS SECTORS & VENTURES */}
        <div className="bg-white dark:bg-[#1E1815] border border-slate-200 dark:border-stone-700 rounded-2xl p-4 sm:p-5 shadow-xs space-y-3 break-inside-avoid">
          <h4 className="font-black text-sm text-slate-900 dark:text-stone-100 flex items-center gap-2 border-b border-slate-100 dark:border-stone-800 pb-2">
            <Wallet className="w-4 h-4 text-amber-600" />
            <span>{isTa ? '3. லாபகரமான வியாபாரத் துறைகள் & தொழில் யோசனைகள்' : '3. Most Profitable Business Sectors & Venture Ideas'}</span>
          </h4>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {analysis.businessDrivers.map((pid, idx) => {
              const prof = PLANET_BUSINESS_PROFILES[pid];
              if (!prof) return null;
              const tag =
                idx === 0
                  ? (isTa ? '7-ம் வியாபார அதிபதி' : '7th Business Lord')
                  : pid === analysis.h11.lordId
                  ? (isTa ? '11-ம் லாப அதிபதி' : '11th Profit Lord')
                  : pid === 'mercury'
                  ? (isTa ? 'வியாபார காரகர் (புதன்)' : 'Vyapara Karaka (Mercury)')
                  : (isTa ? 'துணை வணிக பலம்' : 'Supporting Venture Driver');
              return (
                <div key={pid} className="p-3.5 rounded-xl border border-slate-200 dark:border-stone-800 bg-slate-50/70 dark:bg-stone-900/60 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-black text-slate-900 dark:text-stone-100 text-xs">
                      {isTa ? prof.ta : prof.en} — {isTa ? prof.sectorTa : prof.sectorEn}
                    </span>
                    <span className="px-2 py-0.5 rounded-full bg-amber-100 dark:bg-amber-950/60 text-amber-900 dark:text-amber-300 text-[9.5px] font-bold shrink-0">
                      {tag}
                    </span>
                  </div>
                  <ul className="space-y-1 text-[11px] text-slate-700 dark:text-stone-300 list-disc list-inside">
                    {(isTa ? prof.venturesTa : prof.venturesEn).map((v, i) => (
                      <li key={i}>{v}</li>
                    ))}
                  </ul>
                  <div className="pt-1.5 border-t border-slate-200/80 dark:border-stone-800 text-[10.5px] text-slate-600 dark:text-stone-400">
                    <strong>{isTa ? 'மூலதன பாணி:' : 'Business Model:'}</strong> {isTa ? prof.capitalStyleTa : prof.capitalStyleEn}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* SECTION 4: 7 BUSINESS & WEALTH HOUSES TABLE */}
        <div className="bg-white dark:bg-[#1E1815] border border-slate-200 dark:border-stone-700 rounded-2xl p-4 sm:p-5 shadow-xs space-y-3 break-inside-avoid">
          <h4 className="font-black text-sm text-slate-900 dark:text-stone-100 flex items-center gap-2 border-b border-slate-100 dark:border-stone-800 pb-2">
            <Compass className="w-4 h-4 text-amber-600" />
            <span>{isTa ? '4. ஏழு வியாபார & செல்வ பாவங்கள் (2, 3, 4, 7, 10, 11, 12)' : '4. Seven Business & Wealth Houses Analysis (2nd, 3rd, 4th, 7th, 10th, 11th, 12th)'}</span>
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
                  <tr key={row.h} className={row.h === 7 || row.h === 11 ? 'bg-amber-50/60 dark:bg-amber-950/20 font-semibold' : ''}>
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
                        ? row.occupants.map((o) => (isTa ? PLANET_BUSINESS_PROFILES[o.id]?.ta : PLANET_BUSINESS_PROFILES[o.id]?.en) || o.id).join(', ')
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

        {/* SECTION 5: BUSINESS, DHANA & LAKSHMI YOGAS */}
        <div className="bg-white dark:bg-[#1E1815] border border-slate-200 dark:border-stone-700 rounded-2xl p-4 sm:p-5 shadow-xs space-y-3 break-inside-avoid">
          <h4 className="font-black text-sm text-slate-900 dark:text-stone-100 flex items-center gap-2 border-b border-slate-100 dark:border-stone-800 pb-2">
            <Award className="w-4 h-4 text-amber-600" />
            <span>{isTa ? '5. வியாபார, தன & லட்சுமி யோகங்கள்' : '5. Active Business, Dhana & Lakshmi Yogas'}</span>
          </h4>
          {analysis.bizYogas.length === 0 ? (
            <p className="text-xs text-slate-500 dark:text-stone-400">
              {isTa
                ? 'சீரான வணிகத் திட்டமிடலும் சாதகமான புக்தி காலங்களைப் பயன்படுத்துவதும் நிலையான லாபத்தைத் தரும்.'
                : 'Steady commercial discipline and launching during favorable Bhukti windows will drive consistent profitability.'}
            </p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
              {analysis.bizYogas.map((y, idx) => (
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

        {/* SECTION 6: EXACT BUSINESS LAUNCH & SCALING TIMING (BHUKTI WINDOWS) */}
        <div className="bg-white dark:bg-[#1E1815] border border-slate-200 dark:border-stone-700 rounded-2xl p-4 sm:p-5 shadow-xs space-y-3 break-inside-avoid">
          <h4 className="font-black text-sm text-slate-900 dark:text-stone-100 flex items-center gap-2 border-b border-slate-100 dark:border-stone-800 pb-2">
            <Clock className="w-4 h-4 text-amber-600" />
            <span>{isTa ? '6. புதிய தொழில் தொடக்கம் & விரிவாக்க காலங்கள் (நடப்பு புக்தி அட்டவணை)' : '6. Business Launch & Scaling Windows (Exact Upcoming Bhuktis)'}</span>
          </h4>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
            {analysis.upcomingBhuktis.map((b, bi) => (
              <div
                key={bi}
                className={`p-3 rounded-xl border text-[11px] ${
                  b.isOngoingToday
                    ? 'bg-amber-50/90 dark:bg-amber-950/30 border-amber-400 dark:border-amber-700'
                    : b.isLaunchWindow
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
                  <span className={`px-1.5 py-0.5 rounded text-[9px] font-black ${b.isLaunchWindow ? 'bg-emerald-600 text-white' : 'bg-slate-200 dark:bg-stone-700 text-slate-700 dark:text-stone-200'}`}>
                    {b.isLaunchWindow
                      ? (isTa ? 'தொடக்கம் / விரிவாக்கம்' : 'LAUNCH / SCALE WINDOW')
                      : (isTa ? 'மூலதன பாதுகாப்பு' : 'CAPITAL DISCIPLINE')}
                  </span>
                </div>
                <p className="text-[10.5px] text-slate-600 dark:text-stone-400 mt-1">{isTa ? b.noteTa : b.noteEn}</p>
              </div>
            ))}
          </div>
        </div>

        {/* SECTION 6B: CREDIT vs CASH-FLOW & STAFF MANAGEMENT CHECK (6TH HOUSE) */}
        <div className="bg-white dark:bg-[#1E1815] border border-slate-200 dark:border-stone-700 rounded-2xl p-4 sm:p-5 shadow-xs space-y-3 break-inside-avoid">
          <h4 className="font-black text-sm text-slate-900 dark:text-stone-100 flex items-center gap-2 border-b border-slate-100 dark:border-stone-800 pb-2">
            <TrendingUp className="w-4 h-4 text-amber-600" />
            <span>
              {isTa
                ? `7. கடன் vs ரொக்க விற்பனை, பணியாளர் & கடன் மேலாண்மை (6-ம் வீடு: ${analysis.creditStaffCheck.h6RasiTa}, ${analysis.creditStaffCheck.h6Bindus} பரல்கள்)`
                : `7. Credit vs. Cash-Flow, Staff & Debt Management (6th House: ${analysis.creditStaffCheck.h6RasiEn}, ${analysis.creditStaffCheck.h6Bindus} SAV)`}
            </span>
          </h4>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-[11px]">
            <div className="p-3 rounded-xl bg-amber-50/70 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-800/50 space-y-1">
              <div className="font-black text-amber-900 dark:text-amber-300">
                {isTa ? 'வாடிக்கையாளர் கடன் கொள்கை' : 'Customer Credit Policy'}
              </div>
              <p className="text-slate-700 dark:text-stone-300 leading-relaxed">
                {isTa ? analysis.creditStaffCheck.creditPolicyTa : analysis.creditStaffCheck.creditPolicyEn}
              </p>
            </div>
            <div className="p-3 rounded-xl bg-indigo-50/70 dark:bg-indigo-950/20 border border-indigo-200 dark:border-indigo-800/50 space-y-1">
              <div className="font-black text-indigo-900 dark:text-indigo-300">
                {isTa ? 'பணியாளர் & குழு நிர்வாகம்' : 'Staff & Team Management'}
              </div>
              <p className="text-slate-700 dark:text-stone-300 leading-relaxed">
                {isTa ? analysis.creditStaffCheck.staffAdviceTa : analysis.creditStaffCheck.staffAdviceEn}
              </p>
            </div>
            <div className="p-3 rounded-xl bg-emerald-50/70 dark:bg-emerald-950/20 border border-emerald-200 dark:border-emerald-800/50 space-y-1">
              <div className="font-black text-emerald-900 dark:text-emerald-300">
                {isTa ? 'தொழில் கடன் ஒழுங்கு' : 'Business Loan Discipline'}
              </div>
              <p className="text-slate-700 dark:text-stone-300 leading-relaxed">
                {isTa ? analysis.creditStaffCheck.debtAdviceTa : analysis.creditStaffCheck.debtAdviceEn}
              </p>
            </div>
          </div>
        </div>

        {/* LIVE TRANSIT (8), PERIOD-WISE ROADMAP (9) & CLASSICAL GEMSTONE (10) */}
        <GuidanceExtrasPanel
          mode="business"
          horoscope={horoscope}
          birthData={birthData}
          keyPlanetId={analysis.h7.lordId}
          favorableLords={[analysis.h7.lordId, analysis.h11.lordId, analysis.h2.lordId, analysis.h10.lordId, 'mercury', 'jupiter', 'venus']}
          startNumber={8}
          isTa={isTa}
        />

        {/* SECTION 11: FINANCIAL RISKS + BUSINESS VASTU & PROSPERITY REMEDIES */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 break-inside-avoid">
          <div className="bg-white dark:bg-[#1E1815] border border-rose-200 dark:border-rose-800/50 rounded-2xl p-4 space-y-2.5 shadow-xs">
            <h4 className="font-black text-sm text-rose-900 dark:text-rose-300 flex items-center gap-2 border-b border-rose-100 dark:border-rose-900/40 pb-2">
              <ShieldAlert className="w-4 h-4 text-rose-600" />
              <span>{isTa ? '11A. வியாபார அபாயங்கள் & நிதி எச்சரிக்கை' : '11A. Business Risk Alerts & Financial Caution'}</span>
            </h4>
            <ul className="space-y-2 text-[11px] text-slate-700 dark:text-stone-300">
              {analysis.risks.map((rk, idx) => (
                <li key={idx} className="flex items-start gap-2">
                  <span className="text-rose-600 font-black mt-0.5">•</span>
                  <span className="leading-relaxed">{isTa ? rk.ta : rk.en}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="bg-white dark:bg-[#1E1815] border border-amber-200 dark:border-amber-800/50 rounded-2xl p-4 space-y-2.5 shadow-xs">
            <h4 className="font-black text-sm text-amber-900 dark:text-amber-300 flex items-center gap-2 border-b border-amber-100 dark:border-amber-900/40 pb-2">
              <Sparkles className="w-4 h-4 text-amber-600" />
              <span>{isTa ? '11B. வியாபார வாஸ்து, பிராண்ட் அதிர்ஷ்டம் & பரிகாரம்' : '11B. Business Vastu, Brand Luck & Prosperity Remedies'}</span>
            </h4>
            <div className="space-y-2 text-[11px] text-slate-700 dark:text-stone-300">
              <div>
                <strong className="text-amber-900 dark:text-amber-300">{isTa ? 'வியாபார விருத்தி பரிகாரம்:' : 'Vyapara Vriddhi Remedy:'}</strong>{' '}
                {isTa ? analysis.primaryBizProfile.remedyTa : analysis.primaryBizProfile.remedyEn}
              </div>
              <div className="grid grid-cols-2 gap-2 pt-1.5 border-t border-amber-100 dark:border-stone-800">
                <div className="p-2 rounded-lg bg-amber-50/70 dark:bg-stone-900">
                  <span className="text-[9.5px] uppercase font-bold text-slate-400 block">{isTa ? 'சிறந்த தொடக்க நாள்' : 'Best Launch Day'}</span>
                  <span className="font-bold text-slate-900 dark:text-stone-100">{isTa ? analysis.primaryBizProfile.luckyDayTa : analysis.primaryBizProfile.luckyDayEn}</span>
                </div>
                <div className="p-2 rounded-lg bg-amber-50/70 dark:bg-stone-900">
                  <span className="text-[9.5px] uppercase font-bold text-slate-400 block">{isTa ? 'கடை / அலுவலக திசை' : 'Shop / Office Facing'}</span>
                  <span className="font-bold text-slate-900 dark:text-stone-100">{isTa ? analysis.primaryBizProfile.shopDirTa : analysis.primaryBizProfile.shopDirEn}</span>
                </div>
                <div className="p-2 rounded-lg bg-amber-50/70 dark:bg-stone-900">
                  <span className="text-[9.5px] uppercase font-bold text-slate-400 block">{isTa ? 'பிராண்ட் நிறங்கள்' : 'Brand / Logo Colors'}</span>
                  <span className="font-bold text-slate-900 dark:text-stone-100">{isTa ? analysis.primaryBizProfile.brandColorTa : analysis.primaryBizProfile.brandColorEn}</span>
                </div>
                <div className="p-2 rounded-lg bg-amber-50/70 dark:bg-stone-900">
                  <span className="text-[9.5px] uppercase font-bold text-slate-400 block">{isTa ? 'அதிர்ஷ்ட வணிக எண்கள்' : 'Lucky Brand Numbers'}</span>
                  <span className="font-mono font-bold text-slate-900 dark:text-stone-100">{analysis.luckyBizNumbers}</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Disclaimer */}
        <div className="p-3 rounded-xl bg-amber-50/70 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-800/50 text-[10.5px] text-amber-950 dark:text-amber-200 leading-relaxed">
          <strong>{isTa ? 'பொறுப்புத் துறப்பு:' : 'Disclaimer:'}</strong>{' '}
          {isTa
            ? 'வேத ஜோதிட வியாபார வழிகாட்டுதல் திருக்கணித (லஹிரி) கணிப்புகளின் அடிப்படையில் பாரம்பரிய வழிகாட்டுதலுக்காக மட்டுமே வழங்கப்படுகிறது. வணிக முதலீடு மற்றும் சட்ட முடிவுகளுக்கு தகுதியான நிதி/சட்ட ஆலோசனையையும் இணைத்து முடிவெடுக்கவும்.'
            : 'Vedic Business Guidance is computed via Thirukanitha (Lahiri) Ephemeris for traditional astrological guidance. Combine these insights with sound market research, financial planning, and legal advice.'}
        </div>
      </div>
    </div>
  );
}
