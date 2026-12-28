import { createHistory } from '@weasel-js/history';
import { describe, expect, it } from 'vitest';
import { originOf } from '../src/engine/time/map.js';
import type { Voice } from '../src/engine/voice/voice.js';
import { mixerOf } from '../src/gpu/engine.js';
import { type Handle, kit, mix, type OwnerHandle, patch, sum } from '../src/index.js';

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

describe('a child sought while its owner runs back steps as a voice on that clock does', () => {
  const stepped = () =>
    patch<string, P, { n: number }>(300, (_p, _s, { state }) => ({ x: state.n }), {
      writes: ['x'],
      state: () => ({ n: 0 }),
      step: (s, dt) => {
        s.n += dt;
      },
    });
  for (const back of [-1, -0.5])
    for (const rate of [1, 2, -1])
      for (const to of [120, 350])
        it(`owner at ${back}, child at ${rate}, sought to ${to}`, () => {
          const run = (owned: boolean) => {
            const m = mix<string, P>(kit<P>({ x: sum() }));
            m.sync(0);
            const owner = owned ? m.owns({}) : undefined;
            const v = m.cue({
              patch: stepped(),
              loop: false,
              freeze: 'both',
              stagger: () => 50,
              ...(owner && { owner }),
            });
            m.sync(200);
            if (owner) owner.rate = back;
            v.rate = owned ? rate : back * rate;
            m.sync(240);
            v.seek(to);
            const seen: number[] = [];
            for (let t = 260; t <= 400; t += 20) {
              m.sync(t);
              seen.push(v.elapsed, m.probe('a').x);
            }
            return seen;
          };
          const plain = run(false);
          run(true).forEach((x, i) => {
            expect(x).toBeCloseTo(plain[i] as number, 6);
          });
        });
});

describe('a child sought while its owner speeds up running back', () => {
  it('is dated along the way its owner ran, not by its speed at the seek', () => {
    const m = mix<string, P>(kit<P>({ x: sum() }));
    m.sync(0);
    const owner = m.owns({});
    const v = m.cue({
      owner,
      loop: false,
      freeze: 'both',
      stagger: () => 50,
      patch: patch<string, P, { n: number }>(300, (_p, _s, { state }) => ({ x: state.n }), {
        writes: ['x'],
        state: () => ({ n: 0 }),
        step: (s, dt) => {
          s.n += dt;
        },
      }),
    });
    m.sync(200);
    owner.rate = -1;
    owner.ramp(-3, 100);
    v.rate = -1;
    m.sync(250);
    v.seek(75);
    const voice = mixerOf(m).cued.find((c) => c.holding === null) as unknown as Voice<string, P>;
    // Its owner ran back 75 ms of its own from 200 to 250, so the child read 0 at 200.
    expect(originOf(voice, 0, true)).toBeCloseTo(200, 9);
    // And 30 where its owner had run back 30: s + s² / 100 = 30.
    expect(originOf(voice, 30, true)).toBeCloseTo(200 + (Math.sqrt(22000) - 100) / 2, 9);
  });
});

it.each(['rate', 'seek'] as const)(
  'limits a forward %s at the boundary of a held seek',
  (write) => {
    const { owner, v, x } = scene();
    v.seek(400);
    owner.rate = 1;
    if (write === 'rate') v.rate = 3;
    else v.seek(700);
    owner.rate = -1;
    expect(x(2040)).toBeCloseTo(390);
    owner.rate = 1;
    expect(x(2060)).toBeCloseTo(write === 'rate' ? 430 : 710);
  },
);
