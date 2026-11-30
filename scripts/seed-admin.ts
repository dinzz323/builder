// Jalankan SEKALI (lokal): npm run seed-admin
// Membaca ADMIN_SEED_EMAIL, ADMIN_SEED_PASSWORD1, ADMIN_SEED_PASSWORD2 dari .env.local
import { config } from 'dotenv';
import bcrypt from 'bcryptjs';
import { createClient } from '@supabase/supabase-js';
config({ path: '.env.local' });
config();

async function main() {
  const { NEXT_PUBLIC_SUPABASE_URL: url, SUPABASE_SERVICE_ROLE_KEY: key, ADMIN_SEED_EMAIL: email, ADMIN_SEED_PASSWORD1: p1, ADMIN_SEED_PASSWORD2: p2 } = process.env;
  if (!url || !key || !email || !p1 || !p2) throw new Error('Lengkapi NEXT_PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, ADMIN_SEED_EMAIL, ADMIN_SEED_PASSWORD1, ADMIN_SEED_PASSWORD2');
  if (p1.length < 10 || p2.length < 10) throw new Error('Password minimal 10 karakter');
  if (p1 === p2) throw new Error('Password 1 dan 2 harus berbeda');
  const db = createClient(url, key, { auth: { persistSession: false } });
  const { error } = await db.from('admin_accounts').upsert(
    { email: email.toLowerCase(), password1_hash: await bcrypt.hash(p1, 12), password2_hash: await bcrypt.hash(p2, 12), updated_at: new Date().toISOString() },
    { onConflict: 'email' }
  );
  if (error) throw new Error('Gagal seed admin: ' + error.message);
  console.log(`Admin ${email.toLowerCase()} siap. Hapus ADMIN_SEED_* dari .env.local.`);
}
main().catch((e) => { console.error(e.message); process.exit(1); });
