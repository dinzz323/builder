import { NextRequest, NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import { createSupabaseAdmin } from '@/lib/supabase/server';
import { guardAdmin } from '@/lib/admin-guard';
import { getAdminSession, hashPassword } from '@/lib/auth-admin';
import { credentialsSchema } from '@/lib/zod-schemas';
import { getIp, rateLimit } from '@/lib/rate-limit';

export const runtime = 'nodejs';

export async function POST(req: NextRequest) {
  const deny = await guardAdmin(req);
  if (deny) return deny;
  if (!rateLimit(`admin-cred:${getIp(req)}`, 5, 60_000)) return NextResponse.json({ error: 'Terlalu banyak percobaan' }, { status: 429 });

  const p = credentialsSchema.safeParse(await req.json().catch(() => null));
  if (!p.success) return NextResponse.json({ error: p.error.issues[0]?.message ?? 'Input tidak valid' }, { status: 400 });

  const session = await getAdminSession();
  const db = createSupabaseAdmin();
  const { data: acc } = await db.from('admin_accounts').select('*').eq('id', session!.sub).single();
  const ok = acc && (await bcrypt.compare(p.data.currentPassword1, acc.password1_hash)) && (await bcrypt.compare(p.data.currentPassword2, acc.password2_hash));
  if (!ok) return NextResponse.json({ error: 'Password saat ini salah' }, { status: 401 });

  const { error } = await db.from('admin_accounts').update({
    email: p.data.email.toLowerCase(),
    password1_hash: await hashPassword(p.data.password1),
    password2_hash: await hashPassword(p.data.password2),
    updated_at: new Date().toISOString(),
  }).eq('id', acc.id);
  if (error) return NextResponse.json({ error: 'Gagal menyimpan kredensial' }, { status: 500 });
  return NextResponse.json({ ok: true });
}
