/**
 * Logiken bakom startsidans "Just nu" — delas av servern (första visningen)
 * och webbläsaren (räknar om med dagens datum). Se components/HomeNow.tsx.
 */
import { SECTIONS, type SectionId } from './sections';

export interface NowEvent {
  s: SectionId;
  slug: string;
  n: string;
  p: string;
  a: string; // startdatum YYYY-MM-DD
  b: string; // slutdatum YYYY-MM-DD
  t: string; // exakt starttid (ISO med tidszon) — för live-panelens nedräkning
  pro: boolean;
}

export interface NowState {
  next: NowEvent | null;
  days: number; // dagar kvar till start, 0 = idag, -1 = pågår
  month: number; // 1–12
  perSport: Record<SectionId, number>;
}

const DAY = 86_400_000;
const isoToday = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

export function computeNow(events: NowEvent[], now: Date): NowState {
  const today = isoToday(now);
  const upcoming = events.filter((e) => e.b >= today).sort((x, y) => x.a.localeCompare(y.a));
  // "Stora" = pro-nivå inom 60 dagar; annars det närmaste eventet över huvud taget.
  // Långa väntefönster (t.ex. Nazaré, nov–mars) räknas inte som "pågår nu": bara
  // event som börjar framöver, eller pågående event på högst 14 dagar.
  const startsOrShort = upcoming.filter((e) => e.a > today || (Date.parse(e.b) - Date.parse(e.a)) / DAY <= 14);
  const soon = startsOrShort.filter((e) => (Date.parse(e.a) - Date.parse(today)) / DAY <= 60);
  const next = soon.find((e) => e.pro) ?? startsOrShort[0] ?? upcoming[0] ?? null;
  const days = next ? (next.a <= today ? -1 : Math.round((Date.parse(next.a) - Date.parse(today)) / DAY)) : 0;
  const month = now.getMonth() + 1;
  const ym = today.slice(0, 7);
  const perSport = Object.fromEntries(SECTIONS.map((s) => [s, 0])) as Record<SectionId, number>;
  for (const e of upcoming) if (e.a.slice(0, 7) <= ym && e.b.slice(0, 7) >= ym) perSport[e.s] += 1;
  return { next, days, month, perSport };
}

