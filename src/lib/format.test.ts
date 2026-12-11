import { describe, expect, it } from "vitest";
import { formatPrice, formatWeight } from "./format";

describe("formatPrice", () => {
  it("formats rupiah without decimals", () => {
    expect(formatPrice(15000)).toMatch(/^Rp\s?15\.000$/);
    expect(formatPrice(1250500)).toMatch(/^Rp\s?1\.250\.500$/);
  });
});

describe("formatWeight", () => {
  it("uses grams below one kilo", () => {
    expect(formatWeight(500)).toBe("500 gr");
  });

  it("uses kilos with an Indonesian decimal comma", () => {
    expect(formatWeight(1000)).toBe("1 kg");
    expect(formatWeight(1500)).toBe("1,5 kg");
    expect(formatWeight(25000)).toBe("25 kg");
  });
});
