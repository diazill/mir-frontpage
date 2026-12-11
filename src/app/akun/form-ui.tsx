"use client";

import { useId, useState, type InputHTMLAttributes, type ReactNode } from "react";
import { useFormStatus } from "react-dom";
import { CheckIcon, EyeIcon, EyeOffIcon } from "@/components/icons";

export const inputClassName =
  "mt-1.5 h-11 w-full rounded-xl border bg-surface px-3 text-base text-ink outline-none transition-colors placeholder:text-muted focus-visible:border-sage sm:text-sm";

/** Labelled input with its error message underneath (linked for screen readers). */
export function Field({
  label,
  error,
  hint,
  optional,
  className = "",
  ...input
}: InputHTMLAttributes<HTMLInputElement> & {
  label: string;
  error?: string;
  hint?: ReactNode;
  optional?: boolean;
}) {
  const id = useId();
  const describedBy = [error ? `${id}-error` : null, hint ? `${id}-hint` : null].filter(Boolean).join(" ");
  return (
    <div>
      <label className="block text-sm font-semibold text-ink" htmlFor={id}>
        {label} {optional && <span className="font-normal text-muted">(opsional)</span>}
      </label>
      <input
        aria-describedby={describedBy || undefined}
        aria-invalid={error ? true : undefined}
        className={`${inputClassName} ${error ? "border-danger" : "border-line-strong"} ${className}`}
        id={id}
        {...input}
      />
      {hint && !error && (
        <p className="mt-1.5 text-xs text-muted" id={`${id}-hint`}>
          {hint}
        </p>
      )}
      {error && (
        <p className="mt-1.5 text-sm text-danger" id={`${id}-error`}>
          {error}
        </p>
      )}
    </div>
  );
}

/** Password input with a show/hide toggle. */
export function PasswordField(props: Omit<Parameters<typeof Field>[0], "type">) {
  const [visible, setVisible] = useState(false);
  return (
    <div className="relative">
      <Field {...props} className="pr-12" type={visible ? "text" : "password"} />
      <button
        aria-label={visible ? "Sembunyikan kata sandi" : "Tampilkan kata sandi"}
        aria-pressed={visible}
        className="absolute right-0 top-[1.625rem] flex h-11 w-11 items-center justify-center rounded-xl text-muted transition-colors hover:text-brand-fg"
        onClick={() => setVisible((value) => !value)}
        title={visible ? "Sembunyikan kata sandi" : "Tampilkan kata sandi"}
        type="button"
      >
        {visible ? <EyeOffIcon className="h-5 w-5" /> : <EyeIcon className="h-5 w-5" />}
      </button>
    </div>
  );
}

/** Submit button that disables itself and says so while the action runs. */
export function SubmitButton({ children, pendingText = "Memproses…" }: { children: ReactNode; pendingText?: string }) {
  const { pending } = useFormStatus();
  return (
    <button
      aria-disabled={pending}
      className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-full bg-brand px-6 text-sm font-semibold text-white transition-colors hover:bg-brand-strong aria-disabled:cursor-wait aria-disabled:opacity-70"
      disabled={pending}
      type="submit"
    >
      {pending ? pendingText : children}
    </button>
  );
}

/** Form-level message: an error (role=alert) or a success (role=status). */
export function FormMessage({ status, message }: { status?: string; message?: string | null }) {
  if (!message) return null;
  return status === "success" ? (
    <p className="flex items-start gap-2 rounded-xl bg-success-tint px-3 py-2.5 text-sm text-success animate-toast-in" role="status">
      <CheckIcon className="mt-0.5 h-4 w-4" />
      {message}
    </p>
  ) : (
    <p className="rounded-xl border border-danger/20 bg-danger-tint px-3 py-2.5 text-sm text-danger animate-toast-in" role="alert">
      {message}
    </p>
  );
}

/** Centered card for the sign-in, sign-up and password pages. */
export function AuthCard({ title, intro, children }: { title: string; intro?: ReactNode; children: ReactNode }) {
  return (
    <section className="bg-canvas px-4 py-10 sm:px-8 sm:py-16">
      <div className="mx-auto max-w-md rounded-3xl border border-line bg-surface p-6 sm:p-8">
        <h1 className="text-2xl font-semibold tracking-tight text-ink sm:text-3xl">{title}</h1>
        {intro && <div className="mt-2 text-sm leading-6 text-body">{intro}</div>}
        <div className="mt-6">{children}</div>
      </div>
    </section>
  );
}

/** Placeholder with the outline of a form: labelled fields, then the submit button. */
export function FormSkeleton({ fields = 2 }: { fields?: number }) {
  const block = "animate-pulse bg-sand";
  return (
    <div>
      <p className="sr-only" role="status">
        Memuat formulir…
      </p>
      <div aria-hidden="true" className="space-y-4">
        {Array.from({ length: fields }, (_, index) => (
          <div className="space-y-2" key={index}>
            <div className={`h-4 w-24 rounded ${block}`} />
            <div className={`h-12 w-full rounded-xl ${block}`} />
          </div>
        ))}
        <div className={`h-12 w-full rounded-full ${block}`} />
      </div>
    </div>
  );
}
