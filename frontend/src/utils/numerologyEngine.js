// Comprehensive Chaldean & Vedic Numerology Engine
// Covers: Core Profile, Lo Shu Grid (8 Planes & Remedies), Personal Year Forecast,
// Child Naming (27 Nakshatra Syllables + Auto-Spelling Optimizer),
// Vehicle Numerology (3-Layer Plate + Colour + Lucky Endings),
// Business Title Numerology (Brand + Suffix + Partner DOB + Auto-Optimizer).

export const CHALDEAN_VALUES = {
  A: 1, I: 1, J: 1, Q: 1, Y: 1,
  B: 2, K: 2, R: 2,
  C: 3, G: 3, L: 3, S: 3,
  D: 4, M: 4, T: 4,
  E: 5, H: 5, N: 5, X: 5,
  U: 6, V: 6, W: 6,
  O: 7, Z: 7,
  F: 8, P: 8
};

export const PYTHAGOREAN_VALUES = {
  A: 1, J: 1, S: 1,
  B: 2, K: 2, T: 2,
  C: 3, L: 3, U: 3,
  D: 4, M: 4, V: 4,
  E: 5, N: 5, W: 5,
  F: 6, O: 6, X: 6,
  G: 7, P: 7, Y: 7,
  H: 8, Q: 8, Z: 8,
  I: 9, R: 9
};

export const MASTER_NUMBERS = {
  11: { num: 11, en: 'Master 11 — Spiritual Illuminator, Intuition & Inspiration', ta: 'மாஸ்டர் 11 — மெய்ஞானம், உள்ளுணர்வு & வழிகாட்டுதல்' },
  22: { num: 22, en: 'Master 22 — Master Builder, Grand Projects & Material Mastery', ta: 'மாஸ்டர் 22 — மாபெரும் சாதனை, நிர்வாகத் திறன்' },
  33: { num: 33, en: 'Master 33 — Master Teacher, Compassion & Healing Service', ta: 'மாஸ்டர் 33 — குரு அருள், கருணை & சேவை' }
};

export const KARMIC_DEBT_NUMBERS = {
  13: { num: 13, en: 'Karmic 13/4 — Success through persistent focus & discipline', ta: 'கர்ம எண் 13/4 — விடாமுயற்சி & ஒழுக்கத்தால் வெற்றி' },
  14: { num: 14, en: 'Karmic 14/5 — Balance freedom with commitment; avoid excess', ta: 'கர்ம எண் 14/5 — சுயக்கட்டுப்பாடு & பொறுப்பு அவசியம்' },
  16: { num: 16, en: 'Karmic 16/7 — Humility & inner wisdom overcome ego setbacks', ta: 'கர்ம எண் 16/7 — பணிவு & ஆன்மீகப் பார்வை காக்கும்' },
  19: { num: 19, en: 'Karmic 19/1 — Independent leadership balanced with teamwork', ta: 'கர்ம எண் 19/1 — சுய முயற்சியுடன் பிறர் ஆதரவும் நலம்' }
};

const VOWELS = new Set(['A', 'E', 'I', 'O', 'U']);

export const PLANET_INFO = {
  1: {
    num: 1, en: 'Sun', ta: 'சூரியன்',
    colorEn: 'Gold, Saffron, Ruby Red', colorTa: 'தங்கம், காவி, சிவப்பு',
    gemEn: 'Ruby', gemTa: 'மாணிக்கம்',
    deityEn: 'Lord Surya / Shiva', deityTa: 'சூரிய பகவான் / சிவன்',
    dayEn: 'Sunday', dayTa: 'ஞாயிறு',
    dirEn: 'East', dirTa: 'கிழக்கு',
    friends: [1, 2, 3, 5, 9], neutral: [4, 7], enemies: [6, 8],
    traitsEn: 'Leadership, authority, independence, pioneering success',
    traitsTa: 'தலைமைப் பண்பு, அதிகாரம், சுய முயற்சி, புகழ்'
  },
  2: {
    num: 2, en: 'Moon', ta: 'சந்திரன்',
    colorEn: 'Pearl White, Cream, Silver', colorTa: 'வெள்ளை, கிரீம், வெள்ளி',
    gemEn: 'Pearl', gemTa: 'முத்து',
    deityEn: 'Goddess Parvati / Devi', deityTa: 'பார்வதி தேவி',
    dayEn: 'Monday', dayTa: 'திங்கள்',
    dirEn: 'North-West', dirTa: 'வடமேற்கு',
    friends: [1, 2, 3, 5], neutral: [6, 9], enemies: [4, 7, 8],
    traitsEn: 'Intuition, diplomacy, public appeal, emotional harmony',
    traitsTa: 'மன அமைதி, கற்பனைத் திறன், பொதுமக்கள் ஆதரவு, மென்மை'
  },
  3: {
    num: 3, en: 'Jupiter', ta: 'குரு',
    colorEn: 'Yellow, Gold, Orange', colorTa: 'மஞ்சள், பொன், ஆரஞ்சு',
    gemEn: 'Yellow Sapphire', gemTa: 'புஷ்பராகம்',
    deityEn: 'Lord Dakshinamurthy', deityTa: 'தட்சிணாமூர்த்தி',
    dayEn: 'Thursday', dayTa: 'வியாழன்',
    dirEn: 'North-East', dirTa: 'வடகிழக்கு',
    friends: [1, 2, 3, 5, 9], neutral: [4, 7, 8], enemies: [6],
    traitsEn: 'Wisdom, expansion, teaching, wealth, auspicious growth',
    traitsTa: 'ஞானம், கல்வி, செல்வ வளர்ச்சி, சுப காரியம், ஆலோசனை'
  },
  4: {
    num: 4, en: 'Rahu (Uranus)', ta: 'ராகு',
    colorEn: 'Electric Blue, Grey, Khaki', colorTa: 'நீலம், சாம்பல்',
    gemEn: 'Hessonite (Gomed)', gemTa: 'கோமேதகம்',
    deityEn: 'Goddess Durga', deityTa: 'துர்க்கை அம்மன்',
    dayEn: 'Saturday / Sunday', dayTa: 'சனி / ஞாயிறு',
    dirEn: 'South-West', dirTa: 'தென்மேற்கு',
    friends: [1, 5, 6, 7], neutral: [3, 8], enemies: [2, 4, 9],
    traitsEn: 'Innovation, technology, unconventional breakthroughs',
    traitsTa: 'நவீன சிந்தனை, தொழில்நுட்பம், திடீர் முன்னேற்றம்'
  },
  5: {
    num: 5, en: 'Mercury', ta: 'புதன்',
    colorEn: 'Emerald Green, Light Grey, White', colorTa: 'பச்சை, வெளிர் சாம்பல், வெள்ளை',
    gemEn: 'Emerald', gemTa: 'மரகதம்',
    deityEn: 'Lord Vishnu', deityTa: 'மகாவிஷ்ணு',
    dayEn: 'Wednesday', dayTa: 'புதன்',
    dirEn: 'North', dirTa: 'வடக்கு',
    friends: [1, 2, 3, 5, 6], neutral: [4, 7, 8, 9], enemies: [],
    traitsEn: 'Commerce, intelligence, communication, adaptability, trade',
    traitsTa: 'புத்தி கூர்மை, வியாபார லாபம், பேச்சுத் திறன், தகவல் தொடர்பு'
  },
  6: {
    num: 6, en: 'Venus', ta: 'சுக்கிரன்',
    colorEn: 'White, Sky Blue, Pink, Silver', colorTa: 'வெள்ளை, ஆகாய நீலம், இளஞ்சிவப்பு',
    gemEn: 'Diamond', gemTa: 'வைரம்',
    deityEn: 'Goddess Mahalakshmi', deityTa: 'மகாலட்சுமி',
    dayEn: 'Friday', dayTa: 'வெள்ளி',
    dirEn: 'South-East', dirTa: 'தென்கிழக்கு',
    friends: [4, 5, 6, 8], neutral: [2, 7, 9], enemies: [1, 3],
    traitsEn: 'Luxury, arts, harmony, attraction, comfort, prosperity',
    traitsTa: 'ஆடம்பரம், கலை, கவர்ச்சி, வாகன சுகம், செல்வம்'
  },
  7: {
    num: 7, en: 'Ketu (Neptune)', ta: 'கேது',
    colorEn: 'Light Green, Cream, Multi-color', colorTa: 'வெளிர் பச்சை, கிரீம்',
    gemEn: "Cat's Eye", gemTa: 'வைடூரியம்',
    deityEn: 'Lord Ganesha', deityTa: 'விநாயகர்',
    dayEn: 'Monday / Tuesday', dayTa: 'திங்கள் / செவ்வாய்',
    dirEn: 'North-West', dirTa: 'வடமேற்கு',
    friends: [1, 4, 5, 6], neutral: [3, 7, 9], enemies: [2, 8],
    traitsEn: 'Spirituality, research, analytical depth, global reach',
    traitsTa: 'ஆன்மீகம், ஆராய்ச்சி, நுண்ணறிவு, வெளிநாட்டுத் தொடர்பு'
  },
  8: {
    num: 8, en: 'Saturn', ta: 'சனி',
    colorEn: 'Dark Blue, Black, Indigo', colorTa: 'கருநீலம், கருப்பு',
    gemEn: 'Blue Sapphire', gemTa: 'நீலக்கல்',
    deityEn: 'Lord Hanuman / Sastha', deityTa: 'ஆஞ்சநேயர் / ஐயப்பன்',
    dayEn: 'Saturday', dayTa: 'சனி',
    dirEn: 'West', dirTa: 'மேற்கு',
    friends: [4, 5, 6], neutral: [3, 7], enemies: [1, 2, 8, 9],
    traitsEn: 'Endurance, industry, discipline, long-term empire building',
    traitsTa: 'கடின உழைப்பு, நிலைத்தன்மை, தொழில் துறை, நீண்டகால வெற்றி'
  },
  9: {
    num: 9, en: 'Mars', ta: 'செவ்வாய்',
    colorEn: 'Crimson, Coral Red, Pink', colorTa: 'சிவப்பு, பவள நிறம்',
    gemEn: 'Red Coral', gemTa: 'பவளம்',
    deityEn: 'Lord Murugan', deityTa: 'முருகப்பெருமான்',
    dayEn: 'Tuesday', dayTa: 'செவ்வாய்',
    dirEn: 'South', dirTa: 'தெற்கு',
    friends: [1, 3, 5, 9], neutral: [2, 6, 7], enemies: [4, 8],
    traitsEn: 'Courage, energy, real estate, engineering, victory',
    traitsTa: 'தைரியம், வீரியம், பூமி லாபம், பொறியியல், வெற்றி'
  }
};

export const AUSPICIOUS_COMPOUNDS = new Set([10, 15, 17, 19, 21, 23, 24, 27, 32, 33, 36, 37, 41, 42, 45, 46, 50, 51, 55, 59, 60, 64, 69]);

export const COMPOUND_MEANINGS = {
  10: { rating: 'Auspicious', ta: 'சிறப்பு', en: 'Wheel of Fortune — Honour, rise in status, confidence and leadership.', taDesc: 'அதிர்ஷ்ட சக்கரம் — உயர்வு, கௌரவம் மற்றும் தலைமை வெற்றி.' },
  11: { rating: 'Caution', ta: 'கவனம்', en: 'Hidden Trials — Requires courage and careful partnerships.', taDesc: 'மறைமுக சோதனை — கூட்டுத் தொழிலில் கவனம் தேவை.' },
  12: { rating: 'Caution', ta: 'கவனம்', en: 'Sacrifice — Hard work needed; avoid impulsive decisions.', taDesc: 'தியாக எண் — உழைப்பால் மட்டுமே வெற்றி.' },
  13: { rating: 'Caution', ta: 'மாற்றம்', en: 'Transformation — Sudden changes; strong discipline brings power.', taDesc: 'மாற்ற எண் — ஒழுக்கமும் பொறுமையும் அவசியம்.' },
  14: { rating: 'Moderate', ta: 'மிதம்', en: 'Movement & Media — Good for travel/trade; guard against speculation.', taDesc: 'பயணம் & வணிகம் — ஊக வணிகம் தவிர்க்கவும்.' },
  15: { rating: 'Auspicious', ta: 'சிறப்பு', en: 'Magnetism & Grace — Eloquence, artistic charm, financial gifts.', taDesc: 'கவர்ச்சி & அருள் — பேச்சுத் திறன், தன வரவு.' },
  16: { rating: 'Caution', ta: 'கவனம்', en: 'Shattered Citadel — Overconfidence risks setbacks; humility protects.', taDesc: 'எச்சரிக்கை எண் — தற்பெருமை தவிர்த்து பணிவு தேவை.' },
  17: { rating: 'Auspicious', ta: 'சிறப்பு', en: 'Star of the Magi — Spiritual protection, fame, and lasting legacy.', taDesc: 'மெய்ஞான நட்சத்திரம் — புகழ், ஆன்மீக பலம்.' },
  18: { rating: 'Caution', ta: 'கவனம்', en: 'Conflict — High drive; channel energy constructively to avoid disputes.', taDesc: 'போராட்ட எண் — கோபம், வாக்குவாதம் தவிர்க்கவும்.' },
  19: { rating: 'Auspicious', ta: 'மிகச் சிறப்பு', en: 'Prince of Heaven — Supreme victory, royal honour, and happiness.', taDesc: 'சூரிய ராஜயோகம் — உன்னத வெற்றி, அரச மரியாதை.' },
  20: { rating: 'Moderate', ta: 'மிதம்', en: 'Awakening — Purposeful new beginnings; patience rewards.', taDesc: 'விழிப்பு எண் — புதிய முயற்சிகளில் பொறுமை நன்மை தரும்.' },
  21: { rating: 'Auspicious', ta: 'மிகச் சிறப்பு', en: 'Crown of the Magi — Advancement, elevation, victory after effort.', taDesc: 'வெற்றி மகுடம் — முயற்சிக்குப் பின் பெரும் உயர்வு.' },
  22: { rating: 'Caution', ta: 'கவனம்', en: 'Illusion — Avoid gullibility; verify contracts carefully.', taDesc: 'மாயை எண் — ஒப்பந்தங்களில் கூடுதல் கவனம் தேவை.' },
  23: { rating: 'Auspicious', ta: 'மிகச் சிறப்பு', en: 'Royal Star of the Lion — Protection from high places, rapid success.', taDesc: 'சிம்ம ராஜயோகம் — மேலிட ஆதரவு, விரைவான வெற்றி.' },
  24: { rating: 'Auspicious', ta: 'மிகச் சிறப்பு', en: 'Love, Money & Harmony — Support from influential people and family joy.', taDesc: 'சுக்ர தனயோகம் — செல்வம், காதல், குடும்ப மகிழ்ச்சி.' },
  25: { rating: 'Moderate', ta: 'மிதம்', en: 'Strength through Experience — Wisdom gained via early lessons; steady later.', taDesc: 'அனுபவ பலம் — பிற்பகுதி வாழ்க்கை மிகச் சிறக்கும்.' },
  26: { rating: 'Caution', ta: 'கவனம்', en: 'Karmic Burden — Partnerships can drain energy; stay independent.', taDesc: 'கர்ம எண் — கூட்டு முயற்சிகளில் எச்சரிக்கை.' },
  27: { rating: 'Auspicious', ta: 'சிறப்பு', en: 'The Sceptre — Command, intellect, and creative authority.', taDesc: 'செங்கோல் எண் — அதிகாரம், புத்தி கூர்மை, படைப்பாற்றல்.' },
  28: { rating: 'Caution', ta: 'கவனம்', en: 'Trust & Law — Avoid legal friction; rely on clear agreements.', taDesc: 'சட்ட எச்சரிக்கை — எழுத்துப்பூர்வ ஒப்பந்தம் அவசியம்.' },
  29: { rating: 'Caution', ta: 'கவனம்', en: 'Uncertain Ties — Emotional ups and downs; spiritual grounding helps.', taDesc: 'மன அலைச்சல் — ஆன்மீக வழிபாடு துணை நிற்கும்.' },
  30: { rating: 'Moderate', ta: 'மிதம்', en: 'Thought & Deductive Power — Great for scholars, planners, writers.', taDesc: 'சிந்தனை ஆற்றல் — கல்வி, எழுத்து, திட்டமிடலில் சிறப்பு.' },
  31: { rating: 'Moderate', ta: 'மிதம்', en: 'Solitary Genius — Original mind; build warm social connections.', taDesc: 'தனித்துவ அறிவு — பிறருடன் இணைந்து செயல்படுதல் நலம்.' },
  32: { rating: 'Auspicious', ta: 'மிகச் சிறப்பு', en: 'Magical Communication — Popularity, mass appeal, persuasive charm.', taDesc: 'வசிய எண் — மக்கள் செல்வாக்கு, பேச்சு வன்மை.' },
  33: { rating: 'Auspicious', ta: 'மிகச் சிறப்பு', en: 'Master Compassion — Same vibration as 24; blessings and abundance.', taDesc: 'குரு அருள் எண் — செல்வம், கருணை, சுப பலன்.' },
  34: { rating: 'Moderate', ta: 'மிதம்', en: 'Practical Experience — Steady progress through disciplined effort.', taDesc: 'அனுபவ சித்தி — விடாமுயற்சியால் முன்னேற்றம்.' },
  35: { rating: 'Caution', ta: 'கவனம்', en: 'Restless Energy — Channel focus into one clear goal.', taDesc: 'கவனச் சிதறல் — ஒரே இலக்கில் கவனம் செலுத்தவும்.' },
  36: { rating: 'Auspicious', ta: 'சிறப்பு', en: 'Creative Drive — Strong individuality and artistic/business success.', taDesc: 'படைப்பு சக்தி — சுய தொழில் மற்றும் கலையில் வெற்றி.' },
  37: { rating: 'Auspicious', ta: 'மிகச் சிறப்பு', en: 'Star of Friendship & Fortune — Harmonious partnerships and fame.', taDesc: 'நட்பு & அதிர்ஷ்டம் — கூட்டணி வெற்றி, புகழ்.' },
  38: { rating: 'Caution', ta: 'கவனம்', en: 'Emotional Tension — Guard against misunderstandings.', taDesc: 'மன அழுத்தம் — பொறுமை காப்பது நலம்.' },
  39: { rating: 'Moderate', ta: 'மிதம்', en: 'Sharp Intellect — Good for law, analysis, and strategy.', taDesc: 'கூர்மையான புத்தி — சட்டம், நிர்வாகத்தில் சிறப்பு.' },
  40: { rating: 'Moderate', ta: 'மிதம்', en: 'Methodical Builder — Organized work brings solid results.', taDesc: 'நெறிமுறை எண் — திட்டமிட்ட உழைப்பால் உயர்வு.' },
  41: { rating: 'Auspicious', ta: 'மிகச் சிறப்பு', en: 'Dynamic Leadership — Rapid rise in business and public life.', taDesc: 'வேகமான தலைமை — தொழில் மற்றும் பொது வாழ்வில் உயர்வு.' },
  42: { rating: 'Auspicious', ta: 'சிறப்பு', en: 'Prosperity & Support — Fortunate for commerce and family.', taDesc: 'வளர்ச்சி எண் — வணிகம் மற்றும் குடும்ப நலம்.' },
  43: { rating: 'Caution', ta: 'கவனம்', en: 'Revolutionary — Avoid abrupt conflict; plan transitions.', taDesc: 'புரட்சி எண் — திடீர் முடிவுகளைத் தவிர்க்கவும்.' },
  44: { rating: 'Caution', ta: 'கவனம்', en: 'Double 4 — Heavy responsibility; keep finances structured.', taDesc: 'இரட்டை 4 — நிதி நிர்வாகத்தில் ஒழுங்கு தேவை.' },
  45: { rating: 'Auspicious', ta: 'மிகச் சிறப்பு', en: 'Command & Wealth — Excellent for authority, business, and victory.', taDesc: 'அதிகார தனயோகம் — தொழில், பதவி, செல்வம்.' },
  46: { rating: 'Auspicious', ta: 'மிகச் சிறப்பு', en: 'Abundant Crown — Fortune, recognition, and material comfort.', taDesc: 'செல்வ மகுடம் — அதிர்ஷ்டம், புகழ், வசதி.' },
  47: { rating: 'Moderate', ta: 'மிதம்', en: 'Inner Vision — Intuitive decisions pay off over time.', taDesc: 'உள்ளுணர்வு — தீர்க்கதரிசனத்துடன் செயல்படவும்.' },
  48: { rating: 'Caution', ta: 'கவனம்', en: 'Testing Path — Steadfast patience overcomes hurdles.', taDesc: 'சோதனைப் பாதை — பொறுமையால் தடைகள் நீங்கும்.' },
  49: { rating: 'Moderate', ta: 'மிதம்', en: 'Active Mind — Balances enterprise with caution.', taDesc: 'செயல் திறன் — முயற்சியுடன் எச்சரிக்கை நலம்.' },
  50: { rating: 'Auspicious', ta: 'சிறப்பு', en: 'Versatile Fortune — Travel, trade, and communication thrive.', taDesc: 'பன்முக வெற்றி — பயணம், வணிகம் சிறக்கும்.' },
  51: { rating: 'Auspicious', ta: 'மிகச் சிறப்பு', en: 'Warrior King — Sudden breakthroughs and commanding leadership.', taDesc: 'வெற்றி வீரன் — திடீர் உயர்வு, தலைமை வெற்றி.' }
};

export const NAKSHATRA_SYLLABLES_27 = [
  { id: 0, en: 'Ashwini', ta: 'அஸ்வினி', syllablesEn: 'Chu, Che, Cho, La', syllablesTa: 'சு, சே, சோ, ல' },
  { id: 1, en: 'Bharani', ta: 'பரணி', syllablesEn: 'Li, Lu, Le, Lo', syllablesTa: 'லி, லு, லே, லோ' },
  { id: 2, en: 'Krittika', ta: 'கார்த்திகை', syllablesEn: 'A, I, U, E', syllablesTa: 'அ, இ, உ, எ' },
  { id: 3, en: 'Rohini', ta: 'ரோகிணி', syllablesEn: 'O, Va, Vi, Vu', syllablesTa: 'ஓ, வா, வி, வு' },
  { id: 4, en: 'Mrigashira', ta: 'மிருகசீரிஷம்', syllablesEn: 'Ve, Vo, Ka, Ki', syllablesTa: 'வே, வோ, கா, கி' },
  { id: 5, en: 'Ardra', ta: 'திருவாதிரை', syllablesEn: 'Ku, Gha, Ng, Chha', syllablesTa: 'கு, க, ங, ச' },
  { id: 6, en: 'Punarvasu', ta: 'புனர்பூசம்', syllablesEn: 'Ke, Ko, Ha, Hi', syllablesTa: 'கே, கோ, ஹ, ஹி' },
  { id: 7, en: 'Pushya', ta: 'பூசம்', syllablesEn: 'Hu, He, Ho, Da', syllablesTa: 'ஹு, ஹே, ஹோ, ட' },
  { id: 8, en: 'Ashlesha', ta: 'ஆயில்யம்', syllablesEn: 'Di, Du, De, Do', syllablesTa: 'டி, டு, டே, டோ' },
  { id: 9, en: 'Magha', ta: 'மகம்', syllablesEn: 'Ma, Mi, Mu, Me', syllablesTa: 'ம, மி, மு, மே' },
  { id: 10, en: 'Purva Phalguni', ta: 'பூரம்', syllablesEn: 'Mo, Ta, Ti, Tu', syllablesTa: 'மோ, ட, டி, டு' },
  { id: 11, en: 'Uttara Phalguni', ta: 'உத்திரம்', syllablesEn: 'Te, To, Pa, Pi', syllablesTa: 'டே, டோ, ப, பி' },
  { id: 12, en: 'Hasta', ta: 'அஸ்தம்', syllablesEn: 'Pu, Sha, Na, Tha', syllablesTa: 'பூ, ஷ, ண, த' },
  { id: 13, en: 'Chitra', ta: 'சித்திரை', syllablesEn: 'Pe, Po, Ra, Ri', syllablesTa: 'பே, போ, ர, ரி' },
  { id: 14, en: 'Swati', ta: 'சுவாதி', syllablesEn: 'Ru, Re, Ro, Ta', syllablesTa: 'ரு, ரே, ரோ, த' },
  { id: 15, en: 'Vishakha', ta: 'விசாகம்', syllablesEn: 'Ti, Tu, Te, To', syllablesTa: 'தி, து, தே, தோ' },
  { id: 16, en: 'Anuradha', ta: 'அனுஷம்', syllablesEn: 'Na, Ni, Nu, Ne', syllablesTa: 'ந, நி, நு, நே' },
  { id: 17, en: 'Jyeshtha', ta: 'கேட்டை', syllablesEn: 'No, Ya, Yi, Yu', syllablesTa: 'நோ, ய, யி, யு' },
  { id: 18, en: 'Mula', ta: 'மூலம்', syllablesEn: 'Ye, Yo, Bha, Bhi', syllablesTa: 'யே, யோ, ப, பி' },
  { id: 19, en: 'Purva Ashadha', ta: 'பூராடம்', syllablesEn: 'Bhu, Dha, Pha, Dha', syllablesTa: 'பூ, த, ப, ட' },
  { id: 20, en: 'Uttara Ashadha', ta: 'உத்திராடம்', syllablesEn: 'Bhe, Bho, Ja, Ji', syllablesTa: 'பே, போ, ஜ, ஜி' },
  { id: 21, en: 'Shravana', ta: 'திருவோணம்', syllablesEn: 'Ju, Je, Jo, Gha', syllablesTa: 'ஜு, ஜே, ஜோ, க' },
  { id: 22, en: 'Dhanishta', ta: 'அவிட்டம்', syllablesEn: 'Ga, Gi, Gu, Ge', syllablesTa: 'க, கி, கு, கே' },
  { id: 23, en: 'Shatabhisha', ta: 'சதயம்', syllablesEn: 'Go, Sa, Si, Su', syllablesTa: 'கோ, ச, சி, சு' },
  { id: 24, en: 'Purva Bhadrapada', ta: 'பூரட்டாதி', syllablesEn: 'Se, So, Da, Di', syllablesTa: 'சே, சோ, த, தி' },
  { id: 25, en: 'Uttara Bhadrapada', ta: 'உத்திரட்டாதி', syllablesEn: 'Du, Tha, Jha, Da', syllablesTa: 'து, த, ஜ, த' },
  { id: 26, en: 'Revati', ta: 'ரேவதி', syllablesEn: 'De, Do, Cha, Chi', syllablesTa: 'தே, தோ, ச, சி' }
];

export const VEHICLE_COLORS = [
  { id: 'white', en: 'White / Pearl', ta: 'வெள்ளை / முத்து', num: 2 },
  { id: 'silver', en: 'Silver / Metallic', ta: 'வெள்ளி / சில்வர்', num: 6 },
  { id: 'red', en: 'Red / Maroon', ta: 'சிவப்பு / மெரூன்', num: 9 },
  { id: 'blue', en: 'Blue / Sky Blue', ta: 'நீலம்', num: 6 },
  { id: 'black', en: 'Black / Dark Grey', ta: 'கருப்பு / டார்க் கிரே', num: 8 },
  { id: 'green', en: 'Green / Olive', ta: 'பச்சை', num: 5 },
  { id: 'yellow', en: 'Yellow / Gold / Beige', ta: 'மஞ்சள் / தங்கம்', num: 3 }
];

export function reduceToSingleDigit(num) {
  let n = Math.abs(parseInt(num, 10) || 0);
  if (n === 0) return 0;
  while (n > 9) {
    let sum = 0;
    for (const ch of String(n)) sum += parseInt(ch, 10);
    n = sum;
  }
  return n;
}

export function computeDobNumbers(dob = '') {
  if (!dob || !/^\d{4}-\d{2}-\d{2}$/.test(dob)) {
    return { valid: false, birthNum: null, lifePathNum: null, birthPlanet: null, lifePlanet: null };
  }
  const [y, m, d] = dob.split('-').map((v) => parseInt(v, 10));
  const birthNum = reduceToSingleDigit(d);
  const totalDigits = `${d}${m}${y}`.split('').reduce((s, c) => s + parseInt(c, 10), 0);
  const lifePathNum = reduceToSingleDigit(totalDigits);
  return {
    valid: true,
    day: d,
    month: m,
    year: y,
    birthCompound: d,
    lifeCompound: totalDigits,
    birthNum,
    lifePathNum,
    birthPlanet: PLANET_INFO[birthNum],
    lifePlanet: PLANET_INFO[lifePathNum]
  };
}

export function computeLoShuGrid(dob = '') {
  const counts = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0, 6: 0, 7: 0, 8: 0, 9: 0 };
  if (!dob || !/^\d{4}-\d{2}-\d{2}$/.test(dob)) {
    return { valid: false, counts, missing: [], planes: [] };
  }
  const dobInfo = computeDobNumbers(dob);
  const digitsOnly = dob.replace(/-/g, '').split('').map((c) => parseInt(c, 10));
  digitsOnly.forEach((n) => { if (n >= 1 && n <= 9) counts[n] += 1; });
  // Include Psychic (if day >= 10) and Destiny numbers into Lo Shu Grid per Vedic Lo Shu standard
  if (dobInfo.day >= 10 && dobInfo.birthNum) counts[dobInfo.birthNum] += 1;
  if (dobInfo.lifePathNum) counts[dobInfo.lifePathNum] += 1;

  const missingRemedies = {
    1: { en: 'Offer water to Sun, wear copper/gold, keep North-East bright.', ta: 'சூரிய வழிபாடு, செம்பு மோதிரம், வடகிழக்கு ஒளி.' },
    2: { en: 'Respect mother, wear silver/pearl, keep a water fountain in North-West.', ta: 'தாய் ஆசி, வெள்ளி அணிகலன், சந்திர வழிபாடு.' },
    3: { en: 'Wear yellow on Thursday, honor teachers/elders, keep wooden accents.', ta: 'வியாழன் மஞ்சள் உடை, குரு/பெரியோர் ஆசி.' },
    4: { en: 'Keep workspace clutter-free, feed birds, wear Tulsi/wooden bead.', ta: 'தூய்மை, பறவைகளுக்கு உணவு, துளசி மாலை.' },
    5: { en: 'Use green accents, feed cows, worship Lord Vishnu on Wednesday.', ta: 'புதன் பச்சை நிறம், மகாவிஷ்ணு வழிபாடு.' },
    6: { en: 'Keep South-East clean, wear white/silver on Friday, practice gratitude.', ta: 'வெள்ளி வெள்ளை உடை, மகாலட்சுமி வழிபாடு.' },
    7: { en: 'Worship Lord Ganesha, donate to needy, practice quiet meditation.', ta: 'விநாயகர் வழிபாடு, தியானம், தானம்.' },
    8: { en: 'Help workers/elderly on Saturday, light sesame oil lamp.', ta: 'சனிக்கிழமை எள் தீபம், உழைப்பாளிகளுக்கு உதவி.' },
    9: { en: 'Wear red coral/red thread on Tuesday, worship Lord Murugan.', ta: 'செவ்வாய் முருகன் வழிபாடு, சிவப்பு கயிறு.' }
  };

  const missing = [1, 2, 3, 4, 5, 6, 7, 8, 9]
    .filter((n) => counts[n] === 0)
    .map((n) => ({ num: n, planet: PLANET_INFO[n], remedy: missingRemedies[n] }));

  const planeDefs = [
    { nums: [4, 9, 2], en: 'Mental Plane (Memory & Intellect)', ta: 'அறிவுத் தளம் (ஞாபக சக்தி)' },
    { nums: [3, 5, 7], en: 'Emotional Plane (Heart & Intuition)', ta: 'உணர்வுத் தளம் (பக்தி & அன்பு)' },
    { nums: [8, 1, 6], en: 'Practical Plane (Logic & Execution)', ta: 'செயல் தளம் (நடைமுறை வெற்றி)' },
    { nums: [4, 3, 8], en: 'Thought Plane (Planning & Strategy)', ta: 'சிந்தனைத் தளம் (திட்டமிடல்)' },
    { nums: [9, 5, 1], en: 'Willpower Plane (Determination)', ta: 'மன உறுதித் தளம் (வெற்றி)' },
    { nums: [2, 7, 6], en: 'Action Plane (Physical Drive)', ta: 'முயற்சித் தளம் (உழைப்பு)' },
    { nums: [4, 5, 6], en: 'Golden Rajayoga (Wealth & Fortune)', ta: 'தங்க ராஜயோகம் (செல்வம்)' },
    { nums: [2, 5, 8], en: 'Silver Rajayoga (Property & Stability)', ta: 'வெள்ளி ராஜயோகம் (சொத்து)' }
  ];

  const planes = planeDefs.map((p) => ({
    ...p,
    complete: p.nums.every((n) => counts[n] > 0),
    presentCount: p.nums.filter((n) => counts[n] > 0).length
  }));

  return { valid: true, counts, missing, planes };
}

export function computePersonalYear(dob = '', year = new Date().getFullYear()) {
  if (!dob || !/^\d{4}-\d{2}-\d{2}$/.test(dob)) return null;
  const [, m, d] = dob.split('-').map((v) => parseInt(v, 10));
  const sum = `${d}${m}${year}`.split('').reduce((s, c) => s + parseInt(c, 10), 0);
  const py = reduceToSingleDigit(sum);
  return { year, num: py, planet: PLANET_INFO[py] };
}

export function getCompatibilityWithDob(targetSingle, dobInfo) {
  if (!targetSingle || !dobInfo?.valid) {
    return { score: 75, statusEn: 'Neutral', statusTa: 'நடுநிலை', tone: 'amber' };
  }
  const evaluate = (baseNum) => {
    const p = PLANET_INFO[baseNum];
    if (!p) return 0;
    if (p.friends.includes(targetSingle)) return 2;
    if (p.enemies.includes(targetSingle)) return -2;
    return 0;
  };
  const bScore = evaluate(dobInfo.birthNum);
  const lScore = evaluate(dobInfo.lifePathNum);
  const sum = bScore + lScore;

  if (sum >= 3) return { score: 96, statusEn: 'Highly Auspicious', statusTa: 'மிகச் சிறப்பு (யோகம்)', tone: 'emerald' };
  if (sum >= 1) return { score: 82, statusEn: 'Friendly / Good', statusTa: 'நட்பு (நன்று)', tone: 'emerald' };
  if (sum === 0) return { score: 65, statusEn: 'Neutral / Balanced', statusTa: 'சமம் (நடுநிலை)', tone: 'amber' };
  if (sum >= -2) return { score: 42, statusEn: 'Mild Friction', statusTa: 'சுமார் (கவனம்)', tone: 'orange' };
  return { score: 25, statusEn: 'Unfavorable (Avoid)', statusTa: 'பகை (தவிர்க்கவும்)', tone: 'rose' };
}

export function getCompoundMeaning(compound) {
  if (COMPOUND_MEANINGS[compound]) return COMPOUND_MEANINGS[compound];
  const single = reduceToSingleDigit(compound);
  const p = PLANET_INFO[single];
  return {
    rating: [1, 3, 5, 6, 9].includes(single) ? 'Auspicious' : 'Moderate',
    ta: [1, 3, 5, 6, 9].includes(single) ? 'நன்று' : 'மிதம்',
    en: p ? `Vibrates to ${single} (${p.en}) — ${p.traitsEn}.` : 'Balanced vibration.',
    taDesc: p ? `எண் ${single} (${p.ta}) ஆதிக்கம் — ${p.traitsTa}.` : 'சமநிலை அதிர்வு.'
  };
}

export function analyzeChaldeanText(rawText = '', dob = '', system = 'chaldean') {
  const table = system === 'pythagorean' ? PYTHAGOREAN_VALUES : CHALDEAN_VALUES;
  const clean = (rawText || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
  let total = 0;
  let vowelSum = 0;
  let consonantSum = 0;
  const breakdown = [];
  for (const ch of clean) {
    const val = /\d/.test(ch) ? parseInt(ch, 10) : (table[ch] || 0);
    total += val;
    if (VOWELS.has(ch)) vowelSum += val;
    else if (/[A-Z]/.test(ch)) consonantSum += val;
    breakdown.push({ ch, val });
  }
  const single = reduceToSingleDigit(total);
  const soulUrge = reduceToSingleDigit(vowelSum);
  const personality = reduceToSingleDigit(consonantSum);
  const firstLetter = clean.match(/[A-Z]/)?.[0] || '';
  const firstLetterVal = firstLetter ? (table[firstLetter] || 0) : 0;

  const dobInfo = computeDobNumbers(dob);
  const compat = getCompatibilityWithDob(single, dobInfo);
  const planet = PLANET_INFO[single] || null;
  const compoundMeta = getCompoundMeaning(total);
  const masterMeta = MASTER_NUMBERS[total] || null;
  const karmicMeta = KARMIC_DEBT_NUMBERS[total] || null;

  return {
    system,
    clean,
    breakdown,
    compound: total,
    single,
    soulUrge,
    personality,
    firstLetter,
    firstLetterVal,
    planet,
    compoundMeta,
    masterMeta,
    karmicMeta,
    dobInfo,
    compat
  };
}

export function generateSpellingOptimizations(baseName = '', dob = '', mode = 'child', system = 'chaldean') {
  const trimmed = (baseName || '').trim();
  if (!trimmed || trimmed.length < 2) return [];

  const dobInfo = computeDobNumbers(dob);
  const candidates = new Set();

  // Phonetic spelling variations
  const words = trimmed.split(/\s+/);
  const primary = words[0];
  const rest = words.slice(1).join(' ');
  const suffix = rest ? ` ${rest}` : '';

  const vowelPairs = [
    [/a/i, 'aa'], [/i/i, 'ee'], [/u/i, 'oo'], [/e/i, 'ee'],
    [/aa/i, 'a'], [/ee/i, 'i'], [/oo/i, 'u'],
    [/sh/i, 'ssh'], [/th/i, 't'], [/t/i, 'th'], [/n$/i, 'nn'], [/r$/i, 'rr'], [/k$/i, 'kk'],
    [/y/i, 'i'], [/i$/i, 'ee'], [/a$/i, 'aa'], [/h$/i, '']
  ];

  vowelPairs.forEach(([re, rep]) => {
    if (re.test(primary)) {
      candidates.add(primary.replace(re, rep) + suffix);
    }
  });

  if (mode === 'child') {
    candidates.add(`${primary}a${suffix}`);
    candidates.add(`${primary}i${suffix}`);
    candidates.add(`${primary}n${suffix}`);
  } else {
    ['Sri ', 'Sree ', 'Om ', 'New '].forEach((pre) => candidates.add(`${pre}${trimmed}`));
    [' Tech', ' Enterprises', ' Traders', ' Ventures', ' LLP'].forEach((suf) => candidates.add(`${trimmed}${suf}`));
  }

  const results = [];
  for (const cand of candidates) {
    if (cand.toLowerCase() === trimmed.toLowerCase()) continue;
    const res = analyzeChaldeanText(cand, dob, system);
    const isGoodCompound = AUSPICIOUS_COMPOUNDS.has(res.compound) || res.compoundMeta.rating === 'Auspicious';
    if (res.compat.score >= 80 || isGoodCompound) {
      results.push({ name: cand, ...res, isGoodCompound });
    }
  }

  return results
    .sort((a, b) => (b.compat.score + (b.isGoodCompound ? 12 : 0)) - (a.compat.score + (a.isGoodCompound ? 12 : 0)))
    .slice(0, 6);
}

export function getRecommendedCompoundTargets(dob = '', currentCompound = 0) {
  const dobInfo = computeDobNumbers(dob);
  const auspiciousList = Array.from(AUSPICIOUS_COMPOUNDS).sort((a, b) => a - b);
  return auspiciousList
    .map((comp) => {
      const single = reduceToSingleDigit(comp);
      const compat = getCompatibilityWithDob(single, dobInfo);
      const planet = PLANET_INFO[single];
      const delta = comp - (currentCompound || 0);
      return { compound: comp, single, planet, compat, delta };
    })
    .filter((item) => !dobInfo.valid || item.compat.score >= 80)
    .sort((a, b) => Math.abs(a.delta) - Math.abs(b.delta))
    .slice(0, 8);
}

export function generateTargetedCorrections(baseName = '', dob = '', mode = 'personal', categoryId = 'tech', system = 'chaldean') {
  const trimmed = (baseName || '').trim();
  if (!trimmed || trimmed.length < 2) return [];

  const candidates = new Set();
  const words = trimmed.split(/\s+/);
  const primary = words[0];
  const rest = words.slice(1).join(' ');
  const suffix = rest ? ` ${rest}` : '';

  const rules = [
    [/a/i, 'aa'], [/i/i, 'ee'], [/u/i, 'oo'], [/e/i, 'ee'],
    [/aa/i, 'a'], [/ee/i, 'i'], [/oo/i, 'u'],
    [/sh/i, 'ssh'], [/th/i, 't'], [/t/i, 'th'], [/dh/i, 'd'], [/bh/i, 'b'],
    [/n$/i, 'nn'], [/r$/i, 'rr'], [/k$/i, 'kk'], [/l$/i, 'll'], [/s$/i, 'ss'],
    [/y/i, 'i'], [/i/i, 'y'], [/v/i, 'w'], [/ph/i, 'f'],
    [/i$/i, 'ee'], [/a$/i, 'aa'], [/h$/i, ''], [/([a-z])\1/i, '$1']
  ];

  rules.forEach(([re, rep]) => {
    if (re.test(primary)) {
      candidates.add(primary.replace(re, rep) + suffix);
    }
  });

  // Also test appending common auspicious single-value or harmonic letters
  ['a', 'i', 'e', 'n', 'h'].forEach((ch) => {
    candidates.add(`${primary}${ch}${suffix}`);
  });

  if (mode === 'business') {
    ['Sri ', 'Sree ', 'Om ', 'New '].forEach((pre) => candidates.add(`${pre}${trimmed}`));
    [' Tech', ' Enterprises', ' Traders', ' Ventures', ' Solutions', ' LLP'].forEach((suf) => candidates.add(`${trimmed}${suf}`));
  }

  const catObj = BUSINESS_CATEGORIES.find((c) => c.id === categoryId);
  const results = [];
  for (const cand of candidates) {
    if (cand.toLowerCase() === trimmed.toLowerCase()) continue;
    const res = analyzeChaldeanText(cand, dob, system);
    const isGoodCompound = AUSPICIOUS_COMPOUNDS.has(res.compound) || res.compoundMeta.rating === 'Auspicious';
    const industryMatch = mode === 'business' && catObj ? catObj.idealNumbers.includes(res.single) : false;
    const rankScore = res.compat.score + (isGoodCompound ? 15 : 0) + (industryMatch ? 8 : 0);
    results.push({ name: cand, ...res, isGoodCompound, industryMatch, rankScore });
  }

  return results
    .sort((a, b) => b.rankScore - a.rankScore)
    .slice(0, 12);
}

export function analyzeVehiclePlateFull(plate = '', dob = '', vehicleColor = 'white', system = 'chaldean') {
  const clean = (plate || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
  const digitsMatch = clean.match(/\d+$/);
  const lastDigits = digitsMatch ? digitsMatch[0] : clean.replace(/[^0-9]/g, '');
  const digitsSum = lastDigits.split('').reduce((s, c) => s + parseInt(c, 10), 0);
  const digitsSingle = reduceToSingleDigit(digitsSum);

  // Series + Digits (e.g., AB1905)
  const seriesMatch = clean.match(/[A-Z]+\d+$/);
  const seriesPart = seriesMatch ? seriesMatch[0] : clean;
  const seriesAnalysis = analyzeChaldeanText(seriesPart, dob, system);

  const fullAnalysis = analyzeChaldeanText(clean, dob, system);
  const dobInfo = fullAnalysis.dobInfo;
  const digitsCompat = getCompatibilityWithDob(digitsSingle, dobInfo);
  const digitsPlanet = PLANET_INFO[digitsSingle] || null;
  const digitsCompoundMeta = getCompoundMeaning(digitsSum);

  const colorObj = VEHICLE_COLORS.find((c) => c.id === vehicleColor) || VEHICLE_COLORS[0];
  const colorCompat = getCompatibilityWithDob(colorObj.num, dobInfo);

  // Auspicious 4-digit endings tuned to DOB
  const auspiciousSingles = dobInfo.valid
    ? [1, 3, 5, 6, 9, 2, 7].filter((n) => getCompatibilityWithDob(n, dobInfo).score >= 80)
    : [1, 5, 6, 9];
  const sampleEndings = [];
  for (const s of auspiciousSingles.slice(0, 4)) {
    const candidates = {
      1: ['1009', '1900', '2701', '3700'],
      2: ['1109', '2009', '2900', '1019'],
      3: ['1209', '2109', '3009', '1119'],
      4: ['1309', '2209', '3109', '4009'],
      5: ['1409', '2309', '3209', '5009'],
      6: ['1509', '2409', '3309', '4209'],
      7: ['1609', '2509', '3409', '1069'],
      8: ['1709', '2609', '3509', '4409'],
      9: ['1809', '2709', '3609', '4509']
    }[s] || ['1009'];
    sampleEndings.push({ single: s, planet: PLANET_INFO[s], numbers: candidates });
  }

  return {
    clean,
    lastDigits,
    digitsSum,
    digitsSingle,
    digitsPlanet,
    digitsCompoundMeta,
    digitsCompat,
    seriesPart,
    seriesAnalysis,
    fullAnalysis,
    dobInfo,
    colorObj,
    colorCompat,
    sampleEndings
  };
}

export const BUSINESS_CATEGORIES = [
  { id: 'tech', en: 'IT, Software & Media', ta: 'தகவல் தொழில்நுட்பம் & ஊடகம்', idealNumbers: [5, 1, 4, 3] },
  { id: 'finance', en: 'Finance, Banking & Consultancy', ta: 'நிதி, வங்கி & ஆலோசனை', idealNumbers: [3, 5, 6, 1] },
  { id: 'retail', en: 'Retail, Textiles & Luxury', ta: 'வணிகம், ஜவுளி & ஆடம்பரப் பொருட்கள்', idealNumbers: [6, 5, 3, 2] },
  { id: 'realestate', en: 'Real Estate, Construction & Auto', ta: 'ரியல் எஸ்டேட், கட்டுமானம் & வாகனம்', idealNumbers: [9, 8, 1, 4] },
  { id: 'food', en: 'Food, Hospitality & Healthcare', ta: 'உணவகம், விருந்தோம்பல் & மருத்துவம்', idealNumbers: [2, 6, 3, 9] },
  { id: 'education', en: 'Education, Training & Astrology', ta: 'கல்வி, பயிற்சி & ஆன்மீகம்', idealNumbers: [3, 7, 1, 5] }
];

export const CURATED_CHILD_NAMES = [
  { name: 'Aarav', gender: 'boy', meaningEn: 'Peaceful, wise', meaningTa: 'அமைதியான, ஞானமுள்ள' },
  { name: 'Adhvik', gender: 'boy', meaningEn: 'Unique', meaningTa: 'தனித்துவமான' },
  { name: 'Akshath', gender: 'boy', meaningEn: 'Unbreakable, sacred rice', meaningTa: 'அழியாத, அட்சதை' },
  { name: 'Arjun', gender: 'boy', meaningEn: 'Bright, heroic', meaningTa: 'பிரகாசமான, வீரன்' },
  { name: 'Dharshan', gender: 'boy', meaningEn: 'Vision, divine sight', meaningTa: 'தரிசனம்' },
  { name: 'Dhruv', gender: 'boy', meaningEn: 'Pole star, steadfast', meaningTa: 'துருவ நட்சத்திரம்' },
  { name: 'Harish', gender: 'boy', meaningEn: 'Lord Vishnu/Shiva', meaningTa: 'ஹரி ஈசன்' },
  { name: 'Karthik', gender: 'boy', meaningEn: 'Lord Murugan', meaningTa: 'முருகப்பெருமான்' },
  { name: 'Kavin', gender: 'boy', meaningEn: 'Handsome, poetic', meaningTa: 'அழகிய, கவித்துவம்' },
  { name: 'Mithran', gender: 'boy', meaningEn: 'Friend, Sun', meaningTa: 'நண்பன், சூரியன்' },
  { name: 'Nithin', gender: 'boy', meaningEn: 'Master of ethics', meaningTa: 'நீதிமான்' },
  { name: 'Pranav', gender: 'boy', meaningEn: 'Sacred Om', meaningTa: 'பிரணவம் (ஓம்)' },
  { name: 'Rishi', gender: 'boy', meaningEn: 'Sage, seer', meaningTa: 'ரிஷி, ஞானி' },
  { name: 'Rohan', gender: 'boy', meaningEn: 'Ascending', meaningTa: 'உயரும் இயல்பு' },
  { name: 'Siddharth', gender: 'boy', meaningEn: 'Accomplished', meaningTa: 'சித்தார்த்தன்' },
  { name: 'Vikram', gender: 'boy', meaningEn: 'Valor', meaningTa: 'வீரம்' },
  { name: 'Vihaan', gender: 'boy', meaningEn: 'Dawn', meaningTa: 'விடியல்' },
  { name: 'Yashwanth', gender: 'boy', meaningEn: 'Glorious', meaningTa: 'புகழ்மிக்க' },
  { name: 'Aadhya', gender: 'girl', meaningEn: 'First power, Goddess Durga', meaningTa: 'ஆதி சக்தி' },
  { name: 'Aaradhya', gender: 'girl', meaningEn: 'Worshipped', meaningTa: 'வணங்கத்தக்கவள்' },
  { name: 'Ananya', gender: 'girl', meaningEn: 'Incomparable', meaningTa: 'இணையற்றவள்' },
  { name: 'Diya', gender: 'girl', meaningEn: 'Lamp, light', meaningTa: 'தீபம், ஒளி' },
  { name: 'Harini', gender: 'girl', meaningEn: 'Graceful deer, Lakshmi', meaningTa: 'மான் போன்ற, லட்சுமி' },
  { name: 'Iniya', gender: 'girl', meaningEn: 'Sweet, pleasant', meaningTa: 'இனியவள்' },
  { name: 'Janani', gender: 'girl', meaningEn: 'Mother, creator', meaningTa: 'தாய், ஜனனி' },
  { name: 'Kavya', gender: 'girl', meaningEn: 'Poetry', meaningTa: 'காவியம்' },
  { name: 'Keerthana', gender: 'girl', meaningEn: 'Devotional song', meaningTa: 'கீர்த்தனை' },
  { name: 'Lakshmi', gender: 'girl', meaningEn: 'Goddess of wealth', meaningTa: 'செல்வத் திருமகள்' },
  { name: 'Meenakshi', gender: 'girl', meaningEn: 'Fish-eyed Goddess', meaningTa: 'மீனாட்சி' },
  { name: 'Nethra', gender: 'girl', meaningEn: 'Eyes, leader', meaningTa: 'கண்கள்' },
  { name: 'Nila', gender: 'girl', meaningEn: 'Moonlight', meaningTa: 'நிலா' },
  { name: 'Roshni', gender: 'girl', meaningEn: 'Brightness', meaningTa: 'பிரகாசம்' },
  { name: 'Sahana', gender: 'girl', meaningEn: 'Patience, raga', meaningTa: 'பொறுமை, சஹானா' },
  { name: 'Shruti', gender: 'girl', meaningEn: 'Sacred melody', meaningTa: 'சுருதி, வேதம்' },
  { name: 'Srinidhi', gender: 'girl', meaningEn: 'Treasure of Lakshmi', meaningTa: 'ஸ்ரீநிதி' },
  { name: 'Tanvi', gender: 'girl', meaningEn: 'Slender, Goddess Durga', meaningTa: 'தேன்மொழி, துர்க்கை' },
  { name: 'Yazhini', gender: 'girl', meaningEn: 'Melodious harp', meaningTa: 'யாழினி' }
];

export const PERSONAL_YEAR_THEMES = {
  1: { en: 'New beginnings, leadership, fresh ventures & self-growth.', ta: 'புதிய தொடக்கம், தலைமைப் பதவி, சுய முன்னேற்றம்.' },
  2: { en: 'Partnerships, diplomacy, patience & emotional harmony.', ta: 'கூட்டு முயற்சி, பொறுமை, குடும்ப ஒற்றுமை.' },
  3: { en: 'Expansion, creativity, learning, marriage & financial luck.', ta: 'வளர்ச்சி, கல்வி, சுப காரியம், தன வரவு.' },
  4: { en: 'Hard work, structured planning, property & steady foundation.', ta: 'திட்டமிட்ட உழைப்பு, சொத்து சேர்க்கை, நிலைத்தன்மை.' },
  5: { en: 'Travel, business growth, communication & dynamic change.', ta: 'பயணம், வியாபார லாபம், புதிய வாய்ப்புகள்.' },
  6: { en: 'Family joy, marriage, luxury, vehicle & home comfort.', ta: 'குடும்ப மகிழ்ச்சி, திருமணம், வீடு/வாகன யோகம்.' },
  7: { en: 'Spiritual insight, research, specialization & inner clarity.', ta: 'ஆன்மீக வளர்ச்சி, ஆராய்ச்சி, தனித்துவ வெற்றி.' },
  8: { en: 'Career authority, karmic rewards, finance & discipline.', ta: 'தொழில் உயர்வு, பொருளாதார பலம், கடின உழைப்புப் பலன்.' },
  9: { en: 'Completion, recognition, charitable deeds & breakthroughs.', ta: 'முழுமை, புகழ், தர்ம சிந்தனை, புதிய திருப்பம்.' }
};

export function computeNineYearForecast(dob = '', startYear = new Date().getFullYear()) {
  if (!dob || !/^\d{4}-\d{2}-\d{2}$/.test(dob)) return [];
  const [, m, d] = dob.split('-').map((v) => parseInt(v, 10));
  const dobInfo = computeDobNumbers(dob);
  const rows = [];
  for (let i = 0; i < 9; i++) {
    const yr = startYear + i;
    const sum = `${d}${m}${yr}`.split('').reduce((s, c) => s + parseInt(c, 10), 0);
    const num = reduceToSingleDigit(sum);
    const compat = getCompatibilityWithDob(num, dobInfo);
    rows.push({
      year: yr,
      num,
      planet: PLANET_INFO[num],
      theme: PERSONAL_YEAR_THEMES[num],
      compat
    });
  }
  return rows;
}

export function analyzeMobileNumber(phone = '', dob = '') {
  const digits = (phone || '').replace(/\D/g, '');
  const dobInfo = computeDobNumbers(dob);
  if (!digits) {
    return { valid: false, digits: '', total: 0, single: 0, last4: '', last4Single: 0, counts: {}, dobInfo };
  }
  const total = digits.split('').reduce((s, c) => s + parseInt(c, 10), 0);
  const single = reduceToSingleDigit(total);
  const last4 = digits.slice(-4);
  const last4Sum = last4.split('').reduce((s, c) => s + parseInt(c, 10), 0);
  const last4Single = reduceToSingleDigit(last4Sum);

  const counts = {};
  for (let i = 0; i <= 9; i++) counts[i] = 0;
  digits.split('').forEach((c) => { counts[parseInt(c, 10)] += 1; });

  const compat = getCompatibilityWithDob(single, dobInfo);
  const last4Compat = getCompatibilityWithDob(last4Single, dobInfo);
  const planet = PLANET_INFO[single] || null;
  const compoundMeta = getCompoundMeaning(total);

  return {
    valid: true,
    digits,
    total,
    single,
    planet,
    compoundMeta,
    compat,
    last4,
    last4Sum,
    last4Single,
    last4Compat,
    last4Planet: PLANET_INFO[last4Single] || null,
    counts,
    dobInfo
  };
}

export const HOUSE_DIRECTIONS = [
  { id: 'east', en: 'East (Sun - 1)', ta: 'கிழக்கு (சூரியன்)', num: 1 },
  { id: 'north', en: 'North (Mercury - 5)', ta: 'வடக்கு (புதன்)', num: 5 },
  { id: 'northeast', en: 'North-East (Jupiter - 3)', ta: 'வடகிழக்கு (குரு)', num: 3 },
  { id: 'west', en: 'West (Saturn - 8)', ta: 'மேற்கு (சனி)', num: 8 },
  { id: 'south', en: 'South (Mars - 9)', ta: 'தெற்கு (செவ்வாய்)', num: 9 },
  { id: 'southeast', en: 'South-East (Venus - 6)', ta: 'தென்கிழக்கு (சுக்கிரன்)', num: 6 },
  { id: 'northwest', en: 'North-West (Moon - 2)', ta: 'வடமேற்கு (சந்திரன்)', num: 2 },
  { id: 'southwest', en: 'South-West (Rahu - 4)', ta: 'தென்மேற்கு (ராகு)', num: 4 }
];

export const HOUSE_VIBES = {
  1: { en: 'Independence, leadership, fresh starts & career ambition.', ta: 'சுய முயற்சி, தலைமைப் பண்பு, தொழில் உயர்வு.' },
  2: { en: 'Peaceful family life, nurturing warmth, harmony & guests.', ta: 'குடும்ப அமைதி, அன்பு, விருந்தோம்பல், மன நிம்மதி.' },
  3: { en: 'Joy, creativity, social gatherings, learning & abundance.', ta: 'மகிழ்ச்சி, கல்வி, சுப நிகழ்ச்சிகள், வளர்ச்சி.' },
  4: { en: 'Stability, disciplined routine, hard work & security.', ta: 'நிலைத்தன்மை, ஒழுங்கு, பாதுகாப்பு.' },
  5: { en: 'Lively energy, business networking, travel & communication.', ta: 'சுறுசுறுப்பு, வணிகத் தொடர்பு, மகிழ்ச்சி.' },
  6: { en: 'Domestic bliss, love, luxury, prosperity & artistic grace.', ta: 'இல்லற சுகம், செல்வம், சுகபோகம், அழகு.' },
  7: { en: 'Quiet sanctuary, meditation, study & spiritual peace.', ta: 'தியானம், கல்வி, ஆன்மீக அமைதி.' },
  8: { en: 'Financial power, property endurance & steady authority.', ta: 'பொருளாதார பலம், நிலையான சொத்து, அதிகாரம்.' },
  9: { en: 'Compassion, generosity, courage & protective energy.', ta: 'தைரியம், தர்மம், பாதுகாப்பு ஆற்றல்.' }
};

export function analyzeHouseNumber(doorNo = '', dob = '', facing = 'east', system = 'chaldean') {
  const res = analyzeChaldeanText(doorNo, dob, system);
  const dirObj = HOUSE_DIRECTIONS.find((d) => d.id === facing) || HOUSE_DIRECTIONS[0];
  const dirCompat = getCompatibilityWithDob(dirObj.num, res.dobInfo);
  const vibe = HOUSE_VIBES[res.single] || { en: '', ta: '' };
  return {
    ...res,
    valid: Boolean(res.clean),
    dirObj,
    dirCompat,
    vibe
  };
}

function pairHarmony(numA, numB) {
  if (!numA || !numB) return { score: 70, labelEn: 'Neutral', labelTa: 'சமம்', tone: 'amber' };
  const pA = PLANET_INFO[numA];
  const pB = PLANET_INFO[numB];
  const aLikesB = pA?.friends?.includes(numB);
  const bLikesA = pB?.friends?.includes(numA);
  const aDislikesB = pA?.enemies?.includes(numB);
  const bDislikesA = pB?.enemies?.includes(numA);

  if (numA === numB || (aLikesB && bLikesA)) {
    return { score: 96, labelEn: 'Best Harmony', labelTa: 'உத்தமப் பொருத்தம்', tone: 'emerald' };
  }
  if ((aLikesB && !bDislikesA) || (bLikesA && !aDislikesB)) {
    return { score: 84, labelEn: 'Good Compatibility', labelTa: 'நல்ல பொருத்தம்', tone: 'emerald' };
  }
  if (aDislikesB && bDislikesA) {
    return { score: 32, labelEn: 'Challenging (Remedy Advised)', labelTa: 'பகை (கவனம் தேவை)', tone: 'rose' };
  }
  if (aDislikesB || bDislikesA) {
    return { score: 52, labelEn: 'Mild Friction', labelTa: 'சுமார் (மிதம்)', tone: 'orange' };
  }
  return { score: 72, labelEn: 'Balanced / Neutral', labelTa: 'சமம் (நடுநிலை)', tone: 'amber' };
}

export function analyzePartnerNumerology(nameA = '', dobA = '', nameB = '', dobB = '', system = 'chaldean') {
  const aDob = computeDobNumbers(dobA);
  const bDob = computeDobNumbers(dobB);
  const aName = analyzeChaldeanText(nameA, dobA, system);
  const bName = analyzeChaldeanText(nameB, dobB, system);

  const birthMatch = pairHarmony(aDob.birthNum, bDob.birthNum);
  const lifeMatch = pairHarmony(aDob.lifePathNum, bDob.lifePathNum);
  const nameMatch = pairHarmony(aName.single, bName.single);

  const validBoth = aDob.valid && bDob.valid;
  const parts = [];
  if (validBoth) {
    parts.push(birthMatch.score, lifeMatch.score);
  }
  if (aName.single && bName.single) {
    parts.push(nameMatch.score);
  }
  const overallScore = parts.length ? Math.round(parts.reduce((s, v) => s + v, 0) / parts.length) : 0;
  let overallTone = 'amber';
  let overallEn = 'Enter both partners’ DOBs to calculate match';
  let overallTa = 'இருவரின் பிறந்த தேதியையும் உள்ளிடவும்';
  if (parts.length) {
    if (overallScore >= 80) {
      overallTone = 'emerald';
      overallEn = 'Highly Harmonious Partnership';
      overallTa = 'மிகச் சிறந்த பொருத்தம்';
    } else if (overallScore >= 60) {
      overallTone = 'amber';
      overallEn = 'Balanced & Workable Match';
      overallTa = 'நடுநிலையான பொருத்தம்';
    } else {
      overallTone = 'rose';
      overallEn = 'Needs Name Balancing / Adjustment';
      overallTa = 'பெயர் திருத்தம் மூலம் சமநிலை தேவை';
    }
  }

  return {
    aDob,
    bDob,
    aName,
    bName,
    birthMatch,
    lifeMatch,
    nameMatch,
    overallScore,
    overallTone,
    overallEn,
    overallTa
  };
}

// 1. Kua / Gua Number & Lucky Directions (Feng Shui / Lo Shu)
const KUA_DIRECTIONS = {
  1: { groupEn: 'East Group', groupTa: 'கிழக்குப் பிரிவு', luckyEn: ['South-East (Wealth)', 'East (Health)', 'South (Love)', 'North (Stability)'], luckyTa: ['தென்கிழக்கு (செல்வம்)', 'கிழக்கு (ஆரோக்கியம்)', 'தெற்கு (அன்பு)', 'வடக்கு (நிலைத்தன்மை)'], avoidEn: ['West', 'North-West', 'North-East', 'South-West'], avoidTa: ['மேற்கு', 'வடமேற்கு', 'வடகிழக்கு', 'தென்மேற்கு'] },
  2: { groupEn: 'West Group', groupTa: 'மேற்குப் பிரிவு', luckyEn: ['North-East (Wealth)', 'West (Health)', 'North-West (Love)', 'South-West (Stability)'], luckyTa: ['வடகிழக்கு (செல்வம்)', 'மேற்கு (ஆரோக்கியம்)', 'வடமேற்கு (அன்பு)', 'தென்மேற்கு (நிலைத்தன்மை)'], avoidEn: ['East', 'South-East', 'South', 'North'], avoidTa: ['கிழக்கு', 'தென்கிழக்கு', 'தெற்கு', 'வடக்கு'] },
  3: { groupEn: 'East Group', groupTa: 'கிழக்குப் பிரிவு', luckyEn: ['South (Wealth)', 'North (Health)', 'South-East (Love)', 'East (Stability)'], luckyTa: ['தெற்கு (செல்வம்)', 'வடக்கு (ஆரோக்கியம்)', 'தென்கிழக்கு (அன்பு)', 'கிழக்கு (நிலைத்தன்மை)'], avoidEn: ['South-West', 'North-East', 'West', 'North-West'], avoidTa: ['தென்மேற்கு', 'வடகிழக்கு', 'மேற்கு', 'வடமேற்கு'] },
  4: { groupEn: 'East Group', groupTa: 'கிழக்குப் பிரிவு', luckyEn: ['North (Wealth)', 'South (Health)', 'East (Love)', 'South-East (Stability)'], luckyTa: ['வடக்கு (செல்வம்)', 'தெற்கு (ஆரோக்கியம்)', 'கிழக்கு (அன்பு)', 'தென்கிழக்கு (நிலைத்தன்மை)'], avoidEn: ['North-West', 'West', 'South-West', 'North-East'], avoidTa: ['வடமேற்கு', 'மேற்கு', 'தென்மேற்கு', 'வடகிழக்கு'] },
  6: { groupEn: 'West Group', groupTa: 'மேற்குப் பிரிவு', luckyEn: ['West (Wealth)', 'North-East (Health)', 'South-West (Love)', 'North-West (Stability)'], luckyTa: ['மேற்கு (செல்வம்)', 'வடகிழக்கு (ஆரோக்கியம்)', 'தென்மேற்கு (அன்பு)', 'வடமேற்கு (நிலைத்தன்மை)'], avoidEn: ['South-East', 'East', 'North', 'South'], avoidTa: ['தென்கிழக்கு', 'கிழக்கு', 'வடக்கு', 'தெற்கு'] },
  7: { groupEn: 'West Group', groupTa: 'மேற்குப் பிரிவு', luckyEn: ['North-West (Wealth)', 'South-West (Health)', 'North-East (Love)', 'West (Stability)'], luckyTa: ['வடமேற்கு (செல்வம்)', 'தென்மேற்கு (ஆரோக்கியம்)', 'வடகிழக்கு (அன்பு)', 'மேற்கு (நிலைத்தன்மை)'], avoidEn: ['East', 'South-East', 'South', 'North'], avoidTa: ['கிழக்கு', 'தென்கிழக்கு', 'தெற்கு', 'வடக்கு'] },
  8: { groupEn: 'West Group', groupTa: 'மேற்குப் பிரிவு', luckyEn: ['South-West (Wealth)', 'North-West (Health)', 'West (Love)', 'North-East (Stability)'], luckyTa: ['தென்மேற்கு (செல்வம்)', 'வடமேற்கு (ஆரோக்கியம்)', 'மேற்கு (அன்பு)', 'வடகிழக்கு (நிலைத்தன்மை)'], avoidEn: ['South', 'North', 'East', 'South-East'], avoidTa: ['தெற்கு', 'வடக்கு', 'கிழக்கு', 'தென்கிழக்கு'] },
  9: { groupEn: 'East Group', groupTa: 'கிழக்குப் பிரிவு', luckyEn: ['East (Wealth)', 'South-East (Health)', 'North (Love)', 'South (Stability)'], luckyTa: ['கிழக்கு (செல்வம்)', 'தென்கிழக்கு (ஆரோக்கியம்)', 'வடக்கு (அன்பு)', 'தெற்கு (நிலைத்தன்மை)'], avoidEn: ['North-East', 'South-West', 'North-West', 'West'], avoidTa: ['வடகிழக்கு', 'தென்மேற்கு', 'வடமேற்கு', 'மேற்கு'] }
};

export function computeKuaNumber(dob = '', gender = 'male') {
  if (!dob || !/^\d{4}-\d{2}-\d{2}$/.test(dob)) return null;
  const year = parseInt(dob.split('-')[0], 10);
  const lastTwo = year % 100;
  const yrDigitSum = reduceToSingleDigit(lastTwo);
  let kua;
  if (gender === 'female') {
    kua = year >= 2000 ? reduceToSingleDigit(yrDigitSum + 6) : reduceToSingleDigit(yrDigitSum + 4);
    if (kua === 5) kua = 8;
  } else {
    kua = year >= 2000 ? reduceToSingleDigit(9 - yrDigitSum) : reduceToSingleDigit(10 - yrDigitSum);
    if (kua === 0) kua = 9;
    if (kua === 5) kua = 2;
  }
  return { kua, ...(KUA_DIRECTIONS[kua] || KUA_DIRECTIONS[1]) };
}

// 2. Personal Month & Personal Day (Daily Lucky Forecast)
export function computePersonalMonthAndDay(dob = '', refDate = new Date()) {
  if (!dob || !/^\d{4}-\d{2}-\d{2}$/.test(dob)) return null;
  const pyObj = computePersonalYear(dob, refDate.getFullYear());
  if (!pyObj) return null;
  const curMonth = refDate.getMonth() + 1;
  const curDay = refDate.getDate();
  const personalMonth = reduceToSingleDigit(pyObj.num + curMonth);
  const personalDay = reduceToSingleDigit(personalMonth + curDay);
  const dobInfo = computeDobNumbers(dob);

  return {
    personalYear: pyObj.num,
    personalMonth,
    monthPlanet: PLANET_INFO[personalMonth],
    monthTheme: PERSONAL_YEAR_THEMES[personalMonth],
    personalDay,
    dayPlanet: PLANET_INFO[personalDay],
    dayTheme: PERSONAL_YEAR_THEMES[personalDay],
    dayCompat: getCompatibilityWithDob(personalDay, dobInfo)
  };
}

// 4. 4 Pinnacle Cycles & 4 Challenge Numbers (Age-Wise Life Phases)
export function computePinnaclesAndChallenges(dob = '') {
  if (!dob || !/^\d{4}-\d{2}-\d{2}$/.test(dob)) return [];
  const [y, m, d] = dob.split('-').map((v) => parseInt(v, 10));
  const dobInfo = computeDobNumbers(dob);
  const rM = reduceToSingleDigit(m);
  const rD = reduceToSingleDigit(d);
  const rY = reduceToSingleDigit(y);

  const p1 = reduceToSingleDigit(rM + rD);
  const p2 = reduceToSingleDigit(rD + rY);
  const p3 = reduceToSingleDigit(p1 + p2);
  const p4 = reduceToSingleDigit(rM + rY);

  const c1 = Math.abs(rM - rD);
  const c2 = Math.abs(rD - rY);
  const c3 = Math.abs(c1 - c2);
  const c4 = Math.abs(rM - rY);

  const firstEnd = 36 - dobInfo.lifePathNum;
  const secondEnd = firstEnd + 9;
  const thirdEnd = secondEnd + 9;

  return [
    { cycle: 1, ageEn: `Age 0 – ${firstEnd}`, ageTa: `வயது 0 – ${firstEnd}`, pinnacle: p1, challenge: c1, planet: PLANET_INFO[p1], theme: PERSONAL_YEAR_THEMES[p1] },
    { cycle: 2, ageEn: `Age ${firstEnd + 1} – ${secondEnd}`, ageTa: `வயது ${firstEnd + 1} – ${secondEnd}`, pinnacle: p2, challenge: c2, planet: PLANET_INFO[p2], theme: PERSONAL_YEAR_THEMES[p2] },
    { cycle: 3, ageEn: `Age ${secondEnd + 1} – ${thirdEnd}`, ageTa: `வயது ${secondEnd + 1} – ${thirdEnd}`, pinnacle: p3, challenge: c3, planet: PLANET_INFO[p3], theme: PERSONAL_YEAR_THEMES[p3] },
    { cycle: 4, ageEn: `Age ${thirdEnd + 1}+`, ageTa: `வயது ${thirdEnd + 1}+`, pinnacle: p4, challenge: c4, planet: PLANET_INFO[p4], theme: PERSONAL_YEAR_THEMES[p4] }
  ];
}
