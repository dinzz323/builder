import { NextRequest, NextResponse } from 'next/server';
import { adminStep2 } from '@/lib/auth-admin';
import { adminStep2Schema } from '@/lib/zod-schemas';
import { getIp, rateLimit } from '@/lib/rate-limit';
import { sameOrigin } from '@/lib/security';

export const runtime = 'nodejs';

export async function POST(req: NextRequest) {
  if (!sameOrigin(req)) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  if (!rateLimit(`admin-step2:${getIp(req)}`, 5, 60_000)) return NextResponse.json({ error: 'Terlalu banyak percobaan. Tunggu 1 menit.' }, { status: 429 });
  const p = adminStep2Schema.safeParse(await req.json().catch(() => null));
  if (!p.success) return NextResponse.json({ error: 'Input tidak valid' }, { status: 400 });
  const ok = await adminStep2(p.data.password2);
  if (!ok) return NextResponse.json({ error: 'Password salah atau sesi langkah 1 habis' }, { status: 401 });
  return NextResponse.json({ ok: true });
}
