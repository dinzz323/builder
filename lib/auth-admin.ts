// Node runtime only (bcryptjs). Jangan import dari middleware.
import bcrypt from 'bcryptjs';
import { cookies } from 'next/headers';
import { signAdminJwt, verifyAdminJwt } from './admin-jwt';
import { createSupabaseAdmin } from './supabase/server';

export const SESSION_COOKIE = 'admin_session';
export const PENDING_COOKIE = 'admin_pending';
const BCRYPT_COST = 12;
// hash dummy agar waktu respons sama saat email tidak ditemukan
const DUMMY_HASH = '$2a$12$C6UzMDM.H6dfI/f/IKcEeO5ZkqkYV7bZ7J8y1m0d9kQxVxkq7m6hK';

const cookieOpts = (maxAge: number) => ({
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  sameSite: 'strict' as const,
  path: '/',
  maxAge,
});

export const hashPassword = (p: string) => bcrypt.hash(p, BCRYPT_COST);

export async function adminStep1(email: string, password1: string): Promise<boolean> {
  const db = createSupabaseAdmin();
  const { data } = await db.from('admin_accounts').select('id,password1_hash').eq('email', email.toLowerCase()).maybeSingle();
  const ok = await bcrypt.compare(password1, data?.password1_hash ?? DUMMY_HASH);
  if (!data || !ok) return false;
  const token = await signAdminJwt({ sub: data.id, stage: 'p1' }, '5m');
  cookies().set(PENDING_COOKIE, token, cookieOpts(300));
  return true;
}

export async function adminStep2(password2: string): Promise<boolean> {
  const tok = cookies().get(PENDING_COOKIE)?.value;
  const claims = tok ? await verifyAdminJwt(tok) : null;
  if (!claims || claims.stage !== 'p1') return false;
  const db = createSupabaseAdmin();
  const { data } = await db.from('admin_accounts').select('id,password2_hash').eq('id', claims.sub).maybeSingle();
  const ok = await bcrypt.compare(password2, data?.password2_hash ?? DUMMY_HASH);
  if (!data || !ok) return false;
  cookies().delete(PENDING_COOKIE);
  const token = await signAdminJwt({ sub: data.id, stage: 'admin' }, '8h');
  cookies().set(SESSION_COOKIE, token, cookieOpts(8 * 3600));
  return true;
}

export async function getAdminSession() {
  const tok = cookies().get(SESSION_COOKIE)?.value;
  const claims = tok ? await verifyAdminJwt(tok) : null;
  return claims && claims.stage === 'admin' ? claims : null;
}

export function adminLogout() {
  cookies().delete(SESSION_COOKIE);
  cookies().delete(PENDING_COOKIE);
}
