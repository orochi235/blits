import { css, ink, keys, kit, mul, patch, sum, toHex } from '@msb235/blits';
import { f } from '@weasel-js/labkit';
import { CYCLE, hueAt, logoAt, steerLogo, turned } from './hues';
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

/** The logo's hues on the swatches, each change sweeping across them as it does across the logo. */
const tint = patch<Swatch, Pose>(
  CYCLE,
  (phase, s) => ({ color: turned(hueAt(phase * CYCLE, s.i, 0, swatches.length, 1)) }),
  { writes: ['color'] },
);

function scene(c: Config): Scene<Swatch, Pose, Config> {
  const voices: VoiceDef<Swatch, Pose>[] = [];
  if (c.pulse)
    voices.push({
      name: 'Pulse',
      color: 'v1',
      spec: { patch: pulse, loop: true, fade: { in: 400 } },
    });
  if (c.wave)
    voices.push({
      name: 'Wave',
      color: 'v2',
      spec: { patch: wave, loop: true, stagger: (s) => s.i * 140, fade: { in: 400 } },
    });
  // Started where the logo is in its hues; from then on this clock steers the logo's.
  const from = logoAt();
  if (c.tint)
    voices.push({ name: 'Tint', color: 'v3', spec: { patch: tint, loop: true, seek: from } });
  return {
    kit: PART,
    subjects: () => swatches,
    voices: () => voices,
    ledger: { subject: (all) => all[2] as Swatch, channels: ['gain', 'lift', 'color'] },
    attach(m) {
      if (!c.tint) return { close() {} };
      steerLogo(() => from + (Number.isNaN(m.now) ? 0 : m.now));
      return { close: () => steerLogo(null) };
    },
  };
}

/** A tint with no coverage leaves the swatch its own color; an ink pose holds its coverage fifth. */
const tinted = (v: number[] | undefined): v is number[] => v !== undefined && (v[4] ?? 0) > 0;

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
      format={{
        color: (v) =>
          tinted(v as number[] | undefined)
            ? `#${toHex(v as number[])
                .toString(16)
                .padStart(6, '0')}`
            : '—',
      }}
      draw={(ctx, frame, size, ink) => {
        const n = frame.subjects.length;
        const gap = size.w / (n + 1);
        const side = Math.min(gap * 0.62, size.h * 0.36);
        const base = size.h * 0.78;
        frame.poses.forEach((pose, i) => {
          const cx = gap * (i + 1);
          const y = base - side - (pose.lift ?? 0) * size.h * 0.3;
          ctx.globalAlpha = 0.25 + 0.75 * Math.max(0, Math.min(1, pose.gain ?? 1));
          ctx.fillStyle = tinted(pose.color) ? css(pose.color) : ink.soft;
          ctx.fillRect(cx - side / 2, y, side, side);
          ctx.globalAlpha = 1;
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
