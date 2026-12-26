export interface BandInstrumentOption {
  id: string;
  nameEn: string;
  nameHi: string;
  included: boolean;
  pricePerDay: number; // 0 when included in base package; positive INR add-on otherwise
}

export interface BandConfig {
  packageId: string;
  defaultMembers: number;
  minMembers: number;
  maxMembers: number;
  perMemberRate: number; // INR delta per member above/below defaultMembers
  instruments: BandInstrumentOption[];
}

export const BAND_CONFIGS: Record<string, BandConfig> = {
  'band-dhol': {
    packageId: 'band-dhol',
    defaultMembers: 3,
    minMembers: 2,
    maxMembers: 12,
    perMemberRate: 800,
    instruments: [
      { id: 'dhol', nameEn: 'Traditional Dhol', nameHi: 'पारंपरिक ढोल', included: true, pricePerDay: 0 },
      { id: 'tasha', nameEn: 'Tasha Drum', nameHi: 'ताशा ड्रम', included: true, pricePerDay: 0 },
      { id: 'jhanjh', nameEn: 'Cymbals / Jhanjh', nameHi: 'झांझ / मंजीरा', included: false, pricePerDay: 500 },
      { id: 'punjabi-dhol-upg', nameEn: 'Extra Punjabi Dhol', nameHi: 'अतिरिक्त पंजाबी ढोल', included: false, pricePerDay: 1200 },
      { id: 'tutari', nameEn: 'Brass Tutari Horn', nameHi: 'पीतल तुतारी', included: false, pricePerDay: 1000 },
    ],
  },
  'band-punjabi-dhol': {
    packageId: 'band-punjabi-dhol',
    defaultMembers: 4,
    minMembers: 2,
    maxMembers: 14,
    perMemberRate: 1000,
    instruments: [
      { id: 'punjabi-dhol', nameEn: 'Punjabi Dhol', nameHi: 'पंजाबी ढोल', included: true, pricePerDay: 0 },
      { id: 'bhangra-dancers', nameEn: 'Bhangra Dancers (Pair)', nameHi: 'भांगड़ा कलाकार (जोड़ी)', included: false, pricePerDay: 2500 },
      { id: 'chimta', nameEn: 'Chimta & Algoza', nameHi: 'चिमटा व अलगोजा', included: false, pricePerDay: 1200 },
      { id: 'tumbi', nameEn: 'Tumbi & Folk Vocal', nameHi: 'तुंबी व लोक गायक', included: false, pricePerDay: 1500 },
      { id: 'tasha', nameEn: 'Tasha Beat Support', nameHi: 'ताशा ड्रम', included: false, pricePerDay: 800 },
    ],
  },
  'band-nashik': {
    packageId: 'band-nashik',
    defaultMembers: 6,
    minMembers: 4,
    maxMembers: 24,
    perMemberRate: 900,
    instruments: [
      { id: 'nashik-dhol', nameEn: 'Nashik Dhol', nameHi: 'नाशिक ढोल', included: true, pricePerDay: 0 },
      { id: 'nashik-tasha', nameEn: 'Tasha Drum', nameHi: 'ताशा ड्रम', included: true, pricePerDay: 0 },
      { id: 'tutari', nameEn: 'Brass Tutari', nameHi: 'पीतल तुतारी', included: true, pricePerDay: 0 },
      { id: 'zanj', nameEn: 'Zanj Cymbals', nameHi: 'ज़ांज (झांझ)', included: false, pricePerDay: 700 },
      { id: 'halgi', nameEn: 'Halgi Percussion', nameHi: 'हलगी ड्रम', included: false, pricePerDay: 900 },
      { id: 'saffron-flags', nameEn: 'Royal Flags / Dhwaj', nameHi: 'शाही ध्वज', included: false, pricePerDay: 800 },
    ],
  },
  'band-local-brass': {
    packageId: 'band-local-brass',
    defaultMembers: 6,
    minMembers: 5,
    maxMembers: 15,
    perMemberRate: 1100,
    instruments: [
      { id: 'trumpet', nameEn: 'Trumpet', nameHi: 'ट्रम्पेट (बिगुल)', included: true, pricePerDay: 0 },
      { id: 'clarinet', nameEn: 'Clarinet', nameHi: 'क्लैरिनेट (शहनाई बांसुरी)', included: true, pricePerDay: 0 },
      { id: 'snare-bass', nameEn: 'Snare & Bass Drum', nameHi: 'स्नेयर व बेस ड्रम', included: true, pricePerDay: 0 },
      { id: 'euphonium', nameEn: 'Euphonium / Baritone', nameHi: 'यूफोनियम / बैरिटोन', included: false, pricePerDay: 1200 },
      { id: 'trombone', nameEn: 'Slide Trombone', nameHi: 'ट्रॉम्बोन', included: false, pricePerDay: 1500 },
      { id: 'road-lights', nameEn: 'LED Road Lights (4)', nameHi: 'LED रोड लाइट्स (4)', included: false, pricePerDay: 2500 },
    ],
  },
  'band-bagpiper': {
    packageId: 'band-bagpiper',
    defaultMembers: 7,
    minMembers: 4,
    maxMembers: 18,
    perMemberRate: 1400,
    instruments: [
      { id: 'bagpipe', nameEn: 'Scottish Bagpipe', nameHi: 'स्कॉटिश बैगपाइपर', included: true, pricePerDay: 0 },
      { id: 'snare-drum', nameEn: 'Marching Snare Drum', nameHi: 'मार्चिंग स्नेयर ड्रम', included: true, pricePerDay: 0 },
      { id: 'bass-drum', nameEn: 'Military Bass Drum', nameHi: 'फौजी बेस ड्रम', included: true, pricePerDay: 0 },
      { id: 'tenor-drum', nameEn: 'Tenor Drum', nameHi: 'टेनर ड्रम', included: false, pricePerDay: 1200 },
      { id: 'guard-banner', nameEn: 'Ceremonial Guard Banner', nameHi: 'रॉयल गार्ड बैनर', included: false, pricePerDay: 1500 },
      { id: 'bugle-salute', nameEn: 'Royal Bugle Salute', nameHi: 'शाही बिगुल सलामी', included: false, pricePerDay: 1800 },
    ],
  },
  'band-shehnai': {
    packageId: 'band-shehnai',
    defaultMembers: 4,
    minMembers: 2,
    maxMembers: 10,
    perMemberRate: 2200,
    instruments: [
      { id: 'shehnai-lead', nameEn: 'Lead Shehnai', nameHi: 'मुख्य शहनाई', included: true, pricePerDay: 0 },
      { id: 'nagada', nameEn: 'Traditional Nagada', nameHi: 'पारंपरिक नगाड़ा', included: true, pricePerDay: 0 },
      { id: 'sur-shehnai', nameEn: 'Sur / Drone Shehnai', nameHi: 'सुर शहनाई', included: false, pricePerDay: 2000 },
      { id: 'tabla', nameEn: 'Tabla / Dholak', nameHi: 'तबला / ढोलक', included: false, pricePerDay: 1800 },
      { id: 'harmonium', nameEn: 'Classical Harmonium', nameHi: 'हारमोनियम', included: false, pricePerDay: 1500 },
    ],
  },
  'band-folk': {
    packageId: 'band-folk',
    defaultMembers: 6,
    minMembers: 4,
    maxMembers: 16,
    perMemberRate: 2000,
    instruments: [
      { id: 'dholak', nameEn: 'Rajasthani Dholak', nameHi: 'राजस्थानी ढोलक', included: true, pricePerDay: 0 },
      { id: 'khartal', nameEn: 'Khartal Castanets', nameHi: 'खड़ताल', included: true, pricePerDay: 0 },
      { id: 'harmonium', nameEn: 'Folk Harmonium', nameHi: 'हारमोनियम', included: true, pricePerDay: 0 },
      { id: 'kamaicha', nameEn: 'Kamaicha Strings', nameHi: 'कमायचा', included: false, pricePerDay: 2500 },
      { id: 'sarangi', nameEn: 'Sindhi Sarangi', nameHi: 'सिंधी सारंगी', included: false, pricePerDay: 2800 },
      { id: 'kalbelia-dance', nameEn: 'Folk / Ghoomar Dancer', nameHi: 'लोक / घूमर कलाकार', included: false, pricePerDay: 3500 },
    ],
  },
  'band-ghodi-rath': {
    packageId: 'band-ghodi-rath',
    defaultMembers: 5,
    minMembers: 3,
    maxMembers: 16,
    perMemberRate: 1200,
    instruments: [
      { id: 'ghodi-baggi', nameEn: 'Decorated Ghodi / Baggi', nameHi: 'सजी हुई घोड़ी / बग्गी', included: true, pricePerDay: 0 },
      { id: 'led-chhatar', nameEn: 'LED Chhatar (Umbrella)', nameHi: 'LED छतर', included: true, pricePerDay: 0 },
      { id: 'mashal', nameEn: 'Mashal Light Bearers', nameHi: 'मशाल लाइट टीम', included: false, pricePerDay: 2200 },
      { id: 'dhol-escort', nameEn: 'Dhol Escort Duo', nameHi: 'ढोल एस्कॉर्ट जोड़ी', included: false, pricePerDay: 2500 },
      { id: 'cold-pyro', nameEn: 'Cold Pyro Entry Jets', nameHi: 'कोल्ड आतिशबाजी', included: false, pricePerDay: 3500 },
      { id: 'royal-umbrella-extra', nameEn: 'Extra Flower Chhatar', nameHi: 'अतिरिक्त फूल छतर', included: false, pricePerDay: 1800 },
    ],
  },
  'band-wedding-brass': {
    packageId: 'band-wedding-brass',
    defaultMembers: 13,
    minMembers: 9,
    maxMembers: 31,
    perMemberRate: 1300,
    instruments: [
      { id: 'trumpet-sec', nameEn: 'Trumpet Section', nameHi: 'ट्रम्पेट सेक्शन', included: true, pricePerDay: 0 },
      { id: 'clarinet-sax', nameEn: 'Clarinet / Saxophone', nameHi: 'क्लैरिनेट / सैक्सोफोन', included: true, pricePerDay: 0 },
      { id: 'marching-drums', nameEn: 'Marching Drums & Dhol', nameHi: 'मार्चिंग ड्रम व ढोल', included: true, pricePerDay: 0 },
      { id: 'led-chandelier', nameEn: 'LED Chandelier Lights', nameHi: 'LED झूमर लाइट्स', included: true, pricePerDay: 0 },
      { id: 'mobile-dg', nameEn: 'Mobile DG Power Cart', nameHi: 'मोबाइल जनरेटर ट्रॉली', included: true, pricePerDay: 0 },
      { id: 'euphonium-tromb', nameEn: 'Euphonium & Trombone', nameHi: 'यूफोनियम व ट्रॉम्बोन', included: false, pricePerDay: 2000 },
      { id: 'brass-tutari', nameEn: 'Royal Tutari Horn Duo', nameHi: 'शाही तुतारी जोड़ी', included: false, pricePerDay: 1800 },
    ],
  },
  'band-sound-van': {
    packageId: 'band-sound-van',
    defaultMembers: 4,
    minMembers: 2,
    maxMembers: 10,
    perMemberRate: 1500,
    instruments: [
      { id: 'line-array-van', nameEn: 'Sound-Rigged Baraat Van', nameHi: 'साउंड रथ वैन', included: true, pricePerDay: 0 },
      { id: 'silent-dg', nameEn: 'Onboard Silent DG', nameHi: 'ऑनबोर्ड साइलेंट जनरेटर', included: true, pricePerDay: 0 },
      { id: 'sharpy-rig', nameEn: 'Sharpy Beam Light Rig', nameHi: 'शार्पी बीम लाइट रिग', included: true, pricePerDay: 0 },
      { id: 'live-dhol-duo', nameEn: 'Live Dhol Duo', nameHi: 'लाइव ढोल जोड़ी', included: false, pricePerDay: 3000 },
      { id: 'led-panel', nameEn: 'Van LED Visual Panel', nameHi: 'वैन LED स्क्रीन', included: false, pricePerDay: 4500 },
      { id: 'co2-fog', nameEn: 'CO2 / Low-Fog Jets', nameHi: 'CO2 व स्मोक इफेक्ट', included: false, pricePerDay: 3500 },
    ],
  },
  'band-royal-vintage': {
    packageId: 'band-royal-vintage',
    defaultMembers: 21,
    minMembers: 15,
    maxMembers: 41,
    perMemberRate: 1500,
    instruments: [
      { id: 'royal-brass', nameEn: '21-Piece Brass & Pipe Band', nameHi: '21-पीस शाही ब्रास बैंड', included: true, pricePerDay: 0 },
      { id: 'vintage-car', nameEn: 'Decorated Vintage Car', nameHi: 'सजी हुई विंटेज कार', included: true, pricePerDay: 0 },
      { id: 'cold-pyro', nameEn: 'Cold Pyro Fountains', nameHi: 'कोल्ड आतिशबाजी फाउंटेन', included: true, pricePerDay: 0 },
      { id: 'chhatar-mashal', nameEn: 'Royal Chhatar & Mashal', nameHi: 'शाही छतर व मशाल', included: false, pricePerDay: 4000 },
      { id: 'nashik-squad', nameEn: 'Nashik Dhol Squad (6)', nameHi: 'नाशिक ढोल स्क्वाड (6)', included: false, pricePerDay: 5500 },
      { id: 'bagpiper-guard', nameEn: 'Bagpiper Honor Guard', nameHi: 'बैगपाइपर ऑनर गार्ड', included: false, pricePerDay: 6500 },
    ],
  },
  'band-orchestra': {
    packageId: 'band-orchestra',
    defaultMembers: 8,
    minMembers: 5,
    maxMembers: 20,
    perMemberRate: 4500,
    instruments: [
      { id: 'lead-vocals', nameEn: 'Lead Vocalists', nameHi: 'मुख्य गायक कलाकार', included: true, pricePerDay: 0 },
      { id: 'guitar', nameEn: 'Acoustic & Lead Guitar', nameHi: 'गिटार', included: true, pricePerDay: 0 },
      { id: 'keys', nameEn: 'Keyboard / Synth', nameHi: 'कीबोर्ड / सिंथ', included: true, pricePerDay: 0 },
      { id: 'drums-perc', nameEn: 'Drums & Percussion', nameHi: 'ड्रम व पर्कशन', included: true, pricePerDay: 0 },
      { id: 'violin-flute', nameEn: 'Live Flute / Violin Soloist', nameHi: 'बांसुरी / वायलिन कलाकार', included: false, pricePerDay: 5500 },
      { id: 'sax', nameEn: 'Live Saxophone', nameHi: 'लाइव सैक्सोफोन', included: false, pricePerDay: 6000 },
      { id: 'sufi-chorus', nameEn: 'Sufi / Qawwali Chorus', nameHi: 'सूफी / कव्वाली कोरस', included: false, pricePerDay: 8500 },
    ],
  },
};

export const DEFAULT_CUSTOM_BAND_CONFIG: BandConfig = {
  packageId: 'custom-band',
  defaultMembers: 6,
  minMembers: 2,
  maxMembers: 30,
  perMemberRate: 1200,
  instruments: [
    { id: 'dhol', nameEn: 'Traditional Dhol', nameHi: 'पारंपरिक ढोल', included: true, pricePerDay: 0 },
    { id: 'tasha', nameEn: 'Tasha Drum', nameHi: 'ताशा ड्रम', included: true, pricePerDay: 0 },
    { id: 'trumpet', nameEn: 'Brass Trumpet', nameHi: 'पीतल ट्रम्पेट', included: false, pricePerDay: 1200 },
    { id: 'clarinet', nameEn: 'Clarinet', nameHi: 'क्लैरिनेट', included: false, pricePerDay: 1200 },
    { id: 'shehnai', nameEn: 'Shehnai', nameHi: 'शहनाई', included: false, pricePerDay: 2000 },
    { id: 'bagpipe', nameEn: 'Bagpipe', nameHi: 'बैगपाइपर', included: false, pricePerDay: 2200 },
    { id: 'led-lights', nameEn: 'LED Road Lights', nameHi: 'LED रोड लाइट्स', included: false, pricePerDay: 2500 },
  ],
};

export function getBandConfig(packageId: string): BandConfig {
  return BAND_CONFIGS[packageId] || DEFAULT_CUSTOM_BAND_CONFIG;
}

export function getDefaultInstrumentIds(config: BandConfig): string[] {
  return config.instruments.filter((inst) => inst.included).map((inst) => inst.id);
}

export function calculateBandAdjustment(
  config: BandConfig,
  memberCount: number,
  selectedInstrumentIds: string[]
): {
  memberDeltaAmount: number;
  instrumentAddOnAmount: number;
  totalAdjustment: number;
} {
  const memberDiff = memberCount - config.defaultMembers;
  const memberDeltaAmount = memberDiff * config.perMemberRate;
  const instrumentAddOnAmount = config.instruments
    .filter((inst) => !inst.included && selectedInstrumentIds.includes(inst.id))
    .reduce((sum, inst) => sum + inst.pricePerDay, 0);
  return {
    memberDeltaAmount,
    instrumentAddOnAmount,
    totalAdjustment: memberDeltaAmount + instrumentAddOnAmount,
  };
}
