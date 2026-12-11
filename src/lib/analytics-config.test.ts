import { describe, expect, it } from "vitest";
import { readAnalyticsConfig, UMAMI_CLOUD_HOST, UMAMI_CLOUD_SCRIPT } from "./analytics-config";

const ID = "94db1cb1-74f4-4a40-ad6c-962362670409";

describe("readAnalyticsConfig", () => {
  it("is off without a valid website id", () => {
    expect(readAnalyticsConfig({})).toBeNull();
    expect(readAnalyticsConfig({ NEXT_PUBLIC_UMAMI_WEBSITE_ID: "abc" })).toBeNull();
  });

  it("defaults to Umami Cloud", () => {
    expect(readAnalyticsConfig({ NEXT_PUBLIC_UMAMI_WEBSITE_ID: ID })).toEqual({
      websiteId: ID,
      scriptUrl: UMAMI_CLOUD_SCRIPT,
      hostUrl: null,
      scriptOrigin: "https://cloud.umami.is",
      connectOrigins: ["https://cloud.umami.is", UMAMI_CLOUD_HOST],
    });
  });

  it("sends a self-hosted Umami's events to its own origin", () => {
    const config = readAnalyticsConfig({
      NEXT_PUBLIC_UMAMI_WEBSITE_ID: ID,
      NEXT_PUBLIC_UMAMI_SCRIPT_URL: "https://stats.mir.example/script.js",
    });
    expect(config?.hostUrl).toBe("https://stats.mir.example");
    expect(config?.connectOrigins).toEqual(["https://stats.mir.example"]);
  });

  it("rejects a script served over plain http", () => {
    expect(
      readAnalyticsConfig({ NEXT_PUBLIC_UMAMI_WEBSITE_ID: ID, NEXT_PUBLIC_UMAMI_SCRIPT_URL: "http://evil.example/s.js" }),
    ).toBeNull();
  });
});
