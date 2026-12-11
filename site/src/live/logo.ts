import {
  createMarquee,
  type EffectSpec,
  type Face,
  type Pose,
  type Scene,
  type Subject,
  type Ticker,
} from '@msb235/blinken';
import { type Handle, level, patch, slew, transport } from '@msb235/blits';
import { createHistory } from '@weasel-js/history';
import { CYCLE, followLogo, GREEN, hueAt, watchLogoClock } from '../explainers/hues';
import { stillFor } from './logo-rest';
import { frameTime, loop } from './loop';
import { ABOVE, BELOW, SIGN, WORD } from './sign';

/**
 * The whole wordmark as one glyph, so blinken draws it exactly as the brand grid has it, standing on
 * blank rows that moves pass through. blinken centers a message with a blank column after it,
 * so the glyph carries one before it to balance, kept by drawing at fixed pitch.
 */
const FACE: Face = {
  name: 'blits',
  rows: ABOVE + WORD.rows + BELOW,
  width: WORD.cols + 1,
  glyph(ch) {
    if (ch !== 'B') return undefined;
    const rows = Array.from({ length: ABOVE + WORD.rows + BELOW }, () =>
      Array(WORD.cols + 1).fill('.'),
    );
    for (const [c, r] of WORD.lit) rows[r + ABOVE][c + 1] = '#';
    return rows.map((r) => r.join(''));
  },
};
const LOOK = { text: 'B', face: FACE, style: { monospace: true } } as const;

const STILL: EffectSpec = { name: 'still', active: { move: 'stand' } };

/** How long the wordmark stands between one effect and the next. */
const REST = 14_000;

const EFFECTS = ['swarm', 'fall', 'flip', 'matris', 'bounce', 'hold'] as const;

/** Standing still first, since every page load starts the program over; then an effect a scene. */
function program(still: boolean): Scene[] {
  const standing: Scene = { ...LOOK, hex: GREEN, effect: STILL, hold: REST };
  if (still) return [standing];
  return [standing, ...EFFECTS.map((effect) => ({ ...LOOK, hex: GREEN, effect, hold: REST }))];
}

/** Each dot's turn of the brand green over one pass of every hue. */
function hues(cols: number, rows: number) {
  return patch<Subject, Pose>(
    CYCLE,
    (phase, dot) =>
      dot.kind === 'dot' ? { hue: hueAt(phase * CYCLE, dot.x, dot.y, cols, rows) } : {},
    { writes: ['hue'] },
  );
}

/** Lights the dots round the pointer, turning their hue as they go; `around` shapes it into a halo. */
const GLOW = patch<Subject, Pose>(1000, () => ({ lit: 0.5, hue: 60 }), { writes: ['lit', 'hue'] });

/** The least time between two frames, ms. */
const EVERY = 1000 / 30;

/** How long the page may go without input before the sign rests, ms. */
const IDLE = 30_000;

/** The input that counts as someone being there. */
const THERE = ['pointermove', 'pointerdown', 'keydown', 'wheel', 'scroll', 'focus'] as const;

/** The halo's radius, in dot pitches. */
const REACH = 5;

/** The shortest the sign naps for when nothing will change, ms. */
const NAP = 100;

/** How long the halo takes to fade once the pointer stops, ms, with room to spare. */
const HALO_FALLS = 1000;

/**
 * Plays the wordmark on `canvas` as a blinken sign at up to 30 frames a second. Off Home it plays on
 * a transport of its own, with history for the debug panel, and naps while it would draw the same
 * frame: through the standing scene until the next hue sets out or the scene ends. Its transport
 * keeps time through a nap, which blinken leaves alone, where a mix of its own would take the gap
 * as the page coming back and rebase. Once the page has
 * had no input for `IDLE`, it stops drawing at its next standing scene, till there is input again:
 * drawn for good, it would cost a tab left open a share of the GPU. Losing focus, it settles to rest
 * as every demo does, and rises again on focus.
 * Its hue turns on a voice of its own, apart from the program moving its dots, and `logoAt` tells
 * other mixes where in its pass of hues it is. Pointing at it, or focusing its link, runs a rainbow across it,
 * and a halo of lit dots follows the pointer. On a
 * dark page the dots stand on the page itself; on a light one, where green would wash out, they
 * keep the sign's dark housing. A sign's housing is set when it is made, so a change of theme makes
 * it again.
 */
export function playLogo(first: HTMLCanvasElement, onDraw?: () => void): () => void {
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const dark = matchMedia('(prefers-color-scheme: dark)');
  /** The hue voice of the sign now standing, and how far into its pass the last one stopped. */
  let turning: Handle<Subject> | undefined;
  let place = 0;
  const at = () => {
    const elapsed = turning?.elapsed ?? Number.NaN;
    return Number.isFinite(elapsed) ? ((elapsed % CYCLE) + CYCLE) % CYCLE : place;
  };
  // Where the pointer was last over the sign, in dots, kept for a sign made again.
  const pointer = { x: 0, y: 0, r: REACH };
  let stop: (() => void) | undefined;
  let clock: Parameters<Parameters<typeof watchLogoClock>[0]>[0];
  const unfollow = followLogo(at);

  /** Plays a sign on `canvas`, calling `shown` once it has drawn its first frame. */
  function start(canvas: HTMLCanvasElement, shown: () => void): () => void {
    const fns = new Set<(now: number) => void>();
    const ticker: Ticker = {
      add(fn) {
        fns.add(fn);
        return () => fns.delete(fn);
      },
      get size() {
        return fns.size;
      },
    };
    const own =
      clock === undefined ? transport({ history: { ms: 10_000, tape: createHistory } }) : undefined;
    own?.sync(frameTime());
    const sign = createMarquee(canvas, {
      name: 'logo',
      cols: SIGN.cols,
      rows: SIGN.rows,
      border: false,
      housing: dark.matches ? 'none' : 'dark',
      program: program(calm.matches),
      ticker,
      transport: clock?.transport ?? (own as NonNullable<typeof own>),
    });
    if (calm.matches) sign.seek(0, { hold: true });
    const m = sign.mix;
    const { cols, rows, dots } = sign.board;
    const shared = clock?.transport;
    const elapsed = clock?.elapsed() ?? place;
    // Join the Tint voice's phase once. A standalone sign resumes its own last phase.
    const hue = m.cue({
      name: 'hues',
      patch: hues(cols, rows),
      subjects: dots,
      loop: true,
      seek: Number.isFinite(elapsed) ? elapsed : place,
    });
    turning = hue;
    hue.weight = calm.matches ? 0 : 1;
    // Asked for less motion, it stands at once rather than at the end of the pass playing.
    const recolor = () => {
      sign.setProgram(program(calm.matches));
      sign.restart();
      if (calm.matches) sign.seek(0, { hold: true });
      hue.weight = calm.matches ? 0 : 1;
      lit();
      thaw();
    };
    calm.addEventListener('change', recolor);
    const host = canvas.parentElement ?? canvas;
    const xy = new Float64Array(dots.length * 2);
    for (const [i, d] of dots.entries()) {
      xy[2 * i] = d.x;
      xy[2 * i + 1] = d.y;
    }
    m.plot(dots, xy);
    const near = level<Subject>();
    const halo = m.owns({ name: 'halo', weight: slew(near, { riseMs: 150, fallMs: 500 }) });
    m.cue({
      name: 'halo',
      owner: halo,
      patch: GLOW,
      subjects: dots,
      loop: true,
      weight: m.around(pointer, { ease: 'ease-out' }),
    });
    let stirred = Number.NEGATIVE_INFINITY;
    const follow = (e: PointerEvent) => {
      stirred = performance.now();
      const box = canvas.getBoundingClientRect();
      const pitch = box.width / (cols + 2 * sign.board.margin);
      pointer.x = (e.clientX - box.left) / pitch - sign.board.margin - 0.5;
      pointer.y = (e.clientY - box.top) / pitch - sign.board.margin - 0.5;
    };
    // Pointing at it or focusing it runs the rainbow; only the pointer brings up the halo. A sign
    // made again takes up both from the link as it stands.
    let pointed = host.matches(':hover');
    let focused = host.matches(':focus');
    const lit = () => {
      sign.setLayer('rainbow', !calm.matches && (pointed || focused));
      near.set(pointed && !calm.matches ? 1 : 0);
    };
    const hovers = (
      [
        ['pointerenter', () => (pointed = true)],
        ['pointerleave', () => (pointed = false)],
        ['focus', () => (focused = true)],
        ['blur', () => (focused = false)],
      ] as const
    ).map(([type, set]) => {
      const fn = () => {
        set();
        lit();
        thaw();
      };
      return [type, fn] as const;
    });
    for (const [type, fn] of hovers) host.addEventListener(type, fn);
    lit();
    host.addEventListener('pointermove', follow);
    let halt: (() => void) | null = null;
    /** The timer that ends a nap, while the sign naps. */
    let nap: ReturnType<typeof setTimeout> | null = null;
    // Stopped on a shared clock that stood still, which only that clock or the pointer can change.
    let frozen = false;
    let there = m.now;
    let drawn = Number.NEGATIVE_INFINITY;
    let lastShared: number | undefined;
    const standing = () => {
      const p = sign.pass();
      const now = p?.scenes.find((s) => p.at >= s.start && p.at < s.start + s.ms);
      return now?.scene === 0;
    };
    let showed = false;
    let contextLost = false;
    const lose = () => {
      contextLost = true;
      showed = false;
    };
    const restore = () => {
      contextLost = false;
      thaw();
    };
    canvas.addEventListener('webglcontextlost', lose);
    canvas.addEventListener('webglcontextrestored', restore);
    const frame = (now: number) => {
      if (now - drawn < EVERY) return;
      const sharedNow = shared?.now;
      const moved =
        sharedNow !== undefined && Number.isFinite(sharedNow) && sharedNow !== lastShared;
      if (moved) there = sharedNow;
      lastShared = sharedNow;
      if (shared !== undefined && Number.isFinite(drawn) && !moved && !pointed) {
        frozen = true;
        halt?.();
        halt = null;
        return;
      }
      drawn = now;
      own?.sync(now);
      for (const fn of fns) fn(now);
      if (!showed && !contextLost) {
        showed = true;
        shown();
        onDraw?.();
      }
      if (!Number.isFinite(there) || m.now < there) there = m.now;
      if (!pointed && !focused && document.hasFocus() && m.now - there > IDLE && standing()) {
        halt?.();
        halt = null;
        return;
      }
      if (own === undefined || pointed || focused || performance.now() - stirred < HALO_FALLS)
        return;
      const still = stillFor(sign.pass(), hue.weight > 0 ? at() : null);
      if (still < NAP) return;
      halt?.();
      halt = null;
      nap = setTimeout(wake, still);
    };
    /** Ends a nap without a rebase: the time it napped is time the sign stood still anyway. */
    const wake = () => {
      if (nap === null) return;
      clearTimeout(nap);
      nap = null;
      go();
    };
    const go = () => {
      halt =
        own !== undefined
          ? loop(own, canvas, frame, { sleep: false, settle: [m] })
          : loop({ rebase() {} }, canvas, frame, { sleep: false, settle: false });
    };
    const awake = () => {
      if (frozen) return;
      there = m.now;
      if (nap !== null) {
        wake();
        return;
      }
      if (halt !== null) return;
      // The time it rested comes off the clock, so the sign goes on from where it stopped.
      own?.rebase();
      drawn = Number.NEGATIVE_INFINITY;
      go();
    };
    const thaw = () => {
      frozen = false;
      awake();
    };
    const ticks = shared ?? own;
    const unwatch = [ticks?.onWake(thaw), ticks?.onSeek(thaw), clock?.onMove(thaw)];
    for (const type of THERE) window.addEventListener(type, awake, { passive: true });
    go();
    const resize = new MutationObserver(() => {
      if (halt === null) thaw();
    });
    resize.observe(canvas, { attributes: true, attributeFilter: ['width', 'height'] });
    return () => {
      resize.disconnect();
      for (const off of unwatch) off?.();
      for (const type of THERE) window.removeEventListener(type, awake);
      if (turning === hue) {
        place = at();
        turning = undefined;
      }
      if (nap !== null) clearTimeout(nap);
      nap = null;
      halt?.();
      canvas.removeEventListener('webglcontextlost', lose);
      canvas.removeEventListener('webglcontextrestored', restore);
      calm.removeEventListener('change', recolor);
      for (const [type, fn] of hovers) host.removeEventListener(type, fn);
      host.removeEventListener('pointermove', follow);
      sign.destroy();
    };
  }

  let canvas = first;
  /** Tears down the sign a rebuild is replacing, once its successor has drawn. */
  let retire: (() => void) | undefined;
  // A destroyed sign loses its WebGL context, and a canvas waiting on it to come back draws as a
  // blank placeholder, so a sign made again goes on a fresh canvas over the old one, which leaves
  // once the new sign has drawn.
  const rebuild = () => {
    retire?.();
    const old = stop;
    if (old === undefined) {
      stop = start(canvas, () => {});
      return;
    }
    place = at();
    const prev = canvas;
    canvas = prev.cloneNode() as HTMLCanvasElement;
    prev.after(canvas);
    const done = () => {
      if (retire !== done) return;
      retire = undefined;
      old();
      prev.remove();
    };
    retire = done;
    stop = start(canvas, done);
  };
  const unshare = watchLogoClock((next) => {
    clock = next;
    rebuild();
  });
  dark.addEventListener('change', rebuild);
  return () => {
    dark.removeEventListener('change', rebuild);
    unshare();
    unfollow();
    retire?.();
    stop?.();
  };
}
