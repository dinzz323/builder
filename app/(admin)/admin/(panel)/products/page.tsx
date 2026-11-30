import { createSupabaseAdmin } from '@/lib/supabase/server';
import { ProductManager } from '@/components/admin/ProductManager';

export const dynamic = 'force-dynamic';

export default async function Page() {
  const { data } = await createSupabaseAdmin().from('products').select('*').order('category').order('provider').order('nominal');
  return <ProductManager products={(data ?? []) as any} />;
}
