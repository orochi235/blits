import { kit, patch, sum } from '@msb235/blits';
import { FRAME, type VoiceDef } from '../kit/scene';

/**
 * One sung syllable or played chord: a subject, carrying where it falls in its line and how long it
 * is held. Pitches are scale steps from the key's tonic, so the tune plays in any key and mode.
 */
export interface Syllable {
  id: string;
  text: string;
  /** Beats from the start of its line. */
  onset: number;
  beats: number;
  /** The tune's step; for a chord, its root's degree. */
  step: number;
  /** Semitones its tune note sits off the scale: 1 for a sharp the key does not carry. */
  alter: number;
  /** Steps sung with it, a harmony part. */
  harmony: number[];
}

/**
 * `lit` is 1 once a syllable is sung; `hop` runs 0 to 1 across the syllable, carrying the ball on to
 * the next. `lift` is its curved rise, and the voice's weight dims all three together.
 */
export interface Pose {
  lit: number;
  hop: number;
  lift: number;
}

export type Part = 'count' | 'lead' | 'chorus' | 'chords';

export interface Line {
  name: string;
  part: Part;
  syllables: Syllable[];
  beats: number;
  /** Where it starts: after the line named, or with it, as a chord line plays under its line. */
  after?: string;
  with?: string;
}

interface Tune {
  beats: number[];
  steps: number[];
  /** Semitones off the scale, per note, where the tune leaves it. */
  alter?: number[];
  harmony?: number[];
}

/**
 * "Deck the Halls", AABA, as steps of the scale from its tonic: 0 the tonic, 7 an octave up, -1 the
 * step below. In D major an A line runs A G F# E D E F# D and its fa-la E F# G E F# E D C# D; the B
 * line climbs from E, and its fa-la runs up through a G# toward the dominant, where the song
 * stops, its last A line never sung. Each fa-la is sung with a part a third above.
 */
const A_LINE: Tune = { beats: [1.5, 0.5, 1, 1, 1, 1, 1, 1], steps: [4, 3, 2, 1, 0, 1, 2, 0] };
const B_LINE: Tune = { beats: [1.5, 0.5, 1, 1, 1.5, 0.5, 1, 1], steps: [1, 2, 3, 1, 2, 3, 4, 2] };
const A_FA_LA: Tune = {
  beats: [0.5, 0.5, 0.5, 0.5, 1.5, 0.5, 1, 1, 2],
  steps: [1, 2, 3, 1, 2, 1, 0, -1, 0],
  harmony: [3, 4, 5, 3, 4, 3, 2, 1, 2],
};
const B_FA_LA: Tune = {
  beats: [0.5, 0.5, 1, 0.5, 0.5, 1, 1, 1, 2],
  steps: [2, 3, 4, 5, 6, 7, 6, 5, 4],
  alter: [0, 1, 0, 0, 0, 0, 0, 0, 0],
  harmony: [4, 5, 6, 7, 8, 9, 8, 7, 6],
};
const COUNT: Tune = { beats: [1, 1, 1, 1], steps: [11, 11, 11, 11] };
/** The chords under each, by the degree of their root. */
const ON_TONIC: Tune = { beats: [8], steps: [0] };
const ON_DOMINANT: Tune = { beats: [8], steps: [4] };
const CADENCE: Tune = { beats: [2, 2, 2, 2], steps: [3, 0, 4, 0] };

interface Phrase {
  words: string;
  line: Tune;
  lineChords: Tune;
  faLa: string;
  answer: Tune;
  answerChords: Tune;
}

const A = { line: A_LINE, lineChords: ON_TONIC, faLa: 'Fa la la la la, la la la la.' };
const PHRASES: Phrase[] = [
  { ...A, words: 'It rubs the lo- tion on its skin,', answer: A_FA_LA, answerChords: CADENCE },
  { ...A, words: 'Or else it gets the hose a- gain,', answer: A_FA_LA, answerChords: CADENCE },
  {
    words: 'Put the lo- tion in the bas- ket,',
    line: B_LINE,
    lineChords: ON_DOMINANT,
    faLa: 'Fa la la, la la la, la la la.',
    answer: B_FA_LA,
    answerChords: ON_DOMINANT,
  },
];

function line(
  name: string,
  part: Part,
  words: string[],
  tune: Tune,
  place: { after?: string; with?: string },
): Line {
  let onset = 0;
  const syllables = words.map((text, i) => {
    const harmony = tune.harmony?.[i];
    const s = {
      alter: tune.alter?.[i] ?? 0,
      id: `${name}/${i}`,
      text,
      onset,
      beats: tune.beats[i] ?? 1,
      step: tune.steps[i] ?? 0,
      harmony: harmony === undefined ? [] : [harmony],
    };
    onset += s.beats;
    return s;
  });
  return { name, part, syllables, beats: onset, ...place };
}

/** A chord line's subjects carry no text: the stage names each chord in the key it plays in. */
const unnamed = (tune: Tune) => tune.steps.map(() => '');

export const LINES: Line[] = [
  line('count-in', 'count', ['1', '2', '3', '4'], COUNT, {}),
  ...PHRASES.flatMap((p, k) => {
    const n = k + 1;
    return [
      line(`line ${n}`, 'lead', p.words.split(' '), p.line, {
        after: k === 0 ? 'count-in' : `fa-la ${k}`,
      }),
      line(`fa-la ${n}`, 'chorus', p.faLa.split(' '), p.answer, { after: `line ${n}` }),
      line(`chords ${n}`, 'chords', unnamed(p.lineChords), p.lineChords, { with: `line ${n}` }),
      line(`chords ${n}′`, 'chords', unnamed(p.answerChords), p.answerChords, {
        with: `fa-la ${n}`,
      }),
    ];
  }),
];

export const SUBJECTS: Syllable[] = LINES.flatMap((l) => l.syllables);

export const K = kit<Pose>({ lit: sum(), hop: sum(), lift: sum() });

/** The line a voice sings, as a patch: each syllable lights on its beat and hops on to the next. */
function sung(l: Line, beat: number) {
  return patch<Syllable, Pose>(
    l.beats * beat,
    (phase, s) => {
      const t = phase * l.beats;
      if (t < s.onset) return { lit: 0, hop: 0, lift: 0 };
      const hop = Math.min(1, (t - s.onset) / s.beats);
      return { lit: 1, hop, lift: Math.sin(hop * Math.PI) };
    },
    { writes: ['lit', 'hop', 'lift'] },
  );
}

/** Semitones above the tonic of each degree, per mode. */
export const MODES = {
  major: [0, 2, 4, 5, 7, 9, 11],
  lydian: [0, 2, 4, 6, 7, 9, 11],
  mixolydian: [0, 2, 4, 5, 7, 9, 10],
  dorian: [0, 2, 3, 5, 7, 9, 10],
  minor: [0, 2, 3, 5, 7, 8, 10],
  'harmonic minor': [0, 2, 3, 5, 7, 8, 11],
  phrygian: [0, 1, 3, 5, 7, 8, 10],
  'phrygian dominant': [0, 1, 4, 5, 7, 8, 10],
  locrian: [0, 1, 3, 5, 6, 8, 10],
} as const;
export type Mode = keyof typeof MODES;

export const KEYS = ['C', 'C♯', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'A♭', 'A', 'B♭', 'B'] as const;
export type Key = (typeof KEYS)[number];

export interface SongConfig {
  tempo: number;
  lag: number;
  key: Key;
  mode: Mode;
  chords: boolean;
  cut?: number;
}

/** A step's MIDI note: the tonic sits between A3 and G♯4, so every key sings in about one range. */
export function midiOf(step: number, c: Pick<SongConfig, 'key' | 'mode'>): number {
  const pc = KEYS.indexOf(c.key);
  const tonic = 57 + ((pc - 9 + 12) % 12);
  const octave = Math.floor(step / 7);
  return tonic + 12 * octave + (MODES[c.mode][step - 7 * octave] as number);
}

/** A chord's name: its root, and `m`, `°` or `+` by the third and fifth the mode stacks on it. */
export function chordName(degree: number, c: Pick<SongConfig, 'key' | 'mode'>): string {
  const root = midiOf(degree, c);
  const third = midiOf(degree + 2, c) - root;
  const fifth = midiOf(degree + 4, c) - root;
  const kind = third === 3 ? (fifth === 6 ? '°' : 'm') : fifth === 8 ? '+' : '';
  const letters = 'CDEFGAB';
  const tonic = letters.indexOf(c.key.charAt(0));
  const letter = (tonic + ((degree % 7) + 7)) % 7;
  const natural = [0, 2, 4, 5, 7, 9, 11][letter] as number;
  const accidental = ((((root - natural + 6) % 12) + 12) % 12) - 6;
  const sign = accidental < 0 ? '♭'.repeat(-accidental) : '♯'.repeat(accidental);
  return `${letters[letter]}${sign}${kind}`;
}

/** What a hit carries, for whoever sounds it. */
export interface Note {
  part: Part;
  /** MIDI notes: a sung note's tune first and its harmony after; a chord's root, then its triad. */
  midi: number[];
  /** How long it is held, in ms and in beats. */
  ms: number;
  beats: number;
}

function notesOf(l: Line, s: Syllable, c: SongConfig): number[] {
  if (l.part === 'chords')
    return [s.step - 14, s.step - 7, s.step - 5, s.step - 3].map((n) => midiOf(n, c));
  return [midiOf(s.step, c) + s.alter, ...s.harmony.map((n) => midiOf(n, c))];
}

/** How long the song rests after its last note, in ms. */
const TAIL = 1500;
/** How long the hall rings on after a note, which the song with sound on waits out instead. */
export const RING = 6000;
export const OUT = 120;

/** Where the song starts, in ms. */
const OPEN = 300;

type Timing = Pick<SongConfig, 'tempo' | 'lag' | 'cut'>;

/** The scene frame of the cut; frame zero syncs at mix time FRAME. */
function cutFrame(c: Timing): number {
  const at = c.cut ?? Infinity;
  if (at < cutStart(c)) return Infinity;
  const frame = Math.ceil(at / FRAME - 1e-6) - 1;
  return (frame + 1) * FRAME < cutEnd(c) ? frame : Infinity;
}

const cutTime = (c: Timing): number => (cutFrame(c) + 1) * FRAME;

/** How long the song runs at this config, its last note's ring included where there is sound. */
export function songMs(c: Timing & { sound?: boolean }): number {
  const beat = 60_000 / c.tempo;
  const sung = LINES.filter((l) => l.part !== 'chords');
  const answers = sung.filter((l) => l.part === 'chorus').length;
  const beats = sung.reduce((n, l) => n + l.beats, 0) + answers * c.lag;
  const saved = Math.max(0, cutEnd(c) - cutTime(c));
  return OPEN + beats * beat + sung.length * OUT - saved + (c.sound ? RING : TAIL);
}

/** Where line 2 starts after the first answer. */
export function cutStart(c: Pick<SongConfig, 'tempo' | 'lag'>): number {
  const line = LINES.find((l) => l.name === 'line 2');
  return cutEnd(c) - (line?.beats ?? 0) * (60_000 / c.tempo);
}

/** The natural fade-out time of line 2, after the count, first line, and first answer. */
export function cutEnd(c: Pick<SongConfig, 'tempo' | 'lag'>): number {
  const sung = LINES.filter((l) => l.part !== 'chords');
  const line = sung.findIndex((l) => l.name === 'line 2');
  const beats = sung.slice(0, line + 1).reduce((n, l) => n + l.beats, c.lag);
  return OPEN + beats * (60_000 / c.tempo) + line * OUT;
}

/** The player's time for a cut that reaches line 2 before its natural fade. */
export function cutEventAt(c: Timing): number {
  return cutFrame(c) * FRAME;
}

const COLOR: Record<Part, string> = { count: 'v3', lead: 'v1', chorus: 'v2', chords: 'v4' };

/**
 * One voice per line, on a track per part. The count-in starts the song; each lead line comes in
 * after the answer before it, each answer after its line, `lag` beats late, and each chord line with
 * the line it plays under.
 */
export function voices(c: SongConfig): VoiceDef<Syllable, Pose>[] {
  const beat = 60_000 / c.tempo;
  const line2Cut = cutTime(c) - cutStart(c);
  return LINES.filter((l) => c.chords || l.part !== 'chords').map((l) => {
    const start =
      l.with !== undefined
        ? { with: l.with }
        : l.after === undefined
          ? OPEN
          : l.part === 'chorus'
            ? { after: l.after, by: c.lag * beat }
            : { after: l.after };
    // Keep the whole lyric on stage but never light or book a note after its cut.
    const syllables =
      l.name === 'line 2' ? l.syllables.filter((s) => s.onset * beat <= line2Cut) : l.syllables;
    return {
      name: l.name,
      color: COLOR[l.part],
      spec: {
        name: l.name,
        track: l.part === 'count' ? 'count-in' : l.part,
        tags: [l.part],
        subjects: syllables,
        loop: false,
        fade: { out: OUT },
        patch: sung(l, beat),
        hits: syllables.map((s) => ({
          at: s.onset * beat,
          event: {
            part: l.part,
            midi: notesOf(l, s, c),
            ms: s.beats * beat,
            beats: s.beats,
          } satisfies Note,
        })),
        ...(typeof start === 'number' ? { start } : { anchor: { start } }),
      },
    };
  });
}
