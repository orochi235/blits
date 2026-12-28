import {
  type Channel,
  color,
  type Kit,
  kit,
  last,
  type Mix,
  mix,
  mul,
  patch,
  sum,
  vec,
} from '@msb235/blits';
import { createHistory as tape } from '@weasel-js/history';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { channels, drive, Tone } from './audio.js';

type Pose = { detune: number; volume: number; gain: number };

const K = kit<Pose>(channels);

/** A voice that holds these channels at a constant value. */
const hold = (d: Partial<Pose>) =>
  patch<unknown, Pose>(0, () => d, { writes: Object.keys(d) as (keyof Pose)[] });

/**
 * Runs `body` inside an offline context, handing it a mix, a driver on a clock it sets, and `play`,
 * which syncs and writes every 16 ms from `from` to `to` ms. What `body` returns comes back.
 */
async function offline<T>(
  body: (
    m: Mix<unknown, Pose>,
    d: ReturnType<typeof drive<unknown, Pose>>,
    play: (from: number, to: number) => void,
  ) => T,
  kitted = true,
): Promise<T> {
  let out: T | undefined;
  await Tone.Offline(
    () => {
      const m = mix<unknown, Pose>(K);
      let read = 0;
      const d = drive<unknown, Pose>(m, { clock: () => read / 1000, kit: kitted ? K : undefined });
      const play = (from: number, to: number) => {
        for (let f = from; f <= to; f += 16) {
          read = f;
          m.sync(f);
          d.write();
        }
      };
      out = body(m, d, play);
    },
    0.5,
    1,
    48000,
  );
  return out as T;
}

describe('wire', () => {
  it("holds a wired node's parameters at their base with nothing cued", async () => {
    const [detune, volume] = await offline((_m, d, play) => {
      const s = d.wire(new Tone.Oscillator({ detune: 50, volume: -6 }));
      play(0, 160);
      return [s.node.detune.getValueAtTime(0.15), s.node.volume.getValueAtTime(0.15)];
    });
    expect(detune).toBeCloseTo(50, 6);
    expect(volume).toBeCloseTo(-6, 6);
  });

  it('moves detune and volume from the base', async () => {
    const [detune, volume] = await offline((_m, d, play) => {
      const s = d.wire(new Tone.Oscillator({ detune: 50, volume: -6 }));
      s.cue({ patch: hold({ detune: 100, volume: -3 }) });
      play(0, 160);
      return [s.node.detune.getValueAtTime(0.15), s.node.volume.getValueAtTime(0.15)];
    });
    expect(detune).toBeCloseTo(150, 6);
    expect(volume).toBeCloseTo(-9, 6);
  });

  it('scales gain from the base', async () => {
    const gain = await offline((_m, d, play) => {
      const s = d.wire(new Tone.Gain(0.5));
      s.cue({ patch: hold({ gain: 0.5 }) });
      play(0, 160);
      return s.node.gain.getValueAtTime(0.15);
    });
    expect(gain).toBeCloseTo(0.25, 6);
  });

  it('holds the base under a voice at weight 0, and moves off it as the weight rises', async () => {
    const [detune, gain, risen] = await offline((_m, d, play) => {
      const o = d.wire(new Tone.Oscillator({ detune: 50 }));
      const g = d.wire(new Tone.Gain(0.5));
      const h = o.cue({ patch: hold({ detune: 100 }), weight: 0 });
      g.cue({ patch: hold({ gain: 0.5 }), weight: 0 });
      play(0, 160);
      h.weight = 0.5;
      play(176, 300);
      return [
        o.node.detune.getValueAtTime(0.15),
        g.node.gain.getValueAtTime(0.15),
        o.node.detune.getValueAtTime(0.25),
      ];
    });
    expect(detune).toBeCloseTo(50, 6);
    expect(gain).toBeCloseTo(0.5, 6);
    expect(risen).toBeCloseTo(100, 6);
  });

  it("leaves a note's frequency alone", async () => {
    const freq = await offline((_m, d, play) => {
      const s = d.wire(new Tone.Synth());
      s.node.triggerAttack('A4', 0.1);
      play(0, 300);
      return s.node.frequency.getValueAtTime(0.2);
    });
    expect(freq).toBeCloseTo(440, 3);
  });

  it('puts the base back on drop', async () => {
    const [during, after, voices] = await offline((m, d, play) => {
      const s = d.wire(new Tone.Oscillator({ detune: 50 }));
      s.cue({ patch: hold({ detune: 100 }) });
      play(0, 96);
      const during = s.node.detune.getValueAtTime(0.09);
      s.drop();
      play(112, 300);
      return [during, s.node.detune.getValueAtTime(0.25), m.voices().length];
    });
    expect(during).toBeCloseTo(150, 6);
    expect(after).toBeCloseTo(50, 6);
    expect(voices).toBe(0);
  });

  it('drives nothing the kit has no channel for', async () => {
    let detune = Number.NaN;
    await Tone.Offline(
      () => {
        const other = kit<{ other: number }>({ other: sum() });
        const m = mix<unknown, { other: number }>(other);
        const d = drive<unknown, { other: number }>(m, { clock: () => 0, kit: other });
        const s = d.wire(new Tone.Oscillator({ detune: 50 }));
        m.sync(0);
        d.write();
        detune = s.node.detune.getValueAtTime(0.1);
      },
      0.2,
      1,
      48000,
    );
    expect(detune).toBeCloseTo(50, 6);
  });

  it('refuses a driver with no kit, a node wired already, and something not a Tone node', async () => {
    await offline((_m, d) => {
      expect(() => d.wire(new Tone.Oscillator())).toThrow(/needs a kit/);
    }, false);
    await offline((_m, d) => {
      const o = new Tone.Oscillator();
      d.wire(o);
      expect(() => d.wire(o)).toThrow(/already wired/);
      expect(() => d.wire({} as never)).toThrow(/not a Tone node/);
    });
  });

  it('refuses a cue naming its own subjects, and a cue after drop', async () => {
    await offline((_m, d) => {
      const s = d.wire(new Tone.Oscillator());
      expect(() => s.cue({ patch: hold({ detune: 1 }), subjects: ['x'] } as never)).toThrow(
        /names its own subject/,
      );
      s.drop();
      expect(() => s.cue({ patch: hold({ detune: 1 }) })).toThrow(/dropped/);
    });
  });

  it('wires the node again once its sound is dropped', async () => {
    await offline((_m, d) => {
      const o = new Tone.Oscillator();
      d.wire(o).drop();
      expect(() => d.wire(o)).not.toThrow();
    });
  });

  it('wires the node again once its sound is detached, here or by another driver', async () => {
    await offline((m, d) => {
      const o = new Tone.Oscillator();
      d.detach(d.wire(o));
      expect(() => d.wire(o)).not.toThrow();
      const s = d.wire(new Tone.Oscillator());
      d.detach(s);
      const other = drive<unknown, Pose>(m, { clock: () => 0, kit: K });
      expect(() => other.wire(s.node)).not.toThrow();
    });
  });

  it('leaves a node another sound now wires alone when the old sound is dropped', async () => {
    const detune = await offline((_m, d, play) => {
      const o = new Tone.Oscillator({ detune: 50 });
      const old = d.wire(o);
      old.cue({ patch: hold({ detune: 100 }) });
      play(0, 96);
      d.detach(old);
      const now = d.wire(o);
      now.cue({ patch: hold({ detune: 10 }) });
      play(112, 160);
      old.drop();
      play(176, 300);
      return o.detune.getValueAtTime(0.25);
    });
    // The new sound's base is what the old one had reached, 150, and its voice adds 10.
    expect(detune).toBeCloseTo(160, 6);
  });
});

describe('shortcuts and copy', () => {
  it('makes each shortcut class, wired', async () => {
    await offline((_m, d) => {
      expect(d.synth({ oscillator: { type: 'sawtooth' } }).node).toBeInstanceOf(Tone.Synth);
      expect(d.polySynth().node).toBeInstanceOf(Tone.PolySynth);
      expect(d.oscillator({ frequency: 220 }).node).toBeInstanceOf(Tone.Oscillator);
      expect(d.noise({ type: 'pink' }).node).toBeInstanceOf(Tone.Noise);
    });
  });

  it('copies each shortcut class with equal settings', async () => {
    await offline((_m, d) => {
      for (const s of [
        d.synth({ oscillator: { type: 'sawtooth' }, envelope: { attack: 0.3 } }),
        d.polySynth(),
        d.oscillator({ frequency: 220, detune: 30, type: 'square' }),
        d.noise({ type: 'pink', volume: -12 }),
      ]) {
        const c = s.copy();
        expect(c.node).not.toBe(s.node);
        expect(c.node.get()).toEqual(s.node.get());
      }
    });
  });

  it('gives a copy no voices and no link to the original', async () => {
    const [original, copy] = await offline((_m, d, play) => {
      const s = d.oscillator({ detune: 50 });
      const c = s.copy();
      s.cue({ patch: hold({ detune: 100 }) });
      s.node.set({ type: 'square' });
      play(0, 160);
      expect(c.node.type).toBe('sine');
      return [s.node.detune.getValueAtTime(0.15), c.node.detune.getValueAtTime(0.15)];
    });
    expect(original).toBeCloseTo(150, 6);
    expect(copy).toBeCloseTo(50, 6);
  });

  it('copies a PolySynth with its voice class, polyphony, volume and voice settings', async () => {
    await offline((_m, d) => {
      const s = d.polySynth({
        voice: Tone.FMSynth,
        maxPolyphony: 4,
        volume: -9,
        options: { harmonicity: 5, envelope: { attack: 0.4 } },
      });
      const c = s.copy();
      expect(c.node.maxPolyphony).toBe(4);
      expect(c.node.volume.value).toBeCloseTo(-9, 6);
      expect(c.node.get()).toEqual(s.node.get());
      expect((c.node.get() as unknown as { harmonicity: number }).harmonicity).toBe(5);
    });
  });

  it("starts a copy from the original's base, not from what a voice is playing", async () => {
    const copy = await offline((_m, d, play) => {
      const s = d.oscillator({ detune: 50 });
      s.cue({ patch: hold({ detune: 100 }) });
      play(0, 96);
      const c = s.copy();
      play(112, 200);
      return c.node.detune.getValueAtTime(0.19);
    });
    expect(copy).toBeCloseTo(50, 6);
  });
});

describe('a cancelled driver', () => {
  it('refuses to wire', async () => {
    await offline((_m, d) => {
      d.cancel();
      expect(() => d.oscillator()).toThrow(/cancelled/);
    });
  });
});

it('does not restore a superseded base after the newer sound drops', async () => {
  await offline((_m, d) => {
    const node = new Tone.Gain(1);
    const old = d.wire(node);
    d.detach(old);
    node.gain.value = 0.5;
    d.wire(node).drop();
    old.drop();
    expect(node.gain.getValueAtTime(0)).toBeCloseTo(0.5);
  });
});

it('ends a dropped sound’s voices and permits rewiring even if reset throws', async () => {
  await offline((_m, d, play) => {
    const node = new Tone.Gain(1);
    const sound = d.wire(node);
    const voice = sound.cue({ patch: hold({ gain: 0.5 }) });
    play(0, 16);
    vi.spyOn(node.gain, 'setValueAtTime').mockImplementationOnce(() => {
      throw new Error('reset failed');
    });
    expect(() => sound.drop()).toThrow('reset failed');
    expect(voice.state).toBe('done');
    expect(() => d.wire(node)).not.toThrow();
  });
});

it('releases a node when detach throws while holding it', async () => {
  await offline((_m, d) => {
    const node = new Tone.Gain(1);
    const sound = d.wire(node);
    vi.spyOn(node.gain, 'cancelAndHoldAtTime').mockImplementationOnce(() => {
      throw new Error('hold failed');
    });
    expect(() => d.detach(sound)).toThrow('hold failed');
    expect(() => d.wire(node)).not.toThrow();
  });
});

it('copies a PolySynth subclass', async () => {
  await offline((_m, d) => {
    class Poly extends Tone.PolySynth {
      label() {
        return 'subclass';
      }
    }
    const original = d.wire(new Poly({ maxPolyphony: 6 }));
    const copy = original.copy();
    expect(copy.node).toBeInstanceOf(Poly);
    expect(copy.node.label()).toBe('subclass');
    expect(copy.node.maxPolyphony).toBe(6);
  });
});

it('validates the driver before allocating a copy or a shortcut node', async () => {
  await offline((_m, d) => {
    let constructions = 0;
    class Counted extends Tone.Gain<'gain'> {
      constructor(options?: { gain?: number; units?: 'gain' }) {
        super(options);
        constructions++;
      }
    }
    const s = d.wire(new Counted());
    d.cancel();
    expect(() => s.copy()).toThrow(/cancelled/);
    expect(constructions).toBe(1);
  });
  await offline((_m, d) => {
    expect(() => d.oscillator({ type: 'invalid' } as never)).toThrow(/needs a kit/);
  }, false);
});

it("refuses at compile time to make a sound for a mix whose subject type can't hold one", () => {
  // Never called: tsc checks these lines, so a @ts-expect-error that stops failing breaks the build.
  const typed = () => {
    const spots = drive(mix<{ id: string }, Pose>(K));
    // @ts-expect-error a mix of `{ id: string }` subjects can't hold a Sound
    spots.synth();
    // @ts-expect-error nor one wired by hand
    spots.wire(new Tone.Gain());
    const sounds = drive(mix<unknown, Pose>(K));
    sounds.synth();
  };
  expect(typed).toBeTypeOf('function');
});

it('copies a custom constructor through its supplied recipe on the original context', async () => {
  await offline((_m, d) => {
    class Bus extends Tone.Gain<'gain'> {
      readonly label: string;
      constructor(label: string, context: ReturnType<typeof Tone.getContext>) {
        super({ gain: 0.5, context });
        this.label = label.trim();
      }
    }
    const context = Tone.getContext();
    const original = d.wire(new Bus(' main ', context), {
      copy: (source) => new Bus(source.label, source.context),
    });
    const copied = original.copy();
    expect(copied.node.label).toBe('main');
    expect(copied.node.context).toBe(context);
    expect(copied.node.gain.value).toBeCloseTo(0.5);
  });
});

it('copies a loaded player with its sample data', async () => {
  await offline((_m, d) => {
    const context = Tone.getContext();
    const data = context.createBuffer(1, 8, 48000);
    data.getChannelData(0).set([0, 0.25, 0.5, 0.75, 1]);
    const source = d.wire(new Tone.Player({ url: data, context, reverse: true }));
    const copied = source.copy().node;
    expect(copied.context).toBe(context);
    expect(copied.loaded).toBe(true);
    expect(copied.buffer.get()?.getChannelData(0)).toEqual(
      source.node.buffer.get()?.getChannelData(0),
    );
    expect(copied.buffer.get()).not.toBe(source.node.buffer.get());
  });
});

it('drives a parameter whose channel is a non-enumerable property of the kit', async () => {
  await offline((_m, _d) => {
    const hidden = kit<Pose>(
      Object.defineProperty({ volume: sum(), gain: mul() }, 'detune', {
        value: sum(),
      }) as Kit<Pose>,
    );
    const m = mix<unknown, Pose>(hidden);
    const d = drive<unknown, Pose>(m, { clock: () => 0, kit: hidden });
    const s = d.wire(new Tone.Oscillator({ detune: 50 }));
    s.cue({ patch: hold({ detune: 100 }) });
    m.sync(0);
    d.write();
    expect(s.node.detune.getValueAtTime(0.1)).toBeCloseTo(150, 6);
  });
});

it.each([
  ['a vec', vec(2, mul())],
  ['a replacing vec', vec(2, last<number>())],
  ['a replacing color', color(last())],
])('leaves a parameter whose channel is %s to its host', async (_, gain) => {
  await offline(() => {
    const lists = kit<{ gain?: number[] }>({ gain: gain as Channel<number[]> } as never);
    const m = mix<unknown, { gain?: number[] }>(lists);
    const d = drive<unknown, { gain?: number[] }>(m, { clock: () => 0, kit: lists });
    const node = new Tone.Gain(0.5);
    node.gain.setValueAtTime(0.25, 0.1);
    d.wire(node);
    m.sync(0);
    d.write();
    expect(node.gain.getValueAtTime(0.2)).toBeCloseTo(0.25, 6);
    const other = drive(mix<unknown, Pose>(K), { clock: () => 0 });
    expect(() => other.attach({}, { gain: node.gain })).not.toThrow();
  });
});

it.each([
  ['resting at null', { ...last<number | null>(), rest: null, scale: (v: number | null) => v }],
  ['with no rest', last<number>()],
])('drives a parameter through a replacing channel %s', async (_, gain) => {
  await offline(() => {
    const one = kit<{ gain?: number }>({ gain: gain as Channel<number> } as never);
    const m = mix<unknown, { gain?: number }>(one);
    const d = drive<unknown, { gain?: number }>(m, { clock: () => 0, kit: one });
    const s = d.wire(new Tone.Gain(0.5));
    s.cue({
      patch: patch<unknown, { gain?: number }>(0, () => ({ gain: 0.25 }), { writes: ['gain'] }),
    });
    m.sync(0);
    d.write();
    expect(s.node.gain.getValueAtTime(0.1)).toBeCloseTo(0.25, 6);
  });
});

it('refuses a drop inside a patch whole, and takes one after the read', async () => {
  await offline((m, d, play) => {
    const s = d.wire(new Tone.Gain(1));
    let refused: unknown;
    const voice = s.cue({
      patch: patch(
        0,
        () => {
          if (refused === undefined)
            try {
              s.drop();
            } catch (error) {
              refused = error;
            }
          return { gain: 0.5 };
        },
        { writes: ['gain'] },
      ),
    });
    play(0, 32);
    expect(String(refused)).toMatch(/inside a patch/);
    expect(voice.state).not.toBe('done');
    expect(s.node.gain.getValueAtTime(0.1)).toBeCloseTo(0.5, 6);
    s.drop();
    expect(voice.state).toBe('done');
    expect(m.voices()).toEqual([]);
    expect(s.node.gain.getValueAtTime(0.1)).toBeCloseTo(1, 6);
  });
});

it('unwires the node when the mix fails to drop the subject', async () => {
  await offline((m, d) => {
    const s = d.wire(new Tone.Gain(1));
    vi.spyOn(m, 'drop').mockImplementationOnce(() => {
      throw new Error('off its transport');
    });
    expect(() => s.drop()).toThrow('off its transport');
    expect(() => d.wire(s.node)).not.toThrow();
  });
});

it('ends the voices a seek brought back when the tape plays the drop again', async () => {
  await offline(() => {
    const m = mix<unknown, Pose>(K, { history: { ms: 1000, tape } });
    const d = drive<unknown, Pose>(m, { clock: () => 0, kit: K });
    m.sync(0);
    const s = d.wire(new Tone.Gain(1));
    s.cue({ patch: hold({ gain: 0.5 }) });
    m.sync(50);
    m.call('drop', () => s.drop());
    m.sync(100);
    expect(m.voices()).toHaveLength(0);
    m.seek(20);
    expect(m.voices()).toHaveLength(1);
    // Another sound has the node by the time the drop plays again, and keeps its parameters.
    s.node.gain.value = 0.7;
    d.wire(s.node);
    m.sync(200);
    expect(m.voices()).toHaveLength(0);
    expect(s.node.gain.getValueAtTime(0.1)).toBeCloseTo(0.7, 6);
  });
});

describe('a copy of a player still loading', () => {
  const before = Tone.getContext();
  beforeAll(() => {
    Tone.setContext(new Tone.OfflineContext(1, 0.1, 48000));
  });
  afterAll(() => {
    Tone.setContext(before);
  });

  /** A player whose load ends when `finish` is called, with samples 0, 0.25, 0.5, and 0.75. */
  const loading = (options: { reverse?: boolean; onload?: () => void } = {}) => {
    const context = Tone.getContext();
    const data = context.createBuffer(1, 4, 48000);
    data.getChannelData(0).set([0, 0.25, 0.5, 0.75]);
    let finish = (_data: ToneAudioBufferLike) => {};
    let fail = (_error: Error) => {};
    const load = vi.spyOn(Tone.ToneAudioBuffer, 'load').mockImplementation(
      () =>
        new Promise((resolve, reject) => {
          finish = resolve as typeof finish;
          fail = reject;
        }),
    );
    const node = new Tone.Player({ url: 'late.wav', context, ...options });
    load.mockRestore();
    const settle = () => new Promise((resolve) => setTimeout(resolve, 0));
    return {
      node,
      finish: () => {
        finish(data);
        return settle();
      },
      fail: () => {
        fail(new Error('no such file'));
        return settle();
      },
    };
  };
  type ToneAudioBufferLike = ReturnType<ReturnType<typeof Tone.getContext>['createBuffer']>;
  const samples = (node: { buffer: { get(): ToneAudioBufferLike | undefined } }) => [
    ...(node.buffer.get()?.getChannelData(0) ?? []),
  ];
  const wired = () => {
    const m = mix<unknown, Pose>(K);
    return drive<unknown, Pose>(m, { clock: () => 0, kit: K });
  };

  it.each([false, true])('gets the sample when the load ends, with reverse %s', async (reverse) => {
    const onload = vi.fn();
    const { node, finish } = loading({ reverse, onload });
    const source = wired().wire(node);
    const one = source.copy();
    const two = source.copy();
    const chained = one.copy();
    expect(one.node.loaded).toBe(false);
    await finish();
    expect(onload).toHaveBeenCalledTimes(1);
    const played = reverse ? [0.75, 0.5, 0.25, 0] : [0, 0.25, 0.5, 0.75];
    for (const { node } of [source, one, two, chained]) expect(samples(node)).toEqual(played);
    expect(one.node.buffer.get()).not.toBe(node.buffer.get());
  });

  it('stays empty once disposed, and keeps a sample of its own', async () => {
    const { node, finish } = loading();
    const source = wired().wire(node);
    const gone = source.copy();
    const own = source.copy();
    const last = source.copy();
    gone.node.dispose();
    const mine = Tone.getContext().createBuffer(1, 1, 48000);
    own.node.buffer.set(mine);
    await finish();
    expect(gone.node.buffer.get()).toBeUndefined();
    expect(own.node.buffer.get()).toBe(mine);
    expect(samples(last.node)).toHaveLength(4);
  });

  it('gets the sample a later load brings where the first one fails', async () => {
    const { node, fail } = loading();
    const copy = wired().wire(node).copy();
    await fail();
    expect(copy.node.loaded).toBe(false);
    const data = Tone.getContext().createBuffer(1, 2, 48000);
    const load = vi.spyOn(Tone.ToneAudioBuffer, 'load').mockResolvedValue(data as never);
    await node.load('again.wav');
    load.mockRestore();
    expect(copy.node.loaded).toBe(true);
  });
});
