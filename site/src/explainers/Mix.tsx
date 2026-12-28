import { kit, patch, sum } from '@msb235/blits';
import { f } from '@weasel-js/labkit';
import { label, lamp } from './kit/draw';
import { Explainer } from './kit/Explainer';
import type { Ink } from './kit/ink';
import type { Scene } from './kit/scene';

interface Subject {
  i: number;
}

// Every channel but `height` carries one voice's contribution alone, so the stage can stack them per
// subject; `height` is the pose a host would write.
interface Pose {
  height: number;
  wave: number;
  pulse: number;
  swell: number;
  ripple: number;
  flicker: number;
}

const layers = [
  { key: 'wave', name: 'Wave', color: 'v1' },
  { key: 'pulse', name: 'Pulse', color: 'v2' },
  { key: 'swell', name: 'Swell', color: 'v3' },
  { key: 'ripple', name: 'Ripple', color: 'v4' },
  { key: 'flicker', name: 'Flicker', color: 'v5' },
] as const;

const COUNT = 12;
const DURATION = 8000;
const MUTE_OVER = 1500;
const MUTE_STEP = 100;
const LAST_MUTE = DURATION - MUTE_OVER;
const subjects: Subject[] = Array.from({ length: COUNT }, (_, i) => ({ i }));

const config = f.schema({
  focus: f
    .number(2)
    .range(0, COUNT - 1)
    .step(1)
    .label('Ledger subject'),
  wave: f.number(1).range(0, 1).step(0.05).label('Weight of wave'),
  pulse: f.number(1).range(0, 1).step(0.05).label('Weight of pulse'),
  swell: f.number(0.7).range(0, 1).step(0.05).label('Weight of swell'),
  ripple: f.number(1).range(0, 1).step(0.05).label('Weight of ripple'),
  flicker: f.number(1).range(0, 1).step(0.05).label('Weight of flicker'),
  muteAt: f
    .number(5000)
    .range(0, LAST_MUTE)
    .step(MUTE_STEP)
    .suffix('ms')
    .endless('never')
    .label('Mute at'),
});
type Config = ReturnType<typeof config.defaults>;

const TAU = 2 * Math.PI;
const RIPPLE_AT = 1500;
/** The stage's margin each side of the columns. */
const EDGE = 16;
const flickering = new Set([2, 7, 8]);
/** The folded height at which a lamp reads fully lit; past it, the lamp glows. */
const FULL = 0.8;

function rgb(hex: string): [number, number, number] | null {
  const m = /^#([0-9a-f]{6})$/i.exec(hex.trim());
  if (!m?.[1]) return null;
  const n = Number.parseInt(m[1], 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

/** The voices' colors blended by what each adds, so a lamp's hue says who is lighting it. */
function blend(ink: Ink, parts: { color: string; v: number }[]): string {
  let total = 0;
  const acc = [0, 0, 0];
  for (const p of parts) {
    const c = rgb(p.color);
    if (!c || p.v <= 0) continue;
    total += p.v;
    for (let k = 0; k < 3; k++) acc[k] = (acc[k] ?? 0) + (c[k] ?? 0) * p.v;
  }
  if (total === 0) return ink.soft;
  const [r, g, b] = acc.map((x) => Math.round(x / total));
  return `rgb(${r}, ${g}, ${b})`;
}

const ledgerView = {
  key: 'focus',
  subject: (s: Subject[], c: Config) => (s[c.focus] ?? s[0]) as Subject,
} as const;

function scene(c: Config): Scene<Subject, Pose, Config> {
  return {
    kit: kit<Pose>({
      height: sum(),
      wave: sum(),
      pulse: sum(),
      swell: sum(),
      ripple: sum(),
      flicker: sum(),
    }),
    subjects: () => subjects,
    voices: () => {
      const specs = {
        wave: {
          patch: patch<Subject, Pose>(
            3000,
            (phase, s) => {
              const v = 0.5 * (0.5 + 0.5 * Math.sin(TAU * (phase - s.i / COUNT)));
              return { height: v, wave: v };
            },
            { writes: ['height', 'wave'] },
          ),
          loop: true,
          weight: c.wave,
        },
        pulse: {
          patch: patch<Subject, Pose>(
            1200,
            (phase) => {
              const v = 0.35 * (0.5 - 0.5 * Math.cos(TAU * phase));
              return { height: v, pulse: v };
            },
            { writes: ['height', 'pulse'] },
          ),
          loop: true,
          target: (s) => s.i % 2 === 0,
          weight: c.pulse,
        },
        swell: {
          patch: patch<Subject, Pose>(
            4000,
            (phase) => {
              const v = 0.4 * Math.sin(Math.PI * phase) ** 2;
              return { height: v, swell: v };
            },
            { writes: ['height', 'swell'] },
          ),
          loop: true,
          weight: c.swell,
        },
        ripple: {
          patch: patch<Subject, Pose>(
            1400,
            (phase) => {
              const v = 0.45 * Math.sin(Math.PI * phase) ** 2;
              return { height: v, ripple: v };
            },
            { writes: ['height', 'ripple'] },
          ),
          start: RIPPLE_AT,
          stagger: (s) => s.i * 120,
          weight: c.ripple,
        },
        flicker: {
          patch: patch<Subject, Pose>(
            900,
            (phase, s) => {
              const v = 0.06 + 0.2 * (0.5 + 0.5 * Math.sin(TAU * 7 * phase + s.i * 2)) ** 2;
              return { height: v, flicker: v };
            },
            { writes: ['height', 'flicker'] },
          ),
          loop: true,
          subjects: subjects.filter((s) => flickering.has(s.i)),
          weight: c.flicker,
        },
      } satisfies Record<
        (typeof layers)[number]['key'],
        ReturnType<Scene<Subject, Pose, Config>['voices']>[number]['spec']
      >;
      return layers.map(({ key, name, color }) => ({ name, color, spec: specs[key] }));
    },
    events: () =>
      c.muteAt <= LAST_MUTE
        ? [
            {
              at: c.muteAt,
              afterSync: true,
              run: (m, _handles, _solo, at) => m.mute({ at, over: MUTE_OVER }),
            },
          ]
        : [],
    ledger: { subject: (s) => ledgerView.subject(s, c), channels: ['height'] },
  };
}

export default function Mix() {
  return (
    <Explainer
      scene={scene}
      ledgerView={ledgerView}
      schema={config}
      duration={DURATION}
      aspect={0.56}
      minHeight={185}
      caption="Each lamp is one subject, lit to its folded height and tinted by the voices lighting it; the pips under it show the voices currently reaching it with positive weight. Below, each column stacks what each voice adds, and the line on top is the folded pose. Pulse only reaches the even ones and flicker only lamps 2, 7, and 8; ripple sweeps the row once and leaves. At the “Mute at” time any voices still playing fade out together. At the right end, the mix never mutes. Click a column to itemize it in the table."
      pick={(x, _y, size) => {
        const i = Math.floor((x - EDGE) / ((size.w - 2 * EDGE) / COUNT));
        return i >= 0 && i < COUNT ? { focus: i } : undefined;
      }}
      draw={(ctx, frame, size, ink, c) => {
        const left = EDGE;
        const right = size.w - EDGE;
        const col = (right - left) / COUNT;
        const r = Math.min(col * 0.32, 20);
        const lampY = 30 + r * 1.5;
        const pipY = lampY + r + 14;
        const pipGap = Math.min(7, col / 5);
        const top = pipY + 22;
        const bottom = size.h - 28;
        const bar = col * 0.56;
        const y = (v: number) => bottom - (v / 1.6) * (bottom - top);

        ctx.strokeStyle = ink.rule;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(left, bottom + 0.5);
        ctx.lineTo(right, bottom + 0.5);
        ctx.stroke();

        const painted = layers.map(({ key, color }) => ({ key, color: ink.voice(color) }));
        const pips = frame.fade === 0 ? undefined : painted;
        frame.subjects.forEach((s, i) => {
          const pose = frame.poses[i];
          const cx = left + col * (i + 0.5);
          const x0 = cx - bar / 2;
          if (i === c.focus) {
            ctx.fillStyle = ink.rule;
            ctx.globalAlpha = 0.5;
            ctx.fillRect(cx - col / 2 + 2, top - 6, col - 4, bottom - top + 6);
            ctx.globalAlpha = 1;
          }
          const parts = painted.map((l) => ({ color: l.color, v: pose?.[l.key] ?? 0 }));
          lamp(ctx, ink, cx, lampY, r, (pose?.height ?? 0) / FULL, blend(ink, parts));
          pips?.forEach((l, k) => {
            if (!(frame.handles[k]?.weightOf(s) > 0)) return;
            const v = parts[k]?.v ?? 0;
            ctx.fillStyle = l.color;
            ctx.beginPath();
            const radius = Math.min(pipGap * 0.45, 1.2 + 2 * Math.min(1, v / 0.35));
            ctx.arc(cx + (k - 2) * pipGap, pipY, radius, 0, TAU);
            ctx.fill();
          });
          let base = 0;
          for (const layer of painted) {
            const v = pose?.[layer.key] ?? 0;
            if (v <= 0) continue;
            ctx.fillStyle = layer.color;
            ctx.fillRect(x0, y(base + v), bar, y(base) - y(base + v));
            base += v;
          }
          const folded = pose?.height;
          if (folded !== undefined) {
            ctx.strokeStyle = ink.ink;
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(x0 - 4, y(folded));
            ctx.lineTo(x0 + bar + 4, y(folded));
            ctx.stroke();
          }
          label(ctx, String(s.i), cx, size.h - 10, i === c.focus ? ink.ink : ink.soft, 'center');
        });

        const live = frame.handles.some((h) => h.state !== 'done');
        const when =
          c.muteAt > LAST_MUTE
            ? 'never muted'
            : frame.handles.some((h) => h.state === 'fading')
              ? 'muting'
              : `mute() at ${(c.muteAt / 1000).toFixed(1)} s`;
        label(ctx, live ? `Live, ${when}` : 'Not live: every voice is done', left, 18, ink.soft);
      }}
    />
  );
}
