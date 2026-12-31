'use client';

/**
 * STARTSIDANS "JUST NU".
 *
 * Vänster: nästa stora event med nedräkning. Höger: hur många event varje
 * sport har den här månaden, med länk till kartan filtrerad på sport + månad.
 *
 * Allt räknas om i besökarens webbläsare med dagens datum, så nedräkningen
 * stämmer även om sajten inte har byggts om. Sidan byggs dessutom om varje
 * morgon (GitHub Actions), så gamla event försvinner ur datan.
 * Första visningen (innan JavaScript har körts) använder byggdatumet.
 */
import { useEffect, useState } from 'react';
import { useTranslations } from 'next-intl';
import { Link } from '@/i18n/navigation';
import { SECTIONS } from '@/lib/sections';
import { SectionArt } from './SectionArt';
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
  const range = (e: NowEvent) => {
    const a = fmt.format(new Date(`${e.a}T00:00:00Z`));
    return e.a === e.b ? a : `${a} – ${fmt.format(new Date(`${e.b}T00:00:00Z`))}`;
  };
  const e = now.next;

  return (
    <div className="grid gap-1.5 lg:grid-cols-[1.45fr_1fr]">
      {e ? (
        <section data-section={e.s} className="relative flex min-h-[340px] flex-col justify-end overflow-hidden rounded-2xl text-sec-ink lg:min-h-[400px]">
          <SectionArt section={e.s} />
          <div className="absolute inset-0 bg-gradient-to-t from-sec-bg via-sec-bg/70 to-sec-bg/10" />
          <div className="relative p-6 sm:p-8">
            <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.16em] text-sec-ink/85">
              <SectionMark section={e.s} size={22} />
              {t('nextBig')} · {ts(`${e.s}.name`)}
            </p>
            <p className="mt-4 font-head text-[clamp(3rem,9vw,6.5rem)] leading-[0.9] tracking-tight">
              {now.days === -1 ? t('ongoing') : now.days === 0 ? t('today') : now.days === 1 ? t('tomorrow') : t('inDays', { n: now.days })}
            </p>
            <h2 className="mt-4 max-w-2xl font-head text-2xl leading-tight sm:text-3xl">{e.n}</h2>
            <p className="mt-2 text-[15px] text-sec-ink/80">
              {e.p} · {range(e)}
            </p>
            <Link
              href={`/${e.s}/calendar/${e.slug}`}
              className="mt-5 inline-flex items-center rounded-full bg-sec-accent px-5 py-2.5 text-sm font-semibold text-sec-accent-ink transition hover:opacity-90"
            >
              {t('toEvent')}
            </Link>
          </div>
        </section>
      ) : (
        <div />
      )}

      <section className="flex flex-col rounded-2xl border border-white/10 bg-[#16181b] p-6 sm:p-8">
        <p className="text-xs font-bold uppercase tracking-[0.16em] text-white/60">{t('seasonKicker')}</p>
        <h2 className="mt-2 text-2xl font-semibold text-white first-letter:uppercase">{t('seasonTitle', { month: monthName })}</h2>
        <ul className="mt-5 flex flex-1 flex-col divide-y divide-white/10">
          {SECTIONS.map((s) => (
            <li key={s}>
              <Link
                href={`/explore?sport=${s}&type=event&month=${now.month}`}
                className="group flex items-center gap-3 py-3.5 text-white/85 transition hover:text-white"
              >
                <SectionMark section={s} size={26} />
                <span className="flex-1">
                  <span className="block font-medium">{ts(`${s}.name`)}</span>
                  <span className="block text-sm text-white/60">{now.perSport[s] ? t('eventsThisMonth', { n: now.perSport[s] }) : t('noneThisMonth')}</span>
                </span>
                <span aria-hidden className="text-white/40 transition group-hover:translate-x-0.5 group-hover:text-white">
                  →
                </span>
              </Link>
            </li>
          ))}
        </ul>
        <Link href="/explore" className="mt-4 text-sm font-semibold text-white underline-offset-4 hover:underline">
          {t('allOnMap')}
        </Link>
      </section>
    </div>
  );
}
