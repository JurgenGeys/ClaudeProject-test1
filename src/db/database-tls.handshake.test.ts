// @vitest-environment node
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import net, { type AddressInfo } from "node:net";
import { tmpdir } from "node:os";
import path from "node:path";
import tls from "node:tls";

import postgres from "postgres";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

import { databaseTlsOptions, explainDatabaseTlsError } from "./database-ssl";

/**
 * A real TLS handshake against a small fake server that speaks only the PostgreSQL SSLRequest
 * step, with certificates made on the fly by `openssl` (it is on the CI runners and in the dev
 * container). This proves what the unit tests only describe: the options from `databaseTlsOptions`
 * make the `postgres` driver reject a certificate for another host name, and a certificate from
 * another CA, and accept a correct one. The test CA stands in for the Supabase CA through the
 * `ca` parameter; the Supabase private key does not exist here, of course.
 */
const dir = mkdtempSync(path.join(tmpdir(), "tls-handshake-"));
const openssl = (...args: string[]) => execFileSync("openssl", args, { stdio: "pipe" });
const EC = ["-newkey", "ec", "-pkeyopt", "ec_paramgen_curve:prime256v1", "-nodes"];

function makeCa(name: string): { cert: string; key: string } {
  const key = path.join(dir, `${name}.key`);
  const cert = path.join(dir, `${name}.crt`);
  openssl(
    ...["req", "-x509", ...EC, "-keyout", key, "-out", cert, "-subj", `/CN=${name}`, "-days", "2"],
    ...["-addext", "basicConstraints=critical,CA:TRUE", "-addext", "keyUsage=critical,keyCertSign"],
  );
  return { cert, key };
}

function makeLeaf(ca: { cert: string; key: string }, name: string, dnsName: string) {
  const key = path.join(dir, `${name}.key`);
  const csr = path.join(dir, `${name}.csr`);
  const cert = path.join(dir, `${name}.crt`);
  const ext = path.join(dir, `${name}.ext`);
  writeFileSync(ext, `subjectAltName=DNS:${dnsName}\n`);
  openssl("req", ...EC, "-keyout", key, "-out", csr, "-subj", `/CN=${dnsName}`);
  openssl(
    ...["x509", "-req", "-in", csr, "-CA", ca.cert, "-CAkey", ca.key, "-CAcreateserial"],
    ...["-out", cert, "-days", "2", "-extfile", ext],
  );
}

type Server = { port: number; secured: () => number; close: () => Promise<void> };

/** Answers the SSLRequest with `S`, then upgrades the socket to TLS and hangs up. */
function startServer(key: string, cert: string): Promise<Server> {
  let secured = 0;
  const server = net.createServer((socket) => {
    socket.once("data", () => {
      socket.write("S");
      const secureSocket = new tls.TLSSocket(socket, {
        isServer: true,
        secureContext: tls.createSecureContext({ key, cert }),
      });
      secureSocket.on("secure", () => {
        secured++;
        secureSocket.destroy();
      });
      secureSocket.on("error", () => secureSocket.destroy());
    });
    socket.on("error", () => socket.destroy());
  });
  return new Promise((resolve) => {
    server.listen(0, "127.0.0.1", () => {
      resolve({
        port: (server.address() as AddressInfo).port,
        secured: () => secured,
        close: () => new Promise((done) => server.close(() => done())),
      });
    });
  });
}

/**
 * Connects and returns the error, or `undefined` as soon as the server has seen a completed TLS
 * handshake (the fake server hangs up after that, and the driver would keep retrying).
 */
async function connectError(server: Server, ca: string): Promise<unknown> {
  // "localhost" (not an IP address) so the driver sends a server name and Node checks it.
  const sql = postgres({
    host: "localhost",
    port: server.port,
    user: "u",
    database: "d",
    max: 1,
    connect_timeout: 5,
    ssl: databaseTlsOptions(ca),
  });
  const failure = sql`select 1`.then(
    () => undefined,
    (error: unknown) => error,
  );
  const handshake = (async () => {
    while (server.secured() === 0) {
      await new Promise((resolve) => setTimeout(resolve, 20));
    }
    return undefined;
  })();
  try {
    return await Promise.race([failure, handshake]);
  } finally {
    await sql.end({ timeout: 0 });
  }
}

describe("verify-full against a real TLS handshake", () => {
  const servers: Server[] = [];
  let trustedCa: string;
  let good: Server;
  let wrongName: Server;
  let wrongCa: Server;

  async function serverFor(ca: { cert: string; key: string }, name: string, dnsName: string) {
    makeLeaf(ca, name, dnsName);
    const server = await startServer(
      readFileSync(path.join(dir, `${name}.key`), "utf8"),
      readFileSync(path.join(dir, `${name}.crt`), "utf8"),
    );
    servers.push(server);
    return server;
  }

  beforeAll(async () => {
    const ca = makeCa("test-ca");
    const otherCa = makeCa("other-ca");
    trustedCa = readFileSync(ca.cert, "utf8");
    good = await serverFor(ca, "good", "localhost");
    wrongName = await serverFor(ca, "wrong-name", "db.other.example");
    wrongCa = await serverFor(otherCa, "wrong-ca", "localhost");
  }, 30_000);

  afterAll(async () => {
    await Promise.all(servers.map((server) => server.close()));
    rmSync(dir, { recursive: true, force: true });
  });

  it("completes the TLS handshake for a certificate from the CA that is valid for the host", async () => {
    const error = await connectError(good, trustedCa);
    expect(good.secured()).toBe(1);
    expect(explainDatabaseTlsError(error)).toBeUndefined();
  });

  it("rejects a certificate from the trusted CA that is for another host name", async () => {
    const error = await connectError(wrongName, trustedCa);
    expect(wrongName.secured()).toBe(0);
    expect((error as { code?: string }).code).toBe("ERR_TLS_CERT_ALTNAME_INVALID");
    expect(explainDatabaseTlsError(error)).toMatch(/not valid for the host name/);
  });

  it("rejects a certificate that was not issued by the trusted CA", async () => {
    const error = await connectError(wrongCa, trustedCa);
    expect(wrongCa.secured()).toBe(0);
    expect(explainDatabaseTlsError(error)).toMatch(/not signed by the built-in Supabase root CA/);
  });
});
