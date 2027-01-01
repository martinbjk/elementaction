import { Fragment } from 'react';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { Link } from '@/i18n/navigation';
import { SECTIONS, type SectionId } from '@/lib/sections';
import { getEvents, getUpcomingEvents, localizedCountryName } from '@/lib/events';
import { getArticles, getLatestAcrossSections } from '@/lib/articles';
import { withBase } from '@/lib/base-path';
import { ElementPanels } from '@/components/ElementPanels';
import { HomeNow } from '@/components/HomeNow';
import { HeroLive } from '@/components/HeroLive';
import { HeroWave } from '@/components/HeroWave';
import { getExploreItems } from '@/lib/explore';
import { computeNow, type NowEvent } from '@/lib/home-now';
import { verifiedIndoorSkateparks } from '@/lib/article-embeds/skateparks/verified-indoor-skateparks-world.data';
import { verifiedWavePools } from '@/lib/article-embeds/wavepools/verified-wave-pools-world.data';

/** Färgen ett ord tänds i: sektionsfärgen, ljusare så att den lyser på mörk botten. */
const HEADLINE_COLORS: Record<SectionId, string> = {
  surfing: '#5aa0ff',
  skateboard: '#c3c7cc',
  snowboard: '#5fd3ea',
  inspiration: '#5fd14a'
};

export default async function HomePage({ params: { locale } }: { params: { locale: string } }) {
  setRequestLocale(locale);
  const t = await getTranslations({ locale });

  const counts = Object.fromEntries(
    SECTIONS.map((s) => [s, { events: getEvents(s).length, articles: getArticles(s, locale).length }])
  ) as Record<SectionId, { events: number; articles: number }>;

  const latest = getLatestAcrossSections(locale, 4);
  // Siffrorna i ingressen räknas vid varje bygge, så de stämmer alltid.
  // Nästa event per sektion till panelerna (datum, ingen nedräkning — sidan byggs om varje morgon).
  const nextPerSection = Object.fromEntries(
    SECTIONS.map((s) => {
      // Första event som börjar framöver; finns inget, det som pågår (då utan datum).
      const today = new Date().toISOString().slice(0, 10);
      const up = getUpcomingEvents(s);
      const e = up.find((x) => x.startDate.slice(0, 10) >= today) ?? up[0];
      return [s, e ? { name: e.name, date: e.startDate.slice(0, 10) >= today ? e.startDate.slice(0, 10) : '', slug: e.slug } : null];
    })
  ) as Record<SectionId, { name: string; date: string; slug: string } | null>;
  const mapPlaces = getExploreItems().length; // allt som syns på kartan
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
      {/* HERO: signaturen, live-raden och siffrorna. Vågen har egen yta längst ner, under texten. */}
      <div className="relative overflow-hidden">
      <HeroWave />
      <div className="relative mx-auto max-w-7xl px-4 pb-[124px] pt-12 sm:px-6 sm:pt-14 sm:pb-[250px] md:pb-[290px] md:pt-20">
        <p className="hero-rise text-white/60">{t('home.kicker')}</p>
        {/* Ett typsnitt för alla fyra orden; varje ord i sin sektionsfärg, som i logotypen. */}
        <h1 className="mt-2 max-w-5xl text-[clamp(2.3rem,5.6vw,4.4rem)] font-bold leading-[1.02] tracking-[-0.035em]">
          {SECTIONS.map((s, i) => (
            <Fragment key={s}>
              <span className="hero-rise inline-block" style={{ animationDelay: `${0.08 + i * 0.08}s` }}>
                {/* Tänds ett ord i taget, 1 s isär — vågen byter färg i samma takt. */}
                <span className="hero-word" style={{ ['--lc' as string]: HEADLINE_COLORS[s], animationDelay: `${i}s` }}>
                  {t(`sections.${s}.element`)}.
                </span>
              </span>
              {i < SECTIONS.length - 1 ? ' ' : ''}
            </Fragment>
          ))}
        </h1>
        {/* LIVE-raden: nästa stora event med nedräkning. */}
        <div className="mt-6 sm:mt-8">
          <HeroLive events={nowEvents} initial={computeNow(nowEvents, new Date())} />
        </div>
        {/* Siffrorna: stora, vita, klickbara — sajtens bevis. */}
        <div className="mt-8 grid grid-cols-2 gap-x-8 gap-y-4 sm:mt-10 sm:gap-y-6 sm:flex sm:flex-wrap sm:items-end sm:gap-x-12">
          {[
            { n: totalEvents, label: t('home.statLabels.events'), href: '/explore?type=event' },
            { n: verifiedIndoorSkateparks.length, label: t('home.statLabels.parks'), href: '/explore?type=park' },
            { n: verifiedWavePools.length, label: t('home.statLabels.pools'), href: '/explore?type=pool' },
            { n: mapPlaces, label: t('home.statLabels.places'), href: '/explore' }
          ].map((x, i) => (
            <div key={x.label} className="hero-rise" style={{ animationDelay: `${0.6 + i * 0.08}s` }}>
              <Link href={x.href} className="group block">
                <span className="block text-4xl font-bold tabular-nums tracking-tight text-white transition group-hover:text-white/80 sm:text-5xl">{x.n}</span>
                <span className="mt-1 block text-sm text-white/55 group-hover:text-white/80">{x.label}</span>
              </Link>
            </div>
          ))}
          <div className="hero-rise col-span-2 sm:col-span-1 sm:pb-1" style={{ animationDelay: '0.95s' }}>
            <Link href="/explore" className="inline-flex items-center gap-2 rounded-full bg-white px-5 py-2.5 text-sm font-semibold text-[#0e0f11] transition hover:bg-white/85">
              {t('home.exploreCta')}
            </Link>
          </div>
        </div>
      </div>
      </div>

      <ElementPanels locale={locale} counts={counts} next={nextPerSection} />

      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 md:py-28">
        <HomeNow events={nowEvents} initial={computeNow(nowEvents, new Date())} locale={locale} />
      </section>

      <section className="mx-auto max-w-7xl border-t border-white/10 px-4 pb-24 pt-16 sm:px-6">
        <h2 className="text-xs font-semibold uppercase tracking-[0.18em] text-white/50">{t('home.latest')}</h2>
        <ul className="mt-8 grid gap-x-6 gap-y-12 sm:grid-cols-2 lg:grid-cols-4">
          {latest.map((a) => (
            <li key={`${a.section}-${a.slug}`}>
              <Link href={`/${a.section}/articles/${a.slug}`} className="group block">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={withBase(a.cover ?? a.ogImage)} alt="" loading="lazy" className="aspect-[1200/630] w-full rounded-xl object-cover transition duration-500 group-hover:opacity-90" />
                <span className="mt-4 block text-[11px] font-semibold uppercase tracking-[0.16em]" style={{ color: HEADLINE_COLORS[a.section] }}>
                  {t(`sections.${a.section}.name`)} · {t(`articles.format.${a.cardFormat}`)}
                </span>
                <span className="mt-2 block text-lg font-medium leading-snug text-white group-hover:underline group-hover:decoration-white/40 group-hover:underline-offset-4">{a.title}</span>
                {a.hook && <span className="mt-1.5 block text-sm text-white/55">{a.hook}</span>}
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
