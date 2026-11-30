'use client';
import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { createSupabaseBrowser } from '@/lib/supabase/client';
import { registerSchema } from '@/lib/zod-schemas';
import { Button } from '@/components/ui/button';
import { Input, Label } from '@/components/ui/input';
import { Card } from '@/components/ui/card';

export default function RegisterPage() {
  const router = useRouter();
  const [f, setF] = useState({ username: '', email: '', phone: '', password: '' });
  const [err, setErr] = useState('');
  const [info, setInfo] = useState('');
  const [loading, setLoading] = useState(false);
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement>) => setF({ ...f, [k]: e.target.value });

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setErr(''); setInfo('');
    const p = registerSchema.safeParse(f);
    if (!p.success) return setErr(p.error.issues[0]?.message ?? 'Input tidak valid');
    setLoading(true);
    const { data, error } = await createSupabaseBrowser().auth.signUp({
      email: p.data.email, password: p.data.password,
      options: { data: { username: p.data.username, phone: p.data.phone } },
    });
    setLoading(false);
    if (error) return setErr('Pendaftaran gagal: ' + error.message);
    if (data.session) { router.push('/dashboard'); router.refresh(); }
    else setInfo('Pendaftaran berhasil. Cek email Anda untuk konfirmasi, lalu masuk.');
  }

  return (
    <main className="mx-auto flex min-h-screen max-w-md items-center p-4">
      <Card className="w-full space-y-4">
        <h1 className="aurora-text text-3xl font-extrabold">Daftar</h1>
        <form onSubmit={submit} className="space-y-4">
          <div><Label>Username</Label><Input required value={f.username} onChange={set('username')} /></div>
          <div><Label>Email</Label><Input type="email" required value={f.email} onChange={set('email')} autoComplete="email" /></div>
          <div><Label>Nomor HP</Label><Input inputMode="tel" required value={f.phone} onChange={set('phone')} placeholder="08123456789" /></div>
          <div><Label>Password (min. 8 karakter)</Label><Input type="password" required value={f.password} onChange={set('password')} autoComplete="new-password" /></div>
          {err && <p className="text-sm text-rose-300" role="alert">{err}</p>}
          {info && <p className="text-sm text-emerald-300">{info}</p>}
          <Button className="w-full" disabled={loading}>{loading ? 'Memproses...' : 'Buat akun'}</Button>
        </form>
        <p className="text-center text-sm text-slate-300">Sudah punya akun? <Link href="/login" className="text-violet-300 underline">Masuk</Link></p>
      </Card>
    </main>
  );
}
