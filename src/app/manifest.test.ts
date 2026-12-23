import { afterEach, describe, expect, it, vi } from "vitest";

import { APP_ICON_SIZES } from "@/lib/offline/icons";

import { generateImageMetadata } from "./apple-icon";
import manifest from "./manifest";

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("web app manifest", () => {
  it("opens the tasks of the technician as an app of its own, under the company name", () => {
    vi.stubEnv("NEXT_PUBLIC_COMPANY_NAME", "FrisAir Koeltechniek");
    expect(manifest()).toMatchObject({
      name: "FrisAir Koeltechniek Planning",
      short_name: "FrisAir Koeltechniek Planning",
      start_url: "/my-tasks",
      scope: "/",
      display: "standalone",
    });
  });

  it("only names icons that are generated", () => {
    const generated = generateImageMetadata().map(({ id }) => `/apple-icon/${id}`);
    expect(generated).toHaveLength(APP_ICON_SIZES.length);
    for (const icon of manifest().icons ?? []) {
      expect(generated).toContain(icon.src);
    }
  });
});
