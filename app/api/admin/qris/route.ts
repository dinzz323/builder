import { NextRequest, NextResponse } from 'next/server';
import { createSupabaseAdmin } from '@/lib/supabase/server';
import { guardAdmin } from '@/lib/admin-guard';

export const runtime = 'nodejs';
export const maxDuration = 30;

const ALLOWED = ['image/png', 'image/jpeg', 'image/webp'];

export async function POST(req: NextRequest) {
  const deny = await guardAdmin(req);
  if (deny) return deny;
  const form = await req.formData().catch(() => null);
  const file = form?.get('file');
  if (!(file instanceof File)) return NextResponse.json({ error: 'File tidak ada' }, { status: 400 });
  if (!ALLOWED.includes(file.type)) return NextResponse.json({ error: 'Hanya PNG/JPG/WEBP' }, { status: 400 });
  if (file.size > 3 * 1024 * 1024) return NextResponse.json({ error: 'Maksimal 3 MB' }, { status: 400 });

  const { error } = await createSupabaseAdmin().storage
    .from('merchant-qris')
    .upload('current', Buffer.from(await file.arrayBuffer()), { upsert: true, contentType: file.type, cacheControl: '60' });
  if (error) return NextResponse.json({ error: 'Upload gagal' }, { status: 500 });
  return NextResponse.json({ ok: true });
}
