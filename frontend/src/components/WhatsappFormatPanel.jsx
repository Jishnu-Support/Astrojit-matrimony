import React, { useState, useEffect, useRef } from 'react';
import {
  MessageCircle,
  Save,
  RotateCcw,
  CheckCircle2,
  Copy,
  Check,
  ExternalLink,
  Sparkles,
  Calendar,
  Sun,
  ShieldAlert,
  Star,
  Globe,
  Bold,
  Italic,
  Minus,
  Layers,
} from 'lucide-react';
import { API } from '../api';
import { useLang } from '../i18n';
import { renderLocalizedWhatsappTemplate } from '../utils/multiLangDict';

const LANGUAGES = [
  { id: 'en', label: 'English' },
  { id: 'ta', label: 'தமிழ்' },
  { id: 'kn', label: 'ಕನ್ನಡ' },
  { id: 'hi', label: 'हिन्दी' },
  { id: 'te', label: 'తెలుగు' },
  { id: 'bn', label: 'বাংলা' },
];

const FIELD_GROUPS = [
  {
    id: 'calendar',
    labels: {
      en: 'Calendar & Location',
      ta: 'நாட்காட்டி & இடம்',
      kn: 'ಕ್ಯಾಲೆಂಡರ್ ಮತ್ತು ಸ್ಥಳ',
      hi: 'कैलेंडर और स्थान',
      te: 'క్యాలెండర్ & ప్రదేశం',
      bn: 'পঞ্জিকা ও স্থান',
    },
    icon: Calendar,
    fields: [
      { key: '{{date}}', emoji: '📅', labels: { en: 'Date', ta: 'தேதி', kn: 'ದಿನಾಂಕ', hi: 'दिनांक', te: 'తేదీ', bn: 'তারিখ' } },
      { key: '{{tamilDate}}', emoji: '🗓️', labels: { en: 'Tamil Date', ta: 'தமிழ் தேதி', kn: 'ತಮಿಳು ದಿನಾಂಕ', hi: 'तमिल तिथि', te: 'తమిళ తేదీ', bn: 'তামিল তারিখ' } },
      { key: '{{city}}', emoji: '📍', labels: { en: 'City / Location', ta: 'இடம்', kn: 'ಸ್ಥಳ', hi: 'स्थान', te: 'నగరం', bn: 'স্থান' } },
      { key: '{{vaara}}', emoji: '☀️', labels: { en: 'Vaara (Weekday)', ta: 'கிழமை', kn: 'ವಾರ', hi: 'वार', te: 'వారం', bn: 'বার' } },
      { key: '{{vaaraLord}}', emoji: '🪐', labels: { en: 'Weekday Lord', ta: 'கிழமை அதிபதி', kn: 'ವಾರ ಅಧಿಪತಿ', hi: 'वार स्वामी', te: 'వారాధిపతి', bn: 'বার অধিপতি' } },
    ],
  },
  {
    id: 'pancha',
    labels: {
      en: 'Pancha Angas & Yoga',
      ta: 'பஞ்சாங்கம் & யோகம்',
      kn: 'ಪಂಚಾಂಗ ಮತ್ತು ಯೋಗ',
      hi: 'पंचांग और योग',
      te: 'పంచాంగం & యోగం',
      bn: 'পঞ্চাঙ্গ ও যোগ',
    },
    icon: Star,
    fields: [
      { key: '{{tithi}}', emoji: '🌕', labels: { en: 'Tithi', ta: 'திதி', kn: 'ತಿಥಿ', hi: 'तिथि', te: 'తిథి', bn: 'তিথি' } },
      { key: '{{tithiEnd}}', emoji: '⏳', labels: { en: 'Tithi End Time', ta: 'திதி முடிவு', kn: 'ತಿಥಿ ಅಂತ್ಯ', hi: 'तिथि समाप्ति', te: 'తిథి ముగింపు', bn: 'তিথি শেষ' } },
      { key: '{{paksha}}', emoji: '🌓', labels: { en: 'Paksha', ta: 'பக்ஷம்', kn: 'ಪಕ್ಷ', hi: 'पक्ष', te: 'పక్షం', bn: 'পক্ষ' } },
      { key: '{{nakshatra}}', emoji: '⭐', labels: { en: 'Nakshatra', ta: 'நட்சத்திரம்', kn: 'ನಕ್ಷತ್ರ', hi: 'नक्षत्र', te: 'నక్షత్రం', bn: 'নক্ষত্র' } },
      { key: '{{nakshatraEnd}}', emoji: '⏳', labels: { en: 'Nakshatra End Time', ta: 'நட்சத்திர முடிவு', kn: 'ನಕ್ಷತ್ರ ಅಂತ್ಯ', hi: 'नक्षत्र समाप्ति', te: 'నక్షత్ర ముగింపు', bn: 'নক্ষত্র শেষ' } },
      { key: '{{nakshatraLord}}', emoji: '✨', labels: { en: 'Nakshatra Lord', ta: 'நட்சத்திர அதிபதி', kn: 'ನಕ್ಷತ್ರ ಅಧಿಪತಿ', hi: 'नक्षत्र स्वामी', te: 'నక్షత్రాధిపతి', bn: 'নক্ষত্র অধিপতি' } },
      { key: '{{yoga}}', emoji: '🧘', labels: { en: 'Yogam', ta: 'யோகம்', kn: 'ಯೋಗ', hi: 'योग', te: 'యోగం', bn: 'যোগ' } },
      { key: '{{karana}}', emoji: '📿', labels: { en: 'Karanam', ta: 'கரணம்', kn: 'ಕರಣ', hi: 'करण', te: 'కరణం', bn: 'করণ' } },
      { key: '{{amirthathiYogam}}', emoji: '🪷', labels: { en: 'Amirthathi Yogam', ta: 'அமிர்தாதி யோகம்', kn: 'ಅಮೃತಾದಿ ಯೋಗ', hi: 'अमृतादि योग', te: 'అమృతాది యోగం', bn: 'অমৃতাদি যোগ' } },
      { key: '{{nokkuNaal}}', emoji: '🧭', labels: { en: 'Nokku Naal', ta: 'நோக்கு நாள்', kn: 'ನೋಕ್ಕು ನಾಳ್', hi: 'नोक्कु नाल', te: 'నోక్కు నాళ్', bn: 'নোক্কু নাল' } },
      { key: '{{soolam}}', emoji: '🔱', labels: { en: 'Soolam & Pariharam', ta: 'சூலம் & பரிகாரம்', kn: 'ಶೂಲ ಮತ್ತು ಪರಿಹಾರ', hi: 'दिशा शूल व उपाय', te: 'శూలం & పరిహారం', bn: 'শূল ও প্রতিকার' } },
    ],
  },
  {
    id: 'auspicious',
    labels: {
      en: 'Auspicious Timings',
      ta: 'சுப நேரங்கள்',
      kn: 'ಶುಭ ಸಮಯಗಳು',
      hi: 'शुभ समय',
      te: 'శుభ సమయాలు',
      bn: 'শুভ সময়',
    },
    icon: Sparkles,
    fields: [
      { key: '{{nallaNeramMorning}}', emoji: '✨', labels: { en: 'Nalla Neram (AM)', ta: 'காலை நல்ல நேரம்', kn: 'ಬೆಳಗಿನ ಒಳ್ಳೆಯ ಸಮಯ', hi: 'प्रातः शुभ समय', te: 'ఉదయం మంచి సమయం', bn: 'সকালের শুভ সময়' } },
      { key: '{{nallaNeramEvening}}', emoji: '✨', labels: { en: 'Nalla Neram (PM)', ta: 'மாலை நல்ல நேரம்', kn: 'ಸಂಜೆಯ ಒಳ್ಳೆಯ ಸಮಯ', hi: 'सायं शुभ समय', te: 'సాయంత్రం మంచి సమయం', bn: 'বিকেলের শুভ সময়' } },
      { key: '{{gowriMorning}}', emoji: '🌼', labels: { en: 'Gowri Nalla Neram (AM)', ta: 'கௌரி காலை நல்ல நேரம்', kn: 'ಗೌರಿ ಬೆಳಗಿನ ಸಮಯ', hi: 'गौरी प्रातः शुभ समय', te: 'గౌరీ ఉదయం శుభ సమయం', bn: 'গৌরী সকাল শুভ সময়' } },
      { key: '{{gowriEvening}}', emoji: '🌼', labels: { en: 'Gowri Nalla Neram (PM)', ta: 'கௌரி மாலை நல்ல நேரம்', kn: 'ಗೌರಿ ಸಂಜೆ ಸಮಯ', hi: 'गौरी सायं शुभ समय', te: 'గౌరీ సాయంత్రం శుభ సమయం', bn: 'গৌরী বিকেল শুভ সময়' } },
      { key: '{{abhijit}}', emoji: '🌟', labels: { en: 'Abhijit Muhurat', ta: 'அபிஜித் முகூர்த்தம்', kn: 'ಅಭಿಜಿತ್ ಮುಹೂರ್ತ', hi: 'अभिजीत मुहूर्त', te: 'అభిజిత్ ముహూర్తం', bn: 'অভিজিৎ মুহূর্ত' } },
      { key: '{{brahmaMuhurat}}', emoji: '🕉️', labels: { en: 'Brahma Muhurat', ta: 'பிரம்ம முகூர்த்தம்', kn: 'ಬ್ರಹ್ಮ ಮುಹೂರ್ತ', hi: 'ब्रह्म मुहूर्त', te: 'బ్రహ్మ ముహూర్తం', bn: 'ব্রহ্ম মুহূর্ত' } },
      { key: '{{amritKalam}}', emoji: '💫', labels: { en: 'Amrit Kalam', ta: 'அமிர்த காலம்', kn: 'ಅಮೃತ ಕಾಲ', hi: 'अमृत काल', te: 'అమృత కాలం', bn: 'অমৃত কাল' } },
    ],
  },
  {
    id: 'inauspicious',
    labels: {
      en: 'Inauspicious Timings',
      ta: 'தவிர்க்க வேண்டிய நேரங்கள்',
      kn: 'ಅಶುಭ ಸಮಯಗಳು',
      hi: 'अशुभ समय',
      te: 'అశుభ సమయాలు',
      bn: 'অশুভ সময়',
    },
    icon: ShieldAlert,
    fields: [
      { key: '{{rahu}}', emoji: '⚠️', labels: { en: 'Rahu Kalam', ta: 'இராகு காலம்', kn: 'ರಾಹು ಕಾಲ', hi: 'राहु काल', te: 'రాహు కాలం', bn: 'রাহু কাল' } },
      { key: '{{yamagandam}}', emoji: '⏱️', labels: { en: 'Yamagandam', ta: 'எமகண்டம்', kn: 'ಯಮಗಂಡ ಕಾಲ', hi: 'यमगंडम', te: 'యమగండం', bn: 'যমগণ্ডম' } },
      { key: '{{kuligai}}', emoji: '🕰️', labels: { en: 'Kuligai (Gulika)', ta: 'குளிகை', kn: 'ಗುಳಿಕ ಕಾಲ', hi: 'गुलिक काल', te: 'గుళిక కాలం', bn: 'গুলিক কাল' } },
    ],
  },
  {
    id: 'sunmoon',
    labels: {
      en: 'Sun, Moon & Link',
      ta: 'சூரியன், சந்திரன் & இணைப்பு',
      kn: 'ಸೂರ್ಯ, ಚಂದ್ರ ಮತ್ತು ಲಿಂಕ್',
      hi: 'सूर्य, चंद्र व लिंक',
      te: 'సూర్య, చంద్ర & లింక్',
      bn: 'সূর্য, চন্দ্র ও লিঙ্ক',
    },
    icon: Sun,
    fields: [
      { key: '{{sunrise}}', emoji: '🌅', labels: { en: 'Sunrise', ta: 'சூரியோதயம்', kn: 'ಸೂರ್ಯೋದಯ', hi: 'सूर्योदय', te: 'సూర్యోదయం', bn: 'সূর্যোদয়' } },
      { key: '{{sunset}}', emoji: '🌇', labels: { en: 'Sunset', ta: 'சூரியாஸ்தமனம்', kn: 'ಸೂರ್ಯಾಸ್ತ', hi: 'सूर्यास्त', te: 'సూర్యాస్తమయం', bn: 'সূর্যাস্ত' } },
      { key: '{{moonrise}}', emoji: '🌙', labels: { en: 'Moonrise', ta: 'சந்திரோதயம்', kn: 'ಚಂದ್ರೋದಯ', hi: 'चन्द्रोदय', te: 'చంద్రోదయం', bn: 'চন্দ্রোদয়' } },
      { key: '{{moonset}}', emoji: '🌚', labels: { en: 'Moonset', ta: 'சந்திராஸ்தமனம்', kn: 'ಚಂದ್ರಾಸ್ತ', hi: 'चन्द्रास्त', te: 'చంద్రాస్తమయం', bn: 'চন্দ্রাস্ত' } },
      { key: '{{url}}', emoji: '🌐', labels: { en: 'Website Link', ta: 'இணையதள முகவரி', kn: 'ವೆಬ್‌ಸೈಟ್ ಲಿಂಕ್', hi: 'वेबसाइट लिंक', te: 'వెబ్‌సైట్ లింక్', bn: 'ওয়েবসাইট লিঙ্ক' } },
    ],
  },
];

function buildPresets(lang) {
  const L = {
    en: {
      title: 'ASTROJIT DAILY VEDIC PANCHANGAM',
      fullTitle: 'ASTROJIT COMPLETE DAILY PANCHANGAM',
      greet: 'Shubh Prabhat — Astrojit Daily Dispatch',
      bless: '_May today bring you peace, clarity, and auspicious success in all your endeavors._',
      date: 'Date', tdate: 'Tamil Date', city: 'City', vaara: 'Vaara', lord: 'Lord',
      tithi: 'Tithi', ends: 'Ends', nak: 'Nakshatra', yoga: 'Yoga', karana: 'Karana',
      amir: 'Amirthathi Yogam', nokku: 'Nokku Naal', soolam: 'Soolam',
      ausp: 'Auspicious Timings', nallaAm: 'Nalla Neram (AM)', nallaPm: 'Nalla Neram (PM)',
      gowri: 'Gowri Nalla Neram', abhijit: 'Abhijit Muhurat', brahma: 'Brahma Muhurat',
      inausp: 'Inauspicious Timings', rahu: 'Rahu Kalam', yama: 'Yamagandam', kuli: 'Kuligai',
      sun: 'Sunrise', set: 'Sunset', footer: 'Live Panchangam & Horoscope',
    },
    ta: {
      title: 'ஆஸ்ட்ரோஜித் தினசரி வேத பஞ்சாங்கம்',
      fullTitle: 'ஆஸ்ட்ரோஜித் முழு தினசரி பஞ்சாங்கம்',
      greet: 'சுப காலை வணக்கம் — ஆஸ்ட்ரோஜித்',
      bless: '_இன்றைய நாள் உங்களுக்கு அமைதி, ஆரோக்கியம் மற்றும் அனைத்து சுப காரிய வெற்றியையும் தரட்டும்!_',
      date: 'தேதி', tdate: 'தமிழ் தேதி', city: 'இடம்', vaara: 'கிழமை', lord: 'அதிபதி',
      tithi: 'திதி', ends: 'முடிவு', nak: 'நட்சத்திரம்', yoga: 'யோகம்', karana: 'கரணம்',
      amir: 'அமிர்தாதி யோகம்', nokku: 'நோக்கு நாள்', soolam: 'சூலம்',
      ausp: 'சுப நேரங்கள்', nallaAm: 'காலை நல்ல நேரம்', nallaPm: 'மாலை நல்ல நேரம்',
      gowri: 'கௌரி நல்ல நேரம்', abhijit: 'அபிஜித் முகூர்த்தம்', brahma: 'பிரம்ம முகூர்த்தம்',
      inausp: 'தவிர்க்க வேண்டிய நேரங்கள்', rahu: 'இராகு காலம்', yama: 'எமகண்டம்', kuli: 'குளிகை',
      sun: 'சூரியோதயம்', set: 'சூரியாஸ்தமனம்', footer: 'நேரலை பஞ்சாங்கம் & ஜாதகம்',
    },
    kn: {
      title: 'ಆಸ್ಟ್ರೋಜಿತ್ ದೈನಂದಿನ ವೈದಿಕ ಪಂಚಾಂಗ',
      fullTitle: 'ಆಸ್ಟ್ರೋಜಿತ್ ಸಂಪೂರ್ಣ ದೈನಂದಿನ ಪಂಚಾಂಗ',
      greet: 'ಶುಭೋದಯ — ಆಸ್ಟ್ರೋಜಿತ್ ದೈನಂದಿನ ಪಂಚಾಂಗ',
      bless: '_ಇಂದಿನ ದಿನವು ನಿಮಗೆ ಸುಖ, ಶಾಂತಿ ಮತ್ತು ಸಮೃದ್ಧಿಯನ್ನು ತರಲಿ!_',
      date: 'ದಿನಾಂಕ', tdate: 'ತಮಿಳು ದಿನಾಂಕ', city: 'ಸ್ಥಳ', vaara: 'ವಾರ', lord: 'ಅಧಿಪತಿ',
      tithi: 'ತಿಥಿ', ends: 'ಅಂತ್ಯ', nak: 'ನಕ್ಷತ್ರ', yoga: 'ಯೋಗ', karana: 'ಕರಣ',
      amir: 'ಅಮೃತಾದಿ ಯೋಗ', nokku: 'ನೋಕ್ಕು ನಾಳ್', soolam: 'ಶೂಲ',
      ausp: 'ಶುಭ ಸಮಯಗಳು', nallaAm: 'ಬೆಳಗಿನ ಒಳ್ಳೆಯ ಸಮಯ', nallaPm: 'ಸಂಜೆಯ ಒಳ್ಳೆಯ ಸಮಯ',
      gowri: 'ಗೌರಿ ಶುಭ ಸಮಯ', abhijit: 'ಅಭಿಜಿತ್ ಮುಹೂರ್ತ', brahma: 'ಬ್ರಹ್ಮ ಮುಹೂರ್ತ',
      inausp: 'ಅಶುಭ ಸಮಯಗಳು', rahu: 'ರಾಹು ಕಾಲ', yama: 'ಯಮಗಂಡ ಕಾಲ', kuli: 'ಗುಳಿಕ ಕಾಲ',
      sun: 'ಸೂರ್ಯೋದಯ', set: 'ಸೂರ್ಯಾಸ್ತ', footer: 'ದೈನಂದಿನ ಪಂಚಾಂಗ & ಕುಂಡಲಿ',
    },
    hi: {
      title: 'एस्ट्रोजित दैनिक वैदिक पंचांग',
      fullTitle: 'एस्ट्रोजित संपूर्ण दैनिक पंचांग',
      greet: 'शुभ प्रभात — एस्ट्रोजित दैनिक पंचांग',
      bless: '_आपका दिन शुभ, समृद्ध एवं मंगलमय हो!_',
      date: 'दिनांक', tdate: 'तमिल तिथि', city: 'स्थान', vaara: 'वार', lord: 'स्वामी',
      tithi: 'तिथि', ends: 'समाप्ति', nak: 'नक्षत्र', yoga: 'योग', karana: 'करण',
      amir: 'अमृतादि योग', nokku: 'नोक्कु नाल', soolam: 'दिशा शूल',
      ausp: 'शुभ समय', nallaAm: 'प्रातः शुभ समय', nallaPm: 'सायं शुभ समय',
      gowri: 'गौरी शुभ समय', abhijit: 'अभिजीत मुहूर्त', brahma: 'ब्रह्म मुहूर्त',
      inausp: 'अशुभ समय', rahu: 'राहु काल', yama: 'यमगंडम', kuli: 'गुलिक काल',
      sun: 'सूर्योदय', set: 'सूर्यास्त', footer: 'दैनिक पंचांग एवं कुंडली',
    },
    te: {
      title: 'ఆస్ట్రోజిత్ రోజువారీ వైదిక పంచాంగం',
      fullTitle: 'ఆస్ట్రోజిత్ సంపూర్ణ రోజువారీ పంచాంగం',
      greet: 'శుభోదయం — ఆస్ట్రోజిత్ పంచాంగం',
      bless: '_ఈ రోజు మీకు సుఖశాంతులు మరియు సకల శుభాలు కలుగుగాక!_',
      date: 'తేదీ', tdate: 'తమిళ తేదీ', city: 'నగరం', vaara: 'వారం', lord: 'అధిపతి',
      tithi: 'తిథి', ends: 'ముగింపు', nak: 'నక్షత్రం', yoga: 'యోగం', karana: 'కరణం',
      amir: 'అమృతాది యోగం', nokku: 'నోక్కు నాళ్', soolam: 'శూలం',
      ausp: 'శుభ సమయాలు', nallaAm: 'ఉదయం మంచి సమయం', nallaPm: 'సాయంత్రం మంచి సమయం',
      gowri: 'గౌరీ శుభ సమయం', abhijit: 'అభిజిత్ ముహూర్తం', brahma: 'బ్రహ్మ ముహూర్తం',
      inausp: 'అశుభ సమయాలు', rahu: 'రాహు కాలం', yama: 'యమగండం', kuli: 'గుళిక కాలం',
      sun: 'సూర్యోదయం', set: 'సూర్యాస్తమయం', footer: 'ప్రత్యక్ష పంచాంగం & కుండలి',
    },
    bn: {
      title: 'অ্যাস্ট্রোজিত দৈনিক বৈদিক পঞ্জিকা',
      fullTitle: 'অ্যাস্ট্রোজিত সম্পূর্ণ দৈনিক পঞ্জিকা',
      greet: 'সুপ্রভাত — অ্যাস্ট্রোজিত দৈনিক পঞ্জিকা',
      bless: '_আপনার দিনটি শুভ, শান্তিময় ও কল্যাণময় হোক!_',
      date: 'তারিখ', tdate: 'তামিল তারিখ', city: 'স্থান', vaara: 'বার', lord: 'অধিপতি',
      tithi: 'তিথি', ends: 'শেষ', nak: 'নক্ষত্র', yoga: 'যোগ', karana: 'করণ',
      amir: 'অমৃতাদি যোগ', nokku: 'নোক্কু নাল', soolam: 'শূল',
      ausp: 'শুভ সময়', nallaAm: 'সকালের শুভ সময়', nallaPm: 'বিকেলের শুভ সময়',
      gowri: 'গৌরী শুভ সময়', abhijit: 'অভিজিৎ মুহূর্ত', brahma: 'ব্রহ্ম মুহূর্ত',
      inausp: 'অশুভ সময়', rahu: 'রাহু কাল', yama: 'যমগণ্ডম', kuli: 'গুলিক কাল',
      sun: 'সূর্যোদয়', set: 'সূর্যাস্ত', footer: 'লাইভ পঞ্জিকা ও কুষ্ঠি',
    },
  };
  const d = L[lang] || L.en;

  return [
    {
      id: 'compact',
      name: 'Compact',
      desc: 'Short & clean daily summary',
      template: `🌟 *${d.title}*\n📅 ${d.date}: {{date}}\n☀️ ${d.vaara}: {{vaara}}\n🌕 ${d.tithi}: {{tithi}}\n⭐ ${d.nak}: {{nakshatra}}\n✨ ${d.abhijit}: {{abhijit}}\n⚠️ ${d.rahu}: {{rahu}}\n🌐 {{url}}`,
    },
    {
      id: 'standard',
      name: 'Standard Pro',
      desc: 'Structured with bold headers',
      template: `🌟 *${d.title}* 🌟\n──────────────\n📅 *${d.date}:* {{date}} ({{tamilDate}})\n📍 *${d.city}:* {{city}}\n☀️ *${d.vaara}:* {{vaara}}\n🌕 *${d.tithi}:* {{tithi}} (${d.ends}: {{tithiEnd}})\n⭐ *${d.nak}:* {{nakshatra}} (${d.ends}: {{nakshatraEnd}})\n🧘 *${d.yoga}:* {{yoga}} | *${d.karana}:* {{karana}}\n\n✨ *${d.ausp}*\n• ${d.nallaAm}: {{nallaNeramMorning}}\n• ${d.nallaPm}: {{nallaNeramEvening}}\n• ${d.abhijit}: {{abhijit}}\n\n⚠️ *${d.inausp}*\n• ${d.rahu}: {{rahu}}\n• ${d.yama}: {{yamagandam}}\n• ${d.kuli}: {{kuligai}}\n──────────────\n🌐 *${d.footer}:* {{url}}`,
    },
    {
      id: 'full',
      name: 'Full Panchangam',
      desc: 'All Daily Panchangam titles',
      template: `🕉️ *${d.fullTitle}* 🕉️\n──────────────\n📅 *${d.date}:* {{date}}\n🗓️ *${d.tdate}:* {{tamilDate}}\n📍 *${d.city}:* {{city}}\n☀️ *${d.vaara}:* {{vaara}} (${d.lord}: {{vaaraLord}})\n\n🌕 ${d.tithi}: {{tithi}} ({{paksha}}) | ${d.ends}: {{tithiEnd}}\n⭐ ${d.nak}: {{nakshatra}} (${d.lord}: {{nakshatraLord}}) | ${d.ends}: {{nakshatraEnd}}\n🧘 ${d.yoga}: {{yoga}} | 📿 ${d.karana}: {{karana}}\n🪷 ${d.amir}: {{amirthathiYogam}}\n🧭 ${d.nokku}: {{nokkuNaal}}\n🔱 ${d.soolam}: {{soolam}}\n\n*${d.ausp}*\n✨ ${d.nallaAm}: {{nallaNeramMorning}}\n✨ ${d.nallaPm}: {{nallaNeramEvening}}\n🌼 ${d.gowri}: {{gowriMorning}} | {{gowriEvening}}\n🌟 ${d.abhijit}: {{abhijit}}\n🕉️ ${d.brahma}: {{brahmaMuhurat}}\n\n*${d.inausp}*\n⚠️ ${d.rahu}: {{rahu}}\n⏱️ ${d.yama}: {{yamagandam}}\n🕰️ ${d.kuli}: {{kuligai}}\n\n🌅 ${d.sun}: {{sunrise}} | 🌇 ${d.set}: {{sunset}}\n──────────────\n🌐 {{url}}`,
    },
    {
      id: 'blessing',
      name: 'Devotional Card',
      desc: 'Warm morning blessing + timings',
      template: `🙏 *${d.greet}* 🙏\n\n📅 {{date}} | {{tamilDate}}\n🌕 *${d.tithi}:* {{tithi}} | ⭐ *${d.nak}:* {{nakshatra}}\n✨ *${d.nallaAm}:* {{nallaNeramMorning}}\n⚠️ *${d.rahu}:* {{rahu}}\n\n${d.bless}\n\n🌐 {{url}}`,
    },
  ];
}

function renderTemplateText(tpl, panchang, lang) {
  const isTa = lang === 'ta';
  const map = {
    '{{date}}': panchang?.formattedDate || 'Thursday, December 10, 2026',
    '{{tamilDate}}': isTa
      ? panchang?.tamilDate?.fullTa || panchang?.tamilDate?.fullEn || 'பராபவ · கார்த்திகை 24'
      : panchang?.tamilDate?.fullEn || 'Parabhava · Karthigai 24',
    '{{city}}': panchang?.city || 'Chennai',
    '{{vaara}}': panchang?.vaar?.name || panchang?.weekday?.name || 'Guruvara (Thursday)',
    '{{vaaraLord}}': panchang?.vaar?.lord || panchang?.weekday?.lord || 'Jupiter',
    '{{tithi}}': panchang?.tithi?.name || 'Prathama (Shukla)',
    '{{tithiEnd}}': panchang?.tithi?.endTime || '08:46 AM',
    '{{paksha}}': panchang?.tithi?.paksha || 'Shukla Paksha',
    '{{nakshatra}}': panchang?.nakshatra?.name || 'Mula',
    '{{nakshatraEnd}}': panchang?.nakshatra?.endTime || '11:58 PM',
    '{{nakshatraLord}}': panchang?.nakshatra?.lord || 'Ketu',
    '{{yoga}}': panchang?.yoga?.name || 'Shula',
    '{{karana}}': panchang?.karana?.name || 'Bava',
    '{{amirthathiYogam}}': isTa
      ? panchang?.amirthathiYogam?.ta || panchang?.amirthathiYogam?.en || 'அமிர்த யோகம்'
      : panchang?.amirthathiYogam?.en || 'Amirtha Yogam',
    '{{nokkuNaal}}': isTa
      ? panchang?.nokkuNaal?.ta || panchang?.nokkuNaal?.en || 'கீழ் நோக்கு நாள்'
      : panchang?.nokkuNaal?.en || 'Keel Nokku Naal',
    '{{soolam}}': isTa
      ? panchang?.soolam?.labelTa || panchang?.soolam?.labelEn || 'தெற்கு (பரிகாரம்: நல்லெண்ணெய்)'
      : panchang?.soolam?.labelEn || 'South (Remedy: Sesame Oil)',
    '{{nallaNeramMorning}}': panchang?.nallaNeram?.morning || '10:45 AM - 11:45 AM',
    '{{nallaNeramEvening}}': panchang?.nallaNeram?.evening || '12:15 PM - 01:15 PM',
    '{{gowriMorning}}': panchang?.gowriNallaNeram?.morning || '12:15 PM - 01:15 PM',
    '{{gowriEvening}}': panchang?.gowriNallaNeram?.evening || '06:30 PM - 07:30 PM',
    '{{abhijit}}': panchang?.timings?.abhijitMuhurat || '11:45 AM - 12:30 PM',
    '{{brahmaMuhurat}}': panchang?.timings?.brahmaMuhurat || '04:48 AM - 05:36 AM',
    '{{amritKalam}}': panchang?.timings?.amritKalam || '07:15 AM - 08:50 AM',
    '{{rahu}}': panchang?.timings?.rahuKalam || panchang?.rahuKalam || '01:33 PM - 02:58 PM',
    '{{yamagandam}}': panchang?.timings?.yamagandam || panchang?.yamagandam || '06:24 AM - 07:49 AM',
    '{{kuligai}}': panchang?.timings?.gulikaKalam || panchang?.gulikaKalam || '09:15 AM - 10:40 AM',
    '{{sunrise}}': panchang?.sunMoonTimes?.sunrise || '06:24 AM',
    '{{sunset}}': panchang?.sunMoonTimes?.sunset || '05:52 PM',
    '{{moonrise}}': panchang?.sunMoonTimes?.moonrise || '07:10 AM',
    '{{moonset}}': panchang?.sunMoonTimes?.moonset || '06:45 PM',
    '{{url}}': 'https://astrojit.co.in/',
  };
  let out = String(tpl || '');
  for (const [k, v] of Object.entries(map)) {
    out = out.split(k).join(v);
  }
  return out;
}

function FormattedWhatsAppLine({ line }) {
  const tokens = line.split(/(\*[^*]+\*|_[^_]+_|https?:\/\/[^\s]+)/g);
  return (
    <>
      {tokens.map((tok, i) => {
        if (tok.startsWith('*') && tok.endsWith('*') && tok.length > 2) {
          return (
            <strong key={i} className="font-bold text-slate-900 dark:text-white">
              {tok.slice(1, -1)}
            </strong>
          );
        }
        if (tok.startsWith('_') && tok.endsWith('_') && tok.length > 2) {
          return (
            <em key={i} className="italic text-slate-700 dark:text-stone-300">
              {tok.slice(1, -1)}
            </em>
          );
        }
        if (/^https?:\/\//.test(tok)) {
          return (
            <span key={i} className="text-sky-600 dark:text-sky-400 underline break-all">
              {tok}
            </span>
          );
        }
        return <React.Fragment key={i}>{tok}</React.Fragment>;
      })}
    </>
  );
}

export default function WhatsappFormatPanel() {
  const { lang: appLang } = useLang();
  const [waTemplates, setWaTemplates] = useState(null);
  const [livePanchang, setLivePanchang] = useState(null);
  const [waLang, setWaLang] = useState(appLang || 'en');
  const [activeGroup, setActiveGroup] = useState('calendar');
  const [waSaving, setWaSaving] = useState(false);
  const [waSavedMsg, setWaSavedMsg] = useState('');
  const [copied, setCopied] = useState(false);
  const [loading, setLoading] = useState(true);
  const textareaRef = useRef(null);

  useEffect(() => {
    if (appLang && LANGUAGES.some((l) => l.id === appLang)) {
      setWaLang(appLang);
    }
  }, [appLang]);

  useEffect(() => {
    Promise.all([
      API.getWhatsappTemplate().catch(() => null),
      API.getPanchangam().catch(() => null),
    ])
      .then(([tplRes, panchangRes]) => {
        if (tplRes?.templates) setWaTemplates(tplRes.templates);
        if (panchangRes) setLivePanchang(panchangRes);
      })
      .finally(() => setLoading(false));
  }, []);

  const currentTpl = waTemplates?.[waLang] || '';
  const renderedPreview = renderLocalizedWhatsappTemplate(currentTpl, livePanchang, waLang);
  const presets = buildPresets(waLang);

  const updateCurrentTpl = (val) => {
    setWaTemplates((prev) => ({ ...(prev || {}), [waLang]: val }));
  };

  const toggleFieldInTemplate = (field) => {
    const label = field.labels?.[waLang] || field.labels?.en || '';
    if (currentTpl.includes(field.key)) {
      const nextLines = currentTpl
        .split('\n')
        .filter((ln) => !ln.includes(field.key));
      updateCurrentTpl(nextLines.join('\n'));
    } else {
      const lineToAdd =
        field.key === '{{url}}'
          ? `🌐 {{url}}`
          : `${field.emoji} *${label}:* ${field.key}`;
      const next = currentTpl.trim() ? `${currentTpl.trimEnd()}\n${lineToAdd}` : lineToAdd;
      updateCurrentTpl(next);
    }
  };

  const wrapSelection = (wrapper) => {
    const el = textareaRef.current;
    if (!el) return;
    const start = el.selectionStart;
    const end = el.selectionEnd;
    const selected = currentTpl.slice(start, end) || 'Text';
    const next = currentTpl.slice(0, start) + wrapper + selected + wrapper + currentTpl.slice(end);
    updateCurrentTpl(next);
    setTimeout(() => {
      el.focus();
      el.setSelectionRange(start + wrapper.length, start + wrapper.length + selected.length);
    }, 10);
  };

  const insertAtCursor = (snippet) => {
    const el = textareaRef.current;
    if (!el) {
      updateCurrentTpl(currentTpl + snippet);
      return;
    }
    const start = el.selectionStart;
    const end = el.selectionEnd;
    const next = currentTpl.slice(0, start) + snippet + currentTpl.slice(end);
    updateCurrentTpl(next);
    setTimeout(() => {
      el.focus();
      el.setSelectionRange(start + snippet.length, start + snippet.length);
    }, 10);
  };

  const handleSave = async () => {
    if (!waTemplates) return;
    setWaSaving(true);
    setWaSavedMsg('');
    try {
      const res = await API.updateWhatsappTemplate({ templates: waTemplates });
      if (res?.templates) setWaTemplates(res.templates);
      setWaSavedMsg('Saved! All Daily Panchangam WhatsApp shares now use this format.');
      setTimeout(() => setWaSavedMsg(''), 4000);
    } catch (err) {
      alert(err.message || 'Failed to save WhatsApp template');
    } finally {
      setWaSaving(false);
    }
  };

  const handleReset = async () => {
    if (!window.confirm('Reset all WhatsApp Panchangam templates back to default?')) return;
    setWaSaving(true);
    try {
      const res = await API.updateWhatsappTemplate({ reset: true });
      if (res?.templates) setWaTemplates(res.templates);
      setWaSavedMsg('Templates reset to default.');
      setTimeout(() => setWaSavedMsg(''), 3000);
    } catch (err) {
      alert(err.message || 'Failed to reset WhatsApp template');
    } finally {
      setWaSaving(false);
    }
  };

  const handleCopyPreview = () => {
    navigator.clipboard.writeText(renderedPreview);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleTestWhatsApp = () => {
    window.open(`https://api.whatsapp.com/send?text=${encodeURIComponent(renderedPreview)}`, '_blank');
  };

  if (loading || !waTemplates) {
    return (
      <div className="bg-white dark:bg-[#1E1815] border border-slate-200 dark:border-stone-700 rounded-2xl p-8 text-center text-xs text-slate-500">
        Loading WhatsApp Format Studio...
      </div>
    );
  }

  const activeGroupObj = FIELD_GROUPS.find((g) => g.id === activeGroup) || FIELD_GROUPS[0];
  const includedCount = FIELD_GROUPS.flatMap((g) => g.fields).filter((f) => currentTpl.includes(f.key)).length;
  const activeLangLabel = LANGUAGES.find((l) => l.id === waLang)?.label || waLang.toUpperCase();

  return (
    <div className="space-y-4 text-xs">
      {/* 1. HEADER & LANGUAGE BAR */}
      <div className="bg-white dark:bg-[#1E1815] border border-slate-200 dark:border-stone-700 rounded-2xl p-4 sm:p-5 shadow-xs space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-100 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-400 flex items-center justify-center shrink-0">
              <MessageCircle className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-black text-slate-900 dark:text-stone-100">
                WhatsApp Daily Panchangam Format Studio
              </h2>
              <p className="text-xs text-slate-500 dark:text-stone-400">
                Choose a language &amp; layout preset, toggle any Daily Panchangam title, and preview live with today&apos;s calculations.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {LANGUAGES.map((l) => (
              <button
                key={l.id}
                type="button"
                onClick={() => setWaLang(l.id)}
                className={`px-3 py-1.5 rounded-lg text-[11px] font-bold transition-all cursor-pointer ${
                  waLang === l.id
                    ? 'bg-emerald-600 text-white shadow-xs'
                    : 'bg-slate-100 dark:bg-stone-800 text-slate-600 dark:text-stone-300 hover:bg-emerald-50 dark:hover:bg-stone-700'
                }`}
              >
                {l.label}
              </button>
            ))}
          </div>
        </div>

        {/* 2. QUICK FORMAT PRESETS */}
        <div className="pt-3 border-t border-slate-100 dark:border-stone-800 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500 dark:text-stone-400 flex items-center gap-1.5">
              <Layers className="w-3.5 h-3.5 text-emerald-600" />
              <span>1-Click Format Presets ({activeLangLabel})</span>
            </span>
            <span className="text-[11px] font-bold text-emerald-700 dark:text-emerald-400">
              {includedCount} Daily Panchangam fields linked
            </span>
          </div>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
            {presets.map((preset) => (
              <button
                key={preset.id}
                type="button"
                onClick={() => updateCurrentTpl(preset.template)}
                className="text-left p-3 rounded-xl border border-slate-200 dark:border-stone-700 bg-slate-50/70 dark:bg-stone-900/60 hover:border-emerald-400 dark:hover:border-emerald-600 hover:bg-emerald-50/40 dark:hover:bg-emerald-950/20 transition-all cursor-pointer group"
              >
                <div className="font-extrabold text-slate-900 dark:text-stone-100 group-hover:text-emerald-700 dark:group-hover:text-emerald-400">
                  {preset.name}
                </div>
                <div className="text-[11px] text-slate-500 dark:text-stone-400 mt-0.5">
                  {preset.desc}
                </div>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* 3. GROUPED DAILY PANCHANGAM TITLES TOGGLE BUILDER */}
      <div className="bg-white dark:bg-[#1E1815] border border-slate-200 dark:border-stone-700 rounded-2xl p-4 sm:p-5 shadow-xs space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-xs sm:text-sm font-black text-slate-900 dark:text-stone-100">
              Daily Panchangam Titles — {activeLangLabel} (Click to Add / Remove)
            </h3>
            <p className="text-[11px] text-slate-500 dark:text-stone-400">
              Every Daily Panchangam section is linked directly to live Thirukanitha calculations.
            </p>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {FIELD_GROUPS.map((g) => {
              const Icon = g.icon;
              const active = activeGroup === g.id;
              const count = g.fields.filter((f) => currentTpl.includes(f.key)).length;
              return (
                <button
                  key={g.id}
                  type="button"
                  onClick={() => setActiveGroup(g.id)}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[11px] font-bold transition-all cursor-pointer ${
                    active
                      ? 'bg-slate-900 dark:bg-emerald-600 text-white shadow-xs'
                      : 'bg-slate-100 dark:bg-stone-800 text-slate-600 dark:text-stone-300 hover:bg-slate-200 dark:hover:bg-stone-700'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{g.labels?.[waLang] || g.labels?.en}</span>
                  {count > 0 && (
                    <span className={`px-1.5 py-0.2 rounded-full text-[10px] ${active ? 'bg-white/20 text-white' : 'bg-emerald-100 dark:bg-emerald-900/60 text-emerald-800 dark:text-emerald-300'}`}>
                      {count}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex flex-wrap gap-2 pt-1">
          {activeGroupObj.fields.map((field) => {
            const isIncluded = currentTpl.includes(field.key);
            const label = field.labels?.[waLang] || field.labels?.en;
            return (
              <button
                key={field.key}
                type="button"
                onClick={() => toggleFieldInTemplate(field)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-bold transition-all cursor-pointer ${
                  isIncluded
                    ? 'bg-emerald-50 dark:bg-emerald-950/50 border-emerald-400 dark:border-emerald-600 text-emerald-900 dark:text-emerald-200 shadow-2xs'
                    : 'bg-white dark:bg-stone-900 border-slate-200 dark:border-stone-700 text-slate-700 dark:text-stone-300 hover:border-emerald-300 hover:bg-emerald-50/30'
                }`}
              >
                <span className={`w-4 h-4 rounded-md flex items-center justify-center text-[10px] font-black ${
                  isIncluded
                    ? 'bg-emerald-600 text-white'
                    : 'bg-slate-100 dark:bg-stone-800 text-slate-400'
                }`}>
                  {isIncluded ? '✓' : '+'}
                </span>
                <span>{field.emoji}</span>
                <span>{label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* 4. SPLIT EDITOR & LIVE WHATSAPP CHAT PREVIEW */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Left: Template Editor + Formatting Toolbar */}
        <div className="bg-white dark:bg-[#1E1815] border border-slate-200 dark:border-stone-700 rounded-2xl p-4 shadow-xs flex flex-col justify-between space-y-3">
          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-black text-slate-900 dark:text-stone-100">
                Message Editor ({activeLangLabel})
              </span>
              <div className="flex flex-wrap items-center gap-1">
                <button
                  type="button"
                  onClick={() => wrapSelection('*')}
                  title="Bold (*text*)"
                  className="px-2 py-1 rounded-lg bg-slate-100 dark:bg-stone-800 hover:bg-slate-200 dark:hover:bg-stone-700 text-slate-700 dark:text-stone-200 font-bold flex items-center gap-1 cursor-pointer"
                >
                  <Bold className="w-3.5 h-3.5" />
                  <span className="text-[10px]">Bold</span>
                </button>
                <button
                  type="button"
                  onClick={() => wrapSelection('_')}
                  title="Italic (_text_)"
                  className="px-2 py-1 rounded-lg bg-slate-100 dark:bg-stone-800 hover:bg-slate-200 dark:hover:bg-stone-700 text-slate-700 dark:text-stone-200 font-bold flex items-center gap-1 cursor-pointer"
                >
                  <Italic className="w-3.5 h-3.5" />
                  <span className="text-[10px]">Italic</span>
                </button>
                <button
                  type="button"
                  onClick={() => insertAtCursor('\n──────────────\n')}
                  title="Insert Divider Line"
                  className="px-2 py-1 rounded-lg bg-slate-100 dark:bg-stone-800 hover:bg-slate-200 dark:hover:bg-stone-700 text-slate-700 dark:text-stone-200 font-bold flex items-center gap-1 cursor-pointer"
                >
                  <Minus className="w-3.5 h-3.5" />
                  <span className="text-[10px]">Divider</span>
                </button>
                <button
                  type="button"
                  onClick={() => insertAtCursor('https://astrojit.co.in/')}
                  title="Insert Astrojit Website URL"
                  className="px-2 py-1 rounded-lg bg-slate-100 dark:bg-stone-800 hover:bg-slate-200 dark:hover:bg-stone-700 text-slate-700 dark:text-stone-200 font-bold flex items-center gap-1 cursor-pointer"
                >
                  <Globe className="w-3.5 h-3.5" />
                  <span className="text-[10px]">URL</span>
                </button>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-1">
              <span className="text-[10px] font-bold text-slate-400 mr-1">Emojis:</span>
              {['🌟', '🕉️', '🙏', '📅', '🌕', '⭐', '✨', '⚠️', '🌅', '🔱', '🌐'].map((em) => (
                <button
                  key={em}
                  type="button"
                  onClick={() => insertAtCursor(em)}
                  className="w-6 h-6 rounded-md hover:bg-slate-100 dark:hover:bg-stone-800 flex items-center justify-center text-sm cursor-pointer"
                >
                  {em}
                </button>
              ))}
            </div>

            <textarea
              ref={textareaRef}
              rows={13}
              value={currentTpl}
              onChange={(e) => updateCurrentTpl(e.target.value)}
              placeholder="Write or build your WhatsApp Daily Panchangam format..."
              className="w-full px-3.5 py-3 rounded-xl border border-slate-200 dark:border-stone-700 bg-slate-50 dark:bg-stone-900 font-mono text-xs text-slate-800 dark:text-stone-100 leading-relaxed focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100 dark:border-stone-800">
            <div className="text-xs font-bold text-emerald-700 dark:text-emerald-400">
              {waSavedMsg ? (
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>{waSavedMsg}</span>
                </span>
              ) : (
                <span className="text-[11px] font-normal text-slate-400">
                  {currentTpl.length} characters
                </span>
              )}
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleReset}
                disabled={waSaving}
                className="px-3 py-2 rounded-xl border border-slate-200 dark:border-stone-700 bg-slate-50 dark:bg-stone-900 hover:bg-slate-100 text-slate-700 dark:text-stone-300 font-bold flex items-center gap-1.5 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reset</span>
              </button>
              <button
                type="button"
                onClick={handleSave}
                disabled={waSaving}
                className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-black flex items-center gap-1.5 cursor-pointer shadow-xs"
              >
                <Save className="w-3.5 h-3.5" />
                <span>{waSaving ? 'Saving...' : 'Save Format'}</span>
              </button>
            </div>
          </div>
        </div>

        {/* Right: Authentic Live WhatsApp Preview */}
        <div className="bg-white dark:bg-[#1E1815] border border-slate-200 dark:border-stone-700 rounded-2xl p-4 shadow-xs flex flex-col justify-between space-y-3">
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-black text-slate-900 dark:text-stone-100 flex items-center gap-1.5">
                <MessageCircle className="w-4 h-4 text-emerald-600" />
                <span>Live WhatsApp Preview ({activeLangLabel})</span>
              </span>
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300">
                Live Data
              </span>
            </div>

            <div className="rounded-2xl bg-[#E7F6EC] dark:bg-[#0B141A] border border-emerald-200/80 dark:border-stone-800 p-4 min-h-[300px] max-h-[380px] overflow-y-auto">
              <div className="bg-white dark:bg-[#005C4B] rounded-2xl rounded-tl-none p-3.5 shadow-sm border border-emerald-100 dark:border-emerald-900/40 max-w-[95%] space-y-1">
                <div className="text-xs text-slate-800 dark:text-stone-100 leading-relaxed whitespace-pre-wrap font-sans">
                  {renderedPreview.split('\n').map((line, idx) => (
                    <div key={idx} className={line === '' ? 'h-2' : ''}>
                      <FormattedWhatsAppLine line={line} />
                    </div>
                  ))}
                </div>
                <div className="flex items-center justify-end gap-1 pt-1 text-[10px] text-slate-400 dark:text-emerald-200/70">
                  <span>{new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                  <span className="text-sky-500 font-bold">✓✓</span>
                </div>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-end gap-2 pt-2 border-t border-slate-100 dark:border-stone-800">
            <button
              type="button"
              onClick={handleCopyPreview}
              className="px-3.5 py-2 rounded-xl border border-slate-200 dark:border-stone-700 bg-slate-50 dark:bg-stone-900 hover:bg-slate-100 text-slate-700 dark:text-stone-200 font-bold flex items-center gap-1.5 cursor-pointer"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copied ? 'Copied!' : 'Copy Preview'}</span>
            </button>
            <button
              type="button"
              onClick={handleTestWhatsApp}
              className="px-4 py-2 rounded-xl bg-[#25D366] hover:bg-[#1EBE5D] text-white font-black flex items-center gap-1.5 cursor-pointer shadow-xs"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              <span>Test in WhatsApp</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
