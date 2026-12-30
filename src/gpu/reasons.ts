import type { Voice } from '../engine/voice/voice.js';
import { production, warnOnce } from '../warn.js';

/**
 * Why the gpu engine's last fold left channels on the CPU: a voice's `name` (undefined where it has
 * none, or where the whole fold stayed there), the channels, and why.
 *
 * @category gpu
 */
export interface GpuReason {
  readonly voice: string | undefined;
  readonly channels: readonly string[];
  readonly why: string;
}

const NONE: readonly GpuReason[] = Object.freeze([]);

/** Why the last fold left each voice on the CPU, each reason warned once in development. */
export class Reasons {
  /** Each channel's reason for staying on the CPU, said once. */
  private readonly told = new Set<string>();
  private readonly warnings = new Map<string, string>();
  private why = NONE;
  private pending: readonly GpuReason[] | null = null;

  /** The last fold's reasons. */
  get list(): readonly GpuReason[] {
    return this.why;
  }

  begin(): void {
    this.pending = NONE;
  }

  finish(publish: boolean): void {
    if (publish && this.pending !== null) this.why = this.pending;
    this.pending = null;
    if (publish) for (const [key, message] of this.warnings) this.warn(key, message);
    this.warnings.clear();
  }

  private record(reasons: readonly GpuReason[]): void {
    if (this.pending === null) this.why = reasons;
    else this.pending = reasons;
  }

  /** Records a fold's reasons, warning about each the first time it is given. */
  note<I>(
    reasons: readonly { voice: Voice<I, unknown>; why: string; channels?: readonly string[] }[],
  ): void {
    const entries = Object.freeze(
      reasons.map((r) =>
        entry(r.voice.spec.name, r.channels ?? (r.voice.patch.writes as readonly string[]), r.why),
      ),
    );
    this.record(entries);
    if (production()) return;
    for (const r of entries) {
      const key = JSON.stringify(['voice', [...new Set(r.channels)].sort(), r.why]);
      this.warn(key, `${r.channels.join(',')}: ${r.why}, so the gpu engine leaves it on the CPU`);
    }
  }

  /** Records a kernel reason for the channels that could not fold. */
  unavailable(channels: readonly string[], why: string): void {
    this.record(Object.freeze([...(this.pending ?? this.why), entry(undefined, channels, why)]));
  }

  /** Adds a reason the whole fold stayed on the CPU, keeping `channels` there, warned once. */
  all(channels: readonly string[], why: string): void {
    this.unavailable(channels, why);
    if (production()) return;
    const key = JSON.stringify(['frame', why]);
    this.warn(key, why);
  }

  private warn(key: string, message: string): void {
    if (this.told.has(key)) return;
    if (this.pending !== null) this.warnings.set(key, message);
    else {
      this.told.add(key);
      warnOnce({}, message, 'left on the CPU');
    }
  }

  clear(): void {
    this.why = NONE;
    this.warnings.clear();
    if (this.pending !== null) this.pending = NONE;
  }
}

function entry(voice: string | undefined, channels: readonly string[], why: string): GpuReason {
  return Object.freeze({ voice, channels: Object.freeze([...channels]), why });
}
