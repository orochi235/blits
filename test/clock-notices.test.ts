import { createHistory as tape } from '@weasel-js/history';
import { describe, expect, it } from 'vitest';
import { kit, sum } from '../src/engine/fold/channels.js';
import { mix } from '../src/engine/mix/mixer.js';
import { slew } from '../src/engine/mix/signals/follow.js';
import { level } from '../src/engine/mix/signals/signals.js';
import type { Handle, Mix } from '../src/types.js';
import { tween } from '../src/values/motion/motion.js';
import { patch } from '../src/values/motion/patch.js';

// Every place that moves a voice's clock, and what it has to tell: the table in
// `docs/superpowers/specs/2026-12-15-one-notice-one-stamp-design.md`. A read it leaves out is stale.

interface Pose {
  a: number;
}
interface Part {
  id: number;
}
const K = () => kit<Pose>({ a: sum() });
const past = { history: { ms: 5000, every: 100, tape } };
const one = (ms: number) => patch<Part, Pose>(ms, () => ({ a: 1 }), { writes: ['a'] });
const pair = (): [Part, Part] => [{ id: 0 }, { id: 1 }];

/** Syncs to each time, reads both subjects, and gives the second one's weight on `v` after each. */
function weights(m: Mix<Part, Pose>, v: Handle<Part>, two: [Part, Part], times: number[]) {
  return times.map((t) => {
    m.sync(t);
    for (const s of two) m.probe(s);
    return v.weightOf(two[1]);
  });
}

/** When each mark of the voice named `deep` falls; the suite checks the index against its voices. */
const deep = (m: Mix<Part, Pose>): string =>
  m
    .marks(-1e5, 1e5)
    .filter((k) => k.name === 'deep')
    .map((k) => `${k.mark} ${k.timestamp}`)
    .join(', ');

describe('a subject still waiting counts from where the clock now puts it', () => {
  for (const lanes of [true, false]) {
    it(`under a span its own span’s fit sped up, lanes ${lanes}`, () => {
      const m = mix<Part, Pose>(K(), { lanes });
      const two = pair();
      m.sync(0);
      const outer = m.span({
        duration: 1000,
        fit: (_span, kids, plan) => ({ ...plan, rate: kids.map(() => (kids.length > 1 ? 2 : 1)) }),
      });
      const inner = m.span({ owner: outer, faster: 3 });
      const v = m.cue({
        patch: one(400),
        owner: inner,
        stagger: (s) => s.id * 400,
        fade: { in: 100 },
      });
      weights(m, v, two, [0, 100]);
      m.cue({ patch: one(100), owner: outer, faster: 3 });
      // 400 ms in at twice the rate from 100 on: at 250, its fade in over 100 ms.
      expect(weights(m, v, two, [200, 250, 275, 300, 350])).toEqual([0, 0, 0.25, 0.5, 1]);
    });

    for (const owned of [false, true])
      it(`once a ramp through 0 turns ${owned ? 'its owner' : 'it'} around, lanes ${lanes}`, () => {
        const m = mix<Part, Pose>(K(), { lanes });
        const two = pair();
        const owner = m.owns({});
        const v = m.cue({
          patch: one(1000),
          stagger: (s) => s.id * 300,
          fade: { in: 50 },
          ...(owned && { owner }),
        });
        weights(m, v, two, [0, 100]);
        const turned = owned ? owner : v;
        turned.rate = -1;
        turned.ramp(1, 100);
        turned.seek(390);
        // Running back, the clock never reads 300 again; it turns at 150, past it.
        expect(weights(m, v, two, [300, 400])).toEqual([1, 1]);
      });

    it(`under an owner sought while the mix slept, lanes ${lanes}`, () => {
      const m = mix<Part, Pose>(K(), { lanes });
      const two = pair();
      const owner = m.owns({});
      const v = m.cue({
        patch: tween('a', { from: 0, to: 1, ms: 50 }),
        owner,
        stagger: (s) => s.id * 100,
        fade: { in: 100 },
        weight: slew(level(1), { riseMs: 10 }),
      });
      for (let t = 0; t <= 400; t += 20) weights(m, v, two, [t]);
      expect(m.inert).toBe(true);
      owner.seek(0);
      for (const s of two) m.probe(s);
      // The seek counts from the sync that ends the sleep, so the subject's delay is out at 1100.
      expect(weights(m, v, two, [1000, 1100, 1150, 1250])).toEqual([0, 0, 0.5, 1]);
    });

    it(`under an owner still to start whose anchor moved, lanes ${lanes}`, () => {
      const m = mix<Part, Pose>(K(), { lanes });
      const two = pair();
      const owner = m.owns({ start: 150 });
      m.sync(50);
      m.sync(100);
      m.cue({ patch: one(200), name: 'lead', score: 's' });
      const span = m.span({ owner, anchor: { start: { after: { name: 'lead', score: 's' } } } });
      owner.rate = 0;
      m.sync(100);
      m.sync(200);
      const v = m.cue({
        patch: one(200),
        owner: span,
        stagger: (s) => s.id * 150,
        fade: { in: 50 },
      });
      for (const s of two) m.probe(s);
      weights(m, v, two, [216, 266]);
      owner.rate = 2;
      const [, at380, at400, at440] = weights(m, v, two, [300, 380, 400, 440]);
      // The span starts at 300, and its clock reads 150 at 375.
      expect(at380).toBeCloseTo(0.1);
      expect(at400).toBeCloseTo(0.5);
      expect(at440).toBe(1);
    });
  }
});

it('a child a later fit skips shows its end in the frame the fit is made in', () => {
  for (const lanes of [true, false]) {
    const m = mix<Part, Pose>(K(), { lanes });
    const [s] = pair();
    m.sync(0);
    const span = m.span({ duration: 100 });
    m.cue({
      patch: patch(100, (u) => ({ a: u }), { writes: ['a'] }),
      owner: span,
      freeze: 'both',
    });
    expect(m.probe(s).a).toBe(0);
    m.cue({ patch: one(1000), owner: span, priority: 'required' });
    expect(m.probe(s).a).toBe(2);
  }
});

it('a follower on a child shown before its start carries on as a fit moves that start', () => {
  for (const lanes of [true, false])
    for (const change of ['rate', 'seek', 'cue'] as const) {
      const m = mix<Part, Pose>(K(), { lanes });
      const [s, other] = pair();
      const span = m.span({ duration: 3000 });
      const lead = m.cue({ patch: one(400), owner: span, subjects: [other], name: 'lead' });
      m.cue({
        patch: one(400),
        owner: span,
        subjects: [s],
        freeze: 'before',
        earliest: { after: 'lead' },
        weight: slew(() => 1, { riseMs: 100, from: 0 }),
      });
      for (let t = 0; t <= 480; t += 16) {
        // Two fits in the sync that follows: the lead's new end, then its leaving.
        if (t === 384 && change === 'rate') lead.rate = 4;
        if (t === 160 && change === 'seek') lead.seek(390);
        if (t === 160 && change === 'cue')
          m.cue({ patch: one(100), owner: span, subjects: [other], rank: -1 });
        m.sync(t);
        const { a } = m.probe(s);
        if (t >= 112) expect(a, `${change} at ${t}`).toBe(1);
      }
    }
});

describe('a fit that places a child before it plays is no seek of it', () => {
  it('so a follower partway up carries on', () => {
    for (const lanes of [true, false])
      for (const change of ['cut', 'seek', 'cue'] as const) {
        const m = mix<Part, Pose>(K(), { lanes });
        const [s, other] = pair();
        const span = m.span({ duration: 600, order: 'stagger' });
        const ms = change === 'cue' ? 100 : 400;
        const required = { owner: span, subjects: [other], priority: 'required' } as const;
        const lead = m.cue({ ...required, patch: one(ms), name: 'lead' });
        if (change === 'cue') lead.ramp(3, 60);
        const child = { patch: one(400), owner: span, subjects: [s], freeze: 'before' } as const;
        const weight = slew<Part>(() => 1, { riseMs: 100, from: 0 });
        const v = m.cue({ ...child, earliest: { after: 'lead' }, weight });
        m.sync(0);
        m.probe(s);
        if (change === 'cue') m.cue({ ...child });
        m.sync(20);
        m.probe(s);
        if (change === 'cut') lead.fade({ over: 20 });
        if (change === 'seek') lead.seek(10);
        for (const t of [40, 60, 80, 100]) {
          m.sync(t);
          m.probe(s);
          expect(v.weightOf(s), `${change} at ${t}`).toBeCloseTo(t / 100);
        }
      }
  });

  it('so a booker takes a hit it has taken no second time', () => {
    const m = mix<Part, Pose>(K());
    const took: string[] = [];
    let host = 0;
    m.book({
      clock: () => host,
      ahead: 0,
      late: 40,
      take(item) {
        if ('hit' in item) took.push(`${item.event} at ${host}`);
      },
    });
    // Cued before the first sync, under an owner, the child starts a frame after its hit is due.
    const span = m.span({ duration: 600, order: 'together', owner: m.owns({}) });
    m.cue({ patch: one(400), owner: span, name: 'lead' });
    const v = m.cue({
      patch: one(400),
      owner: span,
      earliest: { after: 'lead' },
      hits: [{ at: 0, event: 'tick' }],
    });
    const states: string[] = [];
    for (host of [0, 50, 100]) {
      m.sync(host);
      states.push(v.state);
    }
    expect(states).toEqual(['pending', 'live', 'live']);
    expect(took).toEqual(['tick at 0']);
  });
});

it('a child shown before its start fades in from when it showed as its span turns', () => {
  for (const lanes of [true, false]) {
    const m = mix<Part, Pose>(K(), { lanes });
    const two = pair();
    const span = m.span({ duration: 500, order: 'together' });
    m.sync(80);
    span.rate = 0;
    m.sync(110);
    const required = { owner: span, subjects: two, priority: 'required', faster: 3 } as const;
    m.cue({ ...required, patch: one(200), name: 'lead' });
    const v = m.cue({
      ...required,
      patch: one(400),
      earliest: { after: 'lead' },
      stagger: (s) => s.id * 150,
      freeze: 'before',
      fade: { in: 200 },
    });
    // Shown from 110. Running back, each frame's fit places it behind where the clock is.
    const shown = (times: number[]) =>
      times.map((t) => {
        m.sync(t);
        for (const s of two) m.probe(s);
        return two.map((s) => v.weightOf(s));
      });
    expect(shown([110, 120, 130]).flat()).toEqual([0, 0, 0.05, 0.05, 0.1, 0.1]);
    span.rate = -1;
    expect(shown([140, 150, 160, 170]).flat()).toEqual([
      0.15, 0.15, 0.2, 0.2, 0.25, 0.25, 0.3, 0.3,
    ]);
    expect(v.state).toBe('pending');
    span.rate = 1;
    expect(shown([180, 190, 210, 230]).flat()).toEqual([0.35, 0.35, 0.4, 0.4, 0.5, 0.5, 0.6, 0.6]);
  }
});

it('a child two fits place in one sync steps from where the later puts its start', () => {
  for (const freeze of ['before', undefined] as const) {
    const m = mix<Part, Pose>(K());
    const [s] = pair();
    const span = m.span({ duration: 3000, order: 'together' });
    const lead = m.cue({ patch: one(1000), owner: span, name: 'lead' });
    const v = m.cue({
      patch: patch(1000, (_u, _s, { state }) => ({ a: state.ms }), {
        writes: ['a'],
        state: () => ({ ms: 0 }),
        step: (state, dt) => {
          state.ms += dt;
        },
      }),
      owner: span,
      earliest: { after: 'lead' },
      fade: { in: 100 },
      freeze,
    });
    m.sync(0);
    m.probe(s);
    lead.fade({ over: 50 });
    // Waiting on an anchor with no answer, then placed at 100, then at 50 where the lead left.
    m.sync(100);
    m.probe(s);
    expect(v.weightOf(s), `freeze ${freeze}`).toBe(freeze === 'before' ? 1 : 0.5);
    m.sync(150);
    expect(m.probe(s).a, `freeze ${freeze}`).toBe(100);
  }
});

describe('the mark index follows an owner’s clock', () => {
  it('for a span its own span’s fit has wait again', () => {
    const m = mix<Part, Pose>(K());
    const lead = m.cue({ patch: one(200), name: 'lead', score: 's' });
    const outer = m.span({ duration: 5000 });
    m.sync(0);
    const earliest = { after: { name: 'lead', score: 's' } };
    m.cue({ patch: one(100), owner: outer, earliest });
    const inner = m.span({ owner: outer, duration: 300 });
    m.cue({ patch: one(100), owner: inner, name: 'deep' });
    expect(deep(m)).toContain('start 300');
    lead.rate = 0;
    m.cue({ patch: one(100), owner: outer });
    expect(deep(m)).toBe('');
  });

  /** A voice cued and cut while the mix slept, in a span `owner` holds, which history keeps. */
  function left(m: Mix<Part, Pose>, at: number) {
    const owner = m.owns({});
    const span = m.span({ owner, duration: 600 });
    m.sync(0);
    expect(m.inert).toBe(true);
    m.cue({ patch: one(100), owner: span, name: 'deep' }).fade({ over: 0 });
    m.sync(at);
    return { owner, span };
  }

  it('for a voice that has left, when a change made asleep counts from the waking sync', () => {
    const m = mix<Part, Pose>(K(), past);
    const { owner } = left(m, 100);
    expect(m.inert).toBe(true);
    owner.rate = 2;
    expect(deep(m)).toContain('start 50');
    m.sync(150);
    expect(deep(m)).toContain('start 100');
  });

  it('for a voice that has left, when its owner runs back to before a rate write', () => {
    const m = mix<Part, Pose>(K(), past);
    const { owner, span } = left(m, 50);
    expect(m.inert).toBe(true);
    m.sync(100);
    span.rate = 0.5;
    m.sync(150);
    owner.rate = -1;
    // Back at 100 on the owner's clock at 200, where the write is undone.
    m.sync(190);
    expect(deep(m)).toContain('start 400');
    m.sync(210);
    expect(deep(m)).toContain('start 300');
  });

  it('for a voice that has left, once a ramp through 0 turns its owner around', () => {
    const m = mix<Part, Pose>(K(), past);
    const owner = m.owns({});
    const v = m.cue({ patch: one(400), owner, name: 'deep' });
    m.sync(0);
    m.sync(16);
    m.owns({ owner });
    m.sync(66);
    owner.ramp(-1, 100);
    m.sync(82);
    v.fade({ over: 0 });
    m.sync(182);
    expect(m.inert).toBe(true);
    owner.ramp(2, 100);
    deep(m);
    m.sync(198);
    deep(m);
    m.sync(298);
    expect(deep(m)).toContain('start 231');
  });

  // In `src/engine/marks`: each fails today. One that starts to pass is fixed: make it an `it`.
  it.fails('for a voice that ended since the last sync', () => {
    const m = mix<Part, Pose>(K());
    const owner = m.owns({});
    m.sync(0);
    m.cue({ patch: one(1000), owner });
    const v = m.cue({ patch: one(400), owner, name: 'deep' });
    m.sync(100);
    v.fade({ over: 0 });
    deep(m);
    // Done, it is off its owner’s list of children, and not yet on the mix’s of those gone, the two
    // `clockMoved` looks through.
    owner.rate = 0.5;
    deep(m);
  });

  it.fails('for a coast whose crossing a later frame finds elsewhere', () => {
    const m = mix<Part, Pose>(K());
    m.sync(0);
    const v = m.cue({ patch: one(200), fade: { in: 50, out: 60 }, name: 'deep' });
    m.sync(200);
    v.rate = -1;
    m.sync(216);
    v.rate = 2;
    deep(m);
    // `coastOf` searches up to the mix's time, so the mark moves with no change to its voice.
    m.sync(232);
    deep(m);
  });
});
