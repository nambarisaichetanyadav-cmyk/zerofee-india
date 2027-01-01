import type { Destination } from '../types/hackstation';

export interface GeoPoint {
  lat: number;
  lon: number;
  label: string;
  source: 'gps' | 'city';
}

export interface NearbyMatch {
  destination: Destination;
  distanceKm: number;
  cityLabel: string;
}

const STORAGE_KEY = 'hackstation_user_location_v1';

// Major Indian cities, tech hubs, and college towns (lat, lon)
const CITY_COORDS: Record<string, [number, number]> = {
  // Metros & NCR
  delhi: [28.6139, 77.209],
  'new delhi': [28.6139, 77.209],
  noida: [28.5355, 77.391],
  'greater noida': [28.4744, 77.504],
  gurgaon: [28.4595, 77.0266],
  gurugram: [28.4595, 77.0266],
  ghaziabad: [28.6692, 77.4538],
  faridabad: [28.4089, 77.3178],
  sonipat: [28.9931, 77.0151],
  mumbai: [19.076, 72.8777],
  'navi mumbai': [19.033, 73.0297],
  thane: [19.2183, 72.9781],
  kalyan: [19.2403, 73.1305],
  pune: [18.5204, 73.8567],
  khadki: [18.5625, 73.8384],
  'pimpri-chinchwad': [18.6298, 73.7997],
  pimpri: [18.6298, 73.7997],
  bangalore: [12.9716, 77.5946],
  bengaluru: [12.9716, 77.5946],
  chennai: [13.0827, 80.2707],
  hyderabad: [17.385, 78.4867],
  secunderabad: [17.4399, 78.4983],
  kolkata: [22.5726, 88.3639],
  howrah: [22.5958, 88.2636],

  // Tier 1/2 & Major Student Hubs
  ahmedabad: [23.0225, 72.5714],
  gandhinagar: [23.2156, 72.6369],
  surat: [21.1702, 72.8311],
  vadodara: [22.3072, 73.1812],
  rajkot: [22.3039, 70.8022],
  jaipur: [26.9124, 75.7873],
  jodhpur: [26.2389, 73.0243],
  udaipur: [24.5854, 73.7125],
  kota: [25.2138, 75.8648],
  pilani: [28.367, 75.6041],
  ajmer: [26.4499, 74.6399],
  chandigarh: [30.7333, 76.7794],
  mohali: [30.7046, 76.7179],
  panchkula: [30.6942, 76.8606],
  rajpura: [30.4785, 76.5943],
  patiala: [30.3398, 76.3869],
  ludhiana: [30.901, 75.8573],
  amritsar: [31.634, 74.8723],
  jalandhar: [31.326, 75.5762],
  lucknow: [26.8467, 80.9462],
  kanpur: [26.4499, 80.3319],
  varanasi: [25.3176, 82.9739],
  prayagraj: [25.4358, 81.8463],
  allahabad: [25.4358, 81.8463],
  agra: [27.1767, 78.0081],
  roorkee: [29.8543, 77.888],
  dehradun: [30.3165, 78.0322],
  bhopal: [23.2599, 77.4126],
  indore: [22.7196, 75.8577],
  ujjain: [23.1765, 75.7885],
  gwalior: [26.2183, 78.1828],
  jabalpur: [23.1815, 79.9864],
  nagpur: [21.1458, 79.0882],
  nashik: [19.9975, 73.7898],
  aurangabad: [19.8762, 75.3433],
  sambhajinagar: [19.8762, 75.3433],
  kolhapur: [16.705, 74.2433],
  solapur: [17.6599, 75.9064],

  // South India
  coimbatore: [11.0168, 76.9558],
  madurai: [9.9252, 78.1198],
  salem: [11.6643, 78.146],
  trichy: [10.7905, 78.7047],
  tiruchirappalli: [10.7905, 78.7047],
  vellore: [12.9165, 79.1325],
  erode: [11.341, 77.7172],
  kanchipuram: [12.8342, 79.7036],
  tirupati: [13.6288, 79.4192],
  visakhapatnam: [17.6868, 83.2185],
  vizag: [17.6868, 83.2185],
  vijayawada: [16.5062, 80.648],
  guntur: [16.3067, 80.4365],
  warangal: [17.9689, 79.5941],
  mysore: [12.2958, 76.6394],
  mysuru: [12.2958, 76.6394],
  mangalore: [12.9141, 74.856],
  mangaluru: [12.9141, 74.856],
  manipal: [13.3525, 74.7928],
  dharwad: [15.4589, 75.0078],
  hubli: [15.3647, 75.124],
  belgaum: [15.8497, 74.4977],
  kochi: [9.9312, 76.2673],
  cochin: [9.9312, 76.2673],
  ernakulam: [9.9816, 76.2999],
  thiruvananthapuram: [8.5241, 76.9366],
  trivandrum: [8.5241, 76.9366],
  kozhikode: [11.2588, 75.7804],
  thrissur: [10.5276, 76.2144],
  kottayam: [9.5916, 76.5222],
  goa: [15.2993, 74.124],
  panaji: [15.4909, 73.8278],
  margao: [15.2832, 73.9862],
  'south goa': [15.2832, 73.9862],
  'north goa': [15.5889, 73.8165],
  puducherry: [11.9416, 79.8083],
  pondicherry: [11.9416, 79.8083],

  // East, North-East & Hills
  bhubaneswar: [20.2961, 85.8245],
  cuttack: [20.4625, 85.883],
  rourkela: [22.2604, 84.8536],
  patna: [25.5941, 85.1376],
  bhagalpur: [25.2425, 86.9842],
  ranchi: [23.3441, 85.3096],
  jamshedpur: [22.8046, 86.2029],
  raipur: [21.2514, 81.6296],
  guwahati: [26.1445, 91.7362],
  shillong: [25.5788, 91.8933],
  silchar: [24.8333, 92.7789],
  kharagpur: [22.346, 87.232],
  durgapur: [23.5204, 87.3119],
  siliguri: [26.7271, 88.3953],
  una: [31.4685, 76.2708],
  hamirpur: [31.6862, 76.5213],
  shimla: [31.1048, 77.1734],
  mandi: [31.7087, 76.932],
  jammu: [32.7266, 74.857],
  srinagar: [34.0837, 74.7973],
};

// Display names for the quick picker (unique major hubs)
export const QUICK_CITIES: string[] = [
  'Delhi',
  'Mumbai',
  'Bangalore',
  'Pune',
  'Chennai',
  'Hyderabad',
  'Jaipur',
  'Kolkata',
  'Ahmedabad',
  'Chandigarh',
  'Indore',
  'Bhopal',
  'Kochi',
  'Thiruvananthapuram',
  'Madurai',
  'Coimbatore',
  'Lucknow',
  'Bhubaneswar',
  'Nagpur',
  'Guwahati',
];

function normalizeCityKey(raw: string): string {
  return raw
    .toLowerCase()
    .replace(/,.*$/, '')
    .replace(/\([^)]*\)/g, '')
    .replace(/[^a-z\s-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function resolveCityCoords(raw: string | null | undefined): [number, number] | null {
  if (!raw) return null;
  const cleaned = normalizeCityKey(raw);
  if (!cleaned || cleaned === 'online' || cleaned === 'remote' || cleaned === 'india' || cleaned === 'anywhere') {
    return null;
  }
  if (CITY_COORDS[cleaned]) return CITY_COORDS[cleaned];

  // Partial word match for labels like "VIT Chennai" or "IIT Delhi Campus"
  for (const key of Object.keys(CITY_COORDS)) {
    if (key.length < 3) continue;
    const regex = new RegExp(`\\b${key.replace(/-/g, '\\-')}\\b`, 'i');
    if (regex.test(raw)) return CITY_COORDS[key];
  }
  return null;
}

export function haversineKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export function findNearestCityName(lat: number, lon: number): string {
  let best = 'India';
  let bestDist = Infinity;
  for (const [key, [clat, clon]] of Object.entries(CITY_COORDS)) {
    // Skip duplicate spelling aliases for cleaner display
    if (key === 'bangalore' || key === 'bombay' || key === 'gurugram' || key === 'trivandrum' || key === 'allahabad' || key === 'cochin' || key === 'pondicherry' || key === 'mysore' || key === 'mangalore' || key === 'trichy' || key === 'vizag') {
      continue;
    }
    const d = haversineKm(lat, lon, clat, clon);
    if (d < bestDist) {
      bestDist = d;
      best = key
        .split(' ')
        .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
        .join(' ');
    }
  }
  return best;
}

export function makeCityLocation(cityName: string): GeoPoint | null {
  const coords = resolveCityCoords(cityName);
  if (!coords) return null;
  return {
    lat: coords[0],
    lon: coords[1],
    label: cityName,
    source: 'city',
  };
}

export function loadSavedLocation(): GeoPoint | null {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as GeoPoint;
    if (typeof parsed?.lat === 'number' && typeof parsed?.lon === 'number' && parsed?.label) {
      return parsed;
    }
    return null;
  } catch {
    return null;
  }
}

export function saveLocation(loc: GeoPoint | null): void {
  try {
    if (!loc) window.localStorage.removeItem(STORAGE_KEY);
    else window.localStorage.setItem(STORAGE_KEY, JSON.stringify(loc));
  } catch {
    // Ignore storage quota errors
  }
}

export function requestBrowserLocation(): Promise<GeoPoint> {
  return new Promise((resolve, reject) => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      reject(new Error('Location access is not supported in this browser. Pick your city manually.'));
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const { latitude, longitude } = pos.coords;
        const label = findNearestCityName(latitude, longitude);
        const pt: GeoPoint = { lat: latitude, lon: longitude, label, source: 'gps' };
        saveLocation(pt);
        resolve(pt);
      },
      (err) => {
        if (err.code === err.PERMISSION_DENIED) {
          reject(new Error('Location permission denied. Pick your city from the dropdown instead.'));
        } else {
          reject(new Error('Could not detect GPS location. Pick your city manually.'));
        }
      },
      { enableHighAccuracy: false, timeout: 8000, maximumAge: 600000 }
    );
  });
}

export function findNearbyDestinations(
  destinations: Destination[],
  userLoc: GeoPoint,
  radiusKm: number
): NearbyMatch[] {
  const results: NearbyMatch[] = [];
  for (const d of destinations) {
    if (d.mode === 'online' || !d.isFree || !d.isOpen) continue;
    const coords = resolveCityCoords(d.city) || resolveCityCoords(d.location);
    if (!coords) continue;
    const dist = Math.round(haversineKm(userLoc.lat, userLoc.lon, coords[0], coords[1]));
    if (dist <= radiusKm) {
      results.push({
        destination: d,
        distanceKm: dist,
        cityLabel: d.city || d.location,
      });
    }
  }
  results.sort((a, b) => a.distanceKm - b.distanceKm || b.destination.participantsCount - a.destination.participantsCount);
  return results;
}

export function formatDistanceBadge(distanceKm: number): string {
  if (distanceKm <= 25) return 'In your city';
  return `~${distanceKm} km away`;
}
