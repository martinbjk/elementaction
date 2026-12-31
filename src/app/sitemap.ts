import type { MetadataRoute } from 'next';
import { locales, defaultLocale } from '@/i18n/config';
import { SECTIONS, TABS } from '@/lib/sections';
import { getEvents } from '@/lib/events';
import { getArticleLocales, getArticleSlugs } from '@/lib/articles';
import { SITE_URL } from '@/lib/site';

export const dynamic = 'force-static';

/** Alla sidor × alla språk, med hreflang-alternativ per sida. Artiklar och event bara på sina riktiga språk. */
export default function sitemap(): MetadataRoute.Sitemap {
  const paths: string[] = ['', 'about/', 'privacy/', 'tools/', 'tools/surfboard-volume/', 'tools/season-guide/', 'tools/resort-finder/', 'tools/snowboard-size/', 'tools/wetsuit-guide/', 'tools/skate-shop-finder/', 'submit-event/', 'open-data/', 'explore/'];
  for (const s of SECTIONS) {
    paths.push(`${s}/`);
    for (const tab of TABS) paths.push(`${s}/${tab}/`);
  }
  const entries = (p: string, langs: readonly string[]) => {
    const main = langs.includes(defaultLocale) ? defaultLocale : langs[0];
    const languages = Object.fromEntries([...langs.map((l) => [l, `${SITE_URL}/${l}/${p}`]), ['x-default', `${SITE_URL}/${main}/${p}`]]);
    return langs.map((l) => ({ url: `${SITE_URL}/${l}/${p}`, alternates: { languages } }));
  };
  // Artiklar: bara de språk där artikeln finns på riktigt (se articleAlternates i lib/seo).
  const articles = SECTIONS.flatMap((s) =>
    getArticleSlugs(s).flatMap((slug) => entries(`${s}/articles/${slug}/`, getArticleLocales(s, slug)))
  );
  // Event: bara språk där beskrivningen finns på riktigt (i dag en + sv). Övriga språkversioner finns kvar
  // på sajten men listas inte, så att Google inte lägger tid på ~700 nästan identiska sidor.
  const events = SECTIONS.flatMap((s) =>
    getEvents(s).flatMap((e) => {
      const desc = (e as { description?: unknown }).description;
      const has = desc && typeof desc === 'object' ? Object.keys(desc as Record<string, unknown>) : [defaultLocale];
      const langs = locales.filter((l) => has.includes(l));
      return entries(`${s}/calendar/${e.slug}/`, langs.length ? langs : [defaultLocale]);
    })
  );
  return [...paths.flatMap((p) => entries(p, locales)), ...articles, ...events];
}
