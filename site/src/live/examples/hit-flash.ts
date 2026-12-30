import {
  color,
  colorDodge,
  difference,
  type GpuDevice,
  type GpuSide,
  gpu,
  gpuOf,
  kit,
  luminosity,
  type Mix,
  mix,
  oklab,
  shaderPatch,
  toHex,
  transport,
} from '@msb235/blits/gpu';
import type { Demo } from '../demo';
import { gpuDemo } from '../gpu-demo';
import { type Grid, gpuGrid, probed } from '../gpu-grid';
import { frameTime } from '../loop';
import { previewPicks } from './preview-picks';

interface Cell {
  x: number;
  y: number;
  base: number;
  /** How much of the cell its creature covers, for a flash's edge. */
  cov: number;
  /** Which creature covers the cell, or -1 for none. */
  who: number;
}
interface Flash {
  hit?: number[];
}

const MODES = { difference, colorDodge, luminosity };
type Mode = keyof typeof MODES;

const COLS = 160;
const ROWS = 80;
const ASPECT = COLS / ROWS;
const NONE = [0, 0, 0, 0];
/** How long a flash lasts, in ms. */
const FLASH = 380;
/** How much of a flash holds at full before it fades. */
const HOLD = 0.4;
/** How long between the hits Auto lands, in ms. */
const EVERY = 1300;

const CREATURES = [
  { x: 0.22, y: 0.56, r: 0.26, rgb: 0x3fae5a },
  { x: 0.5, y: 0.5, r: 0.32, rgb: 0xe0a030 },
  { x: 0.78, y: 0.58, r: 0.24, rgb: 0x5a7ae0 },
];

const edge = (d: number) => Math.max(0, Math.min(1, 0.5 + (d * ROWS) / 2));

/** The scene under a cell, and which creature covers it, if any, and how much. */
function scene(x: number, y: number): { base: number; who: number; cov: number } {
  for (const [who, c] of CREATURES.entries()) {
    const dx = (x - c.x) * ASPECT;
    const dy = y - c.y;
    const cov = edge(c.r - Math.hypot(dx, dy * 1.15));
    if (cov === 0) continue;
    const eye = [-0.09, 0.09].some((ex) => Math.hypot(dx - ex, dy + c.r * 0.35) < 0.045);
    const [L = 0, A = 0, B = 0] = oklab(c.rgb);
    const body = toHex([L - 0.12 * dy, A, B, 1], 0) as number;
    return { base: eye ? 0x16161c : body, who, cov };
  }
  return { base: toHex([0.24 + 0.1 * y, -0.005, -0.03, 1], 0) as number, who: -1, cov: 0 };
}

/** A number as a WGSL f32 literal. */
const f32 = (x: number) => (Number.isInteger(x) ? `${x}.0` : `${x}`);

/**
 * A flash of white over each cell of creature `who`, or of any creature for -1, over the first
 * `FLASH` ms of a pass `ms` long: held full for its first 40%, then fading out.
 */
const flashing = (ms: number) =>
  shaderPatch<Cell, Flash, { who: number }>(ms, {
    fields: { cov: 'f32', who: 'f32' },
    params: { who: 'f32' },
    wgsl: `let q = phase * ${f32(ms / FLASH)};
  let fade = select((1.0 - q) / ${f32(1 - HOLD)}, 1.0, q < ${f32(HOLD)});
  let mine = subject.who >= 0.0 && (params.who < 0.0 || subject.who == params.who);
  let a = select(0.0, subject.cov, mine && q < 1.0) * fade * fade;
  out.hit = array<f32, 4>(a, 0.0, 0.0, a);`,
    at: (phase, c, _, p) => {
      const q = (phase * ms) / FLASH;
      if (c.who < 0 || (p.who >= 0 && c.who !== p.who) || q >= 1) return {};
      const fade = q < HOLD ? 1 : (1 - q) / (1 - HOLD);
      const a = c.cov * fade * fade;
      return a > 0 ? { hit: [a, 0, 0, a] } : {};
    },
    writes: ['hit'],
  });
const flash = flashing(FLASH);
/** Every creature in turn, one every `EVERY` ms, staggered by creature. */
const rounds = flashing(EVERY * CREATURES.length).with({ who: -1 });

/** Draws the scene on the CPU, with a mix's flashes laid over it. */
function drawer(el: HTMLCanvasElement, cells: readonly Cell[]) {
  const ctx = el.getContext('2d') as CanvasRenderingContext2D;
  const image = ctx.createImageData(COLS, ROWS);
  const pose: Flash = {};
  return (m?: Mix<Cell, Flash>) => {
    cells.forEach((c, i) => {
      m?.probe(c, pose);
      const hex = toHex(pose.hit ?? NONE, c.base);
      image.data.set([hex >> 16, (hex >> 8) & 0xff, hex & 0xff, 255], i * 4);
    });
    ctx.putImageData(image, 0, 0);
  };
}

export default gpuDemo((d, ready) => {
  const { root } = d;
  const wrap = document.createElement('div');
  wrap.className = 'rig';
  const el = document.createElement('canvas');
  el.width = COLS;
  el.height = ROWS;
  el.className = 'rig-target';
  const row = document.createElement('div');
  row.className = 'rig-row';
  const button = (text: string) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = text;
    row.append(b);
    return b;
  };
  const modeButtons = (Object.keys(MODES) as Mode[]).map((n) => ({ n, b: button(n) }));
  const double = button('Double hit');
  const auto = button('Auto');
  wrap.append(el, row);
  root.append(wrap);
  d.stops(() => wrap.remove());

  const cells: Cell[] = [];
  for (let y = 0; y < ROWS; y++)
    for (let x = 0; x < COLS; x++) {
      const s = scene(x / (COLS - 1), y / (ROWS - 1));
      cells.push({ x: x / (COLS - 1), y: y / (ROWS - 1), base: s.base, cov: s.cov, who: s.who });
    }

  double.disabled = true;
  auto.disabled = true;
  let chosen: Mode = 'difference';
  let select: ((name: Mode) => void) | undefined;
  for (const item of modeButtons) {
    item.b.ariaPressed = String(item.n === chosen);
    d.on(item.b, 'click', () => {
      if (select !== undefined) return select(item.n);
      chosen = item.n;
      for (const option of modeButtons) option.b.ariaPressed = String(option.n === chosen);
    });
  }

  ready(start);

  function start(device: GpuDevice | null, d: Demo): undefined {
    const show = transport({ history: d.history(4 * EVERY) });
    show.sync(frameTime());
    interface Pick {
      mode: Mode;
      mixes: [Mix<Cell, Flash>];
      side?: GpuSide<Cell>;
    }
    const layers = 8;
    let grid: Grid | undefined;
    // With the GPU, it folds the flashes for every cell, and lays their stack over the scene.
    const regrid = ({ mixes: [m], side }: Pick) => {
      grid?.destroy();
      if (device === null || side === undefined) return;
      grid = gpuGrid({
        fail: d.fail,
        canvas: el,
        cols: COLS,
        rows: ROWS,
        device,
        side,
        channels: [{ name: 'hit', axes: 34 }],
        bases: cells.map((c) => c.base),
        body: (layStack) => layStack('hit', 'shown'),
        cpu: probed(m, cells),
      });
    };
    const picks = previewPicks<Pick>(show, (pick) => {
      regrid(pick);
      for (const { n, b } of modeButtons) b.ariaPressed = String(n === pick.mode);
    });
    const choose = (mode: Mode) => {
      if (picks.locked() || picks.current?.mode === mode) return;
      const on = picks.current === undefined || autoOn();
      // Room for eight flashes laid on one cell at once.
      const m = mix<Cell, Flash>(
        kit<Flash>({ hit: color(MODES[mode]({ layers })) }),
        d.options('hit-flash', {
          transport: show,
          ...(device === null ? {} : { engine: gpu({ device }) }),
        }),
      );
      const side = device === null ? undefined : gpuOf(m);
      side?.subjects(cells, (c) => ({ cov: c.cov, who: c.who }));
      picks.keep({ mode, mixes: [m], side });
      if (on) autoHits();
    };
    // Each hit is one voice over every cell, lighting its creature's, for one pass, leaving when
    // the pass ends. A later `start` is on the host's clock, not the mix's.
    const hit = (who: number, after = 0) => {
      const m = picks.current?.mixes[0];
      if (m === undefined) return;
      const active = m.voices('hit').filter((voice) => voice.state !== 'done');
      for (const oldest of active.slice(0, Math.max(0, active.length - (layers - 2))))
        oldest.fade({ over: 0 });
      const at = after > 0 ? { start: show.timestamp + after } : {};
      m.cue({ patch: flash.with({ who }), subjects: cells, tags: ['hit'], ...at });
    };
    d.on(double, 'click', () => {
      if (picks.locked()) return;
      hit(1);
      hit(1, 70);
    });
    // Auto is one more voice, looping for good over every cell. Whether it is on is read from the
    // mix, which a seek back puts as it was.
    const autos = () => picks.current?.mixes[0].voices('auto') ?? [];
    const autoOn = () => autos().some((v) => v.state !== 'fading');
    const autoHits = () => {
      for (const voice of autos()) {
        if (voice.state === 'fading') voice.rise({ over: 0 });
        voice.fade({ over: 0 });
      }
      picks.current?.mixes[0].cue({
        patch: rounds,
        subjects: cells,
        loop: true,
        stagger: (c) => Math.max(0, c.who) * EVERY,
        tags: ['auto'],
      });
    };
    d.on(auto, 'click', () => {
      if (picks.locked()) return;
      if (autoOn()) {
        for (const v of autos()) if (v.state !== 'fading') v.fade({ over: FLASH });
      } else autoHits();
    });
    d.on(el, 'click', (e) => {
      if (picks.locked()) return;
      const box = el.getBoundingClientRect();
      const x = Math.floor(((e.clientX - box.left) / box.width) * COLS);
      const y = Math.floor(((e.clientY - box.top) / box.height) * ROWS);
      const s = scene(x / (COLS - 1), y / (ROWS - 1));
      if (s.who >= 0) hit(s.who);
    });

    d.stops(() => {
      grid?.destroy();
      picks.close();
    });
    select = choose;
    double.disabled = false;
    auto.disabled = false;
    choose(chosen);
    const draw = device === null ? drawer(el, cells) : () => grid?.draw();
    const paint = () => {
      picks.follow();
      const locked = picks.locked();
      if (locked !== auto.disabled) {
        for (const { b } of modeButtons) b.disabled = locked;
        double.disabled = locked;
        auto.disabled = locked;
      }
      auto.ariaPressed = String(autoOn());
      draw(picks.current?.mixes[0]);
    };
    d.frame(show, (now) => show.sync(now), paint, {
      settle: () => picks.current?.mixes ?? [],
    });
  }
});
