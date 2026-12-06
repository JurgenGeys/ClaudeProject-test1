import { describe, expect, it } from "vitest";

import { resolveDatabaseConnection, resolveDatabaseSsl } from "./database-ssl";

const SESSION_POOLER =
  "postgresql://postgres.abcdefgh:secret@aws-0-eu-central-1.pooler.supabase.com:5432/postgres";
const TRANSACTION_POOLER =
  "postgresql://postgres.abcdefgh:secret@aws-0-eu-central-1.pooler.supabase.com:6543/postgres";
const DIRECT = "postgresql://postgres:secret@db.abcdefgh.supabase.co:5432/postgres";

describe("resolveDatabaseSsl", () => {
  describe("local databases", () => {
    it.each([
      "postgresql://postgres:postgres@127.0.0.1:54322/postgres",
      "postgresql://postgres:postgres@localhost:54322/postgres",
      "postgresql://postgres:postgres@[::1]:54322/postgres",
      "postgres://postgres:postgres@LOCALHOST/postgres",
    ])("leaves %s alone", (url) => {
      expect(resolveDatabaseSsl(url, {})).toBeUndefined();
    });

    it("leaves a local database alone even with sslmode=disable", () => {
      expect(
        resolveDatabaseSsl("postgresql://u:p@127.0.0.1:54322/postgres?sslmode=disable", {}),
      ).toBeUndefined();
    });

    it("treats a unix socket as local", () => {
      expect(resolveDatabaseSsl("postgresql://u:p@/postgres?host=/var/run/postgresql", {})).toBe(
        undefined,
      );
    });

    it("treats a URL without host as local (PGHOST unset)", () => {
      expect(resolveDatabaseSsl("postgresql:///postgres", {})).toBeUndefined();
    });

    it("uses PGHOST when the URL has no host", () => {
      expect(resolveDatabaseSsl("postgresql:///postgres", { PGHOST: "db.example.com" })).toBe(
        "require",
      );
    });
  });

  describe("external databases", () => {
    it.each([
      ["session pooler", SESSION_POOLER],
      ["transaction pooler", TRANSACTION_POOLER],
      ["direct connection", DIRECT],
    ])("enforces require on the %s", (_name, url) => {
      expect(resolveDatabaseSsl(url, {})).toBe("require");
    });

    it("enforces require when sslmode is explicitly require", () => {
      expect(resolveDatabaseSsl(`${SESSION_POOLER}?sslmode=require`, {})).toBe("require");
    });

    it.each(["verify-full", "verify-ca", "VERIFY-FULL"])(
      "maps sslmode=%s to full verification",
      (mode) => {
        expect(resolveDatabaseSsl(`${TRANSACTION_POOLER}?sslmode=${mode}`, {})).toBe("verify-full");
      },
    );

    it("accepts the driver spelling ssl=true as verification", () => {
      expect(resolveDatabaseSsl(`${DIRECT}?ssl=true`, {})).toBe("verify-full");
    });

    it.each(["disable", "allow", "prefer"])("refuses sslmode=%s", (mode) => {
      expect(() => resolveDatabaseSsl(`${SESSION_POOLER}?sslmode=${mode}`, {})).toThrow(
        /without TLS/,
      );
    });

    it("refuses ssl=false", () => {
      expect(() => resolveDatabaseSsl(`${DIRECT}?ssl=false`, {})).toThrow(/without TLS/);
    });

    it("refuses an unknown sslmode", () => {
      expect(() => resolveDatabaseSsl(`${DIRECT}?sslmode=banaan`, {})).toThrow(/Unknown sslmode/);
    });

    it("refuses PGSSLMODE=disable when the URL says nothing", () => {
      expect(() => resolveDatabaseSsl(DIRECT, { PGSSLMODE: "disable" })).toThrow(/without TLS/);
    });

    it("lets the URL win over PGSSLMODE", () => {
      expect(resolveDatabaseSsl(`${DIRECT}?sslmode=require`, { PGSSLMODE: "disable" })).toBe(
        "require",
      );
    });

    it("is not fooled by a host query parameter that points elsewhere", () => {
      expect(
        resolveDatabaseSsl("postgresql://u:p@127.0.0.1/postgres?host=db.example.com", {}),
      ).toBe("require");
    });

    it("is not local when one of several hosts is external", () => {
      expect(
        resolveDatabaseSsl("postgresql://u:p@127.0.0.1:5432,db.example.com:5432/postgres", {}),
      ).toBe("require");
    });

    it("is not fooled by a local-looking user name or password", () => {
      expect(
        resolveDatabaseSsl("postgresql://localhost:127.0.0.1@db.example.com/postgres", {}),
      ).toBe("require");
    });

    it("never puts the password or the full URL in the error", () => {
      let message = "";
      try {
        resolveDatabaseSsl(`${SESSION_POOLER}?sslmode=disable`, {});
      } catch (error) {
        message = (error as Error).message;
      }
      expect(message).toContain("aws-0-eu-central-1.pooler.supabase.com");
      expect(message).not.toContain("secret");
    });
  });

  it("rejects something that is not a PostgreSQL URL", () => {
    expect(() => resolveDatabaseSsl("geen url", {})).toThrow(/not a valid PostgreSQL/);
    expect(() => resolveDatabaseSsl("https://example.com", {})).toThrow(/not a valid PostgreSQL/);
  });
});

describe("resolveDatabaseConnection", () => {
  it("returns a local URL unchanged", () => {
    const url = "postgresql://postgres:postgres@127.0.0.1:54322/postgres";
    expect(resolveDatabaseConnection(url, {})).toEqual({ url, ssl: undefined });
  });

  it("adds sslmode=require to an external URL (for drizzle-kit)", () => {
    expect(resolveDatabaseConnection(SESSION_POOLER, {})).toEqual({
      url: `${SESSION_POOLER}?sslmode=require`,
      ssl: "require",
    });
  });

  it("keeps other parameters and replaces ssl and sslmode", () => {
    const { url, ssl } = resolveDatabaseConnection(
      `${DIRECT}?connect_timeout=5&ssl=true&sslmode=verify-ca`,
      {},
    );
    expect(ssl).toBe("verify-full");
    const params = new URL(url).searchParams;
    expect(params.get("sslmode")).toBe("verify-full");
    expect(params.get("ssl")).toBeNull();
    expect(params.get("connect_timeout")).toBe("5");
  });

  it("does not touch the user name or password", () => {
    const { url } = resolveDatabaseConnection(TRANSACTION_POOLER, {});
    expect(url.startsWith("postgresql://postgres.abcdefgh:secret@aws-0-eu-central-1")).toBe(true);
  });

  it("throws for an external URL with TLS switched off", () => {
    expect(() => resolveDatabaseConnection(`${DIRECT}?sslmode=disable`, {})).toThrow(/without TLS/);
  });
});
