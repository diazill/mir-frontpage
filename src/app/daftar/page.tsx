import { Suspense } from "react";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getSessionToken } from "@/lib/customer";
import { RegisterForm } from "../akun/auth-forms";
import { AuthCard } from "../akun/form-ui";

export const metadata: Metadata = { title: "Daftar", robots: { index: false, follow: false } };

async function RedirectIfSignedIn() {
  if (await getSessionToken()) redirect("/akun");
  return null;
}

export default function RegisterPage() {
  return (
    <AuthCard intro="Buat akun supaya keranjang dan alamat antar tersimpan, di HP maupun komputer." title="Daftar akun">
      <Suspense fallback={null}>
        <RedirectIfSignedIn />
      </Suspense>
      <Suspense fallback={<p className="text-sm text-muted">Memuat…</p>}>
        <RegisterForm />
      </Suspense>
    </AuthCard>
  );
}
