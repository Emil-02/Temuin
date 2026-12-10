import type { Metadata } from "next";
import Link from "next/link";
import { LegalLayout, LegalSection } from "@/components/legal-layout";
import { DATA_CONTROLLER } from "@/lib/constants";

export const metadata: Metadata = { title: "Kebijakan Privasi" };

const mail = (
  <a
    href={`mailto:${DATA_CONTROLLER.email}`}
    className="font-medium text-brand-600 hover:text-brand-700"
  >
    {DATA_CONTROLLER.email}
  </a>
);

export default function PrivacyPage() {
  return (
    <LegalLayout
      title="Kebijakan Privasi"
      intro={
        <p>
          Temuin adalah platform lost &amp; found yang mempertemukan pemilik
          barang hilang dengan penemunya di lingkungan kampus. Kebijakan ini
          menjelaskan data pribadi apa yang kami proses, untuk apa, dengan siapa
          dibagikan, dan hak Anda sesuai{" "}
          <strong>
            Undang-Undang No. 27 Tahun 2022 tentang Pelindungan Data Pribadi
          </strong>{" "}
          (UU PDP). Temuin saat ini masih dalam tahap uji coba.
        </p>
      }
    >
      <LegalSection title="1. Pengendali data">
        <p>
          Data pribadi di Temuin dikelola oleh{" "}
          <strong>{DATA_CONTROLLER.name}</strong>. Pertanyaan dan permintaan
          terkait data pribadi dapat dikirim ke {mail}.
        </p>
      </LegalSection>

      <LegalSection title="2. Data yang kami kumpulkan">
        <ul>
          <li>
            <strong>Akun:</strong> nama lengkap, alamat email, dan password
            (disimpan dalam bentuk hash, tidak bisa kami baca), serta waktu dan
            versi persetujuan Anda atas dokumen ini. Bila Anda masuk dengan
            Google, kami menerima nama, alamat email, dan foto profil dari akun
            Google Anda — tanpa password Google.
          </li>
          <li>
            <strong>Laporan barang:</strong> nama barang, kategori, warna,
            merek, deskripsi, ciri khusus, foto, nama lokasi, tanggal dan jam.
          </li>
          <li>
            <strong>Koordinat GPS</strong> — hanya bila Anda menekan tombol
            &quot;Lokasi saya&quot; dan mengizinkan akses lokasi.
          </li>
          <li>
            <strong>Data verifikasi kepemilikan:</strong> info rahasia barang
            dari penemu dan jawaban verifikasi dari pengklaim.
          </li>
          <li>
            <strong>Pesan chat</strong> antara pemilik dan penemu setelah klaim
            disetujui, serta notifikasi di dalam aplikasi.
          </li>
          <li>
            <strong>Bukti serah terima di pos satpam:</strong> nama pengambil
            sesuai KTM/KTP, 4 karakter terakhir NIM/nomor KTP (bukan nomor
            lengkap), petugas yang menyerahkan, dan waktunya.
          </li>
          <li>
            <strong>Data teknis:</strong> cookie sesi login dan alamat IP yang
            dipakai sementara untuk membatasi percobaan login/pendaftaran.
          </li>
        </ul>
      </LegalSection>

      <LegalSection title="3. Tujuan pemrosesan">
        <ul>
          <li>Mencocokkan laporan kehilangan dengan laporan penemuan.</li>
          <li>
            Memverifikasi bahwa pengklaim benar pemilik barang sebelum serah
            terima.
          </li>
          <li>Memfasilitasi komunikasi dan serah terima barang.</li>
          <li>
            Menjaga keamanan layanan (mencegah spam, penyalahgunaan, dan akun
            palsu).
          </li>
          <li>
            Menampilkan statistik dampak secara agregat (tanpa identitas
            pengguna).
          </li>
        </ul>
        <p>
          Dasar pemrosesan adalah persetujuan Anda saat mendaftar dan
          pelaksanaan layanan yang Anda minta.
        </p>
      </LegalSection>

      <LegalSection title="4. Pemrosesan oleh AI">
        <p>
          Temuin memakai AI untuk mengisi formulir dari foto, menganalisis teks
          dan foto laporan, mencari laporan yang mirip, dan memberi skor awal
          jawaban verifikasi. AI <strong>tidak</strong> mengambil keputusan
          akhir: penemu yang memutuskan apakah klaim disetujui, dan hasil isi
          otomatis selalu bisa Anda ubah.
        </p>
        <ul>
          <li>
            <strong>AI utama:</strong> server AI milik Universitas Muhammadiyah
            Makassar (Ollama).
          </li>
          <li>
            <strong>AI cadangan:</strong> Google Gemini, dipakai bila server
            kampus tidak tersedia. Saat ini Temuin memakai Gemini versi gratis;
            menurut ketentuan Google, data yang dikirim dapat dipakai Google
            untuk meningkatkan layanannya dan dapat ditinjau oleh manusia.
            Karena itu, <strong>jangan menulis nomor identitas lengkap</strong>{" "}
            (KTP, kartu ATM, dsb.) di laporan atau jawaban verifikasi — cukup
            ciri yang hanya Anda ketahui.
          </li>
        </ul>
      </LegalSection>

      <LegalSection title="5. Siapa yang dapat melihat data Anda">
        <ul>
          <li>
            Laporan Anda <strong>tidak dipublikasikan</strong>. Detail barang,
            foto, lokasi, dan waktu hanya terlihat oleh Anda dan pengguna yang
            laporannya dinilai cocok dengan laporan Anda.
          </li>
          <li>
            Info rahasia verifikasi dari penemu{" "}
            <strong>tidak pernah ditampilkan</strong> kepada pengklaim.
          </li>
          <li>
            Nama Anda terlihat oleh pihak lain dalam klaim dan chat. Email Anda
            tidak ditampilkan kepada pengguna lain.
          </li>
          <li>
            <strong>Petugas pos satpam</strong> yang ditunjuk pengelola dapat
            melihat detail barang yang dititipkan atau disimpan di pos —
            termasuk info rahasia verifikasi dan jawaban pengklaim — karena
            petugas yang menilai klaim dan menyerahkan barang tersebut.
          </li>
          <li>
            Pengelola Temuin dapat mengakses data untuk moderasi, penanganan
            sengketa, dan pemeliharaan sistem.
          </li>
        </ul>
      </LegalSection>

      <LegalSection title="6. Pihak ketiga & lokasi penyimpanan">
        <p>Kami memakai penyedia layanan berikut untuk menjalankan Temuin:</p>
        <ul>
          <li>
            <strong>Supabase</strong> — basis data, autentikasi, dan penyimpanan
            foto (bucket privat). Server berada di luar Indonesia.
          </li>
          <li>
            <strong>Vercel</strong> (Singapura) dan{" "}
            <strong>Oracle Cloud</strong> (Batam) — server aplikasi.
          </li>
          <li>
            <strong>Server AI kampus</strong> dan <strong>Google Gemini</strong>{" "}
            — lihat bagian 4.
          </li>
          <li>
            <strong>OpenStreetMap (Nominatim)</strong> — menerima koordinat GPS
            untuk diubah menjadi nama lokasi, hanya saat Anda menekan
            &quot;Lokasi saya&quot;.
          </li>
          <li>
            <strong>Google</strong> — pengiriman email kode verifikasi (Gmail)
            dan login dengan akun Google kampus.
          </li>
        </ul>
        <p>
          Sebagian penyedia memproses data di luar wilayah Indonesia. Dengan
          mendaftar, Anda menyetujui transfer tersebut. Kami tidak menjual data
          pribadi Anda.
        </p>
      </LegalSection>

      <LegalSection title="7. Keamanan">
        <ul>
          <li>
            Foto laporan disimpan privat dan hanya dibuka lewat tautan
            sementara.
          </li>
          <li>
            Akses data dikontrol di server; pengguna hanya melihat data yang
            berhak dilihat.
          </li>
          <li>
            Percobaan login dan pendaftaran dibatasi untuk mencegah
            penyalahgunaan.
          </li>
        </ul>
        <p>
          Bila terjadi kegagalan pelindungan data pribadi, kami akan memberitahu
          pengguna yang terdampak paling lambat 3 × 24 jam sesuai UU PDP.
        </p>
      </LegalSection>

      <LegalSection title="8. Lama penyimpanan">
        <p>
          Data disimpan selama akun Anda aktif dan diperlukan untuk layanan.
          Bila Anda meminta penghapusan akun, data pribadi Anda akan dihapus
          atau dianonimkan; data yang sudah tidak terkait dengan identitas Anda
          dapat tetap dipakai untuk statistik agregat.
        </p>
      </LegalSection>

      <LegalSection title="9. Hak Anda">
        <p>Sesuai UU PDP, Anda berhak untuk:</p>
        <ul>
          <li>mendapatkan informasi dan salinan data pribadi Anda;</li>
          <li>memperbaiki data yang tidak akurat;</li>
          <li>meminta penghapusan data dan akun Anda;</li>
          <li>menarik kembali persetujuan pemrosesan data;</li>
          <li>
            mengajukan keberatan atas hasil pemrosesan otomatis (mis. skor AI).
          </li>
        </ul>
        <p>
          Kirim permintaan ke {mail} dari email yang terdaftar. Kami menanggapi
          paling lambat 3 × 24 jam sejak permintaan diterima.
        </p>
      </LegalSection>

      <LegalSection title="10. Perubahan kebijakan">
        <p>
          Kebijakan ini dapat diperbarui. Perubahan penting akan diumumkan di
          aplikasi, dan tanggal berlaku di atas akan diperbarui. Baca juga{" "}
          <Link
            href="/ketentuan"
            className="font-medium text-brand-600 hover:text-brand-700"
          >
            Syarat Penggunaan
          </Link>
          .
        </p>
      </LegalSection>
    </LegalLayout>
  );
}
