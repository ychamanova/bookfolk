// Defers building an object until a property is first read, so importing a
// module (during builds or in scripts) doesn't require its environment.
export function lazy<T extends object>(create: () => T): T {
  return new Proxy({} as T, {
    get(_target, prop) {
      const target = create();
      const value = Reflect.get(target, prop, target);
      return typeof value === "function" ? value.bind(target) : value;
    },
  });
}
