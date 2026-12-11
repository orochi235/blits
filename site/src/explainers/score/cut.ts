import type { SceneEvent } from '../kit/scene';
import { cutEventAt, type Pose, type SongConfig, type Syllable, voices } from './song';

export function cutEvents(c: SongConfig & { cut: number }): SceneEvent<Syllable, Pose>[] {
  const at = cutEventAt(c);
  if (!Number.isFinite(at)) return [];
  const cut = voices(c).flatMap((v, i) =>
    v.name === 'line 2' || v.name === 'chords 2' ? [i] : [],
  );
  return [
    {
      at,
      afterSync: true,
      run: (_m, handles) => {
        for (const i of cut) handles[i]?.fade();
      },
    },
  ];
}
