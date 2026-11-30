import { createSupabaseServer } from '@/lib/supabase/server';
import { MutasiTable } from '@/components/MutasiTable';

export const dynamic = 'force-dynamic';

export default async function Page() {
  const { data } = await createSupabaseServer().from('topup_auto_orders').select('id,created_at,amount,status').order('created_at', { ascending: false }).limit(100);
  return <MutasiTable title="Mutasi Top Up Otomatis" rows={data ?? []} empty="Belum ada top up otomatis." />;
}
