/**
 * Vedic Financial & Investment Timing Guidance Engine (Artha Jyotisha)
 * Powered by Thirukanitha (Lahiri Ayanamsha), D1/D2/D4 Vargas, Ashtakavarga SAV,
 * Vimshottari Dasha/Bhukti/Antara, Live Gocharam, Tara/Chandrabalam & Planetary Hora.
 *
 * Delivers balanced Positives (+) AND Negatives (-) across charts, instruments,
 * wealth houses, sectors, Dasha/Transit timing, and Dosha/Risk combinations.
 * Strictly traditional Vedic timing & risk-temperament guidance (not SEBI investment advice).
 */
import * as Astronomy from 'astronomy-engine';
import { RASHIS, NAKSHATRAS, HORA_INFO, HORA_PLANET_ORDER, WEEKDAY_HORA_LORDS, getAstronomicalSunriseSunset, getVargaSign } from './thirukanithaEngine.js';
import { computeTaraBalam, computeChandrabalam } from './taraChandrabalam.js';

export const SIGN_LORDS = [
  'mars', 'venus', 'mercury', 'moon', 'sun', 'mercury',
  'venus', 'mars', 'jupiter', 'saturn', 'saturn', 'jupiter',
];

export const PLANET_NAMES = {
  sun: { en: 'Sun', ta: 'சூரியன்' },
  moon: { en: 'Moon', ta: 'சந்திரன்' },
  mars: { en: 'Mars', ta: 'செவ்வாய்' },
  mercury: { en: 'Mercury', ta: 'புதன்' },
  jupiter: { en: 'Jupiter', ta: 'குரு' },
  venus: { en: 'Venus', ta: 'சுக்கிரன்' },
  saturn: { en: 'Saturn', ta: 'சனி' },
  rahu: { en: 'Rahu', ta: 'ராகு' },
  ketu: { en: 'Ketu', ta: 'கேது' },
};

// Classical Rahu Kalam & Yamagandam 1/8th daytime slot indices (0-based from sunrise; 0=Sun..6=Sat)
const RAHU_SLOT_BY_DAY = [7, 1, 6, 4, 5, 3, 2];
const YAMA_SLOT_BY_DAY = [4, 3, 2, 1, 0, 6, 5];

export const PLANET_FINANCE_SECTORS = {
  jupiter: {
    en: 'Jupiter', ta: 'குரு',
    themeEn: 'Banking, NBFCs, Sovereign Gold, Index & Large-Cap Mutual Funds',
    themeTa: 'வங்கி, நிதி நிறுவனங்கள், தங்கப் பத்திரம், இன்டெக்ஸ் & லார்ஜ்-கேப் மியூச்சுவல் ஃபண்ட்',
    sectorsEn: ['Banking & Financial Services (BFSI)', 'Gold ETFs & Sovereign Gold Bonds (SGB)', 'Blue-Chip Large-Cap & Index Mutual Funds', 'Education, Healthcare & Ethical Diversified Funds'],
    sectorsTa: ['வங்கி & நிதிச் சேவைத் துறை (BFSI)', 'தங்க ETF & அரசு தங்கப் பத்திரம் (SGB)', 'லார்ஜ்-கேப் & இன்டெக்ஸ் மியூச்சுவல் ஃபண்ட்', 'கல்வி, சுகாதாரம் & நிலையான வளர்ச்சித் துறைகள்'],
    avoidSectorsEn: ['Over-leveraged NBFCs & Penny Stocks', 'Unregulated high-interest deposit / chit schemes'],
    avoidSectorsTa: ['அதிக கடன் சுமை கொண்ட நிதி நிறுவனங்கள் & ஊகப் பங்குகள்', 'அங்கீகாரமற்ற அதிக வட்டித் திட்டங்கள்'],
    cautionSectorEn: 'Over-confidence in large lump-sum bets or ignoring valuation multiples during bull runs.',
    cautionSectorTa: 'சந்தை உச்சத்தில் மதிப்பீடு பார்க்காமல் அதிக தொகையை ஒரே நேரத்தில் முதலீடு செய்தல்.',
    remedyEn: 'Recite Sri Kubera / Dakshinamurthy stotram on Thursdays; start long-term SIPs on Thursdays.',
    remedyTa: 'வியாழக்கிழமை குபேரர் / தட்சிணாமூர்த்தி வழிபாடு; நீண்டகால SIP முதலீடுகளை வியாழனில் தொடங்கவும்.',
    luckyDayEn: 'Thursday', luckyDayTa: 'வியாழன்',
    safeDirEn: 'North-East / North', safeDirTa: 'வடகிழக்கு / வடக்கு',
  },
  mercury: {
    en: 'Mercury', ta: 'புதன்',
    themeEn: 'IT, Software, FinTech, Telecom, Exchanges & Flexi-Cap Equity',
    themeTa: 'ஐடி, மென்பொருள், ஃபின்டெக், டெலிகாம், பங்கு பரிவர்த்தனை & ஃப்ளெக்ஸி-கேப் பங்குகள்',
    sectorsEn: ['IT Services, SaaS & Digital Platforms', 'FinTech, Exchanges, Depositories & AMCs', 'Telecom, Logistics-Tech & E-Commerce', 'Diversified Flexi-Cap & Multi-Cap Equity Funds'],
    sectorsTa: ['ஐடி, மென்பொருள் & டிஜிட்டல் நிறுவனங்கள்', 'ஃபின்டெக், பங்குச் சந்தை நிறுவனங்கள் & AMC', 'தொலைத்தொடர்பு & இ-காமர்ஸ் துறை', 'ஃப்ளெக்ஸி-கேப் & மல்டி-கேப் ஈக்விட்டி ஃபண்டுகள்'],
    avoidSectorsEn: ['Tip-driven mid/small-cap churning & Intraday scalping', 'Unverified social-media stock calls'],
    avoidSectorsTa: ['டிப்ஸ் அடிப்படையில் அடிக்கடி வாங்கி விற்றல் & இன்ட்ராடே', 'உறுதிப்படுத்தப்படாத சமூக வலைதள பங்குப் பரிந்துரைகள்'],
    cautionSectorEn: 'Frequent over-trading, brokerage/tax leakage from churning, or reacting to daily news noise.',
    cautionSectorTa: 'அடிக்கடி வாங்கி விற்பதால் தரகு/வரி இழப்பு மற்றும் தினசரி செய்திகளைப் பார்த்து அவசர முடிவு எடுத்தல்.',
    remedyEn: 'Recite Vishnu Sahasranamam on Wednesdays; track every investment in a written portfolio ledger.',
    remedyTa: 'புதன்கிழமை விஷ்ணு சஹஸ்ரநாமம் பாராயணம்; ஒவ்வொரு முதலீட்டையும் முறையான கணக்கில் பதிவு செய்யவும்.',
    luckyDayEn: 'Wednesday', luckyDayTa: 'புதன்',
    safeDirEn: 'North', safeDirTa: 'வடக்கு',
  },
  venus: {
    en: 'Venus', ta: 'சுக்கிரன்',
    themeEn: 'Consumer Lifestyle, Luxury Retail, Auto/EV, Jewellery & Hospitality',
    themeTa: 'நுகர்வோர் பிராண்ட், ஆடம்பர சில்லறை, ஆட்டோ/EV, நகை & ஹோட்டல் துறை',
    sectorsEn: ['Automobiles, EVs & Consumer Durables', 'Branded Jewellery, Fashion & Luxury Retail', 'Hotels, Aviation, Media & Entertainment', 'Balanced Advantage & Dividend-Yield Funds'],
    sectorsTa: ['வாகனத் துறை (Auto/EV) & நுகர்வோர் சாதனங்கள்', 'பிராண்டட் நகை, ஆடை & சில்லறை வணிகம்', 'ஹோட்டல், சுற்றுலா, ஊடகம் & பொழுதுபோக்கு', 'பேலன்ஸ்டு அட்வான்டேஜ் & டிவிடெண்ட் ஃபண்டுகள்'],
    avoidSectorsEn: ['Overpriced hype IPOs & luxury-branded loss-making startups', 'Depreciating lifestyle EMI purchases'],
    avoidSectorsTa: ['அதிக விலை கொண்ட ஹைப் IPO-க்கள் & நஷ்டத்தில் இயங்கும் ஆடம்பர நிறுவனங்கள்', 'மதிப்பு குறையும் ஆடம்பர EMI செலவுகள்'],
    cautionSectorEn: 'Lifestyle overspending draining monthly investible surplus or chasing glamorous hype IPOs.',
    cautionSectorTa: 'முதலீட்டை விட ஆடம்பரச் செலவு அதிகரித்தல் மற்றும் விளம்பர ஹைப் IPO-க்களில் சிக்குதல்.',
    remedyEn: 'Worship Goddess Mahalakshmi on Fridays; automate SIP debits right after salary credit.',
    remedyTa: 'வெள்ளிக்கிழமை மகாலட்சுமி வழிபாடு; வருமானம் வந்தவுடன் தானியங்கு SIP பிடித்தம் அமைக்கவும்.',
    luckyDayEn: 'Friday', luckyDayTa: 'வெள்ளி',
    safeDirEn: 'South-East / North', safeDirTa: 'தென்கிழக்கு / வடக்கு',
  },
  sun: {
    en: 'Sun', ta: 'சூரியன்',
    themeEn: 'PSU Leaders, Power, Solar Energy, Pharma & Sovereign Gold',
    themeTa: 'அரசு நிறுவனங்கள் (PSU), மின்சாரம், சூரிய சக்தி, மருந்து & அரசு தங்கப் பத்திரம்',
    sectorsEn: ['Power, Renewable / Solar Energy & Utilities', 'Healthcare, Hospitals & Pharmaceuticals', 'Blue-Chip PSUs & Government-Backed Bonds', 'Sovereign Gold Bonds (SGB) & Physical Gold'],
    sectorsTa: ['மின்சாரம், சூரிய சக்தி & புதுப்பிக்கத்தக்க ஆற்றல்', 'மருத்துவமனைகள் & மருந்து (Pharma) துறை', 'முன்னணி அரசு நிறுவனங்கள் (PSU) & அரசுப் பத்திரங்கள்', 'அரசு தங்கப் பத்திரம் (SGB) & தங்க முதலீடு'],
    avoidSectorsEn: ['Policy-vulnerable cyclical PSUs at peak rallies', 'Concentration in a single prestige stock'],
    avoidSectorsTa: ['உச்ச விலையில் உள்ள அரசுக் கொள்கை சார்ந்த பங்குகள்', 'ஒரே ஒரு நிறுவனப் பங்கில் மொத்த பணத்தையும் போடுதல்'],
    cautionSectorEn: 'Ego-driven averaging down on falling stocks and refusing to book timely losses.',
    cautionSectorTa: 'நஷ்டம் தரும் பங்குகளைப் பிடிவாதமாகத் தொடர்ந்து வாங்குதல் & சரியான நேரத்தில் வெளியேறாமை.',
    remedyEn: 'Offer Surya Namaskar / Aditya Hridayam on Sundays; invest in transparent, market-leader assets.',
    remedyTa: 'ஞாயிற்றுக்கிழமை ஆதித்ய ஹ்ருதயம் பாராயணம்; வெளிப்படையான முன்னணி நிறுவனங்களில் முதலீடு செய்யவும்.',
    luckyDayEn: 'Sunday / Thursday', luckyDayTa: 'ஞாயிறு / வியாழன்',
    safeDirEn: 'East', safeDirTa: 'கிழக்கு',
  },
  mars: {
    en: 'Mars', ta: 'செவ்வாய்',
    themeEn: 'Real Estate, Infrastructure, Defence, Engineering & Metals',
    themeTa: 'ரியல் எஸ்டேட், உள்கட்டமைப்பு, பாதுகாப்பு, பொறியியல் & உலோகத் துறை',
    sectorsEn: ['Real Estate, REITs & Land / Plot Equity', 'Infrastructure, Construction & Capital Goods', 'Defence, Aerospace & Industrial Engineering', 'Steel, Copper & Core Metals'],
    sectorsTa: ['ரியல் எஸ்டேட், REITs & நில முதலீடு', 'உள்கட்டமைப்பு, கட்டுமானம் & மூலதனப் பொருட்கள்', 'பாதுகாப்பு (Defence) & பொறியியல் துறை', 'இரும்பு, செம்பு & அடிப்படை உலோகத் துறை'],
    avoidSectorsEn: ['High-leverage Intraday / F&O Margin Trading', 'Disputed land plots & unapproved layouts'],
    avoidSectorsTa: ['கடன்/மார்ஜின் அடிப்படையிலான இன்ட்ராடே & F&O வர்த்தகம்', 'சட்டச் சிக்கல் அல்லது அங்கீகாரமற்ற நில மனைகள்'],
    cautionSectorEn: 'Impatient revenge-trading after a loss, leveraged F&O bets, or buying land without legal title audit.',
    cautionSectorTa: 'நஷ்டத்திற்குப் பின் அவசர பழிவாங்கும் டிரேடிங், F&O கடன் வர்த்தகம் & ஆவண ஆய்வு இல்லாத சொத்து வாங்குதல்.',
    remedyEn: 'Worship Lord Murugan / Hanuman on Tuesdays; enforce strict asset allocation and cooling-off rules.',
    remedyTa: 'செவ்வாய்க்கிழமை முருகன் / அனுமன் வழிபாடு; அவசர முடிவுகளைத் தவிர்த்து நிதானமாக முதலீடு செய்யவும்.',
    luckyDayEn: 'Tuesday / Thursday', luckyDayTa: 'செவ்வாய் / வியாழன்',
    safeDirEn: 'South / East', safeDirTa: 'தெற்கு / கிழக்கு',
  },
  moon: {
    en: 'Moon', ta: 'சந்திரன்',
    themeEn: 'FMCG, Dairy/Agri, Hospitality, Silver & Liquid / Debt Mutual Funds',
    themeTa: 'FMCG, உணவு/பால், ஹோட்டல், வெள்ளி & லிக்விட் / டெப்ட் மியூச்சுவல் ஃபண்ட்',
    sectorsEn: ['FMCG, Food Processing & Daily Essentials', 'Dairy, Beverages, Shipping & Water Tech', 'Liquid Funds, Short-Duration Debt & Silver ETFs', 'Systematic Monthly SIPs (Emotion-Free Investing)'],
    sectorsTa: ['FMCG, உணவு & அன்றாட நுகர்வோர் நிறுவனங்கள்', 'பால், குடிநீர் & கடல்சார் போக்குவரத்து', 'லிக்விட் ஃபண்ட், டெப்ட் ஃபண்ட் & வெள்ளி ETF', 'உணர்ச்சிக்கு இடமில்லாத மாதாந்திர SIP முறை'],
    avoidSectorsEn: ['High-volatility Small-Cap momentum swings', 'Commodity / Currency intraday futures'],
    avoidSectorsTa: ['அதிக ஏற்ற இறக்கம் கொண்ட ஸ்மால்-கேப் ஊகப் பங்குகள்', 'கமாடிட்டி / கரன்சி இன்ட்ராடே வர்த்தகம்'],
    cautionSectorEn: 'Panic selling at market bottoms, stopping SIPs during corrections, or hourly ticker anxiety.',
    cautionSectorTa: 'சந்தை இறக்கத்தில் பயந்து விற்பனை செய்தல், SIP நிறுத்துதல் & அடிக்கடி விலை பார்த்துப் பதற்றமடைதல்.',
    remedyEn: 'Offer prayers to Lord Shiva / Parvati on Mondays; always use automated SIPs instead of emotional timing.',
    remedyTa: 'திங்கட்கிழமை சிவபெருமான் வழிபாடு; உணர்ச்சிவசப்படாமல் தானியங்கு SIP முறையைப் பின்பற்றவும்.',
    luckyDayEn: 'Monday / Thursday', luckyDayTa: 'திங்கள் / வியாழன்',
    safeDirEn: 'North-West / North', safeDirTa: 'வடமேற்கு / வடக்கு',
  },
  saturn: {
    en: 'Saturn', ta: 'சனி',
    themeEn: 'Manufacturing, Energy/Oil, Cement, PPF/Bonds & Value Compounding',
    themeTa: 'உற்பத்தி, எரிசக்தி/எண்ணெய், சிமெண்ட், PPF/பத்திரங்கள் & நீண்டகால மதிப்பு முதலீடு',
    sectorsEn: ['Heavy Manufacturing, Cement & Industrial Machinery', 'Oil, Gas, Energy & Mining Infrastructure', 'PPF, EPF, RBI Bonds, Fixed Deposits & Debt Funds', 'Deep-Value Long-Horizon (7–15 Yr) Compounding Stocks'],
    sectorsTa: ['தொழிற்சாலை உற்பத்தி, சிமெண்ட் & இயந்திரத் துறை', 'எண்ணெய், எரிவாயு, எரிசக்தி & சுரங்கத் துறை', 'PPF, EPF, RBI பத்திரங்கள், FD & பாதுகாப்பான கடன் நிதி', '7–15 ஆண்டு நீண்டகால மதிப்பு (Value) பங்குகள்'],
    avoidSectorsEn: ['Fast-money momentum stocks & weekly F&O options', 'Short-term illiquid lock-ins with hidden penalties'],
    avoidSectorsTa: ['விரைவு லாப ஊகப் பங்குகள் & வாராந்திர F&O ஆப்ஷன்கள்', 'மறைமுக அபராதம் கொண்ட குறுகிய கால லாக்-இன் திட்டங்கள்'],
    cautionSectorEn: 'Delayed returns testing patience, or falling for get-rich-quick / unregulated high-yield schemes.',
    cautionSectorTa: 'தாமதமான பலனால் பொறுமை இழத்தல் அல்லது விரைவாகப் பணம் இரட்டிப்பாகும் போலித் திட்டங்களில் சிக்குதல்.',
    remedyEn: 'Light a sesame lamp on Saturdays and stay patient — your chart rewards 5–10+ year compounding.',
    remedyTa: 'சனிக்கிழமை எள் தீபம் ஏற்றி வழிபடவும்; பொறுமையான 5–10+ ஆண்டு நீண்டகால முதலீடே பெரும் செல்வம் தரும்.',
    luckyDayEn: 'Saturday / Wednesday', luckyDayTa: 'சனி / புதன்',
    safeDirEn: 'West / North', safeDirTa: 'மேற்கு / வடக்கு',
  },
  rahu: {
    en: 'Rahu', ta: 'ராகு',
    themeEn: 'AI, Emerging Tech, Global/International ETFs & Chemicals (Strict Cap)',
    themeTa: 'AI, நவீன தொழில்நுட்பம், சர்வதேச ETF & ரசாயனத் துறை (கட்டுப்பாட்டுடன்)',
    sectorsEn: ['AI, Semiconductors & Emerging Global Tech ETFs', 'Specialty Chemicals, Pharma & Aviation', 'International Index Funds (US / Global Diversification)', 'High-Growth Thematic Funds (Keep ≤ 10–15% Portfolio Cap)'],
    sectorsTa: ['AI, செமிகண்டக்டர் & உலகளாவிய டெக் ETF', 'சிறப்பு ரசாயனம், மருந்து & விமானத் துறை', 'சர்வதேச இன்டெக்ஸ் ஃபண்டுகள் (Global ETFs)', 'நவீன வளர்ச்சித் துறைகள் (மொத்த முதலீட்டில் 10–15% வரை மட்டும்)'],
    avoidSectorsEn: ['Unregulated Crypto / Forex trading apps & Options Buying', 'Operator-driven micro-cap / pump-and-dump stocks'],
    avoidSectorsTa: ['அங்கீகாரமற்ற கிரிப்டோ / ஃபாரெக்ஸ் ஆப்கள் & ஆப்ஷன் வாங்குதல்', 'ஆபரேட்டர் இயக்கும் மைக்ரோ-கேப் ஊகப் பங்குகள்'],
    cautionSectorEn: 'Illusion of easy overnight gains, FOMO buying at peaks, or investing borrowed money into volatile assets.',
    cautionSectorTa: 'ஒரே இரவில் லாபம் என்ற மாயை, உச்ச விலையில் FOMO வாங்குதல் & கடன் வாங்கி ஊக முதலீடு செய்தல்.',
    remedyEn: 'Worship Goddess Durga; cap high-beta bets strictly and never invest borrowed money.',
    remedyTa: 'துர்க்கை அம்மன் வழிபாடு; அதிக ஆபத்துள்ள முதலீடுகளுக்குக் கறாரான வரம்பு வைத்து கடன் வாங்கி முதலீடு செய்யாதீர்கள்.',
    luckyDayEn: 'Wednesday / Friday', luckyDayTa: 'புதன் / வெள்ளி',
    safeDirEn: 'South-West / North', safeDirTa: 'தென்மேற்கு / வடக்கு',
  },
  ketu: {
    en: 'Ketu', ta: 'கேது',
    themeEn: 'Cybersecurity, Deep-Tech Research, Ayurveda & Debt-Free Assets',
    themeTa: 'சைபர் பாதுகாப்பு, ஆய்வு தொழில்நுட்பம், ஆயுர்வேதம் & கடனற்ற நிலையான சொத்து',
    sectorsEn: ['Cybersecurity, Precision Tech & R&D Leaders', 'Ayurveda, Wellness & Specialty Healthcare', 'Passive Index Funds (Low-Maintenance Set-and-Forget)', 'Debt-Free Gold, Sovereign Bonds & Fixed Assets'],
    sectorsTa: ['சைபர் பாதுகாப்பு & நுண் தொழில்நுட்ப நிறுவனங்கள்', 'ஆயுர்வேதம் & சுகாதாரத் துறை', 'குறைந்த பராமரிப்பு கொண்ட பாஸிவ் இன்டெக்ஸ் ஃபண்ட்', 'கடனற்ற தங்கம், அரசுப் பத்திரங்கள் & நிலையான சொத்து'],
    avoidSectorsEn: ['Complex derivatives, futures & opaque structured products', 'Neglected dormant accounts without nominee/review'],
    avoidSectorsTa: ['சிக்கலான டெரிவேட்டிவ் & வெளிப்படைத்தன்மையற்ற நிதித் திட்டங்கள்', 'கண்காணிப்பு & நாமினி இல்லாமல் விட்டுவிடும் கணக்குகள்'],
    cautionSectorEn: 'Sudden detachment causing missed profit-booking or blindly trusting friends/finfluencers without due diligence.',
    cautionSectorTa: 'திடீர் அலட்சியத்தால் லாபம் எடுக்கத் தவறுதல் அல்லது ஆராயாமல் மற்றவர் பேச்சைக் கேட்டு முதலீடு செய்தல்.',
    remedyEn: 'Worship Lord Ganesha before initiating major investments; keep portfolio simple and transparent.',
    remedyTa: 'முக்கிய முதலீடுகளுக்கு முன் விநாயகர் வழிபாடு; எளிமையான, வெளிப்படையான முதலீட்டு முறையைப் பின்பற்றவும்.',
    luckyDayEn: 'Thursday / Tuesday', luckyDayTa: 'வியாழன் / செவ்வாய்',
    safeDirEn: 'North-East', safeDirTa: 'வடகிழக்கு',
  },
};

function norm360(x) {
  let r = x % 360;
  if (r < 0) r += 360;
  return r;
}

function formatHour12(hDec) {
  const hNorm = ((hDec % 24) + 24) % 24;
  let hh = Math.floor(hNorm);
  const mm = Math.round((hNorm - hh) * 60);
  if (mm === 60) hh = (hh + 1) % 24;
  const finalM = mm === 60 ? 0 : mm;
  const ampm = hh >= 12 ? 'PM' : 'AM';
  const h12 = hh % 12 || 12;
  return `${String(h12).padStart(2, '0')}:${String(finalM).padStart(2, '0')} ${ampm}`;
}

function dignityScore(p) {
  if (!p) return 56;
  const k = String(p.dignityKey || '').toLowerCase();
  if (k === 'utcha' || k === 'exalted') return 95;
  if (k === 'moolatrikona' || k === 'aatchi' || k === 'own') return 86;
  if (k === 'natpu' || k === 'friend') return 74;
  if (k === 'samam' || k === 'neutral') return 58;
  if (k === 'pagai' || k === 'enemy') return 42;
  if (k === 'neecha' || k === 'neecham' || k === 'debilitated') return 28;
  return 60;
}

/**
 * Safe fallback builder for D2 / D4 charts directly from planets if missing in horoscope.charts.
 */
function ensureVargaChartBoxes(existingBoxes, planets, vargaNum) {
  if (Array.isArray(existingBoxes) && existingBoxes.some((b) => (b?.occupants || []).length > 0)) {
    return existingBoxes;
  }
  const boxes = Array.from({ length: 12 }, (_, rasi) => ({ rasi, occupants: [] }));
  (planets || []).forEach((p) => {
    if (!p || typeof p.longitude !== 'number') return;
    const r = getVargaSign(p.longitude, vargaNum);
    if (boxes[r]) {
      boxes[r].occupants.push({
        id: p.id,
        isLagna: p.id === 'lagna' || Boolean(p.isLagna),
        isMandi: p.id === 'mandi' || Boolean(p.isMandi),
        labelEn: p.info?.en || PLANET_NAMES[p.id]?.en || (p.id === 'lagna' ? 'Lagna' : p.id),
        labelTa: p.info?.ta || PLANET_NAMES[p.id]?.ta || (p.id === 'lagna' ? 'லக்னம்' : p.id),
      });
    }
  });
  return boxes;
}

function computeDayMoonTransit(dateObj, utcOffset = 5.5) {
  const Y = dateObj.getFullYear();
  const M = dateObj.getMonth() + 1;
  const D = dateObj.getDate();
  const UT = 9.5 - utcOffset; // 09:30 AM local market open
  const utcDate = new Date(Date.UTC(Y, M - 1, D, 0, 0, 0) + UT * 3600000);
  const astroTime = Astronomy.MakeTime(utcDate);
  const T = astroTime.tt / 36525.0;
  const tilt = Astronomy.e_tilt(astroTime);
  const ayanamsha = 23.857092 + (5029.0966 * T + 1.11161 * T * T) / 3600.0 + tilt.dpsi / 3600.0;
  const moonTrop = norm360(Astronomy.EclipticGeoMoon(astroTime).lon);
  const moonSid = norm360(moonTrop - ayanamsha);
  const rasiIdx = Math.floor(moonSid / 30) % 12;
  const nakIdx = Math.floor(moonSid / (360 / 27)) % 27;
  return { moonSid, rasiIdx, nakIdx };
}

function computeInduLagnaRasi(lagnaRasi, moonRasi) {
  const KALA = { sun: 30, moon: 16, mars: 6, mercury: 8, jupiter: 10, venus: 12, saturn: 1 };
  const l9Lagna = SIGN_LORDS[(lagnaRasi + 8) % 12];
  const l9Moon = SIGN_LORDS[(moonRasi + 8) % 12];
  const total = (KALA[l9Lagna] || 10) + (KALA[l9Moon] || 10);
  const rem = total % 12 || 12;
  return (moonRasi + rem - 1) % 12;
}

export function computeFinanceGuidanceAnalysis(horoscope, birthData = {}) {
  if (!horoscope) return null;

  const summary = horoscope.summary || {};
  const planets = horoscope.planets || [];
  const byId = {};
  planets.forEach((p) => {
    if (p?.id) byId[p.id] = p;
  });

  const lagnaRasi = summary.lagnaRasi ?? byId.lagna?.rasi ?? 0;
  const moonRasi = summary.moonRasi ?? byId.moon?.rasi ?? 0;
  const moonNakIdx = typeof summary.moonNakIdx === 'number'
    ? summary.moonNakIdx
    : Math.floor(((byId.moon?.longitude || 0) % 360) / (360 / 27)) % 27;

  const houseRasi = (h) => (lagnaRasi + h - 1) % 12;
  const houseLord = (h) => SIGN_LORDS[houseRasi(h)];
  const houseOfRasi = (r) => ((r - lagnaRasi + 12) % 12) + 1;

  const savArray =
    horoscope.ashtakavarga?.savPoints ||
    horoscope.ashtakavarga?.sav ||
    horoscope.ashtakavarga?.sarvashtakavarga ||
    horoscope.ashtakavarga?.totals ||
    [];
  const getSavBindus = (rasiIdx) => {
    const num = Number(savArray[rasiIdx]);
    return Number.isFinite(num) && num > 0 ? num : 28;
  };

  const shadbalaMap = {};
  (horoscope.shadbala?.planets || horoscope.shadbala?.rows || []).forEach((r) => {
    const id = String(r.id || r.planetId || '').toLowerCase();
    const rupas = Number(r.totalRupas ?? r.rupas ?? r.ratio ?? 0);
    if (id && Number.isFinite(rupas)) shadbalaMap[id] = rupas;
  });

  const planetStrength = (pid) => {
    const base = dignityScore(byId[pid]);
    const h = byId[pid] ? houseOfRasi(byId[pid].rasi) : 1;
    let mod = 0;
    if ([1, 2, 4, 5, 9, 10, 11].includes(h)) mod += 7;
    if ([6, 8, 12].includes(h)) mod -= 9;
    const rupas = shadbalaMap[pid];
    if (rupas >= 6.5) mod += 6;
    else if (rupas > 0 && rupas < 4.5) mod -= 5;
    return Math.min(98, Math.max(24, Math.round(base + mod)));
  };

  // 1. Core 6 Wealth Houses (2, 5, 8, 9, 11, 12) with balanced Positive & Negative interpretation
  const wealthHouseDefs = [
    {
      h: 2,
      roleEn: 'Dhana Bhava — Accumulated Savings, Liquid Reserves & Gold',
      roleTa: 'தன ஸ்தானம் — சேமிப்பு, கையிருப்புப் பணம் & தங்கம்',
    },
    {
      h: 5,
      roleEn: 'Poorva Punya — Share Market, Equity, Speculation & Judgment',
      roleTa: 'பூர்வ புண்ணியம் — பங்குச் சந்தை, ஊக முதலீடு & பகுப்பாய்வுத் திறன்',
    },
    {
      h: 8,
      roleEn: 'Randhra Bhava — Sudden Windfalls, Volatility, F&O & Insurance',
      roleTa: 'அஷ்டம ஸ்தானம் — திடீர் லாப/நஷ்டம், ஏற்ற இறக்கம் & காப்பீடு',
    },
    {
      h: 9,
      roleEn: 'Bhagya Bhava — Long-Term Fortune, Mutual Funds & Compounding',
      roleTa: 'பாக்கிய ஸ்தானம் — நீண்டகால அதிர்ஷ்டம், மியூச்சுவல் ஃபண்ட் & கூட்டு வளர்ச்சி',
    },
    {
      h: 11,
      roleEn: 'Labha Bhava — Net ROI, Dividends, Capital Gains & Wealth Growth',
      roleTa: 'லாப ஸ்தானம் — நிகர லாபம், டிவிடெண்ட் & மூலதன வளர்ச்சி',
    },
    {
      h: 12,
      roleEn: 'Vyaya Bhava — Capital Outflow, Lock-In & Global/Foreign Funds',
      roleTa: 'விரய ஸ்தானம் — செலவு, மூலதன முடக்கம் & வெளிநாட்டு முதலீடுகள்',
    },
  ];

  const houseAnalysis = wealthHouseDefs.map((def) => {
    const rasiIdx = houseRasi(def.h);
    const lordId = SIGN_LORDS[rasiIdx];
    const lordPlanet = byId[lordId];
    const lordHouse = lordPlanet ? houseOfRasi(lordPlanet.rasi) : 1;
    const occupants = planets.filter((p) => p.id !== 'lagna' && p.id !== 'mandi' && p.rasi === rasiIdx);
    const bindus = getSavBindus(rasiIdx);
    const hasBenefic = occupants.some((p) => ['jupiter', 'venus', 'mercury', 'moon'].includes(p.id));
    const malefics = occupants.filter((p) => ['saturn', 'mars', 'rahu', 'ketu'].includes(p.id));
    const hasMalefic = malefics.length > 0;
    const lordDig = dignityScore(lordPlanet);
    const lordInDusthana = [6, 8, 12].includes(lordHouse);
    const rawStrength = lordDig * 0.56 + (bindus / 35) * 38 + (hasBenefic ? 6 : 0) - (def.h === 5 && hasMalefic ? 6 : 0) - (lordInDusthana && def.h !== 8 && def.h !== 12 ? 8 : 0);
    const strength = Math.round(Math.min(98, Math.max(25, rawStrength)));

    const lordNameEn = PLANET_NAMES[lordId]?.en || lordId;
    const lordNameTa = PLANET_NAMES[lordId]?.ta || lordId;
    const malNamesEn = malefics.map((m) => PLANET_NAMES[m.id]?.en || m.id).join(', ');
    const malNamesTa = malefics.map((m) => PLANET_NAMES[m.id]?.ta || m.id).join(', ');

    let positiveEn = '';
    let positiveTa = '';
    let negativeEn = '';
    let negativeTa = '';

    if (def.h === 2) {
      positiveEn = bindus >= 28 || lordDig >= 74
        ? `Solid ${bindus} SAV & ${lordNameEn} (${lordPlanet?.dignityEn || 'Neutral'}) help retain savings & build reserves.`
        : `Moderate reserve capacity — automated recurring deposits steadily strengthen 2H savings.`;
      positiveTa = bindus >= 28 || lordDig >= 74
        ? `${bindus} பரல்கள் & ${lordNameTa} பலம் கையிருப்பு மற்றும் தங்கச் சேமிப்பைத் தக்கவைக்கும்.`
        : `தானியங்கு தொடர் சேமிப்பு (RD/SIP) மூலம் 2-ம் வீட்டு சேமிப்பைச் சீராக உயர்த்தலாம்.`;
      negativeEn = lordInDusthana || bindus < 26 || hasMalefic
        ? `${lordInDusthana ? `2nd Lord in ${lordHouse}H drains liquidity` : hasMalefic ? `${malNamesEn} in 2H causes uneven family/cash outflows` : `Low ${bindus} SAV slows cash accumulation`} — guard against sudden savings dips.`
        : `Cash can sit idle in low-yield savings if not shifted systematically into inflation-beating assets.`;
      negativeTa = lordInDusthana || bindus < 26 || hasMalefic
        ? `${lordInDusthana ? `2-ம் அதிபதி ${lordHouse}-ம் வீட்டில் உள்ளதால் பணத் தட்டுப்பாடு வரலாம்` : hasMalefic ? `2-ல் ${malNamesTa} குடும்ப/திடீர் செலவுகளைத் தரும்` : `${bindus} குறைந்த பரல்களால் சேமிப்பு மெதுவாக வளரும்`} — அவசர நிதி அவசியம்.`
        : `பணம் சாதாரண சேமிப்புக் கணக்கில் முடங்கினால் பணவீக்கத்தால் மதிப்பு குறையலாம்.`;
    } else if (def.h === 5) {
      positiveEn = bindus >= 28 || hasBenefic
        ? `Strong ${bindus} SAV${hasBenefic ? ' with benefic grace' : ''} aids analytical stock picking & long-term equity intelligence.`
        : `Disciplined research & mutual fund diversification unlock 5H equity compounding safely.`;
      positiveTa = bindus >= 28 || hasBenefic
        ? `வலுவான ${bindus} பரல்கள் தரமான பங்குத் தேர்வு & பகுப்பாய்வுத் திறனைத் தரும்.`
        : `முறையான ஆய்வு மற்றும் மியூச்சுவல் ஃபண்ட் வழியே 5-ம் வீட்டுப் பலனைப் பாதுகாப்பாகப் பெறலாம்.`;
      negativeEn = hasMalefic || lordInDusthana || bindus < 26
        ? `${hasMalefic ? `${malNamesEn} in 5H triggers sharp speculative whipsaws` : lordInDusthana ? `5th Lord in ${lordHouse}H exposes speculative bets to loss` : `Low ${bindus} SAV weakens timing accuracy`} — avoid F&O & hot stock tips.`
        : `Over-confidence during bull markets can still cause sharp drawdowns if stop-loss discipline is ignored.`;
      negativeTa = hasMalefic || lordInDusthana || bindus < 26
        ? `${hasMalefic ? `5-ல் ${malNamesTa} ஊக முதலீட்டில் திடீர் நஷ்டம் தரும்` : lordInDusthana ? `5-ம் அதிபதி ${lordHouse}-ம் வீட்டில் இருப்பதால் பங்கு ஊகத்தில் ஆபத்து` : `${bindus} குறைந்த பரல்களால் நேரக் கணிப்பு தவறலாம்`} — F&O & டிப்ஸ் தவிர்க்கவும்.`
        : `சந்தை ஏற்றத்தில் அதிக நம்பிக்கையுடன் ஒழுக்கமின்றி முதலீடு செய்தால் இறக்கத்தில் இழப்பு வரலாம்.`;
    } else if (def.h === 8) {
      positiveEn = `Supports insurance protection, provident/retirement lock-in corpus, and research into undervalued assets.`;
      positiveTa = `காப்பீட்டுப் பாதுகாப்பு, ஓய்வூதிய/PF நீண்டகால நிதி மற்றும் ஆழமான முதலீட்டு ஆய்விற்கு உதவும்.`;
      negativeEn = hasMalefic || bindus >= 29
        ? `${hasMalefic ? `${malNamesEn} in 8H brings abrupt market shocks & hidden liabilities` : `High ${bindus} SAV amplifies volatility`} — strictly avoid margin/leverage and maintain 6-month emergency cash.`
        : `Unexpected medical/repair expenses can force premature withdrawal from equity if emergency cash is missing.`;
      negativeTa = hasMalefic || bindus >= 29
        ? `${hasMalefic ? `8-ல் ${malNamesTa} திடீர் சந்தை அதிர்ச்சி & எதிர்பாராத இழப்பைத் தரும்` : `${bindus} பரல்கள் ஏற்ற இறக்கத்தை அதிகரிக்கும்`} — கடன் வர்த்தகம் தவிர்த்து 6 மாத அவசர நிதி வைக்கவும்.`
        : `அவசர நிதி இல்லாவிட்டால் திடீர் செலவிற்காக நஷ்டத்தில் பங்குகளை விற்க நேரிடலாம்.`;
    } else if (def.h === 9) {
      positiveEn = bindus >= 28 || lordDig >= 74
        ? `Strong 9th Fortune (${bindus} SAV, ${lordNameEn} ${lordPlanet?.dignityEn || ''}) supports multi-year SIP & mutual fund luck.`
        : `Patient 5+ year holding periods gradually activate 9H compounding support.`;
      positiveTa = bindus >= 28 || lordDig >= 74
        ? `வலுவான 9-ம் பாக்கியம் (${bindus} பரல்கள், ${lordNameTa}) நீண்டகால SIP & மியூச்சுவல் ஃபண்ட் வளர்ச்சியைத் தரும்.`
        : `5+ ஆண்டு பொறுமையான முதலீடு 9-ம் வீட்டு அதிர்ஷ்டத்தைப் படிப்படியாகத் தூண்டும்.`;
      negativeEn = bindus < 26 || lordInDusthana || lordDig < 50
        ? `${bindus < 26 ? `Lower ${bindus} SAV means luck alone won't rescue bad entries` : `9th Lord (${lordNameEn}) under pressure in ${lordHouse}H`} — rely strictly on fundamentals, not chance.`
        : `Short-term impatience (exiting funds in < 2 years) cancels 9H long-horizon fortune benefits.`;
      negativeTa = bindus < 26 || lordInDusthana || lordDig < 50
        ? `${bindus < 26 ? `${bindus} குறைந்த பரல்கள் — அதிர்ஷ்டத்தை மட்டும் நம்பாமல் வலுவான அடிப்படை ஆய்வு அவசியம்` : `9-ம் அதிபதி ${lordNameTa} அழுத்தத்தில் உள்ளார்`} — தவறான அவசர நுழைவு நஷ்டம் தரும்.`
        : `2 ஆண்டுகளுக்குள் அவசரமாக முதலீட்டை எடுத்தால் 9-ம் வீட்டுக் கூட்டு வளர்ச்சிப் பலன் கிடைக்காது.`;
    } else if (def.h === 11) {
      positiveEn = bindus >= 30
        ? `High ${bindus} SAV in 11th Gains house signals strong ROI, dividend flow, and net-worth scaling.`
        : `${bindus} SAV supports steady realized gains when paired with disciplined profit-booking.`;
      positiveTa = bindus >= 30
        ? `11-ம் லாப வீட்டில் உயர்ந்த ${bindus} பரல்கள் சிறந்த ROI, டிவிடெண்ட் & செல்வ வளர்ச்சியைத் தரும்.`
        : `${bindus} பரல்கள் ஒழுங்கான லாபப் பதிவோடு சீரான வருமான வளர்ச்சி தரும்.`;
      negativeEn = lordInDusthana || lordDig < 50 || bindus < 27
        ? `${lordInDusthana ? `11th Lord in ${lordHouse}H delays profit realization or leaks gains into expenses` : bindus < 27 ? `Lower ${bindus} SAV caps rapid windfalls` : `Weak 11th Lord (${lordNameEn}) reduces margin`} — avoid greedy over-leverage.`
        : `Paper profits can evaporate quickly if you fail to rebalance overweight winners periodically.`;
      negativeTa = lordInDusthana || lordDig < 50 || bindus < 27
        ? `${lordInDusthana ? `11-ம் அதிபதி ${lordHouse}-ம் வீட்டில் உள்ளதால் லாபம் தாமதமாகலாம் அல்லது செலவில் கரையலாம்` : bindus < 27 ? `${bindus} குறைந்த பரல்கள் விரைவு லாபத்தைக் குறைக்கும்` : `11-ம் அதிபதி பலவீனம்`} — பேராசை தவிர்க்கவும்.`
        : `உயர்ந்த பங்குகளை அவ்வப்போது சீரமைக்கத் (Rebalance) தவறினால் காகித லாபம் குறையலாம்.`;
    } else {
      // 12H
      positiveEn = `Channeling 12H energy into global ETFs, tax-saving ELSS/PPF & goal-locked investments turns outflow into wealth.`;
      positiveTa = `12-ம் வீட்டு ஆற்றலை சர்வதேச ETF, வரி சேமிப்பு ELSS/PPF & இலக்கு முதலீடுகளில் திருப்பினால் விரயம் சொத்தாகும்.`;
      negativeEn = bindus >= 28 || hasMalefic
        ? `${bindus >= 28 ? `Elevated ${bindus} SAV in 12H increases impulsive spending & capital drain` : `${malNamesEn} in 12H brings hidden losses/charges`} — cap discretionary spending strictly.`
        : `Hidden brokerage, high expense-ratio regular funds, or impulse shopping can quietly erode compounding.`;
      negativeTa = bindus >= 28 || hasMalefic
        ? `${bindus >= 28 ? `12-ல் உயர்ந்த ${bindus} பரல்கள் திட்டமிடாத செலவு & பண விரயத்தை அதிகரிக்கும்` : `12-ல் ${malNamesTa} மறைமுக நஷ்டம் தரும்`} — செலவுக் கட்டுப்பாடு அவசியம்.`
        : `அதிக கமிஷன் கொண்ட திட்டங்கள் மற்றும் திட்டமிடாத செலவுகள் கூட்டு வளர்ச்சியைக் குறைக்கும்.`;
    }

    return {
      ...def,
      rasiIdx,
      rasiEn: RASHIS[rasiIdx]?.en || '---',
      rasiTa: RASHIS[rasiIdx]?.ta || '---',
      lordId,
      lordEn: lordNameEn,
      lordTa: lordNameTa,
      lordHouse,
      lordSignEn: RASHIS[lordPlanet?.rasi]?.en || '---',
      lordSignTa: RASHIS[lordPlanet?.rasi]?.ta || '---',
      dignityEn: lordPlanet?.dignityEn || 'Neutral',
      dignityTa: lordPlanet?.dignityTa || 'சமம்',
      occupants,
      bindus,
      strength,
      hasBenefic,
      hasMalefic,
      positiveEn,
      positiveTa,
      negativeEn,
      negativeTa,
    };
  });

  const h2 = houseAnalysis.find((x) => x.h === 2);
  const h5 = houseAnalysis.find((x) => x.h === 5);
  const h8 = houseAnalysis.find((x) => x.h === 8);
  const h9 = houseAnalysis.find((x) => x.h === 9);
  const h11 = houseAnalysis.find((x) => x.h === 11);
  const h12 = houseAnalysis.find((x) => x.h === 12);

  // 4th house (Fixed Assets / Property)
  const h4Rasi = houseRasi(4);
  const h4Lord = SIGN_LORDS[h4Rasi];
  const h4Bindus = getSavBindus(h4Rasi);
  const h4Strength = Math.round(Math.min(98, Math.max(28, dignityScore(byId[h4Lord]) * 0.58 + (h4Bindus / 35) * 40)));

  // 2. D1, D2 Hora & D4 Chaturthamsa (Guaranteed Non-Empty + Full Positive & Negative Readings)
  const d1Boxes = ensureVargaChartBoxes(horoscope.charts?.D1, planets, 1);
  const d2Boxes = ensureVargaChartBoxes(horoscope.charts?.D2, planets, 2);
  const d4Boxes = ensureVargaChartBoxes(horoscope.charts?.D4, planets, 4);

  let d2LagnaRasi = 4;
  let sunHoraCount = 0;
  let moonHoraCount = 0;
  let beneficsInMoonHora = 0;
  let beneficsInSunHora = 0;
  let maleficsInMoonHora = 0;
  let maleficsInSunHora = 0;
  const sunHoraPlanets = [];
  const moonHoraPlanets = [];
  d2Boxes.forEach((box) => {
    (box.occupants || []).forEach((occ) => {
      const pid = typeof occ === 'string' ? occ : occ.id;
      if (pid === 'lagna') {
        d2LagnaRasi = box.rasi;
      } else if (pid && pid !== 'mandi') {
        if (box.rasi === 4) {
          sunHoraCount += 1;
          sunHoraPlanets.push(pid);
          if (['jupiter', 'venus', 'mercury', 'sun', 'mars'].includes(pid)) beneficsInSunHora += 1;
          if (['saturn', 'rahu', 'ketu'].includes(pid)) maleficsInSunHora += 1;
        } else if (box.rasi === 3) {
          moonHoraCount += 1;
          moonHoraPlanets.push(pid);
          if (['jupiter', 'venus', 'mercury', 'moon'].includes(pid)) beneficsInMoonHora += 1;
          if (['saturn', 'mars', 'rahu', 'ketu'].includes(pid)) maleficsInMoonHora += 1;
        }
      }
    });
  });

  const d2Score = Math.min(96, Math.max(40, Math.round(
    55 + (beneficsInMoonHora + beneficsInSunHora) * 6 - (maleficsInMoonHora + maleficsInSunHora) * 2
  )));
  const d2PositiveEn = moonHoraCount > sunHoraCount
    ? `Moon Hora Dominant (Cancer: ${moonHoraCount} vs Leo: ${sunHoraCount}) — Natural ease for compounding SIPs, passive dividends & steady reserves.`
    : sunHoraCount > moonHoraCount
    ? `Sun Hora Dominant (Leo: ${sunHoraCount} vs Cancer: ${moonHoraCount}) — Strong self-earned wealth drive, direct equity ownership & gold reserves.`
    : `Balanced Sun–Moon Hora (${sunHoraCount} / ${moonHoraCount}) — Healthy mix of active earning and passive compounding.`;
  const d2PositiveTa = moonHoraCount > sunHoraCount
    ? `சந்திர ஹோரை ஆதிக்கம் (கடகம்: ${moonHoraCount} vs சிம்மம்: ${sunHoraCount}) — தொடர் SIP, டிவிடெண்ட் & நிலையான கூட்டு வளர்ச்சிக்குச் சாதகம்.`
    : sunHoraCount > moonHoraCount
    ? `சூரிய ஹோரை ஆதிக்கம் (சிம்மம்: ${sunHoraCount} vs கடகம்: ${moonHoraCount}) — சுய உழைப்பு, நேரடி பங்கு & தங்கச் சேமிப்பு பலம் தரும்.`
    : `சூரிய–சந்திர சம ஹோரை (${sunHoraCount} / ${moonHoraCount}) — நேரடி வருமானமும் கூட்டு வளர்ச்சியும் சமமாகக் கைகொடுக்கும்.`;

  const d2NegativeEn = (maleficsInMoonHora >= 2 || maleficsInSunHora >= 2)
    ? `${maleficsInMoonHora >= maleficsInSunHora ? 'Malefic load in Moon Hora (Cancer)' : 'Malefic load in Sun Hora (Leo)'} can trigger emotional spending, delayed liquidity, or sharp cash-flow cycles — avoid shortcuts.`
    : `Classical D2 places planets only in Leo & Cancer (other 10 signs stay empty); guard against uneven savings discipline during tough transit phases.`;
  const d2NegativeTa = (maleficsInMoonHora >= 2 || maleficsInSunHora >= 2)
    ? `${maleficsInMoonHora >= maleficsInSunHora ? 'சந்திர ஹோரையில் அசுப கிரக அழுத்தம்' : 'சூரிய ஹோரையில் அசுப கிரக அழுத்தம்'} தாமதமான பணப்புழக்கம் & செலவு அழுத்தத்தைத் தரலாம் — குறுக்குவழிகளைத் தவிர்க்கவும்.`
    : `பாரம்பரிய D2 ஹோரையில் கடகம்–சிம்மத்தில் மட்டுமே கிரகங்கள் அமரும்; சோதனைக் காலங்களில் சேமிப்பு ஒழுங்கைத் தவறவிடாதீர்கள்.`;

  // Deep D4 Chaturthamsa reading (Lagna, 4H occupants, 4th Lord placement, conjunctions — Positives & Negatives!)
  let d4LagnaRasi = lagnaRasi;
  const d4PlanetRasi = {};
  const d4OccupantsByRasi = {};
  d4Boxes.forEach((box) => {
    const occList = [];
    (box.occupants || []).forEach((occ) => {
      const pid = typeof occ === 'string' ? occ : occ.id;
      if (!pid) return;
      if (pid === 'lagna') d4LagnaRasi = box.rasi;
      else {
        d4PlanetRasi[pid] = box.rasi;
        occList.push(pid);
      }
    });
    d4OccupantsByRasi[box.rasi] = occList;
  });
  const d4House4Rasi = (d4LagnaRasi + 3) % 12;
  const d4House4Lord = SIGN_LORDS[d4House4Rasi];
  const d4House4Occupants = (d4OccupantsByRasi[d4House4Rasi] || []).filter((id) => id !== 'mandi');
  const d4Lord4Rasi = d4PlanetRasi[d4House4Lord];
  const d4Lord4House = typeof d4Lord4Rasi === 'number' ? (((d4Lord4Rasi - d4LagnaRasi + 12) % 12) + 1) : 1;
  const d4Lord4CoPlanets = typeof d4Lord4Rasi === 'number'
    ? (d4OccupantsByRasi[d4Lord4Rasi] || []).filter((id) => id !== d4House4Lord && id !== 'mandi')
    : [];
  const d4Lord4WithMalefic = d4Lord4CoPlanets.some((id) => ['rahu', 'ketu', 'saturn', 'mars'].includes(id));
  const d4House4HasMalefic = d4House4Occupants.some((id) => ['rahu', 'ketu', 'saturn', 'mars'].includes(id));
  const d4Lord4InDusthana = [6, 8, 12].includes(d4Lord4House);
  const d4AssetStrength = Math.round(Math.min(96, Math.max(30,
    (h4Strength * 0.55) +
    (dignityScore(byId[d4House4Lord]) * 0.35) +
    ([1, 2, 4, 5, 9, 10, 11].includes(d4Lord4House) ? 8 : 0) -
    (d4Lord4InDusthana ? 12 : 0) -
    (d4Lord4WithMalefic ? 8 : 0) -
    (d4House4HasMalefic ? 8 : 0)
  )));

  const d4OccEn = d4House4Occupants.map((id) => PLANET_NAMES[id]?.en || id).join(', ');
  const d4OccTa = d4House4Occupants.map((id) => PLANET_NAMES[id]?.ta || id).join(', ');
  const d4Lord4SignEn = typeof d4Lord4Rasi === 'number' ? RASHIS[d4Lord4Rasi]?.en : '---';
  const d4Lord4SignTa = typeof d4Lord4Rasi === 'number' ? RASHIS[d4Lord4Rasi]?.ta : '---';
  const d4PositiveEn = d4House4Occupants.length === 0
    ? `D4 Lagna in ${RASHIS[d4LagnaRasi]?.en} • 4H (${RASHIS[d4House4Rasi]?.en}) is unoccupied, so 4th Lord ${PLANET_NAMES[d4House4Lord]?.en} in D4 ${d4Lord4House}H (${d4Lord4SignEn}) governs fixed-asset growth — supports long-term home/land equity when bought cleanly.`
    : `D4 Lagna in ${RASHIS[d4LagnaRasi]?.en} • 4H (${RASHIS[d4House4Rasi]?.en}) holds ${d4OccEn}; 4th Lord ${PLANET_NAMES[d4House4Lord]?.en} sits in D4 ${d4Lord4House}H (${d4Lord4SignEn}) — supports long-term home/land equity when bought cleanly.`;
  const d4PositiveTa = d4House4Occupants.length === 0
    ? `D4 லக்னம்: ${RASHIS[d4LagnaRasi]?.ta} • 4-ம் வீடு (${RASHIS[d4House4Rasi]?.ta}) காலியாக இருப்பதால் 4-ம் அதிபதி ${PLANET_NAMES[d4House4Lord]?.ta} D4 ${d4Lord4House}-ம் வீட்டில் (${d4Lord4SignTa}) சொத்துப் பலனைத் தீர்மானிப்பார் — முறையான ஆவணத்துடன் நீண்டகால சொத்து சேர்க்கை உண்டு.`
    : `D4 லக்னம்: ${RASHIS[d4LagnaRasi]?.ta} • 4-ம் வீட்டில் (${RASHIS[d4House4Rasi]?.ta}) ${d4OccTa} அமர்ந்துள்ளார்; 4-ம் அதிபதி ${PLANET_NAMES[d4House4Lord]?.ta} D4 ${d4Lord4House}-ம் வீட்டில் (${d4Lord4SignTa}) உள்ளார் — முறையான ஆவணத்துடன் நீண்டகால சொத்து சேர்க்கை உண்டு.`;

  const d4NegativeEn = d4Lord4WithMalefic || d4House4HasMalefic || d4Lord4InDusthana
    ? `${d4Lord4WithMalefic ? `D4 4th Lord (${PLANET_NAMES[d4House4Lord]?.en}) is conjunct ${d4Lord4CoPlanets.map((id) => PLANET_NAMES[id]?.en || id).join('/')} — watch out for hidden legal clauses, title delays, or overpaying` : d4House4HasMalefic ? `Malefic pressure in D4 4H (${d4House4Occupants.map((id) => PLANET_NAMES[id]?.en || id).join(', ')}) can cause property disputes or repair overheads` : `D4 4th Lord in ${d4Lord4House}H signals heavy EMI/maintenance drag`} — audit documents & keep home EMI ≤ 30% of income.`
    : `Real estate ties up large illiquid capital — avoid stretching emergency cash or taking high-interest top-up loans for property.`;
  const d4NegativeTa = d4Lord4WithMalefic || d4House4HasMalefic || d4Lord4InDusthana
    ? `${d4Lord4WithMalefic ? `D4 4-ம் அதிபதி (${PLANET_NAMES[d4House4Lord]?.ta}) உடன் ${d4Lord4CoPlanets.map((id) => PLANET_NAMES[id]?.ta || id).join('/')} சேர்க்கை — மறைமுக ஆவணச் சிக்கல், தாமதம் அல்லது அதிக விலை கொடுக்க நேரிடலாம்` : d4House4HasMalefic ? `D4 4-ம் வீட்டில் அசுப அழுத்தம் — சொத்துப் பராமரிப்புச் செலவு அல்லது வழக்கு கவனம் தேவை` : `D4 4-ம் அதிபதி ${d4Lord4House}-ம் வீட்டில் — அதிக EMI சுமை ஏற்படலாம்`} — சட்ட சரிபார்ப்பு அவசியம்.`
    : `சொத்து முதலீட்டில் பணம் நீண்டகாலம் முடங்கும் — அவசர நிதியைக் காலி செய்து அதிக கடனில் சொத்து வாங்க வேண்டாம்.`;

  // D1 Rasi Summary (Positives & Negatives)
  const d1PositiveEn = `D1 Wealth Axis: 2H (${h2.bindus} SAV), 5H (${h5.bindus} SAV), 9H (${h9.bindus} SAV) & 11H (${h11.bindus} SAV) highlight ${h11.bindus >= 30 ? 'strong profit realization' : 'steady compounding capacity'}.`;
  const d1PositiveTa = `D1 தன அச்சு: 2H (${h2.bindus}), 5H (${h5.bindus}), 9H (${h9.bindus}) & 11H (${h11.bindus} பரல்கள்) ${h11.bindus >= 30 ? 'வலுவான லாபத் திறனைக்' : 'சீரான சேமிப்பு வளர்ச்சியைக்'} காட்டுகின்றன.`;
  const weakestHouse = [...houseAnalysis].filter((x) => [2, 5, 9, 11].includes(x.h)).sort((a, b) => a.strength - b.strength)[0];
  const d1NegativeEn = `Weakest wealth link in D1 is ${weakestHouse.h}H (${weakestHouse.rasiEn}, ${weakestHouse.bindus} SAV, ${weakestHouse.strength}%)${h12.bindus >= h11.bindus ? ` + high 12H outflow (${h12.bindus} SAV)` : ''} — requires disciplined guardrails.`;
  const d1NegativeTa = `D1-ல் பலவீனமான தன வீடு ${weakestHouse.h}-ம் பாவம் (${weakestHouse.rasiTa}, ${weakestHouse.bindus} பரல்கள், ${weakestHouse.strength}%)${h12.bindus >= h11.bindus ? ` + 12-ம் விரய அழுத்தம் (${h12.bindus})` : ''} — இதில் கூடுதல் கவனம் அவசியம்.`;

  // Indu Lagna & Yogi Planet
  const induRasi = computeInduLagnaRasi(lagnaRasi, moonRasi);
  const induLord = SIGN_LORDS[induRasi];
  const induOccupants = planets.filter((p) => p.id !== 'lagna' && p.id !== 'mandi' && p.rasi === induRasi);
  const induBenefics = induOccupants.filter((p) => ['jupiter', 'venus', 'mercury', 'moon'].includes(p.id));

  const sunLon = byId.sun?.longitude ?? 0;
  const moonLon = byId.moon?.longitude ?? 0;
  const yogiLon = norm360(sunLon + moonLon + 93 + 20 / 60);
  const yogiNakIdx = Math.floor(yogiLon / (360 / 27)) % 27;
  const NAK_LORDS = ['ketu', 'venus', 'sun', 'moon', 'mars', 'rahu', 'jupiter', 'saturn', 'mercury'];
  const yogiPlanetId = NAK_LORDS[yogiNakIdx % 9];

  // Key planetary strengths & classical negative yoga checks
  const jupStr = planetStrength('jupiter');
  const mercStr = planetStrength('mercury');
  const venStr = planetStrength('venus');
  const sunStr = planetStrength('sun');
  const moonStr = planetStrength('moon');
  const marsStr = planetStrength('mars');
  const satStr = planetStrength('saturn');
  const rahuHouse = byId.rahu ? houseOfRasi(byId.rahu.rasi) : 0;
  const moonHouse = byId.moon ? houseOfRasi(byId.moon.rasi) : 1;
  const rahuWithMoon = Boolean(byId.rahu && byId.moon && byId.rahu.rasi === byId.moon.rasi);
  const ketuIn5 = h5.occupants.some((p) => p.id === 'ketu');
  const rahuIn5 = h5.occupants.some((p) => p.id === 'rahu');
  const satIn5 = h5.occupants.some((p) => p.id === 'saturn');
  const h5Afflicted = ketuIn5 || satIn5 || [6, 8, 12].includes(h5.lordHouse) || h5.bindus < 25;

  // Kemadruma check (no planets other than Sun/Rahu/Ketu in 2nd or 12th from Moon)
  const realPlanetsNoNodes = planets.filter((p) => ['mars', 'mercury', 'jupiter', 'venus', 'saturn'].includes(p.id));
  const moon2Rasi = (moonRasi + 1) % 12;
  const moon12Rasi = (moonRasi + 11) % 12;
  const hasMoonFlank = realPlanetsNoNodes.some((p) => p.rasi === moon2Rasi || p.rasi === moon12Rasi);
  const hasMoonConj = realPlanetsNoNodes.some((p) => p.rasi === moonRasi);
  const isKemadruma = !hasMoonFlank && !hasMoonConj;

  // Sakata Yoga check (Jupiter in 6th or 8th from Moon)
  const jupFromMoon = byId.jupiter ? (((byId.jupiter.rasi - moonRasi + 12) % 12) + 1) : 1;
  const isSakata = jupFromMoon === 6 || jupFromMoon === 8;

  // 3. Overall Wealth & Investment Readiness Index
  const overallScore = Math.min(97, Math.max(36, Math.round(
    h2.strength * 0.20 +
    h11.strength * 0.22 +
    h9.strength * 0.16 +
    h5.strength * 0.14 +
    jupStr * 0.14 +
    d2Score * 0.14 +
    (induBenefics.length > 0 ? 4 : 0) -
    (isKemadruma ? 4 : 0) -
    (isSakata ? 3 : 0)
  )));

  // 4. 6-Instrument Investment Suitability Matrix (Each with BOTH Positive + Negative!)
  const mfSipScore = Math.min(97, Math.max(46, Math.round(
    jupStr * 0.30 + h9.strength * 0.28 + h11.strength * 0.24 + h2.strength * 0.18 + (moonHoraCount >= sunHoraCount ? 3 : 0)
  )));

  const longTermEquityScore = Math.min(96, Math.max(38, Math.round(
    mercStr * 0.26 + h5.strength * 0.28 + h11.strength * 0.26 + h9.strength * 0.20 - (ketuIn5 ? 6 : 0)
  )));

  let tradingRaw =
    h5.strength * 0.34 +
    mercStr * 0.24 +
    h11.strength * 0.22 +
    moonStr * 0.20 +
    ([3, 5, 11].includes(rahuHouse) && !rahuWithMoon ? 6 : 0) -
    (h5Afflicted ? 18 : 0) -
    (rahuWithMoon ? 16 : 0) -
    (h12.bindus >= h11.bindus ? 10 : 0) -
    ([6, 8, 12].includes(moonHouse) ? 8 : 0);
  const shortTermTradingScore = Math.min(86, Math.max(18, Math.round(tradingRaw)));

  const goldSgbScore = Math.min(97, Math.max(50, Math.round(
    sunStr * 0.25 + jupStr * 0.30 + venStr * 0.20 + h2.strength * 0.25
  )));

  const fdDebtScore = Math.min(96, Math.max(52, Math.round(
    satStr * 0.30 + h2.strength * 0.35 + moonStr * 0.20 + (h11.bindus >= 28 ? 12 : 7)
  )));

  const realEstateScore = Math.min(97, Math.max(36, Math.round(
    marsStr * 0.30 + h4Strength * 0.35 + d4AssetStrength * 0.25 + h2.strength * 0.10
  )));

  const classifyTier = (score, isTrading = false) => {
    if (isTrading) {
      if (score >= 74) return { id: 'good', en: 'Selective Only (Strict Stop-Loss)', ta: 'கவனத்துடன் மட்டும் (Stop-Loss அவசியம்)' };
      if (score >= 55) return { id: 'moderate', en: 'Moderate Swing Only (Avoid F&O)', ta: 'மிதமானது (F&O தவிர்க்கவும்)' };
      return { id: 'caution', en: 'High Risk — Avoid Intraday / F&O', ta: 'அதிக ஆபத்து — இன்ட்ராடே / F&O தவிர்க்கவும்' };
    }
    if (score >= 75) return { id: 'good', en: 'Highly Recommended', ta: 'மிகவும் பரிந்துரைக்கப்படுகிறது' };
    if (score >= 58) return { id: 'moderate', en: 'Moderate / Balanced', ta: 'மிதமான / சமநிலைத் தேர்வு' };
    return { id: 'caution', en: 'Caution / Keep Small Share', ta: 'கவனம் / குறைந்த அளவு மட்டும்' };
  };

  const instruments = [
    {
      id: 'mf_sip',
      score: mfSipScore,
      tier: classifyTier(mfSipScore),
      titleEn: 'Mutual Funds, SIPs & Index Funds',
      titleTa: 'மியூச்சுவல் ஃபண்ட், SIP & இன்டெக்ஸ் ஃபண்ட்',
      driversEn: `Jupiter (${jupStr}%) • 9H (${h9.strength}%) • 11H (${h11.bindus} SAV)`,
      driversTa: `குரு (${jupStr}%) • 9H (${h9.strength}%) • 11H (${h11.bindus} பரல்கள்)`,
      reasonEn: mfSipScore >= 75
        ? 'Strong Jupiter + 9H/11H alignment rewards automated monthly SIPs in Large-Cap, Index & Flexi-Cap funds.'
        : 'Monthly SIP rupee-cost averaging cushions volatility and builds steady wealth.',
      reasonTa: mfSipScore >= 75
        ? 'குரு & 9/11 வீடுகளின் பலம் லார்ஜ்-கேப் / இன்டெக்ஸ் மாதாந்திர SIP-ல் சிறந்த கூட்டு வளர்ச்சி தரும்.'
        : 'மாதாந்திர SIP சந்தை ஏற்ற இறக்கத்தைச் சமப்படுத்தி நிலையான செல்வம் உருவாக்கும்.',
      negativeEn: h9.bindus < 26 || isSakata
        ? `Lower 9H (${h9.bindus} SAV)${isSakata ? ' / Sakata cycles' : ''} — pausing SIPs during 10–20% market dips or chasing thematic small-caps can cause poor returns.`
        : `Avoid overlapping 8–10 funds, high-commission regular plans, or redeeming equity funds in under 5 years.`,
      negativeTa: h9.bindus < 26 || isSakata
        ? `9-ம் வீட்டு அழுத்தம் (${h9.bindus} பரல்கள்) — சந்தை இறக்கத்தில் SIP நிறுத்தினால் அல்லது தீமேட்டிக் ஸ்மால்-கேப்பில் போட்டால் நஷ்டம் வரலாம்.`
        : `அதிக கமிஷன் ரெகுலர் பிளான்கள் மற்றும் 5 ஆண்டுகளுக்குள் அவசரமாகப் பணத்தை எடுப்பதைத் தவிர்க்கவும்.`,
    },
    {
      id: 'equity_delivery',
      score: longTermEquityScore,
      tier: classifyTier(longTermEquityScore),
      titleEn: 'Long-Term Equity / Delivery Shares',
      titleTa: 'நீண்டகால பங்கு முதலீடு (Delivery Shares)',
      driversEn: `Mercury (${mercStr}%) • 5H (${h5.strength}%) • 11H (${h11.strength}%)`,
      driversTa: `புதன் (${mercStr}%) • 5H (${h5.strength}%) • 11H (${h11.strength}%)`,
      reasonEn: longTermEquityScore >= 72
        ? 'Strong 5th–11th axis & Mercury support holding fundamental blue-chip leaders for 3–7+ years.'
        : 'Selective blue-chip delivery shares work when kept strictly diversified alongside Mutual Funds.',
      reasonTa: longTermEquityScore >= 72
        ? '5–11 வீடுகள் & புதன் பலம் தரமான முன்னணி நிறுவனப் பங்குகளை 3–7+ ஆண்டுகள் வைத்திருக்கச் சாதகம்.'
        : 'மியூச்சுவல் ஃபண்டுடன் இணைத்து முன்னணி நிறுவனப் பங்குகளில் மட்டும் சிறிய அளவில் முதலீடு செய்யலாம்.',
      negativeEn: mercStr < 55 || h5Afflicted
        ? `${mercStr < 55 ? `Weaker Mercury (${mercStr}%)` : '5th House pressure'} increases risk of misjudging balance sheets or holding falling losers too long — avoid concentrated single-stock bets.`
        : `Single-stock risk can cause 30–50% drawdowns if a company's earnings deteriorate — cap any single stock at ≤ 8–10%.`,
      negativeTa: mercStr < 55 || h5Afflicted
        ? `${mercStr < 55 ? `புதன் பலவீனம் (${mercStr}%)` : '5-ம் வீட்டு அழுத்தம்'} தவறான நிறுவனத் தேர்வு அல்லது நஷ்டப் பங்கை நீண்டகாலம் பிடித்து வைத்திருக்கும் அபாயம் தரும்.`
        : `ஒரே நிறுவனப் பங்கில் அதிக தொகை போட்டால் 30–50% வீழ்ச்சி அபாயம் உண்டு — ஒரு பங்கில் ≤ 8–10% மட்டுமே வைக்கவும்.`,
    },
    {
      id: 'short_term_trading',
      score: shortTermTradingScore,
      tier: classifyTier(shortTermTradingScore, true),
      titleEn: 'Short-Term Trading, Intraday & F&O',
      titleTa: 'குறுகிய கால டிரேடிங், இன்ட்ராடே & F&O',
      driversEn: `5H (${h5.bindus} SAV) • 8H (${h8.bindus} SAV) • Moon (${moonStr}%)`,
      driversTa: `5H (${h5.bindus} பரல்) • 8H (${h8.bindus} பரல்) • சந்திரன் (${moonStr}%)`,
      reasonEn: shortTermTradingScore >= 74
        ? 'Sharp Mercury + 5H/11H alignment allows disciplined positional/swing trades with small risk capital.'
        : 'Best kept minimal or as paper/learning observation while core wealth compounds in delivery & SIPs.',
      reasonTa: shortTermTradingScore >= 74
        ? 'புதன் & 5/11 பலம் கட்டுப்படுத்தப்பட்ட ஸ்விங் டிரேடிங்கிற்குச் சிறிய மூலதனத்துடன் மட்டும் உதவும்.'
        : 'முதன்மை செல்வத்தை SIP & நீண்டகால பங்கில் வைத்து, டிரேடிங்கைத் தவிர்ப்பதே சிறந்தது.',
      negativeEn: shortTermTradingScore < 55
        ? `HIGH LOSS RISK: ${rahuWithMoon ? 'Moon–Rahu emotional swings' : h5Afflicted ? '5th House affliction' : '8H/12H capital drain'} makes Intraday & F&O highly prone to capital wipeout — strictly avoid leverage.`
        : `Even with moderate skill, F&O expiry decay, overnight gaps & brokerage/STT erode capital rapidly — never trade on margin or borrowed funds.`,
      negativeTa: shortTermTradingScore < 55
        ? `அதிக நஷ்ட அபாயம்: ${rahuWithMoon ? 'சந்திரன்–ராகு பதற்றம்' : h5Afflicted ? '5-ம் வீட்டு தோஷம்' : '8/12-ம் வீட்டு பண இழப்பு'} உள்ளதால் இன்ட்ராடே & F&O மூலதனத்தை அழிக்கலாம் — கண்டிப்பாகத் தவிர்க்கவும்.`
        : `F&O காலாவதி இழப்பு, இரவு சந்தை இடைவெளி & தரகுச் செலவுகள் லாபத்தைக் குறைக்கும் — கடன் வாங்கி டிரேடிங் செய்யாதீர்கள்.`,
    },
    {
      id: 'gold_sgb',
      score: goldSgbScore,
      tier: classifyTier(goldSgbScore),
      titleEn: 'Gold, Silver & Sovereign Gold Bonds (SGB)',
      titleTa: 'தங்கம், வெள்ளி & அரசு தங்கப் பத்திரம் (SGB)',
      driversEn: `Sun (${sunStr}%) • Jupiter (${jupStr}%) • Venus (${venStr}%) • 2H (${h2.bindus} SAV)`,
      driversTa: `சூரியன் (${sunStr}%) • குரு (${jupStr}%) • சுக்கிரன் (${venStr}%) • 2H (${h2.bindus} பரல்)`,
      reasonEn: goldSgbScore >= 75
        ? 'Strong Sun–Jupiter–2H synergy makes Gold ETFs / SGB an excellent crisis hedge and auspicious wealth reserve.'
        : 'Acts as a reliable inflation shield and balances equity market downturns.',
      reasonTa: goldSgbScore >= 75
        ? 'சூரியன்–குரு–2-ம் வீட்டு பலம் தங்க ETF & SGB-ல் சிறந்த பாதுகாப்பும் மதிப்பு உயர்வும் தரும்.'
        : 'பணவீக்கப் பாதுகாப்பிற்கும் பங்குச் சந்தை இறக்கத்தைச் சமப்படுத்தவும் உதவும்.',
      negativeEn: 'Physical gold jewellery loses 10–20% in making charges/GST, and gold alone can stay flat for multi-year stretches — cap at 10–20% via ETF/SGB.',
      negativeTa: 'ஆபரணத் தங்கத்தில் செய்கூலி/சேதாரம் & GST 10–20% இழப்பு வரும்; தங்கம் மட்டுமே நீண்டகாலம் உயராமல் இருக்கலாம் — ETF/SGB வழியே 10–20% மட்டும் வைக்கவும்.',
    },
    {
      id: 'fd_debt',
      score: fdDebtScore,
      tier: classifyTier(fdDebtScore),
      titleEn: 'Fixed Deposits, Bonds, PPF & Debt Funds',
      titleTa: 'பிக்சட் டெபாசிட் (FD), PPF, அரசுப் பத்திரம் & டெப்ட் ஃபண்ட்',
      driversEn: `Saturn (${satStr}%) • 2H (${h2.strength}%) • Moon (${moonStr}%)`,
      driversTa: `சனி (${satStr}%) • 2H (${h2.strength}%) • சந்திரன் (${moonStr}%)`,
      reasonEn: 'Protects principal, provides 6-month emergency liquidity, and stabilizes cash-flow during tough Dasha/Sade Sati periods.',
      reasonTa: 'அசல் தொகைப் பாதுகாப்பு, 6 மாத அவசர நிதி & கடினமான தசா/ஏழரைச் சனி காலங்களில் மன அமைதி தரும்.',
      negativeEn: 'Post-tax FD returns often barely beat real inflation — parking > 50% of long-term wealth solely in FDs silently erodes purchasing power.',
      negativeTa: 'வரிக்குப் பிந்தைய FD வட்டி பணவீக்கத்தை மிஞ்சாது — 50%-க்கு மேல் நீண்டகாலப் பணத்தை FD-ல் மட்டும் வைத்தால் மதிப்பு குறையும்.',
    },
    {
      id: 'real_estate',
      score: realEstateScore,
      tier: classifyTier(realEstateScore),
      titleEn: 'Real Estate, Land Plots & Fixed Assets',
      titleTa: 'ரியல் எஸ்டேட், மனை & நிலையான சொத்து (D4)',
      driversEn: `Mars (${marsStr}%) • 4H (${h4Strength}%) • D4 (${d4AssetStrength}%)`,
      driversTa: `செவ்வாய் (${marsStr}%) • 4H (${h4Strength}%) • D4 (${d4AssetStrength}%)`,
      reasonEn: realEstateScore >= 74
        ? 'Strong Mars + 4H & D4 Chaturthamsa support appreciating residential/commercial land & REIT wealth.'
        : 'Steady residential asset ownership works best when bought debt-light for self-use or long holding.',
      reasonTa: realEstateScore >= 74
        ? 'செவ்வாய், 4-ம் வீடு & D4 பலம் நிலம்/வீடு சொத்து மதிப்பு உயர்விற்கு மிகச் சாதகம்.'
        : 'குறைந்த கடனுடன் சொந்த உபயோகம் அல்லது நீண்டகால சேமிப்பாக வாங்குவது நல்லது.',
      negativeEn: d4Lord4WithMalefic || d4House4HasMalefic || d4Lord4InDusthana
        ? `D4 WARNING: ${d4Lord4WithMalefic ? `D4 4th Lord with ${d4Lord4CoPlanets.map((id) => PLANET_NAMES[id]?.en || id).join('/')}` : d4House4HasMalefic ? 'Malefic in D4 4H' : `D4 4th Lord in ${d4Lord4House}H`} flags title disputes, delayed possession, or heavy EMI stress — verify legal papers strictly.`
        : 'High illiquidity, stamp-duty/registration cost (~8–10%), and slow exit if emergency cash is needed quickly.',
      negativeTa: d4Lord4WithMalefic || d4House4HasMalefic || d4Lord4InDusthana
        ? `D4 எச்சரிக்கை: சட்ட/ஆவணச் சிக்கல், கட்டுமான தாமதம் அல்லது அதிக EMI சுமை ஏற்படலாம் — முழு சட்ட சரிபார்ப்பு இன்றி அட்வான்ஸ் கொடுக்க வேண்டாம்.`
        : 'அவசரத்திற்கு உடனே விற்க முடியாது; பத்திரப்பதிவுச் செலவு (8–10%) மற்றும் பராமரிப்புச் செலவு அதிகம்.',
    },
  ].sort((a, b) => b.score - a.score);

  // Investor Archetype & Primary Vulnerability
  let archetypeEn = 'Balanced Growth & SIP Investor';
  let archetypeTa = 'சமநிலை வளர்ச்சி & SIP முதலீட்டாளர்';
  if (shortTermTradingScore >= 74 && longTermEquityScore >= 75) {
    archetypeEn = 'Calculated Equity & Market Strategist';
    archetypeTa = 'கணக்கிடப்பட்ட பங்குச் சந்தை வல்லுநர்';
  } else if (mfSipScore >= 76 && shortTermTradingScore < 60) {
    archetypeEn = 'Long-Term Compounding & SIP Wealth Builder';
    archetypeTa = 'நீண்டகால SIP & கூட்டு வளர்ச்சி முதலீட்டாளர்';
  } else if (realEstateScore >= 78 && realEstateScore >= mfSipScore) {
    archetypeEn = 'Fixed-Asset, Gold & Property Wealth Builder';
    archetypeTa = 'சொத்து, நிலம் & தங்கம் சார்ந்த முதலீட்டாளர்';
  } else if (shortTermTradingScore < 50 && longTermEquityScore < 62) {
    archetypeEn = 'Capital-Preservation & Safe-Yield Investor';
    archetypeTa = 'மூலதனப் பாதுகாப்பு & பாதுகாப்பான வருமான முதலீட்டாளர்';
  }

  const primaryWeaknessEn = rahuWithMoon
    ? 'Emotional FOMO & Panic Selling (Moon–Rahu)'
    : shortTermTradingScore < 50
    ? 'High Speculation / F&O Loss Risk (5H/8H/12H)'
    : h12.bindus >= h11.bindus
    ? `Expense Leakage Outpacing Gains (12H ${h12.bindus} ≥ 11H ${h11.bindus})`
    : horoscope.gocharam?.sadeSati?.isActive
    ? 'Sade Sati Volatility & Slow Liquidity'
    : d4Lord4WithMalefic || d4House4HasMalefic
    ? 'D4 Property Documentation & EMI Stress Risk'
    : `Weakest Link: ${weakestHouse.h}H (${weakestHouse.strength}%) — Avoid Over-Leverage`;
  const primaryWeaknessTa = rahuWithMoon
    ? 'உணர்ச்சிவசப்பட்ட அவசர வாங்குதல்/விற்றல் (சந்திரன்–ராகு)'
    : shortTermTradingScore < 50
    ? 'அதிக ஊக / F&O நஷ்ட அபாயம் (5H/8H/12H)'
    : h12.bindus >= h11.bindus
    ? `லாபத்தை மிஞ்சும் செலவு அழுத்தம் (12H ${h12.bindus} ≥ 11H ${h11.bindus})`
    : horoscope.gocharam?.sadeSati?.isActive
    ? 'ஏழரைச் சனி ஏற்ற இறக்கம் & தாமத பணப்புழக்கம்'
    : d4Lord4WithMalefic || d4House4HasMalefic
    ? 'D4 சொத்து ஆவண & EMI சுமை எச்சரிக்கை'
    : `கவனம் தேவை: ${weakestHouse.h}-ம் பாவம் (${weakestHouse.strength}%) — கடன் முதலீடு தவிர்க்கவும்`;

  const speculationReadiness = shortTermTradingScore >= 74
    ? { level: 'high', en: 'Selective High (Strict Stop-Loss)', ta: 'கவனத்துடன் மட்டும் (Stop-Loss)' }
    : shortTermTradingScore >= 55
    ? { level: 'moderate', en: 'Moderate (Delivery / Swing Only)', ta: 'மிதமானது (நீண்டகாலம் மட்டும்)' }
    : { level: 'low', en: 'Low — Avoid F&O & Intraday', ta: 'குறைவு — F&O & இன்ட்ராடே தவிர்க்கவும்' };

  // 5. Favorable vs. High-Risk / Caution Share Market Sectors (Strictly Disjoint)
  const driverCandidates = Array.from(
    new Set([h11.lordId, h2.lordId, h9.lordId, h5.lordId, induLord, yogiPlanetId, 'jupiter', 'mercury'].filter((id) => PLANET_FINANCE_SECTORS[id]))
  );
  const favorableSectorPlanets = driverCandidates
    .map((id) => ({ id, score: planetStrength(id), profile: PLANET_FINANCE_SECTORS[id] }))
    .sort((a, b) => b.score - a.score)
    .slice(0, 3);

  const favIdSet = new Set(favorableSectorPlanets.map((f) => f.id));
  const cautionIds = Array.from(
    new Set([h8.lordId, h12.lordId, houseLord(6), ...(rahuWithMoon ? ['rahu'] : []), ...(ketuIn5 ? ['ketu'] : []), 'rahu', 'saturn', 'mars'])
  ).filter((id) => PLANET_FINANCE_SECTORS[id] && !favIdSet.has(id));
  const cautionSectorPlanets = cautionIds
    .sort((a, b) => planetStrength(a) - planetStrength(b))
    .slice(0, 2)
    .map((id) => ({
      id,
      score: planetStrength(id),
      profile: PLANET_FINANCE_SECTORS[id],
      reasonTagEn: id === h8.lordId
        ? '8th House (Sudden Loss / Volatility) Ruler'
        : id === h12.lordId
        ? '12th House (Capital Drain / Outflow) Ruler'
        : id === houseLord(6)
        ? '6th House (Debt / Litigation) Ruler'
        : 'Lower Strength / Volatility Risk Planet',
      reasonTagTa: id === h8.lordId
        ? '8-ம் வீட்டு (திடீர் நஷ்டம் / ஏற்ற இறக்கம்) அதிபதி'
        : id === h12.lordId
        ? '12-ம் வீட்டு (பண விரயம்) அதிபதி'
        : id === houseLord(6)
        ? '6-ம் வீட்டு (கடன் / சிக்கல்) அதிபதி'
        : 'குறைந்த பலம் / ஏற்ற இறக்க கிரகம்',
    }));

  // 6A. Macro Timing — Vimshottari Dasha & Bhuktis (BOTH Positives & Risks!)
  const wealthFavLords = new Set([h2.lordId, h5.lordId, h9.lordId, h11.lordId, induLord, yogiPlanetId, 'jupiter', 'venus']);
  const wealthCautionLords = new Set([h8.lordId, h12.lordId, houseLord(6)]);
  const dashaTable = Array.isArray(horoscope.dashaTable) ? horoscope.dashaTable : [];
  const currentMdIdx = Math.max(0, dashaTable.findIndex((d) => d.isOngoingToday));
  const activeMdRow = dashaTable[currentMdIdx] || null;
  const activeMdId = String(activeMdRow?.lord?.id || '').toLowerCase();
  const rawBhuktis = Array.isArray(activeMdRow?.bhuktis) ? activeMdRow.bhuktis : [];
  const curBhIdx = Math.max(0, rawBhuktis.findIndex((b) => b.isOngoingToday || !b.isPastToday));

  const classifyDashaLord = (lordKey) => {
    const isFav = wealthFavLords.has(lordKey);
    const isCaut = wealthCautionLords.has(lordKey) && !isFav;
    const pStr = planetStrength(lordKey);
    if (isFav && pStr >= 60) return 'green';
    if (isCaut || pStr < 46) return 'red';
    return 'amber';
  };

  // Collect 6 upcoming Bhuktis — seamlessly rolling into the next Mahadasha if < 6 remain in current MD
  const combinedRawBhuktis = [];
  rawBhuktis.slice(curBhIdx).forEach((b) => {
    combinedRawBhuktis.push({
      b,
      mdNameEn: activeMdRow?.lord?.nameEn || PLANET_NAMES[activeMdId]?.en || '',
      mdNameTa: activeMdRow?.lord?.nameTa || PLANET_NAMES[activeMdId]?.ta || '',
      isNextMd: false,
    });
  });
  let nextMdCursor = currentMdIdx + 1;
  while (combinedRawBhuktis.length < 6 && nextMdCursor < dashaTable.length) {
    const nxtMd = dashaTable[nextMdCursor];
    const nxtMdId = String(nxtMd?.lord?.id || '').toLowerCase();
    const nxtBhuktis = Array.isArray(nxtMd?.bhuktis) ? nxtMd.bhuktis : [];
    for (const b of nxtBhuktis) {
      if (combinedRawBhuktis.length >= 6) break;
      combinedRawBhuktis.push({
        b,
        mdNameEn: nxtMd?.lord?.nameEn || PLANET_NAMES[nxtMdId]?.en || '',
        mdNameTa: nxtMd?.lord?.nameTa || PLANET_NAMES[nxtMdId]?.ta || '',
        isNextMd: true,
      });
    }
    nextMdCursor += 1;
  }

  const upcomingBhuktis = combinedRawBhuktis.slice(0, 6).map(({ b, mdNameEn, mdNameTa, isNextMd }) => {
    const bObj = b.bhuktiLord && typeof b.bhuktiLord === 'object' ? b.bhuktiLord : null;
    const bKey = String(bObj?.id || '').toLowerCase();
    const signal = classifyDashaLord(bKey);
    const activeAntara = Array.isArray(b.antaras) ? b.antaras.find((a) => a.isOngoingToday) : null;
    return {
      bKey,
      nameEn: bObj?.nameEn || PLANET_NAMES[bKey]?.en || '---',
      nameTa: bObj?.nameTa || PLANET_NAMES[bKey]?.ta || '---',
      mdNameEn,
      mdNameTa,
      isNextMd,
      startDate: b.startDate || '',
      endDate: b.endDate || '',
      isOngoingToday: Boolean(b.isOngoingToday),
      signal,
      activeAntaraEn: activeAntara?.antaraLord?.nameEn || '',
      activeAntaraTa: activeAntara?.antaraLord?.nameTa || '',
      activeAntaraEnd: activeAntara?.endDate || '',
      verdictEn: signal === 'green'
        ? 'Opportunity: Step up Mutual Fund SIPs, accumulate quality blue-chip equity & build long-term assets.'
        : signal === 'amber'
        ? 'Opportunity: Keep regular automated SIPs, Gold/SGB & debt balance running smoothly.'
        : 'Opportunity: Build emergency cash, FD/PPF reserves & review insurance coverage.',
      verdictTa: signal === 'green'
        ? 'வாய்ப்பு: மியூச்சுவல் ஃபண்ட் SIP உயர்வு, தரமான பங்கு & நீண்டகால சொத்து சேர்க்கைக்கு உகந்தது.'
        : signal === 'amber'
        ? 'வாய்ப்பு: வழக்கமான தானியங்கு SIP, தங்கம்/SGB & டெப்ட் சமநிலையைத் தொடரவும்.'
        : 'வாய்ப்பு: அவசர நிதி, FD/PPF பாதுகாப்பு & காப்பீட்டை வலுப்படுத்தவும்.',
      riskEn: signal === 'green'
        ? 'Watch-out: Don’t let optimism push you into over-leveraged F&O or chasing overvalued rallies.'
        : signal === 'amber'
        ? 'Watch-out: Avoid sudden large lump-sum equity entries or lending money casually.'
        : 'Negative Risk: High chance of unexpected expenses, stuck capital, or speculative loss — strictly avoid F&O & new loans.',
      riskTa: signal === 'green'
        ? 'கவனம்: நல்ல காலத்தில் அதிக உற்சாகத்தால் F&O அல்லது உச்ச விலை ஊகப் பங்குகளில் சிக்க வேண்டாம்.'
        : signal === 'amber'
        ? 'கவனம்: ஒரே நேரத்தில் பெரிய தொகை பங்கு முதலீடு & உத்தரவாதமற்ற கடன் கொடுப்பதைத் தவிர்க்கவும்.'
        : 'எதிர்மறை ஆபத்து: திடீர் செலவு, பண முடக்கம் அல்லது ஊக நஷ்டம் வரலாம் — F&O & புதிய கடன்களைத் தவிர்க்கவும்.',
    };
  });

  const activeBhukti = upcomingBhuktis.find((b) => b.isOngoingToday) || upcomingBhuktis[0] || null;
  const activeDashaSignal = (() => {
    const mdSig = classifyDashaLord(activeMdId);
    const bhSig = activeBhukti?.signal || 'amber';
    if (mdSig === 'green' && bhSig === 'green') return { id: 'green', en: 'Strong Expansion Window', ta: 'சிறந்த வளர்ச்சி & முதலீட்டுக் காலம்' };
    if (mdSig === 'red' && bhSig === 'red') return { id: 'red', en: 'Capital Preservation Mode', ta: 'மூலதனப் பாதுகாப்பு காலம்' };
    if (bhSig === 'green') return { id: 'green', en: 'Favorable Growth Phase', ta: 'சாதகமான முதலீட்டுக் காலம்' };
    if (bhSig === 'red') return { id: 'red', en: 'Caution / Defensive Phase', ta: 'கவனம் / பாதுகாப்புக் காலம்' };
    return { id: 'amber', en: 'Steady SIP Accumulation', ta: 'சீரான SIP சேமிப்புக் காலம்' };
  })();

  // 6B. Medium-Term Transit Window (BOTH Positives & Negative Pressures)
  const gocharPlanets = horoscope.gocharam?.planets || [];
  const findGochar = (id) => gocharPlanets.find((p) => p.id === id);
  const buildTransitItem = (id, gRow, goodHousesFromMoon, titleEn, titleTa) => {
    const hMoon = gRow?.houseFromMoon || 1;
    const tRasi = gRow?.transitRasi ?? 0;
    const hLagna = houseOfRasi(tRasi);
    const savAtTransit = getSavBindus(tRasi);
    const isWealthHouse = [2, 5, 9, 11].includes(hLagna);
    const isGood = goodHousesFromMoon.includes(hMoon) || (isWealthHouse && savAtTransit >= 29);
    const isWarn =
      (id === 'saturn' && [12, 1, 2, 8].includes(hMoon)) ||
      (id === 'jupiter' && [6, 8, 12].includes(hMoon)) ||
      (['rahu', 'ketu'].includes(id) && [1, 2, 5, 8, 12].includes(hMoon)) ||
      savAtTransit < 25;
    const status = isWarn && !isGood ? 'caution' : isWarn && isGood ? 'neutral' : isGood ? 'good' : 'neutral';
    return {
      id,
      titleEn,
      titleTa,
      rasiEn: RASHIS[tRasi]?.en || '---',
      rasiTa: RASHIS[tRasi]?.ta || '---',
      hMoon,
      hLagna,
      savAtTransit,
      status,
      noteEn: status === 'good'
        ? `Positive: ${hMoon}H from Moon / ${hLagna}H from Asc (${savAtTransit} SAV) supports inflows & steady portfolio appreciation.`
        : `Moderate Support: Stick to staggered monthly SIP averaging rather than aggressive one-shot deployment.`,
      noteTa: status === 'good'
        ? `சாதகம்: ராசிக்கு ${hMoon}H / லக்னத்திற்கு ${hLagna}H (${savAtTransit} பரல்கள்) லாபம் & வளர்ச்சி தரும்.`
        : `மிதமான பலன்: மொத்தமாகப் போடாமல் மாதாந்திர SIP மூலம் படிப்படியாக முதலீடு செய்யவும்.`,
      riskEn: status === 'caution'
        ? `Negative Pressure: ${id === 'saturn' && [12, 1, 2].includes(hMoon) ? 'Sade Sati slows cash flow & punishes leverage' : id === 'saturn' && hMoon === 8 ? 'Ashtama Sani brings abrupt setbacks' : savAtTransit < 25 ? `Low ${savAtTransit} SAV creates weak return momentum` : `Challenging ${hMoon}H transit increases misjudgment & volatility`} — stay defensive.`
        : `Watch-out: Rebalance gains periodically; never ignore stop-loss or emergency cash even in good transits.`,
      riskTa: status === 'caution'
        ? `எதிர்மறை அழுத்தம்: ${id === 'saturn' && [12, 1, 2].includes(hMoon) ? 'ஏழரைச் சனி பணப்புழக்கத்தை மெதுவாக்கும் & கடனுக்கு தண்டனை தரும்' : id === 'saturn' && hMoon === 8 ? 'அஷ்டம சனி திடீர் தடை தரும்' : savAtTransit < 25 ? `குறைந்த ${savAtTransit} பரல்களால் லாப வேகம் குறையும்` : `${hMoon}-ம் வீட்டு அழுத்தம் தவறான முடிவைத் தூண்டலாம்`} — பாதுகாப்பாக இருக்கவும்.`
        : `கவனம்: நல்ல பெயர்ச்சியிலும் அவசர நிதியை வைத்திருந்து அவ்வப்போது லாபத்தைப் பாதுகாக்கவும்.`,
    };
  };

  const transitWindows = [
    buildTransitItem('jupiter', findGochar('jupiter'), [2, 5, 7, 9, 11], 'Jupiter Transit (Guru)', 'குரு பெயர்ச்சி'),
    buildTransitItem('saturn', findGochar('saturn'), [3, 6, 11], 'Saturn Transit (Sani)', 'சனி பெயர்ச்சி'),
    buildTransitItem('rahu', findGochar('rahu'), [3, 6, 11], 'Rahu Transit (Volatility)', 'ராகு பெயர்ச்சி'),
    buildTransitItem('ketu', findGochar('ketu'), [3, 6, 11], 'Ketu Transit (Risk)', 'கேது பெயர்ச்சி'),
  ];

  // 6C. Next 14 Days Calendar Strip
  const numLat = Number(birthData?.latDec ?? birthData?.lat ?? 13.0827) || 13.0827;
  const numLon = Number(birthData?.lonDec ?? birthData?.lon ?? 80.2707) || 80.2707;
  const numUtc = Number(birthData?.utcOffset ?? 5.5) || 5.5;
  const WEEKDAYS_EN = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const WEEKDAYS_TA = ['ஞாயிறு', 'திங்கள்', 'செவ்வாய்', 'புதன்', 'வியாழன்', 'வெள்ளி', 'சனி'];

  const today = new Date();
  const next14Days = [];
  for (let i = 0; i < 14; i++) {
    const d = new Date(today.getFullYear(), today.getMonth(), today.getDate() + i);
    const dow = d.getDay();
    const isMarketOpenDay = dow >= 1 && dow <= 5;
    const { rasiIdx, nakIdx } = computeDayMoonTransit(d, numUtc);
    const tara = computeTaraBalam(moonNakIdx, nakIdx);
    const chandra = computeChandrabalam(moonRasi, rasiIdx);

    let rating = 'neutral';
    if (chandra?.isChandrashtamam || tara?.quality === 'avoid') rating = 'avoid';
    else if (tara?.quality === 'good' && chandra?.quality === 'good') rating = 'best';
    else if (tara?.quality === 'good' || chandra?.quality === 'good') rating = 'good';

    const dayLabel = d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short' });
    next14Days.push({
      offset: i,
      isToday: i === 0,
      dateLabel: dayLabel,
      weekdayEn: WEEKDAYS_EN[dow],
      weekdayTa: WEEKDAYS_TA[dow],
      isMarketOpenDay,
      nakEn: NAKSHATRAS[nakIdx]?.en || '---',
      nakTa: NAKSHATRAS[nakIdx]?.ta || '---',
      rasiEn: RASHIS[rasiIdx]?.en || '---',
      rasiTa: RASHIS[rasiIdx]?.ta || '---',
      taraEn: tara?.en || '---',
      taraTa: tara?.ta || '---',
      taraQuality: tara?.quality || 'neutral',
      chandraHouse: chandra?.house || 1,
      isChandrashtamam: Boolean(chandra?.isChandrashtamam),
      rating,
      tagEn: rating === 'best'
        ? (isMarketOpenDay ? 'Best: Equity / SIP / Gold' : 'Best: Gold / SIP Setup')
        : rating === 'good'
        ? (isMarketOpenDay ? 'Good for Regular SIP' : 'Good for Gold / Plan')
        : rating === 'avoid'
        ? (chandra?.isChandrashtamam ? 'Chandrashtama — Avoid' : `${tara?.en || 'Caution'} — Avoid`)
        : 'Neutral — Auto-SIP Only',
      tagTa: rating === 'best'
        ? (isMarketOpenDay ? 'சிறந்தது: பங்கு / SIP / தங்கம்' : 'சிறந்தது: தங்கம் / SIP')
        : rating === 'good'
        ? (isMarketOpenDay ? 'வழக்கமான SIP நன்று' : 'தங்கம் / திட்டம் நன்று')
        : rating === 'avoid'
        ? (chandra?.isChandrashtamam ? 'சந்திராஷ்டமம் — தவிர்க்கவும்' : `${tara?.ta || 'எச்சரிக்கை'} — தவிர்க்கவும்`)
        : 'சமம் — தானியங்கு SIP மட்டும்',
    });
  }

  const todayTiming = next14Days[0];
  const todayRatingBadge = todayTiming.rating === 'best'
    ? { id: 'good', en: 'Favorable Today', ta: 'இன்று மிகவும் சாதகம்' }
    : todayTiming.rating === 'good'
    ? { id: 'good', en: 'Good Today', ta: 'இன்று நன்று' }
    : todayTiming.rating === 'avoid'
    ? { id: 'caution', en: 'Caution / Avoid Today', ta: 'இன்று தவிர்க்கவும் / கவனம்' }
    : { id: 'neutral', en: 'Neutral Today', ta: 'இன்று சம பலன்' };

  // 6D. Today's Indian NSE/BSE Market-Hour Planetary Hora Slots (09:15 AM – 03:30 PM IST)
  // Always calibrate Indian market hours on IST (+05:30) — using exact local Indian city coords if India-born, or Mumbai NSE/BSE coords if foreign-born
  const isIndianTimezone = Math.abs(numUtc - 5.5) <= 0.1;
  const mktLat = isIndianTimezone ? numLat : 19.0760;
  const mktLon = isIndianTimezone ? numLon : 72.8777;
  const mktUtc = 5.5;
  const marketClockLabelEn = isIndianTimezone
    ? `${birthData?.city || birthData?.placeName || 'India'} (IST +05:30)`
    : 'Mumbai NSE/BSE (IST +05:30)';
  const marketClockLabelTa = isIndianTimezone
    ? `${birthData?.city || birthData?.placeName || 'இந்தியா'} (IST +05:30)`
    : 'மும்பை NSE/BSE (IST +05:30)';

  const todaySrss = getAstronomicalSunriseSunset(today.getFullYear(), today.getMonth() + 1, today.getDate(), mktLat, mktLon, mktUtc);
  const slotLen = todaySrss.dinamana / 8;
  const dowToday = today.getDay();
  const rahuStart = todaySrss.tSunrise + RAHU_SLOT_BY_DAY[dowToday] * slotLen;
  const rahuEnd = rahuStart + slotLen;
  const yamaStart = todaySrss.tSunrise + YAMA_SLOT_BY_DAY[dowToday] * slotLen;
  const yamaEnd = yamaStart + slotLen;

  const marketOpen = 9.25;
  const marketClose = 15.5;
  const curIstMs = today.getTime() + (today.getTimezoneOffset() + 330) * 60000;
  const curIstDate = new Date(curIstMs);
  const curIstHour = curIstDate.getHours() + curIstDate.getMinutes() / 60;

  let todayHorasRaw = isIndianTimezone ? (horoscope.orai?.todayDayHoras || []) : [];
  if (todayHorasRaw.length === 0) {
    const startLord = WEEKDAY_HORA_LORDS[dowToday];
    const startIdx = HORA_PLANET_ORDER.indexOf(startLord);
    const daySpan = todaySrss.dinamana / 12;
    todayHorasRaw = Array.from({ length: 12 }, (_, k) => {
      const lordId = HORA_PLANET_ORDER[(startIdx + k) % 7];
      const s = todaySrss.tSunrise + k * daySpan;
      const e = todaySrss.tSunrise + (k + 1) * daySpan;
      return {
        num: k + 1,
        lordId,
        startDec: s,
        endDec: e,
        isCurrent: curIstHour >= s && curIstHour < e,
      };
    });
  }
  const marketHourHoras = todayHorasRaw
    .filter((h) => h.endDec > marketOpen && h.startDec < marketClose)
    .map((h) => {
      const clipStart = Math.max(marketOpen, h.startDec);
      const clipEnd = Math.min(marketClose, h.endDec);
      const overlapsRahu = clipStart < rahuEnd && clipEnd > rahuStart;
      const overlapsYama = clipStart < yamaEnd && clipEnd > yamaStart;
      const isBeneficHora = ['jupiter', 'venus', 'mercury', 'moon'].includes(h.lordId);
      const isPersonalBest = wealthFavLords.has(h.lordId);
      let quality = 'neutral';
      if (overlapsRahu) quality = 'caution';
      else if (isBeneficHora && (isPersonalBest || ['jupiter', 'venus', 'mercury'].includes(h.lordId))) quality = 'good';
      else if (['saturn', 'mars'].includes(h.lordId) || overlapsYama) quality = 'caution';

      return {
        num: h.num,
        lordId: h.lordId,
        nameEn: HORA_INFO[h.lordId]?.en || h.lordId,
        nameTa: HORA_INFO[h.lordId]?.ta || h.lordId,
        windowText: `${formatHour12(clipStart)} – ${formatHour12(clipEnd)}`,
        isCurrent: Boolean(h.isCurrent),
        overlapsRahu,
        overlapsYama,
        quality,
        adviceEn: overlapsRahu
          ? 'Negative: Rahu Kalam overlap — higher risk of mispriced entries, traps, or regrettable orders. Avoid fresh investments.'
          : quality === 'good'
          ? (h.lordId === 'jupiter' ? 'Positive: Prime slot for Mutual Fund SIP, Gold/SGB & Long-Term Equity.' : h.lordId === 'mercury' ? 'Positive: Strong slot for Equity review, Demat orders & rebalancing.' : 'Positive: Auspicious slot for savings, Gold & wealth decisions.')
          : quality === 'caution'
          ? `Negative: ${overlapsYama ? 'Yamagandam' : `${PLANET_NAMES[h.lordId]?.en} Hora`} brings friction/impulsiveness — avoid fresh lump-sum buys.`
          : 'Neutral: Routine portfolio review only; avoid impulsive fresh entries.',
        adviceTa: overlapsRahu
          ? 'எதிர்மறை: ராகு காலம் இணைந்துள்ளது — தவறான விலை நுழைவு & நஷ்ட அபாயம்; புதிய முதலீட்டைத் தவிர்க்கவும்.'
          : quality === 'good'
          ? (h.lordId === 'jupiter' ? 'சாதகம்: மியூச்சுவல் ஃபண்ட் SIP, தங்கம் & நீண்டகால பங்கு வாங்க மிக உகந்த நேரம்.' : h.lordId === 'mercury' ? 'சாதகம்: பங்கு ஆய்வு, டிமேட் ஆர்டர் & சீரமைப்பிற்கு நல்ல நேரம்.' : 'சாதகம்: சேமிப்பு, தங்கம் & நிதி முடிவுகளுக்குச் சுப நேரம்.')
          : quality === 'caution'
          ? `எதிர்மறை: ${overlapsYama ? 'எமகண்டம்' : `${PLANET_NAMES[h.lordId]?.ta} ஹோரை`} — அவசர புதிய முதலீடு & பெரிய ஆர்டர்களைத் தவிர்க்கவும்.`
          : 'சமம்: வழக்கமான கண்காணிப்பு மட்டும்; அவசர புதிய முதலீடு வேண்டாம்.',
      };
    });

  // 7A. Wealth Yogas (Positives)
  const wealthYogas = [];
  const l1 = houseLord(1);
  const l2 = h2.lordId;
  const l5 = h5.lordId;
  const l9 = h9.lordId;
  const l11 = h11.lordId;

  if (byId[l2] && byId[l11] && (byId[l2].rasi === byId[l11].rasi || houseOfRasi(byId[l2].rasi) === 11 || houseOfRasi(byId[l11].rasi) === 2)) {
    wealthYogas.push({
      titleEn: 'Maha Dhana Yoga (2nd–11th Wealth Axis)',
      titleTa: 'மகா தன யோகம் (2-ம் & 11-ம் வீட்டு இணைவு)',
      descEn: `Connection between 2nd Lord (${PLANET_NAMES[l2]?.en}) and 11th Lord (${PLANET_NAMES[l11]?.en}) creates strong compounding wealth potential.`,
      descTa: `2-ம் அதிபதி (${PLANET_NAMES[l2]?.ta}) மற்றும் 11-ம் அதிபதி (${PLANET_NAMES[l11]?.ta}) தொடர்பு சிறந்த செல்வ சேர்க்கை மற்றும் லாப வளர்ச்சியைத் தரும்.`,
    });
  }
  if (byId[l1] && byId[l9] && (byId[l1].rasi === byId[l9].rasi || [1, 4, 5, 7, 9, 10].includes(houseOfRasi(byId[l9].rasi)))) {
    wealthYogas.push({
      titleEn: 'Lakshmi Bhagya Yoga (1st–9th Fortune Link)',
      titleTa: 'லட்சுமி பாக்கிய யோகம் (1-ம் & 9-ம் வீட்டு பலம்)',
      descEn: `Well-placed 9th Fortune Lord (${PLANET_NAMES[l9]?.en}) protects long-term investments and multiplies disciplined SIP wealth.`,
      descTa: `வலுவான 9-ம் பாக்கியாதிபதி (${PLANET_NAMES[l9]?.ta}) நீண்டகால முதலீடுகளுக்குப் பாதுகாப்பும் அதிர்ஷ்டமும் தரும்.`,
    });
  }
  if ([1, 4, 7, 10].includes(jupFromMoon)) {
    wealthYogas.push({
      titleEn: 'Gajakesari Wealth Yoga (Jupiter Kendra from Moon)',
      titleTa: 'கஜகேசரி செல்வ யோகம் (சந்திர கேந்திரத்தில் குரு)',
      descEn: 'Classical abundance yoga giving wise financial judgment, trusted wealth growth, and steady asset appreciation.',
      descTa: 'புத்திசாலித்தனமான நிதி முடிவுகள், நிலையான சொத்து வளர்ச்சி & மதிப்புயர்வைத் தரும் பாரம்பரிய யோகம்.',
    });
  }
  if (byId.moon && byId.mars && byId.moon.rasi === byId.mars.rasi) {
    wealthYogas.push({
      titleEn: 'Chandra–Mangala Wealth Yoga',
      titleTa: 'சந்திர–மங்கள தன யோகம்',
      descEn: 'Moon–Mars conjunction generates strong earning drive and active capital liquidity.',
      descTa: 'சந்திரன்–செவ்வாய் சேர்க்கை வலுவான பணப்புழக்கம் & வருமானத் திறனைத் தரும்.',
    });
  }
  if (byId.sun && byId.mercury && byId.sun.rasi === byId.mercury.rasi) {
    wealthYogas.push({
      titleEn: 'Budha–Aditya Analytical Yoga',
      titleTa: 'புத–ஆதித்ய நிதிப் பகுப்பாய்வு யோகம்',
      descEn: 'Sharp financial literacy and balance-sheet analytical instinct for evaluating strong companies and funds.',
      descTa: 'நிறுவனங்களின் நிதி நிலைமையைத் துல்லியமாகப் பகுப்பாய்வு செய்து முதலீடு செய்யும் அறிவுத்திறன்.',
    });
  }
  if (induBenefics.length > 0 || dignityScore(byId[induLord]) >= 74) {
    wealthYogas.push({
      titleEn: `Kubera / Indu Lagna Strength (${RASHIS[induRasi]?.en})`,
      titleTa: `குபேர / இந்து லக்ன பலம் (${RASHIS[induRasi]?.ta})`,
      descEn: `Indu Lagna in ${RASHIS[induRasi]?.en} (Lord: ${PLANET_NAMES[induLord]?.en}) signifies sustained multi-year net-worth growth.`,
      descTa: `${RASHIS[induRasi]?.ta} இந்து லக்ன பலம் (அதிபதி: ${PLANET_NAMES[induLord]?.ta}) நீண்டகால நிகர சொத்து உயர்வைக் குறிக்கிறது.`,
    });
  }
  if (h11.bindus > h12.bindus) {
    wealthYogas.push({
      titleEn: `Net Cash-Flow Surplus (${h11.bindus} vs ${h12.bindus} SAV)`,
      titleTa: `நிகர லாப உபரி அமைப்பு (${h11.bindus} vs ${h12.bindus} பரல்கள்)`,
      descEn: '11th House Gains exceed 12th House Outflows in Ashtakavarga — naturally favors saving surplus and reinvesting.',
      descTa: 'அஷ்டகவர்க்கத்தில் 12-ம் விரயத்தை விட 11-ம் லாப பரல்கள் அதிகம் — இயல்பாகவே சேமிப்பு & மறுமுதலீடு உயரும்.',
    });
  }
  if (byId[l5] && byId[l9] && (byId[l5].rasi === byId[l9].rasi || byId[l5].rasi === byId[l11]?.rasi)) {
    wealthYogas.push({
      titleEn: 'Trikona–Labha Speculative Grace',
      titleTa: 'திரிகோண–லாப பங்கு யோகம்',
      descEn: '5th House Lord connects directly with 9th/11th wealth houses — favors fundamental equity growth.',
      descTa: '5-ம் அதிபதி 9/11-ம் வீடுகளுடன் தொடர்பு கொள்வதால் தரமான பங்கு முதலீட்டில் நல்ல வளர்ச்சி உண்டு.',
    });
  }

  // 7B. Comprehensive Financial Doshas, Negatives & Loss Combinations
  const riskAlerts = [];
  if (isKemadruma) {
    riskAlerts.push({
      severity: 'high',
      titleEn: 'Kemadruma Cash-Flow Fluctuation Yoga',
      titleTa: 'கேமத்ரும பணப்புழக்க ஏற்ற இறக்க தோஷம்',
      descEn: 'No planets flanking Moon in 2nd/12th from Moon — can cause periodic liquidity dry spells and emotional investment anxiety; keep 9–12 months liquid emergency buffer.',
      descTa: 'சந்திரனுக்கு இருபுறமும் கிரகங்கள் இல்லாததால் அவ்வப்போது பணத் தட்டுப்பாடு & மனப் பதற்றம் வரலாம் — 9–12 மாத அவசர நிதி கட்டாயம் வைத்திருங்கள்.',
    });
  }
  if (isSakata) {
    riskAlerts.push({
      severity: 'high',
      titleEn: `Sakata Wealth-Cycle Yoga (Jupiter ${jupFromMoon}H from Moon)`,
      titleTa: `சகட யோக ஏற்ற இறக்கம் (சந்திரனுக்கு ${jupFromMoon}-ல் குரு)`,
      descEn: 'Wealth tends to move in wheel-like peaks and troughs — book partial profits during euphoria and never over-extend EMIs during good years.',
      descTa: 'செல்வம் சக்கரம் போல ஏற்ற இறக்கமாக நகரும் — லாபக் காலத்தில் ஒரு பகுதியைப் பாதுகாப்பான சொத்தில் மாற்றி, அதிக EMI தவிர்க்கவும்.',
    });
  }
  if (rahuWithMoon) {
    riskAlerts.push({
      severity: 'high',
      titleEn: 'Moon–Rahu (Grahan) Emotional Trading Trap',
      titleTa: 'சந்திரன்–ராகு உணர்ச்சிவசப்பட்ட முதலீட்டுப் பொறி',
      descEn: 'Strong susceptibility to FOMO rallies and panic selling during dips — strictly use automated SIPs and avoid watching intraday charts.',
      descTa: 'சந்தை ஏற்றத்தில் அவசரமாக வாங்குவதும் இறக்கத்தில் பயந்து விற்பதும் நிகழலாம் — தானியங்கு SIP மட்டுமே சிறந்தது.',
    });
  }
  if (h5Afflicted || rahuIn5) {
    riskAlerts.push({
      severity: 'high',
      titleEn: '5th House Speculation & F&O Loss Hazard',
      titleTa: '5-ம் வீட்டு ஊக முதலீடு & F&O நஷ்ட அபாயம்',
      descEn: `5th House carries ${rahuIn5 ? 'Rahu sudden-reversal volatility' : ketuIn5 ? 'Ketu unpredictable swings' : 'lord/SAV weakness'} — Futures & Options (F&O), intraday & tip-based stocks carry high loss probability.`,
      descTa: `5-ம் வீட்டில் ${rahuIn5 ? 'ராகு திடீர் மாற்றம்' : ketuIn5 ? 'கேது நிச்சயமற்ற நிலை' : 'அதிபதி/பரல் அழுத்தம்'} உள்ளதால் F&O, இன்ட்ராடே & டிப்ஸ் பங்குகளில் அதிக நஷ்ட அபாயம் உண்டு.`,
    });
  }
  if ([6, 8, 12].includes(h2.lordHouse) || [6, 8, 12].includes(h11.lordHouse) || dignityScore(byId[l2]) <= 42 || dignityScore(byId[l11]) <= 42) {
    riskAlerts.push({
      severity: 'high',
      titleEn: 'Weak / Dusthana Wealth Lord (2L / 11L) Leakage',
      titleTa: 'தன/லாப அதிபதி (2L / 11L) பலவீன & விரய அமைப்பு',
      descEn: `${[6, 8, 12].includes(h11.lordHouse) || dignityScore(byId[l11]) <= 42 ? `11th Lord (${h11.lordEn}) in ${h11.lordHouse}H (${h11.dignityEn})` : `2nd Lord (${h2.lordEn}) in ${h2.lordHouse}H (${h2.dignityEn})`} indicates savings leakage, delayed gains, or bad debtors — avoid casual personal loans to friends/relatives.`,
      descTa: `${[6, 8, 12].includes(h11.lordHouse) || dignityScore(byId[l11]) <= 42 ? `11-ம் அதிபதி (${h11.lordTa}) ${h11.lordHouse}-ம் வீட்டில்` : `2-ம் அதிபதி (${h2.lordTa}) ${h2.lordHouse}-ம் வீட்டில்`} உள்ளதால் லாபம் தாமதமாகலாம் அல்லது சேமிப்பு கரையலாம் — உறவினர்/நண்பர்களுக்கு உத்தரவாதமற்ற கடன் தர வேண்டாம்.`,
    });
  }
  if (h12.bindus >= h11.bindus) {
    riskAlerts.push({
      severity: 'medium',
      titleEn: `12th House Outflow Pressure (${h12.bindus} ≥ ${h11.bindus} SAV)`,
      titleTa: `12-ம் விரய வீட்டு அழுத்தம் (${h12.bindus} ≥ ${h11.bindus} பரல்கள்)`,
      descEn: 'Unplanned expenses can outrun investment inflows — auto-debit SIP/RD on the 1st–5th of every month before discretionary spending.',
      descTa: 'திட்டமிடாத செலவுகள் வருமானத்தை மிஞ்சலாம் — மாதத் தொடக்கத்திலேயே தானியங்கு SIP/RD சேமிப்பைப் பிடித்தம் செய்யவும்.',
    });
  }
  if (d4Lord4WithMalefic || d4House4HasMalefic || d4Lord4InDusthana) {
    riskAlerts.push({
      severity: 'medium',
      titleEn: 'D4 Chaturthamsa Property & Fixed-Asset Caution',
      titleTa: 'D4 சதுர்த்தாம்ச சொத்து & ஆவண எச்சரிக்கை',
      descEn: d4NegativeEn,
      descTa: d4NegativeTa,
    });
  }
  if (horoscope.gocharam?.sadeSati?.isActive) {
    riskAlerts.push({
      severity: 'medium',
      titleEn: 'Sade Sati Capital-Protection Warning',
      titleTa: 'ஏழரைச் சனி மூலதனப் பாதுகாப்பு எச்சரிக்கை',
      descEn: 'Avoid borrowing for investments, standing as loan guarantor, or chasing unverified high-return schemes during Sade Sati.',
      descTa: 'ஏழரைச் சனி காலத்தில் கடன் வாங்கி முதலீடு செய்தல், ஜாமீன் கையெழுத்து மற்றும் அதிக வட்டி ஆசைத் திட்டங்களைத் தவிர்க்கவும்.',
    });
  }
  if (h8.occupants.some((p) => ['mars', 'rahu', 'saturn', 'ketu'].includes(p.id))) {
    riskAlerts.push({
      severity: 'medium',
      titleEn: '8th House Sudden-Shock & Insurance Guard',
      titleTa: '8-ம் வீட்டு திடீர் அதிர்ச்சி & காப்பீட்டு எச்சரிக்கை',
      descEn: 'Maintain a 6-month emergency fund plus term & health insurance before allocating into volatile equities.',
      descTa: 'அதிக ஏற்ற இறக்கம் கொண்ட பங்குகளில் முதலீடு செய்யும் முன் 6 மாத அவசர நிதி & மருத்துவ/ஆயுள் காப்பீடு உறுதி செய்யவும்.',
    });
  }
  if (h9.bindus < 25) {
    riskAlerts.push({
      severity: 'medium',
      titleEn: `Lower 9th Fortune Bindus (${h9.bindus} SAV)`,
      titleTa: `குறைந்த 9-ம் பாக்கிய பரல்கள் (${h9.bindus} SAV)`,
      descEn: 'Speculative luck is limited — strictly avoid IPO flipping, lottery-style bets, or unresearched tips; rely purely on systematic SIP compounding.',
      descTa: 'திடீர் அதிர்ஷ்டப் பலன் குறைவு — IPO அவசர விற்பனை & டிப்ஸ் முதலீடுகளைத் தவிர்த்து முறையான SIP-ஐ மட்டும் நம்பவும்.',
    });
  }
  if (riskAlerts.length === 0) {
    riskAlerts.push({
      severity: 'medium',
      titleEn: 'Behavioral Over-Confidence & Concentration Risk',
      titleTa: 'அதிக நம்பிக்கை & ஒரே இடத்தில் முதலீடு செய்யும் அபாயம்',
      descEn: 'Even strong charts lose money through over-leverage, single-stock concentration, or skipping annual portfolio rebalancing.',
      descTa: 'வலுவான ஜாதகத்திலும் கடன் முதலீடு, ஒரே பங்கில் அதிக தொகை & வருடாந்திர சீரமைப்பு செய்யாமை நஷ்டத்தைத் தரும்.',
    });
  }

  // 8. Suggested Portfolio Allocation Guideline + Age-Stage Awareness + Strict Risk Caps
  const dobRawStr = String(birthData?.dob || summary?.dob || '').trim();
  let ageYears = null;
  if (dobRawStr) {
    const dp = dobRawStr.split(/[-/.]/).map(Number);
    let bY = 0; let bM = 1; let bD = 1;
    if (dp.length === 3 && dp[0] > 1000) { [bY, bM, bD] = dp; }
    else if (dp.length === 3 && dp[2] > 1000) { [bD, bM, bY] = dp; }
    if (bY > 1900) {
      ageYears = today.getFullYear() - bY - ((today.getMonth() + 1 < bM || (today.getMonth() + 1 === bM && today.getDate() < bD)) ? 1 : 0);
    }
  }
  const isSenior = typeof ageYears === 'number' && ageYears >= 60;
  const isMinor = typeof ageYears === 'number' && ageYears >= 0 && ageYears < 18;
  const ageStageNote = isSenior
    ? {
        stage: 'senior',
        ageYears,
        titleEn: `Senior / Retirement Stage Note (Age ${ageYears})`,
        titleTa: `மூத்த குடிமக்கள் / ஓய்வுக் கால வழிகாட்டி (வயது ${ageYears})`,
        descEn: 'At 60+, capital preservation, steady pension/interest cash flow (SCSS, RBI Bonds, FD, Short-Duration Debt) and liquidity take priority over aggressive equity risk — keep equity limited to conservative Blue-Chip/Hybrid funds.',
        descTa: '60 வயதுக்கு மேல் மூலதனப் பாதுகாப்பு, நிலையான வட்டி/ஓய்வூதிய வருமானம் (SCSS, RBI பத்திரம், FD) மற்றும் அவசரப் பணப்புழக்கமே முதன்மை — பங்கு முதலீட்டைக் குறைந்த ஆபத்துள்ள ஹைப்ரிட்/லார்ஜ்-கேப்பில் மட்டும் கட்டுப்படுத்தவும்.',
      }
    : isMinor
    ? {
        stage: 'minor',
        ageYears,
        titleEn: `Minor / Parent-Managed Corpus Note (Age ${ageYears})`,
        titleTa: `குழந்தை / பெற்றோர் நிர்வகிக்கும் கல்வி நிதி வழிகாட்டி (வயது ${ageYears})`,
        descEn: 'For a native under 18, treat this report as a long-term parent-managed education & future wealth blueprint (PPF, Sukanya/Index Mutual Fund SIPs, SGB) with a 10–15 year compounding horizon.',
        descTa: '18 வயதுக்குட்பட்ட குழந்தைக்கான இந்த அறிக்கையை பெற்றோர் நிர்வகிக்கும் 10–15 ஆண்டு நீண்டகாலக் கல்வி & எதிர்கால நிதித் திட்டமாகப் (PPF, இன்டெக்ஸ் SIP, தங்கப் பத்திரம்) பயன்படுத்தவும்.',
      }
    : null;

  const equityWeight = (mfSipScore * 0.65 + longTermEquityScore * 0.35) * (isSenior ? 0.68 : 1);
  const goldWeight = goldSgbScore * 0.42;
  const safeWeight = (fdDebtScore * 0.55 + (shortTermTradingScore < 55 ? 16 : 4)) * (isSenior ? 1.45 : 1);
  const propWeight = realEstateScore * (isSenior ? 0.30 : 0.40);
  const sumW = equityWeight + goldWeight + safeWeight + propWeight;

  let pctEquity = Math.max(isSenior ? 15 : 20, Math.min(isSenior ? 35 : 60, Math.round((equityWeight / sumW) * 100)));
  let pctGold = Math.max(10, Math.min(25, Math.round((goldWeight / sumW) * 100)));
  let pctSafe = Math.max(isSenior ? 35 : 15, Math.min(isSenior ? 60 : 45, Math.round((safeWeight / sumW) * 100)));
  let pctRealEstate = Math.max(10, 100 - pctEquity - pctGold - pctSafe);
  if (pctRealEstate < 10) {
    const diff = 10 - pctRealEstate;
    pctRealEstate = 10;
    pctSafe = Math.max(10, pctSafe - diff);
  }
  const allocation = [
    { id: 'equity_mf', pct: pctEquity, color: 'bg-emerald-600', textColor: 'text-emerald-700 dark:text-emerald-300', labelEn: 'Mutual Funds & Quality Equity', labelTa: 'மியூச்சுவல் ஃபண்ட் & தரமான பங்குகள்' },
    { id: 'safe_debt', pct: pctSafe, color: 'bg-sky-600', textColor: 'text-sky-700 dark:text-sky-300', labelEn: 'FD, PPF, Bonds & Liquid Debt', labelTa: 'FD, PPF, பத்திரங்கள் & பாதுகாப்பான நிதி' },
    { id: 'gold_sgb', pct: pctGold, color: 'bg-amber-500', textColor: 'text-amber-700 dark:text-amber-300', labelEn: 'Gold ETF / SGB & Silver', labelTa: 'தங்கம் ETF / SGB & வெள்ளி' },
    { id: 'real_estate', pct: pctRealEstate, color: 'bg-rose-600', textColor: 'text-rose-700 dark:text-rose-300', labelEn: 'Real Estate / REITs / Long Assets', labelTa: 'ரியல் எஸ்டேட் / நிலையான சொத்து' },
  ];

  const riskCaps = [
    {
      en: `Max Intraday / F&O Cap: ${isSenior || isMinor || shortTermTradingScore < 55 ? '0% (Strictly Avoid)' : shortTermTradingScore < 74 ? '≤ 5% (Avoid Leverage)' : '≤ 10% (Strict Stop-Loss)'}`,
      ta: `இன்ட்ராடே / F&O உச்சவரம்பு: ${isSenior || isMinor || shortTermTradingScore < 55 ? '0% (கண்டிப்பாகத் தவிர்க்கவும்)' : shortTermTradingScore < 74 ? '≤ 5% (கடன் வேண்டாம்)' : '≤ 10% (Stop-Loss அவசியம்)'}`,
    },
    {
      en: `Emergency Liquid Floor: Maintain ${isSenior || isKemadruma || h8.hasMalefic ? '9–12 Months' : '6 Months'} of household expenses in FD/Liquid Fund first`,
      ta: `அவசர நிதி பாதுகாப்பு: முதலில் ${isSenior || isKemadruma || h8.hasMalefic ? '9–12 மாத' : '6 மாத'} குடும்பச் செலவுத் தொகையை FD/லிக்விட் நிதியில் வைக்கவும்`,
    },
    {
      en: 'Zero Borrowed-Capital Investing: Never use personal loans, credit cards, or margin funding for shares',
      ta: 'கடன் முதலீடு கூடாது: தனிநபர் கடன், கிரெடிட் கார்டு அல்லது மார்ஜின் பணத்தில் பங்கு வாங்க வேண்டாம்',
    },
  ];

  const dobDigits = String(birthData?.dob || '').replace(/\D/g, '');
  const dayNum = dobDigits.length >= 8 ? parseInt(dobDigits.slice(-2), 10) : 1;
  const reduce9 = (n) => ((n - 1) % 9) + 1;
  const birthRoot = reduce9(isNaN(dayNum) || dayNum <= 0 ? 1 : dayNum);
  const luckySipDates = Array.from(new Set([birthRoot, birthRoot + 9 <= 28 ? birthRoot + 9 : 10, 5, 14, 23]))
    .filter((n) => n >= 1 && n <= 28)
    .sort((a, b) => a - b)
    .slice(0, 4)
    .join(', ');

  const primaryWealthPlanet = favorableSectorPlanets[0]?.profile || PLANET_FINANCE_SECTORS.jupiter;

  return {
    lagnaRasi,
    moonRasi,
    overallScore,
    archetypeEn,
    archetypeTa,
    primaryWeaknessEn,
    primaryWeaknessTa,
    speculationReadiness,
    activeDashaSignal,
    todayRatingBadge,
    houseAnalysis,
    h2,
    h5,
    h8,
    h9,
    h11,
    h12,
    h4Strength,
    d1Boxes,
    d1PositiveEn,
    d1PositiveTa,
    d1NegativeEn,
    d1NegativeTa,
    d2Boxes,
    d2LagnaRasi,
    d2Score,
    sunHoraCount,
    moonHoraCount,
    sunHoraPlanets,
    moonHoraPlanets,
    d2PositiveEn,
    d2PositiveTa,
    d2NegativeEn,
    d2NegativeTa,
    d4Boxes,
    d4LagnaRasi,
    d4House4Rasi,
    d4House4Lord,
    d4AssetStrength,
    d4PositiveEn,
    d4PositiveTa,
    d4NegativeEn,
    d4NegativeTa,
    induRasi,
    induRasiEn: RASHIS[induRasi]?.en || '---',
    induRasiTa: RASHIS[induRasi]?.ta || '---',
    induLord,
    induLordEn: PLANET_NAMES[induLord]?.en || induLord,
    induLordTa: PLANET_NAMES[induLord]?.ta || induLord,
    yogiPlanetId,
    yogiPlanetEn: PLANET_NAMES[yogiPlanetId]?.en || yogiPlanetId,
    yogiPlanetTa: PLANET_NAMES[yogiPlanetId]?.ta || yogiPlanetId,
    instruments,
    favorableSectorPlanets,
    cautionSectorPlanets,
    activeMdRow,
    upcomingBhuktis,
    transitWindows,
    next14Days,
    marketHourHoras,
    marketClockLabelEn,
    marketClockLabelTa,
    rahuKalamText: `${formatHour12(rahuStart)} – ${formatHour12(rahuEnd)}`,
    yamagandamText: `${formatHour12(yamaStart)} – ${formatHour12(yamaEnd)}`,
    wealthYogas,
    riskAlerts,
    allocation,
    ageStageNote,
    riskCaps,
    luckySipDates,
    primaryWealthPlanet,
    wealthFavLords: Array.from(wealthFavLords),
    currentDasha: summary.currentDashaToday || {},
  };
}
