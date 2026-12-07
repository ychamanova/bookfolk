import { describe, expect, it } from "vitest";
import { normalizeBook } from "./books";
import { progressPercent } from "./shelf-constants";

describe("normalizeBook", () => {
  it("cleans a picked Open Library book", () => {
    expect(
      normalizeBook({
        title: "  A   Place\nto Begin ",
        author: " Elena  Reed ",
        openLibraryKey: "/works/OL123W",
        coverId: 42,
      }),
    ).toEqual({
      title: "A Place to Begin",
      author: "Elena Reed",
      openLibraryKey: "/works/OL123W",
      coverId: 42,
    });
  });

  it("accepts a cover id sent as form digits", () => {
    expect(normalizeBook({ title: "Book", coverId: "42" })).toMatchObject({
      coverId: 42,
    });
  });

  it("drops metadata that doesn't look right instead of rejecting", () => {
    expect(
      normalizeBook({
        title: "Book",
        openLibraryKey: "https://evil.example",
        coverId: true,
      }),
    ).toEqual({
      title: "Book",
      author: null,
      openLibraryKey: null,
      coverId: null,
    });
    expect(normalizeBook({ title: "Book", coverId: "-1" })).toMatchObject({
      coverId: null,
    });
  });

  it("skips blank titles and rejects overlong ones", () => {
    expect(normalizeBook({ title: "   " })).toBeNull();
    expect(normalizeBook({ title: "x".repeat(201) })).toEqual({
      error: "Book titles can be up to 200 characters.",
    });
  });
});

describe("progressPercent", () => {
  it("rounds and caps at 100", () => {
    expect(progressPercent(1, 3)).toBe(33);
    expect(progressPercent(500, 300)).toBe(100);
  });

  it("is unknown without both page numbers", () => {
    expect(progressPercent(null, 300)).toBeNull();
    expect(progressPercent(10, null)).toBeNull();
  });
});
