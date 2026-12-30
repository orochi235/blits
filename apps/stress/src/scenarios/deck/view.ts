import type { Deck } from './build';
import { MAX_X, SLIDE_MS } from './build';

const MARGIN = 16;

/** The slide the mix clock is on: each of its builds a card sliding in to its `x` as its opacity comes up. */
export function draw(d: Deck, ctx: CanvasRenderingContext2D, w: number, h: number): void {
  const last = d.builds.at(-1)?.slide ?? 0;
  const slide = Math.floor(d.m.now / SLIDE_MS);
  if (slide < 0 || slide > last) return;
  d.m.pull(d.elems, { x: d.x, opacity: d.opacity });
  const mine = d.builds.filter((b) => b.slide === slide);
  const count = mine.length;
  const inner = Math.max(0, w - 2 * MARGIN);
  ctx.fillStyle = '#e8eefc';
  ctx.font = '600 15px system-ui, sans-serif';
  const header = Math.min(40, (h * 2) / 3);
  if (header >= 26) ctx.fillText(`slide ${slide + 1} of ${last + 1}`, MARGIN, 26, inner);
  const row = (h - header - Math.min(8, h / 9)) / Math.max(count, 1);
  const cardHeight = Math.min(64, row, Math.max(4, row - 10));
  // At most 180 px, and narrow enough on a small canvas to leave room to travel.
  const cardWidth = Math.min(180, inner * 0.6);
  const inset = Math.min(10, cardWidth / 8);
  const baseline = ctx.textBaseline;
  ctx.textBaseline = 'middle';
  const labelHeight = Math.min(15, cardHeight - 2);
  if (labelHeight >= 1) ctx.font = `600 ${labelHeight}px system-ui, sans-serif`;
  mine.forEach((b, k) => {
    if (d.m.now < b.start) return;
    const a = d.opacity[b.i] as number;
    const x = MARGIN + ((d.x[b.i] as number) / MAX_X) * (inner - cardWidth);
    ctx.globalAlpha = Math.max(0, Math.min(1, a));
    ctx.fillStyle = `hsl(${(b.build * 55 + 200) % 360} 65% 55%)`;
    const top = header + k * row;
    ctx.fillRect(x, top, cardWidth, cardHeight);
    ctx.fillStyle = '#0b0c0f';
    if (labelHeight >= 1)
      ctx.fillText(`build ${b.build}`, x + inset, top + cardHeight / 2, cardWidth - 2 * inset);
  });
  ctx.globalAlpha = 1;
  ctx.textBaseline = baseline;
}
