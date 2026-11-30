import { NextRequest, NextResponse } from 'next/server';
import { getAdminSession } from './auth-admin';
import { sameOrigin } from './security';

/** Mengembalikan NextResponse (error) bila gagal, atau null bila admin sah. */
export async function guardAdmin(req: NextRequest, mutating = true): Promise<NextResponse | null> {
  if (mutating && !sameOrigin(req)) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  const s = await getAdminSession();
  if (!s) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  return null;
}
