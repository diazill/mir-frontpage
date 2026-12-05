# Kebutuhan API tahap 3: akun pelanggan

Dari: proyek Next.js `mirshop_app` (toko online)
Untuk: proyek dashboard Laravel
Tanggal: 28 November 2026

Dokumen ini meminta endpoint untuk akun pelanggan toko online: daftar, masuk,
keluar, profil, buku alamat, dan keranjang yang tersimpan di akun. Checkout dan
pesanan menyusul di dokumen terpisah.

## Keputusan owner yang sudah diambil

| Topik | Keputusan |
|---|---|
| Cara masuk | Tiga cara: **akun Google**, **email + kata sandi**, dan **nomor HP + kode OTP lewat WhatsApp** |
| Hubungan dengan "Pelanggan toko" (tabel `customers`) | **Admin menautkan manual** di dashboard. Akun online baru tidak otomatis mendapat harga langganan atau batas bon |
| Cakupan tahap ini | Daftar, masuk, keluar, profil, buku alamat, keranjang tersimpan di akun |

---

## 1. Model data

Buat tabel baru `customer_accounts`, **terpisah** dari `users` (staf) dan
`customers` (pelanggan toko dari kasir).

| Kolom | Tipe | Catatan |
|---|---|---|
| `id` | bigint | |
| `name` | string(100) | |
| `email` | string(150), nullable, unik | Disimpan huruf kecil |
| `email_verified_at` | timestamp, nullable | |
| `phone` | string(20), nullable, unik | Format `62…`, hanya angka. `08…` dinormalkan ke `628…` |
| `phone_verified_at` | timestamp, nullable | Hanya terisi lewat OTP |
| `password` | string, nullable | Null untuk akun yang hanya memakai Google atau OTP |
| `google_id` | string, nullable, unik | `sub` dari token Google |
| `customer_id` | FK `customers`, nullable | **Hanya diisi admin** dari dashboard |
| `is_active` | boolean, default true | Admin bisa menonaktifkan |
| `last_login_at` | timestamp, nullable | |
| timestamps, soft deletes | | |

Minimal salah satu dari `email` atau `phone` wajib terisi.

Tabel pendukung:
- `customer_addresses`: buku alamat (bagian 6).
- `customer_cart_items`: `customer_account_id`, `product_id`, `quantity`, unik per (akun, produk). Sediakan kolom `product_unit_id` nullable untuk satuan di masa depan.
- `customer_otps`: `phone`, `code_hash`, `purpose`, `attempts`, `expires_at`, `consumed_at`. Kode **disimpan dalam bentuk hash**, tidak pernah polos.

## 2. Token dan keamanan

- **Token Sanctum milik `CustomerAccount`**, bukan `User`. Sanctum mendukung banyak model token.
- **Route staf wajib menolak token pelanggan.** Middleware `role:` dan `device` sekarang mengasumsikan `User`. Pastikan token pelanggan yang dikirim ke `/pos/*`, `/customers`, dan route staf lain mendapat 403, bukan error 500 atau malah lolos.
- Sebaliknya, route `/customer/*` hanya menerima token `CustomerAccount`.
- **Masa berlaku token 30 hari.** Login baru membuat token baru. Logout mencabut token yang dipakai.
- Akun yang `is_active = false` ditolak di semua route (`AKUN_NONAKTIF`), dan tokennya dicabut.

### IP pengunjung (penting)

Semua request pelanggan sampai ke Laravel **dari server Next.js**, jadi semua
pelanggan terlihat memakai satu IP yang sama. Kalau batas login dihitung per IP,
lima orang yang salah ketik kata sandi akan mengunci login untuk semua pelanggan.

Usulan:
- Kalau request membawa `X-Storefront-Key` yang **benar**, Laravel memakai header `X-Client-IP` sebagai IP pengunjung untuk rate limit dan audit log.
- Tanpa kunci yang benar, `X-Client-IP` diabaikan, supaya orang luar tidak bisa memalsukan IP.

Next.js akan mengisi `X-Client-IP` dari IP asli yang diteruskan nginx.

## 3. Daftar dan masuk

Semua di bawah prefix `/api/v1`. Respons sukses masuk/daftar berbentuk:

```json
{
  "data": {
    "token": "1|abc…",
    "expires_at": "2026-12-28T10:00:00+07:00",
    "account": { "…": "lihat bagian 5" },
    "is_new": false
  }
}
```

### 3a. Email + kata sandi

| Endpoint | Isi | Catatan |
|---|---|---|
| `POST /customer/register` | `name`, `email`, `password`, `password_confirmation` | Kata sandi minimal 8 karakter. Mengirim email verifikasi |
| `POST /customer/login` | `email`, `password` | Pesan gagal **selalu sama** untuk email tidak terdaftar maupun kata sandi salah (`KREDENSIAL_SALAH`) |
| `POST /customer/email/verify` | `id`, `hash`, `expires`, `signature` | Dari tautan di email. Tautan mengarah ke storefront: `https://www.mirpakanternak.store/akun/verifikasi-email?…`, lalu storefront meneruskan parameternya ke endpoint ini |
| `POST /customer/email/resend` | (perlu token) | Kirim ulang email verifikasi, maksimal 3 kali per jam |
| `POST /customer/password/forgot` | `email` | **Selalu menjawab 200**, terdaftar atau tidak. Tautan reset ke `https://www.mirpakanternak.store/akun/reset-sandi?token=…&email=…` |
| `POST /customer/password/reset` | `email`, `token`, `password`, `password_confirmation` | Mencabut semua token lama milik akun |

Akun yang emailnya belum diverifikasi **boleh masuk**. Nanti checkout akan
mewajibkan email atau HP yang sudah terverifikasi.

### 3b. Akun Google

| Endpoint | Isi |
|---|---|
| `POST /customer/auth/google` | `id_token` |

- Next.js mendapat `id_token` lewat Google Sign-In, lalu meneruskannya ke Laravel.
- Laravel **wajib memverifikasi** `id_token`: tanda tangan Google, `aud` sama dengan `GOOGLE_CLIENT_ID`, `iss` dari Google, belum kedaluwarsa, dan `email_verified = true`.
- Urutan pencocokan:
  1. Akun dengan `google_id` yang sama: masuk.
  2. Akun dengan email yang sama **dan** sudah terverifikasi: tautkan `google_id`, lalu masuk.
  3. Akun dengan email yang sama tapi **belum** terverifikasi: tolak dengan `EMAIL_PERLU_MASUK_DULU`. Pemilik harus masuk dengan kata sandi lalu menautkan Google dari profil. Ini mencegah orang mengambil alih akun yang didaftarkan atas email orang lain.
  4. Belum ada: buat akun baru dengan email terverifikasi, `is_new = true`.

### 3c. Nomor HP + OTP WhatsApp

| Endpoint | Isi | Catatan |
|---|---|---|
| `POST /customer/otp/request` | `phone`, `purpose` (`login`) | Mengirim kode 6 angka lewat WhatsApp. Selalu 200 kalau formatnya valid |
| `POST /customer/otp/verify` | `phone`, `code`, `name` (opsional) | Kalau nomor sudah terdaftar: masuk. Kalau belum: buat akun. `name` wajib untuk akun baru. Kalau kosong, jawab `NAMA_DIPERLUKAN` supaya storefront menanyakan nama lalu mengirim ulang |

Aturan OTP:
- Kode berlaku **5 menit**, maksimal **5 percobaan**, dan hanya bisa dipakai sekali.
- Permintaan kode per nomor: **1 per menit, 5 per jam**. Per IP pengunjung: 20 per jam.
- Meminta kode baru membatalkan kode lama.
- Pesan WhatsApp: "Kode masuk MIR Pakan Ternak: 123456. Berlaku 5 menit. Jangan berikan kode ini ke siapa pun."

Pengiriman WhatsApp butuh layanan pihak ketiga. Lihat bagian 9.

## 4. Menggabungkan cara masuk dalam satu akun

Satu orang sebaiknya punya satu akun, walaupun memakai beberapa cara masuk.
Dari halaman profil, pelanggan bisa menambahkan cara masuk lain:

| Endpoint | Isi | Fungsi |
|---|---|---|
| `POST /customer/me/google` | `id_token` | Tautkan akun Google. Ditolak kalau `google_id` sudah dipakai akun lain |
| `DELETE /customer/me/google` | | Lepas akun Google. Ditolak kalau itu satu-satunya cara masuk |
| `POST /customer/me/phone/request` | `phone` | Kirim OTP untuk menambah atau mengganti nomor HP |
| `POST /customer/me/phone/verify` | `phone`, `code` | Simpan nomor sebagai terverifikasi. Ditolak kalau nomor sudah dipakai akun lain (`HP_SUDAH_TERDAFTAR`) |
| `PUT /customer/me/email` | `email`, `current_password` (kalau punya kata sandi) | Ganti email, lalu kirim email verifikasi ke alamat baru |
| `PUT /customer/me/password` | `current_password` (kalau sudah punya), `password`, `password_confirmation` | Buat atau ganti kata sandi. Mencabut token lain kecuali yang sedang dipakai |

Sebuah akun tidak boleh dibiarkan tanpa satu pun cara masuk yang masih berfungsi.

## 5. Profil

| Endpoint | Fungsi |
|---|---|
| `GET /customer/me` | Data akun |
| `PATCH /customer/me` | Ubah `name` |
| `POST /customer/logout` | Cabut token yang sedang dipakai |
| `DELETE /customer/me` | Hapus akun (soft delete), dengan `current_password` atau OTP. Untuk hak penghapusan data pribadi |

Bentuk `account`:

```json
{
  "id": 12,
  "name": "Budi",
  "email": "budi@example.com",
  "email_verified": true,
  "phone": "6281234567890",
  "phone_verified": true,
  "has_password": true,
  "google_linked": false,
  "is_member": false,
  "created_at": "2026-11-28T10:00:00+07:00"
}
```

`is_member` bernilai `true` kalau admin sudah menautkan akun ke Pelanggan toko.
Detail `price_type` dan `credit_limit` **tidak** dikirim untuk sekarang.

## 6. Buku alamat

| Endpoint | Fungsi |
|---|---|
| `GET /customer/addresses` | Daftar alamat, alamat utama di urutan pertama |
| `POST /customer/addresses` | Tambah alamat. Maksimal 10 per akun |
| `PATCH /customer/addresses/{id}` | Ubah alamat |
| `DELETE /customer/addresses/{id}` | Hapus alamat. Kalau yang dihapus alamat utama, alamat terbaru yang tersisa menjadi utama |
| `POST /customer/addresses/{id}/default` | Jadikan alamat utama |

```json
{
  "id": 3,
  "label": "Rumah",
  "recipient_name": "Budi",
  "phone": "6281234567890",
  "address_line": "Jl. Contoh No. 5, RT 02/RW 03",
  "district": "Tingkir",
  "city": "Salatiga",
  "province": "Jawa Tengah",
  "postal_code": "50745",
  "notes": "Pagar hijau, sebelah warung",
  "latitude": null,
  "longitude": null,
  "is_default": true
}
```

- `label`, `recipient_name`, `phone`, `address_line`, dan `city` wajib diisi. Sisanya opsional.
- `latitude` dan `longitude` disiapkan untuk hitung ongkir nanti.
- Alamat milik akun lain menjawab 404, bukan 403, supaya ID alamat orang lain tidak bisa ditebak.

## 7. Keranjang di akun

| Endpoint | Isi | Fungsi |
|---|---|---|
| `GET /customer/cart` | | Isi keranjang |
| `PUT /customer/cart` | `items: [{product_id, quantity}]` | Ganti seluruh isi keranjang |
| `POST /customer/cart/merge` | `items: [{product_id, quantity}]` | Gabungkan keranjang tamu (dari browser) saat login. Jumlah produk yang sama dijumlahkan |

```json
{
  "data": {
    "items": [
      { "product": { "…": "bentuk sama dengan daftar produk" }, "quantity": 2 }
    ],
    "removed": [{ "product_id": 40, "reason": "nonaktif" }]
  }
}
```

- Jumlah per produk 1–99, maksimal 100 produk berbeda.
- Produk nonaktif atau terhapus dikeluarkan dari keranjang dan dilaporkan di `removed`, supaya storefront bisa memberi tahu pelanggan.
- Harga dan stok selalu data terbaru dari server. Keranjang tidak menyimpan harga.

## 8. Kode error baru

Format tetap `{code, message, errors}` dengan pesan bahasa Indonesia.

| Kode | HTTP | Kapan |
|---|---|---|
| `KREDENSIAL_SALAH` | 401 | Email atau kata sandi salah |
| `AKUN_NONAKTIF` | 403 | Akun dinonaktifkan admin |
| `EMAIL_SUDAH_TERDAFTAR` | 422 | Daftar atau ganti email ke email yang sudah dipakai |
| `HP_SUDAH_TERDAFTAR` | 422 | Nomor HP sudah dipakai akun lain |
| `EMAIL_PERLU_MASUK_DULU` | 409 | Google login ke email yang terdaftar tapi belum terverifikasi |
| `GOOGLE_TOKEN_TIDAK_VALID` | 401 | `id_token` gagal diverifikasi |
| `OTP_SALAH` | 422 | Kode salah. Sertakan sisa percobaan |
| `OTP_KEDALUWARSA` | 422 | Kode kedaluwarsa, sudah dipakai, atau percobaan habis |
| `OTP_TERLALU_SERING` | 429 | Melewati batas permintaan kode. Sertakan `retry_after` dalam detik |
| `NAMA_DIPERLUKAN` | 422 | Akun baru lewat OTP tanpa `name` |
| `CARA_MASUK_TERAKHIR` | 422 | Melepas satu-satunya cara masuk |

## 9. Yang perlu disiapkan owner (di luar kode)

| Kebutuhan | Untuk | Catatan |
|---|---|---|
| **Google OAuth Client ID** | Login Google | Dibuat di Google Cloud Console (gratis). Authorized JavaScript origin: `https://www.mirpakanternak.store`. Client ID dipakai Laravel dan Next.js |
| **Layanan pengirim WhatsApp** | OTP lewat WhatsApp | Contoh: Fonnte, Wablas, atau WhatsApp Cloud API resmi dari Meta. Semuanya **berbayar** per pesan atau per bulan. Pilihan layanan menentukan cara Laravel mengirim pesan |
| **Pengirim email (SMTP)** | Verifikasi email dan reset kata sandi | Contoh: Brevo atau Mailgun (ada paket gratis), atau SMTP Gmail untuk volume kecil. Alamat pengirim misalnya `no-reply@mirpakanternak.store` |
| **Kebijakan privasi** | Wajib saat mengumpulkan data pribadi (UU PDP) | Isi halaman ditulis owner. Storefront menyediakan halaman `/kebijakan-privasi` |

## 10. Dashboard admin

- Daftar akun online: cari berdasarkan nama, email, atau HP. Tampilkan cara masuk yang aktif dan status verifikasi.
- **Tautkan ke Pelanggan toko:** pilih dari data `customers`, dengan audit log siapa yang menautkan dan kapan.
- Nonaktifkan atau aktifkan akun.
- Kirim tautan reset kata sandi ke email pelanggan. Admin **tidak** melihat atau membuat kata sandi.

## 11. Rencana di sisi storefront (untuk konteks)

- Halaman `/masuk` (tiga cara masuk), `/daftar`, `/lupa-sandi`, `/akun/reset-sandi`, `/akun/verifikasi-email`, `/akun` (profil dan cara masuk), `/akun/alamat`, dan `/kebijakan-privasi`.
- Token disimpan di cookie `httpOnly`, `Secure`, `SameSite=Lax` oleh server Next.js. Token tidak pernah masuk ke JavaScript browser atau `localStorage`.
- Semua panggilan `/customer/*` dilakukan dari server Next.js dengan `Authorization: Bearer`, `X-Storefront-Key`, dan `X-Client-IP`.
- Saat login, keranjang di browser digabung ke akun lewat `/customer/cart/merge`, lalu browser memakai keranjang akun.
- Halaman akun tidak di-cache sebagai konten publik.

## 12. Pertanyaan yang masih terbuka

1. **Layanan WhatsApp mana** yang dipakai untuk OTP, dan berapa anggaran per bulan?
2. **Email pengirim** pakai layanan apa, dan dari alamat mana?
3. Apakah pelanggan yang masuk lewat OTP **wajib** melengkapi email, atau cukup nomor HP?
4. Berapa lama akun yang **dihapus** disimpan sebelum benar-benar dihapus permanen?
