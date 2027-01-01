import { createHistory as tape } from '@weasel-js/history';
import { describe, expect, it, vi } from 'vitest';
import { sameOutput } from '../../../../src/engine/history/host-equal.js';
import { run } from '../../../../src/engine/mix/debug/driver-run.js';
import { apart, Baseline, snapshot } from '../../../../src/engine/mix/debug/outputs.js';
import type { Transport } from '../../../../src/engine/time/transport/transport.js';
import { kit, mix, patch, sum, watched } from '../../../../src/index.js';
import { checkDriver, type DriverMixOptions } from '../../../../src/testing.js';
import type { TapeMaker } from '../../../../src/types/history.js';

const K = kit({ x: sum() });
const ramp = patch<object, { x: number }>(4000, (p) => ({ x: p }), { writes: ['x'] });

const mixFor = (opts: DriverMixOptions) =>
  mix<object, { x: number }>(
    K,
    opts.transport ? { transport: opts.transport, name: opts.name } : opts,
  );

/** A driver that copies one subject's `x` out each frame, and counts owed ticks a way `by` says. */
function scene(by: 'played' | 'host', keep: 'bounded' | 'all' = 'bounded') {
  return {
    tape,
    restores: false,
    make(opts: DriverMixOptions) {
      const m = mix<object, { x: number }>(
        K,
        opts.transport ? { transport: opts.transport, name: opts.name } : opts,
      );
      const dot = {};
      m.cue({ patch: ramp, subjects: [dot], loop: true });
      let last = Number.NaN;
      let ticks = 0;
      const log: number[] = [];
      return {
        mix: m,
        frame() {
          const t = by === 'played' ? m.played : m.timestamp;
          if (!Number.isNaN(last)) ticks += Math.floor(t / 100) - Math.floor(last / 100);
          last = t;
          log.push(ticks);
          if (keep === 'bounded' && log.length > 60) log.shift();
        },
        output: () => ticks,
        size: () => log.length,
        limit: 60,
      };
    },
  };
}

describe('checkDriver', () => {
  it('closes every mix it made, so a debugger is told each is gone', () => {
    const open = new Set<number>();
    const stop = watched().on((c) => {
      if (c.kind === 'add') open.add(c.entry.id);
      else open.delete(c.id);
    });
    try {
      checkDriver(kicked(true));
    } finally {
      stop();
    }
    expect(open.size).toBe(0);
  });

  it('tears down each driver after its mix closes, even when a frame throws', () => {
    const live = new Set<number>();
    const stop = watched().on((change) => {
      if (change.kind === 'add') live.add(change.entry.id);
      else live.delete(change.id);
    });
    const closed: number[] = [];
    let made = 0;
    try {
      const problems = checkDriver({
        tape,
        restores: false,
        frames: 4,
        make(opts) {
          made++;
          const mix = mixFor(opts);
          return {
            mix,
            frame() {
              throw new Error('driver failed');
            },
            output: () => null,
            close: () => closed.push(live.size),
          };
        },
      });
      expect(problems).toEqual(['threw playing alone: driver failed']);
    } finally {
      stop();
    }
    expect(made).toBe(1);
    expect(closed).toEqual([0]);
  });

  for (const plays of [true, false])
    it(`reports a close that throws once, after ${plays ? 'clean' : 'failed'} playback, and closes the rest`, () => {
      let made = 0;
      let closed = 0;
      const problems = checkDriver({
        tape,
        restores: false,
        frames: 4,
        make(opts) {
          made++;
          return {
            mix: mixFor(opts),
            frame() {
              if (!plays) throw new Error('driver failed');
            },
            output: () => null,
            close() {
              closed++;
              throw new Error('world still held');
            },
          };
        },
      });
      expect(problems).toEqual([
        ...(plays ? [] : ['threw playing alone: driver failed']),
        'threw closing: world still held',
      ]);
      expect(closed).toBe(made);
    });

  it('shows how two outputs differ, whatever tells them apart', () => {
    const long = (end: unknown) => [...Array(90).fill(1), { end }];
    const f = () => 1;
    for (const [alone, shared, says] of [
      [{ x: undefined }, { y: undefined }, ['{"y":undefined}', '{"x":undefined}']],
      [new Array(2), new Array(3), ['[<3 holes>]', '[<2 holes>]']],
      [[undefined], new Array(1), ['[<hole>]', '[undefined]']],
      [[null], [undefined], ['[undefined]', '[null]']],
      [Object.assign([1], { n: 1 }), [1], ['[1]', '[1,"n":1]']],
      [0, -0, ['-0', '0']],
      ['NaN', Number.NaN, ['NaN', '"NaN"']],
      ['1n', 1n, ['1n', '"1n"']],
      [{ by: f }, { by: null }, ['{"by":null}', '{"by":[function f]}']],
      [long(1), long(2), ['2 at [90].end', '1 at [90].end']],
      [Array(90).fill(1), Array(91).fill(1), ['1 at [90]', 'nothing at [90]']],
      [
        `${'a'.repeat(90)}b`,
        `${'a'.repeat(90)}c`,
        ['"c" from character 90', '"b" from character 90'],
      ],
    ] as [unknown, unknown, [string, string]][]) {
      const problems = checkDriver({
        tape,
        frames: 4,
        restores: false,
        make(opts) {
          return { mix: mixFor(opts), frame() {}, output: () => (opts.transport ? shared : alone) };
        },
      });
      expect(problems).toEqual([
        `on a shared transport it puts out ${says[0]} at frame 0, where ${says[1]} alone`,
      ]);
    }
  });

  it('shows where an output that changes while paused differs, past what fits', () => {
    const problems = checkDriver({
      tape,
      frames: 4,
      restores: false,
      make(opts) {
        let n = 0;
        return {
          mix: mixFor(opts),
          frame: () => void n++,
          output: () => [...Array(90).fill(1), n],
        };
      },
    });
    expect(problems).toContain('at rate 0 it puts out 5 at [90], 2 frames after 4 at [90]');
  });

  it('accepts matching cyclic outputs and unavailable numbers', () => {
    expect(
      checkDriver({
        tape,
        frames: 4,
        restores: false,
        make(opts) {
          const result: { x: number; self?: unknown } = { x: Number.NaN };
          result.self = result;
          return { mix: mixFor(opts), frame() {}, output: () => result };
        },
      }),
    ).toEqual([]);
  });

  it('passes a driver that owes by mix.played and keeps a bounded log', () => {
    expect(checkDriver(scene('played'))).toEqual([]);
  });

  it('catches a driver that keeps time by the host clock, and a log that grows', () => {
    const problems = checkDriver(scene('host', 'all'));
    expect(problems.some((p) => p.startsWith('at rate 0'))).toBe(true);
    expect(problems.some((p) => p.startsWith('after a rebase'))).toBe(true);
    expect(
      problems.some((p) => /^it keeps 61 at frame 60, over its limit of 60 \(alone\)$/.test(p)),
    ).toBe(true);
  });

  it('passes a driver that puts out one object, rewritten in place each frame', () => {
    expect(
      checkDriver({
        tape,
        restores: false,
        make(opts: DriverMixOptions) {
          const m = mixFor(opts);
          const dot = {};
          m.cue({ patch: ramp, subjects: [dot], loop: true });
          const pose = { x: 0 };
          return {
            mix: m,
            frame() {
              pose.x = m.probe(dot).x;
            },
            output: () => pose,
          };
        },
      }),
    ).toEqual([]);
  });

  it('keeps each frame of a reused output holding a proxy, and sees it change while paused', () => {
    const problems = checkDriver({
      tape,
      restores: false,
      make(opts: DriverMixOptions) {
        const m = mixFor(opts);
        const pose = new Proxy({ x: 0 }, {});
        const out = { scene: { pose } };
        return {
          mix: m,
          frame() {
            pose.x = m.timestamp;
          },
          output: () => out,
        };
      },
    });
    expect(problems.some((p) => p.startsWith('at rate 0'))).toBe(true);
  });

  it('checks a driver whose first transport member belongs to a different mix', () => {
    const problems = checkDriver({
      tape,
      frames: 4,
      restores: false,
      make(opts) {
        const mix = mixFor(opts);
        const members = (opts.transport as Transport | undefined)?.members;
        return {
          mix,
          frame() {},
          output: () => members?.[0]?.name ?? opts.name,
        };
      },
    });
    expect(problems).toEqual([
      'on a shared transport it puts out "driver peer" at frame 0, where "driver" alone',
    ]);
  });

  it('compares a shared transport against a run alone that keeps the same history', () => {
    expect(
      checkDriver({
        tape,
        restores: false,
        make(opts: DriverMixOptions) {
          const m = mixFor(opts);
          if (opts.transport) opts.transport.rate = 100;
          else m.rate = 100;
          const kept: number[] = [];
          let last = Number.NaN;
          return {
            mix: m,
            frame() {
              if (m.now === last) return;
              last = m.now;
              kept.push(last);
              while ((kept[0] as number) < m.now - opts.history.ms) kept.shift();
            },
            output: () => (kept[kept.length - 1] as number) - (kept[0] as number),
          };
        },
      }),
    ).toEqual([]);
  });

  it('catches a log that gains an entry on the first frame paused', () => {
    const problems = checkDriver({
      tape,
      restores: false,
      output: 'log',
      make(opts: DriverMixOptions) {
        const m = mixFor(opts);
        const log: string[] = [];
        let was = Number.NaN;
        let flagged = false;
        return {
          mix: m,
          frame() {
            if (m.now !== was) log.push(`at ${m.played}`);
            else if (!flagged && m.rate === 0) {
              flagged = true;
              log.push('paused');
            }
            was = m.now;
          },
          output: () => log,
        };
      },
    });
    expect(problems).toEqual([expect.stringMatching(/^at rate 0 it puts out /)]);
  });

  it.each([false, true])('checks the first paused frame of a rolling log, nested %s', (nested) => {
    const problems = checkDriver({
      tape,
      frames: 60,
      restores: false,
      output: 'log',
      make(opts: DriverMixOptions) {
        const m = mixFor(opts);
        const log: number[] = [];
        let last = Number.NaN;
        let slipped = false;
        return {
          mix: m,
          frame() {
            if (m.now === last) {
              if (m.rate !== 0 || slipped) return;
              slipped = true;
            }
            if (log.length === 5) log.shift();
            log.push(slipped ? -1 : m.played);
            last = m.now;
          },
          output: () => (nested ? { events: log } : log),
        };
      },
    });
    expect(problems).toEqual([expect.stringMatching(/^at rate 0 it puts out /)]);
  });

  it.each([false, true])(
    'allows a frame to rewrite or clear its sliding window at pause, clear=%s',
    (clear) => {
      const problems = checkDriver({
        tape,
        frames: 60,
        restores: false,
        output: 'frame',
        make(opts) {
          const mix = mixFor(opts);
          return {
            mix,
            frame() {},
            output: () =>
              mix.rate === 0 && clear ? [] : [mix.played, mix.played + (mix.rate === 0 ? 0 : 16)],
          };
        },
      });
      expect(problems).toEqual([]);
    },
  );

  it('across a rebase, passes what a frame that moved nothing puts out, and checks the last frame', () => {
    const perFrame = checkDriver({
      tape,
      restores: false,
      make(opts: DriverMixOptions) {
        const m = mixFor(opts);
        let was = Number.NaN;
        let out = 0;
        return {
          mix: m,
          frame() {
            out = m.now !== was ? 1 : 0;
            was = m.now;
          },
          output: () => out,
        };
      },
    });
    expect(perFrame).toEqual([]);
    const lastWrong = checkDriver({
      tape,
      restores: false,
      make(opts: DriverMixOptions) {
        const m = mixFor(opts);
        return {
          mix: m,
          frame() {},
          output: () => (m.played >= 240 * 16 ? m.timestamp : m.played),
        };
      },
    });
    expect(lastWrong).toEqual([expect.stringMatching(/^after a rebase .* at frame 241,/)]);
  });

  it('passes a restoring driver whose mix runs at rate 2, or plays past a minute', () => {
    const doubled = {
      tape,
      restores: true,
      make(opts: DriverMixOptions) {
        const m = mixFor(opts);
        if (opts.transport) opts.transport.rate = 2;
        else m.rate = 2;
        const dot = {};
        m.cue({ patch: ramp, subjects: [dot], loop: true });
        return { mix: m, frame() {}, output: () => m.probe(dot).x };
      },
    };
    expect(checkDriver(doubled)).toEqual([]);
    expect(checkDriver({ ...doubled, frames: 2400 })).toEqual([]);
  });

  it('only makes a short-history run when the driver gives a size check', () => {
    expect(
      checkDriver({
        tape,
        frames: 4,
        restores: true,
        make(opts) {
          if (opts.history.ms < 2000) throw new Error('needs more history');
          return { mix: mixFor(opts), frame() {}, output: () => null };
        },
      }),
    ).toEqual([]);
  });

  it('counts what a short run keeps once history has filled', () => {
    expect(
      checkDriver({
        tape,
        restores: false,
        frames: 16,
        make(opts: DriverMixOptions) {
          const m = mixFor(opts);
          const kept: number[] = [];
          let last = Number.NaN;
          return {
            mix: m,
            frame() {
              if (m.now === last) return;
              last = m.now;
              kept.push(last);
              while ((kept[0] as number) < m.now - 1000) kept.shift();
            },
            output: () => 0,
            size: () => kept.length,
            limit: Math.ceil(opts.history.ms / 16) + 1,
          };
        },
      }),
    ).toEqual([]);
  });

  it('counts what a slow scene keeps once history has filled, and catches a short one keeping all', () => {
    const keeping = (rate: number, frames: number, bounded: boolean) =>
      checkDriver({
        tape,
        restores: false,
        frames,
        make(opts: DriverMixOptions) {
          const m = mixFor(opts);
          if (opts.transport) opts.transport.rate = rate;
          else m.rate = rate;
          const kept: number[] = [];
          let last = Number.NaN;
          return {
            mix: m,
            frame() {
              if (m.now === last) return;
              last = m.now;
              kept.push(last);
              while (bounded && (kept[0] as number) < m.now - 1000) kept.shift();
            },
            output: () => 0,
            size: () => kept.length,
            limit: Math.ceil(opts.history.ms / (16 * rate)) + 1,
          };
        },
      });
    expect(keeping(0.01, 240, true)).toEqual([]);
    expect(keeping(1, 16, false)).toEqual([
      expect.stringMatching(/^it keeps 65 at frame 64, over/),
    ]);
  });

  it('passes a bounded log however slowly it fills, and catches a leak however rarely it writes', () => {
    const keeping = (every: number, bound: number, limit: number, frames?: number) =>
      checkDriver({
        tape,
        restores: false,
        ...(frames === undefined ? {} : { frames }),
        make(opts) {
          const mix = mixFor(opts);
          return {
            mix,
            frame() {},
            output: () => null,
            size: () => Math.min(bound, Math.floor(mix.played / every)),
            limit,
          };
        },
      });
    // Both still filling as the check ends.
    expect(keeping(1000, 30, 30)).toEqual([]);
    expect(keeping(16, 1000, 1000)).toEqual([]);
    expect(keeping(5000, Infinity, 0, 16)).toEqual([
      'it keeps 1 at frame 313, over its limit of 0 (playing on alone)',
    ]);
    expect(keeping(10_000, Infinity, 1, 600)).toEqual([
      'it keeps 2 at frame 1250, over its limit of 1 (playing on alone)',
    ]);
  });

  it('asks for the limit of a driver that gives a size', () => {
    const problems = checkDriver({
      tape,
      frames: 4,
      restores: false,
      make: (opts) => ({ mix: mixFor(opts), frame() {}, output: () => null, size: () => 0 }),
    });
    expect(problems).toEqual([
      'it gives a size and no limit, the most it may keep, to check it by (alone)',
    ]);
  });

  it('catches stale output on the first draw after a backward seek', () => {
    const problems = checkDriver({
      tape,
      restores: true,
      frames: 16,
      make(opts) {
        const mix = mixFor(opts);
        let sought = Number.NaN;
        let out = 0;
        mix.onSeek((seek) => {
          sought = seek.at;
        });
        return {
          mix,
          frame() {
            if (mix.now !== sought) out = mix.now;
          },
          output: () => out,
        };
      },
    });
    expect(problems).toContainEqual(
      expect.stringMatching(/^after a seek back to frame 4, .* at frame 4,/),
    );
  });

  it('sizes replay history from playback with a taped rate change', () => {
    expect(
      checkDriver({
        tape,
        restores: true,
        make(opts) {
          const mix = mixFor(opts);
          return {
            mix,
            frame() {},
            output: () => mix.now,
            call: () =>
              mix.call('speed up', () => {
                mix.rate = 100;
              }),
          };
        },
      }),
    ).toEqual([]);
  });

  it('passes a driver whose frame work reads what its taped call set', () => {
    expect(
      checkDriver({
        tape,
        restores: true,
        make(opts: DriverMixOptions) {
          const m = mixFor(opts);
          const log: number[] = [];
          m.onSeek((s) => {
            if (s.back) log.splice(0, log.length, ...log.filter((seq) => seq <= s.frame));
          });
          let out = 0;
          return {
            mix: m,
            frame() {
              out = log.length;
            },
            output: () => out,
            call: () => m.call('latch', () => log.push(m.seq)),
          };
        },
      }),
    ).toEqual([]);
  });

  it('draws after two seeks even when the destination is the last frame of a paused run', () => {
    const problems = checkDriver({
      tape,
      restores: true,
      frames: 16,
      make(opts) {
        const mix = mixFor(opts);
        if (opts.transport === undefined) mix.rate = 0;
        else opts.transport.rate = 0;
        let seeks = 0;
        let out = 0;
        mix.onSeek(() => seeks++);
        return {
          mix,
          frame() {
            out = seeks >= 2 ? -1 : 0;
            seeks = 0;
          },
          output: () => out,
        };
      },
    });
    expect(problems).toContainEqual(
      expect.stringMatching(/with no frame between, .* at frame 16,/),
    );
  });

  /**
   * Reads out its mix's time, and in its frame work writes each rate of `turns` once, in order, as the
   * mix comes to that many frames in, or has stood there for `held` of them.
   */
  type Turn = [frames: number, rate: number, held?: number];
  const turning = (frames: number, turns: readonly Turn[], stale = false) => ({
    tape,
    restores: true,
    frames,
    make(opts: DriverMixOptions) {
      const m = mixFor(opts);
      const dot = {};
      m.cue({ patch: ramp, subjects: [dot], loop: true });
      const log: number[] = [];
      let next = 0;
      let held = 0;
      let played = 0;
      let sought = false;
      m.onSeek((s) => {
        if (s.back) log.splice(0, log.length, ...log.filter((seq) => seq <= s.frame));
        if (played > frames) sought = true;
      });
      return {
        mix: m,
        frame() {
          played++;
          const turn = turns[next];
          if (turn === undefined || m.now !== 1000 + 16 * turn[0] || held++ < (turn[2] ?? 0))
            return;
          next++;
          held = 0;
          if (opts.transport) opts.transport.rate = turn[1];
          else m.rate = turn[1];
        },
        output: () => [stale && sought ? 0 : m.now, m.probe(dot).x, log.length],
        call: () => m.call('kick', () => log.push(m.seq)),
      };
    },
  });

  it.each([
    ['turns back once, to where it began', 16, [[8, -1]]],
    ['turns back once and is on its way still', 240, [[150, -1]]],
    [
      'turns back at once past a quarter of the way, and on',
      240,
      [
        [100, -1],
        [10, 1],
      ],
    ],
    [
      'turns back and on twice',
      240,
      [
        [60, -1],
        [40, 1],
        [90, -1],
        [70, 1],
      ],
    ],
    [
      'turns back, on, and back, and is on its way still',
      240,
      [
        [60, -1],
        [40, 1],
        [150, -1],
      ],
    ],
    [
      'turns back, stands, and goes on',
      240,
      [
        [100, -1],
        [60, 0],
        [60, 1, 20],
      ],
    ],
  ] as [string, number, Turn[]][])(
    'passes a restoring driver whose scene %s',
    (_says, frames, turns) => {
      expect(checkDriver(turning(frames, turns))).toEqual([]);
    },
  );

  it.each([1, -1])('ends the pause comparison when the scene resumes at rate %s', (rate) => {
    const problems = checkDriver(
      turning(200, [
        [100, 0],
        [100, rate, 20],
      ]),
    );
    expect(problems.filter((problem) => problem.startsWith('at rate 0'))).toEqual([]);
  });

  it('still catches a stale output after a seek in a scene that reverses', () => {
    const problems = checkDriver(
      turning(
        240,
        [
          [100, -1],
          [10, 1],
        ],
        true,
      ),
    );
    expect(problems).toContainEqual(
      expect.stringMatching(/^after a seek back to frame \d+, drawing/),
    );
  });

  it('seeks a scene that starts paused back to each frame by its number', () => {
    expect(
      checkDriver({
        tape,
        restores: true,
        make(opts: DriverMixOptions) {
          const m = mixFor(opts);
          if (opts.transport) opts.transport.rate = 0;
          else m.rate = 0;
          const log: number[] = [];
          m.onSeek((s) => {
            if (s.back) log.splice(0, log.length, ...log.filter((seq) => seq <= s.frame));
          });
          return {
            mix: m,
            frame() {},
            output: () => log.length,
            call: () => m.call('latch', () => log.push(m.seq)),
          };
        },
      }),
    ).toEqual([]);
  });

  it('catches a tape that keeps no old future to switch back to', () => {
    const forgetful: TapeMaker = (adapter, opts) => {
      const h = tape(adapter as never, opts as never);
      return new Proxy(h, {
        get(target, key) {
          if (key === 'branches') return () => target.branches().filter((b) => b.current);
          const v = Reflect.get(target, key, target);
          return typeof v === 'function' ? v.bind(target) : v;
        },
      });
    };
    const problems = checkDriver({
      tape: forgetful,
      restores: true,
      make(opts: DriverMixOptions) {
        const m = mixFor(opts);
        return { mix: m, frame() {}, output: () => 0, call: () => m.call('nothing', () => {}) };
      },
    });
    expect(problems).toEqual([expect.stringMatching(/keeps no branch with the call/)]);
  });

  it('shows a bigint output that differs, rather than reporting a throw', () => {
    const problems = checkDriver({
      tape,
      restores: false,
      make(opts: DriverMixOptions) {
        const m = mixFor(opts);
        return { mix: m, frame() {}, output: () => (opts.transport ? 2n : 1n) };
      },
    });
    expect(problems).toEqual(['on a shared transport it puts out 2n at frame 0, where 1n alone']);
  });

  it('distinguishes unavailable numbers from null in a mismatch', () => {
    const problems = checkDriver({
      tape,
      frames: 4,
      restores: false,
      make(opts) {
        return {
          mix: mixFor(opts),
          frame() {},
          output: () => ({ x: opts.transport ? null : Number.NaN }),
        };
      },
    });
    expect(problems).toEqual([
      'on a shared transport it puts out {"x":null} at frame 0, where {"x":NaN} alone',
    ]);
  });

  it('reports a scene that throws when made for the call check, rather than throwing', () => {
    const scene = kicked(true);
    let made = 0;
    const problems = checkDriver({
      ...scene,
      make(opts: DriverMixOptions) {
        if (++made === 7) throw new Error('out of drivers');
        return scene.make(opts);
      },
    });
    expect(problems).toEqual(['threw across a seek past its call: out of drivers']);
  });

  it('draws a driver that does not restore where a seek back lands, and plays on, to a throw', () => {
    for (const [nth, said] of [
      [1, 'first draw'],
      [2, 'second frame'],
    ] as const) {
      const problems = checkDriver({
        tape,
        restores: false,
        make(opts: DriverMixOptions) {
          const m = mixFor(opts);
          const dot = {};
          m.cue({ patch: ramp, subjects: [dot], loop: true });
          let after = -1;
          m.onSeek((s) => {
            if (s.back) after = 0;
          });
          return {
            mix: m,
            frame() {
              if (after >= 0 && ++after === nth) throw new Error(`${said} after the seek`);
            },
            output: () => [m.probe(dot).x, after],
          };
        },
      });
      expect(problems).toEqual([`threw across a seek: ${said} after the seek`]);
    }
  });

  it('passes a driver putting its own calls on the tape, and catches one keeping them apart', () => {
    expect(checkDriver(kicked(true))).toEqual([]);
    expect(checkDriver({ ...kicked(true), frames: 2 })).toEqual([]);
    expect(checkDriver({ ...kicked(true), frames: 1 })).toEqual([]);
    const problems = checkDriver(kicked(false));
    expect(problems).toEqual([
      expect.stringMatching(/^after a seek back and a host call starting a new future/),
    ]);
  });
});

/**
 * A driver whose output is the subject's `x` and the kicks the host gave it so far, kept with the
 * frame each was given in and cut on a seek back. `taped` puts each kick on the mix's tape;
 * otherwise it keeps them only in its own log, which a seek back leaves for playing on.
 */
function kicked(taped: boolean) {
  return {
    tape,
    restores: true,
    make(opts: DriverMixOptions) {
      const m = mix<object, { x: number }>(
        K,
        opts.transport ? { transport: opts.transport, name: opts.name } : opts,
      );
      const dot = {};
      m.cue({ patch: ramp, subjects: [dot], loop: true });
      const log: { at: number; seq: number }[] = [];
      if (taped)
        m.onSeek((s) => {
          if (s.back) log.splice(0, log.length, ...log.filter((e) => e.seq <= s.frame));
        });
      const kick = () => log.push({ at: m.now, seq: m.seq });
      return {
        mix: m,
        frame() {},
        output: () => [m.probe(dot).x, log.filter((e) => e.at <= m.now).length],
        call: () => (taped ? m.call('kick', kick) : kick()),
      };
    },
  };
}

it.each([false, true])('catches one event emitted as playback pauses, nested=%s', (nested) => {
  const problems = checkDriver({
    tape,
    frames: 4,
    restores: false,
    output: 'log',
    make(opts) {
      const mix = mixFor(opts);
      const events = ['start'];
      return {
        mix,
        frame() {
          if (mix.rate === 0 && events.length === 1) events.push('stopped');
        },
        output: () => (nested ? { event: { events } } : events),
      };
    },
  });
  expect(problems).toEqual([expect.stringMatching(/^at rate 0/)]);
});

it('reads private scene getters and refuses unsafe frame counts', () => {
  class Scene {
    #frames: number;
    constructor(frames: number) {
      this.#frames = frames;
    }
    get frames() {
      return this.#frames;
    }
    get restores() {
      return this.#frames !== 0;
    }
    get tape() {
      return this.#frames !== 0 ? tape : tape;
    }
    make(opts: DriverMixOptions) {
      if (this.#frames === 0) throw new Error('not reached');
      return { mix: mixFor(opts), frame() {}, output: () => 0 };
    }
  }
  expect(checkDriver(new Scene(1))).toEqual([]);
  expect(() => checkDriver(new Scene(2 ** 53))).toThrow(/safe whole number/);
});

it('catches a leak behind a large fixed cache without sampling size-only output', () => {
  const problems = checkDriver({
    tape,
    frames: 4,
    restores: false,
    make(opts) {
      let frames = 0;
      return {
        mix: mixFor(opts),
        frame() {
          frames++;
        },
        output() {
          if (opts.history.ms === 1000) throw new Error('snapshot during size check');
          return 0;
        },
        size: () => 2000 + (opts.history.ms === 1000 ? frames : 0),
        limit: 2010,
      };
    },
  });
  expect(problems).toEqual([
    'it keeps 2011 at frame 10, over its limit of 2010 (playing on alone)',
  ]);
});

it('does not materialize old prefixes when a cumulative log clears', () => {
  const baseline = new Baseline();
  baseline.push([1]);
  const growing = [1, 2];
  const slice = vi.spyOn(growing, 'slice');
  baseline.push(growing);
  baseline.push([]);
  expect(slice).not.toHaveBeenCalled();
  expect(baseline.at(0)).toEqual([1]);
  expect(baseline.at(1)).toEqual([1, 2]);
  expect(baseline.at(2)).toEqual([]);
});

it('shares a growing nested log across frames and retains it when the log clears', () => {
  const baseline = new Baseline();
  const frame = (events: number[], tick: number) =>
    snapshot({ out: [{ tick, events: events.map((id) => ({ id })) }] });
  baseline.push(frame([1], 1));
  baseline.push(frame([1, 2], 2));
  baseline.push(frame([], 3));
  baseline.push(frame([4], 4));
  const first = baseline.at(0) as { out: { events: object[] }[] };
  const second = baseline.at(1) as typeof first;
  expect(first).toStrictEqual(frame([1], 1));
  expect(second).toStrictEqual(frame([1, 2], 2));
  expect(second.out[0]?.events[0]).toBe(first.out[0]?.events[0]);
  expect(baseline.at(2)).toStrictEqual(frame([], 3));
  expect(baseline.at(3)).toStrictEqual(frame([4], 4));
});

it('retains extra fields and holes in snapshots and baselines', () => {
  const r = Object.assign(new Array(1), { status: 'before' });
  const snapshotValue = snapshot(new Proxy(r, {})) as typeof r;
  expect(snapshotValue.status).toBe('before');
  expect(Object.hasOwn(snapshotValue, 0)).toBe(false);
  const baseline = new Baseline();
  baseline.push(r);
  baseline.push([undefined, 2]);
  expect(baseline.at(0)).toStrictEqual(r);
  const sparse = new Baseline();
  sparse.push(new Array(1));
  sparse.push([undefined, 2]);
  expect(Object.hasOwn(sparse.at(0) as object, 0)).toBe(false);
});

it('isolates shared output bytes while keeping their views and aliases', () => {
  const buffer = new SharedArrayBuffer(4);
  const bytes = new Uint8Array(buffer);
  const window = new DataView(buffer, 1, 2);
  bytes.set([1, 2, 3, 4]);
  const input = { bytes, window, map: new Map([['buffer', buffer]]) };
  const first = snapshot(input) as typeof input;
  bytes[1] = 20;
  expect([...first.bytes]).toEqual([1, 2, 3, 4]);
  expect(first.window.getUint8(0)).toBe(2);
  expect(first.window.buffer).toBe(first.bytes.buffer);
  expect(first.map.get('buffer')).toBe(first.bytes.buffer);
  expect(first.bytes.buffer).not.toBe(buffer);
});

it('copies an ordinary view from an output that has to use the fallback', () => {
  const bytes = new Uint8Array([1, 2]);
  const held = snapshot({ bytes, callback: () => {} });
  bytes[0] = 99;
  expect(held).toMatchObject({ bytes: { 0: 1, 1: 2 } });
});

it.each([
  ['date', (n: number) => new Date(n)],
  ['map', (n: number) => new Map([['value', n]])],
  ['set', (n: number) => new Set([n])],
] as const)('reports changed %s output beside a callable', (_name, value) => {
  const callback = () => 0;
  const problems = checkDriver({
    tape,
    frames: 4,
    restores: false,
    make(opts) {
      return {
        mix: mixFor(opts),
        frame() {},
        output: () => ({ callback, value: value(opts.transport ? 1 : 0) }),
      };
    },
  });
  expect(problems).toEqual([expect.stringMatching(/puts out .*1.* at frame 0, where .*0.* alone/)]);
});

it('compares sharing in checker outputs and throughout a growing baseline prefix', () => {
  const problems = checkDriver({
    tape,
    frames: 4,
    restores: false,
    make(opts) {
      const shared = { value: 1 };
      return {
        mix: mixFor(opts),
        frame() {},
        output: () => ({ a: shared, b: opts.transport ? { value: 1 } : shared }),
      };
    },
  });
  expect(problems).toEqual([expect.stringMatching(/^on a shared transport it puts out /)]);

  const baseline = new Baseline();
  const node = { value: 1 };
  baseline.push([node, node]);
  baseline.push([{ value: 1 }, { value: 1 }, 2]);
  const first = baseline.at(0) as unknown[];
  const second = baseline.at(1) as unknown[];
  expect(first[0]).toBe(first[1]);
  expect(second[0]).not.toBe(second[1]);
});

it('preserves references from an appended entry and a sibling back into a reused prefix', () => {
  const baseline = new Baseline();
  const a = { nested: { value: 1 } };
  const b = { nested: { value: 1 } };
  baseline.push({ items: [a], selected: a.nested });
  baseline.push({ items: [b, b.nested], selected: b.nested });
  const second = baseline.at(1) as {
    items: (typeof b | typeof b.nested)[];
    selected: typeof b.nested;
  };
  const [first, appended] = second.items;
  expect((first as typeof b).nested).toBe(appended);
  expect(second.selected).toBe(appended);
});

it('snapshots enumerable class fields next to a callable in driver output', () => {
  class Box {
    constructor(readonly value: number) {}
  }
  const callback = () => 0;
  const problems = checkDriver({
    tape,
    frames: 4,
    restores: false,
    make(opts) {
      return {
        mix: mixFor(opts),
        frame() {},
        output: () => ({ callback, box: new Box(opts.transport ? 1 : 0) }),
      };
    },
  });
  expect(problems).toEqual([expect.stringMatching(/^on a shared transport it puts out /)]);
});

it('checks a rolling log on the first sync after a rebase', () => {
  const problems = checkDriver({
    tape,
    frames: 12,
    restores: false,
    output: 'log',
    make(opts) {
      const m = mixFor(opts);
      let event = 0;
      let time = Number.NaN;
      return {
        mix: m,
        frame() {
          if (m.now !== time) event = m.now;
          else if (m.rate !== 0) event = -1;
          time = m.now;
        },
        output: () => [event],
      };
    },
  });
  expect(problems).toEqual([expect.stringMatching(/^after a rebase .* at frame 7,/)]);
});

it('preserves sharing and cycles through an error cause beside a callable', () => {
  const detail: { error?: Error } = {};
  const error = new Error('detail', { cause: detail });
  detail.error = error;
  const output = { callback: () => {}, detail, error };
  const held = snapshot(output) as typeof output;
  expect(held.error).not.toBe(error);
  expect(held.error.cause).toBe(held.detail);
  expect(held.detail.error).toBe(held.error);
});

it.each([false, true])(
  'keeps only surviving frame numbers after an explicit seek, shared %s',
  (shared) => {
    const played = run(
      {
        tape,
        restores: true,
        make(opts) {
          const m = mixFor(opts);
          const clock = opts.transport ?? m;
          let first = 0;
          return {
            mix: m,
            frame() {
              if (m.now === 1000) first = clock.seq;
              if (m.now === 1000 + 4 * 16 && clock.seq > first) clock.seek({ frame: first });
            },
            output: () => m.now,
          };
        },
      },
      shared,
      60_000,
    );
    try {
      for (let f = 0; f <= 6; f++) played.frame(f);
      expect(played.line.map(({ f }) => f)).toEqual([0, 5, 6]);
      expect(new Set(played.line.map(({ seq }) => seq)).size).toBe(3);
    } finally {
      played.r.mix.close();
    }
  },
);

it.each([1, 2])('resumes recorded playback after standing a reverse drive at rate %s', (rate) => {
  const played = run(
    {
      tape,
      restores: true,
      make(opts) {
        const m = mixFor(opts);
        m.rate = rate;
        return { mix: m, frame() {}, output: () => m.now };
      },
    },
    false,
    60_000,
  );
  const m = played.r.mix;
  try {
    for (let f = 0; f < 6; f++) played.frame(f);
    m.call('later', () => {});
    m.rate = -1;
    for (let f = 6; f < 8; f++) played.frame(f);
    const [first, second] = played.line;
    if (!first || !second) throw new Error('missing playback line');
    played.stand();
    played.seekBack(first);
    expect(played.frame(second.f)).toBe(second.time);
  } finally {
    m.close();
  }
});

it('allows a new branch to discard both the tested call and a later scene cue', () => {
  const base = kicked(true);
  expect(
    checkDriver({
      ...base,
      make(opts) {
        const driver = base.make(opts);
        const { mix: m } = driver;
        let cued = false;
        return {
          ...driver,
          frame() {
            if (!cued && m.now >= 1000 + 150 * 16) {
              cued = true;
              m.cue({ patch: ramp, name: 'late', loop: true });
            }
          },
          output: () => [driver.output(), m.voices().length],
        };
      },
    }),
  ).toEqual([]);
});

it.each(['shared', 'paused', 'ordinary history', 'shared without limit'] as const)(
  'checks driver size for %s',
  (scenario) => {
    const problems = checkDriver({
      tape,
      frames: 8,
      restores: false,
      make(opts) {
        const m = mixFor(opts);
        if (scenario === 'shared without limit')
          return {
            mix: m,
            frame() {},
            output: () => 0,
            ...(opts.transport && { size: () => 0 }),
          };
        return {
          mix: m,
          frame() {},
          output: () => 0,
          size: () =>
            Number(
              (scenario === 'shared' && opts.transport !== undefined) ||
                (scenario === 'paused' && m.rate === 0) ||
                (scenario === 'ordinary history' && opts.history.ms > 1000),
            ),
          limit: 0,
        };
      },
    });
    expect(problems).toEqual([
      expect.stringMatching(
        scenario === 'shared without limit'
          ? /size and no limit.*shared/
          : scenario === 'paused'
            ? /over its limit.*paused/
            : scenario === 'shared'
              ? /over its limit.*shared/
              : /over its limit.*alone/,
      ),
    ]);
  },
);

it('does not merge independent entries through prefixes at two paths', () => {
  const baseline = new Baseline();
  const shared = { n: 1 };
  baseline.push({ a: [shared], b: [shared] });
  const frame = { a: [{ n: 1 }], b: [{ n: 1 }, 2] };
  baseline.push(frame);
  expect(sameOutput(baseline.at(1), frame)).toBe(true);
});

it('keeps a reused prefix’s cycle pointing to the current log', () => {
  const baseline = new Baseline();
  const frame = (grow: boolean): unknown[] => {
    const log: unknown[] = [];
    log.push({ log });
    if (grow) log.push(2);
    return log;
  };
  baseline.push(frame(false));
  const second = frame(true);
  baseline.push(second);
  expect(sameOutput(baseline.at(1), second)).toBe(true);
});

it.each([(value: object) => new Map([['entry', value]]), (value: object) => new Set([value])])(
  'shares a growing collection log and preserves aliases into collections',
  (collection) => {
    const baseline = new Baseline();
    baseline.push([collection({ n: 1 })]);
    baseline.push([collection({ n: 1 }), collection({ n: 2 })]);
    const first = baseline.at(0) as unknown[];
    const second = baseline.at(1) as unknown[];
    expect(second[0]).toBe(first[0]);

    const values = [1, 2];
    const shared = { values, collection: collection(values) };
    baseline.push(shared);
    expect(sameOutput(baseline.at(2), shared)).toBe(true);
  },
);

it('checks outputs containing an application serializer and detached storage', () => {
  const toJSON = vi.fn(() => {
    throw new Error('only the application can serialize this value');
  });
  const problems = checkDriver({
    tape,
    frames: 4,
    restores: false,
    make(opts) {
      const buffer = new ArrayBuffer(8);
      const result = { view: new DataView(buffer), toJSON };
      structuredClone(buffer, { transfer: [buffer] });
      return { mix: mixFor(opts), frame() {}, output: () => result };
    },
  });
  expect(problems).toEqual([]);
  expect(toJSON).not.toHaveBeenCalled();
});

it('points past reordered fields to the changed event', () => {
  const common = Array<number>(90).fill(1);
  const left = { mode: 'on', ready: true, events: [...common, 'sent'] };
  const right = { ready: true, mode: 'on', events: [...common, 'skipped'] };
  expect(apart(left, right)).toEqual(['"sent" at .events[90]', '"skipped" at .events[90]']);
});

it('locates detached storage beyond the preview', () => {
  const detached = new ArrayBuffer(0);
  structuredClone(detached, { transfer: [detached] });
  const common = Array<number>(90).fill(1);
  expect(apart([...common, detached], [...common, new ArrayBuffer(0)])).toEqual([
    'detached storage at [90]',
    'attached storage at [90]',
  ]);
});

it('snapshots symbol-keyed data even without a callable field', () => {
  const key = Symbol('energy');
  const output = { nested: new Map([['pose', { [key]: { x: 1 } }]]) };
  const saved = snapshot(output);
  expect(sameOutput(saved, output)).toBe(true);
  const pose = output.nested.get('pose');
  if (pose !== undefined) pose[key].x = 2;
  expect(sameOutput(saved, output)).toBe(false);
});

it('shares log entries that contain two views of the same buffer', () => {
  const baseline = new Baseline();
  const entry = () => {
    const buffer = new ArrayBuffer(8);
    return { a: new Uint8Array(buffer), b: new Uint16Array(buffer) };
  };
  baseline.push([entry()]);
  baseline.push([entry(), entry()]);
  const [first] = baseline.at(0) as ReturnType<typeof entry>[];
  const [reused] = baseline.at(1) as ReturnType<typeof entry>[];
  expect(reused).toBe(first);
  expect(reused?.a.buffer).toBe(reused?.b.buffer);
});

it('keeps fresh opaque containers linked to the fresh part of the log', () => {
  const baseline = new Baseline();
  const first = new ArrayBuffer(8);
  const fresh = new ArrayBuffer(8);
  baseline.push([new Uint8Array(first)]);
  baseline.push([new Uint8Array(fresh), new Uint8Array(fresh)]);
  const [a, b] = baseline.at(1) as Uint8Array[];
  expect(a?.buffer).toBe(b?.buffer);
});

it('keeps a Map linked to an object also reached through a plain field', () => {
  const baseline = new Baseline();
  const entry = () => {
    const value = { n: 1 };
    return { value, map: new Map([['key', value]]) };
  };
  baseline.push([entry(), entry()]);
  baseline.push([entry(), entry(), entry()]);
  const first = baseline.at(0) as ReturnType<typeof entry>[];
  const next = baseline.at(1) as ReturnType<typeof entry>[];
  expect(next[0]).toBe(first[0]);
  for (const item of next) expect(item.map.get('key')).toBe(item.value);
});

it('shares a prefix whose entries refer to the same buffer', () => {
  const baseline = new Baseline();
  const entries = () => {
    const buffer = new ArrayBuffer(8);
    return [new Uint8Array(buffer), new Uint16Array(buffer)];
  };
  baseline.push(entries());
  baseline.push([...entries(), new Uint8Array(2)]);
  const prior = baseline.at(0) as ArrayBufferView[];
  const next = baseline.at(1) as ArrayBufferView[];
  expect(next[0]).toBe(prior[0]);
  expect(next[1]).toBe(prior[1]);
  expect(next[0]?.buffer).toBe(next[1]?.buffer);
});
