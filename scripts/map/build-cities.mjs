// Builds the city list for "Where's Blueberry?" (src/map/data/cities.json).
//
//   npm run map:cities                 downloads the Natural Earth files
//   npm run map:cities -- <folder>     reads them from a folder instead
//
// Source: Natural Earth 1:50m "populated places (simple)" and "admin 0 countries"
// (public domain), from the official Natural Earth repository on GitHub. The
// coordinates come straight from that file; nothing here is typed by hand except
// a few display names (English spellings) and the fame tiers' rules.
//
// Fame tier (how well known the city is to an American, used for difficulty):
//   1  world cities: Natural Earth's "worldcity" flag or its top scale rank
//   2  national capitals over a million people, very big or prominent cities, large US and
//      Canadian cities, and a hand-picked list of famous places (EXTRAS)
//   3  smaller national capitals, big cities that are less known abroad, and a few
//      famous but remote places
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const OUT = resolve(root, 'src/map/data/cities.json');
const BASE = 'https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/';
const PLACES = 'ne_50m_populated_places_simple.geojson';
const COUNTRIES = 'ne_50m_admin_0_countries.geojson';

async function load(name) {
  const folder = process.argv[2];
  if (folder) return JSON.parse(readFileSync(join(folder, name), 'utf8'));
  const response = await fetch(BASE + name);
  if (!response.ok) throw new Error(`Download failed for ${name}: ${response.status}`);
  return response.json();
}

/** Natural Earth subregion to the Game's world region, used to spread a Level across the map. */
const REGION_OF_SUBREGION = {
  'Northern America': 'north-america',
  'Central America': 'north-america',
  Caribbean: 'north-america',
  'South America': 'south-america',
  'Northern Europe': 'europe',
  'Western Europe': 'europe',
  'Southern Europe': 'europe',
  'Eastern Europe': 'europe',
  'Northern Africa': 'africa',
  'Western Africa': 'africa',
  'Middle Africa': 'africa',
  'Eastern Africa': 'africa',
  'Southern Africa': 'africa',
  'Western Asia': 'west-asia',
  'Central Asia': 'west-asia',
  'Southern Asia': 'west-asia',
  'Eastern Asia': 'east-asia',
  'South-Eastern Asia': 'east-asia',
  'Australia and New Zealand': 'oceania',
  Melanesia: 'oceania',
  Micronesia: 'oceania',
  Polynesia: 'oceania',
};
/** Countries missing from the 50m country file. */
const REGION_OF_COUNTRY = { SSD: 'africa' };

/** English spellings for a few city names, and one fix (Natural Earth spells Shenyang "Shenyeng"). */
const CITY_NAMES = {
  København: 'Copenhagen',
  'Ōsaka': 'Osaka',
  'Ürümqi': 'Urumqi',
  Shenyeng: 'Shenyang',
  'Québec': 'Quebec City',
  'İzmir': 'Izmir',
  Xian: "Xi'an",
};
/** Shorter or more familiar country names for the question. */
const COUNTRY_NAMES = {
  'United States of America': 'United States',
  'Congo (Kinshasa)': 'DR Congo',
  'Congo (Brazzaville)': 'Republic of the Congo',
  'Hong Kong S.A.R.': 'China',
  'Macau S.A.R': 'China',
  eSwatini: 'Eswatini',
  'Federated States of Micronesia': 'Micronesia',
  'The Bahamas': 'Bahamas',
  'Republic of Serbia': 'Serbia',
  'United Republic of Tanzania': 'Tanzania',
};

const clean = (text) => text.replace(/\s+/g, ' ').trim();
const slug = (text) =>
  text
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

const CAPITAL = 'Admin-0 capital';
const PLACE_KINDS = new Set([
  CAPITAL,
  'Admin-0 capital alt',
  'Admin-0 region capital',
  'Admin-1 capital',
  'Admin-1 region capital',
  'Populated place',
]);

/**
 * Well-known places below the general cut, chosen by name and country code (the
 * coordinates still come from Natural Earth), with the tier each one gets. Many are
 * there so smaller regions such as Oceania have enough cities to choose from.
 */
const EXTRAS = {
  'Las Vegas|US': 2, 'Orlando|US': 2, 'Nashville|US': 2, 'Austin|US': 2, 'Portland|US': 2,
  'Salt Lake City|US': 2, 'Baltimore|US': 2, 'Pittsburgh|US': 2, 'Cleveland|US': 2, 'Kansas City|US': 2,
  'Fairbanks|US': 3, 'Juneau|US': 3,
  'Ottawa|CA': 2, 'Calgary|CA': 2, 'Québec|CA': 2, 'Halifax|CA': 3, 'Nuuk|GL': 3,
  'Cancún|MX': 2, 'Cusco|PE': 2, 'Iquitos|PE': 3, 'Manaus|BR': 2, 'Cartagena|CO': 2, 'Mendoza|AR': 3,
  'Punta Arenas|CL': 3, 'Valparaíso|CL': 3,
  'Venice|IT': 2, 'Florence|IT': 2, 'Edinburgh|GB': 2, 'Manchester|GB': 2, 'Belfast|GB': 3, 'Cardiff|GB': 3,
  'Lyon|FR': 2, 'Marseille|FR': 2, 'Bordeaux|FR': 3, 'Seville|ES': 2, 'Kraków|PL': 2, 'Reykjavík|IS': 2,
  'Thessaloniki|GR': 3, 'Tromsø|NO': 3, 'İzmir|TR': 3,
  'Marrakesh|MA': 2, 'Fez|MA': 3, 'Luxor|EG': 2, 'Aswan|EG': 3, 'Timbuktu|ML': 3, 'Zanzibar|TZ': 3,
  'Jerusalem|IL': 2, 'Tel Aviv|IL': 2, 'Doha|QA': 2, 'Abu Dhabi|AE': 2, 'Agra|IN': 2, 'Varanasi|IN': 3,
  'Kathmandu|NP': 2, 'Lhasa|CN': 3,
  'Kyoto|JP': 2, 'Nagoya|JP': 3, 'Fukuoka|JP': 3, 'Naha|JP': 3, 'Busan|KR': 2, 'Chiang Mai|TH': 3,
  'Siem Reap|KH': 3,
  'Brisbane|AU': 2, 'Adelaide|AU': 2, 'Canberra|AU': 2, 'Hobart|AU': 3, 'Darwin|AU': 3, 'Cairns|AU': 3,
  'Alice Springs|AU': 3, 'Wellington|NZ': 2, 'Christchurch|NZ': 3,
};

/** Fewer people than this and a place is skipped (it keeps Vatican City from sitting on Rome). */
const MIN_POPULATION = 10_000;

function tierFor(p) {
  const extra = EXTRAS[`${clean(p.name)}|${p.iso_a2}`];
  if (extra) return extra;
  if (p.pop_max < MIN_POPULATION || p.featurecla === 'Admin-0 capital alt') return null;
  if (p.worldcity > 0 || p.scalerank === 0) return 1;
  const capital = p.featurecla === CAPITAL;
  const northAmerican = p.adm0_a3 === 'USA' || p.adm0_a3 === 'CAN';
  if (northAmerican && p.scalerank <= 2) return 2;
  if (capital && p.pop_max >= 1_000_000) return 2;
  if (!capital && (p.scalerank <= 1 || (p.scalerank === 2 && p.pop_max >= 5_000_000))) return 2;
  if (capital && p.pop_max >= 100_000) return 3;
  if (p.scalerank <= 2 && p.pop_max >= 1_500_000) return 3;
  if (p.pop_max >= 4_000_000) return 3;
  return null;
}

const [places, countries] = await Promise.all([load(PLACES), load(COUNTRIES)]);
const regionOfA3 = new Map(
  countries.features.map((f) => [f.properties.ADM0_A3, REGION_OF_SUBREGION[f.properties.SUBREGION]]),
);

const cities = [];
const seen = new Set();
for (const { properties: p } of places.features) {
  if (!PLACE_KINDS.has(p.featurecla)) continue;
  const tier = tierFor(p);
  if (tier === null) continue;
  const region = REGION_OF_COUNTRY[p.adm0_a3] ?? regionOfA3.get(p.adm0_a3);
  if (!region) continue;
  const rawName = clean(p.name);
  const name = CITY_NAMES[rawName] ?? rawName;
  const country = COUNTRY_NAMES[clean(p.adm0name)] ?? clean(p.adm0name);
  let id = slug(`${name}-${p.iso_a2}`);
  if (seen.has(id)) id = slug(`${name}-${p.adm1name}-${p.iso_a2}`);
  if (seen.has(id)) throw new Error(`Duplicate city id ${id}`);
  seen.add(id);
  cities.push({
    id,
    name,
    country,
    lat: Math.round(p.latitude * 1e4) / 1e4,
    lon: Math.round(p.longitude * 1e4) / 1e4,
    tier,
    region,
  });
}
cities.sort((a, b) => a.id.localeCompare(b.id));

const found = new Set(places.features.map(({ properties: p }) => `${clean(p.name)}|${p.iso_a2}`));
const missing = Object.keys(EXTRAS).filter((key) => !found.has(key));
if (missing.length > 0) throw new Error(`Extras not found in Natural Earth: ${missing.join(', ')}`);

writeFileSync(OUT, JSON.stringify(cities, null, 0).replace(/\},\{/g, '},\n{') + '\n');
const count = (key, value) => cities.filter((c) => c[key] === value).length;
console.log(`Wrote ${OUT}: ${cities.length} cities`);
console.log('tiers', [1, 2, 3].map((t) => `${t}: ${count('tier', t)}`).join(', '));
console.log('regions', [...new Set(cities.map((c) => c.region))].map((r) => `${r}: ${count('region', r)}`).join(', '));
