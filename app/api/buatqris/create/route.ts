import { NextRequest, NextResponse } from 'next/server';
import { createSupabaseServer, createSupabaseAdmin } from '@/lib/supabase/server';
import { createQris } from '@/lib/buatqris';
import { topupAutoSchema } from '@/lib/zod-schemas';
import { rateLimit } from '@/lib/rate-limit';
import { sameOrigin } from '@/lib/security';

export const runtime = 'nodejs';
export const maxDuration = 30;

export async function POST(req: NextRequest) {
  if (!sameOrigin(req)) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  const { data: { user } } = await createSupabaseServer().auth.getUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  if (!rateLimit(`qris:${user.id}`, 5, 60_000)) return NextResponse.json({ error: 'Terlalu banyak permintaan' }, { status: 429 });

  const parsed = topupAutoSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: 'Nominal tidak valid (1.000 - 2.000.000)' }, { status: 400 });
  const { amount } = parsed.data;

  try {
    const db = createSupabaseAdmin();
    const { data: order, error } = await db.from('topup_auto_orders').insert({ user_id: user.id, amount }).select('id').single();
    if (error || !order) throw new Error('Gagal membuat order');
    const q = await createQris(amount, order.id);
    await db.from('topup_auto_orders').update({ qris_transaction_id: q.transactionId }).eq('id', order.id);
    return NextResponse.json({ orderId: order.id, transactionId: q.transactionId, qrUrl: q.qrUrl, expiredAt: q.expiredAt, amount });
  } catch (e) {
    console.error('[buatqris/create]', (e as Error).message);
    return NextResponse.json({ error: 'Gagal membuat QRIS. Coba lagi.' }, { status: 502 });
  }
}
