import { kit, type Mix, patch, sum, watched } from '@msb235/blits';
import { describe, expect, it } from 'vitest';
import { Player } from './player';
import { Playhead } from './playhead';
import { FRAME, type Frame, type Scene } from './scene';

type Pose = { x: number };

const sceneWith = (
  attach?: Scene<string, Pose, object>['attach'],
): Scene<string, Pose, object> => ({
  kit: kit<Pose>({ x: sum() }),
  subjects: () => ['s'],
  voices: () => [
    {
      name: 'rise',
      color: 'v1',
      spec: { patch: patch(500, (p) => ({ x: p }), { writes: ['x'] }), subjects: ['s'] },
    },
  ],
  attach,
});

const mixOf = (p: Player<string, Pose, object>) =>
  (p as unknown as { main: { mix: Mix<string, Pose> } }).main.mix;

describe('where an explainer run stands', () => {
  it('resumes a replacement player at the returning playhead and debugger rate', () => {
    const p = new Player(sceneWith(), {}, { name: 'before-edit', duration: 1000 });
    const replacement = new Player(sceneWith(), {}, { name: 'after-edit', duration: 1000 });
    try {
      const head = new Playhead(p, 1000);
      head.sync(0, 'boomerang');
      mixOf(p).rate = 2;
      head.sync(600, 'boomerang');
      expect(head.t).toBeCloseTo(800);
      const next = new Playhead(replacement, 1000);
      next.resume(head.position());
      expect(next.t).toBeCloseTo(800);
      expect(replacement.rate).toBe(-2);
      next.sync(610, 'boomerang');
      next.sync(660, 'boomerang');
      expect(next.t).toBeCloseTo(700);
      next.sync(1060, 'boomerang');
      expect(replacement.rate).toBe(2);
    } finally {
      p.close();
      replacement.close();
    }
  });

  it('plays on by the whole time between frames, and not the time it was paused', () => {
    const p = new Player(sceneWith(), {}, { name: 'playhead-sync', duration: 2000 });
    const head = new Playhead(p, 2000);
    head.sync(1000, 'loop');
    head.sync(1250, 'loop');
    expect(head.t).toBeCloseTo(250);
    head.pause();
    head.sync(9000, 'loop');
    expect(head.t).toBeCloseTo(250);
    head.sync(9100, 'loop');
    expect(head.t).toBeCloseTo(350);
    p.close();
  });

  it('uses each browser frame timestamp and the rate of the mix it draws', () => {
    const p = new Player(sceneWith(), {}, { name: 'playhead-clock', duration: 2000 });
    const head = new Playhead(p, 2000);
    try {
      const m = mixOf(p);
      head.sync(423.5, 'once');
      expect(m.timestamp).toBe(423.5);
      head.sync(442.75, 'once');
      expect(m.timestamp).toBe(442.75);
      expect(head.t).toBeCloseTo(19.25);
      m.rate = 2;
      head.sync(461, 'once');
      expect(m.timestamp).toBe(461);
      expect(head.t).toBeCloseTo(55.75);
      head.pause();
      head.sync(927, 'once');
      expect(m.timestamp).toBe(927);
      expect(head.t).toBeCloseTo(55.75);
    } finally {
      p.close();
    }
  });

  it('shows the real hidden gap and resumes a scene that rebases at its end', () => {
    const hiding: Scene<string, Pose, object> = {
      ...sceneWith(),
      syncing: (t) => t < 200 || t >= 400,
      events: () => [{ at: 400, run: (m) => m.rebase(), replays: true }],
    };
    const p = new Player(hiding, {}, { name: 'playhead-hidden-clock', duration: 1000 });
    const head = new Playhead(p, 1000);
    try {
      const m = mixOf(p);
      head.sync(1000, 'once');
      head.sync(1100, 'once');
      const before = m.now;
      expect(head.sync(1250, 'once').frame.hidden).toBe(true);
      expect(m.timestamp).toBe(1100);
      head.pause();
      expect(head.sync(3250, 'once').frame.hidden).toBe(true);
      expect(head.t).toBeCloseTo(250);
      expect(head.sync(3400, 'once').frame.hidden).toBe(false);
      expect(head.t).toBeCloseTo(400);
      expect(m.now).toBeCloseTo(before);
      head.sync(3450, 'once');
      expect(head.t).toBeCloseTo(450);
      expect(m.timestamp).toBe(3450);
    } finally {
      p.close();
    }
  });

  it('follows a debugger hold and seek inside a simulated gap', () => {
    const hiding: Scene<string, Pose, object> = {
      ...sceneWith(),
      syncing: (t) => t < 200 || t >= 400,
    };
    const p = new Player(hiding, {}, { name: 'playhead-hidden-hold', duration: 1000 });
    const head = new Playhead(p, 1000);
    try {
      const m = mixOf(p);
      head.sync(1000, 'once');
      const visible = head.sync(1100, 'once');
      expect(head.sync(1250, 'once').frame.hidden).toBe(true);
      const hold = watched()
        .entries()
        .find((entry) => entry.name === 'playhead-hidden-hold')
        ?.hold();
      expect(hold).toBeDefined();
      head.sync(1300, 'once');
      expect(head.t).toBeCloseTo(100);
      head.sync(1350, 'once');
      expect(head.t).toBeCloseTo(100);
      hold?.seek(visible.frame.now - 50);
      head.sync(1400, 'once');
      expect(head.t).toBeCloseTo(50);
      hold?.free();
      expect(m.now).toBeLessThan(visible.frame.now);
    } finally {
      p.close();
    }
  });

  it.each(['once', 'loop', 'boomerang'] as const)(
    'stamps each frame with the time of its newest sample, on a run played %s',
    (repeat) => {
      const recorded: Scene<string, Pose, object> = {
        ...sceneWith(),
        record: ({ poses }) => [poses[0]?.x ?? 0],
        syncing: (t) => t < 200 || t >= 300,
      };
      const p = new Player(recorded, {}, { name: 'playhead-exact', duration: 600 });
      const head = new Playhead(p, 600);
      try {
        for (let now = 1000; now < 2500; now += 13) {
          const f = head.sync(now, repeat).frame;
          expect(f.t).toBe(head.t);
          if (!f.hidden && f.t < 600) expect(f.history.at(-1)?.t).toBeCloseTo(f.t);
        }
        for (const t of [123.4, 456.7]) {
          for (const f of [head.seek(t), head.setVoiceEnabled('rise', false)]) {
            expect(f.t).toBe(t);
            expect(f.history.at(-1)?.t).toBeCloseTo(t);
          }
        }
      } finally {
        p.close();
      }
    },
  );

  it('holds a time past a shortened run at its end', () => {
    const p = new Player(sceneWith(), {}, { name: 'playhead-clamp', duration: 1000 });
    const head = new Playhead(p, 1000);
    head.seek(1500);
    expect(head.t).toBe(1000);
    p.close();
  });

  it('plays a single run until the mix reaches the end it announced', () => {
    const duration = 1010;
    const p = new Player(sceneWith(), {}, { name: 'playhead-end', duration });
    const head = new Playhead(p, duration);
    const m = mixOf(p);
    head.sync(0, 'once');
    const end = m
      .marks(Number.NEGATIVE_INFINITY, Number.POSITIVE_INFINITY)
      .find((k) => k.voice === undefined && k.name === 'end');
    expect(end).toBeDefined();
    let ended = false;
    for (let now = FRAME; !ended; now += FRAME) ended = head.sync(now, 'once').ended;
    expect(head.t).toBe(duration);
    expect(m.timestamp).toBeGreaterThanOrEqual((end?.timestamp ?? Number.POSITIVE_INFINITY) - 1e-6);
    p.close();
  });

  it('keeps a loop at its end until time passes', () => {
    const p = new Player(sceneWith(), {}, { name: 'playhead-loop-resume', duration: 1000 });
    const head = new Playhead(p, 1000);
    head.seek(1000);
    head.sync(5000, 'loop');
    expect(head.t).toBe(1000);
    head.sync(5020, 'loop');
    expect(head.t).toBeCloseTo(20);
    p.close();
  });

  it.each(['loop', 'boomerang'] as const)('plays the final frame before a %s turns', (repeat) => {
    let ends = 0;
    const p = new Player(
      { ...sceneWith(), events: () => [{ at: 1000, run: () => ends++ }] },
      {},
      { name: 'playhead-wrap-end', duration: 1000 },
    );
    const head = new Playhead(p, 1000);
    head.seek(980);
    head.sync(980, repeat);
    head.sync(1020, repeat);
    expect(ends).toBe(1);
    p.close();
  });

  it("plays a boomerang's way back on the mix's rate, then forward again from the start", () => {
    const p = new Player(sceneWith(), {}, { name: 'playhead-way-back', duration: 1000 });
    const head = new Playhead(p, 1000);
    try {
      const m = mixOf(p);
      for (let now = 0; now <= 1000; now += FRAME) head.sync(now, 'boomerang');
      // It turns at 1000, so the next frame is already on the way back.
      head.sync(1100, 'boomerang');
      expect(m.rate).toBe(-1);
      expect(head.t).toBeCloseTo(900, 0);
      head.sync(1300, 'boomerang');
      expect(head.t).toBeCloseTo(700, 0);
      // A debugger's rate reaches the way back.
      m.rate = -2;
      head.sync(1400, 'boomerang');
      expect(head.t).toBeCloseTo(500, 0);
      // It reaches the start at 1650, and plays forward from there.
      head.sync(1700, 'boomerang');
      expect(head.t).toBeCloseTo(50, 0);
      expect(m.rate).toBe(1);
      head.sync(1800, 'boomerang');
      expect(head.t).toBeCloseTo(150, 0);
    } finally {
      p.close();
    }
  });

  describe('with a ledger, whose mixes share a transport', () => {
    const ledgered: Scene<string, Pose, object> = {
      ...sceneWith(),
      ledger: { subject: (s) => s[0] as string, channels: ['x'] },
    };

    it('turns a boomerang back at its end', () => {
      const p = new Player(ledgered, {}, { name: 'playhead-ledger-boomerang', duration: 400 });
      const head = new Playhead(p, 400);
      try {
        for (let now = 0; now <= 480; now += FRAME) head.sync(now, 'boomerang');
        expect(p.rate).toBe(-1);
        expect(head.t).toBeLessThan(400);
        expect(head.t).toBeGreaterThan(300);
      } finally {
        p.close();
      }
    });

    it("keeps a debugger's rate where a loop wraps to before it was set", () => {
      const p = new Player(ledgered, {}, { name: 'playhead-ledger-loop', duration: 400 });
      const head = new Playhead(p, 400);
      const { clock } = p as unknown as { clock: { rate: number } };
      try {
        let now = 0;
        for (; now < 200; now += FRAME) head.sync(now, 'loop');
        clock.rate = 2;
        const before = head.t;
        for (let i = 0; i < 10; i++, now += FRAME) head.sync(now, 'loop');
        expect(head.t).toBeLessThan(before);
        expect(p.rate).toBe(2);
      } finally {
        p.close();
      }
    });
  });

  it.each([
    ['alone', false],
    ['with a ledger', true],
  ])('replays no rate a debugger wrote in an earlier lap, %s', (_, ledger) => {
    const p = new Player<string, Pose, object>(
      {
        ...sceneWith(),
        ...(ledger
          ? { ledger: { subject: (s: string[]) => s[0] as string, channels: ['x'] as const } }
          : {}),
      },
      {},
      { name: 'playhead-lap-rate', duration: 400 },
    );
    const head = new Playhead(p, 400);
    const { clock } = p as unknown as { clock: { rate: number } };
    try {
      let now = 0;
      const to = (end: number) => {
        for (; now <= end; now += 10) head.sync(now, 'loop');
      };
      to(100);
      clock.rate = 2;
      to(200);
      clock.rate = 1;
      to(1200);
      // 300 at 200, so three laps and 100 ms on at 1200, all of them at 1.
      expect(p.rate).toBe(1);
      expect(head.t).toBeGreaterThan(50);
      expect(head.t).toBeLessThan(110);
    } finally {
      p.close();
    }
  });

  it('keeps once playback running when the debugger holds it before the end', () => {
    const p = new Player(sceneWith(), {}, { name: 'playhead-held-end', duration: 1000 });
    const head = new Playhead(p, 1000);
    head.seek(900);
    head.sync(900, 'once');
    const h = watched()
      .entries()
      .find((entry) => entry.name === 'playhead-held-end')
      ?.hold();
    expect(h).toBeDefined();
    expect(head.sync(1200, 'once').ended).toBe(false);
    expect(head.t).toBeLessThan(1000);
    h?.free();
    p.close();
  });

  it('clamps the slider when it follows a debugger past the end', () => {
    const p = new Player(sceneWith(), {}, { name: 'playhead-moved-clamp', duration: 1000 });
    const head = new Playhead(p, 1000);
    head.seek(100);
    const m = mixOf(p);
    m.seek(m.now + 1200);
    expect(head.moved()?.t).toBeGreaterThan(1000);
    expect(head.t).toBe(1000);
    p.close();
  });

  describe('with a voice switched off partway', () => {
    const switchable: Scene<string, Pose, object> = {
      ...sceneWith(),
      voices: () => [
        {
          name: 'steady',
          color: 'v1',
          spec: {
            patch: patch<string, Pose>(500, () => ({ x: 2 }), { writes: ['x'] }),
            loop: true,
          },
        },
      ],
      ledger: { subject: (s) => s[0] as string, channels: ['x'] },
    };
    /** Plays to 300 of 600 ms, where it switches the voice off. */
    const switched = (repeat: 'boomerang' | 'loop') => {
      const p = new Player(switchable, {}, { name: 'playhead-switch', duration: 600 });
      const head = new Playhead(p, 600);
      let now = 0;
      const to = (until: number) => {
        let f = head.sync(now, repeat).frame;
        while (now < until) {
          now += FRAME;
          f = head.sync(now, repeat).frame;
          const on = f.on[0];
          expect([f.poses[0]?.x, f.alone[0]?.x]).toEqual(on ? [2, 2] : [0, 0]);
        }
        return f.on[0];
      };
      expect(to(300)).toBe(true);
      expect(p.setVoiceEnabled('steady', false).on).toEqual([false]);
      return { p, head, to };
    };

    it.each(['boomerang', 'loop'] as const)(
      'has it on again before that point on a %s, and off past it',
      (repeat) => {
        const { p, to } = switched(repeat);
        try {
          expect(to(500)).toBe(false);
          expect(to(repeat === 'loop' ? 750 : 1050)).toBe(true);
          expect(to(repeat === 'loop' ? 1100 : 1650)).toBe(false);
        } finally {
          p.close();
        }
      },
    );

    it('has a scrub and a debugger go by the tape', () => {
      const { p, head } = switched('loop');
      try {
        expect(head.seek(100)).toMatchObject({ on: [true], poses: [{ x: 2 }] });
        expect(head.seek(400)).toMatchObject({ on: [false], poses: [{ x: 0 }] });
        const { clock } = p as unknown as { clock: Mix<string, Pose> };
        clock.seek(mixOf(p).now - 300);
        expect(head.moved()).toMatchObject({ on: [true], poses: [{ x: 2 }] });
        clock.seek(mixOf(p).now + 300);
        expect(head.moved()).toMatchObject({ on: [false], poses: [{ x: 0 }] });
      } finally {
        p.close();
      }
    });

    it('has a scrub ahead on the way back go by the tape', () => {
      const { p, head, to } = switched('boomerang');
      try {
        expect(to(1000)).toBe(true);
        expect(p.rate).toBe(-1);
        expect(head.seek(400)).toMatchObject({ on: [false], poses: [{ x: 0 }] });
        expect(head.t).toBeCloseTo(400);
      } finally {
        p.close();
      }
    });
  });

  describe.each([
    ['alone', false],
    ['with a ledger', true],
  ])('turning where a frame crosses the end of the run, %s', (_, ledger) => {
    const run = (duration: number, events?: Scene<string, Pose, object>['events']) => {
      const scene = {
        ...sceneWith(),
        events,
        ...(ledger
          ? { ledger: { subject: (s: string[]) => s[0] as string, channels: ['x'] } }
          : {}),
      } as Scene<string, Pose, object>;
      const p = new Player(scene, {}, { name: 'playhead-turn', duration });
      const { clock } = p as unknown as { clock: { rate: number } };
      return { p, clock, head: new Playhead(p, duration) };
    };

    it('plays the whole of a slow frame', () => {
      const { p, head } = run(5000);
      head.sync(0, 'loop');
      head.sync(100, 'loop');
      head.sync(1300, 'loop');
      expect(head.t).toBeCloseTo(1300);
      p.close();
    });

    it('carries what is left of the frame past a turn at either end, and past both', () => {
      const { p, head } = run(1000);
      head.sync(0, 'boomerang');
      head.sync(990, 'boomerang');
      head.sync(1017, 'boomerang');
      expect(head.t).toBeCloseTo(983);
      head.sync(1960, 'boomerang');
      expect(head.t).toBeCloseTo(40);
      head.sync(2060, 'boomerang');
      expect(head.t).toBeCloseTo(60);
      head.sync(2950, 'boomerang');
      // The end at 3000 and the start at 4000, in one frame.
      head.sync(4050, 'boomerang');
      expect(head.t).toBeCloseTo(50);
      expect(p.rate).toBe(1);
      // Five laps there and back, and 100 ms.
      head.sync(14150, 'boomerang');
      expect(head.t).toBeCloseTo(150);
      p.close();
    });

    it('wraps a loop from a frame long enough to have aged its opening out', () => {
      const { p, clock, head } = run(400);
      for (let now = 0; now <= 100; now += 10) head.sync(now, 'loop');
      clock.rate = 2;
      head.sync(240, 'loop');
      expect(head.t).toBeCloseTo(380);
      // 10 ms to the end, then 890 at rate 2: four laps and 180 ms.
      head.sync(1140, 'loop');
      expect(head.t).toBeCloseTo(180);
      expect(p.rate).toBe(2);
      p.close();
    });

    it.each(['loop', 'boomerang'] as const)(
      'runs an event at an end between two frames before a %s turns',
      (repeat) => {
        let ends = 0;
        const { p, head } = run(1010, () => [
          { at: 1010, run: (_m, _h, solo) => void (solo === undefined && ends++) },
        ]);
        head.sync(0, repeat);
        head.sync(995, repeat);
        head.sync(1012, repeat);
        expect(ends).toBe(1);
        expect(head.t).toBeCloseTo(repeat === 'loop' ? 2 : 1008);
        head.sync(1022, repeat);
        expect(head.t).toBeCloseTo(repeat === 'loop' ? 12 : 998);
        p.close();
      },
    );

    it('waits at an end between two frames until time passes', () => {
      const { p, head } = run(1010);
      head.seek(1010);
      head.sync(5000, 'loop');
      expect(head.t).toBe(1010);
      head.sync(5020, 'loop');
      expect(head.t).toBeCloseTo(20);
      p.close();
    });

    it('plays on from a scrub on the way back, at the rate the scrub leaves', () => {
      const { p, head } = run(1000);
      head.sync(0, 'boomerang');
      for (let now = 10; now <= 1300; now += 10) head.sync(now, 'boomerang');
      expect(head.t).toBeCloseTo(700);
      head.seek(400);
      head.sync(1310, 'boomerang');
      expect(head.t).toBeCloseTo(400);
      const way = Math.sign(p.rate);
      head.sync(1360, 'boomerang');
      expect(head.t).toBeCloseTo(400 + 50 * way);
      head.seek(800);
      head.sync(1370, 'boomerang');
      const after = Math.sign(p.rate);
      head.sync(1420, 'boomerang');
      expect(head.t).toBeCloseTo(800 + 50 * after);
      p.close();
    });

    it('holds a pose on the way back at rate 0, and goes the way the next rate says', () => {
      const { p, clock, head } = run(1000);
      head.sync(0, 'boomerang');
      head.sync(1300, 'boomerang');
      expect(head.t).toBeCloseTo(700);
      clock.rate = 0;
      head.sync(1400, 'boomerang');
      head.sync(1500, 'boomerang');
      expect(head.t).toBeCloseTo(700);
      expect(p.rate).toBe(0);
      clock.rate = -1;
      head.sync(1600, 'boomerang');
      expect(head.t).toBeCloseTo(600);
      clock.rate = 0;
      head.sync(1700, 'boomerang');
      clock.rate = 1;
      head.sync(1800, 'boomerang');
      expect(head.t).toBeCloseTo(700);
      p.close();
    });

    it.each([990, 1300])('stays where a debugger holds it at %s, and goes on from there', (at) => {
      const { p, head } = run(1000);
      head.sync(0, 'boomerang');
      head.sync(at, 'boomerang');
      const held = head.t;
      const way = Math.sign(p.rate);
      const h = watched()
        .entries()
        .find((entry) => entry.name === 'playhead-turn')
        ?.hold();
      let now = at;
      for (; now < at + 1500; now += 20) head.sync(now, 'boomerang');
      expect(head.t).toBeCloseTo(held);
      h?.free();
      head.sync(now, 'boomerang');
      head.sync(now + 5, 'boomerang');
      expect(head.t).toBeCloseTo(held + 5 * way);
      p.close();
    });

    it('plays forward from where it stands once asked to stop turning back', () => {
      const { p, head } = run(1000);
      head.sync(0, 'boomerang');
      head.sync(1300, 'boomerang');
      head.sync(1400, 'loop');
      expect(head.t).toBeCloseTo(800);
      p.close();
    });
  });

  describe('reading back what a frame came from', () => {
    const DURATION = 1000;
    const counting: Scene<string, Pose, object> = {
      ...sceneWith(),
      voices: () => [
        {
          name: 'count',
          color: 'v1',
          spec: {
            patch: patch<string, Pose>(DURATION, (p) => ({ x: p * DURATION }), { writes: ['x'] }),
            loop: true,
          },
        },
      ],
    };
    /** What `f` came from 100 ms and 50 ms before it. */
    const before = (f: Frame<string, Pose>) =>
      [100, 50].map((ms) => {
        const x = f.past(ms)?.[0]?.x;
        return x === undefined ? undefined : Math.round(x);
      });
    const playing = (name: string) => {
      const p = new Player(counting, {}, { name, duration: DURATION });
      const head = new Playhead(p, DURATION);
      return { p, head };
    };

    it('goes by the way the mix plays, and stops at the ends of the run', () => {
      const { p, head } = playing('playhead-past');
      try {
        const at = (now: number) => before(head.sync(now, 'boomerang').frame);
        expect(at(0)).toEqual([undefined, undefined]);
        expect(at(70)).toEqual([undefined, 20]);
        expect(at(500)).toEqual([400, 450]);
        // It turns at the end, and comes back from there.
        at(1000);
        expect(p.rate).toBe(-1);
        // At 970 and then 930 on the way back, it came from past the end until 50 ms is within the run.
        expect(at(1030)).toEqual([undefined, undefined]);
        expect(at(1070)).toEqual([undefined, 980]);
        const back = head.sync(1500, 'boomerang').frame;
        expect(before(back)).toEqual([Math.round(back.t) + 100, Math.round(back.t) + 50]);
      } finally {
        p.close();
      }
    });

    it('reads a scrub, a voice sought on its handle, and a mix at rate 0', () => {
      const { p, head } = playing('playhead-past-moved');
      try {
        expect(before(head.seek(600))).toEqual([500, 550]);
        const f = head.seek(300);
        expect(before(f)).toEqual([200, 250]);
        f.handles[0]?.seek(800);
        expect(before(head.seek(375))).toEqual([275, 825]);
        mixOf(p).rate = 0;
        head.sync(0, 'boomerang');
        expect(before(head.sync(100, 'boomerang').frame)).toEqual([275, 825]);
      } finally {
        p.close();
      }
    });
  });

  it('hushes the scene when it pauses', () => {
    const heard: boolean[] = [];
    const p = new Player(
      sceneWith(() => ({ moving: (on) => heard.push(on), close: () => undefined })),
      {},
      { name: 'playhead-hush', duration: 1000 },
    );
    const head = new Playhead(p, 1000);
    head.sync(0, 'loop');
    head.sync(100, 'loop');
    expect(heard.at(-1)).toBe(true);
    head.pause();
    expect(heard.at(-1)).toBe(false);
    p.close();
  });
});
