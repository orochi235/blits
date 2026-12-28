import type { SceneEvent } from '../kit/scene';
import { cutEventAt, type Pose, type SongConfig, type Syllable, voices } from './song';

/**
 * The cut, made as the song starts: a fade given its time ahead lands on it whatever frames come,
 * where one made at the cut would start as late as the frame that reached it.
 */
export function cutEvents(c: SongConfig & { cut: number }): SceneEvent<Syllable, Pose>[] {
  const at = cutEventAt(c);
  if (!Number.isFinite(at)) return [];
  const cut = voices(c).flatMap((v, i) =>
    v.name === 'line 2' || v.name === 'chords 2' ? [i] : [],
  );
  return [
    {
      at: 0,
      afterSync: true,
      run: (_m, handles, _solo, start) => {
        for (const i of cut) handles[i]?.fade({ at: start + at });
      },
    },
  ];
}
