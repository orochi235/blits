import { describe, expect, it } from 'vitest';
import { kit, last, mul, sum, vec } from '../../../src/engine/fold/channels.js';
import { mix } from '../../../src/engine/mix/mixer.js';
import { slew } from '../../../src/engine/mix/signals/follow.js';
import { level } from '../../../src/engine/mix/signals/signals.js';
import type { Channel, Signal } from '../../../src/types.js';
import { keys, patch } from '../../../src/values/motion/patch.js';

interface Part {
  id: string;
}
const part = { id: 'a' };

// What a package such as magicsmoke would publish: its channels and a patch written against them.
interface Jolt {
  offset: number[];
}
const joltKit = kit<Jolt>({ offset: vec(2, sum()) });
const jolt = patch<Part, Jolt>(0, () => ({ offset: [3, 4] }), { kit: joltKit });

describe('patches written against a kit', () => {
  it('fold in a host whose kit has the same kinds under the same names, wherever made', () => {
    interface Host {
      offset: number[];
      gain: number;
    }
    const m = mix<Part, Host>(kit<Host>({ offset: vec(2, sum()), gain: mul() }));
    m.cue({ patch: jolt });
    m.cue({ patch: jolt, weight: 0.5 });
    m.sync(0);
    expect(m.probe(part).offset).toEqual([4.5, 6]);
  });

  it('take their writes from the kit when no writes are given', () => {
    expect(jolt.writes).toEqual(['offset']);
  });

  it('are refused at cue by a kit whose channel of that name folds another way', () => {
    const m = mix<Part, Jolt>(kit<Jolt>({ offset: vec(2, mul()) }));
    expect(() => m.cue({ patch: jolt })).toThrow(/offset is vec\(2, mul\).*vec\(2, sum\)/);
  });

  it('match a custom channel only by identity', () => {
    interface Clip {
      clip?: number;
    }
    const custom: Channel<number> = { merge: Math.min, lerp: (a, b, u) => a + (b - a) * u };
    const own = keys<Part, Clip>(100, [{ at: 0, delta: { clip: 1 } }], { kit: { clip: custom } });
    expect(() => mix<Part, Clip>(kit<Clip>({ clip: custom })).cue({ patch: own })).not.toThrow();
    const lookalike = { ...custom };
    expect(() => mix<Part, Clip>(kit<Clip>({ clip: lookalike })).cue({ patch: own })).toThrow(
      /custom channel/,
    );
  });

  it('give the stock channels kinds, and a last with its own lerp none', () => {
    expect([sum().kind, mul().kind, last().kind, vec(3, sum()).kind]).toEqual([
      'sum',
      'mul',
      'last',
      'vec(3, sum)',
    ]);
    expect(last<number>({ lerp: (a) => a }).kind).toBeUndefined();
  });

  it('a patch with neither writes nor kit is refused where it is made', () => {
    expect(() => patch<Part, Jolt>(0, () => ({}), {})).toThrow(/writes/);
  });
});

describe('patches that read the host', () => {
  interface Pose {
    crawl: number;
  }
  const PART = kit<Pose>({ crawl: sum() });
  const follows = patch<Part, Pose>(
    0,
    (_p, _s, setting) => ({ crawl: (setting.host as { pointer: number }).pointer }),
    { writes: ['crawl'], reads: ['pointer'] },
  );

  it('are refused at cue by a mix whose host lacks a field they read', () => {
    expect(() => mix<Part, Pose>(PART).cue({ patch: follows })).toThrow(/host\.pointer/);
    expect(() => mix<Part, Pose>(PART, { host: { other: 1 } }).cue({ patch: follows })).toThrow(
      /host\.pointer/,
    );
  });

  it('read a primitive host by its own fields', () => {
    const long = patch<Part, Pose, void, string>(
      0,
      (_p, _s, setting) => ({ crawl: setting.host.length }),
      { writes: ['crawl'], reads: ['length'] },
    );
    const m = mix<Part, Pose, string>(PART, { host: 'four' });
    m.cue({ patch: long });
    m.sync(0);
    expect(m.probe(part).crawl).toBe(4);
    expect(() => mix<Part, Pose, string>(PART, { host: 'four' }).cue({ patch: follows })).toThrow(
      /host\.pointer/,
    );
  });

  it('run in a mix whose host has it', () => {
    const m = mix<Part, Pose>(PART, { host: { pointer: 7 } });
    m.cue({ patch: follows });
    m.sync(0);
    expect(m.probe(part).crawl).toBe(7);
  });
});

describe('a typed host', () => {
  interface Pose {
    crawl: number;
  }
  interface Host {
    pointer: number;
  }
  const PART = kit<Pose>({ crawl: sum() });

  it('reaches patches and signals as its own type, with no cast', () => {
    const follows = patch<Part, Pose, void, Host>(
      0,
      (_p, _s, setting) => ({ crawl: setting.host.pointer }),
      { writes: ['crawl'], reads: ['pointer'] },
    );
    const near = slew<Part, Host>((_s, setting) => setting.host.pointer / 10, { riseMs: 0 });
    const m = mix<Part, Pose, Host>(PART, { host: { pointer: 7 } });
    m.cue({ patch: follows, weight: near });
    m.cue({ patch: follows, weight: level<Part>(1) });
    m.sync(0);
    expect(m.probe(part).crawl).toBeCloseTo(7 * 0.7 + 7, 9);
  });

  // A library's patches write a few channels and name no host; the app's pose is wider.
  interface Lit extends Pose {
    glow: number;
  }
  const LIT = kit<Lit>({ crawl: sum(), glow: sum() });

  it('leaves a patch that names no host free to play in a mix that declares one', () => {
    const plain = patch<Part, Pose>(0, () => ({ crawl: 2 }), { writes: ['crawl'] });
    const counts = patch<Part, Pose, { n: number }>(
      0,
      (_p, _s, setting) => ({ crawl: setting.state.n }),
      { writes: ['crawl'], state: () => ({ n: 1 }) },
    );
    const m = mix<Part, Lit, Host>(LIT, { host: { pointer: 7 } });
    m.cue({ patch: plain });
    m.cue({ patch: counts });
    m.blend([plain], level<Part>(1));
    m.sync(0);
    expect(m.probe(part).crawl).toBeCloseTo(5, 9);
  });

  it('types a patch written in the cue by the host of the mix it is cued in', () => {
    const m = mix<Part, Lit, Host>(LIT, { host: { pointer: 7 } });
    m.cue({
      patch: patch(0, (_p, _s, setting) => ({ crawl: setting.host.pointer }), {
        writes: ['crawl'],
      }),
    });
    m.sync(0);
    expect(m.probe(part).crawl).toBe(7);
  });

  it('refuses a patch written for another host', () => {
    const loud = patch<Part, Pose, void, { volume: number }>(
      0,
      (_p, _s, setting) => ({ crawl: setting.host.volume }),
      { writes: ['crawl'] },
    );
    const m = mix<Part, Lit, Host>(LIT, { host: { pointer: 7 } });
    // @ts-expect-error: the patch reads a volume this mix's host does not have.
    m.cue({ patch: loud });
  });

  it('is refused by the type of a mix that does not declare it', () => {
    const near: Signal<Part, Host> = (_s, setting) => setting.host.pointer;
    const m = mix<Part, Pose>(PART, { host: { pointer: 7 } });
    const follows = patch<Part, Pose>(0, () => ({ crawl: 1 }), { writes: ['crawl'] });
    // @ts-expect-error: the mix's host is unknown, so a signal needing a Host cannot play in it.
    m.cue({ patch: follows, weight: near });
  });
});

describe('draining by tag', () => {
  interface Pose {
    crawl: number;
  }
  const PART = kit<Pose>({ crawl: sum() });
  const sender = (what: string) =>
    patch<Part, Pose, null>(0, () => ({}), {
      writes: [],
      state: () => null,
      step: (_s, _dt, _subject, setting) => setting.send(what),
    });

  it("takes one package's events and leaves the others queued", () => {
    const m = mix<Part, Pose>(PART);
    m.cue({ patch: sender('spark'), tags: ['magicsmoke'] });
    m.cue({ patch: sender('chime'), tags: ['wod', 'sound'] });
    m.sync(0);
    m.probe(part);
    m.sync(16);
    m.probe(part);
    const smoke = m.drain<string>('magicsmoke');
    expect(smoke.map((e) => [e.event, e.tags])).toEqual([['spark', ['magicsmoke']]]);
    expect(m.drain<string>('sound').map((e) => e.event)).toEqual(['chime']);
    expect(m.drain()).toEqual([]);
  });

  it('gives an untagged voice no tags', () => {
    const m = mix<Part, Pose>(PART);
    m.cue({ patch: sender('x') });
    m.sync(0);
    m.probe(part);
    m.sync(16);
    m.probe(part);
    expect(m.drain()[0]?.tags).toEqual([]);
  });
});
