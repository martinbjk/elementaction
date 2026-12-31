/**
 * VÄRLDSKARTAN — samlar allt som har en plats: kommande event, inomhus-
 * skateparker, vågpooler, skateshoppar och snowboardorter.
 *
 * Event har egna koordinater i sin JSON. Övriga platser får koordinater på
 * ortnivå från data/geo/places.json (nyckel "typ:id"). En plats som saknar
 * rad där visas inte på kartan — byggloggen säger vilka.
 */
import fs from 'node:fs';
import path from 'node:path';
import { SECTIONS, type SectionId } from './sections';
import { getEvents } from './events';
import { verifiedIndoorSkateparks } from './article-embeds/skateparks/verified-indoor-skateparks-world.data';
import { verifiedWavePools } from './article-embeds/wavepools/verified-wave-pools-world.data';
import { SHOPS } from './tools/skateshops';
import { RESORTS } from './tools/resorts';

export type ExploreType = 'event' | 'park' | 'pool' | 'shop' | 'resort';
export const EXPLORE_TYPES: ExploreType[] = ['event', 'park', 'pool', 'shop', 'resort'];

export interface ExploreItem {
  /** typ */
  t: ExploreType;
  /** sektion (sport) */
  s: SectionId;
  /** namn */
  n: string;
  /** ort, land */
  p: string;
  lat: number;
  lng: number;
  /** sökväg utan språk, t.ex. "/skateboard/calendar/x/" */
  u: string;
  /** event: startdatum och slutdatum (YYYY-MM-DD) */
  a?: string;
  b?: string;
  /** event: månader (1–12) som eventet pågår */
  m?: number[];
}

/** Samma nyckelfunktion som skriptet som skapade places.json. */
export function geoKey(s: string): string {
  return s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
    .replace(/ /g, '-');
}

function loadPlaces(): Record<string, [number, number]> {
  const file = path.join(process.cwd(), 'data', 'geo', 'places.json');
  return JSON.parse(fs.readFileSync(file, 'utf-8')).places;
}

function monthsBetween(start: string, end: string): number[] {
  const out = new Set<number>();
  const d = new Date(`${start.slice(0, 7)}-01T00:00:00Z`);
  const last = new Date(`${end.slice(0, 7)}-01T00:00:00Z`);
  for (let i = 0; d <= last && i < 13; i++) {
    out.add(d.getUTCMonth() + 1);
    d.setUTCMonth(d.getUTCMonth() + 1);
  }
  return [...out];
}

export function getExploreItems(now = new Date()): ExploreItem[] {
  const places = loadPlaces();
  const items: ExploreItem[] = [];
  const missing: string[] = [];
  const today = now.toISOString().slice(0, 10);

  const place = (key: string) => {
    const c = places[key];
    if (!c) missing.push(key);
    return c;
  };

  for (const s of SECTIONS) {
    for (const e of getEvents(s)) {
      if (e.endDate.slice(0, 10) < today) continue;
      const { city, country } = e.location;
      let { lat, lng } = e.location;
      if (typeof lat !== 'number' || typeof lng !== 'number') {
        // Reserv på ortnivå i places.json för event utan egna koordinater.
        const c = place(`event:${s}/${e.slug}`);
        if (!c) continue;
        [lat, lng] = c;
      }
      items.push({
        t: 'event',
        s,
        n: e.name,
        p: [city, country].filter(Boolean).join(', '),
        lat,
        lng,
        u: `/${s}/calendar/${e.slug}/`,
        a: e.startDate.slice(0, 10),
        b: e.endDate.slice(0, 10),
        m: monthsBetween(e.startDate, e.endDate)
      });
    }
  }

  for (const p of verifiedIndoorSkateparks) {
    const c = place(`park:${p.id}`);
    if (c) items.push({ t: 'park', s: 'skateboard', n: p.name, p: p.location, lat: c[0], lng: c[1], u: '/skateboard/articles/verified-indoor-skateparks-world/' });
  }
  for (const p of verifiedWavePools) {
    const c = place(`pool:${p.id}`);
    if (c) items.push({ t: 'pool', s: 'surfing', n: p.name, p: `${p.city}, ${p.country}`, lat: c[0], lng: c[1], u: '/surfing/articles/surfable-wave-pools-world/' });
  }
  for (const sh of SHOPS) {
    const c = place(`shop:${geoKey(sh.n)}-${geoKey(sh.c)}`);
    if (c) items.push({ t: 'shop', s: 'skateboard', n: sh.n, p: `${sh.c}, ${sh.k}`, lat: c[0], lng: c[1], u: '/tools/skate-shop-finder/' });
  }
  for (const r of RESORTS) {
    const c = place(`resort:${geoKey(r.name)}`);
    if (c) items.push({ t: 'resort', s: 'snowboard', n: r.name, p: r.country, lat: c[0], lng: c[1], u: '/tools/resort-finder/' });
  }

  if (missing.length) {
    console.warn(`[explore] ${missing.length} platser saknar koordinater i data/geo/places.json och visas inte på kartan: ${missing.join(', ')}`);
  }
  return items;
}
