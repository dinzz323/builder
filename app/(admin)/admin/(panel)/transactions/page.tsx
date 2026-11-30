import { createSupabaseAdmin } from '@/lib/supabase/server';
import { Card, CardTitle } from '@/components/ui/card';
import { StatusBadge } from '@/components/StatusBadge';
import { formatDate, formatRupiah } from '@/lib/utils';

export const dynamic = 'force-dynamic';

export default async function Page() {
  const { data } = await createSupabaseAdmin().from('transactions').select('id,category,target_number,target_name,amount,admin_fee,status,refunded,created_at,profiles(username)').order('created_at', { ascending: false }).limit(200);
  return (
    <Card>
      <CardTitle>Transaksi terbaru</CardTitle>
      <p className="mb-3 text-xs text-slate-400">Persetujuan/penolakan dilakukan lewat tombol di Telegram.</p>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[640px] text-left text-sm">
          <thead className="text-xs text-slate-400"><tr><th className="py-2">Waktu</th><th>User</th><th>Layanan</th><th>Tujuan</th><th>Total</th><th>Status</th></tr></thead>
          <tbody className="divide-y divide-white/10">
            {(data ?? []).map((t: any) => (
              <tr key={t.id}>
                <td className="py-2 text-xs text-slate-400">{formatDate(t.created_at)}</td>
                <td>{t.profiles?.username ?? '-'}</td><td>{t.category}</td>
                <td className="font-mono text-xs">{t.target_number}</td>
                <td className="tabular-nums">{formatRupiah(Number(t.amount) + Number(t.admin_fee))}</td>
                <td><StatusBadge status={t.status} />{t.refunded ? <span className="ml-1 text-xs text-slate-400">refund</span> : null}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Card>
  );
}
