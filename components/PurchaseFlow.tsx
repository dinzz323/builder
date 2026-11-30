'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Input, Label } from '@/components/ui/input';
import { Card, CardTitle } from '@/components/ui/card';
import { Dialog } from '@/components/ui/dialog';
import { ProductPicker, type Product } from '@/components/ProductPicker';
import { OperatorBadge } from '@/components/OperatorBadge';
import { detectOperator, normalizePhone } from '@/lib/operator-detect';
import { cn, formatRupiah } from '@/lib/utils';

type Category = 'ewallet' | 'pulsa' | 'data' | 'token_listrik' | 'game';
const META: Record<Category, { title: string; providers?: string[]; operator?: boolean; label: string; placeholder: string }> = {
  ewallet: { title: 'Transfer E-Wallet', providers: ['DANA', 'GoPay', 'OVO', 'ShopeePay', 'LinkAja'], label: 'Nomor e-wallet tujuan', placeholder: '08123456789' },
  pulsa: { title: 'Jual Pulsa', operator: true, label: 'Nomor HP', placeholder: '08123456789' },
  data: { title: 'Paket Data', operator: true, label: 'Nomor HP', placeholder: '08123456789' },
  token_listrik: { title: 'Token Listrik', providers: ['PLN'], label: 'ID Pelanggan / No. Meter', placeholder: '12345678901' },
  game: { title: 'Top Up Game', providers: ['Free Fire', 'Mobile Legends', 'Genshin Impact', 'Roblox'], label: 'User ID', placeholder: 'User ID game' },
};

export function PurchaseFlow({ category }: { category: Category }) {
  const meta = META[category];
  const router = useRouter();
  const [chosen, setChosen] = useState<string>(meta.providers?.[0] ?? '');
  const [target, setTarget] = useState('');
  const [name, setName] = useState('');
  const [zone, setZone] = useState('');
  const [products, setProducts] = useState<Product[]>([]);
  const [selected, setSelected] = useState<Product | null>(null);
  const [confirm, setConfirm] = useState(false);
  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  const operator = meta.operator ? detectOperator(target) : null;
  const provider = meta.operator ? operator ?? '' : chosen;
  const needZone = category === 'game' && provider === 'Mobile Legends';
  const needName = category === 'ewallet';

  useEffect(() => {
    setSelected(null);
    if (!provider) { setProducts([]); return; }
    let cancel = false;
    fetch(`/api/products?category=${category}&provider=${encodeURIComponent(provider)}`)
      .then((r) => r.json())
      .then((j) => { if (!cancel) setProducts(j.products ?? []); })
      .catch(() => { if (!cancel) setProducts([]); });
    return () => { cancel = true; };
  }, [category, provider]);

  const total = selected ? Number(selected.price) + Number(selected.admin_fee) : 0;
  const valid = !!selected && target.length >= 3 && (!needName || name.trim().length >= 2) && (!needZone || zone.length >= 1);

  async function pay() {
    if (!selected) return;
    setLoading(true); setMsg(null);
    try {
      const res = await fetch('/api/purchase', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ productId: selected.id, targetNumber: meta.operator ? normalizePhone(target) : target.trim(), targetName: name || undefined, zoneId: needZone ? zone : undefined }),
      });
      const j = await res.json();
      if (!res.ok) throw new Error(j.error ?? 'Transaksi gagal');
      setMsg({ ok: true, text: 'Order terkirim ke admin. Saldo sudah dipotong; pantau statusnya di Beranda.' });
      setSelected(null); setTarget(''); setName(''); setZone('');
      router.refresh();
    } catch (e) { setMsg({ ok: false, text: (e as Error).message }); } finally { setLoading(false); setConfirm(false); }
  }

  return (
    <Card className="space-y-5">
      <CardTitle>{meta.title}</CardTitle>

      {meta.providers && meta.providers.length > 1 && (
        <div className="flex flex-wrap gap-2">
          {meta.providers.map((p) => (
            <button key={p} type="button" onClick={() => setChosen(p)} className={cn('rounded-full border px-4 py-1.5 text-sm transition', chosen === p ? 'border-violet-400 bg-violet-500/25' : 'border-white/15 bg-white/5 hover:bg-white/10')}>{p}</button>
          ))}
        </div>
      )}

      <div>
        <Label>{meta.label}</Label>
        <Input inputMode={category === 'game' ? 'text' : 'numeric'} value={target} onChange={(e) => setTarget(e.target.value)} placeholder={meta.placeholder} />
        {meta.operator && <div className="mt-2"><OperatorBadge operator={operator} /></div>}
      </div>
      {needZone && <div><Label>Zone ID</Label><Input inputMode="numeric" value={zone} onChange={(e) => setZone(e.target.value.replace(/\D/g, ''))} placeholder="Contoh: 2001" /></div>}
      {needName && <div><Label>Nama penerima</Label><Input value={name} onChange={(e) => setName(e.target.value)} placeholder="Sesuai nama di e-wallet" /></div>}

      <div>
        <Label>Pilih produk</Label>
        <ProductPicker products={category === 'pulsa' ? products.filter((p) => Number(p.nominal) >= 5000) : products} selectedId={selected?.id ?? null} onSelect={setSelected} />
      </div>

      {selected && (
        <div className="rounded-xl bg-white/5 p-3 text-sm">
          <div className="flex justify-between"><span>Harga</span><span>{formatRupiah(selected.price)}</span></div>
          <div className="flex justify-between"><span>Biaya admin</span><span>{formatRupiah(selected.admin_fee)}</span></div>
          <div className="mt-1 flex justify-between border-t border-white/10 pt-1 font-bold"><span>Total</span><span>{formatRupiah(total)}</span></div>
        </div>
      )}

      {msg && <p className={cn('text-sm', msg.ok ? 'text-emerald-300' : 'text-rose-300')} role="alert">{msg.text}</p>}
      <Button className="w-full" disabled={!valid} onClick={() => setConfirm(true)}>Lanjut ke pembayaran</Button>

      <Dialog open={confirm} onClose={() => !loading && setConfirm(false)} title="Pastikan nomor benar">
        <div className="space-y-3 text-sm">
          <p className="rounded-lg bg-amber-500/15 p-3 text-amber-200">Transaksi tidak dapat dibatalkan oleh Anda. Periksa kembali tujuan sebelum membayar.</p>
          <dl className="space-y-1">
            <div className="flex justify-between"><dt className="text-slate-400">Produk</dt><dd>{selected?.name}</dd></div>
            <div className="flex justify-between"><dt className="text-slate-400">Tujuan</dt><dd className="font-mono">{target}{needZone ? ` (${zone})` : ''}</dd></div>
            {name && <div className="flex justify-between"><dt className="text-slate-400">Penerima</dt><dd>{name}</dd></div>}
            <div className="flex justify-between font-bold"><dt>Total dipotong dari saldo</dt><dd>{formatRupiah(total)}</dd></div>
          </dl>
          <div className="flex gap-2 pt-2">
            <Button variant="outline" className="flex-1" disabled={loading} onClick={() => setConfirm(false)}>Periksa lagi</Button>
            <Button className="flex-1" disabled={loading} onClick={pay}>{loading ? 'Memproses...' : 'Bayar sekarang'}</Button>
          </div>
        </div>
      </Dialog>
    </Card>
  );
}
