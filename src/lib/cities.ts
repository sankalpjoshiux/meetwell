import { isValidTz } from "./time";

export interface City {
  label: string; // "Mumbai, India"
  name: string; // "Mumbai"
  tz: string;
}

// "City|Country|IANA zone". Several cities may share a zone.
const RAW = `
New York|USA|America/New_York
Los Angeles|USA|America/Los_Angeles
San Francisco|USA|America/Los_Angeles
Seattle|USA|America/Los_Angeles
Chicago|USA|America/Chicago
Houston|USA|America/Chicago
Denver|USA|America/Denver
Phoenix|USA|America/Phoenix
Atlanta|USA|America/New_York
Boston|USA|America/New_York
Miami|USA|America/New_York
Washington DC|USA|America/New_York
Anchorage|USA|America/Anchorage
Honolulu|USA|Pacific/Honolulu
Toronto|Canada|America/Toronto
Vancouver|Canada|America/Vancouver
Calgary|Canada|America/Edmonton
Montreal|Canada|America/Toronto
Halifax|Canada|America/Halifax
Mexico City|Mexico|America/Mexico_City
Guatemala City|Guatemala|America/Guatemala
Panama City|Panama|America/Panama
Havana|Cuba|America/Havana
Bogota|Colombia|America/Bogota
Lima|Peru|America/Lima
Santiago|Chile|America/Santiago
Buenos Aires|Argentina|America/Argentina/Buenos_Aires
Sao Paulo|Brazil|America/Sao_Paulo
Rio de Janeiro|Brazil|America/Sao_Paulo
Caracas|Venezuela|America/Caracas
Reykjavik|Iceland|Atlantic/Reykjavik
London|UK|Europe/London
Dublin|Ireland|Europe/Dublin
Lisbon|Portugal|Europe/Lisbon
Madrid|Spain|Europe/Madrid
Barcelona|Spain|Europe/Madrid
Paris|France|Europe/Paris
Brussels|Belgium|Europe/Brussels
Amsterdam|Netherlands|Europe/Amsterdam
Berlin|Germany|Europe/Berlin
Munich|Germany|Europe/Berlin
Zurich|Switzerland|Europe/Zurich
Vienna|Austria|Europe/Vienna
Rome|Italy|Europe/Rome
Milan|Italy|Europe/Rome
Copenhagen|Denmark|Europe/Copenhagen
Stockholm|Sweden|Europe/Stockholm
Oslo|Norway|Europe/Oslo
Helsinki|Finland|Europe/Helsinki
Warsaw|Poland|Europe/Warsaw
Prague|Czechia|Europe/Prague
Budapest|Hungary|Europe/Budapest
Athens|Greece|Europe/Athens
Bucharest|Romania|Europe/Bucharest
Kyiv|Ukraine|Europe/Kyiv
Istanbul|Turkey|Europe/Istanbul
Moscow|Russia|Europe/Moscow
Cairo|Egypt|Africa/Cairo
Lagos|Nigeria|Africa/Lagos
Accra|Ghana|Africa/Accra
Nairobi|Kenya|Africa/Nairobi
Addis Ababa|Ethiopia|Africa/Addis_Ababa
Johannesburg|South Africa|Africa/Johannesburg
Cape Town|South Africa|Africa/Johannesburg
Casablanca|Morocco|Africa/Casablanca
Tel Aviv|Israel|Asia/Jerusalem
Riyadh|Saudi Arabia|Asia/Riyadh
Dubai|UAE|Asia/Dubai
Doha|Qatar|Asia/Qatar
Tehran|Iran|Asia/Tehran
Karachi|Pakistan|Asia/Karachi
Delhi|India|Asia/Kolkata
Mumbai|India|Asia/Kolkata
Bengaluru|India|Asia/Kolkata
Kolkata|India|Asia/Kolkata
Kathmandu|Nepal|Asia/Kathmandu
Dhaka|Bangladesh|Asia/Dhaka
Colombo|Sri Lanka|Asia/Colombo
Yangon|Myanmar|Asia/Yangon
Bangkok|Thailand|Asia/Bangkok
Ho Chi Minh City|Vietnam|Asia/Ho_Chi_Minh
Jakarta|Indonesia|Asia/Jakarta
Singapore|Singapore|Asia/Singapore
Kuala Lumpur|Malaysia|Asia/Kuala_Lumpur
Manila|Philippines|Asia/Manila
Hong Kong|China|Asia/Hong_Kong
Shanghai|China|Asia/Shanghai
Beijing|China|Asia/Shanghai
Taipei|Taiwan|Asia/Taipei
Seoul|South Korea|Asia/Seoul
Tokyo|Japan|Asia/Tokyo
Osaka|Japan|Asia/Tokyo
Perth|Australia|Australia/Perth
Adelaide|Australia|Australia/Adelaide
Darwin|Australia|Australia/Darwin
Brisbane|Australia|Australia/Brisbane
Sydney|Australia|Australia/Sydney
Melbourne|Australia|Australia/Melbourne
Auckland|New Zealand|Pacific/Auckland
Fiji|Fiji|Pacific/Fiji
`;

const CURATED: City[] = RAW.trim()
  .split("\n")
  .map((line) => {
    const [name, country, tz] = line.split("|");
    return { label: `${name}, ${country}`, name, tz };
  })
  .filter((c) => isValidTz(c.tz));

function allZoneIds(): string[] {
  try {
    const fn = (Intl as unknown as { supportedValuesOf?: (k: string) => string[] }).supportedValuesOf;
    return fn ? fn("timeZone") : [];
  } catch {
    return [];
  }
}

/** Curated cities first, then every other IANA zone the browser knows ("Region / City"). */
function buildCities(): City[] {
  const seen = new Set(CURATED.map((c) => c.label.toLowerCase()));
  const extra: City[] = [];
  for (const tz of allZoneIds()) {
    if (!tz.includes("/") || tz.startsWith("Etc/")) continue;
    const name = tz.split("/").pop()!.replace(/_/g, " ");
    const label = `${name} (${tz.split("/")[0]})`;
    if (seen.has(label.toLowerCase())) continue;
    // Skip zones already covered by a curated city under the same name.
    if (CURATED.some((c) => c.name.toLowerCase() === name.toLowerCase())) continue;
    seen.add(label.toLowerCase());
    extra.push({ label, name, tz });
  }
  return [...CURATED, ...extra.sort((a, b) => a.label.localeCompare(b.label))];
}

export const CITIES: City[] = buildCities();

export function findCity(query: string): City | undefined {
  const q = query.trim().toLowerCase();
  if (!q) return undefined;
  return CITIES.find((c) => c.label.toLowerCase() === q);
}

/** Short place name for a zone: the first curated city on it, else the zone's last segment. */
const ALIASES: Record<string, string> = {
  "Asia/Calcutta": "Asia/Kolkata",
  "Asia/Saigon": "Asia/Ho_Chi_Minh",
  "Asia/Katmandu": "Asia/Kathmandu",
  "Asia/Rangoon": "Asia/Yangon",
  "Europe/Kiev": "Europe/Kyiv",
  "America/Buenos_Aires": "America/Argentina/Buenos_Aires",
};

export const canonicalTz = (tz: string) => ALIASES[tz] ?? tz;

export function cityName(tzId: string): string {
  const tz = canonicalTz(tzId);
  const hit = CITIES.find((c) => c.tz === tz);
  return hit ? hit.name : tz.split("/").pop()!.replace(/_/g, " ");
}
