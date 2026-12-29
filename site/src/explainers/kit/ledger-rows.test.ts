import { describe, expect, it } from 'vitest';
import { rows, type Switch } from './ledger-rows';
import type { VoiceDef } from './scene';

const voice = (name: string): VoiceDef<string, object> => ({
  name,
  color: 'v1',
  spec: {} as VoiceDef<string, object>['spec'],
});

describe("the ledger's rows", () => {
  it('itemizes every voice a switch names, not only the first', () => {
    const accent: Switch = { name: 'Accent', color: 'v2', on: true, set() {} };
    const listed = rows(
      [voice('Base'), voice('Accent'), { ...voice('Accent'), color: 'v3' }],
      [accent],
    );
    expect(listed.map((r) => [r.i, r.toggle === accent])).toEqual([
      [1, true],
      [2, false],
      [0, false],
    ]);
    expect(listed.map((r) => r.color)).toEqual(['v1', 'v3', 'v1']);
    expect(new Set(listed.map((r) => r.key)).size).toBe(listed.length);
  });
});
