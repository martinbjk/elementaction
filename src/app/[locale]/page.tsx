import { getTranslations, setRequestLocale } from 'next-intl/server';
import { Link } from '@/i18n/navigation';
import { SECTIONS, SECTION_COLORS, type SectionId } from '@/lib/sections';
import { getEvents, getUpcomingEvents, localizedCountryName } from '@/lib/events';
import { getArticles, getLatestAcrossSections } from '@/lib/articles';
import { withBase } from '@/lib/base-path';
import { ElementPanels } from '@/components/ElementPanels';
import { EventPreview } from '@/components/EventPreview';
import { HomeNow } from '@/components/HomeNow';
import { computeNow, type NowEvent } from '@/lib/home-now';
import { verifiedIndoorSkateparks } from '@/lib/article-embeds/skateparks/verified-indoor-skateparks-world.data';
import { verifiedWavePools } from '@/lib/article-embeds/wavepools/verified-wave-pools-world.data';

/** Rubrikens färger: sektionsfärgerna, något ljusare där det behövs för att läsas på mörk botten. */
const HEADLINE_COLORS: Record<SectionId, string> = {
  surfing: '#4a90f0',
  skateboard: '#a3a8ad',
  snowboard: '#dce8f3',
  inspiration: '#44d62c'
};

export default async function HomePage({ params: { locale } }: { params: { locale: string } }) {
  setRequestLocale(locale);
  const t = await getTranslations({ locale });
  const buildTime = new Date().toISOString();

  const counts = Object.fromEntries(
    SECTIONS.map((s) => [s, { events: getEvents(s).length, articles: getArticles(s, locale).length }])
  ) as Record<SectionId, { events: number; articles: number }>;

  // Nästa event per sektion som har några — så startsidan speglar alla element.
  const nextUp = SECTIONS.map((s) => ({ section: s, events: getUpcomingEvents(s).slice(0, 3) })).filter((g) => g.events.length);
  const latest = getLatestAcrossSections(locale, 4);
  // Siffrorna i ingressen räknas vid varje bygge, så de stämmer alltid.
  const totalEvents = SECTIONS.reduce((n, s) => n + getUpcomingEvents(s).length, 0); // bara kommande, som på kartan
  // "Just nu"-panelen: kommande event inom ett år, i kompakt form för webbläsaren.
  const horizon = new Date(Date.now() + 365 * 86_400_000).toISOString().slice(0, 10);
  const nowEvents: NowEvent[] = SECTIONS.flatMap((s) =>
    getUpcomingEvents(s)
      .filter((e) => e.startDate.slice(0, 10) <= horizon)
      .map((e) => ({
        s,
        slug: e.slug,
        n: e.name,
        p: [e.location.city, localizedCountryName(e.location.countryCode, locale, e.location.country ?? '')].filter(Boolean).join(', '),
        a: e.startDate.slice(0, 10),
        b: e.endDate.slice(0, 10),
        pro: e.level === 'pro'
      }))
  );

  return (
    <div data-section="home" className="surface-home">
      <div className="mx-auto max-w-7xl px-4 pb-10 pt-10 sm:px-6 md:pt-12">
        <p className="text-white/60">{t('home.kicker')}</p>
        {/* Ett typsnitt för alla fyra orden; varje ord i sin sektionsfärg, som i logotypen. */}
        <h1 className="mt-2 max-w-5xl text-[clamp(2.3rem,5.6vw,4.4rem)] font-bold leading-[1.02] tracking-[-0.035em]">
          {SECTIONS.map((s, i) => (
            <span key={s} style={{ color: HEADLINE_COLORS[s] }}>
              {t(`sections.${s}.element`)}.{i < SECTIONS.length - 1 ? ' ' : ''}
            </span>
          ))}
        </h1>
        <p className="mt-5 max-w-2xl text-lg leading-relaxed text-white/70">
          {t('home.lead', { events: totalEvents, parks: verifiedIndoorSkateparks.length, pools: verifiedWavePools.length })}
        </p>
        <Link href="/explore" className="mt-5 inline-flex items-center rounded-full bg-white px-5 py-2.5 text-sm font-semibold text-[#0e0f11] transition hover:bg-white/85">
          {t('home.exploreCta')}
        </Link>
      </div>

      <div className="px-1.5 pb-1.5">
        <HomeNow events={nowEvents} initial={computeNow(nowEvents, new Date())} locale={locale} />
      </div>

      <ElementPanels locale={locale} counts={counts} />

      <div className="mx-auto grid max-w-7xl gap-16 px-4 py-20 sm:px-6 lg:grid-cols-[1.15fr_1fr]">
        {nextUp.length > 0 && (
          <section>
            <h2 className="border-b border-white/15 pb-3 text-2xl font-semibold text-white">{t('home.nextUp')}</h2>
            <div className="mt-6 space-y-8">
              {nextUp.map(({ section, events }) => (
                <div key={section} data-section={section} className={`surface-${section} rounded-2xl p-4 text-sec-ink sm:p-5`}>
                  <Link href={`/${section}/calendar`} className="mb-3 inline-block font-head text-xl hover:underline">
                    {t(`sections.${section}.name`)}
                  </Link>
                  <EventPreview events={events} section={section} buildTime={buildTime} />
                </div>
              ))}
            </div>
          </section>
        )}

        <section>
          <h2 className="border-b border-white/15 pb-3 text-2xl font-semibold text-white">{t('home.latest')}</h2>
          <ul className="mt-6 divide-y divide-white/10">
            {latest.map((a) => (
              <li key={`${a.section}-${a.slug}`}>
                <Link href={`/${a.section}/articles/${a.slug}`} className="group grid grid-cols-[6.5rem_1fr] gap-4 py-4 sm:grid-cols-[8.5rem_1fr]">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={withBase(a.cover ?? a.ogImage)} alt="" loading="lazy" className="aspect-[1200/630] w-full rounded-lg object-cover" />
                  <span>
                    <span className="flex items-center gap-2 text-sm text-white/55">
                      <span className="h-2 w-2 rounded-full" style={{ background: SECTION_COLORS[a.section].main }} aria-hidden />
                      {t(`sections.${a.section}.name`)} · {t(`articles.format.${a.cardFormat}`)} · {t('articles.readTime', { min: a.readMinutes })}
                    </span>
                    <span className="mt-1 block font-medium leading-snug text-white group-hover:underline group-hover:underline-offset-4">{a.title}</span>
                    {a.hook && <span className="mt-1 block text-sm font-semibold" style={{ color: HEADLINE_COLORS[a.section] }}>{a.hook}</span>}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}
