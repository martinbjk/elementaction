/**
 * OPEN DATA — exporterar sajtens egna listor som JSON och CSV.
 *
 * Körs automatiskt före varje bygge (se "prebuild" i package.json) och
 * skriver till public/open-data/. Filerna ska INTE checkas in i git — de
 * skapas på nytt vid varje bygge, så de är alltid i takt med datan.
 *
 * Licens: CC BY 4.0 (se sidan /open-data/ och LICENSE).
 *
 * Med: event (alla fyra sektioner), inomhusskateparker, vågpooler,
 * skateshoppar och snowboardorter — listor som Elementaction själv har
 * sammanställt och kontrollerat.
 * Inte med: svenska betongparker (uppgifterna kommer från Skateparksguiden,
 * som vi inte har rätt att licensiera vidare), e-postadresser (skydd mot
 * spam-insamling) samt fälten submittedBy och source.note i eventen.
 */
import fs from 'node:fs';
import path from 'node:path';
import { verifiedIndoorSkateparks } from '../src/lib/article-embeds/skateparks/verified-indoor-skateparks-world.data';
import { verifiedWavePools } from '../src/lib/article-embeds/wavepools/verified-wave-pools-world.data';
import { SHOPS, SHOPS_UPDATED } from '../src/lib/tools/skateshops';
import { RESORTS } from '../src/lib/tools/resorts';

const SITE = 'https://elementaction.com';
const OUT = path.join(process.cwd(), 'public', 'open-data');
const EVENTS_DIR = path.join(process.cwd(), 'data', 'events');
const SECTIONS = ['surfing', 'skateboard', 'snowboard', 'inspiration'] as const;
const LICENSE = 'CC BY 4.0';
const LICENSE_URL = 'https://creativecommons.org/licenses/by/4.0/';
const ATTRIBUTION = 'Data: Elementaction (elementaction.com/open-data), CC BY 4.0';
const today = new Date().toISOString().slice(0, 10);

type Row = Record<string, string | number | boolean | null>;

/** CSV enligt RFC 4180: citattecken runt fält med komma, citattecken eller radbrytning. */
function toCsv(rows: Row[]): string {
  const first = rows[0];
  if (!first) return '';
  const cols = Object.keys(first);
  const cell = (v: Row[string] | undefined) => {
    if (v === null || v === undefined) return '';
    const s = String(v);
    return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  return '\uFEFF' + [cols.join(','), ...rows.map((r) => cols.map((c) => cell(r[c])).join(','))].join('\r\n') + '\r\n';
}

const url = (w: string | null | undefined) => (!w ? null : /^https?:\/\//.test(w) ? w : /^[\w.-]+\.[a-z]{2,}(\/.*)?$/i.test(w) ? `https://${w}` : w);

// ---------- Event ----------
const now = Date.now();
const events: Row[] = [];
for (const section of SECTIONS) {
  const dir = path.join(EVENTS_DIR, section);
  if (!fs.existsSync(dir)) continue;
  for (const f of fs.readdirSync(dir).filter((x) => x.endsWith('.json')).sort()) {
    const e = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf-8'));
    const end = Date.parse(e.endDate);
    events.push({
      id: `${section}/${e.slug}`,
      name: e.name,
      series: e.series ?? null,
      section,
      categories: (e.category ?? []).join(';'),
      level: e.level,
      startDate: e.startDate,
      endDate: e.endDate,
      timezone: e.timezone,
      status: e.statusOverride ?? (end < now ? 'past' : 'scheduled'),
      venue: e.location?.venue ?? null,
      city: e.location?.city ?? null,
      country: e.location?.country ?? null,
      countryCode: e.location?.countryCode ?? null,
      continent: e.location?.continent ?? null,
      lat: e.location?.lat ?? null,
      lng: e.location?.lng ?? null,
      description: e.description?.en ?? null,
      organizer: e.organizer ?? null,
      officialUrl: e.officialUrl ?? null,
      registrationUrl: e.registrationUrl ?? null,
      ticketsUrl: e.ticketsUrl ?? null,
      sourceUrl: e.source?.url ?? null,
      elementactionUrl: `${SITE}/en/${section}/calendar/${e.slug}/`
    });
  }
}
events.sort((a, b) => String(a.startDate).localeCompare(String(b.startDate)));

// ---------- Inomhusskateparker ----------
const indoor: Row[] = verifiedIndoorSkateparks.map((p) => ({
  id: p.id,
  name: p.name,
  city: p.city,
  country: p.country,
  region: p.region,
  location: p.location,
  address: p.addresses.join(' | ') || null,
  description: p.description,
  website: url(p.website),
  note: p.warning
}));

// ---------- Vågpooler ----------
const pools: Row[] = verifiedWavePools.map((p) => ({
  id: p.id,
  name: p.name,
  city: p.city,
  country: p.country,
  region: p.region,
  technology: p.technology,
  difficulty: p.difficulty,
  description: p.description,
  priceFrom: p.price,
  website: url(p.website),
  bookingUrl: p.bookingUrl,
  note: p.note
}));

// ---------- Skateshoppar ----------
const typeName = { indie: 'independent', surf: 'surf shop with skate', group: 'small chain' } as const;
const shops: Row[] = SHOPS.map((s) => ({
  name: s.n,
  city: s.c,
  country: s.k,
  address: s.a || null,
  website: url(s.w),
  founded: s.y ?? null,
  type: typeName[s.t],
  verified: s.s === 'v',
  description: s.d ?? null
}));

// ---------- Snowboardorter ----------
const resorts: Row[] = RESORTS.map((r) => ({
  name: r.name,
  country: r.country,
  region: r.region,
  topElevationM: r.top,
  terrain: r.terrain,
  pisteKm: r.pisteKm,
  lifts: r.lifts,
  season: r.season?.en ?? null,
  halfpipe: r.halfpipe,
  glacier: r.glacier,
  summerRiding: r.summer,
  terrainPark: r.park,
  freeride: r.freeride,
  knownFor: r.knownFor.en
}));

const datasets = [
  { id: 'events', title: 'Board sports events', rows: events, updated: today,
    description: 'Surfing, skateboarding and snowboarding contests and festivals, plus design, photography and travel events, worldwide. Past and upcoming.' },
  { id: 'indoor-skateparks', title: 'Indoor skateparks of the world', rows: indoor, updated: today,
    description: 'Indoor skateparks with verified address and website, from the article Verified Indoor Skateparks of the World.' },
  { id: 'wave-pools', title: 'Surfable wave pools of the world', rows: pools, updated: today,
    description: 'Open surf parks and wave pools with technology, difficulty, approximate session price and booking link.' },
  { id: 'skate-shops', title: 'Independent skate shops (Europe and North America)', rows: shops, updated: SHOPS_UPDATED,
    description: 'Core and independent skate shops. Large chains are not included. "verified" means the address comes from the shop itself, an official list, or two independent sources.' },
  { id: 'snowboard-resorts', title: 'Snowboard resorts', rows: resorts, updated: today,
    description: 'Selected snowboard resorts with top elevation, piste length, lifts, season dates and features.' }
];

fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(OUT, { recursive: true });

const catalog = {
  name: 'Elementaction Open Data',
  homepage: `${SITE}/en/open-data/`,
  license: LICENSE,
  licenseUrl: LICENSE_URL,
  attribution: ATTRIBUTION,
  generated: today,
  datasets: datasets.map((d) => ({
    id: d.id,
    title: d.title,
    description: d.description,
    records: d.rows.length,
    updated: d.updated,
    fields: Object.keys(d.rows[0] ?? {}),
    json: `${SITE}/open-data/${d.id}.json`,
    csv: `${SITE}/open-data/${d.id}.csv`
  }))
};

for (const d of datasets) {
  const json = {
    name: d.title,
    description: d.description,
    license: LICENSE,
    licenseUrl: LICENSE_URL,
    attribution: ATTRIBUTION,
    source: `${SITE}/en/open-data/`,
    updated: d.updated,
    records: d.rows.length,
    data: d.rows
  };
  fs.writeFileSync(path.join(OUT, `${d.id}.json`), JSON.stringify(json, null, 2) + '\n');
  fs.writeFileSync(path.join(OUT, `${d.id}.csv`), toCsv(d.rows));
}
fs.writeFileSync(path.join(OUT, 'index.json'), JSON.stringify(catalog, null, 2) + '\n');

console.log(`open-data: ${datasets.map((d) => `${d.id} ${d.rows.length}`).join(', ')}`);
