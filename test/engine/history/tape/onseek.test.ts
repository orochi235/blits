import { createHistory as tape } from '@weasel-js/history';
import { describe, expect, it } from 'vitest';
import { kit, last, sum } from '../../../../src/engine/fold/channels.js';
import { cuedEarly } from '../../../../src/engine/history/seek/cut.js';
import {
  pruneTape,
  type ReplayReads,
  replay,
  replayPosition,
  stampEntry,
} from '../../../../src/engine/history/tape/tape.js';
import { WakeHistory } from '../../../../src/engine/history/tape/wakes.js';
import { watched } from '../../../../src/engine/mix/debug/watch.js';
import { type Mixer, mix } from '../../../../src/engine/mix/mixer.js';
import { type Transport, transport } from '../../../../src/engine/time/transport/transport.js';
import type { Handle, Mix, Sought } from '../../../../src/types.js';
import { tween } from '../../../../src/values/motion/motion.js';
import { patch } from '../../../../src/values/motion/patch.js';
import { messages, thrownLater } from '../../../later.js';

const K = kit<{ x: number }>({ x: sum() });
const ramp = patch<object, { x: number }>(1000, (p) => ({ x: p }), { writes: ['x'] });
const history = { ms: 10_000, tape };

/** A mix playing a ramp on `dot`, synced every 100 ms from 0 to `to`. */
function played(to: number) {
  const m = mix<object, { x: number }>(K, { history, name: 'm' });
  const dot = {};
  m.cue({ patch: ramp, subjects: [dot] });
  for (let t = 0; t <= to; t += 100) m.sync(t);
  return { m, dot, x: () => m.probe(dot).x };
}

function seekFrom100(
  t: Pick<Transport, 'rate' | 'seek' | 'sync'>,
  m: Mix<object, { x: number }>,
  via: 'seek' | 'drive' | 'hold',
) {
  if (via === 'drive') {
    t.rate = -1;
    return () => t.sync(200);
  }
  if (via === 'hold') {
    const entry = watched()
      .entries()
      .find(({ mix }) => mix === m);
    const hold = entry?.hold();
    if (hold === undefined) throw new Error('missing watched mix');
    return () => {
      hold.seek(0);
      hold.free();
    };
  }
  return () => t.seek(0);
}

describe('onSeek', () => {
  it('tells where each seek landed, back or forward, with no sync between, read at the time sought', () => {
    const { m, x } = played(800);
    const heard: (Sought & { x: number; now: number })[] = [];
    m.onSeek((s) => heard.push({ ...s, x: x(), now: m.now }));
    const kept = m.seq - 4;
    m.seek(400);
    m.seek(600);
    expect(heard).toEqual([
      { at: 400, frame: kept, back: true, x: 0.4, now: 400 },
      { at: 600, frame: m.seq, back: false, x: 0.6, now: 600 },
    ]);
  });

  it('tells the transport and every mix on it, and stops once unsubscribed', () => {
    const t = transport({ history });
    const a = mix<object, { x: number }>(K, { transport: t, name: 'a' });
    const b = mix<object, { x: number }>(K, { transport: t, name: 'b' });
    for (let at = 0; at <= 500; at += 100) t.sync(at);
    const heard: string[] = [];
    t.onSeek((s) => heard.push(`t ${s.at}`));
    const off = a.onSeek((s) => heard.push(`a ${s.at}`));
    b.onSeek((s) => heard.push(`b ${s.at}`));
    t.seek(200);
    off();
    t.seek(300);
    expect(heard).toEqual(['t 200', 'a 200', 'b 200', 't 300', 'b 300']);
  });

  it.each(['seek', 'drive', 'hold'] as const)(
    'skips a mix dropped before its turn to hear a seek via %s',
    (via) => {
      const t = transport({ history });
      const m = mix<object, { x: number }>(K, { transport: t });
      t.sync(0);
      t.sync(100);
      const seek = seekFrom100(t, m, via);
      const heard: Sought[] = [];
      m.onSeek((s) => heard.push(s));
      t.onSeek(() => t.drop(m));
      seek();
      expect(heard).toEqual([]);
    },
  );

  it.each(['seek', 'drive', 'hold'] as const)(
    'takes seek listeners before delivering wakes via %s',
    (via) => {
      const t = transport({ history });
      const m = mix<object, { x: number }>(K, { transport: t });
      const heard: string[] = [];
      t.sync(0);
      t.sync(100);
      let armed = false;
      const off = m.onWake(() => {
        if (!armed) return;
        off();
        heard.push('wake');
        m.onSeek(() => heard.push('existing mix'));
        mix(K, { transport: t }).onSeek(() => heard.push('new mix'));
      });
      const seek = seekFrom100(t, m, via);
      m.onSeek(() => heard.push('seek'));
      armed = true;
      seek();
      // A drive's sync suppresses wakes, but it still tells the landed seek.
      expect(heard).toEqual(via === 'drive' ? ['seek'] : ['wake', 'seek']);
    },
  );

  it('takes off only its own registration, however often it is called', () => {
    const { m } = played(400);
    let heard = 0;
    const fn = () => heard++;
    const off = m.onSeek(fn);
    m.onSeek(fn);
    off();
    off();
    m.seek(200);
    expect(heard).toBe(1);
  });

  it('does not call a seek or wake listener taken off earlier in the same dispatch', () => {
    const t = transport({ history });
    const m = mix<object, { x: number }>(K, { transport: t });
    const heard: string[] = [];
    for (const on of [t, m]) {
      const offs: (() => void)[] = [];
      on.onSeek(() => offs[0]?.());
      offs.push(on.onSeek(() => heard.push('seek')));
      on.onWake(() => offs[1]?.());
      offs.push(on.onWake(() => heard.push('wake')));
    }
    t.sync(0);
    t.sync(100);
    m.cue({ patch: ramp });
    t.sync(200);
    t.seek(100);
    expect(heard).toEqual([]);
  });

  it('keeps the order of a surviving duplicate seek registration', () => {
    const { m } = played(400);
    const heard: string[] = [];
    const first = () => heard.push('first');
    m.onSeek(first);
    m.onSeek(() => heard.push('second'));
    m.onSeek(first)();
    m.seek(200);
    expect(heard).toEqual(['first', 'second']);
  });

  it('does not tell a mix that joined in a transport listener of the seek that landed before it', () => {
    const t = transport({ history });
    mix<object, { x: number }>(K, { transport: t, name: 'a' });
    for (let at = 0; at <= 500; at += 100) t.sync(at);
    const heard: string[] = [];
    t.onSeek(() => {
      const late = mix<object, { x: number }>(K, { transport: t, name: 'late' });
      late.onSeek((s) => heard.push(`late ${s.at}`));
    });
    t.seek(200);
    expect(heard).toEqual([]);
  });

  for (const lanes of [true, false]) {
    it(`tells a listener added during a dispatch, on any mix, of the next event only${lanes ? '' : ', without lanes'}`, () => {
      const t = transport({ history });
      const a = mix<object, { x: number }>(K, { transport: t, name: 'a', lanes });
      const b = mix<object, { x: number }>(K, { transport: t, name: 'b', lanes });
      for (let at = 0; at <= 500; at += 100) t.sync(at);
      const heard: string[] = [];
      const offs = [
        t.onSeek(() => b.onSeek((s) => heard.push(`from t ${s.at}`))),
        a.onSeek(() => b.onSeek((s) => heard.push(`from a ${s.at}`))),
        a.onWake(() => t.onWake(() => heard.push('woken'))),
      ];
      t.seek(200);
      t.sync(600);
      expect(heard).toEqual([]);
      for (const off of offs) off();
      a.touch({});
      t.seek(100);
      expect(heard).toContain('from t 100');
      expect(heard).toContain('from a 100');
      expect(heard).toContain('woken');
    });

    it(`stops telling a seek once a listener seeks again, so the last heard is where it stands${lanes ? '' : ', without lanes'}`, () => {
      const m = mix<object, { x: number }>(K, { history, name: 'm', lanes });
      m.cue({ patch: ramp, subjects: [{}] });
      for (let t = 0; t <= 800; t += 100) m.sync(t);
      const heard: number[] = [];
      m.onSeek((s) => {
        if (s.at === 400) m.seek(200);
      });
      m.onSeek((s) => heard.push(s.at));
      m.seek(400);
      expect(m.now).toBe(200);
      expect(heard).toEqual([200]);
    });

    it(`goes on past a listener that throws, to every mix on the transport${lanes ? '' : ', without lanes'}`, () => {
      const t = transport({ history });
      const a = mix<object, { x: number }>(K, { transport: t, name: 'a', lanes });
      const b = mix<object, { x: number }>(K, { transport: t, name: 'b', lanes });
      for (let at = 0; at <= 500; at += 100) t.sync(at);
      const heard: string[] = [];
      a.onSeek(() => {
        throw new Error('a');
      });
      a.onSeek((s) => heard.push(`a ${s.at}`));
      b.onSeek((s) => heard.push(`b ${s.at}`));
      const errors = thrownLater(() => t.seek(200));
      expect(messages(errors)).toEqual(['a']);
      expect(heard).toEqual(['a 200', 'b 200']);
    });
  }
});

describe('call', () => {
  /** A mix with a log a driver's call writes to, and a seek handler cutting it as a driver would. */
  function driven() {
    const { m, dot, x } = played(0);
    const log: { at: number; seq: number; v: number }[] = [];
    m.onSeek((s) => {
      if (s.back) log.splice(0, log.length, ...log.filter((e) => e.seq <= s.frame));
    });
    const kick = (v: number) => m.call('kick', () => log.push({ at: m.now, seq: m.seq, v }));
    return { m, dot, x, log, kick, ats: () => log.map((e) => [e.at, e.v]) };
  }

  it('makes the call now, and again as the mix plays past it after a seek back', () => {
    const d = driven();
    for (let t = 100; t <= 800; t += 100) {
      d.m.sync(t);
      if (t === 300) d.kick(1);
      if (t === 500) d.kick(2);
    }
    expect(d.ats()).toEqual([
      [300, 1],
      [500, 2],
    ]);
    d.m.seek(200);
    expect(d.ats()).toEqual([]);
    for (let t = 900; t <= 1200; t += 100) d.m.sync(t);
    expect(d.ats()).toEqual([
      [300, 1],
      [500, 2],
    ]);
  });

  it('replays a call labeled jump at its own time, as any other', () => {
    const d = driven();
    for (let t = 100; t <= 500; t += 100) {
      d.m.sync(t);
      if (t === 300) d.m.call('jump', () => d.log.push({ at: d.m.now, seq: d.m.seq, v: 1 }));
    }
    d.m.seek(200);
    const seen: number[] = [];
    for (let t = 550; t <= 800; t += 50) {
      d.m.sync(t);
      seen.push(d.m.now);
    }
    expect(seen).toEqual([250, 300, 350, 400, 450, 500]);
    expect(d.ats()).toEqual([[300, 1]]);
  });

  it('replays a call made in a rebased frame at the mix time it was made at', () => {
    const d = driven();
    const seen: number[] = [];
    d.m.sync(100);
    d.m.rebase();
    d.m.sync(5000);
    d.m.call('drv', () => seen.push(d.m.now));
    d.m.sync(5050);
    expect(d.m.now).toBe(150);
    d.m.seek(0);
    d.m.sync(5150);
    d.m.sync(5250);
    expect(seen).toEqual([100, 100]);
    expect(d.m.now).toBe(200);
  });

  it('holds a grouped rebase in the frame where it took effect', () => {
    const d = driven();
    d.m.sync(100);
    d.m.call('resume', () => d.m.rebase());
    d.m.sync(200);
    expect(d.m.now).toBe(100);
    d.m.sync(250);
    expect(d.m.now).toBe(150);
    d.m.seek(0);
    const base = d.m.timestamp;
    d.m.sync(base + 150);
    expect(d.m.now).toBe(100);
    const t = (d.m as Mixer<object, { x: number }>).transport;
    d.m.seek({ frame: d.m.seq });
    expect(t.time(base + 175)).toBe(100);
    expect(t.when(125)).toBeCloseTo(base + 225);
    expect(t.leaves(base + 175, 125, 0)).toBeCloseTo(base + 225);
    expect(t.replaysAt).toBeCloseTo(base + 200);
    d.m.sync(base + 175);
    expect(d.m.now).toBe(100);
    d.m.sync(base + 200);
    expect(d.m.now).toBe(100);
    d.m.sync(base + 250);
    expect(d.m.now).toBe(150);
  });

  it('keeps the remaining replay pause when the host rebases again', () => {
    const d = driven();
    d.m.sync(100);
    d.m.call('resume', () => d.m.rebase());
    d.m.sync(200);
    d.m.sync(250);
    d.m.seek(0);
    const base = d.m.timestamp;
    d.m.sync(base + 150);
    d.m.rebase();
    d.m.sync(base + 1150);
    d.m.sync(base + 1175);
    expect(d.m.now).toBe(100);
    d.m.sync(base + 1225);
    expect(d.m.now).toBeCloseTo(125);
  });

  it.each([[[150, 200]], [[125, 150, 175, 200]], [[200]], [[250]]])(
    'holds resume-frame calls through the recorded rebase pause (%j)',
    (steps) => {
      const d = driven();
      d.m.sync(100);
      d.m.call('pause', () => d.m.rebase());
      d.m.sync(200);
      d.kick(1);
      d.m.sync(250);
      d.m.seek(0);
      const base = d.m.timestamp;
      for (const step of steps) {
        d.m.sync(base + step);
        if (step < 200) {
          expect(d.m.now).toBe(100);
          expect(d.ats()).toEqual([]);
          expect((d.m as Mixer<object, { x: number }>).transport.replaysAt).toBeCloseTo(base + 200);
        } else {
          expect(d.m.now).toBe(step - 100);
          expect(d.ats()).toEqual([[100, 1]]);
        }
      }
    },
  );

  it('refuses to seek the shared transport during a grouped call', () => {
    const t = transport({ history });
    const m = mix<object, { x: number }>(K, { transport: t });
    t.sync(0);
    t.sync(100);
    let made = 0;
    m.call('skip', () => {
      made++;
      expect(() => t.seek(t.now + 50)).toThrow(/cannot seek.*inside Mix.call/);
    });
    t.sync(200);
    t.seek(0);
    t.seek(200);
    expect(made).toBe(2);
  });

  it('refuses to seek its own mix during a grouped call', () => {
    const { m } = driven();
    m.sync(100);
    let made = 0;
    m.call('skip', () => {
      made++;
      expect(() => m.seek(m.now + 50)).toThrow(/cannot seek.*inside Mix.call/);
    });
    m.sync(200);
    m.seek(0);
    m.seek(200);
    expect(made).toBe(2);
  });

  it('replays the read transition inside a grouped call', () => {
    const m = mix<object, { x: number }>(K, { history });
    const early = {};
    const late = {};
    const constant = patch<object, { x: number }>(1000, () => ({ x: 1 }), { writes: ['x'] });
    let frame = 0;
    m.sync(0);
    m.sync(100);
    m.call('change', () => {
      frame = m.seq;
      m.cue({ patch: constant, subjects: [early] });
      expect(m.probe(early).x).toBe(1);
      m.cue({ patch: constant, subjects: [late] });
    });
    m.sync(200);
    m.seek(0);
    m.sync(m.timestamp + 100);
    const view = m.project({ frame });
    expect(view.probe(early).x).toBe(1);
    expect(view.probe(late).x).toBe(0);
  });

  it.each(['seek', 'sync'] as const)(
    'replays the initial phase on a remade or dropped mix by %s',
    (by) => {
      for (const drop of [false, true]) {
        const t = transport({ history });
        const a = mix(K, { transport: t });
        const dot = {};
        const constant = patch<object, { x: number }>(1000, () => ({ x: 1 }), { writes: ['x'] });
        t.sync(0);
        t.sync(50);
        let b = mix(K, { transport: t });
        a.call('join', () => {
          if (!drop) b = mix(K, { transport: t });
        });
        t.sync(100);
        b.probe(dot);
        const early: boolean[] = [];
        a.call('cue', () => {
          b.cue({ patch: constant, subjects: [dot] });
          const voice = (b as Mixer<object, { x: number }>).cued[0];
          if (voice !== undefined) early.push(cuedEarly(voice));
          if (drop) t.drop(b);
        });
        t.sync(200);
        t.seek(drop ? 50 : 0);
        if (by === 'seek') t.seek(200);
        else t.sync(t.timestamp + (drop ? 150 : 200));
        expect(early, drop ? 'dropped mix' : 'remade mix').toEqual([false, false]);
      }
    },
  );

  it.each(['seek', 'sync'] as const)('keeps a remade mix’s wake when replayed by %s', (by) => {
    for (const createWithCue of [false, true]) {
      const t = transport({ history });
      const a = mix(K, { transport: t });
      const dot = {};
      t.sync(0);
      t.sync(50);
      let b: Mix<object, { x: number }> | undefined;
      if (!createWithCue)
        a.call('join', () => {
          b = mix(K, { transport: t });
        });
      t.sync(100);
      if (b !== undefined) expect(b.inert).toBe(true);
      a.call('cue', () => {
        if (createWithCue) {
          b = mix(K, { transport: t });
          void b.inert;
        }
        b?.cue({ patch: ramp, subjects: [dot] });
      });
      t.sync(200);
      t.sync(300);
      const shown = b?.probe(dot).x;
      expect(shown).toBeCloseTo(0.1);
      t.seek(0);
      if (by === 'seek') t.seek(300);
      else t.sync(t.timestamp + 300);
      expect(b?.probe(dot).x, createWithCue ? 'joined inside cue' : 'joined earlier').toBeCloseTo(
        shown as number,
      );
    }
  });

  it.each(['seek', 'sync'] as const)(
    'keeps a late standalone control out of a replayed frame read by %s',
    (by) => {
      const m = mix<object, { x: number }>(K, { history });
      const dot = {};
      const constant = patch<object, { x: number }>(1000, () => ({ x: 1 }), { writes: ['x'] });
      m.sync(0);
      const voice = m.cue({ patch: constant });
      m.sync(100);
      expect(m.probe(dot).x).toBe(1);
      voice.weight = 0;
      m.sync(200);
      expect(m.project(100).probe(dot).x).toBe(1);
      m.seek(0);
      if (by === 'seek') m.seek(200);
      else m.sync(m.timestamp + 200);
      expect(m.project(100).probe(dot).x).toBe(1);
      expect(m.probe(dot).x).toBe(0);
    },
  );

  it('replays two frames at the same host time without adding another frame', () => {
    const d = driven();
    const frames: number[] = [];
    d.m.sync(100);
    d.m.call('first', () => frames.push(d.m.seq));
    d.m.sync(100);
    d.m.call('second', () => frames.push(d.m.seq));
    d.m.sync(150);
    expect(frames[1]).toBe(Number(frames[0]) + 1);
    d.m.seek(0);
    d.m.sync(d.m.timestamp + 100);
    expect(frames).toHaveLength(4);
    expect(frames[3]).toBe(Number(frames[2]) + 1);
    expect(d.m.seq).toBe(frames[3]);
    expect(d.m.now).toBe(100);
  });

  it('refuses to sync its own mix both live and when replayed', () => {
    const d = driven();
    d.m.sync(100);
    let made = 0;
    d.m.call('drv', () => {
      made++;
      expect(() => d.m.sync(116)).toThrow(/cannot sync.*inside Mix.call/);
      expect(d.m.now).toBe(100);
    });
    d.m.sync(200);
    d.m.seek(50);
    d.m.seek(200);
    expect(made).toBe(2);
  });

  it('makes it again on a seek forward, and only once though it cues inside', () => {
    const d = driven();
    const other = {};
    d.m.sync(100);
    d.m.call('add', () => {
      d.log.push({ at: d.m.now, seq: d.m.seq, v: 0 });
      d.m.cue({ patch: ramp, subjects: [other] });
    });
    for (let t = 200; t <= 500; t += 100) d.m.sync(t);
    d.m.seek(50);
    expect(d.m.voices()).toHaveLength(1);
    d.m.seek(400);
    expect(d.ats()).toEqual([[100, 0]]);
    expect(d.m.voices()).toHaveLength(2);
  });

  for (const lanes of [true, false]) {
    it(`keeps what a call that throws made, again after a seek${lanes ? '' : ', without lanes'}`, () => {
      const m = mix<object, { x: number }>(K, { history, name: 'm', lanes });
      const dot = {};
      m.sync(0);
      m.sync(100);
      expect(() =>
        m.call('drv', () => {
          m.cue({ patch: ramp, subjects: [dot] });
          throw new Error('drv');
        }),
      ).toThrow('drv');
      m.sync(200);
      m.sync(300);
      const live = m.probe(dot).x;
      const errors = thrownLater(() => {
        m.seek(50);
        m.seek(300);
      });
      expect(messages(errors)).toEqual(['drv']);
      expect(m.probe(dot).x).toBe(live);
      expect(m.voices()).toHaveLength(1);
    });

    it(`seeks past a call that throws only when made again, throwing it later${lanes ? '' : ', without lanes'}`, () => {
      const m = mix<object, { x: number }>(K, { history, name: 'm', lanes });
      const dot = {};
      m.cue({ patch: ramp, subjects: [dot] });
      m.sync(0);
      m.sync(100);
      let n = 0;
      m.call('drv', () => {
        if (n++ === 1) throw new Error('replay');
      });
      m.sync(200);
      m.sync(300);
      const errors = thrownLater(() => {
        m.seek(50);
        m.seek(300);
      });
      expect(messages(errors)).toEqual(['replay']);
      expect(m.now).toBe(300);
      expect(m.probe(dot).x).toBeCloseTo(0.3);
      m.seek(50);
      m.seek(250);
      expect(n).toBe(3);
    });

    it(`wakes its onWake listeners once the call is taped, so what they do is taped apart${lanes ? '' : ', without lanes'}`, () => {
      const t = transport({ history });
      const a = mix<object, { x: number }>(K, { transport: t, name: 'a', lanes });
      const b = mix<object, { x: number }>(K, { transport: t, name: 'b', lanes });
      const da = {};
      const db = {};
      t.sync(0);
      t.sync(100);
      const off = a.onWake(() => {
        off();
        b.cue({ patch: ramp, subjects: [db] });
      });
      a.call('drv', () => {
        a.cue({ patch: ramp, subjects: [da] });
        a.cue({ patch: ramp, subjects: [{}] });
      });
      t.sync(200);
      t.sync(300);
      const live = b.probe(db).x;
      expect(live).toBeCloseTo(0.2);
      t.seek(50);
      expect(b.voices()).toHaveLength(0);
      t.seek(300);
      expect(a.voices()).toHaveLength(2);
      expect(b.voices()).toHaveLength(1);
      expect(b.probe(db).x).toBe(live);
    });
  }

  it('lets go of the calls ahead when the host makes another after a seek back, until switchBranch', () => {
    const d = driven();
    for (let t = 100; t <= 600; t += 100) {
      d.m.sync(t);
      if (t === 400) d.kick(1);
    }
    d.m.seek(200);
    d.m.sync(700);
    d.m.cue({ patch: ramp, subjects: [{}] });
    for (let t = 800; t <= 1100; t += 100) d.m.sync(t);
    expect(d.ats()).toEqual([]);

    d.m.seek(200);
    const branches = d.m.tape?.branches() ?? [];
    const old = branches.find((b) => !b.current) as { id: number };
    d.m.tape?.switchBranch(old.id);
    for (let t = 1200; t <= 1500; t += 100) d.m.sync(t);
    expect(d.ats()).toEqual([[400, 1]]);
  });

  it('is not made by a read ahead, and only called without a tape', () => {
    const d = driven();
    for (let t = 100; t <= 600; t += 100) {
      d.m.sync(t);
      if (t === 400) d.kick(1);
    }
    d.m.seek(200);
    d.m.project(500);
    expect(d.ats()).toEqual([]);

    const bare = mix<object, { x: number }>(K);
    let made = 0;
    bare.call('kick', () => made++);
    expect(made).toBe(1);
  });

  it('sets a rate inside it as the host setting it outside would', () => {
    const bare = mix<object, { x: number }>(K);
    bare.sync(0);
    bare.sync(100);
    expect(() => bare.call('reverse', () => (bare.rate = -1))).toThrow(/only under history/);
    expect(bare.rate).toBe(1);
  });

  it('refuses to sync the shared transport both live and when replayed', () => {
    const t = transport({ history });
    const a = mix<object, { x: number }>(K, { transport: t });
    t.sync(0);
    t.sync(100);
    const refused: number[] = [];
    a.call('sync', () => {
      expect(() => t.sync(150)).toThrow(/cannot sync.*inside Mix.call/);
      refused.push(t.now);
    });
    expect(t.now).toBe(100);
    t.sync(200);
    t.seek(50);
    t.seek(200);
    expect(refused).toEqual([100, 100]);
  });

  it('records the pace instead of modifying an active host drive', () => {
    const t = transport({ history }) as Transport;
    const m = mix<object, { x: number }>(K, { transport: t });
    m.cue({ patch: ramp });
    t.sync(0);
    t.sync(100);
    t.rate = -1;
    m.call('pace', () => {
      t.rate = 2;
    });
    expect(t.rate).toBe(-1);
    expect(t.pacedRate).toBe(2);
  });

  it('tapes work from a direct transport wake apart from the callback', () => {
    const t = transport({ history }) as Transport;
    const m = mix<object, { x: number }>(K, { transport: t });
    const dot = {};
    t.sync(0);
    t.sync(100);
    const off = t.onWake(() => {
      off();
      m.cue({ patch: ramp, subjects: [dot] });
    });
    m.call('wake', () => {
      t.woke();
      expect(m.voices()).toHaveLength(0);
    });
    t.sync(200);
    t.sync(300);
    t.seek(50);
    t.seek(300);
    expect(m.voices()).toHaveLength(1);
  });

  describe.each(['the mix', 'the transport'] as const)('that reads %s as inert', (asked) => {
    const acts = {
      cue: (m: Mix<object, { x: number }>) => void m.cue({ patch: ramp }),
      fade: (_: unknown, h: Handle<object>) => h.fade({ over: 200 }),
      rate: (m: Mix<object, { x: number }>) => {
        for (const v of m.voices()) v.rate = 3;
      },
    };
    for (const act of ['cue', 'fade', 'rate'] as const)
      for (const other of [false, true])
        it(`counts a ${act} from the sync after its sleep on replay${other ? ', on another mix' : ''}`, () => {
          const t = transport({ history });
          const a = mix<object, { x: number }>(K, { transport: t, name: 'a' });
          const b = mix<object, { x: number }>(K, { transport: t, name: 'b' });
          const m = other ? b : a;
          const dot = {};
          t.sync(0);
          const h = m.cue({
            patch: patch<object, { x: number }>(100, () => ({ x: 5 }), { writes: ['x'] }),
            freeze: 'after',
          });
          for (let at = 100; at <= 300; at += 100) t.sync(at);
          a.probe(dot);
          b.probe(dot);
          const inert: boolean[] = [];
          a.call('wake', () => {
            inert.push(asked === 'the mix' ? m.inert : t.inert);
            acts[act](m, h);
          });
          expect(inert).toEqual([true]);
          const times = [700, 750, 800, 850];
          const read = () => m.probe(dot).x;
          const live = times.map((at) => {
            t.sync(at);
            return read();
          });
          for (const by of ['seek', 'sync'] as const) {
            t.seek(200);
            const from = t.timestamp - 200;
            const again = times.map((at) => {
              if (by === 'seek') t.seek(at);
              else t.sync(from + at);
              return read();
            });
            expect(again, by).toEqual(live);
          }
        });
  });

  it('replays a callback cue from the wake sync on either of two sleeping mixes', () => {
    const t = transport({ history });
    const a = mix<object, { x: number }>(K, { transport: t });
    const b = mix<object, { x: number }>(K, { transport: t });
    const dot = {};
    t.sync(0);
    t.sync(100);
    expect(t.inert).toBe(true);
    a.call('cue', () => {
      a.cue({ patch: ramp, subjects: [dot] });
      b.cue({ patch: ramp, subjects: [dot] });
    });
    t.sync(200);
    t.sync(300);
    expect(a.probe(dot).x).toBeCloseTo(0.1);
    expect(b.probe(dot).x).toBeCloseTo(0.1);
    t.seek(50);
    t.seek(300);
    expect(a.probe(dot).x).toBeCloseTo(0.1);
    expect(b.probe(dot).x).toBeCloseTo(0.1);
  });

  for (const lanes of [true, false])
    it(`keeps a voice it cues ahead of those cued after it, made again after a seek back${lanes ? '' : ', without lanes'}`, () => {
      const L = kit<{ x?: number }>({ x: last<number>() });
      const val = (v: number) =>
        patch<object, { x?: number }>(10_000, () => ({ x: v }), { writes: ['x'] });
      const m = mix<object, { x?: number }>(L, {
        lanes,
        history: { ms: 100_000, every: 50, tape },
      });
      const dot = {};
      const seen = new Map<number, number>();
      for (let t = 0; t <= 400; t += 20) {
        m.sync(t);
        if (t === 100) m.call('driver', () => m.cue({ patch: val(1) }));
        if (t === 200) m.cue({ patch: val(2) });
        seen.set(t, m.probe(dot).x as number);
      }
      expect(seen.get(300)).toBe(2);
      m.seek(60);
      for (let t = 420; t <= 660; t += 20) {
        m.sync(t);
        expect([m.now, m.probe(dot).x]).toEqual([m.now, seen.get(m.now)]);
      }
    });

  for (const lanes of [true, false])
    it(`acts on a voice it cued through the handle kept, played again after a seek back${lanes ? '' : ', without lanes'}`, () => {
      const val = patch<object, { x: number }>(10_000, () => ({ x: 1 }), { writes: ['x'] });
      const m = mix<object, { x: number }>(K, { lanes, history: { ms: 100_000, every: 50, tape } });
      const dot = {};
      const seen = new Map<number, number>();
      let h: Handle<object> | undefined;
      for (let t = 0; t <= 400; t += 20) {
        m.sync(t);
        if (t === 100)
          m.call('driver', () => {
            h = m.cue({ patch: val });
          });
        if (t === 200) h?.fade({ over: 0 });
        seen.set(t, m.probe(dot).x);
      }
      expect([seen.get(160), seen.get(300)]).toEqual([1, 0]);
      m.seek(60);
      for (let t = 420; t <= 660; t += 20) {
        m.sync(t);
        expect([m.now, m.probe(dot).x]).toEqual([m.now, seen.get(m.now)]);
      }
    });
});

describe.each([true, false])('an onWake listener, lanes %s', (lanes) => {
  it('that throws leaves a cue made and taped, and the listeners after it told', () => {
    const m = mix<object, { x: number }>(K, { history, name: 'm', lanes });
    const dot = {};
    m.sync(0);
    m.sync(100);
    let woke = 0;
    const off = m.onWake(() => {
      throw new Error('boom');
    });
    m.onWake(() => woke++);
    const errors = thrownLater(() => m.cue({ patch: ramp, subjects: [dot] }));
    off();
    expect(messages(errors)).toEqual(['boom']);
    expect(woke).toBe(1);
    m.sync(200);
    m.sync(300);
    const live = m.probe(dot).x;
    m.seek(50);
    m.seek(300);
    expect(m.probe(dot).x).toBe(live);
    expect(m.voices().length).toBe(1);
  });

  it('that throws leaves a rate write taped', () => {
    const long = patch<object, { x: number }>(10_000, (p) => ({ x: p }), { writes: ['x'] });
    const m = mix<object, { x: number }>(K, { history: { ms: 100_000, tape }, name: 'r', lanes });
    const dot = {};
    m.cue({ patch: long, subjects: [dot] });
    for (const t of [0, 100, 200]) m.sync(t);
    const off = m.onWake(() => {
      throw new Error('rate');
    });
    const errors = thrownLater(() => {
      m.rate = 0;
    });
    off();
    expect(messages(errors)).toEqual(['rate']);
    m.sync(300);
    m.sync(400);
    const live = [m.now, m.probe(dot).x];
    m.seek(100);
    for (const t of [500, 600, 700]) m.sync(t);
    expect([m.now, m.probe(dot).x]).toEqual(live);
    expect(m.rate).toBe(0);
  });

  it('that throws leaves a seek whole, and its onSeek listeners told', () => {
    const m = mix<object, { x: number }>(K, { history, name: 'm', lanes });
    m.cue({ patch: ramp, subjects: [{}] });
    for (let t = 0; t <= 800; t += 100) m.sync(t);
    const heard: number[] = [];
    m.onSeek((s) => heard.push(s.at));
    const off = m.onWake(() => {
      throw new Error('seek');
    });
    const errors = thrownLater(() => m.seek(400));
    off();
    expect(messages(errors)).toEqual(['seek']);
    expect(m.now).toBe(400);
    expect(heard).toEqual([400]);
  });

  for (const [name, move, heard] of [
    ['seeks', (m: { seek(t: number): void }) => m.seek(200), [200]],
    ['syncs', (m: { sync(t: number): void }) => m.sync(900), [400]],
  ] as const)
    it(`that ${name} leaves the seek that woke it told only if it sought again`, () => {
      const m = mix<object, { x: number }>(K, { history, name: 'm', lanes });
      m.cue({ patch: ramp, subjects: [{}] });
      for (let t = 0; t <= 800; t += 100) m.sync(t);
      const got: number[] = [];
      m.onSeek((s) => got.push(s.at));
      const off = m.onWake(() => {
        off();
        move(m as never);
      });
      m.seek(400);
      const now = m.now;
      expect(got).toEqual(heard);
      expect(now).not.toBe(400);
    });

  it('is told of a seek once every mix on the transport is back', () => {
    const t = transport({ history });
    const a = mix<object, { x: number }>(K, { transport: t, name: 'a', lanes });
    const b = mix<object, { x: number }>(K, { transport: t, name: 'b', lanes });
    const da = {};
    const db = {};
    a.cue({ patch: ramp, subjects: [da] });
    b.cue({ patch: ramp, subjects: [db] });
    for (let at = 0; at <= 800; at += 100) {
      t.sync(at);
      a.probe(da);
      b.probe(db);
    }
    const seen: number[][] = [];
    a.onWake(() => seen.push([a.now, b.now, b.probe(db).x]));
    t.seek(300);
    expect(seen).toEqual([[300, 300, b.probe(db).x]]);
    expect(seen[0]?.[2]).toBeCloseTo(0.3);
  });
});

it.each([false, true])('keeps a saved branch’s sleeping fade wake (sibling call %s)', (sibling) => {
  const t = transport({ history });
  const m = mix<object, { x: number }>(K, { transport: t });
  const other = mix<object, { x: number }>(K, { transport: t });
  const dot = {};
  const constant = patch<object, { x: number }>(100, () => ({ x: 10 }), { writes: ['x'] });
  t.sync(0);
  const h = m.cue({ patch: constant, freeze: 'after' });
  t.sync(1000);
  expect(m.probe(dot).x).toBe(10);
  expect(m.inert).toBe(true);
  h.fade({ over: 1000 });
  t.sync(2000);
  t.sync(2300);
  m.announce('saved');
  t.sync(2500);
  const saved = m.probe(dot).x;
  expect(saved).toBe(5);
  t.seek(1500);
  (sibling ? other : m).call('new branch', () => {});
  t.sync(t.timestamp + 300);
  t.sync(t.timestamp + 700);
  const replacement = m.probe(dot).x;
  expect(replacement).toBeCloseTo(3);
  for (const label of ['announce', 'new branch', 'announce']) {
    t.seek(900);
    t.seek(1200);
    const branch = t.tape?.branches().find((entry) => entry.label === label);
    expect(branch).toBeDefined();
    t.tape?.switchBranch(branch?.id as number);
    const expected = label === 'announce' ? saved : replacement;
    expect(t.project(2500).of(m).probe(dot).x).toBeCloseTo(expected);
    t.seek(2500);
    expect(m.probe(dot).x).toBeCloseTo(expected);
  }
});

it.each([false, true])('keeps a saved branch’s sleeping cue wake (sibling call %s)', (sibling) => {
  const t = transport({ history });
  const m = mix<object, { x: number }>(K, { transport: t });
  const other = mix<object, { x: number }>(K, { transport: t });
  const dot = {};
  t.sync(0);
  t.sync(1000);
  expect(m.inert).toBe(true);
  m.cue({ patch: ramp, subjects: [dot] });
  t.sync(2000);
  t.sync(2300);
  m.announce('saved');
  t.sync(2500);
  const saved = m.probe(dot).x;
  expect(saved).toBeCloseTo(0.5);
  t.seek(1500);
  (sibling ? other : m).call('new branch', () => {});
  t.sync(t.timestamp + 300);
  t.sync(t.timestamp + 700);
  const replacement = m.probe(dot).x;
  expect(replacement).toBeCloseTo(0.7);
  for (const label of ['announce', 'new branch', 'announce']) {
    t.seek(900);
    t.seek(1200);
    const branch = t.tape?.branches().find((entry) => entry.label === label);
    expect(branch).toBeDefined();
    t.tape?.switchBranch(branch?.id as number);
    const expected = label === 'announce' ? saved : replacement;
    expect(t.project(2500).of(m).probe(dot).x).toBeCloseTo(expected);
    t.seek(2500);
    expect(m.probe(dot).x).toBeCloseTo(expected);
  }
});

it.each([false, true])(
  'wakes a sleeping retarget on the new branch (sibling call %s)',
  (sibling) => {
    const t = transport({ history });
    const m = mix<object, { x: number }>(K, { transport: t });
    const other = mix<object, { x: number }>(K, { transport: t });
    const dot = {};
    const motion = tween<object, { x: number }>('x', { from: 0, to: 0, ms: 100, ease: 'linear' });
    t.sync(0);
    m.cue({ patch: motion });
    t.sync(1000);
    expect(m.probe(dot).x).toBe(0);
    expect(m.inert).toBe(true);
    motion.to(dot, 10);
    t.sync(2000);
    t.sync(2300);
    m.announce('saved');
    expect(m.probe(dot).x).toBe(10);
    t.seek(1500);
    (sibling ? other : m).cue({ patch: ramp, subjects: [{}] });
    t.seek(1800);
    expect(m.probe(dot).x).toBe(0);
    t.seek(1850);
    expect(m.probe(dot).x).toBeCloseTo(5);
    t.seek(1200);
    const saved = t.tape?.branches().find((entry) => entry.label === 'announce');
    expect(saved).toBeDefined();
    t.tape?.switchBranch(saved?.id as number);
    expect(t.project(2050).of(m).probe(dot).x).toBeCloseTo(5);
    t.seek(1850);
    expect(m.probe(dot).x).toBe(0);
  },
);

it('keeps wake listeners quiet when reverse playback restores a mix', () => {
  const t = transport({ history });
  mix(K, { transport: t });
  const b = mix(K, { transport: t });
  t.sync(100);
  t.sync(200);
  let wakes = 0;
  b.onWake(() => wakes++);
  t.drop(b);
  t.sync(300);
  t.rate = -1;
  t.sync(450);
  expect(t.has(b)).toBe(true);
  expect(wakes).toBe(0);
});

it('does not tape an ordinary rebase after a drive consumed a grouped rebase', () => {
  const t = transport({ history }) as Transport;
  const m = mix(K, { transport: t });
  t.sync(0);
  t.sync(100);
  t.rate = -1;
  m.call('drive rebase', () => t.rebase());
  t.sync(110);
  t.rate = 1;
  t.sync(120);
  expect(t.drive).toBeNull();
  const depth = t.tape?.undoDepth();
  t.rebase();
  t.sync(220);
  expect(t.tape?.undoDepth()).toBe(depth);
});

it('schedules a jump while the recorded pace is paused', () => {
  const t = transport({ history, seek: 'jump' }) as Transport;
  mix(K, { transport: t });
  t.sync(100);
  t.rate = 0;
  t.sync(150);
  const frame = t.seq;
  t.sync(250);
  t.seek(300);
  t.seek({ frame });
  expect(t.replaysAt).toBeLessThan(Infinity);
  t.sync(t.replaysAt);
  expect(t.now).toBe(300);
});

it('does not count a seek from a reverse playback listener as played time', () => {
  const t = transport({ history }) as Transport;
  const m = mix<object, { x: number }>(K, { transport: t }) as unknown as Mixer<
    object,
    { x: number }
  >;
  t.sync(0);
  t.sync(200);
  t.seek(100);
  t.rate = -1;
  const played = m.played;
  const off = t.onSeek(() => {
    off();
    t.seek(180);
  });
  t.sync(210);
  expect(t.now).toBe(180);
  expect(m.played).toBe(played);
});

it('drives a grouped reverse rate and plays forward past the call on replay', () => {
  const t = transport({ history }) as Transport;
  const m = mix<object, { x: number }>(K, { transport: t });
  const dot = {};
  m.cue({ patch: ramp, subjects: [dot] });
  const baseline = played(100);
  baseline.m.rate = -1;
  baseline.m.sync(110);
  t.sync(0);
  t.sync(100);
  let seeks = 0;
  t.onSeek(() => seeks++);
  m.call('reverse', () => {
    t.rate = -1;
  });
  t.sync(110);
  expect(t.now).toBe(90);
  expect(seeks).toBe(1);
  expect(m.probe(dot).x).toBe(baseline.x());
  t.rate = 1;
  t.sync(140);
  expect(t.now).toBe(120);
});

it('retargets a reverse drive started in the same call', () => {
  const t = transport({ history });
  const m = mix(K, { transport: t });
  t.sync(0);
  t.sync(100);
  m.call('forward again', () => {
    t.rate = -1;
    t.rate = 1;
  });
  t.sync(110);
  expect(t.now).toBe(110);
});

it('finds the enclosing tape position while another transport is replaying', () => {
  const outer = transport({ history }) as Transport;
  const inner = transport({ history }) as Transport;
  const a = mix(K, { transport: outer });
  const b = mix(K, { transport: inner });
  let enclosing: ReturnType<typeof replayPosition>;
  let nested: ReturnType<typeof replayPosition>;
  outer.sync(0);
  inner.sync(0);
  inner.sync(50);
  b.call('inner', () => {
    if (inner.replaying) nested = replayPosition(outer);
  });
  inner.sync(100);
  inner.seek(0);
  outer.sync(100);
  a.call('outer', () => {
    if (outer.replaying) {
      enclosing = replayPosition(outer);
      inner.sync(inner.timestamp + 100);
    }
  });
  outer.sync(200);
  outer.seek(0);
  outer.sync(outer.timestamp + 200);
  expect(enclosing).toBeDefined();
  expect(nested).toBe(enclosing);
});

it.each([false, true])('tracks a later paused frame’s read independently, reading %s', (read) => {
  const t = transport({ history }) as Transport;
  const m = mix<object, { x: number }>(K, { transport: t });
  const subject = {};
  t.sync(0);
  t.sync(100);
  t.rate = 0;
  t.sync(200);
  m.probe(subject);
  m.call('late', () => {});
  t.sync(300);
  m.call('early', () => {});
  if (read) m.probe(subject);
  t.sync(400);

  t.seek(0);
  const reads: ReplayReads = { frame: new Set(), late: new Map() };
  replay(t, () => true, t, undefined, false, undefined, reads);
  expect(reads.frame.size).toBe(1);
  reads.frame.clear();
  replay(t, () => true, t, undefined, false, undefined, reads);
  expect(reads.frame.size).toBe(read ? 1 : 0);
});

it('replaces wakes replayed at different times in the same stretch', () => {
  const t = transport({ history }) as Transport;
  const m = mix<object, { x: number }>(K, { transport: t });
  t.sync(0);
  t.sync(100);
  m.call('sleep starts', () => {});
  const tape = t.tape;
  if (tape === undefined) throw new Error('missing tape');
  const entry = stampEntry(t, tape, tape.undoDepth() - 1);
  const wakes = new WakeHistory<number>();
  t.sync(125);
  for (let n = 0; n < 20; n++) {
    t.sync(t.timestamp + 100 + n);
    wakes.keep(t, n);
    t.seek(125);
  }
  expect(entry?.wakes?.size).toBe(1);
  expect(wakes.on(t)?.value).toBe(19);
});

it.each(['empty', 'next', 'limited'] as const)(
  'keeps a wake after pruning the preceding call, tape %s',
  (mode) => {
    const t = transport({
      history: {
        ...history,
        tape: (adapter, opts) =>
          tape(adapter, {
            ...opts,
            historyLimit: mode === 'limited' ? 1 : undefined,
          }),
      },
    }) as Transport;
    const m = mix<object, { x: number }>(K, { transport: t });
    t.sync(0);
    t.sync(100);
    m.call('sleep starts', () => {});
    t.sync(150);
    const wakes = new WakeHistory<string>();
    wakes.keep(t, 'wake');
    if (mode !== 'empty') {
      t.sync(200);
      m.call('after wake', () => {});
    }
    const journal = t.tape;
    if (journal === undefined) throw new Error('missing tape');
    if (mode !== 'limited') pruneTape(t, journal, 125);
    expect(journal.undoDepth()).toBe(mode === 'empty' ? 0 : 1);
    expect(wakes.on(t)?.value).toBe('wake');
  },
);

it('refuses a promise returned only when a recorded call is replayed', () => {
  const { m } = played(100);
  let first = true;
  // As with a callback supplied by JavaScript, the return type is not known to the caller.
  const run = (): unknown => {
    if (!first) return Promise.reject(new Error('rejected'));
    first = false;
  };
  m.call('changes result', run);
  m.sync(300);
  const errors = thrownLater(() => {
    m.seek(50);
    m.seek(300);
  });
  expect(messages(errors)).toEqual([expect.stringContaining('synchronous')]);
  expect(m.now).toBe(300);
});

it('refuses a promise-returning call when a debugger hold releases it', () => {
  const { m } = played(100);
  const hold = watched()
    .entries()
    .find(({ mix }) => mix === m)
    ?.hold();
  if (hold === undefined) throw new Error('missing watched mix');
  let ran = false;
  const run = (): unknown => {
    ran = true;
    return Promise.resolve();
  };
  m.call('async from a hold', run);
  expect(ran).toBe(false);
  const errors = thrownLater(() => hold.free());
  expect(ran).toBe(true);
  expect(messages(errors)).toEqual([expect.stringContaining('synchronous')]);
  m.close();
});
