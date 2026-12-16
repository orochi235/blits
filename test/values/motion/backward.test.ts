import { describe, expect, it } from 'vitest';
import { kit, mul, sum } from '../../../src/engine/fold/channels.js';
import { mix } from '../../../src/engine/mix/mixer.js';
import type { VoiceSpec } from '../../../src/types.js';
import { spring, tween } from '../../../src/values/motion/motion.js';
import { keys, patch } from '../../../src/values/motion/patch.js';

interface Pose {
  x: number;
  gain: number;
}
const K = kit<Pose>({ x: sum(), gain: mul() });
interface Part {
  id: string;
}
const a = { id: 'a' };

// x runs 100 to 400 over 300 ms: 100 more than its own voice time, so 0 is the voice showing nothing.
const ramp = keys<Part, Pose>(
  300,
  [
    { at: 0, delta: { x: 100 } },
    { at: 1, delta: { x: 400 } },
  ],
  { ease: 'linear' },
);
const dim = keys<Part, Pose>(100, [{ at: 0, delta: { gain: 0.5 } }]);
const passes: number[] = [];
const told = patch<Part, Pose>(
  300,
  (phase, _s, setting) => {
    passes.push(setting.pass);
    return { x: 100 + phase * 300 };
  },
  { writes: ['x'] },
);
const clock = patch<Part, Pose>(0, (_p, _s, setting) => ({ x: setting.elapsed }), {
  writes: ['x'],
});

describe.each([true, false])('a cue’s seek, lanes %s', (lanes) => {
  it('starts the voice at that position', () => {
    const m = mix<Part, Pose>(K, { lanes });
    m.sync(0);
    m.cue({ patch: ramp, loop: false, seek: 150 });
    expect(m.probe(a).x).toBeCloseTo(250, 9);
    m.sync(100);
    expect(m.probe(a).x).toBeCloseTo(350, 9);
    m.sync(160);
    expect(m.probe(a).x).toBe(0);
  });

  it('is where a voice with a start ahead begins, as a seek on its handle is', () => {
    const read = (viaHandle: boolean) => {
      const m = mix<Part, Pose>(K, { lanes });
      m.sync(0);
      const h = m.cue({ patch: ramp, loop: false, start: 200, seek: viaHandle ? undefined : 150 });
      if (viaHandle) h.seek(150);
      const out: number[] = [];
      for (let t = 100; t <= 400; t += 50) {
        m.sync(t);
        out.push(m.probe(a).x);
      }
      return out;
    };
    expect(read(false)).toEqual(read(true));
    expect(read(false).slice(0, 4)).toEqual([0, 0, 250, 300]);
  });
});

describe.each([true, false])('a voice playing backward, lanes %s', (lanes) => {
  it('cued with no seek starts at its end, plays to its start and has played', async () => {
    const m = mix<Part, Pose>(K, { lanes });
    m.sync(0);
    const h = m.cue({ patch: ramp, loop: false, rate: -1 });
    expect(m.probe(a).x).toBeCloseTo(400, 9);
    m.sync(100);
    expect(m.probe(a).x).toBeCloseTo(300, 9);
    expect(h.state).toBe('live');
    m.sync(292);
    expect(m.probe(a).x).toBeCloseTo(108, 9);
    m.sync(308);
    expect(m.probe(a).x).toBe(0);
    expect(h.state).toBe('done');
    expect(await h.played).toBe(true);
  });

  it('cued with a seek plays back from there', () => {
    const m = mix<Part, Pose>(K, { lanes });
    m.sync(0);
    const h = m.cue({ patch: ramp, loop: false, rate: -1, seek: 150 });
    expect(m.probe(a).x).toBeCloseTo(250, 9);
    m.sync(100);
    expect(m.probe(a).x).toBeCloseTo(150, 9);
    m.sync(160);
    expect(h.state).toBe('done');
  });

  it('cued past its end shows nothing until it runs back to it, unless it freezes after', () => {
    const shown = (spec: Partial<VoiceSpec<Part, Pose>>) => {
      const m = mix<Part, Pose>(K, { lanes });
      m.sync(0);
      m.cue({ patch: ramp, loop: false, rate: -1, seek: 600, ...spec });
      // Every subject probed each frame, so a voice over all of them fills its lane.
      const parts = [a, ...Array.from({ length: 5 }, (_, i) => ({ id: `${i}` }))];
      return [0, 100, 200, 300, 400].map((t) => {
        m.sync(t);
        for (const p of parts) m.probe(p);
        return m.probe(a).x;
      });
    };
    for (const spec of [{}, { patch: told }, { subjects: [a] }]) {
      const hidden = shown(spec);
      expect(hidden.slice(0, 3)).toEqual([0, 0, 0]);
      expect(hidden[4]).toBeCloseTo(300, 9);
      const frozen = shown({ ...spec, freeze: 'after' });
      expect(frozen.slice(0, 3)).toEqual([400, 400, 400]);
      expect(frozen[4]).toBeCloseTo(300, 9);
    }
  });

  it('of several passes starts at the end of its last', () => {
    const m = mix<Part, Pose>(K, { lanes });
    m.sync(0);
    const h = m.cue({ patch: ramp, loop: 2, rate: -2 });
    m.sync(50);
    expect(m.probe(a).x).toBeCloseTo(300, 9);
    m.sync(200);
    expect(m.probe(a).x).toBeCloseTo(300, 9);
    m.sync(290);
    expect(h.state).toBe('live');
    m.sync(310);
    expect(h.state).toBe('done');
  });

  it('freezing before holds its first frame once it has run back to it', async () => {
    const m = mix<Part, Pose>(K, { lanes });
    m.sync(0);
    const h = m.cue({ patch: ramp, loop: false, rate: -1, freeze: 'before' });
    m.sync(400);
    expect(m.probe(a).x).toBeCloseTo(100, 9);
    expect(h.state).toBe('frozen');
    expect(await h.played).toBe(true);
    m.sync(2000);
    expect(m.probe(a).x).toBeCloseTo(100, 9);
    // Set forward again from its start, it goes live and plays.
    h.seek(0);
    h.rate = 1;
    m.sync(2100);
    expect(h.state).toBe('live');
    expect(m.probe(a).x).toBeCloseTo(200, 9);
  });

  it('turned back in flight runs to its start and ends there', async () => {
    const m = mix<Part, Pose>(K, { lanes });
    m.sync(0);
    const h = m.cue({ patch: ramp, loop: false, fade: { out: 100 } });
    m.sync(200);
    m.probe(a);
    h.rate = -1;
    m.sync(300);
    expect(m.probe(a).x).toBeCloseTo(200, 9);
    m.sync(390);
    expect(h.state).toBe('live');
    // It reaches 0 at 400, and fades over 100 ms from there whichever frame notices.
    m.sync(450);
    expect(h.state).toBe('fading');
    expect(m.probe(a).x).toBeCloseTo(50, 9);
    m.sync(500);
    expect(h.state).toBe('done');
    expect(await h.played).toBe(true);
  });

  it('eased into reverse by a ramp through 0 turns round and ends at its start', () => {
    const m = mix<Part, Pose>(K, { lanes });
    m.sync(0);
    const h = m.cue({ patch: ramp, loop: false });
    m.sync(100);
    m.probe(a);
    // From rate 1 to -1 over 100 ms: 25 ms further on by 150, back where it was by 200.
    h.ramp(-1, 100);
    m.sync(150);
    expect(m.probe(a).x).toBeCloseTo(225, 9);
    m.sync(200);
    expect(m.probe(a).x).toBeCloseTo(200, 9);
    m.sync(250);
    expect(m.probe(a).x).toBeCloseTo(150, 9);
    m.sync(290);
    expect(h.state).toBe('live');
    m.sync(310);
    expect(h.state).toBe('done');
  });

  it('gives its marks: it coasts and ends where it reaches its start', () => {
    const m = mix<Part, Pose>(K, { lanes });
    m.sync(0);
    m.cue({ patch: ramp, loop: false, rate: -1, start: 100, name: 'back', fade: { out: 50 } });
    const next = m.cue({ patch: dim, loop: false, anchor: { start: { after: 'back' } } });
    expect(m.marks(0, 1000).map((e) => `${e.timestamp} ${e.name ?? 'next'} ${e.mark}`)).toEqual([
      '100 back start',
      '100 back in',
      '400 back coast',
      '400 back out',
      '450 back end',
      '450 next start',
      '450 next in',
      '550 next coast',
      '550 next out',
      '550 next end',
    ]);
    m.sync(440);
    expect(next.state).toBe('pending');
    m.sync(450);
    expect(next.state).toBe('live');
  });

  it('reads ahead as it will play', () => {
    const m = mix<Part, Pose>(K, { lanes });
    m.sync(0);
    m.cue({ patch: ramp, loop: false, rate: -1, fade: { out: 100 } });
    m.probe(a);
    const ahead = [100, 250, 350].map((t) => m.project(t).probe(a).x);
    const played = [100, 250, 350].map((t) => {
      m.sync(t);
      return m.probe(a).x;
    });
    expect(ahead).toEqual(played);
    expect(played[2]).toBeCloseTo(50, 9);
  });

  it('waits for a subject staggered ahead of it before it ends', () => {
    const m = mix<Part, Pose>(K, { lanes });
    const early = { id: 'early' };
    m.sync(0);
    const h = m.cue({
      patch: ramp,
      loop: false,
      rate: -1,
      stagger: (s) => (s.id === 'early' ? -100 : 0),
    });
    m.probe(a);
    m.probe(early);
    m.sync(350);
    // Past its start, `a` holds its first frame while the voice waits, as it holds its last forward.
    expect(m.probe(a).x).toBe(100);
    expect(m.probe(early).x).toBeCloseTo(150, 9);
    expect(h.state).toBe('live');
    m.sync(410);
    expect(h.state).toBe('done');
  });

  // Cued 130 ms in and running back, with `late` past its start all along and `a` until 130.
  const late = { id: 'late' };
  const stagger = (s: Part) => (s.id === 'late' ? 200 : 0);
  const motions = {
    tween: () => tween<Part, Pose>('x', { from: 100, to: 400, ms: 300 }),
    spring: () => spring<Part, Pose>('x', { from: 100, to: 400 }),
  };
  describe.each(['tween', 'spring'] as const)('a staggered %s', (kind) => {
    it('holds its first frame past its start', () => {
      const m = mix<Part, Pose>(K, { lanes });
      m.sync(0);
      m.cue({ patch: motions[kind](), rate: -1, seek: 130, stagger });
      for (const t of [0, 40, 80, 120]) {
        m.sync(t);
        m.probe(a);
        expect(m.probe(late).x).toBe(100);
      }
    });

    it('holds its first frame sent back past its start, the one subject named', () => {
      const m = mix<Part, Pose>(K, { lanes });
      m.sync(0);
      const h = m.cue({ patch: motions[kind](), stagger, subjects: [late] });
      for (const t of [0, 300, 320, 340]) {
        m.sync(t);
        m.probe(late);
      }
      h.rate = -1;
      h.seek(100);
      expect(m.probe(late).x).toBe(100);
    });

    // A voice naming one subject plays as a crowd's row, any other as a lane.
    it.each([
      ['every subject', undefined],
      ['one subject named', [late]],
    ])('rests once it turns and lands after holding, %s', (_, subjects) => {
      const m = mix<Part, Pose>(K, { lanes });
      m.sync(0);
      const h = m.cue({ patch: motions[kind](), rate: -1, seek: 130, stagger, subjects });
      expect(m.probe(late).x).toBe(100);
      h.rate = 3;
      for (const t of [5000, 5016]) {
        m.sync(t);
        expect(m.probe(late).x).toBeCloseTo(400, 6);
      }
      expect(m.inert).toBe(true);
    });
  });
});

describe.each([true, false])('a loop for good cued backward, lanes %s', (lanes) => {
  it('starts at 0 and plays into the pass before, and the one before that', () => {
    const m = mix<Part, Pose>(K, { lanes });
    m.sync(0);
    const h = m.cue({ patch: told, rate: -1, loop: true });
    passes.length = 0;
    expect(m.probe(a).x).toBeCloseTo(100, 9);
    m.sync(60);
    expect(m.probe(a).x).toBeCloseTo(340, 9);
    m.sync(360);
    expect(m.probe(a).x).toBeCloseTo(340, 9);
    expect(passes).toEqual([0, -1, -2]);
    m.sync(100_000);
    expect(h.state).toBe('live');
  });

  it('shows every subject from its start, whatever its stagger', () => {
    const m = mix<Part, Pose>(K, { lanes });
    const late = { id: 'late' };
    m.sync(0);
    m.cue({
      patch: told,
      rate: -1,
      loop: true,
      fade: { in: 100 },
      stagger: (s) => (s.id === 'late' ? 90 : 0),
    });
    m.sync(100);
    expect(m.probe(a).x).toBeCloseTo(300, 9);
    expect(m.probe(late).x).toBeCloseTo(210, 9);
  });

  it('has no end for a patch with no passes either', () => {
    const m = mix<Part, Pose>(K, { lanes });
    m.sync(0);
    const h = m.cue({ patch: clock, rate: -1 });
    m.sync(250);
    expect(m.probe(a).x).toBeCloseTo(-250, 9);
    expect(h.state).toBe('live');
  });

  it('turned back in flight, where it was cued forward, ends at its start', () => {
    const m = mix<Part, Pose>(K, { lanes });
    m.sync(0);
    const h = m.cue({ patch: told, loop: true });
    m.sync(700);
    m.probe(a);
    h.rate = -1;
    m.sync(1390);
    expect(h.state).toBe('live');
    m.sync(1410);
    expect(h.state).toBe('done');
  });
});

describe.each([true, false])('a voice whose owner runs backward, lanes %s', (lanes) => {
  const turnedAt200 = (fade: { out?: number }) => {
    const m = mix<Part, Pose>(K, { lanes });
    m.sync(0);
    const owner = m.owns({});
    const h = m.cue({ owner, patch: ramp, loop: false, fade });
    m.sync(200);
    owner.rate = -1;
    return { m, owner, h };
  };

  it('runs to its start and leaves over its fade out, showing its first frame', async () => {
    const { m, owner, h } = turnedAt200({ out: 100 });
    m.sync(300);
    expect(m.probe(a).x).toBeCloseTo(200, 9);
    // It reaches its start at 400, between two frames, and the fade counts from there.
    m.sync(390);
    expect(h.state).toBe('live');
    m.sync(430);
    expect(h.state).toBe('fading');
    expect(owner.state).toBe('live');
    expect(m.probe(a).x).toBeCloseTo(70, 9);
    m.sync(500);
    expect(h.state).toBe('done');
    expect(owner.state).toBe('done');
    expect(await h.played).toBe(true);
  });

  it('gives its marks: it coasts and fades where it reaches its start', () => {
    const { m, h } = turnedAt200({ out: 100 });
    m.sync(250);
    const at = (mark: string) =>
      m.marks(0, 1000).find((k) => k.voice === h.id && k.mark === mark)?.timestamp;
    expect([at('coast'), at('out'), at('end')]).toEqual([400, 400, 500]);
  });

  it('with no fade out leaves at its start, and its owner with it', () => {
    const { m, owner, h } = turnedAt200({});
    m.sync(390);
    expect(h.state).toBe('live');
    m.sync(410);
    expect(h.state).toBe('done');
    expect(owner.state).toBe('done');
  });

  it('cued backward itself, runs forward to its end and fades out showing its last frame', async () => {
    const m = mix<Part, Pose>(K, { lanes });
    m.sync(0);
    const owner = m.owns({});
    const h = m.cue({ owner, patch: ramp, loop: false, rate: -1, fade: { out: 100 } });
    m.sync(200);
    expect(m.probe(a).x).toBeCloseTo(200, 9);
    owner.rate = -1;
    m.sync(300);
    expect(m.probe(a).x).toBeCloseTo(300, 9);
    // Its owner's clock is back at its start at 400, where its own clock reaches its end.
    m.sync(390);
    expect(h.state).toBe('live');
    m.sync(450);
    expect(h.state).toBe('fading');
    expect(m.probe(a).x).toBeCloseTo(200, 9);
    m.sync(500);
    expect([h.state, owner.state]).toEqual(['done', 'done']);
    expect(await h.played).toBe(true);
  });

  it('shows a subject first read as it runs back, its fade in long done', () => {
    const m = mix<Part, Pose>(K, { lanes });
    m.sync(0);
    const owner = m.owns({});
    m.cue({ owner, patch: ramp, loop: false, fade: { in: 50 } });
    m.sync(200);
    owner.rate = -1;
    m.sync(250);
    expect(m.probe(a).x).toBeCloseTo(250, 9);
  });
});

describe.each([true, false])(
  'a child its owner turns back after the child has left, lanes %s',
  (lanes) => {
    const b = { id: 'b' };
    // Two children back to back, each on its own subject, the owner turned at 450.
    const turnedAt450 = (history: boolean, fade: { out?: number } = {}) => {
      const m = mix<Part, Pose>(K, { lanes, ...(history ? { history: { ms: 10_000 } } : {}) });
      m.sync(0);
      const owner = m.owns({});
      const first = m.cue({ owner, patch: ramp, loop: false, start: 0, subjects: [a], fade });
      const second = m.cue({ owner, patch: ramp, loop: false, start: 300, subjects: [b] });
      const shown = (t: number) => {
        m.sync(t);
        m.probe(b);
        return m.probe(a).x;
      };
      for (let t = 50; t <= 450; t += 50) shown(t);
      owner.rate = -1;
      return { m, owner, first, second, shown };
    };

    it('without history, shows the first nothing again, and the owner leaves with the second', () => {
      const { owner, first, second, shown } = turnedAt450(false);
      expect(first.state).toBe('done');
      expect([shown(600), shown(650)]).toEqual([0, 0]);
      expect([second.state, owner.state]).toEqual(['done', 'done']);
    });

    it('under history, runs the first back from its end, and the owner leaves with it', async () => {
      const { m, owner, first, second, shown } = turnedAt450(true);
      // Quiet past its end, it stays with its owner rather than leaving.
      expect(first.state).toBe('live');
      let done = false;
      void first.done.then(() => {
        done = true;
      });
      expect(shown(600)).toBeCloseTo(400, 9);
      expect(shown(650)).toBeCloseTo(350, 9);
      // Run back to its start, the second stays quiet too, for its owner to bring forward again.
      expect([m.probe(b).x, second.state]).toEqual([0, 'live']);
      expect(shown(850)).toBeCloseTo(150, 9);
      expect([first.state, owner.state]).toEqual(['live', 'live']);
      await Promise.resolve();
      expect(done).toBe(false);
      expect(shown(910)).toBe(0);
      expect([first.state, second.state, owner.state]).toEqual(['done', 'done', 'done']);
      expect(await first.played).toBe(true);
    });

    it('under history, comes back at its end over the fade it left over', () => {
      const { m, first, shown } = turnedAt450(true, { out: 100 });
      // Back at its end at 600, it climbs to full by 700 as it runs back from 400 to 300.
      expect(shown(600)).toBe(0);
      expect(shown(650)).toBeCloseTo(350 * 0.5, 9);
      expect(shown(700)).toBeCloseTo(300, 9);
      const at = (mark: string) =>
        m.marks(0, 2000).find((k) => k.voice === first.id && k.mark === mark)?.timestamp;
      expect([at('out'), at('end')]).toEqual([900, 1000]);
    });

    it('under history, brings the second back at its start when the owner turns forward again', () => {
      const { m, owner, second, shown } = turnedAt450(true);
      shown(700);
      owner.rate = 1;
      // The owner's clock is back at 200 at 700, so it reaches the second's start, 300, at 800.
      shown(800);
      expect(m.probe(b).x).toBeCloseTo(100, 9);
      expect(shown(850)).toBe(0);
      expect(m.probe(b).x).toBeCloseTo(150, 9);
      expect(second.state).toBe('live');
    });

    it('under history and never turned, leaves with its owner', () => {
      const m = mix<Part, Pose>(K, { lanes, history: { ms: 10_000 } });
      m.sync(0);
      const owner = m.owns({});
      const first = m.cue({ owner, patch: ramp, loop: false, start: 0, subjects: [a] });
      const second = m.cue({ owner, patch: ramp, loop: false, start: 300, subjects: [b] });
      m.sync(350);
      expect(m.probe(a).x).toBe(0);
      expect(first.state).toBe('live');
      m.sync(610);
      expect([first.state, second.state, owner.state]).toEqual(['done', 'done', 'done']);
    });
  },
);

describe('what a seek leaves alone', () => {
  it('a fade in counts from the voice’s start, not from where the seek put its clock', () => {
    for (const lanes of [true, false]) {
      const m = mix<Part, Pose>(K, { lanes });
      m.sync(0);
      m.cue({ patch: clock, seek: 5000, fade: { in: 100 } });
      m.sync(50);
      expect(m.probe(a).x, `lanes ${lanes}`).toBeCloseTo(5050 * 0.5, 9);
    }
  });

  it('a motion cued backward with no seek has ended as it starts', async () => {
    const m = mix<Part, Pose>(K);
    m.sync(0);
    const h = m.cue({ patch: tween<Part, Pose>('x', { from: 0, to: 100, ms: 200 }), rate: -1 });
    m.sync(16);
    expect(h.state).toBe('done');
    expect(await h.played).toBe(true);
  });
});

it.each([true, false])(
  'rests once a staggered motion read before its start lands, lanes %s',
  (lanes) => {
    const m = mix<Part, Pose>(K, { lanes });
    m.sync(0);
    m.arc({
      active: { patch: tween<Part, Pose>('x', { from: 0, to: 100, ms: 100 }), stagger: () => 200 },
    });
    for (const t of [0, 50, 250, 3000, 3016, 3032]) {
      m.sync(t);
      m.probe(a);
    }
    expect(m.probe(a).x).toBeCloseTo(100, 9);
    expect(m.inert).toBe(true);
  },
);
