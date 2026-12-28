import { createHistory } from '@weasel-js/history';
import { expect, it } from 'vitest';
import { gpu, gpuOf } from '../src/gpu/engine.js';
import { shaderPatch } from '../src/gpu/shader-patch.js';
import { kit, mix, sum } from '../src/index.js';
import { fakeDevice } from './gpu-device.js';

interface C {
  id: number;
}
interface P {
  y: number;
}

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
