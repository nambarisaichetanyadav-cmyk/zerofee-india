import type { Opportunity } from '../types';

function toIcsUtc(date: Date): string {
  return date.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
}

function escapeIcs(text: string): string {
  return text
    .replace(/\\/g, '\\\\')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,')
    .replace(/\r?\n/g, '\\n');
}

export function buildGoogleCalendarUrl(opp: Opportunity): string | null {
  const iso = opp.deadlineIso || opp.startsAtIso;
  if (!iso) return null;
  const start = new Date(iso);
  if (Number.isNaN(start.getTime())) return null;
  const end = new Date(start.getTime() + 60 * 60 * 1000);
  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: `[ZeroFee] ${opp.title}`,
    dates: `${toIcsUtc(start)}/${toIcsUtc(end)}`,
    details: `${opp.description}\n\nVerified ₹0 entry fee.\nOfficial link: ${opp.url}`,
    location: opp.location,
  });
  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}

export function downloadIcsFile(opp: Opportunity): boolean {
  const iso = opp.deadlineIso || opp.startsAtIso;
  if (!iso) return false;
  const start = new Date(iso);
  if (Number.isNaN(start.getTime())) return false;
  const end = new Date(start.getTime() + 60 * 60 * 1000);

  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//ZeroFee India//Opportunity Hub//EN',
    'CALSCALE:GREGORIAN',
    'BEGIN:VEVENT',
    `UID:${opp.id}@zerofee-india.vercel.app`,
    `DTSTAMP:${toIcsUtc(new Date())}`,
    `DTSTART:${toIcsUtc(start)}`,
    `DTEND:${toIcsUtc(end)}`,
    `SUMMARY:${escapeIcs(`[ZeroFee] ${opp.title}`)}`,
    `DESCRIPTION:${escapeIcs(`Verified ₹0 entry fee. Register: ${opp.url}\n\n${opp.description}`)}`,
    `LOCATION:${escapeIcs(opp.location)}`,
    `URL:${opp.url}`,
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n');

  const blob = new Blob([lines], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${opp.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 48)}.ics`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  return true;
}

export function buildWhatsAppShareUrl(opp: Opportunity, findTeammates = false): string {
  const intro = findTeammates
    ? `Anyone interested in teaming up for this FREE ${opp.category}?`
    : `Check out this FREE ₹0 ${opp.category} on ZeroFee:`;
  const parts = [
    intro,
    '',
    `*${opp.title}*`,
    `Organizer: ${opp.organizer}`,
    `Format: ${opp.location}`,
    `Deadline: ${opp.deadlineLabel}`,
    opp.teamSizeLabel ? `Team size: ${opp.teamSizeLabel}` : null,
    `Entry fee: ₹0 (Free)`,
    '',
    `Official link: ${opp.url}`,
  ].filter((x) => x !== null);
  return `https://wa.me/?text=${encodeURIComponent(parts.join('\n'))}`;
}

export function buildSubmitIssueUrl(form: {
  title: string;
  organizer: string;
  category: string;
  mode: string;
  city: string;
  url: string;
  deadline: string;
  notes: string;
}): string {
  const title = `[Free Listing] ${form.title}`;
  const body = [
    `### Verified ₹0 Free Student Opportunity Submission`,
    `- **Title:** ${form.title}`,
    `- **Organizer:** ${form.organizer}`,
    `- **Category:** ${form.category}`,
    `- **Mode:** ${form.mode}`,
    `- **City / Location:** ${form.city || 'Online (Pan-India)'}`,
    `- **Official Registration URL:** ${form.url}`,
    `- **Deadline:** ${form.deadline || 'TBD'}`,
    `- **Entry Fee Confirmed:** ₹0 (Free)`,
    form.notes ? `\n**Notes:**\n${form.notes}` : '',
  ]
    .filter(Boolean)
    .join('\n');
  return `https://github.com/nambarisaichetanyadav-cmyk/zerofee-india/issues/new?title=${encodeURIComponent(title)}&body=${encodeURIComponent(body)}`;
}

// Major Indian student/tech hub coordinates for client-side "Near Me" sorting
const CITY_COORDS: Record<string, [number, number]> = {
  bengaluru: [12.9716, 77.5946],
  bangalore: [12.9716, 77.5946],
  chennai: [13.0827, 80.2707],
  hyderabad: [17.385, 78.4867],
  pune: [18.5204, 73.8567],
  mumbai: [19.076, 72.8777],
  delhi: [28.6139, 77.209],
  'new delhi': [28.6139, 77.209],
  noida: [28.5355, 77.391],
  gurugram: [28.4595, 77.0266],
  gurgaon: [28.4595, 77.0266],
  kolkata: [22.5726, 88.3639],
  ahmedabad: [23.0225, 72.5714],
  jaipur: [26.9124, 75.7873],
  kochi: [9.9312, 76.2673],
  coimbatore: [11.0168, 76.9558],
  chandigarh: [30.7333, 76.7794],
  indore: [22.7196, 75.8577],
  bhopal: [23.2599, 77.4126],
  lucknow: [26.8467, 80.9462],
  nagpur: [21.1458, 79.0882],
  bhubaneswar: [20.2961, 85.8245],
  thiruvananthapuram: [8.5241, 76.9366],
  patiala: [30.3398, 76.3869],
  rajpura: [30.4839, 76.594],
  vellore: [12.9165, 79.1325],
  visakhapatnam: [17.6868, 83.2185],
  vijayawada: [16.5062, 80.648],
  mysuru: [12.2958, 76.6394],
  surat: [21.1702, 72.8311],
  kota: [25.2138, 75.8648],
  goa: [15.2993, 74.124],
  panaji: [15.4909, 73.8278],
  guwahati: [26.1445, 91.7362],
  raipur: [21.2514, 81.6296],
  dehradun: [30.3165, 78.0322],
  kanpur: [26.4499, 80.3319],
  tirupati: [13.6288, 79.4192],
  tiruchirappalli: [10.7905, 78.7047],
  roorkee: [29.8543, 77.888],
  kharagpur: [22.346, 87.232],
  varanasi: [25.3176, 82.9739],
  madurai: [9.9252, 78.1198],
  manipal: [13.3525, 74.7928],
  pilani: [28.367, 75.604],
  warangal: [17.9689, 79.5941],
  guntur: [16.3067, 80.4365],
  ghaziabad: [28.6692, 77.4538],
  faridabad: [28.4089, 77.3178],
  thane: [19.2183, 72.9781],
  'navi mumbai': [19.033, 73.0297],
  gandhinagar: [23.2156, 72.6369],
  vadodara: [22.3072, 73.1812],
  patna: [25.5941, 85.1376],
  ranchi: [23.3441, 85.3096],
  amravati: [20.932, 77.7523],
  mathura: [27.4924, 77.6737],
  jalandhar: [31.326, 75.5762],
  ludhiana: [30.901, 75.8573],
};

export function getCityCoords(city: string | null): [number, number] | null {
  if (!city) return null;
  const key = city.trim().toLowerCase();
  if (CITY_COORDS[key]) return CITY_COORDS[key];
  for (const [name, coords] of Object.entries(CITY_COORDS)) {
    if (key.includes(name)) return coords;
  }
  return null;
}

export function haversineKm(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) ** 2;
  return Math.round(R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)));
}

export function formatPrizePoolInr(totalInr: number): string {
  if (totalInr >= 10000000) return `₹${(totalInr / 10000000).toFixed(1)} Cr`;
  if (totalInr >= 100000) return `₹${(totalInr / 100000).toFixed(1)} L`;
  if (totalInr >= 1000) return `₹${Math.round(totalInr / 1000)}k`;
  return `₹${Math.round(totalInr)}`;
}
