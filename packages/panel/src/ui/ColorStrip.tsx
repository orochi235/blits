import { modelToPlot } from '@weasel-js/ui';
import { useId } from 'react';
import { inSpan, timeSpan } from './path.js';

export interface ColorStripProps {
  label: string;
  times: readonly number[];
  /** Each sample's colors: the one shown, then an ordered blend mode's layers, bottom first. */
  colors: readonly (readonly string[] | undefined)[];
  playhead: number;
  /** The span of time drawn; the samples' own span otherwise. */
  range?: readonly [number, number];
  width?: number;
}

const SHOWN = 22;
const LAYER = 9;
const GAP = 2;

// Carried with the component, so it draws the same in a page, a shadow root, or an app's tree.
const CSS = `
.bp-strip { margin: 0 0 6px; display: grid; gap: 2px; }
.bp-strip-label { font-family: var(--wzl-font-ui); font-size: var(--wzl-font-size-xs); color: var(--wzl-fg-muted); }
.bp-strip-check-a { fill: var(--wzl-surface-sunken); }
.bp-strip-check-b { fill: var(--wzl-border); }
.bp-strip svg { overflow: visible; }
.bp-strip-cell { shape-rendering: crispEdges; }
.bp-strip-playhead { stroke: var(--wzl-danger); stroke-width: 1; }
.bp-strip-layer-label { font-family: var(--wzl-font-ui); font-size: 8px; fill: var(--wzl-fg-muted); }
`;

/** A run of whole pixels showing one sample's colors. */
export interface Cell {
  x0: number;
  x1: number;
  colors: readonly string[];
}

/**
 * Which sample each pixel of a `width`-pixel strip shows: each from its own time to the next
 * sample's, the last sample where several fall in one pixel, and no two overlapping, so a
 * translucent color is never painted twice. The last sample gets a pixel even at the right edge.
 */
export function cellsOf(
  times: readonly number[],
  colors: readonly (readonly string[] | undefined)[],
  x: (t: number) => number,
  width: number,
): Cell[] {
  const cells: Cell[] = [];
  const lastPixel = Math.max(0, Math.ceil(width) - 1);
  for (let i = 0; i < times.length; i++) {
    const t = times[i] as number;
    const c = colors[i];
    const at = x(t);
    const following = times[i + 1];
    if (following !== undefined && !(t <= following)) {
      const samples = times.flatMap((time, index) =>
        Number.isFinite(time) ? [{ time, colors: colors[index] }] : [],
      );
      samples.sort((a, b) => a.time - b.time);
      return cellsOf(
        samples.map((s) => s.time),
        samples.map((s) => s.colors),
        x,
        width,
      );
    }
    const projected = following === undefined ? Number.NaN : x(following);
    const hasNext = Number.isFinite(projected);
    if (!Number.isFinite(at)) continue;
    // One with a next sample shows only where its stretch overlaps the strip.
    if (hasNext ? at >= width || projected <= 0 : at > width || at < 0) continue;
    const next = hasNext ? projected : at + 1;
    const x0 = Math.max(0, Math.min(lastPixel, Math.floor(at)));
    const x1 = Math.min(width, Math.max(x0 + 1, Math.floor(next)));
    for (let last = cells.at(-1); last !== undefined && last.x1 > x0; last = cells.at(-1)) {
      if (last.x0 < x0) {
        last.x1 = x0;
        break;
      }
      cells.pop();
    }
    if (c !== undefined) cells.push({ x0, x1, colors: c });
  }
  return cells;
}

/**
 * A color channel over time: a band painted with the color it shows at each sample, over a
 * checkerboard so its opacity reads, and a thin band per layer of an ordered blend mode beneath.
 */
export function ColorStrip({
  label,
  times,
  colors,
  playhead,
  range: span,
  width = 320,
}: ColorStripProps) {
  const check = `bp-check${useId().replace(/[^\w-]/g, '')}`;

  const [xMin, xMax] = timeSpan(times, span);
  const range = { xMin, xMax, yMin: 0, yMax: 1 };
  const x = (t: number) => modelToPlot({ x: t, y: 0 }, range, { width, height: SHOWN }).x;
  const visible = cellsOf(times, colors, x, width);
  const layers = visible.reduce((n, cell) => Math.max(n, cell.colors.length - 1), 0);
  const height = SHOWN + layers * (LAYER + GAP);
  const at = inSpan(playhead, [xMin, xMax]) ? x(playhead) : null;
  const last = visible.at(-1);
  const px =
    at !== null && last !== undefined && last.x1 - last.x0 <= 1 && at >= last.x0 && at <= last.x1
      ? last.x1 + 0.5
      : at;
  const row = (j: number) =>
    j === 0 ? { y: 0, h: SHOWN } : { y: SHOWN + (j - 1) * (LAYER + GAP) + GAP, h: LAYER };
  const bands = Array.from({ length: layers + 1 }, (_, j) => ({
    name: j === 0 ? 'shown' : `layer ${j}`,
    layer: j,
    ...row(j),
  }));
  const cells = visible.flatMap((cell) =>
    cell.colors.map((fill, j) => ({
      key: `${cell.x0}:${j}`,
      x: cell.x0,
      w: cell.x1 - cell.x0,
      ...row(j),
      fill,
    })),
  );
  return (
    <figure className="bp-strip">
      <style>{CSS}</style>
      <figcaption className="bp-strip-label">{label}</figcaption>
      <svg width={width} height={height} role="img" aria-label={label}>
        <defs>
          <pattern id={check} width={8} height={8} patternUnits="userSpaceOnUse">
            <rect className="bp-strip-check-a" width={8} height={8} />
            <rect className="bp-strip-check-b" width={4} height={4} />
            <rect className="bp-strip-check-b" x={4} y={4} width={4} height={4} />
          </pattern>
        </defs>
        {bands.map((b) => (
          <rect key={b.name} y={b.y} width={width} height={b.h} fill={`url(#${check})`} />
        ))}
        {cells.map((c) => (
          <rect
            key={c.key}
            className="bp-strip-cell"
            x={c.x}
            y={c.y}
            width={c.w}
            height={c.h}
            fill={c.fill}
          />
        ))}
        {bands.slice(1).map((b) => (
          <text key={b.name} className="bp-strip-layer-label" x={2} y={b.y + LAYER - 1}>
            {b.layer}
          </text>
        ))}
        {px !== null && <line className="bp-strip-playhead" x1={px} x2={px} y1={0} y2={height} />}
      </svg>
    </figure>
  );
}
