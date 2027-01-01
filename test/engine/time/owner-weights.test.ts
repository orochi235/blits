import { createHistory as tape } from '@weasel-js/history';
import { expect, test, vi } from 'vitest';
import type { Lanes } from '../../../src/engine/lanes/lanes.js';
import { type Mixer, mix } from '../../../src/engine/mix/mixer.js';
import type { OwnerHandle } from '../../../src/types.js';
import { K, type Part, type Pose, ten } from '../../owner-fixtures.js';

const parts: Part[] = Array.from({ length: 6 }, (_, i) => ({ id: `p${i}` }) as Part);

/**
 * Every owner's weight for every subject after each frame, over owners three deep: subjects with one
 * clip and with several, clips naming many subjects, and owners with nothing on a subject.
 */
function reported(lanes: boolean, pulled: boolean): number[][] {
  const m = mix<Part, Pose>(K, { lanes, history: { ms: 10_000, tape } });
  m.sync(0);
  const root = m.owns({ weight: 0.9 });
  const left = m.owns({ owner: root, weight: 0.5, fade: { in: 100 } });
  const right = m.owns({ owner: root, weight: 0.7, fade: { out: 60 } });
  const deep = m.owns({ owner: right, weight: 0.3 });
  const idle = m.owns({ weight: 0.2 });
  const owners: OwnerHandle<Part>[] = [root, left, right, deep, idle];
  const one = (owner: OwnerHandle<Part>, i: number) =>
    m.cue({ patch: ten, owner, subjects: [parts[i] as Part] });
  one(left, 0);
  one(left, 1);
  one(right, 1);
  const gone = one(deep, 1);
  one(deep, 2);
  m.cue({ patch: ten, owner: left, subjects: [parts[2] as Part, parts[3] as Part] });
  m.cue({ patch: ten, subjects: [parts[4] as Part] });
  const seen: number[][] = [];
  const frame = (at: number, those = parts) => {
    m.sync(at);
    if (pulled) m.pull(those, { y: new Float64Array(those.length) });
    else for (const p of those) m.probe(p);
    for (const o of owners) seen.push(parts.map((p) => o.weightOf(p)));
  };
  frame(10);
  frame(50);
  root.weight = 0.4;
  // A subject nobody probes keeps what it last had.
  frame(60, parts.slice(0, 2));
  gone.fade({ over: 0 });
  frame(70);
  right.fade();
  frame(100);
  m.seek(50);
  frame(50);
  frame(120);
  m.close();
  return seen;
}

test.each([false, true])(
  'an owner reports one weight with lanes on and off, pulled %s',
  (pulled) => {
    const on = reported(true, pulled);
    expect(on).toEqual(reported(false, pulled));
    // The second frame: root, left, right, deep and idle, by subject.
    const at = on.slice(5, 10).map((row) => row.map((w) => Math.round(w * 1000) / 1000));
    expect(at).toEqual([
      [0.9, 0.9, 0.9, 0.9, 0, 0],
      [0.25, 0.25, 0.25, 0.25, 0, 0],
      [0, 0.7, 0.7, 0, 0, 0],
      [0, 0.3, 0.3, 0, 0, 0],
      [0, 0, 0, 0, 0, 0],
    ]);
  },
);

// Asking every voice under an owner, or every lane, about each subject read is the walk of the whole mix this replaced.
test.each([1, 2])('a read asks only the voices on its subject, each naming %i', (names) => {
  const asked = (n: number) => {
    const many: Part[] = Array.from({ length: n }, (_, i) => ({ id: `q${i}` }));
    const m = mix<Part, Pose>(K, { lanes: true });
    m.sync(0);
    const owner = m.owns({ owner: m.owns({}), weight: 0.5 });
    for (let i = 0; i < n; i++)
      m.cue({
        patch: ten,
        owner,
        subjects: Array.from({ length: names }, (_, k) => many[(i + k) % n] as Part),
      });
    for (const at of [10, 20]) {
      m.sync(at);
      for (const p of many) m.probe(p);
    }
    const ask = vi.spyOn((m as Mixer<Part, Pose>).lanes as Lanes<Part, Pose>, 'weightOf');
    m.sync(30);
    for (const p of many) m.probe(p);
    const calls = ask.mock.calls.length;
    expect(owner.weightOf(many[0] as Part)).toBe(0.5);
    m.close();
    return calls / n;
  };
  expect(asked(40)).toBe(names);
  expect(asked(80)).toBe(names);
});
