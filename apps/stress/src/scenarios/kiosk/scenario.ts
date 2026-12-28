import { type Handle, mix } from '@msb235/blits';
import { rng } from '@stress/rng';
import type { Finding, Make, Scenario } from '@stress/scenario';
import { createHistory as tape } from '@weasel-js/history';
import { burst, type Loop, loops, type Pose, TILE, type Tile } from './pattern';
import { draw } from './view';

const FRAME_MS = 1000 / 60;
const TILES = 2000;
const FRAMES_PER_HOUR = 216_000;
const SWAP_EVERY = 18_000;
const BURST_EVERY = 1200;
const FADE_MS = 1200;
const SLEEP_MS = 30 * 60_000;
const SLEEP_AT = 1500;
const CHECK_AT = 3100;
const SETTLE_FRAMES = 120;
const MUTE_FRAMES = 60;
const TOL = 1e-6;
const SAMPLE = 8;
const QUIET_VOICES = 2;
const HISTORY_MS = 10_000;

export const kiosk: Make = ({ seed, size, lanes, browser }) => {
  const tiles: Tile[] = Array.from({ length: TILES }, (_, i) => ({ i }));
  const sample = Array.from({ length: SAMPLE }, (_, k) => tiles[(k * 251) % TILES] as Tile);
  /** Off the wall's tiles, so the shows' crossfades and the bursts never reach the clock loop. */
  const clockTiles: Tile[] = Array.from({ length: SAMPLE }, (_, k) => ({ i: TILES + k * 97 }));
  const { shows, clock } = loops(seed);
  /** Where in each 1,200-frame cycle a burst starts; it is over by the hourly check at 700. */
  const burstAt = 760 + rng(seed ^ 0x165667b1).int(400);
  const m = mix<Tile, Pose>(TILE, {
    name: 'kiosk',
    lanes,
    ...(browser ? { history: { ms: HISTORY_MS, tape } } : {}),
  });
  const gain = new Float64Array(TILES);
  const tint = new Float64Array(TILES * 4);
  /** Whether `gain` and `tint` hold the frame last synced. */
  let fresh = false;
  const found: Finding[] = [];

  let slept = 0;
  let hostGap = 0;
  let showing = 0;
  let started = 0;
  let skipped = 0;
  let halted = false;
  let last = -1;
  let finalized = false;
  let current: Handle<Tile> | undefined;

  const host = (f: number) => f * FRAME_MS + hostGap;

  /**
   * Runs after the frame's sync. The new show takes its start from the mix, as the old one's fade
   * does, so they cross at one moment even while a panel holds the clock and `host` runs on.
   */
  function show(f: number, pattern: number): void {
    current?.fade({ at: m.now });
    current = m.cue({
      patch: (shows[pattern] as Loop).patch,
      subjects: tiles,
      loop: true,
      role: 'pattern',
      fade: { in: FADE_MS, out: FADE_MS },
    });
    showing = pattern;
    started = f;
    skipped = 0;
  }

  /** Fills `gain` and `tint`, pulling only where this frame has not been read. */
  function pulled(): void {
    if (fresh) return;
    m.pull(tiles, { gain, color: tint });
    fresh = true;
  }

  /** What the wall's bulk read gave a tile. */
  const onWall = ({ i }: Tile): Pose => ({
    gain: gain[i] as number,
    color: Array.from(tint.subarray(i * 4, i * 4 + 4)),
  });

  const hour = (f: number) => Math.floor(f / FRAMES_PER_HOUR);

  /**
   * Holds what `read` gives for `subjects` against a fresh mix seeked to where arithmetic says
   * `loop` stands, `frames` frames of mix time after it started.
   */
  function drift(
    f: number,
    loop: Loop,
    frames: number,
    subjects: Tile[],
    read: (t: Tile) => Pose,
    name: string,
  ): void {
    const { period } = loop;
    const phaseMs = (frames * FRAME_MS) % period;
    const twin = mix<Tile, Pose>(TILE, { name: 'kiosk-fresh', lanes });
    try {
      twin.sync(0);
      twin.cue({ patch: loop.patch, subjects, loop: true, seek: phaseMs });
      for (const t of subjects) {
        const want = twin.probe(t);
        const got = read(t);
        const bad = [
          got.gain - want.gain,
          ...got.color.map((v, k) => v - (want.color[k] as number)),
        ];
        if (bad.some((d) => !(Math.abs(d) <= TOL))) {
          found.push({
            kind: 'fail',
            at: f,
            what: `hour ${hour(f)} (host ${host(f)} ms), the ${name}: tile ${t.i} reads gain ${got.gain} color ${got.color}; a fresh mix started at phase ${phaseMs} ms of ${period} reads gain ${want.gain} color ${want.color}`,
          });
          return;
        }
      }
    } finally {
      twin.close();
    }
  }

  function checkpoint(f: number): void {
    pulled();
    drift(f, shows[showing] as Loop, f - started - skipped, sample, onWall, 'show on the wall');
    // Off the wall, so no bulk read reaches its tiles.
    const probed = (t: Tile) => m.probe(t);
    drift(f, clock, f - slept, clockTiles, probed, 'clock loop cued at frame 0');
    const n = m.voices().length;
    if (n !== QUIET_VOICES) {
      found.push({
        kind: 'fail',
        at: f,
        what: `hour ${hour(f)}: ${n} voices at a quiet moment; expected ${QUIET_VOICES}`,
      });
    }
  }

  function step(f: number): void {
    last = f;
    const at = f % FRAMES_PER_HOUR;
    if (at === SLEEP_AT && !halted) {
      m.rebase();
      hostGap += SLEEP_MS - FRAME_MS;
      slept++;
      skipped++;
    }
    if (f === 0) m.cue({ patch: clock.patch, subjects: clockTiles, loop: true, start: host(0) });
    m.sync(host(f));
    fresh = false;
    if (!halted && f % BURST_EVERY === burstAt) m.cue({ patch: burst, subjects: tiles });
    if (!halted && f % SWAP_EVERY === 0) show(f, f === 0 ? 0 : (showing + 1) % shows.length);
  }

  function verify(f: number): void {
    // An hour holds a whole number of show rotations, so advance the check by one show each hour.
    if (!halted && f % FRAMES_PER_HOUR === CHECK_AT + (hour(f) % shows.length) * SWAP_EVERY)
      checkpoint(f);
  }

  function settle(): void {
    halted = true;
    for (let k = 0; k < SETTLE_FRAMES; k++) step(last + 1);
    checkpoint(last);
  }

  function rest(): void {
    m.mute({ over: 0 });
    for (let k = 0; k < MUTE_FRAMES; k++) step(last + 1);
    if (m.live || m.voices().length > 0) {
      found.push({
        kind: 'fail',
        at: last,
        what: `${MUTE_FRAMES} frames after mute({ over: 0 }), live is ${m.live} with ${m.voices().length} voices`,
      });
    }
  }

  const scenario: Scenario = {
    name: 'kiosk',
    frameMs: FRAME_MS,
    width: TILES * 5,
    step,
    verify,
    read: (out) => {
      pulled();
      out.set(gain, 0);
      out.set(tint, TILES);
    },
    stats: () => ({ voices: m.voices().length, live: m.live ? 1 : 0, now: m.now, sleeps: slept }),
    check: () => {
      if (!finalized) {
        finalized = true;
        if (last < 0) found.push({ kind: 'undecided', what: `size ${size}: no drift check ran` });
        else {
          settle();
          rest();
        }
      }
      return found.slice();
    },
    draw: (ctx, w, h) => {
      pulled();
      draw(ctx, w, h, gain, tint);
    },
    close: () => m.close(),
  };
  return scenario;
};
