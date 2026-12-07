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
  const cols = Math.max(1, Math.floor((width - GAP) / pitch));
  const left = (width - (cols * pitch - GAP)) / 2 + half;
  return Array.from({ length: count }, (_, i) => [
    left + (i % cols) * pitch,
    floor + half + CLEAR + Math.floor(i / cols) * (2 * half + CLEAR),
  ]);
}
