import { gate, kit, level, patch, slew, sum } from '@msb235/blits';
import type { Scene } from '../kit/scene';

export interface SignalConfig {
  input: 'square' | 'steps' | 'sine';
  rise: number;
  fall: number;
  on: number;
  off: number;
}

interface Pose {
  input: number;
  glow: number;
  lit: number;
}

const subject = { id: 'lamp' };

const STEPS = [0.1, 0.5, 0.9, 0.5];

/** What the host would be reading at time `t`: a pointer, a hover, a meter. A function of t so a run replays. */
function input(kind: SignalConfig['input'], t: number): number {
  if (kind === 'square') return t % 4000 < 2000 ? 0.9 : 0.1;
  if (kind === 'sine') return 0.5 - 0.42 * Math.cos((2 * Math.PI * t) / 4000);
  return STEPS[Math.floor(t / 1000) % STEPS.length] as number;
}

const constant = (key: keyof Pose) =>
  patch<typeof subject, Pose>(0, () => ({ [key]: 1 }), { writes: [key] });

export function signalScene(c: SignalConfig): Scene<typeof subject, Pose, SignalConfig> {
  const host = level<typeof subject>(0);
  return {
    kit: kit<Pose>({ glow: sum(), lit: sum(), input: sum() }),
    subjects: () => [subject],
    voices: () => [
      {
        name: 'Host level',
        color: 'v3',
        spec: { patch: constant('input'), weight: host },
      },
      {
        name: 'Slewed',
        color: 'v1',
        spec: { patch: constant('glow'), weight: slew(host, { riseMs: c.rise, fallMs: c.fall }) },
      },
      {
        name: 'Gated',
        color: 'v2',
        spec: { patch: constant('lit'), weight: gate(host, { on: c.on, off: c.off }) },
      },
    ],
    // The host writes its level once a frame, before it syncs; this is that host.
    beforeSync: (t) => {
      host.set(input(c.input, t));
    },
    record: ({ poses }) => [poses[0]?.input ?? 0, poses[0]?.glow ?? 0, poses[0]?.lit ?? 0],
  };
}
