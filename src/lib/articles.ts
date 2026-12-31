import fs from 'node:fs';
import path from 'node:path';
import matter from 'gray-matter';
import { z } from 'zod';
import { locales, type Locale } from '@/i18n/config';
import { SECTIONS, type SectionId } from './sections';

export * from './articles-shared';

/**
 * SERVER-ONLY. Artiklar ligger i content/articles/<sektion>/<språk>/<slug>.md
 * med samma frontmatter som på skateboardeventcalendar.com. Saknas en
 * artikel på besökarens språk visas den engelska versionen med en notis.
 *
 * Nytt fält: `kind: "design"` gör att artikeln visas under fliken Design
 * i stället för Artiklar. Utelämnat = vanlig artikel.
 *
 * Fält för korten (alla valfria):
 *   format   guide | list | reportage | history | design | explainer
 *            Visas som etikett på kortet. Utelämnat = räknas fram
 *            (design → design, category "guide"/"history" → samma, annars reportage).
 *   hook     En kort krok, max 60 tecken, helst med en siffra ur artikeln:
 *            "22 pools and what a session costs". Visas i accentfärg på kortet.
 *   checked  YYYY-MM-DD — när fakta senast kontrollerades. Utelämnat = date.
 *   cover + coverAlt, coverCredit, coverLicense, coverLicenseUrl, coverSource
 *            Omslagsfoto med fotograf och licens (bildtexten byggs av fälten).
 * Lästiden räknas fram av texten (220 ord per minut).
 */
const ARTICLES_DIR = path.join(process.cwd(), 'content', 'articles');
const FALLBACK_LOCALE: Locale = 'en';

const isLocale = (v: string): v is Locale => (locales as readonly string[]).includes(v);

export const ArticleFrontmatterSchema = z.object({
  title: z.string().min(1),
  slug: z.string().regex(/^[a-z0-9-]+$/, 'slug får bara innehålla a-z, 0-9 och bindestreck'),
  category: z.string().min(1),
  kind: z.enum(['article', 'design']).default('article'),
  lang: z.string().refine(isLocale, 'lang måste vara en känd språkkod (se src/i18n/config.ts)'),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'date måste vara på formen YYYY-MM-DD'),
  excerpt: z.string().min(1),
  metaDescription: z.string().min(1).optional(),
  author: z.string().min(1).optional(),
  ogImage: z.string().regex(/^\/images\/articles\/.+/, 'ogImage måste vara en /images/articles/…-sökväg'),
  tags: z.array(z.string()).optional(),
  format: z.enum(['guide', 'list', 'reportage', 'history', 'design', 'explainer']).optional(),
  hook: z.string().min(1).max(60, 'hook får vara högst 60 tecken').optional(),
  checked: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'checked måste vara på formen YYYY-MM-DD').optional(),
  // Omslagsfoto (valfritt). Visas överst i artikeln och på korten i stället för OG-grafiken.
  // Alla fyra credit-fälten krävs när cover finns, så att fotograf och licens alltid anges.
  cover: z.string().startsWith('/images/').optional(),
  coverAlt: z.string().optional(),
  coverCredit: z.string().optional(),
  coverLicense: z.string().optional(),
  coverLicenseUrl: z.string().url().optional(),
  coverSource: z.string().url().optional()
}).refine((d) => !d.cover || (d.coverAlt && d.coverCredit && d.coverLicense && d.coverLicenseUrl && d.coverSource), {
  message: 'cover kräver coverAlt, coverCredit, coverLicense, coverLicenseUrl och coverSource'
});

export type ArticleFormat = NonNullable<z.infer<typeof ArticleFrontmatterSchema>['format']>;

export type ArticleFrontmatter = z.infer<typeof ArticleFrontmatterSchema>;

export interface Article extends ArticleFrontmatter {
  section: SectionId;
  content: string;
  isFallback: boolean;
  /** Alltid satt: frontmatterns format, eller framräknat. */
  cardFormat: ArticleFormat;
  /** Ungefärlig lästid i minuter. */
  readMinutes: number;
  ogImageWidth?: number;
  ogImageHeight?: number;
}

function readPngSize(absPath: string): { width: number; height: number } | undefined {
  let fd: number | undefined;
  try {
    fd = fs.openSync(absPath, 'r');
    const header = Buffer.alloc(24);
    if (fs.readSync(fd, header, 0, 24, 0) < 24) return undefined;
    if (header.readUInt32BE(0) !== 0x89504e47) return undefined;
    return { width: header.readUInt32BE(16), height: header.readUInt32BE(20) };
  } catch {
    return undefined;
  } finally {
    if (fd !== undefined) fs.closeSync(fd);
  }
}

/** Lästid: räknar ord i löptexten (utan kod, bildlänkar och tabelltecken), 220 ord/min. */
function readMinutes(markdown: string): number {
  const text = markdown
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/!\[[^\]]*\]\([^)]*\)/g, ' ')
    .replace(/\]\([^)]*\)/g, ']')
    .replace(/[#>*_|`\-[\]]/g, ' ');
  const words = text.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;
  return Math.max(1, Math.round(words / 220));
}

function listFiles(section: SectionId, locale: string): string[] {
  const dir = path.join(ARTICLES_DIR, section, locale);
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir).filter((f) => f.endsWith('.md'));
}

function parse(section: SectionId, locale: string, file: string): Article {
  const rel = `content/articles/${section}/${locale}/${file}`;
  const { data, content } = matter(fs.readFileSync(path.join(ARTICLES_DIR, section, locale, file), 'utf-8'));
  const result = ArticleFrontmatterSchema.safeParse(data);
  if (!result.success) {
    const issues = result.error.issues.map((i) => `  - ${i.path.join('.')}: ${i.message}`).join('\n');
    throw new Error(`Frontmatter-fel i ${rel}:\n${issues}`);
  }
  if (result.data.slug !== file.replace(/\.md$/, '')) {
    throw new Error(`${rel}: "slug" (${result.data.slug}) matchar inte filnamnet.`);
  }
  const size = readPngSize(path.join(process.cwd(), 'public', result.data.ogImage));
  const fm = result.data;
  const cardFormat: ArticleFormat =
    fm.format ?? (fm.kind === 'design' ? 'design' : fm.category === 'guide' ? 'guide' : fm.category === 'history' ? 'history' : 'reportage');
  return {
    ...fm,
    section,
    content,
    isFallback: false,
    cardFormat,
    readMinutes: readMinutes(content),
    ogImageWidth: size?.width,
    ogImageHeight: size?.height
  };
}

/** Alla artiklar (båda sorterna) i en sektion för ett språk, nyast först. */
export function getSectionContent(section: SectionId, locale: string): Article[] {
  const primary = listFiles(section, locale).map((f) => parse(section, locale, f));
  const have = new Set(primary.map((a) => a.slug));
  const fallback =
    locale === FALLBACK_LOCALE
      ? []
      : listFiles(section, FALLBACK_LOCALE)
          .map((f) => parse(section, FALLBACK_LOCALE, f))
          .filter((a) => !have.has(a.slug))
          .map((a) => ({ ...a, isFallback: true }));
  return [...primary, ...fallback].sort((a, b) => b.date.localeCompare(a.date));
}

/** Alla texter i sektionen, både vanliga artiklar och designinlägg (de senare märks "Design" på kortet). */
export function getArticles(section: SectionId, locale: string): Article[] {
  return getSectionContent(section, locale);
}

export function getDesignPieces(section: SectionId, locale: string): Article[] {
  return getSectionContent(section, locale).filter((a) => a.kind === 'design');
}

export function getArticle(section: SectionId, locale: string, slug: string): Article | undefined {
  return getSectionContent(section, locale).find((a) => a.slug === slug);
}

/** Språken där artikeln finns på riktigt (inte som engelsk reserv). */
export function getArticleLocales(section: SectionId, slug: string): string[] {
  return locales.filter((l) => listFiles(section, l).includes(`${slug}.md`));
}

export function getArticleSlugs(section: SectionId): string[] {
  const slugs = new Set<string>();
  for (const locale of locales) for (const f of listFiles(section, locale)) slugs.add(f.replace(/\.md$/, ''));
  return [...slugs];
}

/** Senaste artiklarna över alla sektioner (för startsidan). */
export function getLatestAcrossSections(locale: string, limit: number): Article[] {
  return SECTIONS.flatMap((s) => getSectionContent(s, locale))
    .sort((a, b) => b.date.localeCompare(a.date))
    .slice(0, limit);
}

/**
 * "Läs också": de artiklar som liknar den här mest, från alla sektioner.
 * Poäng: 3 per gemensam tagg, 2 för samma kategori, 1 för samma sektion.
 * Lika poäng → nyast först. Artiklar utan något gemensamt visas inte,
 * utom när det behövs för att fylla ut listan (då nyast i samma sektion).
 */
export function getRelatedArticles(article: Article, locale: string, limit = 3): Article[] {
  const tags = new Set((article.tags ?? []).map((t) => t.toLowerCase()));
  const all = SECTIONS.flatMap((s) => getSectionContent(s, locale)).filter((a) => a.slug !== article.slug);
  const scored = all
    .map((a) => {
      const shared = (a.tags ?? []).filter((t) => tags.has(t.toLowerCase())).length;
      const score = shared * 3 + (a.category === article.category ? 2 : 0) + (a.section === article.section ? 1 : 0);
      return { a, score };
    })
    .sort((x, y) => y.score - x.score || y.a.date.localeCompare(x.a.date));
  return scored.slice(0, limit).map((x) => x.a);
}
