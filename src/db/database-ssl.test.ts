import { X509Certificate } from "node:crypto";

import { describe, expect, it } from "vitest";

import {
  databaseTlsOptions,
  explainDatabaseTlsError,
  resolveDatabaseConnection,
  resolveDatabaseCredentials,
  resolveDatabaseSsl,
} from "./database-ssl";
import { SUPABASE_ROOT_CA_2021 } from "./supabase-ca";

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
        "verify-full",
      );
    });
  });

  describe("external databases", () => {
    it.each([
      ["session pooler", SESSION_POOLER],
      ["transaction pooler", TRANSACTION_POOLER],
      ["direct connection", DIRECT],
    ])("enforces verify-full on the %s", (_name, url) => {
      expect(resolveDatabaseSsl(url, {})).toBe("verify-full");
    });

    it("enforces verify-full (not just encryption) when sslmode is explicitly require", () => {
      expect(resolveDatabaseSsl(`${SESSION_POOLER}?sslmode=require`, {})).toBe("verify-full");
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
        "verify-full",
      );
    });

    it("is not fooled by a host query parameter that points elsewhere", () => {
      expect(
        resolveDatabaseSsl("postgresql://u:p@127.0.0.1/postgres?host=db.example.com", {}),
      ).toBe("verify-full");
    });

    it("is not local when one of several hosts is external", () => {
      expect(
        resolveDatabaseSsl("postgresql://u:p@127.0.0.1:5432,db.example.com:5432/postgres", {}),
      ).toBe("verify-full");
    });

    it("is not fooled by a local-looking user name or password", () => {
      expect(
        resolveDatabaseSsl("postgresql://localhost:127.0.0.1@db.example.com/postgres", {}),
      ).toBe("verify-full");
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
      expect(resolveDatabaseSsl(`${DIRECT}?sslmode=`, {})).toBe("verify-full");
    });

    it("reads a percent-encoded host query parameter like the driver (decoded once)", () => {
      expect(
        resolveDatabaseSsl("postgresql://u:p@db.example.com/db?host=%6Cocalhost", {}),
      ).toBeUndefined();
      expect(resolveDatabaseSsl("postgresql://u:p@127.0.0.1/db?host=db%2Eexample.com", {})).toBe(
        "verify-full",
      );
    });

    it("refuses a host query parameter without any host", () => {
      expect(() => resolveDatabaseSsl("postgresql://u:p@127.0.0.1/db?host=,", {})).toThrow(
        /does not contain a database host/,
      );
    });

    it.each(["system", "/tmp/ca.crt", "./other.crt"])(
      "refuses sslrootcert=%s: the built-in CA cannot be replaced",
      (value) => {
        expect(() => resolveDatabaseSsl(`${DIRECT}?sslrootcert=${value}`, {})).toThrow(
          /sslrootcert/,
        );
        expect(() =>
          resolveDatabaseSsl(`${DIRECT}?sslmode=verify-full&sslrootcert=${value}`, {}),
        ).toThrow(/built in/);
      },
    );

    it("lets a local database keep sslrootcert (nothing is forced there)", () => {
      expect(
        resolveDatabaseSsl("postgresql://u:p@127.0.0.1/db?sslrootcert=/tmp/x.crt", {}),
      ).toBeUndefined();
    });

    it("refuses a #fragment after the host, so sslmode cannot end up behind it", () => {
      expect(() => resolveDatabaseSsl(`${DIRECT}#frag`, {})).toThrow(/#fragment/);
      expect(() => resolveDatabaseSsl(`${DIRECT}?sslmode=disable#x`, {})).toThrow(/#fragment/);
      expect(() => resolveDatabaseSsl("postgresql://u:p@127.0.0.1/db#sslmode=x", {})).toThrow(
        /#fragment/,
      );
    });

    it("accepts a # inside the password (the driver keeps it there)", () => {
      expect(resolveDatabaseSsl("postgresql://u:pa#ss@db.example.com:5432/db", {})).toBe(
        "verify-full",
      );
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
        "verify-full",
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
  it("returns a local URL unchanged, without TLS options", () => {
    const url = "postgresql://postgres:postgres@127.0.0.1:54322/postgres";
    expect(resolveDatabaseConnection(url, {})).toEqual({ url, ssl: undefined });
  });

  it.each([
    ["session pooler", SESSION_POOLER],
    ["transaction pooler", TRANSACTION_POOLER],
    ["direct connection", DIRECT],
  ])("hands the built-in CA with rejectUnauthorized to the %s", (_name, url) => {
    const { ssl } = resolveDatabaseConnection(url, {});
    expect(ssl).toEqual({ ca: SUPABASE_ROOT_CA_2021, rejectUnauthorized: true });
  });

  it("does not override the server name check", () => {
    const { ssl } = resolveDatabaseConnection(SESSION_POOLER, {});
    expect(ssl).not.toHaveProperty("checkServerIdentity");
    expect(ssl).not.toHaveProperty("servername");
  });

  it("adds sslmode=verify-full to an external URL as a second line of defence", () => {
    expect(resolveDatabaseConnection(SESSION_POOLER, {}).url).toBe(
      `${SESSION_POOLER}?sslmode=verify-full`,
    );
  });

  it("keeps other parameters and replaces ssl and sslmode", () => {
    const { url, ssl } = resolveDatabaseConnection(
      `${DIRECT}?connect_timeout=5&ssl=true&sslmode=require`,
      {},
    );
    expect(ssl?.rejectUnauthorized).toBe(true);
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

describe("resolveDatabaseCredentials (drizzle-kit)", () => {
  it("passes a local URL on unchanged", () => {
    const url = "postgresql://postgres:postgres@127.0.0.1:54322/postgres";
    expect(resolveDatabaseCredentials(url, {})).toEqual({ url });
  });

  it("splits a pooler URL and adds the verified TLS options", () => {
    expect(resolveDatabaseCredentials(TRANSACTION_POOLER, {})).toEqual({
      host: "aws-0-eu-central-1.pooler.supabase.com",
      port: 6543,
      user: "postgres.abcdefgh",
      password: "secret",
      database: "postgres",
      ssl: { ca: SUPABASE_ROOT_CA_2021, rejectUnauthorized: true },
    });
  });

  it("decodes a percent-encoded password and defaults the port", () => {
    const credentials = resolveDatabaseCredentials(
      "postgresql://postgres.abcdefgh:p%40ss%2Fw%23rd@aws-0-eu-central-1.pooler.supabase.com/postgres",
      {},
    );
    expect(credentials).toMatchObject({ password: "p@ss/w#rd", port: 5432 });
  });

  it("refuses TLS switched off, like the other callers", () => {
    expect(() => resolveDatabaseCredentials(`${SESSION_POOLER}?sslmode=disable`, {})).toThrow(
      /without TLS/,
    );
  });

  it("refuses several hosts and a missing database name instead of guessing", () => {
    expect(() =>
      resolveDatabaseCredentials("postgresql://u:p@a.example.com:5432,b.example.com:5432/db", {}),
    ).toThrow(/exactly one host/);
    expect(() => resolveDatabaseCredentials("postgresql://u:p@db.example.com:5432", {})).toThrow(
      /database name/,
    );
  });
});

describe("the built-in Supabase root CA", () => {
  const certificate = new X509Certificate(SUPABASE_ROOT_CA_2021);

  it("is the certificate Jurgen checked (SHA-256 fingerprint)", () => {
    expect(certificate.fingerprint256).toBe(
      "80:70:25:AD:50:D4:ED:21:9D:2C:9C:7D:29:9C:00:4F:82:4E:B0:0C:F7:F6:5A:FE:F6:07:D0:7B:72:E6:CA:FA",
    );
  });

  it("is a self-signed CA named Supabase Root 2021 CA", () => {
    expect(certificate.ca).toBe(true);
    expect(certificate.subject).toBe(certificate.issuer);
    expect(certificate.subject).toContain("CN=Supabase Root 2021 CA");
    expect(certificate.subject).toContain("O=Supabase Inc");
    expect(certificate.verify(certificate.publicKey)).toBe(true);
  });

  it("is valid from 28 April 2021 until 26 April 2031 (see ADR-0006 for the replacement)", () => {
    expect(new Date(certificate.validFrom).toISOString().slice(0, 10)).toBe("2021-04-28");
    expect(new Date(certificate.validTo).toISOString().slice(0, 10)).toBe("2031-04-26");
    expect(Date.now()).toBeLessThan(new Date(certificate.validTo).getTime());
  });

  it("holds exactly one certificate and no private key", () => {
    expect(SUPABASE_ROOT_CA_2021.match(/BEGIN CERTIFICATE/g)).toHaveLength(1);
    expect(SUPABASE_ROOT_CA_2021).not.toMatch(/PRIVATE KEY/);
  });

  it("is what databaseTlsOptions uses by default", () => {
    expect(databaseTlsOptions()).toEqual({ ca: SUPABASE_ROOT_CA_2021, rejectUnauthorized: true });
  });
});

describe("explainDatabaseTlsError", () => {
  it.each([
    ["ERR_TLS_CERT_ALTNAME_INVALID", /not valid for the host name/],
    ["SELF_SIGNED_CERT_IN_CHAIN", /not signed by the built-in Supabase root CA/],
    ["UNABLE_TO_VERIFY_LEAF_SIGNATURE", /not signed by the built-in Supabase root CA/],
    ["CERT_HAS_EXPIRED", /not valid at this moment/],
  ])("explains %s", (code, expected) => {
    expect(explainDatabaseTlsError(Object.assign(new Error("x"), { code }))).toMatch(expected);
  });

  it("looks through a wrapped cause (Drizzle)", () => {
    const inner = Object.assign(new Error("inner"), { code: "SELF_SIGNED_CERT_IN_CHAIN" });
    expect(explainDatabaseTlsError(new Error("Failed query", { cause: inner }))).toMatch(
      /ADR-0006/,
    );
  });

  it("says it is not retried with a weaker check", () => {
    const error = Object.assign(new Error("x"), { code: "DEPTH_ZERO_SELF_SIGNED_CERT" });
    expect(explainDatabaseTlsError(error)).toMatch(/not retried with a weaker check/);
  });

  it("returns undefined for other errors", () => {
    expect(explainDatabaseTlsError(new Error("connection refused"))).toBeUndefined();
    expect(explainDatabaseTlsError(Object.assign(new Error("x"), { code: "ECONNREFUSED" }))).toBe(
      undefined,
    );
    expect(explainDatabaseTlsError(undefined)).toBeUndefined();
  });
});
