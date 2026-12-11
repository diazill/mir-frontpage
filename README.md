# MIR Pakan Ternak: Toko Online

Storefront toko pakan hewan dan ternak, dibangun dengan Next.js. Pengunjung bisa
melihat katalog, mencari produk, mengecek harga dan stok, mengumpulkan produk di
keranjang, lalu mengirim pesanan ke toko lewat WhatsApp. Pelanggan bisa membuat
akun supaya keranjang dan alamat antar tersimpan.

Proyek ini tidak punya database sendiri. Produk, harga, stok, dan akun pelanggan
dikelola di proyek dashboard Laravel terpisah, dan Next.js memakainya lewat API
Laravel tersebut.

## Fitur

- **Beranda:** hero, info toko, produk unggulan, kartu belanja per jenis hewan, dan
  strip logo brand yang bergerak.
- **Katalog (`/produk`):** pencarian, filter jenis hewan, brand, rentang harga,
  dan "hanya ada stok", pengurutan harga, serta tombol "Muat lebih banyak".
  Semua filter tersimpan di URL, jadi hasilnya bisa dibagikan dan tombol Back
  bekerja. Di HP, filter dibuka sebagai bottom sheet.
- **Halaman kategori (`/kategori/[slug]`):** satu halaman per jenis hewan
  dengan judul, deskripsi, dan canonical sendiri, untuk mesin pencari. Daftar
  produk pertama dirender di server, lalu filter interaktif mengambil alih.
- **Detail produk (`/produk/[slug]`):** galeri foto, harga, berat, status stok,
  pemilih jumlah, tambah ke keranjang, tanya lewat WhatsApp, tombol berbagi,
  favorit, produk serupa, dan produk yang terakhir dilihat.
- **Keranjang (`/keranjang`):** ubah jumlah, hapus dengan opsi batalkan, dan
  perkiraan subtotal. Harga dan stok diambil ulang dari API, bukan dari data
  browser. Pesanan dikirim sebagai pesan WhatsApp.
- **Akun (`/masuk`, `/daftar`, `/akun`):** daftar dan masuk dengan email,
  lupa/reset kata sandi, verifikasi email, ubah nama dan kata sandi, buku
  alamat, dan keranjang yang tersimpan di akun (digabung saat masuk).
- **Favorit (`/favorit`):** produk yang disimpan dengan tombol hati. Untuk
  sementara disimpan di browser (lihat `docs/kebutuhan-api-favorit.md`).
- **Pencarian di header:** saran produk muncul saat mengetik, dan bisa
  dioperasikan dengan keyboard.
- **Halaman informasi:** `/brand`, `/tentang`, `/kontak`, `/lokasi` (peta,
  jadwal mingguan, serta status buka/tutup sesuai waktu WIB),
  `/kebijakan-privasi`, dan `/syarat-ketentuan`.
- **Tema gelap:** mengikuti pengaturan perangkat, atau dipilih lewat tombol di
  header.
- **Bisa dipasang di HP:** web manifest dengan ikon, jadi toko bisa ditambahkan
  ke layar utama dan dibuka tanpa bilah browser.
- **SEO:** metadata dan canonical per halaman, Open Graph, `sitemap.xml`,
  `robots.txt`, serta schema.org `PetStore`, `Product`, dan `ItemList`.
- **Statistik (opsional):** Umami tanpa cookie, ditambah event untuk langkah
  belanja. Lihat [Statistik pengunjung](#statistik-pengunjung).

## Teknologi

- Next.js 16 (App Router, Cache Components, Turbopack)
- React 19 dan TypeScript
- Tailwind CSS 4
- ESLint

> Versi Next.js ini punya perubahan yang berbeda dari versi lama. Sebelum
> mengubah kode, baca panduan di `node_modules/next/dist/docs/`. Lihat juga
> [AGENTS.md](AGENTS.md).

## Arsitektur

```
Browser ──► Next.js (server) ──► API Laravel ──► PostgreSQL + object storage
   ▲              │
   └── HTML ──────┘
```

- Next.js mengambil data di server: di Server Components dan route handler.
  Browser tidak pernah memanggil API Laravel secara langsung.
- Data katalog disimpan di cache selama sekitar 1 menit (`cacheLife("minutes")`).
  Kalau API gagal, kegagalan itu tidak ikut disimpan di cache, jadi request
  berikutnya mencoba lagi.
- Next.js tidak terhubung ke database atau storage. Jangan tambahkan
  `supabase-js` atau koneksi database ke proyek ini.
- Harga, stok, dan total final selalu dihitung oleh Laravel. Subtotal di
  keranjang hanya perkiraan.
- Token akun disimpan di cookie `httpOnly` dan hanya dipakai oleh server
  Next.js (Server Actions dan route handler `/api/akun/*`). JavaScript di
  browser tidak pernah melihatnya.
- Setiap respons membawa header keamanan dari `src/lib/security-headers.ts`:
  Content Security Policy, `X-Frame-Options`, `X-Content-Type-Options`,
  `Referrer-Policy`, `Permissions-Policy`, dan HSTS bila `SITE_URL` memakai
  https. CSP mengizinkan skrip inline karena halaman diprerender (nonce per
  request akan membuat semua halaman dinamis), tetapi memblokir skrip dari
  domain lain, iframe dari situs lain, dan form ke domain lain. Kalau
  menambah layanan pihak ketiga (skrip, peta, gambar dari http), tambahkan
  domainnya di file itu.

## Persyaratan

- Node.js 20 atau lebih baru, dan npm
- URL API Laravel yang menyediakan endpoint di [Kontrak API](#kontrak-api)

## Menjalankan proyek

1. Pasang dependency:

   ```bash
   npm install
   ```

2. Salin `.env.example` menjadi `.env.local`, lalu isi nilainya:

   ```env
   # URL API Laravel, termasuk prefix versi. Hanya dibaca di server.
   LARAVEL_API_URL=https://<domain-api>/api/v1

   # Kunci dari dashboard yang menaikkan batas API untuk storefront
   # (1.200/menit, bukan 120/menit). Hanya server; boleh dikosongkan.
   STOREFRONT_API_KEY=<kunci-storefront>

   # Origin publik storefront. Dipakai untuk canonical, sitemap, Open Graph,
   # dan tautan berbagi.
   SITE_URL=http://localhost:3000

   # Nomor WhatsApp toko: hanya angka, diawali kode negara (contoh 62812xxxxxxx).
   # Nomor ini memang tampil di situs, jadi boleh terbaca browser.
   NEXT_PUBLIC_STORE_WHATSAPP=<nomor-whatsapp>

   # Opsional: ID website Umami. Kosongkan untuk mematikan statistik.
   NEXT_PUBLIC_UMAMI_WEBSITE_ID=
   ```

   Untuk API Laravel yang berjalan di komputer sendiri, pakai
   `http://127.0.0.1:8000/api/v1`.

3. Jalankan server development:

   ```bash
   npm run dev
   ```

   Buka [http://localhost:3000](http://localhost:3000). Restart perintah ini
   setiap kali `.env.local` berubah.

Di PowerShell Windows, kalau `npm.ps1` diblokir, ganti `npm` dengan `npm.cmd`.

### Perintah lain

| Perintah | Fungsi |
|---|---|
| `npm run lint` | Memeriksa kode dengan ESLint |
| `npm test` | Menjalankan unit test (Vitest) untuk modul di `src/lib` |
| `npm run test:watch` | Unit test dalam mode watch |
| `npm run build` | Build production. **Butuh API Laravel yang menyala**, karena halaman produk diprerender dari data API |
| `npm run start` | Menjalankan hasil build |

## Struktur folder

```
src/
├── app/
│   ├── page.tsx, home-sections.tsx   Beranda
│   ├── produk/                       Katalog dan detail produk
│   ├── kategori/[slug]/              Halaman per jenis hewan
│   ├── keranjang/, favorit/          Keranjang dan favorit
│   ├── akun/, masuk/, daftar/,       Akun pelanggan (form, Server Actions)
│   │   lupa-sandi/
│   ├── brand/, tentang/, kontak/, lokasi/
│   ├── kebijakan-privasi/, syarat-ketentuan/
│   ├── api/search/                   Saran pencarian di header
│   ├── api/cart-products/            Harga dan stok terbaru untuk isi keranjang
│   ├── api/akun/                     Nama dan keranjang akun untuk browser
│   ├── layout.tsx                    Header, footer, skip link, skrip statistik
│   ├── globals.css                   Token warna dan animasi
│   └── sitemap.ts, robots.ts, manifest.ts
├── components/                       Header, footer, kartu produk, ikon, dsb.
└── lib/
    ├── catalog.ts                    Produk, kategori, brand dari API (server only)
    ├── catalog-view.ts               Data katalog untuk kartu dan filter
    ├── store.ts                      Info toko dan jadwal dari API (server only)
    ├── customer.ts                   Panggilan API akun dan cookie sesi (server only)
    ├── cart.ts, favorites.ts,        Keranjang, favorit, dan produk terakhir
    │   recently-viewed.ts            dilihat di localStorage
    ├── site.ts                       Nilai cadangan toko dan helper jadwal
    ├── security-headers.ts           CSP dan header keamanan lain
    ├── analytics.ts,                 Event statistik dan konfigurasi Umami
    │   analytics-config.ts
    ├── brands.ts, animals.ts         Peta logo brand dan ilustrasi hewan
    ├── format.ts, search.ts          Format rupiah/berat dan pencocokan pencarian
    └── *.test.ts                     Unit test (Vitest)
docs/                                 Permintaan dan catatan untuk tim backend
public/images/                        Logo, foto toko, logo brand, ilustrasi hewan
public/icons/                         Ikon aplikasi untuk web manifest
```

## Kontrak API

Semua endpoint dipanggil dari server Next.js. Endpoint katalog bersifat publik,
hanya `GET`, dan disimpan di cache sekitar 1 menit; endpoint akun tidak pernah
di-cache. Kalau `STOREFRONT_API_KEY` diisi, setiap request membawa header
`X-Storefront-Key`. Satu build memanggil API sekitar 13 kali, berapa pun jumlah
produknya.

| Endpoint | Dipakai untuk |
|---|---|
| `GET /products?per_page=100&page=N` | Katalog, produk unggulan, prerender halaman produk, sitemap, dan pencarian. Semua halaman paginasi diambil |
| `GET /products?ids=…` / `?slugs=…` | Harga dan stok terbaru isi keranjang (maksimal 100 per request) |
| `GET /products/{key}` | Hanya untuk key yang tidak ada di daftar: id angka dan slug lama (untuk redirect), serta produk yang tidak ada (404) |
| `GET /categories` | Menu Hewan, kartu belanja per hewan, dan filter katalog |
| `GET /brands` | Halaman brand, strip logo, dan filter katalog |
| `GET /store/public` | Nama, kontak, alamat, jadwal buka, dan libur khusus |
| `/customer/*` | Akun pelanggan: daftar, masuk, profil, alamat, keranjang. Tidak di-cache. Rinciannya di `docs/kebutuhan-api-tahap-3-akun.md` |

Field produk yang dipakai:

| Field | Keterangan |
|---|---|
| `id`, `slug`, `title`, `blurb` | Identitas. URL produk memakai `slug` |
| `price` | Harga satuan dasar dalam rupiah (integer) |
| `weight_gram` | Berat |
| `stock_status` | `tersedia` atau `habis` |
| `is_best_product` | Ditampilkan sebagai "Pilihan MIR" |
| `category {name, slug}`, `brand {name, slug, logo_url}` | Filter, menu, dan logo |
| `image`, `images[]` | Boleh kosong. Kalau kosong, kartu menampilkan placeholder |
| `updated_at` | `lastModified` di sitemap |

Perilaku penting:

- **URL produk:** `/produk/{slug}`. Tautan lama `/produk/8` dan slug lama
  dialihkan permanen (HTTP 308) ke slug yang berlaku. Produk yang tidak ada
  mengembalikan 404.
- **URL filter:** `/produk?kategori={slug}&brand={slug}`. Tautan lama
  `?category=Kucing` (nama) tetap dikenali.
- **Data toko:** setiap field yang kosong di API memakai nilai cadangan di
  `src/lib/site.ts`. Kalau API mati, situs tetap tampil dengan nilai cadangan.
  Status "Buka sekarang" dihitung ulang di browser dari jadwal dan libur khusus.
- Data yang tidak sesuai bentuk ditolak dan dicatat di log server.

Kebutuhan API yang belum ada dicatat di [docs/](docs/).

Route handler internal milik Next.js:

| Route | Fungsi | Validasi |
|---|---|---|
| `GET /api/search?q=` | Maksimal 6 saran produk | `q` paling panjang 100 karakter |
| `GET /api/cart-products?ids=` | Harga dan stok terbaru untuk isi keranjang | Maksimal 100 ID, hanya huruf, angka, `_`, `-` |
| `GET /api/akun/saya` | Nama pelanggan untuk menu akun | Perlu cookie sesi |
| `GET`/`PUT /api/akun/keranjang` | Keranjang yang tersimpan di akun | Perlu cookie sesi |

## Status dan keterbatasan

- Belum ada checkout, pembayaran, atau riwayat pesanan. Fitur ini menunggu
  endpoint dari backend dan beberapa keputusan bisnis.
- Pesanan dikirim lewat WhatsApp, dan total final dikonfirmasi oleh toko.
- Favorit masih tersimpan di browser, belum ikut akun.
- Isi `/kebijakan-privasi` dan `/syarat-ketentuan` perlu diperiksa owner
  sebelum situs diumumkan. Ubah tanggal `EFFECTIVE_DATE` di file halamannya
  setiap kali isinya berubah.
- Data toko diambil dari API; selama owner belum mengisinya, situs memakai nilai cadangan.
- Status lengkap per fitur ada di [PRD-CHECKLIST.md](PRD-CHECKLIST.md).

## Statistik pengunjung

Statistik memakai [Umami](https://umami.is): tanpa cookie dan tanpa menyimpan
alamat IP, jadi tidak perlu banner persetujuan cookie. Statistik mati sampai
`NEXT_PUBLIC_UMAMI_WEBSITE_ID` diisi. Untuk Umami Cloud, ID itu saja cukup. Untuk
Umami yang di-host sendiri, isi juga `NEXT_PUBLIC_UMAMI_SCRIPT_URL`. CSP
otomatis mengizinkan domain skrip itu.

- Tampilan halaman dicatat otomatis oleh skrip Umami. Query string tidak
  dikirim, karena tautan reset kata sandi dan verifikasi email membawa token di
  sana.
- Di domain asli, hanya domain itu yang dihitung (`data-domains`), jadi
  kunjungan dari `localhost` tidak ikut tercatat.
- Event langkah belanja dikirim lewat `track()` di `src/lib/analytics.ts`:

| Event | Kapan | Data |
|---|---|---|
| `tambah-keranjang` | Tombol keranjang di kartu atau halaman produk | `produk`, `jumlah`, `dari` (`kartu`/`detail`) |
| `pesan-whatsapp` | Tombol kirim pesanan di keranjang (setelah isian lolos) | `barang`, `subtotal`, `cara` (`ambil`/`antar`) |
| `tanya-whatsapp` | Tombol tanya penjual di halaman produk | `produk`, `stok` |
| `favorit` | Produk ditambahkan ke favorit | `produk` |
| `cari` | Pencarian dikirim dari header | `kata` (maks. 50 karakter) |

Untuk melihat berapa banyak keranjang yang ditinggalkan, buat funnel di Umami:
`tambah-keranjang` → `pesan-whatsapp`.

## Aksesibilitas

Warna teks lolos kontras WCAG AA, target sentuh minimal 44 px, fokus keyboard
terlihat, dan ada skip link. Animasi berhenti kalau pengguna mengaktifkan
"kurangi gerakan" di perangkatnya.

## Aset pihak ketiga

- Ilustrasi hewan di `public/images/animals/` berasal dari
  [Microsoft Fluent Emoji](https://github.com/microsoft/fluentui-emoji) (lisensi
  MIT). Detailnya ada di `public/images/animals/LICENSE.md`.
- Logo brand di `public/images/brands/` adalah merek dagang milik pemiliknya
  masing-masing, dan dipakai untuk menunjukkan produk yang dijual toko.
