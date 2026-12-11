import Link from "next/link";
import type { Metadata } from "next";
import LegalPage, { type LegalSection } from "@/components/legal-page";
import { analyticsConfig } from "@/lib/analytics-config";
import { getStoreInfo } from "@/lib/store";

export const metadata: Metadata = {
  title: "Kebijakan Privasi",
  description:
    "Data apa yang dikumpulkan MIR Pakan Ternak saat kamu memakai situs, membuat akun, dan memesan lewat WhatsApp, untuk apa data itu dipakai, dan cara meminta data dihapus.",
  alternates: { canonical: "/kebijakan-privasi" },
};

// Update this date whenever the text below changes.
const EFFECTIVE_DATE = "11 Desember 2026";

export default async function PrivacyPage() {
  const store = await getStoreInfo();
  const contact = (
    <>
      WhatsApp <a href={store.whatsappUrl}>{store.phoneDisplay}</a> atau email{" "}
      <a href={`mailto:${store.email}`}>{store.email}</a>
    </>
  );

  const sections: LegalSection[] = [
    {
      id: "data-yang-dikumpulkan",
      title: "Data yang kami kumpulkan",
      body: (
        <>
          <p>
            <strong>Tanpa akun.</strong> Kamu bisa melihat katalog, mengisi keranjang, dan memesan lewat WhatsApp
            tanpa mendaftar. Keranjang, daftar favorit, produk yang terakhir kamu lihat, dan pilihan tema
            terang/gelap disimpan di browser kamu sendiri (<em>localStorage</em>), bukan di server kami.
          </p>
          <p>
            <strong>Dengan akun.</strong> Saat mendaftar dan memakai akun, kami menyimpan:
          </p>
          <ul>
            <li>nama, alamat email, dan kata sandi (disimpan dalam bentuk acak/<em>hash</em>, tidak bisa dibaca siapa pun, termasuk tim MIR);</li>
            <li>alamat antar yang kamu simpan: nama penerima, nomor HP, alamat lengkap, kecamatan, kota, provinsi, kode pos, dan patokan;</li>
            <li>isi keranjang, supaya tetap sama di HP dan komputer.</li>
          </ul>
          <p>
            <strong>Saat memesan lewat WhatsApp.</strong> Pesan pesanan berisi daftar produk, nama, alamat (kalau
            minta antar), dan catatan yang kamu tulis. Pesan itu kamu kirim sendiri dari aplikasi WhatsApp, jadi
            juga tunduk pada kebijakan privasi WhatsApp.
          </p>
        </>
      ),
    },
    {
      id: "kegunaan-data",
      title: "Untuk apa data dipakai",
      body: (
        <ul>
          <li>Memproses, menyiapkan, dan mengantar pesananmu, serta menghubungimu soal pesanan itu.</li>
          <li>Menjalankan akun: masuk, menyimpan alamat dan keranjang, verifikasi email, dan reset kata sandi.</li>
          <li>Menjaga keamanan situs, misalnya membatasi percobaan masuk yang berulang.</li>
        </ul>
      ),
    },
    {
      id: "cookie",
      title: "Cookie dan penyimpanan di browser",
      body: (
        <>
          <p>Kami hanya memakai cookie yang diperlukan agar akun berjalan, dan hanya setelah kamu masuk:</p>
          <ul>
            <li>
              <code>mir_session</code>: tanda masuk ke akun. Tidak bisa dibaca oleh skrip di halaman, dan berlaku
              paling lama 30 hari atau sampai kamu keluar.
            </li>
            <li>
              <code>mir_signed_in</code> dan <code>mir_name</code>: menampilkan nama depanmu di menu akun.
            </li>
          </ul>
          <p>Kami tidak memakai cookie iklan atau pelacak dari pihak lain.</p>
        </>
      ),
    },
    ...(analyticsConfig
      ? [
          {
            id: "statistik",
            title: "Statistik pengunjung",
            body: (
              <p>
                Untuk mengetahui halaman dan produk yang paling sering dilihat, kami memakai Umami, layanan statistik
                yang tidak memakai cookie dan tidak menyimpan alamat IP. Yang tercatat hanya data umum seperti
                halaman yang dibuka, jenis perangkat, negara, serta langkah belanja (misalnya produk ditambahkan ke
                keranjang). Data ini tidak bisa dipakai untuk mengenali kamu secara pribadi.
              </p>
            ),
          },
        ]
      : []),
    {
      id: "pihak-lain",
      title: "Siapa saja yang bisa mengakses data",
      body: (
        <>
          <p>
            Data akun hanya diakses oleh tim MIR yang mengurus pesanan. Kami <strong>tidak menjual</strong> data
            pribadimu dan tidak membagikannya untuk keperluan iklan.
          </p>
          <p>Untuk menjalankan layanan, kami memakai penyedia berikut:</p>
          <ul>
            <li>penyedia server dan database (Supabase) untuk menyimpan data akun dan katalog;</li>
            <li>layanan pengiriman email untuk email verifikasi dan reset kata sandi;</li>
            <li>WhatsApp, saat kamu memilih memesan atau bertanya lewat WhatsApp.</li>
          </ul>
          <p>
            Data juga bisa kami berikan kepada pihak berwenang bila diwajibkan oleh hukum yang berlaku di
            Indonesia.
          </p>
        </>
      ),
    },
    {
      id: "penyimpanan",
      title: "Berapa lama data disimpan",
      body: (
        <p>
          Data akun disimpan selama akunmu masih ada. Setelah kamu meminta akun dihapus, data akun dan alamat
          dihapus, kecuali catatan transaksi yang wajib kami simpan menurut aturan perpajakan dan pembukuan.
        </p>
      ),
    },
    {
      id: "hak-kamu",
      title: "Hak kamu",
      body: (
        <>
          <p>
            Sesuai Undang-Undang Nomor 27 Tahun 2022 tentang Pelindungan Data Pribadi, kamu berhak untuk:
          </p>
          <ul>
            <li>mengetahui data apa yang kami simpan tentang kamu, dan meminta salinannya;</li>
            <li>
              memperbaiki data yang salah. Nama, kata sandi, dan alamat bisa kamu ubah sendiri di{" "}
              <Link href="/akun">halaman akun</Link>;
            </li>
            <li>meminta akun dan datamu dihapus;</li>
            <li>menarik persetujuan pemakaian data kapan saja.</li>
          </ul>
          <p>
            Untuk permintaan di atas, hubungi kami lewat {contact}. Kami membalas paling lambat 3 × 24 jam pada hari
            kerja, dan mungkin meminta kamu membuktikan bahwa akun itu milikmu.
          </p>
        </>
      ),
    },
    {
      id: "keamanan",
      title: "Keamanan",
      body: (
        <p>
          Situs memakai koneksi terenkripsi (HTTPS). Kata sandi disimpan dalam bentuk <em>hash</em>, dan tanda masuk
          akun tidak bisa dibaca oleh skrip di halaman. Meski begitu, tidak ada sistem yang aman sepenuhnya: jangan
          memakai kata sandi yang sama dengan akun lain, dan segera hubungi kami kalau kamu curiga akunmu dipakai
          orang lain.
        </p>
      ),
    },
    {
      id: "anak",
      title: "Pengguna di bawah umur",
      body: (
        <p>
          Akun ditujukan untuk pengguna berusia 17 tahun ke atas. Pengguna yang lebih muda sebaiknya mendaftar dan
          memesan dengan izin orang tua atau wali.
        </p>
      ),
    },
    {
      id: "perubahan",
      title: "Perubahan kebijakan",
      body: (
        <p>
          Kebijakan ini bisa berubah, misalnya saat kami menambah pembayaran online. Tanggal di bagian atas halaman
          selalu menunjukkan versi terbaru. Kalau perubahannya penting, kami memberi tahu lewat email ke pemilik
          akun.
        </p>
      ),
    },
    {
      id: "kontak",
      title: "Hubungi kami",
      body: (
        <p>
          {store.name}, {store.fullAddress}. Pertanyaan soal privasi bisa dikirim lewat {contact}.
        </p>
      ),
    },
  ];

  return (
    <LegalPage
      intro={
        <p>
          Halaman ini menjelaskan data apa yang dikumpulkan {store.name} saat kamu memakai situs ini, untuk apa data
          itu dipakai, dan bagaimana kamu bisa meminta data itu diubah atau dihapus.
        </p>
      }
      related={{ href: "/syarat-ketentuan", label: "Syarat & Ketentuan" }}
      sections={sections}
      title="Kebijakan Privasi"
      updated={EFFECTIVE_DATE}
    />
  );
}
