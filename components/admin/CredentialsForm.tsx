'use client';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input, Label } from '@/components/ui/input';

export function CredentialsForm() {
  const [f, setF] = useState({ currentPassword1: '', currentPassword2: '', email: '', password1: '', password2: '' });
  const [msg, setMsg] = useState<{ ok: boolean; t: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement>) => setF({ ...f, [k]: e.target.value });

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true); setMsg(null);
    const res = await fetch('/api/admin/credentials', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(f) });
    const j = await res.json().catch(() => ({}));
    setBusy(false);
    if (!res.ok) return setMsg({ ok: false, t: j.error ?? 'Gagal menyimpan' });
    setMsg({ ok: true, t: 'Kredensial diperbarui. Gunakan yang baru saat login berikutnya.' });
    setF({ currentPassword1: '', currentPassword2: '', email: '', password1: '', password2: '' });
  }
  return (
    <form onSubmit={save} className="grid gap-3 sm:grid-cols-2">
      <div><Label>Password 1 saat ini</Label><Input type="password" required value={f.currentPassword1} onChange={set('currentPassword1')} autoComplete="off" /></div>
      <div><Label>Password 2 saat ini</Label><Input type="password" required value={f.currentPassword2} onChange={set('currentPassword2')} autoComplete="off" /></div>
      <div className="sm:col-span-2"><Label>Email admin baru</Label><Input type="email" required value={f.email} onChange={set('email')} /></div>
      <div><Label>Password 1 baru (min. 10)</Label><Input type="password" required minLength={10} value={f.password1} onChange={set('password1')} autoComplete="new-password" /></div>
      <div><Label>Password 2 baru (min. 10, beda)</Label><Input type="password" required minLength={10} value={f.password2} onChange={set('password2')} autoComplete="new-password" /></div>
      {msg && <p className={`text-sm sm:col-span-2 ${msg.ok ? 'text-emerald-300' : 'text-rose-300'}`} role="alert">{msg.t}</p>}
      <div className="sm:col-span-2"><Button disabled={busy}>{busy ? 'Menyimpan...' : 'Simpan kredensial'}</Button></div>
    </form>
  );
}
