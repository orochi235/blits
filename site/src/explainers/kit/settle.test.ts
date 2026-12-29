import { kit, last, type Mix, mul, patch, watched } from '@msb235/blits';
import { describe, expect, it } from 'vitest';
import { Player } from './player';
import type { Scene } from './scene';
import { Settle } from './settle';
import { SETTLE } from './settle-ms';

describe('settling an explainer frame', () => {
  it.each([
    [0.06, 0.5, 0.53, 0.765 ** 2],
    [0, 1, 0.5, 0.25],
  ])('settles roles and independent factors at gain %s and weight %s', (x, weight, role, apart) => {
    type Pose = { x: number };
    const quiet = patch<string, Pose>(0, () => ({ x }), { writes: ['x'] });
    let main: Mix<string, Pose> | undefined;
    const scene: Scene<string, Pose, null> = {
      kit: kit({ x: mul() }),
      attach: (mix) => {
        main = mix;
        return { close() {} };
      },
      subjects: () => ['role', 'apart'],
      voices: () =>
        ['role', 'apart'].flatMap((subject) =>
          ['a', 'b'].map((name) => ({
            name: subject + name,
            color: 'v1',
            spec: {
              patch: quiet,
              role: subject === 'role' ? subject : undefined,
              subjects: [subject],
              weight,
            },
          })),
        ),
      ledger: { subject: () => 'apart', channels: ['x'] },
      record: ({ poses }) => poses.map((pose) => pose.x),
    };
    const player = new Player(scene, null, { name: 'settle-mul', duration: 500 });
    try {
      player.seek(200);
      const frame = player.seek(100).frame;
      const half = player.settled(frame, 0.5);
      expect(main?.gain).toBe(0.5);
      player.atPlayedGain(() => expect(main?.gain).toBe(1));
      expect(main?.gain).toBe(0.5);
      expect(half.poses[0]?.x).toBeCloseTo(role, 9);
      expect(half.poses[1]?.x).toBeCloseTo(apart, 9);
      expect(half.alone.reduce((product, solo) => product * (solo.x ?? 1), 1)).toBeCloseTo(
        apart,
        9,
      );
      expect(half.played).toEqual(frame.poses);
      expect(half.history).toEqual(frame.history);
    } finally {
      player.close();
    }
  });

  it('drops a rest-less contribution below its effective off weight', () => {
    type Pose = { tag?: string };
    const scene: Scene<string, Pose, null> = {
      kit: kit<Pose>({ tag: last<string>() }),
      subjects: () => ['lamp'],
      options: () => ({ band: { on: 0.4, off: 0.25 } }),
      voices: () => [
        {
          name: 'tag',
          color: 'v1',
          spec: {
            patch: patch<string, Pose>(0, () => ({ tag: 'on' }), { writes: ['tag'] }),
            weight: 0.45,
          },
        },
      ],
      events: () => [
        {
          at: 70,
          afterSync: true,
          run: (_mix, handles) => {
            const handle = handles[0];
            if (handle) handle.weight = 0.3;
          },
        },
      ],
      ledger: { subject: () => 'lamp', channels: ['tag'] },
    };
    const player = new Player(scene, null, { name: 'settle-band', duration: 500 });
    try {
      const frame = player.seek(100).frame;
      expect(frame.poses[0]?.tag).toBe('on');
      const half = player.settled(frame, 0.5);
      expect(half.poses[0]?.tag).toBeUndefined();
      expect(half.alone[0]?.tag).toBeUndefined();
      const continued = player.seek(150).frame;
      expect(continued.poses[0]?.tag).toBe('on');
      expect(continued.alone[0]?.tag).toBe('on');
    } finally {
      player.close();
    }
  });

  it('keeps syncing a held fade after a seek and resumes from the last host frame', () => {
    const s = new Settle('settle-hold', 0);
    try {
      s.go(true);
      s.at(0);
      s.at(SETTLE / 2);
      const hold = watched()
        .entries()
        .find((e) => e.name === 'settle-hold')
        ?.hold();
      if (!hold) throw new Error('missing settle debugger entry');
      const mid = s.shown;
      expect(s.still).toBe(false);
      expect(s.at(10 * SETTLE)).toBeCloseTo(mid);
      hold.seek(SETTLE / 4);
      const sought = s.at(11 * SETTLE);
      expect(sought).toBeGreaterThan(mid);
      expect(s.still).toBe(false);
      hold.rate = 1;
      expect(s.at(11 * SETTLE + 10)).toBeLessThan(sought);
      expect(s.shown).toBeGreaterThan(mid);
      hold.free();
    } finally {
      s.close();
    }
  });

  it('shows where a debugger seeks a settle at rest, and plays on from there', () => {
    const s = new Settle('settle-seek', 0);
    s.go(true);
    for (let t = 0; t <= 2 * SETTLE; t += 50) s.at(t);
    expect(s.still).toBe(true);
    expect(s.shown).toBe(0);
    let heard = 0;
    const stop = s.onMoved(() => heard++);
    // Halfway down the fade, which ran from 0 to SETTLE.
    s.mix.seek(SETTLE / 2);
    expect(heard).toBeGreaterThan(0);
    const mid = s.shown;
    expect(mid).toBeGreaterThan(0);
    expect(mid).toBeLessThan(1);
    // Long after, the first frame plays on from the seek rather than counting the time between.
    expect(s.at(10 * SETTLE)).toBeCloseTo(mid, 6);
    expect(s.at(10 * SETTLE + 50)).toBeLessThan(mid);
    stop();
    s.close();
  });
});
