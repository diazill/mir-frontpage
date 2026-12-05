import type { Metadata } from "next";
import { ForgotPasswordForm } from "../akun/auth-forms";
import { AuthCard } from "../akun/form-ui";

export const metadata: Metadata = { title: "Lupa kata sandi", robots: { index: false, follow: false } };

export default function ForgotPasswordPage() {
  return (
    <AuthCard intro="Tulis email akunmu. Kami kirim tautan untuk membuat kata sandi baru." title="Lupa kata sandi">
      <ForgotPasswordForm />
    </AuthCard>
  );
}
