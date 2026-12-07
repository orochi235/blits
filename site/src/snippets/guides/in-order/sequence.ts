import type { Patch } from '@msb235/blits';

interface Pose {
  reveal: number;
  glow: number;
}
declare const typeIn: Patch<HTMLElement, Pose>;
declare const underline: Patch<HTMLElement, Pose>;
declare const shine: Patch<HTMLElement, Pose>;
declare const heading: HTMLElement;
declare const lines: HTMLElement[];
declare const badge: HTMLElement;

// ---
import { kit, mix, sum } from '@msb235/blits';
import { createHistory } from '@weasel-js/history';

const m = mix<HTMLElement, Pose>(kit<Pose>({ reveal: sum(), glow: sum() }), {
  name: 'heading',
  history: { ms: 10_000, tape: createHistory },
});

// At a time: now, unless the spec gives a `start` on the host's clock. `freeze` holds the typed
// text once it ends.
const title = m.cue({ patch: typeIn, name: 'title', subjects: [heading], freeze: 'after' });

// Against another voice's mark: 200 ms after the title finishes typing. A frozen voice has no
// `end` until it fades, so this waits on its `coast`, where its last pass ends.
m.cue({
  patch: underline,
  subjects: [heading],
  anchor: { start: { of: 'title', mark: 'coast', by: 200 } },
});

// A span fits what it holds into a budget, one after another by default.
const intro = m.span({ name: 'intro', duration: 2000, anchor: { start: { with: 'title' } } });
for (const line of lines) m.cue({ patch: typeIn, owner: intro, subjects: [line], faster: 3 });

// Against a moment only the host knows.
m.cue({ patch: shine, subjects: [badge], anchor: { start: { with: 'loaded' } } });
fetch('/data.json').then(() => m.announce('loaded'));

// When it has finished.
if (await title.played) heading.dataset.shown = '';
await intro.done;
