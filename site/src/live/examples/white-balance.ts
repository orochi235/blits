import {
  color,
  divide,
  type GpuDevice,
  gpu,
  gpuOf,
  type Handle,
  keys,
  kit,
  layHex,
  mix,
  multiply,
  oklab,
  toHex,
  transport,
} from '@msb235/blits/gpu';
import type { Demo } from '../demo';
import { gpuDemo } from '../gpu-demo';
import { type GridBody, gpuGrid, probed } from '../gpu-grid';
import { frameTime } from '../loop';
import { playPause, unrecorded } from '../play';

interface Cell {
  x: number;
  y: number;
  base: number;
}
interface Balance {
  cast?: number[];
  fix?: number[];
}

// The light's color multiplies the scene; the correction divides by the same color, undoing it.
const BALANCE = kit<Balance>({ cast: color(multiply()), fix: color(divide()) });

const COLS = 144;
const ROWS = 72;
const ASPECT = COLS / ROWS;
const NONE = [0, 0, 0, 0];
/** One drift of the light, warm to cool and back, in ms. */
const PERIOD = 10000;
const GRAY = 0x808080;

/** A still life: a wall, a table, a gray card half white, an apple, a lime and a blue mug. */
function scene(x: number, y: number): number {
  const at = (cx: number, cy: number, r: number) => Math.hypot((x - cx) * ASPECT, y - cy) < r;
  if (x > 0.1 && x < 0.26 && y > 0.22 && y < 0.7) return y < 0.46 ? 0xf2f2f2 : GRAY;
  if (at(0.47, 0.62, 0.16)) return 0xc8302a;
  if (at(0.64, 0.68, 0.1)) return 0x7cb342;
  if (x > 0.76 && x < 0.9 && y > 0.4 && y < 0.78) return 0x2f5fb0;
  return y > 0.72 ? 0x8a7a68 : 0xc4c0b8;
}

const CELLS: Cell[] = [];
for (let y = 0; y < ROWS; y++)
  for (let x = 0; x < COLS; x++) {
    const u = x / (COLS - 1);
    const v = y / (ROWS - 1);
    CELLS.push({ x: u, y: v, base: scene(u, v) });
  }

const WARM = oklab(0xffb36b);
const COOL = oklab(0x9fbfff);
/** The light drifting warm, then cool, then warm again, into `channel`. */
const drift = (channel: keyof Balance) =>
  keys<Cell, Balance>(
    PERIOD,
    [
      { at: 0, delta: { [channel]: WARM } },
      { at: 0.5, delta: { [channel]: COOL } },
      { at: 1, delta: { [channel]: WARM } },
    ],
    { ease: 'ease-in-out' },
  );
const cast = drift('cast');
const fix = drift('fix');

const hex = (n: number) => `#${n.toString(16).padStart(6, '0')}`;

/** The gray card as `shown`: its color, and its OKLab chroma, how far it is from gray. */
function reading(shown: number): string {
  const [, a = 0, b = 0] = oklab(shown);
  return `gray card ${hex(shown)}  chroma ${Math.hypot(a, b).toFixed(3)}`;
}

function put(image: ImageData, i: number, rgb: number) {
  image.data.set([rgb >> 16, (rgb >> 8) & 0xff, rgb & 0xff, 255], i * 4);
}

export default gpuDemo((d, ready) => {
  const { root } = d;
  const wrap = document.createElement('div');
  wrap.className = 'rig';
  // The same scene twice, from one probe a cell: under the light alone, and with the correction
  // laid over it too.
  const view = (title: string) => {
    const fig = document.createElement('figure');
    const el = document.createElement('canvas');
    el.width = COLS;
    el.height = ROWS;
    const caption = document.createElement('figcaption');
    caption.textContent = title;
    const read = document.createElement('p');
    read.className = 'rig-read';
    fig.append(el, caption, read);
    return { fig, el, read };
  };
  const lightOnly = view('under the light');
  const corrected = view('corrected');
  const pair = document.createElement('div');
  pair.className = 'rig-pair';
  pair.append(lightOnly.fig, corrected.fig);
  const slider = (label: string, value: number) => {
    const row = document.createElement('label');
    row.className = 'rig-row';
    const tag = document.createElement('span');
    tag.className = 'rig-label';
    tag.textContent = label;
    const input = document.createElement('input');
    input.type = 'range';
    input.min = '0';
    input.max = '1';
    input.step = '0.01';
    input.value = String(value);
    row.append(tag, input);
    return { row, input };
  };
  const castWeight = slider('Cast weight', 1);
  const fixWeight = slider('Correction weight', 0.5);
  const controls = document.createElement('div');
  controls.className = 'rig-row';
  const play = document.createElement('button');
  play.type = 'button';
  controls.append(play);
  wrap.append(pair, castWeight.row, fixWeight.row, controls);
  root.append(wrap);
  d.stops(() => wrap.remove());

  ready(start);

  function start(device: GpuDevice | null, d: Demo): undefined {
    // Both voices loop on one period, cued together, so the correction divides by the very color
    // the cast multiplies by, whichever way the light has drifted. Their weights are the sliders.
    const show = transport({ history: d.history(2 * PERIOD) });
    show.sync(frameTime());
    const m = mix<Cell, Balance>(
      BALANCE,
      d.options('white-balance', {
        transport: show,
        ...(device === null ? {} : { engine: gpu({ device }) }),
      }),
    );
    d.closes(m);
    const lit: Handle = m.cue({
      patch: cast,
      subjects: CELLS,
      loop: true,
      name: 'cast',
      weight: Number(castWeight.input.value),
    });
    const fixed: Handle = m.cue({
      patch: fix,
      subjects: CELLS,
      loop: true,
      name: 'correction',
      weight: Number(fixWeight.input.value),
    });
    const locked = unrecorded(m);
    d.on(castWeight.input, 'input', () => {
      if (locked()) return;
      lit.weight = Number(castWeight.input.value);
    });
    d.on(fixWeight.input, 'input', () => {
      if (locked()) return;
      fixed.weight = Number(fixWeight.input.value);
    });
    const relabel = playPause(d, show, play);

    // The gray card's middle, for the readouts.
    const card = CELLS.reduce((a, c) =>
      c.base === GRAY && Math.hypot(c.x - 0.18, c.y - 0.58) < Math.hypot(a.x - 0.18, a.y - 0.58)
        ? c
        : a,
    );
    const pose: Balance = {};
    // Both layers over the scene, rounded to a hex color once, so a full correction gives back the
    // color the light fell on.
    const layers = [NONE, NONE];
    const balanced = (c: Cell) => {
      layers[0] = pose.cast ?? NONE;
      layers[1] = pose.fix ?? NONE;
      return layHex(layers, c.base);
    };
    const readouts = () => {
      m.probe(card, pose);
      lightOnly.read.textContent = reading(toHex(pose.cast ?? NONE, card.base));
      corrected.read.textContent = reading(balanced(card));
    };
    let draw: () => void;
    let free = () => {};
    if (device !== null) {
      // The GPU folds both channels for every cell, and lays them over the scene for each view.
      gpuOf(m).subjects(CELLS, () => ({}));
      const grid = (el: HTMLCanvasElement, body: GridBody) =>
        gpuGrid({
          fail: d.fail,
          canvas: el,
          cols: COLS,
          rows: ROWS,
          device,
          side: gpuOf(m),
          channels: [
            { name: 'cast', axes: 4 },
            { name: 'fix', axes: 18 },
          ],
          bases: CELLS.map((c) => c.base),
          body,
          cpu: probed(m, CELLS),
        });
      const lit = grid(lightOnly.el, 'shown = blits_over_free(c4_cast(i), under);');
      d.stops(() => lit.destroy());
      const both = grid(
        corrected.el,
        (layStack) => `shown = blits_over_free(c4_cast(i), under); ${layStack('fix', 'shown')}`,
      );
      draw = () => {
        lit.draw();
        both.draw();
      };
      free = () => both.destroy();
    } else {
      const ctxOf = (el: HTMLCanvasElement) => {
        const ctx = el.getContext('2d');
        if (ctx === null) throw new Error('the browser could not provide a canvas context.');
        return ctx;
      };
      const a = { ctx: ctxOf(lightOnly.el), image: new ImageData(COLS, ROWS) };
      const b = { ctx: ctxOf(corrected.el), image: new ImageData(COLS, ROWS) };
      draw = () => {
        CELLS.forEach((c, i) => {
          m.probe(c, pose);
          put(a.image, i, toHex(pose.cast ?? NONE, c.base));
          put(b.image, i, balanced(c));
        });
        a.ctx.putImageData(a.image, 0, 0);
        b.ctx.putImageData(b.image, 0, 0);
      };
    }
    d.stops(() => free());
    d.frame(
      show,
      (now) => show.sync(now),
      () => {
        relabel();
        const off = locked();
        castWeight.input.disabled = off;
        fixWeight.input.disabled = off;
        castWeight.input.value = String(lit.weight);
        fixWeight.input.value = String(fixed.weight);
        draw();
        readouts();
      },
      { settle: [m] },
    );
  }
});
