interface Card {
  el: HTMLElement;
}
interface CardPose {
  y: number;
}
declare function draw(): void;

// ---
import { kit, mix, sum } from '@msb235/blits';
import { createHistory } from '@weasel-js/history';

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

m.onWake(() => {
  frame ??= requestAnimationFrame(tick);
});
frame = requestAnimationFrame(tick);
