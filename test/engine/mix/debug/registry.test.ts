import { describe, expect, it } from 'vitest';
import { kit, sum } from '../../../../src/engine/fold/channels.js';
import { watched } from '../../../../src/engine/mix/debug/watch.js';
import { mix } from '../../../../src/engine/mix/mixer.js';

interface Pose {
  x: number;
}
const K = kit<Pose>({ x: sum() });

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
});
