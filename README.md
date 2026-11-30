# Aurora Pay — Gateway Pembayaran (Next.js 14 + Supabase + BuatQris + Telegram)

Top up saldo via QRIS otomatis (BuatQris) atau manual (bukti transfer), lalu bayar e-wallet, pulsa, paket data, token listrik, dan game. Admin memproses order lewat tombol Telegram.

> **Status kode:** ditulis lengkap, tetapi **belum dikompilasi/dijalankan** di lingkungan pembuatnya (tanpa akses npm). Jalankan `npm install && npm run build` lebih dulu; bila ada galat tipe kecil, perbaiki sebelum deploy.
> **Adapter BuatQris** (`lib/buatqris.ts`) memakai **asumsi** format endpoint/signature. Cocokkan dengan dokumentasi Open API Anda sebelum produksi.

## Prasyarat
Node 18.17+, akun GitHub, Vercel, Supabase, BuatQris, dan bot Telegram (@BotFather).

## 🔑 DI MANA MENARUH API KEY
**Aturan emas:** key asli hanya di dashboard Vercel (dan `.env.local` lokal). `.env*` sudah di `.gitignore`; jangan commit.

**Supabase** (supabase.com → pilih project → ⚙ *Project Settings* → *API*):
- *Project URL* → `NEXT_PUBLIC_SUPABASE_URL`
- *anon public* → `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- *service_role* → `SUPABASE_SERVICE_ROLE_KEY` (rahasia, hanya server)

**BuatQris** (dasbor buatqris.site → menu **Open API** → kartu **Kredensial API**):
- Account ID → `BUATQRIS_ACCOUNT_ID`
- Secret Token (`sk_live_...`) → `BUATQRIS_SECRET_TOKEN`
- Signing Secret → `BUATQRIS_SIGNING_SECRET`

**Di Vercel:** buka vercel.com → klik project → tab **Settings** (bar atas) → menu kiri **Environment Variables**. Di form: isi kolom *Key* dan *Value*, centang environment (Production / Preview / Development; untuk BuatQris cukup Production), klik **Save**. Ulangi per variabel. Setelah menambah/mengubah variabel, **Deployments → ⋯ → Redeploy**.

**Telegram:** `TELEGRAM_BOT_TOKEN` dari @BotFather. Token yang pernah tertulis di chat/dokumen **harus di-revoke** (`/revoke`) lalu pakai token baru. Buat juga `TELEGRAM_WEBHOOK_SECRET` dan `ADMIN_JWT_SECRET` dengan `openssl rand -hex 32`.

## Setup Supabase
1. Buat project baru.
2. **SQL Editor** → New query → paste `supabase/schema.sql` → **Run**.
3. Paste `supabase/storage.sql` → **Run** (membuat bucket `payment-proofs` private, `merchant-qris` & `product-assets` public).
4. *Authentication → Providers → Email*: matikan **Confirm email** bila ingin login instan setelah daftar.
5. Buat admin: isi `ADMIN_SEED_*` di `.env.local`, lalu `npm run seed-admin` (password di-hash bcrypt cost 12). Hapus `ADMIN_SEED_*` setelahnya.

## Setup lokal
```bash
cp .env.example .env.local     # isi semua nilai
npm install
npm run dev                    # http://localhost:3000
```
Admin: `/admin/login` (langkah 1: email + password 1, langkah 2: password 2).

## Deploy GitHub → Vercel
1. `git init && git add . && git commit -m "init" && git branch -M main && git remote add origin <url-repo> && git push -u origin main`
2. vercel.com/new → **Import** repo.
3. Sebelum klik Deploy, buka *Environment Variables* dan isi **semua** variabel di `.env.example` (kecuali `ADMIN_SEED_*`).
4. **Deploy**.
5. Dapat domain (mis. `https://xxx.vercel.app`) → ubah `NEXT_PUBLIC_APP_URL` di Vercel → **Redeploy**.
6. Daftarkan webhook Telegram (sekali, dari komputer Anda):
   `NEXT_PUBLIC_APP_URL=https://xxx.vercel.app TELEGRAM_BOT_TOKEN=... TELEGRAM_WEBHOOK_SECRET=... npm run set-webhook`
7. Di dasbor BuatQris → Open API → isi URL webhook: `https://xxx.vercel.app/api/webhook/buatqris`.
8. Login admin → **Produk**: input produk (provider harus persis: `DANA`, `Telkomsel`, `PLN`, `Mobile Legends`, dst.) dan unggah **QRIS Merchant**.

## Kebijakan bisnis penting
- **Tolak = refund otomatis** (`REFUND_ON_REJECT=true`, default). Set `false` bila ingin saldo tetap terpotong sesuai spesifikasi awal; risikonya sengketa konsumen.
- Admin fee tetap: pulsa 3.000, token listrik 2.000, paket data 500 (dipaksa di server). E-wallet/game sesuai input admin.
- Order dibuat atomik di database (`create_purchase`): saldo dicek + dipotong + order tercatat dalam satu transaksi. Callback Telegram idempoten (klik ganda aman).

## Keamanan
Panggilan BuatQris hanya dari server; webhook diverifikasi HMAC-SHA256 pada body mentah; webhook Telegram diverifikasi secret header + hanya `TELEGRAM_ADMIN_ID`; RLS aktif; fungsi saldo hanya bisa dipanggil `service_role`; cek Origin (CSRF) di route mutasi; cookie admin httpOnly + SameSite=Strict; zod di semua input; security headers di `next.config.js`.
Catatan: rate limit memakai memori (tidak dibagi antar instance Vercel). Untuk produksi ketat pakai Upstash Redis.

## Troubleshooting Vercel
- **Env var tidak terbaca:** pastikan environment tercentang dan sudah **Redeploy**; variabel `NEXT_PUBLIC_*` ikut ter-build saat build, jadi wajib redeploy setelah diubah.
- **Timeout:** webhook diberi `maxDuration` 60s (`vercel.json`), route lain 30s. Plan Hobby punya batas lebih rendah.
- **Edge vs Node:** semua API route `runtime = 'nodejs'` (bcrypt/crypto). Hanya `middleware.ts` yang edge dan sengaja hanya memakai `jose`.
- **Webhook Telegram 401:** `TELEGRAM_WEBHOOK_SECRET` di Vercel harus sama dengan saat menjalankan `set-webhook`.
- **QRIS gagal dibuat (502):** cek log fungsi di Vercel; sesuaikan `lib/buatqris.ts` dengan dokumentasi BuatQris.
- **Login admin selalu gagal:** pastikan `ADMIN_JWT_SECRET` ≥ 32 karakter dan `seed-admin` sudah dijalankan.
