import {
  color,
  type GpuDevice,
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

  // The picks live out here, so one made before the device is ready still counts.
  let mode: Mode = 'hardMix';
  let onMap = () => {};
  let onMode = () => {};
  const paintMap = (name: string) => {
    const f = MAPS[name] as (x: number, y: number) => number;
    for (const c of cells) c.base = base(f(c.x, c.y));
    maps.buttons.forEach((b) => {
      b.ariaPressed = String(b.textContent === name);
    });
    onMap();
  };
  const pressMode = (next: Mode) => {
    mode = next;
    modes.buttons.forEach((b) => {
      b.ariaPressed = String(b.textContent === mode);
    });
  };
  const pickMode = (next: Mode) => {
    if (mode === next) return;
    pressMode(next);
    onMode();
  };
  for (const b of maps.buttons) d.on(b, 'click', () => paintMap(b.textContent ?? ''));
  for (const b of modes.buttons) d.on(b, 'click', () => pickMode(b.textContent as Mode));
  paintMap('iris');
  pressMode(mode);

  ready(start);

  function start(device: GpuDevice | null, d: Demo): void {
    const ctx = device === null ? el.getContext('2d') : null;
    if (device === null && ctx === null)
      throw new Error('the browser could not provide a canvas context.');
    let grid: Grid | undefined;
    // With the GPU, it folds the level and lays it over the map; the grid holds the map's colors,
    // so a new map or a new mix makes it again.
    const regrid = () => {
      grid?.destroy();
      grid = undefined;
      if (device === null || m === undefined) return;
      gpuOf(m).subjects(cells, () => ({}));
      grid = gpuGrid({
        canvas: el,
        cols: COLS,
        rows: ROWS,
        device,
        side: gpuOf(m),
        channels: [{ name: 'w', axes: 18 }],
        bases: cells.map((c) => c.base),
        body: (layStack) => layStack('w', 'shown'),
        cpu: probed(m, cells),
      });
    };

    // Pausing stops the transport; dragging seeks the level's voice.
    const show = transport({ history: d.history(2 * PERIOD) });
    show.sync(frameTime());
    let m: Mix<Cell, Wipe> | undefined;
    let sweep: Handle | undefined;
    type Pick = { at: number; seq: number; mode: Mode; mix: Mix<Cell, Wipe>; sweep: Handle };
    const picks: Pick[] = [];
    // History restores old mixes to the transport. Some future mixes can still be on it as well.
    const detach = (mix: Mix<Cell, Wipe>) => {
      try {
        show.drop(mix);
      } catch {
        // It was already dropped in the history that is being shown.
      } finally {
        mix.close();
      }
    };
    let current: Pick | undefined;
    const restore = (pick: Pick) => {
      if (pick === current) return;
      current = pick;
      pressMode(pick.mode);
      m = pick.mix;
      sweep = pick.mix.voices().find((h) => h.id === pick.sweep.id) ?? pick.sweep;
      regrid();
      drawn = -1;
    };
    const pickAt = (at: number, seq: number) => {
      for (let i = picks.length - 1; i >= 0; i--) {
        const pick = picks[i];
        if (pick && (pick.at < at || (pick.at === at && pick.seq <= seq))) return pick;
      }
      return picks[0];
    };
    const place = scrubbed(
      d,
      show,
      play,
      scrub,
      PERIOD,
      () => [sweep],
      () => {
        drawn = -1;
        render();
      },
    );
    play.disabled = false;
    scrub.disabled = false;
    let preparing: Mix<Cell, Wipe> | undefined;
    const choose = () => {
      const at = place();
      const previous = m;
      const next = mix<Cell, Wipe>(
        kit<Wipe>({ w: color(MODES[mode]()) }),
        d.options(`threshold-wipe: ${mode}`, {
          transport: show,
          ...(device === null ? {} : { engine: gpu({ device }) }),
        }),
      );
      preparing = next;
      const voice = next.cue({ patch: level, subjects: cells, loop: true, seek: at });
      const then = current;
      // A pick made after seeking back replaces the future picks the tape cuts.
      if (then !== undefined)
        for (const discarded of picks.splice(picks.indexOf(then) + 1)) detach(discarded.mix);
      if (previous !== undefined) show.drop(previous);
      const pick = { at: show.now, seq: show.seq, mode, mix: next, sweep: voice };
      picks.push(pick);
      preparing = undefined;
      restore(pick);
    };
    onMode = () => {
      choose();
      render();
    };
    onMap = () => {
      regrid();
      drawn = -1;
      render();
    };

    let drawn = -1;
    let draw: () => void;
    if (ctx === null) draw = () => grid?.draw();
    else {
      const image = ctx.createImageData(COLS, ROWS);
      const pose: Wipe = {};
      draw = () => {
        cells.forEach((c, i) => {
          m?.probe(c, pose);
          const hex = toHex(pose.w ?? NONE, c.base);
          image.data.set([hex >> 16, (hex >> 8) & 0xff, hex & 0xff, 255], i * 4);
        });
        ctx.putImageData(image, 0, 0);
      };
    }
    const render = () => {
      scrub.value = String(place());
      if (show.seq === drawn) return;
      drawn = show.seq;
      draw();
    };
    const unseek = show.onSeek(({ at, frame }) => {
      const pick = pickAt(at, frame);
      if (pick !== undefined) restore(pick);
      render();
    });
    d.stops(() => {
      onMap = () => {};
      onMode = () => {};
      unseek();
      grid?.destroy();
      if (preparing) detach(preparing);
      for (const pick of picks) detach(pick.mix);
      picks.length = 0;
    });
    choose();
    d.frame(
      show,
      (t) => {
        show.sync(t);
        const pick = pickAt(show.now, show.seq);
        if (pick?.mix.now === show.now && pick.mix.voices().some((h) => h.id === pick.sweep.id))
          restore(pick);
        // Keep all picks at the oldest reachable timestamp: a pause can fill it with frames.
        const earliest = pickAt(show.horizon, Number.NEGATIVE_INFINITY);
        if (earliest !== undefined)
          for (const expired of picks.splice(0, picks.indexOf(earliest))) detach(expired.mix);
        render();
      },
      { settle: () => picks.map((pick) => pick.mix) },
    );
  }
});
