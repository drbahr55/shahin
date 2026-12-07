-- ===== SHAHIN Store v1 schema =====
create extension if not exists pgcrypto;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text unique not null,
  full_name text,
  role text not null default 'cashier' check (role in ('admin','cashier')),
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists(select 1 from public.profiles where id = auth.uid() and role = 'admin' and active)
$$;

create table if not exists public.items (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  category text not null,
  img text,
  price numeric(10,2),
  variants jsonb not null default '[]'::jsonb,   -- [{s: size, c: color, p: price|null, q: qty}]
  stock numeric(10,2) not null default 0,
  track_stock boolean not null default true,
  active boolean not null default true,
  sort int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.sales (
  id uuid primary key default gen_random_uuid(),
  code text,
  total numeric(12,2) not null default 0,
  item_count numeric(12,2) not null default 0,
  note text,
  created_by uuid references public.profiles(id),
  created_at timestamptz not null default now()
);
create index if not exists sales_created_idx on public.sales (created_at desc);

create table if not exists public.sale_items (
  id uuid primary key default gen_random_uuid(),
  sale_id uuid not null references public.sales(id) on delete cascade,
  item_id uuid references public.items(id),
  name text not null,
  label text,
  price numeric(10,2) not null,
  qty numeric(10,2) not null,
  line_total numeric(12,2) not null,
  created_at timestamptz not null default now()
);
create index if not exists sale_items_sale_idx on public.sale_items (sale_id);

create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  code text,
  customer_name text not null,
  phone text not null,
  note text,
  mode text not null default 'pickup' check (mode in ('pickup','delivery')),
  address text,
  total numeric(12,2) not null default 0,
  item_count numeric(12,2) not null default 0,
  status text not null default 'new' check (status in ('new','ready','done','cancelled')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists orders_created_idx on public.orders (created_at desc);

create table if not exists public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  item_id uuid references public.items(id),
  name text not null,
  label text,
  price numeric(10,2),
  qty numeric(10,2) not null,
  line_total numeric(12,2)
);
create index if not exists order_items_order_idx on public.order_items (order_id);

create table if not exists public.settings (
  key text primary key,
  value jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

-- ===== RLS =====
alter table public.profiles enable row level security;
alter table public.items enable row level security;
alter table public.sales enable row level security;
alter table public.sale_items enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.settings enable row level security;

drop policy if exists prof_read on public.profiles;
drop policy if exists prof_self on public.profiles;
drop policy if exists prof_admin on public.profiles;
drop policy if exists items_read on public.items;
drop policy if exists items_admin_ins on public.items;
drop policy if exists items_admin_upd on public.items;
drop policy if exists sales_read on public.sales;
drop policy if exists si_read on public.sale_items;
drop policy if exists orders_read on public.orders;
drop policy if exists orders_upd on public.orders;
drop policy if exists oi_read on public.order_items;
drop policy if exists settings_read on public.settings;
drop policy if exists settings_admin on public.settings;

create policy prof_read on public.profiles for select to authenticated using (true);
create policy prof_self on public.profiles for update to authenticated using (id = auth.uid()) with check (id = auth.uid());
create policy prof_admin on public.profiles for update to authenticated using (public.is_admin()) with check (public.is_admin());
create policy items_read on public.items for select to authenticated using (true);
create policy items_admin_ins on public.items for insert to authenticated with check (public.is_admin());
create policy items_admin_upd on public.items for update to authenticated using (public.is_admin()) with check (public.is_admin());
create policy sales_read on public.sales for select to authenticated using (public.is_admin() or created_by = auth.uid());
create policy si_read on public.sale_items for select to authenticated using (exists (select 1 from public.sales s where s.id = sale_id and (public.is_admin() or s.created_by = auth.uid())));
create policy orders_read on public.orders for select to authenticated using (true);
create policy orders_upd on public.orders for update to authenticated using (true) with check (true);
create policy oi_read on public.order_items for select to authenticated using (true);
create policy settings_read on public.settings for select to authenticated using (true);
create policy settings_admin on public.settings for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- ===== record_sale: cashier sale, decrements per-variant stock =====
create or replace function public.record_sale(p_items jsonb, p_note text default null)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  v_sale uuid; v_total numeric := 0; v_count numeric := 0; v_code text;
  r jsonb; v_item record; v_qty numeric; v_price numeric; v_label text;
  v_vars jsonb; v_new jsonb; v_elem jsonb; v_s text; v_c text; v_i int;
begin
  if auth.uid() is null then raise exception 'not signed in'; end if;
  select 'S' || lpad((count(*) + 1)::text, 3, '0') into v_code from public.sales
    where created_at >= date_trunc('day', now());
  insert into public.sales (code, total, item_count, note, created_by)
    values (v_code, 0, 0, p_note, auth.uid()) returning id into v_sale;
  for r in select * from jsonb_array_elements(p_items) loop
    v_qty := coalesce((r->>'qty')::numeric, 0);
    if v_qty <= 0 then continue; end if;
    select * into v_item from public.items where id = (r->>'id')::uuid and active;
    if not found then continue; end if;
    v_s := coalesce(r->>'s', ''); v_c := coalesce(r->>'c', '');
    v_vars := coalesce(v_item.variants, '[]'::jsonb);
    v_price := null; v_label := null;
    if jsonb_array_length(v_vars) > 0 then
      v_i := -1;
      for v_elem in select * from jsonb_array_elements(v_vars) loop
        v_i := v_i + 1;
        if coalesce(v_elem->>'s','') = v_s and coalesce(v_elem->>'c','') = v_c then
          v_price := nullif(v_elem->>'p','')::numeric;
          v_label := nullif(concat_ws(' · ', nullif(v_elem->>'s',''), nullif(v_elem->>'c','')), '');
          exit;
        end if;
      end loop;
      if v_i < 0 then continue; end if;
    else
      v_price := v_item.price;
      v_label := null;
    end if;
    if v_price is null then raise exception 'فيه قطعة من غير سعر. حدّد السعر الأول.'; end if;
    insert into public.sale_items (sale_id, item_id, name, label, price, qty, line_total)
      values (v_sale, v_item.id, v_item.name, v_label, v_price, v_qty, v_price * v_qty);
    v_total := v_total + v_price * v_qty;
    v_count := v_count + v_qty;
    if v_item.track_stock then
      if jsonb_array_length(v_vars) > 0 then
        select jsonb_agg(case when coalesce(e->>'s','') = v_s and coalesce(e->>'c','') = v_c
              then jsonb_set(e, '{q}', to_jsonb(greatest(0, coalesce(nullif(e->>'q','')::numeric,0) - v_qty)))
              else e end) into v_new from jsonb_array_elements(v_vars) e;
        update public.items set variants = coalesce(v_new, v_vars), updated_at = now() where id = v_item.id;
      else
        update public.items set stock = greatest(0, stock - v_qty), updated_at = now() where id = v_item.id;
      end if;
    end if;
  end loop;
  update public.sales set total = v_total, item_count = v_count where id = v_sale;
  return jsonb_build_object('code', v_code, 'total', v_total);
end $$;
revoke all on function public.record_sale(jsonb, text) from public;
grant execute on function public.record_sale(jsonb, text) to authenticated;

-- ===== public catalogue + settings (anon) =====
create or replace function public.public_menu() returns jsonb
language sql security definer set search_path = public as $$
  select coalesce(jsonb_agg(jsonb_build_object(
      'id', id, 'name', name, 'category', category, 'img', img, 'price', price, 'sort', sort,
      'track_stock', track_stock,
      'variants', coalesce((select jsonb_agg(jsonb_build_object('s', e->>'s', 'c', e->>'c', 'p', e->'p', 'q', e->'q'))
                            from jsonb_array_elements(coalesce(variants,'[]'::jsonb)) e), '[]'::jsonb)
    ) order by sort, name), '[]'::jsonb)
  from public.items where active;
$$;

create or replace function public.public_settings() returns jsonb
language sql security definer set search_path = public as $$
  select coalesce((select value from public.settings where key = 'shop'), '{}'::jsonb);
$$;

create or replace function public.place_order(p_name text, p_phone text, p_note text, p_mode text, p_address text, p_items jsonb)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  v_id uuid; v_total numeric := 0; v_count numeric := 0; v_code text;
  r jsonb; v_item record; v_qty numeric; v_price numeric; v_label text; v_vars jsonb; v_elem jsonb;
begin
  if length(coalesce(trim(p_name),'')) < 2 then raise exception 'الاسم مطلوب'; end if;
  if length(regexp_replace(coalesce(p_phone,''), '[^0-9]', '', 'g')) < 8 then raise exception 'رقم التليفون مش صحيح'; end if;
  if p_mode not in ('pickup','delivery') then p_mode := 'pickup'; end if;
  select 'O' || lpad((count(*) + 1)::text, 3, '0') into v_code from public.orders
    where created_at >= date_trunc('day', now());
  insert into public.orders (code, customer_name, phone, note, mode, address, total, item_count, status)
    values (v_code, trim(p_name), trim(p_phone), nullif(trim(coalesce(p_note,'')),''), p_mode, nullif(trim(coalesce(p_address,'')),''), 0, 0, 'new')
    returning id into v_id;
  for r in select * from jsonb_array_elements(p_items) loop
    v_qty := coalesce((r->>'qty')::numeric, 0);
    if v_qty <= 0 then continue; end if;
    select * into v_item from public.items where id = (r->>'id')::uuid and active;
    if not found then continue; end if;
    v_price := null; v_label := null;
    v_vars := coalesce(v_item.variants, '[]'::jsonb);
    if jsonb_array_length(v_vars) > 0 then
      for v_elem in select * from jsonb_array_elements(v_vars) loop
        if coalesce(v_elem->>'s','') = coalesce(r->>'s','') and coalesce(v_elem->>'c','') = coalesce(r->>'c','') then
          v_price := nullif(v_elem->>'p','')::numeric;
          v_label := nullif(concat_ws(' · ', nullif(v_elem->>'s',''), nullif(v_elem->>'c','')), '');
          exit;
        end if;
      end loop;
    else
      v_price := v_item.price;
    end if;
    insert into public.order_items (order_id, item_id, name, label, price, qty, line_total)
      values (v_id, v_item.id, v_item.name, v_label, v_price, v_qty, case when v_price is null then null else v_price * v_qty end);
    if v_price is not null then v_total := v_total + v_price * v_qty; end if;
    v_count := v_count + v_qty;
  end loop;
  update public.orders set total = v_total, item_count = v_count where id = v_id;
  return jsonb_build_object('code', v_code, 'total', v_total);
end $$;
revoke all on function public.place_order(text,text,text,text,text,jsonb) from public;
grant execute on function public.place_order(text,text,text,text,text,jsonb) to anon, authenticated;

-- ===== staff =====
create or replace function public.create_staff(p_username text, p_password text, p_full_name text, p_role text)
returns uuid language plpgsql security definer set search_path = public, auth, extensions as $$
declare uid uuid; email text;
begin
  if not public.is_admin() then raise exception 'مش مسموح'; end if;
  if p_role not in ('admin','cashier') then raise exception 'وظيفة غير معروفة'; end if;
  p_username := lower(trim(p_username));
  if p_username !~ '^[a-z0-9._-]{3,32}$' then raise exception 'اسم المستخدم لازم حروف انجليزي أو أرقام (3-32)'; end if;
  if length(coalesce(p_password,'')) < 6 then raise exception 'كلمة المرور 6 حروف على الأقل'; end if;
  if exists(select 1 from public.profiles where username = p_username) then raise exception 'اسم المستخدم محجوز'; end if;
  email := p_username || '@shahin.local';
  uid := gen_random_uuid();
  insert into auth.users (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at, created_at, updated_at, raw_app_meta_data, raw_user_meta_data, is_sso_user, is_anonymous, confirmation_token, recovery_token, email_change_token_new, email_change, email_change_token_current, phone_change, phone_change_token, reauthentication_token)
  values ('00000000-0000-0000-0000-000000000000', uid, 'authenticated', 'authenticated', email, extensions.crypt(p_password, extensions.gen_salt('bf')), now(), now(), now(), '{"provider":"email","providers":["email"]}'::jsonb, '{}'::jsonb, false, false, '', '', '', '', '', '', '', '');
  insert into auth.identities (id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
  values (gen_random_uuid(), uid, uid::text, jsonb_build_object('sub', uid::text, 'email', email), 'email', now(), now(), now());
  insert into public.profiles (id, username, full_name, role, active)
  values (uid, p_username, coalesce(nullif(trim(p_full_name), ''), p_username), p_role, true);
  return uid;
end $$;
revoke all on function public.create_staff(text,text,text,text) from public;
grant execute on function public.create_staff(text,text,text,text) to authenticated;

-- ===== storage bucket for product photos =====
insert into storage.buckets (id, name, public) values ('photos','photos', true) on conflict (id) do update set public = true;
drop policy if exists photos_read on storage.objects;
drop policy if exists photos_write on storage.objects;
create policy photos_read on storage.objects for select using (bucket_id = 'photos');
create policy photos_write on storage.objects for insert to authenticated with check (bucket_id = 'photos');

-- ===== public media bucket (catalogue photos + shop videos) =====
insert into storage.buckets (id, name, public) values ('shahin-media','shahin-media', true)
on conflict (id) do update set public = true;
drop policy if exists "shahin media read" on storage.objects;
create policy "shahin media read" on storage.objects for select using (bucket_id = 'shahin-media');
drop policy if exists "shahin media write" on storage.objects;
create policy "shahin media write" on storage.objects for insert to authenticated with check (bucket_id = 'shahin-media');
