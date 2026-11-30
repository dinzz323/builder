import { NextRequest, NextResponse } from 'next/server';
import { createSupabaseAdmin } from '@/lib/supabase/server';
import { answerCallback, clearKeyboard, replyStatus } from '@/lib/telegram';
import { refundOnReject, safeEqual } from '@/lib/security';

export const runtime = 'nodejs';
export const maxDuration = 60;

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function POST(req: NextRequest) {
  const secret = req.headers.get('x-telegram-bot-api-secret-token') ?? '';
  if (!safeEqual(secret, process.env.TELEGRAM_WEBHOOK_SECRET ?? '')) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const update: any = await req.json().catch(() => null);
  const cb = update?.callback_query;
  if (!cb) return NextResponse.json({ ok: true });

  try {
    if (String(cb.from?.id) !== String(process.env.TELEGRAM_ADMIN_ID)) {
      await answerCallback(cb.id, 'Anda tidak berwenang.', true);
      return NextResponse.json({ ok: true });
    }
    const [action, id] = String(cb.data ?? '').split(':');
    if (!['approve', 'reject', 'process'].includes(action) || !UUID.test(id ?? '')) {
      await answerCallback(cb.id, 'Data tidak valid.', true);
      return NextResponse.json({ ok: true });
    }
    const chatId = cb.message?.chat?.id;
    const msgId = cb.message?.message_id;
    const db = createSupabaseAdmin();
    const label: Record<string, string> = { approve: 'SELESAI', reject: 'DITOLAK', process: 'DIPROSES' };

    const { data: tx } = await db.from('transactions').select('id').eq('id', id).maybeSingle();
    let error: { message: string } | null = null;
    let note = '';

    if (tx) {
      const refund = refundOnReject();
      ({ error } = await db.rpc('resolve_transaction', { p_id: id, p_action: action, p_refund: refund }));
      if (action === 'reject') note = refund ? ' Saldo dikembalikan ke pengguna.' : ' Saldo tidak dikembalikan.';
    } else {
      if (action === 'process') {
        await answerCallback(cb.id, 'Top up manual: gunakan Setujui atau Tolak.', true);
        return NextResponse.json({ ok: true });
      }
      ({ error } = await db.rpc('resolve_topup_manual', { p_id: id, p_action: action, p_by: 'telegram' }));
      label.approve = 'DISETUJUI';
      label.reject = 'DITOLAK';
    }

    if (error) {
      const done = error.message.includes('ALREADY_RESOLVED');
      await answerCallback(cb.id, done ? 'Sudah diproses sebelumnya.' : 'Gagal memproses.', true);
      if (done && chatId && msgId) await clearKeyboard(chatId, msgId);
      if (!done) console.error('[telegram/webhook]', error.message);
      return NextResponse.json({ ok: true });
    }

    await answerCallback(cb.id, `Status: ${label[action]}`);
    if (chatId && msgId) {
      if (action !== 'process') await clearKeyboard(chatId, msgId);
      await replyStatus(chatId, msgId, `Status order diperbarui: <b>${label[action]}</b>.${note}`);
    }
  } catch (e) {
    console.error('[telegram/webhook]', (e as Error).message);
  }
  return NextResponse.json({ ok: true }); // selalu 200 agar Telegram tidak retry
}
