import { describe, expect, it } from 'vitest';
import { Player } from '../kit/player';
import { FRAME } from '../kit/scene';
import { cutEvents } from './cut';
import { cutEnd, K, type SongConfig, SUBJECTS, songMs, voices } from './song';

const c: SongConfig = { tempo: 160, lag: 0, key: 'D', mode: 'dorian', chords: true };

describe('the score timeline', () => {
  it('starts a cut on the selected frame, on both the line and its backing chord', () => {
    const p = new Player(
      { kit: K, subjects: () => SUBJECTS, voices, events: () => cutEvents({ ...c, cut: 9000 }) },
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
        const marks = handle?.marks();
        expect(marks?.find((m) => m.name === 'out')?.at).toBeCloseTo(cut.now);
      }
    } finally {
      p.close();
    }
  });

  it('includes each intervening fade before the last chorus reaches its tail', () => {
    const p = new Player(
      { kit: K, subjects: () => SUBJECTS, voices },
      c,
      { name: 'score duration', duration: songMs(c) },
    );
    try {
      const start = p.at(0);
      p.at(songMs(c) - 1500);
      const last = start.handles[start.voices.findIndex((v) => v.name === 'fa-la 4')];
      const out = last?.marks().find((m) => m.name === 'out')?.at;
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
