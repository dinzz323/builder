'use client';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';

export function AdminLogout() {
  const router = useRouter();
  return <Button variant="outline" className="px-3 py-1.5" onClick={async () => { await fetch('/api/admin/logout', { method: 'POST' }); router.push('/admin/login'); router.refresh(); }}>Keluar</Button>;
}
