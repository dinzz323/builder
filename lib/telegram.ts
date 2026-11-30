// Format pesan formal + helper Telegram Bot API. Token tidak pernah dilog.
import { formatRupiah } from './utils';

const API = () => `https://api.telegram.org/bot${process.env.TELEGRAM_BOT_TOKEN}`;
const CHAT = () => process.env.TELEGRAM_ADMIN_ID!;
const LINE = '━━━━━━━━━━━━━━━━━━━━';

export const esc = (s: unknown) => String(s ?? '-').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const now = () => new Date().toLocaleString('id-ID', { timeZone: 'Asia/Jakarta', dateStyle: 'full', timeStyle: 'short' }) + ' WIB';

async function tg(method: string, body: Record<string, unknown>) {
  const res = await fetch(`${API()}/${method}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
    cache: 'no-store',
    signal: AbortSignal.timeout(20000),
  });
  const json: any = await res.json().catch(() => ({}));
  if (!json.ok) throw new Error(`Telegram ${method} gagal: ${json.description ?? res.status}`);
  return json.result;
}

const keyboard = (id: string) => ({
  inline_keyboard: [
    [
      { text: '✅ Setujui', callback_data: `approve:${id}` },
      { text: '❌ Tolak', callback_data: `reject:${id}` },
      { text: '🔄 Proses', callback_data: `process:${id}` },
    ],
  ],
});

const CATEGORY_LABEL: Record<string, string> = {
  ewallet: 'Transfer E-Wallet',
  pulsa: 'Jual Pulsa',
  data: 'Paket Data',
  token_listrik: 'Token Listrik',
  game: 'Top Up Game',
};

export async function sendOrderMessage(o: {
  id: string; category: string; provider: string; productName: string;
  targetNumber: string; targetName?: string | null; amount: number; adminFee: number;
  username: string; email: string; userId: string;
}): Promise<number> {
  const text = [
    `<b>NOTIFIKASI ORDER BARU</b>`,
    LINE,
    `<b>Layanan</b>   : ${esc(CATEGORY_LABEL[o.category] ?? o.category)}`,
    `<b>Provider</b>  : ${esc(o.provider)}`,
    `<b>Produk</b>    : ${esc(o.productName)}`,
    `<b>Tujuan</b>    : <code>${esc(o.targetNumber)}</code>`,
    o.targetName ? `<b>Penerima</b>  : ${esc(o.targetName)}` : null,
    LINE,
    `<b>Nominal</b>   : ${formatRupiah(o.amount)}`,
    `<b>Admin Fee</b> : ${formatRupiah(o.adminFee)}`,
    `<b>Total</b>     : ${formatRupiah(o.amount + o.adminFee)}`,
    LINE,
    `<b>Username</b>  : ${esc(o.username)}`,
    `<b>Email</b>     : ${esc(o.email)}`,
    `<b>User ID</b>   : <code>${esc(o.userId)}</code>`,
    `<b>Order ID</b>  : <code>${esc(o.id)}</code>`,
    `<b>Tanggal</b>   : ${now()}`,
  ].filter(Boolean).join('\n');
  const r = await tg('sendMessage', { chat_id: CHAT(), text, parse_mode: 'HTML', reply_markup: keyboard(o.id) });
  return r.message_id as number;
}

export async function sendTopupProof(o: {
  id: string; photoUrl: string; username: string; email: string; userId: string; amount: number;
}): Promise<number> {
  const caption = [
    `<b>PERMINTAAN TOP UP MANUAL</b>`,
    LINE,
    `<b>Username</b> : ${esc(o.username)}`,
    `<b>Email</b>    : ${esc(o.email)}`,
    `<b>User ID</b>  : <code>${esc(o.userId)}</code>`,
    `<b>Nominal</b>  : ${formatRupiah(o.amount)}`,
    `<b>Tanggal</b>  : ${now()}`,
    LINE,
    `Order ID: <code>${esc(o.id)}</code>`,
  ].join('\n');
  const r = await tg('sendPhoto', { chat_id: CHAT(), photo: o.photoUrl, caption, parse_mode: 'HTML', reply_markup: keyboard(o.id) });
  return r.message_id as number;
}

export const answerCallback = (id: string, text: string, alert = false) =>
  tg('answerCallbackQuery', { callback_query_id: id, text, show_alert: alert }).catch(() => null);

export const clearKeyboard = (chatId: number | string, messageId: number) =>
  tg('editMessageReplyMarkup', { chat_id: chatId, message_id: messageId, reply_markup: { inline_keyboard: [] } }).catch(() => null);

export const replyStatus = (chatId: number | string, messageId: number, text: string) =>
  tg('sendMessage', { chat_id: chatId, text, parse_mode: 'HTML', reply_parameters: { message_id: messageId } }).catch(() => null);

export const setWebhook = (url: string, secret: string) =>
  tg('setWebhook', { url, secret_token: secret, allowed_updates: ['callback_query'], drop_pending_updates: true });
