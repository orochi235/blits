/**
 * Whether a patch's `writes` lists the channel `name`. A patch may name a channel by a number, which
 * the kit, a query, and a delta's keys all hold as its string.
 */
export function writesChannel(writes: readonly unknown[], name: PropertyKey): boolean {
  for (let i = 0; i < writes.length; i++) {
    const key = writes[i];
    if (key === name || (typeof key === 'number' && String(key) === name)) return true;
  }
  return false;
}
