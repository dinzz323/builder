-- Supabase -> SQL Editor -> paste -> Run (setelah schema.sql)
insert into storage.buckets (id, name, public) values
  ('payment-proofs', 'payment-proofs', false),   -- bukti top up manual (private)
  ('merchant-qris',  'merchant-qris',  true),    -- QRIS merchant statis (public)
  ('product-assets', 'product-assets', true)     -- gambar produk (public)
on conflict (id) do nothing;

-- User hanya boleh upload & membaca bukti di folder miliknya: <user_id>/<file>
create policy "proofs insert own" on storage.objects for insert to authenticated
  with check (bucket_id = 'payment-proofs' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "proofs read own" on storage.objects for select to authenticated
  using (bucket_id = 'payment-proofs' and (storage.foldername(name))[1] = auth.uid()::text);
-- Upload ke merchant-qris & product-assets hanya via server (service role).
