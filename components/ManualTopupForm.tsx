'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { createSupabaseBrowser } from '@/lib/supabase/client';
import { Button } from '@/components/ui/button';
import { Input, Label } from '@/components/ui/input';

export function ManualTopupForm() {
  const router = useRouter();
  const [amount, setAmount] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState('');
  const [ok, setOk] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setErr(''); setOk(false);
    if (!file) return setErr('Pilih foto bukti transfer.');
    if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) return setErr('Format harus PNG, JPG, atau WEBP.');
    if (file.size > 5 * 1024 * 1024) return setErr('Ukuran maksimal 5 MB.');
    setLoading(true);
    try {
      const supabase = createSupabaseBrowser();
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Sesi habis, masuk ulang.');
      const ext = file.type === 'image/png' ? 'png' : file.type === 'image/webp' ? 'webp' : 'jpg';
      const path = `${user.id}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
      const up = await supabase.storage.from('payment-proofs').upload(path, file, { contentType: file.type });
      if (up.error) throw new Error('Upload bukti gagal.');
      const res = await fetch('/api/topup-manual', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ amount: Number(amount), proofPath: path }) });
      const j = await res.json();
      if (!res.ok) throw new Error(j.error ?? 'Gagal mengirim permintaan');
      setOk(true); setAmount(''); setFile(null); router.refresh();
    } catch (e) { setErr((e as Error).message); } finally { setLoading(false); }
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      <div><Label>Nominal transfer</Label><Input inputMode="numeric" required value={amount} onChange={(e) => setAmount(e.target.value.replace(/\D/g, ''))} placeholder="Contoh: 50000" /></div>
      <div><Label>Bukti transfer (foto)</Label><Input type="file" accept="image/png,image/jpeg,image/webp" required onChange={(e) => setFile(e.target.files?.[0] ?? null)} /></div>
      {err && <p className="text-sm text-rose-300" role="alert">{err}</p>}
      {ok && <p className="text-sm text-emerald-300">Permintaan terkirim. Admin akan memverifikasi, saldo bertambah setelah disetujui.</p>}
      <Button className="w-full" disabled={loading || Number(amount) < 1000}>{loading ? 'Mengirim...' : 'Kirim bukti transfer'}</Button>
    </form>
  );
}
