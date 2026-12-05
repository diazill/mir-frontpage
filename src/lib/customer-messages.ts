// Indonesian messages for customer-account errors. The API's own validation
// texts are not shown: they are in English and written for developers.

import type { ApiError } from "./customer";

/** Per-field message when the API rejects a field (VALIDASI_GAGAL). */
const FIELD_MESSAGES: Record<string, string> = {
  name: "Tulis nama minimal 2 huruf.",
  email: "Tulis alamat email yang benar, misalnya nama@gmail.com.",
  password: "Kata sandi minimal 8 karakter, dan kedua isian harus sama.",
  password_confirmation: "Ulangi kata sandi yang sama.",
  current_password: "Kata sandi saat ini salah.",
  label: "Beri nama alamat, misalnya Rumah atau Kandang.",
  recipient_name: "Tulis nama penerima.",
  phone: "Tulis nomor HP yang benar, misalnya 0812 3456 7890.",
  address_line: "Tulis alamat lengkap: jalan, nomor, RT/RW, desa atau kelurahan.",
  district: "Kecamatan terlalu panjang.",
  city: "Tulis kota atau kabupaten.",
  province: "Provinsi terlalu panjang.",
  postal_code: "Kode pos harus 5 angka.",
  notes: "Patokan terlalu panjang.",
  token: "Tautan reset tidak valid. Minta tautan baru.",
};

/** Messages for business error codes, used instead of the API's text when set. */
const CODE_MESSAGES: Record<string, string> = {
  KREDENSIAL_SALAH: "Email atau kata sandi salah.",
  AKUN_NONAKTIF: "Akun ini dinonaktifkan. Hubungi tim MIR lewat WhatsApp.",
  EMAIL_SUDAH_TERDAFTAR: "Email ini sudah terdaftar. Silakan masuk.",
  TOKEN_RESET_TIDAK_VALID: "Tautan reset tidak valid atau sudah lewat 60 menit. Minta tautan baru.",
  TAUTAN_TIDAK_VALID: "Tautan verifikasi tidak valid. Minta kirim ulang email verifikasi.",
  TAUTAN_KEDALUWARSA: "Tautan verifikasi sudah lewat 24 jam. Minta kirim ulang email verifikasi.",
  ALAMAT_PENUH: "Maksimal 10 alamat. Hapus salah satu sebelum menambah yang baru.",
  TERLALU_BANYAK_PERMINTAAN: "Terlalu banyak percobaan. Tunggu sebentar lalu coba lagi.",
  TIDAK_TERHUBUNG: "Server sedang tidak bisa dihubungi. Coba lagi sebentar lagi.",
};

export type FieldErrors = Record<string, string>;

/** Turns an API error into a form-level message and per-field messages. */
export function describeError(error: ApiError): { message: string | null; fields: FieldErrors } {
  if (error.code === "VALIDASI_GAGAL") {
    const fields: FieldErrors = {};
    for (const name of Object.keys(error.fields)) {
      const key = name === "password_confirmation" ? "password" : name;
      fields[key] = FIELD_MESSAGES[name] ?? "Isian ini belum benar.";
    }
    return { message: Object.keys(fields).length ? null : "Ada isian yang belum benar.", fields };
  }
  if (error.status === 401 && error.code !== "KREDENSIAL_SALAH") {
    return { message: "Sesi masuk sudah berakhir. Silakan masuk lagi.", fields: {} };
  }
  if (error.status >= 500 || error.status === 0) {
    return { message: CODE_MESSAGES[error.code] ?? "Terjadi gangguan di server. Coba lagi sebentar lagi.", fields: {} };
  }
  return { message: CODE_MESSAGES[error.code] ?? error.message, fields: {} };
}
