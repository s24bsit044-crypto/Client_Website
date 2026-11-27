-- =====================================================================
-- Run this whole file once in: Supabase Dashboard -> SQL Editor -> New query
-- =====================================================================

-- ---------- TABLES ----------
create table if not exists public.settings (
  id            int primary key default 1 check (id = 1),   -- single row
  business_name text not null default 'My Store',
  phone         text not null default '',
  whatsapp      text not null default '',
  updated_at    timestamptz not null default now()
);
insert into public.settings (id) values (1) on conflict (id) do nothing;

create table if not exists public.products (
  id          uuid primary key default gen_random_uuid(),
  name        text not null,
  description text not null default '',
  price       numeric(12,2) not null check (price >= 0),
  image_url   text,
  in_stock    boolean not null default true,
  created_at  timestamptz not null default now()
);

create table if not exists public.orders (
  id             uuid primary key default gen_random_uuid(),
  order_number   bigint generated always as identity (start with 1001),
  product_id     uuid references public.products(id) on delete set null,
  product_name   text not null,
  unit_price     numeric(12,2) not null,
  quantity       int not null check (quantity between 1 and 100),
  total          numeric(12,2) not null,
  customer_name  text not null,
  phone          text not null,
  address        text not null,
  payment_method text not null default 'Cash on Delivery',
  status         text not null default 'Pending'
                 check (status in ('Pending','Confirmed','Delivered')),
  created_at     timestamptz not null default now()
);

-- ---------- ROW LEVEL SECURITY ----------
alter table public.settings enable row level security;
alter table public.products enable row level security;
alter table public.orders   enable row level security;

-- Public read: settings + products
create policy "Public read settings" on public.settings
  for select to anon, authenticated using (true);
create policy "Public read products" on public.products
  for select to anon, authenticated using (true);

-- Admin (any logged-in user) has full access.
-- Keep sign-ups disabled in Supabase so only YOUR account can log in.
create policy "Admin all settings" on public.settings
  for all to authenticated using (true) with check (true);
create policy "Admin all products" on public.products
  for all to authenticated using (true) with check (true);
create policy "Admin all orders" on public.orders
  for all to authenticated using (true) with check (true);

-- ---------- PUBLIC ORDER PLACEMENT ----------
-- Customers can create orders (no account needed) through this function.
-- It reads the real price from the database, so nobody can fake a total,
-- and it returns the order number without exposing the orders table.
create or replace function public.place_order(
  p_product_id uuid, p_quantity int,
  p_name text, p_phone text, p_address text
) returns bigint
language plpgsql security definer set search_path = public as $$
declare
  prod public.products;
  num  bigint;
begin
  select * into prod from public.products where id = p_product_id;
  if not found or not prod.in_stock then
    raise exception 'Product unavailable';
  end if;
  if p_quantity < 1 or p_quantity > 100 then
    raise exception 'Invalid quantity';
  end if;
  if length(trim(p_name)) < 2 or length(trim(p_phone)) < 5 or length(trim(p_address)) < 5 then
    raise exception 'Missing customer details';
  end if;

  insert into public.orders
    (product_id, product_name, unit_price, quantity, total, customer_name, phone, address)
  values
    (prod.id, prod.name, prod.price, p_quantity, prod.price * p_quantity,
     trim(p_name), trim(p_phone), trim(p_address))
  returning order_number into num;

  return num;
end $$;

revoke all on function public.place_order(uuid,int,text,text,text) from public;
grant execute on function public.place_order(uuid,int,text,text,text) to anon, authenticated;

-- ---------- IMAGE STORAGE ----------
insert into storage.buckets (id, name, public)
values ('product-images', 'product-images', true)
on conflict (id) do nothing;

create policy "Public read product images" on storage.objects
  for select using (bucket_id = 'product-images');
create policy "Admin upload product images" on storage.objects
  for insert to authenticated with check (bucket_id = 'product-images');
create policy "Admin update product images" on storage.objects
  for update to authenticated using (bucket_id = 'product-images');
create policy "Admin delete product images" on storage.objects
  for delete to authenticated using (bucket_id = 'product-images');
