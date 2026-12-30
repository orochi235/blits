import { runInNewContext } from 'node:vm';
import { describe, expect, it, vi } from 'vitest';
import { equal, sharedIn, snapshot } from '../../../src/testing/deep.js';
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

it('compares a buffer the subject transferred away, and the views left on it', () => {
  const holding = () => {
    const buffer = new ArrayBuffer(4);
    return { buffer, bytes: new Uint8Array(buffer, 1), data: new DataView(buffer, 1) };
  };
  const transfer = ({ buffer }: { buffer: ArrayBuffer }) =>
    structuredClone(buffer, { transfer: [buffer] });
  const subject = holding();
  transfer(subject);
  expect(checkPatch(touching(), { subject })).toEqual([]);
  const live = holding();
  const p = touching<typeof live>((s) => {
    if (s.buffer.byteLength > 0) transfer(s);
  });
  expect(checkPatch(p, { subject: live })).toEqual([changed]);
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

it('keeps overlapping typed and DataView regions on one backing buffer', () => {
  const state = () => {
    const bytes = new ArrayBuffer(12);
    return { a: new Uint8Array(bytes, 2, 4), b: new DataView(bytes, 3, 3) };
  };
  const preserved = cloning(state, ({ a, b }) => {
    const buffer = a.buffer.slice(0);
    return {
      a: new Uint8Array(buffer, a.byteOffset, a.length),
      b: new DataView(buffer, b.byteOffset, b.byteLength),
    };
  });
  const split = cloning(state, ({ a, b }) => ({
    a: new Uint8Array(a.buffer.slice(0), a.byteOffset, a.length),
    b: new DataView(b.buffer.slice(0), b.byteOffset, b.byteLength),
  }));
  expect(checkPatch(preserved, { subject: {} })).toEqual([]);
  expect(checkPatch(split, { subject: {} })).toEqual([
    'clone() gives a state unequal to the one it was given',
  ]);
});

it('takes a copy of a view without the rest of its buffer', () => {
  const state = () => {
    const pool = Float32Array.of(9, 9, 1, 2);
    return { vel: pool.subarray(2), data: new DataView(new ArrayBuffer(8), 4) };
  };
  const copying = (change: number) =>
    cloning(state, ({ vel, data }) => {
      const copy = { vel: vel.slice(), data: new DataView(data.buffer.slice(4)) };
      copy.vel[1] = (copy.vel[1] as number) + change;
      return copy;
    });
  expect(checkPatch(copying(0), { subject: {} })).toEqual([]);
  expect(checkPatch(copying(1), { subject: {} })).toEqual([
    'clone() gives a state unequal to the one it was given',
  ]);
});

it('refuses a copied view cut off from the buffer the state also holds', () => {
  const p = cloning(
    () => {
      const pool = new Float32Array(4);
      return { pool: pool.buffer, vel: pool.subarray(2) };
    },
    ({ pool, vel }) => ({ pool: pool.slice(0), vel: vel.slice() }),
  );
  expect(checkPatch(p, { subject: {} })).toEqual([
    'clone() gives a state unequal to the one it was given',
  ]);
});

it('checks buffer and typed view metadata and preserves their cycles', () => {
  const tag = Symbol('tag');
  const buffer = Object.assign(new ArrayBuffer(4), { note: { count: 1 } });
  const view = Object.assign(new Uint8Array(buffer), { [tag]: { count: 1 } });
  Object.assign(buffer, { view });
  const subject = { view };
  expect(checkPatch(touching(), { subject })).toEqual([]);
  expect(
    checkPatch(
      touching<typeof subject>((s) => {
        s.view[tag].count++;
      }),
      { subject },
    ),
  ).toContain(changed);
  expect(
    checkPatch(
      touching<typeof subject>(() => {
        buffer.note.count++;
      }),
      { subject },
    ),
  ).toContain(changed);
  const shared = { count: 1 };
  const p = cloning(
    () => Object.assign(new Uint8Array(1), { note: shared }),
    (source) => Object.assign(source.slice(), { note: { ...source.note } }),
  );
  expect(checkPatch(p, { subject: {} })).toContain(
    'state() hands every subject the same state.note, so they share state',
  );
});

it('reads foreign collection and standalone buffer contents', () => {
  const subject = runInNewContext(
    '({ map: new Map(), set: new Set(), buffer: new ArrayBuffer(2), date: new Date(0) })',
  ) as {
    map: Map<string, number>;
    set: Set<number>;
    buffer: ArrayBuffer;
    date: Date;
  };
  expect(checkPatch(touching(), { subject })).toEqual([]);
  for (const touch of [
    (s: typeof subject) => s.map.set('seen', (s.map.get('seen') ?? 0) + 1),
    (s: typeof subject) => s.set.add(s.set.size),
    (s: typeof subject) => {
      const bytes = new Uint8Array(s.buffer);
      bytes[0] = (bytes[0] as number) + 1;
    },
    (s: typeof subject) => s.date.setTime(s.date.getTime() + 1),
  ])
    expect(checkPatch(touching(touch), { subject })).toContain(changed);
});

it('detects independently wrapped shared storage and restores bytes', () => {
  const state = () => {
    const view = new Uint8Array(new SharedArrayBuffer(4));
    view[0] = 17;
    return { view };
  };
  const defaults = patch<object, Pose, ReturnType<typeof state>>(0, () => ({ x: 1 }), {
    writes: ['x'],
    state,
  });
  expect(checkPatch(defaults, { subject: {} })).toEqual([
    'default clone() shares state.view.buffer; provide patch.clone to copy it independently',
  ]);
  const p = cloning(state, (s) => structuredClone(s));
  expect(checkPatch(p, { subject: {} })).toEqual([
    'clone() shares state.view.buffer with the state it was given, so changing the copy changes it',
  ]);
  const independent = cloning(state, ({ view }) => {
    const copy = state();
    copy.view.set(view);
    return copy;
  });
  expect(checkPatch(independent, { subject: {} })).toEqual([]);
  const source = state();
  const alias = cloning(
    () => source,
    (s) => structuredClone(s),
  );
  checkPatch(alias, { subject: {} });
  expect(source.view[0]).toBe(17);
});

it('checks whether independently unpacked records share mutable state', () => {
  const cached = { count: 0 };
  const p = patch<object, Pose, typeof cached>(0, () => ({ x: 1 }), {
    writes: ['x'],
    state: () => ({ count: 0 }),
    pack: (state) => state.count,
    unpack: () => cached,
  });
  expect(checkPatch(p, { subject: {} })).toEqual(['unpack() shares mutable state between records']);
});

it.each(['clone', 'pack'] as const)('checks whether %s freezes its input', (hook) => {
  const p = patch<object, Pose, { n: number }>(0, () => ({ x: 1 }), {
    writes: ['x'],
    state: () => ({ n: 1 }),
    clone: (s) => ({ ...(hook === 'clone' ? Object.freeze(s) : s) }),
    pack: (s) => (hook === 'pack' ? Object.freeze(s) : s).n,
    unpack: (n) => ({ n: n as number }),
  });
  expect(checkPatch(p, { subject: {} })).toEqual([`${hook}() changed the state it was given`]);
});

it('checks shared bytes in stored data before unpacking can separate them', () => {
  const independent = (view: Uint8Array) => {
    const own = new Uint8Array(new SharedArrayBuffer(view.length));
    own.set(view);
    return own;
  };
  const p = patch<object, Pose, Uint8Array>(0, () => ({ x: 1 }), {
    writes: ['x'],
    state: () => independent(Uint8Array.of(17)),
    clone: independent,
    pack: (s) => s,
    unpack: (stored) => independent(stored as Uint8Array),
  });
  expect(checkPatch(p, { subject: {} })).toEqual([
    'pack() leaves stored data.buffer sharing mutable storage with live state',
  ]);
});

it('re-packs restored state to compare private values', () => {
  class Counter {
    #n: number;
    constructor(n: number) {
      this.#n = n;
    }
    get n() {
      return this.#n;
    }
  }
  const p = patch<object, Pose, Counter>(0, () => ({ x: 1 }), {
    writes: ['x'],
    state: () => new Counter(1),
    clone: (s) => new Counter(s.n),
    pack: (s) => s.n,
    unpack: () => new Counter(0),
  });
  expect(checkPatch(p, { subject: {} })).toEqual([
    'unpack(pack(state)) through structuredClone gives another state',
  ]);
});

it('detects replacing a subject’s object with an equal copy', () => {
  const original = { x: 1, y: 2 };
  const subject = { position: original };
  const p = touching<typeof subject>((s) => {
    s.position = { ...s.position };
  });
  expect(checkPatch(p, { subject })).toEqual([changed]);
  expect(subject.position).not.toBe(original);
});

it('detects mutations to a subject callback’s own data', () => {
  const subject = { onHit: Object.assign(() => {}, { count: 0 }) };
  expect(checkPatch(touching(), { subject })).toEqual([]);
  const p = touching<typeof subject>((s) => {
    s.onHit.count++;
  });
  expect(checkPatch(p, { subject })).toEqual([changed]);
});

it.each(['fixed', 'smaller', 'same'] as const)(
  'compares buffer resize capacity, %s replacement',
  (mode) => {
    type Buffer = new (size: number, options?: { maxByteLength: number }) => ArrayBuffer;
    const BufferType = ArrayBuffer as Buffer;
    const state = () => new BufferType(4, { maxByteLength: 16 });
    const p = cloning(state, () =>
      mode === 'fixed'
        ? new BufferType(4)
        : new BufferType(4, { maxByteLength: mode === 'same' ? 16 : 8 }),
    );
    expect(checkPatch(p, { subject: {} })).toEqual(
      mode === 'same' ? [] : ['clone() gives a state unequal to the one it was given'],
    );
  },
);

it('checks a shared buffer’s growth capacity', () => {
  type Buffer = new (size: number, options?: { maxByteLength: number }) => SharedArrayBuffer;
  const BufferType = SharedArrayBuffer as Buffer;
  const state = () => new BufferType(4, { maxByteLength: 16 });
  expect(checkPatch(cloning(state, state), { subject: {} })).toEqual([]);
  expect(
    checkPatch(
      cloning(state, () => new BufferType(4)),
      { subject: {} },
    ),
  ).toEqual(['clone() gives a state unequal to the one it was given']);
});

it('preserves a concurrent store when restoring an alias probe byte', () => {
  const source = new SharedArrayBuffer(1);
  const alias = structuredClone(source);
  const original = Atomics.compareExchange;
  const restore = vi.spyOn(Atomics, 'compareExchange').mockImplementation(((
    array: Uint8Array,
    i: number,
    expected: number,
    value: number,
  ) => {
    Atomics.store(new Uint8Array(source), 0, 42);
    return original(array, i, expected, value);
  }) as typeof Atomics.compareExchange);
  try {
    expect(sharedIn(alias, source, 'state')).toBe('state');
    expect(restore).toHaveBeenCalledTimes(4);
    expect(Atomics.load(new Uint8Array(source), 0)).toBe(42);
  } finally {
    restore.mockRestore();
  }
});

it.each([1, Number.POSITIVE_INFINITY])(
  'finds shared storage another thread writes during %s of its probes',
  (writes) => {
    const source = new SharedArrayBuffer(1);
    const alias = structuredClone(source);
    const original = Atomics.xor;
    let left = writes;
    const probe = vi.spyOn(Atomics, 'xor').mockImplementation(((
      array: Uint8Array,
      i: number,
      value: number,
    ) => {
      const was = original(array, i, value);
      if (left-- > 0) Atomics.store(new Uint8Array(source), 0, 42);
      return was;
    }) as typeof Atomics.xor);
    try {
      expect(sharedIn(alias, source, 'state')).toBe('state');
      expect(Atomics.load(new Uint8Array(source), 0)).toBe(42);
    } finally {
      probe.mockRestore();
    }
  },
);

it('tells apart shared buffers whose first bytes are each other’s complement', () => {
  const source = new SharedArrayBuffer(1);
  const copy = new SharedArrayBuffer(1);
  new Uint8Array(source)[0] = 255;
  expect(sharedIn(copy, source, 'state')).toBeUndefined();
  expect(new Uint8Array(copy)[0]).toBe(0);
});

it('diagnoses a clone sharing a callable’s writable property', () => {
  const p = cloning(
    () => ({ counter: Object.assign(() => 1, { count: 0 }) }),
    (s) => ({ ...s }),
  );
  expect(checkPatch(p, { subject: {} })).toEqual([
    'clone() shares state.counter with the state it was given, so changing the copy changes it',
  ]);
});

it('does not report a shared callback without its own mutable data', () => {
  function read() {
    return 1;
  }
  const p = cloning(
    () => ({ read }),
    (s) => ({ ...s }),
  );
  expect(checkPatch(p, { subject: {} })).toEqual([]);
});

it('takes a state that names a class or a function with methods', () => {
  class Spring {
    static readonly rest = { x: 0 };
    x = 0;
    step() {
      this.x++;
    }
  }
  function Legacy() {}
  Legacy.prototype.step = () => {};
  const ease = Object.assign((t: number) => t, { overshoot: (s: number) => s });
  const p = cloning(
    () => ({ ease, Legacy, Spring, Bytes: Float32Array, List: Array, t: 0 }),
    (s) => ({ ...s }),
  );
  expect(checkPatch(p, { subject: {} })).toEqual([]);
});

it('sees data shared on a method of a callable', () => {
  const read = Object.assign(() => 1, { next: Object.assign(() => 2, { count: 0 }) });
  const p = cloning(
    () => ({ read }),
    (s) => ({ ...s }),
  );
  expect(checkPatch(p, { subject: {} })).toContain(
    'state() hands every subject the same state.read.next, so they share state',
  );
});

it('checks long state graphs without recursing on every link', () => {
  type Link = { next: Link | null };
  const list = () => {
    let head: Link | null = null;
    for (let i = 0; i < 12_000; i++) head = { next: head };
    return { head };
  };
  const p = patch<object, Pose, ReturnType<typeof list>>(0, () => ({ x: 1 }), {
    writes: ['x'],
    state: list,
    clone: list,
  });
  expect(checkPatch(p, { subject: {} })).toEqual([]);
});

it('keeps serialization diagnostics out of comparisons while detecting dropped private state', () => {
  let capture = 0;
  class Counter {
    #n: number;
    constructor(n: number) {
      this.#n = n;
    }
    read() {
      return this.#n;
    }
  }
  const p = patch<object, Pose, Counter>(0, (_p, _s, st) => ({ x: st.state.read() }), {
    writes: ['x'],
    state: () => new Counter(7),
    clone: (state) => new Counter(state.read()),
    pack: (state) => ({ value: state.read(), capture: ++capture }),
    unpack: (data) => new Counter((data as { value: number }).value),
  });
  expect(checkPatch(p, { subject: {} })).toEqual([]);
  expect(checkPatch({ ...p, unpack: () => new Counter(0) }, { subject: {} })).toEqual([
    'unpack(pack(state)) through structuredClone gives another state',
  ]);
});

describe('checkPatch on a callback that carries data', () => {
  const unequal = 'clone() gives a state unequal to the one it was given';
  type Counter = (() => number) & { count: number };
  const counting = (count: number): Counter => {
    const counter = (() => counter.count) as Counter;
    counter.count = count;
    return counter;
  };
  const holding = (clone: (count: number) => Counter) =>
    checkPatch(
      cloning(
        () => ({ counter: counting(1) }),
        ({ counter }) => ({ counter: clone(counter.count) }),
      ),
      { subject: {} },
    );

  it('takes a clone with a copy of it, and refuses one with other data or other code', () => {
    expect(holding(counting)).toEqual([]);
    expect(holding((n) => counting(n + 1))).toEqual([unequal]);
    expect(holding((count) => Object.assign(() => 0, { count }))).toEqual([unequal]);
  });

  it('takes a copy of a function with a prototype and methods of its own', () => {
    const make = (count: number) =>
      Object.assign(
        function read() {
          return count;
        },
        { count, reset: (n: number) => n },
      );
    const p = cloning(
      () => make(1),
      (s) => make(s.count),
    );
    expect(checkPatch(p, { subject: {} })).toEqual([]);
  });

  it('refuses a copy whose prototype lost what it inherited', () => {
    const base = { hello: () => 1 };
    const make = (count: number, parent?: object) => {
      const made = Object.assign(function Made() {}, { count });
      if (parent !== undefined) Object.setPrototypeOf(made.prototype, parent);
      return made;
    };
    const check = (parent?: object) =>
      checkPatch(
        cloning(
          () => make(1, base),
          (s) => make(s.count, parent),
        ),
        { subject: {} },
      );
    expect(check()).toEqual([unequal]);
    expect(check(base)).toEqual([]);
    const generator = () => Object.assign(function* () {}, { count: 1 });
    expect(checkPatch(cloning(generator, generator), { subject: {} })).toEqual([]);
  });

  it('still wants the same function where it carries none', () => {
    const make = () => ({ ease: (u: number) => u });
    const p = cloning(make, make);
    expect(checkPatch(p, { subject: {} })).toEqual([unequal]);
  });

  it('keeps what a sample or a landing held when the callback changes later', () => {
    const f = counting(0);
    let calls = 0;
    const sampled = patch<object, { f: Counter }>(
      100,
      (phase) => {
        // Another count each replay, gone by the pass's end.
        f.count = phase === 0.25 ? ++calls : 9;
        return { f };
      },
      { writes: ['f'] },
    );
    expect(checkPatch(sampled, { subject: {} })).toEqual([
      'at() gives a different delta for the same phase, subject and state',
    ]);
    const landing = patch<object, Pose, { f: Counter }>(0, () => ({ x: 1 }), {
      writes: ['x'],
      state: () => {
        f.count = 0;
        return { f };
      },
      step: ({ f }) => {
        f.count = ++calls;
      },
      clone: ({ f }) => ({ f: counting(f.count) }),
    });
    expect(checkPatch(landing, { subject: {} })).toContain(
      'step() lands somewhere else from the same start and steps',
    );
  });

  it('counts a subject’s callback data as its own, but not its methods or a class’s statics', () => {
    class Row {
      static drawn = 0;
      x = 0;
    }
    const subject = {
      Row,
      onHit: Object.assign(() => {}, { count: 0, log: Object.assign(() => {}, { lines: 0 }) }),
    };
    type S = typeof subject;
    const check = (touch: (s: S) => void) => checkPatch(touching(touch), { subject });
    expect(check((s) => s.Row.drawn++)).toEqual([]);
    expect(
      check((s) => {
        s.onHit.log = Object.assign(() => {}, { lines: 5 });
      }),
    ).toEqual([]);
    expect(check((s) => s.onHit.count++)).toEqual([changed]);
    expect(check((s) => s.onHit.log.lines++)).toEqual([changed]);
  });
});

it('sees an alias a copy breaks where the two share the object that hides it', () => {
  const point = Object.freeze({ x: 1 });
  const record = Object.freeze({ point });
  expect(equal({ record, point }, { record, point: { ...point } })).toBe(false);
  expect(equal({ point, record }, { point: { ...point }, record })).toBe(false);
  expect(equal({ record, point }, { record, point })).toBe(true);
  const view = new Uint8Array(4);
  const { buffer } = view;
  expect(equal({ view, buffer }, { view, buffer: buffer.slice(0) })).toBe(false);
  const read = Object.freeze(Object.assign(() => 1, { point }));
  const p = cloning(
    () => ({ read, point }),
    (s) => ({ ...s, point: Object.freeze({ ...s.point }) }),
  );
  expect(checkPatch(p, { subject: {} })).toEqual([
    'clone() gives a state unequal to the one it was given',
  ]);
});

it('refuses a copy of a view on shared memory that is not on shared memory', () => {
  const state = () => ({ view: new Int32Array(new SharedArrayBuffer(8), 4) });
  const unshared = cloning(state, ({ view }) => ({ view: Int32Array.from(view) }) as never);
  expect(checkPatch(unshared, { subject: {} })).toEqual([
    'clone() gives a state unequal to the one it was given',
  ]);
  const compact = cloning(state, ({ view }) => {
    const copy = new Int32Array(new SharedArrayBuffer(view.byteLength));
    copy.set(view);
    return { view: copy };
  });
  expect(checkPatch(compact, { subject: {} })).toEqual([]);
});

it('tells apart shared buffers when another thread stores a probe’s value in one', () => {
  const source = new SharedArrayBuffer(1);
  const copy = new SharedArrayBuffer(1);
  const original = Atomics.xor;
  const probe = vi.spyOn(Atomics, 'xor').mockImplementationOnce(((
    array: Uint8Array,
    i: number,
    mask: number,
  ) => {
    const was = original(array, i, mask);
    Atomics.store(new Uint8Array(source), 0, was ^ mask);
    return was;
  }) as typeof Atomics.xor);
  try {
    expect(sharedIn(copy, source, 'state')).toBeUndefined();
    expect(new Uint8Array(copy)[0]).toBe(0);
  } finally {
    probe.mockRestore();
  }
});

it('compares disjoint views by their bytes regardless of where they lie in a pool', () => {
  const pool = new ArrayBuffer(4);
  const at = (offset: number) => new Uint8Array(pool, offset, 2);
  expect(equal(at(0), at(2))).toBe(true);
  expect(equal([at(0), at(2)], [at(2), at(0)])).toBe(true);
});

it('refuses a clone that copies an array into an ordinary object', () => {
  const p = cloning(
    () => ({ samples: [1, 2] }),
    ({ samples }) => ({
      samples: Object.assign(Object.create(Object.getPrototypeOf(samples)), samples) as number[],
    }),
  );
  expect(checkPatch(p, { subject: {} })).toEqual([
    'clone() gives a state unequal to the one it was given',
  ]);
});

it('finds shared storage where another thread writes one probe away and puts it back', () => {
  const source = new SharedArrayBuffer(1);
  const alias = structuredClone(source);
  const bytes = new Uint8Array(source);
  const xor = Atomics.xor;
  const load = Atomics.load;
  let probed: number | undefined;
  const probe = vi.spyOn(Atomics, 'xor').mockImplementationOnce(((
    array: Uint8Array,
    i: number,
    mask: number,
  ) => {
    const was = xor(array, i, mask);
    probed = was ^ mask;
    Atomics.store(bytes, 0, 42);
    return was;
  }) as typeof Atomics.xor);
  const read = vi.spyOn(Atomics, 'load').mockImplementation(((array: Uint8Array, i: number) => {
    const value = load(array, i);
    if (probed !== undefined) Atomics.store(bytes, 0, probed);
    probed = undefined;
    return value;
  }) as typeof Atomics.load);
  try {
    expect(sharedIn(alias, source, 'state')).toBe('state');
  } finally {
    probe.mockRestore();
    read.mockRestore();
  }
});

it('blames a patch for the bytes a subject views, not the rest of their pool', () => {
  const pool = new ArrayBuffer(8);
  const at = (offset: number) => new Uint8Array(pool, offset, 2);
  let n = 0;
  const writing = (bytes: Uint8Array) =>
    touching(() => {
      bytes[0] = ++n;
    });
  const one = { a: at(0) };
  const two = { a: at(0), b: at(2) };
  expect(checkPatch(writing(at(4)), { subject: one })).toEqual([]);
  expect(checkPatch(writing(at(4)), { subject: two })).toEqual([]);
  expect(checkPatch(writing(at(2)), { subject: two })).toEqual([changed]);
  for (const subject of [
    { a: at(0), pool },
    { pool, a: at(0) },
  ])
    expect(checkPatch(writing(at(4)), { subject })).toEqual([changed]);
});

it('refuses a clone that splits or joins memory held through two shared buffers', () => {
  const unequal = 'clone() gives a state unequal to the one it was given';
  const fresh = (from: SharedArrayBuffer) => {
    const to = new SharedArrayBuffer(from.byteLength);
    new Uint8Array(to).set(new Uint8Array(from));
    return to;
  };
  type Pair = [SharedArrayBuffer, SharedArrayBuffer];
  const aliased = (): Pair => {
    const buffer = new SharedArrayBuffer(4);
    return [buffer, structuredClone(buffer)];
  };
  const split = ([a, b]: Pair): Pair => [fresh(a), fresh(b)];
  const joined = ([a]: Pair): Pair => {
    const buffer = fresh(a);
    return [buffer, structuredClone(buffer)];
  };
  const views = ([a, b]: Pair) => ({ a: new Uint8Array(a), b: new Uint8Array(b) });
  const check = (state: () => Pair, clone: (pair: Pair) => Pair) => [
    ...checkPatch(cloning(state, clone), { subject: {} }),
    ...checkPatch(
      cloning(
        () => views(state()),
        ({ a, b }) => views(clone([a.buffer, b.buffer])),
      ),
      { subject: {} },
    ),
  ];
  expect(check(aliased, split)).toEqual([unequal, unequal]);
  expect(check(aliased, joined)).toEqual([]);
  const apart = (): Pair => [new SharedArrayBuffer(4), new SharedArrayBuffer(4)];
  expect(check(apart, joined)).toEqual([unequal, unequal]);
  expect(check(apart, split)).toEqual([]);
});

it('compares both clones with the state they copy', () => {
  let calls = 0;
  const p = patch<{ id: string }, Pose, { n: number }>(100, () => ({ x: 1 }), {
    writes: ['x'],
    state: () => ({ n: 7 }),
    clone: (state) => (++calls % 2 === 0 ? { n: 0 } : { ...state }),
  });
  expect(checkPatch(p, { subject: { id: 'a' } })).toContain(
    'clone() gives a state unequal to the one it was given',
  );
});

it.each([
  [
    'Map entry',
    (good: boolean, capture: number) =>
      new Map([
        ['count', +good],
        ['capture', capture],
      ]),
  ],
  [
    'alias',
    (good: boolean) => {
      const right = { n: 1 };
      return { right, left: good ? right : { n: 0 } };
    },
  ],
  ['empty object', (good: boolean) => (good ? {} : undefined)],
  ['container kind', (good: boolean) => (good ? {} : [])],
  ['extra key', (good: boolean) => (good ? { n: 1 } : { n: 1, extra: true })],
] as const)('checks stable packed %s across unpack', (_name, encode) => {
  class State {
    constructor(privateValue: boolean) {
      this.#good = privateValue;
    }
    #good: boolean;
    packed(capture: number) {
      return encode(this.#good, capture);
    }
  }
  let capture = 0;
  const p = patch<object, Pose, State>(0, () => ({ x: 1 }), {
    writes: ['x'],
    state: () => new State(true),
    clone: () => new State(true),
    pack: (state) => state.packed(++capture),
    unpack: () => new State(false),
  });
  expect(checkPatch(p, { subject: {} })).toContain(
    'unpack(pack(state)) through structuredClone gives another state',
  );
});

it.each([false, true])('checks private clone state on its own record (stepped=%s)', (stepped) => {
  class State {
    #n: number;
    constructor(n: number) {
      this.#n = n;
    }
    count() {
      return this.#n;
    }
    reset() {
      this.#n = 0;
    }
  }
  let next = 7;
  const p = patch<object, Pose, State>(100, () => ({ x: 1 }), {
    writes: ['x'],
    state: () => new State(next++),
    ...(stepped ? { step: (state: State) => state.reset() } : {}),
    clone: (state) => new State(stepped ? 0 : state.count()),
    pack: (state) => state.count(),
    unpack: (n) => new State(n as number),
  });
  expect(checkPatch(p, { subject: {} })).toEqual(
    stepped ? ['clone() gives a state with different packed data'] : [],
  );
});

it('snapshots a view without copying its entire backing allocation', () => {
  const view = new Uint16Array(new ArrayBuffer(1024), 54, 2);
  view.set([7, 9]);
  const copy = snapshot(view);
  expect(Array.from(copy)).toEqual([7, 9]);
  expect(copy.buffer.byteLength).toBeLessThan(16);
});

it('compares independent pooled views by their own bytes', () => {
  const pool = new ArrayBuffer(20);
  const values = (at: number) => ({
    a: new Uint8Array(pool, at, 2),
    b: new Uint8Array(pool, at + 4, 2),
  });
  expect(equal(values(0), values(10))).toBe(true);
});

it('compares the bytes and relative offsets of overlapping views', () => {
  const view = (buffer: ArrayBuffer, offset: number) => ({
    a: new Uint8Array(buffer, offset, 4),
    b: new DataView(buffer, offset + 2, 2),
  });
  const buffer = new ArrayBuffer(12);
  new Uint8Array(buffer)[0] = 3;
  const a = view(buffer, 2);
  const b = view(new ArrayBuffer(8), 3);
  expect(equal(a, b)).toBe(true);
  expect(equal(a, { ...b, b: new DataView(new ArrayBuffer(2)) })).toBe(false);
});

it('does not report disjoint views sharing a pool as sharing state', () => {
  const pool = new ArrayBuffer(12);
  const source = { bytes: new Uint8Array(pool, 0, 4) };
  expect(sharedIn({ bytes: new Uint8Array(pool, 4, 4) }, source, 'state')).toBeUndefined();
  expect(sharedIn({ bytes: new Uint8Array(pool, 3, 4) }, source, 'state')).toBe(
    'state.bytes.buffer',
  );
});

it('compares stepped records that start with independent pooled views', () => {
  const pool = new ArrayBuffer(64);
  let next = 0;
  let turn = 0;
  type State = { a: Uint8Array; b: Uint8Array; n: number };
  const p = patch<object, Pose, State>(100, () => ({ x: 1 }), {
    writes: ['x'],
    state: () => ({
      a: new Uint8Array(pool, next++, 1),
      b: new Uint8Array(pool, next++, 1),
      n: 0,
    }),
    step: (state) => {
      state.n = ++turn;
    },
  });
  expect(checkPatch(p, { subject: {}, steps: 1 })).toContain(
    'step() lands somewhere else from the same start and steps',
  );
});
