'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Input, Label } from '@/components/ui/input';
import { Card, CardTitle } from '@/components/ui/card';
import { QrisDisplay } from '@/components/QrisDisplay';
import { cn, formatRupiah } from '@/lib/utils';

const PRESETS = [1000, 2000, 5000, 10000, 15000, 20000, 25000, 30000, 35000, 40000, 60000, 80000, 100000];
type Order = { transactionId: string; qrUrl: string; amount: number };

export function TopupAuto() {
  const router = useRouter();
  const [amount, setAmount] = useState('');
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState('');
  const [order, setOrder] = useState<Order | null>(null);
  const [status, setStatus] = useState<'pending' | 'success' | 'expired' | 'failed'>('pending');

  async function create() {
    setErr(''); setLoading(true);
    try {
      const res = await fetch('/api/buatqris/create', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ amount: Number(amount) }) });
      const j = await res.json();
      if (!res.ok) throw new Error(j.error ?? 'Gagal membuat QRIS');
      setOrder(j); setStatus('pending');
    } catch (e) { setErr((e as Error).message); } finally { setLoading(false); }
  }

  // Polling tiap 20 detik (sesuai rate limit BuatQris)
  useEffect(() => {
    if (!order || status !== 'pending') return;
    const id = setInterval(async () => {
      try {
        const r = await fetch(`/api/buatqris/status?transactionId=${encodeURIComponent(order.transactionId)}`, { cache: 'no-store' });
        const j = await r.json();
        if (j.status && j.status !== 'pending') { setStatus(j.status); if (j.status === 'success') router.refresh(); }
      } catch { /* coba lagi di putaran berikutnya */ }
    }, 20000);
    return () => clearInterval(id);
  }, [order, status, router]);

  if (order) {
    return (
      <Card className="space-y-4">
        <CardTitle>Scan untuk membayar</CardTitle>
        <QrisDisplay src={order.qrUrl} amount={order.amount} caption={status === 'pending' ? 'Menunggu pembayaran... status dicek otomatis tiap 20 detik.' : undefined} />
        {status === 'success' && <p className="text-center font-semibold text-emerald-300">Pembayaran diterima. Saldo bertambah {formatRupiah(order.amount)}.</p>}
        {(status === 'expired' || status === 'failed') && <p className="text-center font-semibold text-rose-300">QRIS {status === 'expired' ? 'kedaluwarsa' : 'gagal'}. Buat QRIS baru.</p>}
        {status !== 'pending' && <Button className="w-full" onClick={() => { setOrder(null); setAmount(''); }}>Buat top up baru</Button>}
      </Card>
    );
  }

  return (
    <Card className="space-y-4">
      <CardTitle>Top Up Otomatis (QRIS)</CardTitle>
      <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
        {PRESETS.map((p) => (
          <button key={p} type="button" onClick={() => setAmount(String(p))} className={cn('rounded-xl border px-2 py-2 text-sm tabular-nums transition', Number(amount) === p ? 'border-violet-400 bg-violet-500/20' : 'border-white/15 bg-white/5 hover:bg-white/10')}>
            {p.toLocaleString('id-ID')}
          </button>
        ))}
      </div>
      <div><Label>Atau masukkan nominal sendiri</Label><Input inputMode="numeric" value={amount} onChange={(e) => setAmount(e.target.value.replace(/\D/g, ''))} placeholder="Contoh: 50000" /></div>
      {err && <p className="text-sm text-rose-300" role="alert">{err}</p>}
      <Button className="w-full" disabled={loading || Number(amount) < 1000} onClick={create}>{loading ? 'Membuat QRIS...' : 'Buat QRIS'}</Button>
    </Card>
  );
}
