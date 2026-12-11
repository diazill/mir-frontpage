import { describe, expect, it } from "vitest";
import {
  FALLBACK_STORE_INFO,
  formatClock,
  formatPhone,
  lowerFirst,
  openingHoursSpec,
  summarizeHours,
  timezoneLabel,
  validWhatsapp,
  whatsappHref,
  type StoreDay,
} from "./site";

describe("validWhatsapp", () => {
  it("accepts Indonesian numbers with country code, in any formatting", () => {
    expect(validWhatsapp("6285155428611")).toBe("6285155428611");
    expect(validWhatsapp("+62 851-5542-8611")).toBe("6285155428611");
  });

  it("rejects local, foreign, too short and empty values", () => {
    expect(validWhatsapp("085155428611")).toBeNull();
    expect(validWhatsapp("6512345678")).toBeNull();
    expect(validWhatsapp("62")).toBeNull();
    expect(validWhatsapp("")).toBeNull();
    expect(validWhatsapp(undefined)).toBeNull();
    expect(validWhatsapp(null)).toBeNull();
  });
});

describe("formatPhone", () => {
  it("groups digits for display", () => {
    expect(formatPhone("6285155428611")).toBe("+62 851-5542-8611");
  });
});

describe("formatClock and timezoneLabel", () => {
  it("writes Indonesian times with a dot", () => {
    expect(formatClock(540)).toBe("09.00");
    expect(formatClock(17 * 60 + 30)).toBe("17.30");
  });

  it("knows the Indonesian time zones", () => {
    expect(timezoneLabel("Asia/Jakarta")).toBe("WIB");
    expect(timezoneLabel("Asia/Makassar")).toBe("WITA");
    expect(timezoneLabel("Asia/Jayapura")).toBe("WIT");
    expect(timezoneLabel("Europe/Paris")).toBe("");
  });
});

describe("summarizeHours", () => {
  const open = (day: string, weekday: string, opensAt = 540, closesAt = 1020): StoreDay => ({ day, weekday, opensAt, closesAt });
  const closed = (day: string, weekday: string): StoreDay => ({ day, weekday, closed: true });

  it("groups consecutive days with the same hours", () => {
    const days = [
      open("Senin", "Monday"),
      open("Selasa", "Tuesday"),
      open("Rabu", "Wednesday"),
      open("Kamis", "Thursday"),
      open("Jumat", "Friday"),
      open("Sabtu", "Saturday", 540, 720),
      closed("Minggu", "Sunday"),
    ];
    expect(summarizeHours(days, "Asia/Jakarta")).toBe(
      "Senin–Jumat 09.00–17.00 WIB · Sabtu 09.00–12.00 WIB · Minggu tutup",
    );
  });

  it("matches the fallback store hours", () => {
    expect(FALLBACK_STORE_INFO.hoursSummary).toBe("Senin–Sabtu 09.00–17.00 WIB · Minggu tutup");
  });
});

describe("openingHoursSpec", () => {
  it("lists only open days, in schema.org time format", () => {
    const spec = openingHoursSpec([
      { day: "Senin", weekday: "Monday", opensAt: 540, closesAt: 1020 },
      { day: "Minggu", weekday: "Sunday", closed: true },
    ]);
    expect(spec).toEqual([
      { "@type": "OpeningHoursSpecification", dayOfWeek: "Monday", opens: "09:00", closes: "17:00" },
    ]);
  });
});

describe("whatsappHref and lowerFirst", () => {
  it("encodes the prefilled message", () => {
    expect(whatsappHref("6281234567890")).toBe("https://wa.me/6281234567890");
    expect(whatsappHref("6281234567890", "Halo MIR & tim?")).toBe(
      "https://wa.me/6281234567890?text=Halo%20MIR%20%26%20tim%3F",
    );
  });

  it("lowers only the first letter", () => {
    expect(lowerFirst("Sebelah Mr. Piss")).toBe("sebelah Mr. Piss");
  });
});
