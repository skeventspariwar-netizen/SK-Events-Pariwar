import { LanguageCode } from '../types';

export interface LanguageOption {
  code: LanguageCode;
  nativeLabel: string;
  shortCode: string;
}

export const LANGUAGE_OPTIONS: LanguageOption[] = [
  { code: 'hi', nativeLabel: 'हिन्दी', shortCode: 'HI' },
  { code: 'en', nativeLabel: 'English', shortCode: 'EN' },
  { code: 'mr', nativeLabel: 'मराठी', shortCode: 'MR' },
  { code: 'gu', nativeLabel: 'ગુજરાતી', shortCode: 'GU' },
  { code: 'pa', nativeLabel: 'ਪੰਜਾਬੀ', shortCode: 'PA' },
  { code: 'ta', nativeLabel: 'தமிழ்', shortCode: 'TA' },
  { code: 'te', nativeLabel: 'తెలుగు', shortCode: 'TE' },
  { code: 'kn', nativeLabel: 'ಕನ್ನಡ', shortCode: 'KN' },
  { code: 'ml', nativeLabel: 'മലയാളം', shortCode: 'ML' },
  { code: 'bn', nativeLabel: 'বাংলা', shortCode: 'BN' },
  { code: 'or', nativeLabel: 'ଓଡ଼ିଆ', shortCode: 'OR' },
  { code: 'as', nativeLabel: 'অসমীয়া', shortCode: 'AS' },
];

export interface TranslationStrings {
  brand: string;
  tagline: string;
  loginTitle: string;
  loginSubtitle: string;
  nameLabel: string;
  namePlaceholder: string;
  phoneLabel: string;
  phonePlaceholder: string;
  emailLabel: string;
  emailPlaceholder: string;
  gmailNote: string;
  getOtp: string;
  otpLabel: string;
  otpDemoHint: string;
  verifyContinue: string;
  resendOtp: string;
  roleTitle: string;
  roleSubtitle: string;
  takeTitle: string;
  takeDesc: string;
  giveTitle: string;
  giveDesc: string;
  modeCustomer: string;
  modeProvider: string;
  navDashboard: string;
  navTent: string;
  navDj: string;
  navBand: string;
  navVenue: string;
  navCalc: string;
  navBookings: string;
  navTracking: string;
  navWallet: string;
  navReviews: string;
  navAi: string;
  navAdmin: string;
  walletBalance: string;
  totalBookings: string;
  activeTracking: string;
  pendingOrders: string;
  locationTitle: string;
  locationHintTake: string;
  locationHintGive: string;
  fetchGps: string;
  setLocation: string;
  distance: string;
  eta: string;
  quickActions: string;
  recentActivity: string;
  tentTitle: string;
  djTitle: string;
  bandTitle: string;
  venueTitle: string;
  calcTitle: string;
  bookingsTitle: string;
  trackingTitle: string;
  walletTitle: string;
  aiTitle: string;
  adminTitle: string;
  spaceQuestion: string;
  spacePlaceholder: string;
  eventDate: string;
  eventDays: string;
  guestsCount: string;
  notesLabel: string;
  confirmBooking: string;
  payAdvance: string;
  bookNow: string;
  switchMode: string;
  supportWhatsapp: string;
  logout: string;
  themeLight: string;
  themeDark: string;
  emptyBookings: string;
  searchPlaceholder: string;
  addFunds: string;
  update: string;
  save: string;
  cancel: string;
  delete: string;
  applyToBooking: string;
  getAiPlan: string;
  viewReceipt: string;
  shareWhatsapp: string;
  adminPinPrompt: string;
  unlockAdmin: string;
}

const en: TranslationStrings = {
  brand: 'SK Events Pariwar',
  tagline: 'Tent House, Royal Mandap, DJ/Sound & Live Dispatch',
  loginTitle: 'Welcome to SK Events Pariwar',
  loginSubtitle: 'Sign in with your Gmail address to book setups, calculate regional pricing, and track event crew live.',
  nameLabel: 'Full Name',
  namePlaceholder: 'Enter your name',
  phoneLabel: 'Mobile Number',
  phonePlaceholder: '10-digit mobile number',
  emailLabel: 'Gmail ID',
  emailPlaceholder: 'example@gmail.com',
  gmailNote: 'Only valid @gmail.com addresses are accepted for login.',
  getOtp: 'Send Verification OTP',
  otpLabel: '4-Digit OTP',
  otpDemoHint: 'Demo OTP code',
  verifyContinue: 'Verify & Continue',
  resendOtp: 'Resend OTP',
  roleTitle: 'Choose Your Workspace Mode',
  roleSubtitle: 'You can switch between customer booking and partner operations at any time.',
  takeTitle: 'Book Event Services',
  takeDesc: 'Browse tent houses, royal mandaps, and 5000W+ DJ rigs with live distance estimates and advance wallet payments.',
  giveTitle: 'Provide Event Services',
  giveDesc: 'Share live crew location, add custom packages, manage incoming orders, and dispatch fleet updates.',
  modeCustomer: 'Customer Mode',
  modeProvider: 'Partner Mode',
  navDashboard: 'Overview',
  navTent: 'Tent House',
  navDj: 'DJ & Sound',
  navBand: 'Band Baja',
  navVenue: 'Hotels & Gardens',
  navCalc: 'Calculator',
  navBookings: 'Bookings',
  navTracking: 'Tracking',
  navWallet: 'Wallet',
  navReviews: 'Ratings & Help',
  navAi: 'AI Planner',
  navAdmin: 'Admin',
  walletBalance: 'Wallet Balance',
  totalBookings: 'Bookings',
  activeTracking: 'Fleet Updates',
  pendingOrders: 'Pending',
  locationTitle: 'Live Location, Distance & ETA',
  locationHintTake: 'Set your venue city or detect GPS to estimate crew travel time and rates.',
  locationHintGive: 'Share your base hub or live GPS so customers see accurate arrival times.',
  fetchGps: 'Fetch Live GPS',
  setLocation: 'Set Location',
  distance: 'Est. Distance',
  eta: 'Est. Arrival (ETA)',
  quickActions: 'Quick Services',
  recentActivity: 'Recent Activity',
  tentTitle: 'Tent House & Decor Packages',
  djTitle: 'DJ, Sound & Stage Production',
  bandTitle: 'Band Baja, Dhol & Baraat',
  venueTitle: 'Hotels, Marriage Gardens & Halls',
  calcTitle: 'Regional Rate Calculator',
  bookingsTitle: 'Bookings & Invoices',
  trackingTitle: 'Live Fleet & Dispatch Tracking',
  walletTitle: 'Wallet & Transaction Ledger',
  aiTitle: 'Event AI Planner',
  adminTitle: 'Admin Control Panel',
  spaceQuestion: 'How many spaces or areas need setup?',
  spacePlaceholder: 'e.g., 1 lawn (40x60 ft), 2 spots',
  eventDate: 'Event Date',
  eventDays: 'Days',
  guestsCount: 'Expected Guests',
  notesLabel: 'Special Requirements',
  confirmBooking: 'Confirm Booking',
  payAdvance: 'Pay 70% Advance via Wallet',
  bookNow: 'Select Package',
  switchMode: 'Switch Mode',
  supportWhatsapp: 'WhatsApp Support',
  logout: 'Sign Out',
  themeLight: 'Light',
  themeDark: 'Dark',
  emptyBookings: 'No bookings match your current filter.',
  searchPlaceholder: 'Search invoice, package, city...',
  addFunds: 'Add Funds',
  update: 'Update',
  save: 'Save',
  cancel: 'Cancel',
  delete: 'Delete',
  applyToBooking: 'Apply Plan to Booking',
  getAiPlan: 'Generate Event Plan',
  viewReceipt: 'Invoice',
  shareWhatsapp: 'WhatsApp',
  adminPinPrompt: 'Enter your private Admin passcode to unlock controls',
  unlockAdmin: 'Unlock Panel',
};

const hi: TranslationStrings = {
  brand: 'SK EVENTS PARIWAR',
  tagline: 'टेंट हाउस, शाही मंडप, डीजे/साउंड और लाइव ट्रैकिंग',
  loginTitle: 'SK Events Pariwar में स्वागत है',
  loginSubtitle: 'टेंट व डीजे बुक करने, इलाके के रेट निकालने और लाइव क्रू ट्रैक करने के लिए अपनी Gmail ID से लॉगिन करें।',
  nameLabel: 'पूरा नाम',
  namePlaceholder: 'अपना नाम लिखें',
  phoneLabel: 'मोबाइल नंबर',
  phonePlaceholder: '10 अंकों का मोबाइल नंबर',
  emailLabel: 'Gmail ID',
  emailPlaceholder: 'example@gmail.com',
  gmailNote: 'लॉगिन के लिए केवल @gmail.com आईडी मान्य है।',
  getOtp: 'OTP प्राप्त करें',
  otpLabel: '4-अंकों का OTP',
  otpDemoHint: 'डेमो OTP कोड',
  verifyContinue: 'सत्यापित करें और आगे बढ़ें',
  resendOtp: 'OTP दोबारा भेजें',
  roleTitle: 'आप क्या करना चाहते हैं?',
  roleSubtitle: 'आप कभी भी ग्राहक और सर्विस पार्टनर मोड के बीच स्विच कर सकते हैं।',
  takeTitle: 'आप सर्विस लेना चाहते हैं',
  takeDesc: 'लाइव लोकेशन व जगह बताकर टेंट हाउस, शाही मंडप या 5000W+ डीजे/साउंड बुक करें।',
  giveTitle: 'आप सर्विस देना चाहते हैं',
  giveDesc: 'लाइव लोकेशन शेयर करें, पैकेज जोड़ें और आए हुए ऑर्डर व गाड़ी डिस्पैच संभालें।',
  modeCustomer: 'ग्राहक मोड',
  modeProvider: 'पार्टनर मोड',
  navDashboard: 'डैशबोर्ड',
  navTent: 'टेंट हाउस',
  navDj: 'डीजे / साउंड',
  navBand: 'बैंड बाजा व ढोल',
  navVenue: 'होटल व मैरिज गार्डन',
  navCalc: 'कैलकुलेटर',
  navBookings: 'बुकिंग्स',
  navTracking: 'ट्रैकिंग',
  navWallet: 'वॉलेट',
  navReviews: 'रेटिंग व शिकायत',
  navAi: 'AI प्लानर',
  navAdmin: 'एडमिन',
  walletBalance: 'वॉलेट बैलेंस',
  totalBookings: 'कुल बुकिंग',
  activeTracking: 'ट्रैकिंग अपडेट',
  pendingOrders: 'लंबित',
  locationTitle: 'लाइव लोकेशन, दूरी और ETA मीटर',
  locationHintTake: 'दूरी व पहुँचने का समय देखने के लिए शहर चुनें या लाइव GPS लें।',
  locationHintGive: 'ग्राहकों को सही समय दिखाने के लिए अपनी लाइव लोकेशन शेयर करें।',
  fetchGps: 'लाइव GPS लें',
  setLocation: 'लोकेशन सेट करें',
  distance: 'अनुमानित दूरी',
  eta: 'पहुँचने का समय (ETA)',
  quickActions: 'प्रमुख सेवाएं',
  recentActivity: 'हाल की गतिविधि',
  tentTitle: 'टेंट हाउस व सजावट पैकेज',
  djTitle: 'डीजे, साउंड व स्टेज प्रोडक्शन',
  bandTitle: 'बैंड बाजा, ढोल व बारात (कम से ज्यादा रेट)',
  venueTitle: 'होटल, मैरिज गार्डन व हॉल (कम से ज्यादा रेट)',
  calcTitle: 'इलाके के हिसाब से रेट कैलकुलेटर',
  bookingsTitle: 'बुकिंग्स व इनवॉइस',
  trackingTitle: 'लाइव गाड़ी व क्रू ट्रैकिंग',
  walletTitle: 'वॉलेट व लेन-देन इतिहास',
  aiTitle: 'SK Events AI प्लानर',
  adminTitle: 'एडमिन कंट्रोल पैनल',
  spaceQuestion: 'कितनी जगह / कितने एरिया में लगाना है?',
  spacePlaceholder: 'जैसे: 1 लॉन (40x60 ft), 2 जगह',
  eventDate: 'इवेंट तारीख',
  eventDays: 'दिन',
  guestsCount: 'अनुमानित मेहमान',
  notesLabel: 'विशेष निर्देश',
  confirmBooking: 'बुकिंग दर्ज करें',
  payAdvance: 'वॉलेट से 70% एडवांस दें',
  bookNow: 'पैकेज चुनें',
  switchMode: 'मोड बदलें',
  supportWhatsapp: 'WhatsApp सहायता',
  logout: 'लॉग आउट',
  themeLight: 'लाइट',
  themeDark: 'डार्क',
  emptyBookings: 'इस फ़िल्टर में कोई बुकिंग नहीं मिली।',
  searchPlaceholder: 'इनवॉइस, पैकेज या शहर खोजें...',
  addFunds: 'पैसे जोड़ें',
  update: 'अपडेट करें',
  save: 'सेव करें',
  cancel: 'रद्द करें',
  delete: 'हटाएं',
  applyToBooking: 'बुकिंग में लागू करें',
  getAiPlan: 'AI प्लान प्राप्त करें',
  viewReceipt: 'इनवॉइस',
  shareWhatsapp: 'WhatsApp',
  adminPinPrompt: 'एडमिन कंट्रोल खोलने के लिए अपना निजी पासकोड डालें',
  unlockAdmin: 'पैनल खोलें',
};

const TRANSLATIONS: Record<LanguageCode, TranslationStrings> = {
  hi,
  en,
  mr: {
    ...en,
    tagline: 'टेंट हाऊस, शाही मंडप, डीजे/साउंड आणि लाईव्ह ट्रॅकिंग',
    loginTitle: 'SK Events Pariwar मध्ये स्वागत आहे',
    getOtp: 'OTP मिळवा',
    verifyContinue: 'पडताळणी करा व पुढे जा',
    roleTitle: 'तुम्हाला काय करायचे आहे?',
    takeTitle: 'तुम्हाला सर्व्हिस घ्यायची आहे',
    giveTitle: 'तुम्हाला सर्व्हिस द्यायची आहे',
    modeCustomer: 'ग्राहक मोड',
    modeProvider: 'पार्टनर मोड',
    navDashboard: 'डॅशबोर्ड',
    navTent: 'टेंट हाऊस',
    navDj: 'डीजे / साउंड',
    navCalc: 'कॅल्क्युलेटर',
    navBookings: 'बुकिंग्ज',
    navTracking: 'ट्रॅकिंग',
    navWallet: 'वॉलेट',
    navAi: 'AI प्लॅनर',
    navAdmin: 'अॅडमिन',
    walletBalance: 'वॉलेट शिल्लक',
    fetchGps: 'लाईव्ह GPS घ्या',
    setLocation: 'लोकेशन सेट करा',
    distance: 'अंदाजे अंतर',
    eta: 'पोहोचण्याची वेळ (ETA)',
    confirmBooking: 'बुकिंग नोंदवा',
    supportWhatsapp: 'WhatsApp मदत',
    logout: 'लॉग आऊट',
  },
  gu: {
    ...en,
    tagline: 'ટેન્ટ હાઉસ, શાહી મંડપ, ડીજે/સાઉન્ડ અને લાઇવ ટ્રેકિંગ',
    loginTitle: 'SK Events Pariwar માં સ્વાગત છે',
    getOtp: 'OTP મેળવો',
    verifyContinue: 'ચકાસો અને આગળ વધો',
    roleTitle: 'તમે શું કરવા માંગો છો?',
    takeTitle: 'તમે સર્વિસ લેવા માંગો છો',
    giveTitle: 'તમે સર્વિસ આપવા માંગો છો',
    modeCustomer: 'ગ્રાહક મોડ',
    modeProvider: 'પાર્ટનર મોડ',
    navDashboard: 'ડેશબોર્ડ',
    navTent: 'ટેન્ટ હાઉસ',
    navDj: 'ડીજે / સાઉન્ડ',
    navCalc: 'કેલ્ક્યુલેટર',
    navBookings: 'બુકિંગ્સ',
    navTracking: 'ટ્રેકિંગ',
    navWallet: 'વોલેટ',
    navAi: 'AI પ્લાનર',
    navAdmin: 'એડમિન',
    walletBalance: 'વોલેટ બેલેન્સ',
    fetchGps: 'લાઇવ GPS લો',
    setLocation: 'લોકેશન સેટ કરો',
    distance: 'અંદાજિત અંતર',
    eta: 'પહોંચવાનો સમય (ETA)',
    confirmBooking: 'બુકિંગ કરો',
    supportWhatsapp: 'WhatsApp સહાય',
    logout: 'લોગ આઉટ',
  },
  pa: {
    ...en,
    tagline: 'ਟੈਂਟ ਹਾਊਸ, ਸ਼ਾਹੀ ਮੰਡਪ, ਡੀਜੇ/ਸਾਊਂਡ ਅਤੇ ਲਾਈਵ ਟ੍ਰੈਕਿੰਗ',
    loginTitle: 'SK Events Pariwar ਵਿੱਚ ਸਵਾਗਤ ਹੈ',
    getOtp: 'OTP ਪ੍ਰਾਪਤ ਕਰੋ',
    verifyContinue: 'ਪੁਸ਼ਟੀ ਕਰੋ ਅਤੇ ਅੱਗੇ ਵਧੋ',
    roleTitle: 'ਤੁਸੀਂ ਕੀ ਕਰਨਾ ਚਾਹੁੰਦੇ ਹੋ?',
    takeTitle: 'ਤੁਸੀਂ ਸਰਵਿਸ ਲੈਣਾ ਚਾਹੁੰਦੇ ਹੋ',
    giveTitle: 'ਤੁਸੀਂ ਸਰਵਿਸ ਦੇਣਾ ਚਾਹੁੰਦੇ ਹੋ',
    modeCustomer: 'ਗਾਹਕ ਮੋਡ',
    modeProvider: 'ਪਾਰਟਨਰ ਮੋਡ',
    navDashboard: 'ਡੈਸ਼ਬੋਰਡ',
    navTent: 'ਟੈਂਟ ਹਾਊਸ',
    navDj: 'ਡੀਜੇ / ਸਾਊਂਡ',
    navCalc: 'ਕੈਲਕੂਲੇਟਰ',
    navBookings: 'ਬੁਕਿੰਗਾਂ',
    navTracking: 'ਟ੍ਰੈਕਿੰਗ',
    navWallet: 'ਵਾਲੇਟ',
    navAi: 'AI ਪਲੈਨਰ',
    navAdmin: 'ਐਡਮਿਨ',
    walletBalance: 'ਵਾਲੇਟ ਬੈਲੇਂਸ',
    fetchGps: 'ਲਾਈਵ GPS ਲਓ',
    setLocation: 'ਲੋਕੇਸ਼ਨ ਸੈੱਟ ਕਰੋ',
    distance: 'ਅੰਦਾਜ਼ਨ ਦੂਰੀ',
    eta: 'ਪਹੁੰਚਣ ਦਾ ਸਮਾਂ (ETA)',
    confirmBooking: 'ਬੁਕਿੰਗ ਕਰੋ',
    supportWhatsapp: 'WhatsApp ਸਹਾਇਤਾ',
    logout: 'ਲਾਗ ਆਉਟ',
  },
  ta: {
    ...en,
    tagline: 'டென்ட் ஹவுஸ், மண்டபம், DJ/ஒலி மற்றும் நேரடி கண்காணிப்பு',
    loginTitle: 'SK Events Pariwar-க்கு வரவேற்கிறோம்',
    getOtp: 'OTP பெறுக',
    verifyContinue: 'சரிபார்த்து தொடரவும்',
    roleTitle: 'நீங்கள் என்ன செய்ய விரும்புகிறீர்கள்?',
    takeTitle: 'சேவை பெற விரும்புகிறேன்',
    giveTitle: 'சேவை வழங்க விரும்புகிறேன்',
    modeCustomer: 'வாடிக்கையாளர்',
    modeProvider: 'கூட்டாளர்',
    navDashboard: 'முகப்பு',
    navTent: 'டென்ட் ஹவுஸ்',
    navDj: 'DJ / ஒலி',
    navCalc: 'கணக்கீட்டாளர்',
    navBookings: 'முன்பதிவுகள்',
    navTracking: 'கண்காணிப்பு',
    navWallet: 'வாலட்',
    navAi: 'AI திட்டமிடல்',
    navAdmin: 'நிர்வாகி',
    walletBalance: 'வாலட் இருப்பு',
    fetchGps: 'நேரடி GPS',
    setLocation: 'இடத்தை அமைக்க',
    distance: 'தூரம்',
    eta: 'நேரம் (ETA)',
    confirmBooking: 'முன்பதிவு செய்க',
    supportWhatsapp: 'WhatsApp உதவி',
    logout: 'வெளியேறு',
  },
  te: {
    ...en,
    tagline: 'టెంట్ హౌస్, మండపం, DJ/సౌండ్ మరియు లైవ్ ట్రాకింగ్',
    loginTitle: 'SK Events Pariwar కు స్వాగతం',
    getOtp: 'OTP పొందండి',
    verifyContinue: 'ధృవీకరించి కొనసాగండి',
    roleTitle: 'మీరు ఏమి చేయాలనుకుంటున్నారు?',
    takeTitle: 'సేవ పొందాలనుకుంటున్నాను',
    giveTitle: 'సేవ అందించాలనుకుంటున్నాను',
    modeCustomer: 'కస్టమర్ మోడ్',
    modeProvider: 'పార్ట్‌నర్ మోడ్',
    navDashboard: 'డ్యాష్‌బోర్డ్',
    navTent: 'టెంట్ హౌస్',
    navDj: 'DJ / సౌండ్',
    navCalc: 'కాలిక్యులేటర్',
    navBookings: 'బుకింగ్స్',
    navTracking: 'ట్రాకింగ్',
    navWallet: 'వాలెట్',
    navAi: 'AI ప్లానర్',
    navAdmin: 'అడ్మిన్',
    walletBalance: 'వాలెట్ బ్యాలెన్స్',
    fetchGps: 'లైవ్ GPS',
    setLocation: 'లొకేషన్ సెట్',
    distance: 'అంచనా దూరం',
    eta: 'సమయం (ETA)',
    confirmBooking: 'బుకింగ్ చేయండి',
    supportWhatsapp: 'WhatsApp సహాయం',
    logout: 'లాగ్ అవుట్',
  },
  kn: {
    ...en,
    tagline: 'ಟೆಂಟ್ ಹೌಸ್, ಮಂಟಪ, DJ/ಸೌಂಡ್ ಮತ್ತು ಲೈವ್ ಟ್ರ್ಯಾಕಿಂಗ್',
    loginTitle: 'SK Events Pariwar ಗೆ ಸ್ವಾಗತ',
    getOtp: 'OTP ಪಡೆಯಿರಿ',
    verifyContinue: 'ಪರಿಶೀಲಿಸಿ ಮುಂದುವರಿಯಿರಿ',
    roleTitle: 'ನೀವು ಏನು ಮಾಡಲು ಬಯಸುತ್ತೀರಿ?',
    takeTitle: 'ಸೇವೆ ಪಡೆಯಲು ಬಯಸುತ್ತೇನೆ',
    giveTitle: 'ಸೇವೆ ನೀಡಲು ಬಯಸುತ್ತೇನೆ',
    modeCustomer: 'ಗ್ರಾಹಕ ಮೋಡ್',
    modeProvider: 'ಪಾಲುದಾರ ಮೋಡ್',
    navDashboard: 'ಡ್ಯಾಶ್‌ಬೋರ್ಡ್',
    navTent: 'ಟೆಂಟ್ ಹೌಸ್',
    navDj: 'DJ / ಸೌಂಡ್',
    navCalc: 'ಕ್ಯಾಲ್ಕುಲೇಟರ್',
    navBookings: 'ಬುಕಿಂಗ್‌ಗಳು',
    navTracking: 'ಟ್ರ್ಯಾಕಿಂಗ್',
    navWallet: 'ವಾಲೆಟ್',
    navAi: 'AI ಪ್ಲಾನರ್',
    navAdmin: 'ಅಡ್ಮಿನ್',
    walletBalance: 'ವಾಲೆಟ್ ಬ್ಯಾಲೆನ್ಸ್',
    fetchGps: 'ಲೈವ್ GPS',
    setLocation: 'ಸ್ಥಳ ನಿಗದಿ',
    distance: 'ಅಂದಾಜು ದೂರ',
    eta: 'ಸಮಯ (ETA)',
    confirmBooking: 'ಬುಕ್ ಮಾಡಿ',
    supportWhatsapp: 'WhatsApp ಸಹಾಯ',
    logout: 'ಲಾಗ್ ಔಟ್',
  },
  ml: {
    ...en,
    tagline: 'ടെന്റ് ഹൗസ്, മണ്ഡപം, DJ/സൗണ്ട്, ലൈവ് ട്രാക്കിംഗ്',
    loginTitle: 'SK Events Pariwar-ലേക്ക് സ്വാഗതം',
    getOtp: 'OTP നേടുക',
    verifyContinue: 'പരിശോധിച്ച് തുടരുക',
    roleTitle: 'നിങ്ങൾക്ക് എന്ത് ചെയ്യണം?',
    takeTitle: 'സേവനം ലഭിക്കണം',
    giveTitle: 'സേവനം നൽകണം',
    modeCustomer: 'ഉപഭോക്താവ്',
    modeProvider: 'പങ്കാളി',
    navDashboard: 'ഡാഷ്‌ബോർഡ്',
    navTent: 'ടെന്റ് ഹൗസ്',
    navDj: 'DJ / സൗണ്ട്',
    navCalc: 'കാൽക്കുലേറ്റർ',
    navBookings: 'ബുക്കിംഗുകൾ',
    navTracking: 'ട്രാക്കിംഗ്',
    navWallet: 'വാലറ്റ്',
    navAi: 'AI പ്ലാനർ',
    navAdmin: 'അഡ്മിൻ',
    walletBalance: 'വാലറ്റ് ബാലൻസ്',
    fetchGps: 'ലൈവ് GPS',
    setLocation: 'ലൊക്കേഷൻ',
    distance: 'ദൂരം',
    eta: 'സമയം (ETA)',
    confirmBooking: 'ബുക്ക് ചെയ്യുക',
    supportWhatsapp: 'WhatsApp സഹായം',
    logout: 'ലോഗ് ഔട്ട്',
  },
  bn: {
    ...en,
    tagline: 'টেন্ট হাউস, রাজকীয় মণ্ডপ, ডিজে/সাউন্ড ও লাইভ ট্র্যাকিং',
    loginTitle: 'SK Events Pariwar-এ স্বাগতম',
    getOtp: 'OTP নিন',
    verifyContinue: 'যাচাই করে এগিয়ে যান',
    roleTitle: 'আপনি কী করতে চান?',
    takeTitle: 'সার্ভিস নিতে চান',
    giveTitle: 'সার্ভিস দিতে চান',
    modeCustomer: 'গ্রাহক মোড',
    modeProvider: 'পার্টনার মোড',
    navDashboard: 'ড্যাশবোর্ড',
    navTent: 'টেন্ট হাউস',
    navDj: 'ডিজে / সাউন্ড',
    navCalc: 'ক্যালকুলেটর',
    navBookings: 'বুকিংস',
    navTracking: 'ট্র্যাকিং',
    navWallet: 'ওয়ালেট',
    navAi: 'AI প্ল্যানার',
    navAdmin: 'অ্যাডমিন',
    walletBalance: 'ওয়ালেট ব্যালেন্স',
    fetchGps: 'লাইভ GPS নিন',
    setLocation: 'লোকেশন সেট করুন',
    distance: 'আনুমানিক দূরত্ব',
    eta: 'সময় (ETA)',
    confirmBooking: 'বুকিং নিশ্চিত করুন',
    supportWhatsapp: 'WhatsApp সহায়তা',
    logout: 'লগ আউট',
  },
  or: {
    ...en,
    tagline: 'ଟେଣ୍ଟ ହାଉସ୍, ମଣ୍ଡପ, ଡିଜେ/ସାଉଣ୍ଡ ଏବଂ ଲାଇଭ୍ ଟ୍ରାକିଂ',
    loginTitle: 'SK Events Pariwar କୁ ସ୍ୱାଗତ',
    getOtp: 'OTP ପାଆନ୍ତୁ',
    verifyContinue: 'ଯାଞ୍ଚ କରି ଆଗକୁ ବଢ଼ନ୍ତୁ',
    roleTitle: 'ଆପଣ କଣ କରିବାକୁ ଚାହୁଁଛନ୍ତି?',
    takeTitle: 'ସେବା ନେବାକୁ ଚାହୁଁଛନ୍ତି',
    giveTitle: 'ସେବା ଦେବାକୁ ଚାହୁଁଛନ୍ତି',
    modeCustomer: 'ଗ୍ରାହକ ମୋଡ୍',
    modeProvider: 'ପାର୍ଟନର ମୋଡ୍',
    navDashboard: 'ଡ୍ୟାସବୋର୍ଡ',
    navTent: 'ଟେଣ୍ଟ ହାଉସ୍',
    navDj: 'ଡିଜେ / ସାଉଣ୍ଡ',
    navCalc: 'କ୍ୟାଲକୁଲେଟର',
    navBookings: 'ବୁକିଂ',
    navTracking: 'ଟ୍ରାକିଂ',
    navWallet: 'ୱାଲେଟ୍',
    navAi: 'AI ପ୍ଲାନର',
    navAdmin: 'ଆଡମିନ୍',
    walletBalance: 'ୱାଲେଟ୍ ବାଲାନ୍ସ',
    fetchGps: 'ଲାଇଭ୍ GPS',
    setLocation: 'ଲୋକେସନ୍ ସେଟ୍',
    distance: 'ଦୂରତା',
    eta: 'ସମୟ (ETA)',
    confirmBooking: 'ବୁକିଂ କରନ୍ତୁ',
    supportWhatsapp: 'WhatsApp ସହାୟତା',
    logout: 'ଲଗ୍ ଆଉଟ୍',
  },
  as: {
    ...en,
    tagline: 'টেণ্ট হাউছ, মণ্ডপ, ডিজে/ছাউণ্ড আৰু লাইভ ট্ৰেকিং',
    loginTitle: 'SK Events Pariwar লৈ স্বাগতম',
    getOtp: 'OTP লওক',
    verifyContinue: 'সত্যাপন কৰি আগবাঢ়ক',
    roleTitle: 'আপুনি কি কৰিব বিচাৰে?',
    takeTitle: 'সেৱা ল’ব বিচাৰে',
    giveTitle: 'সেৱা দিব বিচাৰে',
    modeCustomer: 'গ্ৰাহক ম’ড',
    modeProvider: 'পাৰ্টনাৰ ম’ড',
    navDashboard: 'ডেশ্ববৰ্ড',
    navTent: 'টেণ্ট হাউছ',
    navDj: 'ডিজে / ছাউণ্ড',
    navCalc: 'কেলকুলেটৰ',
    navBookings: 'বুকিংসমূহ',
    navTracking: 'ট্ৰেকিং',
    navWallet: 'ৱালেট',
    navAi: 'AI প্লেনাৰ',
    navAdmin: 'এডমিন',
    walletBalance: 'ৱালেট বেলেঞ্চ',
    fetchGps: 'লাইভ GPS',
    setLocation: 'লোকেশ্বন ছেট',
    distance: 'দূৰত্ব',
    eta: 'সময় (ETA)',
    confirmBooking: 'বুকিং কৰক',
    supportWhatsapp: 'WhatsApp সহায়',
    logout: 'লগ আউট',
  },
};

export function getStrings(lang: LanguageCode): TranslationStrings {
  return TRANSLATIONS[lang] || hi;
}
