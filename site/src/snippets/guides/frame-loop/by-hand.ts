declare function draw(): void;

// ---
import { kit, mix, sum } from '@msb235/blits';
import { createHistory } from '@weasel-js/history';

interface Card {
  el: HTMLElement;
}
interface CardPose {
  y: number;
}

const m = mix<Card, CardPose>(kit<CardPose>({ y: sum() }), {
  name: 'cards',
  history: { ms: 10_000, tape: createHistory },
});
// Synced before the first cue, so a voice cued now starts now and not when the page loaded.
m.sync(performance.now());

// The frame asked for, or undefined while the loop sleeps.
let frame: number | undefined;
let stopped = false;
const request = () => {
  if (!stopped && !document.hidden) frame ??= requestAnimationFrame(tick);
};

function tick(now: number) {
  frame = undefined;
  if (stopped || document.hidden) return;
  try {
    m.sync(now);
    draw();
  } finally {
    // A frame that throws still asks for the next, as `ticker` does.
    if (!m.inert) request();
  }
}

const unwake = m.onWake(request);
// A seek shows at once, even while no frame runs.
const unseek = m.onSeek(draw);
const visibility = () => {
  if (document.hidden) {
    if (frame !== undefined) cancelAnimationFrame(frame);
    frame = undefined;
  } else {
    m.rebase();
    request();
  }
};
document.addEventListener('visibilitychange', visibility);
request();

// For the host to call when it unmounts: no frame waits, and no cue can wake the loop again.
export function stop() {
  if (stopped) return;
  stopped = true;
  document.removeEventListener('visibilitychange', visibility);
  unwake();
  unseek();
  if (frame !== undefined) cancelAnimationFrame(frame);
  frame = undefined;
  m.close();
}
