/**
 * Single Source of Truth for Astrojit Platform Modules & Sub-Features.
 * Adding any new module or sub-feature here automatically adds it to
 * Super Admin Subscription Plans enable/disable toggles!
 */
export const PLATFORM_MODULES = [
  {
    id: 'panchangam',
    en: 'Daily Panchangam & Gocharam',
    ta: 'தினசரி பஞ்சாங்கம் & கோச்சாரம்',
    subs: [
      { id: 'panchangam.sankalpam', en: 'Daily Puja Sankalpam & Ganesha Sloka', ta: 'தினசரி பூஜை சங்கல்பம் & சுலோகம்' },
      { id: 'panchangam.gocharam', en: 'Daily Gocharam (Planetary Transits)', ta: 'தினசரி கோச்சாரம்' },
      { id: 'panchangam.hora', en: 'Graha Hora, Gowri & Nalla Neram', ta: 'ஹோரை, கௌரி & நல்ல நேரம்' },
      { id: 'panchangam.moon', en: 'Moon Phase & Lunar Cycle', ta: 'சந்திர நிலை & பிறை' },
    ],
  },
  {
    id: 'rasi-palan',
    en: 'Daily Rasi Palan (12 Rasis)',
    ta: 'தினசரி ராசி பலன் (12 ராசிகள்)',
    subs: [
      { id: 'rasi-palan.daily', en: 'Daily Chandra Bala & 12-Rasi Predictions', ta: 'தினசரி சந்திர பலம் & 12 ராசி பலன்கள்' },
      { id: 'rasi-palan.share', en: 'WhatsApp Share & Print Card', ta: 'வாட்ஸ்அப் பகிர்வு & அச்சு' },
    ],
  },
  {
    id: 'horoscope',
    en: 'Horoscope (Charts, Analysis & Print)',
    ta: 'ஜாதகம் (கட்டங்கள், ஆய்வு & அச்சு)',
    subs: [
      { id: 'horoscope.screen', en: 'Horoscope Screen View', ta: 'ஜாதக திரைப் பார்வை' },
      { id: 'horoscope.onepage', en: '1-Page A4 Print (5mm)', ta: '1-பக்க A4 அச்சு' },
      { id: 'horoscope.booklet', en: 'Multi-Page Booklet Print', ta: 'புத்தக அச்சு' },
      { id: 'horoscope.chart.D1', en: 'D1 Rasi', ta: 'D1 ராசி' },
      { id: 'horoscope.chart.Bhava', en: 'Bhava Chart', ta: 'பாவக சக்கரம்' },
      { id: 'horoscope.chart.Gocharam', en: 'Gocharam Chart', ta: 'கோச்சாரம்' },
      { id: 'horoscope.chart.D2', en: 'D2 Hora', ta: 'D2 ஹோரை' },
      { id: 'horoscope.chart.D3', en: 'D3 Drekkana', ta: 'D3 திரேக்காணம்' },
      { id: 'horoscope.chart.D4', en: 'D4 Chaturthamsa', ta: 'D4 சதுர்த்தாம்சம்' },
      { id: 'horoscope.chart.D6', en: 'D6 Shashtamsa', ta: 'D6 ஷஷ்டாம்சம்' },
      { id: 'horoscope.chart.D7', en: 'D7 Saptamsa', ta: 'D7 சப்தாம்சம்' },
      { id: 'horoscope.chart.D8', en: 'D8 Ashtamsa', ta: 'D8 அஷ்டாம்சம்' },
      { id: 'horoscope.chart.D9', en: 'D9 Navamsa', ta: 'D9 நவாம்சம்' },
      { id: 'horoscope.chart.D10', en: 'D10 Dasamsa', ta: 'D10 தசாம்சம்' },
      { id: 'horoscope.chart.D12', en: 'D12 Dwadasamsa', ta: 'D12 துவாதசாம்சம்' },
      { id: 'horoscope.chart.D16', en: 'D16 Shodasamsa', ta: 'D16 ஷோடசாம்சம்' },
      { id: 'horoscope.chart.D20', en: 'D20 Vimsamsa', ta: 'D20 விம்சாம்சம்' },
      { id: 'horoscope.chart.D24', en: 'D24 Chaturvimsamsa', ta: 'D24 சதுர்விம்சாம்சம்' },
      { id: 'horoscope.chart.D27', en: 'D27 Saptavimsamsa', ta: 'D27 சப்தவிம்சாம்சம்' },
      { id: 'horoscope.chart.D30', en: 'D30 Trimsamsa', ta: 'D30 திரிம்சாம்சம்' },
      { id: 'horoscope.chart.D40', en: 'D40 Khavedamsa', ta: 'D40 கவேதாம்சம்' },
      { id: 'horoscope.chart.D45', en: 'D45 Akshavedamsa', ta: 'D45 அக்ஷவேதாம்சம்' },
      { id: 'horoscope.chart.D60', en: 'D60 Shashtiamsa', ta: 'D60 சஷ்டியாம்சம்' },
      { id: 'horoscope.planets', en: 'Planetary Positions Table', ta: 'கிரக நிலை அட்டவணை' },
      { id: 'horoscope.sripati', en: 'Sripati Bhava Sphutam', ta: 'ஸ்ரீபதி பாவ ஸ்புடம்' },
      { id: 'horoscope.shadbala', en: 'Shadbala & Bhava Bala', ta: 'ஷட்பலம் & பாவக பலம்' },
      { id: 'horoscope.ashtakavarga', en: 'Ashtakavarga (337 Bindus)', ta: 'அஷ்டகவர்க்கம்' },
      { id: 'horoscope.dasha', en: 'Vimshottari Dasha & Bhukti', ta: 'விம்சோத்தரி தசா-புக்தி' },
      { id: 'horoscope.hora', en: 'Planetary Hora (Orai)', ta: 'ஹோரை கணிதம்' },
      { id: 'horoscope.shodashavarga', en: 'Shodashavarga Strength', ta: 'ஷோடசவர்க்க பலம்' },
    ],
  },
  {
    id: 'matchmaking',
    en: 'Marriage Match Making',
    ta: 'திருமணப் பொருத்தம்',
    subs: [
      { id: 'matchmaking.tamil', en: '1. Tamil 10 Porutham (Dasha Porutham)', ta: '1. தமிழ் 10 பொருத்தம்' },
      { id: 'matchmaking.ashtakoota', en: '2. Ashtakoota 36 Gunas', ta: '2. அஷ்டகூடம் 36 குணங்கள்' },
      { id: 'matchmaking.chevvai', en: '3. Chevvai (Guja) Dosha & Dasha', ta: '3. செவ்வாய் தோஷம் & தசை' },
      { id: 'matchmaking.rahu', en: '4. Rahu–Ketu Sarpa Dosha', ta: '4. ராகு-கேது சர்ப்ப தோஷம்' },
      { id: 'matchmaking.puthrasthanam', en: '5. Puthrasthanam (5th House Progeny)', ta: '5. புத்திரஸ்தானம் (5-ம் பாவம்)' },
      { id: 'matchmaking.paksha', en: '6. Valarpirai / Theipirai (Paksha Match)', ta: '6. வளர்பிறை / தேய்பிறை (பக்ஷ பொருத்தம்)' },
      { id: 'matchmaking.mars_venus', en: '7. Mars & Venus Compatibility', ta: '7. செவ்வாய் - சுக்கிரன் பொருத்தம்' },
      { id: 'matchmaking.shashtashtagam', en: '8. Shashtashtagam (6/8 Axis)', ta: '8. ஷஷ்டாஷ்டகம் (6/8)' },
      { id: 'matchmaking.chandran', en: '9. Chandran Alignment', ta: '9. சந்திரன் பொருத்தம்' },
      { id: 'matchmaking.guru', en: '10. Guru Balam Analysis', ta: '10. குரு பலம் ஆய்வு' },
      { id: 'matchmaking.dasa_sandhi', en: '11. Dasa Sandhi Check', ta: '11. தசா சந்தி சோதனை' },
      { id: 'matchmaking.matching_nakshatras', en: '12. Matching Nakshatra Pair', ta: '12. நட்சத்திரப் பொருத்த ஜோடி' },
      { id: 'matchmaking.paavasamyam', en: '13. Paavasamyam (Malefic Balance)', ta: '13. பாவசாம்யம் (தோஷ சமநிலை)' },
      { id: 'matchmaking.vainasigam', en: '14. Vainasigam (88th Pada Check)', ta: '14. வைநாசிகம் (88-ம் பாதம்)' },
      { id: 'matchmaking.print', en: 'Matchmaking A4 Print Report (14 Sections)', ta: 'திருமணப் பொருத்த A4 அச்சு (14 பிரிவுகள்)' },
    ],
  },
  {
    id: 'muhurtham',
    en: 'Panchangam - Muhurtham',
    ta: 'பஞ்சாங்கம் - முகூர்த்தம்',
    subs: [
      { id: 'muhurtham.marriage', en: 'Marriage & Shanthi (Bride & Groom)', ta: 'திருமணம் & சாந்தி (ஆண்-பெண்)' },
      { id: 'muhurtham.grihapravesam', en: 'Griha Pravesham (Husband & Wife)', ta: 'கிரகப்பிரவேசம் (கணவர்-மனைவி)' },
      { id: 'muhurtham.naming', en: 'Naming & Ear Piercing (Kaathu Kuthu)', ta: 'நாமகரணம் & காது குத்து' },
      { id: 'muhurtham.vehicle', en: 'New Vehicle & Business Start', ta: 'புது வாகனம் & தொழில்' },
      { id: 'muhurtham.homam', en: 'Homam, Pariharam, Delivery & Debt Clearing', ta: 'ஹோமம், பிரசவம் & கடன் தீர்க்க' },
      { id: 'muhurtham.tarachandra', en: 'Personalized Tara Balam & Chandrabalam', ta: 'தனிப்பட்ட தாரா & சந்திர பலம்' },
    ],
  },
  {
    id: 'prasannam',
    en: 'Prasannam (Horary / Jamakol)',
    ta: 'பிரசன்னம் (ஜாமக்கோள்)',
    subs: [
      { id: 'prasannam.jamakol', en: 'Jamakol Aarudam & Udayam Chart', ta: 'ஜாமக்கோள் ஆருடம் & உதயம்' },
      { id: 'prasannam.print', en: 'Prasannam Printable Report', ta: 'பிரசன்ன அச்சு அறிக்கை' },
    ],
  },
  {
    id: 'numerology',
    en: 'Numerology (Chaldean, Pythagorean & Baby Naming)',
    ta: 'எண் கணிதம் & குழந்தை பெயர்',
    subs: [
      { id: 'numerology.correction', en: 'Name Correction (Chaldean & Pythagorean)', ta: 'பெயர் திருத்தம்' },
      { id: 'numerology.child', en: 'Baby Naming (Vedic Nakshatra, Pada & Numerology)', ta: 'குழந்தை பெயர் சூட்டல் (நட்சத்திரம், பாதம் & எண் கணிதம்)' },
      { id: 'numerology.vehicle', en: 'Vehicle Number Numerology', ta: 'வாகன எண் கணிதம்' },
      { id: 'numerology.business', en: 'Business Title Numerology', ta: 'வணிகப் பெயர் எண் கணிதம்' },
      { id: 'numerology.mobile_house', en: 'Mobile & House Number Numerology', ta: 'மொபைல் & வீட்டு எண் கணிதம்' },
      { id: 'numerology.partner', en: 'Partner Numerology Match', ta: 'கூட்டாளர் எண் பொருத்தம்' },
      { id: 'numerology.forecast', en: '9-Year Personal Forecast', ta: '9-ஆண்டு தனிநபர் பலன்' },
    ],
  },
  {
    id: 'medical',
    en: 'Medical Astrology',
    ta: 'மருத்துவ ஜோதிடம்',
    subs: [
      { id: 'medical.prakriti', en: 'Vata-Pitta-Kapha Prakriti & Organ Map', ta: 'வாத-பித்த-கப & உறுப்பு ஆய்வு' },
      { id: 'medical.dasha', en: 'Dasha Health Alerts & Remedies', ta: 'தசா ஆரோக்கிய எச்சரிக்கை & பரிகாரம்' },
      { id: 'medical.print', en: 'Medical Astrology Printable Report', ta: 'மருத்துவ ஜோதிட அச்சு' },
    ],
  },
  {
    id: 'career',
    en: 'Career Guidance (D10 Dasamsa)',
    ta: 'தொழில் வழிகாட்டுதல் (D10 தசாம்சம்)',
    subs: [
      { id: 'career.suitability', en: 'Job vs. Business vs. Govt vs. Foreign Suitability', ta: 'வேலை / சுயதொழில் / அரசு / வெளிநாடு பொருத்தம்' },
      { id: 'career.d10', en: 'D1 & D10 Dasamsa Career Charts & Professions', ta: 'D1 & D10 தசாம்ச கட்டம் & துறைகள்' },
      { id: 'career.exams', en: 'Competitive Exams & Higher Studies Meter', ta: 'போட்டித் தேர்வுகள் & உயர்கல்வி ஆய்வு' },
      { id: 'career.timing', en: 'Nakshatra Micro-Analysis, Bhukti Timing & Shadbala', ta: 'நட்சத்திர ஆய்வு, புக்தி காலங்கள் & ஷட்பலம்' },
      { id: 'career.print', en: 'Career Guidance A4 Print Report', ta: 'தொழில் வழிகாட்டுதல் A4 அச்சு' },
    ],
  },
  {
    id: 'business',
    en: 'Business Guidance (Entrepreneurship)',
    ta: 'வியாபார வழிகாட்டுதல் (சுயதொழில்)',
    subs: [
      { id: 'business.structure', en: 'Solo vs. Partnership vs. Family vs. Export Matrix', ta: 'தனி உரிமை / கூட்டாண்மை / குடும்பத் தொழில் / ஏற்றுமதி' },
      { id: 'business.d10', en: 'D1 & D10 Business Charts, Sectors & Dhana Yogas', ta: 'D1 & D10 வியாபார கட்டம், துறைகள் & தன யோகங்கள்' },
      { id: 'business.credit_staff', en: 'Credit vs. Cash-Flow, Staff & Debt Management (6H)', ta: 'கடன் vs ரொக்கம், பணியாளர் & கடன் மேலாண்மை (6H)' },
      { id: 'business.timing', en: 'Bhukti Launch/Scaling Windows & Business Vastu', ta: 'புக்தி தொடக்க காலங்கள் & வியாபார வாஸ்து' },
      { id: 'business.print', en: 'Business Guidance A4 Print Report', ta: 'வியாபார வழிகாட்டுதல் A4 அச்சு' },
    ],
  },
  {
    id: 'finance',
    en: 'Finance & Investment Guidance (D2 Hora & Timing)',
    ta: 'நிதி & முதலீட்டு வழிகாட்டுதல் (D2 ஹோரை & காலம்)',
    subs: [
      { id: 'finance.suitability', en: '6-Instrument Suitability (Mutual Funds, Equity, F&O, Gold, FD, Property)', ta: '6-வகை முதலீட்டுப் பொருத்தம் (SIP, பங்கு, தங்கம், FD & சொத்து)' },
      { id: 'finance.d2_d4', en: 'D1, D2 Hora & D4 Chaturthamsa Wealth Charts & Houses', ta: 'D1, D2 ஹோரை & D4 சதுர்த்தாம்ச செல்வ கட்டங்கள்' },
      { id: 'finance.sectors', en: 'Favorable Share Market Sectors & Portfolio Risk Split', ta: 'பங்குச் சந்தை துறைகள் & சொத்துப் பகிர்வு வழிகாட்டி' },
      { id: 'finance.timing', en: '3-Layer Investment Timing (Dasha, Transit, 14-Day Calendar & Market Hours)', ta: '3-அடுக்கு முதலீட்டு காலம் (தசை, கோச்சாரம், 14-நாள் & சந்தை ஹோரை)' },
      { id: 'finance.print', en: 'Finance & Investment A4 Print Report', ta: 'நிதி & முதலீட்டு வழிகாட்டுதல் A4 அச்சு' },
    ],
  },
  {
    id: 'education',
    en: 'Education Guidance (D24 Siddhamsa)',
    ta: 'கல்வி வழிகாட்டுதல் (D24 சித்தாம்சம்)',
    subs: [
      { id: 'education.streams', en: 'Stream Selection (Science / Commerce / Medical / Law)', ta: 'கல்விப் பிரிவு தேர்வு (அறிவியல் / வணிகம் / மருத்துவம்)' },
      { id: 'education.d24', en: 'D1 & D24 Siddhamsa Education Charts & Degrees', ta: 'D1 & D24 சித்தாம்ச கட்டம் & பட்டப்படிப்புகள்' },
      { id: 'education.exams', en: 'Competitive Exams, Higher Studies & Abroad MS', ta: 'போட்டித் தேர்வுகள், உயர்கல்வி & வெளிநாட்டுக் கல்வி' },
      { id: 'education.timing', en: 'Exam Bhukti Timing, Vidya Yogas & Remedies', ta: 'தேர்வு புக்தி காலங்கள், வித்யா யோகங்கள் & பரிகாரம்' },
      { id: 'education.print', en: 'Education Guidance A4 Print Report', ta: 'கல்வி வழிகாட்டுதல் A4 அச்சு' },
    ],
  },
  {
    id: 'marriage-guidance',
    en: 'Marriage Guidance (Vivaha & D9 Navamsa)',
    ta: 'திருமண வழிகாட்டுதல் (D1 & D9 நவாம்சம்)',
    subs: [
      { id: 'marriage-guidance.readiness', en: 'Marriage Readiness Index & D9 Navamsa Strength', ta: 'திருமண யோக மதிப்பீடு & D9 நவாம்ச பலம்' },
      { id: 'marriage-guidance.timing', en: 'Marriage Timing (Dasha–Bhukti + Double Transit)', ta: 'திருமண கால நிர்ணயம் (தசா-புக்தி + குரு/சனி கோச்சாரம்)' },
      { id: 'marriage-guidance.love_arranged', en: 'Love vs. Arranged Marriage Indicator', ta: 'காதல் / நிச்சயிக்கப்பட்ட திருமண ஆய்வு' },
      { id: 'marriage-guidance.spouse', en: 'Future Spouse Profile, Darakaraka & Direction', ta: 'வாழ்க்கைத் துணைவர் விவரம், தாரகாரகன் & திசை' },
      { id: 'marriage-guidance.dosha_remedy', en: 'Doshas, Delay Check, Vivaha Yogas & Pariharam', ta: 'தோஷங்கள், தாமத ஆய்வு, யோகங்கள் & பரிகாரங்கள்' },
      { id: 'marriage-guidance.print', en: 'Marriage Guidance A4 Print & WhatsApp Share', ta: 'திருமண வழிகாட்டுதல் A4 அச்சு & வாட்ஸ்அப்' },
      { id: 'marriage-guidance.biodata', en: 'Designer Marriage Biodata & Horoscope Print Out', ta: 'திருமண பயோடேட்டா & ஜாதக அச்சு (3 வடிவங்கள்)' },
    ],
  },
  {
    id: 'vastu',
    en: 'Vastu Shastram (Plot & Home Audit)',
    ta: 'வாஸ்து சாஸ்திரம் (மனை & இல்ல ஆய்வு)',
    subs: [
      { id: 'vastu.mandala', en: 'Vastu Purusha Mandala & 8-Direction Compass', ta: 'வாஸ்து புருஷ மண்டலம் & 8 திசை ஆய்வு' },
      { id: 'vastu.audit', en: '10-Room Vastu Audit, Score & Remedies', ta: '10-அறை வாஸ்து ஆய்வு, மதிப்பெண் & பரிகாரம்' },
      { id: 'vastu.personal', en: 'Horoscope Rasi Facing Match & Lucky Colors', ta: 'ஜாதக வாஸ்து திசைப் பொருத்தம் & வண்ணங்கள்' },
      { id: 'vastu.days', en: '8 Tamil Vastu Purusha Waking Dates', ta: '8 தமிழ் வாஸ்து நாட்கள் & நேரங்கள்' },
      { id: 'vastu.print', en: 'Vastu Shastram A4 Print & WhatsApp Share', ta: 'வாஸ்து சாஸ்திர A4 அச்சு & வாட்ஸ்அப்' },
    ],
  },
  {
    id: 'manaiyadi',
    en: 'Mana Adi Shastram (Manaiyadi & Aayadi)',
    ta: 'மனையடி சாஸ்திரம் & ஆயாதி கணிதம்',
    subs: [
      { id: 'manaiyadi.dimensions', en: 'Length × Breadth Manaiyadi Feet Calculator', ta: 'நீளம் × அகலம் மனையடி பலன் கணிப்பான்' },
      { id: 'manaiyadi.aayadi', en: '20-Fold Classical Shilpa Porutham (incl. Garbham, Netharam, Panchagam, Sutharam)', ta: '20-பிரிவு சில்ப & ஆயாதி பொருத்தம் (கர்ப்பம், நேத்திரம், பஞ்சகம், சூத்திரம்)' },
      { id: 'manaiyadi.counts', en: 'Doors, Windows & Staircase Step Checker', ta: 'கதவு, ஜன்னல் & படிக்கட்டு கணக்கு' },
      { id: 'manaiyadi.table', en: '6–60 Feet Tamil Manaiyadi Reference Table', ta: '6–60 அடி தமிழ் மனையடி அட்டவணை' },
      { id: 'manaiyadi.print', en: 'Manaiyadi A4 Print & WhatsApp Share', ta: 'மனையடி A4 அச்சு & வாட்ஸ்அப்' },
    ],
  },
  {
    id: 'appointments',
    en: 'Consultations & Google Meet',
    ta: 'ஆலோசனை & வீடியோ',
    subs: [
      { id: 'appointments.video', en: 'Google Meet Video Consultations', ta: 'Google Meet வீடியோ ஆலோசனை' },
      { id: 'appointments.booking', en: 'Appointment Scheduling & History', ta: 'முன்பதிவு & வரலாறு' },
    ],
  },
  {
    id: 'search',
    en: 'Client Horoscope History',
    ta: 'வாடிக்கையாளர் ஜாதக வரலாறு',
    subs: [
      { id: 'search.history', en: 'Client Lookup & Saved Horoscopes', ta: 'வாடிக்கையாளர் தேடல் & சேமிப்பு' },
    ],
  },
  {
    id: 'referred',
    en: 'Referred Clients & CRM',
    ta: 'பரிந்துரை வாடிக்கையாளர்கள் & CRM',
    subs: [
      { id: 'referred.crm', en: 'Horoscope & Matchmaking CRM + Receipts', ta: 'ஜாதக & பொருத்த CRM + ரசீதுகள்' },
    ],
  },
  {
    id: 'library',
    en: 'AstroJit Library',
    ta: 'ஆஸ்ட்ரோஜித் நூலகம்',
    subs: [
      { id: 'library.slokas', en: 'Daily Slokas, Stotrams & Manuals', ta: 'தினசரி சுலோகங்கள் & கையேடுகள்' },
    ],
  },
  {
    id: 'matrimony',
    en: 'Vedic Matrimony Portal',
    ta: 'வேத திருமணத் தளம்',
    subs: [
      { id: 'matrimony.portal', en: 'Horoscope-Verified Matrimony Profiles', ta: 'ஜாதக சரிபார்க்கப்பட்ட சுயவிவரங்கள்' },
    ],
  },
  {
    id: 'shop',
    en: 'Puja & Spiritual Shop',
    ta: 'பூஜைப் பொருட்கள் அங்காடி',
    subs: [
      { id: 'shop.store', en: 'Spiritual Products & Order Booking', ta: 'ஆன்மீகப் பொருட்கள் & ஆர்டர்' },
    ],
  },
];

/**
 * Dynamically merges PLATFORM_MODULES with any newly discovered module IDs
 * (from plans or sidebar) so newly added modules automatically appear in
 * Subscription Plans enable/disable controls without manual duplication.
 */
export function buildDynamicModuleOptions(existingPlans = []) {
  const map = new Map();
  PLATFORM_MODULES.forEach((m) => {
    map.set(m.id, { ...m, subs: [...(m.subs || [])] });
  });

  (existingPlans || []).forEach((plan) => {
    const mods = plan?.entitlements?.allowedModules || [];
    const subs = plan?.entitlements?.allowedSubFeatures || [];
    mods.forEach((modId) => {
      if (!modId || map.has(modId)) return;
      const pretty = String(modId)
        .replace(/[-_]+/g, ' ')
        .replace(/\b\w/g, (c) => c.toUpperCase());
      map.set(modId, {
        id: modId,
        en: pretty,
        ta: pretty,
        subs: [{ id: `${modId}.access`, en: `${pretty} Access`, ta: `${pretty} அணுகல்` }],
      });
    });
    subs.forEach((sf) => {
      const [modId, ...rest] = String(sf || '').split('.');
      if (!modId || !rest.length) return;
      const target = map.get(modId);
      if (target && !target.subs.some((s) => s.id === sf)) {
        const prettySub = rest.join(' ').replace(/[-_]+/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
        target.subs.push({ id: sf, en: prettySub, ta: prettySub });
      }
    });
  });

  return Array.from(map.values());
}
