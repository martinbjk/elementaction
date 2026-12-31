'use client';

/**
 * VÄRLDSKARTAN (klientdelen). Leaflet laddas bara på den här sidan.
 * Filtren (sport, typ, månad) sparas i adressen — ?sport=surfing&type=pool&month=3 —
 * så att varje vy går att dela som länk.
 */
import { useEffect, useMemo, useRef, useState } from 'react';
import 'leaflet/dist/leaflet.css';
import type { Map as LeafletMap, LayerGroup } from 'leaflet';
import { SECTIONS, SECTION_COLORS, type SectionId } from '@/lib/sections';
import { withBase } from '@/lib/base-path';
import type { ExploreItem, ExploreType } from '@/lib/explore';

const TYPES: ExploreType[] = ['event', 'park', 'pool', 'shop', 'resort'];

/** Kartfärger: sektionens färg, men skateboard och snö ljusare så att de syns mot mörk karta. */
const DOT: Record<SectionId, string> = {
  surfing: '#3d8bff',
  skateboard: '#c9ced4',
  snowboard: '#9fd3ff',
  inspiration: SECTION_COLORS.inspiration.main
};

export interface WorldMapLabels {
  all: string;
  sport: string;
  type: string;
  month: string;
  anyMonth: string;
  monthNote: string;
  showing: string; // innehåller {shown} och {total}
  readMore: string;
  reset: string;
  copy: string;
  copied: string;
  none: string;
  sections: Record<SectionId, string>;
  types: Record<ExploreType, string>;
}

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c] as string);

export function WorldMap({ items, locale, labels }: { items: ExploreItem[]; locale: string; labels: WorldMapLabels }) {
  const el = useRef<HTMLDivElement>(null);
  const map = useRef<LeafletMap | null>(null);
  const layer = useRef<LayerGroup | null>(null);
  const [ready, setReady] = useState(false);
  const [sport, setSport] = useState<SectionId | ''>('');
  const [type, setType] = useState<ExploreType | ''>('');
  const [month, setMonth] = useState<number>(0);
  const [copied, setCopied] = useState(false);

  const monthNames = useMemo(
    () => Array.from({ length: 12 }, (_, i) => new Intl.DateTimeFormat(locale, { month: 'long', timeZone: 'UTC' }).format(new Date(Date.UTC(2027, i, 1)))),
    [locale]
  );
  const dateFmt = useMemo(() => new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }), [locale]);

  // Läs filtren från adressen en gång.
  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    const s = q.get('sport');
    const t = q.get('type');
    const m = Number(q.get('month'));
    if (s && (SECTIONS as readonly string[]).includes(s)) setSport(s as SectionId);
    if (t && (TYPES as string[]).includes(t)) setType(t as ExploreType);
    if (m >= 1 && m <= 12) setMonth(m);
  }, []);

  // Skriv filtren till adressen.
  useEffect(() => {
    const q = new URLSearchParams();
    if (sport) q.set('sport', sport);
    if (type) q.set('type', type);
    if (month) q.set('month', String(month));
    const qs = q.toString();
    window.history.replaceState(null, '', `${window.location.pathname}${qs ? `?${qs}` : ''}`);
  }, [sport, type, month]);

  const visible = useMemo(
    () =>
      items.filter(
        (it) => (!sport || it.s === sport) && (!type || it.t === type) && (!month || it.t !== 'event' || (it.m ?? []).includes(month))
      ),
    [items, sport, type, month]
  );

  // Skapa kartan (Leaflet kräver webbläsaren, därför dynamisk import).
  useEffect(() => {
    let cancelled = false;
    (async () => {
      const L = (await import('leaflet')).default;
      if (cancelled || !el.current || map.current) return;
      const m = L.map(el.current, { worldCopyJump: true, minZoom: 2, zoomControl: true }).setView([30, 10], 2);
      // OpenStreetMaps egna kartbilder: gratis, ingen nyckel, kräver att källan anges.
      // De görs mörka med CSS-filtret .ea-tiles i globals.css.
      L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
        className: 'ea-tiles',
        maxZoom: 18
      }).addTo(m);
      map.current = m;
      layer.current = L.layerGroup().addTo(m);
      setReady(true);
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  // Rita prickarna när filtren ändras.
  useEffect(() => {
    if (!ready || !map.current || !layer.current) return;
    let cancelled = false;
    (async () => {
      const L = (await import('leaflet')).default;
      if (cancelled || !layer.current || !map.current) return;
      layer.current.clearLayers();
      for (const it of visible) {
        const isEvent = it.t === 'event';
        const date = it.a ? (it.a === it.b ? dateFmt.format(new Date(`${it.a}T00:00:00Z`)) : `${dateFmt.format(new Date(`${it.a}T00:00:00Z`))} – ${dateFmt.format(new Date(`${it.b}T00:00:00Z`))}`) : '';
        const html =
          `<div class="ea-pop"><div class="ea-pop-k" style="color:${DOT[it.s]}">${esc(labels.types[it.t])} · ${esc(labels.sections[it.s])}</div>` +
          `<div class="ea-pop-n">${esc(it.n)}</div><div class="ea-pop-p">${esc(it.p)}</div>` +
          (date ? `<div class="ea-pop-d">${esc(date)}</div>` : '') +
          `<a class="ea-pop-a" href="${withBase(`/${locale}${it.u}`)}">${esc(labels.readMore)} →</a></div>`;
        L.circleMarker([it.lat, it.lng], {
          radius: isEvent ? 7 : 5.5,
          color: isEvent ? '#ffffff' : '#0e0f11',
          weight: isEvent ? 2 : 1.5,
          fillColor: DOT[it.s],
          fillOpacity: 0.95
        })
          .bindPopup(html, { maxWidth: 260 })
          .addTo(layer.current);
      }
      const anyFilter = sport || type || month;
      if (anyFilter && visible.length) {
        map.current.fitBounds(L.latLngBounds(visible.map((v) => [v.lat, v.lng] as [number, number])), { padding: [40, 40], maxZoom: 6 });
      } else if (!anyFilter) {
        map.current.setView([30, 10], 2);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [ready, visible, labels, locale, dateFmt, sport, type, month]);

  const chip = (active: boolean) =>
    `rounded-full border px-3.5 py-1.5 text-sm transition ${active ? 'border-white bg-white text-[#0e0f11]' : 'border-white/20 text-white/80 hover:border-white/60 hover:text-white'}`;

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      /* urklipp blockerat — inget att göra */
    }
  };

  return (
    <div>
      <div className="flex flex-col gap-4">
        <div role="group" aria-label={labels.sport} className="flex flex-wrap items-center gap-2">
          <button type="button" className={chip(!sport)} onClick={() => setSport('')}>
            {labels.all}
          </button>
          {SECTIONS.map((s) => (
            <button key={s} type="button" className={chip(sport === s)} onClick={() => setSport(sport === s ? '' : s)} aria-pressed={sport === s}>
              <span className="mr-1.5 inline-block h-2.5 w-2.5 rounded-full align-middle" style={{ background: DOT[s] }} aria-hidden />
              {labels.sections[s]}
            </button>
          ))}
        </div>
        <div role="group" aria-label={labels.type} className="flex flex-wrap items-center gap-2">
          <button type="button" className={chip(!type)} onClick={() => setType('')}>
            {labels.all}
          </button>
          {TYPES.map((t) => (
            <button key={t} type="button" className={chip(type === t)} onClick={() => setType(type === t ? '' : t)} aria-pressed={type === t}>
              {labels.types[t]}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <label className="flex items-center gap-2 text-sm text-white/80">
            {labels.month}
            <select
              value={month}
              onChange={(e) => setMonth(Number(e.target.value))}
              className="rounded-full border border-white/20 bg-[#16181b] px-3 py-1.5 text-sm text-white"
            >
              <option value={0}>{labels.anyMonth}</option>
              {monthNames.map((name, i) => (
                <option key={i} value={i + 1}>
                  {name}
                </option>
              ))}
            </select>
          </label>
          <span className="text-xs text-white/55">{labels.monthNote}</span>
        </div>
      </div>

      <div className="mt-5 flex flex-wrap items-center justify-between gap-3 text-sm text-white/70">
        <span aria-live="polite">{labels.showing.replace('{shown}', String(visible.length)).replace('{total}', String(items.length))}</span>
        <span className="flex gap-2">
          {Boolean(sport || type || month) && (
            <button type="button" onClick={() => { setSport(''); setType(''); setMonth(0); }} className="rounded-full px-3 py-1.5 text-white/70 underline-offset-4 hover:underline">
              {labels.reset}
            </button>
          )}
          <button type="button" onClick={copyLink} className="rounded-full border border-white/20 px-3.5 py-1.5 text-white/85 hover:border-white/60">
            {copied ? labels.copied : labels.copy}
          </button>
        </span>
      </div>

      <div className="relative mt-3 overflow-hidden rounded-2xl border border-white/10">
        <div ref={el} className="h-[70vh] min-h-[420px] w-full bg-[#191a1d]" />
        {ready && visible.length === 0 && (
          <div className="pointer-events-none absolute inset-0 z-[500] flex items-center justify-center">
            <p className="rounded-xl bg-black/70 px-4 py-3 text-sm text-white">{labels.none}</p>
          </div>
        )}
      </div>
    </div>
  );
}
