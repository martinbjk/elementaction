'use client';

/**
 * STARTSIDANS "JUST NU" — lugn, utan lådor.
 *
 * Vänster: nästa stora event som stor typografi (nedräkning, namn, plats, datum).
 * Höger: månadens event per sport som en enkel lista med tunna linjer; varje rad
 * öppnar kartan filtrerad på sport + månad.
 *
 * Räknas om i webbläsaren med dagens datum (nedräkningen stämmer alltid).
 * Första visningen använder byggdatumet. Logiken ligger i lib/home-now.ts.
 */
import { useEffect, useState } from 'react';
import { useTranslations } from 'next-intl';
import { Link } from '@/i18n/navigation';
import { SECTIONS } from '@/lib/sections';
import { SectionMark } from './Logo';
import { computeNow, type NowEvent, type NowState } from '@/lib/home-now';

export function HomeNow({ events, initial, locale }: { events: NowEvent[]; initial: NowState; locale: string }) {
  const t = useTranslations('home.now');
  const ts = useTranslations('sections');
  const [now, setNow] = useState<NowState>(initial);

  useEffect(() => {
    setNow(computeNow(events, new Date()));
  }, [events]);

  const monthName = new Intl.DateTimeFormat(locale, { month: 'long', timeZone: 'UTC' }).format(new Date(Date.UTC(2027, now.month - 1, 1)));
  const fmt = new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'long', timeZone: 'UTC' });
  const range = (a: string, b: string) => {
    const x = fmt.format(new Date(`${a}T00:00:00Z`));
    return a === b ? x : `${x} – ${fmt.format(new Date(`${b}T00:00:00Z`))}`;
  };
  const e = now.next;
  const countdown = !e ? '' : now.days === -1 ? t('ongoing') : now.days === 0 ? t('today') : now.days === 1 ? t('tomorrow') : t('inDays', { n: now.days });

  return (
    <div className="grid gap-14 lg:grid-cols-[1.3fr_1fr] lg:gap-24">
      {e && (
        <div data-section={e.s}>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-white/50">
            {t('nextBig')} · {ts(`${e.s}.name`)}
          </p>
          <Link href={`/${e.s}/calendar/${e.slug}`} className="group mt-5 block">
            <span className="block font-head text-[clamp(2.75rem,7vw,5.5rem)] leading-[0.95] tracking-tight text-white">{countdown}</span>
            <span className="mt-5 block max-w-xl text-2xl font-medium leading-snug text-white group-hover:underline group-hover:decoration-white/40 group-hover:underline-offset-4">
              {e.n}
            </span>
            <span className="mt-2 block text-base text-white/55">
              {e.p} · {range(e.a, e.b)}
            </span>
            <span className="mt-6 inline-block text-sm font-semibold text-sec-accent">{t('toEvent')}</span>
          </Link>
        </div>
      )}

      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-white/50">{t('seasonTitle', { month: monthName })}</p>
        <ul className="mt-5 border-t border-white/10">
          {SECTIONS.map((s) => (
            <li key={s} className="border-b border-white/10">
              <Link href={`/explore?sport=${s}&type=event&month=${now.month}`} className="group flex items-center gap-4 py-4 text-white/80 transition hover:text-white">
                <SectionMark section={s} size={22} />
                <span className="flex-1 font-medium">{ts(`${s}.name`)}</span>
                <span className="text-sm text-white/50 group-hover:text-white/80">
                  {now.perSport[s] ? t('eventsThisMonth', { n: now.perSport[s] }) : t('noneThisMonth')}
                </span>
                <span aria-hidden className="text-white/30 transition group-hover:translate-x-0.5 group-hover:text-white">
                  →
                </span>
              </Link>
            </li>
          ))}
        </ul>
        <Link href="/explore" className="mt-5 inline-block text-sm font-semibold text-white/80 underline-offset-4 hover:text-white hover:underline">
          {t('allOnMap')}
        </Link>
      </div>
    </div>
  );
}
