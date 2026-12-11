import { Suspense } from "react";
import type { Metadata } from "next";
import { VerifyEmail } from "../auth-forms";
import { AuthCard, FormSkeleton } from "../form-ui";

export const metadata: Metadata = { title: "Verifikasi email", robots: { index: false, follow: false } };

export default function VerifyEmailPage() {
  return (
    <AuthCard title="Verifikasi email">
      <Suspense fallback={<FormSkeleton fields={0} />}>
        <VerifyEmail />
      </Suspense>
    </AuthCard>
  );
}
