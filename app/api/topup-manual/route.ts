import { NextRequest, NextResponse } from 'next/server';
import { createSupabaseServer, createSupabaseAdmin } from '@/lib/supabase/server';
import { topupManualSchema } from '@/lib/zod-schemas';
import { rateLimit } from '@/lib/rate-limit';
import { sameOrigin } from '@/lib/security';
import { sendTopupProof } from '@/lib/telegram';

export const runtime = 'nodejs';
export const maxDuration = 30;

export async function POST(req: NextRequest) {
  if (!sameOrigin(req)) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  const { data: { user } } = await createSupabaseServer().auth.getUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  if (!rateLimit(`manual:${user.id}`, 5, 60_000)) return NextResponse.json({ error: 'Terlalu banyak permintaan' }, { status: 429 });

  const parsed = topupManualSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: 'Input tidak valid' }, { status: 400 });
  const { amount, proofPath } = parsed.data;
  if (!proofPath.startsWith(`${user.id}/`) || proofPath.includes('..')) return NextResponse.json({ error: 'Path bukti tidak valid' }, { status: 400 });

  const db = createSupabaseAdmin();
  const { data: signed, error: sErr } = await db.storage.from('payment-proofs').createSignedUrl(proofPath, 600);
  if (sErr || !signed) return NextResponse.json({ error: 'Bukti transfer tidak ditemukan' }, { status: 400 });

  const { data: order, error } = await db.from('topup_manual_orders').insert({ user_id: user.id, amount, proof_url: proofPath }).select('id').single();
  if (error || !order) return NextResponse.json({ error: 'Gagal menyimpan order' }, { status: 500 });

  try {
    const { data: prof } = await db.from('profiles').select('username,email').eq('id', user.id).single();
    const messageId = await sendTopupProof({
      id: order.id, photoUrl: signed.signedUrl, amount,
      username: prof?.username ?? '-', email: prof?.email ?? user.email ?? '-', userId: user.id,
    });
    await db.from('topup_manual_orders').update({ telegram_message_id: messageId }).eq('id', order.id);
  } catch (e) {
    console.error('[topup-manual] telegram:', (e as Error).message);
  }
  return NextResponse.json({ ok: true, orderId: order.id });
}
