import { describe, expect, it } from 'vitest';
import { Frames } from '../../../src/engine/history/frames.js';

describe('the frames a transport keeps', () => {
  it('finds the last frame at or before a time, as frames leave the front', () => {
    const frames = new Frames();
    for (let seq = 1; seq <= 5000; seq++) {
      frames.push({ seq, at: seq * 10, u: seq * 10, k: 0 });
      frames.shed(seq * 10 - 1000);
      expect(frames.length).toBe(Math.min(seq, 101));
      expect(frames.at(seq * 10 + 5)?.seq).toBe(seq);
      const oldest = Math.max(1, seq - 100);
      expect(frames.at(oldest * 10)?.seq).toBe(oldest);
      expect(frames.at(oldest * 10 - 1)?.seq).toBeUndefined();
    }
    expect(frames.all().map((f) => f.seq)).toEqual(Array.from({ length: 101 }, (_, i) => 4900 + i));
  });

  it('hands each frame it lets go of to the caller, oldest first', () => {
    const frames = new Frames();
    for (let seq = 1; seq <= 10; seq++) frames.push({ seq, at: seq, u: seq, k: 0 });
    const shed: number[] = [];
    frames.shed(4.5, (f) => shed.push(f.seq));
    expect(shed).toEqual([1, 2, 3]);
    expect(frames.at(4)?.seq).toBe(4);
    expect(frames.at(3)).toBeUndefined();
  });

  it('holds two frames at one mix time apart, and lands on the later', () => {
    const frames = new Frames();
    frames.push({ seq: 1, at: 0, u: 0, k: 0 });
    frames.push({ seq: 2, at: 0, u: 16, k: 0 });
    expect(frames.at(0)?.seq).toBe(2);
  });

  it('lets go of frames held at one mix time however the list was closed up as the hold began', () => {
    const settled = (pauseAt: number) => {
      const frames = new Frames();
      let seq = 0;
      for (let i = 0; i < pauseAt; i++) {
        frames.push({ seq: ++seq, at: 16 * i, u: 16 * i, k: 0 }, 1000);
        frames.shed(16 * i - 1000);
      }
      const held = 16 * (pauseAt - 1);
      for (let i = pauseAt; i < pauseAt + 3000; i++) {
        frames.push({ seq: ++seq, at: held, u: 16 * i, k: 0 }, 1000);
        frames.shed(held - 1000);
      }
      return frames.length;
    };
    const lengths = [];
    for (let p = 560; p < 600; p++) lengths.push(settled(p));
    expect(Math.max(...lengths) - Math.min(...lengths)).toBeLessThan(40);
  });
});

it('bounds repeated sync frames at one unchanged host and mix time', () => {
  const frames = new Frames();
  frames.push({ seq: 1, at: 0, u: 0, k: 0 });
  for (let seq = 2; seq <= 1000; seq++) frames.push({ seq, at: 10, u: 10, k: 0 }, 100);
  expect(frames.length).toBeLessThan(50);
  expect(frames.first?.seq).toBe(1);
  expect(frames.firstAt(10)?.seq).toBeGreaterThan(900);
  expect(frames.at(10)?.seq).toBe(1000);
});

it('distinguishes frames shed to a store from frames discarded during a pause', () => {
  const frames = new Frames();
  for (let seq = 1; seq <= 4; seq++) frames.push({ seq, at: seq * 10, u: seq * 10, k: 0 });
  frames.shed(40);
  for (let seq = 5; seq <= 100; seq++) frames.push({ seq, at: 40, u: 10 * seq, k: 0 }, 30);
  expect(frames.reaches(2, 3, true)).toBe(true);
  expect(frames.reaches(2, 3, false)).toBe(false);
  expect(frames.reaches(5, 6, true)).toBe(false);
  expect(frames.reaches(100, 101, false)).toBe(true);
  expect(frames.reaches(100, 100, true)).toBe(false);
});
