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
});
