import { createHistory as tape } from '@weasel-js/history';
import { describe, expect, it } from 'vitest';
import { kit, sum } from '../../../../src/engine/fold/channels.js';
import { mix } from '../../../../src/engine/mix/mixer.js';
import type { BookOptions, MixOptions, VoiceSpec } from '../../../../src/types.js';
import { patch } from '../../../../src/values/motion/patch.js';

interface Pose {
  x: number;
}
interface Part {
  id: string;
}
const K = kit<Pose>({ x: sum() });
const still = patch<Part, Pose>(400, () => ({ x: 1 }), { writes: ['x'] });

interface Took {
  name: string;
  when: number;
  canceled: boolean;
}

/** A mix and a booker on an outside clock set by hand, which books hits and the inner marks alone. */
function booked(opts: Partial<BookOptions> = {}, mixOpts: MixOptions = {}) {
  const m = mix<Part, Pose>(K, mixOpts);
  let outside = 0;
  const took: Took[] = [];
  const onTake: { run?: (name: string) => void } = {};
  const booker = m.book({
    clock: () => outside,
    ahead: 100,
    late: 40,
    take(item, when) {
      const name = 'hit' in item ? String(item.event) : (item.mark ?? item.name ?? '');
      if (['start', 'in', 'coast', 'out', 'end'].includes(name)) return;
      const t = { name, when, canceled: false };
      took.push(t);
      onTake.run?.(name);
      return {
        cancel: () => {
          t.canceled = true;
        },
      };
    },
    ...opts,
  });
  const sync = (host: number, clock = host) => {
    outside = clock;
    m.sync(host);
  };
  /** How many marks it remembers. */
  const held = () => (booker as unknown as { marked: Map<unknown, unknown> }).marked.size;
  const whens = (name: string) => took.filter((t) => t.name === name).map((t) => t.when);
  return { m, took, onTake, sync, held, whens };
}

/** A cue of an item called `name` at voice ms `at`, a hit or a mark. */
const cueOf = (kind: string, name: string, at: number): VoiceSpec<Part, Pose> => ({
  patch: still,
  loop: false,
  ...(kind === 'hit' ? { hits: [{ at, event: name }] } : { marks: { [name]: at } }),
});

describe.each(['hit', 'mark'])('a take that moves a later %s of its batch', (kind) => {
  const run = (change: (b: ReturnType<typeof booked>, late: Late) => void) => {
    const b = booked();
    b.sync(0);
    const owner = b.m.owns({});
    b.m.cue(cueOf(kind, 'first', 50));
    const voice = b.m.cue({ owner, ...cueOf(kind, 'second', 60) });
    b.onTake.run = (name) => {
      if (name === 'first' && b.took.length === 1) change(b, { voice, owner });
    };
    b.sync(0);
    return b;
  };
  type Late = {
    voice: ReturnType<ReturnType<typeof booked>['m']['cue']>;
    owner: ReturnType<ReturnType<typeof booked>['m']['owns']>;
  };

  it.each<[string, (b: ReturnType<typeof booked>, l: Late) => void, number]>([
    ['its voice’s rate', (_, { voice }) => (voice.rate = 0.75), 80],
    ['its owner’s rate', (_, { owner }) => (owner.rate = 0.75), 80],
    ['the mix’s rate', ({ m }) => (m.rate = 0.75), 80],
  ])('has it handed over at its new time after %s', (_, change, when) => {
    const { took, whens, sync } = run(change);
    expect(whens('second')).toEqual([when]);
    for (let t = 10; t <= 200; t += 10) sync(t);
    expect(whens('second')).toEqual([when]);
    expect(took.some((t) => t.name === 'second' && t.canceled)).toBe(false);
  });

  it('leaves it for later where it left the window', () => {
    const { whens, sync } = run((_, { voice }) => {
      voice.rate = 0.5;
    });
    expect(whens('second')).toEqual([]);
    for (let t = 10; t <= 200; t += 10) sync(t);
    expect(whens('second')).toEqual([120]);
  });

  it.each<[string, (l: Late) => void]>([
    ['fades it at once', ({ voice }) => voice.fade({ over: 0 })],
    ['drops its owner', ({ owner }) => owner.fade({ over: 0 })],
  ])('never hands it over where it %s', (_, change) => {
    const { whens, sync } = run((__, late) => change(late));
    for (let t = 0; t <= 200; t += 10) sync(t);
    expect(whens('second')).toEqual([]);
  });
});

it('never hands over a hit that a take before it in the batch seeks past', () => {
  const b = booked();
  b.sync(0);
  b.m.cue(cueOf('hit', 'first', 50));
  const voice = b.m.cue(cueOf('hit', 'second', 60));
  b.onTake.run = () => voice.seek(70);
  for (let t = 0; t <= 200; t += 10) b.sync(t);
  expect(b.whens('second')).toEqual([]);
});

describe('a mark the outside clock played before the mix got there', () => {
  /** A mark at 100 played at host 16, then moved by `change`. */
  const played = (mixOpts: MixOptions = {}) => {
    const b = booked({ ahead: 150 }, mixOpts);
    b.sync(0);
    const owner = b.m.owns({});
    const voice = b.m.cue({ owner, ...cueOf('mark', 'mid', 100) });
    b.sync(0);
    b.sync(16, 120);
    const on = (from: number, to: number) => {
      for (let t = from; t <= to; t += 8) b.sync(t, t + 104);
    };
    return { ...b, owner, voice, on };
  };

  it('is not taken again after a slowdown, of its voice or its owner', () => {
    for (const by of ['voice', 'owner'] as const) {
      const b = played();
      b[by].rate = 0.2;
      b.on(120, 600);
      expect(b.whens('mid')).toEqual([100]);
    }
  });

  it('is not taken again after a stop, or a rebase', () => {
    const b = played();
    b.voice.rate = 0;
    b.on(24, 200);
    b.voice.rate = 1;
    b.on(208, 400);
    expect(b.whens('mid')).toEqual([100]);

    const r = played();
    r.voice.rate = 0.2;
    r.on(24, 48);
    r.m.rebase();
    r.on(500, 1100);
    expect(r.whens('mid')).toEqual([100]);
  });

  it.each(['hit', 'mark'])(
    'is not taken again as a voice yet to start has its start moved, a %s',
    (kind) => {
      const b = booked({ ahead: 150 });
      b.sync(0);
      b.m.cue({ ...cueOf(kind, 'mid', 20), start: 80 });
      b.sync(0);
      b.sync(16, 120);
      b.m.rate = 0.9;
      for (let t = 24; t <= 400; t += 8) b.sync(t, t + 104);
      expect(b.whens('mid')).toEqual([100]);
    },
  );

  it('is let go of once its voice leaves', () => {
    for (const over of [0, 40]) {
      const b = played();
      b.voice.rate = 0.1;
      b.on(24, 40);
      expect(b.held()).toBeGreaterThan(0);
      b.voice.fade({ over });
      b.owner.fade({ over });
      b.on(48, 200);
      expect(b.held()).toBe(0);
    }
  });

  it('is taken again once a seek has its voice or the mix reach it again', () => {
    for (const rate of [1, 0.4]) {
      const b = played();
      b.voice.rate = rate;
      b.on(24, 32);
      b.voice.seek(0);
      b.on(40, 500);
      expect(b.whens('mid')).toHaveLength(2);
    }
    const s = played({ history: { ms: 5000, tape } });
    s.m.seek(4);
    s.on(24, 300);
    expect(s.whens('mid')).toHaveLength(2);
  });

  it('is not taken again where its voice is sought once the mix has passed it, to past it', () => {
    const b = booked({ ahead: 20 });
    b.sync(0);
    const voice = b.m.cue(cueOf('mark', 'mid', 30));
    for (let t = 0; t <= 40; t += 8) b.sync(t);
    voice.seek(60);
    for (let t = 48; t <= 200; t += 8) b.sync(t);
    expect(b.whens('mid')).toEqual([30]);
  });
});

describe('a hit its voice first runs back over', () => {
  const crossed = 50 + Math.sqrt(1500);
  const hits = [{ at: 90, event: 'up' }];
  /** The voice reads 100 at 0, 75 at 50, and 100 again at 100. */
  const turning = (owned: boolean, ahead: number) => {
    const b = booked({ ahead });
    if (!owned) b.sync(0);
    const place = owned ? { owner: b.m.owns({}), start: 0 } : {};
    const h = b.m.cue({ ...place, patch: still, loop: false, rate: -1, seek: 100, hits });
    h.ramp(1, 100);
    return { ...b, h };
  };

  it.each([
    [true, 10],
    [true, 100],
    [false, 10],
    [false, 100],
  ])('is booked once, as it comes into the window (owned %s, %i ahead)', (owned, ahead) => {
    const { m, took, sync } = turning(owned, ahead);
    for (let t = 0; t <= 300; t += 4) {
      sync(t);
      if (t + ahead < crossed) {
        expect(took).toHaveLength(0);
        // The ticker has to come back for it.
        expect(m.inert).toBe(false);
      }
    }
    expect(took).toHaveLength(1);
    expect(took[0]?.when).toBeCloseTo(crossed, 6);
  });

  it('is booked where a rate turns the voice around, and one it had not come back over is not', () => {
    const b = booked({ ahead: 10 });
    b.sync(0);
    const h = b.m.cue({
      patch: still,
      loop: false,
      rate: -1,
      seek: 100,
      hits: [{ at: 70, event: 'below' }, ...hits],
    });
    for (let t = 0; t <= 20; t += 4) b.sync(t);
    h.rate = 1;
    for (let t = 24; t <= 200; t += 4) b.sync(t);
    expect(b.took.map((t) => [t.name, t.when])).toEqual([['up', 30]]);
  });

  it('is booked after a seek of the voice or the mix puts it on the way back', () => {
    const b = turning(false, 10);
    for (let t = 0; t <= 160; t += 4) b.sync(t);
    b.h.seek(100);
    b.h.rate = -1;
    b.h.ramp(1, 100);
    for (let t = 164; t <= 400; t += 4) b.sync(t);
    expect(b.took).toHaveLength(2);
    expect(b.took[1]?.when).toBeCloseTo(160 + crossed, 6);

    const s = booked({ ahead: 10 }, { history: { ms: 5000, tape } });
    s.sync(0);
    s.m.cue({ patch: still, loop: false, rate: -1, seek: 100, hits }).ramp(1, 100);
    for (let t = 0; t <= 160; t += 4) s.sync(t);
    s.m.seek(20);
    for (let t = 164; t <= 400; t += 4) s.sync(t);
    expect(s.took).toHaveLength(2);
  });

  it('is taken once by a voice that goes up, back and up over it', () => {
    const b = booked({ ahead: 10 });
    b.sync(0);
    const h = b.m.cue({ patch: still, loop: false, seek: 85, hits });
    h.ramp(-1, 20);
    for (let t = 0; t <= 40; t += 4) b.sync(t);
    h.ramp(1, 20);
    for (let t = 44; t <= 200; t += 4) b.sync(t);
    expect(b.took).toHaveLength(1);
  });
});
