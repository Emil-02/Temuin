import type { Metadata } from "next";
import Link from "next/link";
import { LegalLayout, LegalSection } from "@/components/legal-layout";
import { DATA_CONTROLLER } from "@/lib/constants";

export const metadata: Metadata = { title: "Syarat Penggunaan" };

export default function TermsPage() {
  return (
    <LegalLayout
      title="Syarat Penggunaan"
      intro={
        <p>
          Dengan mendaftar dan memakai Temuin, Anda menyetujui syarat berikut.
          Temuin saat ini masih dalam tahap uji coba untuk komunitas kampus
          Universitas Muhammadiyah Makassar.
        </p>
      }
    >
      <LegalSection title="1. Tentang layanan">
        <p>
          Temuin membantu mempertemukan pemilik barang hilang dengan penemunya
          lewat pencocokan laporan, verifikasi kepemilikan, dan chat. Temuin
          tidak menyimpan barang fisik dan tidak menjamin setiap barang akan
          ditemukan atau dikembalikan.
        </p>
      </LegalSection>

      <LegalSection title="2. Akun">
        <ul>
          <li>
            Daftar memakai email kampus Anda sendiri; satu orang satu akun.
          </li>
          <li>Isi nama asli agar serah terima bisa dipastikan.</li>
          <li>
            Jaga kerahasiaan password dan kode verifikasi. Anda bertanggung
            jawab atas aktivitas di akun Anda.
          </li>
        </ul>
      </LegalSection>

      <LegalSection title="3. Kewajiban pengguna">
        <ul>
          <li>Membuat laporan yang jujur dan sesuai kenyataan.</li>
          <li>
            <strong>Tidak mengklaim barang yang bukan milik Anda.</strong> Klaim
            palsu dapat dilaporkan ke pihak kampus dan berwajib.
          </li>
          <li>
            Tidak mengunggah konten yang melanggar hukum, menyinggung, atau data
            pribadi orang lain yang tidak diperlukan.
          </li>
          <li>
            Penemu menjaga info rahasia verifikasi agar tidak diketahui
            pengklaim, dan menyimpan barang dengan baik atau menitipkannya ke
            pos satpam kampus lewat aplikasi.
          </li>
          <li>
            Petugas pos hanya memakai data barang dan identitas pengambil untuk
            keperluan serah terima, dan wajib mencocokkan KTM/KTP sebelum
            menyerahkan barang.
          </li>
          <li>
            Tidak menyalahgunakan chat untuk spam, penipuan, atau pelecehan.
          </li>
        </ul>
      </LegalSection>

      <LegalSection title="4. Serah terima barang">
        <ul>
          <li>
            Lakukan serah terima di tempat ramai dan aman di lingkungan kampus,
            atau melalui pos satpam.
          </li>
          <li>
            Penemu berhak meminta bukti tambahan (mis. kartu mahasiswa atau
            bukti kepemilikan) sebelum menyerahkan barang.
          </li>
          <li>
            Jangan memberikan atau meminta imbalan uang sebagai syarat
            pengembalian barang.
          </li>
        </ul>
      </LegalSection>

      <LegalSection title="5. Hasil AI">
        <p>
          Isi otomatis, skor kecocokan, dan skor verifikasi dibuat oleh AI dan
          bisa keliru. Selalu periksa isian sebelum mengirim laporan. Keputusan
          menyetujui klaim sepenuhnya ada di tangan penemu.
        </p>
      </LegalSection>

      <LegalSection title="6. Penangguhan akun">
        <p>
          Pengelola dapat menghapus laporan atau menangguhkan akun yang
          melanggar syarat ini, terindikasi palsu, atau membahayakan pengguna
          lain.
        </p>
      </LegalSection>

      <LegalSection title="7. Batasan tanggung jawab">
        <p>
          Temuin disediakan &quot;sebagaimana adanya&quot;. Pengelola tidak
          bertanggung jawab atas kehilangan, kerusakan, atau sengketa yang
          timbul dari interaksi dan serah terima antarpengguna, namun akan
          membantu sebatas data yang tersedia di sistem.
        </p>
      </LegalSection>

      <LegalSection title="8. Perubahan & kontak">
        <p>
          Syarat ini dapat diperbarui sewaktu-waktu. Pemrosesan data pribadi
          diatur dalam{" "}
          <Link
            href="/privasi"
            className="font-medium text-brand-600 hover:text-brand-700"
          >
            Kebijakan Privasi
          </Link>
          . Pertanyaan dapat dikirim ke{" "}
          <a
            href={`mailto:${DATA_CONTROLLER.email}`}
            className="font-medium text-brand-600 hover:text-brand-700"
          >
            {DATA_CONTROLLER.email}
          </a>
          .
        </p>
      </LegalSection>
    </LegalLayout>
  );
}
