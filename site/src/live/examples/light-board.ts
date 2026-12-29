import {
  color,
  colorDodge,
  colorMode,
  type GpuDevice,
  gpu,
  gpuOf,
  keys,
  kit,
  layHex,
  mix,
  multiply,
  oklab,
  shaderPatch,
  toHex,
  transport,
} from '@msb235/blits/gpu';
import type { Demo } from '../demo';
import { gpuDemo } from '../gpu-demo';
import { gpuGrid, probed } from '../gpu-grid';
import { frameTime } from '../loop';
import { playPause, unrecorded } from '../play';
import { type BoardLook, HOLD, playLooks, SPOT_LAYERS } from './light-board-looks';

interface Cell {
  x: number;
  y: number;
  base: number;
}
interface Light {
  gel?: number[];
  spots?: number[];
  master?: number[];
}

// Laid on the set in this order: the gel recolors it, the spots dodge pools of light into it, and
// the master multiplies the lot down.
const BOARD = kit<Light>({
  gel: color(colorMode()),
  spots: color(colorDodge({ layers: SPOT_LAYERS })),
  master: color(multiply()),
});

const COLS = 144;
const ROWS = 72;
const ASPECT = COLS / ROWS;
const NONE = [0, 0, 0, 0];

/** A color in OKLab, as a patch's parameters. */
interface Lab extends Record<string, number> {
  L: number;
  A: number;
  B: number;
}
const lab = (rgb: number): Lab => {
  const [L = 0, A = 0, B = 0] = oklab(rgb);
  return { L, A, B };
};

/** A layer of `c` over a cell, `cov` of it. */
function layer(c: Lab, cov: number): number[] {
  return [c.L * cov, c.A * cov, c.B * cov, cov];
}

/** A number as a WGSL f32 literal. */
const f32 = (x: number) => (Number.isInteger(x) ? `${x}.0` : `${x}`);

/** The set: a back wall, a floor, three pillars, and curtains at the sides. */
function set(x: number, y: number): number {
  if (x < 0.06 || x > 0.94) return 0x3a1418;
  const pillar = [0.25, 0.5, 0.75].some((p) => Math.abs(x - p) < 0.035) && y < 0.72;
  if (pillar) return 0x5a564e;
  if (y > 0.72) return 0x3c3832;
  return toHex([0.26 + 0.08 * y, -0.01, -0.03, 1], 0) as number;
}

const CELLS: Cell[] = [];
for (let y = 0; y < ROWS; y++)
  for (let x = 0; x < COLS; x++) {
    const u = x / (COLS - 1);
    const v = y / (ROWS - 1);
    CELLS.push({ x: u, y: v, base: set(u, v) });
  }

const smooth = (t: number) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));

/** Where the spots land on the floor. */
const FLOOR = 0.84;

const UNLIT: Light = { spots: NONE };

/** A spot hung above `cx`: a beam widening down to a pool on the floor, squashed by the angle. */
function spot(c: Lab, cx: number, cell: Cell): Light {
  const dx = Math.abs(cell.x - cx) * ASPECT;
  const down = Math.min(1, cell.y / FLOOR);
  const beam = 0.5 * (0.3 + 0.7 * down) * smooth(1 - dx / (0.06 + 0.26 * down));
  const pool = smooth(1 - Math.hypot(dx, (cell.y - FLOOR) * 3) / 0.4);
  const cov = Math.max(beam, pool);
  // Unlit, it still takes its share of its role, as the WGSL's always does.
  return cov > 0 ? { spots: layer(c, cov) } : UNLIT;
}
/** The same spot in WGSL, for the GPU. */
const SPOT_WGSL = `fn board_smooth(t: f32) -> f32 {
  let u = clamp(t, 0.0, 1.0);
  return u * u * (3.0 - 2.0 * u);
}
fn board_spot(L: f32, A: f32, B: f32, cx: f32, x: f32, y: f32) -> array<f32, 4> {
  let dx = abs(x - cx) * ${f32(ASPECT)};
  let down = min(1.0, y / ${f32(FLOOR)});
  let beam = 0.5 * (0.3 + 0.7 * down) * board_smooth(1.0 - dx / (0.06 + 0.26 * down));
  let pool = board_smooth(1.0 - length(vec2f(dx, (y - ${f32(FLOOR)}) * 3.0)) / 0.4);
  let cov = max(beam, pool);
  if (cov <= 0.0) { return array<f32, 4>(0.0, 0.0, 0.0, 0.0); }
  return array<f32, 4>(L * cov, A * cov, B * cov, cov);
}`;
const FIELDS = { x: 'f32', y: 'f32' } as const;
const COLOR = { L: 'f32', A: 'f32', B: 'f32' } as const;

/** A spot standing still above `cx`. */
const still = shaderPatch<Cell, Light, Lab & { cx: number }>(0, {
  helpers: SPOT_WGSL,
  fields: FIELDS,
  params: { ...COLOR, cx: 'f32' },
  wgsl: 'out.spots = board_spot(params.L, params.A, params.B, params.cx, subject.x, subject.y);',
  at: (_, c, __, p) => spot(p, p.cx, c),
  writes: ['spots'],
});

/** A spot sweeping across the stage and back over `ms`, starting `lead` of the way in. */
const sweep = (ms: number) =>
  shaderPatch<Cell, Light, Lab & { lead: number }>(ms, {
    helpers: SPOT_WGSL,
    fields: FIELDS,
    params: { ...COLOR, lead: 'f32' },
    wgsl: `let t = fract(phase + params.lead);
    let cx = 0.2 + 0.6 * ((1.0 - cos(6.28318530718 * t)) / 2.0);
    out.spots = board_spot(params.L, params.A, params.B, cx, subject.x, subject.y);`,
    at: (phase, c, _, p) => {
      const t = (phase + p.lead) % 1;
      return spot(p, 0.2 + 0.6 * ((1 - Math.cos(2 * Math.PI * t)) / 2), c);
    },
    writes: ['spots'],
  });
const slowSweep = sweep(5000);
const fastSweep = sweep(3600);

/** A gel of `rgb` laid over the whole stage. */
const wash = (rgb: number) =>
  keys<Cell, Light>(0, [{ at: 0, delta: { gel: layer(lab(rgb), 0.7) } }]);

const dark = keys<Cell, Light>(0, [{ at: 0, delta: { master: [0, 0, 0, 1] } }]);

const LOOKS: BoardLook<Cell, Light>[] = [
  {
    name: 'Warm',
    gel: wash(0xffa850),
    spots: [0.25, 0.75].map((cx) => still.with({ ...lab(0xe0c090), cx })),
  },
  { name: 'Cool', gel: wash(0x4a78ff), spots: [slowSweep.with({ ...lab(0xa8c0e8), lead: 0 })] },
  {
    name: 'Chase',
    gel: wash(0xd040c0),
    spots: [0, 1 / 3, 2 / 3].map((lead) => fastSweep.with({ ...lab(0xd8b0e0), lead })),
  },
  { name: 'Blackout', spots: [], blackout: true },
];

export default gpuDemo((d, ready) => {
  const { root } = d;
  const wrap = document.createElement('div');
  wrap.className = 'rig';
  const el = document.createElement('canvas');
  el.width = COLS;
  el.height = ROWS;
  const row = document.createElement('div');
  row.className = 'rig-row';
  const buttons = LOOKS.map((look) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = look.name;
    row.append(b);
    return b;
  });
  const auto = document.createElement('button');
  auto.type = 'button';
  auto.textContent = 'Run the show';
  const play = document.createElement('button');
  play.type = 'button';
  row.append(auto, play);
  wrap.append(el, row);
  root.append(wrap);
  d.stops(() => wrap.remove());

  const show = transport({ history: d.history(4 * HOLD) });
  const relabel = playPause(d, show, play);
  // What the choices made before the device is ready come to: the last look, and whether the show
  // runs on from it.
  const asked = { look: undefined as number | undefined, run: false };
  let looks: Pick<ReturnType<typeof playLooks<Cell, Light>>, 'select' | 'run'> = {
    select(i) {
      asked.look = i;
      asked.run = false;
    },
    run() {
      asked.run = true;
    },
  };
  buttons.forEach((button, i) => {
    d.on(button, 'click', () => looks.select(i));
  });
  d.on(auto, 'click', () => looks.run());
  ready(start);

  function start(device: GpuDevice | null, d: Demo): undefined {
    show.sync(frameTime());
    const m = mix<Cell, Light>(
      BOARD,
      d.options('light-board', {
        transport: show,
        ...(device === null ? {} : { engine: gpu({ device }) }),
      }),
    );
    d.closes(m);

    const board = playLooks(m, LOOKS, CELLS, dark);
    let draw: () => void;
    let free = () => {};
    if (device !== null) {
      // The GPU folds every channel for every cell, and lays gel, spots, and master over the set.
      gpuOf(m).subjects(CELLS, (c) => ({ x: c.x, y: c.y }));
      const grid = gpuGrid({
        fail: d.fail,
        canvas: el,
        cols: COLS,
        rows: ROWS,
        device,
        side: gpuOf(m),
        channels: [
          { name: 'gel', axes: 18 },
          { name: 'spots', axes: 2 + 4 * SPOT_LAYERS },
          { name: 'master', axes: 4 },
        ],
        bases: CELLS.map((c) => c.base),
        body: (layStack) =>
          `${layStack('gel', 'shown')} ${layStack('spots', 'shown')} shown = blits_over_free(c4_master(i), shown);`,
        cpu: probed(m, CELLS),
      });
      draw = () => grid.draw();
      free = () => grid.destroy();
    } else {
      const ctx = el.getContext('2d') as CanvasRenderingContext2D;
      const image = ctx.createImageData(COLS, ROWS);
      const pose: Light = {};
      const layers = [NONE, NONE, NONE];
      draw = () => {
        CELLS.forEach((c, i) => {
          m.probe(c, pose);
          layers[0] = pose.gel ?? NONE;
          layers[1] = pose.spots ?? NONE;
          layers[2] = pose.master ?? NONE;
          const hex = layHex(layers, c.base);
          image.data.set([hex >> 16, (hex >> 8) & 0xff, hex & 0xff, 255], i * 4);
        });
        ctx.putImageData(image, 0, 0);
      };
    }

    const locked = unrecorded(m);
    const picks = [...buttons, auto];
    d.stops(() => {
      looks = { select() {}, run() {} };
      free();
    });
    looks = {
      select(i) {
        if (!locked()) board.select(i);
      },
      run() {
        if (!locked()) board.run();
      },
    };
    if (asked.look !== undefined) board.select(asked.look);
    if (asked.run || asked.look === undefined) board.run();
    const paint = () => {
      relabel();
      const off = locked();
      for (const b of picks) b.disabled = off;
      const { selected, running } = board.read();
      buttons.forEach((b, i) => {
        b.ariaPressed = String(i === selected);
      });
      auto.ariaPressed = String(running);
      draw();
    };
    d.frame(show, (now) => show.sync(now), paint, { settle: [m] });
  }
});
