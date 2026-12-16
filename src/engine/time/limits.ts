// In a module that imports nothing: `origin.ts` and `trim.ts` import each other, so a value either
// worked out as it loaded could be read before it was there.

/** The most past clocks a voice keeps whole, beyond those a seek back could return to. */
export const MOST = 256;

/** The most older clocks it keeps, whatever times are in use: see `trimmed`. */
export const LIMIT = MOST * 16;
