import type { Marked, Mix } from '@msb235/blits';
import { describe, expect, it } from 'vitest';
import { Player } from '../kit/player';
import { FRAME } from '../kit/scene';
import { cutEvents } from './cut';
import {
  chordName,
  cutEnd,
  K,
  type Note,
  type Pose,
  RING,
  type SongConfig,
  SUBJECTS,
  type Syllable,
  songMs,
  voices,
} from './song';

const c: SongConfig = { tempo: 160, lag: 0, key: 'D', mode: 'dorian', chords: true };

const readMarks = (m: Mix<Syllable, Pose>) => () =>
  m.marks(Number.NEGATIVE_INFINITY, Number.POSITIVE_INFINITY);
describe('the score timeline', () => {
  it('starts a cut on the selected frame, on both the line and its backing chord', () => {
    let marks: () => Marked[] = () => [];
    const p = new Player(
      {
        kit: K,
        subjects: () => SUBJECTS,
        voices,
        events: () => cutEvents({ ...c, cut: 9000 }),
        attach: (m) => {
          marks = readMarks(m);
          return { close() {} };
        },
      },
      c,
      { name: 'score cut', duration: songMs(c) },
    );
    try {
      const before = p.at(9000 - 2 * FRAME);
      const handles = ['line 2', 'chords 2'].map(
        (name) => before.handles[before.voices.findIndex((v) => v.name === name)],
      );
      expect(handles.map((h) => h?.state)).toEqual(['live', 'live']);
      const cut = p.at(9000 - FRAME);
      expect(cut.now).toBeCloseTo(9000);
      expect(handles.map((h) => h?.state)).toEqual(['fading', 'fading']);
      for (const handle of handles) {
        expect(
          marks().find((m) => m.voice === handle?.id && m.mark === 'out')?.timestamp,
        ).toBeCloseTo(cut.now);
      }
    } finally {
      p.close();
    }
  });

  it('cuts at the same time whatever frames arrive, and again after a seek back across it', () => {
    let marks: () => Marked[] = () => [];
    let now = () => 0;
    const config = { ...c, cut: 9000 };
    const duration = songMs(config);
    const p = new Player(
      {
        kit: K,
        subjects: () => SUBJECTS,
        voices,
        events: cutEvents,
        attach: (m) => {
          // A mark's timestamp is the host's; the clock here never stops, so the two differ by a shift.
          now = () => m.now - m.timestamp;
          marks = readMarks(m);
          return { close() {} };
        },
      },
      config,
      { name: 'score uneven cut', duration },
    );
    try {
      const at = (name: string, mark: string) => {
        const f = p.at(0);
        const id = f.handles[f.voices.findIndex((v) => v.name === name)]?.id;
        return () =>
          (marks().find((k) => k.voice === id && k.mark === mark)?.timestamp ?? Number.NaN) + now();
      };
      const line = at('line 2', 'out');
      const chords = at('chords 2', 'out');
      const end = at('fa-la 3', 'end');
      const play = (from: number, to: number[]) => {
        p.sync(from);
        for (const t of to) p.sync(from + t);
      };
      play(100, [7000, 8950, 9071, 9400]);
      for (const mark of [line, chords]) expect(mark()).toBeCloseTo(9000);
      expect(end()).toBeCloseTo(duration - 1500);
      p.seek(8800);
      play(20_000, [90, 260, 400]);
      for (const mark of [line, chords]) expect(mark()).toBeCloseTo(9000);
      expect(end()).toBeCloseTo(duration - 1500);
    } finally {
      p.close();
    }
  });

  it('includes each fade before the last chorus reaches its tail', () => {
    let marks: () => Marked[] = () => [];
    const p = new Player(
      {
        kit: K,
        subjects: () => SUBJECTS,
        voices,
        attach: (m) => {
          marks = readMarks(m);
          return { close() {} };
        },
      },
      c,
      { name: 'score duration', duration: songMs(c) },
    );
    try {
      const start = p.at(0);
      p.at(songMs(c) - 1500);
      const last = start.handles[start.voices.findIndex((v) => v.name === 'fa-la 3')];
      const end = marks().find((m) => m.voice === last?.id && m.mark === 'end')?.timestamp;
      expect(end).toBeCloseTo(songMs(c) - 1500);
    } finally {
      p.close();
    }
  });

  it('leaves the hall time to ring out where the song is heard', () => {
    expect(songMs({ ...c, sound: true }) - songMs({ ...c, sound: false })).toBe(RING - 1500);
  });

  it('changes the last cut with tempo and answer lag', () => {
    expect(cutEnd({ tempo: 160, lag: 1 }) - cutEnd(c)).toBe(375);
    expect(cutEnd({ tempo: 200, lag: 0 })).toBeLessThan(cutEnd(c));
  });
});

it('plays a diatonic third above the seventh syllable of each first answer', () => {
  for (const name of ['fa-la 1', 'fa-la 2']) {
    const hit = voices({ ...c, mode: 'major' }).find((v) => v.name === name)?.spec.hits?.[6];
    expect((hit?.event as Note | undefined)?.midi).toEqual([62, 66]);
  }
});

it('raises the bridge’s written sharp without altering the harmony', () => {
  const hit = voices({ ...c, mode: 'major' }).find((v) => v.name === 'fa-la 3')?.spec.hits?.[1];
  expect((hit?.event as Note | undefined)?.midi).toEqual([68, 71]);
});

it('spells chord roots by their scale degree', () => {
  expect(chordName(4, { key: 'C♯', mode: 'major' })).toBe('G♯');
  expect(chordName(6, { key: 'F♯', mode: 'major' })).toBe('E♯°');
  expect(chordName(4, { key: 'A♭', mode: 'major' })).toBe('E♭');
});

it.each([Infinity, 4000, 8350, 8351, 9000, 11100, 11150])(
  'leaves the full tail after the last end with cut %s',
  (cut) => {
    const config = { ...c, cut };
    let marks: () => Marked[] = () => [];
    const duration = songMs(config);
    const p = new Player(
      {
        kit: K,
        subjects: () => SUBJECTS,
        voices,
        events: cutEvents,
        attach(m) {
          marks = readMarks(m);
          return { close() {} };
        },
      },
      config,
      { name: 'score tail', duration },
    );
    try {
      const f = p.at(duration);
      const last = f.handles[f.voices.findIndex((v) => v.name === 'fa-la 3')];
      const end = marks().find((m) => m.mark === 'end' && m.voice === last?.id)?.timestamp;
      expect(end).toBeCloseTo(duration - 1500);
    } finally {
      p.close();
    }
  },
);

it('keeps unsung syllables dark and unbooked during the cut fade', () => {
  const config = { ...c, cut: 8650 };
  const p = new Player({ kit: K, subjects: () => SUBJECTS, voices, events: cutEvents }, config, {
    name: 'score cut syllables',
    duration: songMs(config),
  });
  try {
    const frame = p.at(8750);
    const line = frame.voices.findIndex((v) => v.name === 'line 2');
    const syllables = frame.subjects.filter((s) => s.id.startsWith('line 2/'));
    expect(frame.handles[line]?.state).toBe('fading');
    expect(frame.poses[frame.subjects.indexOf(syllables[0] as Syllable)]?.lit).toBeGreaterThan(0);
    expect(frame.poses[frame.subjects.indexOf(syllables[1] as Syllable)]?.lit).toBe(0);
    expect(frame.voices[line]?.spec.hits).toHaveLength(1);
  } finally {
    p.close();
  }
});
