import { runInNewContext } from 'node:vm';
import { describe, expect, it } from 'vitest';
import { checkPatch } from '../../../src/testing.js';
import { patch } from '../../../src/values/motion/patch.js';

interface Pose {
  x: number;
}

declare const Buffer: { from(bytes: number[]): Uint8Array };

/** A patch that writes x and calls `touch` on its subject each read. */
const touching = <I>(touch: (s: I) => void = () => {}) =>
  patch<I, Pose>(
    100,
    (_p, s) => {
      touch(s);
      return { x: 1 };
    },
    { writes: ['x'] },
  );

/** A patch whose state `state` makes and `clone` copies. */
const cloning = <S>(state: () => S, clone: (s: S) => S) =>
  patch<object, Pose, S>(100, () => ({ x: 1 }), { writes: ['x'], state, clone });

const changed = 'at(), step() or state() changed the subject';

describe('checkPatch on the subject', () => {
  it('sees a byte changed in a Node Buffer', () => {
    const subject = { bytes: Buffer.from([1, 2]) };
    const p = touching<typeof subject>((s) => {
      s.bytes[0] = (s.bytes[0] as number) + 1;
    });
    expect(checkPatch(p, { subject })).toContain(changed);
  });

  it('passes a subject holding a Map or Set subclass that nothing changes', () => {
    class Selection extends Set<number> {}
    class Cache extends Map<string, number> {}
    const subject = { picked: new Selection([1]), cache: new Cache([['a', 1]]) };
    expect(checkPatch(touching(), { subject })).toEqual([]);
  });

  it('takes a class instance whose own field covers an inherited getter', () => {
    class Base {
      get id(): string {
        return 'base';
      }
    }
    class Leaf extends Base {
      constructor() {
        super();
        // As a JavaScript class field is: defined, not assigned, so it may cover the getter.
        Object.defineProperty(this, 'id', { value: 'leaf', enumerable: true, writable: true });
      }
    }
    expect(checkPatch(touching(), { subject: new Leaf() })).toEqual([]);
  });

  it('sees a change to a symbol-keyed or nonenumerable property', () => {
    const status = Symbol('status');
    const subject = { [status]: 'idle' } as { [status]: string; count?: number };
    Object.defineProperty(subject, 'count', { value: 0, writable: true, enumerable: false });
    const bySymbol = touching<typeof subject>((s) => {
      s[status] = 'busy';
    });
    expect(checkPatch(bySymbol, { subject })).toContain(changed);
    subject[status] = 'idle';
    const hidden = touching<typeof subject>((s) => {
      s.count = (s.count as number) + 1;
    });
    expect(checkPatch(hidden, { subject })).toContain(changed);
  });
});

describe('checkPatch on a clone', () => {
  it('refuses a clone that splits one object the state holds in two places', () => {
    const p = cloning(
      () => {
        const counter = { n: 0 };
        return { a: counter, b: counter };
      },
      (s) => ({ a: { ...s.a }, b: { ...s.b } }),
    );
    expect(checkPatch(p, { subject: {} })).toEqual([
      'clone() gives a state unequal to the one it was given',
    ]);
  });

  it('refuses a clone with another pattern', () => {
    const p = cloning(
      () => ({ re: /foo/i }),
      () => ({ re: /bar/i }),
    );
    expect(checkPatch(p, { subject: {} })).toEqual([
      'clone() gives a state unequal to the one it was given',
    ]);
  });

  it('sees a mutable object shared behind a frozen one', () => {
    const p = cloning(
      () => ({ node: Object.freeze({ values: [] as number[] }) }),
      (s) => ({ ...s }),
    );
    expect(checkPatch(p, { subject: {} })).toEqual([
      'clone() shares state.node.values with the state it was given, so changing the copy changes it',
    ]);
  });

  it('sees a shared map key', () => {
    const p = cloning(
      () => new Map([[{ id: 1 }, 1]]),
      (s) => new Map(s),
    );
    expect(checkPatch(p, { subject: {} })).toEqual([
      'clone() shares state key 0 with the state it was given, so changing the copy changes it',
    ]);
  });

  it("sees a view onto the state's own bytes", () => {
    const p = cloning(
      () => new Uint8Array([1, 2]),
      (s) => s.subarray(),
    );
    expect(checkPatch(p, { subject: {} })).toEqual([
      'clone() shares state.buffer with the state it was given, so changing the copy changes it',
    ]);
  });
});

it('detects a subject frozen by the patch', () => {
  expect(checkPatch(touching(Object.freeze), { subject: { id: 'row' } })).toContain(changed);
});

it('detects subject buffer bytes changed through another view', () => {
  const subject = { buf: new SharedArrayBuffer(1) };
  const p = touching<typeof subject>(({ buf }) => {
    new Uint8Array(buf)[0] = 1;
  });
  expect(checkPatch(p, { subject })).toContain(changed);
});

it('checks view bytes from another realm', () => {
  const bytes = runInNewContext('new Uint8Array([0, 1])') as Uint8Array;
  expect(checkPatch(touching(), { subject: { bytes } })).toEqual([]);
  const p = touching<{ bytes: Uint8Array }>((s) => {
    s.bytes[0] = 2;
  });
  expect(checkPatch(p, { subject: { bytes } })).toContain(changed);
});

it('compares the packed private fields of a cloned class instance', () => {
  class Counter {
    #value: number;
    constructor(value: number) {
      this.#value = value;
    }
    get value(): number {
      return this.#value;
    }
  }
  const p = patch<object, Pose, Counter>(0, () => ({ x: 1 }), {
    writes: ['x'],
    state: () => new Counter(1),
    clone: () => new Counter(0),
    pack: (state) => state.value,
    unpack: (value) => new Counter(value as number),
  });
  expect(checkPatch(p, { subject: {} })).toContain(
    'clone() gives a state with different packed data',
  );
});

it('reports a class prototype lost by the default clone', () => {
  class Counter {
    get value(): number {
      return 1;
    }
  }
  const p = patch<object, Pose, Counter>(0, (_p, _s, at) => ({ x: at.state.value }), {
    writes: ['x'],
    state: () => new Counter(),
  });
  expect(checkPatch(p, { subject: {} })).toEqual([
    'default clone() gives an unequal state; provide patch.clone to preserve it',
  ]);
});

it('reports changing the subject even when a later sample undoes the change', () => {
  const subject = { list: [2, 1] };
  const p = patch<typeof subject, Pose>(
    100,
    (phase, s) => {
      if (phase === 0) s.list.sort((a, b) => a - b);
      if (phase === 1) s.list.reverse();
      return { x: 1 };
    },
    { writes: ['x'] },
  );
  expect(checkPatch(p, { subject })).toEqual([changed]);
  expect(subject.list).toEqual([2, 1]);
});
