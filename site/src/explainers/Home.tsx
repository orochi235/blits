import { css, ink, keys, kit, mul, patch, sum, toHex } from '@msb235/blits';
import { f } from '@weasel-js/labkit';
import { CYCLE, hueAt, logoAt, shareLogoClock, turned } from './hues';
import { label } from './kit/draw';
import { Explainer } from './kit/Explainer';
import type { Scene, VoiceDef } from './kit/scene';

interface Swatch {
  i: number;
}
interface Pose {
  gain: number;
  lift: number;
  color?: number[];
}

const config = f.schema({
  pulse: f.boolean(true).label('Pulse'),
  wave: f.boolean(true).label('Wave'),
  tint: f.boolean(true).label('Tint'),
});
type Config = ReturnType<typeof config.defaults>;

const swatches: Swatch[] = [0, 1, 2, 3, 4].map((i) => ({ i }));

const PART = kit<Pose>({ gain: mul(), lift: sum(), color: ink() });

const pulse = patch<Swatch, Pose>(
  2400,
  (phase, s) => ({ gain: 0.6 + 0.4 * Math.sin(phase * 2 * Math.PI + s.i * 0.9) }),
  { writes: ['gain'] },
);

const wave = keys<Swatch, Pose>(
  1600,
  [
    { at: 0, delta: { lift: 0 } },
    { at: 0.5, delta: { lift: 1 }, ease: 'ease-out' },
    { at: 1, delta: { lift: 0 }, ease: 'ease-in' },
  ],
  {},
);

/**
 * The logo's hues on the swatches, each change sweeping across them as it does across the logo. The
 * row samples the logo's diagonal, so a change that crosses the logo from side to side and one that
 * climbs it both run along the row.
 */
const tint = patch<Swatch, Pose>(
  CYCLE,
  (phase, s) => ({
    color: turned(hueAt(phase * CYCLE, s.i, s.i, swatches.length, swatches.length)),
  }),
  { writes: ['color'] },
);

function scene(): Scene<Swatch, Pose, Config> {
  // Read once, so the player and the tracks' preview start Tint at one place in the pass.
  return atPhase(logoAt());
}

function atPhase(seek: number): Scene<Swatch, Pose, Config> {
  return {
    fork: () => atPhase(seek),
    kit: PART,
    subjects: () => swatches,
    voices: (): VoiceDef<Swatch, Pose>[] => [
      { name: 'Pulse', color: 'v1', spec: { patch: pulse, loop: true, fade: { in: 400 } } },
      {
        name: 'Wave',
        color: 'v2',
        spec: { patch: wave, loop: true, stagger: (s) => s.i * 140, fade: { in: 400 } },
      },
      { name: 'Tint', color: 'v3', spec: { patch: tint, loop: true, seek } },
    ],
    ledger: { subject: (all) => all[2] as Swatch, channels: ['gain', 'lift', 'color'] },
    attach(_mix, _config, handles, clock) {
      const tint = handles[2];
      if (clock === undefined || tint === undefined) throw new Error('Home needs a shared clock');
      return shareLogoClock(clock, () => tint.elapsed);
    },
  };
}

/** A tint with no coverage leaves the swatch its own color; an ink pose holds its coverage fifth. */
const tinted = (v: number[] | undefined): v is number[] => v !== undefined && (v[4] ?? 0) > 0;

function describeTint(value: unknown): string {
  const color = value as number[] | undefined;
  if (!tinted(color)) return '—';
  // Report the ink and its coverage, so the reader can lay it over the stage's backdrop.
  const weight = color[4] as number;
  const hex = toHex(color.map((component) => component / weight))
    .toString(16)
    .padStart(6, '0');
  return weight < 1 ? `#${hex} · ${Math.round(100 * weight)}%` : `#${hex}`;
}

export default function Home() {
  return (
    <Explainer
      scene={scene}
      schema={config}
      toggles={[
        { name: 'Pulse', color: 'v1', key: 'pulse' },
        { name: 'Wave', color: 'v2', key: 'wave' },
        { name: 'Tint', color: 'v3', key: 'tint' },
      ]}
      duration={CYCLE}
      aspect={0.36}
      caption="Five subjects under three voices. Each voice runs on its own clock, and the mix folds whatever is playing into one pose per swatch: its gain, its lift and its color. Switch a voice off in the table and the others carry on."
      format={{ color: describeTint }}
      draw={(ctx, frame, size, ink) => {
        const n = frame.subjects.length;
        const gap = size.w / (n + 1);
        const side = Math.min(gap * 0.62, size.h * 0.36);
        const base = size.h * 0.78;
        frame.poses.forEach((pose, i) => {
          const cx = gap * (i + 1);
          const y = base - side - (pose.lift ?? 0) * size.h * 0.3;
          ctx.globalAlpha = 0.25 + 0.75 * Math.max(0, Math.min(1, pose.gain ?? 1));
          ctx.fillStyle = ink.soft;
          ctx.fillRect(cx - side / 2, y, side, side);
          ctx.globalAlpha = 1;
          if (tinted(pose.color)) {
            // Over the swatch's own color and no more opaque than it, so a thin tint shows it through.
            ctx.globalCompositeOperation = 'source-atop';
            ctx.fillStyle = css(pose.color);
            ctx.fillRect(cx - side / 2, y, side, side);
            ctx.globalCompositeOperation = 'source-over';
          }
        });
        ctx.strokeStyle = ink.rule;
        ctx.beginPath();
        ctx.moveTo(gap / 2, base + 0.5);
        ctx.lineTo(size.w - gap / 2, base + 0.5);
        ctx.stroke();
        label(ctx, 'Subject', gap * 3, Math.min(base + 20, size.h - 5), ink.soft, 'center');
      }}
    />
  );
}
