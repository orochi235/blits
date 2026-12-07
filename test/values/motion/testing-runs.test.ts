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
      'at() gives a different delta for the same phase, subject and state',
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
