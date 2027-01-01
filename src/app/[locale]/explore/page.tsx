import type { Metadata } from 'next';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { localeAlternates } from '@/lib/seo';
import { SECTIONS, type SectionId } from '@/lib/sections';
import { EXPLORE_TYPES, getExploreItems, type ExploreType } from '@/lib/explore';
import { WorldMap, type WorldMapLabels } from '@/components/WorldMap';

/*
 * VÄRLDSKARTAN — /explore
 * Alla kommande event och alla platser med adress, på en karta.
 * Data räknas fram vid bygget (lib/explore.ts); kartan ritas i webbläsaren.
 */

export async function generateMetadata({ params: { locale } }: { params: { locale: string } }): Promise<Metadata> {
  const t = await getTranslations({ locale, namespace: 'explore' });
  const alternates = localeAlternates(locale, 'explore/');
  return {
    title: t('metaTitle'),
    description: t('metaDescription'),
    alternates,
    openGraph: { title: t('metaTitle'), description: t('metaDescription'), url: alternates.canonical, type: 'website' }
  };
}

export default async function ExplorePage({ params: { locale } }: { params: { locale: string } }) {
  setRequestLocale(locale);
  const t = await getTranslations({ locale });
  const items = getExploreItems();
  const events = items.filter((i) => i.t === 'event').length;

  const labels: WorldMapLabels = {
    all: t('explore.all'),
    sport: t('explore.sport'),
    type: t('explore.type'),
    month: t('explore.month'),
    anyMonth: t('explore.anyMonth'),
    monthNote: t('explore.monthNote'),
    showing: t('explore.showing', { shown: '{shown}', total: '{total}' }),
    readMore: t('explore.readMore'),
    reset: t('explore.reset'),
    copy: t('explore.copy'),
    copied: t('explore.copied'),
    none: t('explore.none'),
    sections: Object.fromEntries(SECTIONS.map((s) => [s, t(`sections.${s}.name`)])) as Record<SectionId, string>,
    types: Object.fromEntries(EXPLORE_TYPES.map((x) => [x, t(`explore.types.${x}`)])) as Record<ExploreType, string>
  };

  return (
    <div className="min-h-screen bg-[#0e0f11] text-white">
      <div className="mx-auto max-w-7xl px-4 pb-16 pt-8 sm:px-6 sm:pt-10">
        {/* Kort rubrik + en rad; kartan är huvudpersonen. */}
        <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
          <h1 className="font-head text-3xl leading-tight sm:text-4xl">{t('explore.title')}</h1>
          <p className="text-sm text-white/55">{t('explore.lead', { events, places: items.length - events })}</p>
        </div>
        <div className="mt-6">
          <WorldMap items={items} locale={locale} labels={labels} />
        </div>
        <p className="mt-4 max-w-3xl text-xs leading-relaxed text-white/50">{t('explore.precision')}</p>
      </div>
    </div>
  );
}
