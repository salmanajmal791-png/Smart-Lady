-- Smart Lady Pakistani Ladies Footwear Atelier
-- Complete Supabase PostgreSQL Schema, Relationships, Storage Buckets, and Row Level Security (RLS)

create extension if not exists "pgcrypto";

-- 1. PROFILES
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null unique,
  full_name text not null,
  phone text,
  city text,
  role text not null default 'customer' check (role in ('customer', 'admin')),
  created_at timestamptz not null default now()
);

-- 2. CATEGORIES
create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  description text,
  image_url text,
  display_order integer not null default 0,
  created_at timestamptz not null default now()
);

-- 3. PRODUCTS
create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  category_id uuid not null references public.categories(id) on delete restrict,
  original_price integer not null check (original_price >= 0),
  sale_price integer not null check (sale_price >= 0),
  description text not null,
  available_sizes integer[] not null default '{36,37,38,39,40,41}',
  available_colors jsonb not null default '[]'::jsonb,
  is_new_arrival boolean not null default false,
  is_best_seller boolean not null default false,
  created_at timestamptz not null default now()
);

-- 4. PRODUCT IMAGES
create table if not exists public.product_images (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  image_url text not null,
  alt_text text,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

-- 5. INVENTORY
create table if not exists public.inventory (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  size integer not null check (size in (36, 37, 38, 39, 40, 41)),
  color text not null,
  stock_quantity integer not null default 0 check (stock_quantity >= 0),
  unique (product_id, size, color)
);

-- 6. ADDRESSES
create table if not exists public.addresses (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  label text not null default 'Home',
  full_name text not null,
  phone text not null,
  city text not null,
  street_address text not null,
  postal_code text,
  is_default boolean not null default false,
  created_at timestamptz not null default now()
);

-- 7. COUPONS
create table if not exists public.coupons (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  discount_type text not null check (discount_type in ('percentage', 'fixed')),
  discount_value integer not null check (discount_value > 0),
  min_order_amount integer not null default 0,
  is_active boolean not null default true,
  usage_count integer not null default 0,
  expires_at timestamptz,
  created_at timestamptz not null default now()
);

-- 8. ORDERS
create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  order_number text not null unique,
  user_id uuid references public.profiles(id) on delete set null,
  customer_name text not null,
  phone text not null,
  email text,
  city text not null,
  address text not null,
  postal_code text,
  order_notes text,
  subtotal integer not null,
  shipping_charge integer not null default 0,
  discount_code text,
  discount_amount integer not null default 0,
  total_amount integer not null,
  status text not null default 'Pending' check (status in ('Pending', 'Confirmed', 'Processing', 'Shipped', 'Delivered', 'Cancelled')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 9. ORDER ITEMS
create table if not exists public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  product_id uuid references public.products(id) on delete set null,
  product_name text not null,
  product_image text,
  size integer not null,
  color text not null,
  quantity integer not null check (quantity > 0),
  unit_price integer not null
);

-- 10. PAYMENTS
create table if not exists public.payments (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null unique references public.orders(id) on delete cascade,
  method text not null check (method in ('EasyPaisa', 'JazzCash', 'SadaPay', 'NayaPay', 'Bank Transfer')),
  account_details text not null,
  transaction_ref text,
  screenshot_url text,
  status text not null default 'Pending Verification' check (status in ('Pending Verification', 'Approved', 'Rejected')),
  verified_by uuid references public.profiles(id) on delete set null,
  verified_at timestamptz,
  notes text,
  created_at timestamptz not null default now()
);

-- 11. REVIEWS
create table if not exists public.reviews (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  user_id uuid references public.profiles(id) on delete set null,
  customer_name text not null,
  city text,
  rating integer not null check (rating between 1 and 5),
  comment text not null,
  verified_purchase boolean not null default false,
  created_at timestamptz not null default now()
);

-- HELPER FUNCTION FOR ADMIN CHECK
create or replace function public.is_admin()
returns boolean
language sql
security definer
stable
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'admin'
  );
$$;

-- ENABLE ROW LEVEL SECURITY
alter table public.profiles enable row level security;
alter table public.categories enable row level security;
alter table public.products enable row level security;
alter table public.product_images enable row level security;
alter table public.inventory enable row level security;
alter table public.addresses enable row level security;
alter table public.coupons enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.payments enable row level security;
alter table public.reviews enable row level security;

-- PUBLIC CATALOG READ POLICIES
create policy "Public read categories" on public.categories for select using (true);
create policy "Admin write categories" on public.categories for all using (public.is_admin());

create policy "Public read products" on public.products for select using (true);
create policy "Admin write products" on public.products for all using (public.is_admin());

create policy "Public read product images" on public.product_images for select using (true);
create policy "Admin write product images" on public.product_images for all using (public.is_admin());

create policy "Public read inventory" on public.inventory for select using (true);
create policy "Admin write inventory" on public.inventory for all using (public.is_admin());

create policy "Public read reviews" on public.reviews for select using (true);
create policy "Authenticated create reviews" on public.reviews for insert with check (auth.uid() = user_id or user_id is null);
create policy "Admin manage reviews" on public.reviews for all using (public.is_admin());

-- PRIVATE USER & ORDER POLICIES
create policy "Users view own profile" on public.profiles for select using (auth.uid() = id or public.is_admin());
create policy "Users update own profile" on public.profiles for update using (auth.uid() = id);
create policy "Admin manage profiles" on public.profiles for all using (public.is_admin());

create policy "Users manage own addresses" on public.addresses for all using (auth.uid() = user_id or public.is_admin());

create policy "Public read active coupons" on public.coupons for select using (is_active = true or public.is_admin());
create policy "Admin manage coupons" on public.coupons for all using (public.is_admin());

create policy "Users view own orders" on public.orders for select using (auth.uid() = user_id or public.is_admin());
create policy "Users create orders" on public.orders for insert with check (auth.uid() = user_id or user_id is null);
create policy "Admin manage orders" on public.orders for all using (public.is_admin());

create policy "Users view own order items" on public.order_items for select using (
  exists (select 1 from public.orders o where o.id = order_id and (o.user_id = auth.uid() or public.is_admin()))
);
create policy "Users insert order items" on public.order_items for insert with check (
  exists (select 1 from public.orders o where o.id = order_id and (o.user_id = auth.uid() or o.user_id is null))
);
create policy "Admin manage order items" on public.order_items for all using (public.is_admin());

create policy "Users view own payments" on public.payments for select using (
  exists (select 1 from public.orders o where o.id = order_id and (o.user_id = auth.uid() or public.is_admin()))
);
create policy "Users submit payment proof" on public.payments for insert with check (
  exists (select 1 from public.orders o where o.id = order_id and (o.user_id = auth.uid() or o.user_id is null))
);
create policy "Admin verify payments" on public.payments for all using (public.is_admin());

-- REALTIME PUBLICATION
alter publication supabase_realtime add table public.orders, public.payments;

-- STORAGE BUCKETS
insert into storage.buckets (id, name, public) values ('product-images', 'product-images', true) on conflict (id) do nothing;
insert into storage.buckets (id, name, public) values ('payment-proofs', 'payment-proofs', false) on conflict (id) do nothing;

create policy "Public read product images bucket" on storage.objects for select using (bucket_id = 'product-images');
create policy "Admin upload product images bucket" on storage.objects for insert with check (bucket_id = 'product-images' and public.is_admin());
create policy "Authenticated upload payment proofs" on storage.objects for insert with check (bucket_id = 'payment-proofs');
create policy "Admin view payment proofs" on storage.objects for select using (bucket_id = 'payment-proofs' and public.is_admin());
