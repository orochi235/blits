import { color, kit, type Mix, mul, oklab, patch, sum, tween } from '@msb235/blits';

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

const controllers = new WeakMap<Mix<Light, LightPose>, StatusLights>();

export function statusLights(m: Mix<Light, LightPose>): StatusLights {
  const existing = controllers.get(m);
  if (existing !== undefined) return existing;
  const lights = makeLights(m);
  controllers.set(m, lights);
  return lights;
}

function makeLights(m: Mix<Light, LightPose>) {
  // One voice colors every light, and each light has its own target.
  const tint = tween<Light, LightPose, number[]>('tint', {
    from: TINTS.pending,
    to: TINTS.pending,
    ms: 250,
  });
  m.cue({ patch: tint, name: 'status' });
  let statusByLight = new WeakMap<Light, Status>();
  m.onSeek(() => {
    statusByLight = new WeakMap();
  });
  const tags = new WeakMap<Light, string>();
  let next = 0;
  const active = (tag: string) => m.voices(tag).find((h) => h.state !== 'fading');

  const tagOf = (light: Light) => {
    let tag = tags.get(light);
    if (tag === undefined) {
      tag = `busy:${next++}`;
      tags.set(light, tag);
    }
    return tag;
  };

  return {
    /** Shows `light` in `status`, pulsing while `busy`. */
    show(light: Light, status: Status, busy: boolean) {
      if (statusByLight.get(light) !== status) {
        tint.to(light, TINTS[status]);
        statusByLight.set(light, status);
      }
      const tag = tagOf(light);
      const playing = active(tag);
      if (busy && playing === undefined) {
        m.cue({
          patch: pulse,
          subjects: [light],
          loop: true,
          fade: { in: 200, out: 200 },
          name: 'busy',
          tags: [tag],
        });
      } else if (!busy) playing?.fade();
    },
    /** Stops the busy pulse without changing the light's tint. */
    stopBusy(light: Light) {
      const tag = tags.get(light);
      if (tag !== undefined) active(tag)?.fade();
    },
    /** Flashes `light` once. */
    flash(light: Light) {
      const tag = `flash:${tagOf(light)}`;
      if (m.voices(tag).some((h) => h.state !== 'fading' && h.elapsed === 0)) return;
      m.cue({ patch: flash, subjects: [light], name: 'flash', tags: [tag] });
    },
    clearFlash(light: Light) {
      const tag = tags.get(light);
      if (tag === undefined) return;
      for (const voice of m.voices(`flash:${tag}`)) voice.fade({ over: 0 });
    },
    /** Forgets a light that is gone. */
    drop(light: Light) {
      statusByLight.delete(light);
      const tag = tags.get(light);
      if (tag !== undefined) active(tag)?.fade({ over: 0 });
      m.drop(light);
    },
  };
}

export type StatusLights = ReturnType<typeof makeLights>;
