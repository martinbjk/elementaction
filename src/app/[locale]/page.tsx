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
import { CountUp } from '@/components/CountUp';
import { ShareButton } from '@/components/ShareButton';
import { SITE_URL } from '@/lib/site';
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
      return [s, e ? { name: e.name, date: e.startDate.slice(0, 10) >= today ? e.startDate.slice(0, 10) : '', slug: e.slug, days: Math.round((Date.parse(e.startDate.slice(0, 10)) - Date.parse(today)) / 86_400_000) } : null];
    })
  ) as Record<SectionId, { name: string; date: string; slug: string; days: number } | null>;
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
        t: e.startDate,
        pro: e.level === 'pro'
      }))
  );

  return (
    <div data-section="home" className="surface-home">
      {/* HERO: rubriken och siffrorna till vänster, live-panelen till höger (på mobil mellan dem).
          Vågen ligger längst ner och går in under korten, så att heron och korten hänger ihop. */}
      <div className="relative overflow-hidden">
        <HeroWave />
        {/* Vågens nederkant tonas ut i sidans färg, där korten tar vid — ingen hård kant. */}
        <div aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-b from-transparent to-[#0e0f11] md:h-24" />
        <div className="relative mx-auto grid max-w-7xl gap-x-14 gap-y-6 px-4 pb-[118px] pt-9 sm:px-6 sm:pb-[170px] sm:pt-14 md:pb-[200px] md:pt-20 lg:grid-cols-[1.45fr_1fr]">
          <div>
            <p className="hero-rise text-white/60">{t('home.kicker')}</p>
            {/* Ett typsnitt för alla fyra orden; orden tänds ett i taget i sin sektionsfärg. */}
            <h1 className="mt-2 text-[clamp(2.3rem,5.6vw,4.4rem)] font-bold leading-[1.02] tracking-[-0.035em]">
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
          </div>

          {/* LIVE-panelen: nästa stora event med tickande nedräkning. */}
          <div className="lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:self-end">
            <HeroLive events={nowEvents} initial={computeNow(nowEvents, new Date())} />
          </div>

          {/* Siffrorna: räknar upp när sidan öppnas; pricken visar vilket element siffran hör till. */}
          <div className="grid grid-cols-4 gap-x-3 gap-y-5 sm:flex sm:flex-wrap sm:items-end sm:gap-x-10 sm:gap-y-6 lg:col-start-1 lg:row-start-2">
            {[
              { n: totalEvents, label: t('home.statLabels.events'), href: '/explore?type=event', c: '#44d62c' },
              { n: verifiedIndoorSkateparks.length, label: t('home.statLabels.parks'), href: '/explore?type=park', c: HEADLINE_COLORS.skateboard },
              { n: verifiedWavePools.length, label: t('home.statLabels.pools'), href: '/explore?type=pool', c: HEADLINE_COLORS.surfing },
              { n: mapPlaces, label: t('home.statLabels.places'), href: '/explore', c: HEADLINE_COLORS.snowboard }
            ].map((x, i) => (
              <div key={x.label} className="hero-rise" style={{ animationDelay: `${0.6 + i * 0.08}s` }}>
                <Link href={x.href} className="group block">
                  <span className="block text-[1.7rem] font-bold tabular-nums leading-none tracking-tight text-white transition group-hover:text-white/80 sm:text-5xl sm:leading-tight">
                    <CountUp to={x.n} delay={600 + i * 80} />
                  </span>
                  <span className="mt-1.5 flex items-start gap-1.5 min-w-0 text-[11px] leading-tight text-white/60 [hyphens:auto] [overflow-wrap:break-word] group-hover:text-white/85 sm:items-center sm:gap-2 sm:text-sm">
                    <span aria-hidden className="mt-[3px] h-2 w-2 shrink-0 rounded-full sm:mt-0" style={{ background: x.c, boxShadow: `0 0 0 3px ${x.c}26` }} />
                    {x.label}
                  </span>
                </Link>
              </div>
            ))}
            <div className="hero-rise col-span-4 flex flex-wrap items-center gap-3 sm:col-span-1 sm:pb-1" style={{ animationDelay: '0.95s' }}>
              <Link href="/explore" className="inline-flex items-center gap-2 rounded-full bg-white px-5 py-2.5 text-sm font-semibold text-[#0e0f11] transition hover:bg-white/85">
                {t('home.exploreCta')}
              </Link>
              {/* Dela hela sajten: telefonens delningsmeny, annars kopieras länken. Förhandsbilden är /brand/og-image.png. */}
              <ShareButton
                url={`${SITE_URL}/${locale}/`}
                title={t('meta.siteTitle')}
                text={t('meta.siteDescription')}
                className="inline-flex items-center gap-2 rounded-full border border-white/30 px-5 py-2.5 text-sm font-semibold text-white transition hover:border-white hover:bg-white/10"
              />
            </div>
          </div>
        </div>
      </div>

      <ElementPanels locale={locale} counts={counts} next={nextPerSection} />

      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 md:py-28">
        <HomeNow events={nowEvents} initial={computeNow(nowEvents, new Date())} locale={locale} buildDate={new Date().toISOString().slice(0, 10)} />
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
