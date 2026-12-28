import type { AudioEngine, Envelope, NoiseOptions, NoteOptions } from '@weasel-js/audio';
import type { Note } from './song';

export type Voice = ReturnType<AudioEngine['playNote']>;

/** A sung "ah": detuned saws through a soft low-pass filter, swelling in and out. */
const AH: Omit<NoteOptions, 'pitch'> = {
  wave: 'sawtooth',
  filter: { type: 'lowpass', frequency: 1600, Q: 1.2 },
  bus: 'choir',
};
const AH_ENVELOPE: Envelope = { attack: 70, decay: 200, sustain: 0.75, release: 450 };
/** The chords' soft organ, slow to swell. */
const ORGAN_ENVELOPE: Envelope = { attack: 160, decay: 300, sustain: 0.8, release: 600 };

/** Who sings the chorus: a choir on "ah", or dogs barking each note at its pitch. */
export type Singers = 'choir' | 'dogs';

/** One bark at `midi`: a buzzy body dropping onto the pitch through a snapping filter, and a breath of noise on the onset. */
function bark(
  midi: number,
  span: Span,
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
      ...struck(120, { attack: 4, decay: 110, sustain: 0.15, release: 70 }, span),
      gain,
      pan,
      when: span.when,
      bus: 'choir',
    }),
    noise({
      noise: 'pink',
      filter: { type: 'bandpass', frequency: 1500, Q: 1 },
      ...struck(40, { attack: 2, decay: 40, sustain: 0, release: 30 }, span),
      gain: gain * 0.6,
      pan,
      when: span.when,
      bus: 'choir',
    }),
  ];
}

/** How long after a held note's bark its howl comes in, in ms. */
const HOWL_AT = 80;

/**
 * A howl at `midi` for `ms`: scooping up onto the pitch, its vowel closing from "ah" to "oo", in two
 * voices a few cents apart so it wavers.
 */
function howl(
  midi: number,
  span: Span,
  ms: number,
  gain: number,
  pan: number,
  note: (o: NoteOptions) => Voice,
): Voice[] {
  return [-8, 8].map((detune) =>
    note({
      // One taken up again is on its pitch already.
      ...(span.again
        ? { pitch: { midi } }
        : { pitch: { midi: midi - 5 }, glide: { to: { midi }, ms: 250 } }),
      detune,
      wave: [1, 0.35, 0.15, 0.05],
      filter: {
        type: 'lowpass',
        frequency: 700,
        Q: 3,
        amount: 1600,
        envelope: { attack: 60, decay: Math.max(200, ms * 0.6), sustain: 0, release: 200 },
      },
      ...gated(ms, { attack: 140, decay: 300, sustain: 0.75, release: 450 }, span),
      gain: gain / 2,
      pan,
      when: span.when,
      bus: 'choir',
    }),
  );
}

/** When a hit sounds, and where the voice singing it cuts it off, in ms of the audio clock. */
export interface Span {
  when: number;
  /** How far into the note `when` is: above 0 for one first seen late, or taken up again. */
  into: number;
  /** Takes up a note already begun, for as long as it is held: what was struck at its onset is past. */
  again: boolean;
  /** From `when` to where its voice starts to fade, for a note still held there. */
  cut: number | undefined;
  /** How long that fade lasts. */
  release: number;
}

/**
 * A note's gate and envelope: `full` ms from its onset, or to its voice's fade, which the note then
 * follows down. The audio clock plays the release, so no later frame has to stop the note in time.
 */
function gated(full: number, envelope: Envelope, { into, cut, release }: Span) {
  return cut === undefined
    ? { duration: Math.max(0, full - into), envelope }
    : { duration: cut, envelope: { ...envelope, release } };
}

/** As `gated`, for a sound that ends by itself, which its voice's fade only shortens. */
function struck(full: number, envelope: Envelope, span: Span) {
  const { cut } = span;
  return cut !== undefined && cut < full
    ? gated(full, envelope, span)
    : { duration: full, envelope };
}

/** The voices one hit is sounded by: a click, a chord on the organ, or the tune in a detuned pair with its harmony. */
export function sing(
  e: AudioEngine,
  n: Note,
  span: Span,
  sounding: Set<Voice>,
  singers: Singers,
  quiet: () => void,
): Voice[] {
  const { when, into, again } = span;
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
    if (again) return [];
    return [
      play({
        pitch: { midi: tune },
        wave: 'triangle',
        gain: 0.25,
        when,
        bus: 'choir',
        ...struck(40, { attack: 1, decay: 60, sustain: 0, release: 40 }, span),
      }),
    ];
  }
  const howls = n.part === 'chorus' && singers === 'dogs';
  if (again && !howls && into >= ms) return [];
  if (n.part === 'chords') {
    // A soft organ under the singing: the root low, the triad above it.
    return n.midi.map((midi, i) =>
      play({
        pitch: { midi },
        wave: [1, 0.4, 0.2, 0.1],
        gain: i === 0 ? 0.12 : 0.07,
        pan: [0, -0.35, 0.35, 0][i] ?? 0,
        when,
        bus: 'choir',
        ...gated(ms, ORGAN_ENVELOPE, span),
      }),
    );
  }
  if (howls) {
    // A note held a beat and a half or longer is barked, then howled to its end.
    const held = Math.max(150, n.ms - HOWL_AT);
    // From `when` to the howl's own start, which has passed where the note is taken up after it.
    const wait = again ? Math.max(0, HOWL_AT - into) : HOWL_AT;
    const cut = span.cut === undefined ? undefined : span.cut - wait;
    const past = again ? Math.max(0, into - HOWL_AT) : into;
    const after = { ...span, when: when + wait, into: past, cut };
    const howled = n.beats >= 1.5 && past < held && (cut === undefined || cut > 0);
    return n.midi.flatMap((midi, i) => {
      const pan = i === 0 ? -0.25 : 0.35;
      const gain = i === 0 ? 0.3 : 0.22;
      return [
        ...(again ? [] : bark(midi, span, gain, pan, play, hiss)),
        ...(howled ? howl(midi, after, held, gain * 0.8, pan, play) : []),
      ];
    });
  }
  const parts = [
    { midi: tune, detune: -6, pan: -0.3, gain: 0.2 },
    { midi: tune, detune: 6, pan: 0.3, gain: 0.2 },
    ...rest.map((midi, i) => ({ midi, detune: i % 2 === 0 ? -4 : 4, pan: 0.4, gain: 0.16 })),
  ];
  const gate = gated(ms, AH_ENVELOPE, span);
  return parts.map(({ midi, ...p }) => play({ ...AH, ...p, ...gate, pitch: { midi }, when }));
}
