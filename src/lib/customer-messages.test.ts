import { describe, expect, it } from "vitest";
import type { ApiError } from "./customer";
import { describeError } from "./customer-messages";

const apiError = (overrides: Partial<ApiError>): ApiError => ({
  status: 422,
  code: "VALIDASI_GAGAL",
  message: "The given data was invalid.",
  fields: {},
  details: {},
  ...overrides,
});

describe("describeError", () => {
  it("replaces the API's English field errors with Indonesian ones", () => {
    const result = describeError(apiError({ fields: { name: ["too short"], email: ["invalid"] } }));
    expect(result.message).toBeNull();
    expect(result.fields.name).toBe("Tulis nama minimal 2 huruf.");
    expect(result.fields.email).toMatch(/email/);
  });

  it("shows the password confirmation error under the password field", () => {
    const result = describeError(apiError({ fields: { password_confirmation: ["mismatch"] } }));
    expect(Object.keys(result.fields)).toEqual(["password"]);
  });

  it("uses a generic text for unknown fields", () => {
    expect(describeError(apiError({ fields: { unknown_field: ["x"] } })).fields.unknown_field).toBe(
      "Isian ini belum benar.",
    );
  });

  it("maps business error codes", () => {
    expect(describeError(apiError({ status: 401, code: "KREDENSIAL_SALAH" })).message).toBe(
      "Email atau kata sandi salah.",
    );
    expect(describeError(apiError({ status: 429, code: "TERLALU_BANYAK_PERMINTAAN" })).message).toMatch(/Tunggu/);
  });

  it("treats other 401s as an expired session", () => {
    expect(describeError(apiError({ status: 401, code: "TIDAK_TEROTENTIKASI" })).message).toMatch(/Sesi masuk/);
  });

  it("never shows raw server errors", () => {
    const result = describeError(apiError({ status: 500, code: "HTTP_500", message: "SQLSTATE[42P01] ..." }));
    expect(result.message).not.toMatch(/SQLSTATE/);
    expect(describeError(apiError({ status: 0, code: "TIDAK_TERHUBUNG" })).message).toMatch(/tidak bisa dihubungi/);
  });
});
