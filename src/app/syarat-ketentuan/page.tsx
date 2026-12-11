import Link from "next/link";
import type { Metadata } from "next";
import LegalPage, { type LegalSection } from "@/components/legal-page";
import { getStoreInfo } from "@/lib/store";

export const metadata: Metadata = {
  title: "Syarat & Ketentuan",
  description:
    "Aturan memakai situs MIR Pakan Ternak: harga dan stok di katalog, cara pesanan lewat WhatsApp dikonfirmasi, pembayaran, pengambilan dan pengantaran, serta akun pelanggan.",
  alternates: { canonical: "/syarat-ketentuan" },
};

// Update this date whenever the text below changes.
const EFFECTIVE_DATE = "11 Desember 2026";

export default async function TermsPage() {
  const store = await getStoreInfo();
  const contact = (
    <>
      WhatsApp <a href={store.whatsappUrl}>{store.phoneDisplay}</a> atau email{" "}
      <a href={`mailto:${store.email}`}>{store.email}</a>
    </>
  );

  // Delivery areas, fees, payment methods and returns are not decided yet
  // (see PRD-CHECKLIST.md, "Pertanyaan terbuka"), so this text only promises
  // that they are agreed per order over WhatsApp.
  const sections: LegalSection[] = [
    {
      id: "tentang",
      title: "Tentang situs ini",
      body: (
        <p>
          Situs ini adalah katalog online {store.name}, toko pakan hewan dan ternak di {store.fullAddress}. Dengan
          memakai situs ini, kamu menyetujui syarat di halaman ini. Kalau tidak setuju, kamu tetap bisa belanja
          langsung di toko.
        </p>
      ),
    },
    {
      id: "harga-stok",
      title: "Harga, stok, dan foto produk",
      body: (
        <ul>
          <li>Harga ditulis dalam rupiah dan bisa berubah sewaktu-waktu tanpa pemberitahuan.</li>
          <li>
            Status stok diperbarui dari sistem toko, tapi barang di toko juga terjual langsung. Stok baru pasti
            setelah tim MIR mengonfirmasi pesananmu.
          </li>
          <li>
            Subtotal di keranjang adalah <strong>perkiraan</strong>. Total yang berlaku adalah yang dikonfirmasi tim
            MIR, termasuk biaya antar kalau ada.
          </li>
          <li>
            Foto produk bisa berbeda dengan barang yang diterima, misalnya karena kemasan baru dari pabrik. Berat dan
            isi mengikuti keterangan di kemasan.
          </li>
        </ul>
      ),
    },
    {
      id: "pemesanan",
      title: "Pemesanan",
      body: (
        <>
          <p>
            Pesanan dikirim lewat WhatsApp dari halaman <Link href="/keranjang">keranjang</Link>. Pesanan dianggap{" "}
            <strong>sah setelah tim MIR membalas dan mengonfirmasi</strong> barang, jumlah, dan totalnya. Sebelum itu,
            pesan WhatsApp hanyalah permintaan.
          </p>
          <p>
            Tim MIR boleh menolak atau membatalkan pesanan, misalnya karena stok habis, harga di situs salah, atau
            alamat di luar jangkauan antar. Kalau kamu sudah membayar, uangmu dikembalikan penuh.
          </p>
        </>
      ),
    },
    {
      id: "pembayaran",
      title: "Pembayaran",
      body: (
        <p>
          Situs ini belum menerima pembayaran online. Cara pembayaran (misalnya transfer bank atau bayar di toko)
          disepakati lewat WhatsApp untuk setiap pesanan. Tim MIR tidak pernah meminta kata sandi akun, kode OTP,
          atau PIN kamu. Lakukan transfer hanya ke rekening yang disebutkan langsung oleh nomor WhatsApp resmi toko
          di atas.
        </p>
      ),
    },
    {
      id: "ambil-antar",
      title: "Ambil di toko dan pengantaran",
      body: (
        <ul>
          <li>Pesanan yang diambil bisa diambil pada jam buka toko: {store.hoursSummary}.</li>
          <li>Area, jadwal, dan biaya antar disepakati lewat WhatsApp sebelum pesanan dikirim.</li>
          <li>Periksa barang saat diterima, dan sampaikan kalau ada yang kurang atau rusak saat itu juga.</li>
        </ul>
      ),
    },
    {
      id: "keluhan",
      title: "Keluhan dan penukaran",
      body: (
        <p>
          Kalau barang yang kamu terima salah, rusak, atau kedaluwarsa, hubungi kami lewat {contact} sesegera
          mungkin, sertakan foto barang dan nomor atau tangkapan layar pesanannya. Setiap keluhan kami tangani satu
          per satu, dan penyelesaiannya (penukaran barang atau pengembalian uang) kita sepakati bersama.
        </p>
      ),
    },
    {
      id: "akun",
      title: "Akun pelanggan",
      body: (
        <ul>
          <li>Isi data akun dengan benar, dan jaga kerahasiaan kata sandimu.</li>
          <li>Kamu bertanggung jawab atas aktivitas yang dilakukan lewat akunmu.</li>
          <li>
            Kami boleh menonaktifkan akun yang dipakai untuk penipuan, pesanan palsu, atau mengganggu sistem toko.
          </li>
          <li>
            Kamu bisa meminta akunmu dihapus kapan saja. Lihat <Link href="/kebijakan-privasi#hak-kamu">Kebijakan Privasi</Link>.
          </li>
        </ul>
      ),
    },
    {
      id: "larangan",
      title: "Yang tidak boleh dilakukan",
      body: (
        <ul>
          <li>Mengambil data situs secara otomatis dalam jumlah besar, atau membebani server dengan sengaja.</li>
          <li>Mencoba masuk ke akun orang lain atau ke bagian sistem yang bukan untuk umum.</li>
          <li>Memakai nama, logo, atau foto MIR untuk berpura-pura menjadi toko MIR.</li>
        </ul>
      ),
    },
    {
      id: "tanggung-jawab",
      title: "Batas tanggung jawab",
      body: (
        <p>
          Kami berusaha agar situs selalu bisa dibuka dan informasinya benar, tapi situs bisa sesekali terganggu atau
          memuat kesalahan. Rekomendasi pakan di situs atau dari tim MIR bersifat umum. Untuk hewan yang sakit atau
          punya kebutuhan khusus, tanyakan ke dokter hewan.
        </p>
      ),
    },
    {
      id: "perubahan",
      title: "Perubahan syarat",
      body: (
        <p>
          Syarat ini bisa berubah, misalnya saat kami menambah pembayaran online. Tanggal di bagian atas halaman
          selalu menunjukkan versi terbaru. Pesanan yang sudah dikonfirmasi tetap mengikuti syarat yang berlaku saat
          pesanan itu dibuat.
        </p>
      ),
    },
    {
      id: "hukum",
      title: "Hukum yang berlaku",
      body: (
        <p>
          Syarat ini tunduk pada hukum Republik Indonesia. Perselisihan kami selesaikan dulu secara kekeluargaan lewat{" "}
          {contact}.
        </p>
      ),
    },
  ];

  return (
    <LegalPage
      intro={
        <p>
          Halaman ini berisi aturan memakai situs {store.name}: bagaimana harga dan stok ditampilkan, kapan pesanan
          dianggap sah, serta hak dan kewajiban kamu dan kami.
        </p>
      }
      related={{ href: "/kebijakan-privasi", label: "Kebijakan Privasi" }}
      sections={sections}
      title="Syarat & Ketentuan"
      updated={EFFECTIVE_DATE}
    />
  );
}
