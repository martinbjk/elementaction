'use client';

/**
 * STARTSIDANS "JUST NU" — lugn, utan lådor.
 *
 * Vänster: månaden som stor rubrik (nästa event visas i heron, HeroLive.tsx).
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

  return (
    <div className="grid gap-10 lg:grid-cols-[1fr_1.3fr] lg:gap-24">
      {/* Vänster: månaden som stor rubrik. Nästa event visas redan i heron. */}
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-white/50">{t('seasonKicker')}</p>
        <h2 className="mt-4 font-head text-[clamp(2.75rem,7vw,5.5rem)] leading-[0.95] tracking-tight text-white first-letter:uppercase">{monthName}</h2>
        <Link href={`/explore?type=event&month=${now.month}`} className="mt-6 inline-block text-sm font-semibold text-white/80 underline-offset-4 hover:text-white hover:underline">
          {t('allOnMap')}
        </Link>
      </div>

      <ul className="border-t border-white/10 lg:mt-2">
        {SECTIONS.map((s) => (
          <li key={s} className="border-b border-white/10">
            <Link href={`/explore?sport=${s}&type=event&month=${now.month}`} className="group flex items-center gap-4 py-5 text-white/80 transition hover:text-white">
              <SectionMark section={s} size={24} />
              <span className="flex-1 text-lg font-medium">{ts(`${s}.name`)}</span>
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
    </div>
  );
}
