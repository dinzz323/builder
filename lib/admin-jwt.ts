// Edge-safe (hanya jose). Dipakai middleware + auth-admin.
import { SignJWT, jwtVerify } from 'jose';

export type AdminClaims = { sub: string; stage: 'p1' | 'admin' };

const key = () => new TextEncoder().encode(process.env.ADMIN_JWT_SECRET || '');

export async function signAdminJwt(claims: AdminClaims, ttl: string) {
  return new SignJWT({ stage: claims.stage })
    .setProtectedHeader({ alg: 'HS256' })
    .setSubject(claims.sub)
    .setIssuedAt()
    .setExpirationTime(ttl)
    .sign(key());
}

export async function verifyAdminJwt(token: string): Promise<AdminClaims | null> {
  try {
    if (!process.env.ADMIN_JWT_SECRET || process.env.ADMIN_JWT_SECRET.length < 32) return null;
    const { payload } = await jwtVerify(token, key(), { algorithms: ['HS256'] });
    if (!payload.sub) return null;
    return { sub: payload.sub, stage: payload.stage as 'p1' | 'admin' };
  } catch {
    return null;
  }
}
