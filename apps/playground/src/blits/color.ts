/** A 24-bit color number as `#rrggbb`. */
export const hexOf = (n: number) => `#${(n & 0xffffff).toString(16).padStart(6, '0')}`;

/** A color the editor can store as 0xrrggbb without coercion. */
export const isPackedRgb = (n: unknown) =>
  typeof n === 'number' && Number.isInteger(n) && n >= 0 && n <= 0xffffff;

export const BASE_COLOR = '#7aa2ff';

// The stage and desk usually read the same accent for many frames.
let last: { css: string; rgb: number } | undefined;

/** Resolve a CSS accent to the packed sRGB underlay used by both the stage and desk. */
export function packedColor(css: string): number {
  if (/^#[\da-f]{6}$/i.test(css)) return Number.parseInt(css.slice(1), 16);
  if (last?.css === css) return last.rgb;
  const one = document.createElement('canvas');
  one.width = one.height = 1;
  const ctx = one.getContext('2d', { willReadFrequently: true });
  if (ctx === null) return 0x7aa2ff;
  ctx.fillStyle = BASE_COLOR;
  ctx.fillStyle = css;
  ctx.fillRect(0, 0, 1, 1);
  const [r = 0, g = 0, b = 0] = ctx.getImageData(0, 0, 1, 1).data;
  const rgb = (r << 16) | (g << 8) | b;
  last = { css, rgb };
  return rgb;
}
