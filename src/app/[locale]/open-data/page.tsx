import fs from 'node:fs';
import path from 'node:path';
import type { Metadata } from 'next';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { localeAlternates } from '@/lib/seo';
import { withBase } from '@/lib/base-path';
import { SITE_URL, TIP_EMAIL } from '@/lib/site';
import { InfoPage } from '@/components/InfoPage';

/*
 * OPEN DATA
 *
 * Sajtens egna listor som fria JSON- och CSV-filer under CC BY 4.0.
 * Filerna skapas av scripts/export-open-data.ts före varje bygge och
 * hamnar i public/open-data/. Den här sidan läser index.json därifrån,
 * så antal poster och datum uppdateras automatiskt.
 *
 * På den engelska sidan finns schema.org/Dataset-uppmärkning, så att
 * listorna kan dyka upp i Google Dataset Search.
 */

interface CatalogEntry {
  id: string;
  title: string;
  description: string;
  records: number;
  updated: string;
  fields: string[];
  json: string;
  csv: string;
}
interface Catalog {
  attribution: string;
  licenseUrl: string;
  generated: string;
  datasets: CatalogEntry[];
}

function readCatalog(): Catalog {
  const file = path.join(process.cwd(), 'public', 'open-data', 'index.json');
  if (!fs.existsSync(file)) {
    throw new Error('public/open-data/index.json saknas — kör "npx tsx scripts/export-open-data.ts" (körs automatiskt av npm run build).');
  }
  return JSON.parse(fs.readFileSync(file, 'utf-8'));
}

const DATASET_KEYS = ['events', 'indoor-skateparks', 'wave-pools', 'skate-shops', 'snowboard-resorts'] as const;

export async function generateMetadata({ params: { locale } }: { params: { locale: string } }): Promise<Metadata> {
  const t = await getTranslations({ locale, namespace: 'openData' });
  return { title: t('metaTitle'), description: t('metaDescription'), alternates: localeAlternates(locale, 'open-data/') };
}

export default async function OpenDataPage({ params: { locale } }: { params: { locale: string } }) {
  setRequestLocale(locale);
  const t = await getTranslations({ locale, namespace: 'openData' });
  const catalog = readCatalog();
  const fmt = new Intl.NumberFormat(locale);
  const byId = new Map(catalog.datasets.map((d) => [d.id, d]));

  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': catalog.datasets.map((d) => ({
      '@type': 'Dataset',
      name: d.title,
      description: `${d.description} ${d.records} records. Free to use under CC BY 4.0 with attribution to Elementaction.`,
      url: `${SITE_URL}/en/open-data/#${d.id}`,
      license: catalog.licenseUrl,
      isAccessibleForFree: true,
      dateModified: d.updated,
      creator: { '@type': 'Organization', name: 'Elementaction', url: SITE_URL },
      variableMeasured: d.fields,
      distribution: [
        { '@type': 'DataDownload', encodingFormat: 'application/json', contentUrl: d.json },
        { '@type': 'DataDownload', encodingFormat: 'text/csv', contentUrl: d.csv }
      ]
    }))
  };

  return (
    <InfoPage title={t('title')}>
      {locale === 'en' && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />}
      <p>{t('intro')}</p>
      <p>{t('intro2')}</p>

      <h2>{t('datasetsTitle')}</h2>
      {DATASET_KEYS.map((key) => {
        const d = byId.get(key);
        if (!d) return null;
        return (
          <section key={key} id={key} className="rounded-xl border border-white/10 bg-white/[0.03] p-5">
            <h3 className="text-lg font-bold text-white">{t(`ds.${key}.title`)}</h3>
            <p className="mt-2">{t(`ds.${key}.body`)}</p>
            <p className="muted mt-2 text-sm">
              {t('records', { n: fmt.format(d.records) })} · {t('updated', { date: d.updated })}
            </p>
            <p className="mt-3 flex flex-wrap gap-3">
              <a href={withBase(`/open-data/${d.id}.csv`)} download>
                {t('downloadCsv')}
              </a>
              <a href={withBase(`/open-data/${d.id}.json`)} download>
                {t('downloadJson')}
              </a>
            </p>
            <details className="mt-3 text-sm">
              <summary className="cursor-pointer text-white/70">{t('fields')}</summary>
              <p className="mt-2">
                <code>{d.fields.join(', ')}</code>
              </p>
            </details>
          </section>
        );
      })}

      <h2>{t('licenseTitle')}</h2>
      <p>
        {t('licenseBody')}{' '}
        <a href={catalog.licenseUrl} target="_blank" rel="noreferrer noopener">
          Creative Commons Attribution 4.0 (CC BY 4.0)
        </a>
        .
      </p>
      <p>{t('creditBody')}</p>
      <p>
        <code>{catalog.attribution}</code>
      </p>
      <p>{t('creditLink')}</p>

      <h2>{t('notIncludedTitle')}</h2>
      <ul>
        <li>{t('notIncluded1')}</li>
        <li>{t('notIncluded2')}</li>
      </ul>

      <h2>{t('disclaimerTitle')}</h2>
      <p>{t('disclaimerBody')}</p>

      <h2>{t('devTitle')}</h2>
      <p>
        {t('devBody')}{' '}
        <a href={withBase('/open-data/index.json')}>
          <code>/open-data/index.json</code>
        </a>
      </p>

      <h2>{t('contactTitle')}</h2>
      <p>
        {t('contactBody')}{' '}
        <a href={`mailto:${TIP_EMAIL.user}@${TIP_EMAIL.domain}?subject=Open%20data`}>
          {TIP_EMAIL.user}@{TIP_EMAIL.domain}
        </a>
      </p>
    </InfoPage>
  );
}
