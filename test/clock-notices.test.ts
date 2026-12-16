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

  // In `src/engine/marks`: each fails today. One that starts to pass is fixed: make it an `it`.

});
