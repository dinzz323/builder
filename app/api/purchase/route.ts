import { NextRequest, NextResponse } from 'next/server';
import { createSupabaseServer, createSupabaseAdmin } from '@/lib/supabase/server';
import { purchaseSchema } from '@/lib/zod-schemas';
import { rateLimit } from '@/lib/rate-limit';
import { sameOrigin } from '@/lib/security';
import { sendOrderMessage } from '@/lib/telegram';

export const runtime = 'nodejs';
export const maxDuration = 30;

export async function POST(req: NextRequest) {
  if (!sameOrigin(req)) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  const { data: { user } } = await createSupabaseServer().auth.getUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  if (!rateLimit(`buy:${user.id}`, 10, 60_000)) return NextResponse.json({ error: 'Terlalu banyak permintaan' }, { status: 429 });

  const parsed = purchaseSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message ?? 'Input tidak valid' }, { status: 400 });
  const { productId, targetNumber, targetName, zoneId } = parsed.data;

  const db = createSupabaseAdmin();
  const { data: product } = await db.from('products').select('*').eq('id', productId).eq('is_active', true).maybeSingle();
  if (!product) return NextResponse.json({ error: 'Produk tidak tersedia' }, { status: 404 });
  if (product.category === 'ewallet' && !targetName) return NextResponse.json({ error: 'Nama penerima wajib diisi' }, { status: 400 });
  if (product.provider === 'Mobile Legends' && !zoneId) return NextResponse.json({ error: 'Zone ID wajib untuk Mobile Legends' }, { status: 400 });

  const target = zoneId ? `${targetNumber} (${zoneId})` : targetNumber;
  const { data: tx, error } = await db.rpc('create_purchase', { p_user: user.id, p_product: productId, p_target_number: target, p_target_name: targetName ?? null });
  if (error || !tx) {
    if (error?.message.includes('INSUFFICIENT_BALANCE')) return NextResponse.json({ error: 'Saldo tidak cukup' }, { status: 402 });
    console.error('[purchase]', error?.message);
    return NextResponse.json({ error: 'Gagal membuat transaksi' }, { status: 500 });
  }

  // Notifikasi Telegram: kegagalan tidak membatalkan order (admin tetap bisa melihatnya di dashboard)
  try {
    const { data: prof } = await db.from('profiles').select('username,email').eq('id', user.id).single();
    const messageId = await sendOrderMessage({
      id: tx.id, category: product.category, provider: product.provider, productName: product.name,
      targetNumber: target, targetName, amount: Number(product.price), adminFee: Number(product.admin_fee),
      username: prof?.username ?? '-', email: prof?.email ?? user.email ?? '-', userId: user.id,
    });
    await db.from('transactions').update({ telegram_message_id: messageId }).eq('id', tx.id);
  } catch (e) {
    console.error('[purchase] telegram:', (e as Error).message);
  }
  return NextResponse.json({ ok: true, transactionId: tx.id });
}
