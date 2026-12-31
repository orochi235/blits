import { describe, expect, it, vi } from 'vitest';
import { kit, sum, vec } from '../../../src/engine/fold/channels.js';
import { mix } from '../../../src/engine/mix/mixer.js';
import type { Channel, Resting } from '../../../src/types.js';
import {
  add,
  blendMode,
  darken,
  lighten,
  multiply,
  screen,
} from '../../../src/values/color/blend-modes.js';
import { color, css, ink, layHex, oklab, toHex } from '../../../src/values/color/color.js';
import { STACKED } from '../../../src/values/color/stack-blends.js';
import {
  colorBurn,
  colorDodge,
  colorMode,
  darkerColor,
  difference,
  divide,
  exclusion,
  hardLight,
  hardMix,
  hue,
  lighterColor,
  linearBurn,
  linearLight,
  luminosity,
  overlay,
  pinLight,
  saturation,
  softLight,
  subtract,
  vividLight,
} from '../../../src/values/color/stack-rules.js';
import {
  layersOf,
  type OrderedRule,
  prepareStackMotion,
} from '../../../src/values/color/stacked-modes.js';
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

/** The pose of `voices`, each a color and a weight, folded by `tint`, cued in order. */
function pose(tint: Channel<number[]>, voices: [number, number][]): number[] {
  const m = mix<Part, Pose>(kit<Pose>({ tint: tint as Resting<number[]> }));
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
type Blend = (b: number, s: number) => number;
/** `layers`, each a color and an opacity, laid over `under` bottom first by `f`, as 0xrrggbb. */
const laid = (under: number, f: Blend, layers: [number, number][]) =>
  [16, 8, 0].reduce((out, s) => {
    let b = lin((under >> s) & 0xff);
    for (const [rgb, a] of layers) b += (f(b, lin((rgb >> s) & 0xff)) - b) * a;
    return out | (enc(b) << s);
  }, 0);

const hard: Blend = (b, s) => (s <= 0.5 ? 2 * b * s : 1 - 2 * (1 - b) * (1 - s));
const soft: Blend = (b, s) => {
  if (s <= 0.5) return b - (1 - 2 * s) * b * (1 - b);
  const d = b <= 0.25 ? ((16 * b - 12) * b + 4) * b : Math.sqrt(b);
  return b + (2 * s - 1) * (d - b);
};
const dodge: Blend = (b, s) => (b === 0 ? 0 : s === 1 ? 1 : Math.min(1, b / (1 - s)));
const burn: Blend = (b, s) => (b === 1 ? 1 : s === 0 ? 0 : 1 - Math.min(1, (1 - b) / s));
const vivid: Blend = (b, s) => (s <= 0.5 ? burn(b, 2 * s) : dodge(b, 2 * s - 1));
const MODES = {
  overlay: [overlay, (b: number, s: number) => hard(s, b), 'overlay'],
  softLight: [softLight, soft, 'soft-light'],
  hardLight: [hardLight, hard, 'hard-light'],
  difference: [difference, (b: number, s: number) => Math.abs(b - s), 'difference'],
  colorDodge: [
    colorDodge,
    (b: number, s: number) => (b === 0 ? 0 : s === 1 ? 1 : Math.min(1, b / (1 - s))),
    'color-dodge',
  ],
  colorBurn: [
    colorBurn,
    (b: number, s: number) => (b === 1 ? 1 : s === 0 ? 0 : 1 - Math.min(1, (1 - b) / s)),
    'color-burn',
  ],
  exclusion: [exclusion, (b: number, s: number) => b + s - 2 * b * s, 'exclusion'],
  subtract: [subtract, (b: number, s: number) => Math.max(0, b - s), 'normal'],
  divide: [
    divide,
    (b: number, s: number) => (b === 0 ? 0 : s === 0 ? 1 : Math.min(1, b / s)),
    'normal',
  ],
  linearBurn: [linearBurn, (b: number, s: number) => Math.max(0, b + s - 1), 'normal'],
  vividLight: [vividLight, vivid, 'normal'],
  linearLight: [
    linearLight,
    (b: number, s: number) => Math.min(1, Math.max(0, b + 2 * s - 1)),
    'normal',
  ],
  pinLight: [
    pinLight,
    (b: number, s: number) => (s < 0.5 ? Math.min(b, 2 * s) : Math.max(b, 2 * s - 1)),
    'normal',
  ],
  hardMix: [hardMix, (b: number, s: number) => (b + s >= 1 ? 1 : 0), 'normal'],
} as const;

const UNDER = 0x6699cc;
const LAYER = 0xcc6633;
const OTHER = 0x2255ee;

describe('ordered blend modes on a color channel', () => {
  for (const [name, [rule, f, cssName]] of Object.entries(MODES)) {
    for (const of of [color, ink]) {
      it(`${of.name}(${name}()) lays one voice over under in linear light`, () => {
        const p = pose(of(rule()), [[LAYER, 1]]);
        expect(toHex(p, UNDER)).toBe(laid(UNDER, f, [[LAYER, 1]]));
        // A mode CSS lacks warns the first time blendMode meets it; color() runs before ink().
        const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
        expect(blendMode(p)).toBe(cssName);
        const first = cssName === 'normal' && of === color;
        expect(warn).toHaveBeenCalledTimes(first ? 1 : 0);
        if (first) expect(String(warn.mock.calls[0]?.[0])).toContain(`${name}()`);
        warn.mockRestore();
      });
    }

    it(`${name} lays its voices bottom first, in the order they were cued`, () => {
      const p = pose(color(rule()), [
        [LAYER, 1],
        [OTHER, 0.6],
      ]);
      expect(toHex(p, UNDER)).toBe(
        laid(UNDER, f, [
          [LAYER, 1],
          [OTHER, 0.6],
        ]),
      );
    });

    it(`${name} takes a weight times coverage as the layer's opacity`, () => {
      const [L = 0, a = 0, b = 0] = oklab(LAYER);
      const m = mix<Part, Pose>(kit<Pose>({ tint: color(rule()) }));
      m.cue({ patch: holds([L * 0.5, a * 0.5, b * 0.5, 0.5]), weight: 0.8 });
      m.sync(0);
      expect(toHex(m.probe(part).tint as number[], UNDER)).toBe(laid(UNDER, f, [[LAYER, 0.4]]));
    });

    it(`${name} with no voices, or at weight 0, leaves under as it is and rests`, () => {
      expect(toHex(pose(color(rule()), []), UNDER)).toBe(UNDER);
      const m = mix<Part, Pose>(kit<Pose>({ tint: color(rule()) }));
      m.cue({ patch: holds(oklab(LAYER)), weight: 0 });
      m.sync(0);
      expect(toHex(m.probe(part).tint as number[], UNDER)).toBe(UNDER);
      expect(m.atRest(part)).toBe(true);
    });
  }

  it('reads differently with its voices cued the other way round', () => {
    const one = pose(color(overlay()), [
      [LAYER, 1],
      [OTHER, 1],
    ]);
    const other = pose(color(overlay()), [
      [OTHER, 1],
      [LAYER, 1],
    ]);
    expect(toHex(one, UNDER)).not.toBe(toHex(other, UNDER));
  });

  it('lays a role down as one layer, its members lerped', () => {
    const m = mix<Part, Pose>(kit<Pose>({ tint: color(difference()) }));
    m.cue({ patch: holds(oklab(LAYER)), weight: 0.5, role: 'swap' });
    m.cue({ patch: holds(oklab(OTHER)), weight: 0.5, role: 'swap' });
    m.sync(0);
    expect(m.probe(part).tint?.[1]).toBe(1);
  });

  it.each([true, false])('collapses a lone ordered role with a custom lerp, lanes %s', (lanes) => {
    for (const grouped of [false, true]) {
      const tint = color(difference());
      const lerp = tint.lerp;
      tint.lerp = (a, b, u) => lerp(a, b, u * u);
      const held = pose(tint, [
        [0xffffff, 1],
        [0xffffff, 1],
      ]);
      const channel = grouped ? vec([tint, sum()]) : tint;
      const m = mix<Part, Pose>(kit({ tint: channel }), { lanes });
      m.cue({ patch: holds(grouped ? [...held, 2] : held), role: 'one' });
      m.sync(0);
      expect(m.probe(part).tint?.[1]).toBe(1);
    }
  });

  it('gives css one layer at its opacity, for opacity and mix-blend-mode to lay on', () => {
    const p = pose(color(hardLight()), [[LAYER, 0.25]]);
    expect(css(p)).toMatch(/^oklab\([^/]+\/ 0\.25\)$/);
    expect(css(pose(color(hardLight()), []))).toBe('oklab(0 0 0 / 0)');
  });

  it('travels between two keys straight across OKLab, one layer a frame', () => {
    const m = mix<Part, Pose>(kit<Pose>({ tint: color(overlay()) }));
    m.cue({
      patch: keys<Part, Pose>(1000, [
        { at: 0, delta: { tint: oklab(LAYER) } },
        { at: 1, delta: { tint: oklab(OTHER) } },
      ]),
    });
    m.sync(500);
    expect(m.probe(part).tint?.[1]).toBe(1);
  });

  it('holds room for four layers, or as many as the rule gives, and leaves the rest off', () => {
    expect(pose(color(overlay()), [])).toHaveLength(2 + 4 * 4);
    const two = color(difference({ layers: 2 }));
    expect(two.kind).toBe('color(difference, 2)');
    expect(color({ ...difference({ layers: 2 }) }).rest).toHaveLength(10);
    expect(color(difference({ layers: 4 })).kind).toBe('color(difference)');
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const p = pose(two, [
      [LAYER, 1],
      [OTHER, 0.5],
      [0xffffff, 1],
    ]);
    expect(p).toHaveLength(2 + 4 * 2);
    expect(toHex(p, UNDER)).toBe(
      laid(UNDER, (b, s) => Math.abs(b - s), [
        [LAYER, 1],
        [OTHER, 0.5],
      ]),
    );
    expect(warn).toHaveBeenCalledOnce();
    warn.mockRestore();
    expect(() => overlay({ layers: 0 })).toThrow(/whole number of layers/);
  });

  it('folds beside a laned channel, over many subjects', () => {
    interface Both {
      tint: number[];
      gain: number;
    }
    const parts = Array.from({ length: 40 }, (_, i) => ({ id: `p${i}` }));
    const m = mix<Part, Both>(kit<Both>({ tint: color(softLight()), gain: sum() }));
    m.cue({ patch: patch<Part, Both>(0, () => ({ gain: 1 }), { writes: ['gain'] }) });
    m.cue({ patch: patch<Part, Both>(0, () => ({ tint: oklab(LAYER) }), { writes: ['tint'] }) });
    m.cue({
      patch: patch<Part, Both>(0, () => ({ tint: oklab(OTHER), gain: 2 }), {
        writes: ['tint', 'gain'],
      }),
      weight: 0.5,
    });
    for (let f = 0; f < 3; f++) {
      m.sync(f * 16);
      for (const p of parts) {
        const pose = m.probe(p);
        expect(pose.gain).toBe(2);
        expect(toHex(pose.tint as number[], UNDER)).toBe(
          laid(UNDER, soft, [
            [LAYER, 1],
            [OTHER, 0.5],
          ]),
        );
      }
    }
  });

  it('refuses to fold numbers on its own', () => {
    // Refused as the kit is made, not at the first cue that writes it.
    const refusal = /rule for color\(\) or ink\(\)/;
    // @ts-expect-error: an ordered rule is no channel.
    expect(() => kit<{ v: number }>({ v: overlay() })).toThrow(refusal);
    // @ts-expect-error: nor one a mix takes without `kit`.
    expect(() => mix<Part, { v: number }>({ v: overlay() })).toThrow(refusal);
    // @ts-expect-error: nor an axis of a vec.
    expect(() => vec(2, overlay())).toThrow(refusal);
    // @ts-expect-error: nor one of its members.
    expect(() => vec([sum(), overlay()])).toThrow(refusal);
  });
});

describe('blend modes that lay a whole color', () => {
  const lch = (hex: number) => {
    const [L = 0, a = 0, b = 0] = oklab(hex);
    return { L, C: Math.hypot(a, b), h: Math.atan2(b, a) };
  };
  const one = (rule: () => OrderedRule, layer: number, under: number) =>
    toHex(pose(color(rule()), [[layer, 1]]), under) as number;
  // Muted colors, so each result stays inside sRGB and nothing is clipped.
  const BASE = 0x8a7a6a;
  const TOP = 0x5a8a9a;

  it('hue takes the layer hue and keeps the chroma and lightness under it', () => {
    const out = lch(one(hue, TOP, BASE));
    expect(out.L).toBeCloseTo(lch(BASE).L, 2);
    expect(out.C).toBeCloseTo(lch(BASE).C, 2);
    expect(out.h).toBeCloseTo(lch(TOP).h, 1);
    expect(lch(one(hue, 0x808080, BASE)).C).toBeLessThan(0.002);
  });

  it('saturation takes the layer chroma, colorMode its hue and chroma, luminosity its lightness', () => {
    const sat = lch(one(saturation, TOP, BASE));
    expect(sat.C).toBeCloseTo(lch(TOP).C, 2);
    expect(sat.h).toBeCloseTo(lch(BASE).h, 1);
    const col = lch(one(colorMode, TOP, BASE));
    expect(col.L).toBeCloseTo(lch(BASE).L, 2);
    expect(col.h).toBeCloseTo(lch(TOP).h, 1);
    const lum = lch(one(luminosity, TOP, BASE));
    expect(lum.L).toBeCloseTo(lch(TOP).L, 2);
    expect(lum.h).toBeCloseTo(lch(BASE).h, 1);
  });

  it('keep the lightness where the color they make is out of gamut, giving up chroma', () => {
    // Indigo's chroma at its lightness has no room in sRGB at a green or yellow hue.
    const INDIGO = 0x3b5bdb;
    for (const top of [0x0c8f80, 0xc8b400, 0xe0533d]) {
      const out = lch(one(hue, top, INDIGO));
      expect(out.L).toBeCloseTo(lch(INDIGO).L, 2);
      expect(out.h).toBeCloseTo(lch(top).h, 1);
    }
  });

  it('darker and lighter color take one whole color or the other', () => {
    expect(one(darkerColor, 0x2255ee, 0xeeee22)).toBe(0x2255ee);
    expect(one(darkerColor, 0xeeee22, 0x2255ee)).toBe(0x2255ee);
    expect(one(lighterColor, 0x2255ee, 0xeeee22)).toBe(0xeeee22);
  });

  it('give their CSS mode, or normal where CSS has none', () => {
    expect(blendMode(pose(color(hue()), [[TOP, 1]]))).toBe('hue');
    expect(blendMode(pose(color(colorMode()), [[TOP, 1]]))).toBe('color');
    expect(blendMode(pose(color(lighterColor()), [[TOP, 1]]))).toBe('normal');
  });

  it('lay a half-opaque layer halfway', () => {
    const half = toHex(pose(color(luminosity()), [[TOP, 0.5]]), BASE) as number;
    const full = one(luminosity, TOP, BASE);
    for (const s of [16, 8, 0]) {
      const mid = (lin((BASE >> s) & 0xff) + lin((full >> s) & 0xff)) / 2;
      expect(Math.abs(((half >> s) & 0xff) - enc(mid))).toBeLessThanOrEqual(1);
    }
  });
});

it('keeps a stack capacity set by another copy of blits', async () => {
  const path = '../../../src/values/color/stacked-modes.js?copy';
  const other = (await import(
    /* @vite-ignore */ path
  )) as typeof import('../../../src/values/color/stacked-modes.js');
  expect(other.layersOf).not.toBe(layersOf);
  const channel = color(other.rule('overlay', { layers: 6 }));
  expect(
    layersOf(
      pose(
        channel,
        Array.from({ length: 6 }, () => [0xffffff, 1]),
      ),
    ),
  ).toHaveLength(6);
});

it('refuses a stack capacity whose pose cannot fit in an array', () => {
  const max = Math.floor((2 ** 32 - 1 - 2) / 4);
  expect(() => overlay({ layers: max })).not.toThrow();
  expect(() => overlay({ layers: max + 1 })).toThrow(RangeError);
  expect(() => overlay({ layers: 2 ** 32 })).toThrow(RangeError);
});

it.each([-1, 0.5, 2, Number.POSITIVE_INFINITY, Number.NaN])(
  'rejects a malformed stack count of %s before reading layers',
  (n) => {
    const fake = new Proxy([-6, n, 0, 0, 0, 1], {
      get(pose, key, receiver) {
        if (key === '5') throw new Error('read a layer from a malformed stack');
        return Reflect.get(pose, key, receiver);
      },
    });
    expect(toHex(fake, 0x222222)).toBe(0x222222);
    expect(css(fake)).toBe('oklab(0 0 0 / 0)');
    expect(layersOf(fake)).toBeUndefined();
    expect(blendMode(fake)).toBe('normal');
  },
);

it('leaves room for a visible layer when the prior opacity rounds to zero', () => {
  const channel = color(overlay({ layers: 1 }));
  if (!channel.scale) throw new Error('expected a scaled ordered blend channel');
  const invisible = channel.scale([0, 0, 0, 1e-200], 1e-200);
  expect(layersOf(invisible)).toEqual([]);
  expect(layersOf(channel.merge(invisible, oklab(0xffffff)))).toEqual(
    layersOf(channel.scale(oklab(0xffffff), 1)),
  );
});

it('keeps colors finite when unpremultiplying subnormal coverage', () => {
  const channel = color(overlay());
  if (!channel.scale) throw new Error('expected a scaled ordered blend channel');
  const pose = channel.scale([Number.MIN_VALUE, 0, 0, Number.MIN_VALUE], 1);
  expect(layersOf(pose)?.[0]).not.toContain('NaN');
  expect(toHex(pose, 0xaabbcc)).toBe(0xaabbcc);
});

it('hard mixes opaque white over black as white', () => {
  expect(toHex(pose(color(hardMix()), [[0xffffff, 1]]))).toBe(0xffffff);
  expect(toHex(pose(color(hardMix()), [[0xfefefe, 1]]))).toBe(0);
});

describe('layersOf', () => {
  it("lists an ordered mode's layers bottom first, and nothing for any other pose", () => {
    const m = mix<string, { c: number[] }>(kit({ c: color(overlay()) }));
    const lay = (rgb: number[]) =>
      patch<string, { c: number[] }>(0, () => ({ c: [...rgb, 1] }), { writes: ['c'] });
    m.cue({ patch: lay([0.5, 0, 0]), subjects: ['s'] });
    m.cue({ patch: lay([0.2, 0, 0]), subjects: ['s'], weight: 0.5 });
    m.sync(0);
    const layers = layersOf(m.probe('s').c) as string[];
    expect(layers).toHaveLength(2);
    expect(layers[0]).toMatch(/^color\(srgb-linear .* \/ 1\)$/);
    expect(layers[1]).toMatch(/\/ 0\.5\)$/);
    expect(layersOf(m.probe('nobody').c)).toEqual([]);
    expect(layersOf(oklab(0xff0000))).toBeUndefined();
  });
});

it('uses the documented per-channel exceptions and pin light thresholds', () => {
  expect(STACKED.colorDodge.axis?.(0, 1)).toBe(0);
  expect(STACKED.colorDodge.axis?.(0.3, 1)).toBe(1);
  expect(STACKED.colorBurn.axis?.(1, 0)).toBe(1);
  expect(STACKED.colorBurn.axis?.(0.3, 0)).toBe(0);
  expect(STACKED.pinLight.axis?.(0.3, 0.75)).toBe(0.5);
  expect(STACKED.pinLight.axis?.(0.7, 0.25)).toBe(0.5);
});

it('converts layers between ordered and commuting modes', () => {
  const ordered = color(difference());
  const scr = color(screen());
  const red = oklab(0xff0000);
  const black = oklab(0x000000);
  const scale = (ch: Channel<number[]>, v: number[]) => ch.scale?.(v, 1) as number[];
  expect(toHex(scale(ordered, scale(scr, red)))).toBe(0xff0000);
  expect(toHex(scale(scr, scale(ordered, red)))).toBe(0xff0000);
  expect(toHex(scale(color(multiply()), scale(ordered, black)), 0xffffff)).toBe(0);
});

it('hard mixes a fully saturated blue axis over black', () => {
  expect(toHex(pose(color(hardMix()), [[0x0000ff, 1]]), 0x000000)).toBe(0x0000ff);
});

it('keeps the full axes of a color for the blend laid over it next', () => {
  const off = pose(color(hardMix()), [[0x000000, 1]]);
  for (const rgb of [0xff0000, 0x00ff00, 0x0000ff, 0xffff00, 0x00ffff, 0xff00ff]) {
    // Hard mix with black keeps a base axis only where it is all the way on.
    for (const rule of [colorMode, luminosity])
      expect(layHex([pose(color(rule()), [[rgb, 1]]), off], rgb)).toBe(rgb);
    expect(layHex([pose(color(), [[rgb, 1]]), off])).toBe(rgb);
  }
});

it('gives black and white no chroma for the blend laid over them next', () => {
  const dodged = pose(color(colorDodge()), [[0xffffff, 1]]);
  for (const rgb of [0xff0000, 0x00ff00, 0x0000ff, 0xffff00]) {
    // A white dodge blows out any trace of light, and a black burn any trace of dark.
    expect(layHex([pose(color(colorMode()), [[rgb, 1]]), dodged], 0x000000)).toBe(0x000000);
    expect(layHex([pose(color(luminosity()), [[0x000000, 1]]), dodged], rgb)).toBe(0x000000);
    const burnt = pose(color(colorBurn()), [[0x000000, 1]]);
    expect(layHex([pose(color(colorMode()), [[rgb, 1]]), burnt], 0xffffff)).toBe(0xffffff);
  }
});

it('reuses a folded ink pose at the color it shows', () => {
  for (const cov of [1, 0.4]) {
    const mixed = pose(ink(), [
      [0xff0000, cov / 2],
      [0x0000ff, cov / 2],
    ]);
    // The same color as four numbers, its (a, b) already at the chroma the pose holds.
    const [L = 0, a = 0, b = 0, C = 0, w = 0] = mixed;
    const k = C / Math.hypot(a, b);
    expect(k).toBeGreaterThan(1.2);
    const plain = [L, a * k, b * k, w];
    for (const wrap of [color, ink])
      for (const rule of [screen, multiply, overlay, difference]) {
        const ch = wrap(rule());
        const near = (got: number[] | undefined, want: number[] | undefined) =>
          got?.forEach((v, i) => {
            expect(v).toBeCloseTo(want?.[i] as number, 12);
          });
        near(ch.scale?.(mixed, 0.5), ch.scale?.(plain, 0.5));
        for (const u of [0, 0.5, 1])
          near(ch.lerp?.(mixed, oklab(0x00ff00), u), ch.lerp?.(plain, oklab(0x00ff00), u));
      }
    if (cov === 1) expect(toHex(color(screen()).scale?.(mixed, 1) ?? [])).toBe(toHex(mixed));
  }
  // Hues that cancel show gray, and stay gray when reused.
  const gray = ink().merge([0.5, 0.1, 0, 0.1, 0.5], [0.5, -0.1, 0, 0.1, 0.5]);
  expect(toHex(color(screen()).scale?.(gray, 1) ?? [])).toBe(toHex(gray));
});

it('retains the highest in-gamut chroma of a blue luminosity blend', () => {
  expect(toHex(pose(color(luminosity()), [[0x505050, 1]]), 0x0000ff)).toBe(0x0000f0);
});

it('keeps zero-weight free blends transparent when reused in a stack or fade', () => {
  const screened = color(screen());
  const invisible = screened.scale?.(oklab(0xffffff), 0) ?? [];
  expect(invisible).toEqual(screened.rest);
  const one = color(difference({ layers: 1 }));
  expect(toHex(one.merge(invisible, oklab(0xffffff)), 0)).toBe(0xffffff);

  const multiplied = color(multiply());
  const neutral = multiplied.scale?.(oklab(0), 0) ?? [];
  const halfway = multiplied.lerp(neutral, oklab(0), 0.5);
  expect(halfway).toEqual(multiplied.lerp(multiplied.rest ?? [], oklab(0), 0.5));
});

it('reads coverage from the fifth axis when a folded ink feeds a blend', () => {
  const gray = oklab(0x808080);
  const inkPose = ink().scale?.(gray, 1) ?? [];
  expect(inkPose).toHaveLength(5);
  for (const channel of [color(screen()), color(difference())])
    expect(toHex(channel.scale?.(inkPose, 1) ?? [], 0)).toBe(0x808080);
});

it.each([color, ink])('gives back a key as it stands where a travel lands on it', (make) => {
  const white = oklab(0xffffff);
  const other = oklab(0x336699);
  // Each stack inverts what is under it twice, which one averaged layer cannot.
  const twice = make(difference());
  const both = twice.merge(white, white);
  expect(twice.lerp(both, other, 0)).toEqual(both);
  expect(twice.lerp(other, both, 1)).toEqual(both);
  expect(layersOf(twice.lerp(both, other, 1e-9))).toHaveLength(1);

  const sum = make(add());
  const bright = sum.merge(white, white);
  const half = white.map((x) => x / 2);
  expect(sum.lerp(bright, half, 0)).toEqual(bright);
  expect(sum.lerp(bright, half, 1)).toEqual(half);
  expect(sum.lerp(half, bright, 0)).toEqual(half);
  expect(sum.lerp(half, bright, 1)).toEqual(bright);
  // The end is the caller's own array, so the answer is a copy.
  expect(sum.lerp(bright, half, 0)).not.toBe(bright);
  expect(sum.lerp(bright, half, 1)).not.toBe(half);
  const under = twice.scale?.(sum.lerp(bright, half, 1), 1) ?? [];
  expect(toHex(under, 0xbcbcbc)).toBe(toHex(twice.scale?.(half, 1) ?? [], 0xbcbcbc));

  const screened = make(screen());
  const layer = screened.scale?.(other, 0.5) ?? [];
  expect(screened.lerp(layer, white, 0)).toEqual(layer);
  // An overshoot can leave an end with less than no coverage, which is no color.
  expect(screened.lerp([0.1, 0.02, 0.01, -0.2], white, 0)).toEqual([0, 0, 0, 0]);
  expect(twice.lerp([0.1, 0.02, 0.01, -0.2], white, 0)).toEqual(twice.rest);
});

it('keeps every layer of a first stop that keys run back to', () => {
  const tint = color(difference());
  const both = tint.merge(oklab(0xffffff), oklab(0xffffff));
  const m = mix<Part, Pose>(kit<Pose>({ tint: tint as Resting<number[]> }));
  const v = m.cue({
    patch: keys<Part, Pose>(100, [
      { at: 0, delta: { tint: both } },
      // Halfway there it lets go of the first stop.
      { at: 1, delta: { tint: oklab(0xffffff) }, ease: (u) => Math.max(0, 2 * u - 1) },
    ]),
  });
  const at = (ms: number) => {
    m.sync(ms);
    return layersOf(m.probe(part).tint)?.length;
  };
  expect(at(0)).toBe(2);
  expect(at(40)).toBe(2);
  expect(at(80)).toBe(1);
  v.rate = -1;
  expect(at(90)).toBe(1);
  expect(at(120)).toBe(2);
});

it('travels beyond an ordered key endpoint when the easing overshoots', () => {
  const channel = color(difference());
  expect(toHex(channel.lerp(oklab(0), oklab(0x808080), 1.1), 0)).toBeGreaterThan(0x808080);
});

it('does not flash green when vivid light burns blue over nearly white', () => {
  const channel = color(vividLight());
  const pose = channel.merge(channel.scale?.(oklab(0xffffff), 0.999999) ?? [], oklab(0x0000ff));
  expect(pose[7]).toBe(0);
  expect(((toHex(pose, 0x00fe00) as number) >> 8) & 0xff).toBe(0);
});

it('preserves exact white when a screen is followed by hard mix with black', () => {
  const off = pose(color(hardMix()), [[0, 1]]);
  const white = pose(color(screen()), [[0xffffff, 1]]);
  expect(layHex([white, off], 0x010101)).toBe(0xffffff);
  for (let byte = 0; byte < 256; byte++) {
    const rgb = byte * 0x010101;
    const gray = pose(color(screen()), [[rgb, 1]]);
    expect(layHex([white, gray, off], 0)).toBe(0xffffff);
    expect(layHex([gray, white, off], 0)).toBe(0xffffff);
  }
});

it('keeps additive headroom and coverage when a traveled layer is reused', () => {
  const white = oklab(0xffffff);
  for (const make of [color, ink]) {
    const additive = make(add());
    const bright = additive.merge(white, white);
    const fading = additive.lerp(bright, additive.rest as number[], 0.99);
    expect(toHex(color(multiply()).scale?.(fading, 1) ?? [], 0xffffff)).toBe(0xffffff);
    expect(toHex(color(screen()).scale?.(fading, 1) ?? [], 0)).toBe(0x191919);
    const half = white.map((x) => x / 2);
    const near = additive.lerp(bright, half, 1 - 1e-8);
    expect(Number(css(near).match(/\/ ([^)]*)\)$/)?.[1])).toBeCloseTo(0.5, 6);
    const other = color(difference());
    const layer = (v: number[]) => toHex(other.scale?.(v, 1) ?? [], 0xbcbcbc);
    expect(layer(near)).toBe(layer(half));
  }
});

const allBlendRules = [
  add(),
  darken(),
  lighten(),
  multiply(),
  screen(),
  ...(Object.keys(STACKED) as (keyof typeof STACKED)[]).map((kind) => ({ kind })),
];

it('folds in place like merging a scaled contribution', () => {
  const value = oklab(0x808080);
  const black = oklab(0);
  for (const rule of allBlendRules) {
    const channel = color(rule);
    for (const acc of [
      value,
      ink().merge(value, black),
      channel.scale?.(value, 1),
      color(screen()).scale?.(value, 1),
      color(difference({ layers: 1 })).scale?.(value, 1),
    ]) {
      for (const weight of [0, 1]) {
        const into = (acc as number[]).slice();
        const expected = channel.merge(into, channel.scale?.(black, weight) as number[]);
        expect(channel.fold?.(into, black, weight)).toBe(into);
        expect(into).toEqual(expected);
      }
    }
  }
});

it.each([true, false])('uses current role interpolation and holds one layer, lanes %s', (lanes) => {
  for (const grouped of [false, true]) {
    for (const before of [false, true]) {
      for (const step of [false, true]) {
        const tint = color(difference({ layers: 2 }));
        const lerp = tint.lerp;
        const customize = () => {
          tint.lerp = step ? (a, b, u) => (u < 0.5 ? a : b) : (a, b, u) => lerp(a, b, u * u);
        };
        if (before) customize();
        const channel = grouped ? vec([tint, sum()]) : tint;
        const m = mix<Part, Pose>(kit({ tint: channel }), { lanes });
        if (!before) customize();
        const white = oklab(0xffffff);
        const black = oklab(0);
        const stack = tint.merge(white, white);
        const packed = (value: number[]) =>
          grouped ? [...value, ...new Array<number>(10 - value.length).fill(0), 0] : value;
        m.cue({ patch: holds(packed(black)), weight: 0.5, role: 'swap' });
        m.cue({ patch: holds(packed(stack)), weight: 0.5, role: 'swap' });
        m.sync(0);
        const value = m.probe(part).tint;
        expect(value[1]).toBe(1);
        expect(value[2]).toBeCloseTo(step ? 1 : 0.25 ** 3, 5);
        m.close();
      }
    }
  }
});

it('converts packed launch velocity on the starting side of the opacity cap', () => {
  const channel = color(difference({ layers: 1 }));
  const start = channel.scale?.(oklab(0xffffff), 0.999999) as number[];
  const velocity = [0, 0, 0, 0, 0, 1];
  prepareStackMotion(start.length, start, 0, velocity);
  expect(start[3]).toBeCloseTo(0.999999, 9);
  expect(velocity[3]).toBeCloseTo(1, 8);
});
it('keeps signed authored coverage from becoming a blend tag', () => {
  for (const rule of allBlendRules) {
    const channel = color(rule);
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
  }
});
