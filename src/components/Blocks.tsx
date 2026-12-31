import { getTranslations } from 'next-intl/server';
import { Link } from '@/i18n/navigation';
import type { ReactNode } from 'react';
import { formatArticleDate, type Article } from '@/lib/articles';
import type { DesignItem } from '@/lib/design-wall';
import { withBase } from '@/lib/base-path';

/** Rubrik för ett innehållsblock, med valfri "se alla"-länk till höger. */
export function BlockHeader({ title, href, linkText, as: Tag = 'h2' }: { title: string; href?: string; linkText?: string; as?: 'h1' | 'h2' }) {
  return (
    <div className="flex items-end justify-between gap-4 border-b border-sec-line/20 pb-3">
      <Tag className="font-head text-2xl leading-tight text-sec-ink sm:text-3xl">{title}</Tag>
      {href && linkText && (
        <Link href={href} className="shrink-0 text-sm font-medium text-sec-ink underline decoration-sec-accent decoration-2 underline-offset-4 hover:text-sec-accent">
          {linkText}
        </Link>
      )}
    </div>
  );
}

/** Tomt läge: säger rakt ut vad som saknas och att det är på väg. */
export function EmptyState({ title, body, children }: { title: string; body: string; children?: ReactNode }) {
  return (
    <div className="rounded-2xl border border-dashed border-sec-line/30 px-6 py-12 text-center">
      <p className="font-head text-xl text-sec-ink">{title}</p>
      <p className="mx-auto mt-2 max-w-md text-sec-muted">{body}</p>
      {children}
    </div>
  );
}

/**
 * ARTIKELKORTET. Uppifrån: bild, etikett (typ + ev. "EN"), rubrik,
 * krok-siffran i accentfärg, ingress, och sist lästid + när fakta
 * kontrollerades. Allt utom `hook` räknas fram — se lib/articles.ts.
 */
export async function ArticleCard({ article, locale }: { article: Article; locale: string }) {
  const t = await getTranslations({ locale, namespace: 'articles' });
  const checked = formatArticleDate(article.checked ?? article.date, locale);
  return (
    <Link href={`/${article.section}/articles/${article.slug}`} className="group flex h-full flex-col overflow-hidden rounded-2xl border border-sec-line/15 bg-sec-card/70 transition hover:-translate-y-0.5 hover:border-sec-accent/70">
      <span className="block aspect-[1200/630] overflow-hidden bg-sec-deep">
        {/* eslint-disable-next-line @next/next/no-img-element -- statisk export, ingen bildoptimering */}
        <img src={withBase(article.cover ?? article.ogImage)} alt={article.cover ? article.coverAlt ?? '' : ''} loading="lazy" className="h-full w-full object-cover transition duration-500 group-hover:scale-[1.03]" />
      </span>
      <span className="flex flex-1 flex-col p-5">
        <span className="flex flex-wrap items-center gap-2 text-[11px] font-bold uppercase tracking-[0.14em]">
          <span className="rounded-full bg-sec-accent px-2.5 py-1 text-sec-accent-ink">{t(`format.${article.cardFormat}`)}</span>
          {article.isFallback && (
            <span className="rounded-full border border-sec-line/30 px-2 py-0.5 text-sec-muted" title={t('onlyInEnglishNote')}>
              {t('onlyInEnglish')}
            </span>
          )}
        </span>
        <span className="mt-3 font-head text-xl leading-snug text-sec-ink group-hover:underline group-hover:decoration-sec-accent group-hover:underline-offset-4">
          {article.title}
        </span>
        {article.hook && <span className="mt-2 text-[15px] font-semibold leading-snug text-sec-accent">{article.hook}</span>}
        <span className="mt-2 line-clamp-2 text-sm leading-relaxed text-sec-muted">{article.excerpt}</span>
        <span className="mt-auto pt-4 text-xs text-sec-muted">
          {t('readTime', { min: article.readMinutes })} · {t('checked', { date: checked })}
        </span>
      </span>
    </Link>
  );
}

export function DesignWall({ items, fromArticle }: { items: DesignItem[]; fromArticle: string }) {
  return (
    <ul className="columns-1 gap-4 sm:columns-2 lg:columns-3 [&>li]:mb-4">
      {items.map((item) => (
        <li key={item.src} className="break-inside-avoid overflow-hidden rounded-2xl border border-sec-line/15 bg-sec-card/70">
          <a href={withBase(item.src)} target="_blank" rel="noreferrer" className="block bg-white/90">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={withBase(item.src)} alt={item.alt} loading="lazy" className="w-full" />
          </a>
          <p className="px-4 py-3 text-sm text-sec-muted">
            {fromArticle}:{' '}
            <Link href={`/${item.section}/articles/${item.article.slug}`} className="text-sec-ink underline decoration-sec-accent underline-offset-4">
              {item.article.title}
            </Link>
          </p>
        </li>
      ))}
    </ul>
  );
}
