import { createHistory as tape } from '@weasel-js/history';
import { describe, expect, it } from 'vitest';
import { patch } from '../../../src/values/motion/patch.js';
import { at, make, marksOf, type Pose, part, type Row } from '../../arc-fixtures.js';

describe('arc parts', () => {
  it('treats an empty part list as a part the arc lacks', () => {
    const m = make();
    m.arc({
      enter: { patch: part('a', 100) },
      active: [],
      exit: { patch: part('c', 100) },
      hold: 300,
      blend: 40,
    });
    expect(at(m, 200)).toEqual([1, 0, 0]);
  });

  it('holds a durationless active open, and refuses a durationless enter or exit', () => {
    const m = make();
    const h = m.arc({ active: { patch: part('b', 0) } });
    expect(at(m, 500)).toEqual([0, 1, 0]);
    expect(h.state).not.toBe('done');
    expect(() => make().arc({ enter: { patch: part('a', 0) } })).toThrow(/enter has to end/);
    expect(() => make().arc({ exit: { patch: part('c', 0) } })).toThrow(/exit has to end/);
  });

  it('plays the active on through a fade begun in its hold, with no exit', () => {
    const m = make();
    const h = m.arc({
      active: { patch: part('b', 1000) },
      exit: { patch: part('c', 200) },
      hold: 200,
    });
    at(m, 150);
    h.fade({ over: 100 });
    expect(at(m, 225)).toEqual([0, 0.25, 0]);
  });

  it('leaves when a fade begun in its hold ends, not at the end its exit would have had', () => {
    const m = make();
    const h = m.arc({
      name: 'w',
      active: { patch: part('b', 1000) },
      exit: { patch: part('c', 100) },
      hold: 100,
    });
    at(m, 50);
    h.fade({ over: 300 });
    expect(marksOf(m, 'w').end).toBe(350);
    expect(at(m, 250)).toEqual([0, 0.333, 0]);
    expect(h.state).toBe('fading');
    at(m, 351);
    expect(h.state).toBe('done');
  });

  it('ends where a fade set for its exit takes it out before the exit ends', () => {
    const m = make();
    const h = m.arc({
      name: 'w',
      active: { patch: part('b', 1000) },
      exit: { patch: part('c', 200) },
      hold: 200,
    });
    at(m, 100);
    h.fade({ at: 250, over: 0 });
    expect(marksOf(m, 'w')).toMatchObject({ out: 200, end: 250 });
  });

  it('leaves at its own end under a fade begun in its exit, whichever frame notices', () => {
    for (const t of [210, 260]) {
      // History keeps its marks once it has left.
      const m = make({ history: { ms: 10_000, tape } });
      const h = m.arc({
        name: 'w',
        active: { patch: part('b', 1000) },
        exit: { patch: part('c', 100) },
        hold: 100,
      });
      at(m, 150);
      h.fade({ over: 100 });
      expect(marksOf(m, 'w').end).toBe(200);
      at(m, t);
      expect(h.state).toBe('done');
      expect(marksOf(m, 'w').end).toBe(200);
    }
  });

  it('settles played false when faded in its hold after its parts ran out', async () => {
    const m = make();
    const h = m.arc({ active: { patch: part('b', 100), loop: false }, hold: 1000 });
    at(m, 150);
    h.fade({ over: 0 });
    at(m, 250);
    await expect(h.played).resolves.toBe(false);
  });

  it('starts an open arc’s exit at its release, not at the first sync after its cue', () => {
    const m = make();
    const h = m.arc({
      active: { patch: part('b', 1000) },
      exit: { name: 'x', patch: part('c', 200) },
      hold: 'open',
    });
    at(m, 200);
    at(m, 300);
    h.release();
    expect(marksOf(m, 'x')).toMatchObject({ start: 300, coast: 500 });
  });

  it('cues none of an arc where one of its parts is refused', () => {
    const m = make();
    const stray = patch<Row, Pose>(100, () => ({}), { writes: ['zz' as keyof Pose] });
    expect(() =>
      m.arc({ enter: { patch: part('a', 100) }, active: { patch: stray }, hold: 'open' }),
    ).toThrow(/no channel zz/);
    expect(at(m, 50)).toEqual([0, 0, 0]);
    expect(m.marks(Number.NEGATIVE_INFINITY, Number.POSITIVE_INFINITY)).toEqual([]);
  });

  it('wakes its listeners once its parts are cued', () => {
    const m = make();
    let seen: (string | undefined)[] = [];
    m.onWake(() => {
      seen = m.marks(Number.NEGATIVE_INFINITY, Number.POSITIVE_INFINITY).map((e) => e.name);
    });
    m.arc({ name: 'w', enter: { name: 'e', patch: part('a', 100) } });
    expect(seen).toContain('e');
  });

  it('plays an elapsed part again on a seek of its handle back under history', () => {
    const m = make({ history: { ms: 10_000, tape } });
    const h = m.arc({ enter: { patch: part('a', 100) }, active: { patch: part('b', 300) } });
    expect(at(m, 150)).toEqual([0, 1, 0]);
    at(m, 200);
    h.seek(50);
    expect(at(m, 200)).toEqual([1, 0, 0]);
    expect(at(m, 300)).toEqual([0, 1, 0]);
  });

  it('lists no mark a part would reach only after it leaves the arc', () => {
    const m = make();
    m.arc({
      enter: { name: 'e', patch: part('a', 300), duration: 100, marks: { early: 50, late: 200 } },
      active: { patch: part('b', 300) },
    });
    const e = marksOf(m, 'e');
    expect(e.early).toBe(50);
    expect(e.late).toBeUndefined();
    expect(e.coast).toBeUndefined();
  });
});
