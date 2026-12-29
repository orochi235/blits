import { color, kit, last, type Mix, patch, sum, watched } from '@msb235/blits';
import { describe, expect, it } from 'vitest';
import { coursesOver, scenePair, tracksOf } from './courses';
import { inert } from './inert';
import { Player } from './player';
import { FRAME, type Scene } from './scene';

type Pose = { x: number };
const scene: Scene<string, Pose, object> = {
  kit: kit<Pose>({ x: sum() }),
  subjects: () => ['s'],
  voices: () => [
    {
      name: 'rise',
      color: 'v1',
      spec: { patch: patch(500, (p) => ({ x: p }), { writes: ['x'] }), subjects: ['s'] },
    },
  ],
};

const mixOf = (p: Player<string, Pose, object>) =>
  (p as unknown as { main: { mix: Mix<string, Pose> } }).main.mix;

/** Each `end` the host announced, as mix time. */
function ends(p: Player<string, Pose, object>): number[] {
  const m = mixOf(p);
  return m
    .marks(Number.NEGATIVE_INFINITY, Number.POSITIVE_INFINITY)
    .filter((k) => k.voice === undefined && k.name === 'end')
    .map((k) => m.now + (k.timestamp - m.timestamp));
}

describe('the explainer player', () => {
  it('uses the declared voice name in the main and solo mixes', () => {
    const named: Scene<string, Pose, object> = {
      ...scene,
      voices: () =>
        scene.voices({}).map((voice) => {
          const spec = { ...voice.spec, name: 'other' };
          return { ...voice, spec };
        }),
      ledger: { subject: () => 's', channels: ['x'] },
    };
    const p = new Player(named, {}, { name: 'voice names', duration: 500 });
    try {
      p.at(100);
      const entries = watched()
        .entries()
        .filter((entry) => entry.name?.startsWith('voice names'));
      expect(
        entries.map((entry) => entry.mix.voices().map((voice) => entry.voice(voice)?.name)),
      ).toEqual([['rise'], ['rise']]);
    } finally {
      p.close();
    }
  });

  it('changes the ledger subject on the same held run', () => {
    const run: Scene<string, Pose, object> = {
      ...scene,
      subjects: () => ['s', 'other'],
      ledger: { subject: () => 's', channels: ['x'] },
    };
    const selected = {
      ...run,
      ledger: { ...run.ledger, subject: () => 'other', channels: ['x'] as const },
    };
    const original = coursesOver(run, {}, 500, 'tracks');
    const courses = coursesOver(run, {}, 500, 'tracks', (subjects) => subjects[1] as string);
    expect(courses).toEqual(coursesOver(selected, {}, 500, 'tracks'));
    expect(courses[0]?.values).not.toEqual(original[0]?.values);
    expect(courses[0]?.weights).toEqual(original[0]?.weights);
    const p = new Player(run, {}, { name: 'select ledger', duration: 500 });
    const fresh = new Player(selected, {}, { name: 'other ledger', duration: 500 });
    try {
      const frame = p.seek(150).frame;
      p.turn(0);
      const mix = mixOf(p);
      const { now, seq, rate } = mix;
      const other = p.setLedgerSubject(frame, 'other');
      const expected = fresh.seek(150).frame;
      expect(other.alone).toEqual(expected.alone);
      expect(other.weights).toEqual(expected.weights);
      expect(other.history).toBe(frame.history);
      expect(mixOf(p)).toBe(mix);
      expect(mix).toMatchObject({ now, seq, rate });
      expect(p.seek(50).frame.weights).toEqual(fresh.seek(50).frame.weights);
    } finally {
      p.close();
      fresh.close();
    }
  });

  it('ignores writes to the handle for an absent solo voice', () => {
    inert.weight = 1;
    inert.rate = 2;
    expect(inert.weight).toBe(0);
    expect(inert.rate).toBe(1);
  });

  it('releases the attachment and unlists its mix when setup fails', () => {
    let closed = 0;
    const broken: Scene<string, Pose, object> = {
      ...scene,
      attach: () => ({ close: () => closed++ }),
      events: () => {
        throw new Error('event setup failed');
      },
    };
    const name = 'broken-player';
    expect(() => new Player(broken, {}, { name, duration: 1000 })).toThrow('event setup failed');
    expect(closed).toBe(1);
    expect(
      watched()
        .entries()
        .some((entry) => entry.name === name),
    ).toBe(false);
  });

  it('unlists mixes and removes player listeners even if the attachment fails to close', () => {
    const broken: Scene<string, Pose, object> = {
      ...scene,
      attach: () => ({
        close() {
          throw new Error('attachment cleanup failed');
        },
      }),
      ledger: { subject: (s) => s[0] as string, channels: ['x'] },
    };
    const name = 'broken-close';
    const p = new Player(broken, {}, { name, duration: 1000 });
    p.at(0);
    let wakes = 0;
    p.onWoken(() => wakes++);
    expect(() => p.close()).toThrow('attachment cleanup failed');
    expect(
      watched()
        .entries()
        .some((entry) => entry.name?.startsWith(name)),
    ).toBe(false);
    const handle = p.at(0).handles[0];
    if (handle) handle.weight = 0.5;
    expect(wakes).toBe(0);
  });

  it('announces where the run ends once, and keeps it there through a replay', () => {
    const duration = 1000;
    const p = new Player(scene, {}, { name: 'player-end', duration });
    p.at(0);
    const [end] = ends(p);
    expect(ends(p)).toHaveLength(1);
    expect((end as number) - mixOf(p).now).toBeCloseTo(duration);
    for (const t of [duration, duration / 2, 0, duration, 300]) {
      p.at(t);
      expect(ends(p)).toHaveLength(1);
      expect(ends(p)[0]).toBeCloseTo(end as number);
    }
    p.at(duration);
    expect(mixOf(p).now).toBeCloseTo(end as number);
    p.close();
  });

  it('announces the end when an event is outside the run', () => {
    let runs = 0;
    const p = new Player(
      { ...scene, events: () => [{ at: 1011, run: () => runs++ }] },
      {},
      { name: 'end-before-event', duration: 1010 },
    );
    p.at(0);
    expect(ends(p)).toHaveLength(1);
    p.at(61 * FRAME);
    expect(runs).toBe(0);
    p.close();
  });

  it('announces nothing for a run nobody watches', () => {
    const p = new Player(scene, {}, { name: 'player-unlisted', duration: 1000, listed: false });
    p.at(1000);
    expect(ends(p)).toEqual([]);
  });

  it('keeps the ledger where a debugger ran the main mix back to, and seeks it back later', () => {
    const ledgered: Scene<string, Pose, object> = {
      ...scene,
      voices: () => [
        {
          name: 'rise',
          color: 'v1',
          spec: { patch: patch(500, (p) => ({ x: p }), { writes: ['x'] }), loop: true },
        },
      ],
      events: () => [{ at: 500, run: (m) => m.mute({ over: 300 }) }],
      ledger: { subject: (s) => s[0] as string, channels: ['x'] },
    };
    const duration = 1500;
    const p = new Player(ledgered, {}, { name: 'player-reverse', duration });
    const m = mixOf(p);
    const solo = (p as unknown as { solos: { mix: Mix<string, Pose> }[] }).solos[0]?.mix;
    // As the explainer plays: a frame at a time, out to the end and back, following the mix.
    let t = 0;
    let way = 1;
    const frame = () => {
      t += FRAME * way;
      if (t >= duration) {
        way = -1;
        t = 2 * duration - t;
      }
      t = p.at(Math.max(0, t)).t;
      expect(solo?.now).toBe(m.now);
    };
    for (let i = 0; i < 60; i++) frame();
    const clock = (p as unknown as { clock: { rate: number } }).clock;
    clock.rate = -1;
    for (let i = 0; i < 30; i++) frame();
    clock.rate = 1;
    for (let i = 0; i < 180; i++) frame();
    expect(way).toBe(-1);
    expect(m.now).toBeLessThan(500);
    p.close();
  });

  it('holds the main and every solo when the debugger holds one solo', () => {
    const p = new Player(
      { ...scene, ledger: { subject: (s) => s[0] as string, channels: ['x'] } },
      {},
      { name: 'player-shared-hold', duration: 1000 },
    );
    p.at(200);
    const name = 'player-shared-hold: rise alone';
    const h = watched()
      .entries()
      .find((entry) => entry.name === name)
      ?.hold();
    expect(h?.mixes).toHaveLength(2);
    const held = mixOf(p).now;
    p.at(300);
    expect(mixOf(p).now).toBe(held);
    h?.free();
    p.close();
  });

  it.each([0.5, 1.5])(
    'keeps the run on the mix clock where a debugger set its rate to %s for a while',
    (rate) => {
      const looped: Scene<string, Pose, object> = {
        ...scene,
        voices: () => [
          {
            name: 'rise',
            color: 'v1',
            spec: { patch: patch(500, (p) => ({ x: p }), { writes: ['x'] }), loop: true },
          },
        ],
      };
      const duration = 8000;
      const p = new Player(looped, {}, { name: `player-rate-${rate}`, duration });
      const m = mixOf(p);
      let t = 0;
      let way = 1;
      const frame = () => {
        t += FRAME * way;
        if (t >= duration) {
          way = -1;
          t = 2 * duration - t;
        }
        t = p.at(Math.max(0, t)).t;
      };
      for (let i = 0; i < 60; i++) frame();
      const lead = m.now - t;
      m.rate = rate;
      for (let i = 0; i < 150; i++) frame();
      expect(m.now - t - lead).toBeGreaterThanOrEqual(-1e-6);
      expect(m.now - t - lead).toBeLessThan(FRAME);
      m.rate = 1;
      // Out past the boomerang and back to the start, which seeks to the run's first frames.
      while (way === 1) frame();
      while (t > 0) frame();
      expect(m.now - t - lead).toBeLessThan(FRAME);
      p.close();
    },
  );

  it("plays back through a debugger's hold that sought back past where it was going", () => {
    const duration = 1000;
    const p = new Player(scene, {}, { name: 'player-held-back', duration });
    const m = mixOf(p);
    for (let t = 0; t <= 600; t += FRAME) p.at(t);
    const entry = watched()
      .entries()
      .find((e) => e.mix === (m as unknown));
    const h = (entry as NonNullable<typeof entry>).hold();
    h.step(30);
    p.at(500);
    h.seek(h.now - 300);
    expect(() => h.free()).not.toThrow();
    // The next frame follows the mix to where the hold's free left it, rather than moving it on.
    const now = m.now;
    p.at(450);
    expect(m.now).toBe(now);
    for (let t = 450; t > 0; t -= FRAME) p.at(t);
    expect(p.at(0).t).toBe(0);
    p.close();
  });
  it('stays where a debugger holds the mix while the explainer plays back', () => {
    const duration = 1000;
    const p = new Player(scene, {}, { name: 'player-held-reverse', duration });
    const m = mixOf(p);
    for (let t = 0; t <= 600; t += FRAME) p.at(t);
    const entry = watched()
      .entries()
      .find((e) => e.mix === (m as unknown));
    const h = (entry as NonNullable<typeof entry>).hold();
    const held = m.now;
    const shown = p.at(600).t;
    for (let t = 600; t > 300; t -= FRAME) expect(p.at(t).t).toBe(shown);
    expect(m.now).toBe(held);
    h.free();
    // Let go, the queued seek back lands and the player follows it there.
    const f = p.at(300);
    expect(f.t).toBeLessThan(shown);
    expect(m.now - held).toBeCloseTo(f.t - shown);
    for (let t = f.t; t > 0; t -= FRAME) p.at(t);
    expect(p.at(0).t).toBe(0);
    p.close();
  });

  it('runs an event on a frame boundary once', () => {
    let runs = 0;
    const counted: Scene<string, Pose, object> = {
      ...scene,
      events: () => [{ at: 2 * FRAME, run: () => runs++ }],
    };
    const p = new Player(counted, {}, { name: 'player-boundary', duration: 1000 });
    p.at(5 * FRAME);
    expect(runs).toBe(1);
    p.close();
  });

  it('runs an event a debugger sought past on the next frame played', () => {
    let runs = 0;
    const counted: Scene<string, Pose, object> = {
      ...scene,
      events: () => [{ at: 300, run: (_, __, solo) => solo === undefined && runs++ }],
    };
    const p = new Player(counted, {}, { name: 'player-sought-past', duration: 1000 });
    const m = mixOf(p);
    for (let t = 0; t <= 100; t += FRAME) p.at(t);
    m.seek(m.now + 400);
    const f = p.at(120);
    expect(f.t).toBeGreaterThan(300);
    expect(runs).toBe(0);
    p.at(f.t + FRAME);
    expect(runs).toBe(1);
    p.close();
  });

  it('rebases again when it plays across a hidden stretch after a seek back before it', () => {
    const hiding: Scene<string, Pose, object> = {
      ...scene,
      syncing: (t) => t < 200 || t >= 600,
      events: () => [{ at: 600, run: (m) => m.rebase(), replays: true }],
    };
    const p = new Player(hiding, {}, { name: 'player-rebase-replay', duration: 1000 });
    const m = mixOf(p);
    for (let t = 0; t <= 800; t += FRAME) p.at(t);
    p.at(800);
    const first = m.now;
    for (let t = 800; t >= 100; t -= FRAME) p.at(t);
    for (let t = 100; t <= 800; t += FRAME) p.at(t);
    expect(p.at(800).t).toBeCloseTo(800, -1);
    // The tape's `end` mark, made in the rebased frame, moves the clock its 2 ** -10 ms step.
    expect(m.now).toBeCloseTo(first, 2);
    p.close();
  });

  it('runs no event while a debugger holds the mix, and runs it once let go', () => {
    const at: number[] = [];
    const counted: Scene<string, Pose, object> = {
      ...scene,
      events: () => [{ at: 300, run: (m) => at.push(m.now) }],
    };
    const p = new Player(counted, {}, { name: 'player-held-event', duration: 1000 });
    const m = mixOf(p);
    for (let k = 0; k <= 12; k++) p.at(k * FRAME);
    const entry = watched()
      .entries()
      .find((e) => e.mix === (m as unknown));
    const h = (entry as NonNullable<typeof entry>).hold();
    p.at(13 * FRAME);
    // Stepped by the debugger to the frame before the event, it is still held there.
    h.step(5 * FRAME);
    for (let t = 17 * FRAME; t <= 400; t += FRAME) p.at(t);
    expect(at).toEqual([]);
    h.free();
    for (let t = 300; t <= 600; t += FRAME) p.at(t);
    expect(at).toHaveLength(1);
    expect(at[0] as number).toBeGreaterThanOrEqual(300 - FRAME);
    p.close();
  });

  it('announces the end only after the final event frame moves', () => {
    let runs = 0;
    const p = new Player(
      { ...scene, events: () => [{ at: 300, run: () => runs++ }] },
      {},
      { name: 'player-held-mark', duration: 1000 },
    );
    p.at(17 * FRAME);
    const h = watched()
      .entries()
      .find((entry) => entry.name === 'player-held-mark')
      ?.hold();
    expect(h).toBeDefined();
    p.at(18 * FRAME);
    expect(runs).toBe(0);
    expect(ends(p)).toHaveLength(0);
    h?.free();
    for (let k = 18; k <= 30; k++) p.at(k * FRAME);
    expect(runs).toBe(1);
    expect(ends(p)).toHaveLength(1);
    p.close();
  });

  it('leaves a frame it returned as it was when it plays on', () => {
    const traced: Scene<string, Pose, object> = {
      ...scene,
      record: ({ poses }) => [poses[0]?.x ?? 0],
      ledger: { subject: (s) => s[0] as string, channels: ['x'] },
    };
    const p = new Player(traced, {}, { name: 'player-kept-frame', duration: 1000 });
    const f = p.at(0);
    const kept = { pose: f.poses[0], alone: f.alone[0], history: f.history.length };
    p.at(300);
    expect(f.t).toBe(0);
    expect(f.poses[0]).toBe(kept.pose);
    expect(f.alone[0]).toBe(kept.alone);
    expect(f.history).toHaveLength(kept.history);
    p.close();
  });

  it('tells an attachment a step forward the explainer asked for as a jump is one', () => {
    const heard: boolean[] = [];
    const attached: Scene<string, Pose, object> = {
      ...scene,
      attach: () => ({ moving: (playing) => heard.push(playing), close() {} }),
    };
    const p = new Player(attached, {}, { name: 'player-jump', duration: 1000 });
    p.at(0, true);
    p.at(FRAME);
    p.at(2 * FRAME, true);
    expect(heard).toEqual([true, false, true]);
    p.close();
  });

  it('still hears debugger wakes when an attachment throws while moving', () => {
    const attached: Scene<string, Pose, object> = {
      ...scene,
      attach: () => ({
        moving(playing) {
          if (playing) throw new Error('cannot move');
        },
        close() {},
      }),
    };
    const p = new Player(attached, {}, { name: 'player-throwing-move', duration: 1000 });
    p.at(0);
    let wakes = 0;
    p.onWoken(() => wakes++);
    expect(() => p.at(FRAME, true)).toThrow('cannot move');
    mixOf(p).rate = 0;
    expect(wakes).toBe(1);
    p.close();
  });

  it("tells an attachment a debugger's seek is a jump", () => {
    const heard: boolean[] = [];
    const attached: Scene<string, Pose, object> = {
      ...scene,
      attach: () => ({ moving: (playing) => heard.push(playing), close() {} }),
    };
    const p = new Player(attached, {}, { name: 'player-sought-jump', duration: 1000 });
    for (let k = 0; k <= 12; k++) p.at(k * FRAME, true);
    heard.length = 0;
    const m = mixOf(p);
    m.seek(m.now - 100);
    p.at(13 * FRAME, true);
    expect(heard).toEqual([false]);
    heard.length = 0;
    m.seek(m.now + 100);
    expect(p.moved()).not.toBeNull();
    expect(heard).toEqual([false]);
    p.close();
  });

  it('tells an attachment the mix stopped at rate 0 and under a hold, and that it runs again', () => {
    const heard: boolean[] = [];
    const p = new Player(
      { ...scene, attach: () => ({ moving: (on) => heard.push(on), close: () => undefined }) },
      {},
      { name: 'player-freeze', duration: 5000 },
    );
    let now = 0;
    const play = () => {
      for (let i = 0; i < 3; i++) {
        now += 16;
        p.sync(now);
      }
      return heard.at(-1);
    };
    expect(play()).toBe(true);
    mixOf(p).rate = 0;
    expect(play()).toBe(false);
    mixOf(p).rate = 1;
    expect(play()).toBe(true);
    const hold = watched()
      .entries()
      .find((entry) => entry.name === 'player-freeze')
      ?.hold();
    expect(play()).toBe(false);
    hold?.free();
    expect(play()).toBe(true);
    p.close();
  });

  it("hears a debugger's seek and not its own", () => {
    const p = new Player(scene, {}, { name: 'player-on-sought', duration: 1000 });
    let heard = 0;
    const off = p.onSought(() => heard++);
    for (let k = 0; k <= 12; k++) p.at(k * FRAME, true);
    p.at(4 * FRAME);
    expect(heard).toBe(0);
    const m = mixOf(p);
    m.seek(m.now + 100);
    expect(heard).toBe(1);
    off();
    m.seek(m.now + 100);
    expect(heard).toBe(1);
    p.close();
  });

  it('traces each live frame at the time its poses were read', () => {
    const traced: Scene<string, Pose, object> = {
      ...scene,
      record: ({ poses }) => [poses[0]?.x ?? 0],
    };
    const p = new Player(traced, {}, { name: 'player-trace-live', duration: 1000 });
    // Off the 60 Hz grid, as a 40 Hz display or a dropped frame lands.
    let f = p.sync(1000).frame;
    for (let ms = 1025; ms <= 1275; ms += 25) f = p.sync(ms).frame;
    expect(f.t).toBe(275);
    expect(f.t).toBe(f.history.at(-1)?.t);
    const live = f.history.filter((h) => h.t > 0 && h.t < 500);
    expect(live.length).toBeGreaterThan(4);
    for (let i = 1; i < live.length; i++) {
      const [a, b] = [live[i - 1], live[i]] as const;
      expect(((b.values[0] ?? 0) - (a.values[0] ?? 0)) / (b.t - a.t)).toBeCloseTo(1 / 500, 6);
    }
    p.close();
  });

  it('shows the exact sample time after a fractional seek and reverse sync', () => {
    const traced: Scene<string, Pose, object> = {
      ...scene,
      record: ({ poses }) => [poses[0]?.x ?? 0],
    };
    const p = new Player(traced, {}, { name: 'player-trace-seek', duration: 1500 });
    try {
      const sought = p.seek(1116).frame;
      expect(sought.t).toBe(1116);
      expect(sought.t).toBe(sought.history.at(-1)?.t);
      p.turn(-1);
      const host = p.timestamp;
      p.reverse(host);
      const back = p.reverse(host + 25).frame;
      expect(back.t).toBeCloseTo(1091, 6);
      expect(back.t).toBe(back.history.at(-1)?.t);
    } finally {
      p.close();
    }
  });

  it('ends the trace at the frame a debugger moved the mix to', () => {
    const traced: Scene<string, Pose, object> = {
      ...scene,
      record: ({ poses }) => [poses[0]?.x ?? 0],
    };
    const p = new Player(traced, {}, { name: 'player-trace-follow', duration: 1000 });
    const m = mixOf(p);
    for (let k = 0; k <= 6; k++) p.at(k * FRAME);
    m.seek(m.now + 200);
    const f = p.at(7 * FRAME);
    expect(f.t).toBeGreaterThan(200);
    expect(f.history.at(-1)).toMatchObject({ t: f.t, values: [f.poses[0]?.x] });
    m.rate = 2;
    let g = f;
    for (let i = 0; i < 6; i++) g = p.at(g.t + FRAME);
    expect(g.history.at(-1)).toMatchObject({ t: g.t, values: [g.poses[0]?.x] });
    p.close();
  });

  it('redraws a debugger seek between frames with the same mix time', () => {
    const p = new Player(scene, {}, { name: 'player-same-time-seek', duration: 1000 });
    const m = mixOf(p);
    const first = p.at(100);
    const beforePause = m.seq;
    m.rate = 0;
    p.at(100 + FRAME);
    const handle = first.handles[0];
    if (handle) handle.weight = 0;
    p.at(100 + FRAME);
    m.seek({ frame: beforePause });
    expect(p.moved()?.poses[0]).toEqual(first.poses[0]);
    p.close();
  });

  it('reissues events and the end mark after a debugger branches before them', () => {
    let runs = 0;
    const p = new Player(
      { ...scene, events: () => [{ at: 300, run: () => runs++ }] },
      {},
      { name: 'player-event-branch', duration: 1000 },
    );
    p.at(100);
    const m = mixOf(p);
    const before = m.seq;
    p.at(500);
    expect(runs).toBe(1);
    expect(ends(p)).toHaveLength(1);
    m.seek({ frame: before });
    p.moved();
    const handle = p.at(100).handles[0];
    if (handle) handle.weight = 0.5;
    expect(ends(p)).toHaveLength(0);
    p.at(500);
    expect(runs).toBe(2);
    expect(ends(p)).toHaveLength(1);
    p.close();
  });

  it('shows the tab visible where a debugger moves the mix out of a hidden stretch', () => {
    const hiding: Scene<string, Pose, object> = {
      ...scene,
      syncing: (t) => t < 200 || t >= 400,
    };
    const p = new Player(hiding, {}, { name: 'player-hidden-follow', duration: 1000 });
    const m = mixOf(p);
    for (let k = 0; k <= 18; k++) p.at(k * FRAME);
    expect(p.at(18 * FRAME).hidden).toBe(true);
    m.seek(m.now - 100);
    const f = p.at(18 * FRAME);
    expect(f.t).toBeLessThan(200);
    expect(f.hidden).toBe(false);
    p.close();
  });

  it('follows a debugger moving the mix while paused on a hidden frame', () => {
    const hiding: Scene<string, Pose, object> = {
      ...scene,
      syncing: (t) => t < 200 || t >= 400,
    };
    const p = new Player(hiding, {}, { name: 'player-hidden-moved', duration: 1000 });
    const m = mixOf(p);
    for (let k = 0; k <= 18; k++) p.at(k * FRAME);
    expect(p.moved()).toBeNull();
    m.seek(m.now - 100);
    const f = p.moved();
    expect(f?.t).toBeLessThan(200);
    expect(f?.hidden).toBe(false);
    p.close();
  });

  it('retains the last visible pose when the debugger seeks into a hidden interval', () => {
    const hiding: Scene<string, Pose, object> = {
      ...scene,
      syncing: (t) => t < 200 || t >= 400,
    };
    const p = new Player(hiding, {}, { name: 'player-seek-inside-hidden', duration: 1000 });
    const last = p.at(11 * FRAME).poses[0];
    p.at(500);
    const m = mixOf(p);
    m.seek(m.now - 250);
    const f = p.moved();
    expect(f?.hidden).toBe(true);
    expect(f?.poses[0]).toEqual(last);
    p.close();
  });

  it('shows an empty pose for a subject scrubbed back to before it was first probed', () => {
    const late: Scene<string, Pose, object> = { ...scene, probing: (t) => t >= 500 };
    const p = new Player(late, {}, { name: 'player-probe-late', duration: 1000 });
    for (let k = 0; k <= 36; k++) p.at(k * FRAME);
    expect(p.at(600).poses[0]).toHaveProperty('x');
    expect(p.at(100).poses[0]).toEqual({});
    p.close();
  });

  it('counts the whole hidden stretch where it plays on from a seek back into it', () => {
    const hiding: Scene<string, Pose, object> = {
      ...scene,
      syncing: (t) => t < 200 || t >= 600,
    };
    const p = new Player(hiding, {}, { name: 'player-hidden-back', duration: 1000 });
    const m = mixOf(p);
    for (let k = 0; k <= 48; k++) p.at(k * FRAME);
    const first = m.now;
    p.at(24 * FRAME);
    for (let k = 25; k <= 48; k++) expect(p.at(k * FRAME).t).toBeCloseTo(k * FRAME);
    expect(m.now).toBeCloseTo(first, 3);
    p.close();
  });

  it('scrubs as far back as history still reaches', () => {
    const p = new Player(scene, {}, { name: 'player-scrub-expired', duration: 1000 });
    p.at(4000);
    const horizon = mixOf(p).horizon;
    const f = p.at(0);
    expect(f.now).toBeGreaterThanOrEqual(horizon);
    expect(f.t).toBeGreaterThan(0);
    p.close();
  });

  it('counts hidden time once after rewinding before the first sync', () => {
    const hiding: Scene<string, Pose, object> = { ...scene, syncing: (t) => t >= 600 };
    const p = new Player(hiding, {}, { name: 'player-first-hidden-rewind', duration: 1000 });
    const fresh = new Player(hiding, {}, { name: 'player-first-hidden-fresh', duration: 1000 });
    p.at(400);
    p.at(100);
    p.at(600);
    fresh.at(600);
    expect(mixOf(p).timestamp).toBeCloseTo(mixOf(fresh).timestamp);
    p.close();
    fresh.close();
  });

  it('scrubs back into hidden first frames and plays out of them as it first did', () => {
    const hiding: Scene<string, Pose, object> = { ...scene, syncing: (t) => t >= 100 };
    const p = new Player(hiding, {}, { name: 'player-hidden-start', duration: 1000 });
    const m = mixOf(p);
    for (let k = 0; k <= 18; k++) p.at(k * FRAME);
    const first = m.now;
    const f = p.at(0);
    expect(f.t).toBe(0);
    expect(f.hidden).toBe(true);
    expect(f.poses).toEqual([{}]);
    for (let k = 1; k <= 18; k++) expect(p.at(k * FRAME).t).toBeCloseTo(k * FRAME);
    expect(m.now).toBeCloseTo(first, 3);
    p.close();
  });

  it("draws a voice's channel on its track where the voice starts late", () => {
    type Late = { x?: number };
    const late: Scene<string, Late, object> = {
      kit: kit<Late>({ x: last<number>() }),
      subjects: () => ['s'],
      voices: () => [
        {
          name: 'late',
          color: 'v1',
          spec: {
            patch: patch(500, (p) => ({ x: p }), { writes: ['x'] }),
            subjects: ['s'],
            start: 300,
          },
        },
      ],
      ledger: { subject: (s) => s[0] as string, channels: ['x'] },
    };
    const [course] = coursesOver(late, {}, 1000, 'player-late-course');
    expect(course?.channel).toBe('x');
    expect(course?.values).toHaveLength(course?.at.length ?? -1);
  });

  it("lists each voice's solo mix by name beside the main mix, and takes them off as it closes", () => {
    const ledgered: Scene<string, Pose, object> = {
      ...scene,
      ledger: { subject: (s) => s[0] as string, channels: ['x'] },
    };
    const names = () =>
      watched()
        .entries()
        .map((e) => e.name);
    const p = new Player(ledgered, {}, { name: 'player-solos', duration: 1000 });
    expect(names()).toEqual(expect.arrayContaining(['player-solos', 'player-solos: rise alone']));
    p.close();
    expect(names()).not.toContain('player-solos: rise alone');
  });

  it('places the end mark where the run ends on the mix clock, through a rebase and a replay', () => {
    const rebased: Scene<string, Pose, object> = {
      ...scene,
      syncing: (t) => t < 200 || t >= 600,
      events: () => [{ at: 600, run: (m) => m.rebase(), replays: true }],
    };
    const duration = 1000;
    const p = new Player(rebased, {}, { name: 'player-end-rebase', duration });
    const m = mixOf(p);
    for (let k = 0; k <= 60; k++) p.at(k * FRAME);
    expect(ends(p)).toHaveLength(1);
    expect(ends(p)[0]).toBeCloseTo(m.now);
    for (let k = 60; k >= 6; k--) p.at(k * FRAME);
    for (let k = 6; k <= 60; k++) p.at(k * FRAME);
    expect(ends(p)).toHaveLength(1);
    expect(ends(p)[0]).toBeCloseTo(m.now);
    p.close();
  });
});

it('starts an after-sync event at its displayed frame on the main and solo mixes', () => {
  const at: number[] = [];
  const p = new Player(
    {
      ...scene,
      ledger: { subject: () => 's', channels: ['x'] },
      events: () => [{ at: 100, afterSync: true, run: (m) => at.push(m.now) }],
    },
    {},
    { name: 'player-post-sync-event', duration: 500 },
  );
  try {
    const start = p.at(0).now;
    const shown = p.at(100);
    expect(shown.now - start).toBeCloseTo(100);
    expect(at).toEqual([shown.now, shown.now]);
    p.at(50);
    p.at(100);
    expect(at).toEqual([shown.now, shown.now]);
  } finally {
    p.close();
  }
});

it.each([
  ['scrubbed', (p: Player<string, Pose, object>) => p.at(1000)],
  [
    'live',
    (p: Player<string, Pose, object>) => {
      p.sync(5000);
      return p.sync(6000).frame;
    },
  ],
])("gives a patch the explainer's time as its timestamp, %s", (_how, reach) => {
  const p = new Player(
    {
      ...scene,
      voices: () => [
        {
          name: 'clock',
          color: 'v1',
          spec: {
            patch: patch<string, Pose>(0, (_p, _s, { timestamp }) => ({ x: timestamp }), {
              writes: ['x'],
            }),
          },
        },
      ],
    },
    {},
    { name: 'player-timestamp', duration: 2000 },
  );
  try {
    expect(p.at(0).poses[0]?.x).toBe(0);
    expect(reach(p).poses[0]?.x).toBeCloseTo(1000);
    expect(p.at(0).poses[0]?.x).toBe(0);
  } finally {
    p.close();
  }
});

it('switches a live voice and its ledger mix without replacing the other handles', () => {
  const p = new Player(
    {
      ...scene,
      ledger: { subject: () => 's', channels: ['x'] },
      voices: () => [
        ...scene.voices({}),
        {
          name: 'constant',
          color: 'v2',
          spec: {
            patch: patch<string, Pose>(500, () => ({ x: 2 }), { writes: ['x'] }),
            loop: true,
          },
        },
      ],
    },
    {},
    { name: 'player-live-toggle', duration: 1000 },
  );
  try {
    const initial = p.at(200);
    const other = initial.handles[0];
    if (!other) throw new Error('missing second voice');
    other.rate = 0.5;
    const muted = p.setVoiceEnabled('constant', false);
    expect(muted.handles).toEqual(initial.handles);
    expect(muted.handles[0]?.rate).toBe(0.5);
    expect(muted.alone[1]?.x).toBe(0);
    expect(muted.now).toBe(initial.now);
    expect(muted.on).toEqual([true, false]);
    // The switch is on the tape: gone before it was made, and made again past it.
    expect(p.at(100)).toMatchObject({ on: [true, true], alone: [{}, { x: 2 }] });
    expect(p.at(250)).toMatchObject({ on: [true, false], alone: [{}, { x: 0 }] });
    const unmuted = p.setVoiceEnabled('constant', true);
    expect(unmuted.handles[1]).toBe(initial.handles[1]);
    expect(unmuted.alone[1]?.x).toBe(2);
  } finally {
    p.close();
  }
});

it('applies a zero-time fade on the marker once, and has the tape retain it on replay', () => {
  let runs = 0;
  const p = new Player(
    {
      ...scene,
      voices: () => [
        {
          name: 'constant',
          color: 'v1',
          spec: {
            patch: patch<string, Pose>(500, () => ({ x: 1 }), { writes: ['x'] }),
            loop: true,
          },
        },
      ],
      events: () => [
        {
          at: 100,
          afterSync: true,
          run: (_m, handles, _solo, at) => {
            runs++;
            handles[0]?.fade({ at, over: 0 });
          },
        },
      ],
    },
    {},
    { name: 'player-fade-marker', duration: 300 },
  );
  try {
    for (let pass = 0; pass < 2; pass++) {
      expect(p.at(100 - FRAME).poses[0]?.x).toBe(1);
      expect(p.at(100).poses[0]?.x, `pass ${pass + 1}`).toBe(0);
    }
    expect(runs).toBe(1);
  } finally {
    p.close();
  }
});

it('includes the terminal sample that End shows after a fractional frame', () => {
  const late: Scene<string, Pose, object> = {
    ...scene,
    events: () => [
      {
        at: 1002,
        run: (_m, handles) => {
          const h = handles[0];
          if (h) h.weight = 0.25;
        },
      },
    ],
    voices: () => scene.voices({}).map((v) => ({ ...v, spec: { ...v.spec, loop: true } })),
  };
  const [course] = coursesOver(late, {}, 1005, 'terminal-course');
  expect(course?.at.at(-1)).toBe(1005);
  expect(course?.weights.at(-1)).toBe(0.25);
});

it.each([0, 0.25, 0.5, -1, 1])('samples the same score as a scrub at rate %s', (rate) => {
  const run: Scene<string, Pose, object> = {
    ...scene,
    voices: () =>
      scene.voices({}).map((v) => ({ ...v, spec: { ...v.spec, loop: true, fade: { in: 400 } } })),
    options: () => (rate === 1 ? { maxDt: 16 } : {}),
    events: () => [
      {
        at: 100,
        afterSync: true,
        run: (m) => {
          m.rate = rate;
        },
      },
    ],
  };
  const duration = 1000;
  const [course] = coursesOver(run, {}, duration, 'scrub-course');
  expect(course?.at.at(-1)).toBe(duration);
  const live = new Player(run, {}, { name: 'listed scrub', duration });
  try {
    let previous = -1;
    course?.at.forEach((t, i) => {
      expect(t).toBeGreaterThan(previous);
      const { frame } = live.seek(t);
      expect(course.weights[i]).toBeCloseTo(frame.handles[0]?.weightOf('s') as number);
      previous = t;
    });
  } finally {
    live.close();
  }
});

it('keeps same-name voices separate and combines only explicitly named tracks', () => {
  const withLedger: Scene<string, Pose, object> = {
    ...scene,
    voices: () => {
      const voice = scene.voices({})[0] as ReturnType<typeof scene.voices>[number];
      return [
        { ...voice, name: 'Accent' },
        { ...voice, name: 'Accent' },
        { ...voice, name: 'One', spec: { ...voice.spec, track: 'Accent' } },
        { ...voice, name: 'Two', spec: { ...voice.spec, track: 'Accent' } },
      ];
    },
    ledger: { subject: (s) => s[0] as string, channels: ['x'] },
  };
  const courses = coursesOver(withLedger, {}, 500, 'shared-track-course');
  const tracks = tracksOf(withLedger, {}, 500, courses);
  expect(tracks.map((track) => track.name)).toEqual(['Accent', 'Accent', 'Accent']);
  expect(new Set(tracks.map((track) => track.key)).size).toBe(3);
});

it('uses the nearest known value to fill a numeric gap', () => {
  let value: number | undefined = 0;
  type Gap = { x?: number };
  const gaps: Scene<string, Gap, object> = {
    subjects: scene.subjects,
    kit: kit<Gap>({ x: last<number>() }),
    voices: () => [
      {
        name: 'gap',
        color: 'v1',
        spec: {
          patch: patch<string, Gap>(1000, () => (value === undefined ? {} : { x: value }), {
            writes: ['x'],
          }),
        },
      },
    ],
    events: () => [
      {
        at: FRAME,
        run: () => {
          value = undefined;
        },
      },
      {
        at: FRAME * 4,
        run: () => {
          value = 1;
        },
      },
    ],
    ledger: { subject: (s) => s[0] as string, channels: ['x'] },
  };
  const [course] = coursesOver(gaps, {}, FRAME * 4, 'gap-course');
  expect(course?.values).toEqual([0, 0, 0, 1, 1]);
});

it('shows a color band for a voice that paints one constant color', () => {
  type Painted = { fill: number[] };
  const red: Scene<string, Painted, object> = {
    kit: kit({ fill: color() }),
    subjects: () => ['s'],
    voices: () => [
      {
        name: 'red',
        color: 'v1',
        spec: {
          patch: patch(1000, () => ({ fill: [1, 0, 0, 1] }), { writes: ['fill'] }),
        },
      },
    ],
    ledger: { subject: (s) => s[0] as string, channels: ['fill'] },
  };
  const [course] = coursesOver(red, {}, 100, 'red-course');
  expect(course?.channel).toBe('fill');
  expect(course?.colors).toHaveLength(course?.at.length ?? 0);
  expect(new Set(course?.colors).size).toBe(1);
});

it('uses a scrub placeholder without building a player for an empty scene', () => {
  const empty = {
    ...scene,
    voices: () => [],
    subjects: () => {
      throw new Error('the placeholder needs no subjects');
    },
  };
  const courses = coursesOver(empty, {}, 1000, 'empty-course');
  expect(tracksOf(empty, {}, 1000, courses)).toEqual([
    { name: '', color: '', at: [0, 1000], weights: [1, 1] },
  ]);
});

it('runs both phases of hidden events on the first visible frame', () => {
  const ran: string[] = [];
  const p = new Player(
    {
      ...scene,
      syncing: (t) => t < 200 || t >= 400,
      events: () => [
        { at: 300, run: () => ran.push('before') },
        { at: 300, afterSync: true, run: () => ran.push('after') },
      ],
    },
    {},
    { name: 'events hidden together', duration: 500 },
  );
  try {
    expect(p.at(350).hidden).toBe(true);
    expect(ran).toEqual([]);
    expect(p.at(400).hidden).toBe(false);
    expect(ran).toEqual(['before', 'after']);
  } finally {
    p.close();
  }
});

it('keeps the exact time of a paused debugger seek between sample slots', () => {
  const p = new Player(scene, {}, { name: 'fractional debugger landing', duration: 1000 });
  try {
    const origin = p.at(0).now;
    p.at(600);
    mixOf(p).seek(origin + 505);
    expect(p.moved()?.t).toBeCloseTo(505);
  } finally {
    p.close();
  }
});

const ledgered = (s: Scene<string, Pose, object>): Scene<string, Pose, object> => ({
  ...s,
  ledger: { subject: (all) => all[0] as string, channels: ['x'] },
});

/** A tab hidden from 200 to 600 ms, whose scene rebases as it comes back where `rebased`. */
const hidingFor = (rebased: boolean, ran?: () => void): Scene<string, Pose, object> => ({
  ...scene,
  syncing: (t) => t < 200 || t >= 600,
  events: () =>
    rebased
      ? [
          {
            at: 600,
            replays: true,
            run: (m) => {
              m.rebase();
              ran?.();
            },
          },
        ]
      : [],
});

describe('a forward scrub', () => {
  describe.each([
    ['one mix', (s: Scene<string, Pose, object>) => s],
    ['a ledger', ledgered],
  ])('of %s', (kind, wrap) => {
    it.each([2, 0.5, 0, -1])('lands where asked at rate %s, and leaves the rate', (rate) => {
      let runs = 0;
      const p = new Player(
        wrap({
          ...scene,
          events: () => [{ at: 300, run: (_m, _h, solo) => solo === undefined && runs++ }],
        }),
        {},
        { name: `scrub ${kind} ${rate}`, duration: 1000 },
      );
      try {
        p.at(200);
        const { clock } = p as unknown as { clock: { rate: number } };
        clock.rate = rate;
        const { frame, t } = p.seek(500);
        expect(t).toBeCloseTo(500);
        expect(frame.now - p.at(0).now).toBeCloseTo(500);
        expect(runs).toBe(1);
        p.seek(200);
        clock.rate = rate;
        p.seek(500);
        expect(p.rate).toBe(rate);
      } finally {
        p.close();
      }
    });

    it.each([2, 0.5, 0, -1])('crosses a hidden stretch at rate %s', (rate) => {
      // A mix on a transport cannot rebase it, so no scene with a ledger does.
      for (const rebased of kind === 'a ledger' ? [false] : [false, true]) {
        const p = new Player(
          wrap(hidingFor(rebased)),
          {},
          { name: `scrub hidden ${kind} ${rate} ${rebased}`, duration: 1000 },
        );
        try {
          const from = p.at(11 * FRAME).now;
          const { clock } = p as unknown as { clock: { rate: number } };
          clock.rate = rate;
          expect(p.seek(400).frame.hidden).toBe(true);
          const { frame, t } = p.seek(800);
          expect(t).toBeCloseTo(800);
          expect(frame.now - from).toBeCloseTo(rebased ? 200 : 800 - 11 * FRAME);
          expect(p.rate).toBe(rate);
        } finally {
          p.close();
        }
      }
    });
  });

  it('runs a rebase at the end of a hidden stretch once, and goes on past it', () => {
    let runs = 0;
    const p = new Player(
      hidingFor(true, () => runs++),
      {},
      { name: 'scrub past rebase', duration: 1000 },
    );
    try {
      p.at(0);
      expect(p.at(38 * FRAME).t).toBeCloseTo(38 * FRAME);
      expect(runs).toBe(1);
    } finally {
      p.close();
    }
  });

  it('stays at a hold taken before a hidden stretch until it is let go', () => {
    const p = new Player(hidingFor(false), {}, { name: 'scrub held', duration: 1000 });
    try {
      p.at(11 * FRAME);
      const h = watched()
        .entries()
        .find((e) => e.name === 'scrub held')
        ?.hold();
      const f = p.at(400);
      expect(f.t).toBeCloseTo(11 * FRAME);
      expect(f.hidden).toBe(false);
      h?.free();
      expect(p.at(400)).toMatchObject({ hidden: true, t: 24 * FRAME });
    } finally {
      p.close();
    }
  });
});

it.each([2, 0.5])('announces the end where the mix reaches it at rate %s', (rate) => {
  for (const live of [false, true]) {
    const p = new Player(
      { ...scene, events: () => [{ at: 300, run: () => {} }] },
      {},
      { name: `end at rate ${rate} ${live}`, duration: 1000 },
    );
    try {
      const m = mixOf(p);
      const from = p.at(0).now;
      m.rate = rate;
      if (live) for (let now = 0; m.now - from < 320; now += FRAME) p.sync(now);
      else p.at(320);
      const marks = m.marks(Number.NEGATIVE_INFINITY, Number.POSITIVE_INFINITY);
      const end = marks.filter((k) => k.voice === undefined && k.name === 'end');
      expect(end).toHaveLength(1);
      expect(m.time(end[0]?.timestamp ?? Number.NaN) - from).toBeCloseTo(1000);
    } finally {
      p.close();
    }
  }
});

it('plays on from a point scrubbed to in a hidden stretch, not counting the pause', () => {
  for (const played of [false, true]) {
    const p = new Player(hidingFor(false), {}, { name: `resume hidden ${played}`, duration: 1000 });
    try {
      if (played) {
        p.sync(50_000);
        p.sync(50_100);
        p.halt();
      }
      expect(p.at(400).hidden).toBe(true);
      expect(p.sync(90_000).t).toBeCloseTo(400);
      expect(p.sync(90_100).t).toBeCloseTo(500);
      const back = p.sync(90_250);
      expect(back.frame.hidden).toBe(false);
      expect(back.t).toBeCloseTo(650);
    } finally {
      p.close();
    }
  }
});

it('reads the time of the frame it plays back to in a hidden stretch', () => {
  for (const rebased of [false, true]) {
    const p = new Player(hidingFor(rebased), {}, { name: `reverse ${rebased}`, duration: 1000 });
    try {
      p.sync(5000);
      let now = 5000;
      for (; now < 5900; now += FRAME) p.sync(now);
      p.turn(-1);
      let last = Number.POSITIVE_INFINITY;
      for (let i = 0; i < 50; i++) {
        now += FRAME;
        const { frame, t } = p.reverse(now);
        expect(t).toBeGreaterThanOrEqual(frame.t - 1e-3);
        expect(t).toBeLessThan(frame.t + FRAME + 1e-3);
        expect(t).toBeLessThanOrEqual(last);
        last = t;
      }
      expect(last).toBeLessThan(200);
    } finally {
      p.close();
    }
  }
});

describe('an event the player ran, once the mix goes back before it', () => {
  const run = (wrap: (s: Scene<string, Pose, object>) => Scene<string, Pose, object>) => {
    let runs = 0;
    const p = new Player(
      wrap({
        ...scene,
        voices: () =>
          scene.voices({}).map((v) => ({ ...v, spec: { ...v.spec, loop: true, weight: 1 } })),
        events: () => [
          {
            at: 300,
            afterSync: true,
            run: (_m, handles, solo) => {
              if (solo === undefined) runs++;
              const h = handles[0];
              if (h) h.weight = 0.25;
            },
          },
        ],
      }),
      {},
      { name: 'event branch', duration: 1000 },
    );
    p.at(500);
    expect(runs).toBe(1);
    return { p, runs: () => runs };
  };
  const back = {
    'the player': (p: Player<string, Pose, object>) => void p.at(100),
    'a debugger': (p: Player<string, Pose, object>) => {
      const { clock } = p as unknown as { clock: Mix<string, Pose> };
      clock.seek(mixOf(p).now - 400);
      expect(p.moved()?.t).toBeCloseTo(100);
    },
  };
  describe.each([
    ['one mix', (s: Scene<string, Pose, object>) => s],
    ['a ledger', ledgered],
  ])('on %s', (_kind, wrap) => {
    it.each(Object.entries(back))('is left to the tape where %s sought back', (_by, seek) => {
      const { p, runs } = run(wrap);
      try {
        seek(p);
        expect(p.at(200).handles[0]?.weight).toBe(1);
        expect(p.at(500).handles[0]?.weight).toBe(0.25);
        expect(runs()).toBe(1);
        expect(ends(p)).toHaveLength(1);
      } finally {
        p.close();
      }
    });

    it.each(Object.entries(back))('runs again once a call cuts it off: %s', (_by, seek) => {
      for (const cut of ['write', 'toggle']) {
        const { p, runs } = run(wrap);
        try {
          seek(p);
          const h = p.at(100).handles[0];
          if (cut === 'toggle') p.setVoiceEnabled('rise', false);
          else if (h) h.weight = 0.5;
          expect(p.at(500).handles[0]?.weight).toBe(0.25);
          expect(runs()).toBe(2);
          expect(ends(p)).toHaveLength(1);
        } finally {
          p.close();
        }
      }
    });
  });

  it('is left to the tape by frames that fall between those it was made in', () => {
    const { p, runs } = run((s) => s);
    try {
      p.at(100);
      p.sync(7000);
      for (let now = 7000; now <= 7400; now += 7) p.sync(now);
      expect(runs()).toBe(1);
      expect(ends(p)).toHaveLength(1);
    } finally {
      p.close();
    }
  });
});

it('traces a voice switched off while paused as the frame shows it', () => {
  const p = new Player(
    ledgered({ ...scene, record: ({ poses }) => [poses[0]?.x ?? 0] }),
    {},
    { name: 'toggle trace', duration: 1000 },
  );
  try {
    const before = p.at(200).history;
    const f = p.setVoiceEnabled('rise', false);
    expect(f.poses[0]?.x).toBe(0);
    expect(f.history).toHaveLength(before.length);
    expect(f.history.at(-1)).toMatchObject({ t: 200, values: [0] });
  } finally {
    p.close();
  }
});

it('starts a voice switched off at no weight, and switches it on to the weight it was cued with', () => {
  const p = new Player(
    ledgered({
      ...scene,
      voices: () => scene.voices({}).map((v) => ({ ...v, spec: { ...v.spec, weight: 0.5 } })),
    }),
    {},
    { name: 'off at first', duration: 1000, off: new Set(['rise']) },
  );
  try {
    expect(p.at(0).on).toEqual([false]);
    expect(p.at(250)).toMatchObject({ on: [false], poses: [{ x: 0 }], alone: [{ x: 0 }] });
    const on = p.setVoiceEnabled('rise', true);
    expect(on.handles[0]?.weight).toBe(0.5);
    expect(on.poses[0]?.x).toBeCloseTo(0.25, 1);
    expect(p.at(0)).toMatchObject({ on: [false], poses: [{ x: 0 }] });
  } finally {
    p.close();
  }
});

it('samples a separate host and keeps other tracks when a voice is muted', () => {
  const { built, preview } = scenePair(() => {
    let level = 0;
    return {
      ...scene,
      kit: kit<Pose>({ x: sum() }),
      voices: () => {
        const voice = scene.voices({})[0] as ReturnType<typeof scene.voices>[number];
        return [
          voice,
          {
            ...voice,
            name: 'input',
            spec: {
              ...voice.spec,
              patch: patch<string, Pose>(500, () => ({ x: level }), { writes: ['x'] }),
            },
          },
        ];
      },
      ledger: { subject: () => 's', channels: ['x'] as const },
      beforeSync: (t: number) => {
        if (t >= 100) level = 1;
      },
    };
  }, {});
  const courses = coursesOver(preview, {}, 200, 'separate host');
  const live = new Player(built, {}, { name: 'live host', duration: 200 });
  try {
    expect(live.seek(0).frame.alone[1]?.x).toBe(0);
    const tracks = tracksOf(preview, {}, 200, courses);
    const muted = tracksOf(preview, {}, 200, courses, new Set(['rise']));
    expect(muted[1]).toEqual(tracks[1]);
  } finally {
    live.close();
  }
});

it.each(['late-changing', 'on-off'] as const)(
  'prefers the visible color changes in a %s voice',
  (kind) => {
    type Painted = { base?: number[]; highlight?: number[] };
    const red = [1, 0, 0, 1];
    const blue = [0.5, 0, 0, 1];
    const painted: Scene<string, Painted, object> = {
      kit: kit({ base: color(last()), highlight: color(last()) }),
      subjects: () => ['s'],
      voices: () => [
        {
          name: 'colors',
          color: 'v1',
          spec: {
            start: kind === 'late-changing' ? 100 : 0,
            loop: true,
            patch: patch<string, Painted>(
              100,
              (phase) => ({
                base: blue,
                ...(kind === 'on-off'
                  ? phase < 0.5
                    ? { highlight: red }
                    : {}
                  : { highlight: phase < 0.5 ? red : blue }),
              }),
              { writes: ['base', 'highlight'] },
            ),
          },
        },
      ],
      ledger: { subject: () => 's', channels: ['base', 'highlight'] },
    };
    const [course] = coursesOver(painted, {}, 300, 'visible color changes');
    expect(course?.channel).toBe('highlight');
    expect(course?.colors).toContain('transparent');
  },
);

it('draws a color band through the end of a score that pauses in live playback', () => {
  type Painted = { fill: number[] };
  const run: Scene<string, Painted, object> = {
    kit: kit({ fill: color() }),
    subjects: () => ['s'],
    voices: () => [
      {
        name: 'red',
        color: 'v1',
        spec: {
          patch: patch(500, () => ({ fill: [1, 0, 0, 1] }), { writes: ['fill'] }),
          loop: true,
        },
      },
    ],
    events: () => [
      {
        at: 100,
        afterSync: true,
        run: (m, _handles, solo) => {
          if (solo === undefined)
            (m as Mix<string, Painted> & { clock: { rate: number } }).clock.rate = 0;
        },
      },
    ],
    ledger: { subject: () => 's', channels: ['fill'] },
  };
  const [course] = coursesOver(run, {}, 1000, 'paused color band');
  expect(course?.at.at(-1)).toBe(1000);
  expect(course?.colors).toHaveLength(course?.at.length ?? 0);
});
