import { Suspense } from "react";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import Breadcrumb from "@/components/breadcrumb";
import { CheckIcon } from "@/components/icons";
import { customerApi, getCurrentAccount, getSessionToken, type CustomerAddress } from "@/lib/customer";
import { AddressBook, LogoutButton, PasswordSection, ProfileSection, ScrollToHash } from "./account-sections";

export const metadata: Metadata = { title: "Akun saya", robots: { index: false, follow: false } };

/** Reads the session, so it streams at request time inside <Suspense>. */
async function AccountContent({ searchParams }: { searchParams: Promise<{ baru?: string }> }) {
  const account = await getCurrentAccount();
  if (!account) redirect("/masuk?next=/akun");

  const token = await getSessionToken();
  const [addresses, { baru }] = await Promise.all([
    customerApi<CustomerAddress[]>("/addresses", { token }).then((result) => (result.ok ? result.data : [])),
    searchParams,
  ]);

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight text-ink sm:text-4xl">Halo, {account.name.split(" ")[0]}</h1>
          <p className="mt-2 text-base text-body">Atur profil, kata sandi, dan alamat antar.</p>
        </div>
        <LogoutButton />
      </div>

      {baru === "1" && (
        <p className="mt-6 flex items-start gap-2 rounded-2xl bg-success-tint px-4 py-3 text-sm text-success animate-toast-in" role="status">
          <CheckIcon className="mt-0.5 h-4 w-4" />
          Akunmu sudah dibuat. Keranjangmu sekarang tersimpan di akun.
          {account.email && !account.email_verified && " Cek email untuk memverifikasi alamatmu."}
        </p>
      )}

      <div className="mt-8 grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <div className="space-y-6">
          <ProfileSection account={account} />
          <PasswordSection hasPassword={account.has_password} />
        </div>
        <AddressBook addresses={addresses} />
      </div>
      <ScrollToHash />
    </>
  );
}

/** Same outline as AccountContent: greeting, then profile/password and addresses. */
function AccountSkeleton() {
  const block = "animate-pulse rounded bg-sand";
  const card = (rows: number) => (
    <div className="space-y-4 rounded-3xl border border-line bg-surface p-6">
      <div className={`h-5 w-1/3 ${block}`} />
      {Array.from({ length: rows }, (_, index) => (
        <div className={`h-11 w-full rounded-xl ${block}`} key={index} />
      ))}
    </div>
  );
  return (
    <div>
      <p className="sr-only" role="status">
        Memuat akun…
      </p>
      <div aria-hidden="true">
        <div className={`h-9 w-56 ${block}`} />
        <div className={`mt-3 h-5 w-72 max-w-full ${block}`} />
        <div className="mt-8 grid items-start gap-6 lg:grid-cols-2">
          <div className="space-y-6">
            {card(2)}
            {card(3)}
          </div>
          {card(4)}
        </div>
      </div>
    </div>
  );
}

export default function AccountPage({ searchParams }: PageProps<"/akun">) {
  return (
    <section className="bg-canvas px-4 py-8 sm:px-8 sm:py-12">
      <div className="mx-auto max-w-6xl">
        <Breadcrumb items={[{ label: "Beranda", href: "/" }, { label: "Akun saya" }]} />
        <div className="mt-4">
          <Suspense fallback={<AccountSkeleton />}>
            <AccountContent searchParams={searchParams as Promise<{ baru?: string }>} />
          </Suspense>
        </div>
      </div>
    </section>
  );
}
