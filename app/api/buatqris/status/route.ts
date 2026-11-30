import { NextRequest, NextResponse } from 'next/server';
import { createSupabaseServer, createSupabaseAdmin } from '@/lib/supabase/server';
import { checkQrisStatus } from '@/lib/buatqris';
import { statusQuerySchema } from '@/lib/zod-schemas';
import { rateLimit } from '@/lib/rate-limit';

export const runtime = 'nodejs';
export const maxDuration = 30;

export async function GET(req: NextRequest) {
  const { data: { user } } = await createSupabaseServer().auth.getUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const parsed = statusQuerySchema.safeParse({ transactionId: req.nextUrl.searchParams.get('transactionId') });
  if (!parsed.success) return NextResponse.json({ error: 'Parameter tidak valid' }, { status: 400 });
  const { transactionId } = parsed.data;

  // BuatQris membatasi polling: 1 cek / 15 dtk per transaksi (klien polling tiap 20 dtk)
  if (!rateLimit(`qstatus:${user.id}:${transactionId}`, 1, 15_000)) return NextResponse.json({ status: 'pending', throttled: true });

  const db = createSupabaseAdmin();
  const { data: order } = await db.from('topup_auto_orders').select('id,status').eq('qris_transaction_id', transactionId).eq('user_id', user.id).maybeSingle();
  if (!order) return NextResponse.json({ error: 'Order tidak ditemukan' }, { status: 404 });
  if (order.status === 'success') return NextResponse.json({ status: 'success' });

  try {
    const status = await checkQrisStatus(transactionId);
    if (status === 'success') await db.rpc('credit_topup_auto', { p_qris_id: transactionId });
    else if (status === 'expired' || status === 'failed') await db.from('topup_auto_orders').update({ status }).eq('id', order.id).eq('status', 'pending');
    return NextResponse.json({ status });
  } catch (e) {
    console.error('[buatqris/status]', (e as Error).message);
    return NextResponse.json({ status: 'pending' });
  }
}
