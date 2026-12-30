import { describe, expect, it } from 'vitest';
import { sum } from '../../../src/engine/fold/channels.js';
import { checkPatch } from '../../../src/testing.js';
import type { Patch } from '../../../src/types.js';
import { wave } from '../../../src/values/motion/easing/wave.js';
import { keys, patch } from '../../../src/values/motion/patch.js';

interface Pose {
  x: number;
}
interface Part {
  id: string;
  ready?: boolean;
  seed?: number;
}

const changed = 'at(), step() or state() changed the subject';

describe('checkPatch on the subject', () => {
  it('sees a state factory change the subject on its first call', () => {
    const p = patch<Part, Pose, { n: number }>(100, () => ({ x: 1 }), {
      writes: ['x'],
      state: (s) => {
        s.ready = true;
        return { n: 0 };
      },
    });
    expect(checkPatch(p, { subject: { id: 'a' } })).toEqual([changed]);
  });

  it('sees a change made only by the last fresh runs', () => {
    let runs = 0;
    const p = patch<Part, Pose, { run: number }>(100, () => ({ x: 1 }), {
      writes: ['x'],
      state: () => ({ run: runs++ }),
      step: (st, _dt, s) => {
        if (st.run >= 4) s.seed = st.run;
      },
    });
    expect(checkPatch(p, { subject: { id: 'a' } })).toContain(changed);
  });
});

describe('checkPatch reads at as a mix would', () => {
  it('reads a patch with no duration at phase 0 alone', () => {
    const p = patch<Part, Pose>(
      0,
      (phase) => {
        if (phase !== 0) throw new Error(`phase ${phase}`);
        return { x: 1 };
      },
      { writes: ['x'] },
    );
    expect(checkPatch(p, { subject: { id: 'a' } })).toEqual([]);
  });

  it('reads at no earlier than the last step', () => {
    const p = patch<Part, Pose, { last: number }>(
      100,
      (_p, _s, st) => {
        if (st.timestamp < st.state.last) throw new Error('read before the last step');
        return { x: st.timestamp - st.state.last };
      },
      {
        writes: ['x'],
        state: () => ({ last: 0 }),
        step: (s, _dt, _subject, st) => {
          s.last = st.timestamp;
        },
      },
    );
    expect(checkPatch(p, { subject: { id: 'a' } })).toEqual([]);
  });

  it('runs the timestamp on through the pass', () => {
    const p = patch<Part, Pose & { y: number }>(
      100,
      (_p, _s, st) => (st.timestamp >= 50 ? { x: 1, y: 1 } : { x: 1 }),
      { writes: ['x'] },
    );
    expect(checkPatch(p, { subject: { id: 'a' }, steps: 0 })).toEqual([
      'at() writes y, which is not in writes',
    ]);
  });
});

describe('checkPatch on what at writes', () => {
  it('names a stray channel written only in the second run', () => {
    let reads = 0;
    const p = patch<Part, Pose & { y: number }>(
      100,
      () => (reads++ < 5 ? { x: 1 } : { x: 1, y: 1 }),
      { writes: ['x'] },
    );
    expect(checkPatch(p, { subject: { id: 'a' } })).toEqual([
      'at() writes y, which is not in writes',
    ]);
  });

  it('names a stray symbol channel', () => {
    const debug = Symbol('debug');
    const p = patch<Part, Pose>(100, () => ({ x: 1, [debug]: true }) as Partial<Pose>, {
      writes: ['x'],
    });
    expect(checkPatch(p, { subject: { id: 'a' } })).toEqual([
      'at() writes Symbol(debug), which is not in writes',
    ]);
  });

  it('reports a null delta rather than throwing', () => {
    const p = patch<Part, Pose>(
      100,
      (phase) => (phase === 1 ? (null as unknown as Partial<Pose>) : { x: 1 }),
      { writes: ['x'] },
    );
    expect(checkPatch(p, { subject: { id: 'a' } })).toEqual([
      'at() gives null, not an object of channels',
    ]);
  });
});

describe('checkPatch on state', () => {
  it('calls step on its patch, as a mix does', () => {
    const base = patch<Part, Pose, { n: number }>(100, (_p, _s, st) => ({ x: st.state.n }), {
      writes: ['x'],
      state: () => ({ n: 0 }),
    });
    const custom = {
      ...base,
      gain: 2,
      step(s: { n: number }) {
        s.n += this.gain;
      },
    };
    expect(checkPatch(custom, { subject: { id: 'a' } })).toEqual([]);
  });

  it('sees a nested object every fresh state shares', () => {
    const point = { x: 0 };
    const p = patch<Part, Pose, { point: { x: number } }>(100, () => ({ x: 1 }), {
      writes: ['x'],
      state: () => ({ point }),
      step: (s) => {
        s.point.x = 5;
      },
    });
    expect(checkPatch(p, { subject: { id: 'a' } })).toEqual([
      'state() hands every subject the same state.point, so they share state',
    ]);
  });

  it('compares each run where it landed, before the next run can reach it', () => {
    const shared = { n: 0 };
    let runs = 0;
    const p = patch<Part, Pose, { inner: { n: number } }>(100, () => ({ x: 1 }), {
      writes: ['x'],
      state: () => {
        runs++;
        shared.n = 0;
        return { inner: shared };
      },
      step: (s) => {
        s.inner.n = runs;
      },
    });
    expect(checkPatch(p, { subject: { id: 'a' } })).toContain(
      'step() lands somewhere else from the same start and steps',
    );
  });
});

it('uses distinct sampled frame times for stepMs zero', () => {
  const times: number[] = [];
  const p = patch<Part, Pose, { last: number }>(
    0,
    (_phase, _subject, at) => {
      expect(at.timestamp).toBe(at.state.last);
      return { x: 1 };
    },
    {
      writes: ['x'],
      state: () => ({ last: 0 }),
      step: (state, dt, _subject, at) => {
        expect(dt).toBe(1000 / 60);
        expect(at.timestamp).toBeGreaterThan(state.last);
        state.last = at.timestamp;
        times.push(at.timestamp);
      },
    },
  );
  expect(checkPatch(p, { subject: { id: 'a' }, stepMs: 0, steps: 2 })).toEqual([]);
  expect(times.slice(0, 2)).toEqual([1000 / 60, 2000 / 60]);
});

it('compares per-owner kept step values', () => {
  let counter = 0;
  const owner = {};
  const p = patch<Part, Pose>(0, () => ({ x: 1 }), {
    writes: ['x'],
    step: (_state, _dt, _subject, at) => {
      at.keep(owner, () => ++counter);
    },
  });
  expect(checkPatch(p, { subject: { id: 'a' } })).toEqual([
    'step() lands somewhere else from the same start and steps',
  ]);
});

it.each([false, true])(
  'does not compare different starts as a step result, with step %s',
  (steps) => {
    let id = 0;
    const p = patch<Part, Pose, { id: number }>(0, () => ({ x: 1 }), {
      writes: ['x'],
      state: () => ({ id: id++ }),
      ...(steps ? { step: () => {} } : {}),
    });
    expect(checkPatch(p, { subject: { id: 'a' } })).toEqual([]);
  },
);

it('skips comparing outputs of equivalent callbacks given different valid states', () => {
  let id = 0;
  const p = patch<Part, Pose, { id: number }>(0, (_phase, _s, at) => ({ x: at.state.id }), {
    writes: ['x'],
    state: () => ({ id: id++ }),
  });
  expect(checkPatch(p, { subject: { id: 'a' } })).toEqual([]);
});

it('detects mutable objects captured by independent keep initializers', () => {
  const owner = {};
  const shared = { x: 1 };
  const p = patch<Part, Pose>(0, (_phase, _s, at) => at.keep(owner, () => shared), {
    writes: ['x'],
  });
  expect(checkPatch(p, { subject: { id: 'a' } })).toEqual([
    'setting.keep() shares mutable kept[0] between records',
  ]);
});

it('checks the default clone for kept values even with a custom patch clone', () => {
  const owner = {};
  const p = patch<Part, Pose, { x: number }>(
    0,
    (_phase, _s, at) => ({
      x: at.keep(owner, () => ({ helper: () => 2 })).helper(),
    }),
    {
      writes: ['x'],
      state: () => ({ x: 0 }),
      clone: (state) => ({ ...state }),
    },
  );
  expect(checkPatch(p, { subject: { id: 'a' } })).toEqual([
    expect.stringMatching(/^default clone\(\) of setting.keep\(\) value threw:/),
  ]);
});

it('compares kept owner order between steps from the same start', () => {
  const a = {};
  const b = {};
  let place = 0;
  const p = patch<Part, Pose>(0, () => ({ x: 1 }), {
    writes: ['x'],
    step: (_state, _dt, _subject, at) => {
      const order = place++ % 2 === 0 ? [a, b] : [b, a];
      for (const owner of order) at.keep(owner, () => (owner === a ? 1 : 2));
    },
  });
  expect(checkPatch(p, { subject: { id: 'a' }, steps: 1 })).toEqual([
    'step() lands somewhere else from the same start and steps',
  ]);
});

it('keeps phase zero for an endless patch while checking its changing elapsed time', () => {
  const p = patch<Part, Pose & { stray: number }>(
    Infinity,
    (phase, _subject, at) => {
      expect(phase).toBe(0);
      return at.elapsed > 100 ? { x: 1, stray: 2 } : { x: 1 };
    },
    { writes: ['x'] },
  );
  expect(checkPatch(p, { subject: { id: 'a' } })).toEqual([
    'at() writes stray, which is not in writes',
  ]);
});

it('checks inherited declared fields without reading unused non-enumerable getters', () => {
  let count = 0;
  class Delta {
    get x() {
      return count++;
    }
    get debug() {
      throw new Error('unused');
    }
  }
  const p = patch<Part, Pose>(100, () => new Delta(), { writes: ['x'] });
  expect(checkPatch(p, { subject: { id: 'a' } })).toEqual([
    'at() gives a different delta for the same phase, subject and state',
  ]);
});

it('compares a deterministic keep owned by its per-record state', () => {
  const p = patch<Part, Pose, { count: number }>(
    0,
    (_phase, _subject, st) => ({
      x: st.keep(st.state, () => ({ n: 0 })).n,
    }),
    {
      writes: ['x'],
      state: () => ({ count: 0 }),
      step: (_state, _dt, _subject, st) => {
        st.keep(st.state, () => ({ n: 0 })).n++;
      },
    },
  );
  expect(checkPatch(p, { subject: { id: 'a' } })).toEqual([]);
});

describe('checkPatch plays every patch form through warmup', () => {
  it('reports a throw on the first warmup read', () => {
    let first = true;
    const p = patch<Part, Pose, object>(
      100,
      () => {
        if (first) {
          first = false;
          throw new Error('first read');
        }
        return { x: 1 };
      },
      { writes: ['x'], state: () => ({}), step: () => {} },
    );
    expect(checkPatch(p, { subject: { id: 'a' } })).toContain('at() threw: first read');
  });

  it('cues a class-backed patch on its original receiver', () => {
    class PrivatePatch {
      readonly form = 'fn' as const;

      #duration = 100;
      readonly writes = ['x'] as const;
      get duration() {
        return this.#duration;
      }
      at() {
        return { x: this.#duration };
      }
    }

    expect(checkPatch<Part, Pose>(new PrivatePatch(), { subject: { id: 'a' } })).toEqual([]);
  });
});

it('reports a subject mutation that changes own-key order', () => {
  const subject = { base: 1, overlay: 2 } as { base?: number; overlay: number };
  const p = patch<typeof subject, Pose>(
    100,
    (_phase, s) => {
      const base = s.base;
      delete s.base;
      s.base = base;
      return { x: 1 };
    },
    { writes: ['x'] },
  );
  expect(checkPatch(p, { subject })).toContain(changed);
});

it('pairs nested keep owners across fresh records', () => {
  const p = patch<Part, Pose, { cache: object }>(
    100,
    (_phase, _subject, setting) => {
      setting.keep(setting.state.cache, () => ({ count: 0 }));
      return { x: 1 };
    },
    {
      writes: ['x'],
      state: () => ({ cache: {} }),
      step: (state, _dt, _subject, setting) => {
        setting.keep(state.cache, () => ({ count: 0 })).count++;
      },
    },
  );
  expect(checkPatch(p, { subject: { id: 'a' } })).toEqual([]);
});

it('checks the live state of a keys patch after stepping', () => {
  const source = keys<Part, Pose>(100, [{ at: 0, delta: { x: 1 } }]);
  const { form, duration, writes, keys: tracks } = source;
  const p: Patch<Part, Pose, { count: number }> = {
    form,
    duration,
    writes,
    keys: tracks,
    at: () => ({ x: 1 }),
    state: () => ({ count: 0 }),
    step: (state: { count: number }) => {
      state.count++;
    },
    clone: () => ({ count: 0 }),
  };
  expect(checkPatch(p, { subject: { id: 'a' } })).toContain(
    'clone() gives a state unequal to the one it was given',
  );
});

it('folds a copied wave through its own declared channel', () => {
  const p = wave<Part, Pose>(100, { depth: { x: 1 } });
  const bases: number[] = [];
  const x = {
    ...sum(),
    rest: 10,
    fold: (base: number, value: number, weight: number) => {
      bases.push(base);
      return base + value * weight;
    },
  };
  const copy = { ...p, wave: { depth: { x: 1 }, kit: { x } } };
  expect(checkPatch(copy, { subject: { id: 'a' } })).toEqual([]);
  expect(bases).toContain(10);
});

it('runs the first read before later steps use its keep cache', () => {
  const p = patch<Part, Pose, object>(
    100,
    (_phase, _subject, setting) => {
      setting.keep(setting.state, () => ({ n: 0 }));
      return { x: 1 };
    },
    {
      writes: ['x'],
      state: () => ({}),
      step: (state, _dt, _subject, setting) => {
        setting.keep(state, () => {
          throw new Error('first read has not initialized keep');
        });
      },
    },
  );
  expect(checkPatch(p, { subject: { id: 'a' } })).toEqual([]);
});
