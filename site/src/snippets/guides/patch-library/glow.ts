import { color, type Kit, oklab, patch, sum } from '@msb235/blits';

/** The channels the patches below write. A host spreads these into its own kit. */
export interface GlowPose {
  glow: number;
  tint: number[];
}

export const glowChannels: Kit<GlowPose> = { glow: sum(), tint: color() };

/** What these patches read from the host's `host` option. */
export interface GlowHost {
  pointer: { x: number; y: number } | null;
}

/** A lamp position in CSS pixels from the drawing element’s top-left corner. */
export interface Lamp {
  x: number;
  y: number;
}

/** A slow pulse. Its writes come from the kit it names. */
export const pulse = patch<Lamp, GlowPose>(
  1600,
  (phase) => ({ glow: 0.5 - 0.5 * Math.cos(2 * Math.PI * phase), tint: oklab(0xffb347) }),
  { kit: glowChannels },
);

const glowAt = (lamp: Lamp, pointer: GlowHost['pointer']) =>
  pointer === null ? 0 : Math.max(0, 1 - Math.hypot(lamp.x - pointer.x, lamp.y - pointer.y) / 200);

/** Brighter the nearer the host's pointer is. */
export const near = patch<Lamp, GlowPose, void, GlowHost>(
  0,
  (_phase, lamp, { host }) => ({ glow: glowAt(lamp, host.pointer) }),
  { writes: ['glow'], kit: glowChannels, reads: ['pointer'] },
);

/** The same glow with the pointer fixed at cue time so a seek restores it. */
export const nearAt = (pointer: Readonly<NonNullable<GlowHost['pointer']>>) =>
  patch<Lamp, GlowPose>(0, (_phase, lamp) => ({ glow: glowAt(lamp, pointer) }), {
    writes: ['glow'],
    kit: glowChannels,
  });
