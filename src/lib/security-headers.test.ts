import { describe, expect, it } from "vitest";
import { contentSecurityPolicy, securityHeaders } from "./security-headers";

const directive = (csp: string, name: string) =>
  csp.split("; ").find((part) => part.startsWith(`${name} `) || part === name);

describe("contentSecurityPolicy", () => {
  it("blocks framing, plugins and foreign form posts", () => {
    const csp = contentSecurityPolicy({ isDev: false, siteUrl: "https://mir.example" });
    expect(directive(csp, "frame-ancestors")).toBe("frame-ancestors 'none'");
    expect(directive(csp, "object-src")).toBe("object-src 'none'");
    expect(directive(csp, "form-action")).toBe("form-action 'self'");
    expect(directive(csp, "base-uri")).toBe("base-uri 'self'");
  });

  it("allows eval only in development", () => {
    expect(directive(contentSecurityPolicy({ isDev: true, siteUrl: "" }), "script-src")).toContain("'unsafe-eval'");
    expect(directive(contentSecurityPolicy({ isDev: false, siteUrl: "" }), "script-src")).not.toContain(
      "'unsafe-eval'",
    );
  });

  it("allows the store map on /lokasi", () => {
    const csp = contentSecurityPolicy({ isDev: false, siteUrl: "" });
    expect(directive(csp, "frame-src")).toBe("frame-src https://www.openstreetmap.org");
  });

  it("upgrades insecure requests only on an https site", () => {
    expect(contentSecurityPolicy({ isDev: false, siteUrl: "https://mir.example" })).toContain(
      "upgrade-insecure-requests",
    );
    expect(contentSecurityPolicy({ isDev: false, siteUrl: "http://localhost:3000" })).not.toContain(
      "upgrade-insecure-requests",
    );
  });

  it("adds the analytics origins when analytics is on", () => {
    const csp = contentSecurityPolicy({
      isDev: false,
      siteUrl: "",
      analytics: { scriptOrigin: "https://cloud.umami.is", connectOrigins: ["https://gateway.umami.is"] },
    });
    expect(directive(csp, "script-src")).toContain("https://cloud.umami.is");
    expect(directive(csp, "connect-src")).toBe("connect-src 'self' https://gateway.umami.is");
  });
});

describe("securityHeaders", () => {
  const keys = (headers: { key: string }[]) => headers.map((header) => header.key);

  it("sends HSTS only in production over https", () => {
    expect(keys(securityHeaders({ isDev: false, siteUrl: "https://mir.example" }))).toContain(
      "Strict-Transport-Security",
    );
    expect(keys(securityHeaders({ isDev: false, siteUrl: "http://localhost:3000" }))).not.toContain(
      "Strict-Transport-Security",
    );
    expect(keys(securityHeaders({ isDev: true, siteUrl: "https://mir.example" }))).not.toContain(
      "Strict-Transport-Security",
    );
  });

  it("always sends the basic hardening headers", () => {
    expect(keys(securityHeaders({ isDev: true, siteUrl: "" }))).toEqual(
      expect.arrayContaining([
        "Content-Security-Policy",
        "X-Content-Type-Options",
        "X-Frame-Options",
        "Referrer-Policy",
        "Permissions-Policy",
      ]),
    );
  });
});
