# Kebutuhan API: favorit (wishlist) pelanggan

Dari: proyek Next.js `mirshop_app` (toko online)
Untuk: proyek dashboard Laravel
Tanggal: 5 Desember 2026

Storefront sudah punya fitur Favorit: tombol hati di halaman produk, ikon hati
di header, dan halaman `/favorit`. Saat ini daftarnya disimpan di browser
(`localStorage`), jadi tidak ikut pindah ke HP atau laptop lain. Agar ikut akun,
storefront butuh endpoint berikut. Polanya sama dengan keranjang di tahap 3.

Semua endpoint di bawah `auth:sanctum` + `customer`, format error sama seperti
tahap 3 (`{code, message, details}`).

## Endpoint

### `GET /customer/favorites`

```json
{ "data": { "product_ids": [33, 12, 7] } }
```

Urutan: yang terakhir disimpan lebih dulu. Produk yang sudah dihapus atau
disembunyikan dari katalog tidak ikut dikirim.

### `PUT /customer/favorites`

Mengganti seluruh daftar (dipakai saat sinkron dari browser).

```json
{ "product_ids": [33, 12, 7] }
```

- Maksimal 100 id, tanpa duplikat. Id yang tidak ada di katalog diabaikan, bukan error.
- Jawaban sama dengan `GET`.

### `POST /customer/favorites/merge`

Dipanggil sekali saat masuk atau daftar, untuk menggabungkan favorit tamu dengan
yang sudah ada di akun.

```json
{ "product_ids": [5, 33] }
```

- Hasil = gabungan tanpa duplikat; id dari tamu ditaruh paling depan.
- Batas 100 tetap berlaku (yang paling lama dibuang).
- Jawaban sama dengan `GET`.

## Tabel yang disarankan

`customer_favorites`: `id`, `customer_id` (FK, cascade on delete), `product_id`
(FK, cascade on delete), `created_at`. Unique (`customer_id`, `product_id`).

## Yang dilakukan storefront setelah endpoint ada

- Saat masuk: kirim favorit tamu ke `/merge`, lalu pakai hasilnya.
- Selama masuk: setiap perubahan dikirim ke `PUT` (debounce 800 ms), seperti keranjang.
- Saat keluar: daftar di browser dikosongkan; daftar di akun tetap.
