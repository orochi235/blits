import { createHistory as tape } from '@weasel-js/history';
import { describe, expect, it } from 'vitest';
import type { Mixer } from '../src/engine/mix/mixer.js';
import type { Voice } from '../src/engine/voice/voice.js';
import { Answers } from '../src/gpu/answers.js';
import { gpu, gpuOf, mixerOf } from '../src/gpu/engine.js';
import { Met } from '../src/gpu/met.js';
import { Reads } from '../src/gpu/reads.js';
import { keys, type MixOptions, mix, patch, type VoiceSpec } from '../src/index.js';
import type { Signal } from '../src/types.js';
import { fakeDevice } from './gpu-device.js';
import { type C, K, type P, wave } from './gpu-fixtures.js';

const FOUR: C[] = [{ x: 0 }, { x: 1 }, { x: 2 }, { x: 3 }];

/**
 * One mix, cued at `at` with a voice whose weight signal notes the `dt` it was handed, read each
 * frame both ways: every subject probed on the CPU, and every subject read by a `Reads`, as the gpu
 * engine's fold reads them. `frame` answers the dt each subject got from each, in `FOUR` order.
 */
function both(opts: MixOptions, spec: Partial<VoiceSpec<C, P>> = {}, at = 0) {
  const m = mix<C, P>(K, opts);
  m.sync(0);
  if (at > 0) m.sync(at);
  let side: 'cpu' | 'gpu' = 'cpu';
  const seen = { cpu: new Map<number, number>(), gpu: new Map<number, number>() };
  const weight: Signal<C> = (c, s) => {
    seen[side].set(c.x, s.dt);
    return 1;
  };
  const h = m.cue({ patch: wave, loop: true, subjects: FOUR, weight, ...spec } as VoiceSpec<C, P>);
  const mixer = mixerOf(m) as unknown as Mixer<C, unknown>;
  const answers = new Answers<C>(mixer);
  answers.register(FOUR);
  const voice = mixer.cued.find((v) => v.holding === null) as Voice<C, unknown>;
  const reads = new Reads<C>();
  const met = new Met(
    mixer,
    () => answers,
    (row) => reads.drop(FOUR[row] as C, row, mixer),
  );
  mixer.gpuBack = (at, seq) => {
    answers.back(seq);
    met.back(seq);
    reads.back(mixer, at, seq, answers);
  };
  let list = FOUR;
  const frame = (read = true, probe = read) => {
    seen.cpu.clear();
    seen.gpu.clear();
    side = 'cpu';
    if (probe) for (const c of FOUR) m.probe(c);
    if (!read) {
      reads.read(mixer, [], list, answers);
      reads.commit([], mixer, answers);
      return null;
    }
    side = 'gpu';
    const voices = mixer.cued.includes(voice) ? [voice] : [];
    reads.read(mixer, voices, list, answers);
    reads.commit(voices, mixer, answers);
    return {
      cpu: FOUR.map((c) => seen.cpu.get(c.x) ?? null),
      gpu: FOUR.map((c) => seen.gpu.get(c.x) ?? null),
    };
  };
  /** Registers `next` in place of the subjects registered, as `GpuSide.subjects` does. */
  const relist = (next: C[]) => {
    reads.relist(list, next);
    list = next;
    answers.register(next);
  };
  return { m, h, frame, relist, reads, voice };
}

/** Each frame's dt on both engines, each subject's the same. */
function agree(frames: ({ cpu: (number | null)[]; gpu: (number | null)[] } | null)[]) {
  const shown = frames.filter((f) => f !== null);
  expect(shown.map((f) => f.gpu)).toEqual(shown.map((f) => f.cpu));
}

describe.each([true, false])('a gpu read hands its signal the CPU dt, lanes %s', (lanes) => {
  it('per subject, each counting from its own last read', () => {
    const { m, frame } = both({ lanes }, { stagger: (c: C) => c.x * 20 });
    const frames = [10, 26, 42, 58, 74, 90].map((t) => {
      m.sync(t);
      return frame();
    });
    agree(frames);
    // Staggered, the subjects first show in different frames, so their dts part.
    expect(new Set(frames[2]?.cpu).size).toBeGreaterThan(1);
  });

  it("first counting from a subject's since, where its delay runs out", () => {
    const { m, frame } = both({ lanes }, { stagger: (c: C) => c.x * 20 });
    const frames = [10, 26, 42, 58, 74].map((t) => {
      m.sync(t);
      return frame();
    });
    agree(frames);
    expect(frames.map((f) => f?.cpu)).toEqual([
      [10, null, null, null],
      [16, 6, null, null],
      [16, 16, 2, null],
      [16, 16, 16, null],
      [16, 16, 16, 14],
    ]);
  });

  it("first counting from a voice's start ahead", () => {
    const { m, frame } = both({ lanes }, { start: 40 });
    const frames = [10, 26, 42, 58].map((t) => {
      m.sync(t);
      return frame();
    });
    agree(frames);
    expect(frames[2]?.cpu).toEqual([2, 2, 2, 2]);
  });

  it("first counting from a subject's since after a seek back before it", () => {
    const { m, frame } = both(
      { lanes, history: { ms: 5000, tape } },
      { stagger: (c: C) => c.x * 20 },
    );
    const frames = [10, 26, 42].map((t) => {
      m.sync(t);
      return frame();
    });
    m.seek(15);
    frames.push(frame());
    for (const host of [58, 74]) {
      m.sync(host);
      frames.push(frame());
    }
    agree(frames);
    expect(frames.at(-1)?.cpu).toEqual([16, 16, 7, null]);
  });

  it('from its first read for a subject frozen before its since, across a seek back', () => {
    const { m, frame } = both(
      { lanes, history: { ms: 5000, tape } },
      { stagger: (c: C) => c.x * 20, freeze: 'before' },
    );
    const frames = [10, 26, 42].map((t) => {
      m.sync(t);
      return frame();
    });
    m.seek(15);
    frames.push(frame());
    for (const host of [58, 74]) {
      m.sync(host);
      frames.push(frame());
    }
    agree(frames);
    expect(frames[0]?.cpu).toEqual([10, 0, 0, 0]);
  });

  it('across a frame where the voice was not read', () => {
    const { m, frame } = both({ lanes });
    const frames = [16, 32, 48, 64].map((t) => {
      m.sync(t);
      return frame(t !== 32);
    });
    agree(frames);
    expect(frames[2]?.cpu[0]).toBe(32);
  });

  it('resumes from a CPU probe while the channel was unavailable on the GPU', () => {
    const { m, frame } = both({ lanes });
    m.sync(16);
    frame();
    m.sync(32);
    frame(false, true);
    m.sync(48);
    const got = frame();
    expect(got?.gpu).toEqual([16, 16, 16, 16]);
    expect(got?.gpu).toEqual(got?.cpu);
  });

  it('forgets only the dropped subject’s timing through re-registration', () => {
    const { m, frame, relist } = both({ lanes });
    m.sync(900);
    frame();
    m.drop(FOUR[1] as C);
    relist([...FOUR].reverse());
    m.sync(950);
    const got = frame();
    expect(got?.gpu).toEqual([50, 950, 50, 50]);
    expect(got?.gpu).toEqual(got?.cpu);
  });

  it('releases every weight record when the registered list is emptied', () => {
    const { m, frame, relist, reads, voice } = both({ lanes });
    m.sync(50);
    frame();
    expect(reads.sample(voice, 0)).toBeDefined();
    relist([]);
    expect(reads.sample(voice, 0)).toBeUndefined();
  });

  it('counts the first read from the future origin during a backward fade', () => {
    const { m, frame, voice } = both({ lanes }, { stagger: (c: C) => c.x * 20 });
    m.sync(10);
    voice.out = { from: 1, at: 10, over: 100, rest: false, back: true };
    const got = frame();
    expect(got?.gpu).toEqual([10, -10, -30, -50]);
    expect(got?.gpu).toEqual(got?.cpu);
  });

  it('across a touch and a voice seek, which keep its last read', () => {
    const { m, h, frame } = both({ lanes });
    m.sync(16);
    const frames = [frame()];
    m.sync(32);
    m.touch();
    frames.push(frame());
    m.sync(48);
    h.seek(500);
    frames.push(frame());
    agree(frames);
    expect(frames[2]?.cpu[0]).toBe(16);
  });

  it.each([
    ['staggered', { stagger: (c: C) => c.x * 20 }],
    ['not staggered', {}],
  ])('across its subjects registered again in another order, %s', (_, spec) => {
    const { m, frame, relist } = both({ lanes }, spec);
    m.sync(16);
    const frames = [frame()];
    relist([...FOUR].reverse());
    for (const t of [32, 48]) {
      m.sync(t);
      frames.push(frame());
    }
    agree(frames);
  });

  it('across a mix seek back and forward', () => {
    const { m, frame } = both({ lanes, history: { ms: 5000, tape } });
    const frames = [16, 32, 48, 64].map((t) => {
      m.sync(t);
      return frame();
    });
    // The host's clock runs on: each sync after a seek plays on from where it landed.
    let host = 64;
    for (const to of [40, 20, 56, 8, 200]) {
      m.seek(to);
      frames.push(frame());
      host += 16;
      m.sync(host);
      frames.push(frame());
    }
    agree(frames);
  });

  it('across a seek back to before its cue', () => {
    const { m, frame } = both({ lanes, history: { ms: 5000, tape } }, {}, 20);
    const frames = [36, 52].map((t) => {
      m.sync(t);
      return frame();
    });
    m.seek(10);
    frames.push(frame());
    for (const host of [100, 116]) {
      m.sync(host);
      frames.push(frame());
    }
    agree(frames);
  });
});

it('restores pre-drop timing when seeking back across a registered subject drop', () => {
  const { m, frame } = both({ history: { ms: 500, tape } });
  m.sync(20);
  frame(true, false);
  m.sync(40);
  frame(true, false);
  m.sync(50);
  m.drop(FOUR[0] as C);
  m.sync(60);
  expect(frame(true, false)?.gpu[0]).toBe(60);
  m.seek(45);
  expect(frame(true, false)?.gpu[0]).toBe(25);
});

it('keeps the first drop snapshot when a GPU subject is reused within a frame', () => {
  const { m, frame, reads, voice } = both({ history: { ms: 500, tape } });
  const cell = FOUR[0] as C;
  m.sync(20);
  frame(true, false);
  m.sync(40);
  frame(true, false);
  m.sync(50);
  for (let i = 0; i < 5; i++) {
    m.drop(cell);
    frame(true, false);
  }
  // biome-ignore lint/complexity/useLiteralKeys: Inspect the private retention state.
  expect(reads['drops'].get(voice)?.get(cell)).toHaveLength(1);
  m.seek(45);
  expect(frame(true, false)?.gpu[0]).toBe(25);
});

it('compacts GPU drops across expired frames while the clock is paused', () => {
  const { m, frame, reads, voice } = both({ history: { ms: 50, tape } });
  const cell = FOUR[0] as C;
  m.sync(20);
  frame(true, false);
  m.sync(40);
  frame(true, false);
  m.sync(50);
  m.rate = 0;
  for (let i = 1; i <= 200; i++) {
    m.sync(50 + i * 10);
    m.drop(cell);
    frame(true, false);
  }
  // biome-ignore lint/complexity/useLiteralKeys: Inspect the private retention state.
  expect(reads['drops'].get(voice)?.get(cell)?.length).toBeLessThan(64);
  m.seek(45);
  expect(frame(true, false)?.gpu[0]).toBe(25);
});

it('keeps a more recent GPU clock across a seek back', () => {
  const { m, frame } = both({ lanes: false, history: { ms: 500, tape } });
  m.sync(20);
  frame();
  for (const t of [60, 100]) {
    m.sync(t);
    frame(true, false);
  }
  m.seek(75);
  expect(frame(true, false)?.gpu).toEqual([15, 15, 15, 15]);
});

it('recounts a future stagger when the voice turns backward in the same frame', () => {
  const { m, h, voice, frame } = both({ lanes: false }, { stagger: (c: C) => c.x * 20 });
  m.sync(10);
  voice.out = { from: 1, at: 10, over: 100, rest: false, back: true };
  expect(frame(true, false)?.gpu).toEqual([10, -10, -30, -50]);
  h.rate = -1;
  expect(frame(true, false)?.gpu).toEqual([10, 0, 0, 0]);
});

it('imports the CPU clock of a subject added to an active GPU voice', () => {
  const { m, frame, relist } = both({});
  const [a, b] = FOUR as [C, C];
  relist([a]);
  m.sync(60);
  frame(true, false);
  m.sync(80);
  m.probe(b);
  relist([a, b]);
  m.sync(100);
  expect(frame(true, false)?.gpu.slice(0, 2)).toEqual([40, 20]);
});

it.each(['playing', 'newer GPU step', 'newer CPU step'] as const)(
  'keeps the latest CPU or GPU sample clock: %s',
  async (clock) => {
    const d = fakeDevice();
    const m = mix<C, P>(K, { engine: gpu(d), lanes: false, history: { ms: 1000, tape } });
    const side = gpuOf(m);
    const cell = FOUR[0] as C;
    let dt = Number.NaN;
    m.sync(0);
    m.cue({
      patch: wave,
      loop: true,
      weight: (_cell, s) => {
        dt = s.dt;
        return 1;
      },
    });
    side.subjects([cell], () => ({}));
    m.sync(20);
    m.probe(cell);
    side.channel('y');
    await side.ready;
    for (const t of [40, 60]) {
      m.sync(t);
      expect(side.channel('y')).not.toBeNull();
    }
    if (clock === 'newer CPU step') {
      m.sync(70);
      m.probe(cell);
    }
    m.sync(80);
    if (clock === 'newer CPU step') m.probe(cell);
    if (clock === 'newer GPU step') expect(side.channel('y')).not.toBeNull();
    if (clock !== 'playing') m.seek(75);
    m.cue({ patch: patch<C, P>(1000, () => ({ y: 0 }), { writes: ['y'] }) });
    expect(side.channel('y')).toBeNull();
    m.probe(cell);
    expect(dt).toBe({ playing: 20, 'newer GPU step': 15, 'newer CPU step': 5 }[clock]);
    m.close();
  },
);

it('releases retired weights before an equally sized replacement commits', () => {
  const { m, h, frame, reads, voice } = both({});
  m.sync(20);
  frame(true, false);
  const mixer = mixerOf(m) as unknown as Mixer<C, unknown>;
  h.fade({ over: 0 });
  m.sync(40);
  m.cue({ patch: wave, loop: true, weight: () => 1 });
  const answers = new Answers(mixer);
  answers.register(FOUR);
  reads.read(mixer, mixer.cued, FOUR, answers);
  expect(reads.sample(voice, 0)).toBeUndefined();
  m.close();
});

it.each(['seek', 'wake', 'seek again'] as const)(
  'restores the sampled GPU clock for a %s listener',
  async (event) => {
    const d = fakeDevice();
    const m = mix<C, P>(K, { engine: gpu(d), history: { ms: 1000, tape }, grid: 100 });
    const side = gpuOf(m);
    let dt = Number.NaN;
    side.subjects([FOUR[0] as C], () => ({}));
    m.sync(0);
    m.cue({
      patch: wave,
      loop: true,
      weight: (_cell, s) => {
        dt = s.dt;
        return 1;
      },
    });
    side.channel('y');
    await side.ready;
    for (const t of [100, 200, 300, 400]) {
      m.sync(t);
      if (t >= 300) expect(side.channel('y')).not.toBeNull();
    }
    let soughtDt = Number.NaN;
    const read = () => {
      side.channel('y');
      soughtDt = dt;
    };
    if (event === 'wake') m.onWake(read);
    else
      mixerOf(m).transport.onSeek((s) => {
        if (!s.back) return;
        if (event === 'seek again') m.seek(350);
        read();
      });
    m.seek(250);
    expect(soughtDt).toBe(event === 'seek again' ? 100 : 0);
    if (event !== 'seek again') {
      m.sync(450);
      side.channel('y');
      expect(dt).toBe(100);
    }
  },
);

it('counts from since when seeking between a drop and the next GPU read', () => {
  const { m, frame } = both(
    { lanes: false, history: { ms: 500, tape } },
    {
      stagger: (c) => c.x * 5,
    },
  );
  for (const at of [20, 40]) {
    m.sync(at);
    frame(true, false);
  }
  m.sync(50);
  m.drop(FOUR[1] as C);
  m.sync(55);
  for (const at of [60, 70]) {
    m.sync(at);
    frame(true, false);
  }
  m.seek(55);
  expect(frame(true, false)?.gpu[1]).toBe(50);
});

it('resumes GPU weight from the last lane sample each subject actually read', () => {
  const { m, frame } = both(
    { lanes: true },
    {
      patch: keys<C, P>(1000, [{ at: 0, delta: { y: 1 } }]),
    },
  );
  m.sync(20);
  m.pull(FOUR, { y: new Float64Array(FOUR.length) });
  m.sync(30);
  m.probe(FOUR[1] as C);
  m.sync(40);
  expect(frame(true, false)?.gpu.slice(0, 2)).toEqual([20, 10]);
});

it('keeps the first post-drop CPU probe fresh when sought before it', () => {
  let dt = Number.NaN;
  const { m, frame } = both(
    { lanes: false, history: { ms: 500, tape } },
    {
      stagger: (c) => c.x * 5,
      weight: (c, s) => {
        if (c.x === 1) dt = s.dt;
        return 1;
      },
    },
  );
  for (const at of [20, 40]) {
    m.sync(at);
    frame(false, true);
  }
  m.sync(50);
  m.drop(FOUR[1] as C);
  m.sync(55);
  for (const at of [60, 70]) {
    m.sync(at);
    frame(false, true);
  }
  m.seek(55);
  m.probe(FOUR[1] as C);
  expect(dt).toBe(50);
});

it('restores clocks on seek before asking a newly registered subject for stagger', async () => {
  const d = fakeDevice();
  const a = FOUR[0] as C;
  const b = FOUR[1] as C;
  const m = mix<C, P>(K, { history: { ms: 500, tape }, engine: gpu(d) });
  const side = gpuOf(m);
  let asked = 0;
  m.sync(0);
  m.cue({
    patch: wave,
    loop: true,
    stagger: (c) => {
      if (c === b) asked++;
      return c.x;
    },
  });
  side.subjects([a], () => ({}));
  side.channel('y');
  await side.ready;
  for (const t of [20, 40]) {
    m.sync(t);
    expect(side.channel('y')).not.toBeNull();
  }
  side.subjects([a, b], () => ({}));
  m.seek(25);
  expect(asked).toBe(0);
  expect(side.channel('y')).not.toBeNull();
  expect(asked).toBe(1);
  m.close();
});

it('keeps a twice-dropped GPU subject fresh until its next frame with a fold', () => {
  const { m, frame, reads, voice } = both({ history: { ms: 500, tape } });
  const cell = FOUR[0] as C;
  m.sync(20);
  frame(true, false);
  m.sync(40);
  reads.drop(cell, 0, mixerOf(m) as unknown as Mixer<C, unknown>);
  frame(true, false);
  reads.drop(cell, 0, mixerOf(m) as unknown as Mixer<C, unknown>);
  // biome-ignore lint/complexity/useLiteralKeys: Inspect the latest reuse stamp.
  expect(reads['drops'].get(voice)?.get(cell)?.at(-1)?.resumed).toBe(Infinity);
  m.sync(60);
  frame(true, false);
  m.seek(50);
  expect(frame(true, false)?.gpu[0]).toBe(50);
});
