import { createHistory as tape } from '@weasel-js/history';
import { describe, expect, it } from 'vitest';
import { kit, sum } from '../../../src/engine/fold/channels.js';
import { mix } from '../../../src/engine/mix/mixer.js';
import { type BoundSpec, bind } from '../../../src/engine/voice/bind.js';
import { patch } from '../../../src/values/motion/patch.js';

interface Pose {
  x: number;
}
const K = kit<Pose>({ x: sum() });
const push = (x: number) => patch<object, Pose>(1000, () => ({ x }), { writes: ['x'] });

describe('bind', () => {
  it('cues on its subject alone', () => {
    const m = mix<object, Pose>(K);
    const a = {};
    const b = {};
    bind(m, a).cue({ patch: push(2) });
    m.sync(0);
    expect(m.probe(a).x).toBe(2);
    expect(m.probe(b).x).toBe(0);
  });

  it('rejects target predicates at the bound cue', () => {
    const m = mix<object, Pose>(K);
    const self = bind(m, {});
    expect(() =>
      self.cue({
        patch: push(1),
        // @ts-expect-error A bound cue chooses its own subject.
        target: () => true,
      }),
    ).toThrow(/bound subject.*without `target`/);
    expect(m.voices()).toHaveLength(0);
    m.close();
  });

  it('refuses a spec naming subjects, and a cue after drop', () => {
    const m = mix<object, Pose>(K);
    const a = {};
    const self = bind(m, a);
    const named = { patch: push(1), subjects: [a] } as unknown as BoundSpec<object, Pose>;
    expect(() => self.cue(named)).toThrow(/names its own subject/);
    self.drop();
    expect(() => self.cue({ patch: push(1) })).toThrow(/dropped/);
  });

  it('refuses a drop from its stagger callback and leaves the binding whole', () => {
    const m = mix<object, Pose>(K);
    const a = {};
    const self = bind(m, a);
    m.sync(0);
    let dropping = true;
    const stagger = () => {
      if (dropping) self.drop();
      return 0;
    };
    expect(() => self.cue({ patch: push(2), stagger })).toThrow(
      'blits: cannot drop inside a patch, easing or signal',
    );
    dropping = false;
    self.cue({ patch: push(2), stagger });
    m.sync(16);
    expect(m.probe(a).x).toBe(2);
  });

  it('cuts what it cued on drop, and leaves voices cued otherwise', () => {
    const m = mix<object, Pose>(K);
    const a = {};
    const self = bind(m, a);
    const own = self.cue({ patch: push(2) });
    const other = m.cue({ patch: push(5), subjects: [a] });
    m.sync(0);
    expect(m.probe(a).x).toBe(7);
    self.drop();
    self.drop();
    m.sync(16);
    expect(m.probe(a).x).toBe(5);
    expect(own.state).toBe('done');
    expect(other.state).not.toBe('done');
  });

  it('cuts a voice already fading, slowly or for rest, so the mix can go inert', () => {
    for (const fade of [{ over: 5000 }, { at: 'rest' as const }]) {
      const m = mix<object, Pose>(K);
      const a = {};
      const self = bind(m, a);
      const h = self.cue({ patch: push(2), loop: true });
      m.sync(0);
      m.probe(a);
      h.fade(fade);
      m.sync(10);
      self.drop();
      m.sync(20);
      expect(h.state).toBe('done');
      expect(m.live).toBe(false);
    }
  });

  it('cuts a voice a seek back brought back after it ended', async () => {
    const m = mix<object, Pose>(K, { history: { ms: 10_000, tape } });
    const a = {};
    const self = bind(m, a);
    const h = self.cue({ patch: patch<object, Pose>(100, () => ({ x: 2 }), { writes: ['x'] }) });
    for (let t = 0; t <= 500; t += 16) m.sync(t);
    await h.done;
    m.seek(50);
    expect(h.state).toBe('live');
    self.drop();
    m.sync(520);
    expect(h.state).toBe('done');
    expect(m.probe(a).x).toBe(0);
  });
});

it('drops voices restored by seeking before an earlier binding drop', () => {
  const m = mix<object, Pose>(K, { history: { ms: 1000, tape } });
  const subject = {};
  m.sync(0);
  const self = bind(m, subject);
  const h = self.cue({ patch: push(2), loop: true });
  m.sync(16);
  expect(m.probe(subject).x).toBe(2);
  m.sync(32);
  self.drop();
  m.sync(48);
  m.seek(16);
  expect(h.state).toBe('live');
  self.drop();
  expect(h.state).toBe('done');
  expect(m.probe(subject).x).toBe(0);
});

it('retries a binding drop whose first cut threw', () => {
  let fail = false;
  const ease = (t: number) => {
    if (fail) {
      fail = false;
      throw new Error('ease failed');
    }
    return t;
  };
  const m = mix<object, Pose>(K);
  const self = bind(m, {});
  m.sync(0);
  const a = self.cue({ patch: push(1), loop: true, fade: { ease } });
  const b = self.cue({ patch: push(2), loop: true });
  // Faded again while still climbing back, so cutting it reads its climb through `ease`.
  a.fade({ over: 100 });
  m.sync(50);
  a.rise({ over: 100 });
  m.sync(60);
  a.fade({ over: 100 });
  m.sync(70);
  fail = true;
  expect(() => self.drop()).toThrow('ease failed');
  expect(b.state).toBe('live');
  self.drop();
  expect([a.state, b.state]).toEqual(['done', 'done']);
});

it('wakes observers only after all of a binding’s voices are cut', () => {
  const m = mix<object, Pose>(K);
  const subject = {};
  m.sync(0);
  const self = bind(m, subject);
  self.cue({ patch: push(2), loop: true });
  self.cue({ patch: push(4), loop: true });
  m.sync(16);
  const seen: number[] = [];
  m.onWake(() => seen.push(m.probe(subject).x));
  self.drop();
  expect(seen).toEqual([0]);
});

it('cuts a quiet bound child under an owner so an owner seek cannot revive it', () => {
  const m = mix<object, Pose>(K, { history: { ms: 1000, tape } });
  const subject = {};
  m.sync(0);
  const owner = m.owns({});
  const self = bind(m, subject);
  const h = self.cue({
    patch: patch<object, Pose>(20, () => ({ x: 2 }), { writes: ['x'] }),
    owner,
  });
  m.cue({ patch: push(3), subjects: [{}], owner });
  m.sync(40);
  expect(m.probe(subject).x).toBe(0);
  self.drop();
  owner.seek(10);
  expect(h.state).toBe('done');
  expect(m.probe(subject).x).toBe(0);
});

it('registers a bound cue before a wake listener can drop it', () => {
  const m = mix<object, Pose>(K);
  m.sync(0);
  expect(m.inert).toBe(true);
  const self = bind(m, {});
  const seen: number[] = [];
  const off = m.onWake(() => {
    self.drop();
    seen.push(m.voices().length);
  });
  const h = self.cue({ patch: push(2), loop: true });
  off();
  expect(seen).toEqual([0]);
  expect(h.state).toBe('done');
  m.close();
});

it('replays a bound cue before a later binding drop', () => {
  const m = mix<object, Pose>(K, { history: { ms: 1000, tape } });
  const subject = {};
  const self = bind(m, subject);
  m.sync(0);
  m.sync(20);
  m.call('bound cue', () => {
    self.cue({ patch: push(2), loop: true });
  });
  m.sync(40);
  expect(m.probe(subject).x).toBe(2);
  m.sync(60);
  self.drop();
  m.sync(80);
  m.seek(10);
  expect(() => self.cue({ patch: push(2) })).toThrow(/dropped/);
  m.sync(110);
  expect(m.probe(subject).x).toBe(2);
  m.sync(160);
  expect(m.probe(subject).x).toBe(0);
  m.close();
});

it('drops an ordinary subject restored before a binding drop', () => {
  const m = mix<object, Pose>(K, { history: { ms: 1000, tape } });
  const subject = {};
  const self = bind(m, subject);
  m.sync(0);
  const owners = new WeakMap<object, number>();
  const target = (s: object) => {
    owners.set(s, (owners.get(s) ?? 0) + 1);
    return true;
  };
  m.cue({ patch: push(2), target, loop: true });
  m.sync(20);
  m.probe(subject);
  m.sync(40);
  self.drop();
  m.sync(60);
  m.seek(20);
  const before = owners.get(subject) ?? 0;
  self.drop();
  m.probe(subject);
  expect(owners.get(subject)).toBe(before + 1);
  m.close();
});
