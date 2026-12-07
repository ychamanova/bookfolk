import { describe, expect, it } from "vitest";
import { isValidEmail, MAX_EMAIL_LENGTH, normalizeEmail } from "./email";

describe("normalizeEmail", () => {
  it("trims and lowercases", () => {
    expect(normalizeEmail("  Reader@Example.COM ")).toBe("reader@example.com");
  });
});

describe("isValidEmail", () => {
  it.each(["reader@example.com", "a.b+club@sub.example.org"])(
    "accepts %s",
    (email) => {
      expect(isValidEmail(email)).toBe(true);
    },
  );

  it.each([
    "",
    "bad-email",
    "@example.com",
    "reader@",
    "reader@example",
    "reader@example.c",
    "two words@example.com",
  ])("rejects %j", (email) => {
    expect(isValidEmail(email)).toBe(false);
  });

  it("rejects addresses longer than the limit", () => {
    const domain = "@example.com";
    const local = "a".repeat(MAX_EMAIL_LENGTH - domain.length + 1);
    expect(isValidEmail(`${local}${domain}`)).toBe(false);
    expect(isValidEmail(`${local.slice(1)}${domain}`)).toBe(true);
  });
});
