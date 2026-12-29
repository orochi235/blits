import { describe, expect, it, vi } from 'vitest';
import { kit, sum } from '../../../src/engine/fold/channels.js';
import { same, sameOutput } from '../../../src/engine/history/host-equal.js';
import { cloneApart } from '../../../src/engine/mix/debug/clone.js';
import { mix } from '../../../src/engine/mix/mixer.js';
import { patch } from '../../../src/values/motion/patch.js';

/** ES2024's options, which the test build's `lib` does not type. */
type Sized<B> = new (length: number, options: { maxByteLength: number }) => B;
const Resizable = ArrayBuffer as unknown as Sized<ArrayBuffer>;
const Growable = SharedArrayBuffer as unknown as Sized<SharedArrayBuffer>;

function filled<B extends ArrayBufferLike>(buffer: B, first = 0): B {
  new Uint8Array(buffer)[0] = first;
  return buffer;
}

function failure(message: string, more: Partial<Error> = {}): Error {
  return Object.assign(new Error(message), { stack: 'at host' }, more);
}

/** For each type, a value and others that differ from it in one part. */
const types: [name: string, value: unknown, others: unknown[]][] = [
  ['Date', new Date(1), [new Date(2)]],
  ['RegExp', /a/g, [/b/g, /a/i]],
  ['Map', new Map([['a', 1]]), [new Map([['b', 1]]), new Map([['a', 2]])]],
  ['Set', new Set([1]), [new Set([2]), new Set([1, 2])]],
  ['plain object', { a: { b: 1 } }, [{ a: { b: 2 } }, { a: { c: 1 } }]],
  ['array', [1, [2]], [[1, [3]], [1]]],
  [
    'ArrayBuffer',
    filled(new Resizable(4, { maxByteLength: 8 })),
    [
      filled(new Resizable(4, { maxByteLength: 8 }), 1),
      new Resizable(4, { maxByteLength: 16 }),
      new Resizable(3, { maxByteLength: 8 }),
      new ArrayBuffer(4),
    ],
  ],
  ['fixed ArrayBuffer', new ArrayBuffer(4), [new Resizable(4, { maxByteLength: 4 })]],
  [
    'SharedArrayBuffer',
    filled(new Growable(4, { maxByteLength: 8 })),
    [
      filled(new Growable(4, { maxByteLength: 8 }), 1),
      new Growable(4, { maxByteLength: 16 }),
      new Growable(3, { maxByteLength: 8 }),
      new SharedArrayBuffer(4),
      new ArrayBuffer(4),
    ],
  ],
  [
    'shared view',
    new Float32Array(new SharedArrayBuffer(8)),
    [new Float32Array(new SharedArrayBuffer(8), 4), new Int32Array(new SharedArrayBuffer(8))],
  ],
  [
    'Error',
    failure('no', { cause: { code: 1 } }),
    [
      failure('yes', { cause: { code: 1 } }),
      failure('no', { cause: { code: 2 } }),
      failure('no'),
      failure('no', { cause: { code: 1 }, stack: 'elsewhere' }),
      Object.assign(new TypeError('no', { cause: { code: 1 } }), { stack: 'at host' }),
    ],
  ],
  ['boxed number', Object(1), [Object(2), 1]],
  ['boxed string', Object('a'), [Object('b')]],
  ['boxed boolean', Object(true), [Object(false)]],
  ['boxed bigint', Object(1n), [Object(2n)]],
];

describe('host fields kept for history', () => {
  it.each(types)('tells a changed %s from an unchanged one', (_name, value, others) => {
    const was = cloneApart({ value });
    expect(same(was, cloneApart({ value }))).toBe(true);
    for (const other of others) expect(same(was, cloneApart({ value: other }))).toBe(false);
  });

  it.each([
    ['a field', (view: Uint8Array) => ({ view })],
    ['a nested field', (view: Uint8Array) => ({ a: { b: { c: { view } } } })],
    ['an error’s cause', (view: Uint8Array) => ({ error: failure('no', { cause: view }) })],
  ])('sees shared memory written in place, in %s', (_name, wrap) => {
    const view = new Uint8Array(new SharedArrayBuffer(4));
    const host = wrap(view);
    const was = cloneApart(host);
    view[0] = 1;
    expect(same(was, cloneApart(host))).toBe(false);
    view[0] = 0;
    expect(same(was, cloneApart(host))).toBe(true);
  });

  it('compares plain output fields without calling their serializers', () => {
    const toJSON = vi.fn(() => ({ x: 0 }));
    expect(sameOutput({ x: 1, toJSON }, { x: 2, toJSON })).toBe(false);
    expect(toJSON).not.toHaveBeenCalled();
  });

  it('compares detached storage without reading inaccessible view extents', () => {
    const detached = () => {
      const buffer = new ArrayBuffer(4);
      const output = { buffer, view: new DataView(buffer), array: new Uint8Array(buffer) };
      structuredClone(buffer, { transfer: [buffer] });
      return output;
    };
    expect(sameOutput(detached(), detached())).toBe(true);
    expect(sameOutput(detached().view, new DataView(new ArrayBuffer(0)))).toBe(false);
  });

  it('distinguishes fixed and length-tracking resizable views with equal current extents', () => {
    const buffer = new Resizable(4, { maxByteLength: 8 });
    const fixed = new Uint8Array(buffer, 0, 4);
    const tracking = new Uint8Array(buffer);
    expect(same(fixed, structuredClone(fixed))).toBe(true);
    expect(same(fixed, structuredClone(tracking))).toBe(false);
  });

  it('tells platform geometry apart by the fields it lists', () => {
    // As `structuredClone` copies a `DOMRect`, which this runtime lacks.
    class Rect {
      constructor(private readonly x: number) {}
      toJSON() {
        return { x: this.x };
      }
    }
    expect(same({ rect: new Rect(1) }, { rect: new Rect(1) })).toBe(true);
    expect(same({ rect: new Rect(1) }, { rect: new Rect(2) })).toBe(false);
  });

  it.each([
    [false, 'exact'],
    [true, 'stepped'],
  ])('reads steps back over a shared parameter, written in place %s, as %s', (writes, doubt) => {
    const host = { gain: new Float32Array(new SharedArrayBuffer(4)) };
    host.gain[0] = 1;
    const m = mix<string, { x: number }, typeof host>(kit<{ x: number }>({ x: sum() }), {
      host,
      history: { ms: 1000, every: 200, inputs: true },
    });
    m.cue({
      patch: patch<string, { x: number }, { total: number }, typeof host>(
        0,
        (_phase, _subject, st) => ({ x: st.state.total }),
        {
          writes: ['x'],
          reads: ['gain'],
          state: () => ({ total: 0 }),
          step: (state, _dt, _subject, st) => {
            state.total += st.host.gain[0] as number;
          },
        },
      ),
      stepMs: 10,
    });
    for (const t of [0, 10, 20, 30, 40, 50]) {
      if (writes) host.gain[0] = t === 30 ? 2 : 1;
      m.sync(t);
      m.probe('a');
    }
    expect(m.project(40).assess('a').x).toBe(doubt);
  });
});

it('compares image snapshots by dimensions, format, and pixel values', () => {
  class ImageData {
    readonly data: Uint8ClampedArray;
    constructor(
      readonly width: number,
      readonly height: number,
      readonly colorSpace = 'srgb',
      readonly pixelFormat = 'rgba-unorm8',
    ) {
      this.data = new Uint8ClampedArray(width * height * 4);
    }
  }
  vi.stubGlobal('ImageData', ImageData);
  try {
    const image = new ImageData(1, 2);
    const copy = new ImageData(1, 2);
    expect(same(image, copy)).toBe(true);
    copy.data[0] = 100;
    expect(same(image, copy)).toBe(false);
    expect(same(image, new ImageData(2, 1))).toBe(false);
    expect(same(image, new ImageData(1, 2, 'display-p3'))).toBe(false);
    expect(same(image, new ImageData(1, 2, 'srgb', 'rgba-float16'))).toBe(false);
  } finally {
    vi.unstubAllGlobals();
  }
});
