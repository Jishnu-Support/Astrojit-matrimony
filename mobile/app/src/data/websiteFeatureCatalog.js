import {
  Calendar, Compass, HeartHandshake, Heart, Sparkles, Hash, Baby, Stethoscope,
  BookOpen, ShoppingBag, Clock, CreditCard, MessageSquare, Search, Users,
  Store, Shield, ShieldCheck, IndianRupee, Tag, Megaphone, MessageCircle,
  Activity, Database, Briefcase, Building2, GraduationCap, Video
} from 'lucide-react';

/**
 * Exact website feature titles (matching frontend/src/components/Sidebar.jsx 1-to-1)
 * paired with user-friendly, attractive mobile descriptions and category grouping.
 */
export function getRoleFeatureCatalog(role, user, tr) {
  const isSuperAdmin = user?.adminLevel !== 'admin';

  if (role === 'client') {
    return [
      {
        category: tr('Daily & Core Astrology', 'தினசரி & முக்கிய ஜோதிடம்'),
        items: [
          {
            id: 'panchangam',
            label: tr('Daily Panchangam', 'தினசரி பஞ்சாங்கம்'),
            desc: tr('Live Tamil calendar, Tithi, Nakshatra, Nalla Neram, Rahu Kalam & Yamagandam for your city.', 'இன்றைய தமிழ் தேதி, திதி, நட்சத்திரம், நல்ல நேரம், ராகு காலம் & எமகண்டம்.'),
            icon: Calendar,
            badge: 'Live',
            accent: 'bg-amber-50 text-amber-700 border-amber-200',
          },
          {
            id: 'rasi-palan',
            label: tr('Daily Rasi Palan', 'தினசரி ராசி பலன்'),
            desc: tr('Today’s 12-Rasi Chandra Bala predictions, lucky colors, print card & WhatsApp share.', 'இன்றைய 12 ராசி சந்திர பலம், அதிர்ஷ்ட நிறம், அச்சு மற்றும் வாட்ஸ்அப் பகிர்வு.'),
            icon: Sparkles,
            badge: 'NEW',
            accent: 'bg-orange-50 text-orange-700 border-orange-200',
          },
          {
            id: 'horoscope',
            label: tr('Horoscope', 'ஜாதகம்'),
            desc: tr('Complete Thirukanitha D1–D60 charts, Vimshottari Dasha, Shadbala & 1-Page A4 / Booklet PDF print.', 'திருக்கணித D1–D60 கட்டங்கள், தசா புக்தி, ஷட்பலம் & A4 / புத்தக PDF அச்சு.'),
            icon: Compass,
            badge: 'Drik',
            accent: 'bg-red-50 text-[#7A1A22] border-red-200',
          },
          {
            id: 'matchmaking',
            label: tr('Marriage Compatibility', 'திருமணப் பொருத்தம்'),
            desc: tr('10 Porutham, Paavasamyam, Sevvai/Rahu-Ketu Dosha & Astrologer verification for Bride & Groom.', '10 பொருத்தம், பாவசாமியம், செவ்வாய்/ராகு-கேது தோஷம் & ஜோதிடர் சரிபார்ப்பு.'),
            icon: HeartHandshake,
            accent: 'bg-rose-50 text-rose-700 border-rose-200',
          },
          {
            id: 'muhurtham',
            label: tr('Panchangam - Muhurtham', 'பஞ்சாங்கம் - முகூர்த்தம்'),
            desc: tr('Find auspicious Subha Muhurtham dates for marriage, grihapravesam & new ventures.', 'திருமணம், கிரகப்பிரவேசம் & சுப காரியங்களுக்கு சிறந்த முகூர்த்த நாட்கள்.'),
            icon: Sparkles,
            badge: 'NEW',
            accent: 'bg-emerald-50 text-emerald-700 border-emerald-200',
          },
          {
            id: 'prasannam',
            label: tr('Prasannam (Horary)', 'பிரசன்ன ஜாதகம்'),
            desc: tr('Instant Jamakol & Horary chart analysis for urgent life questions without birth time.', 'பிறந்த நேரம் இல்லாமலேயே உடனடி ஜாமக்கோள் மற்றும் பிரசன்ன பலன் அறிய.'),
            icon: Sparkles,
            badge: 'NEW',
            accent: 'bg-purple-50 text-purple-700 border-purple-200',
          },
        ],
      },
      {
        category: tr('Specialized Vedic Sciences', 'சிறப்பு வேத ஜோதிட சேவைகள்'),
        items: [
          {
            id: 'baby-naming',
            label: tr('Baby Naming', 'குழந்தை பெயர் சூட்டல்'),
            desc: tr('Auspicious baby names based on birth Nakshatra, Pada syllables & numerology vibration.', 'குழந்தையின் நட்சத்திரம், பாதம் மற்றும் எண் கணிதத்தின்படி அதிர்ஷ்ட பெயர்கள்.'),
            icon: Baby,
            badge: 'NEW',
            accent: 'bg-pink-50 text-pink-700 border-pink-200',
          },
          {
            id: 'numerology',
            label: tr('Numerology', 'எண் கணிதம்'),
            desc: tr('Chaldean name correction, Birth/Destiny numbers, lucky colors & vehicle number check.', 'சால்டியன் பெயர் திருத்தம், பிறப்பு & விதி எண், அதிர்ஷ்ட நிறம் & வாகன எண்.'),
            icon: Hash,
            badge: 'NEW',
            accent: 'bg-indigo-50 text-indigo-700 border-indigo-200',
          },
          {
            id: 'medical',
            label: tr('Medical Astrology', 'மருத்துவ ஜோதிடம்'),
            desc: tr('Planetary health insights, vulnerable body zones & traditional Vedic wellness remedies.', 'கிரக நிலைகளின் அடிப்படையில் உடல்நல அறிகுறிகள் & பாரம்பரிய பரிகாரங்கள்.'),
            icon: Stethoscope,
            badge: 'NEW',
            accent: 'bg-teal-50 text-teal-700 border-teal-200',
          },
          {
            id: 'career',
            label: tr('Career Guidance', 'தொழில் வழிகாட்டுதல்'),
            desc: tr('10th house & Dasamsa (D10) career path, government/private job yogas & promotion timing.', 'பத்தாம் வீடு & தசாம்சம் மூலம் வேலைவாய்ப்பு, அரசு/தனியார் பணி & பதவி உயர்வு.'),
            icon: Briefcase,
            badge: 'NEW',
            accent: 'bg-blue-50 text-blue-700 border-blue-200',
          },
          {
            id: 'business',
            label: tr('Business Guidance', 'வியாபார வழிகாட்டுதல்'),
            desc: tr('Best business industries, partnership suitability, wealth yogas & expansion periods.', 'சிறந்த தொழில் துறைகள், கூட்டாண்மை பொருத்தம் & வியாபார வளர்ச்சி காலம்.'),
            icon: Building2,
            badge: 'NEW',
            accent: 'bg-emerald-50 text-emerald-700 border-emerald-200',
          },
          {
            id: 'education',
            label: tr('Education Guidance', 'கல்வி வழிகாட்டுதல்'),
            desc: tr('Best academic streams, higher studies, foreign education & competitive exam yogas.', 'சிறந்த கல்வித் துறை, உயர்கல்வி, வெளிநாட்டுக் கல்வி & போட்டித் தேர்வு யோகங்கள்.'),
            icon: GraduationCap,
            badge: 'NEW',
            accent: 'bg-violet-50 text-violet-700 border-violet-200',
          },
          {
            id: 'marriage-guidance',
            label: tr('Marriage Guidance', 'திருமண வழிகாட்டுதல்'),
            desc: tr('7th house Vivaha yogas, marriage timing, partner traits & dosha remedies.', 'ஏழாம் வீடு திருமண யோகம், திருமண காலம் & பரிகார வழிகாட்டி.'),
            icon: Heart,
            badge: 'NEW',
            accent: 'bg-rose-50 text-rose-700 border-rose-200',
          },
          {
            id: 'library',
            label: tr('Astrology Library', 'ஜோதிட நூலகம்'),
            desc: tr('Read curated Vedic scriptures, Tamil astrology classics & protected reference books.', 'தேர்ந்தெடுக்கப்பட்ட வேத ஜோதிட நூல்கள் & தமிழ் ஆன்மீக புத்தகங்களைப் படிக்க.'),
            icon: BookOpen,
            badge: 'NEW',
            accent: 'bg-orange-50 text-orange-700 border-orange-200',
          },
        ],
      },
      {
        category: tr('Consultations, Shop & Account', 'ஆலோசனை, அங்காடி & கணக்கு'),
        items: [
          {
            id: 'appointments',
            label: tr('My Appointments', 'எனது முன்பதிவுகள்'),
            desc: tr('Book verified astrologers, chat directly & join live Google Meet video consultations.', 'ஜோதிடர்களை முன்பதிவு செய்து நேரடி Google Meet வீடியோ ஆலோசனையில் இணையவும்.'),
            icon: Clock,
            accent: 'bg-emerald-50 text-emerald-700 border-emerald-200',
          },
          {
            id: 'shop',
            label: tr('Puja & Spiritual Shop', 'பூஜைப் பொருட்கள் அங்காடி'),
            desc: tr('Order authentic gemstones, energized yantras, rudraksha & sacred temple pooja items.', 'அசல் ரத்தினங்கள், யந்திரங்கள், ருத்ராட்சம் & பூஜைப் பொருட்களை வாங்க.'),
            icon: ShoppingBag,
            accent: 'bg-amber-50 text-amber-800 border-amber-200',
          },
          {
            id: 'vlogs',
            label: tr('Astrologer Vlogs & Insights', 'ஜோதிடர் காணொளிகள்'),
            desc: tr('Watch astrology talks, transit updates & daily insights from verified astrologers.', 'ஜோதிடர்களின் காணொளிகள், கோச்சாரப் பலன்கள் & ஆன்மீகக் கட்டுரைகள்.'),
            icon: Video,
            badge: 'NEW',
            accent: 'bg-rose-50 text-rose-700 border-rose-200',
          },
          {
            id: 'subscriptions',
            label: tr('Subscription Plans', 'சந்தாத் திட்டங்கள்'),
            desc: tr('View your active plan, apply promo coupons & unlock unlimited reports and tools.', 'உங்கள் சந்தா திட்டத்தைப் பார்க்க, கூப்பன் பயன்படுத்த & முழு அம்சங்களைத் திறக்க.'),
            icon: CreditCard,
            badge: 'Plans',
            accent: 'bg-yellow-50 text-amber-800 border-yellow-200',
          },
          {
            id: 'feedback',
            label: tr('Feedback & Support', 'கருத்து & உதவி'),
            desc: tr('Send private feedback, report issues or reach Astrojit support directly.', 'உங்கள் கருத்துக்களைப் பகிர மற்றும் Astrojit உதவி மையத்தை நேரடியாகத் தொடர்பு கொள்ள.'),
            icon: MessageSquare,
            accent: 'bg-stone-100 text-stone-700 border-stone-200',
          },
        ],
      },
    ];
  }

  if (role === 'astrologer') {
    return [
      {
        category: tr('Core Consultation Tools', 'முக்கிய ஜோதிடக் கருவிகள்'),
        items: [
          {
            id: 'panchangam',
            label: tr('Daily Panchangam', 'தினசரி பஞ்சாங்கம்'),
            desc: tr('Live Thirukanitha Panchangam, Hora, Gowri Panchangam & transit timings.', 'தினசரி திருக்கணித பஞ்சாங்கம், ஹோரை, கௌரி பஞ்சாங்கம் & கோச்சாரம்.'),
            icon: Calendar,
            badge: 'Live',
            accent: 'bg-amber-50 text-amber-700 border-amber-200',
          },
          {
            id: 'rasi-palan',
            label: tr('Daily Rasi Palan', 'தினசரி ராசி பலன்'),
            desc: tr('12-Rasi daily Chandra Bala predictions, branded print sheet & WhatsApp broadcast.', '12 ராசி தினசரி பலன்கள், அச்சு & வாட்ஸ்அப் பகிர்வு.'),
            icon: Sparkles,
            badge: 'NEW',
            accent: 'bg-orange-50 text-orange-700 border-orange-200',
          },
          {
            id: 'horoscope',
            label: tr('Horoscope', 'ஜாதகம்'),
            desc: tr('Generate branded D1–D60 charts, 1-Page A4 & 38-Section Booklets with your letterhead.', 'உங்கள் பெயருடன் D1–D60 கட்டங்கள், 1-பக்க A4 & 38-பிரிவு முழு ஜாதகப் புத்தகம்.'),
            icon: Compass,
            badge: 'Drik',
            accent: 'bg-red-50 text-[#7A1A22] border-red-200',
          },
          {
            id: 'matchmaking',
            label: tr('Marriage Match Making', 'திருமணப் பொருத்தம்'),
            desc: tr('Full 10 Porutham, Paavasamyam, 27-Star scan & client matchmaking review queue.', '10 பொருத்தம், பாவசாமியம், 27 நட்சத்திரப் பொருத்தம் & வாடிக்கையாளர் கோரிக்கைகள்.'),
            icon: HeartHandshake,
            badge: 'Active',
            accent: 'bg-rose-50 text-rose-700 border-rose-200',
          },
          {
            id: 'muhurtham',
            label: tr('Panchangam - Muhurtham', 'பஞ்சாங்கம் - முகூர்த்தம்'),
            desc: tr('Find auspicious Subha Muhurtham dates for marriage, grihapravesam & business.', 'திருமணம், கிரகப்பிரவேசம் & சுப காரியங்களுக்கு சிறந்த முகூர்த்த நாட்கள்.'),
            icon: Sparkles,
            accent: 'bg-emerald-50 text-emerald-700 border-emerald-200',
          },
        ],
      },
      {
        category: tr('Client Management & Appointments', 'வாடிக்கையாளர் & ஆலோசனை நிர்வாகம்'),
        items: [
          {
            id: 'search',
            label: tr('Client Horoscope History', 'வாடிக்கையாளர் ஜாதக வரலாறு'),
            desc: tr('Search saved clients by mobile or name, open past charts & add consultation notes.', 'மொபைல் எண் அல்லது பெயரால் வாடிக்கையாளர் ஜாதகங்களைத் தேடி குறிப்புகளைச் சேமிக்க.'),
            icon: Search,
            accent: 'bg-blue-50 text-blue-700 border-blue-200',
          },
          {
            id: 'appointments',
            label: tr('Consultation & Appointments', 'ஆலோசனை & முன்பதிவுகள்'),
            desc: tr('Manage online/busy status, accept client bookings & launch Google Meet calls.', 'ஆன்லைன் நிலை, வாடிக்கையாளர் முன்பதிவுகள் & Google Meet ஆலோசனைகளை நடத்த.'),
            icon: Clock,
            accent: 'bg-teal-50 text-teal-700 border-teal-200',
          },
          {
            id: 'referred',
            label: tr('Referred Clients', 'பரிந்துரைக்கப்பட்ட வாடிக்கையாளர்கள்'),
            desc: tr('Register new clients, track your referred network & print consultation receipts.', 'புதிய வாடிக்கையாளர்களைப் பதிவு செய்ய, பரிந்துரைகள் & ரசீதுகளை நிர்வகிக்க.'),
            icon: Users,
            accent: 'bg-amber-50 text-amber-800 border-amber-200',
          },
        ],
      },
      {
        category: tr('Advanced Vedic Modules', 'மேம்பட்ட ஜோதிடத் தொகுதிகள்'),
        items: [
          {
            id: 'prasannam',
            label: tr('Prasannam (Horary)', 'பிரசன்ன ஜாதகம்'),
            desc: tr('Live Jamakol & Horary chart calculator for instant client queries.', 'உடனடி கேள்விகளுக்கான நேரடி ஜாமக்கோள் மற்றும் பிரசன்ன கணிப்பு.'),
            icon: Sparkles,
            badge: 'NEW',
            accent: 'bg-purple-50 text-purple-700 border-purple-200',
          },
          {
            id: 'numerology',
            label: tr('Numerology', 'எண் கணிதம்'),
            desc: tr('Chaldean name correction, business naming & lucky vehicle number reports.', 'சால்டியன் பெயர் திருத்தம், தொழில் பெயர் & அதிர்ஷ்ட வாகன எண் கணிப்பு.'),
            icon: Hash,
            badge: 'NEW',
            accent: 'bg-indigo-50 text-indigo-700 border-indigo-200',
          },
          {
            id: 'baby-naming',
            label: tr('Baby Naming', 'குழந்தை பெயர் சூட்டல்'),
            desc: tr('Nakshatra Pada syllable guide and auspicious baby name generator.', 'நட்சத்திர பாத எழுத்துக்கள் மற்றும் அதிர்ஷ்ட குழந்தை பெயர் தேர்வு.'),
            icon: Baby,
            badge: 'NEW',
            accent: 'bg-pink-50 text-pink-700 border-pink-200',
          },
          {
            id: 'medical',
            label: tr('Medical Astrology', 'மருத்துவ ஜோதிடம்'),
            desc: tr('Planetary health diagnostics, disease indicators & Vedic remedies.', 'கிரக ரீதியான உடல்நல பகுப்பாய்வு மற்றும் வேத பரிகார வழிகாட்டி.'),
            icon: Stethoscope,
            badge: 'NEW',
            accent: 'bg-cyan-50 text-cyan-700 border-cyan-200',
          },
          {
            id: 'career',
            label: tr('Career Guidance', 'தொழில் வழிகாட்டுதல்'),
            desc: tr('10th house & D10 career analysis, job yogas & promotion windows.', 'தொழில், வேலைவாய்ப்பு & பதவி உயர்வு கணிப்பு.'),
            icon: Briefcase,
            badge: 'NEW',
            accent: 'bg-blue-50 text-blue-700 border-blue-200',
          },
          {
            id: 'business',
            label: tr('Business Guidance', 'வியாபார வழிகாட்டுதல்'),
            desc: tr('Profitable sectors, partnership check & business growth dasha.', 'சிறந்த வியாபாரத் துறைகள், கூட்டாண்மை & வளர்ச்சி காலம்.'),
            icon: Building2,
            badge: 'NEW',
            accent: 'bg-emerald-50 text-emerald-700 border-emerald-200',
          },
          {
            id: 'education',
            label: tr('Education Guidance', 'கல்வி வழிகாட்டுதல்'),
            desc: tr('Academic stream selection, higher studies & foreign education yogas.', 'கல்வித் துறை தேர்வு, உயர்கல்வி & வெளிநாட்டுக் கல்வி.'),
            icon: GraduationCap,
            badge: 'NEW',
            accent: 'bg-violet-50 text-violet-700 border-violet-200',
          },
          {
            id: 'marriage-guidance',
            label: tr('Marriage Guidance', 'திருமண வழிகாட்டுதல்'),
            desc: tr('7th house Vivaha yogas, marriage timing, partner traits & remedies.', 'ஏழாம் வீடு திருமண யோகம், திருமண காலம் & பரிகாரங்கள்.'),
            icon: Heart,
            badge: 'NEW',
            accent: 'bg-rose-50 text-rose-700 border-rose-200',
          },
          {
            id: 'shop',
            label: tr('Puja & Spiritual Shop', 'பூஜைப் பொருட்கள் அங்காடி'),
            desc: tr('Browse authentic gemstones, energized yantras, rudraksha & temple pooja items.', 'ரத்தினங்கள், யந்திரங்கள், ருத்ராட்சம் & பூஜைப் பொருட்கள் அங்காடி.'),
            icon: ShoppingBag,
            accent: 'bg-amber-50 text-amber-800 border-amber-200',
          },
          {
            id: 'library',
            label: tr('AstroJit Library', 'ஆஸ்ட்ரோஜித் நூலகம்'),
            desc: tr('Protected digital library of classical Vedic & Tamil astrology texts.', 'பாரம்பரிய வேத மற்றும் தமிழ் ஜோதிட நூல்களைப் படிக்கும் நூலகம்.'),
            icon: BookOpen,
            badge: 'NEW',
            accent: 'bg-orange-50 text-orange-700 border-orange-200',
          },
        ],
      },
      {
        category: tr('Plans & Support', 'சந்தா & உதவி'),
        items: [
          {
            id: 'vlogs',
            label: tr('Astrologer Vlogs & Insights', 'ஜோதிடர் காணொளிகள்'),
            desc: tr('Watch astrology talks, transit updates & daily insights from verified astrologers.', 'ஜோதிடர்களின் காணொளிகள், கோச்சாரப் பலன்கள் & ஆன்மீகக் கட்டுரைகள்.'),
            icon: Video,
            badge: 'NEW',
            accent: 'bg-rose-50 text-rose-700 border-rose-200',
          },
          {
            id: 'subscriptions',
            label: tr('Subscription Plans', 'சந்தாத் திட்டங்கள்'),
            desc: tr('Manage your Astrologer Pro subscription, coupons & entitlements.', 'ஜோதிடர் சந்தா திட்டம், கூப்பன்கள் & சலுகைகளை நிர்வகிக்க.'),
            icon: CreditCard,
            badge: 'Plans',
            accent: 'bg-yellow-50 text-amber-800 border-yellow-200',
          },
          {
            id: 'feedback',
            label: tr('Feedback & Support', 'கருத்து & உதவி'),
            desc: tr('Contact the Astrojit admin team for assistance or feature requests.', 'உதவி அல்லது புதிய வசதிகளுக்கு Astrojit நிர்வாகத்தைத் தொடர்பு கொள்ள.'),
            icon: MessageSquare,
            accent: 'bg-stone-100 text-stone-700 border-stone-200',
          },
        ],
      },
    ];
  }

  if (role === 'vendor') {
    return [
      {
        category: tr('Vendor Store Operations', 'வணிகர் அங்காடி நிர்வாகம்'),
        items: [
          {
            id: 'catalog',
            label: tr('Products & Inventory', 'பொருட்கள் & இருப்பு'),
            desc: tr('Add, edit and manage your gemstones, yantras & spiritual shop inventory.', 'ரத்தினங்கள், யந்திரங்கள் & பூஜைப் பொருட்களின் இருப்பை நிர்வகிக்க.'),
            icon: Store,
            accent: 'bg-amber-50 text-amber-800 border-amber-200',
          },
          {
            id: 'orders',
            label: tr('Customer Orders', 'ஆர்டர்கள்'),
            desc: tr('Track incoming customer orders, fulfillment status & dispatch details.', 'வாடிக்கையாளர் ஆர்டர்கள் மற்றும் விநியோக நிலையைப் பார்க்க.'),
            icon: ShoppingBag,
            accent: 'bg-emerald-50 text-emerald-700 border-emerald-200',
          },
          {
            id: 'feedback',
            label: tr('Feedback & Support', 'கருத்து & உதவி'),
            desc: tr('Reach Astrojit vendor support for payouts or catalog help.', 'கட்டணம் அல்லது பொருள் பட்டியல் உதவிக்கு நிர்வாகத்தைத் தொடர்பு கொள்ள.'),
            icon: MessageSquare,
            accent: 'bg-stone-100 text-stone-700 border-stone-200',
          },
        ],
      },
    ];
  }

  // Company Admin / Super Admin (ALL 25+ modules matching Sidebar.jsx)
  return [
    {
      category: tr('Platform Governance & Finance', 'தள நிர்வாகம் & நிதி'),
      items: [
        { id: 'overview', label: tr('System Overview', 'கணினி கண்ணோட்டம்'), desc: tr('Live platform KPIs, active users, revenue summary & health metrics.', 'நேரடி பயனர் எண்ணிக்கை, வருவாய் & தள செயல்பாட்டு சுருக்கம்.'), icon: Shield, badge: isSuperAdmin ? 'Super' : 'Admin', accent: 'bg-red-50 text-[#7A1A22] border-red-200' },
        ...(isSuperAdmin ? [{ id: 'admins', label: tr('Admins & Super Admins', 'நிர்வாகிகள்'), desc: tr('Create & manage role-based admin accounts and access controls.', 'நிர்வாகி கணக்குகள் மற்றும் அணுகல் உரிமைகளை நிர்வகிக்க.'), icon: ShieldCheck, badge: 'RBAC', accent: 'bg-purple-50 text-purple-700 border-purple-200' }] : []),
        { id: 'revenue', label: tr('Revenue & Payouts', 'வருவாய் & பட்டுவாடா'), desc: tr('Track platform earnings, astrologer payouts & payment ledger.', 'தள வருவாய், ஜோதிடர் பட்டுவாடா & கட்டண கணக்குகள்.'), icon: IndianRupee, badge: 'Ledger', accent: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
        { id: 'subscriptions', label: tr('Subscription Plans', 'சந்தாத் திட்டங்கள்'), desc: tr('Edit pricing, billing cycles & module entitlements for all roles.', 'சந்தா கட்டணங்கள் மற்றும் தொகுதி அணுகலைத் திருத்த.'), icon: CreditCard, badge: 'Plans', accent: 'bg-amber-50 text-amber-800 border-amber-200' },
        ...(isSuperAdmin ? [{ id: 'coupons', label: tr('Coupons & Referrals', 'கூப்பன் & பரிந்துரை'), desc: tr('Manage discount promo codes & astrologer referral commissions.', 'தள்ளுபடி கூப்பன்கள் மற்றும் பரிந்துரை கமிஷன்களை நிர்வகிக்க.'), icon: Tag, badge: 'Promo', accent: 'bg-orange-50 text-orange-700 border-orange-200' }] : []),
      ],
    },
    {
      category: tr('Users, Network & Commerce', 'பயனர்கள், ஜோதிடர்கள் & வணிகம்'),
      items: [
        { id: 'clients', label: tr('All Clients', 'வாடிக்கையாளர்கள்'), desc: tr('View, search and manage all registered client accounts.', 'பதிவு செய்த அனைத்து வாடிக்கையாளர்களையும் நிர்வகிக்க.'), icon: Users, accent: 'bg-blue-50 text-blue-700 border-blue-200' },
        { id: 'astrologers', label: tr('Astrologer Network', 'ஜோதிடர்கள்'), desc: tr('Approve astrologers, inspect profiles & track consultations.', 'ஜோதிடர் சுயவிவரங்கள் & சேவைகளை நிர்வகிக்க.'), icon: Compass, accent: 'bg-red-50 text-[#7A1A22] border-red-200' },
        { id: 'appointments', label: tr('All Appointments', 'அனைத்து முன்பதிவுகள்'), desc: tr('Monitor all scheduled consultations and Google Meet sessions.', 'அனைத்து ஆலோசனை முன்பதிவுகளையும் கண்காணிக்க.'), icon: Clock, accent: 'bg-teal-50 text-teal-700 border-teal-200' },
        { id: 'vendors', label: tr('Certified Vendors', 'வணிகர்கள்'), desc: tr('Manage verified spiritual shop vendors and store accounts.', 'அங்கீகரிக்கப்பட்ட வணிகர்களை நிர்வகிக்க.'), icon: Store, accent: 'bg-amber-50 text-amber-800 border-amber-200' },
        { id: 'products', label: tr('Marketplace Inventory', 'சந்தை இருப்பு'), desc: tr('Review and moderate all marketplace products and prices.', 'அங்காடி பொருட்கள் & விலைகளை மேற்பார்வையிட.'), icon: ShoppingBag, accent: 'bg-pink-50 text-pink-700 border-pink-200' },
        { id: 'orders', label: tr('Orders & Refunds', 'ஆர்டர்கள் & பணம் திரும்ப'), desc: tr('Track customer purchases, delivery status & refund requests.', 'வாடிக்கையாளர் ஆர்டர்கள் & பணம் திரும்பப் பெறுதல்.'), icon: ShoppingBag, badge: 'New', accent: 'bg-indigo-50 text-indigo-700 border-indigo-200' },
        { id: 'matrimony', label: tr('Matrimony Hub', 'திருமண மையம்'), desc: tr('Verify AstroJit Matrimony profiles & open the full Matrimony portal.', 'மணமாலை சுயவிவரங்களைச் சரிபார்க்க மற்றும் நிர்வகிக்க.'), icon: HeartHandshake, isMatrimonyTab: true, accent: 'bg-rose-50 text-rose-700 border-rose-200' },
      ],
    },
    {
      category: tr('Communications, Audit & Backup', 'அறிவிப்புகள், தணிக்கை & காப்பு'),
      items: [
        { id: 'broadcasts', label: tr('Broadcast Alerts', 'அறிவிப்புகள்'), desc: tr('Publish platform-wide announcements & festival alerts.', 'பயனர்கள் அனைவருக்கும் முக்கிய அறிவிப்புகளை வெளியிட.'), icon: Megaphone, badge: 'Alert', accent: 'bg-amber-50 text-amber-700 border-amber-200' },
        { id: 'festival_greetings', label: tr('Festival Greetings', 'பண்டிகை வாழ்த்துக்கள்'), desc: tr('Create and broadcast branded festival greeting cards to users.', 'பண்டிகை வாழ்த்து அட்டைகளை உருவாக்கி பகிர.'), icon: Sparkles, badge: 'Fest', accent: 'bg-orange-50 text-orange-700 border-orange-200' },
        ...(isSuperAdmin ? [{ id: 'whatsapp_format', label: tr('WhatsApp Format', 'வாட்ஸ்அப் வடிவம்'), desc: tr('Customize branded WhatsApp receipt & horoscope share templates.', 'வாட்ஸ்அப் பகிர்வு மற்றும் ரசீது வடிவங்களைத் திருத்த.'), icon: MessageCircle, badge: 'Edit', accent: 'bg-emerald-50 text-emerald-700 border-emerald-200' }] : []),
        { id: 'ads', label: tr('Ad Manager', 'விளம்பர மேலாண்மை'), desc: tr('Create sponsored banners & track impressions and clicks.', 'விளம்பர பதாகைகளை உருவாக்கி பார்வைகளைக் கண்காணிக்க.'), icon: Megaphone, badge: 'Ads', accent: 'bg-purple-50 text-purple-700 border-purple-200' },
        ...(isSuperAdmin ? [{ id: 'backup', label: tr('Data Export & Backup', 'தரவு காப்பு & ஏற்றுமதி'), desc: tr('Download full JSON database backups for safekeeping.', 'முழு தரவுத்தள காப்புப் பிரதியை பதிவிறக்க.'), icon: Database, badge: 'Backup', accent: 'bg-slate-100 text-slate-700 border-slate-200' }] : []),
        { id: 'activity_logs', label: tr('Activity Logs', 'செயல்பாட்டுப் பதிவுகள்'), desc: tr('Inspect real-time admin & system security audit trails.', 'நிர்வாக மற்றும் கணினி செயல்பாட்டு வரலாற்றை ஆய்வு செய்ய.'), icon: Activity, badge: 'Audit', accent: 'bg-cyan-50 text-cyan-700 border-cyan-200' },
        { id: 'feedback', label: tr('User Feedback', 'பயனர் கருத்துக்கள்'), desc: tr('Read and reply to client, astrologer & vendor support tickets.', 'பயனர் கருத்துக்கள் மற்றும் உதவி கோரிக்கைகளுக்குப் பதிலளிக்க.'), icon: MessageSquare, badge: 'Admin', accent: 'bg-stone-100 text-stone-700 border-stone-200' },
      ],
    },
    {
      category: tr('All Astrology Modules', 'அனைத்து ஜோதிடத் தொகுதிகள்'),
      items: [
        { id: 'panchangam', label: tr('Daily Panchangam', 'தினசரி பஞ்சாங்கம்'), desc: tr('Live Thirukanitha Panchangam, Tithi, Nakshatra & auspicious timings.', 'தினசரி திருக்கணித பஞ்சாங்கம் & சுப நேரங்கள்.'), icon: Calendar, badge: 'Live', accent: 'bg-amber-50 text-amber-700 border-amber-200' },
        { id: 'rasi-palan', label: tr('Daily Rasi Palan', 'தினசரி ராசி பலன்'), desc: tr('Daily 12-Rasi Chandra Bala predictions, print cards & broadcasts.', '12 ராசி தினசரி பலன்கள், அச்சு & பகிர்வு.'), icon: Sparkles, badge: 'NEW', accent: 'bg-orange-50 text-orange-700 border-orange-200' },
        { id: 'horoscope', label: tr('Horoscope', 'ஜாதகம்'), desc: tr('Full D1–D60 Thirukanitha charts, Dasha & A4 / Booklet PDF reports.', 'முழு D1–D60 ஜாதகம், தசா புக்தி & PDF அச்சு.'), icon: Compass, badge: 'Drik', accent: 'bg-red-50 text-[#7A1A22] border-red-200' },
        { id: 'matchmaking', label: tr('Marriage Match Making', 'திருமணப் பொருத்தம்'), desc: tr('10 Porutham, Paavasamyam & Dosha compatibility engine.', '10 பொருத்தம், பாவசாமியம் & தோஷ பரிசோதனை.'), icon: HeartHandshake, accent: 'bg-rose-50 text-rose-700 border-rose-200' },
        { id: 'muhurtham', label: tr('Panchangam - Muhurtham', 'பஞ்சாங்கம் - முகூர்த்தம்'), desc: tr('Subha Muhurtham date finder and daily auspicious sheet.', 'சுப முகூர்த்த நாட்கள் மற்றும் அட்டவணை.'), icon: Sparkles, accent: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
        { id: 'prasannam', label: tr('Prasannam (Horary)', 'பிரசன்ன ஜாதகம்'), desc: tr('Instant Jamakol & Horary Prasannam chart calculator.', 'உடனடி ஜாமக்கோள் மற்றும் பிரசன்ன கணிப்பு.'), icon: Sparkles, badge: 'NEW', accent: 'bg-purple-50 text-purple-700 border-purple-200' },
        { id: 'numerology', label: tr('Numerology', 'எண் கணிதம்'), desc: tr('Chaldean name, destiny & vehicle numerology analyzer.', 'சால்டியன் எண் கணிதம் & பெயர் திருத்தம்.'), icon: Hash, badge: 'NEW', accent: 'bg-indigo-50 text-indigo-700 border-indigo-200' },
        { id: 'baby-naming', label: tr('Baby Naming', 'குழந்தை பெயர் சூட்டல்'), desc: tr('Nakshatra Pada syllable & lucky baby naming guide.', 'நட்சத்திர பாத குழந்தை பெயர் சூட்டல்.'), icon: Baby, badge: 'NEW', accent: 'bg-pink-50 text-pink-700 border-pink-200' },
        { id: 'medical', label: tr('Medical Astrology', 'மருத்துவ ஜோதிடம்'), desc: tr('Vedic planetary health analysis and traditional remedies.', 'கிரக ரீதியான மருத்துவ ஜோதிட வழிகாட்டி.'), icon: Stethoscope, badge: 'NEW', accent: 'bg-teal-50 text-teal-700 border-teal-200' },
        { id: 'career', label: tr('Career Guidance', 'தொழில் வழிகாட்டுதல்'), desc: tr('10th house & D10 career path and job yogas.', 'தொழில் & வேலைவாய்ப்பு வழிகாட்டுதல்.'), icon: Briefcase, badge: 'NEW', accent: 'bg-blue-50 text-blue-700 border-blue-200' },
        { id: 'business', label: tr('Business Guidance', 'வியாபார வழிகாட்டுதல்'), desc: tr('Business industry suitability & wealth yogas.', 'வியாபாரம் & தொழில் வளர்ச்சி வழிகாட்டுதல்.'), icon: Building2, badge: 'NEW', accent: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
        { id: 'education', label: tr('Education Guidance', 'கல்வி வழிகாட்டுதல்'), desc: tr('Academic stream, higher studies & exam yogas.', 'கல்வி & உயர்கல்வி வழிகாட்டுதல்.'), icon: GraduationCap, badge: 'NEW', accent: 'bg-violet-50 text-violet-700 border-violet-200' },
        { id: 'marriage-guidance', label: tr('Marriage Guidance', 'திருமண வழிகாட்டுதல்'), desc: tr('7th house Vivaha yogas, marriage timing & remedies.', 'திருமண யோகம், காலம் & பரிகார வழிகாட்டி.'), icon: Heart, badge: 'NEW', accent: 'bg-rose-50 text-rose-700 border-rose-200' },
        { id: 'library', label: tr('AstroJit Library', 'ஆஸ்ட்ரோஜித் நூலகம்'), desc: tr('Protected digital astrology reference library.', 'பாதுகாக்கப்பட்ட ஜோதிட மின்-நூலகம்.'), icon: BookOpen, badge: 'NEW', accent: 'bg-orange-50 text-orange-700 border-orange-200' },
      ],
    },
  ];
}
