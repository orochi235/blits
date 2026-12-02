import { color, type Handle, kit, type Mix, mul, oklab, patch, sum, tween } from '@msb235/blits';

export interface Light {
  el: HTMLElement;
}

export interface LightPose {
  tint: number[];
  gain: number;
  flash: number;
}

export const LIGHT = kit<LightPose>({ tint: color(), gain: mul(), flash: sum() });

export type Status = 'pending' | 'success' | 'error' | 'paused';

const TINTS: Record<Status, number[]> = {
  pending: oklab(0x8a94a3),
  success: oklab(0x2fb86a),
  error: oklab(0xe5484d),
  paused: oklab(0xf0a824),
};

const pulse = patch<Light, LightPose>(
  900,
  (phase) => ({ gain: 1 - 0.6 * Math.sin(Math.PI * phase) }),
  { writes: ['gain'] },
);
const flash = patch<Light, LightPose>(500, (phase) => ({ flash: 1 - phase }), {
  writes: ['flash'],
});

export function statusLights(m: Mix<Light, LightPose>) {
  // One voice colors every light, and each light has its own target.
  const tint = tween<Light, LightPose, number[]>('tint', {
    from: TINTS.pending,
    to: TINTS.pending,
    ms: 250,
  });
  m.cue({ patch: tint, name: 'status' });
  const pulses = new Map<Light, Handle<Light>>();

  return {
    /** Shows `light` in `status`, pulsing while `busy`. */
    show(light: Light, status: Status, busy: boolean) {
      tint.to(light, TINTS[status]);
      const playing = pulses.get(light);
      if (busy && playing === undefined) {
        pulses.set(
          light,
          m.cue({
            patch: pulse,
            subjects: [light],
            loop: true,
            fade: { in: 200, out: 200 },
            name: 'busy',
          }),
        );
      } else if (!busy && playing !== undefined) {
        playing.fade();
        pulses.delete(light);
      }
    },
    /** Flashes `light` once. */
    flash(light: Light) {
      m.cue({ patch: flash, subjects: [light], name: 'flash' });
    },
    /** Forgets a light that is gone. */
    drop(light: Light) {
      pulses.get(light)?.fade({ over: 0 });
      pulses.delete(light);
      m.drop(light);
    },
  };
}

export type StatusLights = ReturnType<typeof statusLights>;
