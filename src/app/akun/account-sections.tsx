"use client";

import { useActionState, useEffect, useRef, useState, useTransition, type ReactNode } from "react";
import { stopCartSync } from "@/components/cart-sync";
import { CheckIcon, LockIcon, MailIcon, PinIcon, PlusIcon, TrashIcon, UserIcon } from "@/components/icons";
import { clearCart } from "@/lib/cart";
// Type-only imports: the server-only module is not bundled here.
import type { CustomerAccount, CustomerAddress } from "@/lib/customer";
import {
  deleteAddress,
  logout,
  resendVerification,
  saveAddress,
  setDefaultAddress,
  updateName,
  updatePassword,
  type FormState,
} from "./actions";
import { Field, FormMessage, inputClassName, PasswordField, SubmitButton } from "./form-ui";

const initial: FormState = { status: "idle" };

/** "6281234567890" -> "0812-3456-7890" for display. */
function displayPhone(phone: string) {
  const local = phone.replace(/^62/, "0");
  return local.replace(/(\d{4})(\d{4})(\d+)/, "$1-$2-$3");
}

function Section({ id, title, icon, children }: { id: string; title: string; icon: ReactNode; children: ReactNode }) {
  return (
    <section className="rounded-3xl border border-line bg-surface p-5 sm:p-6" id={id}>
      <h2 className="flex items-center gap-2 text-lg font-semibold text-ink">
        <span className="flex h-9 w-9 items-center justify-center rounded-full bg-brand-tint text-brand-fg">{icon}</span>
        {title}
      </h2>
      <div className="mt-5">{children}</div>
    </section>
  );
}

export function ProfileSection({ account }: { account: CustomerAccount }) {
  const [nameState, nameAction] = useActionState(updateName, initial);
  const [resendState, setResendState] = useState<FormState | null>(null);
  const [resending, startResend] = useTransition();

  return (
    <Section icon={<UserIcon className="h-5 w-5" />} id="profil" title="Profil">
      <form action={nameAction} className="space-y-3" noValidate>
        <FormMessage message={nameState.message} status={nameState.status} />
        <Field
          autoComplete="name"
          defaultValue={nameState.values?.name ?? account.name}
          error={nameState.fields?.name}
          label="Nama"
          name="name"
          required
        />
        <div className="sm:w-48">
          <SubmitButton pendingText="Menyimpan…">Simpan nama</SubmitButton>
        </div>
      </form>

      <dl className="mt-6 space-y-4 text-sm">
        <div>
          <dt className="font-semibold text-ink">Email</dt>
          <dd className="mt-1 flex flex-wrap items-center gap-2 text-body">
            {account.email ?? "Belum ada"}
            {account.email &&
              (account.email_verified ? (
                <span className="inline-flex items-center gap-1 rounded-full bg-success-tint px-2 py-0.5 text-xs font-semibold text-success">
                  <CheckIcon className="h-3.5 w-3.5" />
                  Terverifikasi
                </span>
              ) : (
                <span className="rounded-full bg-notice-tint px-2 py-0.5 text-xs font-semibold text-notice">
                  Belum diverifikasi
                </span>
              ))}
          </dd>
          {account.email && !account.email_verified && (
            <div className="mt-2 space-y-2">
              <button
                className="inline-flex min-h-11 items-center gap-2 rounded-full border border-line-strong px-4 text-sm font-semibold text-brand-fg hover:bg-brand-tint disabled:opacity-60"
                disabled={resending}
                onClick={() => startResend(async () => setResendState(await resendVerification()))}
                type="button"
              >
                <MailIcon className="h-4 w-4" />
                {resending ? "Mengirim…" : "Kirim ulang email verifikasi"}
              </button>
              {resendState && <FormMessage message={resendState.message} status={resendState.status} />}
            </div>
          )}
        </div>
        {account.phone && (
          <div>
            <dt className="font-semibold text-ink">Nomor HP</dt>
            <dd className="mt-1 text-body">{displayPhone(account.phone)}</dd>
          </div>
        )}
      </dl>
    </Section>
  );
}

export function PasswordSection({ hasPassword }: { hasPassword: boolean }) {
  const [state, action] = useActionState(updatePassword, initial);
  const formRef = useRef<HTMLFormElement>(null);

  // Clear the fields after a successful change.
  useEffect(() => {
    if (state.status === "success") formRef.current?.reset();
  }, [state]);

  return (
    <Section icon={<LockIcon className="h-5 w-5" />} id="keamanan" title={hasPassword ? "Ubah kata sandi" : "Buat kata sandi"}>
      <form action={action} className="space-y-4" noValidate ref={formRef}>
        <FormMessage message={state.message} status={state.status} />
        {hasPassword && (
          <PasswordField
            autoComplete="current-password"
            error={state.fields?.current_password}
            label="Kata sandi saat ini"
            name="current_password"
            required
          />
        )}
        <PasswordField autoComplete="new-password" error={state.fields?.password} hint="Minimal 8 karakter." label="Kata sandi baru" name="password" required />
        <PasswordField
          autoComplete="new-password"
          error={state.fields?.password_confirmation}
          label="Ulangi kata sandi baru"
          name="password_confirmation"
          required
        />
        <div className="sm:w-56">
          <SubmitButton pendingText="Menyimpan…">Simpan kata sandi</SubmitButton>
        </div>
      </form>
    </Section>
  );
}

function AddressForm({ address, onDone }: { address?: CustomerAddress; onDone: () => void }) {
  const [state, action] = useActionState(saveAddress, initial);
  const value = (name: keyof CustomerAddress) =>
    state.values?.[name] ?? (address?.[name] == null ? "" : String(address[name]));

  useEffect(() => {
    if (state.status === "success") onDone();
  }, [state, onDone]);

  return (
    <form action={action} className="space-y-4 rounded-2xl bg-canvas p-4 sm:p-5" noValidate>
      {address && <input name="id" type="hidden" value={address.id} />}
      <FormMessage message={state.status === "error" ? state.message : null} status="error" />
      <div className="grid gap-4 sm:grid-cols-2">
        <Field defaultValue={value("label")} error={state.fields?.label} label="Nama alamat" name="label" placeholder="Rumah, Kandang, Toko" required />
        <Field autoComplete="name" defaultValue={value("recipient_name")} error={state.fields?.recipient_name} label="Nama penerima" name="recipient_name" required />
      </div>
      <Field
        autoComplete="tel"
        defaultValue={value("phone") ? displayPhone(value("phone")) : ""}
        error={state.fields?.phone}
        inputMode="tel"
        label="Nomor HP penerima"
        name="phone"
        placeholder="0812 3456 7890"
        required
        type="tel"
      />
      <div>
        <label className="block text-sm font-semibold text-ink" htmlFor="address_line">
          Alamat lengkap
        </label>
        <textarea
          aria-invalid={state.fields?.address_line ? true : undefined}
          autoComplete="street-address"
          className={`${inputClassName} h-auto py-2 ${state.fields?.address_line ? "border-danger" : "border-line-strong"}`}
          defaultValue={value("address_line")}
          id="address_line"
          maxLength={500}
          name="address_line"
          placeholder="Jalan, nomor rumah, RT/RW, desa atau kelurahan"
          rows={3}
        />
        {state.fields?.address_line && <p className="mt-1.5 text-sm text-danger">{state.fields.address_line}</p>}
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field defaultValue={value("district")} error={state.fields?.district} label="Kecamatan" name="district" optional />
        <Field autoComplete="address-level2" defaultValue={value("city")} error={state.fields?.city} label="Kota/Kabupaten" name="city" required />
        <Field autoComplete="address-level1" defaultValue={value("province")} error={state.fields?.province} label="Provinsi" name="province" optional />
        <Field
          autoComplete="postal-code"
          defaultValue={value("postal_code")}
          error={state.fields?.postal_code}
          inputMode="numeric"
          label="Kode pos"
          maxLength={5}
          name="postal_code"
          optional
        />
      </div>
      <Field defaultValue={value("notes")} error={state.fields?.notes} label="Patokan" name="notes" optional placeholder="Pagar hijau, sebelah warung" />
      {!address?.is_default && (
        <label className="flex min-h-11 items-center gap-3 text-sm text-ink">
          <input className="h-5 w-5 accent-brand" name="is_default" type="checkbox" />
          Jadikan alamat utama
        </label>
      )}
      <div className="flex flex-wrap gap-3">
        <div className="w-full sm:w-48">
          <SubmitButton pendingText="Menyimpan…">{address ? "Simpan perubahan" : "Simpan alamat"}</SubmitButton>
        </div>
        <button className="min-h-12 rounded-full px-5 text-sm font-semibold text-sage hover:bg-surface hover:text-brand-fg" onClick={onDone} type="button">
          Batal
        </button>
      </div>
    </form>
  );
}

export function AddressBook({ addresses }: { addresses: CustomerAddress[] }) {
  const [editing, setEditing] = useState<number | "new" | null>(null);
  const [notice, setNotice] = useState<FormState | null>(null);
  const [pending, startTransition] = useTransition();
  const [confirmDelete, setConfirmDelete] = useState<CustomerAddress | null>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    if (confirmDelete) dialogRef.current?.showModal();
    else dialogRef.current?.close();
  }, [confirmDelete]);

  function run(task: () => Promise<FormState>) {
    startTransition(async () => setNotice(await task()));
  }

  return (
    <Section icon={<PinIcon className="h-5 w-5" />} id="alamat" title="Alamat antar">
      {notice && (
        <div className="mb-4">
          <FormMessage message={notice.message} status={notice.status} />
        </div>
      )}

      {addresses.length === 0 && editing !== "new" && (
        <p className="rounded-2xl bg-canvas px-4 py-6 text-center text-sm text-muted">
          Belum ada alamat. Simpan alamat supaya tidak perlu mengetik ulang saat pesan antar.
        </p>
      )}

      <ul className="space-y-3">
        {addresses.map((address) =>
          editing === address.id ? (
            <li key={address.id}>
              <AddressForm address={address} onDone={() => setEditing(null)} />
            </li>
          ) : (
            <li className={`rounded-2xl border p-4 ${address.is_default ? "border-brand/40 bg-brand-tint/40" : "border-line"}`} key={address.id}>
              <div className="flex flex-wrap items-center gap-2">
                <p className="font-semibold text-ink">{address.label}</p>
                {address.is_default && (
                  <span className="rounded-full bg-brand px-2 py-0.5 text-xs font-semibold text-white">Utama</span>
                )}
              </div>
              <p className="mt-1 text-sm text-ink-soft">
                {address.recipient_name} · {displayPhone(address.phone)}
              </p>
              <p className="mt-1 text-sm leading-6 text-body">
                {[address.address_line, address.district && `Kec. ${address.district}`, address.city, address.province, address.postal_code]
                  .filter(Boolean)
                  .join(", ")}
              </p>
              {address.notes && <p className="mt-1 text-sm text-muted">Patokan: {address.notes}</p>}
              <div className="mt-3 flex flex-wrap gap-2">
                <button
                  className="min-h-10 rounded-full border border-line-strong px-4 text-sm font-semibold text-ink-soft hover:bg-canvas"
                  onClick={() => {
                    setNotice(null);
                    setEditing(address.id);
                  }}
                  type="button"
                >
                  Ubah
                </button>
                {!address.is_default && (
                  <button
                    className="min-h-10 rounded-full border border-line-strong px-4 text-sm font-semibold text-brand-fg hover:bg-brand-tint disabled:opacity-60"
                    disabled={pending}
                    onClick={() => run(() => setDefaultAddress(address.id))}
                    type="button"
                  >
                    Jadikan utama
                  </button>
                )}
                <button
                  aria-label={`Hapus alamat ${address.label}`}
                  className="inline-flex min-h-10 items-center gap-1.5 rounded-full px-3 text-sm font-semibold text-danger hover:bg-danger-tint"
                  onClick={() => setConfirmDelete(address)}
                  type="button"
                >
                  <TrashIcon className="h-4 w-4" />
                  Hapus
                </button>
              </div>
            </li>
          ),
        )}
      </ul>

      {editing === "new" ? (
        <div className="mt-3">
          <AddressForm onDone={() => setEditing(null)} />
        </div>
      ) : (
        addresses.length < 10 && (
          <button
            className="mt-4 inline-flex min-h-11 items-center gap-2 rounded-full border border-dashed border-line-strong px-5 text-sm font-semibold text-brand-fg hover:bg-brand-tint"
            onClick={() => {
              setNotice(null);
              setEditing("new");
            }}
            type="button"
          >
            <PlusIcon className="h-4 w-4" />
            Tambah alamat
          </button>
        )
      )}

      <dialog
        aria-labelledby="hapus-alamat"
        className="m-auto w-[min(100%-2rem,24rem)] rounded-2xl bg-surface p-0 text-ink shadow-pop backdrop:bg-scrim/40 open:animate-dialog-in"
        onClose={() => setConfirmDelete(null)}
        ref={dialogRef}
      >
        <div className="p-6">
          <h3 className="text-lg font-semibold" id="hapus-alamat">
            Hapus alamat {confirmDelete?.label}?
          </h3>
          <p className="mt-1 text-sm text-body">Alamat ini tidak bisa dikembalikan setelah dihapus.</p>
          <div className="mt-6 flex gap-3">
            <button
              className="min-h-11 flex-1 rounded-full border border-line-strong text-sm font-semibold text-ink-soft hover:bg-canvas"
              onClick={() => setConfirmDelete(null)}
              type="button"
            >
              Batal
            </button>
            <button
              className="min-h-11 flex-1 rounded-full bg-danger text-sm font-semibold text-white hover:bg-danger/90"
              onClick={() => {
                const target = confirmDelete;
                setConfirmDelete(null);
                if (target) run(() => deleteAddress(target.id));
              }}
              type="button"
            >
              Hapus
            </button>
          </div>
        </div>
      </dialog>
    </Section>
  );
}

/** Signs out. The browser cart is cleared after sync stops, so the account keeps its cart. */
export function LogoutButton() {
  return (
    <form
      action={logout}
      onSubmit={() => {
        stopCartSync();
        clearCart();
      }}
    >
      <button
        className="inline-flex min-h-11 items-center rounded-full border border-line-strong px-5 text-sm font-semibold text-danger transition-colors hover:bg-danger-tint"
        type="submit"
      >
        Keluar
      </button>
    </form>
  );
}

/**
 * The account content streams in after the page shell, so a link such as
 * /akun#alamat can arrive before its section exists. Scroll once it does.
 */
export function ScrollToHash() {
  useEffect(() => {
    const id = decodeURIComponent(window.location.hash.slice(1));
    if (id) document.getElementById(id)?.scrollIntoView({ block: "start" });
  }, []);
  return null;
}
