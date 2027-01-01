import { readFileSync } from 'node:fs';
import { describe, expect, it, vi } from 'vitest';
import { kit, sum } from '../../../src/engine/fold/channels.js';
import { sameSpace } from '../../../src/engine/fold/vec/memberspace.js';
import { mix } from '../../../src/engine/mix/mixer.js';
import { affine, color, ink, quat, type Resting, vec } from '../../../src/index.js';
import { release } from '../../../src/shared.js';
import { play, type Show } from '../../../src/show.js';
import { spaceOf } from '../../../src/values/motion/laws/spaces.js';
import { spring } from '../../../src/values/motion/motion.js';
import { keys, patch } from '../../../src/values/motion/patch.js';

interface Pose {
  x: number;
}
interface Part {
  id: string;
}

describe('two copies of blits', () => {
  it('read a keys patch the other copy made, easing included', async () => {
    // A query makes a second instance of the module, as a second install of the package would.
    const path = '../../../src/values/motion/patch.js?copy';
    const other = (await import(
      /* @vite-ignore */ path
    )) as typeof import('../../../src/values/motion/patch.js');
    expect(other.keys).not.toBe(keys);
    const stops = [
      { at: 0, delta: { x: 0 } },
      { at: 1, delta: { x: 100 } },
    ];
    const read = (k: typeof keys) => {
      const m = mix<Part, Pose>(kit<Pose>({ x: sum() }));
      m.cue({ patch: k<Part, Pose>(1000, stops, { ease: 'ease-in' }), start: 0 });
      m.sync(500);
      return m.probe({ id: 'a' }).x;
    };
    expect(read(other.keys)).toBe(read(keys));
    expect(read(keys)).toBeLessThan(40);
  });

  it("run a spring the other copy made as a motion, on this copy's lanes, reading the same", async () => {
    const path = '../../../src/values/motion/motion.js?copy';
    const other = (await import(
      /* @vite-ignore */ path
    )) as typeof import('../../../src/values/motion/motion.js');
    expect(other.spring).not.toBe(spring);
    const read = (s: typeof spring) => {
      const m = mix<Part, Pose>(kit<Pose>({ x: sum() }), { lanes: true });
      const p = s<Part, Pose>('x', { from: 0, to: 100 });
      // A spring on lanes is filled from its state; one off them is asked through `at`.
      let asked = 0;
      const at = p.at.bind(p);
      p.at = (phase, subject, setting) => {
        asked++;
        return at(phase, subject, setting);
      };
      const h = m.cue({ patch: p, start: 0 });
      const a = { id: 'a' };
      const xs: number[] = [];
      for (let t = 0; t <= 400; t += 16) {
        if (t === 160) h.to(a, 40);
        m.sync(t);
        xs.push(m.probe(a).x);
      }
      return { xs, asked, read: h.read(a) };
    };
    const theirs = read(other.spring);
    const ours = read(spring);
    expect(ours.asked).toBe(0);
    expect(theirs.asked).toBe(0);
    expect(theirs.xs).toEqual(ours.xs);
    expect(theirs.read).toEqual(ours.read);
    expect(ours.read).toBeDefined();
  });

  it("place a show the other copy plays as this copy's own play does", async () => {
    // A whole second graph, so the engine modules `play` leans on are the other copy's too.
    vi.resetModules();
    const other = (await import('../../../src/show.js')) as typeof import('../../../src/show.js');
    expect(other.play).not.toBe(play);
    const flat = (ms: number) => patch<Part, Pose>(ms, () => ({ x: 1 }), { writes: ['x'] });
    const starts = (p: typeof play, show: Show, slow?: number) => {
      const m = mix<Part, Pose>(kit<Pose>({ x: sum() }), { history: { ms: 5000 } });
      m.sync(0);
      const h = p(m, show, {
        one: (_params, { length }) => flat(length ?? 1000),
        long: () => flat(1000),
        two: () => [{ patch: flat(300) }, { patch: flat(300) }],
      });
      for (let t = 50; t <= 1500; t += 50) {
        if (t === slow) (h.cues[0]?.[0] as { rate: number }).rate = 0.5;
        m.sync(t);
      }
      return Object.fromEntries(
        m.marks(0, 5000).flatMap((k) => (k.name ? [[`${k.name} ${k.mark}`, k.timestamp]] : [])),
      );
    };
    const layered: Show = {
      cues: [
        { name: 'pair', kind: 'two', fade: { in: 100 } },
        { name: 'next', kind: 'one', start: { of: 'pair', mark: 'in' }, length: 5000 },
      ],
    };
    expect(starts(other.play, layered)).toMatchObject({ 'pair in': 100, 'next start': 100 });
    expect(starts(other.play, layered)).toEqual(starts(play, layered));

    const lengthed: Show = {
      cues: [
        { name: 'intro', kind: 'long' },
        { name: 'tail', kind: 'long', start: { after: 'intro', by: -500 }, length: 600 },
        { name: 'hold', kind: 'one', length: 5000 },
      ],
    };
    // The tail starts at 500, before its target slows, and still ends 600 ms on.
    const theirs = starts(other.play, lengthed, 600);
    expect(theirs['tail start']).toBe(500);
    expect(theirs['tail end']).toBe(1100);
    expect(theirs).toEqual(starts(play, lengthed, 600));
  });

  it('know a motion by the release, so copies of different releases keep apart', () => {
    const pkg = JSON.parse(readFileSync(new URL('../../../package.json', import.meta.url), 'utf8'));
    expect(release).toBe(pkg.version);
  });
});

it('cues the same motion on equivalent stock spaces from two copies', async () => {
  vi.resetModules();
  const other = await import('../../../src/index.js');
  const pairs = [
    [ink(), other.ink()],
    [vec([ink(), sum()]), other.vec([other.ink(), other.sum()])],
    [quat(), other.quat()],
    [quat(), other.vec([other.quat()])],
    [vec([vec([]), quat(), vec(0, sum())]), other.quat()],
    [vec([quat(), vec([]), affine()]), other.vec([other.quat(), other.affine()])],
    [affine(), other.vec([other.affine()])],
    [affine(), other.affine()],
  ] as const;
  type Shape = { x: readonly number[] };
  for (const [a, b] of pairs) {
    const first = mix<Part, Shape>(kit({ x: a as Resting<readonly number[]> }));
    const second = other.mix<Part, Shape>(other.kit({ x: b as Resting<readonly number[]> }));
    const p = spring<Part, Shape, readonly number[]>('x', { from: a.rest, to: a.rest });
    first.cue({ patch: p, start: 0 });
    expect(() => second.cue({ patch: p, start: 0 })).not.toThrow();
  }
  expect(sameSpace(spaceOf(ink()) ?? null, spaceOf(other.quat()) ?? null)).toBe(false);
});

it.each([false, true])('resolves the current lerp of vector members (nested=%s)', (nested) => {
  const paint = ink();
  const pack = () => (nested ? vec([sum(), vec([paint, sum()])]) : vec([paint, sum()]));
  const channel = pack();
  expect(spaceOf(channel)).toBeDefined();

  paint.lerp = color().lerp;
  expect(spaceOf(paint)).toBeUndefined();
  expect(spaceOf(channel)).toBe(spaceOf(pack()));

  paint.lerp = ink().lerp;
  expect(sameSpace(spaceOf(channel) ?? null, spaceOf(pack()) ?? null)).toBe(true);
  expect(spaceOf(channel)).toBeDefined();
});
