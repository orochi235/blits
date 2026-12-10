/** The room left between boxes in a tidy row, and above the floor, meters. */
const GAP = 0.1;
const CLEAR = 0.01;

/**
 * Where `count` boxes `half` a side across sit tidied in a world `width` wide whose floor's top is
 * at `floor`: rows centered across the width and stacked as many as it takes, none touching another
 * box or the floor.
 */
export function spotsFor(
  width: number,
  count: number,
  half: number,
  floor: number,
): [number, number][] {
  const pitch = 2 * half + GAP;
  const fit = (width + GAP) / pitch;
  // Width and pitch can each round by an ulp before division.
  const cols = Math.max(1, Math.floor(fit + fit * Number.EPSILON));
  return Array.from({ length: count }, (_, i) => {
    const row = Math.floor(i / cols);
    const occupied = Math.min(cols, count - row * cols);
    const x = width / 2 + ((i % cols) - (occupied - 1) / 2) * pitch;
    return [x, floor + half + CLEAR + row * (2 * half + CLEAR)];
  });
}
