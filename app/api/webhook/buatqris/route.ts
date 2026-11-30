import { NextRequest, NextResponse } from 'next/server';
import { createSupabaseAdmin } from '@/lib/supabase/server';
import { verifyWebhookSignature } from '@/lib/buatqris';

export const runtime = 'nodejs';
export const maxDuration = 60;

export async function POST(req: NextRequest) {
  const raw = await req.text(); // body mentah, WAJIB untuk HMAC
  const sig = req.headers.get('x-signature') ?? req.headers.get('x-buatqris-signature');
  if (!verifyWebhookSignature(raw, sig)) return NextResponse.json({ error: 'Invalid signature' }, { status: 401 });

  let evt: any;
  try { evt = JSON.parse(raw); } catch { return NextResponse.json({ error: 'Bad JSON' }, { status: 400 }); }

  if (evt?.event === 'payment.success') {
    const txId = String(evt?.data?.transaction_id ?? evt?.transaction_id ?? '');
    if (txId) {
      const db = createSupabaseAdmin();
      // jika webhook membawa amount, pastikan cocok dengan order kita
      const paid = Number(evt?.data?.amount ?? NaN);
      if (!Number.isNaN(paid)) {
        const { data: o } = await db.from('topup_auto_orders').select('amount').eq('qris_transaction_id', txId).maybeSingle();
        if (o && Number(o.amount) !== paid) {
          console.error('[webhook/buatqris] nominal tidak cocok untuk', txId);
          return NextResponse.json({ ok: true, ignored: 'amount_mismatch' });
        }
      }
      const { error } = await db.rpc('credit_topup_auto', { p_qris_id: txId });
      if (error) { console.error('[webhook/buatqris]', error.message); return NextResponse.json({ error: 'Retry' }, { status: 500 }); }
    }
  }
  return NextResponse.json({ ok: true });
}
