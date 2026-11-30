import { NextRequest, NextResponse } from 'next/server';
import { createSupabaseServer } from '@/lib/supabase/server';
import { productQuerySchema } from '@/lib/zod-schemas';

export const runtime = 'nodejs';

export async function GET(req: NextRequest) {
  const supabase = createSupabaseServer();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const q = productQuerySchema.safeParse({
    category: req.nextUrl.searchParams.get('category'),
    provider: req.nextUrl.searchParams.get('provider') ?? undefined,
  });
  if (!q.success) return NextResponse.json({ error: 'Parameter tidak valid' }, { status: 400 });

  let query = supabase.from('products').select('id,provider,name,nominal,price,admin_fee').eq('category', q.data.category).order('nominal');
  if (q.data.provider) query = query.eq('provider', q.data.provider);
  const { data, error } = await query; // RLS: hanya produk aktif
  if (error) return NextResponse.json({ error: 'Gagal memuat produk' }, { status: 500 });
  return NextResponse.json({ products: data });
}
