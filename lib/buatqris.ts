// Adapter BuatQris Open API. Dipanggil HANYA dari server (route handler).
//
// !!! ASUMSI (belum ada dokumentasi resmi saat kode ini dibuat) !!!
// Cocokkan dengan dokumentasi "Open API" di dasbor buatqris.site, lalu ubah HANYA file ini:
//  1. Satu endpoint BASE (env BUATQRIS_API_URL), method POST JSON, dengan field `action`
//     ("api_create_qris" untuk buat QRIS, "api_check_status" untuk cek status).
//  2. Auth: header `X-Account-Id` + `Authorization: Bearer <secret token>`.
//  3. Respons buat QRIS: { transaction_id, qr_url, expired_at } (boleh dibungkus di `data`).
//  4. Respons status: { status: 'pending' | 'success' | 'paid' | 'expired' | 'failed' }.
//  5. Webhook: header `x-signature` = hex HMAC-SHA256(raw body, BUATQRIS_SIGNING_SECRET),
//     body { event: 'payment.success', data: { transaction_id, amount } }.
import { createHmac } from 'crypto';
import { safeEqual } from './security';

const BASE = () => process.env.BUATQRIS_API_URL || 'https://buatqris.site/api';

async function call(body: Record<string, unknown>) {
  const res = await fetch(BASE(), {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Account-Id': process.env.BUATQRIS_ACCOUNT_ID || '',
      Authorization: `Bearer ${process.env.BUATQRIS_SECRET_TOKEN || ''}`,
    },
    body: JSON.stringify({ account_id: process.env.BUATQRIS_ACCOUNT_ID, ...body }),
    cache: 'no-store',
    signal: AbortSignal.timeout(20000),
  });
  const json: any = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(`BuatQris HTTP ${res.status}: ${json?.message ?? json?.error ?? 'error'}`);
  return json?.data ?? json;
}

export async function createQris(amount: number, reference: string) {
  const d = await call({ action: 'api_create_qris', amount, reference, callback_url: `${process.env.NEXT_PUBLIC_APP_URL}/api/webhook/buatqris` });
  const transactionId = d.transaction_id ?? d.id;
  const qrUrl = d.qr_url ?? d.qr;
  if (!transactionId || !qrUrl) throw new Error('Respons BuatQris tidak memuat transaction_id / qr_url');
  return { transactionId: String(transactionId), qrUrl: String(qrUrl), expiredAt: (d.expired_at ?? d.expires_at ?? null) as string | null };
}

export type QrisStatus = 'pending' | 'success' | 'expired' | 'failed';

export async function checkQrisStatus(transactionId: string): Promise<QrisStatus> {
  const d = await call({ action: 'api_check_status', transaction_id: transactionId });
  const s = String(d.status ?? '').toLowerCase();
  if (['success', 'paid', 'settlement'].includes(s)) return 'success';
  if (s === 'expired') return 'expired';
  if (['failed', 'cancelled', 'canceled'].includes(s)) return 'failed';
  return 'pending';
}

export function verifyWebhookSignature(rawBody: string, signature: string | null): boolean {
  const secret = process.env.BUATQRIS_SIGNING_SECRET;
  if (!secret || !signature) return false;
  const expected = createHmac('sha256', secret).update(rawBody).digest('hex');
  return safeEqual(expected, signature.replace(/^sha256=/, '').toLowerCase());
}
