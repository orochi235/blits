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
import { stillAs } from './logo-rest';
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

/** How long blinken's lights take to fall to what they are told to show, ms, with room to spare. */
const AFTERGLOW = 600;

/** A sign on its canvas, and the voice turning its hue. */
interface Sign {
  canvas: HTMLCanvasElement;
  hue: Handle<Subject>;
  stop(): void;
}

/**
 * Plays the wordmark on `first` as a blinken sign at up to 30 frames a second, in one loop that runs
 * until the sign goes. Off Home it plays on a transport of its own, with history for the debug panel.
 * It draws only where the picture changes: not through the standing scene between two hue sweeps, nor
 * while Home's clock stands still. The clock it plays on is still synced through that, so the end of
 * a nap is found in mix time at any rate. Once the page has had no input for `IDLE`, it stops its own
 * clock too, at its next still stretch, till there is input again: drawn for good, it would cost a tab
 * left open a share of the GPU. Losing focus, it settles to rest as every demo does, and rises again
 * on focus.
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
  /** The sign on show, and one made to take its place that has yet to draw. */
  let live: Sign | undefined;
  let pending: Sign | undefined;
  /** How far into its pass of hues the last sign was, for the next to go on from. */
  let place = 0;
  const at = () => {
    const elapsed = (pending ?? live)?.hue.elapsed ?? Number.NaN;
    return Number.isFinite(elapsed) ? ((elapsed % CYCLE) + CYCLE) % CYCLE : place;
  };
  // Where the pointer was last over the sign, in dots, and whether it has been: kept for a sign made
  // again.
  const pointer = { x: 0, y: 0, r: REACH };
  let placed = false;
  let clock: Parameters<Parameters<typeof watchLogoClock>[0]>[0];
  const unfollow = followLogo(at);

  /** Plays a sign on `canvas`, calling `shown` once it has drawn its first frame. */
  function start(canvas: HTMLCanvasElement, shown: () => void): Sign {
    const undo: (() => void)[] = [];
    const stop = () => {
      for (const fn of undo.splice(0).reverse()) fn();
    };
    try {
      return { canvas, hue: mount(canvas, shown, (fn) => undo.push(fn)), stop };
    } catch (err) {
      stop();
      throw err;
    }
  }

  /** What `start` does, handing `stops` what undoes each part of it as it goes. */
  function mount(
    canvas: HTMLCanvasElement,
    shown: () => void,
    stops: (fn: () => void) => void,
  ): Handle<Subject> {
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
    let gone = false;
    stops(() => {
      gone = true;
      sign.destroy();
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
    hue.weight = calm.matches ? 0 : 1;
    // Asked for less motion, it stands at once rather than at the end of the pass playing.
    const recolor = () => {
      sign.setProgram(program(calm.matches));
      sign.restart();
      if (calm.matches) sign.seek(0, { hold: true });
      hue.weight = calm.matches ? 0 : 1;
      lit();
      changed();
    };
    calm.addEventListener('change', recolor);
    stops(() => calm.removeEventListener('change', recolor));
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
    /** The dot nearest the pointer, whose weight in the halo tells how far the halo has come. */
    const nearest = () => {
      const x = Math.min(cols - 1, Math.max(0, Math.round(pointer.x)));
      const y = Math.min(rows - 1, Math.max(0, Math.round(pointer.y)));
      return dots[y * cols + x] ?? (dots[0] as Subject);
    };
    let under = nearest();
    const follow = (e: MouseEvent) => {
      const box = canvas.getBoundingClientRect();
      const pitch = box.width / (cols + 2 * sign.board.margin);
      const x = (e.clientX - box.left) / pitch - sign.board.margin - 0.5;
      const y = (e.clientY - box.top) / pitch - sign.board.margin - 0.5;
      if (!Number.isFinite(x) || !Number.isFinite(y)) return;
      pointer.x = x;
      pointer.y = y;
      placed = true;
      under = nearest();
    };
    // Pointing at it or focusing it runs the rainbow; only the pointer brings up the halo, once it has
    // said where it is. A sign made again takes up both from the link as it stands.
    let pointed = host.matches(':hover');
    let focused = host.matches(':focus');
    let rainbow = false;
    let glow = 0;
    const lit = () => {
      rainbow = !calm.matches && (pointed || focused);
      glow = pointed && placed && !calm.matches ? 1 : 0;
      sign.setLayer('rainbow', rainbow);
      near.set(glow);
    };

    /** The loop's time at the last frame taken up, whether drawn or found to be the same. */
    let time = Number.NEGATIVE_INFINITY;
    /** Whether something other than time changed the picture, until a draw has shown it. */
    let due = true;
    /** Whether this paint draws, and whether the lights go straight to it rather than fall to it. */
    let draw = false;
    let jump = false;
    /** The mix's time, gain, and still picture as last drawn. */
    const last = { now: Number.NaN, gain: Number.NaN, still: null as number | null };
    /** The frame time the picture has been the same since. */
    let since = Number.NEGATIVE_INFINITY;
    /** The mix's time when there was last input, and whether it has since gone long enough to rest. */
    let there = m.now;
    let asleep = false;

    const still = () => stillAs(sign.pass(), (hue.weight as number) > 0 ? hue.elapsed : null);
    /** Someone is there: the time it rested comes off its clock, so it goes on from where it stopped. */
    const stir = () => {
      there = m.now;
      if (!asleep) return;
      asleep = false;
      due = true;
      own?.rebase();
    };
    const changed = () => {
      stir();
      due = true;
    };
    const hovers = (
      [
        ['pointerenter', () => (pointed = true)],
        ['pointerleave', () => (pointed = false)],
        ['focus', () => (focused = true)],
        ['blur', () => (focused = false)],
      ] as const
    ).map(([type, set]) => {
      const fn = (e: Event) => {
        if (type === 'pointerenter') follow(e as MouseEvent);
        set();
        lit();
        changed();
      };
      return [type, fn] as const;
    });
    for (const [type, fn] of hovers) host.addEventListener(type, fn);
    stops(() => {
      for (const [type, fn] of hovers) host.removeEventListener(type, fn);
    });
    const move = (e: PointerEvent) => {
      const known = placed;
      follow(e);
      if (placed !== known) lit();
      due = true;
    };
    host.addEventListener('pointermove', move);
    stops(() => host.removeEventListener('pointermove', move));
    lit();

    let showed = false;
    let contextLost = false;
    const lose = () => {
      contextLost = true;
      showed = false;
    };
    const restore = () => {
      contextLost = false;
      changed();
    };
    canvas.addEventListener('webglcontextlost', lose);
    canvas.addEventListener('webglcontextrestored', restore);
    stops(() => {
      canvas.removeEventListener('webglcontextlost', lose);
      canvas.removeEventListener('webglcontextrestored', restore);
    });

    const sync = (now: number) => {
      draw = false;
      const gained = m.gain !== last.gain;
      if (asleep && !due && !gained) return;
      // The loop takes a stopped sign's frame at the time it stopped at, and stops a settling one on
      // the frame its gain reaches 0: neither has a later frame to leave it to.
      jump = now <= time || (gained && m.gain === 0);
      if (!jump && now - time < EVERY) return;
      time = now;
      if (asleep) {
        asleep = false;
        own?.rebase();
      }
      own?.sync(now);
      // Home's clock has yet to start, and blinken draws nothing till it does.
      if (!Number.isFinite(m.now)) return;
      if (!(m.now >= there)) there = m.now;
      const stood = still();
      const same =
        !due &&
        !gained &&
        ((shared !== undefined && m.now === last.now) ||
          (stood !== null && stood === last.still && halo.weightOf(under) === glow));
      if (!same) since = now;
      const settled = now - since >= AFTERGLOW;
      asleep = own !== undefined && settled && document.hasFocus() && m.now - there > IDLE;
      const turning = rainbow && m.now !== last.now;
      draw = !settled || (turning && !asleep);
    };
    /** How far blinken's clock runs ahead of the loop's, by the jumps so far. */
    let ahead = 0;
    const light = () => {
      for (const fn of fns) fn(time + ahead);
    };
    const paint = () => {
      if (!draw) return;
      draw = false;
      last.now = m.now;
      last.gain = m.gain;
      last.still = still();
      if (jump) {
        // Its lights fall by the time between two draws, and it takes over 250 ms, or four times the
        // gap before, for the page having been away: two draws this far apart land them.
        ahead += 250;
        light();
        ahead += 1000;
      }
      light();
      jump = false;
      due = false;
      if (showed || contextLost) return;
      showed = true;
      shown();
      if (!gone) onDraw?.();
    };
    const sought = () => {
      changed();
      draw = jump = Number.isFinite(m.now);
    };
    const ticks = shared ?? own;
    // Heard before the loop hears it, so its paint after a seek draws where the seek landed.
    const unwatch = [ticks?.onSeek(sought), ticks?.onWake(changed), clock?.onMove(changed)];
    stops(() => {
      for (const off of unwatch) off?.();
    });
    const playing = loop(own ?? [], canvas, sync, paint, { sleep: false, settle: [m] });
    stops(() => playing.stop());
    if (shared !== undefined) stops(shared.onSeek(() => playing.paint()));
    for (const type of THERE) window.addEventListener(type, stir, { passive: true });
    stops(() => {
      for (const type of THERE) window.removeEventListener(type, stir);
    });
    const resize = new MutationObserver(changed);
    resize.observe(canvas, { attributes: true, attributeFilter: ['width', 'height'] });
    stops(() => resize.disconnect());
    return hue;
  }

  /** Puts the sign on `canvas` in the place of the one on show, now that it has drawn. */
  const promote = (canvas: HTMLCanvasElement) => {
    if (pending?.canvas !== canvas) return;
    const old = live;
    live = pending;
    pending = undefined;
    old?.stop();
    old?.canvas.remove();
  };
  let used = false;
  // A destroyed sign loses its WebGL context, and a canvas waiting on it to come back draws as a
  // blank placeholder, so a sign made again goes on a fresh canvas over the old one, which leaves
  // once the new sign has drawn. One replaced before it drew leaves at once.
  const rebuild = () => {
    place = at();
    const beside = pending?.canvas ?? live?.canvas ?? first;
    const canvas = used ? (beside.cloneNode() as HTMLCanvasElement) : first;
    used = true;
    if (canvas !== first) beside.after(canvas);
    if (beside !== live?.canvas && beside !== canvas) beside.remove();
    pending?.stop();
    pending = undefined;
    try {
      pending = start(canvas, () => promote(canvas));
    } catch (err) {
      if (live !== undefined) canvas.remove();
      else if (canvas !== first) canvas.replaceWith(first);
      throw err;
    }
  };
  /** Makes the sign again for a change of theme or clock; failing that, the one on show stays. */
  const remake = () => {
    try {
      rebuild();
    } catch (err) {
      console.error(err);
    }
  };
  let unshare: () => void;
  try {
    unshare = watchLogoClock((next) => {
      clock = next;
      if (used) remake();
      else rebuild();
    });
  } catch (err) {
    unfollow();
    throw err;
  }
  dark.addEventListener('change', remake);
  return () => {
    dark.removeEventListener('change', remake);
    unshare();
    unfollow();
    const canvas = (live ?? pending)?.canvas ?? first;
    if (live !== undefined) pending?.canvas.remove();
    pending?.stop();
    live?.stop();
    pending = live = undefined;
    if (canvas !== first) canvas.replaceWith(first);
  };
}
