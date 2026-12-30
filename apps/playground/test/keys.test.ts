import { curve, type Kit, keys, oklab, toHex } from '@msb235/blits';
import type { Stop } from '@pg/blits/composition';
import { toBlits, toWeasel } from '@pg/blits/easing';
import { heldChannels, seedEmptyTracks, stopOfKey, stopsOf, tracksOf } from '@pg/blits/keys';
import { kitOf, type Mixed } from '@pg/blits/kit';
import { mixedStop } from '@pg/blits/spec';
import { resolveKeyEasing, sampleTrack } from '@weasel-js/animator';
import { resolveEasing } from '@weasel-js/core';
import { describe, expect, it } from 'vitest';
import { setting } from '../../../src/testing';

const stops: Stop[] = [
  { at: 0, delta: { scale: 1, offset: [0, 0] } },
  { at: 0.5, delta: { scale: 2 }, ease: 'ease-in' as const },
  { at: 1, delta: { scale: 1, offset: [10, 0] } },
];

describe('tracksOf / stopsOf', () => {
  it('splits stops into one track per channel, in ms', () => {
    const tracks = tracksOf(stops, 400);
    expect(tracks.map((t) => t.label)).toEqual([
      'offset',
      'scale',
      'turn',
      'color',
      'opacity',
      'glow',
    ]);
    expect(tracks[0]?.keys.map((k) => k.t)).toEqual([0, 400]);
    expect(tracks[1]?.keys.map((k) => k.t)).toEqual([0, 200, 400]);
  });

  it('keeps authored phases editable when the period is zero', () => {
    const tracks = tracksOf(stops, 0);
    const scale = tracks.find((track) => track.label === 'scale');
    expect(scale?.keys.map((key) => key.t)).toEqual([0, 500, 1000]);
    expect(stopsOf(tracks, 0)).toEqual(stops);
    const middle = scale?.keys[1];
    if (middle) middle.t = 600;
    expect(stopsOf(tracks, 0).map((stop) => stop.at)).toEqual([0, 0.6, 1]);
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
    return stopsOf(tracksOf(before, 400), 400);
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

  it('keeps explicit linear when the user edits only a track value', () => {
    const before: Stop[] = [
      { at: 0, delta: { scale: 1 } },
      { at: 1, delta: { scale: 2 }, ease: 'linear' },
    ];
    const tracks = tracksOf(before, 400, { ease: 'ease-in' });
    const key = tracks[0]?.keys[1];
    if (key) key.value = 3;
    expect(stopsOf(tracks, 400)[1]).toEqual({ at: 1, delta: { scale: 3 }, ease: 'linear' });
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
    const after = stopsOf(tracks, 400);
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
    expect(stopsOf(tracksOf(before, 400), 400)).toEqual(before);
  });

  it('gives back a stop’s authored time where its ms do not divide back exactly', () => {
    const before: Stop[] = [
      { at: 0, delta: { glow: 0 } },
      { at: 0.1, delta: { glow: 1 } },
    ];
    expect(stopsOf(tracksOf(before, 300), 300)[1]?.at).toBe(0.1);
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
    const after = stopsOf(tracks, 1000);
    expect(after.map((x) => [x.at, x.ease])).toEqual([
      [0, undefined],
      [0.55, { steps: 4 }],
      [1, undefined],
    ]);
  });
});

describe('keys at one time with different eases', () => {
  it('ties keys on different tracks to the same authored stop even with different delays', () => {
    const shared: Stop = { at: 0.5, delta: { scale: 2, opacity: 0 }, ease: { steps: 4 } };
    const tracks = tracksOf([shared], 1000, { delayBy: { scale: 200 } });
    expect(tracks.slice(0, 2).map((track) => track.keys[0]?.t)).toEqual([600, 500]);
    expect(tracks.slice(0, 2).map((track) => stopOfKey(track.keys[0]?.easing))).toEqual([
      shared,
      shared,
    ]);
  });

  it('share a stop where they share an ease', () => {
    const before: Stop[] = [
      { at: 0, delta: { scale: 1, opacity: 1 } },
      { at: 0.5, delta: { scale: 2, opacity: 0 }, ease: 'ease-in' },
    ];
    expect(stopsOf(tracksOf(before, 1000), 1000)).toEqual(before);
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
      return e === undefined ? undefined : resolveKeyEasing(e)(0.3);
    };
    expect(into('scale')).toBeCloseTo(curve('ease-in')(0.3), 6);
    expect(into('glow')).toBeCloseTo(curve('easeOutQuad')(0.3), 6);
  });

  it('still follows it once saved', () => {
    expect(stopsOf(tracksOf(before, 1000, cx), 1000)).toEqual(before);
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
  expect(stopsOf(tracksOf(before, 1000), 1000)).toEqual(before);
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
  expect(stopsOf(tracks, 1000, delayBy)).toEqual(before);
});

it('seeds newly keyed lanes with the kit rest when the timeline inserts zero', () => {
  const kit = kitOf();
  const before = tracksOf([], 1000, { kit });
  const edited = before.map((track) =>
    track.label === 'offset' || track.label === 'scale'
      ? { ...track, keys: [{ t: 500, value: 0 }] }
      : track,
  );
  expect(stopsOf(seedEmptyTracks(edited, before, kit), 1000)).toEqual([
    { at: 0.5, delta: { offset: [0, 0], scale: 1 } },
  ]);
});

it('samples authored offset handles with the engine’s eased parameter and delay', () => {
  for (const ease of ['linear', 'easeOutBack'] as const) {
    const stops: Stop[] = [
      { at: 0, delta: { offset: [0, 0] }, handles: { offset: { out: [0, 10] } } },
      { at: 1, delta: { offset: [10, 0], glow: 1 }, ease },
    ];
    const patch = keys(100, stops, { delayBy: (channel) => (channel === 'offset' ? 20 : 0) });
    const tracks = tracksOf(stops, 100, { delayBy: { offset: 20 } });
    const track = tracks.find((track) => track.label === 'offset');
    if (!track) throw new Error('missing offset track');
    expect(stopsOf(tracks, 100, { offset: 20 })).toEqual(stops);
    for (const t of [40, 60, 80]) {
      const expected = patch.at(t / 100, undefined, setting()).offset;
      const sampled = sampleTrack(track, t);
      if (!Array.isArray(sampled) || !Array.isArray(expected)) throw new Error('missing offset');
      expect(sampled[0]).toBeCloseTo(expected[0]);
      expect(sampled[1]).toBeCloseTo(expected[1]);
    }
  }
});

describe('a channel whose delay lasts the whole patch', () => {
  const before: Stop[] = [
    { at: 0, delta: { scale: 1 } },
    { at: 0.25, delta: { scale: 3 }, ease: 'ease-in' },
    { at: 0.75, delta: { scale: 2 } },
    { at: 1, delta: { scale: 5 } },
  ];
  const trackOf = (delay: number) => {
    const track = tracksOf(before, 1000, { delayBy: { scale: delay } })[0];
    if (!track) throw new Error('missing scale track');
    return track;
  };

  it.each([1000, 1500])('lays its keys out where they were authored, waiting %d ms', (delay) => {
    const track = trackOf(delay);
    expect(track.keys.map((k) => k.t)).toEqual([0, 250, 750, 1000]);
    expect(stopsOf([track], 1000, { scale: delay })).toEqual(before);
  });

  it('keeps the phase a key is dragged to', () => {
    const track = trackOf(1000);
    const moved = track.keys.map((k, i) => (i === 2 ? { ...k, t: 500 } : k));
    const after = stopsOf([{ ...track, keys: moved }], 1000, { scale: 1000 });
    expect(after.map((s) => s.at)).toEqual([0, 0.25, 0.5, 1]);
  });

  it('samples as the engine plays it: the first value until the end', () => {
    const track = trackOf(1000);
    const patch = keys(1000, before, { delayBy: () => 1000 });
    for (const t of [0, 100, 300, 600, 900, 999, 1000])
      expect(sampleTrack(track, t)).toBe(patch.at(t / 1000, undefined, setting()).scale);
  });

  it('holds a value that is no number too', () => {
    const stops: Stop[] = [
      { at: 0, delta: { offset: [0, 0] } },
      { at: 0.5, delta: { offset: [5, 5] } },
      { at: 1, delta: { offset: [9, 0] } },
    ];
    const track = tracksOf(stops, 1000, { delayBy: { offset: 1000 } })[0];
    if (!track) throw new Error('missing offset track');
    for (const t of [0, 250, 500, 999]) expect(sampleTrack(track, t)).toEqual([0, 0]);
    expect(sampleTrack(track, 1000)).toEqual([9, 0]);
  });

  it('holds the first value between equal interior graph keys', () => {
    const stops: Stop[] = [
      { at: 0, delta: { scale: 1 } },
      { at: 0.25, delta: { scale: 2 } },
      { at: 0.75, delta: { scale: 2 } },
      { at: 1, delta: { scale: 3 } },
    ];
    const delayBy = { scale: 1000 };
    const track = tracksOf(stops, 1000, { delayBy, graph: true })[0];
    if (!track) throw new Error('missing scale track');
    expect(sampleTrack(track, 500)).toBe(1);
    expect(stopsOf([track], 1000, delayBy)).toEqual(stops);
  });

  it('is listed as held, and one that waits less is not', () => {
    expect(heldChannels(before, 1000, { scale: 1000 })).toEqual(['scale']);
    expect(heldChannels(before, 1000, { scale: 999 })).toEqual([]);
    expect(heldChannels(before, 1000, { glow: 1000 })).toEqual([]);
    expect(heldChannels(before, 0, { scale: 10 })).toEqual(['scale']);
  });
});

it('seeds a key inserted after the last authored key with the held value', () => {
  const stops: Stop[] = [
    { at: 0, delta: { scale: 1 } },
    { at: 0.8, delta: { scale: 2 } },
  ];
  const delayBy = { scale: 1000 };
  const kit = kitOf();
  const tracks = tracksOf(stops, 1000, { kit, delayBy });
  const next = tracks.map((track) =>
    track.label === 'scale' ? { ...track, keys: [...track.keys, { t: 900, value: 2 }] } : track,
  );
  expect(stopsOf(seedEmptyTracks(next, tracks, kit, ['scale']), 1000, delayBy)).toEqual([
    ...stops,
    { at: 0.9, delta: { scale: 1 } },
  ]);
});

it('draws the terminal jump after an early last key without saving display points', () => {
  const stops: Stop[] = [
    { at: 0, delta: { scale: 1 } },
    { at: 0.8, delta: { scale: 2 } },
  ];
  const delayBy = { scale: 1000 };
  const track = tracksOf(stops, 1000, { delayBy, graph: true })[0];
  if (!track) throw new Error('missing scale track');
  expect(track.keys.map((k) => k.value)).toEqual([1, 1, 2, 1, 2]);
  expect(track.keys[3]?.t).toBeGreaterThan(800);
  expect(sampleTrack(track, 801)).toBe(1);
  expect(sampleTrack(track, 999)).toBe(1);
  expect(sampleTrack(track, 1000)).toBe(2);
  expect(stopsOf([track], 1000, delayBy)).toEqual(stops);
});

it('uses Last to sample scale, opacity, and glow', () => {
  const kit = kitOf({ scale: { rule: 'last' }, opacity: { rule: 'last' }, glow: { rule: 'last' } });
  const stops: Stop[] = [
    { at: 0, delta: { scale: 1, opacity: 1, glow: 1 } },
    { at: 1, delta: { scale: 2, opacity: 2, glow: 2 } },
  ];
  for (const track of tracksOf(stops, 1000, { kit }).filter((track) => track.keys.length)) {
    expect(sampleTrack(track, 250)).toBe(1);
    expect(sampleTrack(track, 750)).toBe(2);
  }
});

it.each(['color', 'ink'] as const)('samples a whole handled color path under %s', (type) => {
  const kit = kitOf({ color: { rule: 'replace', type } });
  const stops: Stop[] = [
    { at: 0, delta: { color: 0xff0000 }, handles: { color: { out: [0.2, 0, 0, 0] } } },
    { at: 0.5, delta: { color: 0xff0000 } },
    { at: 1, delta: { color: 0x0000ff }, ease: 'easeOutBack' },
  ];
  const delayBy = { color: 200 };
  const track = tracksOf(stops, 1000, { kit, delayBy })[0];
  if (!track) throw new Error('missing color track');
  const patch = keys(1000, stops.map(mixedStop), { delayBy: () => 200 });
  for (const at of [100, 400, 700, 800, 950]) {
    const color = patch.at(at / 1000, undefined, setting()).color;
    if (!color) throw new Error('missing sampled color');
    expect(sampleTrack(track, at)).toBe(toHex(color));
  }
});

it('uses the chronologically earliest held key and keeps the authored phases', () => {
  const stops: Stop[] = [
    { at: 1, delta: { scale: 3 } },
    { at: 0, delta: { scale: 1 } },
    { at: 0.5, delta: { scale: 2 } },
  ];
  const track = tracksOf(stops, 1000, { delayBy: { scale: 1000 } })[0];
  if (!track) throw new Error('missing scale track');
  expect(track.keys.map((key) => key.t)).toEqual([0, 500, 1000]);
  expect(sampleTrack(track, 250)).toBe(1);
});
