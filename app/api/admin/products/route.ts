import { NextRequest, NextResponse } from 'next/server';
import { createSupabaseAdmin } from '@/lib/supabase/server';
import { guardAdmin } from '@/lib/admin-guard';
import { FIXED_FEES, productSchema } from '@/lib/zod-schemas';
import { z } from 'zod';

export const runtime = 'nodejs';

function normalize(body: unknown) {
  const p = productSchema.safeParse(body);
  if (!p.success) return { error: p.error.issues[0]?.message ?? 'Input tidak valid' } as const;
  const v = p.data;
  if (FIXED_FEES[v.category] !== undefined) v.admin_fee = FIXED_FEES[v.category]; // fee tetap per kategori
  return { value: v } as const;
}

export async function GET(req: NextRequest) {
  const deny = await guardAdmin(req, false);
  if (deny) return deny;
  const { data } = await createSupabaseAdmin().from('products').select('*').order('category').order('provider').order('nominal');
  return NextResponse.json({ products: data ?? [] });
}

export async function POST(req: NextRequest) {
  const deny = await guardAdmin(req);
  if (deny) return deny;
  const n = normalize(await req.json().catch(() => null));
  if ('error' in n) return NextResponse.json({ error: n.error }, { status: 400 });
  const { data, error } = await createSupabaseAdmin().from('products').insert(n.value).select().single();
  if (error) return NextResponse.json({ error: 'Gagal menyimpan produk' }, { status: 500 });
  return NextResponse.json({ product: data });
}

export async function PUT(req: NextRequest) {
  const deny = await guardAdmin(req);
  if (deny) return deny;
  const body: any = await req.json().catch(() => null);
  const id = z.string().uuid().safeParse(body?.id);
  if (!id.success) return NextResponse.json({ error: 'ID tidak valid' }, { status: 400 });
  const n = normalize(body);
  if ('error' in n) return NextResponse.json({ error: n.error }, { status: 400 });
  const { error } = await createSupabaseAdmin().from('products').update(n.value).eq('id', id.data);
  if (error) return NextResponse.json({ error: 'Gagal memperbarui produk' }, { status: 500 });
  return NextResponse.json({ ok: true });
}

export async function DELETE(req: NextRequest) {
  const deny = await guardAdmin(req);
  if (deny) return deny;
  const id = z.string().uuid().safeParse(req.nextUrl.searchParams.get('id'));
  if (!id.success) return NextResponse.json({ error: 'ID tidak valid' }, { status: 400 });
  const { error } = await createSupabaseAdmin().from('products').delete().eq('id', id.data);
  if (error) return NextResponse.json({ error: 'Gagal menghapus produk' }, { status: 500 });
  return NextResponse.json({ ok: true });
}
