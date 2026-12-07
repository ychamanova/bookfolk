import { describe, expect, it, vi } from "vitest";
import { lazy } from "./lazy";

describe("lazy", () => {
  it("does not create the target until a property is read", () => {
    const create = vi.fn(() => ({ name: "pool" }));
    const value = lazy(create);
    expect(create).not.toHaveBeenCalled();
    expect(value.name).toBe("pool");
    expect(create).toHaveBeenCalled();
  });

  it("binds methods to the real target", () => {
    class Counter {
      count = 0;
      increment() {
        this.count++;
        return this.count;
      }
    }
    const counter = new Counter();
    const { increment } = lazy(() => counter);
    expect(increment()).toBe(1);
    expect(counter.count).toBe(1);
  });
});
