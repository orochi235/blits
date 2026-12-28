import type { Built } from './compile';
import type { Level } from './composition';
import { valueAt } from './moves';
import { writePlaces } from './place';
import type { Subject } from './stage';

/**
 * What the Player sets ahead of each sync and seek, so the mixes read score ms `t` as authored:
 * the levels that recorded moves, and the subjects the composition's `place` moves.
 */
export class Staging {
  // The levels that recorded moves, by name, and the value each was last set to from them, to show.
  private recorded = new Map<string, Level>();
  private played = new Map<string, number>();

  /** Takes the composition's levels, the ones with moves to play. */
  author(levels: readonly Level[]): void {
    this.recorded = new Map(levels.filter((l) => l.moves?.length).map((l) => [l.name, l]));
  }

  /** Returns an unrecorded level to its compiled default when the slider lets go. */
  release(built: Built, name: string): void {
    if (this.recorded.has(name)) return;
    const value = built.levelDefaults.get(name);
    if (value !== undefined) built.levels.get(name)?.set(value);
  }

  /** Forgets the values set on a compile the Player is done with. */
  reset(): void {
    this.played = new Map();
  }

  /** Where level `name`'s recorded moves last set it; undefined for one with none. */
  playedOf(name: string): number | undefined {
    return this.recorded.has(name) ? this.played.get(name) : undefined;
  }

  /**
   * Readies `built` to read score ms `t`: each level where its moves put it, but for one in `held`
   * (a slider's), and each subject where `place` puts it, telling the mixes that read positions.
   */
  stage(built: Built, subjects: readonly Subject[], held: ReadonlyMap<string, number>, t: number) {
    const at = Math.max(0, t);
    for (const [name, level] of this.recorded) {
      if (held.has(name)) continue;
      // A level's `set` of the value it holds does nothing, so this costs nothing while they stand.
      const value = valueAt(level, at);
      this.played.set(name, value);
      built.levels.get(name)?.set(value);
    }
    const { place, xy, plotted } = built;
    if (place === null || xy === null) return;
    writePlaces(place, subjects, at, xy);
    if (!plotted) return;
    built.mix.moved();
    for (const m of built.solos.values()) m.moved();
  }
}
