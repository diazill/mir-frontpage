"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import {
  clearSession,
  customerApi,
  getSessionToken,
  setDisplayName,
  setSession,
  type CustomerAccount,
  type CustomerAddress,
} from "@/lib/customer";
import { describeError, type FieldErrors } from "@/lib/customer-messages";

export type FormState = {
  status: "idle" | "error" | "success";
  message?: string | null;
  fields?: FieldErrors;
  /** Echo of what the user typed (never passwords), to refill the form. */
  values?: Record<string, string>;
};

type Session = { token: string; expires_at: string | null; account: CustomerAccount; is_new: boolean };

function text(formData: FormData, name: string) {
  const value = formData.get(name);
  return typeof value === "string" ? value.trim() : "";
}

/** Only same-site paths, so a login link can't send people to another site. */
function safeNext(value: string) {
  return value.startsWith("/") && !value.startsWith("//") && !value.startsWith("/\\") ? value : "/akun";
}

/** Guest cart from the browser ({ "33": 2 }) as API items; ids only, quantities 1–99. */
function guestCartItems(raw: string) {
  try {
    const parsed: unknown = JSON.parse(raw || "{}");
    if (typeof parsed !== "object" || parsed === null) return [];
    return Object.entries(parsed as Record<string, unknown>).flatMap(([id, quantity]) =>
      /^\d+$/.test(id) && typeof quantity === "number" && Number.isInteger(quantity) && quantity > 0
        ? [{ product_id: Number(id), quantity: Math.min(99, quantity) }]
        : [],
    );
  } catch {
    return [];
  }
}

function failure(error: Parameters<typeof describeError>[0], values?: Record<string, string>): FormState {
  const { message, fields } = describeError(error);
  return { status: "error", message, fields, values };
}

/** Saves the session, moves the guest cart into the account, then leaves the page. */
async function startSession(session: Session, guestCart: string, next: string): Promise<never> {
  await setSession(session.token, session.expires_at, session.account.name);
  const items = guestCartItems(guestCart);
  if (items.length > 0) {
    await customerApi("/cart/merge", { method: "POST", body: { items }, token: session.token });
  }
  redirect(next);
}

export async function login(_: FormState, formData: FormData): Promise<FormState> {
  const email = text(formData, "email");
  const password = formData.get("password");
  const values = { email };
  if (!email || typeof password !== "string" || !password) {
    return { status: "error", message: "Isi email dan kata sandi.", values };
  }

  const result = await customerApi<Session>("/login", { method: "POST", body: { email, password } });
  if (!result.ok) return failure(result.error, values);
  return startSession(result.data, text(formData, "cart"), safeNext(text(formData, "next")));
}

export async function register(_: FormState, formData: FormData): Promise<FormState> {
  const name = text(formData, "name");
  const email = text(formData, "email");
  const password = formData.get("password");
  const confirmation = formData.get("password_confirmation");
  const values = { name, email };

  const fields: FieldErrors = {};
  if (name.length < 2) fields.name = "Tulis nama minimal 2 huruf.";
  if (!/^\S+@\S+\.\S+$/.test(email)) fields.email = "Tulis alamat email yang benar, misalnya nama@gmail.com.";
  if (typeof password !== "string" || password.length < 8) fields.password = "Kata sandi minimal 8 karakter.";
  else if (password !== confirmation) fields.password_confirmation = "Kedua kata sandi belum sama.";
  if (Object.keys(fields).length) return { status: "error", fields, values };

  const result = await customerApi<Session>("/register", {
    method: "POST",
    body: { name, email, password, password_confirmation: confirmation },
  });
  if (!result.ok) return failure(result.error, values);
  return startSession(result.data, text(formData, "cart"), "/akun?baru=1");
}

export async function logout() {
  const token = await getSessionToken();
  if (token) await customerApi("/logout", { method: "POST", token });
  await clearSession();
  redirect("/");
}

export async function forgotPassword(_: FormState, formData: FormData): Promise<FormState> {
  const email = text(formData, "email");
  if (!/^\S+@\S+\.\S+$/.test(email)) {
    return { status: "error", fields: { email: "Tulis alamat email yang benar." }, values: { email } };
  }
  const result = await customerApi("/password/forgot", { method: "POST", body: { email } });
  // The API answers 200 whether or not the email exists; only rate limits fail.
  if (!result.ok) return failure(result.error, { email });
  return {
    status: "success",
    message: `Kalau ${email} terdaftar, tautan untuk membuat kata sandi baru sudah dikirim. Cek juga folder spam. Tautan berlaku 60 menit.`,
  };
}

export async function resetPassword(_: FormState, formData: FormData): Promise<FormState> {
  const password = formData.get("password");
  const confirmation = formData.get("password_confirmation");
  if (typeof password !== "string" || password.length < 8) {
    return { status: "error", fields: { password: "Kata sandi minimal 8 karakter." } };
  }
  if (password !== confirmation) {
    return { status: "error", fields: { password_confirmation: "Kedua kata sandi belum sama." } };
  }
  const result = await customerApi("/password/reset", {
    method: "POST",
    body: {
      email: text(formData, "email"),
      token: text(formData, "token"),
      password,
      password_confirmation: confirmation,
    },
  });
  if (!result.ok) return failure(result.error);
  redirect("/masuk?reset=1");
}

export async function verifyEmail(params: {
  id: string;
  hash: string;
  expires: string;
  signature: string;
}): Promise<FormState> {
  const result = await customerApi<{ email: string }>("/email/verify", {
    method: "POST",
    body: { id: Number(params.id), hash: params.hash, expires: Number(params.expires), signature: params.signature },
  });
  if (!result.ok) return failure(result.error);
  return { status: "success", message: `Email ${result.data.email} sudah terverifikasi.` };
}

// --- Signed-in actions ----------------------------------------------------------

async function requireToken() {
  const token = await getSessionToken();
  if (!token) redirect("/masuk?next=/akun");
  return token;
}

/** A 401 means the session ended elsewhere: drop the cookie and sign in again. */
async function handleExpired(status: number) {
  if (status === 401) {
    await clearSession();
    redirect("/masuk?next=/akun");
  }
}

export async function updateName(_: FormState, formData: FormData): Promise<FormState> {
  const token = await requireToken();
  const name = text(formData, "name");
  if (name.length < 2) return { status: "error", fields: { name: "Tulis nama minimal 2 huruf." }, values: { name } };
  const result = await customerApi("/me", { method: "PATCH", body: { name }, token });
  if (!result.ok) {
    await handleExpired(result.error.status);
    return failure(result.error, { name });
  }
  await setDisplayName(name);
  refresh();
  return { status: "success", message: "Nama disimpan." };
}

export async function updatePassword(_: FormState, formData: FormData): Promise<FormState> {
  const token = await requireToken();
  const current = formData.get("current_password");
  const password = formData.get("password");
  const confirmation = formData.get("password_confirmation");
  if (typeof password !== "string" || password.length < 8) {
    return { status: "error", fields: { password: "Kata sandi baru minimal 8 karakter." } };
  }
  if (password !== confirmation) {
    return { status: "error", fields: { password_confirmation: "Kedua kata sandi baru belum sama." } };
  }
  const result = await customerApi("/me/password", {
    method: "PUT",
    body: {
      current_password: typeof current === "string" && current ? current : null,
      password,
      password_confirmation: confirmation,
    },
    token,
  });
  if (!result.ok) {
    await handleExpired(result.error.status);
    return failure(result.error);
  }
  refresh();
  return { status: "success", message: "Kata sandi diperbarui." };
}

export async function resendVerification(): Promise<FormState> {
  const token = await requireToken();
  const result = await customerApi<{ message?: string }>("/email/resend", { method: "POST", token });
  if (!result.ok) {
    await handleExpired(result.error.status);
    return failure(result.error);
  }
  return { status: "success", message: "Email verifikasi dikirim. Cek kotak masuk dan folder spam." };
}

const ADDRESS_FIELDS = [
  "label",
  "recipient_name",
  "phone",
  "address_line",
  "district",
  "city",
  "province",
  "postal_code",
  "notes",
] as const;

export async function saveAddress(_: FormState, formData: FormData): Promise<FormState> {
  const token = await requireToken();
  const id = text(formData, "id");
  const values: Record<string, string> = {};
  for (const field of ADDRESS_FIELDS) values[field] = text(formData, field);

  const fields: FieldErrors = {};
  if (!values.label) fields.label = "Beri nama alamat, misalnya Rumah atau Kandang.";
  if (!values.recipient_name) fields.recipient_name = "Tulis nama penerima.";
  if (values.phone.replace(/\D/g, "").length < 9) fields.phone = "Tulis nomor HP yang benar, misalnya 0812 3456 7890.";
  if (values.address_line.length < 10) fields.address_line = "Tulis alamat lengkap: jalan, nomor, RT/RW, desa atau kelurahan.";
  if (!values.city) fields.city = "Tulis kota atau kabupaten.";
  if (values.postal_code && !/^\d{5}$/.test(values.postal_code)) fields.postal_code = "Kode pos harus 5 angka.";
  if (Object.keys(fields).length) return { status: "error", fields, values };

  const body: Record<string, string | boolean | null> = {};
  for (const field of ADDRESS_FIELDS) body[field] = values[field] || null;
  if (formData.get("is_default") === "on") body.is_default = true;

  const result = await customerApi<CustomerAddress>(id ? `/addresses/${encodeURIComponent(id)}` : "/addresses", {
    method: id ? "PATCH" : "POST",
    body,
    token,
  });
  if (!result.ok) {
    await handleExpired(result.error.status);
    return failure(result.error, values);
  }
  refresh();
  return { status: "success", message: id ? "Alamat diperbarui." : "Alamat ditambahkan." };
}

export async function deleteAddress(id: number): Promise<FormState> {
  const token = await requireToken();
  const result = await customerApi(`/addresses/${id}`, { method: "DELETE", token });
  if (!result.ok) {
    await handleExpired(result.error.status);
    return failure(result.error);
  }
  refresh();
  return { status: "success", message: "Alamat dihapus." };
}

export async function setDefaultAddress(id: number): Promise<FormState> {
  const token = await requireToken();
  const result = await customerApi(`/addresses/${id}/default`, { method: "POST", token });
  if (!result.ok) {
    await handleExpired(result.error.status);
    return failure(result.error);
  }
  refresh();
  return { status: "success", message: "Alamat utama diganti." };
}
