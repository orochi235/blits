import { kit, mix, patch, sum } from '@msb235/blits';
import { createHistory } from '@weasel-js/history';
import { expect, it } from 'vitest';
import { handoff } from './handoff';

interface Pose {
  x: number;
}
const subject = 'dot';
const shape = patch<string, Pose>(1000, (p) => ({ x: p }), { writes: ['x'] });
const scene = { patch: shape, loop: true };

it('rejects a negative duration before silencing or replacing the original voice', () => {
  const m = mix<string, Pose>(kit({ x: sum() }), { name: 'handoff' });
  try {
    m.sync(0);
    const old = m.cue({ ...scene, subjects: [subject] });
    m.sync(250);
    const original = m.probe(subject).x;
    expect(() => handoff(m, [subject], [old], () => scene, scene, -1)).toThrow(RangeError);
    expect(m.voices()).toEqual([old]);
    expect(m.probe(subject).x).toBe(original);
  } finally {
    m.close();
  }
});

it.each([0, 0.5])('continues outgoing playback at rate %s', (rate) => {
  const m = mix<string, Pose>(kit({ x: sum() }), { name: 'handoff' });
  try {
    m.sync(0);
    const old = m.cue({ ...scene, subjects: [subject], seek: 250, rate });
    handoff(m, [subject], [old], () => scene, scene, 200);
    const replacement = m.voices().find((voice) => voice.state === 'fading');
    expect(replacement?.rate).toBe(rate);
    m.sync(100);
    expect(replacement?.elapsed).toBe(250 + 100 * rate);
  } finally {
    m.close();
  }
});

it.each([0, 0.001, 0.5])('keeps the outgoing weight when the mix is at gain %s', (gain) => {
  const m = mix<string, Pose>(kit({ x: sum() }), { name: 'handoff' });
  try {
    m.sync(0);
    const old = m.cue({ ...scene, subjects: [subject], weight: 0.6 });
    m.sync(100);
    m.gain = gain;
    handoff(m, [subject], [old], () => scene, scene, 200);
    expect(m.gain).toBe(gain);
    m.gain = 1;
    m.probe(subject);
    const playing = m.voices().filter((h) => h !== old);
    expect(playing.map((h) => h.weightOf(subject))).toEqual([0.6, 0]);
    m.sync(200);
    m.probe(subject);
    expect(playing[1]?.weightOf(subject)).toBeCloseTo(0.5, 6);
  } finally {
    m.close();
  }
});

it('drops contributions below one part in 256 on repeated handoffs', () => {
  const m = mix<string, Pose>(kit({ x: sum() }), { name: 'handoff' });
  try {
    m.sync(0);
    m.cue({ ...scene, subjects: [subject], tags: ['first'] });
    const first = { ...scene, tags: ['first'] };
    for (let i = 1; i <= 100; i++) {
      m.sync(i * 100);
      const mark = new Set(m.voices('first'));
      handoff(m, [subject], m.voices(), (h) => (mark.has(h) ? first : scene), scene, 1200);
    }
    expect(m.voices('first')).toEqual([]);
    expect(m.voices().filter((h) => h.weight > 0).length).toBeLessThan(100);
  } finally {
    m.close();
  }
});

it('retires replaced voices during paused switches and restores their blend on seek', () => {
  const m = mix<string, Pose>(kit({ x: sum() }), {
    name: 'handoff',
    history: { ms: 10_000, tape: createHistory },
  });
  try {
    m.sync(0);
    const old = m.cue({ ...scene, subjects: [subject], seek: 250 });
    m.sync(100);
    handoff(m, [subject], [old], () => scene, scene, 200);
    m.sync(200);
    const blend = m.probe(subject).x;
    m.sync(225);
    for (let i = 0; i < 20; i++) {
      const leaving = m.voices();
      handoff(m, [subject], leaving, () => scene, scene, 200);
      const live = m.voices();
      expect(live.length).toBeLessThanOrEqual(3);
      expect(leaving.some((voice) => live.includes(voice))).toBe(false);
    }
    m.seek(200);
    expect(m.probe(subject).x).toBeCloseTo(blend);
  } finally {
    m.close();
  }
});

it.each([0.6, 1])('preserves outgoing coverage of %s across the cutoff', (total) => {
  const m = mix<string, Pose>(kit({ x: sum() }), { name: 'handoff' });
  try {
    m.sync(0);
    m.cue({ ...scene, subjects: [subject], weight: 0.003 });
    m.cue({ ...scene, subjects: [subject], weight: total - 0.003 });
    for (let i = 0; i < 3; i++) {
      handoff(m, [subject], m.voices(), () => scene, scene, 200);
      m.probe(subject);
      expect(m.voices().reduce((sum, h) => sum + h.weightOf(subject), 0)).toBeCloseTo(total, 8);
      m.sync(100 * (i + 1));
      total = (total + 1) / 2;
      m.probe(subject);
      expect(m.voices().reduce((sum, h) => sum + h.weightOf(subject), 0)).toBeCloseTo(total, 8);
    }
  } finally {
    m.close();
  }
});
