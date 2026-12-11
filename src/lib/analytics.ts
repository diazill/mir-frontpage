// Custom analytics events. Page views are counted by the Umami script itself;
// these mark the shopping steps in between, so the dashboard can show how many
// visitors add to the cart but never send the order. Does nothing when
// analytics is off, blocked by the browser, or during server render.

type EventData = Record<string, string | number | boolean>;

type Umami = { track: (event: string, data?: EventData) => void };

export type AnalyticsEvent =
  | "tambah-keranjang"
  | "pesan-whatsapp"
  | "tanya-whatsapp"
  | "favorit"
  | "cari";

export function track(event: AnalyticsEvent, data?: EventData) {
  if (typeof window === "undefined") return;
  const umami = (window as Window & { umami?: Umami }).umami;
  try {
    umami?.track(event, data);
  } catch {
    // Analytics must never break the shop.
  }
}
