import { describe, expect, it } from "vitest";
import { directDatabaseUrl, toDirectUrl } from "./connection";

const pooled =
  "postgresql://user:secret@ep-cool-name-123-pooler.us-east-2.aws.neon.tech/db?sslmode=require";
const direct =
  "postgresql://user:secret@ep-cool-name-123.us-east-2.aws.neon.tech/db?sslmode=require";

describe("toDirectUrl", () => {
  it("strips the pooler suffix from the host", () => {
    expect(toDirectUrl(pooled)).toBe(direct);
  });

  it("leaves direct URLs unchanged", () => {
    expect(toDirectUrl(direct)).toBe(direct);
  });
});

describe("directDatabaseUrl", () => {
  it("prefers DATABASE_URL_UNPOOLED", () => {
    expect(
      directDatabaseUrl({
        DATABASE_URL: "postgresql://u@pooled-pooler.example.com/db",
        DATABASE_URL_UNPOOLED: direct,
      }),
    ).toBe(direct);
  });

  it("derives a direct URL from DATABASE_URL", () => {
    expect(directDatabaseUrl({ DATABASE_URL: pooled })).toBe(direct);
  });

  it("throws when no URL is configured", () => {
    expect(() => directDatabaseUrl({})).toThrow("DATABASE_URL is required.");
  });
});
