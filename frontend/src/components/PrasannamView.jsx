import React, { useState, useMemo } from 'react';
import TabDisclaimer from './TabDisclaimer';
import {
  Compass,
  Clock,
  Sparkles,
  Printer,
  RefreshCw,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  Lock,
} from 'lucide-react';
import { useLang } from '../i18n';
import { SHORT_PLANET_KN, SHORT_RASI_KN } from '../utils/kannadaVedicLabels';
import { useAuth } from '../context/AuthContext';
import { API } from '../api';
import { calculateThirukanithaHoroscope, RASHIS, NAKSHATRAS } from '../utils/thirukanithaEngine';
import { lookupCoordinates } from '../data/geoCoordinates';
import LocationHierarchyInput from './LocationHierarchyInput';
import { getInitialLetterhead, StandardPrintLetterhead } from './LetterheadBrandingModal';
import { printElementById } from '../utils/printHelper';
import { NAKSHATRA_LIST, computeTaraBalam } from '../utils/taraChandrabalam';

const SOUTH_INDIAN_GRID = [
  { row: 0, col: 0, rasi: 11, ta: 'மீனம்', en: 'Pis' },
  { row: 0, col: 1, rasi: 0, ta: 'மேஷம்', en: 'Ari' },
  { row: 0, col: 2, rasi: 1, ta: 'ரிஷபம்', en: 'Tau' },
  { row: 0, col: 3, rasi: 2, ta: 'மிதுனம்', en: 'Gem' },
  { row: 1, col: 3, rasi: 3, ta: 'கடகம்', en: 'Can' },
  { row: 2, col: 3, rasi: 4, ta: 'சிம்மம்', en: 'Leo' },
  { row: 3, col: 3, rasi: 5, ta: 'கன்னி', en: 'Vir' },
  { row: 3, col: 2, rasi: 6, ta: 'துலாம்', en: 'Lib' },
  { row: 3, col: 1, rasi: 7, ta: 'விருச்சிகம்', en: 'Sco' },
  { row: 3, col: 0, rasi: 8, ta: 'தனுசு', en: 'Sag' },
  { row: 2, col: 0, rasi: 9, ta: 'மகரம்', en: 'Cap' },
  { row: 1, col: 0, rasi: 10, ta: 'கும்பம்', en: 'Aqu' },
];

const SHORT_TA = { lagna: 'உதயம்', sun: 'சூரி', moon: 'சந்', mars: 'செவ்', mercury: 'புத', jupiter: 'குரு', venus: 'சுக்', saturn: 'சனி', rahu: 'ராகு', ketu: 'கேது', mandi: 'மாந்தி' };
const SHORT_EN = { lagna: 'Uday', sun: 'Sun', moon: 'Moo', mars: 'Mar', mercury: 'Mer', jupiter: 'Jup', venus: 'Ven', saturn: 'Sat', rahu: 'Rah', ketu: 'Ket', mandi: 'Man' };

const HORA_SEQUENCE = [
  { en: 'Sun', ta: 'சூரிய ஹோரை' },
  { en: 'Venus', ta: 'சுக்கிர ஹோரை' },
  { en: 'Mercury', ta: 'புத ஹோரை' },
  { en: 'Moon', ta: 'சந்திர ஹோரை' },
  { en: 'Saturn', ta: 'சனி ஹோரை' },
  { en: 'Jupiter', ta: 'குரு ஹோரை' },
  { en: 'Mars', ta: 'செவ்வாய் ஹோரை' },
];

const WEEKDAY_HORA_START = [0, 3, 6, 2, 5, 1, 4]; // Sun, Mon, Tue, Wed, Thu, Fri, Sat -> index in HORA_SEQUENCE

// Jamakol 8-Jama Planetary Sequence (Day & Night)
const JAMAKOL_GRAHAS = [
  { id: 'sun', en: 'Sun', ta: 'சூரி' },
  { id: 'moon', en: 'Moo', ta: 'சந்' },
  { id: 'mars', en: 'Mar', ta: 'செவ்' },
  { id: 'mercury', en: 'Mer', ta: 'புத' },
  { id: 'jupiter', en: 'Jup', ta: 'குரு' },
  { id: 'venus', en: 'Ven', ta: 'சுக்' },
  { id: 'saturn', en: 'Sat', ta: 'சனி' },
  { id: 'pambu', en: 'Snk', ta: 'பாம்பு' },
];

function parseTime12ToHours(time12Str, fallbackHr) {
  if (!time12Str || typeof time12Str !== 'string') return fallbackHr;
  const m = time12Str.trim().match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/i);
  if (!m) return fallbackHr;
  let h = parseInt(m[1], 10) % 12;
  const min = parseInt(m[2], 10) || 0;
  if (m[3].toUpperCase() === 'PM') h += 12;
  return h + min / 60;
}

// Classical Jamakol Day & Night 8-Jama Lord sequence
const JAMAKOL_SEQ = ['sun', 'mars', 'jupiter', 'mercury', 'venus', 'saturn', 'moon', 'pambu'];
const WEEKDAY_LORD_IDS = ['sun', 'moon', 'mars', 'mercury', 'jupiter', 'venus', 'saturn'];

function formatDegMin(lon) {
  if (typeof lon !== 'number' || Number.isNaN(lon)) return '';
  const inSign = ((lon % 30) + 30) % 30;
  const d = Math.floor(inSign);
  const m = Math.round((inSign - d) * 60) % 60;
  return `${d}°${String(m).padStart(2, '0')}'`;
}

function computeSolarTimes(dateStr, lat, lon, utcOffset, fallbackSr = 6, fallbackSs = 18) {
  try {
    const [y, m, d] = dateStr.split('-').map(Number);
    const startOfYear = new Date(Date.UTC(y, 0, 0));
    const current = new Date(Date.UTC(y, m - 1, d));
    const doy = Math.floor((current - startOfYear) / 86400000);
    const gamma = (2 * Math.PI / 365) * (doy - 1);
    const eqtime = 229.18 * (
      0.000075
      + 0.001868 * Math.cos(gamma)
      - 0.032077 * Math.sin(gamma)
      - 0.014615 * Math.cos(2 * gamma)
      - 0.040849 * Math.sin(2 * gamma)
    );
    const decl = 0.006918
      - 0.399912 * Math.cos(gamma)
      + 0.070257 * Math.sin(gamma)
      - 0.006758 * Math.cos(2 * gamma)
      + 0.000907 * Math.sin(2 * gamma)
      - 0.002697 * Math.cos(3 * gamma)
      + 0.00148 * Math.sin(3 * gamma);
    const latRad = (lat * Math.PI) / 180;
    const cosHa = Math.cos((90.833 * Math.PI) / 180) / (Math.cos(latRad) * Math.cos(decl))
      - Math.tan(latRad) * Math.tan(decl);
    if (cosHa < -1 || cosHa > 1 || Number.isNaN(cosHa)) return { sr: fallbackSr, ss: fallbackSs };
    const haDeg = (Math.acos(cosHa) * 180) / Math.PI;
    const sr = (720 - 4 * (lon + haDeg) - eqtime + utcOffset * 60) / 60;
    const ss = (720 - 4 * (lon - haDeg) - eqtime + utcOffset * 60) / 60;
    return { sr, ss };
  } catch {
    return { sr: fallbackSr, ss: fallbackSs };
  }
}

// Surya Veedhi anchor sign (0=Ari, 1=Tau, 2=Gem) based on Sun's Rasi
function getSuryaVeedhiRasi(sunRasi) {
  if ([1, 2, 3, 4].includes(sunRasi)) return 0; // Mesha Veedhi
  if ([11, 0, 5, 6].includes(sunRasi)) return 1; // Vrishabha Veedhi
  return 2; // Mithuna Veedhi (Sco, Sag, Cap, Aqu)
}

function computeJamakolData(dateStr, timeStr, udayaRasi, arudaRasi, kavippuRasi, sunriseHr = 6, sunsetHr = 18, planets = []) {
  const [y, m, d] = dateStr.split('-').map(Number);
  const [hh, mm] = timeStr.split(':').map(Number);
  const dow = new Date(y, m - 1, d).getDay();
  const hr = hh + (mm || 0) / 60;

  const dinamana = sunsetHr > sunriseHr ? sunsetHr - sunriseHr : 12;
  const ratrimana = 24 - dinamana;
  const isDay = hr >= sunriseHr && hr < sunsetHr;
  const jamaDur = isDay ? dinamana / 8 : ratrimana / 8;
  const elapsed = isDay ? hr - sunriseHr : (hr >= sunsetHr ? hr - sunsetHr : hr + (24 - sunsetHr));
  const jamaNum = Math.min(8, Math.max(1, Math.floor(elapsed / jamaDur) + 1)); // 1..8

  // Jamakol-specific Udayam, Arudam & Kavippu (verified against exactprediction)
  const sunObj = planets.find((p) => p.id === 'sun');
  const sunLon = typeof sunObj?.longitude === 'number' ? sunObj.longitude : 210;
  const sunRasi = Math.floor(sunLon / 30) % 12;
  const totalSpan = isDay ? dinamana : ratrimana;
  const frac = totalSpan > 0 ? Math.max(0, Math.min(1, elapsed / totalSpan)) : 0;
  const baseLon = isDay ? sunLon : (sunLon + 180) % 360;

  // Udayam completes 1 full zodiac cycle (360 deg) from Sun's longitude across Dinamana/Ratrimana
  const jkUdayaLon = (baseLon + frac * 360) % 360;
  const jkUdayaRasi = Math.floor(jkUdayaLon / 30) % 12;

  // Arudam: honor explicit arudaRasi (from Aruda Number 1-108) when provided, else 5-minute per Rasi rule (#10)
  const minVal = Number.isFinite(mm) ? mm : 0;
  const jkArudaRasi = Number.isInteger(arudaRasi) && arudaRasi >= 0 && arudaRasi < 12
    ? arudaRasi
    : Math.floor(minVal / 5) % 12;
  const jkArudaLon = (jkArudaRasi * 30 + (minVal % 5) * 6 + minVal / 60) % 360;

  // Kavippu: Surya Veedhi distance reflection from Udayam & Arudam
  const veedhiRasi = getSuryaVeedhiRasi(sunRasi);
  const jkKavippuRasi = (jkUdayaRasi + veedhiRasi - jkArudaRasi + 12) % 12;
  const jkKavippuLon = jkKavippuRasi * 30 + ((30 - (Math.floor(jkArudaLon) % 30)) % 30);

  const jkUdayaDeg = formatDegMin(jkUdayaLon);
  const jkArudaDeg = formatDegMin(jkArudaLon);
  const jkKavippuDeg = formatDegMin(jkKavippuLon);

  const startHour = isDay
    ? sunriseHr + (jamaNum - 1) * jamaDur
    : (sunsetHr + (jamaNum - 1) * jamaDur) % 24;
  const endHour = (startHour + jamaDur) % 24;
  const fmtH = (val) => {
    const totalMin = Math.round(val * 60) % (24 * 60);
    const h24 = Math.floor(totalMin / 60) % 24;
    const min = totalMin % 60;
    const ap = h24 >= 12 ? 'PM' : 'AM';
    const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
    return `${String(h12).padStart(2, '0')}:${String(min).padStart(2, '0')} ${ap}`;
  };

  // Classical Jamakol: Day Jama 1 starts with Weekday Lord; Night Jama 1 starts with 5th from Weekday Lord
  const dayStartLordId = WEEKDAY_LORD_IDS[dow] || 'sun';
  const nightStartLordId = WEEKDAY_LORD_IDS[(dow + 4) % 7] || 'jupiter';
  const startLordId = isDay ? dayStartLordId : nightStartLordId;
  const seqStartIdx = JAMAKOL_SEQ.indexOf(startLordId);
  const jamaLordId = JAMAKOL_SEQ[(seqStartIdx + jamaNum - 1) % JAMAKOL_SEQ.length];
  const jamaLord = JAMAKOL_GRAHAS.find((g) => g.id === jamaLordId) || JAMAKOL_GRAHAS[0];

  // Outer 8 Jamakol Grahas placed anticlockwise on the 8 Movable & Dual signs (4 Fixed signs stay empty)
  // Day/Night start lord begins at Pisces (slot 7 of NON_FIXED_RASIS) at Jama 1 and steps 1 slot anticlockwise per Jama
  const NON_FIXED_RASIS = [0, 2, 3, 5, 6, 8, 9, 11]; // Ari, Gem, Can, Vir, Lib, Sag, Cap, Pis
  const outerByRasi = Array.from({ length: 12 }, () => []);
  const startLordSlot = (7 - (jamaNum - 1) + 16) % 8;
  for (let i = 0; i < JAMAKOL_SEQ.length; i++) {
    const gId = JAMAKOL_SEQ[(seqStartIdx + i) % JAMAKOL_SEQ.length];
    const gObj = JAMAKOL_GRAHAS.find((g) => g.id === gId);
    const rasiIdx = NON_FIXED_RASIS[(startLordSlot - i + 16) % 8];
    const pMatch = planets.find((p) => p.id === (gId === 'pambu' ? 'rahu' : gId));
    const deg = pMatch ? formatDegMin(pMatch.longitude) : '';
    if (gObj && rasiIdx !== undefined) {
      outerByRasi[rasiIdx].push({ ...gObj, deg });
    }
  }

  // Jamakol Aarudam Result & Classical Indications
  const kavippuCoversUdaya = jkKavippuRasi === jkUdayaRasi;
  const kavippuCoversAruda = jkKavippuRasi === jkArudaRasi;
  const arudaHouseFromUdaya = ((jkArudaRasi - jkUdayaRasi + 12) % 12) + 1;
  const jkBenefics = new Set(['jupiter', 'venus', 'mercury', 'moon']);
  const jkMalefics = new Set(['saturn', 'mars', 'pambu', 'sun']);
  const outerAtUdaya = outerByRasi[jkUdayaRasi] || [];
  const outerAtAruda = outerByRasi[jkArudaRasi] || [];
  const outerAtKavippu = outerByRasi[jkKavippuRasi] || [];
  const innerAtUdaya = planets.filter((p) => p.rasi === jkUdayaRasi && p.id !== 'lagna');
  const innerAtAruda = planets.filter((p) => p.rasi === jkArudaRasi && p.id !== 'lagna');
  const jamaLordRasi = outerByRasi.findIndex((arr) => arr.some((g) => g.id === jamaLord.id));
  const jamaLordHouse = jamaLordRasi >= 0 ? ((jamaLordRasi - jkUdayaRasi + 12) % 12) + 1 : null;

  let jkScore = 55;
  const notesEn = [];
  const notesTa = [];

  if (kavippuCoversUdaya) {
    jkScore -= 20;
    notesEn.push('Kavippu covers Udayam — questioner faces mental stress or hidden obstruction; patience advised.');
    notesTa.push('கவிப்பு உதயத்தைக் கவிப்பதால் கேள்வியாளருக்கு மன அழுத்தம் அல்லது மறைமுகத் தடை இருக்கலாம்.');
  } else if (kavippuCoversAruda) {
    jkScore -= 18;
    notesEn.push('Kavippu covers Aarudam — delay or hidden complication in the desired outcome; perform Pariharam.');
    notesTa.push('கவிப்பு ஆரூடத்தைக் கவிப்பதால் எதிர்பார்க்கும் காரியத்தில் தாமதம் அல்லது தடை ஏற்படலாம்.');
  } else {
    jkScore += 15;
    notesEn.push('Both Udayam & Aarudam are free from direct Kavippu — clear path toward resolution.');
    notesTa.push('உதயம் மற்றும் ஆரூடம் இரண்டும் கவிப்பில் சிக்கவில்லை — காரியம் தடையின்றி நிறைவேற வாய்ப்புள்ளது.');
  }

  if ([1, 2, 4, 5, 7, 9, 10, 11].includes(arudaHouseFromUdaya)) {
    jkScore += 12;
    notesEn.push(`Aarudam is in the ${arudaHouseFromUdaya}th house from Udayam — favorable alignment for goal fulfillment.`);
    notesTa.push(`உதயத்திற்கு ${arudaHouseFromUdaya}-ம் வீட்டில் ஆரூடம் அமைவது காரிய வெற்றிக்குச் சாதகம்.`);
  } else {
    jkScore -= 10;
    notesEn.push(`Aarudam falls in the ${arudaHouseFromUdaya}th house (Dusthana) from Udayam — requires sustained effort & caution.`);
    notesTa.push(`உதயத்திற்கு ${arudaHouseFromUdaya}-ம் மறைவு வீட்டில் ஆரூடம் — கூடுதல் முயற்சியும் கவனமும் தேவை.`);
  }

  if (outerAtUdaya.length > 0) {
    const namesEn = outerAtUdaya.map((g) => g.en).join(', ');
    const namesTa = outerAtUdaya.map((g) => g.ta).join(', ');
    const hasBen = outerAtUdaya.some((g) => jkBenefics.has(g.id));
    const hasMal = outerAtUdaya.some((g) => jkMalefics.has(g.id));
    if (hasBen) {
      jkScore += 8;
      notesEn.push(`Outer Jamakol ${namesEn} in Udayam — brings support, clarity, and positive momentum.`);
      notesTa.push(`வெளிவட்ட ${namesTa} உதயத்தில் இருப்பது நல்ல துணையும் தெளிவும் தரும்.`);
    } else if (hasMal) {
      jkScore -= 6;
      notesEn.push(`Outer Jamakol ${namesEn} in Udayam — indicates urgency, pressure, or hurdles to overcome.`);
      notesTa.push(`வெளிவட்ட ${namesTa} உதயத்தில் இருப்பதால் அவசரம் அல்லது சவால்களை சமாளிக்க நேரிடும்.`);
    }
  }

  if (outerAtAruda.length > 0) {
    const namesEn = outerAtAruda.map((g) => g.en).join(', ');
    const namesTa = outerAtAruda.map((g) => g.ta).join(', ');
    const hasBen = outerAtAruda.some((g) => jkBenefics.has(g.id));
    if (hasBen) {
      jkScore += 10;
      notesEn.push(`Outer Jamakol ${namesEn} in Aarudam — strong indicator of successful outcome & gain.`);
      notesTa.push(`வெளிவட்ட ${namesTa} ஆரூடத்தில் இருப்பது வெற்றியையும் ஆதாயத்தையும் குறிக்கிறது.`);
    } else {
      jkScore -= 6;
      notesEn.push(`Outer Jamakol ${namesEn} in Aarudam — outcome comes after resolving minor friction.`);
      notesTa.push(`வெளிவட்ட ${namesTa} ஆரூடத்தில் இருப்பதால் சிறிய தடைகளுக்குப் பின் பலன் கிடைக்கும்.`);
    }
  }

  if (outerAtKavippu.length > 0) {
    const namesEn = outerAtKavippu.map((g) => g.en).join(', ');
    const namesTa = outerAtKavippu.map((g) => g.ta).join(', ');
    const hasPambuOrSat = outerAtKavippu.some((g) => g.id === 'pambu' || g.id === 'saturn');
    if (hasPambuOrSat) {
      jkScore -= 5;
      notesEn.push(`Outer ${namesEn} in Kavippu — watch for hidden delays or misunderstandings.`);
      notesTa.push(`கவிப்பில் வெளிவட்ட ${namesTa} இருப்பதால் மறைமுகத் தாமதம் குறித்து கவனமாக இருக்கவும்.`);
    } else {
      notesEn.push(`Outer ${namesEn} in Kavippu — softens obstruction and guides steady resolution.`);
      notesTa.push(`கவிப்பில் வெளிவட்ட ${namesTa} இருப்பது தடையின் தீவிரத்தைக் குறைக்கும்.`);
    }
  }

  if (jamaLordHouse !== null) {
    if ([1, 4, 5, 7, 9, 10, 11].includes(jamaLordHouse)) {
      jkScore += 8;
      notesEn.push(`Jama Lord (${jamaLord.en}) is well-placed in house ${jamaLordHouse} from Udayam — strengthens the current Jama.`);
      notesTa.push(`ஜாம அதிபதி (${jamaLord.ta}) உதயத்திற்கு ${jamaLordHouse}-ம் வீட்டில் பலமாக உள்ளார்.`);
    } else {
      jkScore -= 4;
      notesEn.push(`Jama Lord (${jamaLord.en}) occupies house ${jamaLordHouse} from Udayam — progress may take extra time.`);
      notesTa.push(`ஜாம அதிபதி (${jamaLord.ta}) உதயத்திற்கு ${jamaLordHouse}-ம் வீட்டில் உள்ளார் — நிதானம் தேவை.`);
    }
  }

  if (innerAtUdaya.length > 0 || innerAtAruda.length > 0) {
    const uNamesEn = innerAtUdaya.map((p) => p.info?.en || p.id).join(', ');
    const uNamesTa = innerAtUdaya.map((p) => p.info?.ta || p.id).join(', ');
    const aNamesEn = innerAtAruda.map((p) => p.info?.en || p.id).join(', ');
    const aNamesTa = innerAtAruda.map((p) => p.info?.ta || p.id).join(', ');
    if (innerAtUdaya.length > 0) {
      notesEn.push(`Inner Gochara ${uNamesEn} in Udayam shapes the querent's present situation.`);
      notesTa.push(`உள் கோச்சார ${uNamesTa} உதயத்தில் இருப்பது தற்போதைய நிலையைக் காட்டுகிறது.`);
    }
    if (innerAtAruda.length > 0) {
      notesEn.push(`Inner Gochara ${aNamesEn} in Aarudam directly influences the final result.`);
      notesTa.push(`உள் கோச்சார ${aNamesTa} ஆரூடத்தில் இருப்பது இறுதிப் பலனை வழிநடத்துகிறது.`);
    }
  }

  jkScore = Math.max(15, Math.min(95, jkScore));
  let jkTone = 'amber';
  let jkVerdictEn = 'Moderate — Favorable with Steady Effort';
  let jkVerdictTa = 'மத்திமம் — முயற்சியால் வெற்றி கிட்டும்';
  if (jkScore >= 72) {
    jkTone = 'emerald';
    jkVerdictEn = 'Auspicious — Karya Siddhi (Success Indicated)';
    jkVerdictTa = 'சுபம் — காரிய சித்தி (வெற்றி உறுதி)';
  } else if (jkScore < 48) {
    jkTone = 'rose';
    jkVerdictEn = 'Challenging — Obstacles / Delay Indicated';
    jkVerdictTa = 'கவனம் தேவை — தாமதம் / தடை அறிகுறி';
  }

  return {
    isDay,
    jamaNum,
    jamaSpan: `${fmtH(startHour)} – ${fmtH(endHour)}`,
    jamaLord,
    outerByRasi,
    jkUdayaRasi,
    jkArudaRasi,
    jkKavippuRasi,
    jkUdayaDeg,
    jkArudaDeg,
    jkKavippuDeg,
    kavippuCoversUdaya,
    kavippuCoversAruda,
    jkScore,
    jkTone,
    jkVerdictEn,
    jkVerdictTa,
    notesEn,
    notesTa,
  };
}

function getCurrentDateTime() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  const hh = String(now.getHours()).padStart(2, '0');
  const mm = String(now.getMinutes()).padStart(2, '0');
  return { date: `${y}-${m}-${d}`, time: `${hh}:${mm}` };
}

function getHoraLord(dateStr, timeStr) {
  const [y, m, d] = dateStr.split('-').map(Number);
  const [hh, mm] = timeStr.split(':').map(Number);
  const dow = new Date(y, m - 1, d).getDay();
  const hrFloat = hh + (mm || 0) / 60;
  // Approximate sunrise at 06:00 local time for Hora index
  const hoursSinceSunrise = Math.floor((hrFloat - 6 + 24) % 24);
  const startIdx = WEEKDAY_HORA_START[dow] ?? 0;
  return HORA_SEQUENCE[(startIdx + hoursSinceSunrise) % 7];
}

export default function PrasannamView() {
  const { lang } = useLang();
  const { user, getFeatureQuota, requestPlanUpgrade } = useAuth();
  const isTa = lang === 'ta';
  const tr = (en, ta) => (isTa ? ta : en);
  const prasannaQuota = getFeatureQuota ? getFeatureQuota('module', 'prasannam') : { unlimited: true, limit: 0, used: 0, exhausted: false, fingerprints: [] };

  const initialDT = getCurrentDateTime();
  const defaultCity = user?.city || 'Chennai';
  const defaultCoords = lookupCoordinates(defaultCity, 'Tamil Nadu', 'India');

  const [clientName, setClientName] = useState('');
  const [question, setQuestion] = useState('');
  const [category, setCategory] = useState('general');
  const [arudaNumber, setArudaNumber] = useState(1);
  const [janmaNakIdx, setJanmaNakIdx] = useState(-1);
  const [date, setDate] = useState(initialDT.date);
  const [time, setTime] = useState(initialDT.time);
  const [country, setCountry] = useState('India');
  const [state, setState] = useState('Tamil Nadu');
  const [city, setCity] = useState(defaultCity);
  const [lat, setLat] = useState(defaultCoords?.latDec || 13.0827);
  const [lon, setLon] = useState(defaultCoords?.lonDec || 80.2707);
  const [utcOffset, setUtcOffset] = useState(defaultCoords?.tz || 5.5);
  const [unlockedPrasannaFps, setUnlockedPrasannaFps] = useState({});
  const [prasannaQuotaErr, setPrasannaQuotaErr] = useState('');
  const [consumingPrasanna, setConsumingPrasanna] = useState(false);

  const normPrFp = (v) => String(v || '').trim().toLowerCase().replace(/\s+/g, ' ');
  const currentPrasannaFp = [normPrFp(clientName || 'querent'), normPrFp(category), String(arudaNumber), normPrFp(date), normPrFp(time), normPrFp(city)].join('|');
  const isPrasannaUnlocked =
    prasannaQuota.unlimited ||
    Boolean(unlockedPrasannaFps[currentPrasannaFp]) ||
    (Boolean(currentPrasannaFp) && prasannaQuota.fingerprints.includes(currentPrasannaFp));

  const handleCalculatePrasannam = async () => {
    const clamped = Math.max(1, Math.min(108, parseInt(arudaNumber, 10) || 1));
    setArudaNumber(clamped);
    setPrasannaQuotaErr('');
    if (user && !prasannaQuota.unlimited && !isPrasannaUnlocked) {
      setConsumingPrasanna(true);
      try {
        const fp = [normPrFp(clientName || 'querent'), normPrFp(category), String(clamped), normPrFp(date), normPrFp(time), normPrFp(city)].join('|');
        await API.consumeFeatureQuota({
          category: 'module',
          featureKey: 'prasannam',
          fingerprint: fp,
          summary: `${clientName || 'Querent'} • Aruda #${clamped} • ${date} ${time} (${city})`,
        });
        setUnlockedPrasannaFps((prev) => ({ ...prev, [fp]: true }));
        window.dispatchEvent(new Event('astrojit-subscription-updated'));
      } catch (err) {
        setPrasannaQuotaErr(
          err?.message ||
            (prasannaQuota.isPerMonth
              ? tr('Monthly Prasannam limit reached on your plan. Please upgrade.', 'பிரசன்னம் மாதாந்திர வரம்பு முடிந்துவிட்டது.')
              : tr('Pack Prasannam limit reached on your plan. Please upgrade.', 'பிரசன்னம் தொகுப்பு வரம்பு முடிந்துவிட்டது.'))
        );
        return;
      } finally {
        setConsumingPrasanna(false);
      }
    }
    setTimeout(() => {
      const el = document.getElementById('printable-prasannam-report');
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 60);
  };

  const captureNow = () => {
    const dt = getCurrentDateTime();
    setDate(dt.date);
    setTime(dt.time);
  };

  const handleLocationChange = ({ country: c, state: s, city: ci }) => {
    const coords = lookupCoordinates(ci, s, c);
    if (coords) {
      setLat(coords.latDec);
      setLon(coords.lonDec);
      setUtcOffset(coords.tz);
    }
  };

  const prasannaData = useMemo(() => {
    try {
      const horo = calculateThirukanithaHoroscope({
        name: clientName || 'Prasannam',
        dob: date,
        dobTime: time,
        lat: Number(lat) || 13.0827,
        lon: Number(lon) || 80.2707,
        utcOffset: Number(utcOffset) || 5.5,
      });

      const allPlanets = horo.planets || [];
      const planets = allPlanets.filter((p) => !p.isMandi);
      const udayaP = planets.find((p) => p.id === 'lagna');
      const moonP = planets.find((p) => p.id === 'moon');
      const sunP = planets.find((p) => p.id === 'sun');
      const udayaRasi = udayaP ? udayaP.rasi : 0;
      const sunRasi = sunP ? sunP.rasi : udayaRasi;

      // Exact 108-Pada Aruda Rasi (9 padas per Rasi: 1..9 -> Mesha, 10..18 -> Vrishabha, ..., 100..108 -> Meena)
      const safeArudaNum = Math.max(1, Math.min(108, parseInt(arudaNumber, 10) || 1));
      const arudaRasi = Math.floor((safeArudaNum - 1) / 9) % 12;

      // Exact Classical Jamakol Kavippu: arc from Sun's Rasi to Udaya Rasi projected from Arudam
      const kavippuRasi = (arudaRasi + ((udayaRasi - sunRasi + 12) % 12)) % 12;

      // Exact Sunrise & Sunset hours (NOAA) and Hora Lord from Thirukanitha Orai engine
      const fallbackSr = parseTime12ToHours(horo?.orai?.birthSunriseSunset?.sunriseFormatted, 6);
      const fallbackSs = parseTime12ToHours(horo?.orai?.birthSunriseSunset?.sunsetFormatted, 18);
      const { sr: srHr, ss: ssHr } = computeSolarTimes(
        date,
        Number(lat) || 13.0827,
        Number(lon) || 80.2707,
        Number(utcOffset) || 5.5,
        fallbackSr,
        fallbackSs
      );
      const hora = horo?.orai?.birthHora?.nameEn
        ? { en: horo.orai.birthHora.nameEn, ta: horo.orai.birthHora.nameTa }
        : getHoraLord(date, time);
      const jamakol = computeJamakolData(date, time, udayaRasi, arudaRasi, kavippuRasi, srHr, ssHr, planets);
      const tara = janmaNakIdx >= 0 && moonP?.nakshatra >= 0 ? computeTaraBalam(janmaNakIdx, moonP.nakshatra) : null;

      // Sign Lord mapping (0=Ari..11=Pis)
      const SIGN_LORDS = ['mars', 'venus', 'mercury', 'moon', 'sun', 'mercury', 'venus', 'mars', 'jupiter', 'saturn', 'saturn', 'jupiter'];
      const udayaLordId = SIGN_LORDS[udayaRasi];
      const arudaLordId = SIGN_LORDS[arudaRasi];
      const udayaLordP = planets.find((p) => p.id === udayaLordId);
      const arudaLordP = planets.find((p) => p.id === arudaLordId);

      // Evaluate Karya Siddhi indicators
      const beneficIds = new Set(['jupiter', 'venus', 'mercury']);
      const kendraTrikona = new Set([1, 4, 5, 7, 9, 10]);
      const upachaya = new Set([3, 6, 11]);
      const dusthana = new Set([6, 8, 12]);
      let score = 50;
      const reasonsEn = [];
      const reasonsTa = [];

      if (udayaLordP) {
        const uLordHouse = ((udayaLordP.rasi - udayaRasi + 12) % 12) + 1;
        if (kendraTrikona.has(uLordHouse) || upachaya.has(uLordHouse)) {
          score += 10;
          reasonsEn.push(`Udaya Lord (${udayaLordP.info?.en}) is well-placed in house ${uLordHouse} from Udayam.`);
          reasonsTa.push(`உதயாதிபதி (${udayaLordP.info?.ta}) உதயத்திற்கு ${uLordHouse}-ம் வீட்டில் பலமாக உள்ளார்.`);
        } else if (dusthana.has(uLordHouse)) {
          score -= 8;
          reasonsEn.push(`Udaya Lord (${udayaLordP.info?.en}) is in Dusthana (${uLordHouse}th house) — extra effort needed.`);
          reasonsTa.push(`உதயாதிபதி (${udayaLordP.info?.ta}) ${uLordHouse}-ம் மறைவு ஸ்தானத்தில் — கூடுதல் முயற்சி தேவை.`);
        }
      }

      if (arudaLordP) {
        const aLordHouse = ((arudaLordP.rasi - udayaRasi + 12) % 12) + 1;
        if (kendraTrikona.has(aLordHouse)) {
          score += 8;
          reasonsEn.push(`Aruda Lord (${arudaLordP.info?.en}) occupies Kendra/Trikona (${aLordHouse}th) — strengthens goal fulfillment.`);
          reasonsTa.push(`ஆரூடாதிபதி (${arudaLordP.info?.ta}) ${aLordHouse}-ம் கேந்திர/திரிகோணத்தில் — காரிய வெற்றிக்கு துணை.`);
        }
      }

      if (jamakol.kavippuCoversUdaya) {
        score -= 12;
        reasonsEn.push('Kavippu covers Udayam — hidden stress or temporary blockage indicated.');
        reasonsTa.push('கவிப்பு உதயத்தைக் கவிப்பதால் தற்காலிக மன அழுத்தம் அல்லது தடை இருக்கலாம்.');
      } else if (jamakol.kavippuCoversAruda) {
        score -= 10;
        reasonsEn.push('Kavippu covers Aarudam — delay or obstacle around the desired result.');
        reasonsTa.push('கவிப்பு ஆரூடத்தைக் கவிப்பதால் எதிர்பார்க்கும் பலனில் தாமதம் ஏற்படலாம்.');
      } else {
        score += 6;
      }

      const beneficsInGood = planets.filter((p) => beneficIds.has(p.id) && kendraTrikona.has(((p.rasi - udayaRasi + 12) % 12) + 1));
      if (beneficsInGood.length > 0) {
        score += beneficsInGood.length * 8;
        reasonsEn.push(`${beneficsInGood.map((p) => p.info?.en).join(', ')} in Kendra/Trikona from Udaya Lagna (Supportive).`);
        reasonsTa.push(`உதய லக்னத்திலிருந்து கேந்திர/திரிகோணத்தில் ${beneficsInGood.map((p) => p.info?.ta).join(', ')} (சுப பலம்).`);
      }

      if (moonP && sunP) {
        const diff = (moonP.longitude - sunP.longitude + 360) % 360;
        const isWaxing = diff < 180;
        if (isWaxing) {
          score += 10;
          reasonsEn.push('Moon is in Shukla Paksha (Waxing) — strengthens growth & fulfillment.');
          reasonsTa.push('வளர்பிறை சந்திரன் — காரிய வளர்ச்சிக்கும் வெற்றிக்கும் சாதகம்.');
        } else {
          score -= 5;
          reasonsEn.push('Moon is in Krishna Paksha (Waning) — steady effort advised.');
          reasonsTa.push('தேய்பிறை சந்திரன் — நிதானத்துடன் செயல்படவும்.');
        }
      }

      const arudaHouseFromUdaya = ((arudaRasi - udayaRasi + 12) % 12) + 1;
      if ([1, 2, 4, 5, 7, 9, 10, 11].includes(arudaHouseFromUdaya)) {
        score += 8;
        reasonsEn.push(`Aruda Lagna is in the ${arudaHouseFromUdaya}th house from Udaya Lagna (Favorable alignment).`);
        reasonsTa.push(`உதய லக்னத்திற்கு ${arudaHouseFromUdaya}-ம் வீட்டில் ஆரூட லக்னம் (நல்ல இணைப்பு).`);
      } else {
        score -= 10;
        reasonsEn.push(`Aruda Lagna is in the ${arudaHouseFromUdaya}th house from Udaya Lagna (Obstacles / Delay possible).`);
        reasonsTa.push(`உதய லக்னத்திற்கு ${arudaHouseFromUdaya}-ம் வீட்டில் ஆரூட லக்னம் (தடை / தாமதம் இருக்கலாம்).`);
      }

      const maleficsInUpachaya = planets.filter((p) => ['mars', 'saturn', 'rahu'].includes(p.id) && upachaya.has(((p.rasi - udayaRasi + 12) % 12) + 1));
      if (maleficsInUpachaya.length > 0) {
        score += 6;
        reasonsEn.push(`${maleficsInUpachaya.map((p) => p.info?.en).join(', ')} in Upachaya (3/6/11) — helps overcome resistance.`);
        reasonsTa.push(`உபஜெய ஸ்தானத்தில் (3/6/11) ${maleficsInUpachaya.map((p) => p.info?.ta).join(', ')} — தடைகளை வெல்லும் ஆற்றல்.`);
      }

      if (tara) {
        if (tara.quality === 'good') score += 10;
        if (tara.quality === 'avoid') score -= 12;
      }

      // Query Category & Aruda Number specific house/significator evaluation (#10)
      const catHouseMap = {
        marriage: { house: 7, en: 'Marriage / Alliance (7th House)', ta: 'திருமணம் / வரன் (7-ம் பாவம்)' },
        career: { house: 10, en: 'Job / Business / Finance (10th House)', ta: 'தொழில் / வேலை / பணம் (10-ம் பாவம்)' },
        health: { house: 6, en: 'Health / Recovery (6th/1st House)', ta: 'ஆரோக்கியம் / நலம் (6/1-ம் பாவம்)' },
        property: { house: 4, en: 'Property / Legal / Travel (4th House)', ta: 'சொத்து / வழக்கு / பயணம் (4-ம் பாவம்)' },
        general: { house: 1, en: 'General Query (Udaya Lagna)', ta: 'பொதுவான கேள்வி (உதய லக்னம்)' },
      };
      const catInfo = catHouseMap[category] || catHouseMap.general;
      const targetRasi = (udayaRasi + catInfo.house - 1) % 12;
      const beneficsInTarget = planets.filter((p) => beneficIds.has(p.id) && p.rasi === targetRasi);
      const arudaMatchesTarget = arudaRasi === targetRasi || ((arudaRasi - targetRasi + 12) % 12) === 4 || ((arudaRasi - targetRasi + 12) % 12) === 8;
      if (beneficsInTarget.length > 0 || arudaMatchesTarget) {
        score += 7;
        reasonsEn.push(`${catInfo.en}: Aruda #${arudaNumber} (${RASHIS[arudaRasi]?.en}) forms a supportive trine/conjunction with the query house.`);
        reasonsTa.push(`${catInfo.ta}: ஆரூட எண் #${arudaNumber} (${RASHIS[arudaRasi]?.ta}) கேள்வி பாவத்துடன் சுப தொடர்பில் உள்ளது.`);
      } else {
        score -= 3;
        reasonsEn.push(`${catInfo.en}: Aruda #${arudaNumber} (${RASHIS[arudaRasi]?.en}) indicates gradual progress; patience advised.`);
        reasonsTa.push(`${catInfo.ta}: ஆரூட எண் #${arudaNumber} (${RASHIS[arudaRasi]?.ta}) படிப்படியான முன்னேற்றத்தைக் காட்டுகிறது.`);
      }

      score = Math.max(15, Math.min(98, score));
      const verdict =
        score >= 70
          ? { key: 'good', en: 'Auspicious · Karya Siddhi (Success)', ta: 'சுபம் · காரிய சித்தி (வெற்றி)' }
          : score >= 50
          ? { key: 'moderate', en: 'Moderate · Achievable with Effort / Slight Delay', ta: 'மத்திமம் · முயற்சியால் வெற்றி / சிறிது தாமதம்' }
          : { key: 'caution', en: 'Obstacles Indicated · Wait or Perform Pariharam', ta: 'தடைகள் உள்ளன · பொறுமை & பரிகாரம் அவசியம்' };

      return {
        horo,
        planets,
        allPlanets,
        udayaRasi,
        arudaRasi,
        kavippuRasi,
        moonP,
        hora,
        jamakol,
        tara,
        score,
        verdict,
        reasonsEn,
        reasonsTa,
      };
    } catch {
      return null;
    }
  }, [clientName, category, question, date, time, lat, lon, utcOffset, arudaNumber, janmaNakIdx]);

  const lh = getInitialLetterhead(user, isTa);

  const renderChart = (useNavamsa = false) => {
    if (!prasannaData) return null;
    const byRasi = Array.from({ length: 12 }, () => []);
    (prasannaData.allPlanets || prasannaData.planets).forEach((p) => {
      const r = useNavamsa ? p.navamsaRasi : p.rasi;
      if (r >= 0 && r < 12) byRasi[r].push(p);
    });

    return (
      <div className="bg-white dark:bg-[#1A1512] border border-amber-300 dark:border-stone-700 rounded-xl p-3">
        <div className="text-xs font-black text-[#7A1A22] dark:text-amber-300 uppercase border-b border-amber-200 dark:border-stone-800 pb-1.5 mb-2 flex items-center justify-between">
          <span>{useNavamsa ? tr('Prasanna Navamsa (D9)', 'பிரசன்ன நவாம்சம் (D9)') : tr('Prasanna Rasi (D1) — Udaya, Aruda & Kavippu', 'பிரசன்ன ராசி (D1) — உதயம், ஆரூடம் & கவிப்பு')}</span>
          <span className="text-[10px] font-normal text-amber-700 dark:text-amber-400">Thirukanitha</span>
        </div>
        <div className="grid grid-cols-4 grid-rows-4 gap-0.5 text-[10px] font-bold text-center aspect-square w-full border-2 border-amber-700/80 bg-amber-50/20 dark:bg-stone-900 p-0.5 rounded">
          {SOUTH_INDIAN_GRID.map((cell) => {
            const occ = byRasi[cell.rasi] || [];
            const isUdaya = !useNavamsa && cell.rasi === prasannaData.udayaRasi;
            const isAruda = !useNavamsa && cell.rasi === prasannaData.arudaRasi;
            const isKavippu = !useNavamsa && cell.rasi === prasannaData.kavippuRasi;
            return (
              <div
                key={cell.rasi}
                style={{ gridRowStart: cell.row + 1, gridColumnStart: cell.col + 1 }}
                className={`border border-amber-300 dark:border-stone-700 flex flex-col justify-between p-1 overflow-hidden ${
                  isUdaya ? 'bg-amber-100/80 dark:bg-amber-950/50' : isAruda ? 'bg-emerald-50/90 dark:bg-emerald-950/35' : 'bg-white dark:bg-[#1E1815]'
                }`}
              >
                <div className="flex items-center justify-between gap-0.5 leading-none">
                  <span data-no-translate="true" className="text-[8px] text-slate-400">{isTa ? cell.ta : lang === 'kn' ? SHORT_RASI_KN[cell.rasi] : cell.en}</span>
                  <div className="flex gap-0.5">
                    {isAruda && <span data-no-translate="true" className="px-1 rounded bg-emerald-600 text-white text-[7.5px]">{isTa ? 'ஆரூ' : lang === 'kn' ? 'ಆರೂ' : 'Ar'}</span>}
                    {isKavippu && <span data-no-translate="true" className="px-1 rounded bg-rose-600 text-white text-[7.5px]">{isTa ? 'கவி' : lang === 'kn' ? 'ಕವಿ' : 'Kav'}</span>}
                  </div>
                </div>
                <div className="flex flex-wrap justify-center gap-x-1 leading-tight my-auto">
                  {occ.map((p) => {
                    const isKn = lang === 'kn';
                    const lbl = isTa
                      ? (SHORT_TA[p.id] || p.id)
                      : isKn
                        ? (p.id === 'lagna' ? 'ಉದಯ' : (SHORT_PLANET_KN[p.id] || p.id))
                        : (SHORT_EN[p.id] || p.id);
                    const retro = p.isRetrograde ? (isTa ? '(வ)' : isKn ? '(ವ)' : '(R)') : '';
                    return (
                      <span key={p.id} data-no-translate="true" className={p.id === 'lagna' ? 'text-[#7A1A22] dark:text-amber-300 font-black' : p.id === 'moon' ? 'text-indigo-700 dark:text-indigo-300' : 'text-slate-800 dark:text-stone-200'}>
                        {lbl}{retro}
                      </span>
                    );
                  })}
                </div>
              </div>
            );
          })}
          <div
            style={{ gridRowStart: 2, gridRowEnd: 4, gridColumnStart: 2, gridColumnEnd: 4 }}
            className="relative overflow-hidden border-2 border-amber-600 bg-amber-100/50 dark:bg-stone-900 flex flex-col items-center justify-center p-1.5 text-center"
          >
            <img src="/sri-yantra-center.png" alt="" aria-hidden="true" className="pointer-events-none select-none absolute inset-0 m-auto w-[80%] h-[80%] object-contain opacity-[0.14]" />
            <span className="relative z-10 text-xs font-black text-[#7A1A22] dark:text-amber-300">
              {useNavamsa ? tr('NAVAMSA (D9)', 'நவாம்சம்') : tr('PRASANNAM (D1)', 'பிரசன்னம்')}
            </span>
            {!useNavamsa && (
              <span className="relative z-10 text-[9.5px] font-bold text-stone-700 dark:text-stone-300 mt-0.5">
                {date} · {time}
              </span>
            )}
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-4">
      {/* Header & Inputs Card */}
      <div className="bg-white dark:bg-[#1E1815] border border-amber-200/80 dark:border-stone-700 rounded-2xl p-4 sm:p-5 shadow-xs space-y-4 print:hidden">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-100 dark:bg-amber-950/50 text-[#7A1A22] dark:text-amber-300 border border-amber-200 dark:border-amber-800/50">
              <Compass className="w-3.5 h-3.5" />
              {tr('Horary / Prashna Kundli · Thirukanitha', 'பிரசன்ன ஜாதகம் · திருக்கணிதம்')}
            </span>
            <h2 className="mt-1.5 text-lg sm:text-xl font-black text-slate-900 dark:text-stone-100">
              {tr('Prasannam (Horary Consultation Chart)', 'பிரசன்ன ஜாதகம் (ஆரூட & உதய கணிதம்)')}
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={captureNow}
              className="px-3.5 py-2 rounded-xl border border-amber-300 dark:border-amber-700 bg-amber-50 dark:bg-amber-950/40 text-[#7A1A22] dark:text-amber-300 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>{tr('Capture Current Moment', 'தற்போதைய நேரம்')}</span>
            </button>
            <button
              type="button"
              onClick={() => printElementById('printable-prasannam-report', `Prasannam_${clientName || date}`, { pageSize: 'A4 portrait', pageMargin: '8mm' })}
              className="px-4 py-2 rounded-xl bg-[#7A1A22] hover:bg-[#5E1219] text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer shadow-xs"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>{tr('Print / A4 PDF', 'A4 அச்சு / PDF')}</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs pt-2 border-t border-amber-100 dark:border-stone-800">
          <div>
            <label className="block text-[11px] font-bold text-slate-600 dark:text-stone-400 mb-1">{tr('Client / Questioner Name', 'கேள்வியாளர் பெயர்')}</label>
            <input type="text" value={clientName} onChange={(e) => setClientName(e.target.value)} placeholder={tr('Optional name', 'பெயர் (விருப்பம்)')} className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-stone-600 bg-slate-50 dark:bg-[#16110E]" />
          </div>
          <div>
            <label className="block text-[11px] font-bold text-slate-600 dark:text-stone-400 mb-1">{tr('Question Category', 'கேள்வி பிரிவு')}</label>
            <select value={category} onChange={(e) => setCategory(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-stone-600 bg-slate-50 dark:bg-[#16110E]">
              <option value="general">{tr('General Query', 'பொதுவான கேள்வி')}</option>
              <option value="marriage">{tr('Marriage / Alliance', 'திருமணம் / வரன்')}</option>
              <option value="career">{tr('Job / Business / Finance', 'தொழில் / வேலை / பணம்')}</option>
              <option value="health">{tr('Health / Recovery', 'ஆரோக்கியம் / நலம்')}</option>
              <option value="property">{tr('Property / Legal / Travel', 'சொத்து / வழக்கு / பயணம்')}</option>
            </select>
          </div>
          <div>
            <label className="block text-[11px] font-bold text-slate-600 dark:text-stone-400 mb-1">{tr('Aruda Number (1–108)', 'ஆரூட எண் (1–108)')}</label>
            <input
              type="number"
              min={1}
              max={108}
              value={arudaNumber}
              onChange={(e) => {
                const raw = e.target.value;
                if (raw === '') { setArudaNumber(''); return; }
                const num = parseInt(raw, 10);
                if (Number.isNaN(num)) return;
                setArudaNumber(Math.max(1, Math.min(108, num)));
              }}
              onBlur={() => {
                const num = parseInt(arudaNumber, 10);
                if (Number.isNaN(num) || num < 1) setArudaNumber(1);
                else if (num > 108) setArudaNumber(108);
              }}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-stone-600 bg-slate-50 dark:bg-[#16110E] font-mono font-bold"
            />
          </div>
          <div>
            <label className="block text-[11px] font-bold text-slate-600 dark:text-stone-400 mb-1">{tr('Client Janma Star (Optional)', 'ஜென்ம நட்சத்திரம் (விருப்பம்)')}</label>
            <select value={janmaNakIdx} onChange={(e) => setJanmaNakIdx(Number(e.target.value))} className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-stone-600 bg-slate-50 dark:bg-[#16110E]">
              <option value={-1}>{tr('-- Optional --', '-- விருப்பம் --')}</option>
              {NAKSHATRA_LIST.map((n) => <option key={n.idx} value={n.idx}>{isTa ? n.ta : n.en}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-[11px] font-bold text-slate-600 dark:text-stone-400 mb-1">{tr('Question Date', 'தேதி')}</label>
            <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-stone-600 bg-slate-50 dark:bg-[#16110E]" />
          </div>
          <div>
            <label className="block text-[11px] font-bold text-slate-600 dark:text-stone-400 mb-1">{tr('Question Time', 'நேரம்')}</label>
            <input type="time" value={time} onChange={(e) => setTime(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-stone-600 bg-slate-50 dark:bg-[#16110E]" />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-[11px] font-bold text-slate-600 dark:text-stone-400 mb-1">{tr('Specific Question / Notes', 'கேள்வி விவரம்')}</label>
            <input type="text" value={question} onChange={(e) => setQuestion(e.target.value)} placeholder={tr('Enter the client question...', 'கேள்வியை இங்கே எழுதவும்...')} className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-stone-600 bg-slate-50 dark:bg-[#16110E]" />
          </div>
        </div>

        <LocationHierarchyInput
          country={country} setCountry={setCountry}
          state={state} setState={setState}
          city={city} setCity={setCity}
          onLocationChange={handleLocationChange}
          required={false}
          theme="amber"
        />

        {/* Go / Calculate Prasannam CTA (#11) */}
        <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
          {!prasannaQuota.unlimited && (
            <span className={`px-2.5 py-1 rounded-lg text-[11px] font-mono font-black border ${
              prasannaQuota.exhausted
                ? 'bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 border-rose-300 dark:border-rose-700'
                : 'bg-amber-50 dark:bg-amber-950/40 text-[#7A1A22] dark:text-amber-300 border-amber-300 dark:border-amber-700'
            }`}>
              {tr('Prasannam Quota:', 'பிரசன்ன வரம்பு:')} {prasannaQuota.used}/{prasannaQuota.limit}
            </span>
          )}
          <button
            type="button"
            disabled={consumingPrasanna}
            onClick={handleCalculatePrasannam}
            className="w-full sm:w-auto px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#7A1A22] to-[#9E242E] hover:from-[#5E1219] hover:to-[#7A1A22] text-amber-100 text-xs font-black flex items-center justify-center gap-2 shadow-sm cursor-pointer disabled:opacity-60"
          >
            <Sparkles className="w-4 h-4" />
            <span>{consumingPrasanna ? tr('Verifying Quota...', 'சரிபார்க்கிறது...') : tr('Go / Calculate Prasannam', 'பிரசன்னம் கணிக்கவும்')}</span>
          </button>
        </div>
      </div>

      {/* Quota Lock or Prompt Banner when Prasannam Monthly Limit is configured */}
      {prasannaQuotaErr ? (
        <div className="bg-white dark:bg-[#1E1815] border-2 border-rose-300 dark:border-rose-700/60 rounded-2xl p-6 text-center space-y-2.5">
          <Lock className="w-8 h-8 text-rose-600 mx-auto" />
          <h4 className="text-sm font-black text-slate-900 dark:text-stone-100">
            {prasannaQuota.isPerMonth
              ? tr('Monthly Prasannam Limit Reached', 'பிரசன்னம் மாதாந்திர வரம்பு முடிந்துவிட்டது')
              : tr('Pack Prasannam Limit Reached', 'பிரசன்னம் தொகுப்பு வரம்பு முடிந்துவிட்டது')}
          </h4>
          <p className="text-xs text-slate-600 dark:text-stone-400">{prasannaQuotaErr}</p>
          {requestPlanUpgrade && (
            <button
              type="button"
              onClick={() => requestPlanUpgrade('prasannam', tr('Prasannam (Jamakol)', 'பிரசன்னம்'))}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-extrabold shadow-xs cursor-pointer"
            >
              <span>{tr('View Upgrade Plan →', 'மேம்படுத்தல் திட்டங்களைக் காண்க →')}</span>
            </button>
          )}
        </div>
      ) : !isPrasannaUnlocked ? (
        <div className="bg-amber-50/70 dark:bg-[#1E1815] border-2 border-dashed border-amber-300 dark:border-amber-700/60 rounded-2xl p-6 text-center space-y-2">
          <p className="text-xs font-bold text-[#7A1A22] dark:text-amber-300">
            {tr(
              `Enter your question, Aruda Number (1–108), date & place above, then click "Go / Calculate Prasannam" to generate the report (${prasannaQuota.used}/${prasannaQuota.limit} used this month).`,
              `கேள்வி, ஆரூட எண் (1–108), தேதி & ஊர் ஆகியவற்றை உள்ளிட்டு "பிரசன்னம் கணிக்கவும்" என்பதை அழுத்தவும் (${prasannaQuota.used}/${prasannaQuota.limit} பயன்படுத்தப்பட்டது).`
            )}
          </p>
        </div>
      ) : null}

      {/* Printable & Screen Prasannam Results */}
      {prasannaData && isPrasannaUnlocked && (
        <div id="printable-prasannam-report" className="space-y-4">
          {/* Print Letterhead */}
          <div className="hidden print:block mb-2">
            <StandardPrintLetterhead
              user={user}
              isTa={isTa}
              reportTitle={tr('Prasannam (Horary) Consultation', 'பிரசன்ன ஜாதக அறிக்கை')}
              reportSubtitle={`${date} ${time} (${city})`}
              borderClass="border-[#7A1A22]"
              printOnly={false}
            />
            {(clientName || question) && (
              <div className="text-[11px] text-center mt-1 pb-1 border-b border-stone-300">
                {clientName ? <strong>{clientName}: </strong> : null}
                {question}
              </div>
            )}
          </div>

          {/* Key Prasanna Indicators Strip */}
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5 text-xs">
            <div className="p-3 rounded-xl bg-white dark:bg-[#1E1815] border border-amber-200 dark:border-stone-700">
              <div className="text-[10px] font-bold uppercase text-amber-800 dark:text-amber-400">{tr('Udaya Lagna', 'உதய லக்னம்')}</div>
              <div className="text-sm font-black text-[#7A1A22] dark:text-amber-300 mt-0.5">
                {isTa ? RASHIS[prasannaData.udayaRasi]?.ta : RASHIS[prasannaData.udayaRasi]?.en}
              </div>
            </div>
            <div className="p-3 rounded-xl bg-white dark:bg-[#1E1815] border border-emerald-200 dark:border-stone-700">
              <div className="text-[10px] font-bold uppercase text-emerald-800 dark:text-emerald-400">{tr(`Aruda (#${arudaNumber})`, `ஆரூடம் (#${arudaNumber})`)}</div>
              <div className="text-sm font-black text-emerald-700 dark:text-emerald-300 mt-0.5">
                {isTa ? RASHIS[prasannaData.arudaRasi]?.ta : RASHIS[prasannaData.arudaRasi]?.en}
              </div>
            </div>
            <div className="p-3 rounded-xl bg-white dark:bg-[#1E1815] border border-rose-200 dark:border-stone-700">
              <div className="text-[10px] font-bold uppercase text-rose-800 dark:text-rose-400">{tr('Kavippu', 'கவிப்பு')}</div>
              <div className="text-sm font-black text-rose-700 dark:text-rose-300 mt-0.5">
                {isTa ? RASHIS[prasannaData.kavippuRasi]?.ta : RASHIS[prasannaData.kavippuRasi]?.en}
              </div>
            </div>
            <div className="p-3 rounded-xl bg-white dark:bg-[#1E1815] border border-amber-200 dark:border-stone-700">
              <div className="text-[10px] font-bold uppercase text-amber-800 dark:text-amber-400">{tr('Hora Lord', 'ஹோரை')}</div>
              <div className="text-sm font-black text-slate-900 dark:text-stone-100 mt-0.5">
                {isTa ? prasannaData.hora.ta : (/hora$/i.test(prasannaData.hora.en || '') ? prasannaData.hora.en : `${prasannaData.hora.en} Hora`)}
              </div>
            </div>
            <div className="p-3 rounded-xl bg-white dark:bg-[#1E1815] border border-indigo-200 dark:border-stone-700">
              <div className="text-[10px] font-bold uppercase text-indigo-800 dark:text-indigo-300">{tr('Prasanna Star', 'பிரசன்ன நட்சத்திரம்')}</div>
              <div className="text-sm font-black text-indigo-900 dark:text-indigo-200 mt-0.5">
                {prasannaData.moonP ? (isTa ? NAKSHATRAS[prasannaData.moonP.nakshatra]?.ta : NAKSHATRAS[prasannaData.moonP.nakshatra]?.en) : '—'}
              </div>
            </div>
          </div>

          {/* Karya Siddhi Verdict Card */}
          <div className={`rounded-2xl border p-4 space-y-2 ${
            prasannaData.verdict.key === 'good'
              ? 'bg-emerald-50/80 dark:bg-emerald-950/30 border-emerald-300 dark:border-emerald-800/50'
              : prasannaData.verdict.key === 'moderate'
              ? 'bg-amber-50/80 dark:bg-amber-950/30 border-amber-300 dark:border-amber-800/50'
              : 'bg-rose-50/80 dark:bg-rose-950/30 border-rose-300 dark:border-rose-800/50'
          }`}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 font-black text-sm text-slate-900 dark:text-stone-100">
                {prasannaData.verdict.key === 'good' ? <CheckCircle2 className="w-5 h-5 text-emerald-600" /> : prasannaData.verdict.key === 'moderate' ? <AlertTriangle className="w-5 h-5 text-amber-600" /> : <XCircle className="w-5 h-5 text-rose-600" />}
                <span>{tr('Karya Siddhi Verdict:', 'காரிய சித்தி பலன்:')} {isTa ? prasannaData.verdict.ta : prasannaData.verdict.en}</span>
              </div>
              <span className="px-3 py-1 rounded-full bg-white dark:bg-stone-900 border border-black/10 font-black text-xs">
                {prasannaData.score}%
              </span>
            </div>
            <ul className="list-disc pl-5 text-xs text-slate-700 dark:text-stone-300 space-y-1">
              {(isTa ? prasannaData.reasonsTa : prasannaData.reasonsEn).map((r, i) => <li key={i}>{r}</li>)}
              {prasannaData.tara && (
                <li>
                  <strong>{tr('Client Tara Balam:', 'ஜென்ம தாரா பலம்:')}</strong>{' '}
                  {isTa ? `${prasannaData.tara.ta} — ${prasannaData.tara.descTa}` : `${prasannaData.tara.en} — ${prasannaData.tara.descEn}`}
                </li>
              )}
            </ul>
          </div>

          {/* Prasanna Rasi (D1) Square Chart */}
          <div className="flex justify-center">
            <div className="w-full max-w-[440px]">
              {renderChart(false)}
            </div>
          </div>

          {/* JAMAKOL AARUDAM (DUAL-RING CHART & 8-JAMA ANALYSIS) */}
          {prasannaData.jamakol && (
            <div className="bg-white dark:bg-[#1E1815] border-2 border-amber-300 dark:border-amber-800/60 rounded-2xl p-4 space-y-3.5 shadow-xs">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-amber-200 dark:border-stone-800 pb-2.5">
                <div>
                  <span className="text-[10.5px] font-black uppercase tracking-wider text-amber-800 dark:text-amber-400">
                    {tr('Traditional Tamil Horary System', 'பாரம்பரிய தமிழ் பிரசன்ன முறை')}
                  </span>
                  <h3 className="text-sm sm:text-base font-black text-[#7A1A22] dark:text-amber-300">
                    {tr('Jamakol Aarudam (ஜாமக்கோள் ஆரூடம்) — Dual-Ring Chart', 'ஜாமக்கோள் ஆரூடம் — உள்வட்டம் & வெளிவட்டம்')}
                  </h3>
                </div>
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span className="px-2.5 py-1 rounded-lg bg-amber-100 dark:bg-amber-950/50 font-black text-[#7A1A22] dark:text-amber-300">
                    {prasannaData.jamakol.isDay ? tr(`Day Jama ${prasannaData.jamakol.jamaNum}/8`, `பகல் ஜாமம் ${prasannaData.jamakol.jamaNum}/8`) : tr(`Night Jama ${prasannaData.jamakol.jamaNum}/8`, `இரவு ஜாமம் ${prasannaData.jamakol.jamaNum}/8`)}
                  </span>
                  <span className="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-stone-800 font-mono text-[11px] font-bold">
                    {prasannaData.jamakol.jamaSpan}
                  </span>
                  <span className="px-2.5 py-1 rounded-lg bg-emerald-100 dark:bg-emerald-950/50 font-bold text-emerald-900 dark:text-emerald-300">
                    {tr('Jama Lord:', 'ஜாம அதிபதி:')} {isTa ? prasannaData.jamakol.jamaLord.ta : prasannaData.jamakol.jamaLord.en}
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
                {/* Dual-Ring Jamakol Chart */}
                <div className="lg:col-span-7 flex justify-center">
                  <div className="grid grid-cols-4 grid-rows-4 gap-0.5 text-[10px] font-bold text-center aspect-square w-full max-w-[440px] border-2 border-[#7A1A22] bg-amber-50/30 dark:bg-stone-900 p-0.5 rounded-lg">
                    {SOUTH_INDIAN_GRID.map((cell) => {
                      const innerOcc = (prasannaData.allPlanets || prasannaData.planets).filter((p) => p.rasi === cell.rasi);
                      const outerOcc = prasannaData.jamakol.outerByRasi[cell.rasi] || [];
                      const isUdaya = cell.rasi === prasannaData.jamakol.jkUdayaRasi;
                      const isAruda = cell.rasi === prasannaData.jamakol.jkArudaRasi;
                      const isKavippu = cell.rasi === prasannaData.jamakol.jkKavippuRasi;
                      return (
                        <div
                          key={`jk-${cell.rasi}`}
                          style={{ gridRowStart: cell.row + 1, gridColumnStart: cell.col + 1 }}
                          className={`border border-amber-400/70 dark:border-stone-700 flex flex-col justify-between overflow-hidden ${
                            isKavippu ? 'bg-rose-50/90 dark:bg-rose-950/30' : isUdaya ? 'bg-amber-100/70 dark:bg-amber-950/40' : 'bg-white dark:bg-[#1E1815]'
                          }`}
                        >
                          {/* Outer Ring Strip: Jamakol Grahas & Udaya/Aruda/Kavippu */}
                          <div className="bg-[#7A1A22]/10 dark:bg-amber-950/50 border-b border-amber-300/60 dark:border-stone-700 px-1 py-0.5 flex flex-wrap items-center justify-center gap-x-1 text-[8.5px] font-black text-[#7A1A22] dark:text-amber-300 leading-tight">
                            {isUdaya && <span className="px-1 rounded bg-[#7A1A22] text-white">{isTa ? 'உத' : 'UD'}</span>}
                            {isAruda && <span className="px-1 rounded bg-emerald-700 text-white">{isTa ? 'ஆரூ' : 'AR'}</span>}
                            {isKavippu && <span className="px-1 rounded bg-rose-700 text-white">{isTa ? 'கவி' : 'KV'}</span>}
                            {outerOcc.map((og) => (
                              <span key={og.id}>
                                {isTa ? og.ta : og.en}
                                {og.deg ? <span className="opacity-75 font-mono text-[7.5px] ml-0.5">{og.deg}</span> : null}
                              </span>
                            ))}
                          </div>
                          {/* Inner Box: Gochara Planets (with Lagna & Mandi) */}
                          <div className="p-1 flex flex-wrap justify-center gap-x-1 items-center my-auto text-[9.5px]">
                            {innerOcc.map((p) => (
                              <span
                                key={p.id}
                                className={
                                  p.id === 'lagna'
                                    ? 'text-indigo-800 dark:text-indigo-300 font-black'
                                    : p.id === 'mandi'
                                      ? 'text-purple-800 dark:text-purple-300 font-bold'
                                      : 'text-slate-800 dark:text-stone-200'
                                }
                              >
                                {p.id === 'lagna' ? (isTa ? 'லக்' : 'Lag') : (isTa ? (SHORT_TA[p.id] || p.id) : (SHORT_EN[p.id] || p.id))}
                              </span>
                            ))}
                          </div>
                          <div className="text-[7.5px] text-slate-400 px-1 text-right leading-none pb-0.5">
                            {isTa ? cell.ta : cell.en}
                          </div>
                        </div>
                      );
                    })}
                    <div
                      style={{ gridRowStart: 2, gridRowEnd: 4, gridColumnStart: 2, gridColumnEnd: 4 }}
                      className="relative overflow-hidden border-2 border-[#7A1A22] bg-amber-100/50 dark:bg-stone-900 flex flex-col items-center justify-center p-2 text-center"
                    >
                      <img src="/sri-yantra-center.png" alt="" aria-hidden="true" className="pointer-events-none select-none absolute inset-0 m-auto w-[78%] h-[78%] object-contain opacity-[0.14]" />
                      <span className="relative z-10 text-xs font-black text-[#7A1A22] dark:text-amber-300">
                        {tr('JAMAKOL AARUDAM', 'ஜாமக்கோள் ஆரூடம்')}
                      </span>
                      <span className="relative z-10 text-[9.5px] text-stone-700 dark:text-stone-300 mt-0.5 font-semibold">
                        {tr('Top Strip: Outer Jamakol', 'மேல்: வெளிவட்டம்')}
                      </span>
                      <span className="relative z-10 text-[9.5px] text-stone-600 dark:text-stone-400">
                        {tr('Center: Inner Gochara', 'உள்: கோச்சாரம்')}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Jamakol Result, Indications & Legend */}
                <div className="lg:col-span-5 space-y-2.5 text-xs">
                  {/* Jamakol Ud / Ar / Kv Quick Summary */}
                  <div className="grid grid-cols-3 gap-1.5">
                    <div className="p-2 rounded-lg bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/60">
                      <div className="text-[9.5px] font-bold uppercase text-amber-800 dark:text-amber-400">{tr('Udayam (UD)', 'உதயம் (உத)')}</div>
                      <div className="font-black text-[#7A1A22] dark:text-amber-300 mt-0.5">
                        {isTa ? RASHIS[prasannaData.jamakol.jkUdayaRasi]?.ta : RASHIS[prasannaData.jamakol.jkUdayaRasi]?.en}
                      </div>
                      <div className="text-[10px] font-mono text-slate-600 dark:text-stone-400">{prasannaData.jamakol.jkUdayaDeg}</div>
                    </div>
                    <div className="p-2 rounded-lg bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800/60">
                      <div className="text-[9.5px] font-bold uppercase text-emerald-800 dark:text-emerald-400">{tr('Aarudam (AR)', 'ஆரூடம் (ஆரூ)')}</div>
                      <div className="font-black text-emerald-800 dark:text-emerald-300 mt-0.5">
                        {isTa ? RASHIS[prasannaData.jamakol.jkArudaRasi]?.ta : RASHIS[prasannaData.jamakol.jkArudaRasi]?.en}
                      </div>
                      <div className="text-[10px] font-mono text-slate-600 dark:text-stone-400">{prasannaData.jamakol.jkArudaDeg}</div>
                    </div>
                    <div className="p-2 rounded-lg bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-800/60">
                      <div className="text-[9.5px] font-bold uppercase text-rose-800 dark:text-rose-400">{tr('Kavippu (KV)', 'கவிப்பு (கவி)')}</div>
                      <div className="font-black text-rose-800 dark:text-rose-300 mt-0.5">
                        {isTa ? RASHIS[prasannaData.jamakol.jkKavippuRasi]?.ta : RASHIS[prasannaData.jamakol.jkKavippuRasi]?.en}
                      </div>
                      <div className="text-[10px] font-mono text-slate-600 dark:text-stone-400">{prasannaData.jamakol.jkKavippuDeg}</div>
                    </div>
                  </div>

                  {/* Jamakol Result Banner */}
                  <div className={`p-3 rounded-xl border flex items-center justify-between gap-2 ${
                    prasannaData.jamakol.jkTone === 'emerald'
                      ? 'bg-emerald-50/90 dark:bg-emerald-950/30 border-emerald-300 dark:border-emerald-800 text-emerald-900 dark:text-emerald-200'
                      : prasannaData.jamakol.jkTone === 'rose'
                        ? 'bg-rose-50/90 dark:bg-rose-950/30 border-rose-300 dark:border-rose-800 text-rose-900 dark:text-rose-200'
                        : 'bg-amber-50/90 dark:bg-amber-950/30 border-amber-300 dark:border-amber-800 text-amber-900 dark:text-amber-200'
                  }`}>
                    <div>
                      <div className="text-[10px] font-bold uppercase opacity-80">{tr('Jamakol Result', 'ஜாமக்கோள் முடிவு')}</div>
                      <div className="font-black text-xs mt-0.5">
                        {isTa ? prasannaData.jamakol.jkVerdictTa : prasannaData.jamakol.jkVerdictEn}
                      </div>
                    </div>
                    <span className="px-2 py-0.5 rounded-full text-[11px] font-black bg-white/80 dark:bg-stone-900/80 border border-current/20 shrink-0">
                      {prasannaData.jamakol.jkScore}%
                    </span>
                  </div>

                  {/* Jamakol Indications */}
                  <div className="p-3 rounded-xl bg-amber-50/70 dark:bg-stone-900 border border-amber-200 dark:border-stone-700 space-y-1.5">
                    <div className="font-black text-[#7A1A22] dark:text-amber-300">
                      {tr('Jamakol Indications & Kavippu Reading', 'ஜாமக்கோள் அறிகுறிகள் & கவிப்பு பலன்')}
                    </div>
                    <ul className="list-disc pl-4 space-y-1 text-slate-700 dark:text-stone-300 leading-relaxed">
                      {(isTa ? prasannaData.jamakol.notesTa : prasannaData.jamakol.notesEn).map((n, idx) => (
                        <li key={idx}>{n}</li>
                      ))}
                    </ul>
                  </div>

                  <div className="p-3 rounded-xl bg-slate-50 dark:bg-stone-900 border border-slate-200 dark:border-stone-700 space-y-1 text-[11px]">
                    <div className="font-bold text-slate-800 dark:text-stone-200">{tr('Chart Legend', 'குறியீடுகள்')}</div>
                    <div className="flex flex-wrap gap-2">
                      <span><strong className="text-[#7A1A22]">{isTa ? 'உத' : 'UD'}:</strong> {tr('Udayam', 'உதயம்')}</span>
                      <span><strong className="text-emerald-700">{isTa ? 'ஆரூ' : 'AR'}:</strong> {tr('Aarudam', 'ஆரூடம்')}</span>
                      <span><strong className="text-rose-700">{isTa ? 'கவி' : 'KV'}:</strong> {tr('Kavippu', 'கவிப்பு')}</span>
                      <span><strong className="text-indigo-800 dark:text-indigo-300">{isTa ? 'லக்' : 'Lag'}:</strong> {tr('Lagna', 'லக்னம்')}</span>
                      <span><strong className="text-purple-800 dark:text-purple-300">{isTa ? 'மாந்தி' : 'Man'}:</strong> {tr('Mandi', 'மாந்தி')}</span>
                      <span><strong>{isTa ? 'பாம்பு' : 'Snk'}:</strong> {tr('Snake (Pambu / Rahu)', 'பாம்பு (ராகு)')}</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Planetary Positions Table */}
          <div className="bg-white dark:bg-[#1E1815] border border-amber-200 dark:border-stone-700 rounded-xl overflow-hidden">
            <div className="bg-amber-100/80 dark:bg-stone-800 px-3 py-2 text-xs font-black text-[#7A1A22] dark:text-amber-300 border-b border-amber-200 dark:border-stone-700">
              {tr('Planetary Positions at Question Moment', 'பிரசன்ன நேர கிரக நிலைகள்')}
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-xs border-collapse">
                <thead>
                  <tr className="bg-slate-50 dark:bg-stone-900 border-b border-slate-200 dark:border-stone-700 text-left font-bold">
                    <th className="px-3 py-1.5">{tr('Planet', 'கிரகம்')}</th>
                    <th className="px-3 py-1.5">{tr('Rasi', 'ராசி')}</th>
                    <th className="px-3 py-1.5">{tr('Degree', 'பாகை')}</th>
                    <th className="px-3 py-1.5">{tr('Nakshatra & Pada', 'நட்சத்திரம் & பாதம்')}</th>
                  </tr>
                </thead>
                <tbody>
                  {(prasannaData.allPlanets || prasannaData.planets).map((p) => (
                    <tr key={p.id} className="border-b border-slate-100 dark:border-stone-800">
                      <td className="px-3 py-1.5 font-bold">
                        {isTa ? (p.info?.ta || p.id) : (p.info?.en || p.id)}
                        {p.isRetrograde ? (isTa ? ' (வ)' : ' (R)') : ''}
                      </td>
                      <td className="px-3 py-1.5">{isTa ? RASHIS[p.rasi]?.ta : RASHIS[p.rasi]?.en}</td>
                      <td className="px-3 py-1.5 font-mono text-[11px]">{p.degInSign || '—'}</td>
                      <td className="px-3 py-1.5">
                        {isTa ? NAKSHATRAS[p.nakshatra]?.ta : NAKSHATRAS[p.nakshatra]?.en} ({isTa ? `பா ${p.pada || 1}` : `Pd ${p.pada || 1}`})
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
      <TabDisclaimer variant="prasannam" />
    </div>
  );
}
