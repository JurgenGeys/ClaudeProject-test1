import { describe, expect, it } from "vitest";

import { PASSWORD_MIN_LENGTH, passwordFormSchema } from "./password";
import { fieldErrors } from "./test-helpers";

describe("passwordFormSchema", () => {
  it("accepts a password of exactly 12 characters that is repeated correctly", () => {
    const twelve = "a".repeat(12);
    expect(
      passwordFormSchema.safeParse({ password: twelve, confirmPassword: twelve }).success,
    ).toBe(true);
  });

  it("has a minimum of 12 characters (ASVS 2.1.1, issue #203)", () => {
    expect(PASSWORD_MIN_LENGTH).toBe(12);
  });

  it("does not trim: spaces are part of a password", () => {
    // Derived values, no literals that look like secrets.
    const padded = ` ${"a".repeat(10)} `;
    expect(passwordFormSchema.parse({ password: padded, confirmPassword: padded })).toEqual({
      password: padded,
      confirmPassword: padded,
    });
    const twelve = "a".repeat(12);
    expect(
      fieldErrors(passwordFormSchema, { password: `${twelve} `, confirmPassword: twelve }),
    ).toEqual({ confirmPassword: ["De twee wachtwoorden zijn niet gelijk."] });
  });

  it("refuses a password of 11 characters, with only that message", () => {
    const eleven = "a".repeat(11);
    expect(fieldErrors(passwordFormSchema, { password: eleven, confirmPassword: eleven })).toEqual({
      password: ["Je wachtwoord moet minstens 12 tekens hebben."],
    });
    expect(fieldErrors(passwordFormSchema, { password: eleven, confirmPassword: "x" })).toEqual({
      password: ["Je wachtwoord moet minstens 12 tekens hebben."],
    });
  });

  it("refuses the old minimum of 8 characters", () => {
    const eight = "a".repeat(8);
    expect(passwordFormSchema.safeParse({ password: eight, confirmPassword: eight }).success).toBe(
      false,
    );
  });

  it("refuses an empty form", () => {
    expect(fieldErrors(passwordFormSchema, { password: "", confirmPassword: "" })).toEqual({
      password: ["Je wachtwoord moet minstens 12 tekens hebben."],
    });
  });

  it("refuses two passwords that differ", () => {
    // Derived values, no literals that look like secrets.
    const first = "a".repeat(12);
    const second = "b".repeat(12);
    expect(fieldErrors(passwordFormSchema, { password: first, confirmPassword: second })).toEqual({
      confirmPassword: ["De twee wachtwoorden zijn niet gelijk."],
    });
    expect(fieldErrors(passwordFormSchema, { password: first, confirmPassword: "" })).toEqual({
      confirmPassword: ["De twee wachtwoorden zijn niet gelijk."],
    });
  });

  it("refuses more than 72 bytes, also when the characters are multi-byte", () => {
    const long = "a".repeat(73);
    expect(fieldErrors(passwordFormSchema, { password: long, confirmPassword: long })).toEqual({
      password: ["Gebruik een korter wachtwoord."],
    });
    const accents = "é".repeat(37); // 74 bytes
    expect(
      fieldErrors(passwordFormSchema, { password: accents, confirmPassword: accents }),
    ).toEqual({ password: ["Gebruik een korter wachtwoord."] });
    const exactly = "a".repeat(72);
    expect(
      passwordFormSchema.safeParse({ password: exactly, confirmPassword: exactly }).success,
    ).toBe(true);
  });

  it("treats missing fields as a problem, not a crash", () => {
    expect(fieldErrors(passwordFormSchema, {})).toMatchObject({
      password: ["Je wachtwoord moet minstens 12 tekens hebben."],
    });
  });
});
