import { createHistory } from '@weasel-js/history';
import { describe, expect, it } from 'vitest';
import type { Mixer } from '../src/engine/mix/mixer.js';
import type { Voice } from '../src/engine/voice/voice.js';
import { Answers } from '../src/gpu/answers.js';
import { mixerOf } from '../src/gpu/engine.js';
import { shaderPatch } from '../src/gpu/shader-patch.js';
import { Timings } from '../src/gpu/timings.js';
import { weighsOf } from '../src/gpu/weight.js';
import type { Handle, SpanHandle } from '../src/index.js';
import { kit, mix, patch, sum } from '../src/index.js';

// A voice that freezes before its start shows while it waits, and fades in from when it first showed,
// whatever later moves its start: the first change that puts the start in the past included.

interface C {
  i: number;
}
interface P {
  y: number;
}
const wave = shaderPatch<C, P>(400, {
  wgsl: 'out.y = phase;',
  at: (phase) => ({ y: phase }),
  writes: ['y'],
});

/** A child waiting on a 400 ms lead, shown from 0 and fading in over 200, with what the GPU keeps for it. */
function waiting(lanes: boolean) {
  const m = mix<C, P>(kit<P>({ y: sum() }), { lanes });
  const list: C[] = [{ i: 0 }, { i: 1 }];
  const span = m.span({ duration: 3000, order: 'together' });
  const lead = m.cue({ patch: wave, loop: false, owner: span, name: 'lead' });
  const v = m.cue({
    patch: wave,
    loop: false,
    owner: span,
    earliest: { after: 'lead' },
    freeze: 'before',
    stagger: (c: C) => c.i * 10,
    fade: { in: 200 },
    name: 'waits',
  });
  const mixer = mixerOf(m) as unknown as Mixer<C, unknown>;
  const voice = mixer.cued.find((c) => c.spec.name === 'waits') as Voice<C, unknown>;
  const answers = new Answers<C>(mixer);
  answers.register(list);
  const timings = new Timings();
  const at = (t: number) => {
    m.sync(t);
    for (const c of list) m.probe(c);
    const gpu = timings.originsOf(mixer, voice, answers) as (row: number) => number;
    return {
      weights: list.map((c) => v.weightOf(c)),
      cpu: list.map((c) => voice.subjects.get(c)?.shown),
      gpu: list.map((_, i) => gpu(i)),
    };
  };
  return { span, lead, v, at };
}

const moves: [string, (span: SpanHandle<C>, lead: Handle<C>) => void][] = [
  ['its span is sought past its start', (span) => span.seek(700)],
  ['the voice it waits on is sought to its end', (_, lead) => lead.seek(400)],
  ['the voice it waits on is cut', (_, lead) => lead.fade({ over: 0 })],
];

describe('a waiting child that shows keeps fading in from when it showed', () => {
  for (const [name, move] of moves)
    for (const lanes of [true, false])
      it(`once ${name}, lanes ${lanes}`, () => {
        const { span, lead, at } = waiting(lanes);
        at(0);
        expect(at(40).weights).toEqual([0.2, 0.2]);
        move(span, lead);
        for (const [t, w] of [
          [50, 0.25],
          [60, 0.3],
          [100, 0.5],
        ] as const) {
          const { weights, cpu, gpu } = at(t);
          expect(weights, `at ${t}`).toEqual([w, w]);
          expect(cpu, `at ${t}`).toEqual([0, 0]);
          expect(gpu, `at ${t}`).toEqual([0, 0]);
        }
      });
});

/** One waiting child as above, with no stagger, under history, its patch stateful where asked. */
function single(stateful: boolean) {
  const m = mix<C, P>(kit<P>({ y: sum() }), {
    history: { ms: 5000, every: 100, tape: createHistory },
  });
  const span = m.span({ duration: 3000, order: 'together' });
  m.cue({ patch: wave, loop: false, owner: span, name: 'lead' });
  const v = m.cue({
    patch: stateful
      ? patch<C, P, { ms: number }>(400, (_u, _s, { state }) => ({ y: state.ms }), {
          writes: ['y'],
          state: () => ({ ms: 0 }),
          step: (state, dt) => {
            state.ms += dt;
          },
        })
      : wave,
    loop: false,
    owner: span,
    earliest: { after: 'lead' },
    freeze: 'before',
    fade: { in: 200 },
    name: 'waits',
  });
  const at = (t: number, c: C) => {
    m.sync(t);
    m.probe(c);
    return v.weightOf(c);
  };
  return { m, span, v, at };
}

describe('the fade in of a waiting child that showed', () => {
  it('holds for a patch that keeps state', () => {
    const { span, v, at } = single(true);
    const c = { i: 0 };
    at(0, c);
    expect(at(40, c)).toBe(0.2);
    span.seek(700);
    expect(at(50, c)).toBe(0.25);
    v.seek(100);
    expect(at(60, c)).toBe(0.3);
  });

  it('is the same for a subject first read once its start has moved', () => {
    const { span, at } = single(false);
    at(0, { i: 0 });
    at(40, { i: 0 });
    span.seek(700);
    expect(at(50, { i: 1 })).toBe(0.25);
  });

  it('is the same on the GPU with no stagger', () => {
    const { m, span, at } = single(false);
    const c = { i: 0 };
    at(0, c);
    at(40, c);
    span.seek(700);
    at(50, c);
    const mixer = mixerOf(m) as unknown as Mixer<C, unknown>;
    const voice = mixer.cued.find((v) => v.spec.name === 'waits') as Voice<C, unknown>;
    expect(weighsOf(mixer, voice).faded).toBe(0.25);
  });

  it('replays after a mix seek back to before its start moved', () => {
    const { m, span, at } = single(false);
    const c = { i: 0 };
    const times = [0, 20, 40, 50, 60, 100];
    const play = (from: number) =>
      times.slice(from).map((t) => {
        if (t === 50) span.seek(700);
        return at(t, c);
      });
    const straight = play(0);
    expect(straight).toEqual([0, 0.1, 0.2, 0.25, 0.3, 0.5]);
    m.seek(20);
    // The first sync after a seek reads the time sought.
    expect(play(1)).toEqual(straight.slice(1));
  });

  it('counts from its start where it never waited', () => {
    const m = mix<C, P>(kit<P>({ y: sum() }));
    const c = { i: 0 };
    m.sync(0);
    const v = m.cue({ patch: wave, loop: false, start: 0, freeze: 'before', fade: { in: 200 } });
    m.sync(50);
    m.probe(c);
    expect(v.weightOf(c)).toBe(0.25);
  });
});
