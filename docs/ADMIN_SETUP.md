# TEMUIN — Admin Setup

Temuin tidak memiliki UI untuk mengelola admin (by design untuk MVP).
Role admin diberikan langsung lewat database Supabase oleh operator project.

Admin dapat mengakses halaman `/admin` (statistik, laporan terbaru, serta
pengelolaan petugas pos & pos penyimpanan) dan melihat detail laporan/match
milik user lain untuk keperluan moderasi.

## Menjadikan user sebagai admin

1. Buka **Supabase Dashboard → SQL Editor** pada project Temuin.
2. Temukan user berdasarkan email (join `auth.users` ↔ `public.profiles`):

   ```sql
   select p.id, u.email, p.full_name, p.role
   from public.profiles p
   join auth.users u on u.id = p.id
   where u.email = 'email-user@contoh.com';
   ```

3. Ubah role menjadi admin:

   ```sql
   update public.profiles
   set role = 'admin'
   where id = '<uuid-user-dari-langkah-2>';
   ```

4. User perlu memuat ulang halaman; tautan Admin akan aktif.

## Mengembalikan role menjadi user biasa

```sql
update public.profiles
set role = 'user'
where id = '<uuid-user>';
```

Kolom `role` memiliki CHECK constraint (`user` / `officer` / `admin`), nilai lain akan ditolak.

## Petugas Pos (Satpam)

Petugas mengelola barang temuan yang disimpan di pos: mencatat barang,
menerima titipan dari mahasiswa, memutuskan klaim, dan mencatat serah terima
(nama pengambil + 4 karakter terakhir NIM/KTP).

Butuh migration [`0004_officer_posts.sql`](../supabase/migrations/0004_officer_posts.sql).

1. Petugas mendaftar dulu di Temuin dengan email kampus.
2. Admin membuka **Admin → Petugas Pos**, mengetik email petugas, lalu klik
   **Jadikan Petugas**. Petugas mendapat notifikasi dan menu **Pos Satpam**.
3. Untuk mencabut, klik **Cabut** di daftar petugas (akun kembali menjadi
   pengguna biasa).

Nama, keterangan lokasi, dan status aktif pos diatur di **Admin → Pos
Penyimpanan**. Tiga pos awal bernama `Pos 1`–`Pos 3`; ganti dengan nama yang
dikenal mahasiswa (mis. "Pos Gerbang Utama"). Pos nonaktif tidak bisa dipilih
untuk titipan baru, tetapi barang yang sudah ada tetap tercatat.

Alternatif lewat SQL:

```sql
update public.profiles set role = 'officer' where id = '<uuid-user>';
```

Alur barang di pos:

| Status penyimpanan | Artinya | Siapa yang menilai klaim |
| --- | --- | --- |
| `FINDER` | Dipegang penemu (alur awal) | Penemu, lewat chat aman |
| `PENDING_POST` | Penemu akan mengantar ke pos | Masih penemu; petugas menekan **Terima Barang** setelah barang tiba |
| `POST` | Disimpan di pos | Semua petugas (kotak masuk bersama); pemilik mengambil di pos dengan KTM/KTP |

## Peringatan keamanan

- Berikan role admin **hanya** ke akun yang Anda kendalikan sendiri.
- Admin bisa melihat semua laporan, termasuk info verifikasi privat penemu —
  perlakukan akses ini seperti akses operator.
- Petugas bisa melihat info verifikasi privat **hanya** untuk barang yang
  dititipkan/disimpan di pos. Tunjuk hanya satpam/staf yang bertugas, dan
  cabut perannya saat tidak lagi bertugas.
- Jangan pernah membuat endpoint publik / tombol frontend untuk self-promote
  menjadi admin.
- Jangan menaruh `SUPABASE_SERVICE_ROLE_KEY` di dokumen, chat, atau frontend;
  key tersebut hanya boleh ada di `.env.local` / environment variable server.
