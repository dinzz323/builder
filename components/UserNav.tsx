'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { cn } from '@/lib/utils';

const LINKS = [
  ['/dashboard', 'Beranda'], ['/topup-auto', 'Top Up Otomatis'], ['/topup-manual', 'Top Up Manual'],
  ['/mutasi-auto', 'Mutasi Otomatis'], ['/mutasi-manual', 'Mutasi Manual'], ['/ewallet', 'E-Wallet'],
  ['/pulsa', 'Pulsa'], ['/data', 'Paket Data'], ['/listrik', 'Token Listrik'], ['/game', 'Game'],
];

export function UserNav() {
  const path = usePathname();
  return (
    <nav className="flex gap-2 overflow-x-auto pb-1 md:flex-col md:overflow-visible" aria-label="Menu utama">
      {LINKS.map(([href, label]) => (
        <Link key={href} href={href} className={cn('whitespace-nowrap rounded-xl px-3.5 py-2 text-sm transition', path === href ? 'btn-aurora font-semibold text-white' : 'bg-white/5 text-slate-300 hover:bg-white/10')}>
          {label}
        </Link>
      ))}
    </nav>
  );
}
