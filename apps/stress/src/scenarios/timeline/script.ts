import { rng } from '@stress/rng';
import type { Finding } from '@stress/scenario';
import { END, HISTORY_MS, type Timeline } from './build';

/** The shuttle speeds an editor reaches for: J, K and L pressed once, twice, or held. */
const SPEEDS = [-2, -1, -0.5, 0.5, 1, 2, 4];
const RECENT = 5;
/** How far back a jump or scrub reaches, inside what history keeps. */
const REACH_MS = HISTORY_MS - 10_000;
const HEAD_MS = 400;

type Op =
  | { kind: 'seek'; to: number }
  | { kind: 'scrub'; frames: number; by: number }
  | { kind: 'rate'; to: number }
  | { kind: 'ramp'; to: number; over: number }
  | { kind: 'jump'; to: number };

/**
 * A video editor at the timeline, one action every 30 to 90 frames, drawn from the seed as play
 * reaches it. It plays at speed `|s|` on the mix and in the direction of `s` on the reel: a mix rate
 * below 0 replays what the mix showed, only as far back as history reaches, where turning the reel
 * back plays the sequences backward from anywhere.
 */
export function editor(seed: number, t: Timeline) {
  const r = rng(seed ^ 0x5bd1e995);
  const recent: string[] = [];
  const found: Finding[] = [];
  let next = 30 + r.int(61);
  let scrub: { left: number; per: number } | undefined;
  let seeks = 0;
  let reversals = 0;
  /** The reel's rate before this frame's playback calls. */
  let rate = t.reel.rate;

  const log = (f: number, what: string) => {
    recent.push(`f${f} ${what}`);
    if (recent.length > RECENT) recent.shift();
  };

  /** Where a seek toward mix time `to` lands: no earlier than history reaches. */
  const reachable = (to: number) => Math.max(t.m.horizon, to);

  function seek(f: number, to: number, what: string): void {
    const { m } = t;
    const target = reachable(to);
    const from = m.now;
    try {
      m.seek(target);
      seeks++;
      // The rate a seek restores is no turn.
      rate = t.reel.rate;
    } catch (e) {
      found.push({
        kind: 'fail',
        at: f,
        what: `${what} from mix time ${from.toFixed(3)} to ${target.toFixed(3)} threw ${String(e)}; recent: ${recent.join('; ')}`,
      });
    }
  }

  function draw(): Op {
    const { m } = t;
    const roll = r.next();
    if (roll < 0.2) {
      const back = r.next() < 0.8;
      const to = back ? m.now - r.next() * Math.min(m.now, REACH_MS) : m.now + r.next() * 5000;
      return { kind: 'seek', to };
    }
    if (roll < 0.4) return { kind: 'scrub', frames: 10 + r.int(21), by: (r.next() - 0.6) * 6000 };
    if (roll < 0.65) return { kind: 'rate', to: r.pick(SPEEDS) };
    if (roll < 0.85) return { kind: 'ramp', to: r.pick(SPEEDS), over: 200 + r.int(1300) };
    return { kind: 'jump', to: r.next() * END };
  }

  function apply(f: number, op: Op): void {
    const { m, reel } = t;
    switch (op.kind) {
      case 'seek':
        log(f, `seek ${m.now.toFixed(1)} → ${reachable(op.to).toFixed(1)}`);
        seek(f, op.to, 'a jump');
        return;
      case 'scrub':
        log(f, `scrub ${op.by.toFixed(1)} ms over ${op.frames} frames from ${m.now.toFixed(1)}`);
        scrub = { left: op.frames, per: op.by / op.frames };
        return;
      case 'rate':
        log(f, `rate ${op.to}`);
        reel.ramp(Math.sign(op.to), 0);
        m.rate = Math.abs(op.to);
        return;
      case 'ramp': {
        log(f, `ramp to ${op.to} over ${op.over} ms`);
        // The mix's ramp runs on host time and the reel's on mix time, so the reel is given the mix
        // time the mix covers over its ramp and both end together.
        const to = Math.abs(op.to);
        reel.ramp(Math.sign(op.to), (op.over * (m.rate + to)) / 2);
        m.ramp(to, op.over);
        return;
      }
      case 'jump':
        log(f, `reel to ${op.to.toFixed(1)}`);
        reel.seek(op.to);
        return;
    }
  }

  /** Makes frame `f`'s calls and reports whether it scrubbed the mix. */
  function act(f: number, at: number): boolean {
    const { reel } = t;
    rate = reel.rate;
    let op: Op | undefined;
    if (f === next) {
      op = draw();
      next = f + 30 + r.int(61);
      if (op.kind === 'scrub') apply(f, op);
    }
    if (scrub) {
      seek(f, t.m.now + scrub.per, 'a scrub');
      if (--scrub.left === 0) scrub = undefined;
      return true;
    }
    if (rate < 0 && at < HEAD_MS) {
      log(f, `head at ${at.toFixed(1)}: forward`);
      reel.rate = 1;
    } else if (rate > 0 && at > END + 1000) {
      apply(f, { kind: 'jump', to: r.next() * END * 0.5 });
    }
    if (op) apply(f, op);
    return false;
  }

  /** Counts a reversal where the frame just synced turned the reel backward. */
  function played(): void {
    const was = rate;
    rate = t.reel.rate;
    if (was >= 0 && rate < 0) reversals++;
  }

  return {
    act,
    played,
    recent: () => recent.slice(),
    findings: () => found,
    stats: () => ({ seeks, reversals }),
  };
}
