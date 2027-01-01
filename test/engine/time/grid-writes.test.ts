import { createHistory as tape } from '@weasel-js/history';
import { describe, expect, it } from 'vitest';
import { Mixer } from '../../../src/engine/mix/mixer.js';
import { boundariesIn } from '../../../src/engine/time/grid.js';
import { keys, kit, mix, patch, sum, transport, watched } from '../../../src/index.js';
import type { Mix, MixOptions, Transport } from '../../../src/types.js';

type Dot = { id: number };
type Pose = { x: number };
const K = kit<Pose>({ x: sum() });
const dot = { id: 0 };
const history = { ms: 10_000, tape };
/** Writes its voice's elapsed time, so a probe shows the time the mix sampled at. */
const clock = patch<Dot, Pose>(1e9, (_p, _s, setting) => ({ x: setting.elapsed }), {
  writes: ['x'],
});

function on(t: Transport | undefined, opts: MixOptions<unknown, Dot> = {}) {
  const m = mix<Dot, Pose>(K, { transport: t, ...opts });
  m.cue({ patch: clock });
  return m;
}
const x = (m: Mix<Dot, Pose>) => m.probe(dot).x;

describe('grid writes', () => {
  it("keeps a member's grid equal to its transport's, for when the transport's is off", () => {
    const t = transport({ grid: 100, history });
    const a = on(t, { grid: 100 });
    const b = on(t);
    const c = on(t);
    t.sync(0);
    t.sync(130);
    b.grid = 100;
    // The transport's still wins while it is on.
    expect([x(a), x(b), x(c)]).toEqual([100, 100, 100]);
    expect(() => {
      t.grid = 50;
    }).toThrow(/grid/);
    t.sync(200);
    t.grid = 0;
    const reads = () => {
      t.sync(t.timestamp + 270 - t.now);
      return [x(a), x(b), x(c)];
    };
    expect(reads()).toEqual([200, 230, 270]);
    t.seek(150);
    expect([a.grid, b.grid, c.grid]).toEqual([100, 100, 100]);
    expect(reads()).toEqual([200, 230, 270]);
    t.seek(60);
    t.seek(270);
    expect([x(a), x(b), x(c)]).toEqual([200, 230, 270]);
  });

  it('counts the cells of an equal grid from where it is written, and a replay does too', () => {
    const m = on(undefined, { grid: 100, history });
    // Before the first sync the cells already count from 0, so this one changes nothing.
    m.grid = 100;
    m.sync(0);
    m.sync(130);
    m.grid = 100;
    expect(x(m)).toBe(130);
    expect(m.next(130)).toBe(230);
    m.sync(240);
    expect(x(m)).toBe(230);
    m.seek(110);
    expect(x(m)).toBe(100);
    m.grid = 100;
    expect([x(m), m.project(215).probe(dot).x]).toEqual([110, 210]);
    m.seek(240);
    expect(x(m)).toBe(230);
  });

  it('wakes every mix for a grid held over the tape, where one drops itself as it wakes', () => {
    const t = transport({ history });
    const [a, b] = [on(t), on(t)];
    t.sync(0);
    t.sync(500);
    on(t);
    t.sync(600);
    t.seek(200);
    t.sync(625);
    const woke: string[] = [];
    a.onWake(() => {
      woke.push('a');
      t.drop(a);
    });
    b.onWake(() => woke.push('b'));
    t.grid = 50;
    expect(woke).toEqual(['a', 'b']);
  });

  it('starts a grid held from a time a drive ran back past where it was written', () => {
    const m = on(undefined, { grid: 100, history });
    m.sync(0);
    m.sync(500);
    m.rate = -1;
    m.grid = 40;
    m.sync(550);
    expect([m.now, m.grid, x(m)]).toEqual([450, 100, 400]);
    m.rate = 0;
    m.sync(560);
    expect([m.now, m.grid, x(m)]).toEqual([450, 100, 400]);
    m.rate = 1;
    m.sync(560);
    expect(m.next(560)).toBeCloseTo(610, 6);
    m.sync(590);
    expect([m.grid, x(m)]).toEqual([100, 400]);
    m.sync(655);
    expect(m.now).toBeCloseTo(545);
    expect([m.grid, x(m)]).toEqual([40, 540]);
    // Taped from there, so a seek across it finds it again.
    m.sync(700);
    m.seek(470);
    expect([m.grid, x(m)]).toEqual([100, 400]);
    m.seek(585);
    expect([m.grid, x(m)]).toEqual([40, 580]);
  });

  it.each([25, 100, 0])('lets go of a grid held ahead for %s written before it', (grid) => {
    const m = on(undefined, { grid: 100, history });
    m.sync(0);
    m.sync(500);
    m.rate = -1;
    m.grid = 40;
    m.sync(550);
    m.rate = 1;
    m.sync(550);
    m.grid = grid;
    m.sync(700);
    expect(m.now).toBeCloseTo(600);
    expect(m.grid).toBe(grid);
    m.sync(720);
    expect(m.grid).toBe(grid);
  });

  it('keeps the latest grid written once a call cuts off the tape a held one stood over', () => {
    const m = on(undefined, { grid: 100, history });
    m.sync(0);
    m.sync(500);
    m.cue({ patch: clock });
    m.sync(600);
    m.seek(200);
    m.grid = 25;
    m.cue({ patch: clock });
    m.grid = 30;
    expect(m.grid).toBe(30);
    m.sync(650);
    expect(m.grid).toBe(30);
  });

  describe('held at both levels and then made for real', () => {
    /** Seeks back before a recorded call, runs `write`, and plays past the call. */
    const held = (recorded: (t: Transport, m: Mix<Dot, Pose>) => void, write: typeof recorded) => {
      const t = transport({ history });
      const m = on(t);
      recorded(t, m);
      t.sync(0);
      t.sync(500);
      on(t);
      t.sync(600);
      t.seek(200);
      write(t, m);
      t.sync(650);
      const grids = () => [t.grid, m.grid, x(m)];
      const short = grids();
      t.sync(1000);
      const past = grids();
      const made = t.now;
      // Taped as calls of their own, which a replay makes again.
      t.sync(1100);
      t.seek(100);
      t.seek(made);
      expect(grids()).toEqual(past);
      return { short, past };
    };
    it('a mix off, then the transport on', () => {
      const { short, past } = held(
        (_t, m) => {
          m.grid = 50;
        },
        (t, m) => {
          m.grid = 0;
          t.grid = 25;
        },
      );
      expect(short.slice(0, 2)).toEqual([25, 25]);
      expect(past.slice(0, 2)).toEqual([25, 25]);
    });
    it('the transport off, then a mix on', () => {
      const { past } = held(
        (t) => {
          t.grid = 50;
        },
        (t, m) => {
          t.grid = 0;
          m.grid = 25;
        },
      );
      expect(past.slice(0, 2)).toEqual([0, 25]);
    });
    it('both moved to one new grid', () => {
      const { past } = held(
        (t, m) => {
          m.grid = 50;
          t.grid = 50;
        },
        (t, m) => {
          t.grid = 0;
          m.grid = 0;
          t.grid = 25;
          m.grid = 25;
        },
      );
      expect(past.slice(0, 2)).toEqual([25, 25]);
    });
  });

  describe('on a mix dropped while its grid was held over the tape', () => {
    const dropped = (to: number) => {
      const t = transport({ history });
      const m = on(t);
      on(t);
      t.sync(0);
      t.sync(500);
      on(t);
      t.sync(600);
      t.seek(200);
      m.grid = 25;
      t.sync(650);
      t.drop(m);
      t.sync(to);
      expect(t.has(m)).toBe(false);
      expect(m.grid).toBe(25);
      return { t, m };
    };
    it('a seek that leaves it off changes neither its grid nor what it reads', () => {
      const { t, m } = dropped(660);
      const was = [m.now, m.grid, x(m), m.project(m.now).probe(dot).x];
      t.sync(700);
      const kept = t.now;
      t.sync(740);
      t.seek(kept);
      expect(t.has(m)).toBe(false);
      expect([m.now, m.grid, x(m), m.project(m.now).probe(dot).x]).toEqual(was);
      // Read back or put back from before the drop, it is on the grids the tape recorded.
      expect(t.project(210).of(m).probe(dot).x).toBe(210);
      const entry = watched()
        .entries()
        .find((entry) => entry.mix === (m as unknown));
      expect(entry?.sampledAt?.(210)).toBe(210);
      expect(entry?.read(dot, 210)).toEqual({ x: 210 });
      t.seek(210);
      expect(t.has(m)).toBe(true);
      expect([m.grid, x(m)]).toEqual([0, 210]);
    });

    it.each([660, 1100])('a seek back that restores it ends the held grid, from host %s', (to) => {
      const { t, m } = dropped(to);
      t.seek(225);
      expect(t.has(m)).toBe(true);
      expect([m.grid, x(m)]).toEqual([0, 225]);
    });
    it('a drive back that restores it keeps it, until a seek', () => {
      const { t, m } = dropped(660);
      t.rate = -1;
      t.sync(690);
      expect([t.now, t.has(m), m.grid, x(m)]).toEqual([230, true, 25, 225]);
      t.seek(215);
      expect([m.grid, x(m)]).toEqual([0, 215]);
    });
  });

  it("holds a mix's grid over one recorded later on its transport, either way", () => {
    const t = transport({ history });
    const [a, b] = [on(t), on(t)];
    t.sync(0);
    t.sync(500);
    t.grid = 40;
    t.sync(700);
    on(t);
    t.sync(800);
    t.seek(200);
    a.grid = 25;
    const ahead = t.project(570);
    expect([ahead.of(a).probe(dot).x, ahead.of(b).probe(dot).x]).toEqual([550, 540]);
    const run = a.trace(450, 560).of(dot, 'x');
    expect(run.at.filter((at, i) => run.value[i] !== run.value[i - 1] && at > 450)).toEqual([
      475, 500, 525, 550,
    ]);
    t.sync(1160);
    expect([t.now, a.grid, b.grid, x(a), x(b)]).toEqual([560, 25, 40, 550, 540]);
    expect([a.next(1160), b.next(1160), t.next(1160)]).toEqual([1175, 1180, 1175]);
    t.rate = -1;
    t.sync(1180);
    expect([t.now, a.grid, b.grid, x(a), x(b)]).toEqual([540, 25, 40, 525, 540]);
    t.sync(1230);
    expect([t.now, a.grid, b.grid, x(a), x(b)]).toEqual([490, 25, 0, 475, 490]);
    t.rate = 1;
    t.sync(1300);
    expect([t.now, a.grid, b.grid]).toEqual([560, 25, 40]);
    // Past the last recorded call, the recorded one wins.
    t.sync(1500);
    expect([a.grid, b.grid]).toEqual([40, 40]);
  });

  it("reads the transport's cells through an equal grid held on a mix while it was on", () => {
    const t = transport({ grid: 100, history });
    const a = on(t);
    t.sync(0);
    t.sync(500);
    on(t);
    t.sync(600);
    t.seek(230);
    a.grid = 100;
    expect(x(a)).toBe(200);
  });

  describe('next, with recorded calls ahead', () => {
    const recorded = (call: (t: Transport, m: Mix<Dot, Pose>) => void) => {
      const t = transport({ grid: 100, history });
      const m = on(t);
      t.sync(0);
      t.sync(250);
      call(t, m);
      t.sync(500);
      t.seek(225);
      const next = () => {
        expect(m.next(t.timestamp)).toBe(t.next(t.timestamp));
        return m.next(t.timestamp);
      };
      return { t, m, next };
    };
    it('answers no later than a recorded grid change', () => {
      const { t, next } = recorded((on) => {
        on.grid = 10;
      });
      expect(next()).toBe(525);
      t.sync(525);
      expect([t.grid, next()]).toEqual([10, 535]);
    });
    it('answers no later than a recorded cue or rate', () => {
      expect(recorded((_t, m) => m.cue({ patch: clock })).next()).toBe(525);
      expect(
        recorded((on) => {
          on.rate = 4;
        }).next(),
      ).toBe(525);
    });
    it('goes by a rate the host set after the seek, and answers never for a call it runs from', () => {
      const { t, next } = recorded((_t, m) => m.cue({ patch: clock }));
      t.rate = 0.5;
      expect(next()).toBe(550);
      t.rate = 0;
      t.sync(510);
      expect(next()).toBe(Number.POSITIVE_INFINITY);
      t.rate = -1;
      // Back to the start of its cell, from 225.
      expect(next()).toBe(535);
    });
    it('answers a timestamp past the call with itself', () => {
      const { t, m } = recorded((_t, m) => m.cue({ patch: clock }));
      expect(m.next(t.timestamp + 100)).toBe(t.timestamp + 100);
    });
  });

  it('answers next for a transport with no mix by its own grid and clock', () => {
    const t = transport({ grid: 100 });
    expect(t.next(0)).toBe(0);
    t.sync(0);
    t.sync(30);
    expect(t.next(30)).toBe(100);
    t.rate = 2;
    expect(t.next(30)).toBe(65);
    t.rate = 0;
    expect(t.next(30)).toBe(Number.POSITIVE_INFINITY);
    t.rate = -1;
    expect(t.next(30)).toBe(60);
    t.grid = 0;
    expect(t.next(30)).toBe(30);
  });

  it.each([false, true])(
    'keeps the grids a clock with no mix runs or seeks back to (%s)',
    (had) => {
      const t = transport({ grid: 100 });
      const m = had ? on(t) : undefined;
      t.sync(0);
      t.sync(100);
      t.grid = 50;
      t.sync(130);
      t.grid = 40;
      t.grid = 30;
      t.sync(150);
      if (m !== undefined) t.drop(m);
      t.rate = -1;
      expect([t.grid, t.next(150)]).toEqual([30, 170]);
      t.sync(180);
      expect([t.now, t.grid, t.next(180)]).toEqual([120, 50, 200]);
      t.sync(220);
      expect([t.now, t.grid, t.next(220)]).toEqual([80, 100, 300]);
      t.seek(140);
      expect(t.grid).toBe(30);
      t.seek(60);
      expect(t.grid).toBe(100);
      // Set behind the later ones, it stands from there on.
      t.grid = 20;
      t.rate = 1;
      t.sync(300);
      expect([t.now, t.grid]).toEqual([140, 20]);
      t.seek(50);
      expect(t.grid).toBe(100);
    },
  );
});

it('revisits frozen voices when removing the transport grid moves the sample back', () => {
  const t = transport();
  const m = on(t, { grid: 100 });
  t.sync(0);
  const h = m.cue({
    patch: patch<Dot, Pose>(50, () => ({ x: 1 }), { writes: ['x'] }),
    freeze: 'after',
  });
  t.sync(60);
  t.grid = 100;
  t.sync(60);
  expect(h.state).toBe('frozen');
  t.grid = 0;
  t.sync(60);
  expect(h.state).toBe('live');
  m.close();
});

it('keeps the recorded member grid when neither held grid can be promoted', () => {
  const t = transport({ history });
  const m = on(t);
  t.sync(0);
  t.sync(550);
  m.grid = 50;
  t.sync(600);
  t.seek(500);
  m.grid = 20;
  t.rate = -1;
  t.sync(t.timestamp + 100);
  expect(t.now).toBeCloseTo(400);
  t.grid = 25;
  t.rate = 1;
  t.sync(t.timestamp + 210);
  expect([t.grid, m.grid]).toEqual([0, 50]);
});

it('projects with the recorded grid when the last call discards a conflicting hold', () => {
  const t = transport({ history });
  const m = on(t);
  t.sync(0);
  t.sync(500);
  t.grid = 40;
  t.sync(600);
  t.seek(200);
  m.grid = 20;
  expect(m.project(455).probe(dot).x).toBe(440);
  const projected = m.project(610).probe(dot).x;
  t.sync(t.timestamp + 410);
  expect(x(m)).toBe(580);
  expect(projected).toBe(580);
});

it.each([false, true])(
  'retargets from the latest read after removing the transport grid (pull: %s)',
  (pull) => {
    const t = transport();
    const m = mix<Dot, Pose>(K, { transport: t, grid: 100 });
    t.sync(0);
    const mover = m.cue({ patch: clock });
    const out = new Float64Array(1);
    const read = () => {
      if (!pull) return x(m);
      m.pull([dot], { x: out });
      return out[0];
    };
    t.sync(60);
    t.grid = 100;
    t.sync(60);
    expect(read()).toBe(60);
    t.grid = 0;
    t.sync(60);
    expect(read()).toBe(0);
    mover.weight = 0;
    m.cue({ patch: keys(100, [{ at: 1, delta: { x: 100 } }]), from: 'current' });
    expect(x(m)).toBe(0);
  },
);

it('schedules a shared cell boundary after a masked member sheds its baseline', () => {
  const t = transport({ grid: 100 });
  const m = on(t);
  t.sync(0);
  t.sync(150);
  m.grid = 100;
  t.sync(160);
  expect(m.next(160)).toBe(200);
});

it('keeps equivalent cells across an aligned shared to member switch', () => {
  const t = transport();
  t.sync(0);
  t.sync(4);
  t.grid = 4;
  t.sync(6);
  t.grid = 0;
  t.seek(5);
  const m = on(t, { grid: 4 });
  expect(m).toBeInstanceOf(Mixer);
  expect(boundariesIn(m as Mixer<Dot, Pose>, 5, 13, 4)).toEqual([8, 12]);
});

it('promotes a member hold that fits the surviving shared grid', () => {
  const t = transport({ history });
  const [a, b] = [on(t), on(t)];
  t.sync(0);
  t.sync(550);
  b.grid = 50;
  t.grid = 50;
  t.sync(600);
  t.seek(500);
  a.grid = 50;
  t.rate = -1;
  t.sync(t.timestamp + 100);
  t.grid = 25;
  t.rate = 1;
  t.sync(t.timestamp + 210);
  expect(t.grid).toBe(50);
  t.grid = 0;
  expect(a.grid).toBe(50);
});

it('checks grid writes inside recorded calls when a mix joins after rewind', () => {
  const t = transport({ history });
  const m = on(t);
  t.sync(0);
  t.sync(500);
  m.call('grid', () => {
    t.grid = 40;
    t.grid = 0;
  });
  t.sync(600);
  t.seek(200);
  expect(() => on(t, { grid: 25 })).toThrow(/grid of 25 ms/);
  expect(() => on(t, { grid: 40 })).not.toThrow();
});

it('replays shared grid writes before a conflicting member joined', () => {
  const t = transport({ history });
  const m = on(t);
  t.sync(0);
  t.sync(300);
  t.grid = 40;
  t.sync(500);
  t.grid = 0;
  on(t, { grid: 25 });
  t.sync(600);
  t.seek(200);
  expect(m.project(400).probe(dot).x).toBe(380);
  t.sync(t.timestamp + 200);
  expect(t.grid).toBe(40);
  expect(x(m)).toBe(380);
});

it('finds a retained resume when asking for the next gridless sample during a pause', () => {
  const m = on(undefined, { history });
  m.sync(0);
  m.sync(100);
  m.rate = 0;
  m.sync(200);
  m.rate = 1;
  m.sync(250);
  expect(m.next(150)).toBe(200);
});
