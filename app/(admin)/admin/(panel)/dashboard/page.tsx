import { createSupabaseAdmin } from '@/lib/supabase/server';
import { Card, CardTitle } from '@/components/ui/card';
import { StatsChart } from '@/components/admin/StatsChart';
import { formatRupiah } from '@/lib/utils';

export const dynamic = 'force-dynamic';

export default async function Page() {
  const db = createSupabaseAdmin();
  const [{ data: stats }, { count: users }, { count: pending }] = await Promise.all([
    db.rpc('monthly_stats'),
    db.from('profiles').select('*', { count: 'exact', head: true }),
    db.from('transactions').select('*', { count: 'exact', head: true }).in('status', ['pending', 'diproses']),
  ]);
  const rows = ((stats ?? []) as any[]).map((r) => ({ month: r.month, gross: Number(r.gross), net: Number(r.net), tx: Number(r.tx_count) }));
  const gross = rows.reduce((a, r) => a + r.gross, 0);
  const net = rows.reduce((a, r) => a + r.net, 0);

  const kpi = [['Pendapatan kotor', formatRupiah(gross)], ['Pendapatan bersih (admin fee)', formatRupiah(net)], ['Pengguna', String(users ?? 0)], ['Order menunggu', String(pending ?? 0)]];
  return (
    <>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {kpi.map(([l, v]) => (<Card key={l}><p className="text-xs text-slate-400">{l}</p><p className="mt-1 text-xl font-bold tabular-nums">{v}</p></Card>))}
      </div>
      <Card>
        <CardTitle>Penjualan & pendapatan per bulan</CardTitle>
        {rows.length ? <StatsChart data={rows} /> : <p className="text-sm text-slate-400">Belum ada data. Grafik muncul setelah ada transaksi selesai atau top up berhasil.</p>}
        <p className="mt-3 text-xs text-slate-400">Kotor = transaksi selesai (nominal + fee) + semua top up berhasil. Bersih = total admin fee transaksi selesai.</p>
      </Card>
    </>
  );
}
