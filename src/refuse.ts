/**
 * Throws the `RangeError` a constructor gives for an option out of range, worded as every such
 * refusal is: `blits: <who> <option> must be <rule>, got <value>`. Numbers are checked where they
 * are given, never each frame (docs/decisions.md, Behavior).
 */
export function refuse(who: string, option: string, rule: string, got: unknown): never {
  const shown = Array.isArray(got) ? `[${got.join(', ')}]` : String(got);
  throw new RangeError(`blits: ${who} ${option} must be ${rule}, got ${shown}`);
}
