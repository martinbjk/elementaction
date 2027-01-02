'use client';

/**
 * HERONS LIVE-PANEL: nästa stora event med en nedräkning som tickar
 * (dagar, timmar, minuter, sekunder). Grön pulserande lampa = live.
 *
 * Valet av event görs i lib/home-now.ts. Första visningen använder
 * byggdatumet; i webbläsaren räknas allt om med klockan just nu.
 * Vid "minska rörelse" tickar bara minuterna (ingen sekundvisare).
 */
import { useEffect, useState } from 'react';
import { useTranslations } from 'next-intl';
import { Link } from '@/i18n/navigation';
import { computeNow, type NowEvent, type NowState } from '@/lib/home-now';

/** Sektionsfärgerna, ljusare för mörk botten (samma som rubriken). */
export const LIGHT: Record<string, string> = { surfing: '#5aa0ff', skateboard: '#c3c7cc', snowboard: '#5fd3ea', inspiration: '#5fd14a' };
/** Live-lampan är alltid grön, oavsett sport. */
const LIVE = '#44d62c';

const pad = (n: number) => String(n).padStart(2, '0');

export function HeroLive({ events, initial }: { events: NowEvent[]; initial: NowState }) {
  const t = useTranslations('home');
  const ts = useTranslations('sections');
  const [now, setNow] = useState<NowState>(initial);
  const [clock, setClock] = useState<number | null>(null); // null = server/första visning

  useEffect(() => {
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const tick = () => {
      const d = new Date();
      setClock(d.getTime());
      setNow(computeNow(events, d));
    };
    tick();
    const id = window.setInterval(tick, reduce ? 30_000 : 1_000);
    return () => window.clearInterval(id);
  }, [events]);

  const e = now.next;
  if (!e) return null;

  const ongoing = now.days === -1;
  // Tid kvar till start. Före första tick (server) visas bara hela dagar.
  const left = clock === null ? null : Math.max(0, Date.parse(e.t) - clock);
  const parts =
    left === null
      ? null
      : [
          { v: Math.floor(left / 86_400_000), l: t('countdown.days') },
          { v: Math.floor(left / 3_600_000) % 24, l: t('countdown.hours') },
          { v: Math.floor(left / 60_000) % 60, l: t('countdown.minutes') },
          { v: Math.floor(left / 1000) % 60, l: t('countdown.seconds') }
        ];
  const whenText = ongoing ? t('now.ongoing') : now.days === 0 ? t('now.today') : now.days === 1 ? t('now.tomorrow') : t('now.inDays', { n: now.days });

  return (
    <Link
      href={`/${e.s}/calendar/${e.slug}`}
      className="hero-rise group block rounded-2xl border border-white/12 bg-white/[0.035] p-5 backdrop-blur-sm transition hover:border-white/25 hover:bg-white/[0.06] sm:p-6"
      style={{ animationDelay: '0.45s' }}
    >
      <div className="flex items-center gap-3">
        <span className="relative flex h-3 w-3 shrink-0" aria-hidden>
          <span className="absolute inline-flex h-full w-full animate-ping rounded-full opacity-80" style={{ background: LIVE }} />
          <span className="relative inline-flex h-3 w-3 rounded-full ring-4 ring-[#44d62c]/20" style={{ background: LIVE }} />
        </span>
        <span className="text-xs font-bold uppercase tracking-[0.18em]" style={{ color: LIVE }}>{t('live')}</span>
        <span className="text-white/25">·</span>
        <span className="text-xs font-bold uppercase tracking-[0.18em]" style={{ color: LIGHT[e.s] }}>{ts(`${e.s}.name`)}</span>
      </div>

      <p className="mt-3 line-clamp-2 text-[1.35rem] font-bold leading-tight tracking-tight text-white group-hover:underline group-hover:decoration-white/40 group-hover:underline-offset-4 sm:text-[1.6rem]">
        {e.n}
      </p>
      {e.p && <p className="mt-1.5 text-[15px] text-white/70">{e.p}</p>}

      {ongoing || !parts ? (
        <p className="mt-4 text-2xl font-bold tracking-tight sm:text-4xl" style={{ color: ongoing ? LIVE : LIGHT[e.s] }}>
          {whenText}
        </p>
      ) : (
        <div className="mt-4 flex items-end gap-2" aria-label={whenText}>
          {parts.map((x, i) => (
            <div key={x.l} className="flex items-end gap-2">
              <div className="min-w-[3rem] rounded-lg border border-white/10 bg-white/[0.1] px-2 py-1.5 text-center sm:min-w-[3.4rem]">
                <span className="block text-xl font-bold tabular-nums leading-none text-white sm:text-2xl" style={i === 0 ? { color: LIGHT[e.s] } : undefined}>
                  {i === 0 ? x.v : pad(x.v)}
                </span>
                <span className="mt-1 block text-[10px] font-semibold uppercase tracking-[0.14em] text-white/60">{x.l}</span>
              </div>
            </div>
          ))}
          <span aria-hidden className="mb-3 ml-auto text-xl text-white/40 transition group-hover:translate-x-1 group-hover:text-white">→</span>
        </div>
      )}
    </Link>
  );
}
