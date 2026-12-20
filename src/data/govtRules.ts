import { CITY_PRESETS, haversineKm } from './catalog';
import { Coordinates } from '../types';

export interface GovtRuleProfile {
  region: string;
  authority: string;
  djCutoffTime: string;
  festivalExtension: string;
  soundLimitDayDb: number;
  soundLimitNightDb: number;
  permits: string[];
  venueRules: string[];
  emergencyNumbers: { police: string; fire: string; ambulance: string; helpline: string };
}

const DEFAULT_INDIA_RULE: GovtRuleProfile = {
  region: 'All India (Central Rules)',
  authority: 'Noise Pollution (Regulation & Control) Rules, 2000',
  djCutoffTime: '10:00 PM',
  festivalExtension: 'Up to 12:00 AM on 15 notified days/year with prior written permission.',
  soundLimitDayDb: 55,
  soundLimitNightDb: 45,
  permits: [
    'Local Police Station NOC for loudspeaker / DJ',
    'Municipal / Traffic clearance for baraat procession',
    'Fire Safety NOC for large German hangar / AC pandal',
    'Music copyright license (PPL / IPRS) for commercial events',
  ],
  venueRules: [
    'Keep emergency fire exit lane clear (minimum 3 m)',
    'Silent DG generator placement away from seating',
    'No plastic littering; arrange wet/dry waste bins',
  ],
  emergencyNumbers: { police: '100', fire: '101', ambulance: '108', helpline: '112' },
};

const STATE_RULES: Record<string, GovtRuleProfile> = {
  Rajasthan: {
    region: 'Rajasthan',
    authority: 'Rajasthan Noise Control Act & District Administration',
    djCutoffTime: '10:00 PM',
    festivalExtension: 'Permitted till 12:00 AM only on notified festive dates with SDM/Police approval.',
    soundLimitDayDb: 55,
    soundLimitNightDb: 45,
    permits: [
      'SDM / Local Police permission for outdoor DJ & loudspeakers',
      'Traffic Police NOC for road baraat & vintage car entry',
      'Fire Department safety check for German hangar / enclosed tent',
      'RSPCB compliance for generator exhaust & noise',
    ],
    venueRules: [
      'Avoid blocking public roads during peak traffic hours',
      'Maintain minimum 100 m quiet zone near hospitals & schools',
      'Verify fire extinguishers inside cooking & stage area',
    ],
    emergencyNumbers: { police: '100', fire: '101', ambulance: '108', helpline: '112' },
  },
  'Delhi NCR': {
    region: 'Delhi NCR',
    authority: 'DPCC & Delhi Police Licensing Guidelines',
    djCutoffTime: '10:00 PM',
    festivalExtension: 'Strict 10:00 PM cutoff; extension only on designated govt-notified days.',
    soundLimitDayDb: 55,
    soundLimitNightDb: 45,
    permits: [
      'Delhi Police loudspeaker & event permission',
      'MCD / DDA / Farmhouse event approval',
      'Fire Safety Certificate for pandal above 500 sq. m',
      'CPCB/DPCC compliant silent DG set (no banned fuel)',
    ],
    venueRules: [
      'No open firecrackers banned under GRAP pollution orders',
      'Designated valet parking required for banquet/garden events',
      'Zero DJ/band sound after 10:00 PM in residential zones',
    ],
    emergencyNumbers: { police: '100', fire: '101', ambulance: '102', helpline: '112' },
  },
  Maharashtra: {
    region: 'Maharashtra',
    authority: 'Maharashtra Police Act & MPCB Guidelines',
    djCutoffTime: '10:00 PM',
    festivalExtension: 'Extended up to 12:00 AM on selected state-notified festival nights.',
    soundLimitDayDb: 55,
    soundLimitNightDb: 45,
    permits: [
      'Local Police Station loudspeaker / Nashik Dhol / band NOC',
      'Municipal Corporation ground/lawn booking approval',
      'Fire Brigade clearance for enclosed stage/dome',
      'PPL / Novex music license for commercial venues',
    ],
    venueRules: [
      'Respect hospital & school silence zones (strictly 40–50 dB)',
      'Road procession route map must be shared with Traffic Police',
      'Keep clear access for fire tender & ambulance',
    ],
    emergencyNumbers: { police: '100', fire: '101', ambulance: '108', helpline: '112' },
  },
  Gujarat: {
    region: 'Gujarat',
    authority: 'Gujarat Police Act & GPCB Noise Guidelines',
    djCutoffTime: '10:00 PM',
    festivalExtension: 'Navratri / notified festivals allow extended time per district order.',
    soundLimitDayDb: 55,
    soundLimitNightDb: 45,
    permits: [
      'District Police permission for DJ/sound & garba/baraat',
      'Municipal fire safety NOC for large party plots & domes',
      'Food safety hygiene check for large wedding catering',
      'Plot/Garden electrical load clearance',
    ],
    venueRules: [
      'No alcohol service (Gujarat Prohibition Act strictly enforced)',
      'Keep exits illuminated inside AC domes and halls',
      'Stop open loudspeaker sound strictly by 10:00 PM',
    ],
    emergencyNumbers: { police: '100', fire: '101', ambulance: '108', helpline: '112' },
  },
  'Tamil Nadu': {
    region: 'Tamil Nadu',
    authority: 'TNPCB & Tamil Nadu Police Event Rules',
    djCutoffTime: '10:00 PM',
    festivalExtension: 'Written permission required from Commissioner/SP for any relaxation.',
    soundLimitDayDb: 55,
    soundLimitNightDb: 45,
    permits: [
      'Local Police NOC for cone speakers / outdoor band',
      'Corporation approval for roadside welcome arches',
      'Fire & Rescue inspection for large mandapam/halls',
    ],
    venueRules: [
      'Single-use plastic strictly banned at wedding venues',
      'Do not obstruct footpaths with arches or banners',
      'Keep decibel meter below residential limit after 10 PM',
    ],
    emergencyNumbers: { police: '100', fire: '101', ambulance: '108', helpline: '112' },
  },
  Karnataka: {
    region: 'Karnataka',
    authority: 'KSPCB & Bengaluru/State Police Guidelines',
    djCutoffTime: '10:00 PM',
    festivalExtension: 'Indoor acoustic venues must keep doors closed and meet dB caps.',
    soundLimitDayDb: 55,
    soundLimitNightDb: 45,
    permits: [
      'Local Police permission for outdoor music / procession',
      'BBMP / Municipal event clearance for public parks/streets',
      'Fire NOC for multi-tier stage & enclosed hangar',
    ],
    venueRules: [
      'Strict 10:00 PM outdoor loudspeaker cutoff',
      'Mandatory waste segregation for large weddings & hotels',
      'Proper earthing required for LED walls & stage trusses',
    ],
    emergencyNumbers: { police: '100', fire: '101', ambulance: '108', helpline: '112' },
  },
  Telangana: {
    region: 'Telangana',
    authority: 'Telangana Police & TSPCB Noise Rules',
    djCutoffTime: '10:00 PM',
    festivalExtension: 'Baraat/band permission must specify route and closing hour.',
    soundLimitDayDb: 55,
    soundLimitNightDb: 45,
    permits: [
      'Police Station permission for DJ, sound & procession',
      'GHMC / Municipal safety & sanitation compliance',
      'Fire safety equipment required inside function halls',
    ],
    venueRules: [
      'Avoid laser beams aimed at roads or nearby buildings',
      'Keep fire extinguishers near kitchen and power panels',
      'Follow residential silence hours strictly after 10 PM',
    ],
    emergencyNumbers: { police: '100', fire: '101', ambulance: '108', helpline: '112' },
  },
  'West Bengal': {
    region: 'West Bengal',
    authority: 'WBPCB & West Bengal Police Guidelines',
    djCutoffTime: '10:00 PM',
    festivalExtension: 'State notifies specific extension dates during major festivals.',
    soundLimitDayDb: 55,
    soundLimitNightDb: 45,
    permits: [
      'Police Station loudspeaker & sound limiter compliance',
      'Municipal / Panchayat NOC for road-side pandal',
      'Fire Brigade clearance for fabric-draped large pandals',
    ],
    venueRules: [
      'Sound limiter fitted on outdoor sound systems',
      'Fire-retardant spray recommended on large decorative cloth',
      'No blocking narrow lanes needed by emergency vehicles',
    ],
    emergencyNumbers: { police: '100', fire: '101', ambulance: '102', helpline: '112' },
  },
  'Uttar Pradesh': {
    region: 'Uttar Pradesh',
    authority: 'UP Police & UPPCB Noise Control Rules',
    djCutoffTime: '10:00 PM',
    festivalExtension: 'Permission from District Magistrate required for special nights.',
    soundLimitDayDb: 55,
    soundLimitNightDb: 45,
    permits: [
      'DM / Local Police NOC for loudspeaker, DJ & band',
      'Nagar Nigam / Authority approval for public ground tent',
      'Fire department safety clearance for large marriage lawns',
    ],
    venueRules: [
      'Keep music volume strictly within permitted premises',
      'No celebratory gunfire or banned high-decibel crackers',
      'Parking layout required for marriage garden events',
    ],
    emergencyNumbers: { police: '112', fire: '101', ambulance: '108', helpline: '112' },
  },
  'Madhya Pradesh': {
    region: 'Madhya Pradesh',
    authority: 'MPPCB & District Administration Rules',
    djCutoffTime: '10:00 PM',
    festivalExtension: 'Strict adherence to state loudspeaker order & SDM permission.',
    soundLimitDayDb: 55,
    soundLimitNightDb: 45,
    permits: [
      'SDM / Police permission for outdoor DJ & band baja',
      'Municipal Corporation cleanliness & waste plan',
      'Fire safety NOC for closed banquet / AC dome setups',
    ],
    venueRules: [
      'Maintain clean venue waste disposal (Swachh compliance)',
      'Limit DJ speakers to approved wattage inside city limits',
      'No open flame fireworks close to tent drapery',
    ],
    emergencyNumbers: { police: '100', fire: '101', ambulance: '108', helpline: '112' },
  },
};

export function detectGovtRulesForLocation(
  label: string,
  coords: Coordinates | null
): GovtRuleProfile {
  const clean = label.trim().toLowerCase();

  if (clean) {
    const exactCity = CITY_PRESETS.find((c) => clean.includes(c.name.toLowerCase()));
    if (exactCity && STATE_RULES[exactCity.state]) {
      return STATE_RULES[exactCity.state];
    }

    for (const [stateName, profile] of Object.entries(STATE_RULES)) {
      if (clean.includes(stateName.toLowerCase())) {
        return profile;
      }
    }

    if (clean.includes('delhi') || clean.includes('noida') || clean.includes('gurgaon') || clean.includes('gurugram')) {
      return STATE_RULES['Delhi NCR'];
    }
    if (clean.includes('punjab') || clean.includes('amritsar') || clean.includes('ludhiana') || clean.includes('chandigarh')) {
      return {
        ...DEFAULT_INDIA_RULE,
        region: 'Punjab & Chandigarh',
        authority: 'PPCB & District Magistrate Noise Rules',
        permits: [
          'DSP / Police Station NOC for DJ & Punjabi dhol/baraat',
          'Municipal / Marriage Palace safety clearance',
          'Fire safety check for enclosed tent & kitchen',
        ],
      };
    }
  }

  if (coords) {
    let nearest = CITY_PRESETS[0];
    let minKm = Infinity;
    for (const city of CITY_PRESETS) {
      const d = haversineKm(coords.lat, coords.lng, city.coords.lat, city.coords.lng);
      if (d < minKm) {
        minKm = d;
        nearest = city;
      }
    }
    if (minKm <= 450 && STATE_RULES[nearest.state]) {
      return STATE_RULES[nearest.state];
    }
  }

  return DEFAULT_INDIA_RULE;
}
