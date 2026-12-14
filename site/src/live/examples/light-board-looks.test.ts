import { keys, kit, mix, sum, transport } from '@msb235/blits';
import { createHistory } from '@weasel-js/history';
import { expect, it } from 'vitest';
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
    expect(board.voices().length).toBeLessThanOrEqual(SPOT_LAYERS + 3);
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
    const warm = board.voices().slice(0, 2);
    looks.select(2);
    expect(warm.map((v) => v.state)).toEqual(['fading', 'fading']);
    sync(1050);
    expect(warm.every((v) => v.state === 'fading')).toBe(true);
  } finally {
    board.close();
  }
});

it('keeps the rest of an old look fading when one spot is enough', () => {
  const { board, looks, sync } = setup();
  try {
    looks.select(2);
    sync(1000);
    const chase = board.voices().slice(0, 3);
    looks.select(0);
    sync(1050);
    looks.select(1);
    sync(1100);
    looks.select(1);
    expect(chase.map((v) => v.state)).toEqual(['done', 'fading', 'fading']);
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
    sync(HOLD + 350);
    expect(spot?.weightOf(null)).toBeCloseTo(before * (1 - 250 / FADE));
    sync(HOLD + 100 + FADE);
    expect(spot?.state).toBe('done');
    show.seek(HOLD + 50);
    board.probe(null);
    expect(spot?.rate).toBe(1);
    expect(spot?.weightOf(null)).toBeCloseTo(50 / FADE);
  } finally {
    board.close();
  }
});
