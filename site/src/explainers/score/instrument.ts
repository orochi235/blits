import type { AudioEngine, NoiseOptions, NoteOptions } from '@weasel-js/audio';
import type { Note } from './song';

export type Voice = ReturnType<AudioEngine['playNote']>;

/** A sung "ah": detuned saws through a soft low-pass filter, swelling in and out. */
const AH: Omit<NoteOptions, 'pitch'> = {
  wave: 'sawtooth',
  filter: { type: 'lowpass', frequency: 1600, Q: 1.2 },
  envelope: { attack: 70, decay: 200, sustain: 0.75, release: 450 },
  bus: 'choir',
};

/** Who sings the chorus: a choir on "ah", or dogs barking each note at its pitch. */
export type Singers = 'choir' | 'dogs';

/** One bark at `midi`: a buzzy body dropping onto the pitch through a snapping filter, and a breath of noise on the onset. */
function bark(
  midi: number,
  at: number,
  gain: number,
  pan: number,
  note: (o: NoteOptions) => Voice,
  noise: (o: NoiseOptions) => Voice,
): Voice[] {
  return [
    note({
      pitch: { midi: midi + 3 },
      glide: { to: { midi }, ms: 50 },
      wave: [1, 0.7, 0.5, 0.35, 0.2, 0.1],
      filter: {
        type: 'bandpass',
        frequency: 700,
        Q: 2.5,
        amount: 1400,
        envelope: { attack: 3, decay: 90, sustain: 0.1, release: 60 },
      },
      envelope: { attack: 4, decay: 110, sustain: 0.15, release: 70 },
      duration: 120,
      gain,
      pan,
      when: at,
      bus: 'choir',
    }),
    noise({
      noise: 'pink',
      filter: { type: 'bandpass', frequency: 1500, Q: 1 },
      envelope: { attack: 2, decay: 40, sustain: 0, release: 30 },
      duration: 40,
      gain: gain * 0.6,
      pan,
      when: at,
      bus: 'choir',
    }),
  ];
}

/**
 * A howl at `midi` for `ms`: scooping up onto the pitch, its vowel closing from "ah" to "oo", in two
 * voices a few cents apart so it wavers.
 */
function howl(
  midi: number,
  at: number,
  ms: number,
  gain: number,
  pan: number,
  note: (o: NoteOptions) => Voice,
): Voice[] {
  return [-8, 8].map((detune) =>
    note({
      pitch: { midi: midi - 5 },
      glide: { to: { midi }, ms: 250 },
      detune,
      wave: [1, 0.35, 0.15, 0.05],
      filter: {
        type: 'lowpass',
        frequency: 700,
        Q: 3,
        amount: 1600,
        envelope: { attack: 60, decay: Math.max(200, ms * 0.6), sustain: 0, release: 200 },
      },
      envelope: { attack: 140, decay: 300, sustain: 0.75, release: 450 },
      duration: Math.max(150, ms),
      gain: gain / 2,
      pan,
      when: at,
      bus: 'choir',
    }),
  );
}

/** The voices one hit is sounded by: a click, a chord on the organ, or the tune in a detuned pair with its harmony. */
export function sing(
  e: AudioEngine,
  n: Note,
  when: number,
  sounding: Set<Voice>,
  singers: Singers,
  quiet: () => void,
): Voice[] {
  const ms = Math.max(60, n.ms * 0.92);
  // A voice can be dropped as it is launched, before there is a handle to forget.
  const keep =
    <O extends { onDone?: () => void; onDrop?: (reason: never) => void }>(
      launch: (o: O) => Voice,
    ) =>
    (o: O): Voice => {
      let v: Voice | undefined;
      let ended = false;
      const end = () => {
        ended = true;
        if (v && sounding.delete(v) && sounding.size === 0) quiet();
      };
      v = launch({ ...o, onDone: end, onDrop: end });
      if (!ended) sounding.add(v);
      return v;
    };
  const play = keep<NoteOptions>((o) => e.playNote(o));
  const hiss = keep<NoiseOptions>((o) => e.playNoise(o));
  const [tune = 60, ...rest] = n.midi;
  if (n.part === 'count') {
    return [
      play({
        pitch: { midi: tune },
        wave: 'triangle',
        duration: 40,
        gain: 0.25,
        when,
        bus: 'choir',
        envelope: { attack: 1, decay: 60, sustain: 0, release: 40 },
      }),
    ];
  }
  if (n.part === 'chords') {
    // A soft organ under the singing: the root low, the triad above it, slow to swell.
    return n.midi.map((midi, i) =>
      play({
        pitch: { midi },
        wave: [1, 0.4, 0.2, 0.1],
        gain: i === 0 ? 0.12 : 0.07,
        pan: [0, -0.35, 0.35, 0][i] ?? 0,
        duration: ms,
        when,
        bus: 'choir',
        envelope: { attack: 160, decay: 300, sustain: 0.8, release: 600 },
      }),
    );
  }
  if (n.part === 'chorus' && singers === 'dogs') {
    // A note held a beat and a half or longer is barked, then howled to its end.
    const held = n.beats >= 1.5;
    return n.midi.flatMap((midi, i) => {
      const pan = i === 0 ? -0.25 : 0.35;
      const gain = i === 0 ? 0.3 : 0.22;
      const woof = bark(midi, when, gain, pan, play, hiss);
      return held ? [...woof, ...howl(midi, when + 80, n.ms - 80, gain * 0.8, pan, play)] : woof;
    });
  }
  const parts = [
    { midi: tune, detune: -6, pan: -0.3, gain: 0.2 },
    { midi: tune, detune: 6, pan: 0.3, gain: 0.2 },
    ...rest.map((midi, i) => ({ midi, detune: i % 2 === 0 ? -4 : 4, pan: 0.4, gain: 0.16 })),
  ];
  return parts.map(({ midi, ...p }) => play({ ...AH, ...p, pitch: { midi }, duration: ms, when }));
}
