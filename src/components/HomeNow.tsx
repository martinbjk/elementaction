'use client';

/**
 * STARTSIDANS MÅNAD — en tidslinje i stället för en tabell.
 *
 * Vänster: månaden som stor rubrik + länk till kartan.
 * Höger: fyra spår (ett per element) över månadens dagar. Varje event är en
 * färgad prick (endagsevent) eller ett streck (flera dagar); långa väntefönster
 * blir ett svagt streck. En linje markerar idag och passerade dagar tonas ner.
 * Namnen syns inte direkt: de visas under tidslinjen när man pekar på en prick
 * (desktop) eller trycker på den (mobil — andra trycket öppnar eventet).
 * Saknar ett element event den här månaden länkar spåret till artiklarna.
 *
 * Räknas om i webbläsaren med dagens datum; första visningen använder byggdatumet.
 */
import { useEffect, useRef, useState, type MouseEvent } from 'react';
import { useTranslations } from 'next-intl';
import { Link } from '@/i18n/navigation';
import { SECTIONS } from '@/lib/sections';
import { SectionMark } from './Logo';
import { LIGHT } from './HeroLive';
import { computeNow, type NowEvent, type NowState } from '@/lib/home-now';

const pad = (n: number) => String(n).padStart(2, '0');

export function HomeNow({ events, initial, locale, buildDate }: { events: NowEvent[]; initial: NowState; locale: string; buildDate: string }) {
  const t = useTranslations('home');
  const ts = useTranslations('sections');
  const [now, setNow] = useState<NowState>(initial);
  const [today, setToday] = useState(buildDate); // YYYY-MM-DD
  const [sel, setSel] = useState<NowEvent | null>(null);
  const scroller = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const d = new Date();
    setNow(computeNow(events, d));
    setToday(`${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`);
  }, [events]);

  const y = Number(today.slice(0, 4));
  const m = Number(today.slice(5, 7));
  const dim = new Date(Date.UTC(y, m, 0)).getUTCDate();
  const first = `${y}-${pad(m)}-01`;
  const last = `${y}-${pad(m)}-${pad(dim)}`;
  const todayDay = Number(today.slice(8, 10));
  const todayPos = ((todayDay - 0.5) / dim) * 100;

  // Mobil: tidslinjen är bredare än skärmen — börja vid idag.
  useEffect(() => {
    const el = scroller.current;
    if (el && el.scrollWidth > el.clientWidth) el.scrollLeft = (todayPos / 100) * el.scrollWidth - el.clientWidth / 4;
  }, [todayPos]);

  const monthName = new Intl.DateTimeFormat(locale, { month: 'long', timeZone: 'UTC' }).format(new Date(Date.UTC(y, m - 1, 1)));
  const fmt = new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'short', timeZone: 'UTC' });
  const d = (iso: string) => fmt.format(new Date(`${iso}T00:00:00Z`));

  const lanes = SECTIONS.map((s) => ({
    s,
    items: events
      .filter((e) => e.s === s && e.a <= last && e.b >= first)
      .sort((p, q) => p.a.localeCompare(q.a))
      .map((e) => {
        const from = e.a < first ? 1 : Number(e.a.slice(8, 10));
        const to = e.b > last ? dim : Number(e.b.slice(8, 10));
        const span = (Date.parse(e.b) - Date.parse(e.a)) / 86_400_000 + 1;
        return { e, from, to, long: span > 14 };
      })
  }));
  const total = lanes.reduce((n, l) => n + l.items.length, 0);

  // Pekskärm: första trycket visar namnet, andra öppnar eventet.
  const onTap = (ev: MouseEvent, e: NowEvent) => {
    if (sel?.slug !== e.slug && window.matchMedia('(hover: none)').matches) {
      ev.preventDefault();
      setSel(e);
    }
  };
  const ticks = [1, 8, 15, 22, 29].filter((x) => x <= dim);

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-10 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.6fr)] lg:gap-16">
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-white/50">{t('now.seasonKicker')}</p>
        <h2 className="mt-4 font-head text-[clamp(2.75rem,7vw,5.5rem)] leading-[0.95] tracking-tight text-white first-letter:uppercase">{monthName}</h2>
        <p className="mt-4 text-white/60">{t('events', { count: total })}</p>
        <Link href={`/explore?type=event&month=${now.month}`} className="mt-4 inline-block text-sm font-semibold text-white/80 underline-offset-4 hover:text-white hover:underline">
          {t('now.allOnMap')}
        </Link>
      </div>

      <div className="min-w-0 lg:pt-10">
        <div className="flex gap-3">
          {/* Spårens namn står still; själva tidslinjen kan scrollas i sidled på mobil. */}
          <div className="shrink-0 pt-7">
            {lanes.map(({ s }) => (
              <div key={s} className="flex h-11 items-center gap-3 sm:w-36">
                <SectionMark section={s} size={22} />
                <span className="hidden text-sm font-medium text-white/80 sm:inline">{ts(`${s}.name`)}</span>
              </div>
            ))}
          </div>

          <div ref={scroller} className="min-w-0 flex-1 overflow-x-auto pb-2 [scrollbar-width:thin]">
            <div className="relative min-w-[620px]">
              {/* Dagarna */}
              <div className="relative h-7 text-[11px] tabular-nums text-white/40">
                {ticks.map((x) => (
                  <span key={x} className="absolute top-0 -translate-x-1/2" style={{ left: `${((x - 0.5) / dim) * 100}%` }}>
                    {x}
                  </span>
                ))}
              </div>

              {/* Passerade dagar tonas ner, linjen visar idag. */}
              <div aria-hidden className="pointer-events-none absolute bottom-0 left-0 top-7 rounded-l-lg bg-[#0e0f11]/55" style={{ width: `${todayPos}%`, zIndex: 5 }} />
              <div aria-hidden className="pointer-events-none absolute -top-0 bottom-0 w-px bg-white/70" style={{ left: `${todayPos}%`, zIndex: 6 }}>
                <span className="absolute -top-0.5 left-1.5 whitespace-nowrap text-[10px] font-bold uppercase tracking-[0.14em] text-white">{t('timeline.today')}</span>
              </div>

              {lanes.map(({ s, items }) => (
                <div key={s} className="relative h-11">
                  <div className="absolute inset-x-0 top-1/2 h-px -translate-y-1/2 bg-white/10" />
                  {items.length === 0 && (
                    <Link href={`/${s}/articles`} className="absolute left-[calc(var(--p)+12px)] top-1/2 z-10 -translate-y-1/2 bg-[#0e0f11] px-2 text-xs text-white/45 hover:text-white" style={{ ['--p' as string]: `${todayPos}%` }}>
                      {t('timeline.empty')}
                    </Link>
                  )}
                  {items.map(({ e, from, to, long }) => {
                    const single = from === to;
                    const left = single ? ((from - 0.5) / dim) * 100 : ((from - 1) / dim) * 100;
                    const width = ((to - from + 1) / dim) * 100;
                    const active = sel?.slug === e.slug;
                    return (
                      <Link
                        key={e.slug}
                        href={`/${e.s}/calendar/${e.slug}`}
                        aria-label={`${e.n}, ${d(e.a)}`}
                        onMouseEnter={() => setSel(e)}
                        onFocus={() => setSel(e)}
                        onClick={(ev) => onTap(ev, e)}
                        className="absolute top-1/2 z-10 flex h-7 -translate-y-1/2 items-center justify-center"
                        style={single ? { left: `${left}%`, width: 28, marginLeft: -14 } : { left: `${left}%`, width: `${width}%` }}
                      >
                        <span
                          className={`block rounded-full transition duration-200 ${single ? 'h-3 w-3' : long ? 'h-1 w-full' : 'h-2.5 w-full'} ${active ? 'scale-125 ring-2 ring-white/80' : ''}`}
                          style={{ background: LIGHT[s], opacity: long && !active ? 0.45 : 1 }}
                        />
                      </Link>
                    );
                  })}
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Namnet på eventet man pekar på — eller en ledtråd. */}
        <div aria-live="polite" className="mt-4 min-h-[3rem] border-t border-white/10 pt-4 text-sm">
          {sel ? (
            <Link href={`/${sel.s}/calendar/${sel.slug}`} className="group flex items-baseline gap-3">
              <span aria-hidden className="h-2 w-2 shrink-0 translate-y-[-1px] rounded-full" style={{ background: LIGHT[sel.s] }} />
              <span className="shrink-0 font-semibold tabular-nums" style={{ color: LIGHT[sel.s] }}>
                {sel.a === sel.b ? d(sel.a) : `${d(sel.a)} – ${d(sel.b)}`}
              </span>
              <span className="min-w-0 truncate font-medium text-white group-hover:underline group-hover:underline-offset-4">{sel.n}</span>
              {sel.p && <span className="hidden shrink-0 text-white/50 sm:inline">{sel.p}</span>}
              <span aria-hidden className="ml-auto text-white/40 transition group-hover:translate-x-1 group-hover:text-white">→</span>
            </Link>
          ) : (
            <p className="text-white/45">{t('timeline.hint')}</p>
          )}
        </div>
      </div>
    </div>
  );
}
