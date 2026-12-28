import type { Patch } from '@msb235/blits';

declare const typeIn: Patch<HTMLElement, Pose>;
declare const underline: Patch<HTMLElement, Pose>;
declare const shine: Patch<HTMLElement, Pose>;
declare const heading: HTMLElement;
declare const lines: HTMLElement[];
declare const badge: HTMLElement;
declare function draw(): void;

// ---
import { kit, mix, sum, ticker } from '@msb235/blits';
import { createHistory } from '@weasel-js/history';

interface Pose {
  reveal: number;
  glow: number;
}

const m = mix<HTMLElement, Pose>(kit<Pose>({ reveal: sum(), glow: sum() }), {
  name: 'heading',
  history: { ms: 10_000, tape: createHistory },
});

// A ticker syncs the mix every frame, then calls what `after` was given, below.
const loop = ticker();
loop.add(m);

// Synced before the first cue, so the title types in from now and not from when the page loaded.
m.sync(performance.now());

// At a time: now, unless the spec gives a `start` on the host's clock. `freeze` holds the typed
// text once it ends.
const title = m.cue({ patch: typeIn, name: 'title', subjects: [heading], freeze: 'after' });

// Against another voice's mark: 200 ms after the title finishes typing. A frozen voice has no
// `end` until it fades, so this waits on its `coast`, where its last pass ends.
m.cue({
  patch: underline,
  subjects: [heading],
  anchor: { start: { of: 'title', mark: 'coast', by: 200 } },
  freeze: 'after',
});

// A span fits what it holds into a budget, one after another by default. Its `freeze` is the one
// each line takes, so a typed line stays typed.
const intro = m.span({
  name: 'intro',
  duration: 2000,
  anchor: { start: { with: 'title' } },
  freeze: 'after',
});
for (const line of lines) m.cue({ patch: typeIn, owner: intro, subjects: [line], faster: 3 });

// Against a moment only the host knows.
const shining = m.cue({
  patch: shine,
  subjects: [badge],
  anchor: { start: { with: 'loaded' } },
});
fetch('/data.json')
  .then(async (res) => {
    if (!res.ok) throw new Error('Unable to load the sequence data');
    await res.json();
    m.announce('loaded');
  })
  // No data, so no badge: the voice stops waiting, and the rest plays out.
  .catch(() => shining.fade());

// Drawn after each frame and each seek. A frozen voice has played every pass, and the marker comes
// from the voice as it stands, so a rewind takes it off again.
function paint() {
  draw();
  heading.toggleAttribute('data-shown', title.state === 'frozen');
}
loop.after(paint);
m.onSeek(paint);

// When it has finished: each last pass played, since a frozen voice stays on. A span's `played`
// settles at its coast, once every line it holds has played. A promise settles once, whatever is
// sought after, so it is for work that is not drawn.
if (await title.played) performance.mark('title typed');
if (await intro.played) performance.mark('intro typed');
