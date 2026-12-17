import { describe, expect, it } from "vitest";

import {
  LOGIN_RULES,
  PASSWORD_RESET_RULES,
  UNKNOWN_IP,
  accountBlockedUntil,
  blockedUntil,
  clientIpFromHeader,
  isLoginBlocked,
  isPasswordResetOverLimit,
  passwordResetLimitHit,
  loginBlocksFor,
  normalizeAttemptEmail,
  normalizeIp,
  roundUpToMinute,
  type AttemptRow,
} from "./attempt-rules";

const MINUTE = 60_000;
const T0 = new Date("2026-12-15T12:00:00.000Z");
const at = (minutes: number) => new Date(T0.getTime() + minutes * MINUTE);
/** `count` attempts, one every `step` minutes, starting at `start` minutes. */
const attempts = (count: number, step = 0, start = 0) =>
  Array.from({ length: count }, (_, index) => at(start + index * step));

describe("the rules are the ones of ADR-0005", () => {
  it("signing in: 5 per account and IP, 20 per account, 30 per IP, in 15 minutes, then 15 minutes of block", () => {
    expect(LOGIN_RULES).toEqual({
      windowMs: 15 * MINUTE,
      blockMs: 15 * MINUTE,
      perAccountAndIp: 5,
      perAccount: 20,
      perIp: 30,
    });
  });

  it("wachtwoord vergeten: 3 per address and 10 per IP address per hour", () => {
    expect(PASSWORD_RESET_RULES).toEqual({ windowMs: 60 * MINUTE, perAccount: 3, perIp: 10 });
  });
});

describe("blockedUntil", () => {
  it("is not blocked below the threshold", () => {
    expect(blockedUntil(attempts(4), 5, at(0))).toBeNull();
    expect(blockedUntil([], 5, at(0))).toBeNull();
  });

  it("blocks for 15 minutes from the attempt that reached the threshold", () => {
    // Four attempts early, the fifth (the one that reaches the threshold) at minute 10.
    const times = [at(0), at(1), at(2), at(3), at(10)];
    expect(blockedUntil(times, 5, at(10))).toEqual(at(25));
    expect(blockedUntil(times, 5, at(24.99))).toEqual(at(25));
  });

  it("is over exactly 15 minutes after that attempt, even though earlier attempts are older still", () => {
    const times = [at(0), at(1), at(2), at(3), at(10)];
    expect(blockedUntil(times, 5, at(25))).toBeNull();
    expect(blockedUntil(times, 5, at(26))).toBeNull();
  });

  it("starts again from zero after the block (the old attempts are outside the window)", () => {
    const times = [...attempts(5, 0, 0)];
    // Block until minute 15; at minute 15 a new failed attempt is the first of a new count.
    expect(blockedUntil([...times, at(15)], 5, at(15))).toBeNull();
    expect(blockedUntil([...times, ...attempts(4, 1, 15)], 5, at(20))).toBeNull();
    expect(blockedUntil([...times, ...attempts(5, 1, 15)], 5, at(20))).toEqual(at(34));
  });

  it("does not count attempts that are outside the window of 15 minutes", () => {
    // Four attempts, then one exactly 15 minutes after the first: the first has left the window.
    expect(blockedUntil([at(0), at(1), at(2), at(3), at(15)], 5, at(15))).toBeNull();
    // One minute earlier it is still inside.
    expect(blockedUntil([at(0), at(1), at(2), at(3), at(14.99)], 5, at(15))).toEqual(
      at(14.99 + 15),
    );
  });

  it("does not depend on the order of the rows", () => {
    const times = [at(3), at(0), at(2), at(10), at(1)];
    expect(blockedUntil(times, 5, at(11))).toEqual(at(25));
  });

  it("lets the latest qualifying attempt decide", () => {
    // Five attempts at minute 0 (block until 15); another five at minute 14 would have been
    // refused, but if they are in the rows anyway the later block wins.
    const times = [...attempts(5, 0, 0), ...attempts(5, 0, 14)];
    expect(blockedUntil(times, 5, at(16))).toEqual(at(29));
  });

  it("works for the thresholds of the other rules", () => {
    expect(blockedUntil(attempts(19, 0.5), 20, at(10))).toBeNull();
    expect(blockedUntil(attempts(20, 0.5), 20, at(10))).toEqual(at(9.5 + 15));
    expect(blockedUntil(attempts(29, 0.5), 30, at(15))).toBeNull();
    expect(blockedUntil(attempts(30, 0.5), 30, at(15))).toEqual(at(14.5 + 15));
  });
});

const EMAIL = "kevin@frisair.be";
const IP = "203.0.113.7";
const rowsOf = (items: [string, string, Date[]][]): AttemptRow[] =>
  items.flatMap(([email, ip, times]) => times.map((attemptedAt) => ({ email, ip, attemptedAt })));

describe("loginBlocksFor", () => {
  it("blocks the account from one IP address after 5 failed attempts there", () => {
    const blocks = loginBlocksFor(
      rowsOf([[EMAIL, IP, attempts(5)]]),
      { email: EMAIL, ip: IP },
      at(1),
    );
    expect(blocks.accountAndIp).toEqual(at(15));
    expect(isLoginBlocked(blocks)).toBe(true);
  });

  it("lets the same account in from another IP address after 5 attempts at the first", () => {
    const blocks = loginBlocksFor(
      rowsOf([[EMAIL, IP, attempts(5)]]),
      { email: EMAIL, ip: "198.51.100.9" },
      at(1),
    );
    expect(isLoginBlocked(blocks)).toBe(false);
  });

  it("lets another account in from the same IP address", () => {
    const blocks = loginBlocksFor(
      rowsOf([[EMAIL, IP, attempts(5)]]),
      { email: "sofie@frisair.be", ip: IP },
      at(1),
    );
    expect(isLoginBlocked(blocks)).toBe(false);
  });

  it("blocks an account after 20 failed attempts spread over IP addresses (4 per address)", () => {
    const rows = rowsOf(
      Array.from({ length: 5 }, (_, index): [string, string, Date[]] => [
        EMAIL,
        `198.51.100.${index}`,
        attempts(4, 0.1),
      ]),
    );
    const blocks = loginBlocksFor(rows, { email: EMAIL, ip: "192.0.2.1" }, at(1));
    expect(blocks.accountAndIp).toBeNull();
    expect(blocks.account).not.toBeNull();
    expect(isLoginBlocked(blocks)).toBe(true);
  });

  it("does not block an account at 19 attempts spread over IP addresses", () => {
    const rows = rowsOf([
      ...Array.from({ length: 4 }, (_, index): [string, string, Date[]] => [
        EMAIL,
        `198.51.100.${index}`,
        attempts(4, 0.1),
      ]),
      [EMAIL, "198.51.100.99", attempts(3, 0.1)],
    ]);
    expect(isLoginBlocked(loginBlocksFor(rows, { email: EMAIL, ip: "192.0.2.1" }, at(1)))).toBe(
      false,
    );
  });

  it("blocks an IP address after 30 failed attempts over several accounts (also unknown ones)", () => {
    const rows = rowsOf(
      Array.from({ length: 10 }, (_, index): [string, string, Date[]] => [
        `iemand${index}@frisair.be`,
        IP,
        attempts(3, 0.1),
      ]),
    );
    const blocks = loginBlocksFor(rows, { email: "nieuw@frisair.be", ip: IP }, at(1));
    expect(blocks.ip).not.toBeNull();
    expect(blocks.accountAndIp).toBeNull();
    expect(blocks.account).toBeNull();
    // Another IP address is not affected.
    expect(
      isLoginBlocked(
        loginBlocksFor(rows, { email: "nieuw@frisair.be", ip: "198.51.100.9" }, at(1)),
      ),
    ).toBe(false);
  });

  it("is not blocked any more after the block of 15 minutes", () => {
    const rows = rowsOf([[EMAIL, IP, attempts(5)]]);
    expect(isLoginBlocked(loginBlocksFor(rows, { email: EMAIL, ip: IP }, at(14.9)))).toBe(true);
    expect(isLoginBlocked(loginBlocksFor(rows, { email: EMAIL, ip: IP }, at(15)))).toBe(false);
  });
});

describe("lifted rows (clearedAt, issue #144, decision K11)", () => {
  const lifted = (rows: AttemptRow[]): AttemptRow[] =>
    rows.map((row) => ({ ...row, clearedAt: at(1) }));

  it("no longer block the account, per account and IP", () => {
    const rows = lifted(rowsOf([[EMAIL, IP, attempts(5)]]));
    const blocks = loginBlocksFor(rows, { email: EMAIL, ip: IP }, at(2));
    expect(blocks.accountAndIp).toBeNull();
    expect(accountBlockedUntil(rows, EMAIL, at(2))).toBeNull();
  });

  it("no longer block the account, per account over several IP addresses", () => {
    const rows = lifted(
      rowsOf(
        ["10.0.0.1", "10.0.0.2", "10.0.0.3", "10.0.0.4"].map((ip): [string, string, Date[]] => [
          EMAIL,
          ip,
          attempts(5),
        ]),
      ),
    );
    expect(loginBlocksFor(rows, { email: EMAIL, ip: "10.0.0.9" }, at(2)).account).toBeNull();
  });

  it("still count for the rule per IP address", () => {
    const crowd = rowsOf([["iemand@frisair.be", IP, attempts(25)]]);
    const own = lifted(rowsOf([[EMAIL, IP, attempts(5)]]));
    const blocks = loginBlocksFor([...crowd, ...own], { email: "ander@frisair.be", ip: IP }, at(2));
    expect(blocks.ip).toEqual(at(15));
  });

  it("do not stop new attempts of the account from counting from zero", () => {
    const old = lifted(rowsOf([[EMAIL, IP, attempts(5)]]));
    const fresh = rowsOf([[EMAIL, IP, attempts(4, 0, 3)]]);
    expect(
      loginBlocksFor([...old, ...fresh], { email: EMAIL, ip: IP }, at(4)).accountAndIp,
    ).toBeNull();
    const fifth = rowsOf([[EMAIL, IP, attempts(5, 0, 3)]]);
    expect(
      loginBlocksFor([...old, ...fifth], { email: EMAIL, ip: IP }, at(4)).accountAndIp,
    ).toEqual(at(18));
  });
});

describe("accountBlockedUntil (the label on the screen of the backoffice)", () => {
  it("gives the end of the block of the account, from any IP address", () => {
    const rows = rowsOf([[EMAIL, IP, attempts(5)]]);
    expect(accountBlockedUntil(rows, EMAIL, at(1))).toEqual(at(15));
  });

  it("gives the later end when several blocks apply", () => {
    const rows = rowsOf([
      [EMAIL, IP, attempts(5, 0, 0)],
      [EMAIL, "198.51.100.9", attempts(5, 0, 6)],
    ]);
    expect(accountBlockedUntil(rows, EMAIL, at(7))).toEqual(at(21));
  });

  it("is the same end as the one that decides at the sign-in", () => {
    const rows = rowsOf([[EMAIL, IP, attempts(5, 1)]]);
    const now = at(5);
    expect(accountBlockedUntil(rows, EMAIL, now)).toEqual(
      loginBlocksFor(rows, { email: EMAIL, ip: IP }, now).accountAndIp,
    );
  });

  it("ignores a block per IP address, and other accounts", () => {
    const rows = rowsOf(
      Array.from({ length: 10 }, (_, index): [string, string, Date[]] => [
        `iemand${index}@frisair.be`,
        IP,
        attempts(3, 0.1),
      ]),
    );
    expect(accountBlockedUntil(rows, EMAIL, at(1))).toBeNull();
    expect(accountBlockedUntil(rows, "iemand1@frisair.be", at(1))).toBeNull();
  });

  it("is null for an account that is not blocked or has no attempts", () => {
    expect(accountBlockedUntil(rowsOf([[EMAIL, IP, attempts(4)]]), EMAIL, at(1))).toBeNull();
    expect(accountBlockedUntil([], EMAIL, at(1))).toBeNull();
  });
});

describe("roundUpToMinute", () => {
  it("rounds up, and leaves a whole minute alone", () => {
    expect(roundUpToMinute(new Date("2026-12-15T12:34:01.000Z"))).toEqual(
      new Date("2026-12-15T12:35:00.000Z"),
    );
    expect(roundUpToMinute(new Date("2026-12-15T12:34:00.001Z"))).toEqual(
      new Date("2026-12-15T12:35:00.000Z"),
    );
    expect(roundUpToMinute(new Date("2026-12-15T12:35:00.000Z"))).toEqual(
      new Date("2026-12-15T12:35:00.000Z"),
    );
  });
});

describe("isPasswordResetOverLimit", () => {
  const who = { email: EMAIL, ip: IP };
  const rows = (email: string, ip: string, count: number): AttemptRow[] =>
    attempts(count, 1).map((attemptedAt) => ({ email, ip, attemptedAt }));

  it("allows the first three requests per address and refuses the fourth", () => {
    expect(isPasswordResetOverLimit(rows(EMAIL, "198.51.100.1", 2), who)).toBe(false);
    expect(isPasswordResetOverLimit(rows(EMAIL, "198.51.100.1", 3), who)).toBe(true);
  });

  it("allows ten requests per IP address and refuses the eleventh", () => {
    const earlier = Array.from({ length: 9 }, (_, index) =>
      rows(`a${index}@frisair.be`, IP, 1),
    ).flat();
    expect(isPasswordResetOverLimit(earlier, who)).toBe(false);
    expect(isPasswordResetOverLimit([...earlier, ...rows("z@frisair.be", IP, 1)], who)).toBe(true);
  });

  it("does not count other addresses or other IP addresses", () => {
    expect(isPasswordResetOverLimit(rows("ander@frisair.be", "198.51.100.1", 5), who)).toBe(false);
  });
});

describe("passwordResetLimitHit (which limit the audit log notes)", () => {
  const who = { email: EMAIL, ip: IP };
  const rows = (email: string, ip: string, count: number): AttemptRow[] =>
    attempts(count, 1).map((attemptedAt) => ({ email, ip, attemptedAt }));

  it("is null for a request that is allowed", () => {
    expect(passwordResetLimitHit(rows(EMAIL, "198.51.100.1", 2), who)).toBeNull();
  });

  it("names the address when the fourth request for it is refused", () => {
    expect(passwordResetLimitHit(rows(EMAIL, "198.51.100.1", 3), who)).toBe("account");
  });

  it("names the IP address when the eleventh request from it is refused", () => {
    const earlier = Array.from({ length: 10 }, (_, index) =>
      rows(`a${index}@frisair.be`, IP, 1),
    ).flat();
    expect(passwordResetLimitHit(earlier, who)).toBe("ip");
  });

  it("names the address first when both limits are hit", () => {
    const both = [...rows(EMAIL, IP, 3), ...rows("z@frisair.be", IP, 8)];
    expect(passwordResetLimitHit(both, who)).toBe("account");
  });
});

describe("normalizeAttemptEmail", () => {
  it("trims and lower-cases, so differently typed addresses count together", () => {
    expect(normalizeAttemptEmail("Jan@Voorbeeld.be ")).toBe("jan@voorbeeld.be");
    expect(normalizeAttemptEmail("  jan@voorbeeld.be")).toBe(
      normalizeAttemptEmail("JAN@VOORBEELD.BE"),
    );
  });

  it("gives null for what is no e-mail address, and for absurd input", () => {
    expect(normalizeAttemptEmail("")).toBeNull();
    expect(normalizeAttemptEmail("kevin")).toBeNull();
    expect(normalizeAttemptEmail("kevin@")).toBeNull();
    expect(normalizeAttemptEmail(`${"a".repeat(400)}@frisair.be`)).toBeNull();
  });
});

describe("normalizeIp", () => {
  it("keeps an IPv4 address", () => {
    expect(normalizeIp("203.0.113.7")).toBe("203.0.113.7");
    expect(normalizeIp("  203.0.113.7 ")).toBe("203.0.113.7");
  });

  it("reduces an IPv6 address to its /64 prefix, so one customer is one key", () => {
    expect(normalizeIp("2001:db8:abcd:12:aaaa:bbbb:cccc:dddd")).toBe("2001:db8:abcd:12::/64");
    expect(normalizeIp("2001:db8:abcd:12:1111:2222:3333:4444")).toBe(
      normalizeIp("2001:db8:abcd:12:aaaa:bbbb:cccc:dddd"),
    );
    expect(normalizeIp("2001:DB8:ABCD:12::1")).toBe("2001:db8:abcd:12::/64");
  });

  it("writes the groups of the prefix in one way", () => {
    expect(normalizeIp("2001:0db8:0000:0001::5")).toBe("2001:db8:0:1::/64");
    expect(normalizeIp("2001:db8::1")).toBe("2001:db8:0:0::/64");
    expect(normalizeIp("::1")).toBe("0:0:0:0::/64");
    expect(normalizeIp("[2001:db8:0:1::5]")).toBe("2001:db8:0:1::/64");
    expect(normalizeIp("fe80::1%eth0")).toBe("fe80:0:0:0::/64");
  });

  it("treats an IPv4 address inside IPv6 as that IPv4 address", () => {
    expect(normalizeIp("::ffff:203.0.113.7")).toBe("203.0.113.7");
  });

  it("also does so when the IPv4 address is written in hex (a theoretical form on Vercel)", () => {
    expect(normalizeIp("::ffff:c000:280")).toBe("192.0.2.128");
    expect(normalizeIp("::FFFF:CB00:7107")).toBe("203.0.113.7");
    expect(normalizeIp("::ffff:0:0")).toBe("0.0.0.0");
    expect(normalizeIp("0:0:0:0:0:ffff:c000:280")).toBe("192.0.2.128");
    expect(normalizeIp("0000:0000:0000:0000:0000:ffff:cb00:7107")).toBe("203.0.113.7");
    expect(normalizeIp("[::ffff:c000:280]")).toBe("192.0.2.128");
    // Both forms are one key, so an attacker cannot count twice by switching notation.
    expect(normalizeIp("::ffff:c000:280")).toBe(normalizeIp("::ffff:192.0.2.128"));
  });

  it("does not take other addresses that look alike for IPv4", () => {
    // Not IPv4-mapped: another prefix, or `ffff` in the wrong place.
    expect(normalizeIp("::fffe:c000:280")).toBe("0:0:0:0::/64");
    expect(normalizeIp("::ffff:1:c000:280")).toBe("0:0:0:0::/64");
    expect(normalizeIp("64:ff9b::c000:280")).toBe("64:ff9b:0:0::/64");
    expect(normalizeIp("1::ffff:c000:280")).toBe("1:0:0:0::/64");
  });

  it.each([undefined, null, "", "   ", "unknown", "not an ip", "999.1.1.1", "1.2.3", "1.2.3.4.5"])(
    "does not trust %j",
    (value) => {
      expect(normalizeIp(value)).toBe(UNKNOWN_IP);
    },
  );
});

describe("clientIpFromHeader", () => {
  const onVercel = { VERCEL: "1" };

  it("takes the first address of x-forwarded-for on Vercel", () => {
    expect(clientIpFromHeader("203.0.113.7", onVercel)).toBe("203.0.113.7");
    expect(clientIpFromHeader("203.0.113.7, 198.51.100.2, 192.0.2.1", onVercel)).toBe(
      "203.0.113.7",
    );
  });

  it("reduces an IPv6 address to /64 on Vercel", () => {
    expect(clientIpFromHeader("2001:db8:0:1::5, 203.0.113.7", onVercel)).toBe("2001:db8:0:1::/64");
  });

  it("ignores the header outside Vercel: anybody could write anything in it", () => {
    expect(clientIpFromHeader("203.0.113.7", {})).toBe(UNKNOWN_IP);
    expect(clientIpFromHeader("203.0.113.7", { VERCEL: "" })).toBe(UNKNOWN_IP);
    expect(clientIpFromHeader("203.0.113.7", { VERCEL: undefined })).toBe(UNKNOWN_IP);
  });

  it("uses the shared bucket when the header is missing or unusable", () => {
    expect(clientIpFromHeader(null, onVercel)).toBe(UNKNOWN_IP);
    expect(clientIpFromHeader(undefined, onVercel)).toBe(UNKNOWN_IP);
    expect(clientIpFromHeader("", onVercel)).toBe(UNKNOWN_IP);
    expect(clientIpFromHeader("garbage, 203.0.113.7", onVercel)).toBe(UNKNOWN_IP);
  });
});
