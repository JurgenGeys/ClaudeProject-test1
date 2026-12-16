import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

import { describeError } from "./describe-error";
import { SiteUrlError } from "./site-url";

describe("describeError", () => {
  it("gives only the name of an error, never its message", () => {
    expect(describeError(new TypeError("jan@example.com is not allowed"))).toBe("TypeError");
  });

  it("gives the type of something that is not an error", () => {
    expect(describeError("jan@example.com")).toBe("string");
    expect(describeError(undefined)).toBe("undefined");
    expect(describeError(null)).toBe("object");
  });

  it("adds the code of an error that has one, such as a Postgres error", () => {
    const error = Object.assign(new Error("duplicate key value (jan@example.com)"), {
      code: "23505",
    });
    expect(describeError(error)).toBe("Error 23505");
  });

  it("adds the status of an Auth error and still leaves out its message", () => {
    const error = Object.assign(new Error("Email rate limit exceeded for jan@example.com"), {
      name: "AuthApiError",
      code: "over_email_send_rate_limit",
      status: 429,
    });
    expect(describeError(error)).toBe("AuthApiError over_email_send_rate_limit 429");
  });

  it("names an object with a code that is not an Error", () => {
    expect(describeError({ code: "42P01" })).toBe("error 42P01");
    expect(describeError({ name: "PostgresError", code: "42P01" })).toBe("PostgresError 42P01");
  });

  it("keeps the message of a configuration error: it holds no personal data", () => {
    expect(describeError(new SiteUrlError("SITE_URL is not a valid URL."))).toBe(
      "SITE_URL is not a valid URL.",
    );
  });
});
