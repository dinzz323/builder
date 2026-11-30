import Link from 'next/link';

export default function Home() {
  return (
    <main className="mx-auto flex min-h-screen max-w-xl flex-col items-center justify-center gap-6 p-6 text-center">
      <h1 className="aurora-text text-5xl font-extrabold">Aurora Pay</h1>
      <p className="text-slate-300">Top up saldo dengan QRIS, lalu bayar e-wallet, pulsa, paket data, token listrik, dan game dari satu tempat.</p>
      <div className="flex gap-3">
        <Link href="/login" className="btn-aurora glow rounded-xl px-6 py-3 font-semibold">Masuk</Link>
        <Link href="/register" className="glass px-6 py-3 font-semibold">Daftar</Link>
      </div>
    </main>
  );
}
