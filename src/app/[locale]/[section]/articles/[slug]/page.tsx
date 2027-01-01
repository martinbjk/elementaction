import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { Link } from '@/i18n/navigation';
import { SECTIONS, isSection } from '@/lib/sections';
import { formatArticleDate, getArticle, getArticleLocales, getArticleSlugs, getRelatedArticles, type Article } from '@/lib/articles';
import { articleAlternates } from '@/lib/seo';
import { SITE_URL } from '@/lib/site';
import { withBase } from '@/lib/base-path';
import { ARTICLE_EMBEDS } from '@/lib/article-embeds/registry';
import { ArticleMarkdown } from '@/components/ArticleMarkdown';
import { ShareButton } from '@/components/ShareButton';
import { ArticleCard, BlockHeader } from '@/components/Blocks';

type Params = { params: { locale: string; section: string; slug: string } };


export function generateStaticParams({ params }: { params: { section?: string } }) {
  const sections = params.section ? [params.section].filter(isSection) : SECTIONS;
  return sections.flatMap((section) => getArticleSlugs(section).map((slug) => ({ section, slug })));
}

export async function generateMetadata({ params: { locale, section, slug } }: Params): Promise<Metadata> {
  if (!isSection(section)) return {};
  const article = getArticle(section, locale, slug);
  if (!article) return {};
  const description = article.metaDescription ?? article.excerpt;
  const image = {
    url: `${SITE_URL}${article.ogImage}`,
    alt: article.title,
    ...(article.ogImageWidth && article.ogImageHeight ? { width: article.ogImageWidth, height: article.ogImageHeight } : {})
  };
  const alternates = articleAlternates(locale, `${section}/articles/${slug}/`, getArticleLocales(section, slug));
  return {
    title: article.title,
    description,
    alternates,
    openGraph: { title: article.title, description, url: alternates.canonical, type: 'article', images: [image] },
    twitter: { card: 'summary_large_image', title: article.title, description, images: [image] }
  };
}

/**
 * Delar markdown runt den del som en interaktiv embed ersätter (samma
 * system som på skateboardeventcalendar.com, se lib/article-embeds/registry).
 * Hittas inte markörerna stoppas bygget hellre än att innehåll tappas tyst.
 */
function splice(raw: string, s: { from: string; to: string }, slug: string) {
  const content = raw.replace(/\r\n/g, '\n');
  const a = content.indexOf(s.from);
  const b = content.indexOf(s.to);
  if (a === -1 || b === -1 || b <= a) {
    throw new Error(`Artikel-embed för "${slug}": hittade inte markörerna ${JSON.stringify(s.from)} → ${JSON.stringify(s.to)}.`);
  }
  return { before: content.slice(0, a), after: content.slice(b) };
}

function jsonLd(article: Article, locale: string) {
  // Reservsidor (engelsk text på annat språk) pekar på originalet.
  const url = `${SITE_URL}/${article.isFallback ? article.lang : locale}/${article.section}/articles/${article.slug}/`;
  return {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: article.title,
    description: article.excerpt,
    datePublished: article.date,
    inLanguage: article.lang,
    image: [`${SITE_URL}${article.ogImage}`],
    url,
    mainEntityOfPage: url,
    ...(article.author ? { author: { '@type': 'Person', name: article.author } } : {}),
    publisher: { '@type': 'Organization', name: 'Elementaction', url: SITE_URL }
  };
}

export default async function ArticlePage({ params: { locale, section, slug } }: Params) {
  setRequestLocale(locale);
  if (!isSection(section)) notFound();
  const article = getArticle(section, locale, slug);
  if (!article) notFound();
  const t = await getTranslations({ locale, namespace: 'articles' });
  const embed = ARTICLE_EMBEDS[article.slug];
  const parts = embed ? splice(article.content, embed.splice, article.slug) : null;
  const related = getRelatedArticles(article, locale);
  const tAll = await getTranslations({ locale });

  return (
    <article data-pagefind-body>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd(article, locale)) }} />
      <div className="max-w-3xl">
        <Link data-pagefind-ignore href={`/${section}/articles`} className="text-sm text-sec-muted underline-offset-4 hover:text-sec-ink hover:underline">
          {t('backToArticles')}
        </Link>
        <p className="mt-6 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-sec-muted">
          <span className="rounded-full bg-sec-accent px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-[0.14em] text-sec-accent-ink">{t(`format.${article.cardFormat}`)}</span>
          <span>{formatArticleDate(article.date, locale)}</span>
          {article.author && <><span aria-hidden>·</span><span className="font-semibold text-sec-ink">{article.author}</span></>}
          <span aria-hidden>·</span>
          <span>{t('readTime', { min: article.readMinutes })}</span>
          <span aria-hidden>·</span>
          <span>{t('checked', { date: formatArticleDate(article.checked ?? article.date, locale) })}</span>
        </p>
        <h1 className="mt-2 font-head text-[clamp(2rem,5vw,3.5rem)] leading-[1.04] text-sec-ink">{article.title}</h1>
        <p className="mt-5 text-lg leading-relaxed text-sec-ink/85">{article.excerpt}</p>
        <div data-pagefind-ignore className="mt-6 flex flex-wrap items-center gap-3">
          <ShareButton url={`${SITE_URL}/${locale}/${section}/articles/${article.slug}/`} title={article.title} text={article.excerpt} />
          {article.isFallback && <span className="text-sm text-sec-muted">{t('onlyInEnglishNote')}</span>}
        </div>
      </div>

      {/* Omslagsfoto i full bredd, med fotograf och licens. Saknas det visas OG-grafiken i läsytan som förut. */}
      {article.cover && (
        <figure className="mt-10">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={withBase(article.cover)}
            alt={article.coverAlt ?? ''}
            data-pagefind-meta="image[src]"
            className="h-[clamp(220px,46vw,560px)] w-full rounded-3xl object-cover"
          />
          <figcaption className="mt-2 text-xs text-sec-muted">
            {t('photo')}: <a href={article.coverSource} target="_blank" rel="noreferrer noopener" className="underline underline-offset-2 hover:text-sec-ink">{article.coverCredit}</a> / Wikimedia Commons,{' '}
            <a href={article.coverLicenseUrl} target="_blank" rel="noreferrer noopener" className="underline underline-offset-2 hover:text-sec-ink">{article.coverLicense}</a>
          </figcaption>
        </figure>
      )}

      {/* Läsytan: ljust papper i alla sektioner, med sektionens rubrikfont och accentfärg. */}
      <div className="mt-10 rounded-3xl bg-white px-5 py-8 text-neutral-900 shadow-[0_30px_80px_-40px_rgba(0,0,0,0.5)] sm:px-10 sm:py-12 lg:px-16">
        <div className="mx-auto max-w-[44rem]">
          {!article.cover && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={withBase(article.ogImage)}
            alt=""
            width={article.ogImageWidth}
            height={article.ogImageHeight}
            data-pagefind-meta="image[src]"
            className="mb-4 h-auto w-full rounded-xl border border-neutral-200"
          />
          )}
          {embed && parts ? (
            <>
              <ArticleMarkdown content={parts.before} slug={article.slug} />
              <div className="my-8">{embed.render()}</div>
              <ArticleMarkdown content={parts.after} slug={article.slug} />
            </>
          ) : (
            <ArticleMarkdown content={article.content} slug={article.slug} />
          )}
        </div>
      </div>

      {/* Läs också: liknande artiklar från alla sektioner (se getRelatedArticles). Söks inte av Pagefind. */}
      {related.length > 0 && (
        <section data-pagefind-ignore className="mt-16">
          <BlockHeader title={t('related')} />
          <div className="mt-8 grid gap-x-6 gap-y-14 md:grid-cols-2 lg:grid-cols-3">
            {related.map((a) => (
              <ArticleCard key={`${a.section}-${a.slug}`} article={a} locale={locale} />
            ))}
          </div>
        </section>
      )}
    </article>
  );
}
