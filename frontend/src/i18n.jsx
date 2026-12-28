import React, { createContext, useContext, useState, useEffect, useRef } from 'react';
import { translateTextToLang } from './utils/multiLangDict';
import { lookupKannadaDict, normalizeKannadaAstrologyText } from './utils/kannadaDict';
import { API } from './api';

export const LANGUAGES = [
  { code: 'en', label: 'English', native: 'English' },
  { code: 'kn', label: 'Kannada', native: 'ಕನ್ನಡ' },
  { code: 'ta', label: 'Tamil', native: 'தமிழ்' },
  { code: 'hi', label: 'Hindi', native: 'हिंदी' },
  { code: 'te', label: 'Telugu', native: 'తెలుగు' },
  { code: 'bn', label: 'Bengali', native: 'বাংলা' },
];

export const translations = {
  en: {
    // Platform & Navbar
    platformTitle: 'ASTROJIT',
    tagline: 'Vedic Astrology & Spiritual Platform',
    selectLanguage: 'Select Language',
    logout: 'Logout',
    signIn: 'Sign In',
    register: 'Register',
    roleCompanyAdmin: 'Company (JIT Admin)',
    roleAstrologerPortal: 'Astrologer Portal',
    roleVendorPortal: 'Vendor Portal',
    roleClientUser: 'Client / User',
    clientPortal: 'Client Portal',
    namaste: 'Welcome',
    born: 'Born',
    place: 'Place',
    mob: 'Mobile',
    dailyPanchangam: 'Daily Panchangam',
    onePageHoroscope: 'One-Page Horoscope',
    matchmaking: 'Marriage Compatibility',
    bookConsultation: 'Book Astrologer Slot',
    spiritualShop: 'Puja & Spiritual Shop',
    appointments: 'Appointments',
    online: 'Online',
    offline: 'Offline',
    weAlsoHaveMatrimony: 'We also have Matrimony',
    matrimonyTagline: 'Vedic Matchmaking & Profiles',
    matrimonyModalTitle: 'Astrojit Vedic Matrimony',
    matrimonyModalSubtitle: 'Discover verified life partners with authentic 10 Poruthams & 36 Gunas Vedic alignment.',
    matrimonyFeature1: 'Vedic Kundli & 10 Poruthams Compatibility Verified by Pandits',
    matrimonyFeature2: 'Respectful Family Cultural, Gotra & Nakshatra Alignment',
    matrimonyFeature3: 'Private Consultations with Senior Astrologers for Dosha Remedies',
    btnExploreCompatibility: 'Check 36 Gunas Compatibility',
    btnRegisterProfile: 'Register Matrimony Profile',
    matrimonyInquirySuccess: 'Thank you! Your Matrimony inquiry has been received. Our marriage coordinator will connect with you.',
    bookSlot: 'Book Consultation Slot',
    whatsappAlerts: 'Receive on WhatsApp',
    auspiciousMuhurats: 'Auspicious Muhurats',
    inauspiciousPeriods: 'Inauspicious Timings',
    previousDay: 'Previous Day',
    nextDay: 'Next Day',
    today: 'Today',
    tithi: 'Tithi',
    nakshatra: 'Nakshatra',
    yoga: 'Yoga',
    karana: 'Karana',
    vaar: 'Weekday',
    sunrise: 'Sunrise',
    sunset: 'Sunset',
    rahuKalam: 'Rahu Kalam',
    yamagandam: 'Yamagandam',
    gulikaKalam: 'Gulika Kalam',
    abhijitMuhurat: 'Abhijit Muhurat',
    brahmaMuhurat: 'Brahma Muhurat',
    amritKalam: 'Amrit Kalam',
    lagna: 'Ascendant',
    rashi: 'Moon Sign',
    sunSign: 'Sun Sign',
    printPdf: 'Print / Save PDF',
    sadeSati: 'Shani Sade Sati Status',
    transits: 'Current Planetary Transits',
    matchScore: '36 Gunas Compatibility',
    groom: 'Groom',
    bride: 'Bride',
    calculateMatch: 'Calculate Compatibility',

    // Astrologer Profile Strip
    astrologicalFirm: 'Astrological Firm',
    individualAstrologer: 'Individual Astrologer',
    onlineAccepting: 'Online (Accepting Consults)',
    offlineStatus: 'Offline',
    contactLabel: 'Contact',
    expLabel: 'Exp',
    yearsSuffix: 'Years',
    languagesLabel: 'Languages',
    yourReferralCode: 'Your Referral Code:',
    copyCodeTitle: 'Copy Code',
    referredCountLabel: 'Referred',

    // Astrologer Dashboard Tabs
    tabAppointments: 'Consultations & Appointments',
    tabHoroscopeDossier: 'Horoscope Dossier (Kundli)',
    tabClientSearch: 'Client Horoscope History',
    tabMatchmaking: 'Matchmaking Requests',
    tabReferred: 'Referred Clients',

    // Tab: Horoscope Dossier
    horoDossierTitle: 'Vedic Horoscope Generation & Dossier (Janma Kundli)',
    horoDossierDesc: 'Generate certified Vedic Horoscopes matching classical Thirukanitha standards. Choose between 1-Page Summary Patrika and Full 51-Page Comprehensive Dossier Book.',
    manualCoordsTab: '✍️ Manual Birth Coordinates',
    selectReferredTab: '👥 Select from Referred Clients',
    registerClientTab: '➕ Register & Save New Client',
    clientReceiptBtn: '🧾 Receipt',
    saveAndRegisterLabel: 'Register client account & create login credentials (Save to My Clients & issue official receipt)',
    nativeNameLabel: 'Native Name *',
    fatherNameLabel: "Father's Name",
    motherNameLabel: "Mother's Name",
    nativePlaceLabel: 'Native Place / Town',
    dobLabel: 'Date of Birth *',
    dobTimeLabel: 'Time of Birth *',
    birthPlaceLabel: 'Birth Place / City',
    genderLabel: 'Gender',
    generateHoroBtn: 'Generate Horoscope',
    synthesizingEphemeris: 'Synthesizing Thirukanitha Vedic Ephemeris & Charts...',
    noReferredClientsHoroNotice: 'No clients registered under your referral code yet. You can use the "Manual Birth Coordinates" tab above to compute a horoscope for any native.',
    generateArrow: 'Generate →',

    // Page formats
    fmt1Page: '1 Page',
    fmt7Page: '7 Pages',
    fmt18Page: '18 Pages',
    fmt21Page: '21 Pages',
    fmt25Page: '25 Pages',
    fmt33Page: '33 Pages',
    fmt51Page: '51 Pages',

    // Consultations & Appointments
    consultationSessionsTitle: 'Consultation Sessions & Client Appointments',
    consultationSessionsDesc: 'Review scheduled client consultations, inspect their submitted queries, and record expert resolutions & Vedic remedies.',
    pendingResolutionBadge: 'Pending Resolution',
    refreshBtn: 'Refresh',
    refreshing: 'Refreshing...',
    scheduledUpcomingTitle: 'Scheduled / Upcoming Appointments',
    noPendingConsultations: 'No active pending consultations at this time.',
    topicAreaLabel: 'Topic / Area:',
    clientSubmittedQueryLabel: "Client's Query to Ask:",
    officeVenueLabel: 'Office Venue:',
    idLabel: 'ID:',
    bookedLabel: 'Booked:',
    startVideoBtn: 'Start Video',
    enterResolutionBtn: 'Enter Resolution & Complete Consultation',
    completedConsultationsTitle: 'Completed Consultations & Archived Resolutions',
    noCompletedConsultations: 'No completed consultations yet.',
    completedBadge: 'Completed',
    conductedLabel: 'Conducted:',
    viewEditResolutionBtn: 'View / Edit Resolution',
    deliveredResolutionLabel: 'Delivered Resolution / Answer:',
    prescribedRemediesLabel: 'Prescribed Vedic Remedies:',
    consultationResolutionWorkspace: 'Consultation Resolution Workspace',
    astrologerAnswerHeading: "Astrologer's Expert Answer & Resolution to Client Query *",
    astrologerAnswerPlaceholder: "Enter your detailed astrological evaluation, planetary transit insights, house analysis, and definitive guidance addressing the client's questions...",
    prescribedRemediesHeading: 'Prescribed Vedic Remedies & Pujas *',
    prescribedRemediesPlaceholder: 'Prescribe specific daily Mantras (with count), Gemstones, Fasting days, Yantras, Daan/charity, or Temple archana / homams...',
    privateAstrologerNotesHeading: 'Private Astrologer Notes (Optional - For your eyes only)',
    privateAstrologerNotesPlaceholder: 'Confidential observations, charts, or reminders for next consultation...',
    resolutionConfidentialNotice: 'This resolution and prescribed remedies will be securely stored and made visible strictly to the client in their client portal.',
    cancelBtn: 'Cancel',
    deliverResolutionBtn: 'Deliver Resolution to Client',

    // Client Mobile Search
    clientSearchTitle: 'Client Dossier Search by Mobile Number',
    clientSearchDesc: "Enter any client's registered mobile number to retrieve their registration details, birth chart, and one-page Vedic horoscope.",
    searchMobilePlaceholder: 'Enter client mobile number (e.g. 9123456789)...',
    searchBtn: 'Search',
    quickTestLabel: 'Quick Test:',
    matchingClientsFound: 'Matching Clients',
    foundSuffix: 'Found',
    clickClientToGen: 'Click client to generate full Kundli',
    viewingKundliFor: 'Viewing Kundli for:',
    backToSearch: '← Back to search',
    computingBirthChart: 'Computing client birth chart & ephemeris...',

    // Matchmaking Requests
    matrimonialRequestsTitle: 'Matrimonial Matchmaking Requests from Clients',
    matrimonialRequestsDesc: 'Review birth coordinates submitted by clients, verify Ashtakoota 36 Gunas & Manglik Dosha, and deliver certified astrological suggestions and Vedic remedies.',
    pendingReviewBadge: 'Pending Review',
    noMatchRequestsYet: 'No client matchmaking requests assigned to you yet.',
    noMatchRequestsSubtext: 'When clients select your profile or register using your code and request a Kundli match, it will appear here.',
    completedAndSentBadge: 'Completed & Sent',
    pendingYourReviewBadge: 'Pending Your Review',
    subscriberRequestBadge: 'Subscriber Request',
    clientSubmittedOn: 'Submitted:',
    reviewAndSendBtn: 'Review & Send Results',
    viewEditReviewBtn: 'View / Edit Review',
    groomBoyLabel: 'Groom (Boy):',
    brideGirlLabel: 'Bride (Girl):',
    clientNoteQueryLabel: 'Client Note / Query:',
    verdictDeliveredLabel: 'Verdict Delivered:',
    reviewPanelTitle: 'Astrologer Consultation Review Panel',
    astrologerVerdictOfficial: 'Astrologer Official Verdict / Recommendation *',
    verdictHighlyRecommended: 'Highly Recommended (Shubha Vivaha)',
    verdictRecommendedWithRemedies: 'Recommended with Vedic Remedies',
    verdictNeutral: 'Neutral / Proceed with Caution',
    verdictNotRecommended: 'Not Recommended (Inauspicious Dosha)',
    expertSuggestionsHeading: 'Expert Suggestions & Planetary Analysis *',
    expertSuggestionsPlaceholder: "Write your professional reading of the couple's compatibility, emotional bonding, and longevity...",
    prescribedRemediesReviewHeading: 'Prescribed Vedic Remedies & Auspicious Guidance *',
    prescribedRemediesReviewPlaceholder: 'Specify temple archana, fasting days, auspicious dates, or gemstones...',
    sendOfficialReviewBtn: 'Send Official Review to Client',
    needManualCalcToggle: '▼ Need to manually calculate a new couple?',
    hideManualCalcToggle: '▲ Hide Custom Calculator',

    // Referred Clients Network
    referredNetworkTitle: 'Clients Registered with Your Referral Code',
    registeredUsingCode: 'Registered using code',
    totalClientsBadge: 'Total',
    noReferredClientsYet: 'No clients have registered with this referral code yet.',
    thClientName: 'Client Name',
    thMobile: 'Mobile',
    thDobTime: 'Date & Time of Birth',
    thBirthPlace: 'Birth Place',
    thAction: 'Action',
    btnViewKundli: 'View Kundli',

    // Slot Booking & Client Side
    selectAstrologerFirm: 'Select Astrologer / Consultancy *',
    yourReferredAstrologer: 'Your Referred Astrologer',
    appointmentMode: 'Appointment Mode',
    modeOnlineVideo: 'Online Video Consultation',
    modeOfflineChamber: 'Offline Consultation (Office / Chamber)',
    modePlatformChat: 'Live In-Platform Chat',
    dateLabel: 'Date *',
    timeSlotLabel: 'Time Slot *',
    customTimeSlot: 'Request Custom Time Slot',
    enterPreferredTime: 'Enter your preferred consultation time (e.g. 05:00 PM)...',
    topicQueryAreaLabel: 'Topic / Query Area *',
    queryToAskLabel: 'Query to Ask with Astrologer *',
    queryToAskPlaceholder: 'Enter the exact questions, life dilemmas, career choices, or marital concerns you want the astrologer to evaluate...',
    confirmAppointmentBtn: 'Confirm Appointment',
    bookingConfirmedSuccess: 'Appointment Booked Successfully!',
    bookingIdLabel: 'Booking ID:',
    consultationTypeLabel: 'Consultation Type:',
    dateSlotLabel: 'Date & Slot:',
    queryAreaDisplayLabel: 'Query Area:',
    officeAddressDisplayLabel: 'Office / Clinic Address:',
    bookingDoneBtn: 'Done & View Appointments',

    // Modal Titles & Query Areas
    modalBookConsultationTitle: 'Book 1-on-1 Astrologer Consultation Slot',
    modalBookConsultationSubtitle: 'Private video, audio, or chamber Kundli reading session',
    qaHoroscope: 'Horoscope (Janma Kundli & Predictions)',
    qaKundaliMatching: 'Kundali (Marriage / Matchmaking Review)',
    qaNumerology: 'Numerology (Name & Life Path Balancing)',
    qaVastu: 'Vastu Shastra (Home, Office & Energy Alignment)',
    qaCareerFinance: 'Career, Business & Financial Growth',
    qaHealthLongevity: 'Health, Vitality & Medical Astrology',
    qaMuhuratSelection: 'Muhurat (Auspicious Dates for Ceremonies)',
    qaGemstoneRemedies: 'Gemstones, Mantras & Dosha Remedies',
    privateVideoStream: 'Private video stream',
    inPersonChamberVisit: 'In-person chamber visit',
    realTimeConsultation: 'Real-time consultation',
    recordedForPrivateReview: 'Recorded for private astrologer review',
    selectSpecialistWithin: 'Select Specialist within',
    optionToChangeSpecialist: '(Option to change specialist anytime)',

    // Panchangam Extras
    moonrise: 'Moonrise',
    moonset: 'Moonset',
    vikramSamvat: 'Vikram Samvat',
    shakaSamvat: 'Shaka Samvat',
    ayana: 'Ayana',
    ritu: 'Ritu',

    // Marketplace
    marketplaceTitle: 'Sacred Marketplace & Vedic Remedial Services',
    marketplaceSubtitle: 'Verified products, energized gemstones, rudraksha, and sacred ritual services supplied by certified Astrojit vendors',
    orderBookBtn: 'Order / Book',
    byVendor: 'By:',
    loadingDivineItems: 'Loading divine items...',

    // Client Appointments Tracker
    consultationsTrackerTitle: 'Consultations & Appointment Tracker',
    consultationsTrackerSubtitle: 'Track scheduled consultations, submitted queries, astrologer answers, and personalized Vedic remedies',
    btnBookNewSlot: '+ Book New Consultation Slot',
    upcomingConsultations: 'Upcoming Consultations',
    activeBookingsLabel: 'Active 1-on-1 bookings',
    noUpcomingApts: 'No upcoming appointments. Click "+ Book New Consultation Slot" to schedule a session!',
    yourQueryToAstrologer: 'Your Query to Astrologer:',
    chamberVenue: 'Chamber / Office Venue:',
    viewDirections: 'View Office Directions',
    openChat: 'Open Consultation Chat',
    joinVideoSession: 'Join Video Session',
    previousMeetingsTitle: 'Previous Meeting Queries, Resolutions & Remedies',
    archivedGuidanceSubtitle: 'Archived expert guidance and prescribed remedies recorded by your astrologer',
    strictlyPrivateBadge: 'Strictly Private • Visible only to you & your Astrologer',
    noCompletedRecords: "No completed consultation records yet. After your upcoming appointment is conducted, the astrologer's answers and remedies will appear here.",
    completedVerifiedBadge: 'Completed & Verified',
    conductedOn: 'Conducted:',
    astrologerAnswerHeading: "Astrologer's Expert Answer & Resolution:",
    prescribedRemediesHeading: 'Prescribed Vedic Remedies & Solutions:',
    downloadConsultationSummary: 'Download / Print Consultation Summary',

    // Governance & Super Admin
    superAdminPortal: 'Super Admin Portal',
    centralizedGovernance: 'JIT Centralized Governance',
    companyHqTitle: 'Astrojit (JIT) Headquarters',
    companyHqDesc: 'Complete administrative oversight across Clients, Astrologers, Vendors, Marketplace and Consultations',
    refreshRecords: 'Refresh Records',
    tabOverview: 'System Overview',
    tabClients: 'All Clients',
    tabAstrologers: 'Astrologer Network',
    tabVendors: 'Certified Vendors',
    tabProducts: 'Marketplace Inventory',
    tabInspectKundli: 'Inspect Client Kundli',

    // Vendor Portal
    certifiedVendor: 'Certified Vendor',
    gstLabel: 'GST / Reg',
    proprietorLabel: 'Proprietor',
    addItemBtn: 'Add Item / Sacred Ritual',
  },

  ta: {
    // Platform & Navbar
    platformTitle: 'ஆஸ்ட்ரோஜித்',
    tagline: 'வೈதீக ஜோதிடம் மற்றும் ஆன்மீக தளம்',
    selectLanguage: 'மொழியைத் தேர்ந்தெடுக்கவும்',
    logout: 'வெளியேறு',
    signIn: 'உள்நுழைக',
    register: 'பதிவு செய்க',
    roleCompanyAdmin: 'நிறுவன நிர்வாகி (JIT Admin)',
    roleAstrologerPortal: 'ஜோதிடர் தளம்',
    roleVendorPortal: 'விற்பனையாளர் தளம்',
    roleClientUser: 'வாடிக்கையாளர் / பயனர்',
    clientPortal: 'வாடிக்கையாளர் தளம்',
    namaste: 'வணக்கம்',
    born: 'பிறப்பு',
    place: 'இடம்',
    mob: 'மொபைல்',
    dailyPanchangam: 'தினசரி பஞ்சாங்கம்',
    onePageHoroscope: 'ஒரு பக்க ஜாதகம்',
    matchmaking: 'திருமணப் பொருத்தம்',
    bookConsultation: 'ஜோதிடர் ஆலோசனை பதிவு',
    spiritualShop: 'பூஜை & ஆன்மீக அங்காடி',
    appointments: 'சந்திப்புகள்',
    online: 'ஆன்லைன்',
    offline: 'ஆஃப்லைன்',
    weAlsoHaveMatrimony: 'எங்களிடம் மேட்ரிமோனியும் உள்ளது',
    matrimonyTagline: 'வைதீக வரன் தேடல் & ஜாதக பொருத்தம்',
    matrimonyModalTitle: 'ஆஸ்ட்ரோஜித் வைதீக மேட்ரிமோனி',
    matrimonyModalSubtitle: '10 பொருத்தங்கள் மற்றும் 36 குணங்கள் அடிப்படையில் சரியான வாழ்க்கைத் துணையை கண்டறியுங்கள்.',
    matrimonyFeature1: 'ஜோதிட வல்லுநர்களால் சரிபார்க்கப்பட்ட 10 பொருத்தங்கள் & செவ்வாய் தோஷ ஆய்வு',
    matrimonyFeature2: 'பாரம்பரிய குடும்பம், கோத்திரம் மற்றும் நட்சத்திர அடிப்படையிலான வரன்கள்',
    matrimonyFeature3: 'மூத்த ஜோதிடர்களுடன் தனிப்பட்ட நேரடி ஆலோசனை மற்றும் பரிகார வழிகாட்டுதல்',
    btnExploreCompatibility: 'திருமணப் பொருத்தம் காண்க',
    btnRegisterProfile: 'மேட்ரிமோனி சுயவிவரம் பதிவு செய்க',
    matrimonyInquirySuccess: 'நன்றி! உங்கள் மேட்ரிமோனி கோரிக்கை பெறப்பட்டது. எங்கள் திருமண ஒருங்கிணைப்பாளர் விரைவில் தொடர்புகொள்வார்.',
    bookSlot: 'ஆலோசனை நேரம் முன்பதிவு',
    whatsappAlerts: 'வாட்ஸ்அப்பில் பெறுக',
    auspiciousMuhurats: 'சுப முகூர்த்தங்கள்',
    inauspiciousPeriods: 'அசுப நேரங்கள்',
    previousDay: 'முந்தைய நாள்',
    nextDay: 'அடுத்த நாள்',
    today: 'இன்று',
    tithi: 'திதி',
    nakshatra: 'நட்சத்திரம்',
    yoga: 'யோகம்',
    karana: 'கரணம்',
    vaar: 'கிழமை',
    sunrise: 'சூரியோதயம்',
    sunset: 'சூரியாஸ்தமனம்',
    rahuKalam: 'இராகு காலம்',
    yamagandam: 'எமகண்டம்',
    gulikaKalam: 'குளிகை காலம்',
    abhijitMuhurat: 'அபிஜித் முகூர்த்தம்',
    brahmaMuhurat: 'பிரம்ம முகூர்த்தம்',
    amritKalam: 'அமிர்த காலம்',
    lagna: 'லக்னம்',
    rashi: 'ராசி',
    sunSign: 'சூரிய ராசி',
    printPdf: 'அச்சு / PDF சேமிக்க',
    sadeSati: 'ஏழரைச் சனி நிலை',
    transits: 'தற்போதைய கிரகப் பெயர்ச்சி',
    matchScore: '36 குணங்கள் பொருத்தம்',
    groom: 'மணமகன்',
    bride: 'மணமகள்',
    calculateMatch: 'பொருத்தம் காண்க',

    // Astrologer Profile Strip
    astrologicalFirm: 'ஜோதிட நிறுவனம்',
    individualAstrologer: 'தனிப்பட்ட ஜோதிடர்',
    onlineAccepting: 'ஆன்லைன் (ஆலோசனைக்கு தயார்)',
    offlineStatus: 'ஆஃப்லைன்',
    contactLabel: 'தொடர்புக்கு',
    expLabel: 'அனுபவம்',
    yearsSuffix: 'ஆண்டுகள்',
    languagesLabel: 'மொழிகள்',
    yourReferralCode: 'உங்கள் பரிந்துரை குறியீடு:',
    copyCodeTitle: 'குறியீட்டை நகலெடு',
    referredCountLabel: 'பரிந்துரைக்கப்பட்டவர்கள்',

    // Astrologer Dashboard Tabs
    tabAppointments: 'ஆலோசனைகள் & சந்திப்புகள்',
    tabHoroscopeDossier: 'ஜாதக ஆவணம் (ஜெனன ஜாதகம்)',
    tabClientSearch: 'வாடிக்கையாளர் ஜாதக வரலாறு',
    tabMatchmaking: 'திருமணப் பொருத்தக் கோரிக்கைகள்',
    tabReferred: 'பரிந்துரைக்கப்பட்ட வாடிக்கையாளர்கள்',

    // Tab: Horoscope Dossier
    horoDossierTitle: 'வைதீக ஜாதகக் கணிப்பு & ஆவணப் புத்தகம் (ஜெனன ஜாதகம்)',
    horoDossierDesc: 'திருக்கணித பஞ்சாங்க முறைப்படி துல்லியமான சான்றளிக்கப்பட்ட வைதீக ஜாதகம். 1-பக்க சுருக்க பத்திரிகை முதல் 51-பக்க விரிவான தொகுப்பு வரை தேர்வு செய்யலாம்.',
    manualCoordsTab: '✍️ கைமுறை பிறப்பு விவரங்கள்',
    selectReferredTab: '👥 பரிந்துரைக்கப்பட்ட வாடிக்கையாளர்களிலிருந்து தேர்வுசெய்க',
    registerClientTab: '➕ புதிய வாடிக்கையாளர் பதிவு & ரசீது',
    clientReceiptBtn: '🧾 ரசீது',
    saveAndRegisterLabel: 'வாடிக்கையாளர் கணக்கை பதிவு செய்து கடவுச்சொல் உருவாக்குக (என் வாடிக்கையாளர்களில் சேர்த்து ரசீது பெறுக)',
    nativeNameLabel: 'ஜாதகர் பெயர் *',
    fatherNameLabel: 'தந்தை பெயர்',
    motherNameLabel: 'தாய் பெயர்',
    nativePlaceLabel: 'சொந்த ஊர் / நகரம்',
    dobLabel: 'பிறந்த தேதி *',
    dobTimeLabel: 'பிறந்த நேரம் *',
    birthPlaceLabel: 'பிறந்த இடம் / நகரம்',
    genderLabel: 'பாலினம்',
    generateHoroBtn: 'ஜாதகத்தை உருவாக்கு',
    synthesizingEphemeris: 'திருக்கணித பஞ்சாங்க கணிப்பு & கட்டங்கள் கணிக்கப்படுகிறது...',
    noReferredClientsHoroNotice: 'உங்கள் பரிந்துரை குறியீட்டின் கீழ் இன்னும் வாடிக்கையாளர்கள் பதிவு செய்யவில்லை. மேலே உள்ள "கைமுறை பிறப்பு விவரங்கள்" தாவலைப் பயன்படுத்தி ஜாதகம் கணிக்கலாம்.',
    generateArrow: 'உருவாக்கு →',

    // Page formats
    fmt1Page: '1 பக்கம்',
    fmt7Page: '7 பக்கங்கள்',
    fmt18Page: '18 பக்கங்கள்',
    fmt21Page: '21 பக்கங்கள்',
    fmt25Page: '25 பக்கங்கள்',
    fmt33Page: '33 பக்கங்கள்',
    fmt51Page: '51 பக்கங்கள்',

    // Consultations & Appointments
    consultationSessionsTitle: 'ஆலோசனை அமர்வுகள் & வாடிக்கையாளர் சந்திப்புகள்',
    consultationSessionsDesc: 'வாடிக்கையாளர் ஆலோசனைகளை மதிப்பாய்வு செய்து, அவர்கள் சமர்ப்பித்த வினாக்களை ஆராய்ந்து, தெளிவான தீர்வுகள் மற்றும் பரிகாரங்களை வழங்கவும்.',
    pendingResolutionBadge: 'தீர்வு நிலுவையில் உள்ளது',
    refreshBtn: 'புதுப்பி',
    refreshing: 'புதுப்பிக்கப்படுகிறது...',
    scheduledUpcomingTitle: 'திட்டமிடப்பட்ட / வரவிருக்கும் சந்திப்புகள்',
    noPendingConsultations: 'தற்போது நிலுவையில் உள்ள ஆலோசனைகள் எதுவும் இல்லை.',
    topicAreaLabel: 'துறை / பகுதி:',
    clientSubmittedQueryLabel: 'வாடிக்கையாளர் கேட்கும் கேள்வி:',
    officeVenueLabel: 'அலுவலக முகவரி:',
    idLabel: 'எண்:',
    bookedLabel: 'முன்பதிவு:',
    startVideoBtn: 'வீடியோ தொடங்கு',
    enterResolutionBtn: 'தீர்வை பதிவு செய்து ஆலோசனையை முடிக்கவும்',
    completedConsultationsTitle: 'முடிக்கப்பட்ட ஆலோசனைகள் & பதிவு செய்யப்பட்ட தீர்வுகள்',
    noCompletedConsultations: 'முடிக்கப்பட்ட ஆலோசனைகள் எதுவும் இல்லை.',
    completedBadge: 'முடிக்கப்பட்டது',
    conductedLabel: 'நடத்தப்பட்டது:',
    viewEditResolutionBtn: 'தீர்வை பார்க்க / திருத்த',
    deliveredResolutionLabel: 'வழங்கப்பட்ட தீர்வு / பதில்:',
    prescribedRemediesLabel: 'பரிந்துரைக்கப்பட்ட வைதீக பரிகாரங்கள்:',
    consultationResolutionWorkspace: 'ஆலோசனை தீர்வு பணியிடம்',
    astrologerAnswerHeading: 'வாடிக்கையாளர் கேள்விக்கான ஜோதிடரின் நிபுணத்துவ பதில் & தீர்வு *',
    astrologerAnswerPlaceholder: 'கிரகப் பெயர்ச்சி, பாவ பலன் மற்றும் வாடிக்கையாளரின் கேள்விக்கான ஆழமான ஜோதிட விளக்கத்தை உள்ளிடவும்...',
    prescribedRemediesHeading: 'பரிந்துரைக்கப்பட்ட வைதீக பரிகாரங்கள் & பூஜைகள் *',
    prescribedRemediesPlaceholder: 'தினசரி மந்திரங்கள் (எண்ணிக்கையுடன்), நவரத்தினம், விரத நாட்கள், யந்திரங்கள், தானம் அல்லது கோவில் அர்ச்சனை / ஹோமங்களை பரிந்துரைக்கவும்...',
    privateAstrologerNotesHeading: 'ஜோதிடரின் தனிப்பட்ட குறிப்புகள் (விருப்பத்தேர்வு - தங்களுக்கு மட்டும்)',
    privateAstrologerNotesPlaceholder: 'அடுத்த ஆலோசனைக்கான தனிப்பட்ட அவதானிப்புகள் அல்லது குறிப்புகள்...',
    resolutionConfidentialNotice: 'இந்த தீர்வும் பரிகாரங்களும் பாதுகாப்பாக சேமிக்கப்பட்டு வாடிக்கையாளருக்கு மட்டுமே காண்பிக்கப்படும்.',
    cancelBtn: 'ரத்து செய்',
    deliverResolutionBtn: 'வாடிக்கையாளருக்கு தீர்வை அனுப்பவும்',

    // Client Mobile Search
    clientSearchTitle: 'மொபைல் எண் மூலம் வாடிக்கையாளர் ஜாதகத் தேடல்',
    clientSearchDesc: 'வாடிக்கையாளரின் பதிவு செய்யப்பட்ட மொபைல் எண்ணை உள்ளிட்டு பிறப்பு விவரங்கள், ராசி கட்டம் மற்றும் முழு ஜாதகத்தை உடனடியாகப் பெறலாம்.',
    searchMobilePlaceholder: 'வாடிக்கையாளர் மொபைல் எண்ணை உள்ளிடவும் (எ.கா. 9123456789)...',
    searchBtn: 'தேடுக',
    quickTestLabel: 'மாதிரி சோதனை:',
    matchingClientsFound: 'பொருந்தும் வாடிக்கையாளர்கள்',
    foundSuffix: 'கண்டறியப்பட்டது',
    clickClientToGen: 'முழு ஜாதகம் காண வாடிக்கையாளரைத் தேர்ந்தெடுக்கவும்',
    viewingKundliFor: 'ஜாதகம் பார்க்கப்படுகிறது:',
    backToSearch: '← மீண்டும் தேடலுக்கு',
    computingBirthChart: 'வாடிக்கையாளர் பிறப்பு அட்டவணை மற்றும் பஞ்சாங்கம் கணிக்கப்படுகிறது...',

    // Matchmaking Requests
    matrimonialRequestsTitle: 'வாடிக்கையாளர்களிடமிருந்து திருமணப் பொருத்தக் கோரிக்கைகள்',
    matrimonialRequestsDesc: 'வாடிக்கையாளர்கள் வழங்கிய பிறப்பு விவரங்களை மதிப்பாய்வு செய்து, அஷ்டகூட 36 குணங்கள், பத்து பொருத்தங்கள், செவ்வாய் தோஷம் ஆகியவற்றை சரிபார்த்து நிபுணத்துவ பரிந்துரைகளை வழங்கவும்.',
    pendingReviewBadge: 'பரிசீலனை நிலுவையில் உள்ளது',
    noMatchRequestsYet: 'உங்களுக்கு ஒதுக்கப்பட்ட திருமணப் பொருத்தக் கோரிக்கைகள் எதுவும் இல்லை.',
    noMatchRequestsSubtext: 'வாடிக்கையாளர்கள் தங்கள் குறியீட்டைப் பயன்படுத்தி பதிவு செய்யும்போது இங்கு தோன்றும்.',
    completedAndSentBadge: 'முடிக்கப்பட்டு அனுப்பப்பட்டது',
    pendingYourReviewBadge: 'தங்கள் பரிசீலனைக்கு காத்திருக்கிறது',
    subscriberRequestBadge: 'சந்தாதாரர் கோரிக்கை',
    clientSubmittedOn: 'சமர்ப்பிக்கப்பட்டது:',
    reviewAndSendBtn: 'மதிப்பாய்வு செய்து முடிவை அனுப்புக',
    viewEditReviewBtn: 'மதிப்பாய்வை பார்க்க / திருத்த',
    groomBoyLabel: 'மணமகன் (ஆண்):',
    brideGirlLabel: 'மணமகள் (பெண்):',
    clientNoteQueryLabel: 'வாடிக்கையாளர் குறிப்பு / வினா:',
    verdictDeliveredLabel: 'வழங்கப்பட்ட தீர்ப்பு:',
    reviewPanelTitle: 'ஜோதிடர் திருமணப் பொருத்த ஆய்வுப் பலகம்',
    astrologerVerdictOfficial: 'ஜோதிடரின் அதிகாரப்பூர்வ முடிவு / பரிந்துரை *',
    verdictHighlyRecommended: 'மிகவும் பொருத்தமானது (சுப விவாகம்)',
    verdictRecommendedWithRemedies: 'பரிகாரங்களுடன் பொருத்தமானது',
    verdictNeutral: 'மத்திமம் / கவனத்துடன் அணுகவும்',
    verdictNotRecommended: 'பொருத்தமில்லை (தோஷம் உள்ளது)',
    expertSuggestionsHeading: 'நிபுணத்துவ வழிகாட்டல் & கிரகப் பகுப்பாய்வு *',
    expertSuggestionsPlaceholder: 'தம்பதியரின் இணக்கம், மன ஒற்றுமை மற்றும் ஆயுள் பலம் குறித்த தங்கள் ஆலோசனையை எழுதவும்...',
    prescribedRemediesReviewHeading: 'பரிந்துரைக்கப்பட்ட வைதீக பரிகாரங்கள் & வழிகாட்டுதல் *',
    prescribedRemediesReviewPlaceholder: 'கோவில் அர்ச்சனை, விரத நாட்கள், சுப முகூர்த்த தேதிகள் அல்லது ரத்தினங்களை பரிந்துரைக்கவும்...',
    sendOfficialReviewBtn: 'அதிகாரப்பூர்வ முடிவை வாடிக்கையாளருக்கு அனுப்புக',
    needManualCalcToggle: '▼ புதிய தம்பதியருக்கு கைமுறையாக கணக்கிட வேண்டுமா?',
    hideManualCalcToggle: '▲ கணிப்பானை மறைக்கவும்',

    // Referred Clients Network
    referredNetworkTitle: 'உங்கள் பரிந்துரை குறியீட்டின் மூலம் பதிவு செய்த வாடிக்கையாளர்கள்',
    registeredUsingCode: 'பதிவு செய்யப்பட்ட குறியீடு:',
    totalClientsBadge: 'மொத்தம்',
    noReferredClientsYet: 'இந்த பரிந்துரை குறியீட்டின் கீழ் இன்னும் வாடிக்கையாளர்கள் பதிவு செய்யவில்லை.',
    thClientName: 'வாடிக்கையாளர் பெயர்',
    thMobile: 'மொபைல்',
    thDobTime: 'பிறந்த தேதி & நேரம்',
    thBirthPlace: 'பிறந்த இடம்',
    thAction: 'செயல்',
    btnViewKundli: 'ஜாதகம் பார்க்க',

    // Slot Booking & Client Side
    selectAstrologerFirm: 'ஜோதிடர் / நிறுவனத்தைத் தேர்ந்தெடுக்கவும் *',
    yourReferredAstrologer: 'உங்கள் பரிந்துரைக்கப்பட்ட ஜோதிடர்',
    appointmentMode: 'ஆலோசனை முறை',
    modeOnlineVideo: 'நேரலை வீடியோ ஆலோசனை',
    modeOfflineChamber: 'நேரடி வருகை (அலுவலகம் / அறை)',
    modePlatformChat: 'தள நேரடி அரட்டை (Live Chat)',
    dateLabel: 'தேதி *',
    timeSlotLabel: 'நேரம் *',
    customTimeSlot: 'விருப்ப நேரத்தைக் கோரவும்',
    enterPreferredTime: 'தங்களுக்கு விருப்பமான நேரத்தை உள்ளிடவும் (எ.கா. 05:00 PM)...',
    topicQueryAreaLabel: 'துறை / ஆலோசனைப் பகுதி *',
    queryToAskLabel: 'ஜோதிடரிடம் கேட்க வேண்டிய கேள்வி *',
    queryToAskPlaceholder: 'ஜோதிடர் ஆய்வு செய்ய வேண்டிய துல்லியமான கேள்விகள் அல்லது பிரச்சனைகளை உள்ளிடவும்...',
    confirmAppointmentBtn: 'சந்திப்பை உறுதி செய்',
    bookingConfirmedSuccess: 'சந்திப்பு வெற்றிகரமாக முன்பதிவு செய்யப்பட்டது!',
    bookingIdLabel: 'முன்பதிவு எண்:',
    consultationTypeLabel: 'ஆலோசனை வகை:',
    dateSlotLabel: 'தேதி & நேரம்:',
    queryAreaDisplayLabel: 'ஆலோசனைத் துறை:',
    officeAddressDisplayLabel: 'அலுவலக முகவரி:',
    bookingDoneBtn: 'முடிந்தது & சந்திப்புகளைப் பார்க்க',

    // Modal Titles & Query Areas
    modalBookConsultationTitle: 'ஜோதிடருடன் நேரடி ஆலோசனை முன்பதிவு',
    modalBookConsultationSubtitle: 'தனிப்பட்ட வீடியோ அல்லது நேரடி ஜாதக ஆய்வு அமர்வு',
    qaHoroscope: 'ஜாதகம் (ஜெனன ஜாதகம் & பலன்கள்)',
    qaKundaliMatching: 'திருமணப் பொருத்தம் (ஜாதகப் பொருத்தம்)',
    qaNumerology: 'எண் கணிதம் (நியூமராலஜி)',
    qaVastu: 'வாஸ்து சாஸ்திரம் (வீடு & மனை)',
    qaCareerFinance: 'தொழில், வேலை & நிதி வளர்ச்சி',
    qaHealthLongevity: 'ஆரோக்கியம் & ஆயுள் பலம்',
    qaMuhuratSelection: 'சுப முகூர்த்தம் (சுப காரிய தேதிகள்)',
    qaGemstoneRemedies: 'நவரத்தினங்கள், மந்திரங்கள் & பரிகாரங்கள்',
    privateVideoStream: 'நேரலை வீடியோ இணைப்பு',
    inPersonChamberVisit: 'நேரடி வருகை அமர்வு',
    realTimeConsultation: 'உடனடி நேரலை அரட்டை',
    recordedForPrivateReview: 'ஜோதிடரின் பிரத்யேக பார்வைக்காக பதிவு செய்யப்படும்',
    selectSpecialistWithin: 'சிறப்பு ஜோதிடரைத் தேர்ந்தெடுக்கவும்:',
    optionToChangeSpecialist: '(வேண்டுமெனில் ஜோதிடரை மாற்றிக்கொள்ளலாம்)',

    // Panchangam Extras
    moonrise: 'சந்திரோதயம்',
    moonset: 'சந்திராஸ்தமனம்',
    vikramSamvat: 'விக்ரம் சம்வத்',
    shakaSamvat: 'சக சம்வத்',
    ayana: 'அயனம்',
    ritu: 'ருது (பருவகாலம்)',

    // Marketplace
    marketplaceTitle: 'புனித ஆன்மீக அங்காடி மற்றும் பரிகார சேவைகள்',
    marketplaceSubtitle: 'சான்றளிக்கப்பட்ட ஆஸ்ட்ரோஜித் விற்பனையாளர்களால் வழங்கப்படும் சரிபார்க்கப்பட்ட பொருட்கள், ரத்தினங்கள், ருத்ராட்சம் மற்றும் பூஜை சேவைகள்',
    orderBookBtn: 'ஆர்டர் / பதிவு செய்க',
    byVendor: 'வழங்குபவர்:',
    loadingDivineItems: 'புனித பொருட்கள் ஏற்றப்படுகின்றன...',

    // Client Appointments Tracker
    consultationsTrackerTitle: 'ஆலோசனைகள் மற்றும் சந்திப்பு கண்காணிப்பு',
    consultationsTrackerSubtitle: 'திட்டமிடப்பட்ட ஆலோசனைகள், கேட்கப்பட்ட கேள்விகள், ஜோதிடரின் பதில்கள் மற்றும் பரிந்துரைக்கப்பட்ட பரிகாரங்களைக் கண்காணிக்கவும்',
    btnBookNewSlot: '+ புதிய ஆலோசனை முன்பதிவு செய்க',
    upcomingConsultations: 'வரவிருக்கும் ஆலோசனைகள்',
    activeBookingsLabel: 'செயலில் உள்ள நேரடி முன்பதிவுகள்',
    noUpcomingApts: 'வரவிருக்கும் சந்திப்புகள் ஏதுமில்லை. புதிய ஆலோசனையைத் திட்டமிட "+ புதிய ஆலோசனை முன்பதிவு செய்க" பொத்தானை அழுத்தவும்!',
    yourQueryToAstrologer: 'ஜோதிடரிடம் கேட்கப்பட்ட உங்கள் கேள்வி:',
    chamberVenue: 'அலுவலகம் / நேரடி ஆலோசனை மையம்:',
    viewDirections: 'அலுவலக முகவரி வழிகாட்டி',
    openChat: 'ஆலோசனை அரட்டையைத் திறக்கவும்',
    joinVideoSession: 'வீடியோ அமர்வில் இணையவும்',
    previousMeetingsTitle: 'முந்தைய சந்திப்புகளின் கேள்விகள், தீர்வுகள் மற்றும் பரிகாரங்கள்',
    archivedGuidanceSubtitle: 'உங்கள் ஜோதிடரால் பதிவு செய்யப்பட்ட வழிகாட்டுதல் மற்றும் பரிந்துரைக்கப்பட்ட பரிகாரங்கள்',
    strictlyPrivateBadge: 'முற்றிலும் ரகசியமானது • உங்களுக்கும் உங்கள் ஜோதிடருக்கும் மட்டுமே தெரியும்',
    noCompletedRecords: 'முடிக்கப்பட்ட ஆலோசனை பதிவுகள் எதுவும் இல்லை. உங்கள் ஆலோசனை நடைபெற்ற பிறகு, ஜோதிடரின் பதில்களும் பரிகாரங்களும் இங்கு தோன்றும்.',
    completedVerifiedBadge: 'நிறைவு செய்யப்பட்டு சரிபார்க்கப்பட்டது',
    conductedOn: 'நடைபெற்றது:',
    astrologerAnswerHeading: 'ஜோதிடரின் துல்லியமான பதில் மற்றும் தீர்வு:',
    prescribedRemediesHeading: 'பரிந்துரைக்கப்பட்ட வைதீக பரிகாரங்கள் மற்றும் வழிகாட்டுதல்கள்:',
    downloadConsultationSummary: 'ஆலோசனை சுருக்கத்தை பதிவிறக்க / அச்சிடுக',

    // Governance & Super Admin
    superAdminPortal: 'தலைமை நிர்வாக தளம் (Super Admin)',
    centralizedGovernance: 'JIT ஒருங்கிணைந்த நிர்வாகம்',
    companyHqTitle: 'அஸ்ட்ரோஜித் (JIT) தலைமை அலுவலகம்',
    companyHqDesc: 'வாடிக்கையாளர்கள், ஜோதிடர்கள், விற்பனையாளர்கள் மற்றும் ஆலோசனைகளின் முழுமையான நிர்வாக கண்காணிப்பு',
    refreshRecords: 'பதிவுகளைப் புதுப்பிக்கவும்',
    tabOverview: 'கண்ணோட்டம்',
    tabClients: 'அனைத்து வாடிக்கையாளர்கள்',
    tabAstrologers: 'ஜோதிடர் நெட்வொர்க்',
    tabVendors: 'சான்றளிக்கப்பட்ட விற்பனையாளர்கள்',
    tabProducts: 'அங்காடி பொருட்கள்',
    tabInspectKundli: 'வாடிக்கையாளர் ஜாதக ஆய்வு',

    // Vendor Portal
    certifiedVendor: 'சான்றளிக்கப்பட்ட விற்பனையாளர்',
    gstLabel: 'ஜிஎஸ்டி பதிவு',
    proprietorLabel: 'உரிமையாளர்',
    addItemBtn: '+ புதிய பொருள் / பூஜை சேவை சேர்க்க',
  },

  kn: {
    // Platform & Navbar
    platformTitle: 'ಆಸ್ಟ್ರೋಜಿತ್',
    tagline: 'ವೈದಿಕ ಜ್ಯೋತಿಷ್ಯ ಮತ್ತು ಆಧ್ಯಾತ್ಮಿಕ ವೇದಿಕೆ',
    selectLanguage: 'ಭಾಷೆಯನ್ನು ಆಯ್ಕೆಮಾಡಿ',
    logout: 'ಲಾಗ್‌ಔಟ್',
    signIn: 'ಸೈನ್ ಇನ್',
    register: 'ನೋಂದಣಿ',
    roleCompanyAdmin: 'ಸಂಸ್ಥೆ ನಿರ್ವಾಹಕ (JIT Admin)',
    roleAstrologerPortal: 'ಜ್ಯೋತಿಷಿ ಪೋರ್ಟಲ್',
    roleVendorPortal: 'ಮಾರಾಟಗಾರರ ಪೋರ್ಟಲ್',
    roleClientUser: 'ಕ್ಲೈಂಟ್ / ಬಳಕೆದಾರ',
    clientPortal: 'ಕ್ಲೈಂಟ್ ಪೋರ್ಟಲ್',
    namaste: 'ನಮಸ್ಕಾರ',
    born: 'ಜನನ',
    place: 'ಸ್ಥಳ',
    mob: 'ಮೊಬೈಲ್',
    dailyPanchangam: 'ದೈನಂದಿನ ಪಂಚಾಂಗ',
    onePageHoroscope: 'ಒಂದು ಪುಟದ ಜನ್ಮ ಕುಂಡಲಿ',
    matchmaking: 'ಜಾತಕ ಹೊಂದಾಣಿಕೆ',
    bookConsultation: 'ಜ್ಯೋತಿಷಿ ಸಮಾಲೋಚನೆ',
    spiritualShop: 'ಪೂಜಾ ಸಾಮಗ್ರಿ ಅಂಗಡಿ',
    appointments: 'ಅಪಾಯಿಂಟ್‌ಮೆಂಟ್‌ಗಳು',
    online: 'ಆನ್‌ಲೈನ್',
    offline: 'ಆಫ್‌ಲೈನ್',
    weAlsoHaveMatrimony: 'ನಮ್ಮಲ್ಲಿ ಮ್ಯಾಟ್ರಿಮೋನಿಯೂ ಲಭ್ಯವಿದೆ',
    matrimonyTagline: 'ವೈದಿಕ ವಧು-ವರ ಹೊಂದಾಣಿಕೆ',
    matrimonyModalTitle: 'ಆಸ್ಟ್ರೋಜಿತ್ ವೈದಿಕ ಮ್ಯಾಟ್ರಿಮೋನಿ',
    matrimonyModalSubtitle: 'ಶಾಸ್ತ್ರೋಕ್ತ 10 ಪೊರುತ್ತಂ ಹಾಗೂ 36 ಗುಣಗಳ ಆಧಾರದ ಮೇಲೆ ನಿಮ್ಮ ಆದರ್ಶ ಜೀವನ ಸಂಗಾತಿಯನ್ನು ಕಂಡುಕೊಳ್ಳಿ.',
    matrimonyFeature1: 'ಜ್ಯೋತಿಷಿಗಳಿಂದ ಪರಿಶೀಲಿಸಲ್ಪಟ್ಟ 10 ಪೊರುತ್ತಂ ಹಾಗೂ ಕುಜ ದೋಷ ವಿಶ್ಲೇಷಣೆ',
    matrimonyFeature2: 'ಕುಟುಂಬದ ಸಂಪ್ರದಾಯ, ಗೋತ್ರ ಹಾಗೂ ನಕ್ಷತ್ರ ಆಧಾರಿತ ಅಧಿಕೃತ ಪ್ರೊಫೈಲ್‌ಗಳು',
    matrimonyFeature3: 'ಹಿರಿಯ ಜ್ಯೋತಿಷಿಗಳೊಂದಿಗೆ ನೇರ ಸಮಾಲೋಚನೆ ಹಾಗೂ ಪರಿಹಾರ ಮಾರ್ಗದರ್ಶನ',
    btnExploreCompatibility: '36 ಗುಣಗಳ ಹೊಂದಾಣಿಕೆ ಪರಿಶೀಲಿಸಿ',
    btnRegisterProfile: 'ಮ್ಯಾಟ್ರಿಮೋನಿ ಪ್ರೊಫೈಲ್ ನೋಂದಾಯಿಸಿ',
    matrimonyInquirySuccess: 'ಧನ್ಯವಾದಗಳು! ನಿಮ್ಮ ವಿಚಾರಣೆ ದಾಖಲಾಗಿದೆ. ನಮ್ಮ ವಿವಾಹ ಸಂಯೋಜಕರು ಶೀಘ್ರದಲ್ಲೇ ಸಂಪರ್ಕಿಸಲಿದ್ದಾರೆ.',
    bookSlot: 'ಸಮಾಲೋಚನೆ ಸಮಯ ಬುಕ್ ಮಾಡಿ',
    whatsappAlerts: 'ವಾಟ್ಸಾಪ್‌ನಲ್ಲಿ ಪಡೆಯಿರಿ',
    auspiciousMuhurats: 'ಶುಭ ಮುಹೂರ್ತಗಳು',
    inauspiciousPeriods: 'ಅಶುಭ ಸಮಯಗಳು',
    previousDay: 'ಹಿಂದಿನ ದಿನ',
    nextDay: 'ಮುಂದಿನ ದಿನ',
    today: 'ಇಂದು',
    tithi: 'ತಿಥಿ',
    nakshatra: 'ನಕ್ಷತ್ರ',
    yoga: 'ಯೋಗ',
    karana: 'ಕರಣ',
    vaar: 'ವಾರ',
    sunrise: 'ಸೂರ್ಯೋದಯ',
    sunset: 'ಸೂರ್ಯಾಸ್ತ',
    rahuKalam: 'ರಾಹು ಕಾಲ',
    yamagandam: 'ಯಮಗಂಡ ಕಾಲ',
    gulikaKalam: 'ಗುಳಿಕ ಕಾಲ',
    abhijitMuhurat: 'ಅಭಿಜಿತ್ ಮುಹೂರ್ತ',
    brahmaMuhurat: 'ಬ್ರಹ್ಮ ಮುಹೂರ್ತ',
    amritKalam: 'ಅಮೃತ ಕಾಲ',
    lagna: 'ಲಗ್ನ',
    rashi: 'ಚಂದ್ರ ರಾಶಿ',
    sunSign: 'ಸೂರ್ಯ ರಾಶಿ',
    printPdf: 'ಪ್ರಿಂಟ್ / PDF ಡೌನ್‌ಲೋಡ್',
    sadeSati: 'ಸಾಡೇ ಸಾತಿ ಸ್ಥಿತಿ',
    transits: 'ಗೋಚಾರ ಗ್ರಹಗಳು',
    matchScore: '36 ಗುಣಗಳ ಫಲಿತಾಂಶ',
    groom: 'ವರ',
    bride: 'ವಧು',
    calculateMatch: 'ಹೊಂದಾಣಿಕೆ ಲೆಕ್ಕಹಾಕಿ',

    // Astrologer Profile Strip
    astrologicalFirm: 'ಜ್ಯೋತಿಷ್ಯ ಸಂಸ್ಥೆ',
    individualAstrologer: 'ವೈಯಕ್ತಿಕ ಜ್ಯೋತಿಷಿ',
    onlineAccepting: 'ಆನ್‌ಲೈನ್ (ಸಮಾಲೋಚನೆ ಲಭ್ಯ)',
    offlineStatus: 'ಆಫ್‌ಲೈನ್',
    contactLabel: 'ಸಂಪರ್ಕಿಸಿ',
    expLabel: 'ಅನುಭವ',
    yearsSuffix: 'ವರ್ಷಗಳು',
    languagesLabel: 'ಭಾಷೆಗಳು',
    yourReferralCode: 'ನಿಮ್ಮ ರೆಫರಲ್ ಕೋಡ್:',
    copyCodeTitle: 'ಕೋಡ್ ನಕಲಿಸಿ',
    referredCountLabel: 'ರೆಫರ್ ಮಾಡಲಾದವರು',

    // Astrologer Dashboard Tabs
    tabAppointments: 'ಸಮಾಲೋಚನೆಗಳು & ಅಪಾಯಿಂಟ್‌ಮೆಂಟ್‌ಗಳು',
    tabHoroscopeDossier: 'ಜಾತಕ ಡಾಕ್ಯುಮೆಂಟ್ (ಜನನ ಕುಂಡಲಿ)',
    tabClientSearch: 'ಗ್ರಾಹಕರ ಜಾತಕ ಇತಿಹಾಸ',
    tabMatchmaking: 'ವಿವಾಹ ಹೊಂದಾಣಿಕೆ ವಿನಂತಿಗಳು',
    tabReferred: 'ರೆಫರ್ ಆದ ಗ್ರಾಹಕರು',

    // Tab: Horoscope Dossier
    horoDossierTitle: 'ವೈದಿಕ ಜಾತಕ ರಚನೆ ಮತ್ತು ಡಾಕ್ಯುಮೆಂಟ್ (ಜನನ ಜಾತಕ)',
    horoDossierDesc: 'ಶಾಸ್ತ್ರೀಯ ದೃಗ್ಗಣಿತ / ತಿರುಕ್ಕಣಿತ ಪದ್ಧತಿಯ ಪ್ರಕಾರ ಪ್ರಮಾಣೀಕೃತ ವೈದಿಕ ಜಾತಕ. 1-ಪುಟದ ಸಂಕ್ಷಿಪ್ತ ಪತ್ರಿಕೆಯಿಂದ ಹಿಡಿದು 51-ಪುಟಗಳ ಸಮಗ್ರ ಮಹಾಗ್ರಂಥದವರೆಗೆ ಆಯ್ಕೆಮಾಡಿ.',
    manualCoordsTab: '✍️ ಸ್ವತಃ ಜನನ ವಿವರ ದಾಖಲಿಸಿ',
    selectReferredTab: '👥 ರೆಫರ್ ಆದ ಗ್ರಾಹಕರಿಂದ ಆಯ್ಕೆಮಾಡಿ',
    registerClientTab: '➕ ಹೊಸ ಗ್ರಾಹಕ ನೋಂದಣಿ & ರಸೀದಿ',
    clientReceiptBtn: '🧾 ರಸೀದಿ',
    saveAndRegisterLabel: 'ಗ್ರಾಹಕರ ಖಾತೆ ನೋಂದಾಯಿಸಿ ಲಾಗಿನ್ ವಿವರ ರಚಿಸಿ (ನನ್ನ ಗ್ರಾಹಕರಲ್ಲಿ ಸೇರಿಸಿ ರಸೀದಿ ಪಡೆಯಿರಿ)',
    nativeNameLabel: 'ಜಾತಕರ ಹೆಸರು *',
    fatherNameLabel: 'ತಂದೆಯ ಹೆಸರು',
    motherNameLabel: 'ತಾಯಿಯ ಹೆಸರು',
    nativePlaceLabel: 'ಸ್ವಂತ ಊರು / ಸ್ಥಳ',
    dobLabel: 'ಹುಟ್ಟಿದ ದಿನಾಂಕ *',
    dobTimeLabel: 'ಹುಟ್ಟಿದ ಸಮಯ *',
    birthPlaceLabel: 'ಹುಟ್ಟಿದ ಸ್ಥಳ / ನಗರ',
    genderLabel: 'ಲಿಂಗ',
    generateHoroBtn: 'ಜಾತಕ ರಚಿಸಿ',
    synthesizingEphemeris: 'ಶಾಸ್ತ್ರೀಯ ಪಂಚಾಂಗ ಲೆಕ್ಕಾಚಾರ & ಕುಂಡಲಿ ರಚಿಸಲಾಗುತ್ತಿದೆ...',
    noReferredClientsHoroNotice: 'ನಿಮ್ಮ ರೆಫರಲ್ ಕೋಡ್ ಅಡಿಯಲ್ಲಿ ಇನ್ನೂ ಯಾವುದೇ ಗ್ರಾಹಕರು ನೋಂದಾಯಿಸಿಲ್ಲ. ಮೇಲಿನ "ಸ್ವತಃ ಜನನ ವಿವರ ದಾಖಲಿಸಿ" ಆಯ್ಕೆ ಬಳಸಿ ಜಾತಕ ತಯಾರಿಸಿ.',
    generateArrow: 'ರಚಿಸಿ →',

    // Page formats
    fmt1Page: '1 ಪುಟ',
    fmt7Page: '7 ಪುಟಗಳು',
    fmt18Page: '18 ಪುಟಗಳು',
    fmt21Page: '21 ಪುಟಗಳು',
    fmt25Page: '25 ಪುಟಗಳು',
    fmt33Page: '33 ಪುಟಗಳು',
    fmt51Page: '51 ಪುಟಗಳು',

    // Consultations & Appointments
    consultationSessionsTitle: 'ಸಮಾಲೋಚನೆ ಅವಧಿಗಳು & ಕ್ಲೈಂಟ್ ಅಪಾಯಿಂಟ್‌ಮೆಂಟ್‌ಗಳು',
    consultationSessionsDesc: 'ನಿಗದಿತ ಸಮಾಲೋಚನೆಗಳನ್ನು ಪರಿಶೀಲಿಸಿ, ಗ್ರಾಹಕರು ಕೇಳಿದ ಪ್ರಶ್ನೆಗಳನ್ನು ಓದಿ, ಪರಿಣಿತ ಪರಿಹಾರ ಮತ್ತು ಶಾಸ್ತ್ರೀಯ ಪರಿಹಾರ ಕ್ರಮಗಳನ್ನು ದಾಖಲಿಸಿ.',
    pendingResolutionBadge: 'ಪರಿಹಾರ ಬಾಕಿ ಇದೆ',
    refreshBtn: 'ನವೀಕರಿಸಿ',
    refreshing: 'ನವೀಕರಿಸಲಾಗುತ್ತಿದೆ...',
    scheduledUpcomingTitle: 'ನಿಗದಿತ / ಮುಂಬರುವ ಅಪಾಯಿಂಟ್‌ಮೆಂಟ್‌ಗಳು',
    noPendingConsultations: 'ಪ್ರಸ್ತುತ ಯಾವುದೇ ಸಮಾಲೋಚನೆಗಳು ಬಾಕಿ ಉಳಿದಿಲ್ಲ.',
    topicAreaLabel: 'ವಿಷಯ / ಕ್ಷೇತ್ರ:',
    clientSubmittedQueryLabel: 'ಗ್ರಾಹಕರ ಪ್ರಶ್ನೆ:',
    officeVenueLabel: 'ಕಚೇರಿ ವಿಳಾಸ:',
    idLabel: 'ಸಂಖ್ಯೆ:',
    bookedLabel: 'ಬುಕ್ ಮಾಡಲಾಗಿದೆ:',
    startVideoBtn: 'ವೀಡಿಯೊ ಪ್ರಾರಂಭಿಸಿ',
    enterResolutionBtn: 'ಪರಿಹಾರ ನಮೂದಿಸಿ ಮತ್ತು ಸಮಾಲೋಚನೆ ಮುಕ್ತಾಯಗೊಳಿಸಿ',
    completedConsultationsTitle: 'ಪೂರ್ಣಗೊಂಡ ಸಮಾಲೋಚನೆಗಳು & ದಾಖಲಾದ ಪರಿಹಾರಗಳು',
    noCompletedConsultations: 'ಇನ್ನೂ ಯಾವುದೇ ಸಮಾಲೋಚನೆಗಳು ಪೂರ್ಣಗೊಂಡಿಲ್ಲ.',
    completedBadge: 'ಪೂರ್ಣಗೊಂಡಿದೆ',
    conductedLabel: 'ನಡೆಸಿದ ದಿನ:',
    viewEditResolutionBtn: 'ಪರಿಹಾರ ವೀಕ್ಷಿಸಿ / ಬದಲಾಯಿಸಿ',
    deliveredResolutionLabel: 'ನೀಡಲಾದ ಪರಿಹಾರ / ಉತ್ತರ:',
    prescribedRemediesLabel: 'ಸೂಚಿಸಲಾದ ವೈದಿಕ ಪರಿಹಾರಗಳು:',
    consultationResolutionWorkspace: 'ಸಮಾಲೋಚನೆ ಪರಿಹಾರ ವೇದಿಕೆ',
    astrologerAnswerHeading: 'ಗ್ರಾಹಕರ ಪ್ರಶ್ನೆಗೆ ಜ್ಯೋತಿಷಿಯ ಪರಿಹಾರ ಮತ್ತು ಸಮಗ್ರ ಉತ್ತರ *',
    astrologerAnswerPlaceholder: 'ಗ್ರಹಗಳ ಪ್ರಭಾವ, ದಶಾ ವಿವರಗಳು ಮತ್ತು ಗ್ರಾಹಕರ ಪ್ರಶ್ನೆಗೆ ಸೂಕ್ತ ಮಾರ್ಗದರ್ಶನ ಬರೆಯಿರಿ...',
    prescribedRemediesHeading: 'ಸೂಚಿಸಲಾದ ವೈದಿಕ ಪರಿಹಾರಗಳು ಮತ್ತು ಪೂಜೆಗಳು *',
    prescribedRemediesPlaceholder: 'ದೈನಂದಿನ ಮಂತ್ರಗಳು, ರತ್ನಗಳು, ಉಪವಾಸದ ದಿನಗಳು, ಯಂತ್ರಗಳು, ದಾನ ಅಥವಾ ದೇವಾಲಯದ ಅರ್ಚನೆಗಳನ್ನು ಸೂಚಿಸಿ...',
    privateAstrologerNotesHeading: 'ಜ್ಯೋತಿಷಿಯ ಖಾಸಗಿ ಟಿಪ್ಪಣಿಗಳು (ಐಚ್ಛಿಕ - ನಿಮ್ಮ ವೀಕ್ಷಣೆಗೆ ಮಾತ್ರ)',
    privateAstrologerNotesPlaceholder: 'ಮುಂದಿನ ಭೇಟಿಗೆ ಅಗತ್ಯವಾದ ಖಾಸಗಿ ಟಿಪ್ಪಣಿಗಳು...',
    resolutionConfidentialNotice: 'ಈ ಪರಿಹಾರ ಮತ್ತು ಕ್ರಮಗಳನ್ನು ಸುರಕ್ಷಿತವಾಗಿ ಸಂಗ್ರಹಿಸಿ ಆಯಾ ಗ್ರಾಹಕರಿಗೆ ಮಾತ್ರ ತೋರಿಸಲಾಗುತ್ತದೆ.',
    cancelBtn: 'ರದ್ದುಮಾಡಿ',
    deliverResolutionBtn: 'ಗ್ರಾಹಕರಿಗೆ ಪರಿಹಾರ ಕಳುಹಿಸಿ',

    // Client Mobile Search
    clientSearchTitle: 'ಮೊಬೈಲ್ ಸಂಖ್ಯೆಯ ಮೂಲಕ ಕ್ಲೈಂಟ್ ಕುಂಡಲಿ ಹುಡುಕಾಟ',
    clientSearchDesc: 'ನೋಂದಾಯಿತ ಮೊಬೈಲ್ ಸಂಖ್ಯೆ ನಮೂದಿಸುವ ಮೂಲಕ ವಿವರಗಳು, ಜನ್ಮ ಕುಂಡಲಿ ಮತ್ತು ಜಾತಕವನ್ನು ತಕ್ಷಣ ವೀಕ್ಷಿಸಿ.',
    searchMobilePlaceholder: 'ಗ್ರಾಹಕರ ಮೊಬೈಲ್ ಸಂಖ್ಯೆ ನಮೂದಿಸಿ (ಉದಾ. 9123456789)...',
    searchBtn: 'ಹುಡುಕಿ',
    quickTestLabel: 'ಮಾದರಿ ಪರೀಕ್ಷೆ:',
    matchingClientsFound: 'ಹೊಂದಾಣಿಕೆಯಾಗುವ ಗ್ರಾಹಕರು',
    foundSuffix: 'ಲಭ್ಯ',
    clickClientToGen: 'ಸಂಪೂರ್ಣ ಕುಂಡಲಿ ನೋಡಲು ಕ್ಲಿಕ್ ಮಾಡಿ',
    viewingKundliFor: 'ಕುಂಡಲಿ ವೀಕ್ಷಿಸಲಾಗುತ್ತಿದೆ:',
    backToSearch: '← ಹುಡುಕಾಟಕ್ಕೆ ಹಿಂತಿರುಗಿ',
    computingBirthChart: 'ಗ್ರಾಹಕರ ಜನ್ಮ ಪತ್ರಿಕೆ ಸಿದ್ಧಪಡಿಸಲಾಗುತ್ತಿದೆ...',

    // Matchmaking Requests
    matrimonialRequestsTitle: 'ಗ್ರಾಹಕರಿಂದ ವಿವಾಹ ಹೊಂದಾಣಿಕೆ ವಿನಂತಿಗಳು',
    matrimonialRequestsDesc: 'ಗ್ರಾಹಕರು ನೀಡಿದ ಜನನ ವಿವರಗಳನ್ನು ಪರಿಶೀಲಿಸಿ, ಅಷ್ಟಕೂಟ 36 ಗುಣಗಳು, ಕುಜ ದೋಷ ಮತ್ತು ಶಾಸ್ತ್ರೀಯ ವಿವಾಹ ಹೊಂದಾಣಿಕೆಯನ್ನು ದೃಢೀಕರಿಸಿ ಪರಿಹಾರ ನೀಡಿ.',
    pendingReviewBadge: 'ಪರಿಶೀಲನೆ ಬಾಕಿ ಇದೆ',
    noMatchRequestsYet: 'ನಿಮಗೆ ನಿಯೋಜಿಸಲಾದ ಹೊಂದಾಣಿಕೆ ವಿನಂತಿಗಳು ಇಲ್ಲ.',
    noMatchRequestsSubtext: 'ಗ್ರಾಹಕರು ನಿಮ್ಮ ಪ್ರೊಫೈಲ್ ಆಯ್ಕೆ ಮಾಡಿದಾಗ ಇಲ್ಲಿ ಕಾಣಿಸುತ್ತದೆ.',
    completedAndSentBadge: 'ಪೂರ್ಣಗೊಂಡಿದೆ ಮತ್ತು ಕಳುಹಿಸಲಾಗಿದೆ',
    pendingYourReviewBadge: 'ನಿಮ್ಮ ಪರಿಶೀಲನೆಗೆ ಬಾಕಿ ಇದೆ',
    subscriberRequestBadge: 'ಚಂದಾದಾರರ ವಿನಂತಿ',
    clientSubmittedOn: 'ಸಲ್ಲಿಸಿದ ದಿನಾಂಕ:',
    reviewAndSendBtn: 'ಪರಿಶೀಲಿಸಿ ಮತ್ತು ಫಲಿತಾಂಶ ಕಳುಹಿಸಿ',
    viewEditReviewBtn: 'ಪರಿಶೀಲನೆ ವೀಕ್ಷಿಸಿ / ಸಂಪಾದಿಸಿ',
    groomBoyLabel: 'ವರ (ಹುಡುಗ):',
    brideGirlLabel: 'ವಧು (ಹುಡುಗಿ):',
    clientNoteQueryLabel: 'ಗ್ರಾಹಕರ ಟಿಪ್ಪಣಿ / ಪ್ರಶ್ನೆ:',
    verdictDeliveredLabel: 'ನೀಡಲಾದ ತೀರ್ಪು:',
    reviewPanelTitle: 'ಜ್ಯೋತಿಷಿ ವಿವಾಹ ಹೊಂದಾಣಿಕೆ ಪರಿಶೀಲನಾ ಫಲಕ',
    astrologerVerdictOfficial: 'ಜ್ಯೋತಿಷಿಯ ಅಧಿಕೃತ ತೀರ್ಪು / ಶಿಫಾರಸು *',
    verdictHighlyRecommended: 'ಅತ್ಯುತ್ತಮ ಹೊಂದಾಣಿಕೆ (ಶುಭ ವಿವಾಹ)',
    verdictRecommendedWithRemedies: 'ಪರಿಹಾರಗಳೊಂದಿಗೆ ಅನುಮೋದಿಸಲಾಗಿದೆ',
    verdictNeutral: 'ಮಧ್ಯಮ / ಎಚ್ಚರಿಕೆಯಿಂದ ಮುಂದುವರಿಯಿರಿ',
    verdictNotRecommended: 'ಶಿಫಾರಸು ಮಾಡಲಾಗಿಲ್ಲ (ದೋಷವಿದೆ)',
    expertSuggestionsHeading: 'ಪರಿಣಿತರ ಸಲಹೆಗಳು & ಗ್ರಹಗಳ ವಿಶ್ಲೇಷಣೆ *',
    expertSuggestionsPlaceholder: 'ದಂಪತಿಗಳ ಹೊಂದಾಣಿಕೆ, ಮಾನಸಿಕ ನೆಮ್ಮದಿ ಮತ್ತು ದೀರ್ಘಾಯುಷ್ಯದ ಕುರಿತು ಬರೆಯಿರಿ...',
    prescribedRemediesReviewHeading: 'ಸೂಚಿಸಲಾದ ವೈದಿಕ ಪರಿಹಾರಗಳು ಮತ್ತು ಮಾರ್ಗದರ್ಶನ *',
    prescribedRemediesReviewPlaceholder: 'ದೇವಾಲಯದ ಪೂಜೆ, ಉಪವಾಸ, ಶುಭ ದಿನಗಳು ಅಥವಾ ರತ್ನಗಳನ್ನು ಸೂಚಿಸಿ...',
    sendOfficialReviewBtn: 'ಅಧಿಕೃತ ಫಲಿತಾಂಶವನ್ನು ಗ್ರಾಹಕರಿಗೆ ಕಳುಹಿಸಿ',
    needManualCalcToggle: '▼ ಹೊಸ ಜೋಡಿಗೆ ನೀವೇ ಲೆಕ್ಕಾಚಾರ ಮಾಡಲು ಬಯಸುವಿರಾ?',
    hideManualCalcToggle: '▲ ಕ್ಯಾಲ್ಕುಲೇಟರ್ ಮರೆಮಾಡಿ',

    // Referred Clients Network
    referredNetworkTitle: 'ನಿಮ್ಮ ರೆಫರಲ್ ಕೋಡ್ ಮೂಲಕ ನೋಂದಾಯಿಸಿದ ಗ್ರಾಹಕರು',
    registeredUsingCode: 'ನೋಂದಾಯಿಸಿದ ಕೋಡ್:',
    totalClientsBadge: 'ಒಟ್ಟು',
    noReferredClientsYet: 'ಈ ರೆಫರಲ್ ಕೋಡ್ ಅಡಿಯಲ್ಲಿ ಇನ್ನೂ ಯಾವುದೇ ಗ್ರಾಹಕರು ನೋಂದಾಯಿಸಿಲ್ಲ.',
    thClientName: 'ಕ್ಲೈಂಟ್ ಹೆಸರು',
    thMobile: 'ಮೊಬೈಲ್',
    thDobTime: 'ಜನನ ದಿನಾಂಕ & ಸಮಯ',
    thBirthPlace: 'ಜನನ ಸ್ಥಳ',
    thAction: 'ಕ್ರಮ',
    btnViewKundli: 'ಕುಂಡಲಿ ವೀಕ್ಷಿಸಿ',

    // Slot Booking & Client Side
    selectAstrologerFirm: 'ಜ್ಯೋತಿಷಿ / ಸಂಸ್ಥೆಯನ್ನು ಆಯ್ಕೆಮಾಡಿ *',
    yourReferredAstrologer: 'ನಿಮ್ಮ ರೆಫರ್ ಆದ ಜ್ಯೋತಿಷಿ',
    appointmentMode: 'ಸಮಾಲೋಚನೆ ವಿಧಾನ',
    modeOnlineVideo: 'ಆನ್‌ಲೈನ್ ವೀಡಿಯೊ ಸಮಾಲೋಚನೆ',
    modeOfflineChamber: 'ನೇರ ಭೇಟಿ (ಕಚೇರಿ / ಚೇಂಬರ್)',
    modePlatformChat: 'ಲೈವ್ ಚಾಟ್ (ವೇದಿಕೆಯಲ್ಲಿ)',
    dateLabel: 'ದಿನಾಂಕ *',
    timeSlotLabel: 'ಸಮಯ *',
    customTimeSlot: 'ವಿಶೇಷ ಸಮಯ ವಿನಂತಿಸಿ',
    enterPreferredTime: 'ನಿಮಗೆ ಅನುಕೂಲಕರ ಸಮಯ ನಮೂದಿಸಿ (ಉದಾ. 05:00 PM)...',
    topicQueryAreaLabel: 'ಸಮಾಲೋಚನೆ ಕ್ಷೇತ್ರ *',
    queryToAskLabel: 'ಜ್ಯೋತಿಷಿ ಬಳಿ ಕೇಳಬೇಕಾದ ಪ್ರಶ್ನೆ *',
    queryToAskPlaceholder: 'ನಿಮ್ಮ ಪ್ರಶ್ನೆಗಳು, ವೃತ್ತಿ, ವಿವಾಹ ಅಥವಾ ಇತರ ಸಮಸ್ಯೆಗಳನ್ನು ಇಲ್ಲಿ ನಮೂದಿಸಿ...',
    confirmAppointmentBtn: 'ಅಪಾಯಿಂಟ್‌ಮೆಂಟ್ ಖಚಿತಪಡಿಸಿ',
    bookingConfirmedSuccess: 'ಅಪಾಯಿಂಟ್‌ಮೆಂಟ್ ಯಶಸ್ವಿಯಾಗಿ ಕಾಯ್ದಿರಿಸಲಾಗಿದೆ!',
    bookingIdLabel: 'ಬುಕಿಂಗ್ ಸಂಖ್ಯೆ:',
    consultationTypeLabel: 'ಸಮಾಲೋಚನೆ ಪ್ರಕಾರ:',
    dateSlotLabel: 'ದಿನಾಂಕ & ಸಮಯ:',
    queryAreaDisplayLabel: 'ಸಮಾಲೋಚನೆ ಕ್ಷೇತ್ರ:',
    officeAddressDisplayLabel: 'ಕಚೇರಿ ವಿಳಾಸ:',
    bookingDoneBtn: 'ಮುಕ್ತಾಯ & ಅಪಾಯಿಂಟ್‌ಮೆಂಟ್ ನೋಡಿ',

    // Modal Titles & Query Areas
    modalBookConsultationTitle: 'ಜ್ಯೋತಿಷಿ ಜೊತೆ ನೇರ ಸಮಾಲೋಚನೆ ಬುಕ್ ಮಾಡಿ',
    modalBookConsultationSubtitle: 'ವೈಯಕ್ತಿಕ ವೀಡಿಯೊ ಅಥವಾ ನೇರ ಜಾತಕ ಪರಿಶೀಲನಾ ಅವಧಿ',
    qaHoroscope: 'ಜಾತಕ (ಜನನ ಕುಂಡಲಿ & ಭವಿಷ್ಯ)',
    qaKundaliMatching: 'ವಿವಾಹ ಹೊಂದಾಣಿಕೆ (ಜಾತಕ ಕೂಟ)',
    qaNumerology: 'ಸಂಖ್ಯಾಶಾಸ್ತ್ರ (ನ್ಯೂಮರಾಲಜಿ)',
    qaVastu: 'ವಾಸ್ತು ಶಾಸ್ತ್ರ (ಮನೆ & ಕಚೇರಿ)',
    qaCareerFinance: 'ಉದ್ಯೋಗ, ವ್ಯಾಪಾರ & ಆರ್ಥಿಕ ಪ್ರಗತಿ',
    qaHealthLongevity: 'ಆರೋಗ್ಯ & ಆಯುಷ್ಯ',
    qaMuhuratSelection: 'ಶುಭ ಮುಹೂರ್ತ (ಶುಭ ಕಾರ್ಯ ದಿನಾಂಕ)',
    qaGemstoneRemedies: 'ರತ್ನಗಳು, ಮಂತ್ರಗಳು & ದೋಷ ಪರಿಹಾರ',
    privateVideoStream: 'ಖಾಸಗಿ ವೀಡಿಯೊ ಸ್ಟ್ರೀಮ್',
    inPersonChamberVisit: 'ನೇರ ಭೇಟಿ ಸಮಾಲೋಚನೆ',
    realTimeConsultation: 'ತಕ್ಷಣದ ನೇರ ಚಾಟ್',
    recordedForPrivateReview: 'ಜ್ಯೋತಿಷಿಗಳ ಖಾಸಗಿ ಪರಿಶೀಲನೆಗಾಗಿ ದಾಖಲಿಸಲಾಗುತ್ತದೆ',
    selectSpecialistWithin: 'ವಿಶೇಷ ಜ್ಯೋತಿಷಿಯನ್ನು ಆಯ್ಕೆಮಾಡಿ:',
    optionToChangeSpecialist: '(ಬೇಕಿದ್ದರೆ ಜ್ಯೋತಿಷಿಯನ್ನು ಬದಲಾಯಿಸಬಹುದು)',

    // Panchangam Extras
    moonrise: 'ಚಂದ್ರೋದಯ',
    moonset: 'ಚಂದ್ರಾಸ್ತ',
    vikramSamvat: 'ವಿಕ್ರಮ ಸಂವತ್',
    shakaSamvat: 'ಶಕ ಸಂವತ್',
    ayana: 'ಅಯನ',
    ritu: 'ಋತು',

    // Marketplace
    marketplaceTitle: 'ಪವಿತ್ರ ಅಧ್ಯಾತ್ಮಿಕ ಅಂಗಡಿ ಮತ್ತು ವೈದಿಕ ಪರಿಹಾರ ಸೇವೆಗಳು',
    marketplaceSubtitle: 'ಪ್ರಮಾಣೀಕೃತ ಆಸ್ಟ್ರೋಜಿತ್ ಮಾರಾಟಗಾರರಿಂದ ಪರಿಶೀಲಿಸಿದ ರತ್ನಗಳು, ರುದ್ರಾಕ್ಷಿ ಮತ್ತು ಪವಿತ್ರ ಪೂಜಾ ಪರಿಹಾರ ಸೇವೆಗಳು',
    orderBookBtn: 'ಆರ್ಡರ್ / ಬುಕ್ ಮಾಡಿ',
    byVendor: 'ಮಾರಾಟಗಾರ:',
    loadingDivineItems: 'ಪವಿತ್ರ ವಸ್ತುಗಳನ್ನು ಲೋಡ್ ಮಾಡಲಾಗುತ್ತಿದೆ...',

    // Client Appointments Tracker
    consultationsTrackerTitle: 'ಸಮಾಲೋಚನೆಗಳು ಮತ್ತು ಭೇಟಿ ಟ್ರ್ಯಾಕರ್',
    consultationsTrackerSubtitle: 'ನಿಗದಿತ ಸಮಾಲೋಚನೆಗಳು, ಕೇಳಲಾದ ಪ್ರಶ್ನೆಗಳು, ಜ್ಯೋತಿಷಿಗಳ ಉತ್ತರಗಳು ಮತ್ತು ವೈದಿಕ ಪರಿಹಾರಗಳನ್ನು ಟ್ರ್ಯಾಕ್ ಮಾಡಿ',
    btnBookNewSlot: '+ ಹೊಸ ಸಮಾಲೋಚನಾ ಸ್ಲಾಟ್ ಬುಕ್ ಮಾಡಿ',
    upcomingConsultations: 'ಮುಂಬರುವ ಸಮಾಲೋಚನೆಗಳು',
    activeBookingsLabel: 'ಸಕ್ರಿಯ ನೇರ ಬುಕಿಂಗ್‌ಗಳು',
    noUpcomingApts: 'ಯಾವುದೇ ಮುಂಬರುವ ಅಪಾಯಿಂಟ್‌ಮೆಂಟ್‌ಗಳಿಲ್ಲ. ಹೊಸ ಅವಧಿಯನ್ನು ನಿಗದಿಪಡಿಸಲು "+ ಹೊಸ ಸಮಾಲೋಚನಾ ಸ್ಲಾಟ್ ಬುಕ್ ಮಾಡಿ" ಕ್ಲಿಕ್ ಮಾಡಿ!',
    yourQueryToAstrologer: 'ಜ್ಯೋತಿಷಿಗೆ ಕೇಳಲಾದ ನಿಮ್ಮ ಪ್ರಶ್ನೆ:',
    chamberVenue: 'ಕಚೇರಿ / ನೇರ ಭೇಟಿ ಸ್ಥಳ:',
    viewDirections: 'ಕಚೇರಿ ಮಾರ್ಗದರ್ಶನ',
    openChat: 'ಸಮಾಲೋಚನಾ ಚಾಟ್ ತೆರೆಯಿರಿ',
    joinVideoSession: 'ವೀಡಿಯೊ ಸೆಶನ್‌ಗೆ ಸೇರಿ',
    previousMeetingsTitle: 'ಹಿಂದಿನ ಸಭೆಯ ಪ್ರಶ್ನೆಗಳು, ಪರಿಹಾರಗಳು ಮತ್ತು ಸಲಹೆಗಳು',
    archivedGuidanceSubtitle: 'ನಿಮ್ಮ ಜ್ಯೋತಿಷಿ ದಾಖಲಿಸಿದ ಮಾರ್ಗದರ್ಶನ ಮತ್ತು ಸೂಚಿಸಿದ ಪರಿಹಾರಗಳು',
    strictlyPrivateBadge: 'ಸಂಪೂರ್ಣ ಖಾಸಗಿ • ನಿಮಗೆ ಮತ್ತು ನಿಮ್ಮ ಜ್ಯೋತಿಷಿಗೆ ಮಾತ್ರ ಗೋಚರಿಸುತ್ತದೆ',
    noCompletedRecords: 'ಇನ್ನೂ ಪೂರ್ಣಗೊಂಡ ಸಮಾಲೋಚನಾ ದಾಖಲೆಗಳಿಲ್ಲ. ನಿಮ್ಮ ಭೇಟಿ ಮುಗಿದ ನಂತರ, ಜ್ಯೋತಿಷಿಗಳ ಉತ್ತರಗಳು ಮತ್ತು ಪರಿಹಾರಗಳು ಇಲ್ಲಿ ಕಾಣಿಸುತ್ತವೆ.',
    completedVerifiedBadge: 'ಪೂರ್ಣಗೊಂಡಿದೆ ಮತ್ತು ಪರಿಶೀಲಿಸಲಾಗಿದೆ',
    conductedOn: 'ನಡೆದ ದಿನಾಂಕ:',
    astrologerAnswerHeading: 'ಜ್ಯೋತಿಷಿಗಳ ಪರಿಣಿತ ಉತ್ತರ ಮತ್ತು ಪರಿಹಾರ:',
    prescribedRemediesHeading: 'ಸೂಚಿಸಲಾದ ವೈದಿಕ ಪರಿಹಾರಗಳು ಮತ್ತು ಶಾಂತಿಗಳು:',
    downloadConsultationSummary: 'ಸಮಾಲೋಚನಾ ಸಾರಾಂಶ ಡೌನ್‌ಲೋಡ್ / ಮುದ್ರಿಸಿ',

    // Governance & Super Admin
    superAdminPortal: 'ಮುಖ್ಯ ಆಡಳಿತ ಪೋರ್ಟಲ್ (Super Admin)',
    centralizedGovernance: 'JIT ಕೇಂದ್ರೀಕೃತ ಆಡಳಿತ',
    companyHqTitle: 'ಆಸ್ಟ್ರೋಜಿತ್ ಟೆಕ್ನಾಲಜೀಸ್ (JIT) ಪ್ರಧಾನ ಕಚೇರಿ',
    companyHqDesc: 'ಗ್ರಾಹಕರು, ಜ್ಯೋತಿಷಿಗಳು, ಮಾರಾಟಗಾರರು ಮತ್ತು ಸಮಾಲೋಚನೆಗಳ ಸಂಪೂರ್ಣ ಆಡಳಿತಾತ್ಮಕ ಮೇಲ್ವಿಚಾರಣೆ',
    refreshRecords: 'ದಾಖಲೆಗಳನ್ನು ನವೀಕರಿಸಿ',
    tabOverview: 'ಅವಲೋಕನ',
    tabClients: 'ಎಲ್ಲಾ ಗ್ರಾಹಕರು',
    tabAstrologers: 'ಜ್ಯೋತಿಷಿಗಳ ಜಾಲ',
    tabVendors: 'ಪ್ರಮಾಣೀಕೃತ ಮಾರಾಟಗಾರರು',
    tabProducts: 'ಅಂಗಡಿ ದಾಸ್ತಾನು',
    tabInspectKundli: 'ಗ್ರಾಹಕರ ಕುಂಡಲಿ ಪರಿಶೀಲನೆ',

    // Vendor Portal
    certifiedVendor: 'ಪ್ರಮಾಣೀಕೃತ ಮಾರಾಟಗಾರ',
    gstLabel: 'ಜಿಎಸ್ಟಿ ನೋಂದಣಿ',
    proprietorLabel: 'ಮಾಲೀಕರು',
    addItemBtn: '+ ಹೊಸ ವಸ್ತು / ಪೂಜಾ ಸೇವೆ ಸೇರಿಸಿ',
  },

  hi: {
    // Platform & Navbar
    platformTitle: 'एस्ट्रोजित',
    tagline: 'वैदिक ज्योतिष एवं आध्यात्मिक मंच',
    selectLanguage: 'भाषा चुनें',
    logout: 'लॉग आउट',
    signIn: 'साइन इन',
    register: 'पंजीकरण',
    roleCompanyAdmin: 'कंपनी व्यवस्थापक (JIT Admin)',
    roleAstrologerPortal: 'ज्योतिषी पोर्टल',
    roleVendorPortal: 'विक्रेता पोर्टल',
    roleClientUser: 'ग्राहक / उपयोगकर्ता',
    clientPortal: 'ग्राहक पोर्टल',
    namaste: 'नमस्ते',
    born: 'जन्म',
    place: 'स्थान',
    mob: 'मोबाइल',
    dailyPanchangam: 'दैनिक पंचांग',
    onePageHoroscope: 'एक-पृष्ठीय जन्म पत्रिका',
    matchmaking: 'कुंडली मिलान',
    bookConsultation: 'परामर्श समय बुक करें',
    spiritualShop: 'पूजा एवं आध्यात्मिक सामग्री',
    appointments: 'नियुक्तियाँ',
    online: 'ऑनलाइन',
    offline: 'ऑफ़लाइन',
    weAlsoHaveMatrimony: 'हमारे पास मैट्रिमोनी भी उपलब्ध है',
    matrimonyTagline: 'वैदिक विवाह मिलान एवं रिश्ते',
    matrimonyModalTitle: 'एस्ट्रोजित वैदिक मैट्रिमोनी',
    matrimonyModalSubtitle: 'सटीक 10 पोरुथम एवं 36 गुण मिलान के साथ अपने उपयुक्त जीवनसाथी की खोज करें।',
    matrimonyFeature1: 'विद्वान ज्योतिषियों द्वारा 10 पोरुथम एवं मंगल दोष का संपूर्ण परीक्षण',
    matrimonyFeature2: 'पारंपरिक परिवार, गोत्र एवं नक्षत्र अनुसार सत्यापित रिश्ते',
    matrimonyFeature3: 'वरिष्ठ आचार्यों के साथ निजी परामर्श एवं विशेष दोष निवारण',
    btnExploreCompatibility: '36 गुण मिलान देखें',
    btnRegisterProfile: 'विवाह हेतु प्रोफाइल पंजीकृत करें',
    matrimonyInquirySuccess: 'धन्यवाद! आपकी वैवाहिक पूछताछ दर्ज कर ली गई है। हमारे विवाह समन्वयक शीघ्र संपर्क करेंगे।',
    bookSlot: 'परामर्श स्लॉट बुक करें',
    whatsappAlerts: 'व्हाट्सएप पर पाएं',
    auspiciousMuhurats: 'शुभ मुहूर्त',
    inauspiciousPeriods: 'अशुभ समय',
    previousDay: 'पिछला दिन',
    nextDay: 'अगला दिन',
    today: 'आज',
    tithi: 'तिथि',
    nakshatra: 'नक्षत्र',
    yoga: 'योग',
    karana: 'करण',
    vaar: 'वार',
    sunrise: 'सूर्योदय',
    sunset: 'सूर्यास्त',
    rahuKalam: 'राहु काल',
    yamagandam: 'यमगंड काल',
    gulikaKalam: 'गुलिक काल',
    abhijitMuhurat: 'अभिजित मुहूर्त',
    brahmaMuhurat: 'ब्रह्म मुहूर्त',
    amritKalam: 'अमृत काल',
    lagna: 'लग्न',
    rashi: 'चंद्र राशि',
    sunSign: 'सूर्य राशि',
    printPdf: 'प्रिंट / PDF सुरक्षित करें',
    sadeSati: 'शनि साढ़े साती स्थिति',
    transits: 'वर्तमान गोचर',
    matchScore: '36 गुण मिलान',
    groom: 'वर',
    bride: 'वधू',
    calculateMatch: 'गुण मिलान करें',

    // Astrologer Profile Strip
    astrologicalFirm: 'ज्योतिष संस्था',
    individualAstrologer: 'व्यक्तिगत ज्योतिषी',
    onlineAccepting: 'ऑनलाइन (परामर्श उपलब्ध)',
    offlineStatus: 'ऑफ़लाइन',
    contactLabel: 'संपर्क',
    expLabel: 'अनुभव',
    yearsSuffix: 'वर्ष',
    languagesLabel: 'भाषाएँ',
    yourReferralCode: 'आपका रेफरल कोड:',
    copyCodeTitle: 'कोड कॉपी करें',
    referredCountLabel: 'रेफर किए गए',

    // Astrologer Dashboard Tabs
    tabAppointments: 'परामर्श एवं नियुक्तियाँ',
    tabHoroscopeDossier: 'कुंडली दस्तावेज़ (जन्म पत्रिका)',
    tabClientSearch: 'ग्राहक कुंडली इतिहास',
    tabMatchmaking: 'विवाह मिलान अनुरोध',
    tabReferred: 'रेफर किए गए ग्राहक',

    // Tab: Horoscope Dossier
    horoDossierTitle: 'वैदिक कुंडली निर्माण एवं विस्तृत दस्तावेज़ (जन्म पत्रिका)',
    horoDossierDesc: 'दृग्गणित / थिरुकणिता पद्धति के अनुसार प्रामाणिक वैदिक जन्म पत्रिका। 1-पृष्ठ संक्षिप्त पत्रिका से 51-पृष्ठ विस्तृत महाग्रंथ तक चुनें।',
    manualCoordsTab: '✍️ जन्म विवरण स्वयं दर्ज करें',
    selectReferredTab: '👥 रेफर किए गए ग्राहकों से चुनें',
    registerClientTab: '➕ नया जातक / ग्राहक पंजीकरण & रसीद',
    clientReceiptBtn: '🧾 रसीद',
    saveAndRegisterLabel: 'जातक का खाता पंजीकृत कर लॉगिन क्रेडेंशियल बनाएं (क्लाइंट सूची में जोड़ें एवं रसीद प्राप्त करें)',
    nativeNameLabel: 'जातक का नाम *',
    fatherNameLabel: 'पिता का नाम',
    motherNameLabel: 'माता का नाम',
    nativePlaceLabel: 'मूल निवास / शहर',
    dobLabel: 'जन्म तिथि *',
    dobTimeLabel: 'जन्म समय *',
    birthPlaceLabel: 'जन्म स्थान / नगर',
    genderLabel: 'लिंग',
    generateHoroBtn: 'जन्म पत्रिका बनाएं',
    synthesizingEphemeris: 'वैदिक पंचांग एवं ग्रहों की गणना की जा रही है...',
    noReferredClientsHoroNotice: 'आपके रेफरल कोड के तहत अभी कोई ग्राहक पंजीकृत नहीं है। आप ऊपर "जन्म विवरण स्वयं दर्ज करें" विकल्प का उपयोग कर सकते हैं।',
    generateArrow: 'तैयार करें →',

    // Page formats
    fmt1Page: '1 पृष्ठ',
    fmt7Page: '7 पृष्ठ',
    fmt18Page: '18 पृष्ठ',
    fmt21Page: '21 पृष्ठ',
    fmt25Page: '25 पृष्ठ',
    fmt33Page: '33 पृष्ठ',
    fmt51Page: '51 पृष्ठ',

    // Consultations & Appointments
    consultationSessionsTitle: 'परामर्श सत्र एवं ग्राहक नियुक्तियाँ',
    consultationSessionsDesc: 'निर्धारित परामर्शों की समीक्षा करें, ग्राहकों के प्रश्नों को देखें और विशेषज्ञ समाधान एवं वैदिक उपाय दर्ज करें।',
    pendingResolutionBadge: 'समाधान लंबित',
    refreshBtn: 'रिफ्रेश करें',
    refreshing: 'रिफ्रेश हो रहा है...',
    scheduledUpcomingTitle: 'आगामी / निर्धारित नियुक्तियाँ',
    noPendingConsultations: 'इस समय कोई लंबित परामर्श नहीं है।',
    topicAreaLabel: 'विषय / क्षेत्र:',
    clientSubmittedQueryLabel: 'ग्राहक का प्रश्न:',
    officeVenueLabel: 'कार्यालय का पता:',
    idLabel: 'क्रमांक:',
    bookedLabel: 'बुक किया गया:',
    startVideoBtn: 'वीडियो शुरू करें',
    enterResolutionBtn: 'समाधान दर्ज करें एवं परामर्श पूर्ण करें',
    completedConsultationsTitle: 'पूर्ण परामर्श एवं सुरक्षित समाधान',
    noCompletedConsultations: 'अभी कोई पूर्ण परामर्श नहीं है।',
    completedBadge: 'पूर्ण',
    conductedLabel: 'आयोजित:',
    viewEditResolutionBtn: 'समाधान देखें / संपादित करें',
    deliveredResolutionLabel: 'दिया गया समाधान / उत्तर:',
    prescribedRemediesLabel: 'सुझाए गए वैदिक उपाय:',
    consultationResolutionWorkspace: 'परामर्श समाधान कार्यक्षेत्र',
    astrologerAnswerHeading: 'ग्राहक के प्रश्न का ज्योतिषीय उत्तर एवं समाधान *',
    astrologerAnswerPlaceholder: 'ग्रह गोचर, भाव विचार और जातक के प्रश्नों का विस्तृत ज्योतिषीय उत्तर यहाँ लिखें...',
    prescribedRemediesHeading: 'सुझाए गए वैदिक उपाय एवं पूजा विधि *',
    prescribedRemediesPlaceholder: 'दैनिक मंत्र (संख्या सहित), रत्न, उपवास के दिन, यंत्र, दान या मंदिर पूजा का विवरण दें...',
    privateAstrologerNotesHeading: 'ज्योतिषी के निजी नोट्स (वैकल्पिक - केवल आपके लिए)',
    privateAstrologerNotesPlaceholder: 'आगामी परामर्श हेतु गोपनीय टिप्पणियाँ...',
    resolutionConfidentialNotice: 'यह समाधान और उपाय सुरक्षित रूप से केवल ग्राहक के पोर्टल में ही दिखाई देंगे।',
    cancelBtn: 'रद्द करें',
    deliverResolutionBtn: 'ग्राहक को समाधान प्रेषित करें',

    // Client Mobile Search
    clientSearchTitle: 'मोबाइल नंबर द्वारा ग्राहक कुंडली खोज',
    clientSearchDesc: 'पंजीकृत मोबाइल नंबर दर्ज करके जातक का विवरण, जन्म कुंडली और वैदिक पत्रिका तुरंत प्राप्त करें।',
    searchMobilePlaceholder: 'ग्राहक का मोबाइल नंबर दर्ज करें (उदा. 9123456789)...',
    searchBtn: 'खोजें',
    quickTestLabel: 'त्वरित परीक्षण:',
    matchingClientsFound: 'उपलब्ध ग्राहक',
    foundSuffix: 'मिले',
    clickClientToGen: 'पूरी कुंडली देखने के लिए ग्राहक चुनें',
    viewingKundliFor: 'कुंडली देखी जा रही है:',
    backToSearch: '← खोज पर वापस जाएं',
    computingBirthChart: 'ग्राहक की जन्म पत्रिका की गणना की जा रही है...',

    // Matchmaking Requests
    matrimonialRequestsTitle: 'ग्राहकों से प्राप्त वैवाहिक कुंडली मिलान अनुरोध',
    matrimonialRequestsDesc: 'ग्राहकों द्वारा दिए गए जन्म विवरण की समीक्षा करें, अष्टकूट 36 गुण, मांगलिक दोष और अनुकूलता की पुष्टि करके प्रमाणित परामर्श दें।',
    pendingReviewBadge: 'समीक्षा लंबित',
    noMatchRequestsYet: 'आपको अभी कोई मिलान अनुरोध नहीं सौंपा गया है।',
    noMatchRequestsSubtext: 'जब ग्राहक आपके कोड से पंजीकृत होकर अनुरोध करेंगे, तो वे यहाँ दिखाई देंगे।',
    completedAndSentBadge: 'पूर्ण एवं प्रेषित',
    pendingYourReviewBadge: 'आपकी समीक्षा हेतु लंबित',
    subscriberRequestBadge: 'ग्राहक अनुरोध',
    clientSubmittedOn: 'प्रस्तुत किया:',
    reviewAndSendBtn: 'समीक्षा करें एवं परिणाम भेजें',
    viewEditReviewBtn: 'समीक्षा देखें / संपादित करें',
    groomBoyLabel: 'वर (लड़का):',
    brideGirlLabel: 'वधू (लड़की):',
    clientNoteQueryLabel: 'ग्राहक का नोट / प्रश्न:',
    verdictDeliveredLabel: 'दिया गया निर्णय:',
    reviewPanelTitle: 'ज्योतिषी वैवाहिक मिलान समीक्षा कक्ष',
    astrologerVerdictOfficial: 'ज्योतिषी का आधिकारिक निर्णय / सिफारिश *',
    verdictHighlyRecommended: 'अत्यंत शुभ (शुभ विवाह)',
    verdictRecommendedWithRemedies: 'वैदिक उपायों के साथ अनुशंसित',
    verdictNeutral: 'मध्यम / सावधानी से आगे बढ़ें',
    verdictNotRecommended: 'अनुशंसित नहीं (दोष उपस्थित)',
    expertSuggestionsHeading: 'विशेषज्ञ सलाह एवं ग्रह विश्लेषण *',
    expertSuggestionsPlaceholder: 'दंपति की अनुकूलता, मानसिक तालमेल और दीर्घायु पर अपनी राय लिखें...',
    prescribedRemediesReviewHeading: 'सुझाए गए वैदिक उपाय एवं मार्गदर्शन *',
    prescribedRemediesReviewPlaceholder: 'मंदिर पूजा, व्रत, शुभ तिथियाँ या रत्न सुझाएँ...',
    sendOfficialReviewBtn: 'आधिकारिक समीक्षा ग्राहक को भेजें',
    needManualCalcToggle: '▼ नए जोड़े की स्वयं गणना करना चाहते हैं?',
    hideManualCalcToggle: '▲ कैलकुलेटर छिपाएं',

    // Referred Clients Network
    referredNetworkTitle: 'आपके रेफरल कोड से पंजीकृत ग्राहक',
    registeredUsingCode: 'पंजीकृत कोड:',
    totalClientsBadge: 'कुल',
    noReferredClientsYet: 'इस रेफरल कोड से अभी कोई ग्राहक पंजीकृत नहीं हुआ है।',
    thClientName: 'ग्राहक का नाम',
    thMobile: 'मोबाइल',
    thDobTime: 'जन्म तिथि एवं समय',
    thBirthPlace: 'जन्म स्थान',
    thAction: 'क्रिया',
    btnViewKundli: 'कुंडली देखें',

    // Slot Booking & Client Side
    selectAstrologerFirm: 'ज्योतिषी / संस्था का चयन करें *',
    yourReferredAstrologer: 'आपके रेफर किए गए ज्योतिषी',
    appointmentMode: 'परामर्श माध्यम',
    modeOnlineVideo: 'ऑनलाइन वीडियो परामर्श',
    modeOfflineChamber: 'व्यक्तिगत भेंट (कार्यालय / चैंबर)',
    modePlatformChat: 'लाइव चैट (मंच पर)',
    dateLabel: 'तिथि *',
    timeSlotLabel: 'समय *',
    customTimeSlot: 'पसंदीदा समय का अनुरोध करें',
    enterPreferredTime: 'अपना पसंदीदा समय लिखें (उदा. 05:00 PM)...',
    topicQueryAreaLabel: 'परामर्श विषय / क्षेत्र *',
    queryToAskLabel: 'ज्योतिषी से पूछने हेतु प्रश्न *',
    queryToAskPlaceholder: 'अपने करियर, विवाह या जीवन से जुड़े मुख्य प्रश्न यहाँ दर्ज करें...',
    confirmAppointmentBtn: 'अपॉइंटमेंट सुनिश्चित करें',
    bookingConfirmedSuccess: 'अपॉइंटमेंट सफलतापूर्वक बुक हो गया!',
    bookingIdLabel: 'बुकिंग संख्या:',
    consultationTypeLabel: 'परामर्श प्रकार:',
    dateSlotLabel: 'तिथि एवं समय:',
    queryAreaDisplayLabel: 'परामर्श क्षेत्र:',
    officeAddressDisplayLabel: 'कार्यालय का पता:',
    bookingDoneBtn: 'पूर्ण एवं नियुक्तियाँ देखें',

    // Modal Titles & Query Areas
    modalBookConsultationTitle: 'ज्योतिषी के साथ व्यक्तिगत परामर्श स्लॉट बुक करें',
    modalBookConsultationSubtitle: 'व्यक्तिगत वीडियो अथवा प्रत्यक्ष जन्म पत्रिका विश्लेषण',
    qaHoroscope: 'जन्म कुंडली एवं भविष्यफल',
    qaKundaliMatching: 'कुंडली मिलान (विवाह अनुकूलता)',
    qaNumerology: 'अंक ज्योतिष (न्यूमरोलॉजी)',
    qaVastu: 'वास्तु शास्त्र (गृह एवं कार्यालय)',
    qaCareerFinance: 'करियर, व्यापार एवं आर्थिक वृद्धि',
    qaHealthLongevity: 'स्वास्थ्य, दीर्घायु एवं आरोग्य',
    qaMuhuratSelection: 'शुभ मुहूर्त (मांगलिक कार्य हेतु तिथि)',
    qaGemstoneRemedies: 'रत्न, मंत्र एवं दोष निवारण उपाय',
    privateVideoStream: 'निजी वीडियो परामर्श',
    inPersonChamberVisit: 'व्यक्तिगत कक्ष में भेंट',
    realTimeConsultation: 'तात्कालिक लाइव चैट',
    recordedForPrivateReview: 'ज्योतिषी के व्यक्तिगत अवलोकन हेतु सुरक्षित',
    selectSpecialistWithin: 'विशेषज्ञ ज्योतिषी चुनें:',
    optionToChangeSpecialist: '(आवश्यकतानुसार ज्योतिषी बदल सकते हैं)',

    // Panchangam Extras
    moonrise: 'चन्द्रोदय',
    moonset: 'चन्द्रास्त',
    vikramSamvat: 'विक्रम संवत',
    shakaSamvat: 'शक संवत',
    ayana: 'अयन',
    ritu: 'ऋतु',

    // Marketplace
    marketplaceTitle: 'पवित्र आध्यात्मिक बाज़ार एवं वैदिक उपाय सेवाएँ',
    marketplaceSubtitle: 'सत्यापित रत्न, रुद्राक्ष एवं प्रमाणित विक्रेताओं द्वारा प्रदान की जाने वाली पवित्र पूजा सेवाएँ',
    orderBookBtn: 'ऑर्डर / बुक करें',
    byVendor: 'विक्रेता:',
    loadingDivineItems: 'पवित्र वस्तुएं लोड हो रही हैं...',

    // Client Appointments Tracker
    consultationsTrackerTitle: 'परामर्श एवं अपॉइंटमेंट ट्रैकर',
    consultationsTrackerSubtitle: 'निर्धारित परामर्श, पूछे गए प्रश्न, ज्योतिषी के उत्तर और व्यक्तिगत वैदिक उपायों को ट्रैक करें',
    btnBookNewSlot: '+ नया परामर्श स्लॉट बुक करें',
    upcomingConsultations: 'आगामी परामर्श',
    activeBookingsLabel: 'सक्रिय 1-ऑन-1 बुकिंग',
    noUpcomingApts: 'कोई आगामी अपॉइंटमेंट नहीं है। परामर्श सत्र निर्धारित करने के लिए "+ नया परामर्श स्लॉट बुक करें" पर क्लिक करें!',
    yourQueryToAstrologer: 'ज्योतिषी से पूछा गया आपका प्रश्न:',
    chamberVenue: 'कार्यालय / परामर्श कक्ष का पता:',
    viewDirections: 'कार्यालय का मार्ग देखें',
    openChat: 'परामर्श चैट खोलें',
    joinVideoSession: 'वीडियो सत्र में शामिल हों',
    previousMeetingsTitle: 'पिछली बैठकों के प्रश्न, समाधान एवं उपाय',
    archivedGuidanceSubtitle: 'आपके ज्योतिषी द्वारा दर्ज विशेषज्ञ मार्गदर्शन और अनुशंसित उपाय',
    strictlyPrivateBadge: 'पूर्णतः गोपनीय • केवल आप और आपके ज्योतिषी को दृश्यमान',
    noCompletedRecords: 'अभी तक कोई पूर्ण परामर्श रिकॉर्ड नहीं है। आपकी बैठक संपन्न होने के बाद ज्योतिषी के उत्तर और उपाय यहाँ दिखाई देंगे।',
    completedVerifiedBadge: 'सत्यापित एवं संपन्न',
    conductedOn: 'सम्पन्न दिनांक:',
    astrologerAnswerHeading: 'ज्योतिषी का विशेषज्ञ उत्तर एवं समाधान:',
    prescribedRemediesHeading: 'अनुशंसित वैदिक उपाय एवं शांति विधि:',
    downloadConsultationSummary: 'परामर्श सारांश डाउनलोड / प्रिंट करें',

    // Governance & Super Admin
    superAdminPortal: 'सुपर एडमिन पोर्टल',
    centralizedGovernance: 'JIT केंद्रीकृत प्रशासनिक व्यवस्था',
    companyHqTitle: 'एस्ट्रोजित टेक्नोलॉजीज (JIT) मुख्यालय',
    companyHqDesc: 'ग्राहकों, ज्योतिषियों, विक्रेताओं एवं परामर्शों की पूर्ण प्रशासनिक निगरानी',
    refreshRecords: 'रिकॉर्ड ताज़ा करें',
    tabOverview: 'सिस्टम अवलोकन',
    tabClients: 'सभी ग्राहक',
    tabAstrologers: 'ज्योतिषी नेटवर्क',
    tabVendors: 'प्रमाणित विक्रेता',
    tabProducts: 'बाज़ार उत्पाद',
    tabInspectKundli: 'ग्राहक कुंडली निरीक्षण',

    // Vendor Portal
    certifiedVendor: 'प्रमाणित विक्रेता',
    gstLabel: 'जीएसटी पंजीकरण',
    proprietorLabel: 'संचालक',
    addItemBtn: '+ नया उत्पाद / पूजा सेवा जोड़ें',
  },

  te: {
    // Platform & Navbar
    platformTitle: 'ఆస్ట్రోజిత్',
    tagline: 'వైదిక జ్యోతిష్యం మరియు ఆధ్యాత్మిక వేదిక',
    selectLanguage: 'భాషను ఎంచుకోండి',
    logout: 'లాగ్ అవుట్',
    signIn: 'సైన్ ఇన్',
    register: 'నమోదు',
    roleCompanyAdmin: 'సంస్థ నిర్వాహకుడు (JIT Admin)',
    roleAstrologerPortal: 'జ్యోతిష్య పోర్టల్',
    roleVendorPortal: 'విక్రేత పోర్టల్',
    roleClientUser: 'క్లయింట్ / వినియోగదారుడు',
    clientPortal: 'క్లయింట్ పోర్టల్',
    namaste: 'నమస్కారం',
    born: 'జననం',
    place: 'ప్రదేశం',
    mob: 'మొబైల్',
    dailyPanchangam: 'దినసరి పంచాంగం',
    onePageHoroscope: 'ఒక పేజీ జన్మ పత్రిక',
    matchmaking: 'వివాహ పొంతన',
    bookConsultation: 'జ్యోతిష్య సంప్రదింపు బుక్ చేయండి',
    spiritualShop: 'పూజా & ఆధ్యాత్మిక సామగ్రి',
    appointments: 'అపాయింట్‌మెంట్‌లు',
    online: 'ఆన్‌లైన్',
    offline: 'ఆఫ్‌లైన్',
    weAlsoHaveMatrimony: 'మా వద్ద మ్యాట్రిమోనీ కూడా ఉంది',
    matrimonyTagline: 'వేద వివాహ సంబంధాలు',
    matrimonyModalTitle: 'ఆస్ట్రోజిత్ వేద మ్యాట్రిమోనీ',
    matrimonyModalSubtitle: 'ప్రామాణిక 10 పొరుత్తాలు మరియు 36 గుణాల ఆధారంగా మీ జీవిత భాగస్వామిని ఎంచుకోండి.',
    matrimonyFeature1: 'జ్యోతిష్య పండితులచే 10 పొరుత్తాలు మరియు కుజ దోష విశ్లేషణ',
    matrimonyFeature2: 'కుటుంబ సంప్రదాయం, గోత్రం మరియు నక్షత్రం ఆధారిత ధృవీకరించబడిన ప్రొఫైల్స్',
    matrimonyFeature3: 'అనుభవజ్ఞులైన జ్యోతిష్కులతో నేరుగా సంప్రదింపులు మరియు పరిహారాలు',
    btnExploreCompatibility: 'వివాహ పొంతన చూడండి',
    btnRegisterProfile: 'మ్యాట్రిమోనీ ప్రొఫైల్ నమోదు చేయండి',
    matrimonyInquirySuccess: 'ధన్యవాదాలు! మీ విచారణ నమోదు చేయబడింది. మా వివాహ సమన్వయకర్త త్వరలో సంప్రదిస్తారు.',
    bookSlot: 'సంప్రదింపు సమయం బుక్ చేయండి',
    whatsappAlerts: 'వాట్సాప్‌లో పొందండి',
    auspiciousMuhurats: 'శుభ ముహూర్తాలు',
    inauspiciousPeriods: 'వర్జ్యాలు / అశుభ సమయాలు',
    previousDay: 'మునుపటి రోజు',
    nextDay: 'తర్వాతి రోజు',
    today: 'ఈ రోజు',
    tithi: 'తిథి',
    nakshatra: 'నక్షత్రం',
    yoga: 'యోగం',
    karana: 'కరణం',
    vaar: 'వారం',
    sunrise: 'సూర్యోదయం',
    sunset: 'సూర్యాస్తమయం',
    rahuKalam: 'రాహు కాలం',
    yamagandam: 'యమగండం',
    gulikaKalam: 'గుళిక కాలం',
    abhijitMuhurat: 'అభిజిత్ ముహూర్తం',
    brahmaMuhurat: 'బ్రహ్మ ముహూర్తం',
    amritKalam: 'అమృత కాలం',
    lagna: 'లగ్నం',
    rashi: 'చంద్ర రాశి',
    sunSign: 'సూర్య రాశి',
    printPdf: 'ప్రింట్ / PDF భద్రపరచండి',
    sadeSati: 'ఏలినాటి శని స్థితి',
    transits: 'గ్రహ గోచారం',
    matchScore: '36 గుణాల ఫలితం',
    groom: 'వరుడు',
    bride: 'వధువు',
    calculateMatch: 'పొంతన లెక్కించండి',

    // Astrologer Profile Strip
    astrologicalFirm: 'జ్యోతిష్య సంస్థ',
    individualAstrologer: 'వ్యక్తిగత జ్యోతిష్కుడు',
    onlineAccepting: 'ఆన్‌లైన్ (సంప్రదింపులకు అందుబాటులో)',
    offlineStatus: 'ఆఫ్‌లైన్',
    contactLabel: 'సంప్రదించండి',
    expLabel: 'అనుభవం',
    yearsSuffix: 'సంవత్సరాలు',
    languagesLabel: 'భాషలు',
    yourReferralCode: 'మీ రెఫరల్ కోడ్:',
    copyCodeTitle: 'కోడ్ కాపీ చేయండి',
    referredCountLabel: 'రిఫర్ చేయబడినవారు',

    // Astrologer Dashboard Tabs
    tabAppointments: 'సంప్రదింపులు & అపాయింట్‌మెంట్‌లు',
    tabHoroscopeDossier: 'జాతక పత్రం (జన్మ కుండలి)',
    tabClientSearch: 'క్లయింట్ జాతక చరిత్ర',
    tabMatchmaking: 'వివాహ పొంతన అభ్యర్థనలు',
    tabReferred: 'రిఫర్ చేయబడిన క్లయింట్లు',

    // Tab: Horoscope Dossier
    horoDossierTitle: 'వైదిక జాతక రచన & సమగ్ర పత్రం (జన్మ జాతకం)',
    horoDossierDesc: 'దృగ్గణిత పద్ధతి ప్రకారం ప్రామాణిక వైదిక జన్మ పత్రిక. 1-పేజీ సంక్షిప్త పత్రిక నుండి 51-పేజీల సమగ్ర మహా గ్రంథం వరకు ఎంచుకోండి.',
    manualCoordsTab: '✍️ జన్మ వివరాలను నమోదు చేయండి',
    selectReferredTab: '👥 రిఫర్ చేయబడిన క్లయింట్ల నుండి ఎంచుకోండి',
    registerClientTab: '➕ కొత్త క్లయింట్ నమోదు & రసీదు',
    clientReceiptBtn: '🧾 రసీదు',
    saveAndRegisterLabel: 'క్లయింట్ ఖాతాను నమోదు చేసి లాగిన్ వివరాలను సృష్టించండి (రసీదు పొందండి)',
    nativeNameLabel: 'జాతకుని పేరు *',
    fatherNameLabel: 'తండ్రి పేరు',
    motherNameLabel: 'తల్లి పేరు',
    nativePlaceLabel: 'స్వస్థలం / నగరం',
    dobLabel: 'పుట్టిన తేదీ *',
    dobTimeLabel: 'పుట్టిన సమయం *',
    birthPlaceLabel: 'పుట్టిన ప్రదేశం / నగరం',
    genderLabel: 'లింగం',
    generateHoroBtn: 'జన్మ జాతకం రూపొందించండి',
    synthesizingEphemeris: 'గ్రహాల స్థానాలు మరియు కుండలి లెక్కించబడుతున్నాయి...',
    noReferredClientsHoroNotice: 'మీ రెఫరల్ కోడ్ ద్వారా ఇంకా ఏ క్లయింట్లు నమోదు చేసుకోలేదు. పైనున్న "జన్మ వివరాలను నమోదు చేయండి" ఆప్షన్ ఉపయోగించండి.',
    generateArrow: 'రూపొందించు →',

    // Page formats
    fmt1Page: '1 పేజీ',
    fmt7Page: '7 పేజీలు',
    fmt18Page: '18 పేజీలు',
    fmt21Page: '21 పేజీలు',
    fmt25Page: '25 పేజీలు',
    fmt33Page: '33 పేజీలు',
    fmt51Page: '51 పేజీలు',

    // Consultations & Appointments
    consultationSessionsTitle: 'సంప్రదింపు సెషన్లు & క్లయింట్ అపాయింట్‌మెంట్‌లు',
    consultationSessionsDesc: 'షెడ్యూల్ చేసిన సంప్రదింపులను సమీక్షించండి, క్లయింట్లు సమర్పించిన ప్రశ్నలను పరిశీలించి, పరిష్కారాలు మరియు వైదిక పరిహారాలను నమోదు చేయండి.',
    pendingResolutionBadge: 'పరిష్కారం పెండింగ్‌లో ఉంది',
    refreshBtn: 'రిఫ్రెష్ చేయండి',
    refreshing: 'రిఫ్రెష్ అవుతోంది...',
    scheduledUpcomingTitle: 'రాబోయే / షెడ్యూల్ చేసిన అపాయింట్‌మెంట్‌లు',
    noPendingConsultations: 'ప్రస్తుతానికి పెండింగ్‌లో ఉన్న సంప్రదింపులు లేవు.',
    topicAreaLabel: 'విషయం / రంగం:',
    clientSubmittedQueryLabel: 'క్లయింట్ అడిగిన ప్రశ్న:',
    officeVenueLabel: 'కార్యాలయ చిరునామా:',
    idLabel: 'సంఖ్య:',
    bookedLabel: 'బుక్ చేయబడింది:',
    startVideoBtn: 'వీడియో ప్రారంభించండి',
    enterResolutionBtn: 'పరిష్కారాన్ని నమోదు చేసి సంప్రదింపు పూర్తి చేయండి',
    completedConsultationsTitle: 'పూర్తయిన సంప్రదింపులు & పరిష్కారాలు',
    noCompletedConsultations: 'ఇంకా పూర్తయిన సంప్రదింపులు లేవు.',
    completedBadge: 'పూర్తయింది',
    conductedLabel: 'నిర్వహించిన తేదీ:',
    viewEditResolutionBtn: 'పరిష్కారం చూడండి / సవరించండి',
    deliveredResolutionLabel: 'అందించిన పరిష్కారం / సమాధానం:',
    prescribedRemediesLabel: 'సూచించిన వైదిక పరిహారాలు:',
    consultationResolutionWorkspace: 'సంప్రదింపు పరిష్కార వేదిక',
    astrologerAnswerHeading: 'క్లయింట్ ప్రశ్నకు జ్యోతిష్యుడి సమాధానం & పరిష్కారం *',
    astrologerAnswerPlaceholder: 'గ్రహాల ప్రభావం, గోచారం మరియు క్లయింట్ ప్రశ్నకు సమగ్ర జ్యోతిష్య మార్గదర్శనం ఇక్కడ రాయండి...',
    prescribedRemediesHeading: 'సూచించిన వైదిక పరిహారాలు & పూజలు *',
    prescribedRemediesPlaceholder: 'రోజువారీ మంత్రాలు, రత్నాలు, ఉపవాసాలు, దానాలు లేదా ఆలయ పూజలను సూచించండి...',
    privateAstrologerNotesHeading: 'జ్యోతిష్యుడి వ్యక్తిగత గమనికలు (ఐచ్ఛికం - మీ పరిశీలనకు మాత్రమే)',
    privateAstrologerNotesPlaceholder: 'తదుపరి సంప్రదింపు కోసం వ్యక్తిగత గమనికలు...',
    resolutionConfidentialNotice: 'ఈ పరిష్కారాలు మరియు పరిహారాలు క్లయింట్‌కు మాత్రమే వారి పోర్టల్‌లో కనిపిస్తాయి.',
    cancelBtn: 'రద్దు చేయండి',
    deliverResolutionBtn: 'క్లయింట్‌కు పరిష్కారం అందించండి',

    // Client Mobile Search
    clientSearchTitle: 'మొబైల్ నంబర్ ద్వారా క్లయింట్ జాతక శోధన',
    clientSearchDesc: 'నమోదిత మొబైల్ నంబరును నమోదు చేసి క్లయింట్ వివరాలు, రాశి చక్రం మరియు జన్మ జాతకాన్ని పొందండి.',
    searchMobilePlaceholder: 'క్లయింట్ మొబైల్ నంబర్ నమోదు చేయండి (ఉదా. 9123456789)...',
    searchBtn: 'శోధించండి',
    quickTestLabel: 'నమూనా పరీక్ష:',
    matchingClientsFound: 'సరిపోలిన క్లయింట్లు',
    foundSuffix: 'లభించాయి',
    clickClientToGen: 'పూర్తి కుండలి చూడటానికి ఎంచుకోండి',
    viewingKundliFor: 'కుండలి చూడబడుతోంది:',
    backToSearch: '← శోధనకు తిరిగి వెళ్ళండి',
    computingBirthChart: 'జన్మ పత్రిక గణించబడుతోంది...',

    // Matchmaking Requests
    matrimonialRequestsTitle: 'క్లయింట్ల నుండి వివాహ పొంతన అభ్యర్థనలు',
    matrimonialRequestsDesc: 'క్లయింట్లు సమర్పించిన జన్మ వివరాలను సమీక్షించి, అష్టకూట 36 గుణాలు, కుజ దోషం మరియు వివాహ పొంతనను పరిశీలించి మార్గదర్శనం ఇవ్వండి.',
    pendingReviewBadge: 'సమీక్ష పెండింగ్‌లో ఉంది',
    noMatchRequestsYet: 'మీకు కేటాయించిన వివాహ పొంతన అభ్యర్థనలు లేవు.',
    noMatchRequestsSubtext: 'క్లయింట్లు మీ ప్రొఫైల్ ఎంచుకుని అభ్యర్థించినప్పుడు ఇక్కడ కనిపిస్తాయి.',
    completedAndSentBadge: 'పూర్తయి పంపబడింది',
    pendingYourReviewBadge: 'మీ సమీక్ష కోసం వేచి ఉంది',
    subscriberRequestBadge: 'సభ్యత్వ అభ్యర్థన',
    clientSubmittedOn: 'సమర్పించిన తేదీ:',
    reviewAndSendBtn: 'సమీక్షించి ఫలితాలను పంపండి',
    viewEditReviewBtn: 'సమీక్ష చూడండి / సవరించండి',
    groomBoyLabel: 'వరుడు (అబ్బాయి):',
    brideGirlLabel: 'వధువు (అమ్మాయి):',
    clientNoteQueryLabel: 'క్లయింట్ ప్రశ్న / గమనిక:',
    verdictDeliveredLabel: 'ఇచ్చిన నిర్ణయం:',
    reviewPanelTitle: 'జ్యోతిష్య వివాహ పొంతన సమీక్ష ప్యానెల్',
    astrologerVerdictOfficial: 'జ్యోతిష్యుడి అధికారిక నిర్ణయం / సిఫార్సు *',
    verdictHighlyRecommended: 'అత్యంత శుభకరం (శుభ వివాహం)',
    verdictRecommendedWithRemedies: 'పరిహారాలతో సిఫార్సు చేయబడింది',
    verdictNeutral: 'మధ్యమం / జాగ్రత్తగా ముందడుగు వేయండి',
    verdictNotRecommended: 'సిఫార్సు చేయబడలేదు (దోషం ఉంది)',
    expertSuggestionsHeading: 'నిపుణుల సూచనలు & గ్రహ విశ్లేషణ *',
    expertSuggestionsPlaceholder: 'దంపతుల అనుకూలత, మానసిక మైత్రి మరియు ఆయుర్దాయంపై మీ అభిప్రాయాన్ని రాయండి...',
    prescribedRemediesReviewHeading: 'సూచించిన వైదిక పరిహారాలు & మార్గదర్శనం *',
    prescribedRemediesReviewPlaceholder: 'ఆలయ అర్చనలు, ఉపవాసాలు, శుభ ముహూర్తాలు లేదా రత్నాలను సూచించండి...',
    sendOfficialReviewBtn: 'అధికారిక నివేదికను క్లయింట్‌కు పంపండి',
    needManualCalcToggle: '▼ కొత్త జంట కోసం మీరే లెక్కించాలనుకుంటున్నారా?',
    hideManualCalcToggle: '▲ కాలిక్యులేటర్ దాచండి',

    // Referred Clients Network
    referredNetworkTitle: 'మీ రెఫరల్ కోడ్‌తో నమోదైన క్లయింట్లు',
    registeredUsingCode: 'నమోదైన కోడ్:',
    totalClientsBadge: 'మొత్తం',
    noReferredClientsYet: 'ఈ రెఫరల్ కోడ్ ద్వారా ఇంకా ఏ క్లయింట్లు నమోదు కాలేదు.',
    thClientName: 'క్లయింట్ పేరు',
    thMobile: 'మొబైల్',
    thDobTime: 'పుట్టిన తేదీ & సమయం',
    thBirthPlace: 'పుట్టిన స్థలం',
    thAction: 'చర్య',
    btnViewKundli: 'కుండలి చూడండి',

    // Slot Booking & Client Side
    selectAstrologerFirm: 'జ్యోతిష్యుడు / సంస్థను ఎంచుకోండి *',
    yourReferredAstrologer: 'మీ రిఫర్ అయిన జ్యోతిష్కుడు',
    appointmentMode: 'సంప్రదింపు విధానం',
    modeOnlineVideo: 'ఆన్‌లైన్ వీడియో సంప్రదింపు',
    modeOfflineChamber: 'ప్రత్యక్ష సంప్రదింపు (కార్యాలయం)',
    modePlatformChat: 'ప్రత్యక్ష చాట్ (వేదికపై)',
    dateLabel: 'తేదీ *',
    timeSlotLabel: 'సమయం *',
    customTimeSlot: 'ప్రత్యేక సమయాన్ని కోరండి',
    enterPreferredTime: 'మీకు అనుకూలమైన సమయం నమోదు చేయండి (ఉదా. 05:00 PM)...',
    topicQueryAreaLabel: 'సంప్రదింపు రంగం *',
    queryToAskLabel: 'జ్యోతిష్యుడిని అడగాల్సిన ప్రశ్న *',
    queryToAskPlaceholder: 'మీ ప్రశ్నలు, వివాహం, ఉద్యోగం లేదా వ్యక్తిగత సమస్యలను ఇక్కడ రాయండి...',
    confirmAppointmentBtn: 'అపాయింట్‌మెంట్ నిర్ధారించండి',
    bookingConfirmedSuccess: 'అపాయింట్‌మెంట్ విజయవంతంగా బుక్ చేయబడింది!',
    bookingIdLabel: 'బుకింగ్ సంఖ్య:',
    consultationTypeLabel: 'సంప్రదింపు రకం:',
    dateSlotLabel: 'తేదీ & సమయం:',
    queryAreaDisplayLabel: 'సంప్రదింపు రంగం:',
    officeAddressDisplayLabel: 'కార్యాలయ చిరునామా:',
    bookingDoneBtn: 'పూర్తయింది & అపాయింట్‌మెంట్‌లు చూడండి',

    // Modal Titles & Query Areas
    modalBookConsultationTitle: 'జ్యోతిష్యుడితో ప్రత్యక్ష సంప్రదింపు స్లాట్ బుక్ చేయండి',
    modalBookConsultationSubtitle: 'వ్యక్తిగత వీడియో లేదా ప్రత్యక్ష జన్మ పత్రిక విశ్లేషణ',
    qaHoroscope: 'జాతకం (జన్మ కుండలి & ఫలితాలు)',
    qaKundaliMatching: 'వివాహ పొంతన (జాతక పరిశీలన)',
    qaNumerology: 'సంఖ్యాశాస్త్రం (న్యూమరాలజీ)',
    qaVastu: 'వాస్తు శాస్త్రం (ఇల్లు & కార్యాలయం)',
    qaCareerFinance: 'ఉద్యోగం, వ్యాపారం & ఆర్థికాభివృద్ధి',
    qaHealthLongevity: 'ఆరోగ్యం & ఆయుర్దాయం',
    qaMuhuratSelection: 'శుభ ముహూర్తం (కార్యక్రమ తేదీలు)',
    qaGemstoneRemedies: 'రత్నాలు, మంత్రాలు & దోష పరిహారాలు',
    privateVideoStream: 'ప్రైవేట్ వీడియో సంప్రదింపు',
    inPersonChamberVisit: 'ప్రత్యక్ష కార్యాలయ భేటీ',
    realTimeConsultation: 'తక్షణ లైవ్ చాట్',
    recordedForPrivateReview: 'జ్యోతిష్యుడి అంతర్గత సమీక్ష కోసం భద్రపరచబడుతుంది',
    selectSpecialistWithin: 'నిపుణులైన జ్యోతిష్యుడిని ఎంచుకోండి:',
    optionToChangeSpecialist: '(అవసరమైతే జ్యోతిష్యుడిని మార్చుకోవచ్చు)',

    // Panchangam Extras
    moonrise: 'చంద్రోదయం',
    moonset: 'చంద్రాస్తమయం',
    vikramSamvat: 'విక్రమ సంవత్',
    shakaSamvat: 'శక సంవత్',
    ayana: 'అయనం',
    ritu: 'ఋతువు',

    // Marketplace
    marketplaceTitle: 'పవిత్ర ఆధ్యాత్మిక విపణి & వైదిక పరిహార సేవలు',
    marketplaceSubtitle: 'ధృవీకరించబడిన ఆస్ట్రోజిత్ విక్రేతల నుండి ప్రామాణిక రత్నాలు, రుద్రాక్షలు మరియు పవిత్ర పూజా సేవలు',
    orderBookBtn: 'ఆర్డర్ / బుక్ చేయండి',
    byVendor: 'విక్రేత:',
    loadingDivineItems: 'దివ్య వస్తువులు లోడ్ అవుతున్నాయి...',

    // Client Appointments Tracker
    consultationsTrackerTitle: 'సంప్రదింపులు & అపాయింట్‌మెంట్ ట్రాకర్',
    consultationsTrackerSubtitle: 'షెడ్యూల్ చేసిన సంప్రదింపులు, అడిగిన ప్రశ్నలు, జ్యోతిష్యుడి సమాధానాలు మరియు వైదిక పరిహారాలను ట్రాక్ చేయండి',
    btnBookNewSlot: '+ కొత్త సంప్రదింపు స్లాట్ బుక్ చేయండి',
    upcomingConsultations: 'రాబోయే సంప్రదింపులు',
    activeBookingsLabel: 'క్రియాశీల 1-ఆన్-1 బుకింగ్‌లు',
    noUpcomingApts: 'రాబోయే అపాయింట్‌మెంట్‌లు లేవు. సెషన్‌ను షెడ్యూల్ చేయడానికి "+ కొత్త సంప్రదింపు స్లాట్ బుక్ చేయండి" క్లిక్ చేయండి!',
    yourQueryToAstrologer: 'జ్యోతిష్యుడిని అడిగిన మీ ప్రశ్న:',
    chamberVenue: 'కార్యాలయం / క్లినిక్ చిరునామా:',
    viewDirections: 'కార్యాలయ మార్గం చూడండి',
    openChat: 'సంప్రదింపు చాట్ తెరవండి',
    joinVideoSession: 'వీడియో సెషన్‌లో చేరండి',
    previousMeetingsTitle: 'మునుపటి సమావేశాల ప్రశ్నలు, పరిష్కారాలు & పరిహారాలు',
    archivedGuidanceSubtitle: 'మీ జ్యోతిష్యుడు నమోదు చేసిన మార్గదర్శకత్వం మరియు సూచించిన పరిహారాలు',
    strictlyPrivateBadge: 'పూర్తిగా గోప్యమైనది • మీకు మరియు మీ జ్యోతిష్యుడికి మాత్రమే కనిపిస్తుంది',
    noCompletedRecords: 'ఇంకా పూర్తయిన సంప్రదింపు రికార్డులు లేవు. మీ సమావేశం జరిగిన తర్వాత, జ్యోతిష్యుడి సమాధానాలు మరియు పరిహారాలు ఇక్కడ కనిపిస్తాయి.',
    completedVerifiedBadge: 'పూర్తయింది మరియు ధృవీకరించబడింది',
    conductedOn: 'నిర్వహించబడింది:',
    astrologerAnswerHeading: 'జ్యోతిష్యుడి నిపుణుల సమాధానం మరియు పరిష్కారం:',
    prescribedRemediesHeading: 'సూచించిన వైదిక పరిహారాలు మరియు శాంతి మార్గాలు:',
    downloadConsultationSummary: 'సంప్రదింపు సారాంశం డౌన్‌లోడ్ / ప్రింట్ చేయండి',

    // Governance & Super Admin
    superAdminPortal: 'సూపర్ అడ్మిన్ పోర్టల్',
    centralizedGovernance: 'JIT కేంద్రీకృత పరిపాలన',
    companyHqTitle: 'ఆస్ట్రోజిత్ టెక్నాలజీస్ (JIT) ప్రధాన కార్యాలయం',
    companyHqDesc: 'క్లయింట్లు, జ్యోతిష్యులు, విక్రేతలు మరియు సంప్రదింపుల సమగ్ర పర్యవేక్షణ',
    refreshRecords: 'రికార్డులను రిఫ్రెష్ చేయండి',
    tabOverview: 'సిస్టమ్ అవలోకనం',
    tabClients: 'క్లయింట్ల జాబితా',
    tabAstrologers: 'జ్యోతిష్యుల నెట్‌వర్క్',
    tabVendors: 'ధృవీకరించబడిన విక్రేతలు',
    tabProducts: 'విపణి ఉత్పత్తులు',
    tabInspectKundli: 'క్లయింట్ కుండలి పరిశీలన',

    // Vendor Portal
    certifiedVendor: 'ధృవీకరించబడిన విక్రేత',
    gstLabel: 'జీఎస్టీ నమోదు',
    proprietorLabel: 'యజమాని',
    addItemBtn: '+ కొత్త ఉత్పత్తి / పూజా సేవను జోడించండి',
  },

  bn: {
    // Platform & Navbar
    platformTitle: 'অ্যাস্ট্রोजित',
    tagline: 'বৈদিক জ্যোতিষ ও আধ্যাত্মিক প্ল্যাটফর্ম',
    selectLanguage: 'ভাষা নির্বাচন করুন',
    logout: 'লগআউট',
    signIn: 'সাইন ইন',
    register: 'নিবন্ধন',
    roleCompanyAdmin: 'সংস্থা প্রশাসক (JIT Admin)',
    roleAstrologerPortal: 'জ্যোতিষী পোর্টাল',
    roleVendorPortal: 'বিক্রেতা পোর্টাল',
    roleClientUser: 'ক্লায়েন্ট / ব্যবহারকারী',
    clientPortal: 'ক্লায়েন্ট পোর্টাল',
    namaste: 'নমস্কার',
    born: 'জন্ম',
    place: 'স্থান',
    mob: 'মোবাইল',
    dailyPanchangam: 'দৈনিক পঞ্জিকা',
    onePageHoroscope: 'এক পাতার জন্মকুষ্ঠি',
    matchmaking: 'যোটক বিচার (বিবাহ মিল)',
    bookConsultation: 'জ্যোতিষীর সাক্ষাৎ নির্ধারণ',
    spiritualShop: 'পূজা ও আধ্যাত্মিক সামগ্রী',
    appointments: 'সাক্ষাৎকার',
    online: 'অনলাইন',
    offline: 'অফলাইন',
    weAlsoHaveMatrimony: 'আমাদের ম্যাট্রিমনি পরিষেবাও রয়েছে',
    matrimonyTagline: 'বৈদিক বিবাহ ও সম্বন্ধ',
    matrimonyModalTitle: 'অ্যাস্ট্রোজিত বৈদিক ম্যাট্রিমনি',
    matrimonyModalSubtitle: '১০টি পুরুত্তম এবং ৩৬ গুণের নির্ভুল মিলনের মাধ্যমে আপনার উপযুক্ত জীবনসঙ্গী খুঁজুন।',
    matrimonyFeature1: 'অভিজ্ঞ জ্যোতিষীদের দ্বারা ১০ পুরুত্তম ও মাঙ্গলিক দোষের সঠিক বিচার',
    matrimonyFeature2: 'পারিবারিক ঐতিহ্য, গোত্র ও নক্ষত্র ভিত্তিক যাচাইকৃত পাত্র-পাত্রী',
    matrimonyFeature3: 'বরিষ্ঠ জ্যোতিষীদের সঙ্গে সরাসরি পরামর্শ ও শুভ প্রতিকার',
    btnExploreCompatibility: '৩৬ গুণ মিলন যাচাই করুন',
    btnRegisterProfile: 'ম্যাট্রিমনি প্রোফাইল নিবন্ধন করুন',
    matrimonyInquirySuccess: 'ধন্যবাদ! আপনার অনুসন্ধান লিপিবদ্ধ করা হয়েছে। আমাদের বিবাহ সমন্বয়কারী শীঘ্রই যোগাযোগ করবেন।',
    bookSlot: 'স্লট বুক করুন',
    whatsappAlerts: 'হোয়াটসঅ্যাপে পান',
    auspiciousMuhurats: 'শুভ মুহূর্ত',
    inauspiciousPeriods: 'অশুভ সময়',
    previousDay: 'আগের দিন',
    nextDay: 'পরের দিন',
    today: 'আজ',
    tithi: 'তিথি',
    nakshatra: 'নক্ষত্র',
    yoga: 'যোগ',
    karana: 'করণ',
    vaar: 'বার',
    sunrise: 'সূর্যোদয়',
    sunset: 'সূর্যাস্ত',
    rahuKalam: 'রাহু কাল',
    yamagandam: 'যমগণ্ড কাল',
    gulikaKalam: 'গুলিক কাল',
    abhijitMuhurat: 'অভিজিৎ মুহূর্ত',
    brahmaMuhurat: 'ব্রহ্ম মুহূর্ত',
    amritKalam: 'অমৃত কাল',
    lagna: 'লগ্ন',
    rashi: 'চন্দ্র রাশি',
    sunSign: 'সূর্য রাশি',
    printPdf: 'প্রিন্ট / PDF সংরক্ষণ',
    sadeSati: 'শনির সাড়ে সাতি',
    transits: 'বর্তমান গ্রহ গোচর',
    matchScore: '৩৬ গুণ ফলাফল',
    groom: 'বর',
    bride: 'কনে',
    calculateMatch: 'যোটক বিচার করুন',

    // Astrologer Profile Strip
    astrologicalFirm: 'জ্যোতিষ প্রতিষ্ঠান',
    individualAstrologer: 'ব্যক্তিগত জ্যোতিষী',
    onlineAccepting: 'অনলাইন (পরামর্শের জন্য উপলব্ধ)',
    offlineStatus: 'অফলাইন',
    contactLabel: 'যোগাযোগ',
    expLabel: 'অভিজ্ঞতা',
    yearsSuffix: 'বছর',
    languagesLabel: 'ভাষা',
    yourReferralCode: 'আপনার রেফারেল কোড:',
    copyCodeTitle: 'কোড কপি করুন',
    referredCountLabel: 'রেফার্ড',

    // Astrologer Dashboard Tabs
    tabAppointments: 'পরামর্শ ও অ্যাপয়েন্টমেন্ট',
    tabHoroscopeDossier: 'জন্মকুষ্ঠি নথি (জন্ম কুণ্ডলী)',
    tabClientSearch: 'ক্লায়েন্ট জন্মকুষ্ঠি ইতিহাস',
    tabMatchmaking: 'বিবাহ মিলনের অনুরোধ',
    tabReferred: 'রেফার্ড ক্লায়েন্ট',

    // Tab: Horoscope Dossier
    horoDossierTitle: 'বৈদিক কোষ্ঠী গণনা ও নথি বই (জন্ম কোষ্ঠী)',
    horoDossierDesc: 'দৃকসিদ্ধ প্রাচীন পদ্ধতি অনুযায়ী শাস্ত্রীয় বৈদিক জন্মকুষ্ঠি। ১-পাতার সংক্ষিপ্ত পত্রিকা থেকে ৫১-পাতার সম্পূর্ণ মহাকাব্য পর্যন্ত বেছে নিন।',
    manualCoordsTab: '✍️ জন্ম বিবরণ লিখুন',
    registerClientTab: '➕ নতুন ক্লায়েন্ট নিবন্ধন ও রসিদ',
    clientReceiptBtn: '🧾 রসিদ',
    saveAndRegisterLabel: 'ক্লায়েন্ট অ্যাকাউন্ট নিবন্ধন করুন এবং লগইন তথ্য তৈরি করুন (আমার ক্লায়েন্টদের তালিকায় সংরক্ষণ করুন ও রসিদ পান)',
    selectReferredTab: '👥 রেফার্ড ক্লায়েন্টদের থেকে নির্বাচন করুন',
    nativeNameLabel: 'জাতকের নাম *',
    fatherNameLabel: 'পিতার নাম',
    motherNameLabel: 'মাতার নাম',
    nativePlaceLabel: 'নিজ বাসভূমি / শহর',
    dobLabel: 'জন্ম তারিখ *',
    dobTimeLabel: 'জন্ম সময় *',
    birthPlaceLabel: 'জন্মস্থান / শহর',
    genderLabel: 'লিঙ্গ',
    generateHoroBtn: 'জন্মকুষ্ঠি তৈরি করুন',
    synthesizingEphemeris: 'পঞ্জিকা গণনা ও গ্রহের অবস্থান হিসাব করা হচ্ছে...',
    noReferredClientsHoroNotice: 'আপনার রেফারেল কোডে এখনও কোনো ক্লায়েন্ট নিবন্ধিত হয়নি। উপরে "জন্ম বিবরণ লিখুন" বিকল্পটি ব্যবহার করুন।',
    generateArrow: 'তৈরি করুন →',

    // Page formats
    fmt1Page: '১ পাতা',
    fmt7Page: '৭ পাতা',
    fmt18Page: '১৮ পাতা',
    fmt21Page: '২১ পাতা',
    fmt25Page: '২৫ পাতা',
    fmt33Page: '৩৩ পাতা',
    fmt51Page: '৫১ পাতা',

    // Consultations & Appointments
    consultationSessionsTitle: 'পরামর্শ অধিবেশন ও ক্লায়েন্ট অ্যাপয়েন্টমেন্ট',
    consultationSessionsDesc: 'নির্ধারিত পরামর্শগুলি পর্যালোচনা করুন, গ্রাহকের প্রশ্নগুলি দেখে উপযুক্ত জ্যোতিষীয় সমাধান ও বৈদিক প্রতিকার লিপিবদ্ধ করুন।',
    pendingResolutionBadge: 'সমাধান বাকি',
    refreshBtn: 'রিফ্রেশ করুন',
    refreshing: 'রিফ্রেশ হচ্ছে...',
    scheduledUpcomingTitle: 'আসন্ন / নির্ধারিত অ্যাপয়েন্টমেন্ট',
    noPendingConsultations: 'বর্তমানে কোন বকেয়া পরামর্শ নেই।',
    topicAreaLabel: 'বিষয় / ক্ষেত্র:',
    clientSubmittedQueryLabel: 'গ্রাহকের প্রশ্ন:',
    officeVenueLabel: 'চেম্বার ঠিকানা:',
    idLabel: 'আইডি:',
    bookedLabel: 'বুকিং তারিখ:',
    startVideoBtn: 'ভিডিও শুরু করুন',
    enterResolutionBtn: 'সমাধান লিখুন এবং পরামর্শ সম্পন্ন করুন',
    completedConsultationsTitle: 'সম্পন্ন পরামর্শ ও সংরক্ষিত সমাধান',
    noCompletedConsultations: 'এখনও পর্যন্ত কোনো পরামর্শ সম্পন্ন হয়নি।',
    completedBadge: 'সম্পন্ন',
    conductedLabel: 'অনুষ্ঠিত:',
    viewEditResolutionBtn: 'সমাধান দেখুন / পরিবর্তন করুন',
    deliveredResolutionLabel: 'প্রদত্ত সমাধান / উত্তর:',
    prescribedRemediesLabel: 'নির্দেশিত বৈদিক প্রতিকার:',
    consultationResolutionWorkspace: 'পরামর্শ সমাধান কর্মক্ষেত্র',
    astrologerAnswerHeading: 'গ্রাহকের প্রশ্নের জ্যোতিষীয় উত্তর ও প্রতিকার *',
    astrologerAnswerPlaceholder: 'গ্রহের অবস্থান, দশা বিচার ও গ্রাহকের প্রশ্নের বিশদ জ্যোতিষীয় উত্তর এখানে লিখুন...',
    prescribedRemediesHeading: 'নির্দেশিত বৈদিক প্রতিকার ও পূজা পদ্ধতি *',
    prescribedRemediesPlaceholder: 'নিত্য মন্ত্র, রত্ন, উপবাস, দান অথবা মন্দির পূজার নির্দেশ দিন...',
    privateAstrologerNotesHeading: 'জ্যোতিষীর ব্যক্তিগত নোট (ঐচ্ছিক - কেবল আপনার জন্য)',
    privateAstrologerNotesPlaceholder: 'পরবর্তী পরামর্শের জন্য নিজস্ব গোপনীয় নোট...',
    resolutionConfidentialNotice: 'এই সমাধান ও প্রতিকারগুলি সুরক্ষিতভাবে সংরক্ষণ করা হবে এবং কেবল সেই ক্লায়েন্টের কাছে প্রদর্শিত হবে।',
    cancelBtn: 'বাতিল',
    deliverResolutionBtn: 'গ্রাহককে সমাধান পাঠান',

    // Client Mobile Search
    clientSearchTitle: 'মোবাইল নম্বর দিয়ে গ্রাহকের কুষ্ঠি সন্ধান',
    clientSearchDesc: 'নিবন্ধিত মোবাইল নম্বর দিয়ে গ্রাহকের জন্ম বিবরণ, রাশিচক্র ও সম্পূর্ণ জন্মকুষ্ঠি দেখুন।',
    searchMobilePlaceholder: 'গ্রাহকের মোবাইল নম্বর লিখুন (যেমন 9123456789)...',
    searchBtn: 'অনুসন্ধান',
    quickTestLabel: 'দ্রুত পরীক্ষা:',
    matchingClientsFound: 'প্রাপ্ত ক্লায়েন্ট',
    foundSuffix: 'পাওয়া গেছে',
    clickClientToGen: 'সম্পূর্ণ কুষ্ঠি দেখতে ক্লিক করুন',
    viewingKundliFor: 'কুষ্ঠি দেখা হচ্ছে:',
    backToSearch: '← অনুসন্ধানে ফিরুন',
    computingBirthChart: 'জন্মকুষ্ঠি ও গ্রহ গণনা করা হচ্ছে...',

    // Matchmaking Requests
    matrimonialRequestsTitle: 'গ্রাহকদের থেকে বৈবাহিক যোটক বিচার অনুরোধ',
    matrimonialRequestsDesc: 'গ্রাহকের দেওয়া জন্ম বিবরণ বিচার করে অষ্টকূট ৩৬ গুণ ও মাঙ্গলিক দোষ পর্যালোচনা করে উপযুক্ত সিদ্ধান্ত জানান।',
    pendingReviewBadge: 'পর্যালোচনা বাকি',
    noMatchRequestsYet: 'আপনার কাছে কোনো যোটক বিচারের অনুরোধ নেই।',
    noMatchRequestsSubtext: 'গ্রাহক আপনার কোড ব্যবহার করে অনুরোধ করলে এখানে দেখা যাবে।',
    completedAndSentBadge: 'সম্পন্ন ও পাঠানো হয়েছে',
    pendingYourReviewBadge: 'আপনার পর্যালোচনার অপেক্ষায়',
    subscriberRequestBadge: 'গ্রাহকের অনুরোধ',
    clientSubmittedOn: 'জমা দেওয়ার তারিখ:',
    reviewAndSendBtn: 'পর্যালোচনা করে ফলাফল পাঠান',
    viewEditReviewBtn: 'পর্যালোচনা দেখুন / পরিবর্তন করুন',
    groomBoyLabel: 'বর (পাত্র):',
    brideGirlLabel: 'কনে (পাত্রী):',
    clientNoteQueryLabel: 'গ্রাহকের নোট / প্রশ্ন:',
    verdictDeliveredLabel: 'প্রদত্ত সিদ্ধান্ত:',
    reviewPanelTitle: 'জ্যোতিষী যোটক বিচার প্যানেল',
    astrologerVerdictOfficial: 'জ্যোতিষীর অফিসিয়াল সিদ্ধান্ত / সুপারিশ *',
    verdictHighlyRecommended: 'অত্যন্ত শুভ (শুভ বিবাহ)',
    verdictRecommendedWithRemedies: 'প্রতিকার সহ অনুমোদিত',
    verdictNeutral: 'মধ্যম / সতর্কতার সাথে বিবেচনা করুন',
    verdictNotRecommended: 'অনুমোদিত নয় (অশুভ দোষ আছে)',
    expertSuggestionsHeading: 'বিশেষজ্ঞ পরামর্শ ও গ্রহের বিচার *',
    expertSuggestionsPlaceholder: 'দম্পতির মানসিক মিল, স্থায়িত্ব এবং আয়ু সম্পর্কে আপনার মত লিখুন...',
    prescribedRemediesReviewHeading: 'নির্দেশিত বৈদিক প্রতিকার ও দিকনির্দেশনা *',
    prescribedRemediesReviewPlaceholder: 'মন্দির পূজা, ব্রত, শুভ দিন বা রত্ন সুপারিশ করুন...',
    sendOfficialReviewBtn: 'অফিসিয়াল রিপোর্ট ক্লায়েন্টকে পাঠান',
    needManualCalcToggle: '▼ নতুন কোনো পাত্র-পাত্রীর যোটক নিজে বিচার করবেন?',
    hideManualCalcToggle: '▲ ক্যালকুলেটর লুকান',

    // Referred Clients Network
    referredNetworkTitle: 'আপনার রেফারেল কোডে নিবন্ধিত গ্রাহক',
    registeredUsingCode: 'নিবন্ধিত কোড:',
    totalClientsBadge: 'মোট',
    noReferredClientsYet: 'এই রেফারেল কোডে এখনও কোনো ক্লায়েন্ট নিবন্ধিত হয়নি।',
    thClientName: 'গ্রাহকের নাম',
    thMobile: 'মোবাইল',
    thDobTime: 'জন্ম তারিখ ও সময়',
    thBirthPlace: 'জন্মস্থান',
    thAction: 'পদক্ষেপ',
    btnViewKundli: 'কুষ্ঠি দেখুন',

    // Slot Booking & Client Side
    selectAstrologerFirm: 'জ্যোতিষী / প্রতিষ্ঠান নির্বাচন করুন *',
    yourReferredAstrologer: 'আপনার রেফার্ড জ্যোতিষী',
    appointmentMode: 'পরামর্শের ধরন',
    modeOnlineVideo: 'অনলাইন ভিডিও পরামর্শ',
    modeOfflineChamber: 'চেম্বারে সরাসরি সাক্ষাৎ',
    modePlatformChat: 'লাইভ চ্যাট (প্ল্যাটফর্মে)',
    dateLabel: 'তারিখ *',
    timeSlotLabel: 'সময় *',
    customTimeSlot: 'পছন্দের সময়ের অনুরোধ করুন',
    enterPreferredTime: 'আপনার সুবিধাজনক সময় লিখুন (যেমন 05:00 PM)...',
    topicQueryAreaLabel: 'পরামর্শের বিষয় *',
    queryToAskLabel: 'জ্যোতিষীকে জিজ্ঞাসা করার প্রশ্ন *',
    queryToAskPlaceholder: 'আপনার পেশা, বিবাহ বা জীবনের মূল প্রশ্নগুলি এখানে লিখুন...',
    confirmAppointmentBtn: 'অ্যাপয়েন্টমেন্ট নিশ্চিত করুন',
    bookingConfirmedSuccess: 'অ্যাপয়েন্টমেন্ট সফলভাবে বুক হয়েছে!',
    bookingIdLabel: 'বুকিং আইডি:',
    consultationTypeLabel: 'পরামর্শের ধরন:',
    dateSlotLabel: 'তারিখ ও সময়:',
    queryAreaDisplayLabel: 'বিষয়:',
    officeAddressDisplayLabel: 'চেম্বার ঠিকানা:',
    bookingDoneBtn: 'সম্পন্ন ও সাক্ষাৎকার দেখুন',

    // Modal Titles & Query Areas
    modalBookConsultationTitle: 'জ্যোতিষীর সাথে পরামর্শের সময় নির্ধারণ করুন',
    modalBookConsultationSubtitle: 'ব্যক্তিগত ভিডিও বা চেম্বারে সরাসরি কোষ্ঠী বিচার',
    qaHoroscope: 'জন্মকুষ্ঠি ও ভবিষ্যৎ গণনা',
    qaKundaliMatching: 'যোটক বিচার (বিবাহ মিল)',
    qaNumerology: 'সংখ্যা জ্যোতিষ (নিউমারোলজি)',
    qaVastu: 'বাস্তু শাস্ত্র (গৃহ ও কার্যালয়)',
    qaCareerFinance: 'পেশা, ব্যবসা ও আর্থিক সমৃদ্ধি',
    qaHealthLongevity: 'স্বাস্থ্য ও দীর্ঘায়ু',
    qaMuhuratSelection: 'শুভ মুহূর্ত (মাঙ্গলিক অনুষ্ঠানের দিন)',
    qaGemstoneRemedies: 'রত্ন, মন্ত্র ও দোষ নিবারক প্রতিকার',
    privateVideoStream: 'ব্যক্তিগত ভিডিও স্ট্রিম',
    inPersonChamberVisit: 'সরাসরি চেম্বার পরিদর্শন',
    realTimeConsultation: 'তাৎক্ষণিক লাইভ চ্যাট',
    recordedForPrivateReview: 'জ্যোতিষীর ব্যক্তিগত পর্যালোচনার জন্য সংরক্ষিত',
    selectSpecialistWithin: 'বিশেষজ্ঞ জ্যোতিষী নির্বাচন করুন:',
    optionToChangeSpecialist: '(প্রয়োজনে জ্যোতিষী পরিবর্তন করা যাবে)',

    // Panchangam Extras
    moonrise: 'চন্দ্রোদয়',
    moonset: 'চন্দ্রাস্ত',
    vikramSamvat: 'বিক্রম সংবৎ',
    shakaSamvat: 'শক সংবৎ',
    ayana: 'অয়ন',
    ritu: 'ঋতু',

    // Marketplace
    marketplaceTitle: 'পবিত্র আধ্যাত্মিক বাজার ও বৈদিক প্রতিকার পরিষেবা',
    marketplaceSubtitle: 'যাচাইকৃত রত্নপাথর, রুদ্রাক্ষ এবং সার্টিফাইড বিক্রেতাদের দ্বারা প্রদত্ত পবিত্র পূজা ও প্রতিকার পরিষেবা',
    orderBookBtn: 'অর্ডার / বুক করুন',
    byVendor: 'বিক্রেতা:',
    loadingDivineItems: 'পবিত্র সামগ্রী লোড হচ্ছে...',

    // Client Appointments Tracker
    consultationsTrackerTitle: 'পরামর্শ ও অ্যাপয়েন্টমেন্ট ট্র্যাকার',
    consultationsTrackerSubtitle: 'নির্ধারিত পরামর্শ, জিজ্ঞাসিত প্রশ্ন, জ্যোতিষীর উত্তর এবং ব্যক্তিগতকৃত বৈদিক প্রতিকার ট্র্যাক করুন',
    btnBookNewSlot: '+ নতুন পরামর্শ স্লট বুক করুন',
    upcomingConsultations: 'আসন্ন পরামর্শ',
    activeBookingsLabel: 'সক্রিয় ১-অন-১ বুকিং',
    noUpcomingApts: 'কোনো আসন্ন অ্যাপয়েন্টমেন্ট নেই। একটি সেশন নির্ধারণ করতে "+ নতুন পরামর্শ স্লট বুক করুন" ক্লিক করুন!',
    yourQueryToAstrologer: 'জ্যোতিষীকে করা আপনার প্রশ্ন:',
    chamberVenue: 'অফিস / চেম্বার ঠিকানা:',
    viewDirections: 'অফিস নির্দেশাবলী দেখুন',
    openChat: 'পরামর্শ চ্যাট খুলুন',
    joinVideoSession: 'ভিডিও সেশনে যোগ দিন',
    previousMeetingsTitle: 'পূর্ববর্তী মিটিংয়ের প্রশ্ন, সমাধান ও প্রতিকার',
    archivedGuidanceSubtitle: 'আপনার জ্যোতিষী দ্বারা লিপিবদ্ধ বিশেষজ্ঞের নির্দেশিকা ও প্রেসক্রাইবড প্রতিকার',
    strictlyPrivateBadge: 'সম্পূর্ণ ব্যক্তিগত • শুধুমাত্র আপনি এবং আপনার জ্যোতিষীর জন্য দৃশ্যমান',
    noCompletedRecords: 'এখনও পর্যন্ত কোনো সমাপ্ত পরামর্শ রেকর্ড নেই। আপনার বৈঠক সম্পন্ন হওয়ার পর জ্যোতিষীর উত্তর ও প্রতিকার এখানে প্রদর্শিত হবে।',
    completedVerifiedBadge: 'সম্পন্ন ও যাচাইকৃত',
    conductedOn: 'অনুষ্ঠিত:',
    astrologerAnswerHeading: 'জ্যোতিষীর বিশেষজ্ঞ উত্তর ও সমাধান:',
    prescribedRemediesHeading: 'প্রস্তাবিত বৈদিক প্রতিকার ও প্রতিকারমূলক ব্যবস্থা:',
    downloadConsultationSummary: 'পরামর্শের সারাংশ ডাউনলোড / প্রিন্ট করুন',

    // Governance & Super Admin
    superAdminPortal: 'সুপার অ্যাডমিন পোর্টাল',
    centralizedGovernance: 'JIT কেন্দ্রীভূত প্রশাসনিক পরিচালনা',
    companyHqTitle: 'অ্যাস্ট্রোজিত টেকনোলজিস (JIT) সদর দপ্তর',
    companyHqDesc: 'ক্লায়েন্ট, জ্যোতিষী, বিক্রেতা এবং পরামর্শের সম্পূর্ণ প্রশাসনিক তত্ত্বাবধান',
    refreshRecords: 'রেকর্ড রিফ্রেশ করুন',
    tabOverview: 'সিস্টেম সংক্ষিপ্ত বিবরণ',
    tabClients: 'সকল ক্লায়েন্ট',
    tabAstrologers: 'জ্যোতিষী নেটওয়ার্ক',
    tabVendors: 'সার্টিফাইড বিক্রেতা',
    tabProducts: 'বাজার পণ্য তালিকা',
    tabInspectKundli: 'ক্লায়েন্ট কুষ্ঠি পরিদর্শন',

    // Vendor Portal
    certifiedVendor: 'সার্টিফাইড বিক্রেতা',
    gstLabel: 'জিএসটি নিবন্ধন',
    proprietorLabel: 'স্বত্বাধিকারী',
    addItemBtn: '+ নতুন পণ্য / পূজা পরিষেবা যোগ করুন',
  },
};

const LanguageContext = createContext();

// Whole-sentence 6-language translator engine with WeakMap canonical English tracking
// and persistent localStorage + backend disk cache.
const englishSourceMap = new WeakMap();
const appliedLangMap = new WeakMap();
const appliedValueMap = new WeakMap();
const attrSourceMap = new WeakMap();
const SKIP_TAGS = new Set(['SCRIPT', 'STYLE', 'TEXTAREA', 'INPUT', 'CODE', 'PRE', 'SVG', 'NOSCRIPT', 'DATALIST']);
const INDIAN_SCRIPT_RE = /[\u0900-\u0DFF]/;
const SKIP_TOKEN_RE = /^(https?:\/\/|mailto:|tel:|CLI-\d+|AJ_[A-Z0-9_]+|JIT-[A-Z0-9-]+|jit_admin|Astrojit|Jishnu Infotech.*|D\d{1,2}|A4|A5|PDF|OTP|AM|PM|IST|UTC|CRM|RBAC|JIT|FAQ|URL|CSV|JSON|UPI|QR|CVV|SSL|INR|VISA|RUPAY|MASTERCARD|EN|TA|KN|HI|TE|BN|\+?\d[\d\s\-().:₹$%°/]+)$/i;

const memLangCache = { ta: {}, kn: {}, hi: {}, te: {}, bn: {} };
const loadedFromStorage = {};
const TARGET_SCRIPT_RE = {
  ta: /[\u0B80-\u0BFF]/,
  kn: /[\u0C80-\u0CFF]/,
  hi: /[\u0900-\u097F]/,
  te: /[\u0C00-\u0C7F]/,
  bn: /[\u0980-\u09FF]/,
};

function isCleanClientTranslation(orig, val, lang) {
  if (!val || typeof val !== 'string') return false;
  const v = val.trim();
  const o = (orig || '').trim();
  if (!v || v.toLowerCase() === o.toLowerCase()) return false;
  if (v.includes('_:') || v.includes('&apos;') || v.includes('&quot;') || /\.kgm\b/i.test(v)) return false;
  if (TARGET_SCRIPT_RE[lang] && !TARGET_SCRIPT_RE[lang].test(v)) return false;
  return true;
}

function getLangCache(lang) {
  if (!memLangCache[lang]) memLangCache[lang] = {};
  if (!loadedFromStorage[lang]) {
    loadedFromStorage[lang] = true;
    try {
      const raw = localStorage.getItem(`astrojit_i18n_v5_${lang}`);
      if (raw) {
        const parsed = JSON.parse(raw);
        for (const [k, v] of Object.entries(parsed || {})) {
          if (isCleanClientTranslation(k, v, lang)) {
            memLangCache[lang][k] = v;
          }
        }
      }
    } catch {
      // ignore storage errors
    }
  }
  return memLangCache[lang];
}

function saveLangCache(lang) {
  try {
    const cache = memLangCache[lang] || {};
    const keys = Object.keys(cache);
    const trimmed = keys.length > 3500
      ? Object.fromEntries(keys.slice(-3000).map((k) => [k, cache[k]]))
      : cache;
    localStorage.setItem(`astrojit_i18n_v5_${lang}`, JSON.stringify(trimmed));
  } catch {
    // ignore quota errors
  }
}

function shouldTranslateEnglishString(str) {
  const t = (str || '').trim();
  if (!t || t.length < 3 || t.length > 1000) return false;
  if (INDIAN_SCRIPT_RE.test(t)) return false; // Never re-translate text already in an Indian script
  if (!/[A-Za-z]{2,}/.test(t)) return false;
  if (SKIP_TOKEN_RE.test(t)) return false;
  if (/^[\w.+-]+@[\w.-]+\.[A-Za-z]{2,}$/.test(t)) return false;
  return true;
}

function isInsideSkippedElement(node) {
  let el = node?.nodeType === 1 ? node : node?.parentElement;
  // Stop BEFORE <body> and <html>: index.html puts translate="no" class="notranslate" on <html>
  // to suppress Chrome's external translator popup — it must NOT disable Astrojit's own i18n engine.
  while (el && el !== document.body && el !== document.documentElement) {
    if (SKIP_TAGS.has(el.tagName)) return true;
    if (el.getAttribute && (el.getAttribute('data-no-translate') === 'true' || el.getAttribute('translate') === 'no')) return true;
    if (el.classList && el.classList.contains('notranslate')) return true;
    el = el.parentElement;
  }
  return false;
}

function lookupWholeTranslation(baseText, lang) {
  const trimmed = baseText.trim();
  if (!trimmed) return null;
  // 0. Curated Kannada Jyotisha offline dictionary (0 ms, domain-accurate)
  if (lang === 'kn') {
    const knHit = lookupKannadaDict(baseText);
    if (knHit && knHit !== baseText) return knHit;
  }
  // 1. Local exact dictionary (instant)
  const dictHit = translateTextToLang(trimmed, lang);
  if (dictHit && dictHit !== trimmed) {
    return baseText.replace(trimmed, dictHit);
  }
  // 2. LocalStorage / memory cache (instant, never return identical untranslated English)
  const cache = getLangCache(lang);
  if (cache[trimmed] && cache[trimmed].trim() !== trimmed) {
    const cleaned = lang === 'kn' ? normalizeKannadaAstrologyText(cache[trimmed]) : cache[trimmed];
    return baseText.replace(trimmed, cleaned);
  }
  return null;
}

export function LanguageProvider({ children }) {
  const [lang, setLang] = useState(localStorage.getItem('astrojit_lang') || 'en');
  const [translatingCount, setTranslatingCount] = useState(0);
  const isApplyingRef = useRef(false);
  const inflightRef = useRef(new Set());

  const setLanguage = (newLang) => {
    localStorage.setItem('astrojit_lang', newLang);
    setLang(newLang);
  };

  useEffect(() => {
    document.documentElement.lang = lang;
    const root = document.getElementById('root') || document.body;
    if (!root) return;
    let active = true;

    const collectAndApply = (container) => {
      if (!active || isApplyingRef.current) return;
      isApplyingRef.current = true;
      const missingSet = new Set();
      const pendingTextNodes = [];
      const pendingPlaceholderEls = [];

      const walk = (node) => {
        if (!node) return;
        if (node.nodeType === 3) {
          if (isInsideSkippedElement(node)) return;
          const current = node.nodeValue || '';
          const prevAppliedLang = appliedLangMap.get(node);
          const wasWrittenByUs = Boolean(prevAppliedLang) && appliedValueMap.get(node) === current;

          // If switching back to English, restore only nodes that still hold OUR translated text
          if (lang === 'en') {
            if (wasWrittenByUs && englishSourceMap.has(node)) {
              const orig = englishSourceMap.get(node);
              if (current !== orig) node.nodeValue = orig;
            }
            appliedLangMap.delete(node);
            appliedValueMap.delete(node);
            return;
          }

          // Determine canonical English source text accurately
          let baseText = null;
          if (wasWrittenByUs && englishSourceMap.has(node)) {
            // Node still holds our own previous translation
            if (prevAppliedLang === lang) return; // Already translated into active language
            baseText = englishSourceMap.get(node);
          } else if (shouldTranslateEnglishString(current)) {
            // Fresh or React-updated English text node
            englishSourceMap.set(node, current);
            appliedLangMap.delete(node);
            appliedValueMap.delete(node);
            baseText = current;
          } else {
            // React rendered native non-English text directly; do not touch
            appliedLangMap.delete(node);
            appliedValueMap.delete(node);
            return;
          }

          if (!baseText || !shouldTranslateEnglishString(baseText)) return;

          const hit = lookupWholeTranslation(baseText, lang);
          if (hit) {
            if (current !== hit) node.nodeValue = hit;
            appliedLangMap.set(node, lang);
            appliedValueMap.set(node, hit);
          } else {
            const trimmed = baseText.trim();
            if (!inflightRef.current.has(`${lang}:${trimmed}`)) {
              missingSet.add(trimmed);
            }
            pendingTextNodes.push({ node, baseText });
          }
          return;
        }

        if (node.nodeType === 1) {
          if (node.getAttribute && node.getAttribute('data-no-translate') === 'true') return;
          if (node.tagName === 'INPUT' || node.tagName === 'TEXTAREA') {
            const ph = node.getAttribute('placeholder');
            if (ph) {
              const saved = attrSourceMap.get(node);
              if (lang === 'en') {
                if (saved && ph !== saved) node.setAttribute('placeholder', saved);
              } else {
                const basePh = shouldTranslateEnglishString(ph) ? ph : saved;
                if (basePh && shouldTranslateEnglishString(basePh)) {
                  attrSourceMap.set(node, basePh);
                  const hit = lookupWholeTranslation(basePh, lang);
                  if (hit) {
                    if (ph !== hit) node.setAttribute('placeholder', hit);
                  } else {
                    const trimmed = basePh.trim();
                    if (!inflightRef.current.has(`${lang}:${trimmed}`)) {
                      missingSet.add(trimmed);
                    }
                    pendingPlaceholderEls.push({ el: node, basePh });
                  }
                }
              }
            }
          }
          if (!SKIP_TAGS.has(node.tagName)) {
            for (let child = node.firstChild; child; child = child.nextSibling) {
              walk(child);
            }
          }
        }
      };

      try {
        walk(container);
      } finally {
        isApplyingRef.current = false;
      }

      if (lang !== 'en' && missingSet.size > 0) {
        const allMissing = Array.from(missingSet);
        allMissing.forEach((s) => inflightRef.current.add(`${lang}:${s}`));

        const CHUNK_SIZE = 30;
        const chunks = [];
        for (let i = 0; i < allMissing.length; i += CHUNK_SIZE) {
          chunks.push(allMissing.slice(i, i + CHUNK_SIZE));
        }

        // Process chunks sequentially (gentle rate, zero 429 blocks even on 98-page print booklets)
        (async () => {
          if (active) setTranslatingCount((c) => c + allMissing.length);
          for (const chunk of chunks) {
            if (!active) break;
            try {
              const res = await API.translateBatch(lang, chunk);
              if (!active) break;
              const map = res?.translations || {};
              const cache = getLangCache(lang);
              let added = false;
              for (const [orig, trText] of Object.entries(map)) {
                if (isCleanClientTranslation(orig, trText, lang)) {
                  const finalVal = lang === 'kn' ? normalizeKannadaAstrologyText(trText) : trText.trim();
                  cache[orig] = finalVal;
                  added = true;
                }
              }
              if (added) saveLangCache(lang);

              isApplyingRef.current = true;
              try {
                for (const { node, baseText } of pendingTextNodes) {
                  if (!node.isConnected) continue;
                  const hit = lookupWholeTranslation(baseText, lang);
                  if (hit && node.nodeValue !== hit) {
                    node.nodeValue = hit;
                    appliedLangMap.set(node, lang);
                    appliedValueMap.set(node, hit);
                  }
                }
                for (const { el, basePh } of pendingPlaceholderEls) {
                  if (!el.isConnected) continue;
                  const hit = lookupWholeTranslation(basePh, lang);
                  if (hit && el.getAttribute('placeholder') !== hit) {
                    el.setAttribute('placeholder', hit);
                  }
                }
              } finally {
                isApplyingRef.current = false;
              }
            } catch {
              // ignore transient error
            } finally {
              chunk.forEach((s) => inflightRef.current.delete(`${lang}:${s}`));
              if (active) setTranslatingCount((c) => Math.max(0, c - chunk.length));
            }
          }
        })();
      }
    };

    // Run immediately after React commits + a follow-up sweep for late-mounted/animated elements
    const rafId = requestAnimationFrame(() => collectAndApply(root));
    const sweepTimer = setTimeout(() => collectAndApply(root), 700);

    let debounceTimer = null;
    const observer = new MutationObserver(() => {
      if (!active || isApplyingRef.current || lang === 'en') return;
      if (debounceTimer) clearTimeout(debounceTimer);
      debounceTimer = setTimeout(() => collectAndApply(root), 180);
    });

    observer.observe(root, { childList: true, subtree: true, characterData: true });

    return () => {
      active = false;
      cancelAnimationFrame(rafId);
      clearTimeout(sweepTimer);
      if (debounceTimer) clearTimeout(debounceTimer);
      observer.disconnect();
    };
  }, [lang]);

  // Helper factory that supports both t('key') and t.key
  const createT = (currentLang) => {
    const fn = (key, fallback) => {
      if (!key) return '';
      return translations[currentLang]?.[key] ?? translations['en']?.[key] ?? fallback ?? key;
    };
    return new Proxy(fn, {
      get(target, prop) {
        if (typeof prop === 'string') {
          if (prop in target) return target[prop];
          return translations[currentLang]?.[prop] ?? translations['en']?.[prop] ?? prop;
        }
        return target[prop];
      },
    });
  };

  const t = createT(lang);

  // Universal 6-language inline helper: tr(en, ta, kn, hi, te, bn)
  const tr = (en, ta, kn, hi, te, bn) => {
    if (lang === 'ta') return ta || translateTextToLang(en, 'ta');
    if (lang === 'kn') {
      if (kn) return kn;
      const knDict = lookupKannadaDict(en);
      if (knDict && knDict !== en) return knDict;
      return translateTextToLang(en, 'kn');
    }
    if (lang === 'hi') return hi || translateTextToLang(en, 'hi');
    if (lang === 'te') return te || translateTextToLang(en, 'te');
    if (lang === 'bn') return bn || translateTextToLang(en, 'bn');
    return en;
  };

  return (
    <LanguageContext.Provider value={{ lang, setLanguage, t, tr, LANGUAGES, isTranslating: translatingCount > 0 }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLang() {
  return useContext(LanguageContext);
}
