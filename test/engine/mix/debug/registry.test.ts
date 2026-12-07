import { describe, expect, it } from 'vitest';
import { kit, sum } from '../../../../src/engine/fold/channels.js';
import { watched } from '../../../../src/engine/mix/debug/watch.js';
import { mix } from '../../../../src/engine/mix/mixer.js';
import { transport } from '../../../../src/engine/time/transport/transport.js';
import type { Mix, Watched } from '../../../../src/types.js';
import { patch } from '../../../../src/values/motion/patch.js';

interface Pose {
  x: number;
}
const K = kit<Pose>({ x: sum() });
const a = { id: 'a' };
/** x reads the voice's elapsed ms, for 100 s. */
const clock = patch<object, Pose>(100_000, (p) => ({ x: p * 100_000 }), { writes: ['x'] });

const entryOf = <I, O>(m: Mix<I, O>) =>
  watched()
    .entries()
    .find((e) => e.mix === (m as unknown)) as Watched<I, O>;

/** A mix on a shared transport with no history, synced to 100 and dropped. */
function dropped() {
  const t = transport();
  const m = mix<object, Pose>(K, { transport: t, name: 'dropped' });
  m.cue({ patch: clock, start: 0 });
  t.sync(0);
  t.sync(100);
  t.drop(m);
  return { t, m, e: entryOf(m) };
}

describe('the registry', () => {
  it('leaves a later subscription of a callback to its own stop', () => {
    const heard: string[] = [];
    const fn = (c: { kind: string }) => heard.push(c.kind);
    const first = watched().on(fn);
    first();
    const second = watched().on(fn);
    first();
    mix<object, Pose>(K, { name: 'heard' }).close();
    second();
    expect(heard).toEqual(['add', 'gone']);
  });

  it('tells every listener of an add before a gone another listener raised hearing it', () => {
    const closer = watched().on((c) => {
      if (c.kind === 'add' && c.entry.name === 'closed at once') c.entry.mix.close();
    });
    const mirror = new Set<number>();
    const heard: string[] = [];
    const mirroring = watched().on((c) => {
      heard.push(c.kind);
      if (c.kind === 'add') mirror.add(c.entry.id);
      else mirror.delete(c.id);
    });
    mix<object, Pose>(K, { name: 'closed at once' });
    closer();
    mirroring();
    expect(heard).toEqual(['add', 'gone']);
    expect(mirror.size).toBe(0);
  });

  it("reads a mix dropped from its transport where it stopped", () => {
    const { m, e } = dropped();
    expect(e.read(a).x).toBe(100);
    m.close();
  });

  it('refuses a hold through the entry of a mix dropped from its transport', () => {
    const { t, m, e } = dropped();
    expect(() => e.hold()).toThrow(/dropped from its transport/);
    t.sync(200);
    m.close();
  });
});
