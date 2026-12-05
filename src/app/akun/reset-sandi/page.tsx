import { Suspense } from "react";
import type { Metadata } from "next";
import { ResetPasswordForm } from "../auth-forms";
import { AuthCard } from "../form-ui";

export const metadata: Metadata = { title: "Buat kata sandi baru", robots: { index: false, follow: false } };

export default function ResetPasswordPage() {
  return (
    <AuthCard title="Buat kata sandi baru">
      <Suspense fallback={<p className="text-sm text-muted">Memuat…</p>}>
        <ResetPasswordForm />
      </Suspense>
    </AuthCard>
  );
}
