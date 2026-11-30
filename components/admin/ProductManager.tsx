'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Input, Label } from '@/components/ui/input';
import { Card, CardTitle } from '@/components/ui/card';
import { formatRupiah } from '@/lib/utils';

type P = { id: string; category: string; provider: string; name: string; nominal: number; price: number; admin_fee: number; is_active: boolean };
const CATS = [['ewallet', 'E-Wallet'], ['pulsa', 'Pulsa'], ['data', 'Paket Data'], ['token_listrik', 'Token Listrik'], ['game', 'Game']];
const PROVIDERS: Record<string, string[]> = {
  ewallet: ['DANA', 'GoPay', 'OVO', 'ShopeePay', 'LinkAja'],
  pulsa: ['Telkomsel', 'Indosat', 'XL', 'Axis', 'Tri', 'Smartfren'],
  data: ['Telkomsel', 'Indosat', 'XL', 'Axis', 'Tri', 'Smartfren'],
  token_listrik: ['PLN'],
  game: ['Free Fire', 'Mobile Legends', 'Genshin Impact', 'Roblox'],
};
const FEES: Record<string, number> = { pulsa: 3000, token_listrik: 2000, data: 500 };
const blank = { category: 'ewallet', provider: 'DANA', name: '', nominal: '', price: '', admin_fee: '0', is_active: true };

export function ProductManager({ products }: { products: P[] }) {
  const router = useRouter();
  const [f, setF] = useState<any>(blank);
  const [editId, setEditId] = useState<string | null>(null);
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);

  const setCat = (category: string) => setF({ ...f, category, provider: PROVIDERS[category][0], admin_fee: String(FEES[category] ?? 0) });

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true); setErr('');
    const body = { ...f, nominal: Number(f.nominal), price: Number(f.price), admin_fee: Number(f.admin_fee), ...(editId ? { id: editId } : {}) };
    const res = await fetch('/api/admin/products', { method: editId ? 'PUT' : 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    const j = await res.json().catch(() => ({}));
    setBusy(false);
    if (!res.ok) return setErr(j.error ?? 'Gagal menyimpan');
    setF(blank); setEditId(null); router.refresh();
  }

  async function remove(id: string) {
    if (!confirm('Hapus produk ini?')) return;
    await fetch(`/api/admin/products?id=${id}`, { method: 'DELETE' });
    router.refresh();
  }

  function edit(p: P) {
    setEditId(p.id);
    setF({ category: p.category, provider: p.provider, name: p.name, nominal: String(p.nominal), price: String(p.price), admin_fee: String(p.admin_fee), is_active: p.is_active });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  return (
    <>
      <Card>
        <CardTitle>{editId ? 'Ubah produk' : 'Tambah produk'}</CardTitle>
        <form onSubmit={save} className="grid gap-3 sm:grid-cols-2">
          <div><Label>Kategori</Label>
            <select className="w-full rounded-xl border border-white/15 bg-slate-900 px-3 py-2.5 text-sm" value={f.category} onChange={(e) => setCat(e.target.value)}>
              {CATS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
            </select></div>
          <div><Label>Provider (harus sama persis)</Label>
            <Input list="providers" value={f.provider} onChange={(e) => setF({ ...f, provider: e.target.value })} required />
            <datalist id="providers">{PROVIDERS[f.category].map((p) => <option key={p} value={p} />)}</datalist></div>
          <div className="sm:col-span-2"><Label>Nama produk</Label><Input value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} placeholder="Contoh: DANA 50.000 / 86 Diamond" required /></div>
          <div><Label>Nominal</Label><Input inputMode="numeric" value={f.nominal} onChange={(e) => setF({ ...f, nominal: e.target.value.replace(/\D/g, '') })} required /></div>
          <div><Label>Harga jual</Label><Input inputMode="numeric" value={f.price} onChange={(e) => setF({ ...f, price: e.target.value.replace(/\D/g, '') })} required /></div>
          <div><Label>Admin fee {FEES[f.category] !== undefined && '(tetap per kategori)'}</Label><Input inputMode="numeric" value={f.admin_fee} disabled={FEES[f.category] !== undefined} onChange={(e) => setF({ ...f, admin_fee: e.target.value.replace(/\D/g, '') })} /></div>
          <label className="flex items-center gap-2 self-end pb-2 text-sm"><input type="checkbox" checked={f.is_active} onChange={(e) => setF({ ...f, is_active: e.target.checked })} /> Aktif</label>
          {err && <p className="text-sm text-rose-300 sm:col-span-2" role="alert">{err}</p>}
          <div className="flex gap-2 sm:col-span-2">
            <Button disabled={busy}>{editId ? 'Simpan perubahan' : 'Tambah produk'}</Button>
            {editId && <Button type="button" variant="outline" onClick={() => { setEditId(null); setF(blank); }}>Batal</Button>}
          </div>
        </form>
      </Card>
      <Card>
        <CardTitle>Daftar produk ({products.length})</CardTitle>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead className="text-xs text-slate-400"><tr><th className="py-2">Kategori</th><th>Provider</th><th>Nama</th><th>Harga</th><th>Fee</th><th>Aktif</th><th /></tr></thead>
            <tbody className="divide-y divide-white/10">
              {products.map((p) => (
                <tr key={p.id}>
                  <td className="py-2">{p.category}</td><td>{p.provider}</td><td>{p.name}</td>
                  <td className="tabular-nums">{formatRupiah(p.price)}</td><td className="tabular-nums">{formatRupiah(p.admin_fee)}</td><td>{p.is_active ? 'Ya' : 'Tidak'}</td>
                  <td className="space-x-1 whitespace-nowrap text-right">
                    <Button variant="outline" className="px-2.5 py-1" onClick={() => edit(p)}>Ubah</Button>
                    <Button variant="danger" className="px-2.5 py-1" onClick={() => remove(p.id)}>Hapus</Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </>
  );
}
