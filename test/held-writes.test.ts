import { createHistory } from '@weasel-js/history';
import { describe, expect, it } from 'vitest';
import { type Handle, kit, mix, type OwnerHandle, sum } from '../src/index.js';

// What a child's `seek` or `rate` does when it is written while its owner runs back: it holds.

interface P {
  x: number;
}

/** An owner run forward to 2000 and turned back there, its child written at 1970 on both clocks. */
function scene(before?: (v: Handle<string>) => void) {
  const m = mix<string, P>(kit<P>({ x: sum() }), { history: { ms: 1e5, tape: createHistory } });
  m.sync(0);
  const owner: OwnerHandle<string> = m.owns({});
  const v = m.cue({
    owner,
    loop: false,
    freeze: 'both',
    patch: { form: 'fn', duration: 1e6, writes: ['x'], at: (u) => ({ x: u * 1e6 }) },
  });
  if (before) {
    m.sync(1000);
    before(v);
  }
  m.sync(2000);
  owner.rate = -1;
  m.sync(2030);
  const x = (at: number) => {
    m.sync(at);
    return m.probe('a').x;
  };
  return { m, owner, v, x };
}

describe('a write to a child whose owner runs back', () => {
  it('holds a seek, and runs back from it', () => {
    const { v, x } = scene();
    v.seek(400);
    expect(v.elapsed).toBeCloseTo(400);
    expect(x(2040)).toBeCloseTo(390);
    expect(x(2130)).toBeCloseTo(300);
  });

  it('holds a rate', () => {
    const { v, x } = scene();
    v.rate = 3;
    expect(x(2040)).toBeCloseTo(1940);
    expect(v.rate).toBe(3);
    expect(x(2130)).toBeCloseTo(1670);
  });

  it('holds past a change made as the owner ran forward', () => {
    const { v, x } = scene((c) => {
      c.rate = 2;
    });
    // 1000 at 1000, then 2940 at 1970.
    v.rate = 1;
    expect(x(3030)).toBeCloseTo(1940);
    expect(x(3130)).toBeCloseTo(1840);
  });

  it('holds the rate it already has past a change made as the owner ran forward', () => {
    const { v, x } = scene((c) => {
      c.rate = 2;
    });
    v.rate = 2;
    expect(x(3030)).toBeCloseTo(940);
    expect(x(3130)).toBeCloseTo(740);
  });

  it('goes on with the write once the owner turns forward again', () => {
    const { owner, v, x } = scene();
    v.seek(400);
    expect(x(2130)).toBeCloseTo(300);
    owner.rate = 1;
    expect(x(2230)).toBeCloseTo(400);
    expect(x(2330)).toBeCloseTo(500);
  });

  it('is replayed and projected as it played', () => {
    const { m, v, x } = scene();
    v.seek(400);
    v.rate = 2;
    expect(x(2130)).toBeCloseTo(200);
    expect(m.project(2080).probe('a').x).toBeCloseTo(300);
    expect(m.project(2010).probe('a').x).toBeCloseTo(1990);
    m.seek(2010);
    expect(m.probe('a').x).toBeCloseTo(1990);
    m.sync(2130);
    expect(m.now).toBe(2010);
    m.sync(2250);
    expect(m.probe('a').x).toBeCloseTo(200);
  });

  it('is still undone where it was made as the owner ran forward', () => {
    const { v, x } = scene((c) => {
      c.seek(5000);
    });
    expect(v.elapsed).toBeCloseTo(5970);
    expect(x(3100)).toBeCloseTo(900);
  });
});
