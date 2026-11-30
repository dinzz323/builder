import { createSupabaseAdmin } from '@/lib/supabase/server';
import { Card, CardTitle } from '@/components/ui/card';
import { QrisDisplay } from '@/components/QrisDisplay';
import { QrisUploader } from '@/components/admin/QrisUploader';

export const dynamic = 'force-dynamic';

export default function Page() {
  const { data } = createSupabaseAdmin().storage.from('merchant-qris').getPublicUrl('current');
  return (
    <Card className="space-y-5">
      <CardTitle>QRIS merchant (untuk Top Up Manual)</CardTitle>
      <QrisDisplay src={`${data.publicUrl}?v=${Date.now()}`} caption="QRIS yang saat ini tampil ke pengguna (kosong bila belum diunggah)" />
      <QrisUploader />
    </Card>
  );
}
