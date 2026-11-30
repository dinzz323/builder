'use client';
import { useRouter } from 'next/navigation';
import { createSupabaseBrowser } from '@/lib/supabase/client';
import { Button } from '@/components/ui/button';

export function LogoutButton() {
  const router = useRouter();
  return (
    <Button variant="outline" className="px-3 py-1.5" onClick={async () => { await createSupabaseBrowser().auth.signOut(); router.push('/login'); router.refresh(); }}>
      Keluar
    </Button>
  );
}
