# TEMUIN — Admin Setup

Temuin tidak memiliki UI untuk mengelola admin (by design untuk MVP).
Role admin diberikan langsung lewat database Supabase oleh operator project.

Admin dapat mengakses halaman `/admin` (tab Dashboard statistik, Petugas, Pos,
dan Aktivitas terbaru) dan melihat detail laporan/match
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
2. Admin membuka **Admin → tab Petugas**, mengetik email petugas, lalu klik
   **Jadikan Petugas**. Petugas mendapat notifikasi dan menu **Pos Satpam**.
3. Untuk mencabut, klik **Cabut** di daftar petugas (akun kembali menjadi
   pengguna biasa).

Nama, keterangan lokasi, dan status aktif pos diatur di **Admin → tab
Pos**. Tiga pos awal bernama `Pos 1`–`Pos 3`; ganti dengan nama yang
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

## Pilot dengan satu pos kampus

Mulai dengan satu pos, satu penanggung jawab, dan petugas yang melayani pada jam yang disepakati. Penanggung jawab pilot menyepakati lokasi pengambilan, cara menangani klaim yang meragukan, serta siapa yang dikontak ketika Temuin tidak dapat diakses. Gunakan langkah konfigurasi petugas dan pos di atas setelah unit kampus menyetujui ruang lingkup pilot.

### Gladi bersih di staging

Gunakan satu pos uji dan tiga akun uji terpisah untuk penemu, pemilik, dan petugas. Pakai barang, foto, dan identitas sintetis. [Tes Playwright pos](../e2e/officer.spec.ts) mencakup jalur serah terima. Ulangi langkahnya di ponsel agar petugas bisa mencobanya dari perangkat yang akan dipakai.

| Peran | Langkah | Hasil yang dicari |
| --- | --- | --- |
| Penemu | Buat laporan temuan dan pilih titip di pos uji. | Laporan menunggu penerimaan oleh pos. |
| Petugas | Terima barang ketika barang benar-benar sampai di meja pos. | Laporan berstatus disimpan di pos. |
| Pemilik | Buat laporan kehilangan, buka kecocokan, dan ajukan klaim dengan ciri privat barang. | Klaim muncul pada daftar petugas. |
| Petugas | Periksa bukti. Uji satu klaim yang ditolak dan satu yang disetujui. Cocokkan identitas saat pengambilan dan catat serah terima untuk klaim yang disetujui. | Klaim yang ditolak tidak bisa diambil. Klaim yang disetujui selesai setelah serah terima. |

Masukkan hanya empat karakter terakhir NIM/KTP saat mencatat serah terima. Simpan catatan evaluasi menggunakan ID laporan dan klaim serta waktu perubahan status. Hindari menyalin identitas, foto barang, atau jawaban verifikasi ke luar Temuin.

### Ukur hasil selama pilot

Mulai dengan satu minggu uji coba. Catat jumlah barang yang diterima, klaim yang masuk, barang yang diserahkan, waktu dari pengajuan klaim sampai keputusan, serta kasus yang harus ditangani di luar aplikasi. Di akhir minggu, tinjau satu kasus selesai dan satu kasus tersendat bersama petugas sebelum menambah pos kedua.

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
