import type { Patch } from '@msb235/blits';

declare const drop: Patch<Letter, LetterPose>;
declare const flash: Patch<Lamp, LampPose>;
declare const back: HTMLButtonElement;

// ---
import { kit, mix, sum, transport } from '@msb235/blits';
import { createHistory } from '@weasel-js/history';

interface Letter {
  char: string;
}
interface Lamp {
  id: number;
}
interface LetterPose {
  y: number;
}
interface LampPose {
  level: number;
}

const show = transport({ history: { ms: 10_000, tape: createHistory } });
const motion = mix<Letter, LetterPose>(kit<LetterPose>({ y: sum() }), {
  name: 'letters',
  transport: show,
});
const light = mix<Lamp, LampPose>(kit<LampPose>({ level: sum() }), {
  name: 'lamps',
  transport: show,
});

// Synced before the first cue, so the drop plays from now and not from when the page loaded.
show.sync(performance.now());

// An anchor reaches into another mix through a score both voices name.
motion.cue({ patch: drop, name: 'drop', score: 'scene' });
light.cue({
  patch: flash,
  score: 'scene',
  anchor: { start: { after: { score: 'scene', name: 'drop' } } },
});

// Once a frame, the transport syncs both; seeking it moves both.
requestAnimationFrame(function frame(now) {
  show.sync(now);
  requestAnimationFrame(frame);
});
back.addEventListener('click', () => {
  const to = Math.max(show.horizon, show.now - 2000);
  if (to < show.now) show.seek(to);
});
