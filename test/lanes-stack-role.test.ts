import { expect, it } from 'vitest';
import {
  angle,
  color,
  difference,
  hardLight,
  kit,
  layersOf,
  mix,
  oklab,
  overlay,
  patch,
  role,
  sum,
  vec,
} from '../src/index.js';

interface Cell {
  x: number;
}
type Pose = { c: number[] };
const disc = (L: number, a: number, b: number, r: number) =>
  patch<Cell, Pose>(
    1000,
    (phase, s) => {
      const cov = Math.min(1, Math.max(0, 0.5 + (r - Math.abs(s.x - phase)) * 20));
      return { c: [L * cov, a * cov, b * cov, cov] };
    },
    { writes: ['c'] },
  );

/** Subject 29's pose at 450, after every subject was probed at 200. */
function read(lanes: boolean, visit: boolean): number[] {
  const cells = Array.from({ length: 129 }, (_, i) => ({ x: i / 128 }));
  const m = mix<Cell, Pose>(kit<Pose>({ c: color(overlay()) }), { lanes });
  m.sync(0);
  m.cue({ patch: disc(0.63, 0.22, 0.13, 0.2037), subjects: cells, loop: true, role: 'a' });
  m.cue({ patch: disc(0.45, -0.03, -0.19, 0.2551), subjects: cells, loop: true });
  m.cue({ patch: disc(0.8, 0, 0.1, 0.4019), subjects: cells, loop: true, role: 'a', weight: 0.5 });
  if (visit) {
    m.sync(200);
    for (const c of cells) m.probe(c);
  }
  m.sync(450);
  return [...m.probe(cells[29] as Cell).c];
}

it('folds an ordered blend mode role on lanes as the general path does, after an earlier frame', () => {
  const general = read(false, true);
  const laned = read(true, true);
  for (const [i, v] of laned.entries()) expect(v).toBeCloseTo(general[i] as number, 9);
});

it.each([false, true])(
  'clips an ordered role only once after its last member, lanes %s',
  (lanes) => {
    const cell = { x: 0 };
    const inputs = [0x0000ff, 0x00ff00, 0x808080].map((hex) => oklab(hex));
    const channel = color(hardLight());
    const expected =
      channel.scale?.(
        (inputs[0] as number[]).map((_, i) =>
          inputs.reduce((sum, value) => sum + (value[i] as number) / 3, 0),
        ),
        1,
      ) ?? [];
    for (const order of [
      [0, 1, 2],
      [2, 1, 0],
    ]) {
      const m = mix<Cell, Pose>(kit({ c: channel }), { lanes });
      m.sync(0);
      for (const i of order) {
        const c = inputs[i] as number[];
        m.cue({
          patch: patch<Cell, Pose>(1000, () => ({ c }), { writes: ['c'] }),
          role: 'paint',
          subjects: [cell],
        });
      }
      const got = m.probe(cell).c;
      for (const [i, value] of got.entries()) expect(value).toBeCloseTo(expected[i] as number, 9);
      m.close();
    }
  },
);

const two = color(difference({ layers: 2 }));
const white = oklab(0xffffff);
/** White inverting what is under it twice, in both of the channel's layers. */
const both = two.merge(white, white);
const lay = (c: number[], channel = 'c') =>
  patch<Cell, Record<string, number[]>>(1000, () => ({ [channel]: c }), { writes: [channel] });

it.each([false, true])('lays one layer for a role of one member, lanes %s', (lanes) => {
  const cell = { x: 0 };
  const red = oklab(0xff0000);
  const m = mix<Cell, Record<string, number[]>>(kit({ c: two }), { lanes });
  m.sync(0);
  const held = m.cue({ patch: lay(both), role: 'paint', subjects: [cell], weight: 1 });
  m.cue({ patch: lay(red), subjects: [cell] });
  const seen = () => m.probe(cell).c as number[];
  expect(seen()[1]).toBe(2);
  for (const [i, x] of [1, 1, 1, 1, 1, 0, 0, 1].entries()) expect(seen()[2 + i]).toBeCloseTo(x, 6);
  // Fading, it is still the one layer, at the weight it has left.
  held.weight = 0.25;
  m.sync(1);
  expect(seen()[1]).toBe(2);
  expect(seen()[5]).toBeCloseTo(0.25, 6);
  expect(seen()[6]).toBeCloseTo(1, 6);
  // A second member at a trace of weight moves it by no more than that trace.
  held.weight = 1;
  m.cue({ patch: lay(red), role: 'paint', subjects: [cell], weight: 1e-6 });
  m.sync(2);
  for (const [i, x] of [1, 1, 1, 1, 1, 0, 0, 1].entries()) expect(seen()[2 + i]).toBeCloseTo(x, 4);
  m.close();
});

it('leaves a voice outside a role every layer of its stack', () => {
  const cell = { x: 0 };
  const m = mix<Cell, Record<string, number[]>>(kit({ c: two }));
  m.sync(0);
  m.cue({ patch: lay(both), subjects: [cell] });
  expect(layersOf(m.probe(cell).c as number[])).toHaveLength(2);
});

for (const [name, straight] of [
  ['numbers', true],
  ['a heading', false],
] as const)
  it.each([false, true])(`lays one layer for a role in a vec beside ${name}, lanes %s`, (lanes) => {
    const cell = { x: 0 };
    const pair = vec([straight ? sum() : angle(), two] as const) as unknown as typeof two;
    const m = mix<Cell, Record<string, number[]>>(kit({ c: pair }), { lanes });
    m.sync(0);
    m.cue({ patch: lay([0.5, ...both]), role: 'paint', subjects: [cell] });
    m.cue({ patch: lay([0, ...two.merge(oklab(0xff0000), [0, 0, 0, 0])]), subjects: [cell] });
    const got = m.probe(cell).c as number[];
    expect(got[0]).toBeCloseTo(0.5, 9);
    expect(got[2]).toBe(2);
    for (const [i, x] of [1, 1, 1, 1, 1, 0, 0, 1].entries()) expect(got[3 + i]).toBeCloseTo(x, 6);
    m.close();
  });

it('lays one layer for a role folded from flat arrays', () => {
  for (const [channel, value] of [
    [two, both],
    [vec([sum(), two] as const) as unknown as typeof two, [0.5, ...both]],
  ] as const) {
    const fold = role(channel);
    const out = new Float64Array(fold.axes);
    fold(
      value,
      value.map(() => 1),
      1,
      out,
      0,
    );
    expect(out[fold.axes - 9]).toBe(1);
  }
});

it('clips an ordered member of a vec once where a role weighs its axes apart', () => {
  const cell = { x: 0 };
  const hexes = [0x0000ff, 0x00ff00, 0x808080];
  const pair = vec([sum(), color(hardLight())] as const) as unknown as typeof two;
  const layer = (order: number[], axes: boolean) => {
    const m = mix<Cell, Record<string, number[]>>(kit({ c: pair }));
    m.sync(0);
    for (const i of order) {
      const c = [0, ...oklab(hexes[i] as number), ...new Array(14).fill(0)];
      const weigh = axes ? { axes: { c: [0.5, ...new Array(18).fill(1)] } } : {};
      m.cue({ patch: lay(c), role: 'paint', subjects: [cell], ...weigh });
    }
    return (m.probe(cell).c as number[]).slice(3, 7);
  };
  const want = layer([0, 1, 2], true);
  for (const [i, x] of layer([2, 1, 0], true).entries())
    expect(x).toBeCloseTo(want[i] as number, 9);
});

const hard = color(hardLight());
/** A `vec` holding `hard`, and where in its axes that member starts. */
const holding = (name: string): [typeof two, number] =>
  name === 'heading'
    ? [vec([angle(), hard] as const) as unknown as typeof two, 1]
    : name === 'number'
      ? [vec([sum(), hard] as const) as unknown as typeof two, 1]
      : [vec([sum(), vec([angle(), hard] as const)] as const) as unknown as typeof two, 2];

it.each(['heading', 'number', 'nested'].flatMap((n) => [false, true].map((l) => [n, l] as const)))(
  'clips an ordered member of a vec once in a role, beside a %s, lanes %s',
  (name, lanes) => {
    const [channel, at] = holding(name);
    const inputs = [0x0000ff, 0x00ff00, 0x808080].map((hex) => oklab(hex));
    const mean = [0, 1, 2, 3].map((i) => inputs.reduce((n, v) => n + (v[i] as number) / 3, 0));
    const layer = hard.scale?.(mean, 1) as number[];
    const cells = [{ x: 0 }, { x: 1 }];
    for (const order of [
      [0, 1, 2],
      [2, 1, 0],
    ]) {
      const m = mix<Cell, Record<string, number[]>>(kit({ c: channel }), { lanes });
      m.sync(0);
      for (const i of order) {
        const c = new Array<number>((channel.rest as number[]).length).fill(0);
        c[0] = 0.5;
        (inputs[i] as number[]).forEach((x, a) => {
          c[at + a] = x;
        });
        m.cue({ patch: lay(c), role: 'paint', subjects: cells, loop: true });
      }
      // The first read of a subject takes the general path; later ones its lane.
      for (const t of [10, 20, 30]) {
        m.sync(t);
        for (const cell of cells) {
          const got = m.probe(cell).c as number[];
          expect(got[0]).toBeCloseTo(0.5, 9);
          for (const [i, x] of layer.entries()) expect(got[at + i]).toBeCloseTo(x, 9);
        }
      }
      m.close();
    }
  },
);
