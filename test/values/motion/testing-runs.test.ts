import { describe, expect, it } from 'vitest';
import { checkPatch } from '../../../src/testing.js';
import { patch } from '../../../src/values/motion/patch.js';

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
