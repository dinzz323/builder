import { NextRequest, NextResponse } from 'next/server';
import { adminStep1 } from '@/lib/auth-admin';
import { adminLoginSchema } from '@/lib/zod-schemas';
import { getIp, rateLimit } from '@/lib/rate-limit';
import { sameOrigin } from '@/lib/security';

export const runtime = 'nodejs';

export async function POST(req: NextRequest) {
  if (!sameOrigin(req)) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  if (!rateLimit(`admin-login:${getIp(req)}`, 5, 60_000)) return NextResponse.json({ error: 'Terlalu banyak percobaan. Tunggu 1 menit.' }, { status: 429 });
  const p = adminLoginSchema.safeParse(await req.json().catch(() => null));
  if (!p.success) return NextResponse.json({ error: 'Input tidak valid' }, { status: 400 });
  const ok = await adminStep1(p.data.email, p.data.password1);
  if (!ok) return NextResponse.json({ error: 'Email atau password salah' }, { status: 401 });
  return NextResponse.json({ ok: true });
}
