import {
  color,
  colorDodge,
  keys,
  kit,
  layHex,
  mix,
  multiply,
  patch,
  sum,
  transport,
} from '@msb235/blits';
import { createHistory } from '@weasel-js/history';
import { expect, it, vi } from 'vitest';
import { FADE, HOLD, playLooks, SPOT_LAYERS } from './light-board-looks';

function setup(includeEmpty = false) {
  const show = transport({ history: { ms: 8 * HOLD, tape: createHistory } });
  const board = mix<null, { color: number }>(kit({ color: sum() }), {
    transport: show,
    name: 'light board test',
  });
  const solid = keys<null, { color: number }>(0, [{ at: 0, delta: { color: 1 } }]);
  const spot = keys<null, { color: number }>(1000, [{ at: 0, delta: { color: 1 } }]);
  const looks = playLooks(
    board,
    [
      { name: 'Warm', spots: [spot, spot], gel: solid },
      { name: 'Cool', spots: [spot], gel: solid },
      { name: 'Chase', spots: [spot, spot, spot], gel: solid },
      { name: 'Blackout', spots: [], blackout: true },
      ...(includeEmpty ? [{ name: 'Unlit', spots: [] }] : []),
    ],
    [null],
    solid,
  );
  show.sync(0);
  return {
    board,
    show,
    looks,
    sync(at: number) {
      show.sync(at);
      board.probe(null);
    },
  };
}

it('rewinds the run mode and ignores parked show cues after a manual branch', () => {
  const { board, show, looks, sync } = setup();
  try {
    looks.run();
    sync(1000);
    const automatic = show.now;
    expect(looks.read().running).toBe(true);
    sync(2000);
    looks.select(2);
    expect(looks.read().running).toBe(false);
    show.seek(automatic);
    expect(looks.read().running).toBe(true);
    looks.select(1);
    expect(looks.read().running).toBe(false);
  } finally {
    board.close();
  }
});

it('starts the automatic show once and preserves the same queue on another click', () => {
  const { board, looks, sync } = setup();
  try {
    looks.select(0);
    sync(1000);
    looks.run();
    const voices = board.voices();
    looks.run();
    expect(board.voices()).toEqual(voices);
    expect(looks.read().running).toBe(true);
  } finally {
    board.close();
  }
});

it('preserves old looks across a burst of paused choices without keeping each choice active', () => {
  const { board, show, looks, sync } = setup();
  try {
    looks.select(0);
    sync(1000);
    expect(looks.read().selected).toBe(0);
    const before = show.now;
    sync(1200);
    show.rate = 0;
    for (let i = 0; i < 24; i++) looks.select(2);
    expect(board.voices().length).toBeLessThanOrEqual(2 * (SPOT_LAYERS + 1));
    show.rate = 1;
    sync(2500);
    expect(looks.read().selected).toBe(2);
    show.seek(before);
    expect(looks.read().selected).toBe(0);
  } finally {
    board.close();
  }
});

it('cancels already queued looks so the live spots can crossfade', () => {
  const { board, looks, sync } = setup();
  try {
    looks.run();
    sync(1000);
    const queued = board.voices();
    looks.select(2);
    const left = board.voices().filter((v) => v.state === 'fading');
    // Warm's two spots and gel, each handed to a voice that fades it out.
    expect(left).toHaveLength(3);
    expect(left.some((v) => queued.includes(v))).toBe(false);
    sync(1050);
    expect(left.every((v) => v.state === 'fading')).toBe(true);
    expect(queued.every((v) => v.state === 'done')).toBe(true);
  } finally {
    board.close();
  }
});

it('fades every old spot in full through a burst of looks, in as many layers as one has spots', () => {
  const show = transport({ history: { ms: 8 * HOLD, tape: createHistory } });
  const board = mix<null, { spots: number[] }>(
    kit({ spots: color(colorDodge({ layers: SPOT_LAYERS })) }),
    { transport: show, name: 'light board burst' },
  );
  const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
  const spot = (c: number) =>
    keys<null, { spots: number[] }>(0, [{ at: 0, delta: { spots: [c, 0, 0, 1] } }]);
  const three = [0.3, 0.5, 0.7].map(spot);
  const looks = playLooks(
    board,
    [
      { name: 'A', spots: three },
      { name: 'B', spots: [...three].reverse() },
    ],
    [null],
    spot(0),
  );
  const pose = () => [...(board.probe(null).spots ?? [])];
  try {
    show.sync(0);
    looks.select(0);
    show.sync(2000);
    pose();
    const picked: { at: number; voices: ReturnType<typeof board.voices> }[] = [];
    for (let i = 1; i <= 6; i++) {
      show.sync(2000 + 100 * i);
      const before = pose();
      picked.push({ at: show.now, voices: board.voices().filter((v) => v.state === 'live') });
      looks.select(i % 2);
      pose().forEach((x, k) => {
        expect(x).toBeCloseTo(before[k] as number, 5);
      });
    }
    for (let at = 2650; at <= 3600; at += 50) {
      show.sync(at);
      pose();
      for (const p of picked)
        for (const v of p.voices) expect(v.state).toBe(at < p.at + FADE ? 'fading' : 'done');
    }
    expect(warn).not.toHaveBeenCalled();
    show.seek(2350);
    pose();
    expect(picked[0]?.voices.every((v) => v.state === 'fading')).toBe(true);
    expect(picked[5]?.voices.every((v) => v.state === 'done')).toBe(false);
  } finally {
    warn.mockRestore();
    board.close();
  }
});

it('stays black when Blackout is pressed again', () => {
  const show = transport({ history: { ms: 8 * HOLD, tape: createHistory } });
  const board = mix<null, { master: number[] }>(kit({ master: color(multiply()) }), {
    transport: show,
    name: 'light board blackout',
  });
  const dark = keys<null, { master: number[] }>(0, [{ at: 0, delta: { master: [0, 0, 0, 1] } }]);
  const looks = playLooks(board, [{ name: 'Blackout', spots: [], blackout: true }], [null], dark);
  const lit = () => layHex([board.probe(null).master ?? [0, 0, 0, 0]], 0xffffff);
  try {
    show.sync(0);
    looks.select(0);
    show.sync(1000);
    expect(lit()).toBe(0);
    looks.select(0);
    for (let at = 1000; at <= 2000; at += 50) {
      show.sync(at);
      expect(lit()).toBe(0);
    }
    show.seek(1450);
    expect(lit()).toBe(0);
  } finally {
    board.close();
  }
});

it('keeps an automatic spot sweeping from where it is while a new look takes over', () => {
  const show = transport({ history: { ms: 8 * HOLD, tape: createHistory } });
  // A spot that adds its place across the stage, 0 to 1, by its weight.
  const board = mix<null, { at: number; lit: number }>(kit({ at: sum(), lit: sum() }), {
    transport: show,
    name: 'light board sweep',
  });
  const sweep = patch<null, { at: number; lit: number }>(5000, (phase) => ({ at: phase, lit: 1 }), {
    writes: ['at', 'lit'],
  });
  const none = patch<null, { at: number; lit: number }>(0, () => ({}), { writes: [] });
  const looks = playLooks(
    board,
    [
      { name: 'Cool', spots: [sweep] },
      { name: 'Blackout', spots: [], blackout: true },
    ],
    [null],
    none,
  );
  const place = () => {
    const { at, lit } = board.probe(null);
    return { x: at / lit, lit };
  };
  try {
    show.sync(0);
    looks.run();
    show.sync(500);
    const before = place();
    looks.select(1);
    expect(place()).toEqual(before);
    show.sync(800);
    const later = place();
    expect(later.x).toBeCloseTo(before.x + 300 / 5000);
    expect(later.lit).toBeCloseTo(before.lit * (1 - 300 / FADE));
    show.seek(400);
    board.probe(null);
    expect(looks.read()).toEqual({ selected: 0, running: true });
    expect(place().x).toBeCloseTo(400 / 5000);
  } finally {
    board.close();
  }
});

it('plays an unlit look before returning to the first look', () => {
  const { board, looks, sync } = setup(true);
  try {
    looks.select(3);
    looks.run();
    expect(looks.read().selected).toBe(4);
    sync(HOLD + 50);
    expect(looks.read().selected).toBe(0);
  } finally {
    board.close();
  }
});

it('plays repeated looks without cueing or adding tape entries from read()', () => {
  const { board, show, looks, sync } = setup();
  try {
    looks.run();
    const voices = board.voices();
    const depth = show.tape?.undoDepth();
    for (const [time, selected] of [
      [HOLD, 1],
      [2 * HOLD, 2],
      [3 * HOLD, 3],
      [4 * HOLD, 0],
      [5 * HOLD, 1],
    ]) {
      sync(time as number);
      expect(looks.read()).toEqual({ selected, running: true });
      expect(show.tape?.undoDepth()).toBe(depth);
      expect(board.voices()).toEqual(voices);
    }
  } finally {
    board.close();
  }
});

it('fades a rising automatic spot from its current weight when Blackout takes over', () => {
  const { board, show, looks, sync } = setup();
  try {
    looks.run();
    sync(HOLD + 100);
    const spot = board.voices()[3];
    const before = spot?.weightOf(null) ?? 0;
    expect(before).toBeCloseTo(100 / FADE);
    looks.select(3);
    // Cool's spot and gel, on their way out with Warm's.
    const left = board.voices().filter((v) => v.state === 'fading');
    expect(left).toHaveLength(5);
    sync(HOLD + 100);
    const cool = left.find((v) => Math.abs(v.weightOf(null) - before) < 1e-9);
    expect(cool).toBeDefined();
    sync(HOLD + 350);
    expect(cool?.weightOf(null)).toBeCloseTo(before * (1 - 250 / FADE));
    sync(HOLD + 100 + FADE);
    expect(cool?.state).toBe('done');
    expect(spot?.state).toBe('done');
    show.seek(HOLD + 50);
    board.probe(null);
    expect(spot?.rate).toBe(1);
    expect(spot?.weightOf(null)).toBeCloseTo(50 / FADE);
  } finally {
    board.close();
  }
});
