import { createHistory } from '@weasel-js/history';
import { describe, expect, it } from 'vitest';
import { part, unpart } from '../../../src/engine/voice/fade.js';
import type { Voice } from '../../../src/engine/voice/voice.js';
import { Answers } from '../../../src/gpu/answers.js';
import { mixerOf } from '../../../src/gpu/engine.js';
import { Met } from '../../../src/gpu/met.js';
import { shaderPatch } from '../../../src/gpu/shader-patch.js';
import { kit, mix, sum } from '../../../src/index.js';

interface C {
  i: number;
}
interface P {
  y: number;
}
const K = kit<P>({ y: sum() });
const wave = shaderPatch<C, P>(1000, {
  wgsl: 'out.y = phase;',
  at: (phase) => ({ y: phase }),
  writes: ['y'],
});
const cells = (n: number): C[] => Array.from({ length: n }, (_, i) => ({ i }));

/** A mix at time 0 with one voice cued by `spec`, the voice, and an `Answers` for it. */
function setup(spec: Record<string, unknown>, lanes?: boolean) {
  const m = mix<C, P>(K, lanes === undefined ? { name: 'answers' } : { name: 'answers', lanes });
  m.sync(0);
  m.cue({ patch: wave, loop: true, ...spec });
  const mixer = mixerOf(m);
  const voice = mixer.cued[0] as Voice<C, unknown>;
  return { m, voice, answers: new Answers<C>(mixer as never) };
}

const bit = (reach: Uint32Array, i: number) => ((reach[i >>> 5] as number) >>> (i & 31)) & 1;

describe('Answers', () => {
  it('asks stagger once per registered subject, and the CPU takes the answer', () => {
    const n = 6;
    const list = cells(n);
    let calls = 0;
    const { m, voice, answers } = setup({
      stagger: (c: C) => {
        calls++;
        return c.i * 10;
      },
    });
    answers.register(list);
    const a = answers.of(voice);
    expect(calls).toBe(n);
    expect(answers.of(voice)).toBe(a);
    answers.install(voice);
    for (const c of list) m.probe(c);
    expect(calls).toBe(n);
    const delays = a.delays as Float64Array;
    list.forEach((c, i) => {
      expect(voice.subjects.get(c)?.delay).toBe(delays[i]);
      expect(delays[i]).toBe(i * 10);
    });
    expect(a.reach).toBeNull();
    expect(a.finite).toBe(true);
  });

  it('asks target once, and stagger only where it reaches', () => {
    const n = 5;
    const list = cells(n);
    let targets = 0;
    let staggers = 0;
    const { m, voice, answers } = setup({
      target: (c: C) => {
        targets++;
        return c.i % 2 === 0;
      },
      stagger: (c: C) => {
        staggers++;
        return c.i * 10;
      },
    });
    answers.register(list);
    const a = answers.of(voice);
    const reach = a.reach as Uint32Array;
    for (let i = 0; i < n; i++) expect(bit(reach, i)).toBe(i % 2 === 0 ? 1 : 0);
    expect(targets).toBe(n);
    expect(staggers).toBe(Math.ceil(n / 2));
    answers.install(voice);
    for (const c of list) m.probe(c);
    expect(targets).toBe(n);
    expect(staggers).toBe(Math.ceil(n / 2));
    for (const c of list) expect(voice.subjects.get(c)?.reaches ?? false).toBe(c.i % 2 === 0);
  });

  it("keeps a met subject's answers when the list is registered again", () => {
    const list = cells(6);
    let calls = 0;
    const { m, voice, answers } = setup({
      stagger: (c: C) => {
        calls++;
        return c.i * 10;
      },
    });
    const four = list.slice(0, 4);
    answers.register(four);
    answers.install(voice);
    m.probe(list[1] as C);
    m.probe(list[3] as C);
    const again = [list[5], list[3], list[0], list[4], list[1], list[2]] as C[];
    answers.register(again);
    const a = answers.of(voice);
    expect(calls).toBe(4 + 2);
    const delays = a.delays as Float64Array;
    for (const c of [list[1], list[3]] as C[]) {
      const at = answers.index(c) as number;
      expect(delays[at]).toBe(voice.subjects.get(c)?.delay);
    }
    again.forEach((c, i) => {
      expect(delays[i]).toBe(c.i * 10);
    });
    answers.install(voice);
    for (const c of again) m.probe(c);
    expect(calls).toBe(4 + 2);
  });

  it('gives null reach for a voice reaching every subject, and a mask for a named subset', () => {
    const list = cells(4);
    const all = setup({});
    all.answers.register(list);
    const every = all.answers.of(all.voice);
    expect(every.reach).toBeNull();
    expect(every.delays).toBeNull();
    expect(all.voice.asked).toBeNull();

    const some = setup({ subjects: [list[0], list[2]] });
    some.answers.register(list);
    const named = some.answers.of(some.voice);
    expect([...(named.reach as Uint32Array)]).toEqual([0b0101]);
    expect(some.voice.asked).toBeNull();
  });

  it('gives the same answers for a voice naming the registered list in its order as out of it', () => {
    const list = cells(12);
    const stagger = (c: C) => (c.i === 5 ? Number.POSITIVE_INFINITY : c.i * 3);
    const answerOf = (subjects: C[]) => {
      const s = setup({ subjects, stagger });
      s.answers.register(list);
      return s.answers.of(s.voice);
    };
    const same = answerOf(list);
    const shuffled = answerOf([...list].reverse());
    expect(same.reach).toBeNull();
    expect(shuffled.reach).toBeNull();
    expect([...(same.delays as Float64Array)]).toEqual(list.map(stagger));
    expect(same.delays).toEqual(shuffled.delays);
    expect(same.finite).toBe(false);
    expect(shuffled.finite).toBe(false);
  });

  it("leaves a never-probed staggered finite voice's end as mixer has it", () => {
    const list = cells(10);
    const spec = { loop: 2, target: () => true, stagger: (c: C) => c.i * 100 };
    const gpu = setup(spec);
    const cpu = setup(spec);
    gpu.answers.register(list);
    const a = gpu.answers.of(gpu.voice);
    expect((a.delays as Float64Array)[9]).toBe(900);
    expect(gpu.voice.latest).toBe(cpu.voice.latest);
    expect(gpu.voice.soonest).toBe(cpu.voice.soonest);
    gpu.m.sync(2500);
    cpu.m.sync(2500);
    expect(gpu.voice.latest).toBe(cpu.voice.latest);
    expect(gpu.voice.state).toBe(cpu.voice.state);
  });

  for (const lanes of [true, false])
    it(`keeps target's answer, not a fade out's, for a subject faded out (lanes ${lanes})`, () => {
      const list = cells(2);
      const s = list[0] as C;
      const steps = (answers: boolean) => {
        const m = mix<C, P>(K, { name: 'parted', lanes });
        m.sync(0);
        m.cue({ patch: wave, loop: true, target: () => true, stagger: (c: C) => c.i });
        const mixer = mixerOf(m);
        const voice = mixer.cued[0] as Voice<C, P>;
        m.probe(s);
        part(mixer, voice, s, 0);
        m.probe(s);
        if (answers) {
          const a = new Answers<C>(mixer as never);
          a.register(list);
          a.of(voice as Voice<C, unknown>);
        }
        unpart(mixer, voice, s);
        m.probe(s);
        return voice.subjects.get(s)?.reaches;
      };
      expect(steps(false)).toBe(true);
      expect(steps(true)).toBe(true);
    });

  it("takes a laned voice's no to a subject it met rather than asking target again", () => {
    const list = cells(6);
    let calls = 0;
    // A laned voice's, so lanes stay on under `BLITS_LANES=off`.
    const { m, voice, answers } = setup(
      {
        target: (c: C) => {
          calls++;
          return c.i % 3 === 0;
        },
      },
      true,
    );
    for (const c of list) m.probe(c);
    expect(voice.unreachedBits).not.toBeNull();
    expect(calls).toBe(6);
    answers.register(list);
    const reach = answers.of(voice).reach as Uint32Array;
    expect(calls).toBe(6);
    for (let i = 0; i < 6; i++) expect(bit(reach, i)).toBe(i % 3 === 0 ? 1 : 0);
  });

  it('asks target again for a subject dropped, as the CPU does, and for no other', () => {
    const list = cells(3);
    const s = list[1] as C;
    let selected = false;
    let calls = 0;
    const { m, voice, answers } = setup({
      target: (c: C) => {
        calls++;
        return c === s ? selected : true;
      },
    });
    const met = new Met(mixerOf(m) as never, () => answers);
    answers.register(list);
    expect(bit(answers.of(voice).reach as Uint32Array, 1)).toBe(0);
    answers.install(voice);
    selected = true;
    expect(bit(answers.of(voice).reach as Uint32Array, 1)).toBe(0);
    calls = 0;
    m.drop(s);
    expect(answers.of(voice).reach).toBeNull();
    expect(calls).toBe(1);
    met.close();
  });

  it('asks target again for a subject brought back into a voice it faded out of', () => {
    const list = cells(2);
    const s = list[0] as C;
    let selected = true;
    const { m, voice, answers } = setup({ target: (c: C) => c !== s || selected });
    const mixer = mixerOf(m);
    const met = new Met(mixer as never, () => answers);
    m.probe(s);
    answers.register(list);
    expect(answers.of(voice).reach).toBeNull();
    part(mixer, voice as Voice<C, P>, s, 0);
    selected = false;
    unpart(mixer, voice as Voice<C, P>, s);
    expect(bit(answers.of(voice).reach as Uint32Array, 0)).toBe(0);
    met.close();
  });

  it('leaves a mix with no gpu side as it was', () => {
    const list = cells(3);
    const { m } = setup({ stagger: (c: C) => c.i, target: () => true });
    m.cue({ patch: wave, subjects: list, stagger: (c: C) => c.i });
    for (const c of list) m.probe(c);
    for (const v of mixerOf(m).cued) expect(v.asked).toBeNull();
  });
});

it('lets the first CPU probe ask a target after a candidate lookup', () => {
  const [subject] = cells(1) as [C];
  let selected = false;
  const { m, voice, answers } = setup({ target: () => selected });
  answers.register([subject]);
  expect(answers.of(voice).reach).toEqual(new Uint32Array([0]));
  selected = true;
  m.probe(subject);
  expect(voice.subjects.get(subject)?.reaches).toBe(true);
});

it.each(['drop', 'detach'] as const)('lets a CPU probe refresh a target after %s', (invalidate) => {
  const [subject] = cells(1) as [C];
  let selected = false;
  const { m, voice, answers } = setup({ target: () => selected });
  const met = new Met(mixerOf(m) as never, () => answers);
  answers.register([subject]);
  answers.install(voice);
  expect(voice.asked?.reaches(subject)).toBe(false);
  selected = true;
  if (invalidate === 'drop') m.drop(subject);
  else answers.detach();
  m.probe(subject);
  expect(voice.subjects.get(subject)?.reaches).toBe(true);
  met.close();
});

it('uses a restored CPU record before the GPU target answer from after a drop', () => {
  const [subject] = cells(1) as [C];
  const m = mix<C, P>(K, { history: { ms: 1000, tape: createHistory } });
  let selected = true;
  m.sync(0);
  m.cue({ patch: wave, target: () => selected, loop: true });
  const raw = mixerOf(m);
  const voice = raw.cued[0] as Voice<C, unknown>;
  const answers = new Answers<C>(raw as never);
  const met = new Met(raw as never, () => answers);
  const stop = m.onSeek(({ back, frame: at }) => {
    if (back) answers.back(at);
  });
  answers.register([subject]);
  m.sync(100);
  const frame = m.seq;
  expect(m.probe(subject).y).toBeGreaterThan(0);
  answers.install(voice);
  m.sync(200);
  m.drop(subject);
  selected = false;
  answers.install(voice);
  expect(answers.of(voice).reach).toEqual(new Uint32Array([0]));
  m.seek({ frame });
  expect(answers.of(voice).reach).toBeNull();
  stop();
  met.close();
});

it('preserves another subject’s installed answer when a subject is dropped', () => {
  const [a, b] = cells(2) as [C, C];
  const enabled = new Set([a, b]);
  const { m, voice, answers } = setup({ target: (s: C) => enabled.has(s) }, false);
  answers.register([a, b]);
  answers.install(voice);
  enabled.delete(b);
  answers.forget(voice, a);
  expect(voice.asked?.reaches(a)).toBeUndefined();
  expect(voice.asked?.reaches(b)).toBe(true);
  expect(m.probe(b).y).toBe(0);
  expect(voice.subjects.get(b)?.reaches).toBe(true);
});

it('unhooks an installed answer when none of its subjects remain registered', () => {
  const [a, b] = cells(2) as [C, C];
  const { voice, answers } = setup({ target: () => true });
  answers.register([a, b]);
  answers.install(voice);
  answers.register([b]);
  expect(voice.asked?.reaches(a)).toBeUndefined();
  expect(voice.asked?.reaches(b)).toBe(true);
  answers.register([]);
  expect(voice.asked).toBeNull();
});
