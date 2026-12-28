import { compile } from '@pg/blits/compile';
import { FRAME } from '@pg/blits/frame';
import { Player } from '@pg/blits/player';
import { readBack, restOf, TRACE_AHEAD_MAX, traceAhead } from '@pg/blits/readBack';
import { describe, expect, it, vi } from 'vitest';
import { comp, play, subjects, voice } from './helpers';

const c = comp([
  voice({
    id: 'a',
    loop: 1,
    patch: {
      kind: 'keys',
      period: 1000,
      stops: [
        { at: 0, delta: { turn: 0 } },
        { at: 1, delta: { turn: 90 } },
      ],
      ease: 'linear',
    },
  }),
]);
const s = subjects[0] as (typeof subjects)[0];
const player = () => new Player(() => compile(c, subjects), subjects);

describe('readBack', () => {
  it('reads a past frame as play showed it', () => {
    const p = player();
    play(p, 10 * FRAME);
    const then = p.built.mix.probe(s).turn;
    const at = p.built.mix.now;
    play(p, 40 * FRAME);
    const r = readBack(p.built.mix, s, at);
    if ('error' in r) throw new Error(r.error);
    expect(r.pose.turn).toBe(then);
    expect(r.doubts.turn).toBeDefined();
  });

  it('says why where history cannot reach', () => {
    const p = player();
    play(p, 10 * FRAME);
    expect(readBack(p.built.mix, s, -5000)).toHaveProperty('error');
  });
});

describe('traceAhead', () => {
  it('reads a linear keys voice exactly, ending where play lands', () => {
    const p = player();
    play(p, 10 * FRAME);
    const t = traceAhead(p.built.mix, s, 300);
    if ('error' in t) throw new Error(t.error);
    const run = t.runs.turn;
    expect(run.exact).toBe(true);
    expect(run.at[0]).toBe(t.from);
    expect(run.at.at(-1)).toBe(t.to);
    expect(run.value.at(-1)).toBeCloseTo((t.to / 1000) * 90, 6);
  });
});

it('bounds a long interactive trace before asking the mix to sample', () => {
  const p = player();
  const m = p.built.mix;
  const trace = vi.spyOn(m, 'trace');
  expect(traceAhead(m, s, 1_000_000)).toHaveProperty('to', m.now + TRACE_AHEAD_MAX);
  expect(trace).toHaveBeenCalledWith(m.now, m.now + TRACE_AHEAD_MAX, {
    grid: expect.any(Number),
  });
  expect(trace.mock.calls[0]?.[2]?.grid).toBeGreaterThan(5);
});

describe('restOf', () => {
  it('returns an error for a failed rest reading', () => {
    const p = player();
    vi.spyOn(p.built.mix, 'atRest').mockImplementation(() => {
      throw new Error('bad rest pose');
    });
    expect(restOf(p.built.mix, s)).toEqual({ error: 'bad rest pose' });
  });

  it('is at rest and inert once the voice is done', () => {
    const p = player();
    play(p, 10 * FRAME);
    expect(restOf(p.built.mix, s)).toEqual({ atRest: false, inert: false });
    play(p, 1500);
    expect(restOf(p.built.mix, s)).toEqual({ atRest: true, inert: true });
  });
});

it.each(['mix', 'transport'] as const)('shows exact jumps on the %s grid', (gridOf) => {
  const p = player();
  p.built[gridOf].grid = 100;
  const t = traceAhead(p.built.mix, s, 350);
  if ('error' in t) throw new Error(t.error);
  const run = t.runs.turn;
  expect(run.exact).toBe(true);
  const at = Array.from(run.at);
  const jump = at.indexOf(100);
  expect(at.slice(jump, jump + 2)).toEqual([100, 100]);
  expect(run.value[jump]).toBe(0);
  expect(run.value[jump + 1]).toBeCloseTo(9);
});

it('reads the other channels when a mean offset has no writer', () => {
  const withoutOffset = { ...c, rules: { offset: { rule: 'mean' as const } } };
  const p = new Player(() => compile(withoutOffset, subjects), subjects);
  play(p, 10 * FRAME);
  const read = readBack(p.built.mix, s, p.built.mix.now);
  if ('error' in read) throw new Error(read.error);
  expect(read.pose.offset).toBeUndefined();
  expect(read.pose.turn).toBeGreaterThan(0);
});
