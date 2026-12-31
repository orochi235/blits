import { createHistory as tape } from '@weasel-js/history';
import { describe, expect, it } from 'vitest';
import { kit, last, sum } from '../../../../src/engine/fold/channels.js';
import { mix } from '../../../../src/engine/mix/mixer.js';
import type { Described, Handle, Mix, MixOptions, VoiceSpec } from '../../../../src/types.js';
import { color, oklab } from '../../../../src/values/color/color.js';
import { spring } from '../../../../src/values/motion/motion.js';
import { patch } from '../../../../src/values/motion/patch.js';
import { memoryStore } from '../../../store.js';

interface Pose {
  x: number;
  tint?: number[];
}
const K = kit<Pose>({ x: sum(), tint: color(last()) });
interface Part {
  id: string;
}
const a = { id: 'a' };
const c = { id: 'c' };
const RED = oklab(0xff0000);

/** The weight `tinted` voices read, set by each scene. */
let w = 1;

function build(d: Described): VoiceSpec<Part, Pose> {
  switch (d.kind) {
    case 'spring':
      return { patch: spring<Part, Pose>('x', { from: 0, to: 100 }) };
    case 'tinted':
      return {
        patch: patch<Part, Pose>(1000, () => ({ tint: RED }), { writes: ['tint'] }),
        weight: () => w,
      };
    default:
      // Sends once, as its steps pass 50 ms.
      return {
        patch: patch<Part, Pose, { n: number }>(400, () => ({}), {
          writes: [],
          state: () => ({ n: 0 }),
          step: (st, dt, _s, setting) => {
            const before = st.n;
            st.n += dt;
            if (before < 50 && st.n >= 50) setting.send('half');
          },
          pack: (st) => ({ ...st }),
          unpack: (st) => ({ ...(st as { n: number }) }),
        }),
        loop: false,
      };
  }
}

type Scene = (m: Mix<Part, Pose>, t: number, h: { voice?: Handle<Part>; patch?: unknown }) => void;

const opts = (paged: boolean, store = memoryStore()): MixOptions => ({
  history: paged
    ? { ms: 100, every: 50, tape, store, revive: build }
    : { ms: 100_000, every: 50, tape, revive: build },
  stepMs: 8,
  keyOf: (p: Part) => p.id,
  band: { on: 0.6, off: 0.4 },
});

const cue = (m: Mix<Part, Pose>, d: Described) => {
  const spec = build(d);
  return { spec, h: m.cue({ ...spec, as: d }) };
};

/**
 * What `read` finds after a seek to `t`, once `scene` has played to 1200 with a store paging its
 * voice out, and with memory keeping it: the two must agree.
 */
async function sought(
  scene: Scene,
  t: number,
  read: (m: Mix<Part, Pose>) => unknown,
  step = 8,
): Promise<unknown[]> {
  const out: unknown[] = [];
  for (const paged of [true, false]) {
    const m = mix<Part, Pose>(K, opts(paged));
    const h = {};
    for (let f = 0; f <= 1200; f += step) {
      m.sync(f);
      scene(m, f, h);
    }
    if (paged) expect((m as unknown as { gone: unknown[] }).gone).toHaveLength(0);
    await m.prepare(t);
    m.seek(t);
    out.push(read(m));
  }
  return out;
}

const springs: Scene = (m, t, h) => {
  if (t === 0) {
    const { spec, h: voice } = cue(m, { kind: 'spring', data: {} });
    h.voice = voice;
    h.patch = spec.patch;
  }
  if (t === 48) (h.patch as { to(s: Part, x: number): void }).to(a, 40);
};

describe('a voice paged out comes back as memory kept it', () => {
  it('with the run of a subject dropped before it left', async () => {
    const scene: Scene = (m, t, h) => {
      springs(m, t, h);
      if (t === 96) m.drop(a);
      if (t === 160) h.voice?.fade({ over: 0 });
      m.probe(a);
    };
    const [paged, kept] = await sought(scene, 80, (m) => m.probe(a).x);
    expect(paged).toBe(kept);
  });

  it('with the run of a subject changed and never read', () => {
    const store = memoryStore();
    const m = mix<Part, Pose>(K, opts(true, store));
    const h = {};
    for (let f = 0; f <= 1200; f += 8) {
      m.sync(f);
      springs(m, f, h);
      if (f === 48) (h as { patch: { to(s: Part, x: number): void } }).patch.to(c, 40);
      if (f === 160) (h as { voice: Handle<Part> }).voice.fade({ over: 0 });
      m.probe(a);
    }
    const voice = [...store.held.values()].find((p) => p.stream === 'voice');
    const runs = ((voice?.data ?? { runs: [] }) as { runs: [unknown, unknown][] }).runs.map(
      ([key]) => key,
    );
    expect(runs).toContain('c');
  });

  it('with the band its record was in before a late switch', async () => {
    const scene: Scene = (m, t, h) => {
      if (t === 0) {
        w = 1;
        h.voice = cue(m, { kind: 'tinted', data: {} }).h;
      }
      if (t === 16) w = 0.5;
      if (t === 120) w = 0;
      if (t === 136) w = 0.5;
      if (t === 160) h.voice?.fade({ over: 0 });
      m.probe(a);
    };
    const read = (m: Mix<Part, Pose>) => {
      w = 0.5;
      return JSON.stringify(m.probe(a).tint);
    };
    const [paged, kept] = await sought(scene, 104, read);
    expect(kept).toBe(JSON.stringify(RED));
    expect(paged).toBe(kept);
  });

  it('with the steps it sent still in memory', () => {
    const store = memoryStore();
    const m = mix<Part, Pose>(K, opts(true, store));
    let sends = 0;
    for (let t = 0; t <= 1200; t += 16) {
      m.sync(t);
      if (t === 0) cue(m, { kind: 'sender', data: {} });
      m.probe(a);
      sends += m.drain().length;
    }
    expect(sends).toBe(1);
    expect((m as unknown as { gone: unknown[] }).gone).toHaveLength(0);
    // Its one send came long after memory's reach, and no later send paged it.
    expect([...store.held.values()].some((p) => p.stream === 'sent')).toBe(true);
  });
});
