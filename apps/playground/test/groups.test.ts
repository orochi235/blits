import { waitableOf } from '@pg/blits/anchor';
import type { Composition, Group, Voice } from '@pg/blits/composition';
import { ancestorsOf, parentOf, rowsOf, treeFault, underSpan } from '@pg/blits/groups';
import { describe, expect, it } from 'vitest';
import { comp, group as g, voice as v } from './helpers';

const voice = (id: string, owner?: string): Voice =>
  v({
    id,
    patch: { kind: 'keys', period: 400, stops: [] },
    loop: false,
    ...(owner ? { owner } : {}),
  });
const group = (id: string, kind: Group['kind'] = 'owner', owner?: string): Group =>
  g({ id, kind, ...(owner ? { owner } : {}) });
const rows = (c: Composition) => rowsOf(c).map((r) => `${r.id}:${r.depth}`);

describe('rowsOf', () => {
  it("is a flat composition's voices at depth 0", () => {
    expect(rowsOf(comp([voice('a'), voice('b')]))).toEqual([
      { kind: 'voice', id: 'a', depth: 0 },
      { kind: 'voice', id: 'b', depth: 0 },
    ]);
  });

  it("keeps a group's block whole, placed at its first member", () => {
    const c = comp([voice('a', 'g1'), voice('b'), voice('c', 'g1')], [group('g1')]);
    expect(rows(c)).toEqual(['g1:0', 'a:1', 'c:1', 'b:0']);
    expect(rowsOf(c)[0]?.kind).toBe('group');
  });

  it('places a nested group at its first member, and its parent at that one', () => {
    const c = comp(
      [voice('d', 'g2'), voice('a', 'g1'), voice('b')],
      [group('g1'), group('g2', 'span', 'g1')],
    );
    expect(rows(c)).toEqual(['g1:0', 'g2:1', 'd:2', 'a:1', 'b:0']);
  });

  it('puts an empty group at the end of its parent', () => {
    const c = comp(
      [voice('a', 'g1'), voice('b')],
      [group('empty'), group('g1'), group('inner', 'owner', 'g1')],
    );
    expect(rows(c)).toEqual(['g1:0', 'a:1', 'inner:1', 'b:0', 'empty:0']);
  });
});

describe('the tree', () => {
  const c = comp(
    [voice('a', 's'), voice('b', 'g'), voice('c')],
    [group('g'), group('s', 'span', 'g')],
  );

  it('finds parents and ancestors, outermost first', () => {
    expect(parentOf(c, 'a')?.id).toBe('s');
    expect(parentOf(c, 's')?.id).toBe('g');
    expect(parentOf(c, 'c')).toBeUndefined();
    expect(ancestorsOf(c, 'a').map((g) => g.id)).toEqual(['g', 's']);
    expect(ancestorsOf(c, 'c')).toEqual([]);
  });

  it('knows what sits directly under a span', () => {
    expect(underSpan(c, 'a')).toBe(true);
    expect(underSpan(c, 'b')).toBe(false);
    expect(underSpan(c, 's')).toBe(false);
  });

  it('finds a cycle or an unknown owner, and passes a sound tree', () => {
    expect(treeFault(c)).toBeNull();
    const loop = comp([], [group('g1', 'owner', 'g2'), group('g2', 'owner', 'g1')]);
    expect(treeFault(loop)).toMatch(/cycle/);
    expect(treeFault(comp([voice('a', 'nope')]))).toMatch(/nope/);
    expect(treeFault(comp([], [group('g', 'owner', 'nope')]))).toMatch(/nope/);
  });
});

describe('waitableOf', () => {
  const patch = { kind: 'keys', period: 100, stops: [] } as unknown as Voice['patch'];
  it('passes over the asker, its members, other scores, and voices outside its group', () => {
    const inner = v({ id: 'a', patch, owner: 'g' });
    const deep = v({ id: 'b', patch, owner: 'h' });
    const other = v({ id: 'c', patch, score: 's2' });
    const free = v({ id: 'd', patch });
    const c = comp([inner, deep, other, free], [g({ id: 'g' }), g({ id: 'h', owner: 'g' })]);
    const top = c.groups?.[0] as Group;
    expect(waitableOf(c, top)?.id).toBe('d');
    expect(waitableOf(c, inner)).toBeUndefined();
    expect(waitableOf(comp([free]), free)).toBeUndefined();
  });

  it("offers a sibling in the asker's group before a voice above it", () => {
    const intro = v({ id: 'intro', patch });
    const lead = v({ id: 'lead', patch, owner: 'o' });
    const tail = v({ id: 'tail', patch, owner: 'o' });
    expect(waitableOf(comp([intro, lead, tail], [g({ id: 'o' })]), lead)?.id).toBe('tail');
  });

  it('passes over a voice left out of the mix, and one whose name finds another', () => {
    const [broken, one, two, last, x] = ['broken', 'twin', 'twin', 'last', 'x'].map((name, i) =>
      v({ id: `v${i}`, name, patch }),
    ) as [Voice, Voice, Voice, Voice, Voice];
    const c = comp([broken, one, two, last, x]);
    const cued = (id: string) => id !== broken.id;
    expect(waitableOf(c, x, cued)?.name).toBe('last');
    expect(waitableOf(comp([broken, x]), x, cued)).toBeUndefined();
    // The twin left out of the mix takes nothing from the name of the one in it.
    expect(waitableOf(comp([one, two, x]), x, (id) => id !== one.id)?.id).toBe(two.id);
  });
});

it('puts groups with members before empty siblings even without any voices', () => {
  const c = comp(
    [],
    [
      group('empty'),
      group('outer'),
      group('inner-empty', 'owner', 'outer'),
      group('inner-owner', 'owner', 'outer'),
      group('child', 'owner', 'inner-owner'),
    ],
  );
  expect(rows(c)).toEqual(['outer:0', 'inner-owner:1', 'child:2', 'inner-empty:1', 'empty:0']);
});
