import { describe, expect, it } from "vitest";
import { isUuid } from "./uuid";

describe("isUuid", () => {
  it("accepts UUIDs in either case", () => {
    expect(isUuid("c166d413-bac7-48b9-9bf6-e450af208b60")).toBe(true);
    expect(isUuid("C166D413-BAC7-48B9-9BF6-E450AF208B60")).toBe(true);
  });

  it.each([
    "",
    "not-a-uuid",
    "c166d413bac748b99bf6e450af208b60",
    " c166d413-bac7-48b9-9bf6-e450af208b60",
    "c166d413-bac7-48b9-9bf6-e450af208b60/extra",
  ])("rejects %j", (value) => {
    expect(isUuid(value)).toBe(false);
  });
});
