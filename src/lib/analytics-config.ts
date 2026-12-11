// Optional visitor analytics with Umami (https://umami.is): no cookies, no
// personal data, so no consent banner is needed. Off unless
// NEXT_PUBLIC_UMAMI_WEBSITE_ID is set. Read by the root layout (to load the
// script) and by next.config.ts (to allow it in the Content Security Policy).

/** Umami Cloud's script; it sends events to UMAMI_CLOUD_HOST. */
export const UMAMI_CLOUD_SCRIPT = "https://cloud.umami.is/script.js";
export const UMAMI_CLOUD_HOST = "https://gateway.umami.is";

export type AnalyticsConfig = {
  websiteId: string;
  scriptUrl: string;
  /** Where the script sends events; null keeps the script's own default. */
  hostUrl: string | null;
  /** Origins the CSP must allow for the script and its requests. */
  scriptOrigin: string;
  connectOrigins: string[];
};

function httpsOrigin(value: string | undefined): string | null {
  if (!value?.trim()) return null;
  try {
    const url = new URL(value.trim());
    // Plain http is allowed only for a self-hosted Umami on this computer.
    if (url.protocol === "https:" || url.hostname === "localhost" || url.hostname === "127.0.0.1") return url.origin;
  } catch {}
  return null;
}

/**
 * Analytics settings from env values, or null when analytics is off or the
 * values are invalid. Takes `env` as a parameter so it can be tested.
 */
export function readAnalyticsConfig(env: Record<string, string | undefined>): AnalyticsConfig | null {
  const websiteId = env.NEXT_PUBLIC_UMAMI_WEBSITE_ID?.trim() ?? "";
  if (!/^[0-9a-f-]{36}$/i.test(websiteId)) return null;

  const scriptUrl = env.NEXT_PUBLIC_UMAMI_SCRIPT_URL?.trim() || UMAMI_CLOUD_SCRIPT;
  const scriptOrigin = httpsOrigin(scriptUrl);
  if (!scriptOrigin) return null;

  // A self-hosted Umami receives events at its own origin; Umami Cloud at its gateway.
  const hostUrl = httpsOrigin(env.NEXT_PUBLIC_UMAMI_HOST_URL) ?? (scriptUrl === UMAMI_CLOUD_SCRIPT ? null : scriptOrigin);
  const connectOrigins = [...new Set([scriptOrigin, hostUrl ?? UMAMI_CLOUD_HOST])];

  return { websiteId, scriptUrl, hostUrl, scriptOrigin, connectOrigins };
}

// NEXT_PUBLIC_* values must be read by their full name to be inlined.
export const analyticsConfig = readAnalyticsConfig({
  NEXT_PUBLIC_UMAMI_WEBSITE_ID: process.env.NEXT_PUBLIC_UMAMI_WEBSITE_ID,
  NEXT_PUBLIC_UMAMI_SCRIPT_URL: process.env.NEXT_PUBLIC_UMAMI_SCRIPT_URL,
  NEXT_PUBLIC_UMAMI_HOST_URL: process.env.NEXT_PUBLIC_UMAMI_HOST_URL,
});
