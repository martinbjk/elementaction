'use client';

/**
 * HERONS LIVE-RAD: en pulserande prick + "Just nu" + nedräkning till nästa
 * stora event, som EN textrad (ingen låda). Räknas om med dagens datum i
 * webbläsaren; första visningen använder byggdatumet (lib/home-now.ts).
 */
import { useEffect, useState } from 'react';
import { useTranslations } from 'next-intl';
import { Link } from '@/i18n/navigation';
import { computeNow, type NowEvent, type NowState } from '@/lib/home-now';

const DOT: Record<string, string> = { surfing: '#4a90f0', skateboard: '#c9ced4', snowboard: '#9fd3ff', inspiration: '#44d62c' };
/** Live-lampan är alltid grön, oavsett sport. */
const LIVE = '#44d62c';

export function HeroLive({ events, initial }: { events: NowEvent[]; initial: NowState }) {
  const t = useTranslations('home');
  const [now, setNow] = useState<NowState>(initial);
  useEffect(() => setNow(computeNow(events, new Date())), [events]);
  const e = now.next;
  if (!e) return null;
  const when = now.days === -1 ? t('now.ongoing') : now.days === 0 ? t('now.today') : now.days === 1 ? t('now.tomorrow') : t('now.inDays', { n: now.days });

  return (
    <Link href={`/${e.s}/calendar/${e.slug}`} className="hero-rise group inline-flex max-w-full items-center gap-3 text-[15px] sm:text-base" style={{ animationDelay: '0.45s' }}>
      <span className="relative flex h-2.5 w-2.5 shrink-0" aria-hidden>
        <span className="absolute inline-flex h-full w-full animate-ping rounded-full opacity-70" style={{ background: LIVE }} />
        <span className="relative inline-flex h-2.5 w-2.5 rounded-full" style={{ background: LIVE }} />
      </span>
      <span className="shrink-0 text-xs font-bold uppercase tracking-[0.18em] text-white/60">{t('live')}</span>
      <span className="truncate text-white">
        <span className="font-semibold" style={{ color: DOT[e.s] }}>{when}</span>
        <span className="text-white/40"> · </span>
        <span className="font-medium group-hover:underline group-hover:decoration-white/40 group-hover:underline-offset-4">{e.n}</span>
      </span>
      <span aria-hidden className="shrink-0 text-white/40 transition group-hover:translate-x-1 group-hover:text-white">→</span>
    </Link>
  );
}
