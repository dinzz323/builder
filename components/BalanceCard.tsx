'use client';
import { useEffect, useState } from 'react';
import { formatRupiah } from '@/lib/utils';

export function BalanceCard({ balance, username }: { balance: number; username: string }) {
  const [shown, setShown] = useState(0);
  useEffect(() => {
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce) { setShown(balance); return; }
    const start = performance.now();
    const from = 0;
    let raf = 0;
    const tick = (t: number) => {
      const p = Math.min((t - start) / 1200, 1);
      setShown(Math.round(from + (balance - from) * (1 - Math.pow(1 - p, 3))));
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [balance]);

  return (
    <div className="glass glow p-6">
      <p className="text-sm text-slate-300">Saldo {username}</p>
      <p className="aurora-text mt-1 text-4xl font-extrabold tabular-nums sm:text-5xl">{formatRupiah(shown)}</p>
    </div>
  );
}
