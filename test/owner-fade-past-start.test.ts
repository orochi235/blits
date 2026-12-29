import { createHistory } from '@weasel-js/history';
import { describe, expect, it } from 'vitest';
import { keys, mix, sum } from '../src/index.js';

const patch = () =>
  keys<string, { x: number }>(400, [
    { at: 0, delta: { x: 1 } },
    { at: 1, delta: { x: 1 } },
  ]);

describe.each([
  ['no history', undefined, true],
  ['history', { ms: 1e5, tape: createHistory }, true],
  ['no lanes', undefined, false],
] as const)('a fade past a voice’s start, its owner running back (%s)', (_, history, lanes) => {
  /** A voice from 100 on a clock that opens at 600 and runs back, past the start at 500, faded at 700. */
  const faded = () => {
    const m = mix<string, { x: number }>({ x: sum() }, { lanes, ...(history ? { history } : {}) });
    const owner = m.owns({ rate: -1, seek: 600 });
    const h = m.cue({ owner, start: 100, loop: 5, seek: 1000, patch: patch() });
    for (const t of [0, 400, 600]) m.sync(t);
    m.sync(700);
    h.fade({ over: 200 });
    return { m, h, owner };
  };
  const at = (m: ReturnType<typeof faded>['m'], t: number) => {
    m.sync(t);
    return m.probe('s').x;
  };

  it('runs to its end', () => {
    const { m, h } = faded();
    expect([700, 750, 800, 850].map((t) => at(m, t))).toEqual([1, 0.75, 0.5, 0.25]);
    expect(at(m, 900)).toBe(0);
    expect(h.state).toBe('done');
  });

  it('shows as much to a read ahead, and to timing', () => {
    const { m, h } = faded();
    expect(m.project(800).probe('s').x).toBe(0.5);
    expect(m.timing(h).shows?.to).toBe(900);
  });

  it('still hides one faded before it started', () => {
    const m = mix<string, { x: number }>({ x: sum() }, { lanes, ...(history ? { history } : {}) });
    const h = m.cue({ owner: m.owns({}), start: 300, patch: patch() });
    m.sync(0);
    h.fade({ over: 400 });
    expect(at(m, 200)).toBe(0);
    expect(at(m, 300)).toBe(0.25);
  });

  it.runIf(history !== undefined)('reads back as it showed, before its start and after', () => {
    const { m } = faded();
    m.sync(900);
    expect(m.project(800).probe('s').x).toBe(0.5);
    m.seek(700);
    // The host's clock runs on from 900, where the seek was made: this frame is mix time 850.
    expect(at(m, 1050)).toBe(0.25);
  });
});

it.each([false, true])(
  'waits for an anchored start canceled before opening (owner fade %s)',
  (own) => {
    const m = mix<string, { x: number }>({ x: sum() });
    m.sync(0);
    const owner = m.owns({});
    const voice = m.cue({ name: 'pending', score: 'scene', owner, patch: patch(), start: 100 });
    (own ? owner : voice).fade({ at: 50, over: own ? 40 : 50 });
    m.cue({
      name: 'follows',
      patch: patch(),
      anchor: { start: { of: { name: 'pending', score: 'scene' }, mark: 'start', by: -75 } },
    });
    const starts = m.marks(0, 200).filter((mark) => mark.mark === 'start');
    expect(starts.map((mark) => mark.name)).not.toContain('pending');
    expect(starts.map((mark) => mark.name)).not.toContain('follows');
  },
);

it('keeps a plain owner’s natural end ahead of a later scheduled fade', () => {
  const m = mix<string, { x: number }>({ x: sum() });
  m.sync(0);
  const owner = m.owns({ name: 'owner' });
  m.cue({ owner, patch: patch() });
  owner.fade({ at: 500, over: 100 });
  const last = () =>
    m
      .marks(0, 1000)
      .filter((mark) => mark.name === 'owner' && (mark.mark === 'out' || mark.mark === 'end'))
      .map((mark) => mark.timestamp);
  expect(last()).toEqual([400, 400]);
  m.cue({ owner, patch: patch(), start: 250 });
  expect(last()).toEqual([500, 600]);
});
