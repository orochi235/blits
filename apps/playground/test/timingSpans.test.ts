import { compile } from '@pg/blits/compile';
import { Player } from '@pg/blits/player';
import { timingOf } from '@pg/blits/timing';
import { lit, liveOf } from '@pg/blits/timingLive';
import { describe, expect, it } from 'vitest';
import { comp, group, subjects, voice } from './helpers';

describe('timingOf on spans', () => {
  it('says an empty span’s budget and order on its node, as on its box', () => {
    const c = comp(
      [],
      [group({ id: 's', kind: 'span', span: { duration: 2000, order: 'stagger' } })],
    );
    expect(timingOf(c).nodes.find((n) => n.id === 'group:s')?.detail).toBe(
      'span · 2000 ms · stagger · at 0 ms',
    );
  });
});

describe('queue edges', () => {
  it('wait on the last child’s out, where a fit starts the next one, not its end after a fade', () => {
    const pass = { kind: 'keys' as const, period: 500, stops: [{ at: 0, delta: { glow: 1 } }] };
    const c = comp(
      [
        voice({ id: 'a', patch: pass, loop: false, owner: 's', fade: { out: 200 } }),
        voice({ id: 'b', patch: pass, loop: false, owner: 's' }),
      ],
      [group({ id: 's', kind: 'span' })],
    );
    const e = timingOf(c).edges.find((x) => x.from === 'voice:a' && x.to === 'voice:b');
    expect(e?.mark).toBe('out');
    const p = new Player(() => compile(c, subjects), subjects, { levels: c.levels });
    p.seek(600);
    const met = lit(timingOf(c), liveOf(p.built, p.built.transport.timestamp)).edges.find(
      (x) => x.from === 'voice:a' && x.to === 'voice:b',
    )?.met;
    expect(met).toBe(true);
    expect(p.handleOf('a')?.state).toBe('fading');
  });
});

describe('stagger edges', () => {
  it('say a fit may shorten the share of a child that allows overlap under a budget', () => {
    const short = { kind: 'keys' as const, period: 100, stops: [{ at: 0, delta: { glow: 1 } }] };
    const span = (duration?: number) =>
      comp(
        [
          voice({ id: 'a', patch: short, loop: false, owner: 's' }),
          voice({ id: 'b', patch: short, loop: false, owner: 's', hints: { overlap: true } }),
        ],
        [
          group({
            id: 's',
            kind: 'span',
            span: { order: 'stagger', share: 0.5, ...(duration ? { duration } : {}) },
          }),
        ],
      );
    const label = (c: ReturnType<typeof span>) => timingOf(c).edges[0]?.label;
    expect(label(span(120))).toBe('up to 50% in · may spill');
    expect(label(span())).toBe('50% in');
  });
});

it('keeps the queue order when a custom fit has no duration budget', () => {
  const pass = { kind: 'keys' as const, period: 500, stops: [{ at: 0, delta: { glow: 1 } }] };
  const c = comp(
    [
      voice({ id: 'a', patch: pass, loop: false, owner: 's' }),
      voice({ id: 'b', patch: pass, loop: false, owner: 's', hints: { overlap: true } }),
    ],
    [
      group({
        id: 's',
        kind: 'span',
        span: { fit: [{ kind: 'code', code: '(_span, _kids, plan) => ({ ...plan, share: 0 })' }] },
      }),
    ],
  );
  expect(timingOf(c).edges[0]).toMatchObject({ mark: 'out', label: 'then' });
  const built = compile(c, subjects);
  built.transport.sync(0);
  built.transport.sync(600);
  expect(liveOf(built, 600).at('b', 'start')).toBe(500);
});

it('points the queue turn to the pass boundary when the predecessor fades early', () => {
  const pass = { kind: 'keys' as const, period: 1000, stops: [{ at: 0, delta: { glow: 1 } }] };
  const c = comp(
    [
      voice({
        id: 'a',
        patch: pass,
        loop: false,
        owner: 's',
        anchor: { out: 300 },
        fade: { out: 200 },
      }),
      voice({ id: 'b', patch: pass, loop: false, owner: 's' }),
    ],
    [group({ id: 's', kind: 'span' })],
  );
  expect(timingOf(c).edges[0]).toMatchObject({
    label: 'then · span fit',
    mark: 'coast',
    sets: 'turn',
  });
});

it('draws instant spill as a conditional turn and leaves a bypassed turn dark', () => {
  const pass = { kind: 'keys' as const, period: 1000, stops: [{ at: 0, delta: { glow: 1 } }] };
  const c = comp(
    [
      voice({ id: 'a', patch: pass, loop: false, owner: 's', hints: { priority: 'required' } }),
      voice({ id: 'b', patch: pass, loop: false, owner: 's', hints: { priority: 'weak' } }),
    ],
    [
      group({
        id: 's',
        kind: 'span',
        span: { duration: 500, priority: 'strong', spill: 'instant' },
      }),
    ],
  );
  const timing = timingOf(c);
  expect(timing.edges[0]?.label).toContain('may spill');
  const live = {
    host: 1000,
    at: (id: string, mark: string) => (id === 'a' && mark === 'out' ? 1000 : 0),
    phaseOf: () => 'live' as const,
    heardAt: () => undefined,
    idOf: () => undefined,
  };
  expect(lit(timing, live).edges[0]?.met).toBe(false);
});

it('only labels instant spill on forward leaf voices', () => {
  const patch = { kind: 'keys' as const, period: 1000, stops: [] };
  const c = comp(
    [
      voice({ id: 'first', patch, owner: 'queue' }),
      voice({ id: 'backward', patch, owner: 'queue', rate: -1 }),
    ],
    [
      group({ id: 'queue', kind: 'span', span: { duration: 400 } }),
      group({ id: 'nested', kind: 'span', owner: 'queue' }),
    ],
  );
  const turns = timingOf(c).edges.filter((edge) => edge.sets === 'turn');
  expect(turns).toHaveLength(2);
  expect(turns.every((edge) => !edge.label?.includes('may spill'))).toBe(true);
});
