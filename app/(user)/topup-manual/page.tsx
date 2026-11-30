import { createSupabaseServer } from '@/lib/supabase/server';
import { Card, CardTitle } from '@/components/ui/card';
import { QrisDisplay } from '@/components/QrisDisplay';
import { ManualTopupForm } from '@/components/ManualTopupForm';

export const dynamic = 'force-dynamic';

export default async function Page() {
  const { data } = createSupabaseServer().storage.from('merchant-qris').getPublicUrl('current');
  const url = `${data.publicUrl}?v=${Math.floor(Date.now() / 60000)}`;
  return (
    <Card className="space-y-5">
      <CardTitle>Top Up Manual</CardTitle>
      <p className="text-sm text-slate-300">Transfer ke QRIS di bawah, lalu unggah bukti transfer. Saldo bertambah setelah admin menyetujui.</p>
      <QrisDisplay src={url} caption="QRIS merchant" />
      <ManualTopupForm />
    </Card>
  );
}
