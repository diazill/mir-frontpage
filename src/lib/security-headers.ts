// HTTP security headers for every response, applied in next.config.ts.
//
// The CSP allows inline scripts on purpose. Pages are prerendered (Cache
// Components), so per-request nonces would make every page dynamic, and
// Next.js, the theme script and the JSON-LD blocks are all inline. The policy
// still blocks scripts from other origins, plugins, framing by other sites,
// <base> hijacking, and form posts to other origins.

type Options = {
  isDev: boolean;
  /** Public origin from SITE_URL; https turns on HSTS and upgrade-insecure-requests. */
  siteUrl: string;
  /** Extra origins for an analytics script (see analytics-config.ts). */
  analytics?: { scriptOrigin: string; connectOrigins: string[] } | null;
};

/** The map on /lokasi. */
const MAP_FRAME_ORIGIN = "https://www.openstreetmap.org";

export function contentSecurityPolicy({ isDev, siteUrl, analytics }: Options) {
  const https = siteUrl.startsWith("https://");
  const directives: [string, ...string[]][] = [
    ["default-src", "'self'"],
    // React needs eval in development only, for its error overlays.
    ["script-src", "'self'", "'unsafe-inline'", ...(isDev ? ["'unsafe-eval'"] : []), ...(analytics ? [analytics.scriptOrigin] : [])],
    ["style-src", "'self'", "'unsafe-inline'"],
    // Product photos and brand logos can come from any https host the
    // dashboard points to; only optimizable ones go through /_next/image.
    ["img-src", "'self'", "data:", "blob:", "https:"],
    ["font-src", "'self'"],
    ["connect-src", "'self'", ...(isDev ? ["ws:"] : []), ...(analytics?.connectOrigins ?? [])],
    ["frame-src", MAP_FRAME_ORIGIN],
    ["object-src", "'none'"],
    ["base-uri", "'self'"],
    ["form-action", "'self'"],
    ["frame-ancestors", "'none'"],
    ["manifest-src", "'self'"],
  ];
  if (https) directives.push(["upgrade-insecure-requests"]);
  return directives.map((parts) => parts.join(" ")).join("; ");
}

export function securityHeaders(options: Options) {
  const headers = [
    { key: "Content-Security-Policy", value: contentSecurityPolicy(options) },
    { key: "X-Content-Type-Options", value: "nosniff" },
    // Older browsers ignore frame-ancestors.
    { key: "X-Frame-Options", value: "DENY" },
    { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
    { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=(), usb=()" },
  ];
  // Only over https: browsers ignore HSTS on http, and a wrong value on the
  // real domain is hard to undo, so there is no `preload` or includeSubDomains
  // (other subdomains of the store's domain may not have https).
  if (options.siteUrl.startsWith("https://") && !options.isDev) {
    headers.push({ key: "Strict-Transport-Security", value: "max-age=31536000" });
  }
  return headers;
}
