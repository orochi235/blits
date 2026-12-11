import type { Easing, Handle, Setting } from '@msb235/blits';
import { curve, keys, kit, patch, sum } from '@msb235/blits';
import { f } from '@weasel-js/labkit';
import { useRef } from 'react';
import { label, lamp } from './kit/draw';
import { Explainer } from './kit/Explainer';
import type { Ink } from './kit/ink';
import type { Scene } from './kit/scene';

interface Pose {
  fn: number;
  keys: number;
}

const DURATION = 3000;
const NAMES = ['linear', 'ease', 'ease-in', 'ease-out', 'ease-in-out'] as const;

const config = f.schema({
  ease: f
    .enum('ease-in-out', [...NAMES, 'bezier', 'steps'])
    .labels([
      ...NAMES.map((n) => ({ value: n, label: n })),
      { value: 'bezier', label: 'cubic-bezier' },
      { value: 'steps', label: 'steps' },
    ])
    .label('Curve')
    .section('Easing of the keys', { pack: 'one-up' }),
  x1: f
    .number(0.7)
    .range(0, 1)
    .step(0.05)
    .label('x1')
    .section('Easing of the keys')
    .showIf((c) => c.ease === 'bezier'),
  y1: f
    .number(-0.4)
    .range(-0.5, 1.5)
    .step(0.05)
    .label('y1')
    .section('Easing of the keys')
    .showIf((c) => c.ease === 'bezier'),
  x2: f
    .number(0.3)
    .range(0, 1)
    .step(0.05)
    .label('x2')
    .section('Easing of the keys')
    .showIf((c) => c.ease === 'bezier'),
  y2: f
    .number(1.4)
    .range(-0.5, 1.5)
    .step(0.05)
    .label('y2')
    .section('Easing of the keys')
    .showIf((c) => c.ease === 'bezier'),
  count: f
    .number(4)
    .range(1, 10)
    .step(1)
    .label('Steps')
    .section('Easing of the keys')
    .showIf((c) => c.ease === 'steps'),
  jump: f
    .enum('end', ['start', 'end'])
    .radio()
    .label('Jump')
    .section('Easing of the keys')
    .showIf((c) => c.ease === 'steps'),
});
type Config = ReturnType<typeof config.defaults>;

function easingOf(c: Config): Easing {
  if (c.ease === 'bezier') return { bezier: [c.x1, c.y1, c.x2, c.y2] };
  if (c.ease === 'steps') return { steps: c.count, jump: c.jump };
  return c.ease;
}

const STOPS = [
  { at: 0, delta: { keys: 0 } },
  { at: 0.5, delta: { keys: 1 } },
  { at: 1, delta: { keys: 0 } },
];

const fnPatch = patch<object, Pose>(DURATION, (phase) => ({ fn: Math.sin(Math.PI * phase) ** 2 }), {
  writes: ['fn'],
});

function keysPatch(c: Config) {
  return keys<object, Pose>(DURATION, STOPS, { ease: easingOf(c) });
}

const subject = { id: 'subject' };

function scene(c: Config): Scene<typeof subject, Pose, Config> {
  return {
    kit: kit<Pose>({ fn: sum(), keys: sum() }),
    subjects: () => [subject],
    voices: () => [
      { name: 'patch', color: 'v1', spec: { patch: fnPatch, loop: true } },
      { name: 'keys', color: 'v2', spec: { patch: keysPatch(c), loop: true } },
    ],
    ledger: { subject: () => subject, channels: ['fn', 'keys'] },
  };
}

interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** The value range every plot shares, wide enough for a bezier's overshoot. */
const LO = -0.5;
const HI = 1.5;

function frameBox(ctx: CanvasRenderingContext2D, box: Box, ink: Ink) {
  const py = (v: number) => box.y + box.h - ((v - LO) / (HI - LO)) * box.h;
  ctx.strokeStyle = ink.rule;
  ctx.lineWidth = 1;
  ctx.strokeRect(box.x + 0.5, box.y + 0.5, box.w, box.h);
  ctx.setLineDash([3, 3]);
  for (const v of [0, 1]) {
    ctx.beginPath();
    ctx.moveTo(box.x, Math.round(py(v)) + 0.5);
    ctx.lineTo(box.x + box.w, Math.round(py(v)) + 0.5);
    ctx.stroke();
  }
  ctx.setLineDash([]);
  return py;
}

/** One function of 0..1 drawn across a box, with a marker at `at`. */
function plot(
  ctx: CanvasRenderingContext2D,
  box: Box,
  ink: Ink,
  opts: {
    fn: (u: number) => number;
    color: string;
    at: number;
    value: number | undefined;
    title: string;
    stops?: { at: number; value: number }[];
    steps?: number;
  },
) {
  const py = frameBox(ctx, box, ink);
  const px = (u: number) => box.x + u * box.w;
  ctx.save();
  ctx.beginPath();
  ctx.rect(box.x, box.y, box.w, box.h);
  ctx.clip();
  ctx.strokeStyle = opts.color;
  ctx.lineWidth = 2;
  ctx.beginPath();
  if (opts.steps !== undefined) {
    ctx.moveTo(px(0), py(opts.fn(0)));
    for (let i = 0; i < opts.steps; i++) {
      const y = py(opts.fn((i + 0.5) / opts.steps));
      ctx.lineTo(px(i / opts.steps), y);
      ctx.lineTo(px((i + 1) / opts.steps), y);
    }
    ctx.lineTo(px(1), py(opts.fn(1)));
  } else {
    const n = Math.max(2, Math.round(box.w));
    ctx.moveTo(px(0), py(opts.fn(0)));
    for (let i = 1; i <= n; i++) {
      const u = i / n;
      ctx.lineTo(px(u), py(opts.fn(u)));
    }
  }
  ctx.stroke();
  ctx.fillStyle = opts.color;
  for (const s of opts.stops ?? []) {
    ctx.fillRect(px(s.at) - 4, py(s.value) - 4, 8, 8);
  }
  ctx.strokeStyle = ink.soft;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(Math.round(px(opts.at)) + 0.5, box.y);
  ctx.lineTo(Math.round(px(opts.at)) + 0.5, box.y + box.h);
  ctx.stroke();
  if (opts.value !== undefined) {
    ctx.fillStyle = ink.ink;
    ctx.beginPath();
    ctx.arc(px(opts.at), py(opts.value), 5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
  label(ctx, opts.title, box.x + 8, box.y + 18, ink.soft, 'left', opts.title.includes('('));
}

const stub = {} as Setting<void>;

const TRAIL_MS = DURATION * 0.1;
const GHOSTS = 10;

interface Trail {
  handle: Handle | undefined;
  t: number;
  elapsed: number;
  values: { t: number; value: number }[];
}

function sampleTrail(
  last: Trail | undefined,
  handle: Handle | undefined,
  t: number,
  value: number | undefined,
): Trail {
  const elapsed = handle?.elapsed ?? Number.NaN;
  const dt = t - (last?.t ?? t);
  const continues =
    last !== undefined &&
    last.handle === handle &&
    dt >= 0 &&
    Math.abs(elapsed - last.elapsed - dt * (handle?.rate ?? 1)) < 1;
  const values = continues ? last.values.filter((sample) => t - sample.t <= TRAIL_MS) : [];
  if (value !== undefined) {
    if (values.at(-1)?.t === t) values.pop();
    values.push({ t, value });
  }
  return { handle, t, elapsed, values: values.slice(-(GHOSTS + 1)) };
}

/**
 * One thing a channel drives: a puck gliding along a rail to `value`, trailed by where it was a
 * moment ago, and a lamp lit to the same value.
 */
function rail(
  ctx: CanvasRenderingContext2D,
  box: Box,
  ink: Ink,
  opts: {
    name: string;
    color: string;
    value: number | undefined;
    past: readonly { t: number; value: number }[];
  },
) {
  const gutter = 52;
  const x0 = box.x + gutter;
  const x1 = box.x + box.w - 2.4 * box.h;
  const cy = box.y + box.h / 2;
  const px = (v: number) => x0 + ((v - LO) / (HI - LO)) * (x1 - x0);
  label(ctx, opts.name, box.x, cy + 4, opts.color, 'left', true);
  ctx.strokeStyle = ink.rule;
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x0, cy);
  ctx.lineTo(x1, cy);
  ctx.stroke();
  ctx.lineCap = 'butt';
  ctx.lineWidth = 1;
  ctx.strokeStyle = ink.soft;
  for (const v of [0, 1]) {
    const x = Math.round(px(v)) + 0.5;
    ctx.beginPath();
    ctx.moveTo(x, cy - 9);
    ctx.lineTo(x, cy + 9);
    ctx.stroke();
    label(ctx, String(v), x, box.y + box.h + 2, ink.soft, 'center', true);
  }
  const r = Math.min(9, box.h * 0.3);
  ctx.fillStyle = opts.color;
  opts.past.forEach(({ value }, i) => {
    ctx.globalAlpha = (0.28 * (i + 1)) / opts.past.length;
    ctx.beginPath();
    ctx.arc(px(value), cy, r * 0.8, 0, Math.PI * 2);
    ctx.fill();
  });
  ctx.globalAlpha = 1;
  if (opts.value !== undefined) {
    ctx.beginPath();
    ctx.arc(px(opts.value), cy, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = ink.ink;
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }
  lamp(ctx, ink, box.x + box.w - box.h * 0.9, cy, box.h * 0.32, opts.value ?? 0, opts.color);
}

export default function Patch() {
  const trails = useRef<Trail[]>([]);
  return (
    <Explainer
      scene={scene}
      schema={config}
      duration={DURATION}
      aspect={0.68}
      minHeight={300}
      caption={
        <>
          The scrubber is the phase: one pass of both patches. On top, each value drives a puck and
          a lamp. The <code>patch</code> one glides steadily; the <code>keys</code> one moves with
          whatever easing you pick, on each segment between stops, and snaps when it's steps.
        </>
      }
      draw={(ctx, frame, size, ink, c) => {
        // Each voice's own place in its pass, which a seek on its handle moves alone.
        const phaseOf = (i: number) => {
          const ms = frame.handles[i]?.elapsed ?? Number.NaN;
          const time = Number.isFinite(ms) ? ms : frame.t;
          return (((time % DURATION) + DURATION) % DURATION) / DURATION;
        };
        const fnAt = phaseOf(0);
        const keysAt = phaseOf(1);
        const pad = 12;
        const kp = keysPatch(c);
        const pose = frame.poses[0];
        const trailOf = (i: number, value: number | undefined) => {
          const trail = sampleTrail(trails.current[i], frame.handles[i], frame.t, value);
          trails.current[i] = trail;
          return trail.values.slice(0, -1);
        };
        const railH = Math.max(28, Math.min(44, size.w * 0.055));
        rail(ctx, { x: pad, y: pad, w: size.w - 2 * pad, h: railH }, ink, {
          name: 'fn',
          color: ink.voice('v1'),
          value: pose?.fn,
          past: trailOf(0, pose?.fn),
        });
        rail(ctx, { x: pad, y: 2.4 * pad + railH, w: size.w - 2 * pad, h: railH }, ink, {
          name: 'keys',
          color: ink.voice('v2'),
          value: pose?.keys,
          past: trailOf(1, pose?.keys),
        });

        const top = 3 * pad + 2 * railH + 18;
        ctx.strokeStyle = ink.rule;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(pad, top - pad / 2 - 0.5);
        ctx.lineTo(size.w - pad, top - pad / 2 - 0.5);
        ctx.stroke();
        const plotH = size.h - top;
        const side = Math.min(plotH - pad, size.w * 0.3);
        const left = { x: pad, w: size.w - side - 4 * pad };
        const rowH = (plotH - 2 * pad) / 2;

        plot(ctx, { x: left.x, y: top, w: left.w, h: rowH }, ink, {
          fn: (u) => fnPatch.at(u, subject, stub).fn ?? 0,
          color: ink.voice('v1'),
          at: fnAt,
          value: pose?.fn === undefined ? undefined : fnPatch.at(fnAt, subject, stub).fn,
          title: 'patch(duration, at)',
        });
        plot(ctx, { x: left.x, y: top + pad + rowH, w: left.w, h: rowH }, ink, {
          fn: (u) => kp.at(u, subject, stub).keys ?? 0,
          color: ink.voice('v2'),
          at: keysAt,
          value: pose?.keys === undefined ? undefined : kp.at(keysAt, subject, stub).keys,
          title: 'keys(duration, stops)',
          steps: c.ease === 'steps' ? 2 * c.count : undefined,
          stops: STOPS.map((s) => ({ at: s.at, value: s.delta.keys })),
        });

        const ease = curve(easingOf(c));
        const seg = keysAt <= 0.5 ? keysAt / 0.5 : (keysAt - 0.5) / 0.5;
        const box = { x: size.w - side - pad, y: top, w: side, h: side };
        plot(ctx, box, ink, {
          fn: ease,
          color: ink.voice('v2'),
          at: seg,
          value: ease(seg),
          title: 'The easing',
          steps: c.ease === 'steps' ? c.count : undefined,
        });
        if (c.ease === 'bezier') {
          const px = (u: number) => box.x + u * box.w;
          const py = (v: number) => box.y + box.h - ((v - LO) / (HI - LO)) * box.h;
          ctx.strokeStyle = ink.soft;
          ctx.fillStyle = ink.soft;
          ctx.lineWidth = 1;
          for (const [ax, ay, bx, by] of [
            [0, 0, c.x1, c.y1],
            [1, 1, c.x2, c.y2],
          ] as const) {
            ctx.beginPath();
            ctx.moveTo(px(ax), py(ay));
            ctx.lineTo(px(bx), py(by));
            ctx.stroke();
            ctx.beginPath();
            ctx.arc(px(bx), py(by), 3.5, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }}
    />
  );
}
