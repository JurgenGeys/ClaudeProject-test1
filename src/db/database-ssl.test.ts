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

    it("refuses a repeated host parameter (the driver uses the last one)", () => {
      expect(() =>
        resolveDatabaseSsl("postgresql://u:p@127.0.0.1/db?host=127.0.0.1&host=db.example.com", {}),
      ).toThrow(/repeats the query parameter "host"/);
    });

    it.each(["sslmode", "ssl", "sslrootcert"])("refuses a repeated %s parameter", (key) => {
      expect(() => resolveDatabaseSsl(`${DIRECT}?${key}=require&${key}=disable`, {})).toThrow(
        /repeats the query parameter/,
      );
    });

    it("refuses a repeated parameter on a local URL too", () => {
      expect(() =>
        resolveDatabaseSsl("postgresql://u:p@127.0.0.1/db?sslmode=disable&sslmode=require", {}),
      ).toThrow(/repeats/);
    });

    it("treats an empty sslmode as absent, like the driver", () => {
      expect(() => resolveDatabaseSsl(`${DIRECT}?sslmode=&ssl=disable`, {})).toThrow(/without TLS/);
      expect(resolveDatabaseSsl(`${DIRECT}?sslmode=`, {})).toBe("require");
    });

    it("reads a percent-encoded host query parameter like the driver (decoded once)", () => {
      expect(
        resolveDatabaseSsl("postgresql://u:p@db.example.com/db?host=%6Cocalhost", {}),
      ).toBeUndefined();
      expect(resolveDatabaseSsl("postgresql://u:p@127.0.0.1/db?host=db%2Eexample.com", {})).toBe(
        "require",
      );
    });

    it("refuses a host query parameter without any host", () => {
      expect(() => resolveDatabaseSsl("postgresql://u:p@127.0.0.1/db?host=,", {})).toThrow(
        /does not contain a database host/,
      );
    });

    it("treats sslrootcert=system as full verification", () => {
      expect(resolveDatabaseSsl(`${DIRECT}?sslrootcert=system`, {})).toBe("verify-full");
      expect(resolveDatabaseSsl(`${DIRECT}?sslmode=require&sslrootcert=system`, {})).toBe(
        "verify-full",
      );
    });

    it("lets sslrootcert=system win over sslmode=disable, like the driver", () => {
      expect(resolveDatabaseSsl(`${DIRECT}?sslmode=disable&sslrootcert=system`, {})).toBe(
        "verify-full",
      );
    });

    it("keeps sslrootcert=system in the URL for drizzle-kit and sets verify-full", () => {
      const { url, ssl } = resolveDatabaseConnection(`${DIRECT}?sslrootcert=system`, {});
      expect(ssl).toBe("verify-full");
      const params = new URL(url).searchParams;
      expect(params.get("sslmode")).toBe("verify-full");
      expect(params.get("sslrootcert")).toBe("system");
    });

    it("refuses a #fragment after the host, so sslmode cannot end up behind it", () => {
      expect(() => resolveDatabaseSsl(`${DIRECT}#frag`, {})).toThrow(/#fragment/);
      expect(() => resolveDatabaseSsl(`${DIRECT}?sslmode=disable#x`, {})).toThrow(/#fragment/);
      expect(() => resolveDatabaseSsl("postgresql://u:p@127.0.0.1/db#sslmode=x", {})).toThrow(
        /#fragment/,
      );
    });

    it("accepts a # inside the password (the driver keeps it there)", () => {
      expect(resolveDatabaseSsl("postgresql://u:pa#ss@db.example.com:5432/db", {})).toBe("require");
    });

    it("shows no host when the URL is broken and the host is part of the credentials", () => {
      let message = "";
      try {
        // Unencoded "/" in the password: the driver reads "user:pa" as the host.
        resolveDatabaseSsl("postgresql://user:pa/ss@db.example.com/db?sslmode=disable", {});
      } catch (error) {
        message = (error as Error).message;
      }
      expect(message).toMatch(/without TLS/);
      expect(message).toContain("could not be read");
      expect(message).not.toContain("user");
      expect(message).not.toContain("pa/ss");
      expect(message).not.toContain("db.example.com");
    });

    it("shows no host when the host contains an @", () => {
      let message = "";
      try {
        resolveDatabaseSsl("postgresql://u:p@x@y%40z:1/db?sslmode=disable", { PGHOST: "" });
      } catch (error) {
        message = (error as Error).message;
      }
      expect(message).toMatch(/without TLS|could not be read/);
      expect(message).not.toContain("@");
    });

    it("still shows an IPv6 host normally", () => {
      expect(() =>
        resolveDatabaseSsl("postgresql://u:p@[2001:db8::1]:5432/db?sslmode=disable", {}),
      ).toThrow(/"2001:db8::1"/);
    });

    it.each([
      ["a tab in a parameter name", "?ho\tst=db.example.com"],
      ["a line feed in a parameter name", "?ho\nst=db.example.com"],
      ["a carriage return in a parameter name", "?ho\rst=db.example.com"],
      ["a tab in a parameter value", "?host=db.exam\tple.com"],
      ["a line feed in a parameter value", "?sslmode=dis\nable"],
      ["a carriage return in a parameter value", "?sslmode=dis\rable"],
      ["a tab next to a normal host parameter", "?host=127.0.0.1&ho\tst=db.example.com"],
    ])("refuses %s, also on a local URL", (_name, query) => {
      expect(() => resolveDatabaseSsl(`postgresql://u:p@127.0.0.1/db${query}`, {})).toThrow(
        /control character/,
      );
    });

    it.each(["\u0000", "\u001f", "\u007f"])("refuses the control character %j anywhere", (c) => {
      expect(() => resolveDatabaseSsl(`postgresql://u:p@db.exam${c}ple.com/db`, {})).toThrow(
        /control character/,
      );
      expect(() => resolveDatabaseSsl(`postgresql://u:p${c}@db.example.com/db`, {})).toThrow(
        /control character/,
      );
    });

    it("reads parameters through the same URL parser as the driver", () => {
      // A plus sign and percent escapes are decoded the same way by both.
      expect(resolveDatabaseSsl("postgresql://u:p@127.0.0.1/db?ho%73t=db.example.com", {})).toBe(
        "require",
      );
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
