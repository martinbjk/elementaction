import { getTranslations } from 'next-intl/server';
import { Link } from '@/i18n/navigation';
import { SECTIONS, TABS, type SectionId } from '@/lib/sections';
import { SectionArt } from './SectionArt';
import { SectionMark } from './Logo';

/**
 * STARTSIDANS FYRA KORT.
 *
 * Desktop: fyra höga kort sida vid sida. Kortet man pekar på växer, visar sin
 * ingress och sina undersidor, och bilden får en egen liten rörelse
 * (vågen gungar, brädan gör en kick, snö faller, spiralen vrider sig — se globals.css).
 * Mobil: kompakta kort (ca 190 px) med bara namn, nästa event och en pil.
 * Korten lyfts upp en bit över heron, så att vågen syns i glipan mellan dem.
 * Varje kort sätter data-section, så färger och rubrikfont blir rätt automatiskt.
 */
export async function ElementPanels({
  locale,
  counts,
  next
}: {
  locale: string;
  counts: Record<SectionId, { events: number; articles: number }>;
  next?: Record<SectionId, { name: string; date: string; slug: string; days: number } | null>;
}) {
  const t = await getTranslations({ locale });
  const fmt = new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'short', timeZone: 'UTC' });
  // Samma år står redan i datumet — ta bort ett avslutande årtal så att namnen blir kortare och jämnare.
  const short = (name: string) => name.replace(/\s+20\d\d(\/\d\d)?$/, '');
  const inDays = (d: number) => (d <= 0 ? t('home.now.today') : d === 1 ? t('home.now.tomorrow') : t('home.now.inDays', { n: d }));

  return (
    <div className="relative z-10 -mt-10 flex flex-col gap-1.5 px-1.5 pb-1.5 md:-mt-16 md:h-[min(70vh,700px)] md:min-h-[540px] md:flex-row">
      {SECTIONS.map((s, i) => {
        const n = next?.[s];
        return (
          <section
            key={s}
            data-section={s}
            style={{ containerType: 'inline-size' }}
            className="panel group/panel relative flex min-h-[190px] flex-col justify-end overflow-hidden rounded-2xl text-sec-ink shadow-[0_-20px_50px_-10px_rgba(0,0,0,0.45)] transition-[flex-grow] duration-500 ease-out md:min-h-0 md:flex-1 md:hover:flex-[2.3] md:focus-within:flex-[2.3]"
          >
            <div className="panel-breathe absolute inset-0" style={{ animationDelay: `${i * -4}s` }}>
              <div className={`panel-art art-${s} absolute inset-0`}>
                <SectionArt section={s} className="transition-transform duration-700 ease-out md:group-hover/panel:scale-105" />
              </div>
            </div>
            {s === 'snowboard' && <div aria-hidden className="panel-snow pointer-events-none absolute inset-0" />}
            <div className="absolute inset-0 bg-gradient-to-t from-sec-bg via-sec-bg/60 to-transparent" />

            <Link href={`/${s}`} className="absolute inset-0 z-10" aria-label={t(`sections.${s}.name`)} />

            <div className="pointer-events-none relative z-20 p-5 pr-16 md:p-6 md:pr-6 lg:p-8">
              <p className="flex items-center gap-2 text-sm font-semibold text-sec-ink">
                <SectionMark section={s} size={24} />
                {t(`sections.${s}.action`)}
              </p>
              <h2 className="panel-title mt-1 font-head leading-[0.95] tracking-tight">{t(`sections.${s}.name`)}</h2>
              <p className="mt-3 hidden max-w-sm text-[15px] leading-relaxed text-sec-ink/85 md:block md:max-h-0 md:overflow-hidden md:opacity-0 md:transition-all md:duration-500 md:group-hover/panel:max-h-32 md:group-hover/panel:opacity-100 md:group-focus-within/panel:max-h-32 md:group-focus-within/panel:opacity-100">
                {t(`sections.${s}.tagline`)}
              </p>

              {/* Nästa event: först datum och nedräkning, sedan namnet (två rader på desktop i stället för "…"). */}
              {n ? (
                <div className="mt-3 text-sm text-sec-ink">
                  <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] font-bold uppercase tracking-[0.14em]">
                    <span className="text-sec-accent">{t('home.panelNext')}</span>
                    {n.date && <span className="text-sec-ink/70">{fmt.format(new Date(`${n.date}T00:00:00Z`))}</span>}
                    {/* Nedräkningen är det mest intressanta — egen, tydlig etikett. */}
                    <span className="rounded-full bg-sec-accent px-2 py-0.5 text-[12px] tracking-[0.08em] text-sec-accent-ink">
                      {n.date ? inDays(n.days) : t('home.now.ongoing')}
                    </span>
                  </p>
                  <p className="mt-1.5 line-clamp-2 font-medium leading-snug" title={n.name}>{short(n.name)}</p>
                </div>
              ) : (
                <p className="mt-3 text-sm text-sec-ink/75 first-letter:uppercase">
                  {t('home.events', { count: counts[s].events })}, {t('home.articles', { count: counts[s].articles })}
                </p>
              )}

              {/* Undersidorna: diskreta textlänkar som visas när man pekar på kortet (bara desktop). */}
              <ul className="pointer-events-auto mt-4 hidden flex-wrap gap-x-4 gap-y-1 md:flex md:max-h-0 md:overflow-hidden md:opacity-0 md:transition-all md:duration-500 md:group-hover/panel:max-h-16 md:group-hover/panel:opacity-100 md:group-focus-within/panel:max-h-16 md:group-focus-within/panel:opacity-100">
                {TABS.map((tab) => (
                  <li key={tab}>
                    <Link href={`/${s}/${tab}`} className="relative z-20 text-[13px] font-semibold text-sec-ink/80 underline-offset-4 hover:text-sec-ink hover:underline">
                      {t(`tabs.${tab}`)}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            {/* En tydlig pil i stället för fyra knappar. */}
            <span
              aria-hidden
              className="pointer-events-none absolute bottom-5 right-5 z-20 flex h-10 w-10 items-center justify-center rounded-full border border-sec-ink/50 bg-sec-bg/30 text-lg text-sec-ink backdrop-blur-sm transition duration-300 group-hover/panel:scale-110 group-hover/panel:border-sec-ink group-hover/panel:bg-sec-ink group-hover/panel:text-sec-bg md:bottom-auto md:right-6 md:top-6 lg:right-8 lg:top-8"
            >
              →
            </span>
          </section>
        );
      })}
    </div>
  );
}
