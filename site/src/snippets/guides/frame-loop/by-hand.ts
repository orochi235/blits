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

// The frame asked for, or undefined while the loop sleeps.
let frame: number | undefined;

function tick(now: number) {
  frame = undefined;
  try {
    m.sync(now);
    draw();
  } finally {
    // A frame that throws still asks for the next, as `ticker` does.
    if (!m.inert) frame = requestAnimationFrame(tick);
  }
}

const unwake = m.onWake(() => {
  frame ??= requestAnimationFrame(tick);
});
frame = requestAnimationFrame(tick);

// For the host to call when it unmounts: no frame waits, and no cue can wake the loop again.
export function stop() {
  unwake();
  if (frame !== undefined) cancelAnimationFrame(frame);
  frame = undefined;
  m.close();
}
