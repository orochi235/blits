import { elapsedForPhase, phaseOf } from '@pg/app/PatchPanel';
import { compile } from '@pg/blits/compile';
import type { Voice } from '@pg/blits/composition';
import { describe, expect, it } from 'vitest';
import { playheadOf } from '../../../src/engine/voice/handle';
import { comp, group, subjects, voice } from './helpers';

const patch: Voice['patch'] = {
  kind: 'keys',
  period: 1000,
  stops: [
    { at: 0, delta: { turn: 0 } },
    { at: 1, delta: { turn: 90 } },
  ],
};

/** The keys timeline's playhead for voice `a` at score ms `t`. */
const at = (t: number, a: Partial<Voice>, groups?: Parameters<typeof comp>[1]) => {
  const b = compile(comp([voice({ id: 'a', patch, ...a })], groups), subjects, { listed: false });
  b.transport.sync(t);
  const handle = b.handles.get('a');
  return phaseOf(handle?.elapsed, 1000, handle?.rate ?? 1, a.loop ?? true, playheadOf(handle));
};

describe("the keys timeline's playhead", () => {
  it('follows the voice from its start', () => {
    expect(at(1300, { start: 200 })).toBeCloseTo(100);
  });

  it('starts where the voice seeks to', () => {
    expect(at(100, { seek: 500 })).toBeCloseTo(600);
  });

  it('runs back from the end at a negative rate', () => {
    expect(at(300, { rate: -1, loop: false })).toBeCloseTo(700);
  });

  it('rests at the end once a voice that does not loop is done', () => {
    expect(at(1500, { loop: false })).toBe(1000);
  });

  it("runs on its owner's clock", () => {
    expect(at(2500, { owner: 'g' }, [group({ id: 'g', start: 2250 })])).toBeCloseTo(250);
  });

  it('holds the last phase when the clock advances beyond a frozen voice', () => {
    expect(at(1250, { loop: false, freeze: 'after' })).toBe(1000);
    expect(at(2200, { loop: false, freeze: 'after' })).toBe(1000);
  });

  it('holds a two-pass voice at its last key when the handle is done', () => {
    expect(at(2200, { loop: 2 })).toBe(1000);
  });

  it('starts a pending backward one-shot from its last key', () => {
    expect(at(100, { start: 500, rate: -1, loop: false })).toBe(1000);
  });

  it('holds the front of a one-shot finished after a live reversal', () => {
    const b = compile(comp([voice({ id: 'a', patch, loop: false })]), subjects, { listed: false });
    b.transport.sync(0);
    b.transport.sync(500);
    const h = b.handles.get('a');
    if (!h) throw new Error('missing voice');
    h.rate = -1;
    b.transport.sync(1200);
    expect(h.state).toBe('done');
    expect(phaseOf(h.elapsed, 1000, h.rate, false)).toBe(0);
  });

  it('is 0 for a voice that is not cued', () => {
    expect(phaseOf(undefined, 1000, 1)).toBe(0);
  });
});

describe('seeking within the current keys pass', () => {
  it('keeps the forward pass’s last key when scrubbing to the right edge', () => {
    const b = compile(comp([voice({ id: 'a', patch, loop: true })]), subjects, { listed: false });
    b.transport.sync(1300);
    const h = b.handles.get('a');
    if (!h) throw new Error('missing voice');
    h.seek(elapsedForPhase(1000, h.elapsed, 1000, h.rate, true));
    expect(h.elapsed).toBeLessThan(2000);
    expect(phaseOf(h.elapsed, 1000, h.rate, true)).toBeCloseTo(1000);
    const subject = subjects[0];
    if (!subject) throw new Error('missing subject');
    expect(b.mix.probe(subject).turn).toBeCloseTo(90);
  });

  it('stays inside the current pass when scrubbing to either edge in reverse', () => {
    const start = elapsedForPhase(0, 1300, 1000, -1, 2);
    const end = elapsedForPhase(1000, 1300, 1000, -1, 2);
    expect(start).toBe(1000);
    expect(phaseOf(start, 1000, -1, 2)).toBeCloseTo(0);
    expect(end).toBe(2000);
    expect(phaseOf(end, 1000, -1, 2)).toBeCloseTo(1000);
  });

  it('does not seek beyond a fractional last pass', () => {
    const t = elapsedForPhase(1000, 1300, 1000, 1, 1.5);
    expect(t).toBeLessThan(1500);
    expect(phaseOf(t, 1000, 1, 1.5)).toBeCloseTo(500);
  });
});

it.each([
  { rate: 1, loop: true, freeze: 'before', seek: -250, expected: 0 },
  { rate: -1, loop: false, freeze: 'before', expected: 1000 },
  { rate: -1, loop: false, freeze: 'before', seek: 250, expected: 250 },
] as const)(
  'follows the frame sampled by a pending voice ($rate, $seek)',
  ({ expected, ...opts }) => {
    const b = compile(comp([voice({ id: 'a', patch, start: 500, ...opts })]), subjects, {
      listed: false,
    });
    b.transport.sync(0);
    const h = b.handles.get('a');
    if (!h || !subjects[0]) throw new Error('missing voice or subject');
    expect(phaseOf(h.elapsed, 1000, h.rate, opts.loop, playheadOf(h))).toBe(expected);
    expect(b.mix.probe(subjects[0]).turn).toBeCloseTo(expected * 0.09);
  },
);

it.each([
  { rate: -1, loop: 2, seek: 500, end: 1000, exact: false },
  { rate: -1, loop: true, seek: -500, end: 0, exact: false },
  { rate: 1, loop: false, freeze: 'after', seek: 500, end: 1000, exact: true },
] as const)('seeks to the last-key side of a pass ($rate, $loop)', ({ end, exact, ...opts }) => {
  const b = compile(comp([voice({ id: 'a', patch, ...opts })]), subjects, { listed: false });
  b.transport.sync(0);
  const h = b.handles.get('a');
  if (!h || !subjects[0]) throw new Error('missing voice or subject');
  const seek = elapsedForPhase(1000, h.elapsed, 1000, h.rate, opts.loop, playheadOf(h));
  if (exact) expect(seek).toBe(end);
  else expect(seek).toBeLessThan(end);
  h.seek(seek);
  expect(b.mix.probe(subjects[0]).turn).toBeCloseTo(90);
});

it('follows an inherited pending hold and updates it after a live seek', () => {
  const b = compile(
    comp(
      [voice({ id: 'a', patch, owner: 'g', start: 500, rate: -1, loop: false })],
      [group({ id: 'g', freeze: 'before' })],
    ),
    subjects,
    { listed: false },
  );
  b.transport.sync(0);
  const h = b.handles.get('a');
  if (!h || !subjects[0]) throw new Error('missing voice or subject');
  const shown = () => phaseOf(h.elapsed, 1000, h.rate, false, playheadOf(h));
  expect(shown()).toBe(1000);
  expect(b.mix.probe(subjects[0]).turn).toBe(90);
  h.seek(250);
  expect(shown()).toBe(250);
  expect(b.mix.probe(subjects[0]).turn).toBeCloseTo(22.5);
});
