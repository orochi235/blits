import { runInNewContext } from 'node:vm';
import { describe, expect, it } from 'vitest';
import { arrayCopy, clone, copy, copySample } from '../../../../src/engine/mix/debug/clone.js';
import { copyPose } from '../../../../src/engine/mix/debug/frame.js';

describe('clone copies what structuredClone copies', () => {
  const shared = [1, 2];
  const cyclic: Record<string, unknown> = { a: 1 };
  cyclic.self = cyclic;
  const extra = Object.assign([1, 2, 3], { tag: 'x' });
  // biome-ignore lint/suspicious/noSparseArray: a hole is the case under test
  const holey = [1, , 3];
  const bare = Object.create(null) as Record<string, unknown>;
  bare.x = 2;
  const values: unknown[] = [
    0,
    -0,
    Number.NaN,
    'text',
    undefined,
    null,
    true,
    10n,
    { x: 0.1, y: -0, z: Number.POSITIVE_INFINITY },
    { pos: [1, 2, 3], gain: 0.5, on: true },
    [1, [2, 3], { a: 4 }],
    { deep: { deeper: { deepest: 1 } } },
    { a: shared, b: shared },
    cyclic,
    extra,
    holey,
    bare,
    new Date(0),
    new Map([[1, 2]]),
    new Float64Array([1, 2]),
    { [Symbol('s')]: 1, plain: 2 },
  ];

  it('gives the same value, never the same object', () => {
    for (const v of values) {
      const a = clone(v);
      const b = structuredClone(v);
      expect(a).toStrictEqual(b);
      if (typeof v === 'object' && v !== null) expect(a).not.toBe(v);
    }
  });

  it('keeps an object met twice as one, and a cycle as a cycle', () => {
    const c = clone({ a: shared, b: shared });
    expect(c.a).toBe(c.b);
    const d = clone(cyclic);
    expect(d.self).toBe(d);
  });

  it('keeps a property beside the elements, and a hole', () => {
    expect((clone(extra) as unknown as { tag: string }).tag).toBe('x');
    expect(1 in (clone(holey) as unknown[])).toBe(false);
  });

  it('preserves numeric-looking names and holes created by getters', () => {
    const named = Object.assign(new Array(1), { '00': 42 });
    const after = clone(named);
    expect(after['00']).toBe(42);
    expect(Object.hasOwn(after, 0)).toBe(false);

    const deleted = [0, 1];
    Object.defineProperty(deleted, 0, {
      enumerable: true,
      get() {
        delete deleted[1];
        return 0;
      },
    });
    const copied = clone(deleted);
    expect(copied).toHaveLength(2);
    expect(Object.hasOwn(copied, 1)).toBe(false);
  });

  it('ignores an inherited enumerable property on a plain record', () => {
    Object.defineProperty(Object.prototype, 'cloneInherited', {
      configurable: true,
      enumerable: true,
      value: 42,
    });
    let keys: string[];
    try {
      keys = Object.keys(clone({ x: 1 }));
    } finally {
      Reflect.deleteProperty(Object.prototype, 'cloneInherited');
    }
    expect(keys).toEqual(['x']);
  });

  it('copies a buffer when first read and keeps views sharing that copy', () => {
    const bytes = new Uint8Array([1, 2, 3]);
    const tail = new DataView(bytes.buffer, 1);
    const record = clone({
      bytes,
      get change() {
        bytes.fill(4);
        return true;
      },
      tail,
      buffer: bytes.buffer,
    });
    expect([...record.bytes]).toEqual([1, 2, 3]);
    expect(record.tail.getUint8(0)).toBe(2);
    expect(record.bytes.buffer).toBe(record.buffer);
    expect(record.tail.buffer).toBe(record.buffer);
  });

  it('leaves out an element hidden from enumeration, as structuredClone does', () => {
    const hidden = Object.assign([1, 2], { tag: 'x' });
    Object.defineProperty(hidden, 0, { enumerable: false });
    const c = clone(hidden);
    expect(c).toStrictEqual(structuredClone(hidden));
    expect(0 in c).toBe(false);
    expect((c as unknown as { tag: string }).tag).toBe('x');
  });

  it('reads each getter once, as structuredClone does, beside a value it hands on', () => {
    let reads = 0;
    const o = {
      get count() {
        return ++reads;
      },
      at: new Date(0),
    };
    const c = clone(o);
    expect(c.count).toBe(1);
    expect(reads).toBe(1);
    expect(c.at).toStrictEqual(new Date(0));
    expect(c.at).not.toBe(o.at);
  });

  it('reads a getter once even when a later child exceeds the quick copy depth', () => {
    let reads = 0;
    const shared = { x: 4 };
    const source = {
      get sample() {
        return ++reads;
      },
      shared,
      deep: { nested: { shared } },
      map: new Map([['shared', shared]]),
    };
    const out = clone(source);
    expect(out.sample).toBe(1);
    expect(reads).toBe(1);
    expect(out.deep.nested.shared).toBe(out.shared);
    expect(out.map.get('shared')).toBe(out.shared);
  });

  it('omits a field that becomes non-enumerable before its turn', () => {
    const source = {
      get first() {
        Object.defineProperty(source, 'later', { enumerable: false });
        return 1;
      },
      later: 2,
    };
    expect(clone(source)).toEqual({ first: 1 });
  });

  it('uses the backing buffer’s native resize flag', () => {
    const source = new Uint8Array([1, 2]);
    Object.defineProperty(source.buffer, 'resizable', {
      get() {
        throw new Error('shadowed');
      },
    });
    expect(clone(source)).toEqual(new Uint8Array([1, 2]));
  });

  it('keeps aliases while it skips a throwing channel and leaves a function channel alone', () => {
    const shared = { x: 4 };
    const fn = () => 1;
    const out = copyPose({
      left: shared,
      right: shared,
      fn,
      get bad(): never {
        throw new Error('refused');
      },
    });
    expect(out.left).toBe(out.right);
    expect(out.left).not.toBe(shared);
    expect(out.fn).toBe(fn);
    expect(out).not.toHaveProperty('bad');
  });

  it('keeps a detached view as it is, beside the other fields of a watched pose', () => {
    for (const make of [
      (b: ArrayBuffer) => new Uint8Array(b),
      (b: ArrayBuffer) => new DataView(b),
    ]) {
      const buffer = new ArrayBuffer(4);
      const gone = make(buffer);
      structuredClone(buffer, { transfer: [buffer] });
      const out = copyPose({ x: 1, gone, nested: { gone } });
      expect(out.x).toBe(1);
      expect(out.gone).toBe(gone);
      expect(out.nested.gone).toBe(gone);
      for (const by of [copy, copySample, arrayCopy]) expect(by(gone)).toBe(gone);
    }
  });

  it('keeps an object met twice as one across a getter that clones', () => {
    const child = { x: 1 };
    const o = {
      a: child,
      get between() {
        return clone(0);
      },
      b: child,
    };
    const c = clone(o);
    expect(c.a).toBe(c.b);
  });

  it('refuses what structuredClone refuses', () => {
    expect(() => clone({ f: () => 1 })).toThrow();
    expect(() => clone(Symbol('s'))).toThrow();
  });
});

describe('copy and arrayCopy', () => {
  it('copy a DataView as a DataView over its own bytes', () => {
    const bytes = new Uint8Array([1, 2, 3, 4, 5, 6]);
    const v = new DataView(bytes.buffer, 1, 4);
    for (const c of [copy(v), arrayCopy(v)] as DataView[]) {
      expect(c).toBeInstanceOf(DataView);
      expect(c.buffer).not.toBe(v.buffer);
      expect([...new Uint8Array(c.buffer, c.byteOffset, c.byteLength)]).toEqual([2, 3, 4, 5]);
    }
  });

  it('copies typed array bytes without calling slice or consulting species', () => {
    const sliced = new Uint8Array([1]);
    Object.defineProperty(sliced, 'slice', { value: () => sliced });
    const species = new Uint8Array([1]);
    Object.defineProperty(species, 'constructor', {
      value: {
        [Symbol.species]: () => species,
      },
    });
    for (const source of [sliced, species]) {
      for (const copied of [copy(source), arrayCopy(source)] as Uint8Array[]) {
        expect(copied).toEqual(new Uint8Array([1]));
        copied[0] = 2;
        expect(source[0]).toBe(1);
      }
    }
  });

  it('copies a subclass backed by shared memory onto independent bytes', () => {
    class Bytes extends Uint8Array<SharedArrayBuffer> {}
    const source = new Bytes(new SharedArrayBuffer(2), 1);
    source[0] = 1;
    for (const copied of [copy(source), arrayCopy(source)] as Uint8Array[]) {
      expect(copied).toEqual(new Uint8Array([1]));
      copied[0] = 2;
      expect(source[0]).toBe(1);
    }
  });

  it("copy a Buffer and another realm's DataView over bytes of their own", () => {
    const b = Buffer.from([1, 2, 3]);
    const fromB = copy(b) as Uint8Array;
    fromB[0] = 9;
    expect(b[0]).toBe(1);
    const other = runInNewContext('new DataView(new Uint8Array([1, 2, 3, 4]).buffer, 1, 2)');
    for (const c of [copy(other), arrayCopy(other)] as DataView[]) {
      expect(Object.prototype.toString.call(c)).toBe('[object DataView]');
      expect(c.buffer).not.toBe(other.buffer);
      expect([c.getUint8(0), c.getUint8(1)]).toEqual([2, 3]);
    }
  });
});

it('copies writable rest data while preserving its callable and symbol values', () => {
  const tag = Symbol('point');
  const rest = { points: [0], format: String, tag };
  const copied = copy(rest) as typeof rest;
  copied.points.push(1);
  expect(rest.points).toEqual([0]);
  expect(copied.format).toBe(String);
  expect(copied.tag).toBe(tag);
  expect(copy([{ format: String }])).toEqual([{ format: String }]);
});

it('copies enumerable properties from a scalar array sampled at a boundary', () => {
  const sample = Object.assign([1, 2, 3], { tag: 'x' });
  expect(copySample(sample)).toEqual(sample);
  expect((copySample(sample) as typeof sample).tag).toBe('x');
});

it('copies shared memory once across nested views in a kept sample', () => {
  const buffer = new SharedArrayBuffer(3);
  const bytes = new Uint8Array(buffer, 1, 2);
  bytes.set([5, 6]);
  const original = { bytes, nested: { buffer, view: new DataView(buffer, 1, 2) } };
  const sample = copySample(original) as typeof original;
  bytes[0] = 7;
  expect(sample.bytes[0]).toBe(5);
  expect(sample.nested.view.getUint8(0)).toBe(5);
  expect(sample.bytes.buffer).toBe(sample.nested.buffer);
  expect(sample.nested.view.buffer).toBe(sample.nested.buffer);
  expect(sample.nested.buffer).not.toBe(buffer);
});

describe('a copy a fold may write into', () => {
  const tag = Symbol('tag');

  it('keeps shared bytes nested in a record or an array apart from the source', () => {
    const bytes = new Uint8Array(new SharedArrayBuffer(1));
    for (const source of [{ bytes, again: bytes }, [{ bytes, again: bytes }]]) {
      const copied = [copy(source)].flat() as { bytes: Uint8Array; again: Uint8Array }[];
      (copied[0]?.bytes as Uint8Array)[0] = 7;
      expect(copied[0]?.again).toBe(copied[0]?.bytes);
      expect(bytes[0]).toBe(0);
    }
  });

  it('keeps symbol-keyed fields, as a debugger snapshot does', () => {
    const nested = { x: 1, [tag]: 2 };
    const list = Object.assign([nested], { [tag]: 3 });
    const seen = copyPose({ nested, list });
    expect(seen).toEqual({ nested, list });
    expect(seen.nested).not.toBe(nested);
    expect([seen.nested[tag], seen.list[tag], seen.list[0]?.[tag]]).toEqual([2, 3, 2]);
    expect(copy(nested)).toEqual(nested);
    expect(copySample([nested])).toEqual([nested]);
  });
});

describe('an engine copy of a class instance', () => {
  class Tint {
    #hue: number;
    constructor(hue: number) {
      this.#hue = hue;
    }
    get hue() {
      return this.#hue;
    }
  }
  class Stamp extends Date {}
  class Tally extends Map<string, number> {}

  for (const [name, by] of [
    ['copy', copy],
    ['copySample', copySample],
  ] as const)
    it(`keeps it by reference at any depth, by ${name}`, () => {
      for (const kept of [new Tint(3), new Stamp(5), new Tally([['a', 1]])]) {
        expect(by(kept)).toBe(kept);
        const given = { in: kept, list: [kept], map: new Map([['k', kept]]), set: new Set([kept]) };
        const made = by(given) as typeof given;
        expect(made).not.toBe(given);
        expect(made.map).not.toBe(given.map);
        expect([made.in, made.list[0], made.map.get('k'), ...made.set]).toEqual(
          Array(4).fill(kept),
        );
        for (const one of [made.in, made.list[0], made.map.get('k'), ...made.set])
          expect(one).toBe(kept);
      }
    });

  it('still copies what structuredClone keeps the class of', () => {
    const given = [new Date(1), /a/g, new RangeError('r'), new Map([[1, 2]]), new Set([1])];
    const made = copySample(given) as typeof given;
    expect(made).toEqual(given);
    for (const [i, one] of made.entries()) {
      expect(one).not.toBe(given[i]);
      expect(Object.getPrototypeOf(one)).toBe(Object.getPrototypeOf(given[i]));
    }
  });
});
