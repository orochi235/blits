import { createHistory as tape } from '@weasel-js/history';
import { describe, expect, it } from 'vitest';
import { kit, sum } from '../src/engine/fold/channels.js';
import { type Mixer, mix } from '../src/engine/mix/mixer.js';
import { type Transport, transport } from '../src/engine/time/transport/transport.js';
import { VoiceHandle } from '../src/engine/voice/handle.js';
import type { TapeMaker } from '../src/types.js';
import { patch } from '../src/values/motion/patch.js';

type Pose = { x: number };
const K = kit<Pose>({ x: sum() });
const hold = patch<string, Pose>(0, () => ({ x: 1 }), { writes: ['x'] });
const run = (ms: number) =>
  patch<string, Pose>(ms, (phase) => ({ x: 1 + phase }), { writes: ['x'] });
const H = { ms: 2000, tape };

describe('numbered seeks with held timestamps', () => {
  it('meets a stateful subject afresh when its first snapshot belongs to a later frame', () => {
    let initializations = 0;
    const m = mix<string, Pose>(K, { history: H });
    m.sync(0);
    m.rate = 0;
    m.cue({
      patch: patch<string, Pose, number>(0, (_p, _s, st) => ({ x: st.state }), {
        writes: ['x'],
        state: () => ++initializations,
      }),
    });
    m.sync(10);
    const saved = m.seq;
    m.sync(20);
    expect(m.probe('a').x).toBe(1);
    m.seek({ frame: saved });
    expect(m.probe('a').x).toBe(2);
  });

  it.each([false, true])(
    'cuts a paused rest decision from a later frame, stateful %s',
    (stateful) => {
      const m = mix<string, Pose>(K, { history: H });
      let restful = false;
      m.sync(0);
      const h = m.cue({
        patch: patch<string, Pose, object | undefined>(
          0,
          (_p, s) => ({ x: s === 'a' && restful ? 0 : 1 }),
          {
            writes: ['x'],
            ...(stateful ? { state: () => ({}) } : {}),
          },
        ),
        subjects: ['a', 'b'],
      });
      m.probe('a');
      m.probe('b');
      m.sync(20);
      h.fade({ at: 'rest' });
      m.rate = 0;
      m.sync(30);
      const saved = m.seq;
      restful = true;
      m.sync(40);
      expect(m.probe('a').x).toBe(0);
      restful = false;
      m.seek({ frame: saved });
      expect(m.probe('a').x).toBe(1);
    },
  );

  it('restores the earlier rate when two frames have identical host time', () => {
    const t = transport({ history: H });
    const m = mix<string, Pose>(K, { transport: t });
    m.cue({ patch: hold });
    t.sync(0);
    t.rate = 2;
    const saved = t.seq;
    t.sync(0);
    expect(t.seq).toBeGreaterThan(saved);
    t.rate = 3;
    t.sync(10);
    t.seek({ frame: saved });
    expect(t.rate).toBe(2);
  });

  it('does not carry a deferred sleep rate into a restored frame', () => {
    const m = mix<string, Pose>(K, { history: H });
    m.sync(0);
    const saved = m.seq;
    m.sync(10);
    expect(m.inert).toBe(true);
    m.rate = 2;
    expect(m.rate).toBe(2);
    m.seek({ frame: saved });
    expect(m.rate).toBe(1);
  });

  it('keeps future cue calls when seeking the current numbered frame in jump mode', () => {
    const t = transport({ history: H, seek: 'jump' }) as Transport;
    const m = mix<string, Pose>(K, { transport: t });
    t.sync(0);
    const saved = t.seq;
    t.sync(50);
    m.cue({ patch: hold });
    t.sync(100);
    t.seek({ frame: saved });
    const current = t.seq;
    t.seek({ frame: current });
    expect(t.seq).toBe(current);
    t.sync(170);
    expect(m.probe('a').x).toBe(1);
  });
});

describe('owner leaps recorded by history', () => {
  it('releases the old leap records while the mix is paused', () => {
    const m = mix<string, Pose>(K, { history: { ms: 20, tape } });
    m.sync(0);
    const h = m.owns({});
    m.cue({ patch: run(1000), owner: h, loop: true });
    m.rate = 0;
    for (let frame = 1; frame <= 150; frame++) {
      m.sync(frame * 5);
      h.seek(frame);
    }
    const owner = VoiceHandle.voiceOf(h as unknown as VoiceHandle<string, Pose>);
    const frames = (m as Mixer<string, Pose>).transport.frames;
    expect(m.now).toBe(0);
    expect(owner?.leaps?.length).toBeGreaterThan(0);
    expect(owner?.leaps?.every((l) => !!frames.numbered(l.seq))).toBe(true);
  });

  it('keeps a waiting child pending when restored to a frame made by a rewind', () => {
    const m = mix<string, Pose>(K, { history: H });
    m.sync(0);
    const span = m.span({ duration: 1000 });
    m.cue({ patch: run(100), owner: span });
    const child = m.cue({ patch: run(100), owner: span, earliest: 300 });
    m.sync(20);
    span.rate = 0;
    span.seek(350);
    const leap = m.seq;
    expect(child.state).toBe('pending');
    m.sync(30);
    expect(child.state).toBe('live');
    m.seek({ frame: leap });
    expect(child.state).toBe('pending');
    const rewind = m.seq;
    m.sync(40);
    expect(child.state).toBe('live');
    m.seek({ frame: rewind });
    expect(child.state).toBe('pending');
  });
});

describe('a forward seek that throws', () => {
  it('restores jump lag and the replay watermark before a retry', () => {
    let remaining = Infinity;
    const fault = new Error('replay fault');
    const throwsOnce: TapeMaker = (adapter, options) => {
      const made = tape(adapter, options);
      return {
        ...made,
        redo() {
          if (--remaining === 0) throw fault;
          return made.redo();
        },
      };
    };
    const t = transport({ history: { ms: 2000, tape: throwsOnce }, seek: 'jump' });
    const m = mix<string, Pose>(K, { transport: t }) as Mixer<string, Pose>;
    t.sync(0);
    const saved = t.seq;
    t.seek(100);
    t.sync(30);
    m.cue({ patch: hold });
    const due = t.now;
    t.sync(60);
    t.seek({ frame: saved });
    const clock = m.transport;
    const before = { seq: t.seq, u: clock.u, ticked: clock.ticked, lag: clock.lag };
    remaining = 2;
    expect(() => t.seek(due)).toThrow(fault);
    expect({ seq: t.seq, u: clock.u, ticked: clock.ticked, lag: clock.lag }).toEqual(before);
    t.seek(due);
    expect(m.probe('a').x).toBe(1);
    expect(clock.lag).toBe(0);
  });

  it.each(['play', 'jump'] as const)(
    'rolls back both mixes when the last frame move throws, mode %s',
    async (seek) => {
      const t = transport({ history: H, seek });
      const first = mix<string, Pose>(K, { name: 'first', transport: t }) as Mixer<string, Pose>;
      const second = mix<string, Pose>(K, { name: 'second', transport: t });
      const fault = new Error('fit fault');
      let fail = false;
      t.sync(0);
      first.cue({ patch: run(100), freeze: 'after' });
      const finishing = first.cue({ patch: run(100) });
      const done = finishing.done;
      const played = finishing.played;
      let settled = 0;
      void done.then(() => settled++);
      void played.then(() => settled++);
      const span = second.span({
        duration: 1000,
        fit: (_span, _kids, plan) => {
          if (fail) throw fault;
          return plan;
        },
      });
      const a = second.cue({ patch: run(100), owner: span });
      const b = second.cue({ patch: run(100), owner: span, earliest: 300 });
      t.sync(50);
      const before = { at: t.now, frame: t.seq, x: first.probe('a').x };
      fail = true;
      expect(() => t.seek(150)).toThrow(fault);
      fail = false;
      expect({ at: t.now, frame: t.seq, x: first.probe('a').x }).toEqual(before);
      expect(first.transport.pace).toBeNull();
      await Promise.resolve();
      expect(settled).toBe(0);
      expect(finishing.done).toBe(done);
      expect(finishing.played).toBe(played);
      expect(a.state).toBe('live');
      expect(b.state).toBe('pending');
      t.seek(150);
      expect(t.now).toBe(150);
      await Promise.all([done, played]);
      expect(settled).toBe(2);
    },
  );
});

/** A tape that has let go of the entry it was redoing where the entry throws. */
const loses: TapeMaker = (adapter, opts) => {
  const made = tape(adapter, opts);
  return {
    ...made,
    redo() {
      try {
        made.redo();
      } catch (e) {
        made.dropRedo();
        throw e;
      }
    },
  };
};

describe.each([
  ['the bundled tape', tape],
  ['a tape that loses an entry thrown out of', loses],
])('a recorded call that throws as it is made again, on %s', (_name, maker) => {
  /** A span whose fit throws once armed, with two children cued at 100 and 150, sought back to 50. */
  function spanned() {
    const m = mix<string, Pose>(K, { history: { ms: 2000, tape: maker } });
    const state = { fails: 0, left: 1 };
    m.sync(0);
    const span = m.span({
      duration: 1000,
      fit: (_span, kids, plan) => {
        if (state.fails > 0 && state.left > 0 && kids.length === state.fails) {
          state.left--;
          throw new Error('fit fault');
        }
        return plan;
      },
    });
    m.sync(100);
    m.cue({ patch: run(400), owner: span });
    m.sync(150);
    m.cue({ patch: run(400), owner: span });
    m.sync(200);
    const shown = m.probe('a').x;
    m.seek(50);
    const held = m.tape as NonNullable<typeof m.tape>;
    const stamps = () => {
      const all: number[] = [];
      for (let i = 0; held.timestampAt(i) !== undefined; i++)
        all.push(held.timestampAt(i) as number);
      return { depth: held.undoDepth(), all };
    };
    return { m, state, stamps, shown };
  }

  for (const nth of [1, 2]) {
    it(`stays ahead for the next seek to make, call ${nth}`, () => {
      const { m, state, stamps, shown } = spanned();
      const before = stamps();
      state.fails = nth;
      expect(() => m.seek(200)).toThrow('fit fault');
      expect(m.now).toBe(50);
      expect(stamps()).toEqual(before);
      m.seek(200);
      expect(m.probe('a').x).toBe(shown);
    });

    it(`counts as made by the sync it threw out of, call ${nth}`, () => {
      const { m, state, stamps, shown } = spanned();
      const before = stamps();
      state.fails = nth;
      const at = m.timestamp + 150;
      expect(() => m.sync(at)).toThrow('fit fault');
      expect(stamps()).toEqual({ depth: before.depth + nth, all: before.all });
      m.sync(at);
      expect(m.now).toBe(200);
      // The span and its two children, none of them cued twice.
      expect((m as Mixer<string, Pose>).cued).toHaveLength(3);
      expect(m.probe('a').x).toBe(shown);
      m.seek(50);
      expect(stamps()).toEqual(before);
      m.seek(200);
      expect(m.probe('a').x).toBe(shown);
    });
  }
  it('finishes the cue after several consecutive fit failures', () => {
    const { m, state, stamps, shown } = spanned();
    const before = stamps();
    state.fails = 1;
    state.left = 3;
    const at = m.timestamp + 150;
    for (let i = 0; i < 3; i++) {
      expect(() => m.sync(at)).toThrow('fit fault');
      expect(stamps().depth).toBe(before.depth + 1);
    }
    m.sync(at);
    expect(m.probe('a').x).toBe(shown);
    m.seek(125);
    expect(m.voices()).toHaveLength(2);
  });
});

it('retains a leap by its exact frame time on a coarse grid', () => {
  const m = mix<string, Pose>(K, { grid: 100, history: { ms: 100, tape } });
  m.sync(0);
  const span = m.span({ duration: 1000 });
  const child = m.cue({ patch: run(100), owner: span, earliest: 300 });
  m.sync(99);
  span.rate = 0;
  span.seek(350);
  const frame = m.seq;
  m.sync(100);
  expect(child.state).toBe('live');
  m.sync(150);
  span.seek(360);
  m.seek({ frame });
  expect(child.state).toBe('pending');
});

it.each([0, 100])('seeks within a sampling interval as playback does, grid %s', (grid) => {
  const m = mix<string, Pose>(K, { grid, history: H });
  m.sync(0);
  const span = m.span({ duration: 1000 });
  const child = m.cue({ patch: run(100), owner: span, earliest: 300 });
  span.rate = 0;
  span.seek(350);
  m.sync(100);
  expect(child.state).toBe('live');
  m.seek(50);
  expect(child.state).toBe(grid === 0 ? 'live' : 'pending');
});

it('keeps the inner seek as the landing when a booker seeks again', () => {
  const t = transport({ history: H });
  const m = mix<string, Pose>(K, { transport: t }) as Mixer<string, Pose>;
  for (const at of [0, 100, 200, 300]) t.sync(at);
  t.rate = -1;
  const heard: number[] = [];
  t.onSeek(({ at }) => heard.push(at));
  let nested = false;
  m.bookers = [
    {
      sync: () => {},
      sought: () => {
        if (nested) return;
        nested = true;
        t.seek(100);
      },
    },
  ] as unknown as typeof m.bookers;
  t.seek(200);
  expect(heard).toEqual([100]);
  t.sync(310);
  expect(t.now).toBe(90);
});

it('visits the next booker when a cancellation drops its mix', () => {
  const t = transport({ history: H });
  const a = mix<string, Pose>(K, { transport: t });
  const first = a as Mixer<string, Pose>;
  const b = mix<string, Pose>(K, { transport: t }) as Mixer<string, Pose>;
  for (const at of [0, 100, 200]) t.sync(at);
  let heard = 0;
  first.bookers = [
    {
      sought: () => {
        if (!first.dropped) t.drop(a);
      },
    },
  ] as unknown as typeof first.bookers;
  b.bookers = [
    {
      sought: () => {
        heard++;
      },
    },
  ] as unknown as typeof b.bookers;
  t.seek(100);
  expect(heard).toBe(1);
});

it('leaves the current frame in place when reduce rejects a rewind', () => {
  let fail = false;
  const fault = new Error('reduce failed');
  const m = mix<string, Pose>(K, {
    history: H,
    reduce: () => {
      if (fail) throw fault;
      return false;
    },
  });
  for (const at of [0, 100, 200]) m.sync(at);
  const frame = m.seq;
  fail = true;
  expect(() => m.seek(100)).toThrow(fault);
  fail = false;
  expect([m.seq, m.now]).toEqual([frame, 200]);
  m.seek(300);
  expect(m.now).toBe(300);
});

it('keeps a mix already dropped in the frame of a failed seek', () => {
  const t = transport({ history: H, seek: 'jump' }) as Transport;
  const a = mix<string, Pose>(K, { transport: t });
  const b = mix<string, Pose>(K, { transport: t });
  let fail = false;
  const fault = new Error('fit failed');
  t.sync(0);
  const span = b.span({
    duration: 1000,
    fit: (_span, _kids, plan) => {
      if (fail) throw fault;
      return plan;
    },
  });
  b.cue({ patch: run(100), owner: span });
  b.cue({ patch: run(100), owner: span, earliest: 300 });
  t.sync(50);
  t.drop(a);
  fail = true;
  expect(() => t.seek(150)).toThrow(fault);
  fail = false;
  expect(t.members).not.toContain(a);
  t.sync(60);
  b.cue({ patch: hold });
  expect(t.stamps.frameCall?.held).toBeUndefined();
});

it('puts back a held grid over recorded calls after a forward seek fails', () => {
  const t = transport({ history: H }) as Transport;
  const m = mix<string, Pose>(K, { transport: t });
  let fail = false;
  const fault = new Error('fit failed');
  t.sync(0);
  const span = m.span({
    duration: 1000,
    fit: (_span, _kids, plan) => {
      if (fail) throw fault;
      return plan;
    },
  });
  m.cue({ patch: run(100), owner: span });
  m.cue({ patch: run(100), owner: span, earliest: 300 });
  t.sync(50);
  t.sync(150);
  m.cue({ patch: hold });
  t.seek(50);
  t.grid = 25;
  expect(t.gridsHeld).toBe(true);
  fail = true;
  expect(() => t.seek(175)).toThrow(fault);
  expect([t.grid, t.gridsHeld, t.now]).toEqual([25, true, 50]);
});

it('finishes canceling bookings on a dropped mix after a cancellation seeks forward', () => {
  const t = transport({ history: H });
  const m = mix<string, Pose>(K, { transport: t });
  t.sync(0);
  t.sync(100);
  const canceled: string[] = [];
  for (const score of ['first', 'second']) {
    m.book({
      score,
      clock: () => 100,
      ahead: 200,
      late: 0,
      take: () => ({
        cancel() {
          canceled.push(score);
          if (score === 'first') t.seek(150);
        },
      }),
    });
    m.announce(score, { score, at: 250 });
  }
  t.sync(100);
  t.drop(m);
  expect(t.has(m)).toBe(false);
  expect(canceled).toEqual(['first', 'second']);
});
