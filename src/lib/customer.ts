import "server-only";
import { cookies, headers } from "next/headers";

// Customer accounts (`/customer/*` in the Laravel API). Everything here runs on
// the Next.js server: the token lives in an httpOnly cookie and never reaches
// browser JavaScript.

export const SESSION_COOKIE = "mir_session";
/**
 * Readable "signed in" marker next to the httpOnly token. It holds no secret;
 * it lets the static header show "Akun" without reading cookies on the server
 * (which would make every page dynamic).
 */
export const SIGNED_IN_COOKIE = "mir_signed_in";
/** The account's name, readable by the header's account menu. Not a secret. */
export const NAME_COOKIE = "mir_name";

export type CustomerAccount = {
  id: number;
  name: string;
  email: string | null;
  email_verified: boolean;
  phone: string | null;
  phone_verified: boolean;
  has_password: boolean;
  google_linked: boolean;
  is_member: boolean;
  created_at: string | null;
};

export type CustomerAddress = {
  id: number;
  label: string;
  recipient_name: string;
  phone: string;
  address_line: string;
  district: string | null;
  city: string;
  province: string | null;
  postal_code: string | null;
  notes: string | null;
  latitude: number | null;
  longitude: number | null;
  is_default: boolean;
};

export type ApiError = {
  status: number;
  code: string;
  message: string;
  /** Field name -> messages, for VALIDASI_GAGAL. */
  fields: Record<string, string[]>;
  details: Record<string, unknown>;
};

export type ApiResult<T> = { ok: true; status: number; data: T } | { ok: false; error: ApiError };

function apiBaseUrl() {
  return process.env.LARAVEL_API_URL?.replace(/\/+$/, "") ?? "";
}

/** The visitor's own IP as nginx passes it on, so Laravel rate-limits per person. */
async function clientIp() {
  const list = await headers();
  return list.get("x-real-ip") ?? list.get("x-forwarded-for")?.split(",")[0]?.trim() ?? null;
}

/**
 * Calls a `/customer/*` endpoint. Never throws: network failures and API
 * errors both come back as `{ ok: false, error }`.
 */
export async function customerApi<T>(
  path: string,
  { method = "GET", body, token }: { method?: string; body?: unknown; token?: string | null } = {},
): Promise<ApiResult<T>> {
  const requestHeaders: Record<string, string> = { Accept: "application/json" };
  if (body !== undefined) requestHeaders["Content-Type"] = "application/json";
  if (token) requestHeaders.Authorization = `Bearer ${token}`;

  // The client IP is only trusted by Laravel together with the storefront key.
  const key = process.env.STOREFRONT_API_KEY?.trim();
  if (key) {
    requestHeaders["X-Storefront-Key"] = key;
    const ip = await clientIp();
    if (ip) requestHeaders["X-Client-IP"] = ip;
  }

  let response: Response;
  try {
    response = await fetch(`${apiBaseUrl()}/customer${path}`, {
      method,
      headers: requestHeaders,
      body: body === undefined ? undefined : JSON.stringify(body),
      cache: "no-store",
    });
  } catch (error) {
    console.error(`Customer API unreachable (${method} ${path}).`, error);
    return {
      ok: false,
      error: { status: 0, code: "TIDAK_TERHUBUNG", message: "Server sedang tidak bisa dihubungi.", fields: {}, details: {} },
    };
  }

  const payload = (await response.json().catch(() => null)) as Record<string, unknown> | null;
  if (response.ok) return { ok: true, status: response.status, data: (payload?.data ?? payload) as T };

  return {
    ok: false,
    error: {
      status: response.status,
      code: typeof payload?.code === "string" ? payload.code : `HTTP_${response.status}`,
      message: typeof payload?.message === "string" ? payload.message : "Permintaan gagal.",
      fields: (payload?.errors as Record<string, string[]>) ?? {},
      details: (payload?.details as Record<string, unknown>) ?? {},
    },
  };
}

export async function getSessionToken() {
  return (await cookies()).get(SESSION_COOKIE)?.value ?? null;
}

const THIRTY_DAYS = 30 * 24 * 60 * 60 * 1000;

function cookieOptions(expires: Date) {
  return { secure: process.env.NODE_ENV === "production", sameSite: "lax" as const, path: "/", expires };
}

/** Only callable from a Server Function or Route Handler. */
export async function setSession(token: string, expiresAt: string | null, name: string) {
  const expires = expiresAt ? new Date(expiresAt) : new Date(Date.now() + THIRTY_DAYS);
  const store = await cookies();
  store.set(SESSION_COOKIE, token, { ...cookieOptions(expires), httpOnly: true });
  store.set(SIGNED_IN_COOKIE, "1", { ...cookieOptions(expires), httpOnly: false });
  await setDisplayName(name, expires);
}

/** Only callable from a Server Function or Route Handler. */
export async function setDisplayName(name: string, expires = new Date(Date.now() + THIRTY_DAYS)) {
  const store = await cookies();
  store.set(NAME_COOKIE, name.trim().slice(0, 60), { ...cookieOptions(expires), httpOnly: false });
}

/** Only callable from a Server Function or Route Handler. */
export async function clearSession() {
  const store = await cookies();
  store.delete(SESSION_COOKIE);
  store.delete(SIGNED_IN_COOKIE);
  store.delete(NAME_COOKIE);
}

/**
 * The signed-in account, or null when there is no valid session. Reads a
 * cookie, so callers must sit inside <Suspense> (Cache Components).
 */
export async function getCurrentAccount(): Promise<CustomerAccount | null> {
  const token = await getSessionToken();
  if (!token) return null;
  const result = await customerApi<CustomerAccount>("/me", { token });
  return result.ok ? result.data : null;
}
