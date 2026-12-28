import { type Handle, kit, mix, patch, sum } from '@msb235/blits';
import { demo } from '../demo';
import { frameTime } from '../loop';
import { unrecorded } from '../play';

interface Spark {
  /** Where its burst went off, as a share of the canvas's width. */
  x: number;
  y: number;
  /** Which of Auto's bursts it belongs to, or 0 for a click's. */
  round: number;
  angle: number;
  speed: number;
}
interface SparkPose {
  dx: number;
  dy: number;
  alpha: number;
}

const SPARK = kit<SparkPose>({ dx: sum(), dy: sum(), alpha: sum() });

const HEIGHT = 260;
/** How often a burst goes off by itself, ms of mix time. */
const EVERY = 1400;
/** How many bursts Auto goes through before it starts over. */
const ROUNDS = 6;

const FLY = 1200;
const MAX_CLICKS = 32;
const GONE = { dx: 0, dy: 0, alpha: 0 };
/**
 * Out along its angle, pulled down, fading as it goes, over `FLY` ms of a pass `ms` long, starting
 * `EVERY` ms later for each later round.
 */
const flying = (ms: number) =>
  patch<Spark, SparkPose>(
    ms,
    (phase, s) => {
      const t = phase * ms - s.round * EVERY;
      const q = (t < 0 ? t + ms : t) / FLY;
      if (q >= 1) return GONE;
      return {
        dx: Math.cos(s.angle) * s.speed * q,
        dy: Math.sin(s.angle) * s.speed * q + 140 * q * q,
        alpha: 1 - q * q,
      };
    },
    { writes: ['dx', 'dy', 'alpha'] },
  );
const fly = flying(FLY);
/** Every one of Auto's bursts in turn, one every `EVERY` ms. */
const rounds = flying(EVERY * ROUNDS);

const sparksAt = (x: number, y: number, round = 0): Spark[] =>
  Array.from({ length: 40 }, () => ({
    x,
    y,
    round,
    angle: Math.random() * 2 * Math.PI,
    speed: 40 + Math.random() * 90,
  }));

export default demo((d) => {
  const { root } = d;
  const canvas = document.createElement('canvas');
  canvas.className = 'burst';
  root.append(canvas);
  d.stops(() => canvas.remove());
  const ctx = canvas.getContext('2d');
  if (ctx === null) throw new Error('the browser could not provide a canvas context.');

  const m = mix<Spark, SparkPose>(SPARK, d.options('burst'));
  d.closes(m);
  m.sync(frameTime());
  // Each voice's sparks, for as long as the mix or its history holds the voice.
  const sparksOf = new WeakMap<Handle<Spark>, Spark[]>();

  // Auto is one voice looping for good over a few bursts' sparks, each round a burst later.
  const auto = Array.from({ length: ROUNDS }, (_, r) =>
    sparksAt(0.2 + 0.6 * Math.random(), HEIGHT * (0.3 + 0.3 * Math.random()), r),
  ).flat();
  sparksOf.set(m.cue({ patch: rounds, subjects: auto, loop: true }), auto);

  // One voice per click, for one pass: when it ends the voice leaves the mix, and a seek back
  // brings it back.
  const locked = unrecorded(m);
  d.on(canvas, 'click', (e) => {
    if (locked()) return;
    if (m.voices('click burst').length >= MAX_CLICKS) return;
    const box = canvas.getBoundingClientRect();
    const sparks = sparksAt((e.clientX - box.left) / box.width, e.clientY - box.top);
    sparksOf.set(m.cue({ patch: fly, subjects: sparks, tags: ['click burst'] }), sparks);
  });

  const pose = { dx: 0, dy: 0, alpha: 1 };
  const paint = () => {
    const width = canvas.clientWidth;
    canvas.width = width * devicePixelRatio;
    canvas.height = HEIGHT * devicePixelRatio;
    ctx.scale(devicePixelRatio, devicePixelRatio);
    ctx.fillStyle = getComputedStyle(root).color;
    for (const voice of m.voices()) {
      if (voice.state === 'pending') continue;
      for (const s of sparksOf.get(voice) ?? []) {
        m.probe(s, pose);
        if (pose.alpha <= 0) continue;
        ctx.globalAlpha = pose.alpha;
        ctx.fillRect(s.x * width + pose.dx - 2, s.y + pose.dy - 2, 4, 4);
      }
    }
  };
  d.frame(m, (now) => m.sync(now), paint);
});
