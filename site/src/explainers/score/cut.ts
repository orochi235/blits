import type { SceneEvent } from '../kit/scene';
import { type Pose, type SongConfig, type Syllable, voices } from './song';

export function cutEvents(c: SongConfig & { cut: number }): SceneEvent<Syllable, Pose>[] {
  if (!Number.isFinite(c.cut)) return [];
  const cut = voices(c).flatMap((v, i) =>
    v.name === 'line 2' || v.name === 'chords 2' ? [i] : [],
  );
  return [
    {
      at: c.cut,
      afterSync: true,
      run: (_m, handles) => {
        for (const i of cut) handles[i]?.fade();
      },
    },
  ];
}
