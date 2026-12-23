import { describe, expect, it } from "vitest";

import { SESSION_MAX_AGE_MS, isSessionTooOld, sessionExpiresAt } from "./session-age";

const SIGNED_IN = new Date("2026-12-01T08:00:00.000Z");
const at = (offsetMs: number) => new Date(SIGNED_IN.getTime() + offsetMs);

describe("isSessionTooOld", () => {
  it("is 7 days, counted from signing in", () => {
    expect(SESSION_MAX_AGE_MS).toBe(7 * 24 * 60 * 60 * 1000);
  });

  it("allows a session that was just created", () => {
    expect(isSessionTooOld(SIGNED_IN, SIGNED_IN)).toBe(false);
  });

  it("allows a session one millisecond before 7 days", () => {
    expect(isSessionTooOld(SIGNED_IN, at(SESSION_MAX_AGE_MS - 1))).toBe(false);
  });

  it("allows a session of exactly 7 days", () => {
    expect(isSessionTooOld(SIGNED_IN, at(SESSION_MAX_AGE_MS))).toBe(false);
  });

  it("refuses a session one millisecond after 7 days", () => {
    expect(isSessionTooOld(SIGNED_IN, at(SESSION_MAX_AGE_MS + 1))).toBe(true);
  });

  it("refuses a session of 30 days", () => {
    expect(isSessionTooOld(SIGNED_IN, at(30 * 24 * 60 * 60 * 1000))).toBe(true);
  });

  it("treats a sign-in time in the future (clock difference) as just signed in", () => {
    expect(isSessionTooOld(at(60_000), SIGNED_IN)).toBe(false);
  });

  it("refuses a session whose start is not a valid date", () => {
    expect(isSessionTooOld(new Date("not a date"), SIGNED_IN)).toBe(true);
  });
});

describe("sessionExpiresAt", () => {
  it("is the last moment that isSessionTooOld still allows", () => {
    const signedInAt = new Date("2026-11-20T06:00:00Z");
    const expiresAt = sessionExpiresAt(signedInAt);
    expect(isSessionTooOld(signedInAt, expiresAt)).toBe(false);
    expect(isSessionTooOld(signedInAt, new Date(expiresAt.getTime() + 1))).toBe(true);
  });
});
