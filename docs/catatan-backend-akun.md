# Catatan untuk backend: akun pelanggan

Dari: proyek Next.js `mirshop_app` (toko online)
Untuk: proyek dashboard Laravel
Tanggal: 4 Desember 2026

Storefront sudah memakai endpoint akun pelanggan (tahap 3) untuk masuk, daftar,
lupa dan reset kata sandi, verifikasi email, profil, kata sandi, buku alamat,
dan keranjang di akun. Semuanya diuji ke Laravel lokal dengan database SQLite
terpisah (27 tes alur akun dan 8 tes sinkronisasi keranjang di dua browser).

Temuan selama pengujian:

## 1. Pesan validasi masih berbahasa Inggris

Contoh: `"The name field must be at least 2 characters."`. Storefront tidak
menampilkan teks ini; ia memakai pesan bahasa Indonesia sendiri per kolom.
Kalau aplikasi lain (mis. MirKasir) menampilkan `errors` apa adanya, sebaiknya
locale Laravel diatur ke `id` dan file `lang/id/validation.php` ditambahkan.

## 2. Batas `POST /customer/password/forgot` per email menjawab 429

Balasan sebelumnya menyebut batas 5 per jam per email "tetap 200". Di kode,
permintaan ke-6 untuk email yang sama menjawab
`429 TERLALU_BANYAK_PERMINTAAN` dengan `Retry-After`. Ini tidak membocorkan
email terdaftar (email tak terdaftar mendapat batas yang sama), jadi aman. Pilih
salah satu: ubah dokumentasi menjadi 429, atau ubah kode agar tetap 200. Storefront
menangani keduanya.

## 3. Pengingat saat deploy

- Endpoint `/customer/*` belum aktif di server (masih 404 pada 4 Desember 2026):
  dashboard perlu di-deploy dan `php artisan migrate` dijalankan.
- `STOREFRONT_API_KEY` wajib sama di server Laravel dan server Next.js. Tanpa
  itu storefront tidak mengirim `X-Client-IP`, dan semua pelanggan berbagi satu
  batas percobaan login.
- Tautan di email verifikasi dan reset kata sandi harus mengarah ke
  `STOREFRONT_URL` = `https://www.mirpakanternak.store` (domain utama setelah
  pengalihan www). Halaman tujuannya sudah ada: `/akun/verifikasi-email` dan
  `/akun/reset-sandi`.
