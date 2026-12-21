declare const process: { env: Record<string, string | undefined> };
declare const console: { warn(message: string): void; error(message: string): void };

/** Whether this is a production build: a bundler's `NODE_ENV`, or Node's; false where neither is. */
export function production(): boolean {
  try {
    return process.env.NODE_ENV === 'production';
  } catch {
    return false;
  }
}

const warned = new WeakMap<object, Set<string>>();
const errored = new WeakSet<object>();

/** Warns outside production, once for each object and `kind`, which names the problem. */
export function warnOnce(about: object, message: string, kind: string): void {
  if (production()) return;
  let kinds = warned.get(about);
  if (kinds === undefined) {
    kinds = new Set();
    warned.set(about, kinds);
  }
  if (kinds.has(kind)) return;
  kinds.add(kind);
  console.warn(`blits: ${message}`);
}

/** Reports an error outside production, once for each `about`. */
export function errorOnce(about: object, message: string): void {
  if (errored.has(about) || production()) return;
  errored.add(about);
  console.error(`blits: ${message}`);
}
