import Link from 'next/link';
import { redirect } from 'next/navigation';
import { getAdminSession } from '@/lib/auth-admin';
import { AdminLogout } from '@/components/admin/AdminLogout';

export const dynamic = 'force-dynamic';

const LINKS = [['dashboard', 'Dashboard'], ['users', 'Pengguna'], ['products', 'Produk'], ['transactions', 'Transaksi'], ['qris', 'QRIS Merchant'], ['credentials', 'Kredensial']];

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  if (!(await getAdminSession())) redirect('/admin/login');
  return (
    <div className="mx-auto max-w-6xl space-y-4 p-4">
      <header className="glass flex flex-wrap items-center justify-between gap-3 px-4 py-3">
        <span className="aurora-text text-xl font-extrabold">Aurora Admin</span>
        <nav className="flex flex-wrap gap-2 text-sm">
          {LINKS.map(([h, l]) => <Link key={h} href={`/admin/${h}`} className="rounded-lg bg-white/5 px-3 py-1.5 hover:bg-white/10">{l}</Link>)}
        </nav>
        <AdminLogout />
      </header>
      <main className="space-y-4">{children}</main>
    </div>
  );
}
