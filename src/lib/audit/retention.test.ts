import { describe, expect, it } from "vitest";

import {
  AUDIT_CLEANUP_INTERVAL_MS,
  AUDIT_DELETE_FLOOR_DAYS,
  AUDIT_RETENTION_MONTHS,
  isCleanupDue,
} from "./retention";

describe("retention of the audit log", () => {
  it("is 12 months (decision Jurgen, 16/12/2026)", () => {
    expect(AUDIT_RETENTION_MONTHS).toBe(12);
  });

  it("is longer than the floor that the database enforces, so the application never asks for more than allowed", () => {
    // The shortest 12 months is 365 days.
    expect(AUDIT_RETENTION_MONTHS * 28).toBeGreaterThan(AUDIT_DELETE_FLOOR_DAYS);
    expect(AUDIT_DELETE_FLOOR_DAYS).toBe(90);
  });

  it("cleans up at most once per hour per process", () => {
    const start = Date.UTC(2026, 11, 17, 10, 0, 0);
    expect(isCleanupDue(null, start)).toBe(true);
    expect(isCleanupDue(start, start + 1)).toBe(false);
    expect(isCleanupDue(start, start + AUDIT_CLEANUP_INTERVAL_MS - 1)).toBe(false);
    expect(isCleanupDue(start, start + AUDIT_CLEANUP_INTERVAL_MS)).toBe(true);
    expect(AUDIT_CLEANUP_INTERVAL_MS).toBe(3_600_000);
  });
});
