import { getTranslations } from 'next-intl/server';
import { Link } from '@/i18n/navigation';
import type { ReactNode } from 'react';
import { type Article } from '@/lib/articles';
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
 * ARTIKELKORTET — rent och redaktionellt: ingen ram, ingen låda.
 * Bild, en liten etikett (typ · EN), rubrik, krok och lästid.
 * Allt utom `hook` räknas fram — se lib/articles.ts.
 */
export async function ArticleCard({ article, locale, lead = false }: { article: Article; locale: string; lead?: boolean }) {
  const t = await getTranslations({ locale, namespace: 'articles' });
  return (
    <Link href={`/${article.section}/articles/${article.slug}`} className="group flex h-full flex-col">
      <span className={`block overflow-hidden rounded-xl bg-sec-deep aspect-[1200/630]`}>
        {/* eslint-disable-next-line @next/next/no-img-element -- statisk export, ingen bildoptimering */}
        <img
          src={withBase(article.cover ?? article.ogImage)}
          alt={article.cover ? article.coverAlt ?? '' : ''}
          loading="lazy"
          className="h-full w-full object-cover transition duration-500 group-hover:scale-[1.02]"
        />
      </span>
      <span className="mt-4 text-[11px] font-semibold uppercase tracking-[0.16em] text-sec-accent">
        {t(`format.${article.cardFormat}`)}
        {article.isFallback && (
          <span className="text-sec-muted" title={t('onlyInEnglishNote')}>
            {' '}· {t('onlyInEnglish')}
          </span>
        )}
      </span>
      <span className={`mt-2 font-head leading-snug text-sec-ink ${lead ? 'text-3xl' : 'text-xl'} group-hover:underline group-hover:decoration-sec-accent/60 group-hover:underline-offset-4`}>
        {article.title}
      </span>
      {article.hook && <span className="mt-1.5 text-[15px] leading-snug text-sec-muted">{article.hook}</span>}
      <span className="mt-3 text-xs text-sec-muted/80">{t('readTime', { min: article.readMinutes })}</span>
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
