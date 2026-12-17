// Comprehensive Annual Indian & Tamil Vedic Festival Calendar (2026–2027)
// All greetings are localized in Astrojit's 6 languages: en, ta, kn, hi, te, bn.

export const FESTIVAL_THEMES = {
  gold: {
    label: 'Royal Gold & Maroon',
    banner: 'from-[#4A0E17] via-[#6B1522] to-[#3B0B13] border-amber-400/50 text-amber-50',
    badge: 'bg-amber-400/20 text-amber-200 border-amber-300/40',
    accent: 'text-amber-300',
    button: 'bg-amber-400 text-slate-950 hover:bg-amber-300'
  },
  royal: {
    label: 'Midnight Sapphire & Gold',
    banner: 'from-[#09142F] via-[#132654] to-[#0B1736] border-amber-400/45 text-slate-50',
    badge: 'bg-amber-400/20 text-amber-200 border-amber-300/40',
    accent: 'text-amber-300',
    button: 'bg-amber-400 text-slate-950 hover:bg-amber-300'
  },
  saffron: {
    label: 'Auspicious Saffron',
    banner: 'from-orange-700 via-amber-600 to-orange-800 border-yellow-300/50 text-white',
    badge: 'bg-white/20 text-yellow-100 border-yellow-200/40',
    accent: 'text-yellow-200',
    button: 'bg-white text-orange-900 hover:bg-yellow-50'
  },
  emerald: {
    label: 'Prosperity Emerald',
    banner: 'from-emerald-900 via-teal-800 to-emerald-950 border-amber-300/45 text-emerald-50',
    badge: 'bg-amber-400/20 text-amber-200 border-amber-300/40',
    accent: 'text-amber-300',
    button: 'bg-amber-400 text-slate-950 hover:bg-amber-300'
  },
  maroon: {
    label: 'Temple Crimson',
    banner: 'from-rose-950 via-red-900 to-rose-950 border-amber-300/45 text-rose-50',
    badge: 'bg-amber-400/20 text-amber-200 border-amber-300/40',
    accent: 'text-amber-300',
    button: 'bg-amber-400 text-slate-950 hover:bg-amber-300'
  }
};

export const AUTO_FESTIVAL_CALENDAR = [
  {
    id: 'new-year',
    dates: ['2026-01-01', '2027-01-01'],
    emoji: '✨',
    theme: 'royal',
    i18n: {
      en: { title: 'Happy New Year!', message: 'May this New Year bring auspicious planetary blessings, peace, health, and abundance to you and your family.' },
      ta: { title: 'இனிய புத்தாண்டு நல்வாழ்த்துக்கள்!', message: 'இந்தப் புத்தாண்டு உங்களுக்கும் உங்கள் குடும்பத்திற்கும் சுப கிரக ஆசிகளும், ஆரோக்கியமும், வளமும் தர வாழ்த்துகிறோம்.' },
      kn: { title: 'ಹೊಸ ವರ್ಷದ ಹಾರ್ದಿಕ ಶುಭಾಶಯಗಳು!', message: 'ಈ ಹೊಸ ವರ್ಷವು ನಿಮಗೂ ನಿಮ್ಮ ಕುಟುಂಬಕ್ಕೂ ಶುಭ ಗ್ರಹಾನುಗ್ರಹ, ಶಾಂತಿ ಮತ್ತು ಸಮೃದ್ಧಿಯನ್ನು ತರಲಿ.' },
      hi: { title: 'नव वर्ष की हार्दिक शुभकामनाएँ!', message: 'यह नया वर्ष आपके और आपके परिवार के लिए शुभ ग्रहों का आशीर्वाद, सुख-शांति और समृद्धि लेकर आए।' },
      te: { title: 'నూతన సంవత్సర శుభాకాంక్షలు!', message: 'ఈ నూతన సంవత్సరం మీకు మరియు మీ కుటుంబానికి శుభ గ్రహ అనుగ్రహం, ఆరోగ్యం మరియు సమృద్ధిని తీసుకురావాలని కోరుకుంటున్నాము.' },
      bn: { title: 'শুভ নববর্ষের আন্তরিক শুভেচ্ছা!', message: 'এই নতুন বছর আপনার ও আপনার পরিবারের জীবনে শুভ গ্রহের আশীর্বাদ, শান্তি ও সমৃদ্ধি বয়ে আনুক।' }
    }
  },
  {
    id: 'thai-pongal',
    dates: ['2026-01-14', '2026-01-15', '2027-01-14', '2027-01-15'],
    emoji: '🌾',
    theme: 'saffron',
    i18n: {
      en: { title: 'Happy Pongal & Makar Sankranti!', message: 'May the Sun’s Uttarayana transit fill your home with overflowing prosperity, joy, and divine grace.' },
      ta: { title: 'இனிய தைப்பொங்கல் நல்வாழ்த்துக்கள்!', message: 'உத்தராயண புண்ணிய காலம் உங்கள் இல்லத்தில் மகிழ்ச்சி, ஆரோக்கியம் மற்றும் வளத்தை பொங்கச் செய்யட்டும்!' },
      kn: { title: 'ಮಕರ ಸಂಕ್ರಾಂತಿ ಹಬ್ಬದ ಶುಭಾಶಯಗಳು!', message: 'ಉತ್ತರಾಯಣ ಪುಣ್ಯಕಾಲವು ನಿಮ್ಮ ಮನೆಯಲ್ಲಿ ಸುಖ, ಶಾಂತಿ ಮತ್ತು ಸಮೃದ್ಧಿಯನ್ನು ತರಲಿ.' },
      hi: { title: 'मकर संक्रांति एवं पोंगल की शुभकामनाएँ!', message: 'सूर्य का उत्तरायण गोचर आपके जीवन में नई ऊर्जा, सुख-समृद्धि और सौभाग्य लेकर आए।' },
      te: { title: 'మకర సంక్రాంతి శుభాకాంక్షలు!', message: 'ఉత్తరాయణ పుణ్యకాలం మీ ఇంట ఆనందం, ఆరోగ్యం మరియు ఐశ్వర్యాన్ని నింపాలని కోరుకుంటున్నాము.' },
      bn: { title: 'মকর সংক্রান্তি ও পৌষ পার্বণের শুভেচ্ছা!', message: 'সূর্যের উত্তরায়ণ যাত্রা আপনার জীবনে সুখ, শান্তি ও সমৃদ্ধি বয়ে আনুক।' }
    }
  },
  {
    id: 'thai-poosam',
    dates: ['2026-02-01', '2027-01-22'],
    emoji: '🦚',
    theme: 'saffron',
    i18n: {
      en: { title: 'Happy Thaipusam!', message: 'May Lord Murugan’s Vel remove all obstacles and bless you with wisdom, courage, and victory.' },
      ta: { title: 'இனிய தைப்பூசத் திருநாள் நல்வாழ்த்துக்கள்!', message: 'முருகப்பெருமானின் திருவருள் அனைத்து தடைகளையும் நீக்கி, ஞானம், தைரியம் மற்றும் வெற்றியை அருளட்டும்!' },
      kn: { title: 'ತೈಪೂಸಂ ಹಬ್ಬದ ಶುಭಾಶಯಗಳು!', message: 'ಶ್ರೀ ಸುಬ್ರಹ್ಮಣ್ಯ ಸ್ವಾಮಿಯ ಅನುಗ್ರಹದಿಂದ ಸಕಲ ವಿಘ್ನಗಳು ನಿವಾರಣೆಯಾಗಿ ಶುಭವಾಗಲಿ.' },
      hi: { title: 'थाईपूसम की हार्दिक शुभकामनाएँ!', message: 'भगवान कार्तिकेय की कृपा से आपके जीवन के सभी कष्ट दूर हों और विजय प्राप्त हो।' },
      te: { title: 'తైపూసం శుభాకాంక్షలు!', message: 'శ్రీ సుబ్రహ్మణ్య స్వామి కృపతో మీకు జ్ఞానం, ధైర్యం మరియు విజయం లభించాలని కోరుకుంటున్నాము.' },
      bn: { title: 'থাইপুসমের আন্তরিক শুভেচ্ছা!', message: 'ভগবান কার্তিকেয়ের কৃপায় আপনার জীবনের সমস্ত বাধা দূর হোক ও সাফল্য আসুক।' }
    }
  },
  {
    id: 'maha-shivaratri',
    dates: ['2026-02-15', '2027-03-06'],
    emoji: '🔱',
    theme: 'royal',
    i18n: {
      en: { title: 'Happy Maha Shivaratri!', message: 'Om Namah Shivaya! May Lord Shiva bless you with inner peace, spiritual clarity, and auspicious beginnings.' },
      ta: { title: 'இனிய மகா சிவராத்திரி நல்வாழ்த்துக்கள்!', message: 'ஓம் நமசிவாய! எம்பெருமான் சிவபெருமானின் அருள் உங்களுக்கு மன அமைதி, ஆன்மீக தெளிவு மற்றும் நல்வாழ்வை அருளட்டும்.' },
      kn: { title: 'ಮಹಾ ಶಿವರಾತ್ರಿಯ ಹಾರ್ದಿಕ ಶುಭಾಶಯಗಳು!', message: 'ಓಂ ನಮಃ ಶಿವಾಯ! ಪರಮೇಶ್ವರನ ಕೃಪೆ ಸದಾ ನಿಮ್ಮ ಮೇಲಿರಲಿ.' },
      hi: { title: 'महाशिवरात्रि की हार्दिक शुभकामनाएँ!', message: 'ॐ नमः शिवाय! भगवान शिव की कृपा से आपके जीवन में शांति, शक्ति और समृद्धि का वास हो।' },
      te: { title: 'మహా శివరాత్రి శుభాకాంక్షలు!', message: 'ఓం నమః శివాయ! పరమశివుని అనుగ్రహం మీకు శాంతి, ఆరోగ్యం మరియు ఐశ్వర్యాన్ని ప్రసాదించాలి.' },
      bn: { title: 'মহা শিবরাত্রির আন্তরিক শুভেচ্ছা!', message: 'ওঁ নমঃ শিবায়! মহাদেবের আশীর্বাদে আপনার জীবন শান্তি ও কল্যাণে ভরে উঠুক।' }
    }
  },
  {
    id: 'holi',
    dates: ['2026-03-04', '2027-03-22'],
    emoji: '🎨',
    theme: 'saffron',
    i18n: {
      en: { title: 'Happy Holi!', message: 'Wishing you a vibrant festival of colors filled with joy, harmony, and bright new opportunities.' },
      ta: { title: 'இனிய ஹோலி பண்டிகை நல்வாழ்த்துக்கள்!', message: 'வண்ணமயமான இந்தத் திருநாள் உங்கள் வாழ்வில் மகிழ்ச்சி, ஒற்றுமை மற்றும் புதிய வாய்ப்புகளைக் கொண்டு வரட்டும்!' },
      kn: { title: 'ಹೋಳಿ ಹಬ್ಬದ ಶುಭಾಶಯಗಳು!', message: 'ಬಣ್ಣಗಳ ಹಬ್ಬವು ನಿಮ್ಮ ಬಾಳಲ್ಲಿ ಸಂತೋಷ ಮತ್ತು ಸಮೃದ್ಧಿಯನ್ನು ತುಂಬಲಿ.' },
      hi: { title: 'होली की हार्दिक शुभकामनाएँ!', message: 'रंगों का यह पावन पर्व आपके जीवन में खुशियाँ, सौहार्द और नई उमंग लेकर आए।' },
      te: { title: 'హోలీ పండుగ శుభాకాంక్షలు!', message: 'రంగుల పండుగ మీ జీవితంలో ఆనందం మరియు కొత్త ఉత్సాహాన్ని నింపాలని కోరుకుంటున్నాము.' },
      bn: { title: 'শুভ দোলযাত্রা ও হোলির শুভেচ্ছা!', message: 'রঙের এই উৎসব আপনার জীবনে আনন্দ, সম্প্রীতি ও সুখ বয়ে আনুক।' }
    }
  },
  {
    id: 'ugadi',
    dates: ['2026-03-19', '2027-04-07'],
    emoji: '🌿',
    theme: 'emerald',
    i18n: {
      en: { title: 'Happy Ugadi & Gudi Padwa!', message: 'May the New Samvatsara bring fresh prosperity, good health, and joyful milestones throughout the year.' },
      ta: { title: 'இனிய யுகாதி நல்வாழ்த்துக்கள்!', message: 'புதிய ஆண்டு உங்களுக்கு வளம், நலம் மற்றும் மகிழ்ச்சியான தருணங்களை வழங்க வாழ்த்துகிறோம்!' },
      kn: { title: 'ಯುಗಾದಿ ಹಬ್ಬದ ಹಾರ್ದಿಕ ಶುಭಾಶಯಗಳು!', message: 'ಹೊಸ ಸಂವತ್ಸರವು ನಿಮಗೆ ಸುಖ, ಶಾಂತಿ, ಆರೋಗ್ಯ ಮತ್ತು ಐಶ್ವರ್ಯವನ್ನು ತರಲಿ.' },
      hi: { title: 'गुड़ी पड़वा एवं उगादि की शुभकामनाएँ!', message: 'नव संवत्सर आपके जीवन में नई सफलता, आरोग्य और समृद्धि लेकर आए।' },
      te: { title: 'శ్రీ ఉగాది శుభాకాంక్షలు!', message: 'నూతన సంవత్సరం మీకు ఆయురారోగ్య ఐశ్వర్యాలను ప్రసాదించాలని కోరుకుంటున్నాము.' },
      bn: { title: 'উগাদি ও গুড়ি পাড়ওয়ার শুভেচ্ছা!', message: 'নতুন বছর আপনার জীবনে সুখ, শান্তি ও সমৃদ্ধি বয়ে আনুক।' }
    }
  },
  {
    id: 'tamil-new-year',
    dates: ['2026-04-14', '2027-04-14'],
    emoji: '🌺',
    theme: 'gold',
    i18n: {
      en: { title: 'Happy Tamil New Year & Vishu!', message: 'May Mesha Sankranti usher in auspicious fortune, harmony, and bright success for you and your loved ones.' },
      ta: { title: 'இனிய தமிழ் புத்தாண்டு நல்வாழ்த்துக்கள்!', message: 'சித்திரைத் திருநாள் உங்கள் வாழ்வில் செல்வம், ஆரோக்கியம், மன நிறைவு மற்றும் வெற்றிகளை அள்ளித் தரட்டும்!' },
      kn: { title: 'ತಮಿಳು ಹೊಸ ವರ್ಷ ಮತ್ತು ವಿಷು ಶುಭಾಶಯಗಳು!', message: 'ಮೇಷ ಸಂಕ್ರಾಂತಿಯು ನಿಮ್ಮ ಜೀವನದಲ್ಲಿ ಶುಭ ಮತ್ತು ಸಮೃದ್ಧಿಯನ್ನು ತರಲಿ.' },
      hi: { title: 'तमिल नव वर्ष एवं विशु की शुभकामनाएँ!', message: 'मेष संक्रांति आपके जीवन में सुख, शांति और नई सफलता लेकर आए।' },
      te: { title: 'తమిళ నూతన సంవత్సరం & విషు శుభాకాంక్షలు!', message: 'మేష సంక్రాంతి మీ జీవితంలో ఆనందం మరియు విజయాన్ని తీసుకురావాలి.' },
      bn: { title: 'শুভ নববর্ষ (পহেলা বৈশাখ) ও তামিল নববর্ষের শুভেচ্ছা!', message: 'নতুন বছরের সূচনা আপনার জীবনে আনন্দ, শান্তি ও সমৃদ্ধি বয়ে আনুক।' }
    }
  },
  {
    id: 'akshaya-tritiya',
    dates: ['2026-04-19', '2027-05-09'],
    emoji: '🪙',
    theme: 'gold',
    i18n: {
      en: { title: 'Happy Akshaya Tritiya!', message: 'May Goddess Mahalakshmi bless you with unending wealth, auspicious new ventures, and lasting prosperity.' },
      ta: { title: 'இனிய அட்சய திருதியை நல்வாழ்த்துக்கள்!', message: 'அன்னை மகாலட்சுமியின் அருளால் உங்கள் இல்லத்தில் செல்வமும், ஐஸ்வர்யமும் அள்ள அள்ளக் குறையாமல் பெருகட்டும்!' },
      kn: { title: 'ಅಕ್ಷಯ ತೃತೀಯ ಹಬ್ಬದ ಶುಭಾಶಯಗಳು!', message: 'ಶ್ರೀ ಮಹಾಲಕ್ಷ್ಮಿಯ ಅನುಗ್ರಹದಿಂದ ನಿಮ್ಮ ಮನೆಯಲ್ಲಿ ಸಂಪತ್ತು ಮತ್ತು ಸಮೃದ್ಧಿ ಸದಾ ವೃದ್ಧಿಸಲಿ.' },
      hi: { title: 'अक्षय तृतीया की हार्दिक शुभकामनाएँ!', message: 'माँ महालक्ष्मी की कृपा से आपके जीवन में अक्षय धन, सुख और सौभाग्य की वृद्धि हो।' },
      te: { title: 'అక్షయ తృతీయ శుభాకాంక్షలు!', message: 'శ్రీ మహాలక్ష్మి కృపతో మీ ఇంట అక్షయమైన ఐశ్వర్యం మరియు శుభాలు కలగాలని కోరుకుంటున్నాము.' },
      bn: { title: 'অক্ষয় তৃতীয়ার আন্তরিক শুভেচ্ছা!', message: 'মা লক্ষ্মীর কৃপায় আপনার জীবনে অক্ষয় সমৃদ্ধি ও সাফল্য আসুক।' }
    }
  },
  {
    id: 'aadi-perukku',
    dates: ['2026-08-03', '2027-08-03'],
    emoji: '🌊',
    theme: 'emerald',
    i18n: {
      en: { title: 'Happy Aadi Perukku!', message: 'May the auspicious month of Aadi bring overflowing abundance, fertility, and prosperity to your family.' },
      ta: { title: 'இனிய ஆடிப்பெருக்கு நல்வாழ்த்துக்கள்!', message: 'ஆடிப் பதினெட்டாம் பெருக்கு உங்கள் வாழ்வில் செல்வம், நலம் மற்றும் மகிழ்ச்சியை பெருகச் செய்யட்டும்!' },
      kn: { title: 'ಆಡಿ ಪೆರುಕ್ಕು ಹಬ್ಬದ ಶುಭಾಶಯಗಳು!', message: 'ಈ ಶುಭ ದಿನವು ನಿಮ್ಮ ಕುಟುಂಬಕ್ಕೆ ಸಮೃದ್ಧಿ ಮತ್ತು ಸಂತೋಷವನ್ನು ತರಲಿ.' },
      hi: { title: 'आडि पेरुक्कु की शुभकामनाएँ!', message: 'यह पावन पर्व आपके परिवार में सुख, समृद्धि और खुशहाली लेकर आए।' },
      te: { title: 'ఆడి పెరుక్కు శుభాకాంక్షలు!', message: 'ఈ శుభదినం మీ కుటుంబంలో ఆనందం మరియు ఐశ్వర్యాన్ని నింపాలని కోరుకుంటున్నాము.' },
      bn: { title: 'আডি পেরুক্কুর আন্তরিক শুভেচ্ছা!', message: 'এই শুভ দিন আপনার পরিবারে সুখ ও সমৃদ্ধি বয়ে আনুক।' }
    }
  },
  {
    id: 'independence-day',
    dates: ['2026-08-15', '2027-08-15'],
    emoji: '🇮🇳',
    theme: 'saffron',
    i18n: {
      en: { title: 'Happy Independence Day!', message: 'Celebrating the spirit of freedom, unity, and India’s timeless Vedic heritage. Jai Hind!' },
      ta: { title: 'இனிய சுதந்திர தின நல்வாழ்த்துக்கள்!', message: 'சுதந்திரம், ஒற்றுமை மற்றும் இந்தியாவின் தொன்மையான பாரம்பரியத்தை பெருமையுடன் கொண்டாடுவோம். ஜெய் ஹிந்த்!' },
      kn: { title: 'ಸ್ವಾತಂತ್ರ್ಯ ದಿನಾಚರಣೆಯ ಶುಭಾಶಯಗಳು!', message: 'ಸ್ವಾತಂತ್ರ್ಯ, ಏಕತೆ ಮತ್ತು ಭಾರತದ ಶ್ರೇಷ್ಠ ಪರಂಪರೆಯನ್ನು ಸಂಭ್ರಮಿಸೋಣ. ಜೈ ಹಿಂದ್!' },
      hi: { title: 'स्वतंत्रता दिवस की हार्दिक शुभकामनाएँ!', message: 'आज़ादी, एकता और भारत की गौरवशाली वैदिक परंपरा का उत्सव मनाएँ। जय हिंद!' },
      te: { title: 'స్వాతంత్ర్య దినోత్సవ శుభాకాంక్షలు!', message: 'స్వాతంత్ర్యం, ఐక్యత మరియు భారతదేశపు గొప్ప వారసత్వాన్ని గర్వంగా జరుపుకుందాం. జై హింద్!' },
      bn: { title: 'স্বাধীনতা দিবসের আন্তরিক শুভেচ্ছা!', message: 'স্বাধীনতা, ঐক্য এবং ভারতের মহান ঐতিহ্যকে উদযাপন করি। জয় হিন্দ!' }
    }
  },
  {
    id: 'krishna-jayanthi',
    dates: ['2026-09-04', '2027-08-25'],
    emoji: '🪈',
    theme: 'royal',
    i18n: {
      en: { title: 'Happy Krishna Jayanthi / Janmashtami!', message: 'May Lord Sri Krishna fill your home with devotion, wisdom, protection, and boundless joy.' },
      ta: { title: 'இனிய கிருஷ்ண ஜெயந்தி நல்வாழ்த்துக்கள்!', message: 'கண்ணன் பெருமானின் அருள் உங்கள் இல்லத்தில் மகிழ்ச்சி, பக்தி மற்றும் சகல சௌபாக்கியங்களையும் அருளட்டும்!' },
      kn: { title: 'ಶ್ರೀ ಕೃಷ್ಣ ಜನ್ಮಾಷ್ಟಮಿಯ ಶುಭಾಶಯಗಳು!', message: 'ಶ್ರೀ ಕೃಷ್ಣನ ಅನುಗ್ರಹದಿಂದ ನಿಮ್ಮ ಮನೆಯಲ್ಲಿ ಸಂತೋಷ ಮತ್ತು ಶಾಂತಿ ನೆಲೆಸಲಿ.' },
      hi: { title: 'श्री कृष्ण जन्माष्टमी की हार्दिक शुभकामनाएँ!', message: 'भगवान श्री कृष्ण की कृपा से आपके जीवन में भक्ति, सुख और समृद्धि बनी रहे।' },
      te: { title: 'శ్రీ కృష్ణ జన్మాష్టమి శుభాకాంక్షలు!', message: 'శ్రీ కృష్ణుని కృపతో మీ ఇంట ఆనందం, భక్తి మరియు ఐశ్వర్యం వెల్లివిరియాలి.' },
      bn: { title: 'শুভ জন্মাষ্টমীর আন্তরিক শুভেচ্ছা!', message: 'ভগবান শ্রীকৃষ্ণের আশীর্বাদে আপনার গৃহ আনন্দ ও শান্তিতে ভরে উঠুক।' }
    }
  },
  {
    id: 'vinayagar-chaturthi',
    dates: ['2026-09-14', '2027-09-04'],
    emoji: '🐘',
    theme: 'saffron',
    i18n: {
      en: { title: 'Happy Vinayagar Chaturthi!', message: 'May Lord Ganesha, the remover of obstacles, bless your endeavors with wisdom, success, and auspiciousness.' },
      ta: { title: 'இனிய விநாயகர் சதுர்த்தி நல்வாழ்த்துக்கள்!', message: 'விக்கினங்களைத் தீர்க்கும் விநாயகப் பெருமான் உங்கள் அனைத்து முயற்சிகளிலும் வெற்றியும் வளமும் அருளட்டும்!' },
      kn: { title: 'ಗಣೇಶ ಚತುರ್ಥಿಯ ಹಾರ್ದಿಕ ಶುಭಾಶಯಗಳು!', message: 'ವಿಘ್ನನಿವಾರಕ ಶ್ರೀ ಗಣೇಶನು ನಿಮಗೆ ವಿದ್ಯೆ, ಬುದ್ಧಿ ಮತ್ತು ಯಶಸ್ಸನ್ನು ಕರುಣಿಸಲಿ.' },
      hi: { title: 'गणेश चतुर्थी की हार्दिक शुभकामनाएँ!', message: 'विघ्नहर्ता श्री गणेश आपकी सभी बाधाएँ दूर करें और सुख-समृद्धि प्रदान करें।' },
      te: { title: 'వినాయక చవితి శుభాకాంక్షలు!', message: 'విఘ్నేశ్వరుని అనుగ్రహంతో మీ పనులన్నీ నిర్విఘ్నంగా విజయవంతం కావాలని కోరుకుంటున్నాము.' },
      bn: { title: 'গণেশ চতুর্থীর আন্তরিক শুভেচ্ছা!', message: 'বিঘ্নহর্তা গণেশের কৃপায় আপনার জীবনের সকল বাধা দূর হোক এবং সাফল্য আসুক।' }
    }
  },
  {
    id: 'vijayadashami',
    dates: ['2026-10-19', '2026-10-20', '2027-10-09', '2027-10-10'],
    emoji: '🪔',
    theme: 'gold',
    i18n: {
      en: { title: 'Happy Ayudha Pooja & Vijayadashami!', message: 'May Goddess Durga, Lakshmi & Saraswati bless your work, learning, and new beginnings with grand victory.' },
      ta: { title: 'இனிய ஆயுத பூஜை & விஜயதசமி நல்வாழ்த்துக்கள்!', message: 'அன்னை துர்கை, லட்சுமி மற்றும் சரஸ்வதி அருளால் உங்கள் தொழில், கல்வி மற்றும் புதிய முயற்சிகளில் வெற்றி கிட்டட்டும்!' },
      kn: { title: 'ಆಯುಧ ಪೂಜೆ ಮತ್ತು ವಿಜಯದಶಮಿಯ ಶುಭಾಶಯಗಳು!', message: 'ನವರಾತ್ರಿ ದೇವಿಯ ಅನುಗ್ರಹದಿಂದ ನಿಮ್ಮೆಲ್ಲಾ ಕಾರ್ಯಗಳಲ್ಲಿ ವಿಜಯ ಲಭಿಸಲಿ.' },
      hi: { title: 'विजयादशमी एवं दशहरा की हार्दिक शुभकामनाएँ!', message: 'माँ दुर्गा की कृपा से आपके जीवन में ज्ञान, शक्ति और विजय का आगमन हो।' },
      te: { title: 'ఆయుధ పూజ & విజయదశమి శుభాకాంక్షలు!', message: 'అమ్మవారి ఆశీస్సులతో మీ ప్రతి ప్రయత్నంలో విజయం లభించాలని కోరుకుంటున్నాము.' },
      bn: { title: 'শুভ বিজয়া দশমীর আন্তরিক শুভেচ্ছা!', message: 'মা দুর্গার আশীর্বাদে আপনার জীবন সুখ, শান্তি ও সাফল্যে ভরে উঠুক।' }
    }
  },
  {
    id: 'deepavali',
    dates: ['2026-11-08', '2027-10-29'],
    emoji: '🪔',
    theme: 'gold',
    i18n: {
      en: { title: 'Happy Deepavali!', message: 'May the festival of lights illuminate your life with radiant joy, good health, and boundless prosperity.' },
      ta: { title: 'இனிய தீபாவளி திருநாள் நல்வாழ்த்துக்கள்!', message: 'தீப ஒளித் திருநாள் உங்கள் வாழ்வில் இருளை நீக்கி, மகிழ்ச்சி, ஆரோக்கியம் மற்றும் செல்வத்தை ஒளிரச் செய்யட்டும்!' },
      kn: { title: 'ದೀಪಾವಳಿ ಹಬ್ಬದ ಹಾರ್ದಿಕ ಶುಭಾಶಯಗಳು!', message: 'ಬೆಳಕಿನ ಹಬ್ಬವು ನಿಮ್ಮ ಜೀವನದಲ್ಲಿ ಸುಖ, ಶಾಂತಿ ಮತ್ತು ಸಮೃದ್ಧಿಯ ಬೆಳಕನ್ನು ಹರಡಲಿ.' },
      hi: { title: 'दीपावली की हार्दिक शुभकामनाएँ!', message: 'दीपों का यह पावन पर्व आपके जीवन को सुख, समृद्धि और उजाले से भर दे।' },
      te: { title: 'దీపావళి శుభాకాంక్షలు!', message: 'వెలుగుల పండుగ మీ జీవితంలో ఆనందం, ఆరోగ్యం మరియు ఐశ్వర్యాన్ని నింపాలని కోరుకుంటున్నాము.' },
      bn: { title: 'শুভ দীপাবলি ও কালীপূজার শুভেচ্ছা!', message: 'আলোর এই উৎসব আপনার জীবনকে আনন্দ, শান্তি ও সমৃদ্ধিতে আলোকিত করুক।' }
    }
  },
  {
    id: 'karthigai-deepam',
    dates: ['2026-11-24', '2027-12-13'],
    emoji: '🔥',
    theme: 'maroon',
    i18n: {
      en: { title: 'Happy Karthigai Deepam!', message: 'May the sacred Deepam of Annamalaiyar dispel darkness and fill your home with divine grace and peace.' },
      ta: { title: 'இனிய திருக்கார்த்திகை தீபத் திருநாள் நல்வாழ்த்துக்கள்!', message: 'அண்ணாமலையாரின் அருள் ஜோதி உங்கள் இல்லத்தில் அமைதி, வளம் மற்றும் ஆன்மீக ஒளியை பெருக்கட்டும்!' },
      kn: { title: 'ಕಾರ್ತಿಕ ದೀಪೋತ್ಸವದ ಶುಭಾಶಯಗಳು!', message: 'ಪವಿತ್ರ ದೀಪದ ಬೆಳಕು ನಿಮ್ಮ ಮನೆಯಲ್ಲಿ ಶಾಂತಿ ಮತ್ತು ಶುಭವನ್ನು ತರಲಿ.' },
      hi: { title: 'कार्तिगई दीपम की शुभकामनाएँ!', message: 'पावन दीप ज्योति आपके जीवन से अंधकार मिटाकर सुख और शांति लाए।' },
      te: { title: 'కార్తీక దీపోత్సవ శుభాకాంక్షలు!', message: 'పవిత్ర దీపకాంతి మీ ఇంట శాంతి, ఆరోగ్యం మరియు ఐశ్వర్యాన్ని ప్రసాదించాలి.' },
      bn: { title: 'কার্তিগাই দীপমের আন্তরিক শুভেচ্ছা!', message: 'পবিত্র প্রদীপের আলো আপনার জীবনে শান্তি ও কল্যাণ বয়ে আনুক।' }
    }
  },
  {
    id: 'vaikunta-ekadashi',
    dates: ['2026-12-20', '2027-12-09'],
    emoji: '🙏',
    theme: 'royal',
    i18n: {
      en: { title: 'Happy Vaikunta Ekadashi!', message: 'May Lord Sri Maha Vishnu open the doors of grace, prosperity, and spiritual bliss for your family.' },
      ta: { title: 'இனிய வைகுண்ட ஏகாதசி நல்வாழ்த்துக்கள்!', message: 'ஸ்ரீ மகாவிஷ்ணுவின் திருவருள் உங்களுக்கும் உங்கள் குடும்பத்திற்கும் அமைதி, வளம் மற்றும் பரம ஆனந்தத்தை அருளட்டும்!' },
      kn: { title: 'ವೈಕುಂಠ ಏಕಾದಶಿಯ ಹಾರ್ದಿಕ ಶುಭಾಶಯಗಳು!', message: 'ಶ್ರೀ ಮಹಾವಿಷ್ಣುವಿನ ಅನುಗ್ರಹ ಸದಾ ನಿಮ್ಮ ಕುಟುಂಬದ ಮೇಲಿರಲಿ.' },
      hi: { title: 'वैकुंठ एकादशी की हार्दिक शुभकामनाएँ!', message: 'भगवान श्री विष्णु की कृपा से आपके जीवन में सुख, शांति और समृद्धि बनी रहे।' },
      te: { title: 'వైకుంఠ ఏకాదశి శుభాకాంక్షలు!', message: 'శ్రీ మహావిష్ణువు అనుగ్రహం మీకు మరియు మీ కుటుంబానికి సకల శుభాలను ప్రసాదించాలి.' },
      bn: { title: 'বৈকুণ্ঠ একাদশীর আন্তরিক শুভেচ্ছা!', message: 'ভগবান শ্রীবিষ্ণুর কৃপায় আপনার জীবনে শান্তি ও কল্যাণ বর্ষিত হোক।' }
    }
  },
  {
    id: 'christmas',
    dates: ['2026-12-25', '2027-12-25'],
    emoji: '🎄',
    theme: 'emerald',
    i18n: {
      en: { title: 'Merry Christmas!', message: 'Wishing you and your loved ones warmth, peace, love, and joyful celebrations this festive season.' },
      ta: { title: 'இனிய கிறிஸ்துமஸ் நல்வாழ்த்துக்கள்!', message: 'அன்பு, அமைதி மற்றும் மகிழ்ச்சி நிறைந்த கிறிஸ்துமஸ் நல்வாழ்த்துக்கள்!' },
      kn: { title: 'ಕ್ರಿಸ್ಮಸ್ ಹಬ್ಬದ ಶುಭಾಶಯಗಳು!', message: 'ನಿಮಗೂ ನಿಮ್ಮ ಕುಟುಂಬಕ್ಕೂ ಶಾಂತಿ, ಪ್ರೀತಿ ಮತ್ತು ಸಂತೋಷದ ಕ್ರಿಸ್ಮಸ್ ಶುಭಾಶಯಗಳು!' },
      hi: { title: 'क्रिसमस की हार्दिक शुभकामनाएँ!', message: 'आपको और आपके परिवार को प्रेम, शांति और खुशियों से भरे क्रिसमस की शुभकामनाएँ!' },
      te: { title: 'మెర్రీ క్రిస్మస్ శుభాకాంక్షలు!', message: 'మీకు మరియు మీ కుటుంబానికి శాంతి, ప్రేమ మరియు ఆనందంతో కూడిన క్రిస్మస్ శుభాకాంక్షలు!' },
      bn: { title: 'শুভ বড়দিনের আন্তরিক শুভেচ্ছা!', message: 'আপনাকে ও আপনার পরিবারকে শান্তি, ভালোবাসা ও আনন্দে ভরা বড়দিনের শুভেচ্ছা!' }
    }
  }
];

export function getTodayIstDate() {
  const now = new Date();
  const ist = new Date(now.getTime() + 5.5 * 60 * 60 * 1000);
  return ist.toISOString().slice(0, 10);
}

export function getAutoFestivalsForDate(dateStr, disabledAutoIds = []) {
  const target = String(dateStr || getTodayIstDate()).slice(0, 10);
  const disabledSet = new Set((disabledAutoIds || []).map(String));
  return AUTO_FESTIVAL_CALENDAR.filter(
    (f) => !disabledSet.has(f.id) && f.dates.includes(target)
  );
}

export function resolveFestivalLocalizedText(item, lang = 'en') {
  if (!item) return { title: '', message: '' };
  if (item.i18n) {
    const pack = item.i18n[lang] || item.i18n.en;
    return { title: pack?.title || '', message: pack?.message || '' };
  }
  if (lang === 'ta' && (item.titleTa || item.messageTa)) {
    return {
      title: item.titleTa || item.title || '',
      message: item.messageTa || item.message || ''
    };
  }
  return {
    title: item.title || '',
    message: item.message || ''
  };
}
