import { createHistory as tape } from '@weasel-js/history';
import { describe, expect, it } from 'vitest';
import { kit, last, max, mul, sum, vec } from '../src/engine/fold/channels.js';
import { mix } from '../src/engine/mix/mixer.js';
import { input, level, share } from '../src/engine/mix/signals/signals.js';
import type { Setting, Signal } from '../src/types.js';
import { mixHex } from '../src/values/color/color.js';
import { spring, tween } from '../src/values/motion/motion.js';
import { keys, patch } from '../src/values/motion/patch.js';

interface Pose {
  gain: number;
  crawl: number;
  dark: number;
  color?: number;
  position: number[];
}
const PART = kit<Pose>({
  gain: mul(),
  crawl: sum(),
  dark: max(),
  color: last<number>({ lerp: mixHex }),
  position: vec(3, sum()),
});

interface Part {
  id: string;
}
const part = { id: 'a' };

const holds = <K extends keyof Pose>(channel: K, value: Pose[K]) =>
  patch<Part, Pose>(0, () => ({ [channel]: value }) as Partial<Pose>, { writes: [channel] });

describe('role fold', () => {
  it('folds only the channels a patch writes, as a fold outside a role does', () => {
    // The patch declares crawl and returns dark besides, which no fold may take.
    const loose = patch<Part, Pose>(0, () => ({ crawl: 3, dark: 0.7 }), { writes: ['crawl'] });
    for (const role of [undefined, 'phase']) {
      const m = mix<Part, Pose>(PART, { lanes: false });
      m.cue({ patch: loose, role });
      m.cue({ patch: holds('crawl', 5), role });
      m.sync(0);
      expect(m.probe(part).dark, `role ${role}`).toBe(0);
    }
  });

  it('two voices in a role driving the same value produce that value, on every channel', () => {
    for (const [channel, value] of [
      ['gain', 0.06],
      ['crawl', 4],
      ['dark', 0.8],
    ] as const) {
      const m = mix<Part, Pose>(PART);
      m.cue({ patch: holds(channel, value), role: 'phase' });
      m.cue({ patch: holds(channel, value), role: 'phase' });
      m.sync(0);
      expect(m.probe(part)[channel]).toBeCloseTo(value, 9);
    }
  });

  it('folds the voices carrying a tag the mix declares a role, as one role', () => {
    const m = mix<Part, Pose>(PART, { roles: ['phase'] });
    m.cue({ patch: holds('gain', 0.06), tags: ['phase'] });
    m.cue({ patch: holds('gain', 0.06), tags: ['other', 'phase'] });
    m.sync(0);
    expect(m.probe(part).gain).toBeCloseTo(0.06, 9);
  });

  it('refuses a voice whose tags and role name two roles', () => {
    const m = mix<Part, Pose>(PART, { roles: ['phase', 'beat'] });
    expect(() => m.cue({ patch: holds('gain', 1), tags: ['phase', 'beat'] })).toThrow(/one role/);
    expect(() => m.cue({ patch: holds('gain', 1), tags: ['beat'], role: 'x' })).toThrow(/one role/);
    expect(() => m.cue({ patch: holds('gain', 1), tags: ['beat'], role: 'beat' })).not.toThrow();
  });
});

describe('fade', () => {
  it('a voice stopped mid-pass makes no jump larger than its per-frame ramp', () => {
    const m = mix<Part, Pose>(PART);
    const h = m.cue({ patch: holds('crawl', 100), fade: { out: 100 } });
    m.sync(0);
    let previous = m.probe(part).crawl;
    h.fade();
    const seen: number[] = [];
    for (let now = 16; now <= 128; now += 16) {
      m.sync(now);
      const value = m.probe(part).crawl;
      seen.push(Math.abs(value - previous));
      previous = value;
    }
    // 100 units over 100 ms, sampled every 16: no step bigger than one frame's worth.
    expect(Math.max(...seen)).toBeLessThanOrEqual(100 * (16 / 100) + 1e-9);
    expect(previous).toBe(0);
  });

  it('fade in ramps from rest, and reduced motion snaps it', () => {
    const m = mix<Part, Pose>(PART);
    m.cue({ patch: holds('crawl', 100), fade: { in: 100 } });
    m.sync(0);
    expect(m.probe(part).crawl).toBeCloseTo(0, 9);
    m.sync(50);
    expect(m.probe(part).crawl).toBeCloseTo(50, 9);

    const snapped = mix<Part, Pose>(PART, { reduce: true });
    snapped.cue({ patch: holds('crawl', 100), fade: { in: 100 } });
    snapped.sync(0);
    expect(snapped.probe(part).crawl).toBeCloseTo(100, 9);
  });

  it('clear takes `over`, the same word handle.fade takes', async () => {
    const m = mix<Part, Pose>(PART);
    const h = m.cue({ patch: holds('crawl', 100) });
    m.sync(0);
    m.probe(part);
    m.mute({ over: 100 });
    m.sync(50);
    expect(m.probe(part).crawl).toBeCloseTo(50, 9);
    m.sync(100);
    m.probe(part);
    expect(m.live).toBe(false);
    await h.done;
    expect(h.state).toBe('done');
  });

  it('mute with no options fades each voice over its own fade.out', () => {
    const m = mix<Part, Pose>(PART);
    m.cue({ patch: holds('crawl', 100), fade: { out: 200 } });
    m.sync(0);
    m.probe(part);
    m.mute();
    m.sync(100);
    expect(m.probe(part).crawl).toBeCloseTo(50, 9);
    m.sync(200);
    m.probe(part);
    expect(m.live).toBe(false);
  });

  it("mute at: 'rest' leaves each voice at rest, and fades an owner at once", () => {
    const settling = patch<Part, Pose>(
      0,
      (_phase, _p, setting) => ({ crawl: setting.timestamp >= 100 ? 0 : 10 }),
      { writes: ['crawl'] },
    );
    const m = mix<Part, Pose>(PART);
    m.cue({ patch: settling });
    const o = m.owns({});
    m.cue({ patch: holds('crawl', 10), owner: o });
    m.sync(0);
    expect(m.probe(part).crawl).toBe(20);
    m.mute({ at: 'rest', over: 100 });
    m.sync(50);
    expect(m.probe(part).crawl).toBeCloseTo(15, 9);
    m.sync(100);
    expect(m.probe(part).crawl).toBe(0);
    m.sync(116);
    expect(m.live).toBe(false);
    expect(o.state).toBe('done');
  });

  it('mute honors a deadline for a voice that never rests', () => {
    const m = mix<Part, Pose>(PART);
    m.cue({ patch: holds('crawl', 10) });
    m.sync(0);
    m.probe(part);
    m.mute({ at: 'rest', deadline: 200 });
    m.sync(100);
    expect(m.probe(part).crawl).toBe(10);
    m.sync(200);
    m.probe(part);
    expect(m.live).toBe(false);
  });

  it('mute at a mix time ahead plays every voice untouched until then', () => {
    const m = mix<Part, Pose>(PART);
    m.cue({ patch: holds('crawl', 100) });
    m.sync(0);
    m.probe(part);
    m.mute({ at: 100, over: 100 });
    m.sync(50);
    expect(m.probe(part).crawl).toBeCloseTo(100, 9);
    m.sync(150);
    expect(m.probe(part).crawl).toBeCloseTo(50, 9);
  });
});

describe('handover at rest', () => {
  it('removes a voice per subject at its first resting frame', () => {
    const settling = patch<Part, Pose>(
      0,
      (_phase, _p, setting) => ({ crawl: setting.timestamp >= 100 ? 0 : 10 }),
      { writes: ['crawl'] },
    );
    const m = mix<Part, Pose>(PART);
    const h = m.cue({ patch: settling });
    m.sync(0);
    expect(m.probe(part).crawl).toBe(10);
    h.fade({ at: 'rest' });
    m.sync(50);
    expect(m.probe(part).crawl).toBe(10);
    m.sync(100);
    expect(m.probe(part).crawl).toBe(0);
    m.sync(116);
    expect(m.live).toBe(false);
  });

  for (const lanes of [true, false])
    it(`finds a subject at rest that was probed in the frame before the fade began${lanes ? '' : ', without lanes'}`, () => {
      const m = mix<Part, Pose>(PART, { lanes });
      const h = m.cue({ patch: holds('crawl', 0) });
      m.sync(0);
      m.probe(part);
      h.fade({ at: 'rest' });
      m.probe(part);
      expect(h.weightOf(part)).toBe(0);
    });

  it('still asks a silent voice fading to rest, so it can arrive', () => {
    const settling = patch<Part, Pose>(
      0,
      (_phase, _p, setting) => ({ crawl: setting.timestamp >= 100 ? 0 : 10 }),
      { writes: ['crawl'] },
    );
    const m = mix<Part, Pose>(PART);
    const h = m.cue({ patch: settling, weight: 0 });
    m.sync(0);
    m.probe(part);
    h.fade({ at: 'rest' });
    m.sync(100);
    m.probe(part);
    m.sync(116);
    expect(m.live).toBe(false);
  });

  for (const lanes of [true, false])
    it(`leaves once its subjects rest, though one it reached and never rested was dropped${lanes ? '' : ', without lanes'}`, () => {
      const restless = { id: 'b' };
      const settling = patch<Part, Pose>(
        0,
        (_phase, p, setting) => ({ crawl: p.id === 'b' || setting.timestamp < 100 ? 10 : 0 }),
        { writes: ['crawl'] },
      );
      const m = mix<Part, Pose>(PART, { lanes });
      const h = m.cue({ patch: settling });
      m.sync(0);
      m.probe(part);
      m.probe(restless);
      h.fade({ at: 'rest' });
      m.sync(50);
      m.probe(part);
      m.probe(restless);
      m.drop(restless);
      m.sync(100);
      m.probe(part);
      m.sync(116);
      expect(m.live).toBe(false);
    });

  it('finishes a fade at rest after its last subject is dropped', async () => {
    const m = mix<Part, Pose>(PART);
    m.sync(0);
    const h = m.cue({ patch: holds('crawl', 10) });
    expect(m.probe(part).crawl).toBe(10);
    h.fade({ at: 'rest' });
    m.drop(part);
    m.sync(16);
    expect(m.live).toBe(false);
    await expect(h.done).resolves.toBeUndefined();
  });

  it('leaves at the deadline for a patch that never rests', async () => {
    const m = mix<Part, Pose>(PART);
    const h = m.cue({ patch: holds('crawl', 10) });
    m.sync(0);
    m.probe(part);
    h.fade({ at: 'rest', deadline: 200 });
    m.sync(100);
    expect(m.probe(part).crawl).toBe(10);
    m.sync(200);
    m.probe(part);
    expect(m.live).toBe(false);
    await h.done;
  });
});

describe('retarget on interruption', () => {
  it("a from: 'current' voice's first sample equals the subject's previous sample", () => {
    const m = mix<Part, Pose>(PART);
    const moving = m.cue({
      patch: patch<Part, Pose>(1000, (phase) => ({ crawl: phase * 100 }), { writes: ['crawl'] }),
    });
    m.sync(0);
    m.probe(part);
    m.sync(400);
    const before = m.probe(part).crawl;
    expect(before).toBeCloseTo(40, 9);

    moving.weight = 0;
    m.cue({
      patch: keys<Part, Pose>(1000, [
        { at: 0, delta: { crawl: 0 } },
        { at: 1, delta: { crawl: 0 } },
      ]),
      from: 'current',
    });
    // Its first frame reproduces where the subject already was, rather than snapping to stop 0.
    expect(m.probe(part).crawl).toBeCloseTo(before, 9);

    // And it leaves at the speed the subject had, 0.1 a ms, before it turns toward stop 1.
    m.sync(416);
    const next = m.probe(part).crawl;
    expect((next - before) / 16).toBeCloseTo(0.1, 2);
    m.sync(1300);
    expect(m.probe(part).crawl).toBeLessThan(10);
  });

  const readers = {
    pull: (m: ReturnType<typeof mix<Part, Pose>>) => {
      const crawl = new Float64Array(1);
      m.pull([part], { crawl });
      return crawl[0] as number;
    },
    'a probe into its own object': (m: ReturnType<typeof mix<Part, Pose>>) => {
      const own = m.pose();
      return m.probe(part, own).crawl;
    },
  };
  for (const [how, read] of Object.entries(readers))
    for (const lanes of [true, false])
      it(`the first from: 'current' voice a mix plays leaves at the subject's speed, read by ${how}${lanes ? '' : ', without lanes'}`, () => {
        const m = mix<Part, Pose>(PART, { lanes, retargets: how !== 'pull' });
        const moving = m.cue({
          patch: keys<Part, Pose>(1000, [
            { at: 0, delta: { crawl: 0 } },
            { at: 1, delta: { crawl: 100 } },
          ]),
          loop: false,
        });
        m.sync(384);
        read(m);
        m.sync(400);
        const before = read(m);
        moving.fade({ over: 0 });
        m.cue({
          patch: keys<Part, Pose>(1000, [{ at: 1, delta: { crawl: 0 } }]),
          from: 'current',
        });
        m.sync(401);
        const a = read(m);
        expect(a - before).toBeCloseTo(0.1, 2);
        m.sync(402);
        expect(read(m) - a).toBeCloseTo(0.1, 2);
      });

  it("takes a subject's speed from pulls that list it at another place each frame", () => {
    const other = { id: 'b' };
    const m = mix<Part, Pose>(PART);
    const moving = m.cue({
      patch: keys<Part, Pose>(1000, [
        { at: 0, delta: { crawl: 0 } },
        { at: 1, delta: { crawl: 100 } },
      ]),
      loop: false,
    });
    const crawl = new Float64Array(2);
    const at = (list: Part[]) => {
      m.pull(list, { crawl });
      return crawl[list.indexOf(part)] as number;
    };
    // The trail keeps two frames, so the pull at 400 lands where the one at 368 was.
    m.sync(368);
    at([part, other]);
    m.sync(384);
    at([part, other]);
    m.sync(400);
    const before = at([other, part]);
    moving.fade({ over: 0 });
    m.cue({ patch: keys<Part, Pose>(1000, [{ at: 1, delta: { crawl: 0 } }]), from: 'current' });
    m.sync(401);
    expect(at([part, other]) - before).toBeCloseTo(0.1, 2);
  });

  it("a from: 'current' voice cued on a still subject runs its segment as written", () => {
    const m = mix<Part, Pose>(PART);
    const held = m.cue({
      patch: patch<Part, Pose>(0, () => ({ crawl: 50 }), { writes: ['crawl'] }),
    });
    m.sync(0);
    m.probe(part);
    m.sync(16);
    m.probe(part);
    held.weight = 0;
    m.cue({ patch: keys<Part, Pose>(1000, [{ at: 1, delta: { crawl: 0 } }]), from: 'current' });
    m.sync(17);
    const a = m.probe(part).crawl;
    m.sync(18);
    // A linear segment from 50 to 0 moves 0.05 a ms from its first frame, not easing out of rest.
    expect(a - m.probe(part).crawl).toBeCloseTo(0.05, 6);
    m.sync(516);
    expect(m.probe(part).crawl).toBeCloseTo(25, 6);
  });

  it('carries the speed of each axis that was moving, and runs a still one as written', () => {
    const m = mix<Part, Pose>(PART);
    const moving = m.cue({
      patch: patch<Part, Pose>(1000, (phase) => ({ position: [phase * 100, 50, 0] }), {
        writes: ['position'],
      }),
    });
    m.sync(0);
    m.probe(part);
    m.sync(400);
    m.probe(part);
    moving.weight = 0;
    m.cue({
      patch: keys<Part, Pose>(1000, [{ at: 1, delta: { position: [40, 0, 0] } }]),
      from: 'current',
    });
    m.sync(401);
    const a = m.probe(part).position;
    m.sync(402);
    const b = m.probe(part).position;
    // x was moving at 0.1 a ms and leaves at it; y stood at 50 and runs straight to 0, 0.05 a ms.
    expect((b[0] as number) - (a[0] as number)).toBeCloseTo(0.1, 2);
    expect((a[1] as number) - (b[1] as number)).toBeCloseTo(0.05, 6);
  });

  // A subject moving 1 a ms is taken over at mix time 160 by a voice that runs back to where it was.
  const takeOver = (
    lanes: boolean,
    spec: {
      rate?: number;
      delay?: number;
      loop?: number;
      remap?: { window: [number, number]; curve: (u: number) => number };
    },
  ) => {
    const m = mix<Part, Pose>(PART, { lanes });
    const mover = m.cue({
      patch: patch<Part, Pose>(0, () => ({ crawl: m.now }), { writes: ['crawl'] }),
      role: 'r',
    });
    for (let t = 0; t <= 160; t += 16) {
      m.sync(t);
      m.probe(part);
    }
    const start = m.probe(part).crawl;
    mover.weight = 0;
    const delay = spec.delay;
    m.cue({
      patch: keys<Part, Pose>(
        1000,
        [{ at: 1, delta: { crawl: start } }],
        delay === undefined ? {} : { delayBy: () => delay },
      ),
      from: 'current',
      role: 'r',
      ...(spec.rate === undefined ? {} : { rate: spec.rate }),
      ...(spec.loop === undefined ? {} : { loop: spec.loop }),
      ...(spec.remap === undefined ? {} : { remap: spec.remap }),
    });
    m.sync(160);
    expect(m.probe(part).crawl).toBeCloseTo(start, 9);
    // Its speed in the 0.01 ms after mix time `at`.
    return (at: number) => {
      m.sync(at);
      const a = m.probe(part).crawl;
      m.sync(at + 0.01);
      return (m.probe(part).crawl - a) / 0.01;
    };
  };

  for (const lanes of [true, false]) {
    const without = lanes ? '' : ', without lanes';
    it(`leaves at the subject's speed whatever its rate${without}`, () => {
      for (const rate of [2, 0.5]) expect(takeOver(lanes, { rate })(160)).toBeCloseTo(1, 2);
    });

    it(`holds a delayed channel still for its delay, then leaves at the subject's speed${without}`, () => {
      for (const rate of [1, 2]) {
        const speed = takeOver(lanes, { rate, delay: 500 });
        expect(speed(160 + 100 / rate)).toBe(0);
        expect(speed(160 + 500 / rate)).toBeCloseTo(1, 2);
      }
    });

    it(`carries the measured speed at the end of a remapped track delay${without}`, () => {
      const speed = takeOver(lanes, {
        delay: 500,
        remap: { window: [0, 1000], curve: (u) => (u + u * u) / 2 },
      });
      expect(speed(260)).toBe(0);
      expect(speed(160 + 500 * (Math.sqrt(5) - 1))).toBeCloseTo(1, 2);
    });

    it(`leaves at the subject's speed on its first pass only${without}`, () => {
      const speed = takeOver(lanes, { loop: 3 });
      expect(speed(160)).toBeCloseTo(1, 2);
      // Its one segment runs from where the subject was back to there, standing still.
      expect(speed(1160)).toBeCloseTo(0, 6);
      expect(speed(2160)).toBeCloseTo(0, 6);
    });
  }
});

describe('blend between alternatives', () => {
  it('cues the patches into one role and crossfades them by the signal', () => {
    const k = level<Part>(0);
    const m = mix<Part, Pose>(PART);
    m.blend([holds('crawl', 0), holds('crawl', 10), holds('crawl', 20)], k);
    m.sync(0);
    expect(m.probe(part).crawl).toBeCloseTo(0, 9);
    k.set(0.5);
    m.sync(16);
    expect(m.probe(part).crawl).toBeCloseTo(10, 9);
    k.set(0.75);
    m.sync(32);
    expect(m.probe(part).crawl).toBeCloseTo(15, 9);
    k.set(1);
    m.sync(48);
    expect(m.probe(part).crawl).toBeCloseTo(20, 9);
  });

  it('refusing one member, cues none of them', () => {
    const m = mix<Part, Pose>(PART);
    m.sync(0);
    const stray = patch<Part, { y: number }>(0, () => ({ y: 1 }), { writes: ['y'] });
    const hits = { hits: [{ at: -1, event: 'early' }] };
    for (const second of [stray, { patch: holds('crawl', 10), ...hits }])
      expect(() => m.blend([holds('crawl', 5), second as never], level<Part>(0))).toThrow();
    m.sync(16);
    expect(m.voices()).toHaveLength(0);
    expect(m.probe(part).crawl).toBe(0);
  });

  it.each([
    ['patch', holds('crawl', 1)],
    ['weight', 0.5],
    ['role', 'r'],
    ['within', { center: [0, 0], radius: 1 }],
    ['replaces', 'other'],
    ['as', { kind: 'k', data: null }],
  ])(
    'refuses a spec that names %s, which its type leaves out, and cues nothing',
    (field, value) => {
      const m = mix<Part, Pose>(PART);
      m.sync(0);
      const patches = [holds('crawl', 5), holds('crawl', 10)];
      expect(() => m.blend(patches, level<Part>(0), { [field]: value } as never)).toThrow(
        /^blits: a blend /,
      );
      expect(m.voices()).toHaveLength(0);
      expect(m.blend(patches, level<Part>(0), { [field]: undefined })).toHaveLength(2);
    },
  );

  it('refusing one member whose placement waits on itself, cues none of them', () => {
    const m = mix<Part, Pose>(PART);
    m.sync(0);
    const first = { patch: holds('crawl', 5), name: 'first' };
    const second = { patch: holds('crawl', 10), name: 'second' };
    const anchor = { start: { after: 'second' } };
    expect(() => m.blend([first, second], level<Part>(0), { anchor })).toThrow(/waits on itself/);
    m.sync(16);
    expect(m.voices()).toHaveLength(0);
  });

  it('refusing one member a span cannot fit, cues none of them', () => {
    const m = mix<Part, Pose>(PART);
    m.sync(0);
    const owner = m.span({ duration: 1000 });
    const ends = patch<Part, Pose>(500, () => ({ crawl: 5 }), { writes: ['crawl'] });
    const endless = spring<Part, Pose>('crawl', { to: 1 });
    expect(() => m.blend([ends, endless], level<Part>(0), { owner })).toThrow(/never ends/);
    m.sync(16);
    expect(m.voices().filter((v) => v !== owner)).toHaveLength(0);
    expect(m.probe(part).crawl).toBe(0);
  });

  for (const lanes of [true, false])
    it(`wakes its onWake listeners once, with every member blended, lanes ${lanes}`, () => {
      const m = mix<Part, Pose>(PART, { lanes });
      m.sync(0);
      m.sync(16);
      const seen: [number, number][] = [];
      m.onWake(() => seen.push([m.voices().length, m.probe(part).crawl]));
      m.blend([holds('crawl', 0), holds('crawl', 10), holds('crawl', 20)], level<Part>(0.5));
      expect(seen).toHaveLength(1);
      expect(seen[0]?.[0]).toBe(3);
      expect(seen[0]?.[1]).toBeCloseTo(10, 9);
    });

  for (const lanes of [true, false])
    describe(`with lanes ${lanes ? 'on' : 'off'}`, () => {
      const parts = Array.from({ length: 5 }, (_, i) => ({ id: `p${i}` }));

      it('reads its signal once per subject read, for every member', () => {
        let calls = 0;
        const by = (p: Part) => {
          calls++;
          return Number(p.id.slice(1)) / 4;
        };
        const m = mix<Part, Pose>(PART, { lanes });
        m.blend([holds('crawl', 0), holds('crawl', 10), holds('crawl', 20)], by);
        for (let f = 0; f < 4; f++) {
          m.sync(f * 16);
          calls = 0;
          for (const p of parts) expect(m.probe(p).crawl).toBeCloseTo(Number(p.id.slice(1)) * 5, 9);
          expect(calls).toBe(parts.length);
          for (const p of parts) m.probe(p);
          expect(calls).toBe(parts.length);
        }
      });

      it('reads its signal once per subject per frame when a subject is probed again after another', () => {
        const calls = new Map<string, number>();
        const by = (p: Part) => {
          calls.set(p.id, (calls.get(p.id) ?? 0) + 1);
          return Number(p.id.slice(1)) / 4;
        };
        const [a, b] = parts as [Part, Part];
        const m = mix<Part, Pose>(PART, { lanes });
        m.blend([holds('crawl', 0), holds('crawl', 10), holds('crawl', 20)], by);
        for (let f = 0; f < 3; f++) {
          m.sync(f * 16);
          calls.clear();
          m.probe(a);
          m.probe(b);
          expect(m.probe(a).crawl).toBeCloseTo(0, 9);
          expect(m.probe(b).crawl).toBeCloseTo(5, 9);
          expect([...calls]).toEqual([
            ['p0', 1],
            ['p1', 1],
          ]);
        }
        // So does a projection, and its reads leave the mix's frame alone.
        calls.clear();
        const ahead = m.project(100);
        ahead.probe(a);
        ahead.probe(b);
        ahead.probe(a);
        expect([...calls]).toEqual([
          ['p0', 1],
          ['p1', 1],
        ]);
        m.probe(a);
        m.probe(b);
        expect([...calls]).toEqual([
          ['p0', 1],
          ['p1', 1],
        ]);
      });

      it('reads its signal once per subject per frame for subjects keyed by value', () => {
        let calls = 0;
        const by = (id: string) => {
          calls++;
          return id === 'a' ? 0 : 1;
        };
        const m = mix<string, Pose>(PART, { lanes });
        m.blend(
          [
            patch<string, Pose>(0, () => ({ crawl: 0 }), { writes: ['crawl'] }),
            patch<string, Pose>(0, () => ({ crawl: 10 }), { writes: ['crawl'] }),
          ],
          by,
        );
        for (let f = 0; f < 3; f++) {
          m.sync(f * 16);
          calls = 0;
          for (const id of ['a', 'b', 'c', 'a', 'b', 'c']) m.probe(id);
          expect(calls).toBe(3);
          expect(m.probe('b').crawl).toBeCloseTo(10, 9);
        }
        m.drop('a');
        calls = 0;
        m.probe('a');
        m.probe('a');
        expect(calls).toBe(1);
      });

      it('asks only the members carrying weight, and still steps the silent ones', () => {
        const asked: number[] = [];
        let steps = 0;
        const stop = (value: number) =>
          patch<Part, Pose, null>(
            0,
            () => {
              asked.push(value);
              return { crawl: value };
            },
            {
              writes: ['crawl'],
              state: () => null,
              step: () => {
                steps++;
              },
            },
          );
        const stops = Array.from({ length: 8 }, (_, i) => stop(i * 10));
        const m = mix<Part, Pose>(PART, { lanes });
        m.blend(stops, level<Part>(0.5));
        for (let f = 0; f < 3; f++) {
          m.sync(f * 16);
          asked.length = 0;
          steps = 0;
          // 0.5 across 8 stops sits between the fourth and fifth, at 35.
          expect(m.probe(part).crawl).toBeCloseTo(35, 9);
          expect(asked.sort((a, b) => a - b)).toEqual([30, 40]);
          expect(steps).toBe(f === 0 ? 0 : 8);
        }
      });

      it('steps a signal that keeps state once per subject per frame, through member changes', () => {
        let steps = 0;
        const by = (_p: Part, setting: Setting) => {
          const held = setting.keep(by, () => ({ n: 0 }));
          held.n++;
          steps++;
          return Math.min(1, held.n / 10);
        };
        const m = mix<Part, Pose>(PART, { lanes, history: { ms: 1000 } });
        const [first, second] = m.blend([holds('crawl', 0), holds('crawl', 10)], by);
        for (let f = 1; f <= 6; f++) {
          m.sync(f * 16);
          steps = 0;
          for (const p of parts) m.probe(p);
          for (const p of parts) m.probe(p);
          expect(steps).toBe(parts.length);
          expect(second?.weightOf(parts[0] as Part)).toBeCloseTo(f / 10, 9);
        }
        // A projection steps a copy of each subject's state once, however often it probes.
        steps = 0;
        const ahead = m.project(200);
        for (const p of parts) ahead.probe(p);
        for (const p of parts) ahead.probe(p);
        expect(steps).toBe(parts.length);
        // A read elsewhere in time steps a copy, not the live state.
        m.project(200).probe(parts[0] as Part);
        m.project(40).probe(parts[0] as Part);
        // The member that read first leaves; the other carries on from the same state.
        first?.fade({ over: 0 });
        for (let f = 7; f <= 9; f++) {
          m.sync(f * 16);
          steps = 0;
          for (const p of parts) m.probe(p);
          expect(steps).toBe(parts.length);
          expect(second?.weightOf(parts[0] as Part)).toBeCloseTo(f / 10, 9);
        }
      });

      it('reads back what an input signal read, under history with inputs', () => {
        const k = level<Part>(0);
        const m = mix<Part, Pose>(PART, { lanes, history: { ms: 1000, inputs: true } });
        m.blend([holds('crawl', 0), holds('crawl', 10), holds('crawl', 20)], k);
        const seen: number[] = [];
        for (let f = 0; f < 5; f++) {
          k.set(f / 4);
          m.sync(f * 16);
          seen.push(m.probe(part).crawl);
        }
        for (let f = 0; f < 5; f++) expect(m.project(f * 16).probe(part).crawl).toBe(seen[f]);
      });
    });
});

describe("a blend member's share", () => {
  it("is the hat of its signal at the member's stop", () => {
    const k = level<Part>(0.25);
    const read = (i: number, n: number) => share(k, i, n)(part, {} as Setting);
    expect([0, 1, 2].map((i) => read(i, 3))).toEqual([0.5, 0.5, 0]);
    expect(read(0, 1)).toBe(1);
    expect(share(k, 1, 2).input).toBe(true);
    expect(() => share(k, 3, 3)).toThrow(/member/);
  });

  it('weighs a plain voice as the blend weighs its member', () => {
    const k = level<Part>(0);
    const m = mix<Part, Pose>(PART);
    const members = m.blend([holds('crawl', 0), holds('crawl', 10), holds('crawl', 20)], k);
    const alone = mix<Part, Pose>(PART);
    const solos = [0, 1, 2].map((i) =>
      alone.cue({ patch: holds('crawl', 0), weight: share(k, i, 3) }),
    );
    for (const [f, at] of [0, 0.2, 0.5, 0.9, 1].entries()) {
      k.set(at);
      m.sync(f * 16);
      alone.sync(f * 16);
      m.probe(part);
      alone.probe(part);
      for (const i of [0, 1, 2])
        expect(solos[i]?.weightOf(part)).toBeCloseTo(members[i]?.weightOf(part) as number, 12);
    }
  });
});

describe("a blend member's own labels", () => {
  const lasting = (crawl: number) =>
    patch<Part, Pose>(400, () => ({ crawl }), { writes: ['crawl'] });
  const members = () => [
    { patch: lasting(0), name: 'calm', tags: ['soft'] },
    lasting(10),
    { patch: lasting(20), name: 'busy', hits: [{ at: 0, event: 'go' }] },
  ];

  it("takes its own name, tags and hits in place of the spec's", () => {
    const m = mix<Part, Pose>(PART);
    const booked: { name?: string }[] = [];
    m.book({
      clock: () => 0,
      ahead: 100,
      late: 0,
      take: (item) => {
        if ('hit' in item) booked.push(item);
        return { cancel() {} };
      },
    });
    const [calm, plain, busy] = m.blend(members(), level<Part>(0), {
      name: 'tone',
      tags: ['all'],
      start: 50,
    });
    expect(m.voices('soft')).toEqual([calm]);
    expect(m.voices('all')).toEqual([plain, busy]);
    m.sync(0);
    const names = m
      .marks(0, 100)
      .filter((x) => x.mark === 'start')
      .map((x) => x.name);
    expect(names).toEqual(['calm', 'tone', 'busy']);
    m.sync(16);
    expect(booked.map((b) => b.name)).toEqual(['busy']);
  });

  it('can be anchored to by its own name', () => {
    const m = mix<Part, Pose>(PART);
    m.sync(0);
    m.blend(members(), level<Part>(0), { name: 'tone', start: 100 });
    const later = m.cue({ patch: lasting(1), name: 'later', anchor: { start: { with: 'busy' } } });
    m.sync(16);
    expect(m.marks(0, 1000).find((x) => x.name === 'later' && x.mark === 'start')?.timestamp).toBe(
      100,
    );
    expect(later.state).toBe('pending');
  });
});

describe('the pose', () => {
  it('starts at rest per channel and leaves a rest-less channel alone when nothing passes', () => {
    const m = mix<Part, Pose>(PART);
    m.sync(0);
    const pose = m.probe(part);
    expect(pose.gain).toBe(1);
    expect(pose.crawl).toBe(0);
    expect(pose.dark).toBe(0);
    expect(pose.position).toEqual([0, 0, 0]);
    expect(pose.color).toBeUndefined();
    expect(m.atRest(part)).toBe(true);
  });

  it('writes into `out` when one is given', () => {
    const m = mix<Part, Pose>(PART);
    m.cue({ patch: holds('crawl', 7) });
    m.sync(0);
    const out = {} as Pose;
    expect(m.probe(part, out)).toBe(out);
    expect(out.crawl).toBe(7);
  });
});

describe('fading one subject out of a voice', () => {
  const a = { id: 'a' };
  const b = { id: 'b' };
  const crawls = (n: number) => patch<Part, Pose>(0, () => ({ crawl: n }), { writes: ['crawl'] });

  it('ramps that subject alone, then the voice reaches it no more and plays on for the rest', () => {
    const m = mix<Part, Pose>(PART);
    const h = m.cue({ patch: crawls(10) });
    m.sync(0);
    m.probe(a);
    m.probe(b);
    h.fade({ subject: a, over: 100 });
    m.sync(50);
    expect(m.probe(a).crawl).toBeCloseTo(5, 9);
    expect(m.probe(b).crawl).toBe(10);
    m.sync(100);
    expect(m.probe(a).crawl).toBe(0);
    m.sync(500);
    expect(m.probe(a).crawl).toBe(0);
    expect(h.weightOf(a)).toBe(0);
    expect(m.probe(b).crawl).toBe(10);
    expect(h.state).toBe('live');
  });

  it('takes the subject out at once over 0, and under reduced motion', () => {
    for (const reduce of [false, true]) {
      const m = mix<Part, Pose>(PART, { reduce });
      const h = m.cue({ patch: crawls(10), fade: { out: 300 } });
      m.sync(0);
      m.probe(a);
      h.fade(reduce ? { subject: a } : { subject: a, over: 0 });
      expect(m.probe(a).crawl).toBe(0);
      expect(m.probe(b).crawl).toBe(10);
    }
  });

  it('leaves nothing stacked under the voice that takes the subject over', () => {
    const m = mix<Part, Pose>(PART);
    const first = m.cue({ patch: crawls(5) });
    m.sync(0);
    m.probe(a);
    first.fade({ subject: a, over: 0 });
    m.cue({ patch: crawls(3) });
    m.sync(16);
    expect(m.probe(a).crawl).toBe(3);
    expect(m.probe(b).crawl).toBe(8);
  });

  it('does not keep a voice awake when the fade names an unrelated subject', () => {
    const m = mix<Part, Pose>(PART);
    const a = { id: 'x' };
    const b = { id: 'y' };
    const h = m.cue({
      patch: tween<Part, Pose>('crawl', { from: 0, to: 1, ms: 10 }),
      subjects: [b],
    });
    m.sync(0);
    m.probe(b);
    h.fade({ subject: a, over: 100 });
    m.sync(16);
    m.probe(b);
    expect(m.inert).toBe(true);
    m.drop(a);
    m.sync(32);
    m.probe(b);
    expect(m.inert).toBe(true);
  });

  it('is forgotten with the subject by drop, so the voice reaches it again', () => {
    const m = mix<Part, Pose>(PART);
    const h = m.cue({ patch: crawls(5) });
    m.sync(0);
    h.fade({ subject: a, over: 0 });
    expect(m.probe(a).crawl).toBe(0);
    m.drop(a);
    m.sync(16);
    expect(m.probe(a).crawl).toBe(5);
  });

  it('reads mid-ramp and past it from a projection, leaving the live mix as it was', () => {
    const m = mix<Part, Pose>(PART);
    const h = m.cue({ patch: crawls(10) });
    m.sync(0);
    m.probe(a);
    h.fade({ subject: a, over: 100 });
    expect(m.project(25).probe(a).crawl).toBeCloseTo(7.5, 9);
    expect(m.project(200).probe(a).crawl).toBe(0);
    m.sync(50);
    expect(m.probe(a).crawl).toBeCloseTo(5, 9);
  });
});

describe.each([true, false])('a channel only some role members write, lanes %s', (lanes) => {
  it('folds at the weight of the members that write it, not the whole role', () => {
    const both = keys<Part, Pose>(0, [{ at: 0, delta: { crawl: 10, dark: 0.8 } }]);
    const one = keys<Part, Pose>(0, [{ at: 0, delta: { crawl: 20 } }]);
    const m = mix<Part, Pose>(PART, { lanes });
    const a = m.cue({ patch: both, role: 'swap', weight: 0.5 });
    const b = m.cue({ patch: one, role: 'swap', weight: 0.5 });
    m.sync(0);
    expect(m.probe(part).crawl).toBeCloseTo(15);
    expect(m.probe(part).dark).toBeCloseTo(0.4);
    a.weight = 0.01;
    b.weight = 0.99;
    m.sync(16);
    expect(m.probe(part).crawl).toBeCloseTo(19.9);
    expect(m.probe(part).dark).toBeCloseTo(0.008);
  });
});

describe.each([true, false])('a last() channel in a role, lanes %s', (lanes) => {
  interface Named {
    word?: string;
    gain: number;
  }
  const K = kit<Named>({ word: last<string>(), gain: mul() });
  const says = (word: string) => patch<Part, Named>(0, () => ({ word }), { writes: ['word'] });
  const read = (weights: number[]) => {
    const m = mix<Part, Named>(K, { lanes });
    weights.forEach((weight, i) => {
      m.cue({ patch: says('abc'[i] as string), role: 'pick', weight });
    });
    m.sync(0);
    return m.probe(part).word;
  };

  it('takes its heaviest member, wherever that member was cued', () => {
    expect(read([0.3, 0.3, 0.4])).toBe('c');
    expect(read([0.4, 0.3, 0.3])).toBe('a');
    expect(read([0.2, 0.5, 0.3])).toBe('b');
  });

  it('takes the later cue of two equally heavy', () => {
    expect(read([0.5, 0.5])).toBe('b');
    expect(read([0.4, 0.2, 0.4])).toBe('c');
  });
});

it('reports the exact rejected member with its original validation failure', () => {
  const m = mix<Part, Pose>(PART);
  m.sync(0);
  const p = patch<Part, Pose>(400, () => ({ crawl: 1 }), { writes: ['crawl'] });
  try {
    m.blend(
      [
        { patch: p, name: 'valid' },
        { patch: p, name: 'bad', hits: [{ at: 1e9, event: 'late' }] },
      ],
      level<Part>(0),
    );
    throw new Error('blend accepted an out-of-pass hit');
  } catch (error) {
    expect(error).toMatchObject({
      member: 1,
      cause: expect.any(Error),
      message: expect.stringContaining('member 1 ("bad")'),
    });
  }
  expect(m.voices()).toHaveLength(0);
});

it('refuses to schedule blend alternatives into successive span slots', () => {
  const m = mix<Part, Pose>(PART);
  m.sync(0);
  const owner = m.span({ duration: 1000 });
  const member = patch<Part, Pose>(300, () => ({ crawl: 5 }), { writes: ['crawl'] });
  expect(() => m.blend([member, member], level<Part>(0.5), { owner })).toThrow(/order 'together'/);
  expect(m.voices()).toEqual([owner]);
});

it('uses the blend role and keeps ordinary role tags on its members', () => {
  const m = mix<Part, Pose>(PART, { roles: ['lighting'] });
  m.sync(0);
  const voices = m.blend(
    [
      { patch: holds('crawl', 4), tags: ['lighting'] },
      { patch: holds('crawl', 12), tags: ['lighting'] },
    ],
    level(0.5),
  );
  expect(m.voices('lighting')).toEqual(voices);
  expect(m.probe({ id: 'a' }).crawl).toBe(8);
});

it('refuses paging options on blends', () => {
  const m = mix<Part, Pose>(PART);
  const run = () => {
    // @ts-expect-error blends do not take paging descriptors
    m.blend([holds('crawl', 4)], level(0.5), { as: { a: 1 } });
  };
  expect(run).toThrow(/blend.*no as descriptor/);
  expect(m.voices()).toHaveLength(0);
});

it('preflights the axes of every blend member before cueing the first', () => {
  const m = mix<Part, Pose>(PART);
  const xy = patch<Part, Pose>(100, () => ({ position: [2, 4, 6] }), { writes: ['position'] });
  expect(() =>
    m.blend([xy, holds('crawl', 4)], level(0.5), { axes: { position: [1, 1, 1] } }),
  ).toThrow(/blend member 1.*patch does not write/);
  expect(m.voices()).toHaveLength(0);
});

it('names the member whose stagger throws, and cues none', () => {
  const m = mix<Part, Pose>(PART);
  const lost = new Error('no layout');
  let asked = 0;
  const stagger = () => {
    if (asked++ > 0) throw lost;
    return 0;
  };
  const run = () =>
    m.blend([holds('crawl', 4), { patch: holds('crawl', 8), name: 'busy' }], level(0.5), {
      subjects: [{ id: 'a' }],
      stagger,
    });
  expect(run).toThrow(
    expect.objectContaining({
      message: 'blits: blend member 1 ("busy"): no layout',
      member: 1,
      cause: lost,
    }),
  );
  expect(m.voices()).toEqual([]);
});

it('replays mute using the fade options passed when it was recorded', () => {
  const m = mix<Part, Pose>(PART, { history: { ms: 1000, tape } });
  const p = { id: 'a' };
  m.sync(0);
  m.cue({ patch: holds('crawl', 10), loop: true });
  m.sync(100);
  const options = { over: 400 };
  m.mute(options);
  options.over = 100;
  m.sync(300);
  const live = m.probe(p).crawl;
  expect(live).toBeGreaterThan(0);
  m.seek(50);
  m.seek(300);
  expect(m.probe(p).crawl).toBe(live);
});

it('keeps a stateful owner sample when an unrelated input changes', () => {
  const m = mix<Part, Pose>(PART);
  const gain = level<Part>(1);
  const other = level(1);
  const key = {};
  const weight = input<Part>(
    (subject, setting) =>
      (gain(subject, setting) * ++setting.keep(key, () => ({ count: 0 })).count) / 10,
    [gain],
  );
  m.sync(0);
  const owner = m.owns({ weight });
  m.cue({ owner, patch: holds('crawl', 10) });
  expect(m.probe(part).crawl).toBe(1);
  other.set(2);
  expect(m.probe(part).crawl).toBe(1);
  gain.set(0.5);
  expect(m.probe(part).crawl).toBe(1);
});

it('projects owner weights from the host fields captured for each subject', () => {
  const host = { weight: 0.2 };
  const m = mix<Part, Pose, typeof host>(PART, {
    host,
    lanes: false,
    history: { ms: 1000, tape, inputs: true },
  });
  const a = { id: 'one' };
  const b = { id: 'two' };
  m.sync(0);
  const owner = m.owns({ weight: (_s, setting) => setting.host.weight });
  m.cue({
    owner,
    patch: patch<Part, Pose, undefined, typeof host>(1000, () => ({ crawl: 10 }), {
      writes: ['crawl'],
      reads: ['weight'],
    }),
  });
  expect(m.probe(a).crawl).toBe(2);
  expect(m.probe(b).crawl).toBe(2);
  host.weight = 0.6;
  m.touch(a);
  expect(m.probe(a).crawl).toBe(6);
  m.sync(100);
  const projected = m.project(0);
  expect(projected.probe(a).crawl).toBe(6);
  expect(projected.probe(b).crawl).toBe(2);
  m.close();
});

it.each(['rate', 'ramp', 'owner', 'paused'] as const)(
  'takes delayed retarget speed at departure after a %s change',
  (change) => {
    const m = mix<Part, Pose>(PART, { lanes: false, history: { ms: 1000, tape } });
    const mover = m.cue({
      patch: patch<Part, Pose>(0, () => ({ crawl: m.now }), { writes: ['crawl'] }),
      role: 'r',
    });
    for (const t of [0, 10, 20]) {
      m.sync(t);
      m.probe(part);
    }
    mover.weight = 0;
    const owner = change === 'owner' ? m.owns({}) : undefined;
    const next = m.cue({
      patch: keys<Part, Pose>(1000, [{ at: 1, delta: { crawl: 20 } }], { delayBy: () => 40 }),
      from: 'current',
      owner,
      rate: change === 'paused' ? 0 : 1,
      role: 'r',
    });
    expect(m.probe(part).crawl).toBe(20);
    m.sync(30);
    if (change === 'owner' && owner !== undefined) owner.rate = 2;
    else if (change === 'ramp') next.ramp(2, 40);
    else next.rate = 2;
    const leaves =
      change === 'ramp' ? 30 + (Math.sqrt(16_000) - 80) / 2 : change === 'paused' ? 50 : 45;
    m.sync(leaves);
    expect(m.probe(part).crawl).toBeCloseTo(20, 9);
    m.sync(leaves + 0.01);
    expect((m.probe(part).crawl - 20) / 0.01).toBeCloseTo(1, 2);
    m.sync(100);
    m.seek(leaves + 0.01);
    expect((m.probe(part).crawl - 20) / 0.01).toBeCloseTo(1, 2);
  },
);

it('gives a solo share the blend selector clock on a faster voice', () => {
  const by: Signal<Part> = (_subject, setting) => Number(setting.elapsed >= 150);
  const blended = mix<Part, Pose>(PART);
  const solo = mix<Part, Pose>(PART);
  const patchAt = (crawl: number) =>
    patch<Part, Pose>(1000, () => ({ crawl }), { writes: ['crawl'] });
  const members = blended.blend([patchAt(0), patchAt(10)], by);
  for (const member of members) member.rate = 2;
  const h = solo.cue({ patch: patchAt(10), rate: 2, weight: share(by, 1, 2) });
  for (const at of [0, 100, 160]) {
    blended.sync(at);
    solo.sync(at);
    expect(solo.probe(part).crawl).toBe(blended.probe(part).crawl);
    expect(h.weightOf(part)).toBe(members[1]?.weightOf(part));
  }
});

it('takes retarget speed at departure after a subject stagger', () => {
  const m = mix<Part, Pose>(PART, { lanes: false, history: { ms: 1000, tape } });
  const mover = m.cue({
    patch: patch<Part, Pose>(0, () => ({ crawl: m.now }), { writes: ['crawl'] }),
    role: 'r',
  });
  for (const t of [0, 10, 20]) {
    m.sync(t);
    m.probe(part);
  }
  mover.weight = 0;
  const next = m.cue({
    patch: keys<Part, Pose>(1000, [{ at: 1, delta: { crawl: 20 } }]),
    from: 'current',
    freeze: 'before',
    stagger: () => 40,
    role: 'r',
  });
  expect(m.probe(part).crawl).toBe(20);
  m.sync(30);
  next.rate = 2;
  m.sync(45.01);
  expect((m.probe(part).crawl - 20) / 0.01).toBeCloseTo(1, 2);
  m.sync(100);
  m.seek(45.01);
  expect((m.probe(part).crawl - 20) / 0.01).toBeCloseTo(1, 2);
});
