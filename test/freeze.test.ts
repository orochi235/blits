import { createHistory as tape } from '@weasel-js/history';
import { describe, expect, it } from 'vitest';
import { kit, mul, sum } from '../src/engine/fold/channels.js';
import { type Mixer, mix } from '../src/engine/mix/mixer.js';
import { lastRunBack } from '../src/engine/time/map.js';
import type { Setting } from '../src/types.js';
import { keys, patch } from '../src/values/motion/patch.js';

interface Pose {
  gain: number;
  crawl: number;
}
const PART = kit<Pose>({ gain: mul(), crawl: sum() });
interface Part {
  id: string;
}
const part = { id: 'a' };

/** crawl 10 at the first frame, 20 at the last. */
const ramp = () =>
  keys<Part, Pose>(100, [
    { at: 0, delta: { crawl: 10 } },
    { at: 1, delta: { crawl: 20 } },
  ]);

const settled = (p: Promise<unknown>): Promise<unknown> =>
  Promise.race([p, new Promise((r) => setTimeout(() => r('pending'), 0))]);

describe('a dry read weighs as the probe it repeats did', () => {
  it('leaves weightOf where the probe put it, frozen before the voice starts and after', () => {
    // A signal reading voice time: atRest must not hand it the unheld time.
    const byTime = (_p: Part, s: Setting) => 0.5 + 0.4 * Math.sin(s.elapsed / 40);
    const read = (rest: boolean) => {
      const m = mix<Part, Pose>(PART, { lanes: false });
      const h = m.cue({ patch: ramp(), weight: byTime, freeze: 'both', start: 100, loop: 1 });
      const seen: number[] = [];
      for (const t of [0, 50, 120, 190, 260, 300]) {
        m.sync(t);
        m.probe(part);
        if (rest) m.atRest(part);
        seen.push(h.weightOf(part));
      }
      return seen;
    };
    expect(read(true)).toEqual(read(false));
  });
});

describe('freeze before', () => {
  it('shows a waiting subject the first frame through its stagger', () => {
    const m = mix<Part, Pose>(PART);
    m.cue({ patch: ramp(), loop: 1, stagger: () => 100, freeze: 'before' });
    m.sync(50);
    expect(m.probe(part).crawl).toBe(10);
    m.sync(150);
    expect(m.probe(part).crawl).toBeCloseTo(15, 9);
  });

  it('shows the first frame while the voice is pending, and stays pending', () => {
    const m = mix<Part, Pose>(PART);
    const h = m.cue({ patch: ramp(), loop: 1, start: 200, freeze: 'before' });
    m.sync(0);
    expect(m.probe(part).crawl).toBe(10);
    expect(h.state).toBe('pending');
    expect(h.weightOf(part)).toBe(1);
    m.sync(250);
    expect(m.probe(part).crawl).toBeCloseTo(15, 9);
    expect(h.state).toBe('live');
  });

  it('freezes before a start an anchor has yet to fix, then plays from where it lands', () => {
    const m = mix<Part, Pose>(PART);
    m.cue({ patch: ramp(), loop: 1, anchor: { start: { with: 'cue' } }, freeze: 'before' });
    m.sync(0);
    expect(m.probe(part).crawl).toBe(10);
    m.sync(40);
    expect(m.probe(part).crawl).toBe(10);
    m.announce('cue');
    m.sync(90);
    expect(m.probe(part).crawl).toBeCloseTo(15, 9);
  });

  it('fades in from the first frame it shows, not from when the subject starts', () => {
    const m = mix<Part, Pose>(PART);
    m.cue({ patch: ramp(), loop: 1, fade: { in: 200 }, stagger: () => 500, freeze: 'before' });
    m.sync(0);
    m.probe(part);
    m.sync(100);
    expect(m.probe(part).crawl).toBeCloseTo(5, 9);
    m.sync(550);
    expect(m.probe(part).crawl).toBeCloseTo(15, 9);
  });

  it('without it, a waiting subject still shows nothing', () => {
    const m = mix<Part, Pose>(PART);
    m.cue({ patch: ramp(), loop: 1, stagger: () => 100 });
    m.sync(50);
    expect(m.probe(part).crawl).toBe(0);
  });

  it('steps a stateful patch to the end of its last pass and no further, and never while waiting', () => {
    const steps: number[] = [];
    const elapsed: number[] = [];
    const counter = patch<Part, Pose, { n: number }>(
      100,
      (_phase, _s, setting: Setting<{ n: number }>) => {
        elapsed.push(setting.elapsed);
        return { crawl: setting.state.n };
      },
      {
        writes: ['crawl'],
        state: () => ({ n: 0 }),
        step: (state, dt) => {
          state.n++;
          steps.push(dt);
        },
      },
    );
    const m = mix<Part, Pose>(PART);
    m.cue({ patch: counter, loop: 1, stagger: () => 100, freeze: 'both' });
    for (const t of [0, 50, 90]) {
      m.sync(t);
      expect(m.probe(part).crawl).toBe(0);
    }
    expect(steps).toEqual([]);
    expect(elapsed).toEqual([0, 0, 0]);
    m.sync(150);
    m.probe(part);
    m.sync(250);
    m.probe(part);
    m.sync(400);
    m.probe(part);
    // One step from where its delay ran out at 100, one to the end of its last pass, then none.
    expect(steps).toEqual([50, 50]);
    expect(elapsed.at(-1)).toBe(100);
  });

  for (const lanes of [true, false])
    for (const delay of [0, 30])
      it(`steps a stateful patch run back past its start to where it reached it, after a rate change too (lanes ${lanes}, delay ${delay})`, () => {
        const walked = patch<Part, Pose, { t: number }>(
          1000,
          (_phase, _s, setting: Setting<{ t: number }>) => ({ crawl: setting.state.t }),
          {
            writes: ['crawl'],
            state: () => ({ t: 0 }),
            step: (state, dt) => {
              state.t += dt;
            },
          },
        );
        const m = mix<Part, Pose>(PART, { lanes });
        const stagger = delay > 0 ? { stagger: () => delay } : {};
        const h = m.cue({ patch: walked, ...stagger, freeze: 'before' });
        for (const t of [0, 50, 80]) {
          m.sync(t);
          m.probe(part);
        }
        h.rate = -1;
        // Back past its start at 160 - delay, between frames; the frame after turns it forward.
        m.sync(200);
        h.rate = 0.5;
        expect(m.probe(part).crawl).toBe(160 - 2 * delay);
      });
});

describe('freeze after', () => {
  it('shows the last frame once its passes are done, and stays frozen', async () => {
    const m = mix<Part, Pose>(PART);
    const h = m.cue({ patch: ramp(), loop: 1, fade: { out: 100 }, freeze: 'after' });
    m.sync(0);
    m.probe(part);
    m.sync(500);
    expect(m.probe(part).crawl).toBe(20);
    expect(h.state).toBe('frozen');
    expect(m.live).toBe(true);
    expect(await settled(h.played)).toBe(true);
    expect(await settled(h.done)).toBe('pending');
  });

  it('leaves only when faded, ramping out from the frozen frame', async () => {
    const m = mix<Part, Pose>(PART);
    const h = m.cue({ patch: ramp(), loop: 1, fade: { out: 100 }, freeze: 'after' });
    m.sync(0);
    m.sync(500);
    h.fade();
    m.sync(550);
    expect(m.probe(part).crawl).toBeCloseTo(10, 9);
    expect(h.state).toBe('fading');
    m.sync(600);
    expect(m.probe(part).crawl).toBe(0);
    await h.done;
    expect(h.state).toBe('done');
  });

  it('freezes each staggered subject at its own last frame', () => {
    const m = mix<Part, Pose>(PART);
    const early = { id: 'early' };
    const late = { id: 'late' };
    const h = m.cue({
      patch: ramp(),
      loop: 1,
      stagger: (s) => (s.id === 'late' ? 300 : 0),
      freeze: 'after',
    });
    m.sync(0);
    m.probe(early);
    m.probe(late);
    m.sync(350);
    expect(m.probe(early).crawl).toBe(20);
    expect(m.probe(late).crawl).toBeCloseTo(15, 9);
    expect(h.state).toBe('live');
    m.sync(450);
    expect(h.state).toBe('frozen');
    expect(m.probe(late).crawl).toBe(20);
  });

  it('plays again when sought back into its passes', () => {
    const m = mix<Part, Pose>(PART);
    const h = m.cue({ patch: ramp(), loop: 1, freeze: 'after' });
    m.sync(0);
    m.sync(200);
    expect(h.state).toBe('frozen');
    h.seek(50);
    m.sync(210);
    expect(h.state).toBe('live');
    expect(m.probe(part).crawl).toBeCloseTo(16, 9);
  });

  it('leaves its out and end unfixed until faded, so a voice after it waits', () => {
    const m = mix<Part, Pose>(PART);
    const h = m.cue({ patch: ramp(), loop: 1, freeze: 'after', name: 'spin' });
    const next = m.cue({ patch: ramp(), loop: 1, anchor: { start: { after: 'spin' } } });
    m.sync(0);
    m.sync(500);
    expect(next.state).toBe('pending');
    expect(
      m
        .marks(0, 10_000)
        .filter((k) => k.voice === h.id)
        .map((k) => k.mark),
    ).toEqual(['start', 'in', 'coast']);
    h.fade();
    m.sync(510);
    expect(next.state).toBe('live');
  });

  it('fades at an anchored out', () => {
    const m = mix<Part, Pose>(PART);
    const h = m.cue({ patch: ramp(), loop: 1, freeze: 'after', anchor: { out: 400 } });
    m.sync(0);
    m.sync(200);
    expect(h.state).toBe('frozen');
    m.sync(400);
    expect(h.state).toBe('done');
  });

  it('does nothing to a voice that loops for good', () => {
    const m = mix<Part, Pose>(PART);
    const h = m.cue({ patch: ramp(), freeze: 'after', loop: true });
    m.sync(0);
    m.sync(250);
    expect(h.state).toBe('live');
    expect(m.probe(part).crawl).toBeCloseTo(15, 9);
  });

  it('a projection ahead reads the frozen frame', () => {
    const m = mix<Part, Pose>(PART);
    m.cue({ patch: ramp(), loop: 1, freeze: 'after' });
    m.sync(0);
    m.probe(part);
    expect(m.project(1000).probe(part).crawl).toBe(20);
  });

  it('a projection back reads the frozen frame', () => {
    const m = mix<Part, Pose>(PART, { history: { ms: 10_000 } });
    const h = m.cue({ patch: ramp(), loop: 1, freeze: 'after', fade: { out: 0 } });
    m.sync(0);
    m.probe(part);
    m.sync(300);
    m.probe(part);
    m.sync(400);
    h.fade();
    m.sync(500);
    expect(m.probe(part).crawl).toBe(0);
    expect(m.project(300).probe(part).crawl).toBe(20);
  });
});

describe('played', () => {
  it('resolves true when a finite loop plays out without a freeze', async () => {
    const m = mix<Part, Pose>(PART);
    const h = m.cue({ patch: ramp(), loop: 1 });
    m.sync(0);
    m.sync(200);
    expect(await h.played).toBe(true);
  });

  it('resolves false when the voice leaves before its last pass ends', async () => {
    const m = mix<Part, Pose>(PART);
    const h = m.cue({ patch: ramp(), loop: 2, freeze: 'after' });
    m.sync(0);
    m.sync(50);
    h.fade({ over: 0 });
    m.sync(60);
    expect(await h.played).toBe(false);
  });

  it('resolves false for a voice that loops for good, once it leaves', async () => {
    const m = mix<Part, Pose>(PART);
    const h = m.cue({ patch: ramp(), loop: true });
    m.sync(0);
    m.sync(500);
    expect(await settled(h.played)).toBe('pending');
    h.fade({ over: 0 });
    m.sync(510);
    expect(await h.played).toBe(false);
  });
});

it('retires a one-shot that crossed its end before a rate reversal between syncs', () => {
  const m = mix<Part, Pose>(PART);
  m.sync(0);
  const h = m.cue({ patch: ramp(), start: 0, loop: false });
  h.ramp(-1, 800);
  m.sync(600);
  expect(h.state).toBe('done');
  m.close();
});

it('leaves at the natural end before a later fade frozen only at the entrance', () => {
  for (const syncs of [[100, 205], [205]]) {
    const m = mix<Part, Pose>(PART);
    m.sync(0);
    const h = m.cue({
      patch: ramp(),
      start: 0,
      loop: false,
      freeze: 'before',
      fade: { out: 10 },
      anchor: { out: 200 },
    });
    for (const at of syncs) m.sync(at);
    expect(h.state).toBe('done');
    m.close();
  }
});

/** Reports the total time the patch stepped. */
const elapsedSteps = () =>
  patch<Part, Pose, { time: number }>(100, (_phase, _subject, s) => ({ crawl: s.state.time }), {
    writes: ['crawl'],
    state: () => ({ time: 0 }),
    step: (state, dt) => {
      state.time += dt;
    },
  });

it('steps an owned child only to its end when the owner pauses past it', () => {
  const m = mix<Part, Pose>(PART);
  m.sync(0);
  const o = m.owns({});
  m.cue({ patch: elapsedSteps(), owner: o, freeze: 'after' });
  m.probe(part);
  m.sync(50);
  expect(m.probe(part).crawl).toBe(50);
  m.sync(200);
  o.rate = 0;
  expect(m.probe(part).crawl).toBe(100);
});

it('steps an owned child to its start when an owner runs it back past that point', () => {
  const m = mix<Part, Pose>(PART);
  m.sync(0);
  const o = m.owns({});
  m.cue({ patch: elapsedSteps(), owner: o, start: 100, freeze: 'both', loop: true });
  m.sync(200);
  m.probe(part);
  o.rate = -1;
  m.sync(250);
  const before = m.probe(part).crawl;
  m.sync(325);
  expect(m.probe(part).crawl).toBeCloseTo(before + 50);
});

it('keeps the freeze cutoff on an intermediate clock across a keep-state seek', () => {
  const m = mix<Part, Pose>(PART, { lanes: false });
  const h = m.cue({ patch: elapsedSteps(), freeze: 'after' });
  m.sync(0);
  m.probe(part);
  m.sync(10);
  h.rate = 4;
  m.sync(40);
  h.rate = 3;
  m.sync(60);
  h.seek(200, { state: 'keep' });
  expect(m.probe(part).crawl).toBeCloseTo(32.5);
});

it('keeps the freeze cutoff before an intervening pause', () => {
  const m = mix<Part, Pose>(PART, { lanes: false });
  const h = m.cue({ patch: elapsedSteps(), freeze: 'after' });
  m.sync(0);
  m.probe(part);
  m.sync(50);
  h.rate = 3;
  m.sync(75);
  h.rate = 0;
  m.sync(100);
  h.seek(200, { state: 'keep' });
  expect(m.probe(part).crawl).toBeCloseTo(50 + 50 / 3);
});

it('remembers the backward leg of a turning ramp until a seek rebuilds state', () => {
  const m = mix<Part, Pose>(PART) as Mixer<Part, Pose>;
  const h = m.cue({ patch: elapsedSteps(), freeze: 'both', stagger: () => 80 });
  m.sync(0);
  m.sync(100);
  m.probe(part);
  h.rate = -1;
  h.ramp(1, 100);
  m.sync(160);
  const voice = m.cued[0];
  if (voice === undefined) throw new Error('expected the frozen voice');
  expect(lastRunBack(voice, 80, Number.NaN, m.now)).toBeCloseTo(127.639320225, 8);
  h.seek(-20);
  expect(lastRunBack(voice, 80, Number.NaN, m.now)).toBeNaN();
});

it('does not reuse a backward crossing from before a rebuild seek', () => {
  const m = mix<Part, Pose>(PART) as Mixer<Part, Pose>;
  const h = m.cue({ patch: elapsedSteps(), freeze: 'before', loop: true });
  m.sync(0);
  m.sync(100);
  h.rate = -1;
  m.sync(210);
  h.rate = 1;
  const voice = m.cued[0];
  if (voice === undefined) throw new Error('expected the frozen voice');
  expect(lastRunBack(voice, 0, Number.NaN, m.now)).toBeCloseTo(200);
  h.seek(-20);
  expect(lastRunBack(voice, 0, Number.NaN, m.now)).toBeNaN();
});

it('restores a reverse-frozen voice to the same state in its recorded frame', () => {
  const m = mix<Part, Pose>(PART, { history: { ms: 1000, tape } });
  m.sync(0);
  const h = m.cue({ patch: ramp(), rate: -1, freeze: 'before' });
  m.sync(120);
  const frame = (m as Mixer<Part, Pose>).seq;
  expect(h.state).toBe('frozen');
  m.sync(200);
  m.seek({ frame });
  expect(h.state).toBe('frozen');
  expect(m.probe(part).crawl).toBe(10);
});

it.each([true, false])(
  'shows the authored seek while a pending cue holds its frame, lanes %s',
  (lanes) => {
    const m = mix<Part, Pose>(PART, { lanes });
    m.sync(0);
    const h = m.cue({ patch: ramp(), start: 200, seek: 50, freeze: 'before' });
    expect(h.state).toBe('pending');
    expect(m.probe(part).crawl).toBeCloseTo(15);
    m.sync(200);
    expect(m.probe(part).crawl).toBeCloseTo(15);
  },
);

it.each([true, false])(
  'hides a voice above its last pass while its ramp still runs backward, lanes %s',
  (lanes) => {
    const m = mix<Part, Pose>(PART, { lanes, history: { ms: 1000, tape } });
    m.sync(0);
    const h = m.cue({ patch: ramp(), rate: -1, seek: 200 });
    expect(m.probe(part).crawl).toBe(0);
    h.ramp(1, 100);
    m.sync(10);
    expect(m.probe(part).crawl).toBe(0);
  },
);
