import {
  ConstantColor,
  ConstantValue,
  type EmissionState,
  IntervalValue,
  type Matrix4,
  type ParticleSystem,
} from 'three.quarks';
import type { Emission } from './channels.js';

type Scalar = 'speed' | 'size' | 'life';

const FIELD = { speed: 'startSpeed', size: 'startSize', life: 'startLife' } as const;
const SCALARS = ['speed', 'size', 'life'] as const;

type Range = { gen: ConstantValue; value: number } | { gen: IntervalValue; a: number; b: number };
type Tint = { gen: ConstantColor; rgba: readonly number[] };

/** Which of the driver's channels a host's kit holds, and so which fields the driver writes. */
export type Applies = Readonly<Record<Scalar | 'tint', boolean>>;

/**
 * Whose generators are scaled now, for a birth under way on any driver. quarks runs host code as each
 * particle is born, which may reach another driver, and two systems may share one generator.
 */
let bearing: Authored | undefined;

/** Whether a driver is emitting particles now. */
export function birthing(): boolean {
  return bearing !== undefined;
}

/**
 * A system's start values as the host authored them, captured so scaling never compounds: written
 * scaled for one subject before its particles are born, and put back afterwards.
 */
export class Authored {
  private ranges: Partial<Record<Scalar, Range>> = {};
  private tint: Tint | null = null;

  constructor(
    readonly system: ParticleSystem,
    private readonly applies: Applies,
  ) {
    this.capture();
  }

  /** Reads the system's start values as they stand, refusing any the driver cannot scale. */
  capture(): void {
    const { system, applies } = this;
    if (!system.worldSpace)
      throw new Error(
        'blits-quarks: a system needs worldSpace: true, since the driver places particles in world coordinates',
      );
    const ranges: Partial<Record<Scalar, Range>> = {};
    for (const [i, name] of SCALARS.entries()) {
      if (!applies[name]) continue;
      for (const [j, other] of SCALARS.entries())
        if (j !== i && system[FIELD[other]] === system[FIELD[name]])
          throw new Error(
            `blits-quarks: ${FIELD[i < j ? name : other]} and ${FIELD[i < j ? other : name]} share one generator, so scaling one would scale both; give each its own`,
          );
      const gen = system[FIELD[name]];
      for (const other of ['startRotation', 'startTileIndex'] as const) {
        if (system[other] === gen)
          throw new Error(
            `blits-quarks: ${FIELD[name]} and ${other} share one generator, so scaling one would scale both; give each its own`,
          );
      }
      if (
        'startLength' in system.rendererEmitterSettings &&
        system.rendererEmitterSettings.startLength === gen
      )
        throw new Error(
          `blits-quarks: ${FIELD[name]} and startLength share one generator, so scaling one would scale both; give each its own`,
        );
      const held = bearing?.rangeOf(gen);
      if (held !== undefined) ranges[name] = held;
      else if (gen instanceof ConstantValue) ranges[name] = { gen, value: gen.value };
      else if (gen instanceof IntervalValue) ranges[name] = { gen, a: gen.a, b: gen.b };
      else
        throw new Error(
          `blits-quarks: ${FIELD[name]} has to be a ConstantValue or an IntervalValue to scale`,
        );
    }
    let tint: Tint | null = null;
    if (applies.tint) {
      if (!(system.startColor instanceof ConstantColor))
        throw new Error('blits-quarks: startColor has to be a ConstantColor to tint');
      const c = system.startColor.color;
      tint = bearing?.tintOf(system.startColor) ?? {
        gen: system.startColor,
        rgba: [c.x, c.y, c.z, c.w],
      };
    }
    this.ranges = ranges;
    this.tint = tint;
  }

  /** The authored value of `gen`, where this scales it. */
  private rangeOf(gen: unknown): Range | undefined {
    for (const name of SCALARS) if (this.ranges[name]?.gen === gen) return this.ranges[name];
    return undefined;
  }

  private tintOf(gen: unknown): Tint | undefined {
    return this.tint?.gen === gen ? (this.tint as Tint) : undefined;
  }

  /** Whether this one's system is emitting now. */
  get birthing(): boolean {
    return bearing === this;
  }

  /** Emits what `state` owes at `matrix`, scaled by `pose`, and puts the authored values back. */
  birth(pose: Partial<Emission>, state: EmissionState, matrix: Matrix4): void {
    bearing = this;
    try {
      this.apply(pose);
      this.system.emit(0, state, matrix);
    } finally {
      bearing = undefined;
      this.restore();
    }
  }

  apply(pose: Partial<Emission>): void {
    for (const name of SCALARS) {
      const range = this.ranges[name];
      const k = pose[name];
      if (range === undefined || k === undefined) continue;
      if ('value' in range) range.gen.value = range.value * k;
      else {
        range.gen.a = range.a * k;
        range.gen.b = range.b * k;
      }
    }
    const tint = this.tint;
    const k = pose.tint;
    if (tint !== null && k !== undefined) {
      const [r, g, b, a] = tint.rgba as [number, number, number, number];
      tint.gen.color.set(r * (k[0] ?? 1), g * (k[1] ?? 1), b * (k[2] ?? 1), a * (k[3] ?? 1));
    }
  }

  /** Puts the authored values back, but for a generator a birth under way holds, which that birth puts back. */
  restore(): void {
    for (const name of SCALARS) {
      const range = this.ranges[name];
      if (range === undefined || bearing?.rangeOf(range.gen) !== undefined) continue;
      if ('value' in range) range.gen.value = range.value;
      else {
        range.gen.a = range.a;
        range.gen.b = range.b;
      }
    }
    if (this.tint !== null && bearing?.tintOf(this.tint.gen) === undefined) {
      const [r, g, b, a] = this.tint.rgba as [number, number, number, number];
      this.tint.gen.color.set(r, g, b, a);
    }
  }
}
