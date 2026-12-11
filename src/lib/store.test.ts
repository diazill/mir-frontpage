import { describe, expect, it } from "vitest";
import { FALLBACK_STORE } from "./site";
import { toStoreInfo } from "./store";

const week = (overrides: Record<number, object> = {}) =>
  [1, 2, 3, 4, 5, 6, 7].map((day) => ({
    day,
    opens_at: "08:00",
    closes_at: "16:00",
    is_closed: day === 7,
    ...overrides[day],
  }));

describe("toStoreInfo", () => {
  it("uses the API schedule when all seven days are readable", () => {
    const info = toStoreInfo({ schedule: week(), timezone: "Asia/Jakarta", status: { is_open: true } });
    expect(info.hoursSummary).toBe("Senin–Sabtu 08.00–16.00 WIB · Minggu tutup");
    expect(info.status).toEqual({ isOpen: true, closesAt: null, nextOpenAt: null });
  });

  it("falls back as a whole when a day is missing or invalid, and drops the API status", () => {
    const info = toStoreInfo({
      schedule: week({ 3: { opens_at: "17:00", closes_at: "09:00" } }),
      status: { is_open: true },
    });
    expect(info.hoursSummary).toBe("Senin–Sabtu 09.00–17.00 WIB · Minggu tutup");
    expect(info.status).toBeNull();
  });

  it("fills empty fields from the fallback store", () => {
    const info = toStoreInfo({ name: "  ", email: "", whatsapp: "62" });
    expect(info.name).toBe(FALLBACK_STORE.name);
    expect(info.email).toBe(FALLBACK_STORE.email);
    expect(info.whatsapp).toBe(FALLBACK_STORE.whatsapp);
  });

  it("keeps only well-formed closure dates", () => {
    const info = toStoreInfo({
      closures: [
        { date: "2026-12-25", reason: "Natal" },
        { date: "25-12-2026", reason: "salah format" },
        { reason: "tanpa tanggal" },
      ],
    });
    expect(info.closures).toEqual([{ date: "2026-12-25", reason: "Natal" }]);
  });
});
