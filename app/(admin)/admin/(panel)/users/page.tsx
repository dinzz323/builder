import { createSupabaseAdmin } from '@/lib/supabase/server';
import { Card, CardTitle } from '@/components/ui/card';
import { formatDate, formatRupiah } from '@/lib/utils';

export const dynamic = 'force-dynamic';

export default async function Page() {
  const { data } = await createSupabaseAdmin().from('profiles').select('id,username,email,phone,balance,created_at').order('created_at', { ascending: false }).limit(500);
  return (
    <Card>
      <CardTitle>Daftar pengguna ({data?.length ?? 0})</CardTitle>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[560px] text-left text-sm">
          <thead className="text-xs text-slate-400"><tr><th className="py-2">Username</th><th>Email</th><th>HP</th><th>Saldo</th><th>Daftar</th></tr></thead>
          <tbody className="divide-y divide-white/10">
            {(data ?? []).map((u) => (
              <tr key={u.id}><td className="py-2 font-semibold">{u.username}</td><td>{u.email}</td><td>{u.phone ?? '-'}</td><td className="tabular-nums">{formatRupiah(u.balance)}</td><td className="text-xs text-slate-400">{formatDate(u.created_at)}</td></tr>
            ))}
          </tbody>
        </table>
      </div>
    </Card>
  );
}
