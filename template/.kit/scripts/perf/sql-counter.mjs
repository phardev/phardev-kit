/**
 * Count SQL statements per action (N+1 detection, KIT-0016).
 * Wrap postgres.js client: onnotice / intercept via Proxy on unsafe/tagged calls.
 */
export function createSqlCounter(sql, opts = {}) {
  const max = opts.maxQueries ?? 20;
  let count = 0;
  const reset = () => {
    count = 0;
  };
  const getCount = () => count;
  const bump = () => {
    count += 1;
  };

  const handler = {
    apply(target, thisArg, args) {
      bump();
      return Reflect.apply(target, thisArg, args);
    },
    get(target, prop, receiver) {
      const value = Reflect.get(target, prop, receiver);
      if (typeof value === "function" && (prop === "unsafe" || prop === "begin")) {
        return new Proxy(value.bind(target), handler);
      }
      if (prop === "begin") {
        return (...a) => {
          bump();
          return target.begin(...a);
        };
      }
      return typeof value === "function" ? value.bind(target) : value;
    },
  };

  // postgres.js tagged template is the callable itself
  const proxied = new Proxy(sql, {
    apply(target, thisArg, args) {
      bump();
      return Reflect.apply(target, thisArg, args);
    },
    get(target, prop, receiver) {
      if (prop === "unsafe") {
        return (...a) => {
          bump();
          return target.unsafe(...a);
        };
      }
      const value = Reflect.get(target, prop, receiver);
      return typeof value === "function" ? value.bind(target) : value;
    },
  });

  return {
    sql: proxied,
    reset,
    getCount,
    assertUnder(limit = max) {
      if (count > limit) {
        throw new Error(
          `SQL N+1 budget exceeded: ${count} queries > max ${limit}`,
        );
      }
    },
  };
}
