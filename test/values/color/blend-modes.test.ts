import { describe, expect, it } from 'vitest';
import { kit, last, mul, sum, vec } from '../../../src/engine/fold/channels.js';
import { mix } from '../../../src/engine/mix/mixer.js';
import type { Channel } from '../../../src/types.js';
import {
  add,
  blendMode,
  darken,
  lighten,
  multiply,
  screen,
} from '../../../src/values/color/blend-modes.js';
import { color, css, ink, layHex, oklab, toHex } from '../../../src/values/color/color.js';
import {
  difference,
  divide,
  hardMix,
  hue,
  overlay,
} from '../../../src/values/color/stack-rules.js';
import { spring } from '../../../src/values/motion/motion.js';
import { keys, patch } from '../../../src/values/motion/patch.js';

interface Pose {
  tint: number[];
}
interface Part {
  id: string;
}
const part = { id: 'a' };
const holds = (value: number[]) =>
  patch<Part, Pose>(0, () => ({ tint: value }), { writes: ['tint'] });

/** The pose of `voices`, each a color and a weight, folded by `tint`. */
function pose(tint: Channel<number[]>, voices: [number, number][]): number[] {
  const m = mix<Part, Pose>(kit<Pose>({ tint }));
  for (const [rgb, weight] of voices) m.cue({ patch: holds(oklab(rgb)), weight });
  m.sync(0);
  return m.probe(part).tint as number[];
}

const lin = (byte: number) => {
  const v = byte / 255;
  return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
};
const enc = (v: number) => {
  const c = v <= 0 ? 0 : v >= 1 ? 1 : v;
  return Math.round(255 * (c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055));
};
/** `f` applied per axis in linear light to `a` and `b`, as 0xrrggbb. */
const per = (a: number, b: number, f: (x: number, y: number) => number) =>
  [16, 8, 0].reduce((out, s) => out | (enc(f(lin((a >> s) & 0xff), lin((b >> s) & 0xff))) << s), 0);

const UNDER = 0x6699cc;
const LAYER = 0xcc6633;
const MODES = {
  multiply: [multiply, (u: number, l: number) => u * l],
  screen: [screen, (u: number, l: number) => u + l - u * l],
  add: [add, (u: number, l: number) => u + l],
  lighten: [lighten, Math.max],
  darken: [darken, Math.min],
} as const;

describe('blend modes on a color channel', () => {
  for (const [name, [rule, f]] of Object.entries(MODES)) {
    for (const of of [color, ink]) {
      it(`${of.name}(${name}()) lays one voice over under in linear light`, () => {
        const p = pose(of(rule()), [[LAYER, 1]]);
        expect(toHex(p, UNDER)).toBe(per(UNDER, LAYER, f));
        expect(blendMode(p)).toBe(name === 'add' ? 'plus-lighter' : name);
      });
    }

    it(`${name} folds the same in any order`, () => {
      const a = pose(color(rule()), [
        [LAYER, 0.7],
        [0x3399ff, 0.4],
        [0xeeee00, 1],
      ]);
      const b = pose(color(rule()), [
        [0xeeee00, 1],
        [LAYER, 0.7],
        [0x3399ff, 0.4],
      ]);
      expect(toHex(b, UNDER)).toBe(toHex(a, UNDER));
    });

    it(`${name} with no voices, or at weight 0, leaves under as it is`, () => {
      expect(toHex(pose(color(rule()), []), UNDER)).toBe(UNDER);
      expect(toHex(pose(color(rule()), [[LAYER, 0]]), UNDER)).toBe(UNDER);
    });
  }

  it('stacks two layers as the mode stacked twice', () => {
    const p = pose(color(multiply()), [
      [LAYER, 1],
      [0x99ff99, 1],
    ]);
    const third = (x: number, s: number) => lin((x >> s) & 0xff);
    expect(toHex(p, UNDER)).toBe(
      [16, 8, 0].reduce(
        (out, s) => out | (enc(third(UNDER, s) * third(LAYER, s) * third(0x99ff99, s)) << s),
        0,
      ),
    );
  });

  it('takes a weight as layer opacity for multiply, screen and add', () => {
    const w = 0.4;
    for (const [rule, f] of [MODES.multiply, MODES.screen, MODES.add]) {
      const p = pose(color(rule()), [[LAYER, w]]);
      expect(toHex(p, UNDER)).toBe(per(UNDER, LAYER, (u, l) => u + (f(u, l) - u) * w));
    }
  });

  it('takes coverage times weight as opacity', () => {
    const [L = 0, a = 0, b = 0] = oklab(LAYER);
    const m = mix<Part, Pose>(kit<Pose>({ tint: color(multiply()) }));
    m.cue({ patch: holds([L * 0.5, a * 0.5, b * 0.5, 0.5]), weight: 0.8 });
    m.sync(0);
    expect(toHex(m.probe(part).tint as number[], UNDER)).toBe(
      per(UNDER, LAYER, (u, l) => u + (u * l - u) * 0.4),
    );
  });

  it('gives css the one layer the voices add up to, opaque', () => {
    const p = pose(color(multiply()), [[LAYER, 1]]);
    expect(css(p)).toMatch(/^oklab\([^/]+\)$/);
    expect(toHex(p, 0xffffff)).toBe(LAYER);
    expect(blendMode(pose(color(), [[LAYER, 1]]))).toBe('normal');
  });

  it('travels straight across OKLab under color and round the hue under ink', () => {
    const sweep = keys<Part, Pose>(1000, [
      { at: 0, delta: { tint: oklab(0xff0000) } },
      { at: 1, delta: { tint: oklab(0x0000ff) } },
    ]);
    const at = (tint: Channel<number[]>) => {
      const m = mix<Part, Pose>(kit<Pose>({ tint }));
      m.cue({ patch: sweep });
      m.sync(500);
      return toHex(m.probe(part).tint as number[], 0xffffff);
    };
    // Multiply over white shows the layer itself, so each matches its replacing twin.
    expect(at(color(multiply()))).toBe(at(color(last())));
    expect(at(ink(multiply()))).toBe(at(ink(last())));
    expect(at(ink(multiply()))).not.toBe(at(color(multiply())));
  });

  it('refuses a merge rule that is not one', () => {
    expect(() => color(mul())).toThrow(/blend mode/);
    expect(() => ink(mul())).toThrow(/blend mode/);
  });
});

describe('blend modes as numeric channels', () => {
  const fold = (ch: Channel<number>, values: [number, number][]) => {
    const m = mix<Part, { v: number }>(kit<{ v: number }>({ v: ch }));
    for (const [v, weight] of values)
      m.cue({ patch: patch<Part, { v: number }>(0, () => ({ v }), { writes: ['v'] }), weight });
    m.sync(0);
    return m.probe(part).v as number;
  };
  const two: [number, number][] = [
    [0.5, 1],
    [0.4, 1],
  ];

  it('fold two numbers by their mode', () => {
    expect(fold(multiply(), two)).toBeCloseTo(0.2, 12);
    expect(fold(screen(), two)).toBeCloseTo(0.7, 12);
    expect(fold(add(), two)).toBeCloseTo(0.9, 12);
    expect(fold(lighten(), two)).toBeCloseTo(0.5, 12);
    expect(fold(darken(), two)).toBeCloseTo(0.4, 12);
  });

  it('fade a layer toward rest by weight', () => {
    expect(fold(screen(), [[0.5, 0.5]])).toBeCloseTo(0.25, 12);
    expect(fold(darken(), [[0.5, 0.5]])).toBeCloseTo(0.75, 12);
  });
});

describe('a probe into a held pose', () => {
  it.each([
    ['multiply', () => color(multiply())],
    ['overlay', () => color(overlay())],
  ])('resets the array %s left in out to rest rather than making another', (_, tint) => {
    interface Cell {
      lit: boolean;
    }
    const channel = tint();
    const m = mix<Cell, Pose>(kit<Pose>({ tint: channel }), { lanes: false });
    const lit = { lit: true };
    const dark = { lit: false };
    m.cue({
      patch: patch<Cell, Pose>(0, (_, c) => (c.lit ? { tint: oklab(0x336699) } : {}), {
        writes: ['tint'],
      }),
      subjects: [lit, dark],
    });
    m.sync(0);
    const out = m.pose();
    const held = m.probe(lit, out).tint;
    expect(held).not.toEqual(channel.rest);
    m.probe(dark, out);
    expect(out.tint).toBe(held);
    expect(out.tint).toEqual(channel.rest);
    expect(out.tint).not.toBe(channel.rest);
  });
});

it('encodes a commuting blend’s partial coverage in an opaque CSS color', () => {
  const tint = pose(color(multiply()), [[0xff0000, 0.5]]);
  expect(css(tint)).toMatch(/^oklab\([^/]+\)$/);
  expect(blendMode(tint)).toBe('multiply');
});

it('translates tagged color axes when the destination uses the opposite encoding', () => {
  const mul = color(multiply());
  const scr = color(screen());
  if (!mul.scale || !scr.scale) throw new Error('expected scaled blend channels');
  const black = mul.scale(oklab(0), 1);
  expect(toHex(scr.scale(black, 1))).toBe(0);
  const white = scr.scale(oklab(0xffffff), 1);
  expect(toHex(mul.scale(white, 0.5), UNDER)).toBe(UNDER);
});

it.each([color, ink])('retains additive headroom through color interpolation', (make) => {
  const channel = make(add());
  if (!channel.scale) throw new Error('expected a scaled blend channel');
  const white = oklab(0xffffff);
  const double = channel.merge(white, white);
  const same = channel.lerp(double, double.slice(), 0.5);
  const between = channel.lerp(double, channel.scale(white, 1), 0.5);
  expect(toHex(channel.scale(same, 0.25))).toBe(toHex(channel.scale(double, 0.25)));
  expect(toHex(channel.scale(same, 0.25))).toBe(0xbcbcbc);
  expect(toHex(channel.scale(between, 0.25))).toBeGreaterThan(0x898989);
});

it('clips additive headroom in a screen layer before screening it again', () => {
  const addColor = color(add());
  const screenColor = color(screen());
  const white = oklab(0xffffff);
  const twice = addColor.merge(white, white);
  const layer = screenColor.scale?.(twice, 1) as number[];
  expect(toHex(screenColor.merge(layer, layer))).toBe(0xffffff);
});

describe('layHex', () => {
  it('lays one pose as toHex does', () => {
    const rules = [undefined, multiply(), screen(), add(), lighten(), darken(), overlay(), hue()];
    for (const tint of [...rules.map((rule) => color(rule)), ink()])
      for (const weight of [0, 0.3, 1]) {
        const p = pose(tint, [
          [LAYER, weight],
          [0x3b5bdb, weight / 2],
        ]);
        expect(layHex([p], UNDER)).toBe(toHex(p, UNDER));
      }
    expect(layHex([], UNDER)).toBe(UNDER);
  });

  it('gives the base back under a multiply and a divide by one color', () => {
    let missed = 0;
    for (let blue = 0x20; blue <= 0xff; blue++) {
      const light = 0xffb300 | blue;
      const cast = pose(color(multiply()), [[light, 1]]);
      const fix = pose(color(divide()), [[light, 1]]);
      expect(layHex([cast, fix], 0x808080)).toBe(0x808080);
      if (toHex(fix, toHex(cast, 0x808080)) !== 0x808080) missed++;
    }
    expect(missed).toBeGreaterThan(0);
  });

  it('clips each color before the next pose is laid', () => {
    const bright = pose(color(add()), [[0xffffff, 1]]);
    const half = pose(color(multiply()), [[0x808080, 1]]);
    expect(layHex([bright, half], 0xffffff)).toBe(0x808080);
  });
});

it('shows a layer a motion holds on lanes though another motion has more axes', () => {
  const wide = mix<object, { w: number[] }>(kit<{ w: number[] }>({ w: vec(12, sum()) }));
  const zeros = new Array<number>(12).fill(0);
  wide.cue({ patch: spring<object, { w: number[] }, number[]>('w', { from: zeros, to: zeros }) });
  wide.sync(0);
  wide.probe({});
  const layer = color(multiply()).scale?.(oklab(0x4080c0), 1) as number[];
  const m = mix<object, { c: number[] }>(kit<{ c: number[] }>({ c: color(multiply()) }), {
    lanes: true,
  });
  m.cue({ patch: spring<object, { c: number[] }, number[]>('c', { from: layer, to: layer }) });
  const subject = {};
  for (const t of [0, 100, 200]) {
    m.sync(t);
    expect(m.probe(subject).c).toEqual(layer);
  }
  wide.close();
  m.close();
});

it('preserves folded stops and travels from their shown color in replacement keys', () => {
  const layer = color(multiply()).scale?.(oklab(0x0000ff), 1) as number[];
  for (const channel of [color(last()), ink(last())]) {
    expect(channel.lerp(layer, oklab(0xff0000), 0)).toEqual(layer);
    expect(channel.lerp(layer, oklab(0xff0000), 0.01)[3]).toBe(1);
  }
});

it('keeps a folded ink hue vector continuous when leaving its stop', () => {
  const channel = ink();
  const folded = channel.merge(oklab(0xff0000), oklab(0x0000ff));
  const near = channel.lerp(folded, oklab(0xff0000), 1e-8);
  expect(Math.hypot(near[1] ?? 0, near[2] ?? 0)).toBeCloseTo(
    Math.hypot(folded[1] ?? 0, folded[2] ?? 0),
    6,
  );
});

it('travels from a transparent ink pose without its residual axes', () => {
  const hidden = ink().merge(oklab(0xffffff), [0, 0, 0, -1]);
  for (const channel of [color(screen()), color(difference())]) {
    expect(toHex(channel.lerp(hidden, oklab(0), 0.5))).toBe(0);
  }
});

it('keeps signed authored coverage from becoming a blend tag', () => {
  const channel = color(screen());
  for (const value of [oklab(0xffffff), oklab(0xff0000), oklab(0)]) {
    for (const w of [-1, -2, -3, -3.25, -4, -5]) {
      expect(
        channel.scale?.(
          value.map((axis) => axis * w),
          1,
        ),
      ).toEqual(channel.rest);
    }
  }
});

it('draws traveled additive white at full intensity despite partial coverage', () => {
  const channel = color(add());
  const white = oklab(0xffffff);
  const key = channel.merge(white, white);
  const sample = channel.lerp(key, channel.rest as number[], 0.5);
  expect(toHex(sample)).toBe(0xffffff);
  expect(css(sample)).toMatch(/^oklab\(1 0 0\)$/);
});

it('holds identical additive stops exactly through a later hard mix layer', () => {
  const channel = color(add());
  const key = channel.merge(oklab(0xffffff), oklab(0xff0000));
  const above = color(hardMix()).scale?.(oklab(0), 1) as number[];
  expect(layHex([channel.lerp(key, key.slice(), 0.5), above])).toBe(0xffffff);
});
