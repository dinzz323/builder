import Link from 'next/link';
import { createSupabaseServer } from '@/lib/supabase/server';
import { BalanceCard } from '@/components/BalanceCard';
import { MutasiTable } from '@/components/MutasiTable';
import { Card, CardTitle } from '@/components/ui/card';
import { StatusBadge } from '@/components/StatusBadge';
import { formatDate, formatRupiah } from '@/lib/utils';

export const dynamic = 'force-dynamic';

const SHORTCUTS = [
  ['/topup-auto', 'Top Up Otomatis'], ['/ewallet', 'Transfer E-Wallet'], ['/pulsa', 'Pulsa'],
  ['/data', 'Paket Data'], ['/listrik', 'Token Listrik'], ['/game', 'Top Up Game'],
];

export default async function Dashboard() {
  const supabase = createSupabaseServer();
  const { data: { user } } = await supabase.auth.getUser();
  const [{ data: profile }, { data: auto }, { data: manual }, { data: txs }, { data: notifs }] = await Promise.all([
    supabase.from('profiles').select('username,balance').eq('id', user!.id).single(),
    supabase.from('topup_auto_orders').select('id,created_at,amount,status').order('created_at', { ascending: false }).limit(5),
    supabase.from('topup_manual_orders').select('id,created_at,amount,status').order('created_at', { ascending: false }).limit(5),
    supabase.from('transactions').select('id,created_at,amount,admin_fee,status,target_number,category').order('created_at', { ascending: false }).limit(5),
    supabase.from('notifications').select('id,message,created_at').order('created_at', { ascending: false }).limit(5),
  ]);

  return (
    <>
      <BalanceCard balance={Number(profile?.balance ?? 0)} username={profile?.username ?? ''} />
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {SHORTCUTS.map(([href, label]) => (
          <Link key={href} href={href} className="glass px-4 py-4 text-center text-sm font-semibold transition hover:bg-white/10">{label}</Link>
        ))}
      </div>

      {(notifs?.length ?? 0) > 0 && (
        <Card>
          <CardTitle>Notifikasi</CardTitle>
          <ul className="space-y-2 text-sm">
            {notifs!.map((n) => (<li key={n.id}>{n.message} <span className="text-xs text-slate-400">· {formatDate(n.created_at)}</span></li>))}
          </ul>
        </Card>
      )}

      <Card>
        <CardTitle>Transaksi terakhir</CardTitle>
        {(txs?.length ?? 0) === 0 ? <p className="text-sm text-slate-400">Belum ada transaksi. Pilih layanan di atas untuk memulai.</p> : (
          <ul className="divide-y divide-white/10">
            {txs!.map((t) => (
              <li key={t.id} className="flex items-center justify-between gap-3 py-2.5 text-sm">
                <div><p className="font-semibold">{t.target_number}</p><p className="text-xs text-slate-400">{formatDate(t.created_at)} · {formatRupiah(Number(t.amount) + Number(t.admin_fee))}</p></div>
                <StatusBadge status={t.status} />
              </li>
            ))}
          </ul>
        )}
      </Card>

      <div className="grid gap-4 lg:grid-cols-2">
        <MutasiTable title="Mutasi Top Up Otomatis" rows={auto ?? []} empty="Belum ada top up otomatis." />
        <MutasiTable title="Mutasi Top Up Manual" rows={manual ?? []} empty="Belum ada top up manual." />
      </div>
    </>
  );
}
