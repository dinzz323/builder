'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

export function QrisUploader() {
  const router = useRouter();
  const [file, setFile] = useState<File | null>(null);
  const [msg, setMsg] = useState<{ ok: boolean; t: string } | null>(null);
  const [busy, setBusy] = useState(false);

  async function upload(e: React.FormEvent) {
    e.preventDefault();
    if (!file) return;
    setBusy(true); setMsg(null);
    const fd = new FormData(); fd.append('file', file);
    const res = await fetch('/api/admin/qris', { method: 'POST', body: fd });
    const j = await res.json().catch(() => ({}));
    setBusy(false);
    if (!res.ok) return setMsg({ ok: false, t: j.error ?? 'Upload gagal' });
    setMsg({ ok: true, t: 'QRIS merchant diperbarui.' }); setFile(null); router.refresh();
  }
  return (
    <form onSubmit={upload} className="space-y-3">
      <Input type="file" accept="image/png,image/jpeg,image/webp" onChange={(e) => setFile(e.target.files?.[0] ?? null)} required />
      {msg && <p className={`text-sm ${msg.ok ? 'text-emerald-300' : 'text-rose-300'}`} role="alert">{msg.t}</p>}
      <Button disabled={busy || !file}>{busy ? 'Mengunggah...' : 'Unggah QRIS'}</Button>
    </form>
  );
}
