"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useActionState, useEffect, useRef, useState } from "react";
import { CheckIcon, MailIcon, WhatsAppIcon } from "@/components/icons";
import { useCart } from "@/lib/cart";
import { forgotPassword, login, register, resetPassword, verifyEmail, type FormState } from "./actions";
import { Field, FormMessage, PasswordField, SubmitButton } from "./form-ui";

const initial: FormState = { status: "idle" };

/** Same-site path to return to after signing in (checked again on the server). */
function useNext() {
  const next = useSearchParams().get("next") ?? "";
  return next.startsWith("/") && !next.startsWith("//") ? next : "/akun";
}

function GoogleIcon() {
  return (
    <svg aria-hidden="true" className="h-5 w-5 shrink-0" viewBox="0 0 24 24">
      <path d="M21.6 12.2c0-.7-.1-1.4-.2-2H12v3.8h5.4a4.6 4.6 0 0 1-2 3v2.5h3.2c1.9-1.7 3-4.3 3-7.3Z" fill="#4285F4" />
      <path d="M12 22c2.7 0 5-.9 6.6-2.4l-3.2-2.5c-.9.6-2 1-3.4 1-2.6 0-4.8-1.8-5.6-4.1H3.1v2.6A10 10 0 0 0 12 22Z" fill="#34A853" />
      <path d="M6.4 14c-.2-.6-.3-1.3-.3-2s.1-1.4.3-2V7.4H3.1a10 10 0 0 0 0 9.2L6.4 14Z" fill="#FBBC05" />
      <path d="M12 5.9c1.5 0 2.8.5 3.8 1.5l2.9-2.9A10 10 0 0 0 3.1 7.4L6.4 10c.8-2.4 3-4.1 5.6-4.1Z" fill="#EA4335" />
    </svg>
  );
}

/** Other sign-in methods. Both answer 503 on the server until the owner sets them up. */
function OtherMethods() {
  const itemClassName =
    "flex min-h-12 w-full cursor-not-allowed items-center gap-3 rounded-full border border-line px-4 text-left text-sm font-semibold text-muted";
  return (
    <div className="mt-6">
      <p className="text-center text-xs font-medium uppercase tracking-wide text-muted">atau</p>
      <ul className="mt-3 space-y-2">
        <li>
          <button className={itemClassName} disabled type="button">
            <GoogleIcon />
            Masuk dengan Google
            <span className="ml-auto rounded-full bg-sand px-2 py-0.5 text-xs font-medium">Segera hadir</span>
          </button>
        </li>
        <li>
          <button className={itemClassName} disabled type="button">
            <WhatsAppIcon />
            Kode lewat WhatsApp
            <span className="ml-auto rounded-full bg-sand px-2 py-0.5 text-xs font-medium">Segera hadir</span>
          </button>
        </li>
      </ul>
    </div>
  );
}

export function LoginForm() {
  const [state, action] = useActionState(login, initial);
  const next = useNext();
  const cart = useCart();
  const justReset = useSearchParams().get("reset") === "1";

  return (
    <>
      {justReset && state.status === "idle" && (
        <div className="mb-4">
          <FormMessage message="Kata sandi berhasil diubah. Silakan masuk dengan kata sandi baru." status="success" />
        </div>
      )}
      <form action={action} className="space-y-4" noValidate>
        <input name="next" type="hidden" value={next} />
        {/* The guest cart moves into the account on sign-in. */}
        <input name="cart" type="hidden" value={JSON.stringify(cart)} />
        <FormMessage message={state.message} status={state.status} />
        <Field
          autoComplete="email"
          defaultValue={state.values?.email}
          error={state.fields?.email}
          inputMode="email"
          label="Email"
          name="email"
          required
          type="email"
        />
        <PasswordField autoComplete="current-password" error={state.fields?.password} label="Kata sandi" name="password" required />
        <div className="text-right">
          <Link className="text-sm font-semibold text-sage hover:text-brand-fg" href="/lupa-sandi">
            Lupa kata sandi?
          </Link>
        </div>
        <SubmitButton pendingText="Masuk…">Masuk</SubmitButton>
      </form>
      <OtherMethods />
      <p className="mt-6 text-center text-sm text-body">
        Belum punya akun?{" "}
        <Link className="font-semibold text-brand-fg hover:underline" href={`/daftar${next !== "/akun" ? `?next=${encodeURIComponent(next)}` : ""}`}>
          Daftar
        </Link>
      </p>
    </>
  );
}

export function RegisterForm() {
  const [state, action] = useActionState(register, initial);
  const cart = useCart();

  return (
    <>
      <form action={action} className="space-y-4" noValidate>
        <input name="cart" type="hidden" value={JSON.stringify(cart)} />
        <FormMessage message={state.message} status={state.status} />
        <Field autoComplete="name" defaultValue={state.values?.name} error={state.fields?.name} label="Nama" name="name" required />
        <Field
          autoComplete="email"
          defaultValue={state.values?.email}
          error={state.fields?.email}
          inputMode="email"
          label="Email"
          name="email"
          required
          type="email"
        />
        <PasswordField
          autoComplete="new-password"
          error={state.fields?.password}
          hint="Minimal 8 karakter."
          label="Kata sandi"
          minLength={8}
          name="password"
          required
        />
        <PasswordField
          autoComplete="new-password"
          error={state.fields?.password_confirmation}
          label="Ulangi kata sandi"
          name="password_confirmation"
          required
        />
        <SubmitButton pendingText="Membuat akun…">Daftar</SubmitButton>
        <p className="text-xs leading-5 text-muted">
          Kami mengirim email verifikasi ke alamatmu. Kamu tetap bisa memakai akun sebelum memverifikasinya.
        </p>
        <p className="text-xs leading-5 text-muted">
          Dengan mendaftar, kamu menyetujui{" "}
          <Link className="font-semibold text-brand-fg underline" href="/syarat-ketentuan">
            Syarat &amp; Ketentuan
          </Link>{" "}
          dan{" "}
          <Link className="font-semibold text-brand-fg underline" href="/kebijakan-privasi">
            Kebijakan Privasi
          </Link>
          .
        </p>
      </form>
      <p className="mt-6 text-center text-sm text-body">
        Sudah punya akun?{" "}
        <Link className="font-semibold text-brand-fg hover:underline" href="/masuk">
          Masuk
        </Link>
      </p>
    </>
  );
}

export function ForgotPasswordForm() {
  const [state, action] = useActionState(forgotPassword, initial);
  if (state.status === "success") {
    return (
      <div className="space-y-4">
        <FormMessage message={state.message} status="success" />
        <Link className="inline-flex text-sm font-semibold text-brand-fg hover:underline" href="/masuk">
          Kembali ke halaman masuk
        </Link>
      </div>
    );
  }
  return (
    <form action={action} className="space-y-4" noValidate>
      <FormMessage message={state.message} status={state.status} />
      <Field
        autoComplete="email"
        defaultValue={state.values?.email}
        error={state.fields?.email}
        inputMode="email"
        label="Email akun"
        name="email"
        required
        type="email"
      />
      <SubmitButton pendingText="Mengirim…">
        <MailIcon className="h-4 w-4" />
        Kirim tautan
      </SubmitButton>
    </form>
  );
}

export function ResetPasswordForm() {
  const [state, action] = useActionState(resetPassword, initial);
  const params = useSearchParams();
  const token = params.get("token") ?? "";
  const email = params.get("email") ?? "";

  if (!token || !email) {
    return (
      <div className="space-y-4">
        <FormMessage message="Tautan reset tidak lengkap. Minta tautan baru." status="error" />
        <Link className="inline-flex text-sm font-semibold text-brand-fg hover:underline" href="/lupa-sandi">
          Minta tautan baru
        </Link>
      </div>
    );
  }

  return (
    <form action={action} className="space-y-4" noValidate>
      <input name="token" type="hidden" value={token} />
      <input name="email" type="hidden" value={email} />
      <p className="text-sm text-body">
        Untuk akun <span className="font-semibold text-ink">{email}</span>
      </p>
      <FormMessage message={state.message} status={state.status} />
      <PasswordField autoComplete="new-password" error={state.fields?.password} hint="Minimal 8 karakter." label="Kata sandi baru" name="password" required />
      <PasswordField
        autoComplete="new-password"
        error={state.fields?.password_confirmation}
        label="Ulangi kata sandi baru"
        name="password_confirmation"
        required
      />
      <SubmitButton pendingText="Menyimpan…">Simpan kata sandi</SubmitButton>
      {state.status === "error" && state.message?.includes("Minta tautan baru") && (
        <Link className="inline-flex text-sm font-semibold text-brand-fg hover:underline" href="/lupa-sandi">
          Minta tautan baru
        </Link>
      )}
    </form>
  );
}

/** Runs the verification once with the link's four parameters, as they came. */
export function VerifyEmail() {
  const params = useSearchParams();
  const [state, setState] = useState<FormState | null>(null);
  const started = useRef(false);
  const link = {
    id: params.get("id") ?? "",
    hash: params.get("hash") ?? "",
    expires: params.get("expires") ?? "",
    signature: params.get("signature") ?? "",
  };
  const complete = Object.values(link).every(Boolean);

  useEffect(() => {
    if (!complete || started.current) return;
    started.current = true;
    verifyEmail(link).then(setState);
    // The link is read once on arrival.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [complete]);

  if (!complete) return <FormMessage message="Tautan verifikasi tidak lengkap. Minta kirim ulang dari halaman akun." status="error" />;
  if (!state) return <p className="text-sm text-muted" role="status">Memverifikasi email…</p>;

  return (
    <div className="space-y-4">
      {state.status === "success" ? (
        <p className="flex items-start gap-2 rounded-xl bg-success-tint px-3 py-2.5 text-sm text-success" role="status">
          <CheckIcon className="mt-0.5 h-4 w-4" />
          {state.message}
        </p>
      ) : (
        <FormMessage message={state.message} status="error" />
      )}
      <Link className="inline-flex min-h-11 items-center rounded-full bg-brand px-6 text-sm font-semibold text-white hover:bg-brand-strong" href="/akun">
        Ke halaman akun
      </Link>
    </div>
  );
}
