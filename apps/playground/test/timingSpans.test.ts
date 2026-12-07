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
