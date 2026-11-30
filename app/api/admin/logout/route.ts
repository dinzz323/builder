import { NextRequest, NextResponse } from 'next/server';
import { adminLogout } from '@/lib/auth-admin';
import { sameOrigin } from '@/lib/security';

export const runtime = 'nodejs';

export async function POST(req: NextRequest) {
  if (!sameOrigin(req)) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  adminLogout();
  return NextResponse.json({ ok: true });
}
