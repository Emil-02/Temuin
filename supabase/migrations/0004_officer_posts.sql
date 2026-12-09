-- ============================================================
-- TEMUIN — Migration 0004: Petugas/Satpam & penyimpanan barang di pos
--
-- Dijalankan SETELAH schema.sql, 0002, dan 0003. Non-destruktif & idempotent.
--
-- CARA PAKAI:
-- Supabase Dashboard → SQL Editor → paste isi file ini → Run.
-- ============================================================

-- Peran baru: petugas (satpam) yang mengelola barang di pos.
alter table public.profiles
  drop constraint if exists profiles_role_check;
alter table public.profiles
  add constraint profiles_role_check
  check (role in ('user', 'officer', 'admin'));

-- ---------- posts ----------
-- Pos penyimpanan barang temuan (mis. pos satpam di tiap gerbang).
create table if not exists public.posts (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 2 and 80),
  location_hint text check (location_hint is null or char_length(location_hint) <= 160),
  is_active boolean not null default true,
  sort_order int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists trg_posts_updated on public.posts;
create trigger trg_posts_updated before update on public.posts
for each row execute function public.set_updated_at();

alter table public.posts enable row level security;

-- Tiga pos awal (nama bisa diubah admin dari aplikasi).
insert into public.posts (name, sort_order)
select v.name, v.sort_order
from (values ('Pos 1', 1), ('Pos 2', 2), ('Pos 3', 3)) as v(name, sort_order)
where not exists (select 1 from public.posts);

-- ---------- found_reports: siapa yang memegang barang ----------
-- FINDER       : dipegang penemu (alur lama)
-- PENDING_POST : penemu akan menitipkan ke pos, menunggu diterima petugas
-- POST         : disimpan di pos; klaim & serah terima diurus petugas
alter table public.found_reports
  add column if not exists custody text not null default 'FINDER',
  add column if not exists post_id uuid references public.posts(id) on delete restrict,
  add column if not exists custody_received_by uuid references public.profiles(id) on delete set null,
  add column if not exists custody_received_at timestamptz;

alter table public.found_reports
  drop constraint if exists found_reports_custody_check;
alter table public.found_reports
  add constraint found_reports_custody_check
  check (
    (custody = 'FINDER' and post_id is null)
    or (custody in ('PENDING_POST', 'POST') and post_id is not null)
  );

create index if not exists idx_found_reports_custody
  on public.found_reports(custody, post_id);

-- ---------- claims: siapa yang memutuskan & bukti serah terima ----------
alter table public.claims
  add column if not exists decided_by uuid references public.profiles(id) on delete set null,
  add column if not exists decided_at timestamptz,
  add column if not exists handover_recipient_name text,
  add column if not exists handover_id_last4 text,
  add column if not exists handover_by uuid references public.profiles(id) on delete set null,
  add column if not exists handed_over_at timestamptz;

alter table public.claims
  drop constraint if exists claims_handover_fields_check;
alter table public.claims
  add constraint claims_handover_fields_check
  check (
    (handover_recipient_name is null or char_length(handover_recipient_name) between 2 and 120)
    and (handover_id_last4 is null or handover_id_last4 ~ '^[0-9A-Za-z]{4}$')
  );
