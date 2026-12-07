import type { Marked, Mix } from '@msb235/blits';
import { describe, expect, it } from 'vitest';
import { Player } from '../kit/player';
import { FRAME } from '../kit/scene';
import { cutEvents } from './cut';
import {
  cutEnd,
  K,
  type Pose,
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
      const before = p.at(9000 - FRAME);
      const handles = ['line 2', 'chords 2'].map(
        (name) => before.handles[before.voices.findIndex((v) => v.name === name)],
      );
      expect(handles.map((h) => h?.state)).toEqual(['live', 'live']);
      const cut = p.at(9000);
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

  it('includes each intervening fade before the last chorus reaches its tail', () => {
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
      const last = start.handles[start.voices.findIndex((v) => v.name === 'fa-la 4')];
      const out = marks().find((m) => m.voice === last?.id && m.mark === 'out')?.timestamp;
      expect(out).toBeCloseTo(start.now + songMs(c) - 1500);
    } finally {
      p.close();
    }
  });

  it('changes the last cut with tempo and answer lag', () => {
    expect(cutEnd({ tempo: 160, lag: 1 }) - cutEnd(c)).toBe(375);
    expect(cutEnd({ tempo: 200, lag: 0 })).toBeLessThan(cutEnd(c));
  });
});
