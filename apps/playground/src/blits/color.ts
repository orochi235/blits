/** A 24-bit color number as `#rrggbb`. */
export const hexOf = (n: number) => `#${(n & 0xffffff).toString(16).padStart(6, '0')}`;

/** A color the editor can store as 0xrrggbb without coercion. */
export const isPackedRgb = (n: unknown) =>
  typeof n === 'number' && Number.isInteger(n) && n >= 0 && n <= 0xffffff;
