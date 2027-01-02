'use client';

/**
 * En siffra som räknar upp från 0 när sidan öppnas (ca 1,2 s, mjuk inbromsning).
 * Servern skriver ut slutvärdet, så siffran stämmer även utan JavaScript.
 * Vid "minska rörelse" visas slutvärdet direkt.
 */
import { useEffect, useState } from 'react';

export function CountUp({ to, delay = 0, duration = 1200 }: { to: number; delay?: number; duration?: number }) {
  const [v, setV] = useState(to);

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    setV(0);
    let raf = 0;
    const start = performance.now() + delay;
    const step = (now: number) => {
      const p = Math.min(1, Math.max(0, (now - start) / duration));
      setV(Math.round(to * (1 - Math.pow(1 - p, 3))));
      if (p < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [to, delay, duration]);

  return <>{v}</>;
}
