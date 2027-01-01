import { createHistory as tape } from '@weasel-js/history';
import { describe, expect, it } from 'vitest';
import { kit, sum } from '../../../../src/engine/fold/channels.js';
import { type Mixer, mix } from '../../../../src/engine/mix/mixer.js';
import { type Blend, moveRead, UNREAD } from '../../../../src/engine/mix/signals/blend.js';
import { slew } from '../../../../src/engine/mix/signals/follow.js';
import { input, level } from '../../../../src/engine/mix/signals/signals.js';
import type { Voice } from '../../../../src/engine/voice/voice.js';
import type { Signal } from '../../../../src/types.js';
import { patch } from '../../../../src/values/motion/patch.js';

interface Pose {
  crawl: number;
}
const K = kit<Pose>({ crawl: sum() });
interface Part {
  id: string;
}
const holds = (v: number) => patch<Part, Pose>(0, () => ({ crawl: v }), { writes: ['crawl'] });

/** The blend the mix's first voice belongs to. */
const blendIn = (m: unknown): Blend<Part, Pose> =>
  (m as { cued: Voice<Part, Pose>[] }).cued[0]?.blend?.of as Blend<Part, Pose>;

describe("a blend's lane read of a subject given a new number", () => {
  /** A blend read on lanes for subjects 0 to 2, and what lanes would now take as the read at `slot`. */
  const setup = () => {
    const m = mix<Part, Pose>(K, { lanes: true });
    const k = level<Part>(0);
    m.sync(0);
    m.blend([holds(0), holds(10)], (s, setting) => k(s, setting) + Number(s.id) / 10);
    const parts = ['0', '1', '2'].map((id) => ({ id }));
    for (const t of [16, 32]) {
      m.sync(t);
      for (const p of parts) m.probe(p);
    }
    const mixer = m as unknown as Mixer<Part, Pose>;
    const second = mixer.cued[1] as Voice<Part, Pose>;
    const move = (from: number, to: number) => moveRead(blendIn(m), mixer.frame, from, to);
    return { m, k, parts, move, read: (slot: number) => mixer.laneRead(second, slot) };
  };

  it('moves with the inputs it was read under', () => {
    const { m, k, parts, move, read } = setup();
    const of = blendIn(m);
    // Slot 1 as it stands for a subject dropped before the last change to the selector's input.
    of.inputs[1] = -1;
    move(2, 1);
    expect(read(1)).toBeCloseTo(0.2, 12);
    expect(read(2)).toBe(UNREAD);
    m.sync(48);
    for (const p of parts) m.probe(p);
    of.inputs[2] = (of.inputs[2] as number) - 1;
    k.set(0.5);
    move(2, 0);
    expect(read(0)).toBe(UNREAD);
  });

  it('keeps later reads after a move that makes room', () => {
    const { m, move, read } = setup();
    const of = blendIn(m);
    const to = of.frames.length;
    move(2, to);
    expect(read(to)).toBeCloseTo(0.2, 12);
    expect(of.inputs.length).toBe(of.frames.length);
  });
});

describe('a blend after a drop', () => {
  it('holds the dropped subject no longer', () => {
    const m = mix<Part, Pose>(K, { lanes: false });
    m.sync(0);
    m.blend([holds(0), holds(10)], level<Part>(0.5));
    const a = { id: 'a' };
    m.sync(16);
    expect(m.probe(a).crawl).toBe(5);
    expect(blendIn(m).subject).toBe(a);
    m.drop(a);
    expect(blendIn(m).subject).toBeUndefined();
    expect(m.probe(a).crawl).toBe(5);
  });
});

describe('a blend on lanes', () => {
  it('reads its signal once a frame for a subject, NaN reads included', () => {
    const calls = (v: number) => {
      let n = 0;
      const m = mix<Part, Pose>(K, { name: 'calls' });
      m.sync(0);
      m.blend([holds(0), holds(10)], () => {
        n++;
        return v;
      });
      const a = { id: 'a' };
      for (let t = 16; t <= 64; t += 16) {
        m.sync(t);
        m.probe(a);
      }
      return n;
    };
    expect(calls(Number.NaN)).toBe(calls(0.5));
  });
});

describe('a blend whose level is set between two probes of one frame', () => {
  for (const lanes of [true, false])
    it(`reads the level afresh, as a voice weighted by it alone does (lanes ${lanes})`, () => {
      const m = mix<Part, Pose>(K, { name: 'set', lanes });
      const k = level<Part>(0);
      m.sync(0);
      m.blend([holds(0), holds(10)], k);
      const a = { id: 'a' };
      m.sync(16);
      expect(m.probe(a).crawl).toBe(0);
      m.sync(32);
      expect(m.probe(a).crawl).toBe(0);
      k.set(1);
      expect(m.probe(a).crawl).toBe(10);
    });
});

describe('a blend whose signal keeps state', () => {
  /** A patch counting its own reads under one owner, whatever voice plays it. */
  const counting = () => {
    const owner = {};
    return patch<Part, Pose>(
      0,
      (_p, _s, setting) => {
        const c = setting.keep(owner, () => ({ n: 0 }));
        c.n++;
        return { crawl: c.n };
      },
      { writes: ['crawl'] },
    );
  };

  it('leaves each member’s patch its own state', () => {
    const m = mix<Part, Pose>(K, { name: 'own', lanes: false });
    m.sync(0);
    const p = counting();
    m.blend([p, p], slew<Part>(level<Part>(0.5), { riseMs: 100 }));
    m.sync(16);
    expect(m.probe({ id: 'a' }).crawl).toBe(1);
  });

  it('hands its state to a member whose patch kept state first', () => {
    let keeps = false;
    const by = (_s: Part, setting: Parameters<Signal<Part>>[1]) => {
      if (!keeps) return 0.5;
      const st = setting.keep(by, () => ({ n: 0 }));
      return ++st.n / 10;
    };
    const m = mix<Part, Pose>(K, { name: 'handed', lanes: false });
    m.sync(0);
    const [first, second] = m.blend([counting(), counting()], by);
    const a = { id: 'a' };
    m.sync(16);
    m.probe(a);
    keeps = true;
    m.sync(32);
    m.probe(a);
    m.sync(48);
    m.probe(a);
    first?.fade({ over: 0 });
    m.sync(64);
    m.probe(a);
    // Read once a frame from 32 on: 0.1, 0.2, then 0.3 on the second member alone.
    expect(second?.weightOf(a)).toBeCloseTo(0.3, 9);
  });
});

describe('a blend after a member retires', () => {
  it('lets go of the retired member, and takes it back where a seek brings it back', () => {
    const m = mix<Part, Pose>(K, { name: 'retire', history: { ms: 10_000, tape } });
    m.sync(0);
    const [first] = m.blend([holds(0), holds(10)], level<Part>(0.5));
    const a = { id: 'a' };
    m.sync(16);
    m.probe(a);
    m.sync(32);
    m.probe(a);
    // Faded in the frame at 32, so a seek to 16 lands before it.
    first?.fade({ over: 0 });
    m.sync(48);
    m.probe(a);
    m.sync(64);
    expect(blendIn(m).members.length).toBe(1);
    m.seek(16);
    expect(blendIn(m).members.length).toBe(2);
    expect(m.probe(a).crawl).toBe(5);
  });

  it('lets go of the retired member without history', () => {
    const m = mix<Part, Pose>(K, { name: 'retire-plain' });
    m.sync(0);
    const [first] = m.blend([holds(0), holds(10)], level<Part>(0.5));
    m.sync(16);
    m.probe({ id: 'a' });
    first?.fade({ over: 0 });
    m.sync(32);
    m.sync(48);
    expect(blendIn(m).members.length).toBe(1);
  });
});

it('refuses a cue from a member stagger and cues no member', () => {
  const m = mix<Part, Pose>(K, { lanes: false });
  const subject = { id: 'a' };
  m.sync(0);
  expect(() =>
    m.blend([holds(10), holds(30)], () => 0.25, {
      subjects: [subject],
      stagger: () => {
        m.cue({ patch: holds(2), subjects: [subject] });
        return 0;
      },
    }),
  ).toThrow('blits: cannot cue inside a patch, easing or signal');
  expect(m.voices()).toEqual([]);
});

it('takes both retired members back when playing through the blend cue', () => {
  const m = mix<Part, Pose>(K, { lanes: false, history: { ms: 5000, tape } });
  m.sync(0);
  m.sync(20);
  const finite = (v: number) => patch<Part, Pose>(50, () => ({ crawl: v }), { writes: ['crawl'] });
  m.blend([finite(0), finite(10)], level<Part>(0.5));
  const of = blendIn(m);
  m.sync(30);
  const a = { id: 'a' };
  expect(m.probe(a).crawl).toBe(5);
  m.sync(90);
  expect(of.members).toHaveLength(0);
  expect(of.subject).toBeUndefined();
  expect(of.reads.has(a)).toBe(false);
  m.seek(0);
  m.sync(120);
  expect(of.members).toHaveLength(2);
  m.close();
});

it('keeps a stateful selector cached when an unrelated input changes', () => {
  const m = mix<Part, Pose>(K, { lanes: false });
  const other = level<Part>(0);
  const a = { id: 'a' };
  const by = (_s: Part, setting: Parameters<Signal<Part>>[1]) => {
    const counter = setting.keep(by, () => ({ n: 0 }));
    return ++counter.n / 10;
  };
  m.sync(0);
  m.blend([holds(0), holds(10)], by);
  m.sync(16);
  const was = m.probe(a).crawl;
  expect(was).toBeCloseTo(1);
  other.set(1);
  expect(m.probe(a).crawl).toBe(was);
});

it('shares the restored selector state through a member taking over after a seek', () => {
  const m = mix<Part, Pose>(K, { lanes: false, history: { ms: 1000, every: 1, tape } });
  const a = { id: 'a' };
  const by = (_s: Part, setting: Parameters<Signal<Part>>[1]) => {
    const counter = setting.keep(by, () => ({ n: 0 }));
    return ++counter.n / 10;
  };
  m.sync(0);
  const [first, second] = m.blend([holds(0), holds(10)], by);
  m.probe(a);
  m.sync(16);
  m.probe(a);
  m.sync(32);
  m.probe(a);
  m.seek(16);
  m.probe(a);
  expect(second?.weightOf(a)).toBeCloseTo(0.3);
  m.sync(48);
  m.probe(a);
  expect(second?.weightOf(a)).toBeCloseTo(0.4);
  first?.fade({ over: 0 });
  m.sync(64);
  m.probe(a);
  expect(second?.weightOf(a)).toBeCloseTo(0.5);
});

describe("a blend selector's setting", () => {
  it('preserves the patch setting’s state access and stagger when spread', () => {
    const m = mix<Part, Pose>(K);
    const s = { id: 'a' };
    const owner = {};
    const p = patch<Part, Pose>(
      100,
      (_p, _s, setting) => {
        const copied = { ...setting };
        expect(copied.keep(owner, () => 7)).toBe(setting.keep(owner, () => 9));
        expect(copied).toHaveProperty('lag', 20);
        return { crawl: 1 };
      },
      { writes: ['crawl'] },
    );
    m.cue({ patch: p, stagger: () => 20 });
    m.sync(0);
    m.probe(s);
    m.sync(40);
    expect(m.probe(s).crawl).toBe(1);
  });

  it('keeps its frame gap in a copy, capped as the setting has it', () => {
    let reduce = false;
    const m = mix<Part, Pose>(K, { maxDt: 40, reduce: () => reduce });
    const seen: number[][] = [];
    m.blend([holds(1), holds(2)], (_s, setting) => {
      const copied = { ...setting };
      expect(copied.keep).toBe(setting.keep);
      seen.push([copied.dt, setting.dt]);
      return 0;
    });
    const s = { id: 'a' };
    for (const t of [0, 16, 32, 132]) {
      m.sync(t);
      m.probe(s);
    }
    reduce = true;
    m.sync(148);
    m.probe(s);
    const dts = [0, 16, 16, 40, Number.POSITIVE_INFINITY];
    expect(seen).toEqual(dts.map((dt) => [dt, dt]));
  });
});

it('shares the selector revision between lanes and the general fold', () => {
  const m = mix<Part, Pose>(K, { lanes: true });
  const selector = level<Part>(0.2);
  const unrelated = level<Part>(0);
  const parts = [{ id: 'a' }, { id: 'b' }, { id: 'c' }];
  m.blend([holds(0), holds(10)], selector);
  for (const t of [0, 16, 32]) {
    m.sync(t);
    for (const subject of parts) m.probe(subject);
  }
  const blend = blendIn(m);
  const cell = blend.reads.get(parts[0] as Part);
  expect(cell).toBeDefined();
  const before = cell?.heard;
  unrelated.set(1);
  expect(m.probe(parts[0] as Part).crawl).toBeCloseTo(2);
  expect(cell?.heard).toBe(before);
  selector.set(0.8);
  expect(m.probe(parts[0] as Part).crawl).toBeCloseTo(8);
  expect(cell?.heard).not.toBe(before);
});

it('carries the live frame selector read into a current-time projection', () => {
  const m = mix<Part, Pose>(K, { lanes: false });
  const a = { id: 'a' };
  const by: Signal<Part> = (_, setting) => ++setting.keep(by, () => ({ n: 0 })).n / 10;
  m.blend([holds(0), holds(10)], by);
  m.sync(0);
  const live = m.probe(a).crawl;
  expect(live).toBeCloseTo(1);
  expect(m.project(m.now).probe(a).crawl).toBe(live);
  expect(m.probe(a).crawl).toBe(live);
});

it.each([true, false])('keeps selector state when blend members rebuild, lanes %s', (lanes) => {
  const m = mix<Part, Pose>(K, { lanes });
  const a = { id: 'a' };
  const by: Signal<Part> = (_, setting) => ++setting.keep(by, () => ({ n: 0 })).n / 10;
  const finite = (v: number) =>
    patch<Part, Pose>(1000, () => ({ crawl: v }), { writes: ['crawl'] });
  const [first, second] = m.blend([finite(0), finite(10)], by);
  m.sync(0);
  expect(m.probe(a).crawl).toBeCloseTo(1);
  first?.seek(10);
  second?.seek(10);
  m.sync(16);
  expect(m.probe(a).crawl).toBeCloseTo(2);
  first?.fade({ over: 0 });
  m.sync(32);
  expect(m.project(m.now).probe(a).crawl).toBeCloseTo(3);
  expect(m.probe(a).crawl).toBeCloseTo(3);
});

it('carries projected selector progress past the member that sampled it', () => {
  const m = mix<Part, Pose>(K, { lanes: false });
  const a = { id: 'a' };
  const by: Signal<Part> = (_, setting) => ++setting.keep(by, () => ({ n: 0 })).n / 10;
  m.blend(
    [
      patch<Part, Pose>(50, () => ({ crawl: 0 }), { writes: ['crawl'] }),
      patch<Part, Pose>(100, () => ({ crawl: 10 }), { writes: ['crawl'] }),
    ],
    by,
  );
  m.sync(0);
  expect(m.probe(a).crawl).toBeCloseTo(1);
  m.announce('mid', { at: 25 });
  const ahead = m.project(75).probe(a).crawl;
  m.sync(25);
  expect(m.probe(a).crawl).toBeCloseTo(2);
  // Projection also reads at the first member’s end, a stop on the way to 75.
  m.sync(50);
  expect(m.probe(a).crawl).toBeCloseTo(3);
  m.sync(75);
  expect(m.probe(a).crawl).toBeCloseTo(4);
  expect(ahead).toBeCloseTo(4);
});

it.each([false, true])(
  'reuses a general selector read nested in an active lane fill, already filled %s',
  (filled) => {
    const m = mix<Part, Pose>(K, { lanes: true }) as Mixer<Part, Pose>;
    const parts = Array.from({ length: 16 }, (_, id) => ({ id: String(id) }));
    const a = parts[filled ? 1 : 0] as Part;
    const b = parts[filled ? 0 : 1] as Part;
    const reads = new Map<Part, number>();
    let gap: number | undefined;
    const by: Signal<Part> = (subject, setting) => {
      if (subject === b) gap = setting.dt;
      const count = (reads.get(subject) ?? 0) + 1;
      reads.set(subject, count);
      return count / 10;
    };
    let armed = false;
    let nested: number | undefined;
    m.blend(
      [
        patch<Part, Pose>(
          0,
          (_, subject) => {
            if (armed && subject === a && m.lanes?.filling && nested === undefined)
              nested = m.probe(b).crawl;
            return { crawl: 0 };
          },
          { writes: ['crawl'] },
        ),
        holds(10),
      ],
      by,
    );
    for (const time of [0, 16, 32]) {
      m.sync(time);
      reads.clear();
      for (const subject of parts) m.probe(subject);
    }
    armed = true;
    reads.clear();
    m.sync(48);
    m.probe(a);
    expect(nested).toBeCloseTo(1);
    if (!filled) expect(m.probe(b).crawl).toBe(nested);
    expect(reads.get(b)).toBe(1);
    armed = false;
    m.sync(64);
    m.probe(b);
    expect(gap).toBe(16);
  },
);

it('updates read-ahead weight after a selector input reports during an interrupted frame', () => {
  const m = mix<Part, Pose>(K, { lanes: false });
  const subject = { id: 'a' };
  const k = level<Part>(0.25);
  const by: Signal<Part> = input<Part>(
    (s, setting) => k(s, setting) + ++setting.keep(by, () => ({ n: 0 })).n / 10,
    [k],
  );
  let fail = true;
  const [_, second] = m.blend(
    [
      patch<Part, Pose>(
        1000,
        () => {
          if (fail) {
            fail = false;
            throw new Error('sample interrupted');
          }
          return { crawl: 0 };
        },
        { writes: ['crawl'] },
      ),
      patch<Part, Pose>(
        1000,
        (_, _subject, setting) => ({
          crawl: setting.weight + setting.keep(by, () => ({ n: 100 })).n - 100,
        }),
        {
          writes: ['crawl'],
          velocity: () => ({ crawl: 0 }),
        },
      ),
    ],
    by,
  );
  m.sync(0);
  expect(() => m.probe(subject)).toThrow('sample interrupted');
  k.set(0.75);
  expect(second?.read(subject, 10)?.value).toBeCloseTo(0.95);
  expect(m.probe(subject).crawl).toBeCloseTo(0.95 * 0.95);
});

it.each([false, true])('counts blend selector time from the last probe, lanes %s', (lanes) => {
  const m = mix<Part, Pose>(K, { lanes });
  const parts = Array.from({ length: 16 }, (_, i) => ({ id: String(i) }));
  const first = parts[0] as Part;
  const value = (crawl: number) =>
    patch<Part, Pose>(1000, () => ({ crawl }), { writes: ['crawl'] });
  m.blend([value(0), value(100)], (_, setting) => Math.max(0.01, setting.dt / 100));
  for (const t of [0, 16, 32]) {
    m.sync(t);
    for (const part of parts) m.probe(part);
  }
  m.sync(48);
  for (const part of parts.slice(1)) m.probe(part);
  expect(m.project(64).probe(first).crawl).toBeCloseTo(32);
  m.sync(64);
  expect(m.probe(first).crawl).toBeCloseTo(32);
});

it.each([true, false])('settles a follower after its selector throws, lanes %s', (lanes) => {
  for (const [firstRead, drop] of [
    [true, false],
    [false, false],
    [true, true],
  ]) {
    const m = mix<Part, Pose>(K, { lanes });
    const a = { id: 'a' };
    const b = { id: 'b' };
    const target = level<Part>(firstRead ? 1 : 0);
    const follow = slew(target, { from: 0, riseMs: 100 });
    let fail = true;
    const by = input<Part>(
      (subject, setting) => {
        const k = follow(subject, setting);
        if (subject === a && fail && target(subject, setting) === 1) {
          fail = false;
          throw new Error('selector interrupted');
        }
        return k;
      },
      [follow],
    );
    by.touch();
    m.blend([holds(0), holds(10)], by);
    m.sync(0);
    if (!firstRead) {
      m.probe(a);
      target.set(1);
      m.sync(16);
    }
    expect(() => m.probe(a)).toThrow('selector interrupted');
    if (drop) m.drop(a);
    m.probe(b);
    if (!drop) m.probe(a);
    m.sync(50);
    if (!drop) m.probe(a);
    m.probe(b);
    m.sync(200);
    if (!drop) m.probe(a);
    m.probe(b);
    expect(blendIn(m).followersMoving).toBe(0);
  }
});

it.each([true, false])(
  'keeps selector and patch state separate with the same owner, lanes %s',
  (lanes) => {
    const m = mix<Part, Pose>(K, { lanes });
    const owner = {};
    const a = { id: 'a' };
    const count = (setting: import('../../../../src/types.js').Setting) =>
      ++setting.keep(owner, () => ({ n: 0 })).n;
    const member = () =>
      patch<Part, Pose>(0, (_phase, _subject, setting) => ({ crawl: count(setting) }), {
        writes: ['crawl'],
      });
    m.blend([member(), member()], (_, setting) => count(setting) / 10);
    m.sync(0);
    expect(m.probe(a).crawl).toBe(1);
    expect(m.project(16).probe(a).crawl).toBe(2);
    m.sync(16);
    expect(m.probe(a).crawl).toBe(2);
  },
);

it('places the signal stops over the members captured before staggering', () => {
  const m = mix<Part, Pose>(K, { lanes: false });
  const subject = { id: 'a' };
  const members = [holds(10), holds(30)];
  m.sync(0);
  const voices = m.blend(members, () => 1, {
    subjects: [subject],
    stagger: () => {
      members.push(holds(50));
      return 0;
    },
  });
  expect(voices).toHaveLength(2);
  expect(m.probe(subject).crawl).toBe(30);
});

it.each([true, false])(
  'uses one frame cutoff when a blend ball moves onto a subject, lanes %s',
  (lanes) => {
    const m = mix<Part, Pose>(K, { lanes });
    const subject = { id: 'outside' };
    m.plot([subject], Float64Array.of(0, 0));
    const ball = { x: 4, r: 1 };
    m.blend([holds(4), holds(9)], m.around(ball));
    m.sync(0);
    expect(m.probe(subject).crawl).toBe(4);
    ball.x = 0;
    expect(m.probe(subject).crawl).toBe(4);
    m.sync(16);
    expect(m.probe(subject).crawl).toBe(9);
    ball.x = 4;
    expect(m.probe(subject).crawl).toBe(4);
  },
);
