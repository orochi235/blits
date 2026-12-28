import {
  color,
  type GpuDevice,
  type GpuSide,
  gpu,
  gpuOf,
  type Handle,
  hardMix,
  kit,
  linearLight,
  type Mix,
  mix,
  shaderPatch,
  toHex,
  transport,
  vividLight,
} from '@msb235/blits/gpu';
import type { Demo } from '../demo';
import { gpuDemo } from '../gpu-demo';
import { type Grid, gpuGrid, probed } from '../gpu-grid';
import { frameTime } from '../loop';
import { scrubbed } from '../play';
import { previewPicks } from './preview-picks';

interface Cell {
  x: number;
  y: number;
  base: number;
}
interface Wipe {
  w?: number[];
}

const MODES = { hardMix, vividLight, linearLight };
type Mode = keyof typeof MODES;
interface Choice {
  map: string;
  mode: Mode;
}

const COLS = 160;
const ROWS = 80;
const ASPECT = COLS / ROWS;
/** One sweep of the level, up and back down, in ms. */
const PERIOD = 6000;
const NONE = [0, 0, 0, 0];

/** Smooth noise in [0, 1], a few octaves of interpolated lattice values. */
function clouds(x: number, y: number): number {
  const hash = (i: number, j: number) => {
    const s = Math.sin(i * 127.1 + j * 311.7) * 43758.5453;
    return s - Math.floor(s);
  };
  const smooth = (t: number) => t * t * (3 - 2 * t);
  let sum = 0;
  let amp = 0.5;
  let f = 3;
  for (let o = 0; o < 4; o++, amp /= 2, f *= 2) {
    const i = Math.floor(x * f);
    const j = Math.floor(y * f);
    const u = smooth(x * f - i);
    const v = smooth(y * f - j);
    const top = hash(i, j) + (hash(i + 1, j) - hash(i, j)) * u;
    const bottom = hash(i, j + 1) + (hash(i + 1, j + 1) - hash(i, j + 1)) * u;
    sum += amp * (top + (bottom - top) * v);
  }
  return sum / 0.9375;
}

/** The maps the level sweeps through: where each is lightest goes first. */
const MAPS: Record<string, (x: number, y: number) => number> = {
  iris: (x, y) => 1 - Math.min(1, Math.hypot((x - 0.5) * ASPECT, y - 0.5) / 1.15),
  diagonal: (x, y) => (x * ASPECT + y) / (ASPECT + 1),
  clouds,
};

/** A map's value as a color, each channel a little apart so the edge passes through color. */
function base(m: number): number {
  const c = (v: number) => Math.round(255 * Math.max(0, Math.min(1, v)));
  return (c(m + 0.05) << 16) | (c(m) << 8) | c(m - 0.05);
}

/** The level: a gray rising from black to white and back, eased at each end. */
const level = shaderPatch<Cell, Wipe>(PERIOD, {
  wgsl: `let s = (1.0 - cos(6.28318530718 * phase)) / 2.0;
out.w = array<f32, 4>(select(0.0, pow(s, 1.0 / 3.0), s > 0.0), 0.0, 0.0, 1.0);`,
  at: (phase) => {
    const s = (1 - Math.cos(2 * Math.PI * phase)) / 2;
    // A gray's OKLab lightness is the cube root of its linear value.
    return { w: [Math.cbrt(s), 0, 0, 1] };
  },
  writes: ['w'],
});

export default gpuDemo((d, ready) => {
  const { root } = d;
  const wrap = document.createElement('div');
  wrap.className = 'rig';
  const el = document.createElement('canvas');
  el.width = COLS;
  el.height = ROWS;
  const row = (label: string, names: string[]) => {
    const r = document.createElement('div');
    r.className = 'rig-row';
    const tag = document.createElement('span');
    tag.className = 'rig-label';
    tag.textContent = label;
    r.append(tag);
    const buttons = names.map((n) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.textContent = n;
      r.append(b);
      return b;
    });
    return { r, buttons };
  };
  const maps = row('Map', Object.keys(MAPS));
  const modes = row('Mode', Object.keys(MODES));
  const controls = document.createElement('div');
  controls.className = 'rig-row';
  const play = document.createElement('button');
  play.type = 'button';
  play.disabled = true;
  play.textContent = 'Play';
  const scrub = document.createElement('input');
  scrub.type = 'range';
  scrub.disabled = true;
  scrub.min = '0';
  scrub.max = String(PERIOD);
  scrub.step = 'any';
  scrub.value = '0';
  scrub.ariaLabel = 'Where the level is in its sweep';
  controls.append(play, scrub);
  wrap.append(el, maps.r, modes.r, controls);
  root.append(wrap);
  d.stops(() => wrap.remove());

  const cells: Cell[] = [];
  for (let y = 0; y < ROWS; y++)
    for (let x = 0; x < COLS; x++) cells.push({ x: x / (COLS - 1), y: y / (ROWS - 1), base: 0 });

  // The choices live out here, so one made before the device is ready still counts.
  let chosen: Choice = { map: 'iris', mode: 'hardMix' };
  let remix: { pick(): void; locked(): boolean } | undefined;
  const press = ({ map, mode }: Choice) => {
    for (const b of maps.buttons) b.ariaPressed = String(b.textContent === map);
    for (const b of modes.buttons) b.ariaPressed = String(b.textContent === mode);
  };
  const choose = (next: Partial<Choice>) => {
    if (remix?.locked()) return;
    chosen = { ...chosen, ...next };
    press(chosen);
    remix?.pick();
  };
  for (const b of maps.buttons) d.on(b, 'click', () => choose({ map: b.textContent ?? '' }));
  for (const b of modes.buttons) d.on(b, 'click', () => choose({ mode: b.textContent as Mode }));
  press(chosen);

  ready(start);

  function start(device: GpuDevice | null, d: Demo): void {
    const ctx = device === null ? el.getContext('2d') : null;
    if (device === null && ctx === null)
      throw new Error('the browser could not provide a canvas context.');
    interface Pick extends Choice {
      mixes: [Mix<Cell, Wipe>];
      sweep: Handle;
      side?: GpuSide<Cell>;
    }
    const show = transport({ history: d.history(2 * PERIOD) });
    show.sync(frameTime());
    let grid: Grid | undefined;
    // With the GPU, it folds the level and lays it over the map, whose colors the grid holds.
    const regrid = ({ mixes: [m], side }: Pick) => {
      grid?.destroy();
      if (device === null || side === undefined) return;
      grid = gpuGrid({
        canvas: el,
        cols: COLS,
        rows: ROWS,
        device,
        side,
        channels: [{ name: 'w', axes: 18 }],
        bases: cells.map((c) => c.base),
        body: (layStack) => layStack('w', 'shown'),
        cpu: probed(m, cells),
      });
    };
    const picks = previewPicks<Pick>(show, (pick) => {
      chosen = { map: pick.map, mode: pick.mode };
      press(chosen);
      const map = MAPS[pick.map] as (x: number, y: number) => number;
      for (const c of cells) c.base = base(map(c.x, c.y));
      regrid(pick);
    });
    // Pausing stops the transport; dragging seeks the level's voice.
    const place = scrubbed(d, show, play, scrub, PERIOD, () => [picks.current?.sweep]);
    play.disabled = false;
    scrub.disabled = false;
    // Each choice makes the mix again, its sweep carrying on from where it was.
    const pick = () => {
      const at = place();
      const m = mix<Cell, Wipe>(
        kit<Wipe>({ w: color(MODES[chosen.mode]()) }),
        d.options(`threshold-wipe: ${chosen.mode}`, {
          transport: show,
          ...(device === null ? {} : { engine: gpu({ device }) }),
        }),
      );
      const sweep = m.cue({ patch: level, subjects: cells, loop: true, seek: at });
      const side = device === null ? undefined : gpuOf(m);
      side?.subjects(cells, () => ({}));
      picks.keep({ ...chosen, mixes: [m], sweep, side });
    };
    d.stops(() => {
      const pick = () => {};
      locked = () => false;
      grid?.destroy();
      picks.close();
    });

    const image = ctx?.createImageData(COLS, ROWS);
    const pose: Wipe = {};
    const draw = () => {
      if (!ctx || !image) return grid?.draw();
      cells.forEach((c, i) => {
        picks.current?.mixes[0].probe(c, pose);
        const hex = toHex(pose.w ?? NONE, c.base);
        image.data.set([hex >> 16, (hex >> 8) & 0xff, hex & 0xff, 255], i * 4);
      });
      ctx.putImageData(image, 0, 0);
    };
    const paint = () => {
      picks.follow();
      const off = picks.locked();
      if (off !== maps.buttons[0]?.disabled) {
        for (const b of maps.buttons) b.disabled = off;
        for (const b of modes.buttons) b.disabled = off;
      }
      scrub.value = String(place());
      draw();
    };
    remix = { pick, locked: picks.locked };
    pick();
    d.frame(show, (now) => show.sync(now), paint, {
      settle: () => picks.current?.mixes ?? [],
    });
  }
});
