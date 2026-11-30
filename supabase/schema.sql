-- =====================================================================
-- SCHEMA PAYMENT GATEWAY  |  Supabase -> SQL Editor -> paste -> Run
-- Jalankan SEKALI pada project baru. Lalu jalankan storage.sql.
-- Admin TIDAK di-seed di sini; gunakan: npm run seed-admin (hash bcrypt).
-- =====================================================================
create extension if not exists pgcrypto;

create type product_category as enum ('ewallet','pulsa','data','token_listrik','game');
create type topup_auto_status as enum ('pending','success','expired','failed');
create type topup_manual_status as enum ('pending','approved','rejected');
create type tx_status as enum ('pending','diproses','selesai','ditolak');

-- 1. profiles (password ada di Supabase Auth)
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text not null,
  email text not null,
  phone text,
  balance numeric(14,0) not null default 0 check (balance >= 0),
  created_at timestamptz not null default now()
);

-- 2. admin_accounts (hash bcrypt, hanya diakses service role)
create table public.admin_accounts (
  id uuid primary key default gen_random_uuid(),
  email text not null unique,
  password1_hash text not null,
  password2_hash text not null,
  updated_at timestamptz not null default now()
);

-- 3. products
create table public.products (
  id uuid primary key default gen_random_uuid(),
  category product_category not null,
  provider text not null,
  name text not null,
  nominal numeric(14,0) not null check (nominal > 0),
  price numeric(14,0) not null check (price >= 0),
  admin_fee numeric(14,0) not null default 0 check (admin_fee >= 0),
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);
create index products_lookup on public.products (category, provider, is_active);

-- 4. topup_auto_orders
create table public.topup_auto_orders (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  amount numeric(14,0) not null check (amount > 0),
  qris_transaction_id text unique,
  status topup_auto_status not null default 'pending',
  created_at timestamptz not null default now(),
  paid_at timestamptz
);
create index topup_auto_user on public.topup_auto_orders (user_id, created_at desc);

-- 5. topup_manual_orders
create table public.topup_manual_orders (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  amount numeric(14,0) not null check (amount > 0),
  proof_url text not null,                 -- path di bucket payment-proofs
  status topup_manual_status not null default 'pending',
  telegram_message_id bigint,
  created_at timestamptz not null default now(),
  verified_at timestamptz,
  verified_by text
);
create index topup_manual_user on public.topup_manual_orders (user_id, created_at desc);

-- 6. transactions
create table public.transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  category product_category not null,
  product_id uuid references public.products(id) on delete set null,
  target_number text not null,
  target_name text,
  amount numeric(14,0) not null,
  admin_fee numeric(14,0) not null default 0,
  status tx_status not null default 'pending',
  refunded boolean not null default false,
  telegram_message_id bigint,
  created_at timestamptz not null default now()
);
create index tx_user on public.transactions (user_id, created_at desc);
create index tx_status on public.transactions (status, created_at desc);

-- 7. notifications
create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  message text not null,
  is_read boolean not null default false,
  created_at timestamptz not null default now()
);
create index notif_user on public.notifications (user_id, created_at desc);

-- ---------------------------------------------------------------------
-- RLS
-- ---------------------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.admin_accounts enable row level security;       -- tanpa policy = hanya service role
alter table public.products enable row level security;
alter table public.topup_auto_orders enable row level security;
alter table public.topup_manual_orders enable row level security;
alter table public.transactions enable row level security;
alter table public.notifications enable row level security;

create policy "profiles select own" on public.profiles for select to authenticated using (id = auth.uid());
create policy "products select active" on public.products for select to authenticated using (is_active);
create policy "topup_auto select own" on public.topup_auto_orders for select to authenticated using (user_id = auth.uid());
create policy "topup_manual select own" on public.topup_manual_orders for select to authenticated using (user_id = auth.uid());
create policy "tx select own" on public.transactions for select to authenticated using (user_id = auth.uid());
create policy "notif select own" on public.notifications for select to authenticated using (user_id = auth.uid());
create policy "notif update own" on public.notifications for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
-- Sengaja TIDAK ada policy insert/update/delete untuk profiles/orders/transactions:
-- semua perubahan saldo & order lewat server (service role / fungsi di bawah).

-- ---------------------------------------------------------------------
-- Trigger: buat profile saat user mendaftar
-- ---------------------------------------------------------------------
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, username, email, phone)
  values (
    new.id,
    coalesce(nullif(new.raw_user_meta_data->>'username',''), split_part(new.email,'@',1)),
    new.email,
    new.raw_user_meta_data->>'phone'
  );
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------------------------------------------------------------------
-- Fungsi bisnis (atomik). Hanya service_role yang boleh memanggil.
-- ---------------------------------------------------------------------
create or replace function public.create_purchase(p_user uuid, p_product uuid, p_target_number text, p_target_name text)
returns public.transactions language plpgsql security definer set search_path = public as $$
declare prod public.products; prof public.profiles; total numeric; tx public.transactions;
begin
  select * into prod from public.products where id = p_product and is_active;
  if not found then raise exception 'PRODUCT_NOT_FOUND'; end if;
  total := prod.price + prod.admin_fee;
  select * into prof from public.profiles where id = p_user for update;
  if not found then raise exception 'USER_NOT_FOUND'; end if;
  if prof.balance < total then raise exception 'INSUFFICIENT_BALANCE'; end if;
  update public.profiles set balance = balance - total where id = p_user;
  insert into public.transactions (user_id, category, product_id, target_number, target_name, amount, admin_fee, status)
  values (p_user, prod.category, prod.id, p_target_number, p_target_name, prod.price, prod.admin_fee, 'pending')
  returning * into tx;
  return tx;
end $$;

-- approve -> selesai | process -> diproses | reject -> ditolak (+ refund bila p_refund = true)
create or replace function public.resolve_transaction(p_id uuid, p_action text, p_refund boolean default true)
returns public.transactions language plpgsql security definer set search_path = public as $$
declare tx public.transactions; msg text;
begin
  select * into tx from public.transactions where id = p_id for update;
  if not found then raise exception 'NOT_FOUND'; end if;
  if tx.status in ('selesai','ditolak') then raise exception 'ALREADY_RESOLVED'; end if;

  if p_action = 'approve' then
    update public.transactions set status = 'selesai' where id = p_id returning * into tx;
    msg := 'Transaksi ' || tx.target_number || ' berhasil diselesaikan.';
  elsif p_action = 'process' then
    update public.transactions set status = 'diproses' where id = p_id returning * into tx;
    msg := 'Transaksi ' || tx.target_number || ' sedang diproses.';
  elsif p_action = 'reject' then
    if p_refund then
      update public.profiles set balance = balance + tx.amount + tx.admin_fee where id = tx.user_id;
    end if;
    update public.transactions set status = 'ditolak', refunded = p_refund where id = p_id returning * into tx;
    msg := case when p_refund then 'Transaksi ' || tx.target_number || ' ditolak. Saldo Anda sudah dikembalikan.'
                else 'Transaksi ' || tx.target_number || ' ditolak.' end;
  else
    raise exception 'BAD_ACTION';
  end if;

  insert into public.notifications (user_id, message) values (tx.user_id, msg);
  return tx;
end $$;

create or replace function public.resolve_topup_manual(p_id uuid, p_action text, p_by text)
returns public.topup_manual_orders language plpgsql security definer set search_path = public as $$
declare o public.topup_manual_orders;
begin
  select * into o from public.topup_manual_orders where id = p_id for update;
  if not found then raise exception 'NOT_FOUND'; end if;
  if o.status <> 'pending' then raise exception 'ALREADY_RESOLVED'; end if;
  if p_action = 'approve' then
    update public.profiles set balance = balance + o.amount where id = o.user_id;
    update public.topup_manual_orders set status = 'approved', verified_at = now(), verified_by = p_by
      where id = p_id returning * into o;
    insert into public.notifications (user_id, message) values (o.user_id, 'Top up manual Rp ' || o.amount || ' disetujui. Saldo bertambah.');
  elsif p_action = 'reject' then
    update public.topup_manual_orders set status = 'rejected', verified_at = now(), verified_by = p_by
      where id = p_id returning * into o;
    insert into public.notifications (user_id, message) values (o.user_id, 'Top up manual Rp ' || o.amount || ' ditolak.');
  else
    raise exception 'BAD_ACTION';
  end if;
  return o;
end $$;

-- Idempotent: aman dipanggil berulang (webhook + polling)
create or replace function public.credit_topup_auto(p_qris_id text) returns boolean
language plpgsql security definer set search_path = public as $$
declare o public.topup_auto_orders;
begin
  update public.topup_auto_orders set status = 'success', paid_at = now()
    where qris_transaction_id = p_qris_id and status in ('pending','expired')
    returning * into o;
  if not found then return false; end if;
  update public.profiles set balance = balance + o.amount where id = o.user_id;
  insert into public.notifications (user_id, message) values (o.user_id, 'Top up otomatis Rp ' || o.amount || ' berhasil.');
  return true;
end $$;

-- Statistik bulanan untuk dashboard admin
-- Kotor = semua transaksi selesai (nominal + fee) + semua top up sukses. Bersih = total admin fee.
create or replace function public.monthly_stats()
returns table(month text, gross numeric, net numeric, tx_count bigint)
language sql security definer set search_path = public as $$
  with t as (
    select to_char(date_trunc('month', created_at),'YYYY-MM') m, (amount + admin_fee) g, admin_fee n, 1 c
      from public.transactions where status = 'selesai'
    union all
    select to_char(date_trunc('month', paid_at),'YYYY-MM'), amount, 0, 0
      from public.topup_auto_orders where status = 'success' and paid_at is not null
    union all
    select to_char(date_trunc('month', verified_at),'YYYY-MM'), amount, 0, 0
      from public.topup_manual_orders where status = 'approved' and verified_at is not null
  )
  select m, sum(g), sum(n), sum(c)::bigint from t group by m order by m;
$$;

revoke all on function public.create_purchase(uuid,uuid,text,text) from public, anon, authenticated;
revoke all on function public.resolve_transaction(uuid,text,boolean) from public, anon, authenticated;
revoke all on function public.resolve_topup_manual(uuid,text,text) from public, anon, authenticated;
revoke all on function public.credit_topup_auto(text) from public, anon, authenticated;
revoke all on function public.monthly_stats() from public, anon, authenticated;
grant execute on function public.create_purchase(uuid,uuid,text,text) to service_role;
grant execute on function public.resolve_transaction(uuid,text,boolean) to service_role;
grant execute on function public.resolve_topup_manual(uuid,text,text) to service_role;
grant execute on function public.credit_topup_auto(text) to service_role;
grant execute on function public.monthly_stats() to service_role;
