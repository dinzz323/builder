'use client';
import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { createSupabaseBrowser } from '@/lib/supabase/client';
import { Button } from '@/components/ui/button';
import { Input, Label } from '@/components/ui/input';
import { Card } from '@/components/ui/card';

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [err, setErr] = useState('');
  const [loading, setLoading] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true); setErr('');
    const { error } = await createSupabaseBrowser().auth.signInWithPassword({ email, password });
    setLoading(false);
    if (error) return setErr('Email atau password salah.');
    router.push('/dashboard'); router.refresh();
  }

  return (
    <main className="mx-auto flex min-h-screen max-w-md items-center p-4">
      <Card className="w-full space-y-4">
        <h1 className="aurora-text text-3xl font-extrabold">Masuk</h1>
        <form onSubmit={submit} className="space-y-4">
          <div><Label>Email</Label><Input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" /></div>
          <div><Label>Password</Label><Input type="password" required value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" /></div>
          {err && <p className="text-sm text-rose-300" role="alert">{err}</p>}
          <Button className="w-full" disabled={loading}>{loading ? 'Memproses...' : 'Masuk'}</Button>
        </form>
        <p className="text-center text-sm text-slate-300">Belum punya akun? <Link href="/register" className="text-violet-300 underline">Daftar</Link></p>
      </Card>
    </main>
  );
}
