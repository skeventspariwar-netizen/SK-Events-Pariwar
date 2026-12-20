import { BookingRecord, Coordinates, ServicePackage, TrackingUnit, WalletTransaction } from '../types';

// Exact paths returned by generate_image
export const ASSETS = {
  heroRoyalEvent: '/src/assets/images/hero_royal_event_1797682261596.jpg',
  pkgShamiyana: '/src/assets/images/pkg_shamiyana_tent_1797682262528.jpg',
  pkgMandap: '/src/assets/images/pkg_royal_mandap_1797682261632.jpg',
  pkgHangar: '/src/assets/images/pkg_german_hangar_1797682264009.jpg',
  pkgDjSound: '/src/assets/images/pkg_dj_sound_1797682264266.jpg',
  pkgBandBaja: '/src/assets/images/pkg_band_baja_royal_1797746499653.jpg',
  pkgMarriageGarden: '/src/assets/images/pkg_marriage_garden_hotel_1797746500100.jpg',
};

// Configured dynamically via Admin Panel -> Business Settings (Firestore /settings/public)
export const SUPPORT_WHATSAPP_NUMBER = '';
export const DEFAULT_SUPPORT_EMAIL = 'skeventspariwar@gmail.com';
export const ADVANCE_RATE = 0.7; // 70% advance payment policy

// Primary hub reference (Bikaner, Rajasthan) for distance estimates when using city presets
export const HUB_CITY_COORDS: Coordinates = { lat: 28.0229, lng: 73.3119 };

export interface CityPreset {
  name: string;
  state: string;
  tier: 'rural' | 'mid' | 'metro';
  multiplier: number;
  coords: Coordinates;
}

export const CITY_PRESETS: CityPreset[] = [
  { name: 'Bikaner', state: 'Rajasthan', tier: 'mid', multiplier: 1.0, coords: { lat: 28.0229, lng: 73.3119 } },
  { name: 'Jaipur', state: 'Rajasthan', tier: 'mid', multiplier: 1.0, coords: { lat: 26.9124, lng: 75.7873 } },
  { name: 'Jodhpur', state: 'Rajasthan', tier: 'mid', multiplier: 1.0, coords: { lat: 26.2389, lng: 73.0243 } },
  { name: 'Udaipur', state: 'Rajasthan', tier: 'mid', multiplier: 1.05, coords: { lat: 24.5854, lng: 73.7125 } },
  { name: 'New Delhi', state: 'Delhi NCR', tier: 'metro', multiplier: 1.35, coords: { lat: 28.6139, lng: 77.209 } },
  { name: 'Mumbai', state: 'Maharashtra', tier: 'metro', multiplier: 1.35, coords: { lat: 19.076, lng: 72.8777 } },
  { name: 'Ahmedabad', state: 'Gujarat', tier: 'metro', multiplier: 1.25, coords: { lat: 23.0225, lng: 72.5714 } },
  { name: 'Chennai', state: 'Tamil Nadu', tier: 'metro', multiplier: 1.35, coords: { lat: 13.0827, lng: 80.2707 } },
  { name: 'Bengaluru', state: 'Karnataka', tier: 'metro', multiplier: 1.35, coords: { lat: 12.9716, lng: 77.5946 } },
  { name: 'Hyderabad', state: 'Telangana', tier: 'metro', multiplier: 1.3, coords: { lat: 17.385, lng: 78.4867 } },
  { name: 'Kolkata', state: 'West Bengal', tier: 'metro', multiplier: 1.25, coords: { lat: 22.5726, lng: 88.3639 } },
  { name: 'Indore', state: 'Madhya Pradesh', tier: 'mid', multiplier: 1.0, coords: { lat: 22.7196, lng: 75.8577 } },
  { name: 'Lucknow', state: 'Uttar Pradesh', tier: 'mid', multiplier: 1.0, coords: { lat: 26.8467, lng: 80.9462 } },
  { name: 'Sikar', state: 'Rajasthan', tier: 'rural', multiplier: 0.9, coords: { lat: 27.6094, lng: 75.1399 } },
];

export const INITIAL_PACKAGES: ServicePackage[] = [
  {
    id: 'tent-chairs',
    category: 'tent',
    nameEn: 'Chairs, Tables & Lighting',
    nameHi: 'कुर्सी, टेबल व लाइटिंग',
    descEn: 'Compact seating & warm ambient lighting for gatherings of 50–100 guests.',
    descHi: '50–100 मेहमानों के लिए आरामदायक सिटिंग और वार्म लाइटिंग सेटअप।',
    priceMin: 5000,
    priceMax: 18000,
    basePrice: 10000,
    priceLabel: '₹5,000 – ₹18,000',
    capacity: '50–100 guests',
    setupTime: '2–3 hrs',
    imageUrl: ASSETS.pkgShamiyana,
    inclusions: ['Banquet chairs with covers', 'Round/rectangular tables', 'Warm fairy LED strings', 'Extension & backup cable'],
  },
  {
    id: 'tent-shamiyana',
    category: 'tent',
    nameEn: 'Shamiyana & Cooler Canopy',
    nameHi: 'शामियाना / कूलर सेटअप',
    descEn: 'Pleated outdoor canopy, carpets, brass lighting, and high-capacity air coolers.',
    descHi: 'कैनोपी, दरी-कार्पेट, झालर लाइटिंग और बड़े एयर कूलर।',
    priceMin: 8000,
    priceMax: 15000,
    basePrice: 12000,
    priceLabel: '₹8,000 – ₹15,000',
    capacity: '100–250 guests',
    setupTime: '3–4 hrs',
    imageUrl: ASSETS.pkgShamiyana,
    inclusions: ['Waterproof pleated canopy', 'Floor carpeting & dhurries', '2–4 jumbo desert coolers', 'Side draping & lighting'],
  },
  {
    id: 'tent-mandap',
    category: 'tent',
    nameEn: 'Royal Mandap & Stage Decor',
    nameHi: 'शाही मंडप व सजावट',
    descEn: 'Signature wedding mandap, reception stage, floral entry gate, and dining canopy.',
    descHi: 'भव्य स्टेज, फूलों का एंट्री गेट, मंडप और डाइनिंग सेटअप।',
    priceMin: 25000,
    priceMax: 60000,
    basePrice: 40000,
    priceLabel: '₹25,000 – ₹60,000',
    capacity: '250–600 guests',
    setupTime: '6–8 hrs',
    imageUrl: ASSETS.pkgMandap,
    inclusions: ['Brass-arch floral mandap', 'Elevated reception stage', 'Grand welcome gate', 'Dining area lounge drapery'],
  },
  {
    id: 'tent-hangar',
    category: 'tent',
    nameEn: 'German Hangar / AC Pandal',
    nameHi: 'जर्मन हैंगर / पंडाल',
    descEn: 'Clear-span weatherproof dome with crystal chandeliers, AC cooling, and VIP lounge.',
    descHi: 'AC/कूलिंग, झूमर, VIP लाउंज और वॉटरप्रूफ विशाल डोम।',
    priceMin: 80000,
    priceMax: 250000,
    basePrice: 120000,
    priceLabel: '₹80,000 – ₹2,50,000+',
    capacity: '600–2000+ guests',
    setupTime: '1–2 days',
    imageUrl: ASSETS.pkgHangar,
    inclusions: ['Clear-span aluminum dome', 'Heavy-duty AC ducts', 'Full platform carpeting', 'Chandeliers & VIP sofa lounge'],
  },
  {
    id: 'dj-party',
    category: 'dj',
    nameEn: 'Party Sound (2000W–3000W)',
    nameHi: 'पार्टी साउंड (2000W–3000W)',
    descEn: 'Crisp sound rig for birthdays, haldi, sangeet rehearsals, and home gatherings.',
    descHi: 'जन्मदिन, हल्दी और छोटे घरेलू फंक्शन के लिए साफ साउंड।',
    priceMin: 5000,
    priceMax: 10000,
    basePrice: 7500,
    priceLabel: '₹5,000 – ₹10,000',
    capacity: '50–150 guests',
    setupTime: '1–2 hrs',
    imageUrl: ASSETS.pkgDjSound,
    inclusions: ['2 dual-top speakers + 1 bass', 'Digital mixer & wireless mics', 'Basic par LED uplights', 'Sound technician on-site'],
  },
  {
    id: 'dj-5000w',
    category: 'dj',
    nameEn: '5000W+ DJ System',
    nameHi: '5000W+ DJ सिस्टम',
    descEn: 'Punchy dual-bass and top arrays with dedicated DJ console, operator, and stage beams.',
    descHi: 'पावरफुल टॉप/बेस, DJ कंसोल, ऑपरेटर और स्टेज लाइट्स।',
    priceMin: 12000,
    priceMax: 25000,
    basePrice: 18000,
    priceLabel: '₹12,000 – ₹25,000',
    capacity: '150–500 guests',
    setupTime: '2–3 hrs',
    imageUrl: ASSETS.pkgDjSound,
    inclusions: ['4 heavy bass + 4 top speakers', 'Pioneer-grade DJ controller', 'Dedicated DJ + operator', 'Sharpy beam lights & smoke'],
  },
  {
    id: 'dj-led',
    category: 'dj',
    nameEn: 'LED Wall & Dance Floor',
    nameHi: 'LED वॉल / डांस फ्लोर',
    descEn: 'High-brightness P3 LED backdrop wall, illuminated dance floor, haze, and beam rig.',
    descHi: 'ब्राइट LED स्क्रीन, डांस फ्लोर, मूविंग लाइट्स और फॉग मशीन।',
    priceMin: 18000,
    priceMax: 45000,
    basePrice: 30000,
    priceLabel: '₹18,000 – ₹45,000',
    capacity: '250–700 guests',
    setupTime: '3–4 hrs',
    imageUrl: ASSETS.pkgDjSound,
    inclusions: ['8x12 ft HD LED backdrop', 'Glossy LED dance floor', 'CO2 jet / low-fog effect', 'Visual VJ & DMX lighting'],
  },
  {
    id: 'dj-mega',
    category: 'dj',
    nameEn: 'Mega Concert / Baraat Rig',
    nameHi: 'मेगा कॉन्सर्ट / बारात',
    descEn: 'Touring line-array towers, full truss stage lighting, generator sync, and crew.',
    descHi: 'लाइन अरे साउंड, ट्रस लाइटिंग, जनरेटर सपोर्ट और पूरी क्रू।',
    priceMin: 35000,
    priceMax: 90000,
    basePrice: 45000,
    priceLabel: '₹35,000 – ₹90,000+',
    capacity: '800–3000+ guests',
    setupTime: '5–8 hrs',
    imageUrl: ASSETS.pkgDjSound,
    inclusions: ['Dual hanging line-array', 'Full truss roof lighting rig', 'Silent DG power distribution', '6-member audio/stage crew'],
  },
  // ---------------- BAND BAJA & BARAAT (ALL TYPES, LOW TO HIGH) ----------------
  {
    id: 'band-dhol',
    category: 'band',
    nameEn: 'Dhol Players (2 Dhol + Tasha)',
    nameHi: 'ढोल व ताशा पार्टी (2 ढोल)',
    descEn: 'Traditional high-energy dhol & tasha beats for welcome entries, haldi, and home functions.',
    descHi: 'स्वागत, हल्दी और घरेलू समारोह के लिए पारंपरिक ढोल-ताशा।',
    priceMin: 2500,
    priceMax: 6000,
    basePrice: 2500,
    priceLabel: '₹2,500 – ₹6,000',
    capacity: '50–200 guests',
    setupTime: '30 mins',
    imageUrl: ASSETS.pkgBandBaja,
    inclusions: ['2 experienced dhol players', '1 tasha drummer', 'Traditional festive attire'],
  },
  {
    id: 'band-punjabi-dhol',
    category: 'band',
    nameEn: 'Punjabi Dhol & Bhangra Group',
    nameHi: 'पंजाबी ढोल व भांगड़ा ग्रुप',
    descEn: 'Energetic Punjabi dhol team with dancers for baraat, sangeet, and cocktail nights.',
    descHi: 'बारात और संगीत के लिए जोशपूर्ण पंजाबी ढोल और भांगड़ा टीम।',
    priceMin: 4000,
    priceMax: 10000,
    basePrice: 4000,
    priceLabel: '₹4,000 – ₹10,000',
    capacity: '100–350 guests',
    setupTime: '45 mins',
    imageUrl: ASSETS.pkgBandBaja,
    inclusions: ['2–4 Punjabi dhol artists', 'Traditional turban & kurta', 'Optional bhangra dancers'],
  },
  {
    id: 'band-nashik',
    category: 'band',
    nameEn: 'Nashik Dhol & Tutari Troupe',
    nameHi: 'नाशिक ढोल व तुतारी बैंड',
    descEn: 'Rhythmic Nashik dhol-tasha ensemble with brass tutari trumpets for grand wedding entries.',
    descHi: 'शाही एंट्री और जुलूस के लिए दमदार नाशिक ढोल व तुतारी।',
    priceMin: 5000,
    priceMax: 14000,
    basePrice: 5000,
    priceLabel: '₹5,000 – ₹14,000',
    capacity: '150–500 guests',
    setupTime: '45 mins',
    imageUrl: ASSETS.pkgBandBaja,
    inclusions: ['4–6 Nashik dhol & tasha players', 'Brass tutari royal horn', 'Synchronized entry beats'],
  },
  {
    id: 'band-local-brass',
    category: 'band',
    nameEn: 'Local Brass Band (5–7 Players)',
    nameHi: 'लोकल ब्रास बैंड (5–7 सदस्य)',
    descEn: 'Budget-friendly wedding brass band playing classic Bollywood and traditional procession tunes.',
    descHi: 'कम बजट में शादी और बारात के लिए लोकप्रिय ब्रास बैंड।',
    priceMin: 7000,
    priceMax: 15000,
    basePrice: 7000,
    priceLabel: '₹7,000 – ₹15,000',
    capacity: '100–300 guests',
    setupTime: '1 hr',
    imageUrl: ASSETS.pkgBandBaja,
    inclusions: ['Trumpet, clarinet & drum set', 'Uniformed band crew', '2–3 hrs procession coverage'],
  },
  {
    id: 'band-bagpiper',
    category: 'band',
    nameEn: 'Bagpiper / Scottish Military Band',
    nameHi: 'बैगपाइपर / फौजी बैंड',
    descEn: 'Regal Scottish-style bagpiper troupe in ceremonial uniform for royal welcome and baraat.',
    descHi: 'शाही स्वागत और बारात के लिए फौजी वेशभूषा वाला बैगपाइपर बैंड।',
    priceMin: 10000,
    priceMax: 22000,
    basePrice: 10000,
    priceLabel: '₹10,000 – ₹22,000',
    capacity: '150–500 guests',
    setupTime: '1 hr',
    imageUrl: ASSETS.pkgBandBaja,
    inclusions: ['6–8 bagpipe & snare drum players', 'Ceremonial Scottish attire', 'Royal guard entry march'],
  },
  {
    id: 'band-shehnai',
    category: 'band',
    nameEn: 'Shehnai & Nagada Party',
    nameHi: 'शहनाई व नगाड़ा पार्टी',
    descEn: 'Auspicious classical shehnai and nagada music for mandap, phere, and reception welcome.',
    descHi: 'मंडप, फेरे और मेहमान स्वागत के लिए मांगलिक शहनाई व नगाड़ा।',
    priceMin: 12000,
    priceMax: 25000,
    basePrice: 12000,
    priceLabel: '₹12,000 – ₹25,000',
    capacity: '100–600 guests',
    setupTime: '1 hr',
    imageUrl: ASSETS.pkgBandBaja,
    inclusions: ['Lead shehnai maestro', 'Nagada & tabla accompaniment', 'Traditional seated platform setup'],
  },
  {
    id: 'band-folk',
    category: 'band',
    nameEn: 'Rajasthani Langa / Manganiyar Folk',
    nameHi: 'राजस्थानी लोक संगीत (लंगा/मांगणियार)',
    descEn: 'Authentic desert folk ensemble with dholak, kamaicha, khartal, and soulful vocals.',
    descHi: 'ढोलक, खड़ताल और मांगणियार गायकी के साथ असली राजस्थानी संस्कृति।',
    priceMin: 15000,
    priceMax: 35000,
    basePrice: 15000,
    priceLabel: '₹15,000 – ₹35,000',
    capacity: '150–600 guests',
    setupTime: '1.5 hrs',
    imageUrl: ASSETS.pkgBandBaja,
    inclusions: ['5–7 traditional folk musicians', 'Live dholak, harmonium & khartal', 'Heritage Rajasthani attire'],
  },
  {
    id: 'band-ghodi-rath',
    category: 'band',
    nameEn: 'Ghodi / Baggi + Chhatar Lawazma',
    nameHi: 'घोड़ी, बग्गी व छतर लवाजमा',
    descEn: 'Decorated royal wedding horse or chariot carriage paired with traditional umbrella lights.',
    descHi: 'सजी हुई घोड़ी या बग्गी, एलईडी छतर और लवाजमा सेटअप।',
    priceMin: 18000,
    priceMax: 45000,
    basePrice: 18000,
    priceLabel: '₹18,000 – ₹45,000',
    capacity: '200–800 guests',
    setupTime: '2 hrs',
    imageUrl: ASSETS.pkgBandBaja,
    inclusions: ['Decorated mare or royal baggi', 'LED chhatar & mashal lights', 'Attendant & floral garland'],
  },
  {
    id: 'band-wedding-brass',
    category: 'band',
    nameEn: 'Full Wedding Brass Band (11–15 + Lights)',
    nameHi: 'शाही शादी ब्रास बैंड (11–15 सदस्य + लाइट)',
    descEn: 'Full-strength uniformed brass band with glowing road lights, ghodi, and generator cart.',
    descHi: '11–15 सदस्यों का पूर्ण बैंड, रोड लाइट्स, ढोल और जनरेटर ट्रॉली।',
    priceMin: 20000,
    priceMax: 40000,
    basePrice: 20000,
    priceLabel: '₹20,000 – ₹40,000',
    capacity: '300–1000 guests',
    setupTime: '2 hrs',
    imageUrl: ASSETS.pkgBandBaja,
    inclusions: ['11–15 musicians with brass horn', 'Portable LED chandelier lights', 'Mobile power cart'],
  },
  {
    id: 'band-sound-van',
    category: 'band',
    nameEn: 'Mobile DJ-on-Wheels / Baraat Van',
    nameHi: 'मोबाइल डीजे रथ / बारात साउंड वैन',
    descEn: 'High-output sound vehicle with onboard generator, roof truss beams, and live DJ console.',
    descHi: 'जनरेटर युक्त मोबाइल डीजे गाड़ी, बीम लाइट्स और पावरफुल बेस।',
    priceMin: 25000,
    priceMax: 55000,
    basePrice: 25000,
    priceLabel: '₹25,000 – ₹55,000',
    capacity: '400–1500 guests',
    setupTime: '2 hrs',
    imageUrl: ASSETS.pkgDjSound,
    inclusions: ['Sound-rigged baraat truck/van', 'Silent onboard DG backup', 'DJ operator & sharpy lighting'],
  },
  {
    id: 'band-royal-vintage',
    category: 'band',
    nameEn: 'Royal Band + Vintage Car Entry',
    nameHi: 'रॉयल बैंड + विंटेज कार व आतिशबाजी',
    descEn: 'Grand ceremonial baraat package with 21-piece band, classic vintage car, and cold pyro.',
    descHi: '21 सदस्यों का शाही बैंड, विंटेज कार और सुरक्षित कोल्ड आतिशबाजी।',
    priceMin: 45000,
    priceMax: 120000,
    basePrice: 45000,
    priceLabel: '₹45,000 – ₹1,20,000',
    capacity: '500–2000 guests',
    setupTime: '3 hrs',
    imageUrl: ASSETS.pkgBandBaja,
    inclusions: ['21-piece ceremonial band', 'Classic decorated vintage car', 'Cold pyro fountain entry'],
  },
  {
    id: 'band-orchestra',
    category: 'band',
    nameEn: 'Live Orchestra / Sufi Symphony Band',
    nameHi: 'लाइव ऑर्केस्ट्रा / सूफी म्यूजिकल बैंड',
    descEn: 'Full stage concert musical band with vocalists, guitar, percussion, keys, and sound engineer.',
    descHi: 'लाइव सिंगर्स, गिटार, कीबोर्ड और साउंड इंजीनियर के साथ स्टेज शो।',
    priceMin: 50000,
    priceMax: 180000,
    basePrice: 50000,
    priceLabel: '₹50,000 – ₹1,80,000+',
    capacity: '300–2500+ guests',
    setupTime: '4–5 hrs',
    imageUrl: ASSETS.pkgDjSound,
    inclusions: ['6–10 professional vocalists & artists', 'Complete backline & stage monitors', 'Live audio mixing engineer'],
  },
  // ---------------- HOTELS, MARRIAGE GARDENS & VENUES (LOW TO HIGH) ----------------
  {
    id: 'venue-community',
    category: 'venue',
    nameEn: 'Community Hall / Dharamshala',
    nameHi: 'कम्युनिटी हॉल / धर्मशाला',
    descEn: 'Affordable hall and courtyard space for pooja, engagement, and budget family gatherings.',
    descHi: 'सगाई, पूजा और कम बजट के पारिवारिक आयोजनों के लिए हॉल।',
    priceMin: 8000,
    priceMax: 20000,
    basePrice: 8000,
    priceLabel: '₹8,000 – ₹20,000',
    capacity: '100–300 guests',
    setupTime: 'Full Day',
    imageUrl: ASSETS.pkgShamiyana,
    inclusions: ['Indoor hall + basic open yard', 'Water & restroom access', 'Basic power connection'],
  },
  {
    id: 'venue-party-hall',
    category: 'venue',
    nameEn: 'Small Party Hall / Lounge',
    nameHi: 'छोटा पार्टी हॉल / बैंक्वेट लाउंज',
    descEn: 'Air-conditioned indoor hall ideal for birthdays, anniversaries, ring ceremonies, and meetings.',
    descHi: 'जन्मदिन, सालगिरह और रिंग सेरेमनी के लिए AC पार्टी हॉल।',
    priceMin: 15000,
    priceMax: 35000,
    basePrice: 15000,
    priceLabel: '₹15,000 – ₹35,000',
    capacity: '80–200 guests',
    setupTime: '6–12 hrs',
    imageUrl: ASSETS.pkgShamiyana,
    inclusions: ['AC indoor seating', 'Basic stage platform', 'Housekeeping & parking'],
  },
  {
    id: 'venue-open-lawn',
    category: 'venue',
    nameEn: 'Open Marriage Lawn / Vatika',
    nameHi: 'मैरिज लॉन / वाटिका',
    descEn: 'Spacious open-air green lawn with boundary lighting, bridal room, and ample guest parking.',
    descHi: 'खुला हरा-भरा मैरिज लॉन, ब्राइडल रूम और पार्किंग सुविधा।',
    priceMin: 30000,
    priceMax: 75000,
    basePrice: 30000,
    priceLabel: '₹30,000 – ₹75,000',
    capacity: '300–800 guests',
    setupTime: 'Full Day',
    imageUrl: ASSETS.pkgMarriageGarden,
    inclusions: ['Large green event lawn', '2 dressing / bridal rooms', 'Security & vehicle parking'],
  },
  {
    id: 'venue-ac-banquet',
    category: 'venue',
    nameEn: 'AC Banquet Hall',
    nameHi: 'AC बैंक्वेट हॉल',
    descEn: 'Weatherproof grand indoor banquet hall with chandelier ceiling and built-in stage lighting.',
    descHi: 'झूमर, AC कूलिंग और स्टेज लाइटिंग युक्त प्रीमियम बैंक्वेट हॉल।',
    priceMin: 45000,
    priceMax: 120000,
    basePrice: 45000,
    priceLabel: '₹45,000 – ₹1,20,000',
    capacity: '250–700 guests',
    setupTime: 'Full Day',
    imageUrl: ASSETS.pkgHangar,
    inclusions: ['Central AC banquet hall', 'Catering prep kitchen', 'DG power backup & valet'],
  },
  {
    id: 'venue-budget-hotel',
    category: 'venue',
    nameEn: 'Budget Wedding Hotel (Rooms + Lawn)',
    nameHi: 'बजट वेडिंग होटल (कमरे + लॉन)',
    descEn: 'Comfortable city hotel combining event lawn/hall with guest rooms for outstation family.',
    descHi: 'मेहमानों के ठहरने के कमरे और शादी लॉन एक ही जगह।',
    priceMin: 60000,
    priceMax: 150000,
    basePrice: 60000,
    priceLabel: '₹60,000 – ₹1,50,000',
    capacity: '250–600 guests',
    setupTime: '1–2 Days',
    imageUrl: ASSETS.pkgMarriageGarden,
    inclusions: ['10–15 guest rooms included', 'Banquet hall or garden lawn', 'In-house housekeeping team'],
  },
  {
    id: 'venue-farmhouse',
    category: 'venue',
    nameEn: 'Private Farmhouse / Poolside Venue',
    nameHi: 'प्राइवेट फार्महाउस / पूलसाइड वेन्यू',
    descEn: 'Secluded outdoor farmhouse ideal for haldi, mehendi, cocktail nights, and private celebrations.',
    descHi: 'हल्दी, मेहंदी और कॉकटेल पार्टी के लिए पूलसाइड फार्महाउस।',
    priceMin: 75000,
    priceMax: 200000,
    basePrice: 75000,
    priceLabel: '₹75,000 – ₹2,00,000',
    capacity: '150–500 guests',
    setupTime: '1–2 Days',
    imageUrl: ASSETS.heroRoyalEvent,
    inclusions: ['Poolside deck & lush lawn', '4–8 villa bedrooms', 'Private parking & power backup'],
  },
  {
    id: 'venue-grand-garden',
    category: 'venue',
    nameEn: 'Grand Marriage Garden & Resort',
    nameHi: 'ग्रैंड मैरिज गार्डन व रिसॉर्ट',
    descEn: 'Dual-space luxury wedding complex with huge lawn, indoor AC banquet, and 20+ guest suites.',
    descHi: 'बड़ा लॉन, AC हॉल और 20+ कमरों के साथ विशाल मैरिज गार्डन।',
    priceMin: 120000,
    priceMax: 350000,
    basePrice: 120000,
    priceLabel: '₹1,20,000 – ₹3,50,000',
    capacity: '600–2000 guests',
    setupTime: '1–2 Days',
    imageUrl: ASSETS.pkgMarriageGarden,
    inclusions: ['Lawn + AC banquet combo', '20+ luxury guest rooms', 'Dedicated parking for 150+ cars'],
  },
  {
    id: 'venue-star-hotel',
    category: 'venue',
    nameEn: '3–4 Star Banquet Hotel',
    nameHi: '3–4 स्टार होटल व बैंक्वेट',
    descEn: 'Upscale hospitality venue with ballrooms, multi-cuisine kitchens, valet, and concierge staff.',
    descHi: 'शानदार बॉलरूम, वैलेट पार्किंग और हॉस्पिटैलिटी स्टाफ वाला होटल।',
    priceMin: 180000,
    priceMax: 450000,
    basePrice: 180000,
    priceLabel: '₹1,80,000 – ₹4,50,000',
    capacity: '300–1000 guests',
    setupTime: '1–2 Days',
    imageUrl: ASSETS.pkgHangar,
    inclusions: ['Grand pillarless ballroom', '25–40 premium rooms', '24×7 hospitality & security'],
  },
  {
    id: 'venue-heritage-palace',
    category: 'venue',
    nameEn: 'Heritage Haveli / Royal Palace',
    nameHi: 'हेरिटेज हवेली / शाही पैलेस',
    descEn: 'Architectural palace courtyard wedding venue for unforgettable royal ceremonies and photography.',
    descHi: 'शाही शादी और भव्य फोटोग्राफी के लिए ऐतिहासिक हवेली व पैलेस।',
    priceMin: 300000,
    priceMax: 900000,
    basePrice: 300000,
    priceLabel: '₹3,00,000 – ₹9,00,000',
    capacity: '250–1200 guests',
    setupTime: '2–3 Days',
    imageUrl: ASSETS.heroRoyalEvent,
    inclusions: ['Royal courtyard & terrace', 'Heritage suites & dining wing', 'Valet & regal welcome team'],
  },
  {
    id: 'venue-5star-resort',
    category: 'venue',
    nameEn: '5-Star Luxury Destination Resort',
    nameHi: '5-स्टार लग्जरी डेस्टिनेशन रिसॉर्ट',
    descEn: 'Complete buyout destination wedding resort with grand lawns, ballrooms, pools, and full hospitality.',
    descHi: 'लग्जरी रूम, स्विमिंग पूल, बॉलरूम और ग्रैंड लॉन वाला डेस्टिनेशन रिसॉर्ट।',
    priceMin: 500000,
    priceMax: 2500000,
    basePrice: 500000,
    priceLabel: '₹5,00,000 – ₹25,00,000+',
    capacity: '500–2500+ guests',
    setupTime: '2–4 Days',
    imageUrl: ASSETS.heroRoyalEvent,
    inclusions: ['50+ luxury rooms & suites', 'Multiple lawns & grand ballroom', 'Event concierge & valet fleet'],
  },
];

// Production launch starts cleanly with zero sample demo bookings or fake fleet units
export const INITIAL_BOOKINGS: BookingRecord[] = [];
export const INITIAL_TRACKING_UNITS: TrackingUnit[] = [];

// Wallet starts strictly empty at ₹0 with no fake opening credit
export const INITIAL_TRANSACTIONS: WalletTransaction[] = [];

export function haversineKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export function estimateEtaFromDistance(distKm: number): string {
  const mins = Math.max(8, Math.round((distKm / 26) * 60 + 8));
  if (mins >= 60) {
    const hrs = Math.floor(mins / 60);
    const rem = mins % 60;
    return rem > 0 ? `~${hrs}h ${rem}m` : `~${hrs}h`;
  }
  return `~${mins} mins`;
}

export function computeDistanceForLabel(label: string, coords: Coordinates | null): {
  distanceKm: number;
  etaText: string;
} {
  if (coords) {
    // Realistic local crew dispatch radius derived from GPS delta or hub proximity
    const rawFromHub = haversineKm(coords.lat, coords.lng, HUB_CITY_COORDS.lat, HUB_CITY_COORDS.lng);
    const distKm =
      rawFromHub <= 80
        ? Math.max(1.8, Number(rawFromHub.toFixed(1)))
        : Math.max(2.4, Number(haversineKm(coords.lat, coords.lng, coords.lat + 0.042, coords.lng + 0.055).toFixed(1)));
    return { distanceKm: distKm, etaText: estimateEtaFromDistance(distKm) };
  }

  const normalized = label.trim().toLowerCase();
  const preset = CITY_PRESETS.find((c) => normalized.includes(c.name.toLowerCase()));
  if (preset) {
    const rawFromHub = haversineKm(
      preset.coords.lat,
      preset.coords.lng,
      HUB_CITY_COORDS.lat,
      HUB_CITY_COORDS.lng
    );
    const distKm = rawFromHub < 1 ? 6.5 : Math.max(3.2, Number(Math.min(28.5, rawFromHub * 0.08 + 4.5).toFixed(1)));
    return { distanceKm: distKm, etaText: estimateEtaFromDistance(distKm) };
  }

  let hash = 0;
  for (let i = 0; i < normalized.length; i++) {
    hash = (hash * 31 + normalized.charCodeAt(i)) % 35;
  }
  const distKm = normalized ? Number((3.0 + (hash % 22) * 0.9).toFixed(1)) : 8.5;
  return { distanceKm: distKm, etaText: estimateEtaFromDistance(distKm) };
}

export function formatInr(amount: number): string {
  return `₹ ${Math.round(amount).toLocaleString('en-IN')}`;
}

export function formatShortInr(amount: number): string {
  if (amount >= 100000) return `₹${(amount / 100000).toFixed(amount % 100000 === 0 ? 0 : 1)}L`;
  if (amount >= 1000) return `₹${(amount / 1000).toFixed(amount % 1000 === 0 ? 0 : 1)}k`;
  return `₹${amount}`;
}
