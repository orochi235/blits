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

describe('the mark index follows an owner’s clock', () => {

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

});
