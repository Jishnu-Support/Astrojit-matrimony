/**
 * Shared Bilingual Master Option Lists for Astrojit Matrimony
 * Used across Registration Wizard (MatrimonyPortal), Edit Modal (MatrimonyProfileEditModal),
 * and Browse Filters so every profile stores clean, standardized, filterable values.
 */

export const HEIGHT_OPTIONS = [
  "4'6\" (137 cm)", "4'7\" (140 cm)", "4'8\" (142 cm)", "4'9\" (145 cm)",
  "4'10\" (147 cm)", "4'11\" (150 cm)", "5'0\" (152 cm)", "5'1\" (155 cm)",
  "5'2\" (157 cm)", "5'3\" (160 cm)", "5'4\" (162 cm)", "5'5\" (165 cm)",
  "5'6\" (168 cm)", "5'7\" (170 cm)", "5'8\" (173 cm)", "5'9\" (175 cm)",
  "5'10\" (178 cm)", "5'11\" (180 cm)", "6'0\" (183 cm)", "6'1\" (185 cm)",
  "6'2\" (188 cm)", "6'3\" (190 cm)", "6'4\" (193 cm)", "6'5\" (196 cm)",
  "6'6\" (198 cm)",
];

export const WEIGHT_OPTIONS = [
  ...Array.from({ length: 96 }, (_, i) => `${35 + i} kg`),
  { value: 'Prefer not to say', en: 'Prefer not to say', ta: 'குறிப்பிட விரும்பவில்லை', kn: 'ಹೇಳಲು ಇಚ್ಛಿಸುವುದಿಲ್ಲ', hi: 'बताना नहीं चाहते' },
];

export const AGE_OPTIONS = Array.from({ length: 48 }, (_, i) => 18 + i); // 18..65

export const SIBLING_COUNT_OPTIONS = [0, 1, 2, 3, 4, 5, 6];

export const BLOOD_GROUP_OPTIONS = [
  'A+', 'A-', 'B+', 'B-', 'O+', 'O-', 'AB+', 'AB-',
  { value: "Don't Know", en: "Don't Know", ta: 'தெரியாது', kn: 'ತಿಳಿದಿಲ್ಲ', hi: 'पता नहीं' },
];

export const COMPLEXION_OPTIONS = [
  { value: 'Very Fair', en: 'Very Fair', ta: 'மிக நல்ல நிறம்', kn: 'ಅತಿ ಬಿಳಿ', hi: 'बहुत गोरा' },
  { value: 'Fair', en: 'Fair', ta: 'நல்ல நிறம்', kn: 'ಬಿಳಿ', hi: 'गोरा' },
  { value: 'Fair / Wheatish', en: 'Fair / Wheatish', ta: 'நல்ல / கோதுமை நிறம்', kn: 'ಬಿಳಿ / ಗೋಧಿ ಬಣ್ಣ', hi: 'गोरा / गेहुँआ' },
  { value: 'Wheatish', en: 'Wheatish', ta: 'கோதுமை நிறம்', kn: 'ಗೋಧಿ ಬಣ್ಣ', hi: 'गेहुँआ' },
  { value: 'Wheatish Medium', en: 'Wheatish Medium', ta: 'மிதமான கோதுமை நிறம்', kn: 'ಮಧ್ಯಮ ಗೋಧಿ ಬಣ್ಣ', hi: 'मध्यम गेहुँआ' },
  { value: 'Wheatish Brown', en: 'Wheatish Brown', ta: 'பழுப்பு கோதுமை நிறம்', kn: 'ಗೋಧಿ ಕಂದು', hi: 'गेहुँआ सांवला' },
  { value: 'Medium / Dusky', en: 'Medium / Dusky', ta: 'மாநிறம்', kn: 'ಮಾನಿರ / ಶ್ಯಾಮ', hi: 'सांवला' },
  { value: 'Dark', en: 'Dark', ta: 'கரும்நிறம்', kn: 'ಕಪ್ಪು', hi: 'गहरा सांवला' },
  { value: 'Prefer not to say', en: 'Prefer not to say', ta: 'குறிப்பிட விரும்பவில்லை', kn: 'ಹೇಳಲು ಇಚ್ಛಿಸುವುದಿಲ್ಲ', hi: 'बताना नहीं चाहते' },
];

export const DIET_OPTIONS = [
  { value: 'Vegetarian', en: 'Vegetarian', ta: 'சைவம்', kn: 'ಸಸ್ಯಾಹಾರಿ', hi: 'शाकाहारी' },
  { value: 'Pure Vegetarian (No Onion / Garlic)', en: 'Pure Vegetarian (No Onion / Garlic)', ta: 'சுத்த சைவம் (வெங்காயம்/பூண்டு இல்லை)', kn: 'ಶುದ್ಧ ಸಸ್ಯಾಹಾರಿ (ಈರುಳ್ಳಿ/ಬೆಳ್ಳುಳ್ಳಿ ಇಲ್ಲ)', hi: 'शुद्ध शाकाहारी (बिना प्याज़/लहसुन)' },
  { value: 'Eggetarian (Veg + Egg)', en: 'Eggetarian (Veg + Egg)', ta: 'சைவம் + முட்டை', kn: 'ಮೊಟ್ಟೆ ಸಸ್ಯಾಹಾರಿ', hi: 'अंडाहारी (शाकाहारी + अंडा)' },
  { value: 'Non-Vegetarian', en: 'Non-Vegetarian', ta: 'அசைவம்', kn: 'ಮಾಂಸಾಹಾರಿ', hi: 'मांसाहारी' },
  { value: 'Occasionally Non-Vegetarian', en: 'Occasionally Non-Vegetarian', ta: 'எப்போதாவது அசைவம்', kn: 'ಕೆಲವೊಮ್ಮೆ ಮಾಂಸಾಹಾರಿ', hi: 'कभी-कभी मांसाहारी' },
  { value: 'Vegan', en: 'Vegan', ta: 'வீகன் (தாவர உணவு)', kn: 'ವೀಗನ್', hi: 'वीगन' },
  { value: 'Jain Vegetarian', en: 'Jain Vegetarian', ta: 'ஜைன சைவம்', kn: 'ಜೈನ ಸಸ್ಯಾಹಾರಿ', hi: 'जैन शाकाहारी' },
  { value: 'Pescatarian (Veg + Seafood)', en: 'Pescatarian (Veg + Seafood)', ta: 'சைவம் + கடல் உணவு', kn: 'ಸಸ್ಯಾಹಾರಿ + ಮೀನು', hi: 'शाकाहारी + समुद्री भोजन' },
  { value: 'Halal Non-Vegetarian', en: 'Halal Non-Vegetarian', ta: 'ஹலால் அசைவம்', kn: 'ಹಲಾಲ್ ಮಾಂಸಾಹಾರಿ', hi: 'हलाल मांसाहारी' },
];

export const HABITS_OPTIONS = [
  { value: 'Non-Smoker • Teetotaller', en: 'Non-Smoker • Teetotaller', ta: 'புகை & மது பழக்கமற்றவர்', kn: 'ಧೂಮಪಾನ ಮತ್ತು ಮದ್ಯಪಾನ ರಹಿತ', hi: 'धूम्रपान व मद्यपान रहित' },
  { value: 'Strictly Sattvic (No Tea / Coffee / Alcohol / Smoking)', en: 'Strictly Sattvic (No Tea / Coffee / Alcohol / Smoking)', ta: 'முழு சாத்வீகம் (தேநீர்/காபி/புகை/மது இல்லை)', kn: 'ಪೂರ್ಣ ಸಾತ್ವಿಕ (ಚಹಾ/ಕಾಫಿ/ಧೂಮಪಾನ/ಮದ್ಯ ಇಲ್ಲ)', hi: 'पूर्ण सात्विक (चाय/कॉफी/धूम्रपान/मद्य नहीं)' },
  { value: 'Non-Smoker • Social / Occasional Drinker', en: 'Non-Smoker • Social / Occasional Drinker', ta: 'புகையில்லை • எப்போதாவது மது', kn: 'ಧೂಮಪಾನ ಇಲ್ಲ • ಸಾಂದರ್ಭಿಕ ಮದ್ಯ', hi: 'धूम्रपान नहीं • कभी-कभी मद्य' },
  { value: 'Non-Smoker • Regular Drinker', en: 'Non-Smoker • Regular Drinker', ta: 'புகையில்லை • மது பழக்கம் உண்டு', kn: 'ಧೂಮಪಾನ ಇಲ್ಲ • ಮದ್ಯಪಾನ', hi: 'धूम्रपान नहीं • मद्यपान' },
  { value: 'Occasional Smoker • Teetotaller', en: 'Occasional Smoker • Teetotaller', ta: 'எப்போதாவது புகை • மது இல்லை', kn: 'ಸಾಂದರ್ಭಿಕ ಧೂಮಪಾನ • ಮದ್ಯ ಇಲ್ಲ', hi: 'कभी-कभी धूम्रपान • मद्य नहीं' },
  { value: 'Occasional Smoker • Social Drinker', en: 'Occasional Smoker • Social Drinker', ta: 'எப்போதாவது புகை & மது', kn: 'ಸಾಂದರ್ಭಿಕ ಧೂಮಪಾನ & ಮದ್ಯ', hi: 'कभी-कभी धूम्रपान व मद्य' },
  { value: 'Smoker & Drinker', en: 'Smoker & Drinker', ta: 'புகை & மது பழக்கம் உண்டு', kn: 'ಧೂಮಪಾನ & ಮದ್ಯಪಾನ', hi: 'धूम्रपान व मद्यपान' },
  { value: 'Prefer not to say', en: 'Prefer not to say', ta: 'குறிப்பிட விரும்பவில்லை', kn: 'ಹೇಳಲು ಇಚ್ಛಿಸುವುದಿಲ್ಲ', hi: 'बताना नहीं चाहते' },
];

export const MARITAL_STATUS_OPTIONS = [
  { value: 'Unmarried', en: 'Unmarried', ta: 'திருமணமாகாதவர்', kn: 'ಅವಿವಾಹಿತರು', hi: 'अविवाहित' },
  { value: 'Never Married', en: 'Never Married', ta: 'முதல் திருமணம்', kn: 'ಮೊದಲ ವಿವಾಹ', hi: 'कभी विवाहित नहीं' },
  { value: 'Divorced', en: 'Divorced', ta: 'விவாகரத்து பெற்றவர்', kn: 'ವಿಚ್ಛೇದಿತರು', hi: 'तलाकशुदा' },
  { value: 'Awaiting Divorce', en: 'Awaiting Divorce', ta: 'விவாகரத்து நிலுவையில்', kn: 'ವಿಚ್ಛೇದನ ನಿರೀಕ್ಷೆಯಲ್ಲಿ', hi: 'तलाक प्रक्रियाधीन' },
  { value: 'Widowed', en: 'Widowed', ta: 'துணையை இழந்தவர்', kn: 'ವಿಧವೆ / ವಿಧುರ', hi: 'विधवा / विधुर' },
  { value: 'Annulled', en: 'Annulled', ta: 'திருமணம் ரத்து செய்யப்பட்டவர்', kn: 'ವಿವಾಹ ರದ್ದಾಗಿದೆ', hi: 'विवाह निरस्त' },
];

export const MOTHER_TONGUE_OPTIONS = [
  { value: 'Tamil', en: 'Tamil', ta: 'தமிழ்', kn: 'ತಮಿಳು', hi: 'तमिल' },
  { value: 'Telugu', en: 'Telugu', ta: 'தெலுங்கு', kn: 'ತೆಲುಗು', hi: 'तेलुगु' },
  { value: 'Kannada', en: 'Kannada', ta: 'கன்னடம்', kn: 'ಕನ್ನಡ', hi: 'कन्नड़' },
  { value: 'Malayalam', en: 'Malayalam', ta: 'மலையாளம்', kn: 'ಮಲಯಾಳಂ', hi: 'मलयालम' },
  { value: 'Hindi', en: 'Hindi', ta: 'இந்தி', kn: 'ಹಿಂದಿ', hi: 'हिंदी' },
  { value: 'English', en: 'English', ta: 'ஆங்கிலம்', kn: 'ಇಂಗ್ಲಿಷ್', hi: 'अंग्रेजी' },
  { value: 'Sourashtra', en: 'Sourashtra', ta: 'சௌராஷ்டிரா', kn: 'ಸೌರಾಷ್ಟ್ರ', hi: 'सौराष्ट्र' },
  { value: 'Marathi', en: 'Marathi', ta: 'மராத்தி', kn: 'ಮರಾಠಿ', hi: 'मराठी' },
  { value: 'Gujarati', en: 'Gujarati', ta: 'குஜராத்தி', kn: 'ಗುಜರಾತಿ', hi: 'गुजराती' },
  { value: 'Bengali', en: 'Bengali', ta: 'வங்காளம்', kn: 'ಬಂಗಾಳಿ', hi: 'बंगाली' },
  { value: 'Urdu', en: 'Urdu', ta: 'உருது', kn: 'ಉರ್ದು', hi: 'उर्दू' },
  { value: 'Tulu', en: 'Tulu', ta: 'துளு', kn: 'ತುಳು', hi: 'तुलु' },
  { value: 'Konkani', en: 'Konkani', ta: 'கொங்கணி', kn: 'ಕೊಂಕಣಿ', hi: 'कोंकणी' },
  { value: 'Punjabi', en: 'Punjabi', ta: 'பஞ்சாபி', kn: 'ಪಂಜಾಬಿ', hi: 'पंजाबी' },
  { value: 'Odia', en: 'Odia', ta: 'ஒடியா', kn: 'ಒಡಿಯಾ', hi: 'उड़िया' },
  { value: 'Marwari', en: 'Marwari', ta: 'மார்வாரி', kn: 'ಮಾರ್ವಾಡಿ', hi: 'मारवाड़ी' },
  { value: 'Sanskrit', en: 'Sanskrit', ta: 'சமஸ்கிருதம்', kn: 'ಸಂಸ್ಕೃತ', hi: 'संस्कृत' },
];

export const RELIGION_OPTIONS = [
  { value: 'Hindu', en: 'Hindu', ta: 'இந்து', kn: 'ಹಿಂದೂ', hi: 'हिंदू' },
  { value: 'Jain', en: 'Jain', ta: 'ஜைனம்', kn: 'ಜೈನ', hi: 'जैन' },
  { value: 'Christian', en: 'Christian', ta: 'கிறிஸ்தவம்', kn: 'ಕ್ರಿಶ್ಚಿಯನ್', hi: 'ईसाई' },
  { value: 'Muslim', en: 'Muslim', ta: 'இஸ்லாம்', kn: 'ಮುಸ್ಲಿಂ', hi: 'इस्लाम' },
  { value: 'Sikh', en: 'Sikh', ta: 'சீக்கியம்', kn: 'ಸಿಖ್', hi: 'सिख' },
  { value: 'Buddhist', en: 'Buddhist', ta: 'பௌத்தம்', kn: 'ಬೌದ್ಧ', hi: 'बौद्ध' },
  { value: 'Parsi', en: 'Parsi', ta: 'பார்சி', kn: 'ಪಾರ್ಸಿ', hi: 'पारसी' },
  { value: 'Spiritual / No Religion', en: 'Spiritual / No Religion', ta: 'ஆன்மீகம் / மதமற்றது', kn: 'ಆಧ್ಯಾತ್ಮಿಕ', hi: 'आध्यात्मिक / कोई धर्म नहीं' },
];

export const CASTE_GROUPS = [
  {
    groupEn: 'Tamil Nadu & South Indian Communities',
    groupTa: 'தமிழ்நாடு & தென்னிந்திய சமூகங்கள்',
    items: [
      { value: 'Brahmin - Iyer', en: 'Brahmin - Iyer', ta: 'பிராமணர் - ஐயர்' },
      { value: 'Brahmin - Iyengar', en: 'Brahmin - Iyengar', ta: 'பிராமணர் - ஐயங்கார்' },
      { value: 'Kongu Vellalar Gounder', en: 'Kongu Vellalar Gounder', ta: 'கொங்கு வேளாளர் கவுண்டர்' },
      { value: 'Vanniyar', en: 'Vanniyar / Padayachi', ta: 'வன்னியர் / படையாச்சி' },
      { value: 'Mudaliar', en: 'Mudaliar', ta: 'முதலியார்' },
      { value: 'Pillai / Vellalar', en: 'Pillai / Vellalar', ta: 'பிள்ளை / வேளாளர்' },
      { value: 'Chettiar', en: 'Chettiar', ta: 'செட்டியார்' },
      { value: 'Nadar', en: 'Nadar', ta: 'நாடார்' },
      { value: 'Naidu', en: 'Naidu', ta: 'நாயுடு' },
      { value: 'Reddy', en: 'Reddy', ta: 'ரெட்டி' },
      { value: 'Thevar / Mukkulathor', en: 'Thevar / Mukkulathor', ta: 'தேவர் / முக்குலத்தோர்' },
      { value: 'Vishwakarma / Asari', en: 'Vishwakarma / Asari', ta: 'விஸ்வகர்மா / ஆசாரி' },
      { value: 'Yadavar / Konar', en: 'Yadavar / Konar', ta: 'யாதவர் / கோனார்' },
      { value: 'Naicker', en: 'Naicker', ta: 'நாயக்கர்' },
      { value: 'Udayar / Parkavakulam', en: 'Udayar / Parkavakulam', ta: 'உடையார் / பார்கவகுலம்' },
      { value: 'Muthuraja / Mutharaiyar', en: 'Muthuraja / Mutharaiyar', ta: 'முத்தரையர் / முத்துராஜா' },
      { value: 'Saurashtra', en: 'Saurashtra', ta: 'சௌராஷ்டிரா' },
      { value: 'Arya Vysya', en: 'Arya Vysya', ta: 'ஆரிய வைசியர்' },
      { value: 'Devendra Kula Vellalar', en: 'Devendra Kula Vellalar', ta: 'தேவேந்திர குல வேளாளர்' },
      { value: 'Adi Dravidar', en: 'Adi Dravidar', ta: 'ஆதி திராவிடர்' },
      { value: 'Arunthathiyar', en: 'Arunthathiyar', ta: 'அருந்ததியர்' },
      { value: 'Brahmin - Madhwa / Smartha', en: 'Brahmin - Madhwa / Smartha', ta: 'பிராமணர் - மாத்வா / ஸ்மார்த்தா' },
      { value: 'Vokkaliga / Gowda', en: 'Vokkaliga / Gowda', ta: 'ஒக்கலிகா / கவுடா' },
      { value: 'Lingayat', en: 'Lingayat', ta: 'லிங்காயத்' },
      { value: 'Kuruba', en: 'Kuruba', ta: 'குருபா' },
      { value: 'Shetty / Bunt', en: 'Shetty / Bunt', ta: 'ஷெட்டி / பன்ட்' },
      { value: 'Kamma', en: 'Kamma', ta: 'கம்மா' },
      { value: 'Kapu', en: 'Kapu', ta: 'காப்பு' },
      { value: 'Nair', en: 'Nair', ta: 'நாயர்' },
      { value: 'Ezhava', en: 'Ezhava', ta: 'ஈழவர்' },
      { value: 'Christian - RC / CSI / Protestant', en: 'Christian (RC / CSI / Protestant)', ta: 'கிறிஸ்தவர் (RC / CSI)' },
      { value: 'Muslim - Sunni / Labbai / Rowther', en: 'Muslim (Sunni / Labbai / Rowther)', ta: 'இஸ்லாமியர் (லப்பை / ராவுத்தர்)' },
    ],
  },
  {
    groupEn: 'Pan-India Communities',
    groupTa: 'அகில இந்திய சமூகங்கள்',
    items: [
      { value: 'Brahmin - North Indian', en: 'Brahmin (North Indian / Pandit)', ta: 'வட இந்திய பிராமணர்' },
      { value: 'Rajput', en: 'Rajput', ta: 'ராஜபுத்திரர்' },
      { value: 'Agarwal / Bania', en: 'Agarwal / Bania', ta: 'அகர்வால் / பனியா' },
      { value: 'Maratha', en: 'Maratha', ta: 'மராத்தா' },
      { value: 'Patel', en: 'Patel', ta: 'படேல்' },
      { value: 'Kayastha', en: 'Kayastha', ta: 'காயஸ்தா' },
      { value: 'Khatri / Arora', en: 'Khatri / Arora', ta: 'கத்ரி / அரோரா' },
      { value: 'Jain - Digambar / Shwetambar', en: 'Jain (Digambar / Shwetambar)', ta: 'ஜைனர்' },
      { value: 'Sikh - Jat / Ramgarhia', en: 'Sikh', ta: 'சீக்கியர்' },
      { value: 'Sindhi', en: 'Sindhi', ta: 'சிந்தி' },
      { value: 'Yadav', en: 'Yadav', ta: 'யாதவ்' },
    ],
  },
  {
    groupEn: 'Open / Inter-Community',
    groupTa: 'பொது / சாதி தடையில்லை',
    items: [
      { value: 'Caste No Bar', en: 'Caste No Bar', ta: 'சாதி தடையில்லை' },
      { value: 'Inter-Caste', en: 'Inter-Caste', ta: 'கலப்புத் திருமணம்' },
    ],
  },
];

export const SUB_CASTE_BY_CASTE = {
  'Brahmin - Iyer': ['Vadama', 'Brahacharanam', 'Vathima', 'Ashtasahasram', 'Gurukkal', 'Dikshitar', 'Kaniyalar', 'Sankethi'],
  'Brahmin - Iyengar': ['Vadakalai', 'Thenkalai', 'Hebbar', 'Mandyam', 'Munitraya'],
  'Kongu Vellalar Gounder': ['Kongu Vellalar', 'Nattu Gounder', 'Vettuva Gounder', 'Kurumba Gounder', 'Sendalai Gounder', 'Pannai'],
  'Vanniyar': ['Padayachi', 'Vanniya Kula Kshatriya', 'Gounder', 'Naicker', 'Palli', 'Arasu'],
  'Mudaliar': ['Sengunthar / Kaikolar', 'Thuluva Vellalar', 'Agamudayar', 'Arcot Mudaliar', 'Saiva Vellalar', 'Poonamallee', 'Isai Vellalar'],
  'Pillai / Vellalar': ['Saiva Vellalar', 'Karkathar', 'Sozhia Vellalar', 'Tondaimandala Vellalar', 'Nanjil Nadu Vellalar', 'Illathu Pillaimar', 'Veerakodi Vellalar'],
  'Chettiar': ['Nagarathar / Nattukottai', 'Devanga Chettiar', 'Vaniya Chettiar', 'Komutti / Arya Vysya', 'Beri Chettiar', 'Sozhia Chettiar', 'Kongu Chettiar', '24 Manai Telugu Chettiar'],
  'Nadar': ['Gramani', 'Kongu Nadar', 'Nattathi Nadar', 'Christian Nadar', 'Tirunelveli Nadar'],
  'Naidu': ['Balija Naidu', 'Gavara Naidu', 'Kamma Naidu', 'Kapu Naidu', 'Vadugan', 'Rajakambalam', 'Kavarai'],
  'Reddy': ['Motati', 'Pakanati', 'Pedakanti', 'Panta', 'Ganjam', 'Velanati'],
  'Thevar / Mukkulathor': ['Kallar', 'Maravar', 'Agamudayar', 'Piramalai Kallar', 'Kondayankottai Maravar'],
  'Vishwakarma / Asari': ['Porkollar (Goldsmith)', 'Thatchar (Carpenter)', 'Karumar (Blacksmith)', 'Kannar (Brass)', 'Silpi (Sculptor)'],
  'Yadavar / Konar': ['Idayar', 'Konar', 'Golla', 'Yadava Naidu'],
  'Naicker': ['Vanniyar Naicker', 'Balija Naicker', 'Kammavar Naicker', 'Tottiyan Naicker', 'Rajakambalam'],
  'Udayar / Parkavakulam': ['Suruthiman', 'Nathaman', 'Malayaman'],
  'Muthuraja / Mutharaiyar': ['Ambalakarar', 'Valaiyar', 'Servai', 'Palanikumar'],
  'Saurashtra': ['Saurashtra Brahmin', 'Madurai Saurashtra', 'Thanjavur Saurashtra'],
  'Arya Vysya': ['Gavara Komati', 'Kalinga Komati', 'Trivarnika'],
  'Devendra Kula Vellalar': ['Pallar', 'Kudumban', 'Pannadi', 'Kaladi', 'Vathiriyan'],
  'Adi Dravidar': ['Paraiyar', 'Sambavar', 'Valluvar'],
  'Arunthathiyar': ['Chakkiliyar', 'Madhari', 'Pagadai'],
  'Brahmin - Madhwa / Smartha': ['Madhwa', 'Smartha', 'Havyaka', 'Hoysala Karnataka', 'Deshastha', 'Babburkamme', 'Badaganadu'],
  'Vokkaliga / Gowda': ['Gangadikara', 'Morasu', 'Hallikar', 'Kunchitiga', 'Nonaba', 'Gowda'],
  'Lingayat': ['Panchamasali', 'Banajiga', 'Jangama', 'Sadar', 'Gowda Lingayat', 'Veerashaiva'],
  'Kuruba': ['Halu Kuruba', 'Hattikankana', 'Unnikankana'],
  'Shetty / Bunt': ['Bunt', 'Nadavara', 'Balija Shetty', 'Padmashali'],
  'Kamma': ['Kamma Naidu', 'Chowdary', 'Gampa Kamma', 'Illuvellani'],
  'Kapu': ['Telaga', 'Balija', 'Ontari', 'Munnuru Kapu', 'Turpu Kapu'],
  'Nair': ['Kiriyathil', 'Illathu', 'Swaroopathil', 'Menon', 'Pillai', 'Kurup', 'Panicker'],
  'Ezhava': ['Thiyya', 'Chovan', 'Billava'],
  'Jain - Digambar / Shwetambar': ['Digambar', 'Shwetambar', 'Terapanthi', 'Sthanakvasi', 'Oswal', 'Porwal', 'Agarwal Jain'],
  'Sikh - Jat / Ramgarhia': ['Jat Sikh', 'Ramgarhia', 'Khatri Sikh', 'Arora Sikh', 'Gursikh', 'Ravidasia'],
  'Christian - RC / CSI / Protestant': ['Roman Catholic (RC)', 'CSI', 'Pentecostal', 'Protestant', 'Syrian Christian', 'Baptist', 'Lutheran', 'Methodist'],
  'Muslim - Sunni / Labbai / Rowther': ['Labbai', 'Rowther', 'Marakkayar', 'Deccani', 'Sunni', 'Shia', 'Mappila', 'Dawoodi Bohra'],
};

const RELIGION_SPECIFIC_CASTE_GROUPS = {
  Christian: [
    {
      groupEn: 'Christian Denominations & Communities',
      groupTa: 'கிறிஸ்தவ பிரிவுகள் & சமூகங்கள்',
      items: [
        { value: 'Christian - RC / CSI / Protestant', en: 'Christian (RC / CSI / Protestant)', ta: 'கிறிஸ்தவர் (RC / CSI)' },
        { value: 'Roman Catholic (RC)', en: 'Roman Catholic (RC)', ta: 'ரோமன் கத்தோலிக்கர் (RC)' },
        { value: 'CSI (Church of South India)', en: 'CSI (Church of South India)', ta: 'தென்னிந்திய திருச்சபை (CSI)' },
        { value: 'Pentecostal / Born Again', en: 'Pentecostal / Born Again', ta: 'பெந்தெகொஸ்தே' },
        { value: 'Syrian Christian / Orthodox', en: 'Syrian Christian / Orthodox', ta: 'சிரியன் கிறிஸ்தவர்' },
        { value: 'Nadar', en: 'Christian Nadar', ta: 'கிறிஸ்தவ நாடார்' },
        { value: 'Pillai / Vellalar', en: 'Christian Vellalar / Pillai', ta: 'கிறிஸ்தவ வேளாளர் / பிள்ளை' },
        { value: 'Adi Dravidar', en: 'Christian Adi Dravidar', ta: 'கிறிஸ்தவ ஆதி திராவிடர்' },
      ],
    },
  ],
  Muslim: [
    {
      groupEn: 'Muslim Communities & Sects',
      groupTa: 'இஸ்லாமிய சமூகங்கள் & பிரிவுகள்',
      items: [
        { value: 'Muslim - Sunni / Labbai / Rowther', en: 'Muslim (Sunni / Labbai / Rowther)', ta: 'இஸ்லாமியர் (லப்பை / ராவுத்தர்)' },
        { value: 'Sunni', en: 'Sunni', ta: 'சுன்னி' },
        { value: 'Shia', en: 'Shia', ta: 'ஷியா' },
        { value: 'Labbai / Rowther / Marakkayar', en: 'Labbai / Rowther / Marakkayar', ta: 'லப்பை / ராவுத்தர் / மரைக்காயர்' },
        { value: 'Deccani / Urdu Muslim', en: 'Deccani / Urdu Muslim', ta: 'தக்காணி / உருது முஸ்லிம்' },
        { value: 'Mappila / Kerala Muslim', en: 'Mappila / Kerala Muslim', ta: 'மாப்பிள்ளை முஸ்லிம்' },
        { value: 'Dawoodi Bohra / Khoja', en: 'Dawoodi Bohra / Khoja', ta: 'போரா / கோஜா' },
      ],
    },
  ],
  Jain: [
    {
      groupEn: 'Jain Communities',
      groupTa: 'ஜைன சமூகங்கள்',
      items: [
        { value: 'Jain - Digambar / Shwetambar', en: 'Jain (Digambar / Shwetambar)', ta: 'ஜைனர் (திகம்பர் / ஸ்வேதாம்பர்)' },
        { value: 'Tamil Jain (Nainar)', en: 'Tamil Jain (Nainar)', ta: 'தமிழ் சமணர் (நயினார்)' },
        { value: 'Agarwal / Bania', en: 'Agarwal / Oswal / Bania', ta: 'அகர்வால் / ஓஸ்வால் / பனியா' },
      ],
    },
  ],
  Sikh: [
    {
      groupEn: 'Sikh Communities',
      groupTa: 'சீக்கிய சமூகங்கள்',
      items: [
        { value: 'Sikh - Jat / Ramgarhia', en: 'Sikh (Jat / Ramgarhia / Khatri)', ta: 'சீக்கியர்' },
        { value: 'Khatri / Arora', en: 'Khatri / Arora', ta: 'கத்ரி / அரோரா' },
      ],
    },
  ],
};

export function getCasteGroupsForReligion(religion) {
  const rel = String(religion || '').trim();
  const specific = RELIGION_SPECIFIC_CASTE_GROUPS[rel];
  if (!specific) return CASTE_GROUPS;
  return [...specific, CASTE_GROUPS[CASTE_GROUPS.length - 1]];
}

export function resolveOptionLabel(value, options = [], lang = 'en') {
  const raw = String(value ?? '').trim();
  if (!raw) return '';
  const low = raw.toLowerCase();
  const flat = [];
  for (const item of options) {
    if (item && Array.isArray(item.items)) {
      for (const sub of item.items) flat.push(sub);
    } else if (item != null) {
      flat.push(item);
    }
  }
  const hit = flat.find((o) => getOptionValue(o).toLowerCase() === low);
  return hit ? getOptionLabel(hit, lang) : raw;
}

export const GENERIC_SUB_CASTE_OPTIONS = [
  'Not Applicable',
  'Any Sub-Caste',
];

export const GOTRA_OPTIONS = [
  { value: 'Bharadwaja', en: 'Bharadwaja', ta: 'பரத்வாஜம்' },
  { value: 'Kashyapa', en: 'Kashyapa', ta: 'காஷ்யபம்' },
  { value: 'Vasishta', en: 'Vasishta', ta: 'வசிஷ்டம்' },
  { value: 'Vishwamitra', en: 'Vishwamitra', ta: 'விஸ்வாமித்ரம்' },
  { value: 'Kaundinya', en: 'Kaundinya', ta: 'கௌண்டின்யம்' },
  { value: 'Harita', en: 'Harita', ta: 'ஹரிதம்' },
  { value: 'Atri', en: 'Atri / Atreya', ta: 'ஆத்ரேயம்' },
  { value: 'Gautama', en: 'Gautama', ta: 'கௌதமம்' },
  { value: 'Srivatsa', en: 'Srivatsa', ta: 'ஸ்ரீவத்சம்' },
  { value: 'Jamadagni', en: 'Jamadagni', ta: 'ஜமதக்னி' },
  { value: 'Gargya', en: 'Gargya', ta: 'கார்க்கேயம்' },
  { value: 'Sandilya', en: 'Sandilya', ta: 'சாண்டில்யம்' },
  { value: 'Koushika', en: 'Koushika', ta: 'கௌசிகம்' },
  { value: 'Mudgala', en: 'Mudgala', ta: 'மௌத்கல்யம்' },
  { value: 'Naidhruva', en: 'Naidhruva Kashyapa', ta: 'நைத்துருவ காஷ்யபம்' },
  { value: 'Shatamarshana', en: 'Shatamarshana', ta: 'சடமர்ஷணம்' },
  { value: 'Vadula', en: 'Vadula', ta: 'வாதூலம்' },
  { value: 'Agastya', en: 'Agastya', ta: 'அகஸ்தியம்' },
  { value: 'Angirasa', en: 'Angirasa', ta: 'ஆங்கிரசம்' },
  { value: 'Bhargava', en: 'Bhargava', ta: 'பார்க்கவம்' },
  { value: 'Shiva Gotra', en: 'Shiva Gotra', ta: 'சிவ கோத்திரம்' },
  { value: 'Vishnu Gotra', en: 'Vishnu Gotra', ta: 'விஷ்ணு கோத்திரம்' },
  { value: "Not Applicable / Don't Know", en: "Not Applicable / Don't Know", ta: 'பொருந்தாது / தெரியாது' },
];

export const KULAM_OPTIONS = [
  { value: 'Kannan', en: 'Kannan', ta: 'கண்ணன்' },
  { value: 'Sellan', en: 'Sellan', ta: 'செல்லன்' },
  { value: 'Porulthantha', en: 'Porulthantha', ta: 'பொருள்தந்த' },
  { value: 'Villai', en: 'Villai', ta: 'வில்லை' },
  { value: 'Aanthai', en: 'Aanthai', ta: 'ஆந்தை' },
  { value: 'Aadhan', en: 'Aadhan', ta: 'ஆதன்' },
  { value: 'Semban', en: 'Semban', ta: 'செம்பன்' },
  { value: 'Panaiyan', en: 'Panaiyan', ta: 'பனையன்' },
  { value: 'Periyan', en: 'Periyan', ta: 'பெரியன்' },
  { value: 'Thooran', en: 'Thooran', ta: 'தூரன்' },
  { value: 'Muthan', en: 'Muthan', ta: 'முத்தன்' },
  { value: 'Pavazhan', en: 'Pavazhan', ta: 'பவழன்' },
  { value: 'Seeragan', en: 'Seeragan', ta: 'சீரகன்' },
  { value: 'Siva Kulam', en: 'Siva Kulam', ta: 'சிவ குலம்' },
  { value: 'Vishnu Kulam', en: 'Vishnu Kulam', ta: 'விஷ்ணு குலம்' },
  { value: 'Surya Kulam', en: 'Surya Kulam', ta: 'சூரிய குலம்' },
  { value: 'Chandra Kulam', en: 'Chandra Kulam', ta: 'சந்திர குலம்' },
  { value: "Not Applicable / Don't Know", en: "Not Applicable / Don't Know", ta: 'பொருந்தாது / தெரியாது' },
];

export const KULADEIVAM_OPTIONS = [
  { value: 'Lord Murugan', en: 'Lord Murugan (Palani / Thiruchendur)', ta: 'முருகப்பெருமான்' },
  { value: 'Lord Venkateswara / Perumal', en: 'Lord Venkateswara / Perumal', ta: 'வெங்கடேச பெருமாள்' },
  { value: 'Goddess Mariamman', en: 'Goddess Mariamman', ta: 'மாரியம்மன்' },
  { value: 'Lord Ayyanar', en: 'Lord Ayyanar', ta: 'அய்யனார்' },
  { value: 'Lord Karuppasamy', en: 'Lord Karuppasamy', ta: 'கருப்பசாமி' },
  { value: 'Goddess Meenakshi / Amman', en: 'Goddess Meenakshi / Amman', ta: 'மீனாட்சி / அம்மன்' },
  { value: 'Lord Shiva / Natarajar', en: 'Lord Shiva / Natarajar', ta: 'சிவபெருமான்' },
  { value: 'Lord Narasimhar', en: 'Lord Narasimhar', ta: 'நரசிம்மர்' },
  { value: 'Goddess Angala Parameswari', en: 'Goddess Angala Parameswari', ta: 'அங்காள பரமேஸ்வரி' },
  { value: 'Goddess Kamakshi / Kali', en: 'Goddess Kamakshi / Kaliamman', ta: 'காமாட்சி / காளியம்மன்' },
  { value: 'Lord Muniyandi / Muneeswarar', en: 'Lord Muniyandi / Muneeswarar', ta: 'முனியப்பன் / முனீஸ்வரர்' },
  { value: 'Lord Vinayagar', en: 'Lord Vinayagar', ta: 'விநாயகர்' },
  { value: 'Goddess Pachaiamman', en: 'Goddess Pachaiamman', ta: 'பச்சையம்மன்' },
  { value: 'Lord Ranganathar', en: 'Lord Ranganathar', ta: 'ரங்கநாதர்' },
  { value: 'Lord Ayyappan', en: 'Lord Ayyappan / Sastha', ta: 'ஐயப்பன் / சாஸ்தா' },
  { value: 'Goddess Pechiamman', en: 'Goddess Pechiamman', ta: 'பேச்சியம்மன்' },
  { value: 'Lord Madurai Veeran', en: 'Lord Madurai Veeran', ta: 'மதுரை வீரன்' },
  { value: "Not Known / Prefer not to say", en: "Not Known / Prefer not to say", ta: 'தெரியாது' },
];

export const QUALIFICATION_GROUPS = [
  {
    groupEn: 'Engineering & Technology',
    groupTa: 'பொறியியல் & தொழில்நுட்பம்',
    items: ['B.E / B.Tech', 'M.E / M.Tech', 'M.S (Engineering / CS)', 'B.Arch', 'M.Arch', 'BCA', 'MCA', 'B.Sc (IT / CS)', 'M.Sc (IT / CS)'],
  },
  {
    groupEn: 'Medicine & Healthcare',
    groupTa: 'மருத்துவம் & சுகாதாரம்',
    items: ['MBBS', 'MD / MS (Medical)', 'BDS / MDS (Dental)', 'BAMS / BHMS / BSMS', 'B.Pharm / M.Pharm / Pharm.D', 'BPT / MPT (Physiotherapy)', 'B.Sc / M.Sc Nursing'],
  },
  {
    groupEn: 'Management, Finance & Law',
    groupTa: 'மேலாண்மை, நிதி & சட்டம்',
    items: ['MBA / PGDM', 'BBA / BBM', 'CA (Chartered Accountant)', 'CS / CMA (ICWA)', 'CFA', 'B.Com', 'M.Com', 'LLB / BA LLB', 'LLM'],
  },
  {
    groupEn: 'Arts, Science & Research',
    groupTa: 'கலை, அறிவியல் & ஆராய்ச்சி',
    items: ['B.Sc', 'M.Sc', 'B.A', 'M.A', 'B.Ed / M.Ed', 'Ph.D / Doctorate', 'Post-Doctoral'],
  },
  {
    groupEn: 'Diploma & Schooling',
    groupTa: 'டிப்ளமோ & பள்ளிக் கல்வி',
    items: ['Diploma / Polytechnic', 'ITI / Trade Certification', 'Higher Secondary (12th)', 'High School (10th)'],
  },
];

export const DEGREE_SPECIALIZATION_OPTIONS = [
  'Computer Science / IT',
  'Artificial Intelligence / Data Science',
  'Electronics & Communication (ECE)',
  'Electrical & Electronics (EEE)',
  'Mechanical / Automobile Engineering',
  'Civil / Structural Engineering',
  'Biotechnology / Biomedical',
  'Architecture & Design',
  'General Medicine / Surgery',
  'Dentistry / Pharmacy / Nursing',
  'Finance / Accounting / Banking',
  'Marketing / HR / Operations',
  'Business Administration / Entrepreneurship',
  'Commerce / Economics',
  'Mathematics / Physics / Chemistry',
  'Law / Legal Studies',
  'Literature / Journalism / Media',
  'Education / Teaching',
  'Agriculture / Horticulture',
  'Aviation / Marine / Logistics',
  'Fashion / Interior Design',
  'Hotel Management / Hospitality',
];

export const OCCUPATION_GROUPS = [
  {
    groupEn: 'IT & Software',
    groupTa: 'ஐடி & மென்பொருள்',
    items: [
      'Software Engineer / Developer',
      'Senior Software Engineer / Tech Lead',
      'Software Architect / Engineering Manager',
      'Data Scientist / AI-ML Engineer',
      'Product Manager / Business Analyst',
      'UI/UX Designer',
      'DevOps / Cloud / Cybersecurity Engineer',
      'QA / Test Engineer',
      'IT Consultant / Project Manager',
    ],
  },
  {
    groupEn: 'Core Engineering & Technical',
    groupTa: 'பொறியியல் & தொழில்நுட்பம்',
    items: [
      'Mechanical / Automobile Engineer',
      'Civil / Structural Engineer',
      'Electrical / Electronics Engineer',
      'Architect / Interior Designer',
      'Aerospace / Marine Engineer',
      'Production / Quality / Operations Manager',
    ],
  },
  {
    groupEn: 'Medical & Healthcare',
    groupTa: 'மருத்துவம் & சுகாதாரம்',
    items: [
      'Doctor / Physician / Surgeon',
      'Dentist',
      'Pharmacist / Pharma Research',
      'Physiotherapist / Psychologist',
      'Nurse / Healthcare Administrator',
      'Siddha / Ayurveda / Homeopathy Doctor',
    ],
  },
  {
    groupEn: 'Finance, Banking & Corporate',
    groupTa: 'வங்கி, நிதி & நிர்வாகம்',
    items: [
      'Chartered Accountant (CA) / Auditor',
      'Banking Professional / Manager',
      'Financial Analyst / Investment Banker',
      'HR / Operations / Marketing Manager',
      'Corporate Executive / VP / Director',
      'Company Secretary / Legal Counsel',
    ],
  },
  {
    groupEn: 'Government, Civil Services & Defence',
    groupTa: 'அரசுப் பணி & பாதுகாப்பு',
    items: [
      'IAS / IPS / IFS / Civil Services',
      'Central Govt / PSU Officer',
      'State Govt / TNPSC Officer',
      'Public Sector Bank Officer',
      'Defence / Army / Navy / Air Force / Police',
      'Scientist (ISRO / DRDO / Research)',
    ],
  },
  {
    groupEn: 'Business, Education & Others',
    groupTa: 'தொழில், கல்வி & பிற',
    items: [
      'Business Owner / Entrepreneur',
      'Family Business / Industrialist',
      'Professor / Lecturer / Researcher',
      'School Teacher / Educator',
      'Advocate / Lawyer / Judge',
      'Media / Journalism / Film / Arts',
      'Agriculture / Agro-Business',
      'Astrologer / Vastu Consultant',
      'Pursuing Higher Studies',
      'Homemaker',
      'Looking for Job / Career Break',
    ],
  },
];

export const ANNUAL_INCOME_OPTIONS = [
  { value: 'No Income / Homemaker', en: 'No Income / Homemaker', ta: 'வருமானம் இல்லை / இல்லத்தரசி' },
  { value: 'Below ₹3 LPA', en: 'Below ₹3 LPA', ta: '₹3 லட்சத்திற்கும் கீழ்' },
  { value: '₹3 – 5 LPA', en: '₹3 – 5 LPA', ta: '₹3 – 5 லட்சம்' },
  { value: '₹5 – 8 LPA', en: '₹5 – 8 LPA', ta: '₹5 – 8 லட்சம்' },
  { value: '₹8 – 12 LPA', en: '₹8 – 12 LPA', ta: '₹8 – 12 லட்சம்' },
  { value: '₹12 – 18 LPA', en: '₹12 – 18 LPA', ta: '₹12 – 18 லட்சம்' },
  { value: '₹18 – 25 LPA', en: '₹18 – 25 LPA', ta: '₹18 – 25 லட்சம்' },
  { value: '₹25 – 35 LPA', en: '₹25 – 35 LPA', ta: '₹25 – 35 லட்சம்' },
  { value: '₹35 – 50 LPA', en: '₹35 – 50 LPA', ta: '₹35 – 50 லட்சம்' },
  { value: '₹50 – 75 LPA', en: '₹50 – 75 LPA', ta: '₹50 – 75 லட்சம்' },
  { value: '₹75 LPA – ₹1 Cr', en: '₹75 LPA – ₹1 Cr', ta: '₹75 லட்சம் – ₹1 கோடி' },
  { value: '₹1 Cr & Above', en: '₹1 Cr & Above', ta: '₹1 கோடி & மேல்' },
  { value: 'Abroad — $50K – $100K', en: 'Abroad ($50K – $100K / yr)', ta: 'வெளிநாடு ($50K – $100K)' },
  { value: 'Abroad — $100K – $200K', en: 'Abroad ($100K – $200K / yr)', ta: 'வெளிநாடு ($100K – $200K)' },
  { value: 'Abroad — $200K & Above', en: 'Abroad ($200K+ / yr)', ta: 'வெளிநாடு ($200K+)' },
  { value: 'Abroad — GBP / EUR / AED / SGD', en: 'Abroad (GBP / EUR / AED / SGD)', ta: 'வெளிநாடு (GBP / EUR / AED / SGD)' },
  { value: 'Prefer not to disclose', en: 'Prefer not to disclose', ta: 'குறிப்பிட விரும்பவில்லை' },
];

export const WORK_EXPERIENCE_OPTIONS = [
  { value: 'Fresher (< 1 Year)', en: 'Fresher (< 1 Year)', ta: 'புதியவர் (1 வருடத்திற்குள்)' },
  { value: '1 – 2 Years', en: '1 – 2 Years', ta: '1 – 2 ஆண்டுகள்' },
  { value: '2 – 5 Years', en: '2 – 5 Years', ta: '2 – 5 ஆண்டுகள்' },
  { value: '5 – 8 Years', en: '5 – 8 Years', ta: '5 – 8 ஆண்டுகள்' },
  { value: '8 – 12 Years', en: '8 – 12 Years', ta: '8 – 12 ஆண்டுகள்' },
  { value: '12 – 15 Years', en: '12 – 15 Years', ta: '12 – 15 ஆண்டுகள்' },
  { value: '15+ Years', en: '15+ Years', ta: '15+ ஆண்டுகள்' },
  { value: 'Not Applicable', en: 'Not Applicable', ta: 'பொருந்தாது' },
];

export const PARENT_OCCUPATION_OPTIONS = [
  { value: 'Homemaker', en: 'Homemaker', ta: 'இல்லத்தரசி' },
  { value: 'Business / Entrepreneur', en: 'Business / Entrepreneur', ta: 'சொந்த தொழில் / வியாபாரம்' },
  { value: 'Government / PSU Officer', en: 'Government / PSU Officer', ta: 'அரசுப் பணி / PSU' },
  { value: 'Private Sector Employee', en: 'Private Sector Employee', ta: 'தனியார் துறை' },
  { value: 'Retired Government Officer', en: 'Retired Government Officer', ta: 'ஓய்வு பெற்ற அரசு அதிகாரி' },
  { value: 'Retired Private Sector', en: 'Retired Private Sector', ta: 'ஓய்வு பெற்ற தனியார் ஊழியர்' },
  { value: 'Agriculture / Farming', en: 'Agriculture / Landlord', ta: 'விவசாயம் / நிலக்கிழார்' },
  { value: 'Teacher / Professor', en: 'Teacher / Professor', ta: 'ஆசிரியர் / பேராசிரியர்' },
  { value: 'Doctor / Healthcare', en: 'Doctor / Medical Professional', ta: 'மருத்துவர்' },
  { value: 'Lawyer / CA / Consultant', en: 'Lawyer / CA / Consultant', ta: 'வழக்கறிஞர் / CA / ஆலோசகர்' },
  { value: 'Self-Employed', en: 'Self-Employed', ta: 'சுயதொழில்' },
  { value: 'Passed Away (Late)', en: 'Passed Away (Late)', ta: 'காலமானார்' },
];

export const CITIZENSHIP_OPTIONS = [
  { value: 'Indian', en: 'Indian Citizen', ta: 'இந்திய குடிமகன்' },
  { value: 'NRI / OCI', en: 'NRI / OCI Card Holder', ta: 'NRI / OCI' },
  { value: 'USA', en: 'USA Citizen / Green Card', ta: 'அமெரிக்க குடிமகன்' },
  { value: 'UK', en: 'UK Citizen / ILR', ta: 'இங்கிலாந்து குடிமகன்' },
  { value: 'Canada', en: 'Canadian Citizen / PR', ta: 'கனடா குடிமகன் / PR' },
  { value: 'Australia', en: 'Australian Citizen / PR', ta: 'ஆஸ்திரேலியா குடிமகன் / PR' },
  { value: 'Singapore', en: 'Singapore Citizen / PR', ta: 'சிங்கப்பூர் குடிமகன் / PR' },
  { value: 'Malaysia', en: 'Malaysian Citizen', ta: 'மலேசிய குடிமகன்' },
  { value: 'UAE / Gulf', en: 'UAE / Gulf Resident', ta: 'துபாய் / வளைகுடா குடியிருப்பாளர்' },
  { value: 'European', en: 'European Citizen / PR', ta: 'ஐரோப்பிய குடிமகன்' },
];

export const LANGUAGES_KNOWN_OPTIONS = [
  { value: 'Tamil', en: 'Tamil', ta: 'தமிழ்' },
  { value: 'English', en: 'English', ta: 'ஆங்கிலம்' },
  { value: 'Telugu', en: 'Telugu', ta: 'தெலுங்கு' },
  { value: 'Kannada', en: 'Kannada', ta: 'கன்னடம்' },
  { value: 'Malayalam', en: 'Malayalam', ta: 'மலையாளம்' },
  { value: 'Hindi', en: 'Hindi', ta: 'இந்தி' },
  { value: 'Sanskrit', en: 'Sanskrit', ta: 'சமஸ்கிருதம்' },
  { value: 'Marathi', en: 'Marathi', ta: 'மராத்தி' },
  { value: 'Gujarati', en: 'Gujarati', ta: 'குஜராத்தி' },
  { value: 'Bengali', en: 'Bengali', ta: 'வங்காளம்' },
  { value: 'Urdu', en: 'Urdu', ta: 'உருது' },
  { value: 'French', en: 'French', ta: 'பிரெஞ்சு' },
  { value: 'German', en: 'German', ta: 'ஜெர்மன்' },
];

export const ASTROLOGER_SPECIALIZATION_OPTIONS = [
  { value: 'Vedic Astrology', en: 'Vedic Astrology', ta: 'வேத ஜோதிடம்' },
  { value: 'Thirukanitha Horoscope', en: 'Thirukanitha Horoscope (Jadhagam)', ta: 'திருக்கணித ஜாதகம்' },
  { value: 'Vakya Panchangam', en: 'Vakya Panchangam', ta: 'வாக்கிய பஞ்சாங்கம்' },
  { value: 'Marriage Match Making', en: 'Marriage Match Making (Porutham)', ta: 'திருமணப் பொருத்தம்' },
  { value: 'KP Astrology', en: 'KP Astrology (Krishnamurti Paddhati)', ta: 'கே.பி. ஜோதிடம்' },
  { value: 'Nadi Astrology', en: 'Nadi Astrology', ta: 'நாடி ஜோதிடம்' },
  { value: 'Jamakol Prasannam', en: 'Jamakol Prasannam', ta: 'ஜாமக்கோள் பிரசன்னம்' },
  { value: 'Prasannam (Horary)', en: 'Prasannam / Horary (Ashtamangala)', ta: 'பிரசன்ன ஜோதிடம்' },
  { value: 'Vastu Shastram', en: 'Vastu Shastram', ta: 'வாஸ்து சாஸ்திரம்' },
  { value: 'Mana Adi Shastram', en: 'Mana Adi Shastram', ta: 'மனையடி சாஸ்திரம்' },
  { value: 'Muhurtham & Panchangam', en: 'Muhurtham & Panchangam', ta: 'முகூர்த்தம் & பஞ்சாங்கம்' },
  { value: 'Numerology', en: 'Numerology (Vedic & Chaldean)', ta: 'எண் கணிதம்' },
  { value: 'Baby Naming', en: 'Baby Naming (Namakaranam)', ta: 'குழந்தை பெயர் சூட்டல்' },
  { value: 'Medical Astrology', en: 'Medical Astrology', ta: 'மருத்துவ ஜோதிடம்' },
  { value: 'Career & Business Guidance', en: 'Career & Business Guidance (D10)', ta: 'தொழில் & வியாபார வழிகாட்டுதல்' },
  { value: 'Education Guidance', en: 'Education Guidance (D24)', ta: 'கல்வி வழிகாட்டுதல்' },
  { value: 'Marriage Guidance', en: 'Marriage & Relationship Guidance (D9)', ta: 'திருமண வழிகாட்டுதல்' },
  { value: 'Pariharam & Vedic Remedies', en: 'Pariharam & Vedic Remedies', ta: 'பரிகாரம் & வழிபாடு' },
  { value: 'Gemology & Rudraksha', en: 'Gemology & Rudraksha', ta: 'ரத்தினம் & ருத்ராக்ஷம்' },
  { value: 'Palmistry & Face Reading', en: 'Palmistry & Face Reading', ta: 'கைரேகை & சாமுத்ரிகா' },
  { value: 'Tarot Reading', en: 'Tarot & Intuitive Reading', ta: 'டாரட் ரீடிங்' },
  { value: 'Jaimini & Ashtakavarga', en: 'Jaimini & Ashtakavarga', ta: 'ஜைமினி & அஷ்டகவர்க்கம்' },
];

export const ASTROLOGER_LANGUAGE_OPTIONS = [
  { value: 'Tamil', en: 'Tamil', ta: 'தமிழ்' },
  { value: 'English', en: 'English', ta: 'ஆங்கிலம்' },
  { value: 'Kannada', en: 'Kannada', ta: 'கன்னடம்' },
  { value: 'Telugu', en: 'Telugu', ta: 'தெலுங்கு' },
  { value: 'Malayalam', en: 'Malayalam', ta: 'மலையாளம்' },
  { value: 'Hindi', en: 'Hindi', ta: 'இந்தி' },
  { value: 'Sanskrit', en: 'Sanskrit', ta: 'சமஸ்கிருதம்' },
  { value: 'Marathi', en: 'Marathi', ta: 'மராத்தி' },
  { value: 'Gujarati', en: 'Gujarati', ta: 'குஜராத்தி' },
  { value: 'Bengali', en: 'Bengali', ta: 'வங்காளம்' },
  { value: 'Odia', en: 'Odia', ta: 'ஒடியா' },
  { value: 'Punjabi', en: 'Punjabi', ta: 'பஞ்சாபி' },
  { value: 'Tulu', en: 'Tulu', ta: 'துளு' },
  { value: 'Konkani', en: 'Konkani', ta: 'கொங்கணி' },
  { value: 'Sourashtra', en: 'Sourashtra', ta: 'சௌராஷ்டிரா' },
  { value: 'Urdu', en: 'Urdu', ta: 'உருது' },
  { value: 'Marwari', en: 'Marwari', ta: 'மார்வாரி' },
  { value: 'Assamese', en: 'Assamese', ta: 'அசாமி' },
];

export const ASTROLOGER_EXPERIENCE_OPTIONS = [
  { value: '1 – 2 Years', en: '1 – 2 Years', ta: '1 – 2 ஆண்டுகள்' },
  { value: '3 – 5 Years', en: '3 – 5 Years', ta: '3 – 5 ஆண்டுகள்' },
  { value: '5+ Years', en: '5+ Years', ta: '5+ ஆண்டுகள்' },
  { value: '5 – 10 Years', en: '5 – 10 Years', ta: '5 – 10 ஆண்டுகள்' },
  { value: '10 – 15 Years', en: '10 – 15 Years', ta: '10 – 15 ஆண்டுகள்' },
  { value: '15 – 20 Years', en: '15 – 20 Years', ta: '15 – 20 ஆண்டுகள்' },
  { value: '20 – 30 Years', en: '20 – 30 Years', ta: '20 – 30 ஆண்டுகள்' },
  { value: '30+ Years (Senior Lineage)', en: '30+ Years (Senior / Traditional Lineage)', ta: '30+ ஆண்டுகள் (பாரம்பரியம்)' },
];

export const HOBBIES_OPTIONS = [
  { value: 'Music', en: 'Music', ta: 'இசை' },
  { value: 'Carnatic / Classical Music', en: 'Carnatic / Classical Music', ta: 'கர்நாடக இசை' },
  { value: 'Reading', en: 'Reading', ta: 'வாசிப்பு' },
  { value: 'Traveling', en: 'Traveling', ta: 'பயணம்' },
  { value: 'Yoga & Meditation', en: 'Yoga & Meditation', ta: 'யோகா & தியானம்' },
  { value: 'Cooking & Baking', en: 'Cooking & Baking', ta: 'சமையல்' },
  { value: 'Fitness & Gym', en: 'Fitness & Gym', ta: 'உடற்பயிற்சி' },
  { value: 'Photography', en: 'Photography', ta: 'புகைப்படம்' },
  { value: 'Movies', en: 'Movies', ta: 'திரைப்படங்கள்' },
  { value: 'Classical Dance', en: 'Classical Dance', ta: 'பரதநாட்டியம் / நடனம்' },
  { value: 'Sports & Badminton', en: 'Sports / Badminton / Cricket', ta: 'விளையாட்டு' },
  { value: 'Spirituality & Temple Visits', en: 'Spirituality / Temple Visits', ta: 'ஆன்மீகம் / கோவில் தரிசனம்' },
  { value: 'Gardening', en: 'Gardening', ta: 'தோட்டக்கலை' },
  { value: 'Art & Painting', en: 'Art & Painting', ta: 'ஓவியம் / கலை' },
  { value: 'Trekking & Nature', en: 'Trekking & Nature', ta: 'இயற்கை பயணம்' },
  { value: 'Volunteering', en: 'Volunteering / Social Service', ta: 'சமூக சேவை' },
];

export const FAMILY_ASSETS_OPTIONS = [
  { value: 'Own Independent House', en: 'Own Independent House', ta: 'சொந்த தனி வீடு' },
  { value: 'Own Apartment / Flat', en: 'Own Apartment / Flat', ta: 'சொந்த அடுக்குமாடி வீடு' },
  { value: 'Agricultural Land', en: 'Agricultural Land', ta: 'விவசாய நிலம்' },
  { value: 'Residential Plots', en: 'Residential Plots', ta: 'வீட்டு மனைகள்' },
  { value: 'Commercial Property', en: 'Commercial Property', ta: 'வணிகச் சொத்து' },
  { value: 'Family Business', en: 'Family Business', ta: 'குடும்பத் தொழில்' },
  { value: 'Ancestral Property in Native', en: 'Ancestral Property in Native', ta: 'பூர்வீகச் சொத்து' },
  { value: 'Prefer not to disclose', en: 'Prefer not to disclose', ta: 'குறிப்பிட விரும்பவில்லை' },
];

export const PARTNER_CASTE_PREF_OPTIONS = [
  {
    groupEn: 'Common Preference',
    groupTa: 'பொதுவான விருப்பம்',
    items: [
      { value: 'Same Caste Only', en: 'Same Caste Only', ta: 'அதே சாதி மட்டும்' },
      { value: 'Same Caste / Sub-Caste Flexible', en: 'Same Caste (Any Sub-Caste)', ta: 'அதே சாதி (எந்த உட்பிரிவும்)' },
      { value: 'Caste No Bar', en: 'Caste No Bar (Open to All)', ta: 'சாதி தடையில்லை' },
    ],
  },
  ...CASTE_GROUPS.slice(0, 2),
];

export const PARTNER_SUBCASTE_PREF_OPTIONS = [
  { value: 'Any Sub-Caste', en: 'Any Sub-Caste (Flexible)', ta: 'எந்த உட்பிரிவும் சம்மதம்' },
  { value: 'Same Sub-Caste Preferred', en: 'Same Sub-Caste Preferred', ta: 'அதே உட்பிரிவு முன்னுரிமை' },
  { value: 'Same Sub-Caste Strictly', en: 'Same Sub-Caste Only', ta: 'அதே உட்பிரிவு மட்டும்' },
  { value: "Doesn't Matter", en: "Doesn't Matter", ta: 'பொருட்டல்ல' },
];

export const PARTNER_EDUCATION_PREF_OPTIONS = [
  { value: "Doesn't Matter", en: "Doesn't Matter", ta: 'பொருட்டல்ல' },
  { value: 'Any Graduate & Above', en: 'Any Graduate & Above', ta: 'ஏதேனும் பட்டப்படிப்பு & மேல்' },
  { value: 'Any Post-Graduate & Above', en: 'Any Post-Graduate & Above', ta: 'முதுகலை பட்டம் & மேல்' },
  { value: 'Engineering / IT (B.E / B.Tech / M.Tech / MCA)', en: 'Engineering / IT (B.E / B.Tech / M.Tech)', ta: 'பொறியியல் / ஐடி (B.E / B.Tech)' },
  { value: 'Medical (MBBS / MD / BDS / Pharma)', en: 'Medical (MBBS / MD / BDS / Pharma)', ta: 'மருத்துவம் (MBBS / MD / BDS)' },
  { value: 'Management / Finance (MBA / CA / M.Com)', en: 'Management / Finance (MBA / CA / M.Com)', ta: 'மேலாண்மை / நிதி (MBA / CA)' },
  { value: 'Doctorate / Ph.D', en: 'Doctorate / Ph.D', ta: 'முனைவர் பட்டம் (Ph.D)' },
  { value: 'Diploma / Any Qualification', en: 'Diploma / Any Qualification', ta: 'டிப்ளமோ / எந்தக் கல்வியும்' },
];

export const PARTNER_OCCUPATION_PREF_OPTIONS = [
  { value: "Doesn't Matter", en: "Doesn't Matter", ta: 'பொருட்டல்ல' },
  { value: 'IT / Software Professional', en: 'IT / Software Professional', ta: 'ஐடி / மென்பொருள் துறை' },
  { value: 'Doctor / Healthcare Professional', en: 'Doctor / Healthcare', ta: 'மருத்துவர் / மருத்துவத் துறை' },
  { value: 'Government / PSU / Civil Services', en: 'Government / PSU / Civil Services', ta: 'அரசுப் பணி / PSU' },
  { value: 'Banking / Finance / CA', en: 'Banking / Finance / CA', ta: 'வங்கி / நிதி / CA' },
  { value: 'Core Engineering / Architecture', en: 'Core Engineering / Architecture', ta: 'பொறியியல் / கட்டிடக்கலை' },
  { value: 'Business / Entrepreneur', en: 'Business / Entrepreneur', ta: 'சொந்த தொழில் / வியாபாரம்' },
  { value: 'Professor / Teacher / Academic', en: 'Professor / Teacher', ta: 'பேராசிரியர் / ஆசிரியர்' },
  { value: 'Working Professional (Any Field)', en: 'Working Professional (Any Field)', ta: 'பணிபுரிபவர் (எந்தத் துறையும்)' },
  { value: 'Homemaker or Working Both OK', en: 'Homemaker or Working Both OK', ta: 'வேலை / இல்லத்தரசி இருவரும் சம்மதம்' },
];

export const PARTNER_STATE_CITY_OPTIONS = [
  { value: 'Any Location', en: 'Any Location', ta: 'எந்த ஊரும் சம்மதம்' },
  { value: 'Tamil Nadu', en: 'Tamil Nadu (Any City)', ta: 'தமிழ்நாடு (எந்த நகரமும்)' },
  { value: 'Chennai', en: 'Chennai', ta: 'சென்னை' },
  { value: 'Coimbatore', en: 'Coimbatore', ta: 'கோயம்புத்தூர்' },
  { value: 'Madurai', en: 'Madurai', ta: 'மதுரை' },
  { value: 'Salem / Hosur / Erode', en: 'Salem / Hosur / Erode', ta: 'சேலம் / ஓசூர் / ஈரோடு' },
  { value: 'Trichy / Thanjavur', en: 'Trichy / Thanjavur', ta: 'திருச்சி / தஞ்சாவூர்' },
  { value: 'Tirunelveli / Kanyakumari', en: 'Tirunelveli / Kanyakumari', ta: 'திருநெல்வேலி / கன்னியாகுமரி' },
  { value: 'Bengaluru / Karnataka', en: 'Bengaluru / Karnataka', ta: 'பெங்களூரு / கர்நாடகா' },
  { value: 'Hyderabad / Telangana', en: 'Hyderabad / Telangana', ta: 'ஹைதராபாத் / தெலங்கானா' },
  { value: 'Andhra Pradesh', en: 'Andhra Pradesh', ta: 'ஆந்திரப் பிரதேசம்' },
  { value: 'Kerala', en: 'Kerala', ta: 'கேரளா' },
  { value: 'Mumbai / Pune / Maharashtra', en: 'Mumbai / Pune / Maharashtra', ta: 'மும்பை / புனே / மகாராஷ்டிரா' },
  { value: 'Delhi NCR', en: 'Delhi NCR', ta: 'டெல்லி NCR' },
  { value: 'USA / Canada', en: 'USA / Canada', ta: 'அமெரிக்கா / கனடா' },
  { value: 'UK / Europe', en: 'UK / Europe', ta: 'இங்கிலாந்து / ஐரோப்பா' },
  { value: 'UAE / Dubai / Gulf', en: 'UAE / Dubai / Gulf', ta: 'துபாய் / வளைகுடா' },
  { value: 'Singapore / Malaysia', en: 'Singapore / Malaysia', ta: 'சிங்கப்பூர் / மலேசியா' },
  { value: 'Australia / New Zealand', en: 'Australia / New Zealand', ta: 'ஆஸ்திரேலியா / நியூசிலாந்து' },
];

export const BROWSE_CASTE_FILTER_OPTIONS = CASTE_GROUPS.flatMap((g) => g.items);

export function getOptionLabel(opt, lang = 'en') {
  if (opt == null) return '';
  if (typeof opt === 'string' || typeof opt === 'number') return String(opt);
  if (lang === 'ta') return opt.ta || opt.en || opt.value || '';
  if (lang === 'kn') return opt.kn || opt.en || opt.value || '';
  if (lang === 'hi') return opt.hi || opt.en || opt.value || '';
  return opt.en || opt.value || '';
}

export function getOptionValue(opt) {
  if (opt == null) return '';
  if (typeof opt === 'string' || typeof opt === 'number') return String(opt);
  return String(opt.value ?? opt.en ?? '');
}
