import type { Channel as Ch, Setting } from '@msb235/blits';
import { kit, max, mix, mul, patch, sum } from '@msb235/blits';
import { f } from '@weasel-js/labkit';
import { label, lamp } from './kit/draw';
import { Explainer } from './kit/Explainer';
import type { Scene } from './kit/scene';

interface Pose {
  gain: number;
}

const subject = { id: 'selected handover' };
const comparison = { id: 'comparison handover' };

const config = f.schema({
  role: f.boolean(true).label('Same role'),
  gain: f.number(0.06).range(0, 1).step(0.01).label('Gain each voice writes'),
  channel: f.enum('mul', ['mul', 'max', 'sum']).radio().label('Channel'),
});
type Config = ReturnType<typeof config.defaults>;

const channels: Record<string, () => Ch<number>> = { sum, mul, max };

const HOLD = 1000;
const OVER = 4000;
const DURATION = HOLD * 2 + OVER;

/** How far the handover has got at time t: 0 is all A, 1 is all B. */
const share = (t: number) => Math.max(0, Math.min(1, (t - HOLD) / OVER));

const hold = (gain: number) =>
  patch<typeof subject, Pose>(0, () => ({ gain }), { writes: ['gain'] });

function build(c: Config) {
  return kit<Pose>({ gain: (channels[c.channel] ?? mul)() });
}

/** A's and B's weights across the handover, read off the mix clock. */
const leaving = (_s: typeof subject, setting: Setting) => 1 - share(setting.timestamp);
const arriving = (_s: typeof subject, setting: Setting) => share(setting.timestamp);

function samples(c: Config, role: boolean, weights: readonly number[]): [number, number][] {
  const m = mix<typeof subject, Pose>(build(c), { name: 'Role: curve sample', listed: false });
  const spot = role ? 'handover' : undefined;
  const a = m.cue({ patch: hold(c.gain), role: spot });
  const b = m.cue({ patch: hold(c.gain), role: spot });
  m.sync(0);
  try {
    return weights.map((k) => {
      a.weight = 1 - k;
      b.weight = k;
      return [k, m.probe(subject).gain];
    });
  } finally {
    m.close();
  }
}

function scene(c: Config): Scene<typeof subject, Pose, Config> {
  const voicesFor = (light: typeof subject, role: boolean, suffix = '') => {
    const spot = role ? 'handover' : undefined;
    return [
      {
        name: `A${suffix}`,
        color: 'v1',
        spec: { patch: hold(c.gain), weight: leaving, role: spot, subjects: [light] },
      },
      {
        name: `B${suffix}`,
        color: 'v2',
        spec: { patch: hold(c.gain), weight: arriving, role: spot, subjects: [light] },
      },
    ];
  };
  return {
    kit: build(c),
    subjects: () => [subject, comparison],
    voices: () => [
      ...voicesFor(subject, c.role),
      ...voicesFor(comparison, !c.role, ' (comparison)'),
    ],
    ledger: { subject: () => subject, channels: ['gain'] },
  };
}

const WEIGHTS = Array.from({ length: 51 }, (_, n) => n / 50);
const curves = new Map<string, { folded: [number, number][]; piled: [number, number][] }>();

function curvesFor(c: Config) {
  const key = `${c.channel}:${c.gain}`;
  let got = curves.get(key);
  if (!got) {
    got = { folded: samples(c, true, WEIGHTS), piled: samples(c, false, WEIGHTS) };
    curves.clear();
    curves.set(key, got);
  }
  return got;
}

const MONO = '12px "JetBrains Mono", ui-monospace, Menlo, monospace';
const BIG = '600 16px "JetBrains Mono", ui-monospace, Menlo, monospace';

/** Y-axis values to print, dropping any that would land on one already kept. */
function ticks(values: number[], py: (v: number) => number): number[] {
  const kept: number[] = [];
  for (const v of values) if (kept.every((k) => Math.abs(py(k) - py(v)) >= 16)) kept.push(v);
  return kept;
}

export default function Role() {
  return (
    <Explainer
      drawAtPlayedGain
      scene={scene}
      schema={config}
      duration={DURATION}
      aspect={0.66}
      minHeight={285}
      caption="Voice A hands over to voice B, and both write the same gain the whole way. In one role the light holds steady. Piled up, it holds steady with Sum, flares with Multiply at any gain below 1, and dips with Max at any gain above 0."
      draw={(ctx, frame, size, ink, c) => {
        const { folded, piled } = curvesFor(c);
        const rest = (channels[c.channel] ?? mul)().rest ?? 0;
        // How far each handover has got, by its own B, as a debugger can weigh one voice alone.
        const k = frame.handles[1]?.weightOf(subject) ?? share(frame.t);
        const otherK = frame.handles[3]?.weightOf(comparison) ?? share(frame.t);
        const live = frame.poses[0]?.gain;
        const other = frame.poses[1]?.gain;
        const inRole = c.role ? live : other;
        const pile = c.role ? other : live;

        const all = [...folded, ...piled].map((p) => p[1]);
        const peak = Math.max(c.gain, ...all);
        const lo = Math.min(0, ...all);

        const stageH = Math.max(110, Math.round(size.h * 0.38));
        const R = Math.max(10, Math.min(30, size.w * 0.045, stageH * 0.22));
        const r = R * 0.6;
        const cy = stageH * 0.5;

        const split = size.w * 0.33;
        const compact = size.w * 0.15 < 82;
        [size.w * 0.09, size.w * 0.24].forEach((x, i) => {
          const w = frame.weights[i] ?? (i === 0 ? 1 - k : k) * (frame.fade ?? 1);
          lamp(ctx, ink, x, cy, r, w, ink.voice(`v${i + 1}`));
          label(ctx, i === 0 ? 'A' : 'B', x, cy - r - 12, ink.ink, 'center');
          label(
            ctx,
            `${compact ? '' : 'weight '}${w.toFixed(2)}`,
            x,
            cy + r + 20,
            ink.soft,
            'center',
            true,
          );
        });
        label(ctx, `each writes ${c.gain.toFixed(2)}`, split / 2, cy + r + 42, ink.soft, 'center');

        ctx.strokeStyle = ink.rule;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(split + 0.5, 12);
        ctx.lineTo(split + 0.5, stageH - 12);
        ctx.stroke();
        // Lit on the plot's scale: the highest point either curve reaches is a fully lit lamp.
        const lit = (v: number | undefined) => ((v ?? lo) - lo) / Math.max(peak - lo, 1e-6);
        const lamps = [
          { x: size.w * 0.52, name: 'In one role', value: inRole, strong: c.role },
          { x: size.w * 0.82, name: 'Without the role', value: pile, strong: !c.role },
        ];
        for (const b of lamps) {
          lamp(ctx, ink, b.x, cy, R, lit(b.value), ink.light);
          label(ctx, b.name, b.x, cy - R - 14, b.strong ? ink.ink : ink.soft, 'center');
          ctx.font = BIG;
          ctx.fillStyle = b.strong ? ink.ink : ink.soft;
          ctx.textAlign = 'center';
          ctx.fillText(b.value === undefined ? '—' : b.value.toFixed(3), b.x, cy + R + 24);
        }

        const left = 56;
        const right = size.w - 16;
        const top = stageH + 12;
        const bottom = size.h - 36;
        const hi = lo + Math.max(peak - lo, 0.01) * 1.2;
        const px = (q: number) => left + q * (right - left);
        const py = (v: number) => bottom - ((v - lo) / (hi - lo)) * (bottom - top);

        ctx.strokeStyle = ink.rule;
        ctx.strokeRect(left + 0.5, top + 0.5, right - left, bottom - top);
        ctx.font = MONO;
        ctx.fillStyle = ink.soft;
        ctx.textAlign = 'right';
        for (const v of ticks([lo, c.gain, peak], py)) {
          ctx.fillText(v.toFixed(2), left - 8, py(v) + 4);
        }
        if (rest >= lo && rest <= hi) {
          ctx.setLineDash([3, 3]);
          ctx.strokeStyle = ink.soft;
          ctx.beginPath();
          ctx.moveTo(left, py(rest) + 0.5);
          ctx.lineTo(right, py(rest) + 0.5);
          ctx.stroke();
          ctx.setLineDash([]);
          label(ctx, 'rest', right - 6, py(rest) - 6, ink.soft, 'right');
        } else {
          const up = rest > hi;
          const y = up ? top + 16 : bottom - 6;
          label(ctx, `rest ${rest.toFixed(2)} ${up ? '↑' : '↓'}`, right - 6, y, ink.soft, 'right');
        }
        label(ctx, 'all A', left, size.h - 14, ink.soft);
        label(ctx, 'all B', right, size.h - 14, ink.soft, 'right');
        label(ctx, 'halfway', px(0.5), size.h - 14, ink.soft, 'center');

        const line = (points: [number, number][], color: string, strong: boolean) => {
          ctx.strokeStyle = color;
          ctx.lineWidth = strong ? 2.5 : 1.5;
          ctx.setLineDash(strong ? [] : [5, 4]);
          ctx.beginPath();
          points.forEach(([q, v], i) => {
            if (i === 0) ctx.moveTo(px(q), py(v));
            else ctx.lineTo(px(q), py(v));
          });
          ctx.stroke();
          ctx.setLineDash([]);
        };
        line(c.role ? piled : folded, ink.soft, false);
        line(c.role ? folded : piled, ink.ink, true);

        // Under its curve, or over one too near the plot's floor to leave room.
        const under = (v: number) => (py(v) + 20 <= bottom - 6 ? 20 : -10);
        const midF = folded[25]?.[1] ?? 0;
        const midP = piled[25]?.[1] ?? 0;
        if (Math.abs(midF - midP) < 1e-9) {
          label(ctx, 'the same either way', px(0.5), py(midF) - 10, ink.soft, 'center');
        } else {
          const up = midP > midF;
          const p = c.role ? ink.soft : ink.ink;
          const f = c.role ? ink.ink : ink.soft;
          label(ctx, 'without the role', px(0.5), py(midP) + (up ? -10 : under(midP)), p, 'center');
          label(ctx, 'in one role', px(0.5), py(midF) + (up ? under(midF) : -10), f, 'center');
        }

        // Marked where the run played them, on the curves; only the lamps settle.
        const [playedLive, playedOther] = frame.played.map((p) => p.gain);
        if (playedOther !== undefined) {
          ctx.strokeStyle = ink.soft;
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.arc(px(otherK), py(playedOther), 4.5, 0, Math.PI * 2);
          ctx.stroke();
        }
        if (playedLive !== undefined) {
          ctx.fillStyle = ink.ink;
          ctx.beginPath();
          ctx.arc(px(k), py(playedLive), 6, 0, Math.PI * 2);
          ctx.fill();
        }
      }}
    />
  );
}
