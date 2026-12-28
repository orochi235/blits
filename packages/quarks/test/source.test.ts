import { kit, type Mix, mix, patch, transport } from '@msb235/blits';
import { createHistory as tape } from '@weasel-js/history';
import { MeshBasicMaterial } from 'three';
import {
  ConstantColor,
  ConstantValue,
  IntervalValue,
  PointEmitter,
  RenderMode,
  Vector4,
} from 'three.quarks';
import { describe, expect, it, vi } from 'vitest';
import { channels, drive, type Emission } from '../src/index.js';
import { born, hold, type Spot, system } from './fixtures.js';

const K = kit<Emission>(channels);

/** A first write, which owes nothing, then `frames` more, each `dt` ms on. */
function run(frames: number, dt: number, m: Mix<unknown, Emission>, w: () => void, from = 0) {
  for (let f = 0; f <= frames; f++) {
    m.sync(from + f * dt);
    w();
  }
}

function setup() {
  const m = mix<unknown, Emission>(K);
  const q = drive(m, { kit: K });
  return { m, q, write: () => q.write() };
}

describe('wire and at', () => {
  it('emits from two emitters on one source independently', () => {
    const { m, q, write } = setup();
    const src = q.wire(system());
    src.at([1, 0, 0]).cue({ patch: hold({ rate: 10 }) });
    src.at([0, 2, 0]).cue({ patch: hold({ rate: 20 }) });
    run(10, 100, m, write);
    expect(born(src.system).filter((p) => p.position.x === 1)).toHaveLength(10);
    expect(born(src.system).filter((p) => p.position.y === 2)).toHaveLength(20);
  });

  it('bursts n at the next write, at its own emitter only', () => {
    const { m, q, write } = setup();
    const src = q.wire(system());
    const one = src.at([1, 0, 0]);
    src.at([0, 2, 0]);
    run(1, 100, m, write);
    one.burst(5);
    run(0, 0, m, write, 200);
    expect(born(src.system).filter((p) => p.position.x === 1)).toHaveLength(5);
    expect(born(src.system).filter((p) => p.position.y === 2)).toHaveLength(0);
    run(0, 0, m, write, 300);
    expect(src.system.particleNum).toBe(5);
  });

  it('floors a burst, and ignores one at or below 0 or not finite', () => {
    const { m, q, write } = setup();
    const src = q.wire(system());
    const e = src.at([0, 0, 0]);
    run(0, 0, m, write);
    e.burst(2.7);
    e.burst(-1);
    e.burst(Number.NaN);
    e.burst(Number.POSITIVE_INFINITY);
    run(0, 0, m, write, 100);
    expect(src.system.particleNum).toBe(2);
  });

  it('makes a system with particles, in world space unless told otherwise', () => {
    const { m, q, write } = setup();
    const src = q.particles({
      looping: true,
      duration: 1,
      onlyUsedByOther: true,
      shape: new PointEmitter(),
      startLife: new ConstantValue(2),
      startSpeed: new ConstantValue(5),
      startSize: new IntervalValue(0.1, 0.2),
      startColor: new ConstantColor(new Vector4(1, 1, 1, 1)),
      emissionOverTime: new ConstantValue(0),
      renderMode: RenderMode.BillBoard,
      material: new MeshBasicMaterial(),
    });
    expect(src.system.worldSpace).toBe(true);
    src.at([0, 0, 0]).cue({ patch: hold({ rate: 10 }) });
    run(10, 100, m, write);
    expect(src.system.particleNum).toBe(10);
  });
});

describe('drop', () => {
  it("puts the system's authored values back when its last emitter drops", () => {
    const { m, q, write } = setup();
    const src = q.wire(system());
    const e = src.at([0, 0, 0]);
    e.cue({ patch: hold({ rate: 10, speed: 2 }) });
    run(10, 100, m, write);
    e.drop();
    expect((src.system.startSpeed as ConstantValue).value).toBe(5);
  });

  it('drops every emitter on a source', () => {
    const { m, q, write } = setup();
    const src = q.wire(system());
    const one = src.at([0, 0, 0]);
    const two = src.at([1, 0, 0]);
    one.cue({ patch: hold({ rate: 10 }) });
    two.cue({ patch: hold({ rate: 10 }) });
    run(5, 100, m, write);
    const before = src.system.particleNum;
    src.drop();
    run(5, 100, m, write, 600);
    expect(src.system.particleNum).toBe(before);
    expect(m.voices()).toHaveLength(0);
  });

  it('refuses a cue naming its own subjects, a cue after drop, and a wire of something else', () => {
    const { q } = setup();
    const e = q.wire(system()).at([0, 0, 0]);
    expect(() => e.cue({ patch: hold({ rate: 1 }), subjects: ['x'] } as never)).toThrow(
      /names its own subject/,
    );
    e.drop();
    expect(() => e.cue({ patch: hold({ rate: 1 }) })).toThrow(/dropped/);
    expect(() => e.burst(3)).toThrow(/dropped/);
    expect(() => e.drop()).not.toThrow();
    expect(() => e.source.at([0, 0, 0]).drop()).not.toThrow();
    expect(() => q.wire({} as never)).toThrow(/not a ParticleSystem/);
  });
});

describe('copy', () => {
  it('is a new system with the same authored values and no emitters', () => {
    const { m, q, write } = setup();
    const src = q.wire(system());
    const c = src.copy();
    expect(c.system).not.toBe(src.system);
    src.at([0, 0, 0]).cue({ patch: hold({ rate: 10 }) });
    run(10, 100, m, write);
    expect(c.system.particleNum).toBe(0);
    c.at([1, 0, 0]).cue({ patch: hold({ rate: 10 }) });
    run(10, 100, m, write, 1000);
    expect(born(c.system).filter((p) => p.position.x === 1)).toHaveLength(10);
    expect(born(src.system).filter((p) => p.position.x === 1)).toHaveLength(0);
    expect((c.system.startSpeed as ConstantValue).value).toBe(5);
  });
});

describe('burst and a throwing write', () => {
  it("keeps a burst for the next write when a later emitter's probe throws", () => {
    const { m, q, write } = setup();
    const src = q.wire(system());
    const e = src.at([0, 0, 0]);
    const other = src.at([1, 0, 0]);
    run(0, 0, m, write);
    e.burst(3);
    const probe = m.probe.bind(m);
    m.probe = ((subject, out) => {
      if (subject === other) throw new Error('probe failed');
      return probe(subject, out);
    }) as typeof m.probe;
    m.sync(100);
    expect(() => q.write()).toThrow(/probe failed/);
    m.probe = probe;
    m.sync(200);
    q.write();
    expect(src.system.particleNum).toBe(3);
  });
});

it('detaches all emitters when a source is dropped after its mix', () => {
  const t = transport();
  const m = mix<unknown, Emission>(K, { transport: t, name: 'quarks' });
  const q = drive(m, { kit: K });
  const source = q.wire(system());
  const a = source.at([0, 0, 0]);
  const b = source.at([1, 0, 0]);
  const detach = vi.spyOn(q, 'detach');
  t.drop(m);
  expect(() => source.drop()).toThrow();
  expect(detach.mock.calls).toEqual([[a], [b]]);
  expect(() => source.drop()).not.toThrow();
});

describe.each(['emitter', 'source'] as const)('a drop through the %s', (by) => {
  it('is refused whole inside a patch, and taken after the read', () => {
    const { m, q, write } = setup();
    const src = q.wire(system());
    const e = src.at([0, 0, 0]);
    let refused: unknown;
    const voice = e.cue({
      patch: patch<unknown, Emission>(
        0,
        () => {
          if (refused === undefined)
            try {
              (by === 'emitter' ? e : src).drop();
            } catch (error) {
              refused = error;
            }
          return { rate: 10 };
        },
        { writes: ['rate'] },
      ),
    });
    run(10, 100, m, write);
    expect(String(refused)).toMatch(/inside a patch/);
    expect(src.system.particleNum).toBe(10);
    (by === 'emitter' ? e : src).drop();
    expect(voice.state).toBe('done');
    expect(m.voices()).toHaveLength(0);
    run(5, 100, m, write, 1100);
    expect(src.system.particleNum).toBe(10);
    expect(() => e.cue({ patch: hold({ rate: 1 }) })).toThrow(/dropped/);
  });

  it('ends the voices a seek back revived, and leaves another emitter on the system alone', () => {
    const m = mix<unknown, Emission>(K, { history: { ms: 10_000, tape } });
    const q = drive(m, { kit: K });
    const s = system();
    const src = q.wire(s);
    const e = src.at([0, 0, 0]);
    const other = q.wire(s).at([1, 0, 0]);
    e.cue({ patch: hold({ rate: 10 }) });
    const kept = other.cue({ patch: hold({ rate: 10 }) });
    run(3, 100, m, () => q.write());
    (by === 'emitter' ? e : src).drop();
    m.sync(400);
    m.seek(200);
    expect(m.voices()).toHaveLength(2);
    (by === 'emitter' ? e : src).drop();
    expect(m.voices()).toEqual([kept]);
    expect(() => e.cue({ patch: hold({ rate: 1 }) })).toThrow(/dropped/);
    expect(() => e.burst(1)).toThrow(/dropped/);
  });
});

it("refuses at compile time to make a source for a mix whose subject type can't hold an emitter", () => {
  // Never called: tsc checks these lines, so a @ts-expect-error that stops failing breaks the build.
  const typed = () => {
    const spots = drive(mix<Spot, Emission>(K), { kit: K });
    // @ts-expect-error a mix of Spot subjects can't hold an Emitter
    spots.wire(system());
    // @ts-expect-error nor one made from options
    spots.particles({});
    drive(mix<unknown, Emission>(K), { kit: K }).wire(system());
  };
  expect(typed).toBeTypeOf('function');
});
