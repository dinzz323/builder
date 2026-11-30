// Jalankan SEKALI setelah deploy:  npm run set-webhook
// Membaca .env.local (atau variabel lingkungan). Contoh tanpa file:
//   NEXT_PUBLIC_APP_URL=https://domain.vercel.app TELEGRAM_BOT_TOKEN=... TELEGRAM_WEBHOOK_SECRET=... npm run set-webhook
import { config } from 'dotenv';
config({ path: '.env.local' });
config();

async function main() {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  const secret = process.env.TELEGRAM_WEBHOOK_SECRET;
  const base = process.env.NEXT_PUBLIC_APP_URL?.replace(/\/$/, '');
  if (!token || !secret || !base) throw new Error('Isi TELEGRAM_BOT_TOKEN, TELEGRAM_WEBHOOK_SECRET, NEXT_PUBLIC_APP_URL');
  if (!base.startsWith('https://')) throw new Error('Telegram mewajibkan URL https://');
  const res = await fetch(`https://api.telegram.org/bot${token}/setWebhook`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ url: `${base}/api/telegram/webhook`, secret_token: secret, allowed_updates: ['callback_query'], drop_pending_updates: true }),
  });
  const j: any = await res.json();
  if (!j.ok) throw new Error('setWebhook gagal: ' + j.description);
  console.log(`Webhook terdaftar: ${base}/api/telegram/webhook`);
}
main().catch((e) => { console.error(e.message); process.exit(1); });
