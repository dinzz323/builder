'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Input, Label } from '@/components/ui/input';
import { Card } from '@/components/ui/card';

export function AdminLoginForm({ step }: { step: 1 | 2 }) {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [pw, setPw] = useState('');
  const [err, setErr] = useState('');
  const [loading, setLoading] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true); setErr('');
    const url = step === 1 ? '/api/admin/login' : '/api/admin/login/step2';
    const body = step === 1 ? { email, password1: pw } : { password2: pw };
    const res = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    const j = await res.json().catch(() => ({}));
    setLoading(false);
    if (!res.ok) return setErr(j.error ?? 'Login gagal');
    router.push(step === 1 ? '/admin/login/step2' : '/admin/dashboard');
    router.refresh();
  }

  return (
    <main className="mx-auto flex min-h-screen max-w-md items-center p-4">
      <Card className="w-full space-y-4">
        <h1 className="aurora-text text-3xl font-extrabold">Admin {step === 1 ? '— Langkah 1' : '— Langkah 2'}</h1>
        <form onSubmit={submit} className="space-y-4">
          {step === 1 && <div><Label>Email</Label><Input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="username" /></div>}
          <div><Label>{step === 1 ? 'Password 1' : 'Password 2'}</Label><Input type="password" required value={pw} onChange={(e) => setPw(e.target.value)} autoComplete="current-password" /></div>
          {err && <p className="text-sm text-rose-300" role="alert">{err}</p>}
          <Button className="w-full" disabled={loading}>{loading ? 'Memeriksa...' : step === 1 ? 'Lanjut' : 'Masuk'}</Button>
        </form>
      </Card>
    </main>
  );
}
