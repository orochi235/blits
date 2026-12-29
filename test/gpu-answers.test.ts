import { createHistory } from '@weasel-js/history';
import { expect, it } from 'vitest';
import type { Answers } from '../src/gpu/answers.js';
import { Col } from '../src/gpu/columns.js';
import { gpu, gpuOf, mixerOf } from '../src/gpu/engine.js';
import { shaderPatch } from '../src/gpu/shader-patch.js';
import { NONE } from '../src/gpu/wgsl/timing.js';
import { kit, mix, spring, sum } from '../src/index.js';
import { fakeDevice } from './gpu-device.js';

interface C {
  id: number;
}
interface P {
  y: number;
}

/** Its phase, which a stagger delays. */
const rising = shaderPatch<C, P>(1000, {
  wgsl: 'out.y = phase;',
  at: (phase) => ({ y: phase }),
  writes: ['y'],
});

const one = () =>
  shaderPatch<C, P>(1000, { wgsl: 'out.y = 1.0;', at: () => ({ y: 1 }), writes: ['y'] });

/** A gpu mix over `cells`, on a tape, and `fold` to move it on by `by` ms and fold it. */
function made(cells: readonly C[]) {
  const m = mix<C, P>(kit<P>({ y: sum() }), {
    engine: gpu(fakeDevice()),
    history: { ms: 1e5, tape: createHistory },
  });
  const side = gpuOf(m);
  side.subjects(cells, () => ({}));
  let host = 0;
  m.sync(host);
  const fold = async (by = 16) => {
    host += by;
    m.sync(host);
    side.channel('y');
    await side.ready;
    expect(side.channel('y')).not.toBeNull();
  };
  return { m, side, fold };
}

for (const close of [false, true])
  it(`asks a voice cued again its target afresh, ${close ? 'the side closed while it was parked' : 'on the CPU or the GPU'}`, async () => {
    const cell = { id: 0 };
    const { m, side, fold } = made([cell]);
    let reaches = true;
    await fold();
    const before = m.seq;
    await fold();
    m.cue({ patch: one(), target: () => reaches });
    await fold();
    m.seek({ frame: before });
    if (close) side.close();
    reaches = false;
    if (close) m.sync(200);
    else await fold(200);
    expect(m.probe(cell).y).toBe(0);
    m.close();
  });

/** What the side last folded the one voice by: each registered subject's delay, null unreached. */
function answered(m: ReturnType<typeof made>['m']) {
  const voice = mixerOf(m).cued.at(-1);
  if (voice === undefined) throw new Error('no voice');
  const { answers, list } = gpuOf(m) as unknown as {
    answers: Answers<C>;
    list: readonly C[];
  };
  const { delays, reach } = answers.of(voice as never);
  return list.map((_, i) =>
    reach === null || (((reach[i >>> 5] ?? 0) >>> (i & 31)) & 1) === 1 ? (delays?.[i] ?? 0) : null,
  );
}

it('keeps a meeting a probe inside target or stagger made, of its own subject or an earlier one', async () => {
  const [a, b] = [{ id: 0 }, { id: 1 }];
  for (const which of ['target', 'stagger'] as const)
    for (const inner of [a, b]) {
      const { m, fold } = made([a, b]);
      // The kernel is compiled first, so the voice below is asked by the one fold that takes it.
      const warm = m.cue({ patch: rising, loop: true });
      await fold();
      warm.fade({ over: 0 });
      let nested = false;
      let asks = 0;
      // Asked again inside its own answer for `b`, it answers otherwise.
      const ask = (c: C, first: number, again: number) => {
        asks++;
        if (nested) return again;
        if (c !== b) return first;
        nested = true;
        m.probe(inner);
        nested = false;
        return first;
      };
      m.cue({
        patch: rising,
        loop: true,
        ...(which === 'target'
          ? { target: (c: C) => ask(c, 0, 1) === 1 }
          : { stagger: (c: C) => ask(c, 10, 20) }),
      });
      await fold();
      const [first, again] = which === 'target' ? [null, 0] : [10, 20];
      expect(answered(m), `${which} of ${inner.id}`).toEqual(
        [a, b].map((c) => (c === inner ? again : first)),
      );
      const before = asks;
      await fold();
      m.probe(a);
      m.probe(b);
      expect(asks).toBe(before);
      m.close();
    }
});

it('keeps a meeting the CPU made of a subject while it was off the list', async () => {
  const cell = { id: 0 };
  for (const which of ['target', 'stagger'] as const) {
    const { m, side, fold } = made([cell]);
    let later = false;
    m.cue({
      patch: rising,
      loop: true,
      ...(which === 'target' ? { target: () => later } : { stagger: () => (later ? 20 : 10) }),
    });
    await fold();
    expect(answered(m)).toEqual([which === 'target' ? null : 10]);
    side.subjects([], () => ({}));
    later = true;
    m.probe(cell);
    side.subjects([cell], () => ({}));
    await fold();
    expect(answered(m)).toEqual([which === 'target' ? 0 : 20]);
    m.close();
  }
});

for (const first of [true, false])
  it(`gives back the ${first ? 'acceptance' : 'rejection'} that stood before a drop when a seek undoes it`, async () => {
    const [cell, other] = [{ id: 0 }, { id: 1 }];
    const { m, fold } = made([cell, other]);
    let reaches = first;
    m.cue({ patch: rising, loop: true, target: (c) => c === other || reaches });
    const as = (r: boolean) => [r ? 0 : null, 0];
    await fold();
    const stood = m.seq;
    await fold();
    m.drop(cell);
    reaches = !first;
    await fold();
    const second = m.seq;
    expect(answered(m)).toEqual(as(!first));
    await fold();
    m.drop(cell);
    reaches = first;
    await fold();
    expect(answered(m)).toEqual(as(first));
    // Between the drops, then before both.
    m.seek({ frame: second });
    await fold(0);
    expect(answered(m)).toEqual(as(!first));
    m.seek({ frame: stood });
    await fold(0);
    expect(answered(m)).toEqual(as(first));
    m.close();
  });

it('gives back the answer that stood before a subject faded out and was brought back', async () => {
  const cell = { id: 0 };
  const { m, fold } = made([cell]);
  let reaches = true;
  const s = spring<C, P>('y', { to: 1 });
  const h = m.cue({ patch: s, target: () => reaches });
  await fold();
  const stood = m.seq;
  await fold();
  h.fade({ subject: cell, over: 0 });
  reaches = false;
  s.to(cell, 5);
  await fold();
  expect(answered(m)).toEqual([null]);
  m.seek({ frame: stood });
  await fold(0);
  expect(answered(m)).toEqual([0]);
  m.close();
});

it('restores the GPU target answer across re-registration and a later CPU meeting', async () => {
  const [cell, other] = [{ id: 0 }, { id: 1 }];
  const { m, side, fold } = made([cell, other]);
  let reaches = false;
  m.cue({ patch: one(), loop: true, target: (c) => c === other || reaches });
  await fold();
  const stood = m.seq;
  await fold();
  side.subjects([other], () => ({}));
  reaches = true;
  expect(m.probe(cell).y).toBe(1);
  side.subjects([cell, other], () => ({}));
  await fold();
  expect(answered(m)).toEqual([0, 0]);
  m.seek({ frame: stood });
  await fold(0);
  expect(answered(m)).toEqual([null, 0]);
  expect(m.probe(cell).y).toBe(0);
  m.close();
});

it('forgets a first GPU target answer made after the sought frame', async () => {
  const [cell, other] = [{ id: 0 }, { id: 1 }];
  const { m, side, fold } = made([cell, other]);
  let reaches = false;
  m.cue({ patch: one(), loop: true, target: (c) => c === other || reaches });
  m.sync(8);
  const stood = m.seq;
  await fold();
  expect(answered(m)).toEqual([null, 0]);
  m.seek({ frame: stood });
  reaches = true;
  side.channel('y');
  expect(answered(m)).toEqual([0, 0]);
  m.close();
});

it.each(['target', 'field'] as const)(
  'submits the reach established by a %s callback',
  async (when) => {
    const [cell, other] = [{ id: 0 }, { id: 1 }];
    const device = fakeDevice();
    const m = mix<C, P>(kit<P>({ y: sum() }), { engine: gpu(device) });
    const side = gpuOf(m);
    let probing = false;
    let reaches = false;
    let armed = false;
    const meet = () => {
      if (!armed || reaches || probing) return;
      probing = true;
      reaches = true;
      m.probe(cell);
      probing = false;
    };
    const patch = shaderPatch<C, P>(1000, {
      fields: { id: 'f32' },
      wgsl: 'out.y = subject.id;',
      at: (_, subject) => ({ y: subject.id }),
      writes: ['y'],
    });
    side.subjects([cell, other], (s) => {
      if (when === 'field') meet();
      return { id: s.id };
    });
    m.sync(0);
    m.cue({ patch, loop: true, target: (s) => s === other || reaches });
    if (when === 'target')
      m.cue({
        patch,
        loop: true,
        target: () => {
          meet();
          return true;
        },
      });
    try {
      side.channel('y');
      await side.ready;
      m.sync(16);
      armed = true;
      expect(side.channel('y')).not.toBeNull();
      expect(reaches).toBe(true);
      const table = device.written('table') as Float32Array;
      expect(new Uint32Array(table.buffer)[Col.MASK]).toBe(NONE);
      expect(device.log.filter((line) => line === 'dispatch')).toHaveLength(1);
    } finally {
      m.close();
    }
  },
);

it('asks target again when a kernel first folds in a later frame', async () => {
  const cell = { id: 0 };
  const device = fakeDevice({ compile: 'held' });
  const m = mix<C, P>(kit<P>({ y: sum() }), { engine: gpu(device) });
  const side = gpuOf(m);
  let reaches = false;
  let asks = 0;
  side.subjects([cell], () => ({}));
  m.sync(0);
  m.cue({
    patch: one(),
    loop: true,
    target: () => {
      asks++;
      return reaches;
    },
  });
  try {
    expect(side.channel('y')).toBeNull();
    expect(side.channel('y')).toBeNull();
    expect(asks).toBe(1);
    m.sync(16);
    reaches = true;
    device.compiled();
    await side.ready;
    expect(side.channel('y')).not.toBeNull();
    expect(asks).toBe(2);
    expect(m.probe(cell).y).toBe(1);
  } finally {
    m.close();
  }
});
