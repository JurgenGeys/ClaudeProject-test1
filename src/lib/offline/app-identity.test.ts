import { readFileSync } from "node:fs";
import { join } from "node:path";

import { afterEach, describe, expect, it, vi } from "vitest";

import { APP_COLORS, getAppInitial, getAppName } from "./app-identity";

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("app name and icon letter", () => {
  it("are built from the company name", () => {
    vi.stubEnv("NEXT_PUBLIC_COMPANY_NAME", "  frisAir Koeltechniek ");
    expect(getAppName()).toBe("frisAir Koeltechniek Planning");
    expect(getAppInitial()).toBe("F");
  });

  it("work without a company name", () => {
    vi.stubEnv("NEXT_PUBLIC_COMPANY_NAME", "");
    expect(getAppName()).toBe("Planning");
    expect(getAppInitial()).toBe("P");
  });
});

describe("APP_COLORS", () => {
  const css = readFileSync(join(process.cwd(), "src/app/globals.css"), "utf8");
  const lightTheme = css.slice(css.indexOf(":root {"), css.indexOf(".dark {"));

  /** A gray `oklch(L 0 0)` as hex: linear light is L cubed, then the sRGB curve. */
  function tokenAsHex(token: string): string {
    const lightness = new RegExp(`--${token}: oklch\\(([\\d.]+) 0 0\\)`).exec(lightTheme)?.[1];
    const linear = Number(lightness) ** 3;
    const srgb = linear <= 0.0031308 ? 12.92 * linear : 1.055 * linear ** (1 / 2.4) - 0.055;
    const channel = Math.round(srgb * 255)
      .toString(16)
      .padStart(2, "0");
    return `#${channel.repeat(3)}`;
  }

  it.each([
    ["primary", APP_COLORS.primary],
    ["primary-foreground", APP_COLORS.primaryForeground],
    ["background", APP_COLORS.background],
  ])("equals the theme token --%s", (token, hex) => {
    expect(tokenAsHex(token)).toBe(hex);
  });
});
