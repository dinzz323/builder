import { timingSafeEqual } from 'crypto';
import type { NextRequest } from 'next/server';

/** Proteksi CSRF untuk request mutasi dari browser: Origin harus sama dengan host aplikasi. */
export function sameOrigin(req: NextRequest): boolean {
  const origin = req.headers.get('origin');
  if (!origin) return false;
  try {
    const o = new URL(origin).host;
    const host = req.headers.get('x-forwarded-host') ?? req.headers.get('host');
    const app = process.env.NEXT_PUBLIC_APP_URL ? new URL(process.env.NEXT_PUBLIC_APP_URL).host : null;
    return o === host || (app !== null && o === app);
  } catch {
    return false;
  }
}

export function safeEqual(a: string, b: string): boolean {
  const A = Buffer.from(a);
  const B = Buffer.from(b);
  if (A.length === 0 || A.length !== B.length) return false;
  return timingSafeEqual(A, B);
}

export const refundOnReject = () => process.env.REFUND_ON_REJECT !== 'false';
