import type { Metadata, Viewport } from 'next';
import './globals.css';

export const metadata: Metadata = { title: 'Aurora Pay', description: 'Gateway pembayaran: top up QRIS, e-wallet, pulsa, data, listrik, dan game.' };
export const viewport: Viewport = { width: 'device-width', initialScale: 1, themeColor: '#070816' };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id" className="dark">
      <body>{children}</body>
    </html>
  );
}
