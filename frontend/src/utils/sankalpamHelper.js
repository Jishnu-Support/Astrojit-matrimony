const SAMVATSARAS = [
  { en: 'Prabhava', ta: 'பிரபவ', hi: 'प्रभव', kn: 'ಪ್ರಭವ', te: 'ప్రభవ', bn: 'প্রভব' },
  { en: 'Vibhava', ta: 'விபவ', hi: 'विभव', kn: 'ವಿಭವ', te: 'విభవ', bn: 'বিভব' },
  { en: 'Shukla', ta: 'சுக்ல', hi: 'शुक्ल', kn: 'ಶುಕ್ಲ', te: 'శుక్ల', bn: 'শুক্ল' },
  { en: 'Pramodoota', ta: 'பிரமோதூத', hi: 'प्रमोदूत', kn: 'ಪ್ರಮೋದೂತ', te: 'ప్రమోదూత', bn: 'প্রমোদূত' },
  { en: 'Prajothpatti', ta: 'பிரஜோற்பத்தி', hi: 'प्रजोत्पत्ति', kn: 'ಪ್ರಜೋತ್ಪತ್ತಿ', te: 'ప్రజోత్పత్తి', bn: 'প্রজোৎপত্তি' },
  { en: 'Angirasa', ta: 'ஆங்கிரஸ', hi: 'अङ्गिरस', kn: 'ಅಂಗಿರಸ', te: 'అంగిరస', bn: 'অঙ্গিরস' },
  { en: 'Shrimukha', ta: 'ஸ்ரீமுக', hi: 'श्रीमुख', kn: 'ಶ್ರೀಮುಖ', te: 'శ్రీముఖ', bn: 'শ্রীমুখ' },
  { en: 'Bhava', ta: 'பவ', hi: 'भव', kn: 'ಭವ', te: 'భవ', bn: 'ভব' },
  { en: 'Yuva', ta: 'யுவ', hi: 'युव', kn: 'ಯುವ', te: 'యువ', bn: 'যুব' },
  { en: 'Dhatu', ta: 'தாது', hi: 'धातु', kn: 'ಧಾತು', te: 'ధాతు', bn: 'ধাতু' },
  { en: 'Ishvara', ta: 'ஈஸ்வர', hi: 'ईश्वर', kn: 'ಈಶ್ವರ', te: 'ఈశ్వర', bn: 'ঈশ্বর' },
  { en: 'Bahudhanya', ta: 'வெகுதான்ய', hi: 'बहुधान्य', kn: 'ಬಹುಧಾನ್ಯ', te: 'బహుధాన్య', bn: 'বহুধান্য' },
  { en: 'Pramathi', ta: 'பிரமாதி', hi: 'प्रमाथी', kn: 'ಪ್ರಮಾಥಿ', te: 'ప్రమాథి', bn: 'প্রমাথী' },
  { en: 'Vikrama', ta: 'விக்ரம', hi: 'विक्रम', kn: 'ವಿಕ್ರಮ', te: 'విక్రమ', bn: 'বিক্রম' },
  { en: 'Vishu', ta: 'விஷு', hi: 'वृष', kn: 'ವಿಷು', te: 'విషు', bn: 'বিষু' },
  { en: 'Chitrabhanu', ta: 'சித்திரபானு', hi: 'चित्रभानु', kn: 'ಚಿತ್ರಭಾನು', te: 'చిత్రభాను', bn: 'চিত্রভানু' },
  { en: 'Subhanu', ta: 'சுபானு', hi: 'सुभानु', kn: 'ಸುಭಾನು', te: 'సుభాను', bn: 'সুভানু' },
  { en: 'Tarana', ta: 'தாரண', hi: 'तारण', kn: 'ತಾರಣ', te: 'తారణ', bn: 'তারণ' },
  { en: 'Parthiva', ta: 'பார்த்திப', hi: 'पार्थिव', kn: 'ಪಾರ್ಥಿವ', te: 'పార్థివ', bn: 'পার্থিব' },
  { en: 'Vyaya', ta: 'விய', hi: 'व्यय', kn: 'ವ್ಯಯ', te: 'వ్యయ', bn: 'ব্যয়' },
  { en: 'Sarvajit', ta: 'சர்வஜித்', hi: 'सर्वजित्', kn: 'ಸರ್ವಜಿತ್', te: 'సర్వజిత్', bn: 'সর্বজিৎ' },
  { en: 'Sarvadhari', ta: 'சர்வதாரி', hi: 'सर्वधारी', kn: 'ಸರ್ವಧಾರಿ', te: 'సర్వధారి', bn: 'সর্বধারী' },
  { en: 'Virodhi', ta: 'விரோதி', hi: 'विरोधी', kn: 'ವಿರೋಧಿ', te: 'విరోధి', bn: 'বিরোধী' },
  { en: 'Vikruti', ta: 'விக்ருதி', hi: 'विकृति', kn: 'ವಿಕೃತಿ', te: 'వికృతి', bn: 'বিকৃতি' },
  { en: 'Khara', ta: 'கர', hi: 'खर', kn: 'ಖರ', te: 'ఖర', bn: 'খর' },
  { en: 'Nandana', ta: 'நந்தன', hi: 'नन्दन', kn: 'ನಂದನ', te: 'నందన', bn: 'নন্দন' },
  { en: 'Vijaya', ta: 'விஜய', hi: 'विजय', kn: 'ವಿಜಯ', te: 'విజయ', bn: 'বিজয়' },
  { en: 'Jaya', ta: 'ஜய', hi: 'जय', kn: 'ಜಯ', te: 'జయ', bn: 'জয়' },
  { en: 'Manmatha', ta: 'மன்மத', hi: 'मन्मथ', kn: 'ಮನ್ಮಥ', te: 'మన్మథ', bn: 'মন্মথ' },
  { en: 'Durmukhi', ta: 'துன்முகி', hi: 'दुर्मुखी', kn: 'ದುರ್ಮುಖಿ', te: 'దుర్ముఖి', bn: 'দুর্মুখী' },
  { en: 'Hevilambi', ta: 'ஹேவிளம்பி', hi: 'हेविलम्बी', kn: 'ಹೇವಿಳಂಬಿ', te: 'హేవిళంబి', bn: 'হেবিলম্বী' },
  { en: 'Vilambi', ta: 'விளம்பி', hi: 'विलम्बी', kn: 'ವಿಳಂಬಿ', te: 'విళంబి', bn: 'বিলম্বী' },
  { en: 'Vikari', ta: 'விகாரி', hi: 'विकारी', kn: 'ವಿಕಾರಿ', te: 'వికారి', bn: 'বিকারী' },
  { en: 'Sharvari', ta: 'சார்வரி', hi: 'शार्वरी', kn: 'ಶಾರ್ವರಿ', te: 'శార్వరి', bn: 'শার্বরী' },
  { en: 'Plava', ta: 'பிலவ', hi: 'प्लव', kn: 'ಪ್ಲವ', te: 'ప్లవ', bn: 'প্লব' },
  { en: 'Shubhakrit', ta: 'சுபகிருது', hi: 'शुभकृत्', kn: 'ಶುಭಕೃತ್', te: 'శుభకృత్', bn: 'শুভকৃৎ' },
  { en: 'Shobhakrit', ta: 'சோபகிருது', hi: 'शोभकृत्', kn: 'ಶೋಭಕೃತ್', te: 'శోభకృತ್', bn: 'শোভকৃৎ' },
  { en: 'Krodhi', ta: 'குரோதி', hi: 'क्रोधी', kn: 'ಕ್ರೋಧಿ', te: 'క్రోధి', bn: 'ক্রোধী' },
  { en: 'Vishvavasu', ta: 'விஸ்வாவசு', hi: 'विश्वावसु', kn: 'ವಿಶ್ವಾವಸು', te: 'విశ్వావసు', bn: 'বিশ্বাবসু' },
  { en: 'Parabhava', ta: 'பராபவ', hi: 'पराभव', kn: 'ಪರಾಭವ', te: 'పరాభవ', bn: 'পরাভব' },
  { en: 'Plavanga', ta: 'பிலவங்க', hi: 'प्लवङ्ग', kn: 'ಪ್ಲವಂಗ', te: 'ప్లవంగ', bn: 'প্লবঙ্গ' },
  { en: 'Kilaka', ta: 'கீலக', hi: 'कीलक', kn: 'ಕೀಲಕ', te: 'కీలక', bn: 'কীলক' },
  { en: 'Saumya', ta: 'சௌமிய', hi: 'सौम्य', kn: 'ಸೌಮ್ಯ', te: 'సౌమ్య', bn: 'সৌম্য' },
  { en: 'Sadharana', ta: 'சாதாரண', hi: 'साधारण', kn: 'ಸಾಧಾರಣ', te: 'సాధారణ', bn: 'সাধারণ' },
  { en: 'Virodhikrit', ta: 'விரோதிகிருது', hi: 'विरोधिकृत्', kn: 'ವಿರೋಧಿಕೃತ್', te: 'విరోధికృత్', bn: 'বিরোধিকৃৎ' },
  { en: 'Paridhabi', ta: 'பரிதாபி', hi: 'परिधावी', kn: 'ಪರಿಧಾವಿ', te: 'పరిధావి', bn: 'পরিধাবী' },
  { en: 'Pramadicha', ta: 'பிரமாதீச', hi: 'प्रमादीच', kn: 'ಪ್ರಮಾದೀಚ', te: 'ప్రమాదీచ', bn: 'প্রমাদীচ' },
  { en: 'Ananda', ta: 'ஆனந்த', hi: 'आनन्द', kn: 'ಆನಂದ', te: 'ఆనంద', bn: 'আনন্দ' },
  { en: 'Rakshasa', ta: 'ராக்ஷஸ', hi: 'राक्षस', kn: 'ರಾಕ್ಷಸ', te: 'రాక్షస', bn: 'রাক্ষস' },
  { en: 'Nala', ta: 'நள', hi: 'नल', kn: 'ನಳ', te: 'నళ', bn: 'নল' },
  { en: 'Pingala', ta: 'பிங்கள', hi: 'पिङ्गल', kn: 'ಪಿಂಗಳ', te: 'పింగళ', bn: 'পিঙ্গল' },
  { en: 'Kalayukti', ta: 'காளயுக்தி', hi: 'कालयुक्ति', kn: 'ಕಾಳಯುಕ್ತಿ', te: 'కాళయుక్తి', bn: 'কালযুক্তি' },
  { en: 'Siddharthi', ta: 'சித்தார்த்தி', hi: 'सिद्धार्थी', kn: 'ಸಿದ್ಧಾರ್ಥಿ', te: 'సిద్ధార్థి', bn: 'সিদ্ধার্থী' },
  { en: 'Raudri', ta: 'ரௌத்ரி', hi: 'रौद्री', kn: 'ರೌದ್ರಿ', te: 'రౌద్రి', bn: 'রৌদ্রী' },
  { en: 'Durmati', ta: 'துன்மதி', hi: 'दुर्मति', kn: 'ದುರ್ಮತಿ', te: 'దుర్మతి', bn: 'দুর্মতি' },
  { en: 'Dundubhi', ta: 'துந்துபி', hi: 'दुन्दुभि', kn: 'ದುಂದುಭಿ', te: 'దుందుభి', bn: 'দুন্দুভি' },
  { en: 'Rudhirodgari', ta: 'ருத்ரோத்காரி', hi: 'रुधिरोद्गारी', kn: 'ರುಧಿರೋದ್ಗಾರಿ', te: 'రుధిరోద్గారి', bn: 'রুধিরোদ্গারী' },
  { en: 'Raktakshi', ta: 'ரக்தாக்ஷி', hi: 'रक्ताक्षी', kn: 'ರಕ್ತಾಕ್ಷಿ', te: 'రక్తాక్షి', bn: 'রক্তাক্ষী' },
  { en: 'Krodhana', ta: 'குரோதன', hi: 'क्रोधन', kn: 'ಕ್ರೋಧನ', te: 'క్రోధన', bn: 'ক্রোধন' },
  { en: 'Akshaya', ta: 'அட்சய', hi: 'अक्षय', kn: 'ಅಕ್ಷಯ', te: 'అక్షయ', bn: 'অক্ষয়' },
];

const MONTHS = [
  { key: 'chithirai', en: 'Chithirai (Mesha)', ta: 'சித்திரை (மேஷ)', hi: 'चैत्र (मेष)', kn: 'ಚೈತ್ರ (ಮೇಷ)', te: 'చైత్ర (మేష)', bn: 'বৈশাখ (মেষ)' },
  { key: 'vaikasi', en: 'Vaikasi (Vrishabha)', ta: 'வைகாசி (வ்ருஷப)', hi: 'वैशाख (वृषभ)', kn: 'ವೈಶಾಖ (ವೃಷಭ)', te: 'వైశాఖ (వృషభ)', bn: 'জ্যৈষ্ঠ (বৃষ)' },
  { key: 'aani', en: 'Aani (Mithuna)', ta: 'ஆனி (மிதுன)', hi: 'ज्येष्ठ (मिथुन)', kn: 'ಜ್ಯೇಷ್ಠ (ಮಿಥುನ)', te: 'జ్యేష్ఠ (మిథున)', bn: 'আষাঢ় (মিথুন)' },
  { key: 'aadi', en: 'Aadi (Kataka)', ta: 'ஆடி (கடக)', hi: 'आषाढ़ (कर्क)', kn: 'ಆಷಾಢ (ಕರ್ಕ)', te: 'ఆషాఢ (కర్కాటక)', bn: 'শ্রাবণ (কর্কট)' },
  { key: 'aavani', en: 'Aavani (Simha)', ta: 'ஆவணி (ஸிம்ஹ)', hi: 'श्रावण (सिंह)', kn: 'ಶ್ರಾವಣ (ಸಿಂಹ)', te: 'శ్రావణ (సింహ)', bn: 'ভাদ্র (সিংহ)' },
  { key: 'purattasi', en: 'Purattasi (Kanya)', ta: 'புரட்டாசி (கன்யா)', hi: 'भाद्रपद (कन्या)', kn: 'ಭಾದ್ರಪದ (ಕನ್ಯಾ)', te: 'భాద్రపద (కన్య)', bn: 'আশ্বিন (কন্যা)' },
  { key: 'aippasi', en: 'Aippasi (Tula)', ta: 'ஐப்பசி (துலா)', hi: 'आश्विन (तुला)', kn: 'ಆಶ್ವಯುಜ (ತುಲಾ)', te: 'ఆశ్వయుజ (తుల)', bn: 'কার্তিক (তুলা)' },
  { key: 'karthigai', en: 'Karthigai (Vrishchika)', ta: 'கார்த்திகை (வ்ருச்சிக)', hi: 'कार्तिक (वृश्चिक)', kn: 'ಕಾರ್ತಿಕ (ವೃಶ್ಚಿಕ)', te: 'కార్తీక (వృశ్చిక)', bn: 'অগ্রহায়ণ (বৃশ্চিক)' },
  { key: 'margazhi', en: 'Margazhi (Dhanur)', ta: 'மார்கழி (தனுர்)', hi: 'मार्गशीर्ष (धनु)', kn: 'ಮಾರ್ಗಶಿರ (ಧನು)', te: 'మార్గశిర (ధను)', bn: 'পৌষ (ধনু)' },
  { key: 'thai', en: 'Thai (Makara)', ta: 'தை (மகர)', hi: 'पौष (मकर)', kn: 'ಪುಷ್ಯ (ಮಕರ)', te: 'పుష్య (మకర)', bn: 'মাঘ (মকর)' },
  { key: 'maasi', en: 'Maasi (Kumbha)', ta: 'மாசி (கும்ப)', hi: 'माघ (कुम्भ)', kn: 'ಮಾಘ (ಕುಂಭ)', te: 'మాఘ (కుంభ)', bn: 'ফাল্গুন (কুম্ভ)' },
  { key: 'panguni', en: 'Panguni (Meena)', ta: 'பங்குனி (மீன)', hi: 'फाल्गुन (मीन)', kn: 'ಫಾಲ್ಗುಣ (ಮೀನ)', te: 'ఫాల్గుణ (మీన)', bn: 'চৈত্র (মীন)' },
];

const RITUS = {
  vasanta: { en: 'Vasanta', ta: 'வசந்த', hi: 'वसन्त', kn: 'ವಸಂತ', te: 'వసంత', bn: 'বসন্ত' },
  grishma: { en: 'Grishma', ta: 'க்ரீஷ்ம', hi: 'ग्रीष्म', kn: 'ಗ್ರೀಷ್ಮ', te: 'గ్రీష్మ', bn: 'গ্রীষ্ম' },
  varsha: { en: 'Varsha', ta: 'வர்ஷ', hi: 'वर्षा', kn: 'ವರ್ಷ', te: 'వర్ష', bn: 'বর্ষা' },
  sharad: { en: 'Sharad', ta: 'சரத்', hi: 'शरद्', kn: 'ಶರದ್', te: 'శరద్', bn: 'শরৎ' },
  hemanta: { en: 'Hemanta', ta: 'ஹேமந்த', hi: 'हेमन्त', kn: 'ಹೇಮಂತ', te: 'హేమంత', bn: 'হেমন্ত' },
  shishira: { en: 'Shishira', ta: 'சிசிர', hi: 'शिशिर', kn: 'ಶಿಶಿರ', te: 'శిశిర', bn: 'শিশির' },
};

const TITHI_NAMES = {
  pratipada: { en: 'Pratipada', ta: 'பிரதமை', hi: 'प्रतिपदा', kn: 'ಪ್ರಥಮಾ', te: 'పాడ్యమి', bn: 'প্রতিপদ' },
  dwitiya: { en: 'Dwitiya', ta: 'துவிதியை', hi: 'द्वितीया', kn: 'ದ್ವಿತೀಯಾ', te: 'విదియ', bn: 'দ্বিতীয়া' },
  tritiya: { en: 'Tritiya', ta: 'திருதியை', hi: 'तृतीया', kn: 'ತೃತೀಯಾ', te: 'తదియ', bn: 'তৃতীয়া' },
  chaturthi: { en: 'Chaturthi', ta: 'சதுர்த்தி', hi: 'चतुर्थी', kn: 'ಚತುರ್ಥಿ', te: 'చవితి', bn: 'চতুর্থী' },
  panchami: { en: 'Panchami', ta: 'பஞ்சமி', hi: 'पञ्चमी', kn: 'ಪಂಚಮಿ', te: 'పంచమి', bn: 'পঞ্চমী' },
  shashti: { en: 'Shashti', ta: 'சஷ்டி', hi: 'षष्ठी', kn: 'ಷಷ್ಠಿ', te: 'షష్ఠి', bn: 'ষষ্ঠী' },
  saptami: { en: 'Saptami', ta: 'சப்தமி', hi: 'सप्तमी', kn: 'ಸಪ್ತಮಿ', te: 'సప్తమి', bn: 'সপ্তমী' },
  ashtami: { en: 'Ashtami', ta: 'அஷ்டமி', hi: 'अष्टमी', kn: 'ಅಷ್ಟಮಿ', te: 'అష్టమి', bn: 'অষ্টমী' },
  navami: { en: 'Navami', ta: 'நவமி', hi: 'नवमी', kn: 'ನವಮಿ', te: 'నవమి', bn: 'নবমী' },
  dashami: { en: 'Dashami', ta: 'தசமி', hi: 'दशमी', kn: 'ದಶಮಿ', te: 'దశమి', bn: 'দশমী' },
  ekadashi: { en: 'Ekadashi', ta: 'ஏகாதசி', hi: 'एकादशी', kn: 'ಏಕಾದಶಿ', te: 'ఏకాదశి', bn: 'একাদশী' },
  dvadashi: { en: 'Dvadashi', ta: 'துவாதசி', hi: 'द्वादशी', kn: 'ದ್ವಾದಶಿ', te: 'ద్వాదశి', bn: 'দ্বাদশী' },
  trayodashi: { en: 'Trayodashi', ta: 'திரயோதசி', hi: 'त्रयोदशी', kn: 'ತ್ರಯೋದಶಿ', te: 'త్రయోదశి', bn: 'ত্রয়োদশী' },
  chaturdashi: { en: 'Chaturdashi', ta: 'சதுர்த்தசி', hi: 'चतुर्दशी', kn: 'ಚತುರ್ದಶಿ', te: 'చతుర్దశి', bn: 'চতুর্দশী' },
  purnima: { en: 'Purnima', ta: 'பௌர்ணமி', hi: 'पूर्णिमा', kn: 'ಪೂರ್ಣಿಮಾ', te: 'పూర్ణిమ', bn: 'পূর্ণিমা' },
  amavasya: { en: 'Amavasya', ta: 'அமாவாசை', hi: 'अमावस्या', kn: 'ಅಮಾವಾಸ್ಯೆ', te: 'అమావాస్య', bn: 'অমাবস্যা' },
};

const VASARA = [
  { en: 'Bhanu', ta: 'பானு', hi: 'भानु', kn: 'ಭಾನು', te: 'భాను', bn: 'ভানু' },
  { en: 'Indu', ta: 'இந்து', hi: 'इन्दु', kn: 'ಇಂದು', te: 'ఇందు', bn: 'ইন্দু' },
  { en: 'Bhauma', ta: 'பௌம', hi: 'भौम', kn: 'ಭೌಮ', te: 'భౌమ', bn: 'ভৌম' },
  { en: 'Saumya', ta: 'ஸௌம்ய', hi: 'सौम्य', kn: 'ಸೌಮ್ಯ', te: 'సౌమ్య', bn: 'সৌম্য' },
  { en: 'Guru', ta: 'குரு', hi: 'गुरु', kn: 'ಗುರು', te: 'గురు', bn: 'গুরু' },
  { en: 'Bhrigu', ta: 'ப்ருகு', hi: 'भृगु', kn: 'ಭೃಗು', te: 'భృగు', bn: 'ভৃগু' },
  { en: 'Sthira', ta: 'ஸ்திர', hi: 'स्थिर', kn: 'ಸ್ಥಿರ', te: 'ಸ್ಥಿರ'.replace('ಸ್ಥಿರ', 'స్థిర'), bn: 'স্থির' },
];

const UI_TEXT = {
  en: {
    badge: 'Daily Puja Sankalpam',
    title: 'Today’s Sankalpa Mantra',
    smartaBtn: 'Smarta / Saiva',
    vaishnavaBtn: 'Vaishnava',
    deityPlaceholder: 'Deity (e.g. Ganesha)',
    copy: 'Copy Mantra',
    copied: 'Copied ✓',
    defaultDeity: 'Ishta Devata',
    preethyarthamSmarta: 'Sri Parameshwara Preethyartham',
    preethyarthamVaishnava: 'Sriman Narayana Preethyartham / Bhagavat Kainkarya Rupam',
    opening: 'Mamopatta Samasta Durita Kshayadwara',
    vaishnavaHint: '(Vaishnava Tradition: Sriman Narayana Preethyartham / Bhagavat Kainkarya Rupam)',
    preamble: 'Subhe Sobhane Muhurte Adya Brahmanah Dwitiya Parardhe Sweta Varaha Kalpe Vaivasvata Manvantare Ashtavimshatitame Kaliyuge Prathame Pade Jambudwipe Bharatavarshe Bharatakhande Meroh Dakshine Parshve Shakabde Asmin Vartamane Vyavaharike Prabhavadi Shashti Samvatsaranam Madhye,',
    closingPre: 'Evanguna Visheshana Vishishtayam Asyam Subhatithau, Asmakam Saha Kutumbanam Kshema Sthairya Dhairya Veerya Vijaya Ayur Arogya Aishwaryabhi Vridhyartham, Samasta Mangala Vaptyartham, Samasta Duritopa Shantyartham, Sri',
    closingPost: 'Prasada Sidhyartham, Dhyana Avahanadi Shodashopachara Pujam Karishye.',
    labels: { samvatsara: 'Samvatsara', ayanam: 'Ayanam', ritu: 'Ritu', masa: 'Masa', paksha: 'Paksha', tithi: 'Tithi', vasara: 'Vasara', nakshatra: 'Nakshatra', subhayoga: 'Subhayoga', subhakarana: 'Subhakarana' },
    uttarayana: 'Uttarayane',
    dakshinayana: 'Dakshinayane',
    shukla: 'Shukla',
    krishna: 'Krishna',
    suffixes: { samvatsara: 'Nama Samvatsare', ayanam: 'Ayane', ritu: 'Ritau', masa: 'Mase', paksha: 'Pakshe', tithi: 'Subhatithau', vasara: 'Vasara Yuktayam', nakshatra: 'Nakshatra Yuktayam', subhayoga: 'Subhayoga', subhakarana: 'Subhakarana' },
  },
  ta: {
    badge: 'தினசரி பூஜா சங்கல்பம்',
    title: 'இன்றைய சங்கல்ப மந்திரம்',
    smartaBtn: 'ஸ்மார்த்தம் / சைவம்',
    vaishnavaBtn: 'வைணவம்',
    deityPlaceholder: 'தெய்வம் (எ.கா: கணபதி)',
    copy: 'நகலெடு',
    copied: 'நகலெடுக்கப்பட்டது ✓',
    defaultDeity: 'இஷ்ட தெய்வ',
    preethyarthamSmarta: 'ஸ்ரீ பரமேச்வர ப்ரீத்யர்த்தம்',
    preethyarthamVaishnava: 'ஸ்ரீமந் நாராயண ப்ரீத்யர்த்தம் / பகவத் கைங்கர்ய ரூபம்',
    opening: 'மமோபாத்த ஸமஸ்த துரித க்ஷயத்வாரா',
    vaishnavaHint: '(வைணவ சம்பிரதாயத்தில்: ஸ்ரீமந் நாராயண ப்ரீத்யர்த்தம் / பகவத் கைங்கர்ய ரூபம்)',
    preamble: 'சுபே சோபனே முஹூர்த்தே ஆத்ய ப்ரஹ்மண: த்விதீய பரார்த்தே ஸ்வேதவராஹ கல்பே வைவஸ்வத மன்வந்தரே அஷ்டாவிம்சதிதமே கலியுகே ப்ரதமே பாதே ஜம்பூத்வீபே பாரதவர்ஷே பரதகண்டே மேரோ: தக்ஷிணே பார்ச்வே சகாப்தே அஸ்மின் வர்த்தமானே வ்யவஹாரிகே ப்ரபவாதி ஷஷ்டி ஸம்வத்ஸராணாம் மத்யே,',
    closingPre: 'ஏவங்குண விசேஷண விசிஷ்டாயாம் அஸ்யாம் சுபதிதௌ, அஸ்மாகம் ஸஹ குடும்பானாம் க்ஷேம ஸ்தைர்ய தைர்ய வீர்ய விஜய ஆயுர் ஆரோக்ய ஐஸ்வர்யாபி வ்ருத்யர்த்தம், ஸமஸ்த மங்களாவாப்த்யர்த்தம், ஸமஸ்த துரிதோப சாந்த்யர்த்தம், ஸ்ரீ',
    closingPost: 'ப்ரஸாத ஸித்யர்த்தம், த்யான ஆவாஹனாதி ஷோடசோபசார பூஜாம் கரிஷ்யே.',
    labels: { samvatsara: 'வருடம்', ayanam: 'அயனம்', ritu: 'ருது', masa: 'மாதம்', paksha: 'பக்ஷம்', tithi: 'திதி', vasara: 'கிழமை', nakshatra: 'நட்சத்திரம்', subhayoga: 'சுபயோக', subhakarana: 'சுபகரண' },
    uttarayana: 'உத்தராயணே',
    dakshinayana: 'தக்ஷிணாயனே',
    shukla: 'சுக்ல',
    krishna: 'க்ருஷ்ண',
    suffixes: { samvatsara: 'நாம ஸம்வத்ஸரே', ayanam: 'அயனே', ritu: 'ருதௌ', masa: 'மாஸே', paksha: 'பக்ஷே', tithi: 'சுபதிதௌ', vasara: 'வாஸர யுக்தாயாம்', nakshatra: 'நக்ஷத்ர யுக்தாயாம்', subhayoga: 'சுபயோக', subhakarana: 'சுபகரண' },
  },
  hi: {
    badge: 'दैनिक पूजा संकल्प',
    title: 'आज का संकल्प मंत्र',
    smartaBtn: 'स्मार्ट / शैव',
    vaishnavaBtn: 'वैष्णव',
    deityPlaceholder: 'देवता (जैसे: गणेश)',
    copy: 'कॉपी करें',
    copied: 'कॉपी हो गया ✓',
    defaultDeity: 'इष्ट देव',
    preethyarthamSmarta: 'श्री परमेश्वर प्रीत्यर्थम्',
    preethyarthamVaishnava: 'श्रीमन्नारायण प्रीत्यर्थम् / भगवत्कैङ्कर्य रूपम्',
    opening: 'ममोपात्त समस्त दुरितक्षयद्वारा',
    vaishnavaHint: '(वैष्णव सम्प्रदाय में: श्रीमन्नारायण प्रीत्यर्थम् / भगवत्कैङ्कर्य रूपम्)',
    preamble: 'शुभे शोभने मुहूर्ते अद्य ब्रह्मणः द्वितीय परार्धे श्वेतवाराह कल्पे वैवस्वत मन्वन्तरे अष्टाविंशतितमे कलियुगे प्रथमे पादे जम्बूद्वीपे भारतवर्षे भरतखण्डे मेरोः दक्षिणे पार्श्वे शकाब्दे अस्मिन् वर्तमाने व्यावहारिके प्रभवादि षष्टि संवत्सराणां मध्ये,',
    closingPre: 'एवं गुण विशेषण विशिष्टायाम् अस्यां शुभतिथौ, अस्माकं सह कुटुम्बानां क्षेम स्थैर्य धैर्य वीर्य विजय आयुर् आरोग्य ऐश्वर्याभिवृद्ध्यर्थम्, समस्त मङ्गलावाप्त्यर्थम्, समस्त दुरितोपशान्त्यर्थम्, श्री',
    closingPost: 'प्रसाद सिद्ध्यर्थम्, ध्यान आवाहनादि षोडशोपचार पूजां करिष्ये।',
    labels: { samvatsara: 'संवत्सर', ayanam: 'अयन', ritu: 'ऋतु', masa: 'मास', paksha: 'पक्ष', tithi: 'तिथि', vasara: 'वार', nakshatra: 'नक्षत्र', subhayoga: 'शुभयोग', subhakarana: 'शुभकरण' },
    uttarayana: 'उत्तरायणे',
    dakshinayana: 'दक्षिणायने',
    shukla: 'शुक्ल',
    krishna: 'कृष्ण',
    suffixes: { samvatsara: 'नाम संवत्सरे', ayanam: 'अयने', ritu: 'ऋतौ', masa: 'मासे', paksha: 'पक्षे', tithi: 'शुभतिथौ', vasara: 'वासर युक्तायाम्', nakshatra: 'नक्षत्र युक्तायाम्', subhayoga: 'शुभयोग', subhakarana: 'शुभकरण' },
  },
  kn: {
    badge: 'ದೈನಂದಿನ ಪೂಜಾ ಸಂಕಲ್ಪ',
    title: 'ಇಂದಿನ ಸಂಕಲ್ಪ ಮಂತ್ರ',
    smartaBtn: 'ಸ್ಮಾರ್ತ / ಶೈವ',
    vaishnavaBtn: 'ವೈಷ್ಣವ',
    deityPlaceholder: 'ದೇವತೆ (ಉದಾ: ಗಣೇಶ)',
    copy: 'ನಕಲಿಸಿ',
    copied: 'ನಕಲಿಸಲಾಗಿದೆ ✓',
    defaultDeity: 'ಇಷ್ಟ ದೇವತಾ',
    preethyarthamSmarta: 'ಶ್ರೀ ಪರಮೇಶ್ವರ ಪ್ರೀತ್ಯರ್ಥಮ್',
    preethyarthamVaishnava: 'ಶ್ರೀಮನ್ನಾರಾಯಣ ಪ್ರೀತ್ಯರ್ಥಮ್ / ಭಗವತ್ ಕೈಂಕರ್ಯ ರೂಪಮ್',
    opening: 'ಮಮೋಪಾತ್ತ ಸಮಸ್ತ ದುರಿತಕ್ಷಯದ್ವಾರಾ',
    vaishnavaHint: '(ವೈಷ್ಣವ ಸಂಪ್ರದಾಯದಲ್ಲಿ: ಶ್ರೀಮನ್ನಾರಾಯಣ ಪ್ರೀತ್ಯರ್ಥಮ್ / ಭಗವತ್ ಕೈಂಕರ್ಯ ರೂಪಮ್)',
    preamble: 'ಶುಭೇ ಶೋಭನೇ ಮುಹೂರ್ತೇ ಆದ್ಯ ಬ್ರಹ್ಮಣಃ ದ್ವಿತೀಯ ಪರಾರ್ಧೇ ಶ್ವೇತವರಾಹ ಕಲ್ಪೇ ವೈವಸ್ವತ ಮನ್ವಂತರೇ ಅಷ್ಟಾವಿಂಶತಿತಮೇ ಕಲಿಯುಗೇ ಪ್ರಥಮೇ ಪಾದೇ ಜಂಬೂದ್ವೀಪೇ ಭಾರತವರ್ಷೇ ಭರತಖಂಡೇ ಮೇರೋಃ ದಕ್ಷಿಣೇ ಪಾರ್ಶ್ವೇ ಶಕಾಬ್ದೇ ಅಸ್ಮಿನ್ ವರ್ತಮಾನೇ ವ್ಯಾವಹಾರಿಕೇ ಪ್ರಭವಾದಿ ಷಷ್ಟಿ ಸಂವತ್ಸರಾಣಾಂ ಮಧ್ಯೇ,',
    closingPre: 'ಏವಂಗುಣ ವಿಶೇಷಣ ವಿಶಿಷ್ಟಾಯಾಮ್ ಅಸ್ಯಾಂ ಶುಭತಿಥೌ, ಅಸ್ಮಾಕಂ ಸಹ ಕುಟುಂಬಾನಾಂ ಕ್ಷೇಮ ಸ್ಥೈರ್ಯ ಧೈರ್ಯ ವೀರ್ಯ ವಿಜಯ ಆಯುರ್ ಆರೋಗ್ಯ ಐಶ್ವರ್ಯಾಭಿವೃದ್ಧಿಯರ್ಥಮ್, ಸಮಸ್ತ ಮಂಗಳಾವಾಪ್ತ್ಯರ್ಥಮ್, ಸಮಸ್ತ ದುರಿತೋಪಶಾಂತ್ಯರ್ಥಮ್, ಶ್ರೀ',
    closingPost: 'ಪ್ರಸಾದ ಸಿದ್ಧಿಯರ್ಥಮ್, ಧ್ಯಾನ ಆವಾಹನಾದಿ ಷೋಡಶೋಪಚಾರ ಪೂಜಾಂ ಕರಿಷ್ಯೇ.',
    labels: { samvatsara: 'ಸಂವತ್ಸರ', ayanam: 'ಅಯನ', ritu: 'ಋತು', masa: 'ಮಾಸ', paksha: 'ಪಕ್ಷ', tithi: 'ತಿಥಿ', vasara: 'ವಾರ', nakshatra: 'ನಕ್ಷತ್ರ', subhayoga: 'ಶುಭಯೋಗ', subhakarana: 'ಶುಭಕರಣ' },
    uttarayana: 'ಉತ್ತರಾಯಣೇ',
    dakshinayana: 'ದಕ್ಷಿಣಾಯನೇ',
    shukla: 'ಶುಕ್ಲ',
    krishna: 'ಕೃಷ್ಣ',
    suffixes: { samvatsara: 'ನಾಮ ಸಂವತ್ಸರೇ', ayanam: 'ಅಯನೇ', ritu: 'ಋತೌ', masa: 'ಮಾಸೇ', paksha: 'ಪಕ್ಷೇ', tithi: 'ಶುಭತಿಥೌ', vasara: 'ವಾಸರ ಯುಕ್ತಾಯಾಮ್', nakshatra: 'ನಕ್ಷತ್ರ ಯುಕ್ತಾಯಾಮ್', subhayoga: 'ಶುಭಯೋಗ', subhakarana: 'ಶುಭಕರಣ' },
  },
  te: {
    badge: 'దైనందిన పూజా సంకల్పం',
    title: 'నేటి సంకల్ప మంత్రం',
    smartaBtn: 'స్మార్త / శైవ',
    vaishnavaBtn: 'వైష్ణవ',
    deityPlaceholder: 'దైవం (ఉదా: గణపతి)',
    copy: 'కాపీ',
    copied: 'కాపీ చేయబడింది ✓',
    defaultDeity: 'ఇష్ట దైవ',
    preethyarthamSmarta: 'శ్రీ పరమేశ్వర ప్రీత్యర్థమ్',
    preethyarthamVaishnava: 'శ్రీమన్నారాయణ ప్రీత్యర్థమ్ / భగవత్ కైంకర్య రూపమ్',
    opening: 'మమోపాత్త సమస్త దురితక్షయద్వారా',
    vaishnavaHint: '(వైష్ణవ సంప్రదాయంలో: శ్రీమన్నారాయణ ప్రీత్యర్థమ్ / భగవత్ కైంకర్య రూపమ్)',
    preamble: 'శుభే శోభనే ముహూర్తే ఆద్య బ్రహ్మణః ద్వితీయ పరార్ధే శ్వేతవరాహ కల్పే వైవస్వత మన్వంతరే అష్టావింశతితమే కలియుగే ప్రథమే పాదే జంబూద్వీపే భారతవర్షే భరతఖండే మేరోః దక్షిణే పార్శ్వే శకాబ్దే అస్మిన్ వర్తమానే వ్యావహారికే ప్రభవాది షష్టి సంవత్సరాణాం మధ్యే,',
    closingPre: 'ఏవంగుణ విశేషణ విశిష్టాయామ్ అస్యాం శుభతిథౌ, అస్మాకం సహ కుటుంబానాం క్షేమ స్థైర్య ధైర్య వీర్య విజయ ఆయుర్ ఆరోగ్య ఐశ్వర్యాభివృద్ధ్యర్థమ్, సమస్త మంగళావాప్త్యర్థమ్, సమస్త దురితోపశాంత్యర్థమ్, శ్రీ',
    closingPost: 'ప్రసాద సిద్ధ్యర్థమ్, ధ్యాన ఆవాహనాది షోడశోపచార పూజాం కరిష్యే.',
    labels: { samvatsara: 'సంవత్సరం', ayanam: 'అయనం', ritu: 'ఋతువు', masa: 'మాసం', paksha: 'పక్షం', tithi: 'తిథి', vasara: 'వారం', nakshatra: 'నక్షత్రం', subhayoga: 'శుభయోగ', subhakarana: 'శుభకరణ' },
    uttarayana: 'ఉత్తరాయణే',
    dakshinayana: 'దక్షిణాయనే',
    shukla: 'శుక్ల',
    krishna: 'కృష్ణ',
    suffixes: { samvatsara: 'నామ సంవత్సరే', ayanam: 'అయనే', ritu: 'ఋతౌ', masa: 'మాసే', paksha: 'పక్షే', tithi: 'శుభతిథౌ', vasara: 'వాసర యుక్తాయామ్', nakshatra: 'నక్షత్ర యుక్తాయామ్', subhayoga: 'శుభయోగ', subhakarana: 'శుభకరణ' },
  },
  bn: {
    badge: 'দৈনিক পূজা সংকল্প',
    title: 'আজকের সংকল্প মন্ত্র',
    smartaBtn: 'স্মার্ত / শৈব',
    vaishnavaBtn: 'বৈষ্ণব',
    deityPlaceholder: 'দেবতা (যেমন: গণেশ)',
    copy: 'কপি করুন',
    copied: 'কপি হয়েছে ✓',
    defaultDeity: 'ইষ্ট দেবতা',
    preethyarthamSmarta: 'শ্রীপরমেশ্বর প্রীত্যর্থম্',
    preethyarthamVaishnava: 'শ্রীমন্নারায়ণ প্রীত্যর্থম্ / ভগবৎ কৈঙ্কর্য রূপম্',
    opening: 'মমোপাত্ত সমস্ত দুরিতক্ষয়দ্বারা',
    vaishnavaHint: '(বৈষ্ণব সম্প্রদায়ে: শ্রীমন্নারায়ণ প্রীত্যর্থম্ / ভগবৎ কৈঙ্কর্য রূপম্)',
    preamble: 'শুভে শোভনে মুহূর্তে আদ্যা ব্রহ্মণঃ দ্বিতীয় পরার্ধে শ্বেতবরাহ কল্পে বৈবস্বত মন্বন্তরে অষ্টাবিংশতিতমে কলিযুগে প্রথমে পাদে জম্বুদ্বীপে ভারতবর্ষে ভরতখণ্ডে মেরোঃ দক্ষিণে পার্শ্বে শকাব্দে অস্মিন্ বর্তমানে ব্যাবহারিকে প্রভবাদি ষষ্টি সংবৎসরাণাং মধ্যে,',
    closingPre: 'এবং গুণ বিশেষণ বিশিষ্টায়াম্ অস্যাং শুভতিথৌ, অস্মাকং সহ কুটুম্বানাং ক্ষেম স্থৈর্য ধৈর্য বীর্য বিজয় আয়ুরারোগ্য ঐশ্বর্যাভিবৃদ্ধ্যর্থম্, সমস্ত মঙ্গলাবাপ্ত্যর্থম্, সমস্ত দুরিতোপশান্ত্যর্থম্, শ্রী',
    closingPost: 'প্রসাদ সিদ্ধ্যর্থম্, ধ্যান আবাহনাদি ষোড়শোপচার পূজাং করিষ্যে।',
    labels: { samvatsara: 'সংবৎসর', ayanam: 'অয়ন', ritu: 'ঋতু', masa: 'মাস', paksha: 'পক্ষ', tithi: 'তিথি', vasara: 'বার', nakshatra: 'নক্ষত্র', subhayoga: 'শুভযোগ', subhakarana: 'শুভকরণ' },
    uttarayana: 'উত্তরায়ণে',
    dakshinayana: 'দক্ষিণায়নে',
    shukla: 'শুক্ল',
    krishna: 'কৃষ্ণ',
    suffixes: { samvatsara: 'নাম সংবৎসরে', ayanam: 'অয়নে', ritu: 'ঋতৌ', masa: 'মাসে', paksha: 'পক্ষে', tithi: 'শুভতিথৌ', vasara: 'বাসর যুক্তায়াম্', nakshatra: 'নক্ষত্র যুক্তায়াম্', subhayoga: 'শুভযোগ', subhakarana: 'শুভকরণ' },
  },
};

function matchKey(raw, keys) {
  const s = String(raw || '').toLowerCase();
  return keys.find((k) => s.includes(k)) || '';
}

export function buildSankalpamData({
  panchang,
  selectedDate,
  tithiLocalized,
  nakshatraLocalized,
  yogaLocalized,
  karanaLocalized,
  lang = 'en',
  tradition = 'smarta',
  deity = '',
}) {
  if (!panchang) return null;
  const L = UI_TEXT[lang] || UI_TEXT.en;

  const [yrNum, moNum, daNum] = (selectedDate || '').split('-').map(Number);
  const effectiveYr = yrNum ? (moNum < 4 || (moNum === 4 && daNum < 14) ? yrNum - 1 : yrNum) : 2026;
  const samIdx = ((effectiveYr - 1987) % 60 + 60) % 60;
  const samObj = SAMVATSARAS[samIdx] || SAMVATSARAS[39];
  const samvatsara = (lang === 'ta' && panchang.tamilYear) ? panchang.tamilYear : (samObj[lang] || samObj.en);

  const ayanaRaw = String(panchang.astronomicalData?.ayana || '').toLowerCase();
  const ayanam = ayanaRaw.includes('uttar') ? L.uttarayana : L.dakshinayana;

  const rituRaw = String(panchang.astronomicalData?.ritu || '').toLowerCase();
  let rituKey = 'hemanta';
  if (rituRaw.includes('vasant')) rituKey = 'vasanta';
  else if (rituRaw.includes('grishma') || rituRaw.includes('summer')) rituKey = 'grishma';
  else if (rituRaw.includes('varsha') || rituRaw.includes('monsoon')) rituKey = 'varsha';
  else if (rituRaw.includes('sharad') || rituRaw.includes('autumn')) rituKey = 'sharad';
  else if (rituRaw.includes('shishira') || rituRaw.includes('pre-vernal')) rituKey = 'shishira';
  const ritu = RITUS[rituKey]?.[lang] || RITUS[rituKey]?.en;

  let monthIdx = 7; // Karthigai
  if (moNum && daNum) {
    const md = moNum * 100 + daNum;
    if (md >= 414 && md <= 514) monthIdx = 0;
    else if (md >= 515 && md <= 614) monthIdx = 1;
    else if (md >= 615 && md <= 716) monthIdx = 2;
    else if (md >= 717 && md <= 816) monthIdx = 3;
    else if (md >= 817 && md <= 916) monthIdx = 4;
    else if (md >= 917 && md <= 1017) monthIdx = 5;
    else if (md >= 1018 && md <= 1116) monthIdx = 6;
    else if (md >= 1117 && md <= 1215) monthIdx = 7;
    else if (md >= 1216 || md <= 113) monthIdx = 8;
    else if (md >= 114 && md <= 212) monthIdx = 9;
    else if (md >= 213 && md <= 313) monthIdx = 10;
    else monthIdx = 11;
  }
  const masa = (lang === 'ta' && panchang.tamilMonth) ? panchang.tamilMonth : (MONTHS[monthIdx]?.[lang] || MONTHS[monthIdx]?.en);

  const pakshaRaw = String(panchang.tithi?.paksha || '').toLowerCase();
  const paksha = pakshaRaw.includes('shukla') ? L.shukla : L.krishna;

  const tKey = matchKey(panchang.tithi?.name, Object.keys(TITHI_NAMES));
  const tithi = (tKey && TITHI_NAMES[tKey]?.[lang]) || tithiLocalized || TITHI_NAMES.pratipada[lang] || 'Pratipada';

  const parsedDate = selectedDate ? new Date(`${selectedDate}T00:00:00`) : new Date();
  const dow = Number.isNaN(parsedDate.getTime()) ? new Date().getDay() : parsedDate.getDay();
  const vasara = VASARA[dow]?.[lang] || VASARA[dow]?.en;

  const nakshatra = nakshatraLocalized || panchang.nakshatra?.name || 'Ashwini';
  const yoga = yogaLocalized || panchang.yoga?.name || 'Vishkambha';
  const karana = karanaLocalized || panchang.karana?.name || 'Bava';

  const deityText = (deity || '').trim() || L.defaultDeity;
  const preethyartham = tradition === 'vaishnava' ? L.preethyarthamVaishnava : L.preethyarthamSmarta;

  const pillars = [
    { key: 'samvatsara', label: L.labels.samvatsara, value: samvatsara, suffix: L.suffixes.samvatsara },
    { key: 'ayanam', label: L.labels.ayanam, value: ayanam, suffix: L.suffixes.ayanam },
    { key: 'ritu', label: L.labels.ritu, value: ritu, suffix: L.suffixes.ritu },
    { key: 'masa', label: L.labels.masa, value: masa, suffix: L.suffixes.masa },
    { key: 'paksha', label: L.labels.paksha, value: paksha, suffix: L.suffixes.paksha },
    { key: 'tithi', label: L.labels.tithi, value: tithi, suffix: L.suffixes.tithi },
    { key: 'vasara', label: L.labels.vasara, value: vasara, suffix: L.suffixes.vasara },
    { key: 'nakshatra', label: L.labels.nakshatra, value: nakshatra, suffix: L.suffixes.nakshatra },
    { key: 'subhayoga', label: L.labels.subhayoga, value: yoga, suffix: L.suffixes.subhayoga },
    { key: 'subhakarana', label: L.labels.subhakarana, value: karana, suffix: L.suffixes.subhakarana },
  ];

  const fullText = `${L.opening} ${preethyartham}\n${L.preamble}\n${pillars.map((p) => `• ${p.value} ${p.suffix},`).join('\n')}\n${L.closingPre} ${deityText} ${L.closingPost}`;

  return {
    ui: L,
    preethyartham,
    deityText,
    pillars,
    fullText,
  };
}
