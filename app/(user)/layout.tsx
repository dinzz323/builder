import Link from 'next/link';
import { redirect } from 'next/navigation';
import { createSupabaseServer } from '@/lib/supabase/server';
import { UserNav } from '@/components/UserNav';
import { LogoutButton } from '@/components/LogoutButton';
import { formatRupiah } from '@/lib/utils';

export const dynamic = 'force-dynamic';

export default async function UserLayout({ children }: { children: React.ReactNode }) {
  const supabase = createSupabaseServer();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/login');
  const { data: profile } = await supabase.from('profiles').select('username,balance').eq('id', user.id).single();

  return (
    <div className="mx-auto max-w-6xl p-4">
      <header className="glass mb-4 flex items-center justify-between gap-3 px-4 py-3">
        <Link href="/dashboard" className="aurora-text text-xl font-extrabold">Aurora Pay</Link>
        <div className="flex items-center gap-3">
          <span className="hidden text-sm text-slate-300 sm:block">{profile?.username} · <b className="tabular-nums">{formatRupiah(profile?.balance ?? 0)}</b></span>
          <LogoutButton />
        </div>
      </header>
      <div className="grid gap-4 md:grid-cols-[13rem_1fr]">
        <aside><UserNav /></aside>
        <main className="min-w-0 space-y-4">{children}</main>
      </div>
    </div>
  );
}
