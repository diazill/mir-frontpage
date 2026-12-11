# Checklist PRD — Toko Online Next.js

Berdasarkan `02-prd-toko-online-nextjs.md`, versi 0.1 (3 November 2026).

**Proyek:** Sistem Mir Pakan Ternak  
**Versi PRD:** 0.1 (draf)  
**Status proyek:** Fase 1 (katalog, detail, SEO, halaman informasi) hampir selesai; sisanya `SITE_URL` production dan tinjauan owner atas halaman privasi dan syarat. Keranjang, pemesanan lewat WhatsApp, dan akun pelanggan tersedia. Checkout dan pembayaran menunggu endpoint Laravel dan keputusan bisnis.
**Terakhir diperbarui:** 11 Desember 2026

## Arti status

- [x] Sudah tersedia di proyek
- [~] Sebagian tersedia; belum memenuhi kriteria selesai
- [ ] Belum tersedia

## Yang sudah ada

- [x] Scaffold Next.js App Router, React, TypeScript, Tailwind CSS, dan ESLint.
- [x] Struktur kode menggunakan folder `src/` dan alias import `@/*`.
- [x] Skrip npm untuk development, lint, build, dan start.
- [x] Beranda menampilkan hero, info toko, produk Pilihan MIR, kartu belanja per hewan, dan logo brand berjalan; `/produk` menampilkan semua produk dengan pencarian, filter kategori/brand/harga yang tersimpan di URL, dan pengurutan harga; `/brand` menampilkan daftar merek; `/lokasi` menampilkan peta, jadwal mingguan, dan status buka/tutup otomatis menurut waktu WIB.
- [x] Header dan footer ada di root layout; token warna di `globals.css` lolos kontras WCAG AA.
- [x] Referensi logo, foto toko, dan gambar produk disalin dari katalog React lama ke `public/images/`.
- [x] Katalog membaca produk aktif, harga, stok, kategori, merek, dan foto melalui Laravel API; database serta object storage tetap dikelola Laravel.
- [x] Metadata dasar berbahasa Indonesia.
- [x] README berisi cara menjalankan proyek dan prinsip integrasi.
- [x] Beranda dan katalog live diuji di browser; pencarian dan filter kategori berjalan pada data API.
- [x] Tema gelap (mengikuti perangkat atau dipilih di header), halaman 404 khusus, produk serupa, dan produk yang terakhir dilihat (5 Desember 2026).
- [x] Favorit: tombol hati di halaman produk, ikon di header, dan halaman `/favorit`. Disimpan di browser sampai endpoint `docs/kebutuhan-api-favorit.md` tersedia.
- [x] Halaman kategori `/kategori/[slug]` dengan metadata, canonical, schema.org `ItemList`, dan daftar produk yang dirender di server; semua tautan kategori di situs mengarah ke sana (11 Desember 2026).
- [x] Header keamanan di semua respons: CSP, `X-Frame-Options`, `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`, dan HSTS untuk `SITE_URL` https (`src/lib/security-headers.ts`).
- [x] Web manifest dan ikon 192/512 px (termasuk maskable), jadi toko bisa dipasang di layar utama HP.
- [x] Unit test dengan Vitest (`npm test`): 54 tes untuk format, pencarian, jadwal toko, parsing data API, pesan error akun, keranjang, header keamanan, dan konfigurasi statistik.
- [~] Statistik pengunjung dengan Umami (tanpa cookie) dan event langkah belanja. Sudah terpasang, tapi mati sampai `NEXT_PUBLIC_UMAMI_WEBSITE_ID` diisi.

> Checklist di bawah menilai fitur PRD, bukan sekadar ketersediaan teknologi
> atau scaffold. Belum ada fitur toko yang boleh dianggap selesai hanya karena
> proyek Next.js sudah bisa dijalankan.

## MVP — fitur dan kriteria selesai

| Status | ID | Fitur | Kriteria selesai |
|---|---|---|---|
| [x] | WEB-01 | Katalog | Produk aktif dari Laravel API (semua halaman API diambil, tidak terpotong di 100 produk) dengan filter kategori/brand, pencarian, urutan harga, layout responsif, dan tombol "Muat lebih banyak" per 20 produk. |
| [~] | WEB-02 | Detail produk | Rute `/produk/[slug]` mengambil satu produk lewat `GET /products/{key}`; id dan slug lama dialihkan 308 ke slug. Halaman menampilkan galeri foto, brand/kategori/berat, harga, stok, deskripsi API, pemilih jumlah, tombol tambah ke keranjang, tanya via WhatsApp, dan tombol berbagi. Sisa: checkout ke Laravel. |
| [~] | WEB-03 | SEO dan berbagi | Metadata dan canonical untuk semua halaman, Open Graph (gambar produk atau foto toko), `sitemap.xml` dari katalog (termasuk halaman kategori), `robots.txt`, schema.org `Product` di detail produk, `ItemList` di halaman kategori, `PetStore` di beranda, dan tombol berbagi (WhatsApp, Facebook, salin tautan) sudah tersedia. Sisa: `SITE_URL` production belum ditetapkan. |
| [~] | WEB-04 | Keranjang | `/keranjang`: ubah jumlah, hapus dengan opsi batalkan, kosongkan, perkiraan subtotal dengan harga dan stok terbaru dari Laravel (lewat `/api/cart-products`), pilihan ambil/antar, catatan, dan kirim pesanan lewat WhatsApp. Isi disimpan di `localStorage`. Sisa: pilih satuan (belum ada di API) dan sinkronisasi ke Laravel saat akun tersedia. |
| [~] | WEB-05 | Akun | Daftar dan masuk dengan email + kata sandi, lupa/reset kata sandi, verifikasi email, profil (nama, kata sandi), buku alamat (maks. 10, alamat utama), keranjang tersimpan di akun dan tergabung saat masuk. Token di cookie `httpOnly`; semua panggilan dari server Next.js. Diuji ke Laravel lokal (27 + 8 tes). Sisa: masuk dengan Google dan OTP WhatsApp (menunggu `GOOGLE_CLIENT_ID` dan layanan WA), hapus akun, dan endpoint belum di-deploy di server. |
| [ ] | WEB-06 | Checkout | Penerima, ambil/antar, alamat, biaya antar, catatan, ringkasan; total sama dengan hasil Laravel. |
| [ ] | WEB-07 | Pembayaran v1 | Transfer manual dan/atau COD untuk area tertentu; status sesuai metode pembayaran. |
| [ ] | WEB-08 | Riwayat dan lacak pesanan | Daftar/detail pesanan dan riwayat status sesuai perubahan admin/kasir. |
| [x] | WEB-09 | Jam buka | Jadwal, libur khusus, dan zona waktu dibaca dari `GET /store/public`; status buka/tutup dihitung ulang di browser. Selama owner belum mengisi jadwal, dipakai jadwal cadangan. |
| [ ] | WEB-10 | Notifikasi | Konfirmasi pesanan dan perubahan status dikirim oleh Laravel melalui email dan/atau WhatsApp. |
| [~] | WEB-11 | Halaman statis | `/lokasi` (peta dan jam buka), `/tentang` (profil, opsi layanan, jenis hewan), `/kontak` (WhatsApp, telepon, email, alamat), `/kebijakan-privasi` (UU PDP No. 27/2022), dan `/syarat-ketentuan` tersedia dan ditautkan dari footer serta form daftar. Sisa: owner perlu meninjau isi halaman privasi dan syarat (lihat catatan di bawah tabel). |

Hal di halaman privasi dan syarat yang perlu dikonfirmasi owner:

- [ ] Waktu balas permintaan data pribadi: "paling lambat 3 × 24 jam pada hari kerja".
- [ ] Batas usia akun: 17 tahun ke atas.
- [ ] Pesanan yang dibatalkan toko setelah dibayar: uang dikembalikan penuh.
- [ ] Pemberitahuan perubahan kebijakan lewat email ke pemilik akun.
- [ ] Lokasi server Supabase (kalau di luar Indonesia, sebutkan di halaman privasi).

## Fondasi dan aturan sistem

- [x] Next.js menjadi aplikasi storefront dengan App Router.
- [x] Produk katalog dibaca melalui Laravel API; Next.js tidak mengakses database atau Supabase secara langsung.
- [x] Laravel API terhubung ke PostgreSQL Supabase dan Supabase Storage melalui disk S3.
- [x] Storefront memakai API production (`LARAVEL_API_URL`, hanya server). Data toko dari `GET /store/public` dengan nilai cadangan per field; `NEXT_PUBLIC_STORE_WHATSAPP` jadi cadangan terakhir nomor WhatsApp.
- [x] Endpoint Tahap 2 (info toko dan jadwal, slug, detail produk, kategori, brand) sudah live dan dipakai storefront. Satuan masih menunggu keputusan owner. Kekurangan di `docs/kebutuhan-api-tahap-2b.md` poin 1–4 sudah dikerjakan: header `X-Storefront-Key` (env `STOREFRONT_API_KEY`), keranjang lewat `?ids=`/`?slugs=`, dan nama toko kosong menjadi `null`.
- [~] Endpoint publik produk dan endpoint akun (`/customer/*`) tersedia; endpoint akun baru diuji ke Laravel lokal dan belum di-deploy. Endpoint transaksi belum dibuat.
- [x] Request ke Laravel berjalan di server (Server Components, Server Actions akun, dan route handler `/api/search`, `/api/cart-products`, `/api/akun/*`).
- [x] Token/rahasia tidak dikirim ke browser: bundle `.next/static` diperiksa, tidak memuat URL API, nama env, atau kunci. Variabel `NEXT_PUBLIC_*` hanya nomor WhatsApp toko dan ID statistik Umami, yang memang publik.
- [~] Laravel menjadi sumber harga dan status stok katalog; total final dan validasi checkout belum dibuat.
- [x] Tidak menggunakan `supabase-js` maupun fitur Supabase di scaffold saat ini.
- [x] Penanganan sesi dan autentikasi: token di cookie `httpOnly`, hanya dibaca server Next.js; Laravel membatasi data per token pelanggan.

## Alur checkout dan kasus gagal

- [ ] Mengirim ID produk, satuan, jumlah, alamat, metode pengiriman/pembayaran,
  dan `Idempotency-Key` ke `POST /orders`.
- [ ] Menampilkan nomor pesanan, total final Laravel, dan instruksi pembayaran.
- [ ] Unggah bukti transfer melalui `POST /orders/{id}/payment-proof`.
- [ ] `STOK_TIDAK_CUKUP`: tampilkan produk bermasalah dan stok tersedia.
- [ ] Harga berubah: tampilkan harga terbaru dan minta konfirmasi pelanggan.
- [ ] Toko tutup dengan aturan blokir: tampilkan jam buka dan nonaktifkan checkout.
- [ ] Koneksi putus: retry menggunakan `Idempotency-Key` yang sama.
- [ ] Pesanan melewati batas waktu pembayaran: tampilkan status pembatalan dari Laravel.
- [ ] Stok dan harga pada halaman cache divalidasi ulang saat checkout.

## Halaman dan strategi render

- [x] `/` — beranda diprerender dengan Cache Components dan revalidasi 1 menit (setara ISR).
- [x] `/produk` — katalog diprerender dengan revalidasi 1 menit; filter berjalan di klien lewat `?kategori={slug}&brand={slug}` (tautan lama `?category=Nama` tetap dikenali) dan canonical ke `/produk`.
- [x] `/kategori/[slug]` — diprerender per kategori dari `generateStaticParams`; kategori yang tidak ada mengembalikan HTTP 404 sungguhan.
- [~] `/produk/[id]` — detail produk berbasis data Laravel dengan metadata produk dan Open Graph; validasi checkout belum tersedia.
- [x] `/keranjang` — interaksi sisi klien; harga diambil ulang dari Laravel; `noindex` dan dikecualikan di `robots.txt`.
- [ ] `/checkout` — server dan klien; membutuhkan data akun.
- [x] `/akun` — dibaca saat request di dalam `<Suspense>` dengan skeleton, tidak di-cache sebagai konten publik.
- [ ] `/pesanan/[id]` — menunggu endpoint pesanan.
- [x] `/kebijakan-privasi` dan `/syarat-ketentuan` — halaman statis.
- [x] `/tentang` dan `/kontak` — halaman statis.

Homepage menampilkan katalog dari endpoint Laravel `/api/v1/products`. Data di-cache
dengan `cacheLife("minutes")` (revalidasi 1 menit); kegagalan API tidak ikut di-cache.
Halaman `/produk/[id]` diprerender dari `generateStaticParams` dan mengembalikan HTTP 404
untuk produk yang tidak ada. Rute checkout belum dibuat.

## Kebutuhan non-fungsional

- [x] Layout mobile-first; diuji otomatis tanpa scroll horizontal pada 375 px.
- [ ] Halaman produk dimuat dalam 2–3 detik pada koneksi seluler biasa.
- [x] Gambar katalog menggunakan `next/image` dengan ukuran responsif.
- [x] SEO: sitemap, metadata, Open Graph, dan schema.org `Product`.
- [~] Aksesibilitas: kontras AA, target sentuh 44 px, skip link, fokus terlihat, menu dan combobox bisa dipakai dengan keyboard, reduced motion dihormati. Pengecualian yang disengaja: logo brand berjalan tidak punya tombol jeda (hanya berhenti saat hover/fokus). Belum diuji dengan pembaca layar sungguhan.
- [x] Bahasa dokumen Indonesia; copy storefront disunting (sapaan "kamu", fakta konkret, jam buka dari satu sumber).
- [~] Validasi input di route handler (`/api/search`: panjang kata kunci ≤ 100; `/api/cart-products`: ≤ 100 ID dengan pola aman). Form transaksi ke Laravel belum ada.
- [x] Pemeriksaan bahwa tidak ada rahasia di bundle/browser (lihat poin fondasi).
- [x] Header keamanan dan CSP. Diuji di build production: 7 halaman (beranda, produk, kategori, lokasi dengan peta, daftar, privasi, syarat) tanpa pelanggaran CSP, dan skrip dari domain lain diblokir.
- [x] Loading state: halaman yang menunggu data memakai `<Suspense>` dengan skeleton (katalog, akun, form masuk/daftar/reset). Sengaja tidak memakai `loading.tsx`, karena itu akan membungkus `/produk/[slug]` dan `/kategori/[slug]` dalam Suspense sehingga produk/kategori yang tidak ada mendapat soft 404.
- [x] Unit test (`npm test`, Vitest).

## Tahapan PRD

- [~] **Fase 1:** katalog, halaman kategori, detail produk, SEO, tombol berbagi, serta halaman tentang/kontak/lokasi/privasi/syarat tersedia; sisa: `SITE_URL` production dan tinjauan owner atas isi privasi dan syarat (WEB-01–03, WEB-11).
- [~] **Fase 2:** keranjang, pesanan via WhatsApp, dan akun pelanggan tersedia; checkout dan transfer manual/COD menunggu endpoint Laravel dan jawaban pertanyaan terbuka (WEB-04–07).
- [~] **Fase 3:** tampilan jam buka dan status real-time sudah tersedia; riwayat pesanan dan notifikasi belum tersedia (WEB-08–10).
- [ ] **Fase 4:** payment gateway, ongkir otomatis, voucher/harga langganan, dan beli ulang.

## Di luar MVP / tahap berikutnya

- [ ] Payment gateway Midtrans/Xendit (QRIS dan virtual account).
- [ ] Ongkir otomatis melalui Biteship/RajaOngkir bila memakai ekspedisi.
- [ ] Voucher dan harga khusus pelanggan langganan.
- [ ] Beli ulang satu klik dari riwayat.
- [x] Pemesanan melalui WhatsApp sebagai alternatif checkout (dari `/keranjang`).
- [ ] Ulasan produk.

## Migrasi dari katalog React

- [ ] Rapikan pemanggilan data katalog lama ke satu lapisan API (`src/api/...`).
- [x] Sediakan API publik produk di Laravel.
- [~] Bangun storefront Next.js yang membaca Laravel API dan gunakan ulang komponen
  React lama yang relevan.
- [ ] Alihkan domain setelah katalog Next.js setara dengan katalog lama.
- [ ] Hapus `supabase-js` dari aplikasi lama saat migrasi selesai.

## Pertanyaan terbuka dari PRD

- [ ] Pengiriman: antar sendiri, ekspedisi, atau hanya ambil di toko? Apa area dan biayanya?
- [ ] Saat toko tutup: pesanan diblokir atau diterima untuk diproses saat buka?
- [ ] Apakah harga langganan hanya terlihat setelah pelanggan masuk?
- [ ] Apakah ada minimum order atau kelipatan pembelian?
- [ ] Hosting: VPS sendiri atau Vercel?

## Keputusan implementasi penting

1. Jangan menampilkan total pratinjau sebagai total final sebelum dikonfirmasi Laravel.
2. Jangan menyimpan token autentikasi di `localStorage` atau mengeksposnya ke klien.
3. Gunakan `Idempotency-Key` yang sama saat mengulangi request checkout yang hasilnya
   belum diketahui.
4. Jangan mengaktifkan COD, biaya/area antar, minimum order, atau perilaku toko tutup
   sebelum aturan bisnisnya diputuskan.

## Temuan data (diperbarui 11 Desember 2026)

Dari Laravel API asli (63 produk):

- [ ] Hanya 6 dari 63 produk berstatus `tersedia`; 57 `habis` (14 November: 63 habis). Perlu dicek apakah stok memang habis atau belum diinput di dashboard.
- [ ] Ketiga produk Pilihan MIR masih berstatus habis, padahal tampil paling depan di beranda.
- [ ] 9 produk belum punya foto (tampil "Foto belum tersedia").
- [ ] Endpoint yang belum ada di Laravel untuk Fase 2: `POST /orders`, detail dan riwayat pesanan, unggah bukti transfer. Endpoint akun sudah dibuat, tapi belum di-deploy ke server.

## Validasi scaffold

- [x] `npm run lint` dan `npx tsc --noEmit` — berhasil (11 Desember 2026).
- [x] `npm test` — 54 tes lulus (11 Desember 2026).
- [x] `npm run build` — berhasil, 96 halaman dari API production (11 Desember 2026). Sebelumnya 78 halaman (22 November 2026); satu build memanggil API 13 kali (sebelumnya 75), karena halaman produk diprerender dari daftar produk. Next.js dinaikkan dari 16.4.4 ke 16.4.6 karena build 16.4.4 dihentikan `SecurityFatalError` (advisory keamanan).
- [x] `npm audit --omit=dev` — 0 kerentanan dependency produksi (11 Desember 2026).
- [~] `npm audit` — 8 temuan pada dependency tooling development (7 moderate di
  `minimatch`/`typescript-eslint`, 1 critical di `cross-spawn`). Semuanya tidak
  ikut ke production dan bisa diperbaiki dengan `npm audit fix` biasa (tanpa
  `--force`); belum dijalankan.
