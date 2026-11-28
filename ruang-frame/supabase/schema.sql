-- =====================================================================
-- Ruang Frame — Skema database Supabase
-- Cara pakai: Supabase Dashboard -> SQL Editor -> New query -> paste -> Run
-- Aman dijalankan sekali di project baru.
-- =====================================================================

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------
-- 1. PROFILES (data tambahan untuk user yang login)
-- ---------------------------------------------------------------------
create table public.profiles (
  id          uuid primary key references auth.users(id) on delete cascade,
  username    text unique,
  avatar_url  text,
  created_at  timestamptz not null default now()
);

-- Otomatis buat profile saat user mendaftar
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.profiles (id, username)
  values (new.id, new.raw_user_meta_data ->> 'username');
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------------------------------------------------------------------
-- 2. FRAMES (frame bawaan + custom frame buatan user)
-- ---------------------------------------------------------------------
create table public.frames (
  id             uuid primary key default gen_random_uuid(),
  name           text not null,
  category       text not null check (category in
                   ('cute','street','minimal','luxury','editorial','seasonal','custom')),
  moods          text[] not null default '{}',   -- contoh: {'soft-girl','romantic'}
  layout         text not null,                  -- contoh: '4-vertical', '2x2', '3-vertical'
  canvas_width   int  not null,                  -- ukuran asli PNG frame (px)
  canvas_height  int  not null,
  slots          jsonb not null,                 -- posisi lubang foto, lihat contoh di bawah
  image_path     text not null,                  -- path di bucket 'frames'
  thumbnail_path text,
  created_by     uuid references auth.users(id) on delete cascade, -- null = frame bawaan
  is_public      boolean not null default true,
  sort_order     int not null default 0,
  created_at     timestamptz not null default now()
);

create index frames_category_idx on public.frames (category);

-- Contoh isi kolom slots untuk frame 4 foto vertikal ukuran 600x1800:
-- [{"x":40,"y":60,"w":520,"h":390},
--  {"x":40,"y":470,"w":520,"h":390},
--  {"x":40,"y":880,"w":520,"h":390},
--  {"x":40,"y":1290,"w":520,"h":390}]

-- ---------------------------------------------------------------------
-- 3. CREATIONS (hasil foto, untuk QR Code & My Creations)
-- ---------------------------------------------------------------------
create table public.creations (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid references auth.users(id) on delete set null, -- null = tamu
  frame_id     uuid references public.frames(id) on delete set null,
  image_path   text not null,                                     -- path di bucket 'creations'
  share_token  text not null unique default encode(gen_random_bytes(8), 'hex'),
  expires_at   timestamptz,                                       -- null = disimpan permanen
  created_at   timestamptz not null default now()
);

create index creations_user_idx on public.creations (user_id);

-- ---------------------------------------------------------------------
-- 4. ROW LEVEL SECURITY
-- ---------------------------------------------------------------------
alter table public.profiles  enable row level security;
alter table public.frames    enable row level security;
alter table public.creations enable row level security;

-- profiles: semua boleh lihat username, user hanya boleh ubah miliknya
create policy "profiles readable" on public.profiles
  for select using (true);
create policy "profiles update own" on public.profiles
  for update to authenticated using (id = auth.uid()) with check (id = auth.uid());

-- frames: frame publik terlihat semua orang, custom frame privat hanya pemiliknya
create policy "frames readable" on public.frames
  for select using (is_public or created_by = auth.uid());
create policy "frames insert own" on public.frames
  for insert to authenticated with check (created_by = auth.uid() and category = 'custom');
create policy "frames update own" on public.frames
  for update to authenticated using (created_by = auth.uid()) with check (created_by = auth.uid());
create policy "frames delete own" on public.frames
  for delete to authenticated using (created_by = auth.uid());

-- creations: user login hanya bisa melihat & menghapus miliknya.
-- Tamu TIDAK punya akses langsung ke tabel ini (supaya tidak bisa melihat foto orang lain);
-- mereka lewat fungsi create_creation() dan get_shared_creation() di bawah.
create policy "creations read own" on public.creations
  for select to authenticated using (user_id = auth.uid());
create policy "creations delete own" on public.creations
  for delete to authenticated using (user_id = auth.uid());

-- ---------------------------------------------------------------------
-- 5. FUNGSI (RPC) untuk alur QR Code
-- ---------------------------------------------------------------------

-- Simpan hasil foto & kembalikan token untuk QR.
-- Tamu: kedaluwarsa setelah p_expire_days hari. User login: disimpan permanen.
create or replace function public.create_creation(
  p_image_path  text,
  p_frame_id    uuid default null,
  p_expire_days int  default 3
)
returns text
language plpgsql
security definer set search_path = public
as $$
declare
  v_token text;
begin
  if p_image_path is null or p_image_path !~ '^[a-zA-Z0-9/_.-]+$' then
    raise exception 'image_path tidak valid';
  end if;

  insert into public.creations (user_id, frame_id, image_path, expires_at)
  values (
    auth.uid(),
    p_frame_id,
    p_image_path,
    case when auth.uid() is null
         then now() + make_interval(days => least(greatest(p_expire_days, 1), 7))
         else null end
  )
  returning share_token into v_token;

  return v_token;
end;
$$;

-- Ambil foto berdasarkan token (dipakai halaman /s/:token)
create or replace function public.get_shared_creation(p_token text)
returns table (image_path text, created_at timestamptz, frame_name text)
language sql
security definer set search_path = public
stable
as $$
  select c.image_path, c.created_at, f.name
  from public.creations c
  left join public.frames f on f.id = c.frame_id
  where c.share_token = p_token
    and (c.expires_at is null or c.expires_at > now());
$$;

grant execute on function public.create_creation(text, uuid, int) to anon, authenticated;
grant execute on function public.get_shared_creation(text)        to anon, authenticated;

-- ---------------------------------------------------------------------
-- 6. STORAGE BUCKETS
-- ---------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('frames',    'frames',    true, 5242880, array['image/png', 'image/webp']),
  ('creations', 'creations', true, 5242880, array['image/jpeg', 'image/png'])
on conflict (id) do nothing;

-- Bucket publik: file bisa dibuka lewat URL, tapi daftar isinya tidak bisa
-- di-list karena tidak ada policy SELECT. Nama file dibuat acak (UUID) dari aplikasi.

-- Siapa pun (termasuk tamu) boleh upload hasil foto ke 'creations'
create policy "upload creations" on storage.objects
  for insert to anon, authenticated
  with check (bucket_id = 'creations');

-- Custom frame: user login upload ke folder miliknya sendiri, contoh: <user_id>/frame.png
create policy "upload own custom frame" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'frames' and (storage.foldername(name))[1] = auth.uid()::text);

create policy "delete own custom frame" on storage.objects
  for delete to authenticated
  using (bucket_id = 'frames' and (storage.foldername(name))[1] = auth.uid()::text);

-- Catatan: frame bawaan di-upload manual lewat Dashboard -> Storage -> frames
-- (dashboard memakai hak admin, jadi tidak terhalang policy di atas).
