import { describe, expect, it } from 'vitest';
import { kit, mul, sum } from '../../../../src/engine/fold/channels.js';
import { mix } from '../../../../src/engine/mix/mixer.js';
import { checkPatch } from '../../../../src/testing.js';
import { type WaveShape, wave, waveAt } from '../../../../src/values/motion/easing/wave.js';
import { keys, patch } from '../../../../src/values/motion/patch.js';

interface Bob {
  x: number;
  y: number;
}

interface Sprite {
  tint?: number;
  at: readonly number[];
  label: string;
}

const read = (p: ReturnType<typeof wave<unknown, Bob>>, phase: number) =>
  p.at(phase, {}, undefined as never);

describe('waveAt', () => {
  const quarters: Record<WaveShape, number[]> = {
    sine: [0, 1, 0, -1],
    triangle: [0, 1, 0, -1],
    saw: [0, 0.5, -1, -0.5],
    square: [1, 1, -1, -1],
  };

  for (const [shape, want] of Object.entries(quarters) as [WaveShape, number[]][])
    it(`reads ${shape} at quarter points`, () => {
      for (let k = 0; k < 4; k++) expect(waveAt(shape, k / 4)).toBeCloseTo(want[k] as number, 12);
    });

  it('repeats every whole cycle, below 0 as above it', () => {
    for (const shape of ['sine', 'triangle', 'saw', 'square'] as WaveShape[])
      for (const x of [0.1, 0.3, 0.6, 0.9]) {
        expect(waveAt(shape, x + 3)).toBeCloseTo(waveAt(shape, x), 12);
        expect(waveAt(shape, x - 2)).toBeCloseTo(waveAt(shape, x), 12);
      }
    expect(waveAt('triangle', -0.25)).toBeCloseTo(-1, 12);
    expect(waveAt('saw', -0.25)).toBeCloseTo(-0.5, 12);
    expect(waveAt('square', -0.25)).toBe(-1);
  });
});

describe('wave', () => {
  it('scales the unit wave by each channel’s depth', () => {
    const p = wave<unknown, Bob>(1000, { depth: { x: 2, y: -5 } });
    expect(p.form).toBe('fn');
    expect(p.writes).toEqual(['x', 'y']);
    expect(read(p, 0.25).x).toBeCloseTo(2, 12);
    expect(read(p, 0.25).y).toBeCloseTo(-5, 12);
    expect(read(p, 0.75).x).toBeCloseTo(-2, 12);
  });

  it('takes a depth only for a channel holding a number', () => {
    wave<unknown, Sprite>(1000, { depth: { tint: 1 } });
    // @ts-expect-error: a vector channel cannot swing around a number.
    wave<unknown, Sprite>(1000, { depth: { at: 1 } });
    // @ts-expect-error: nor can a string channel.
    wave<unknown, Sprite>(1000, { depth: { label: 1 } });
    // @ts-expect-error: nor can one where no channel holds a number.
    wave<unknown, { label: string }>(1000, { depth: { label: 1 } });
    // @ts-expect-error: a wave writes the numbers between 0 and 1 too.
    wave<unknown, { on: 0 | 1 }>(1000, { depth: { on: 1 } });
    // @ts-expect-error: a channel that may hold a string is no number channel.
    wave<unknown, { size: number | string }>(1000, { depth: { size: 1 } });
  });

  it('takes a depth for a numbered channel, and none for a symbol', () => {
    const level: unique symbol = Symbol('level');
    type Odd = { [level]: number; 0: number };
    expect(wave<unknown, Odd>(1000, { depth: { 0: 1 } }).writes).toEqual(['0']);
    // @ts-expect-error: a kit has no symbol channels.
    const make = () => wave<unknown, Odd>(1000, { depth: { [level]: 2 } });
    expect(make).toThrow(/cannot swing a symbol channel, got Symbol\(level\)/);
    const depth = { x: 1, [level]: 2 };
    const copy = { ...wave<unknown, Bob>(1000, { depth: { x: 1 } }), wave: { depth } };
    const m = mix<unknown, Bob>(kit<Bob>({ x: sum(), y: sum() }));
    expect(() => m.cue({ patch: copy })).toThrow(/cannot swing a symbol channel/);
  });

  it('refuses a depth its map inherits, and takes a class’s own fields', () => {
    class Getter {
      get x() {
        return 2;
      }
    }
    const inherited = /wave depth\.x must be an own property/;
    expect(() => wave<unknown, Bob>(1000, { depth: new Getter() })).toThrow(inherited);
    const copy = {
      ...wave<unknown, Bob>(1000, { depth: { x: 1 } }),
      wave: { depth: new Getter() },
    };
    const m = mix<unknown, Bob>(kit<Bob>({ x: sum(), y: sum() }));
    expect(() => m.cue({ patch: copy })).toThrow(inherited);
    class Own {
      x = 2;
      double() {
        this.x *= 2;
      }
    }
    expect(wave<unknown, Bob>(1000, { depth: new Own() }).writes).toEqual(['x']);
  });

  it('types a numbered channel in its writes as the string it is', () => {
    type Numbered = { 0: number };
    const waved = wave<unknown, Numbered>(1000, { depth: { 0: 1 } });
    const keyed = keys<unknown, Numbered>(1000, [{ at: 0, delta: { 0: 1 } }]);
    for (const p of [waved, keyed]) {
      const name: 0 | '0' | undefined = p.writes[0];
      expect(name).toBe('0');
      // @ts-expect-error: it may be the string, as here.
      const number: 0 | undefined = p.writes[0];
      expect(number).not.toBe(0);
    }
    const again = patch<unknown, Numbered>(1000, () => ({}), { writes: waved.writes });
    expect(again.writes).toEqual(['0']);
  });

  it('writes only the channels depth names', () => {
    const p = wave<unknown, Bob>(1000, { shape: 'square', depth: { y: 3 } });
    expect(p.writes).toEqual(['y']);
    expect(read(p, 0.1)).toEqual({ y: 3 });
  });

  it('runs cycles per pass from its starting phase', () => {
    const p = wave<unknown, Bob>(1000, { shape: 'triangle', cycles: 2, depth: { x: 1 } });
    expect(read(p, 0.125).x).toBeCloseTo(1, 12);
    expect(read(p, 0.375).x).toBeCloseTo(-1, 12);
    const late = wave<unknown, Bob>(1000, { shape: 'saw', phase: 0.25, depth: { x: 4 } });
    expect(read(late, 0).x).toBeCloseTo(2, 12);
    expect(read(late, 0.5).x).toBeCloseTo(-2, 12);
    const half = wave<unknown, Bob>(1000, { cycles: 0.5, depth: { x: 1 } });
    expect(read(half, 0.5).x).toBeCloseTo(1, 12);
  });

  it('keeps the options it was built with on the patch', () => {
    const opts = { shape: 'saw' as const, cycles: 3, phase: 0.1, depth: { x: 1 } };
    const p = wave<unknown, Bob>(500, opts);
    expect(p.wave).toEqual(opts);
    expect(p.wave).not.toBe(opts);
    opts.depth.x = 5;
    expect(p.wave?.depth.x).toBe(1);
    expect(wave<unknown, Bob>(500, opts).wave?.depth.x).toBe(5);
    expect(keys<unknown, Bob>(500, [{ at: 0, delta: { x: 1 } }]).wave).toBeUndefined();
  });

  it('refuses a write to the options on the patch, and leaves the ones it was given alone', () => {
    const k = kit<Bob>({ x: sum(), y: mul() });
    const opts = { shape: 'square' as WaveShape, depth: { x: 2 }, kit: k };
    const p = wave<unknown, Bob>(1000, opts);
    expect(() => {
      // @ts-expect-error: read-only.
      (p.wave as NonNullable<typeof p.wave>).depth.x = 5;
    }).toThrow(TypeError);
    expect(() => {
      // @ts-expect-error: read-only.
      (p.wave as NonNullable<typeof p.wave>).shape = 'saw';
    }).toThrow(TypeError);
    expect(read(p, 0.25).x).toBe(2);
    expect([opts, opts.depth, k].some(Object.isFrozen)).toBe(false);
  });

  it('a copy plays by the options it carries', () => {
    const p = wave<unknown, Bob>(1000, { shape: 'square', depth: { x: 2 } });
    const longer = { ...p, duration: 4000 };
    expect(read(longer, 0.25).x).toBe(2);
    const deeper = { ...p, wave: { ...p.wave, depth: { x: 5 } } };
    expect(read(deeper, 0.25).x).toBe(5);
    expect(read(deeper, 0.75).x).toBe(-5);
    expect(read(p, 0.25).x).toBe(2);
    const m = mix<string, Bob>(kit<Bob>({ x: sum(), y: mul() }));
    m.cue({ patch: deeper, start: 0 });
    m.sync(250);
    expect(m.probe('a').x).toBe(5);
  });

  it('holds a copy’s options to what wave takes, at cue and at a call', () => {
    const p = wave<unknown, Bob>(1000, { depth: { x: 1 } });
    const m = mix<unknown, Bob>(kit<Bob>({ x: sum(), y: sum() }));
    for (const [bad, message] of [
      [{ phase: 1.25 }, 'wave phase must be from 0 to 1, got 1.25'],
      [{ cycles: Number.POSITIVE_INFINITY }, 'wave cycles must be finite, got Infinity'],
      [{ depth: { x: Number.NaN } }, 'wave depth.x must be finite, got NaN'],
    ] as const) {
      const copy = { ...p, wave: { depth: { x: 1 }, ...bad } };
      expect(() => m.cue({ patch: copy })).toThrow(message);
      expect(() => read({ ...copy, wave: { ...copy.wave } }, 0)).toThrow(message);
    }
  });

  it('swings each channel around its rest in the kit it is given', () => {
    const k = kit<Bob>({ x: sum(), y: mul() });
    const p = wave<unknown, Bob>(1000, { shape: 'square', depth: { x: 2, y: 0.25 }, kit: k });
    expect(read(p, 0.1)).toEqual({ x: 2, y: 1.25 });
    expect(read(p, 0.6)).toEqual({ x: -2, y: 0.75 });
  });

  it('leaves its patch as it was when the kit it was given is changed', () => {
    const given: { x: ReturnType<typeof sum> } = { x: sum() };
    const delta = { x: 1 };
    const made = [
      wave<unknown, { x: number }>(1000, { depth: { x: 1 }, kit: given }),
      keys<unknown, { x: number }>(1000, [{ at: 0, delta }], { kit: given }),
      patch<unknown, { x: number }>(1000, () => delta, { kit: given }),
    ];
    const before = given.x;
    given.x = mul();
    const m = mix<unknown, { x: number }>(kit(given));
    for (const p of made) {
      expect(p.kit?.x).toBe(before);
      expect(() => m.cue({ patch: p })).toThrow(/x is mul in this kit.*written for sum/);
    }
    expect(Object.isFrozen(given)).toBe(false);
  });

  it('plays as a looping voice in a mix', () => {
    const m = mix<object, Bob>(kit({ x: sum(), y: sum() }));
    m.cue({ patch: wave<object, Bob>(1000, { depth: { x: 3 } }), loop: true });
    const subject = {};
    m.sync(0);
    m.probe(subject);
    m.sync(1125);
    expect(m.probe(subject).x).toBeCloseTo(3 * Math.sin(2 * Math.PI * 0.125), 9);
  });
});

it('ignores undefined depths when declaring and reading channels', () => {
  const p = wave<unknown, Bob>(1000, { shape: 'square', depth: { x: undefined, y: 2 } });
  expect(p.writes).toEqual(['y']);
  expect(read(p, 0.25)).toEqual({ y: 2 });
});

it('refuses to cue a copied wave whose depths no longer match its declared writes', () => {
  const first = wave<unknown, Bob>(1000, { shape: 'square', depth: { x: 1 } });
  const moved = { ...first, wave: { shape: 'square' as const, depth: { y: 2 } } };
  const m = mix<unknown, Bob>(kit<Bob>({ x: sum(), y: sum() }));
  expect(() => m.cue({ patch: moved })).toThrow(/wave has depth for y.*writes/);
  m.cue({ patch: { ...moved, writes: ['y'] } });
  m.sync(0);
  expect(m.probe({})).toEqual({ x: 0, y: 2 });
});

it('writes a __proto__ channel as an own delta property', () => {
  const p = wave<null, { __proto__: number }>(100, { depth: { ['__proto__']: 5 } });
  const delta = p.at(0.25, null, undefined as never);
  expect(Object.getOwnPropertyDescriptor(delta, '__proto__')?.value).toBe(5);
  expect(Object.getPrototypeOf(delta)).toBe(Object.prototype);
});

it('refuses to cue a copied wave whose kit is not the mix’s, whichever kit the copy changed', () => {
  type X = { x: number };
  const added = kit<X>({ x: sum() });
  const scaled = kit<X>({ x: mul() });
  const p = wave<unknown, X>(1000, { shape: 'square', depth: { x: 0.25 }, kit: added });
  const swings = { ...p, wave: { ...p.wave, depth: { x: 0.25 }, kit: scaled } };
  const says = { ...p, kit: scaled };
  const wave_ = /x is \w+ in this kit, but the wave was written for/;
  const patch_ = /x is \w+ in this kit, but the patch was written for/;
  expect(() => mix<unknown, X>(added).cue({ patch: swings })).toThrow(wave_);
  expect(() => mix<unknown, X>(scaled).cue({ patch: swings })).toThrow(patch_);
  expect(() => mix<unknown, X>(scaled).cue({ patch: says })).toThrow(wave_);
  expect(checkPatch(swings, { subject: null, kit: added })).toEqual([expect.stringMatching(wave_)]);
  expect(checkPatch(swings, { subject: null })).toEqual([expect.stringMatching(patch_)]);
  const both = { ...swings, kit: scaled };
  const m = mix<unknown, X>(scaled);
  m.cue({ patch: both, start: 0 });
  m.sync(100);
  expect(m.probe({}).x).toBe(1.25);
});

it('reads a copy’s options once for each copy, when it is first cued or called', () => {
  const p = wave<unknown, Bob>(1000, { shape: 'square', depth: { x: 1 } });
  const shared = { shape: 'square' as const, depth: { x: 2 } };
  const cued = { ...p, wave: shared };
  const called = { ...p, wave: shared };
  const m = mix<unknown, Bob>(kit<Bob>({ x: sum(), y: sum() }));
  m.cue({ patch: cued, start: 0 });
  expect(read(called, 0).x).toBe(2);
  shared.depth.x = 5;
  const later = { ...p, wave: shared };
  m.sync(100);
  expect(m.probe({}).x).toBe(2);
  expect(read(cued, 0).x).toBe(2);
  expect(read(called, 0).x).toBe(2);
  // One made over a patch, as `checkPatch` watches it, plays that patch's own reading.
  expect(read(Object.create(cued), 0).x).toBe(2);
  expect(read(later, 0).x).toBe(5);
});

it('takes separate snapshots for sibling waves that inherit unplayed options', () => {
  const parent = {
    ...wave<unknown, Bob>(1000, { depth: { x: 1 } }),
    wave: { shape: 'square' as const, depth: { x: 2 } },
  };
  const first = Object.assign(Object.create(parent), { duration: 200 });
  const second = Object.assign(Object.create(parent), { duration: 300 });
  expect(read(first, 0).x).toBe(2);
  parent.wave.depth.x = 5;
  expect(read(second, 0).x).toBe(5);
  expect(read(first, 0).x).toBe(2);
});

it('reads its options by name, a class’s getters too, for `wave` and for a copy alike', () => {
  class Options {
    depth = { x: 2 };
    get shape(): WaveShape {
      return 'square';
    }
    get cycles() {
      return 2;
    }
    get phase() {
      return 0.5;
    }
  }
  const made = wave<unknown, Bob>(1000, new Options());
  const copy = { ...wave<unknown, Bob>(1000, { depth: { x: 1 } }), wave: new Options() };
  expect(made.wave).toEqual({ shape: 'square', cycles: 2, phase: 0.5, depth: { x: 2 } });
  for (const p of [made, copy])
    expect([0, 0.25, 0.5].map((u) => read(p, u).x)).toEqual([-2, 2, -2]);
});

it('refuses a kit channel its map only inherits, for `wave` and for a copy alike', () => {
  const pulse = mul();
  class Inherits {
    get x() {
      return pulse;
    }
  }
  const says = /kit channel "x" must be an own property/;
  const options = { shape: 'square' as const, depth: { x: 1 }, kit: new Inherits() };
  expect(() => wave<unknown, { x: number }>(1000, options)).toThrow(says);
  const copy = { ...wave<unknown, { x: number }>(1000, { depth: { x: 1 } }), wave: options };
  expect(() => mix<unknown, { x: number }>(kit({ x: pulse })).cue({ patch: copy })).toThrow(says);
  expect(() => copy.at(0, {}, undefined as never)).toThrow(says);
});

it.each(['square', 'saw'] as const)('takes the scheduled %s jump in either direction', (shape) => {
  for (const start of [0.1, 0.3, 0.7, 0.9]) {
    for (const cycles of [-7, -1, 1, 7]) {
      for (const midpoint of [-1.5, -0.5, 0.5, 1.5]) {
        const p = wave<unknown, Bob>(1000, { shape, cycles, phase: start, depth: { x: 2 } });
        expect(read(p, (midpoint - start) / cycles).x).toBe(-2);
      }
    }
  }
});

it('turns a backward square at its midpoint, where the GPU turns it', () => {
  const m = mix<unknown, Bob>(kit<Bob>({ x: sum(), y: sum() }));
  const patch = wave<unknown, Bob>(1000, {
    shape: 'square',
    cycles: -1,
    phase: 0.7,
    depth: { x: 2 },
  });
  m.cue({ patch, start: 0 });
  const at = (t: number) => {
    m.sync(t);
    return m.probe({}).x;
  };
  // Backward, the second half of the cycle comes first, and its midpoint still belongs to it.
  expect([at(199), at(200), at(201)]).toEqual([-2, -2, 2]);
});
