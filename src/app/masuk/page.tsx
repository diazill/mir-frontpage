import { Suspense } from "react";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getSessionToken } from "@/lib/customer";
import { LoginForm } from "../akun/auth-forms";
import { AuthCard } from "../akun/form-ui";

export const metadata: Metadata = { title: "Masuk", robots: { index: false, follow: false } };

/** Already signed in: go straight to the account page. */
async function RedirectIfSignedIn() {
  if (await getSessionToken()) redirect("/akun");
  return null;
}

export default function LoginPage() {
  return (
    <AuthCard intro="Masuk untuk menyimpan keranjang dan alamat antar di akunmu." title="Masuk">
      <Suspense fallback={null}>
        <RedirectIfSignedIn />
      </Suspense>
      <Suspense fallback={<p className="text-sm text-muted">Memuat…</p>}>
        <LoginForm />
      </Suspense>
    </AuthCard>
  );
}
