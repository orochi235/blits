import { curve, type Kit, oklab, toHex } from '@msb235/blits';
import type { Stop } from '@pg/blits/composition';
import { toBlits, toWeasel } from '@pg/blits/easing';
import { stopsOf, tracksOf } from '@pg/blits/keys';
import { kitOf, type Mixed } from '@pg/blits/kit';
import { sampleTrack } from '@weasel-js/animator';
import { resolveEasing } from '@weasel-js/core';
import { describe, expect, it } from 'vitest';

const stops = [
  { at: 0, delta: { scale: 1, offset: [0, 0] } },
  { at: 0.5, delta: { scale: 2 }, ease: 'ease-in' as const },
  { at: 1, delta: { scale: 1, offset: [10, 0] } },
];

describe('tracksOf / stopsOf', () => {
  it('splits stops into one track per channel, in ms', () => {
    const tracks = tracksOf(stops, 400);
    expect(tracks.map((t) => t.label)).toEqual(['offset', 'scale']);
    expect(tracks[0]?.keys.map((k) => k.t)).toEqual([0, 400]);
    expect(tracks[1]?.keys.map((k) => k.t)).toEqual([0, 200, 400]);
  });

  it('round-trips', () => {
    const back = stopsOf(tracksOf(stops, 400), 400);
    expect(back).toEqual([
      { at: 0, delta: { scale: 1, offset: [0, 0] } },
      { at: 0.5, delta: { scale: 2 }, ease: 'ease-in' },
      { at: 1, delta: { scale: 1, offset: [10, 0] } },
    ]);
  });
});

describe('stopsOf keeps eases weasel cannot express', () => {
  const round = (ease: Stop['ease']) => {
    const before: Stop[] = [
      { at: 0, delta: { scale: 1 } },
      { at: 1, delta: { scale: 2 }, ease },
    ];
    return stopsOf(tracksOf(before, 400), 400, before);
  };

  it('steps', () => {
    expect(round({ steps: 4, jump: 'start' })[1]?.ease).toEqual({ steps: 4, jump: 'start' });
  });

  it('linear points', () => {
    expect(round({ linear: [0, 0.3, 1] })[1]?.ease).toEqual({ linear: [0, 0.3, 1] });
  });

  it("explicit 'linear', which differs from no ease once the keys option sets one", () => {
    expect(round('linear')[1]?.ease).toBe('linear');
  });

  it('an ease the user set on the track wins over the previous one', () => {
    const before: Stop[] = [
      { at: 0, delta: { scale: 1 } },
      { at: 1, delta: { scale: 2 }, ease: 'linear' },
    ];
    const tracks = tracksOf(before, 400);
    const key = tracks[0]?.keys[1];
    if (key) key.easing = { bezier: [0, 0, 1, 1] };
    expect(stopsOf(tracks, 400, before)[1]?.ease).toEqual({ bezier: [0, 0, 1, 1] });
  });
});

describe('easing', () => {
  it('maps named curves through bezier points', () => {
    expect(toWeasel('ease-out')).toEqual({ bezier: [0, 0, 0.58, 1] });
    expect(toWeasel('linear')).toBe('linear');
    expect(toBlits({ bezier: [0.1, 0.2, 0.3, 0.4] })).toEqual({ bezier: [0.1, 0.2, 0.3, 0.4] });
    expect(toBlits(undefined)).toBeUndefined();
  });

  it('passes a weasel named curve to blits by its name, and shows it by name again', () => {
    expect(toBlits('easeOutQuad')).toBe('easeOutQuad');
    expect(toBlits('easeOutBounce')).toBe('easeOutBounce');
    expect(toWeasel('easeInElastic')).toBe('easeInElastic');
    expect(toBlits('linear')).toBe('linear');
  });

  it('gives points that match a CSS name that name', () => {
    expect(toBlits({ bezier: [0.42, 0, 0.58, 1] })).toBe('ease-in-out');
    expect(toBlits({ bezier: [0.25, 0.1, 0.25, 1] })).toBe('ease');
  });

  it('refuses a curve that is neither a name nor points', () => {
    expect(toBlits(resolveEasing('easeOutQuad'))).toBeNull();
  });

  it('leaves a key no ease when the timeline picks a curve blits cannot hold, and stays JSON', () => {
    const before: Stop[] = [
      { at: 0, delta: { scale: 1 } },
      { at: 1, delta: { scale: 2 }, ease: 'ease-out' },
    ];
    const tracks = tracksOf(before, 400);
    const key = tracks[0]?.keys[1];
    if (key) key.easing = resolveEasing('easeOutBounce');
    const after = stopsOf(tracks, 400, before);
    expect(after[1]).not.toHaveProperty('ease');
    expect(JSON.parse(JSON.stringify(after))).toEqual(after);
  });
});

describe('stopsOf keeps each stop’s time', () => {
  it('keeps two stops a hair apart from merging', () => {
    const before: Stop[] = [
      { at: 0, delta: { glow: 0 } },
      { at: 0.5, delta: { glow: 1 } },
      { at: 0.5000000001, delta: { glow: 0.5 } },
    ];
    expect(stopsOf(tracksOf(before, 400), 400, before)).toEqual(before);
  });

  it('gives back a stop’s authored time where its ms do not divide back exactly', () => {
    const before: Stop[] = [
      { at: 0, delta: { glow: 0 } },
      { at: 0.1, delta: { glow: 1 } },
    ];
    expect(stopsOf(tracksOf(before, 300), 300, before)[1]?.at).toBe(0.1);
  });
});

describe('a key set to linear', () => {
  it('keeps linear as its own ease, over the patch’s', () => {
    const before: Stop[] = [
      { at: 0, delta: { scale: 1 } },
      { at: 1, delta: { scale: 2 }, ease: 'ease-out' },
    ];
    const tracks = tracksOf(before, 400);
    const key = tracks[0]?.keys[1];
    if (key) key.easing = 'linear';
    expect(stopsOf(tracks, 400, before)[1]?.ease).toBe('linear');
  });
});

describe('a moved key', () => {
  it('keeps an ease the timeline cannot show as data', () => {
    const before: Stop[] = [
      { at: 0, delta: { scale: 1 } },
      { at: 0.5, delta: { scale: 2 }, ease: { steps: 4 } },
      { at: 1, delta: { scale: 1 } },
    ];
    const tracks = tracksOf(before, 1000);
    const key = tracks[0]?.keys[1];
    if (key) key.t = 550;
    const after = stopsOf(tracks, 1000, before);
    expect(after.map((x) => [x.at, x.ease])).toEqual([
      [0, undefined],
      [0.55, { steps: 4 }],
      [1, undefined],
    ]);
  });
});

describe('keys at one time with different eases', () => {
  it('take the edited ease when only one key’s ease changes', () => {
    const before: Stop[] = [
      { at: 0, delta: { scale: 1, opacity: 1 } },
      { at: 0.5, delta: { scale: 2, opacity: 0 } },
    ];
    const tracks = tracksOf(before, 1000);
    const scale = tracks.find((t) => t.label === 'scale')?.keys[1];
    if (scale) scale.easing = 'easeInQuad';
    expect(stopsOf(tracks, 1000, before)).toEqual([
      { at: 0, delta: { scale: 1, opacity: 1 } },
      { at: 0.5, delta: { scale: 2, opacity: 0 }, ease: 'easeInQuad' },
    ]);
  });

  it('reject conflicting edits to one shared stop', () => {
    const before: Stop[] = [
      { at: 0, delta: { scale: 1, opacity: 1 } },
      { at: 0.5, delta: { scale: 2, opacity: 0 } },
    ];
    const tracks = tracksOf(before, 1000);
    const scale = tracks.find((track) => track.label === 'scale')?.keys[1];
    const opacity = tracks.find((track) => track.label === 'opacity')?.keys[1];
    if (scale) scale.easing = 'easeInQuad';
    if (opacity) opacity.easing = 'easeOutQuad';
    expect(() => stopsOf(tracks, 1000, before)).toThrow('must use the same easing');
  });

  it('share a stop where they share an ease', () => {
    const before: Stop[] = [
      { at: 0, delta: { scale: 1, opacity: 1 } },
      { at: 0.5, delta: { scale: 2, opacity: 0 }, ease: 'ease-in' },
    ];
    expect(stopsOf(tracksOf(before, 1000), 1000, before)).toEqual(before);
  });
});

describe('a color track', () => {
  it('samples between keys as the kit’s color channel travels', () => {
    const before: Stop[] = [
      { at: 0, delta: { color: 0xff0000 } },
      { at: 1, delta: { color: 0x0000ff } },
    ];
    const mid = (kit: Kit<Mixed>) => {
      const travel = tracksOf(before, 1000, { kit })[0]?.interpolate;
      if (travel === undefined) throw new Error('no interpolate');
      return (travel as (a: number, b: number, u: number) => number)(0xff0000, 0x0000ff, 0.5);
    };
    const straight = kitOf({ color: { rule: 'replace', type: 'color' } });
    const round = kitOf({ color: { rule: 'replace', type: 'ink' } });
    expect(mid(straight)).toBe(toHex(straight.color.lerp(oklab(0xff0000), oklab(0x0000ff), 0.5)));
    expect(mid(straight)).not.toBe(mid(round));
  });
});

describe('a key with no ease of its own', () => {
  const before: Stop[] = [
    { at: 0, delta: { scale: 1, glow: 0 } },
    { at: 1, delta: { scale: 2, glow: 1 } },
  ];
  const cx = { ease: 'ease-in' as const, easeBy: { glow: 'easeOutQuad' as const } };

  it('shows the curve it follows, the channel’s or else the patch’s', () => {
    const tracks = tracksOf(before, 1000, cx);
    const into = (ch: string) => {
      const e = tracks.find((t) => t.label === ch)?.keys[1]?.easing;
      return e === undefined ? undefined : resolveEasing(e)(0.3);
    };
    expect(into('scale')).toBeCloseTo(curve('ease-in')(0.3), 6);
    expect(into('glow')).toBeCloseTo(curve('easeOutQuad')(0.3), 6);
  });

  it('still follows it once saved', () => {
    expect(stopsOf(tracksOf(before, 1000, cx), 1000, before)).toEqual(before);
  });
});

it('samples turns as angles when the kit uses the angle rule', () => {
  const before: Stop[] = [
    { at: 0, delta: { turn: 350 } },
    { at: 1, delta: { turn: 10 } },
  ];
  const kit = kitOf({ turn: { rule: 'angle' } });
  const track = tracksOf(before, 1000, { kit })[0];
  expect(track?.interpolate?.(350, 10, 0.5)).toBe(kit.turn.lerp(350, 10, 0.5));
});

it('keeps coincident keys in order even when their eases differ', () => {
  const before: Stop[] = [
    { at: 0, delta: { scale: 1 } },
    { at: 0.5, delta: { scale: 2 } },
    { at: 0.5, delta: { scale: 3 }, ease: 'ease-in' },
    { at: 0.5, delta: { scale: 4 } },
    { at: 1, delta: { scale: 5 } },
  ];
  expect(stopsOf(tracksOf(before, 1000), 1000, before)).toEqual(before);
});

it('samples the held value before a channel delay and saves keys in authored phase', () => {
  const before: Stop[] = [
    { at: 0, delta: { scale: 1 } },
    { at: 1, delta: { scale: 2 } },
  ];
  const delayBy = { scale: 400 };
  const tracks = tracksOf(before, 1000, { delayBy });
  const track = tracks[0];
  if (!track) throw new Error('missing scale track');
  expect(track.keys.map(({ t }) => t)).toEqual([400, 1000]);
  expect(sampleTrack(track, 200)).toBe(1);
  expect(sampleTrack(track, 700)).toBe(1.5);
  expect(stopsOf(tracks, 1000, before, delayBy)).toEqual(before);
});
