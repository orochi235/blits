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

let frame = 0;

function tick(now: number) {
  m.sync(now);
  draw();
  frame = m.inert ? 0 : requestAnimationFrame(tick);
}

m.onWake(() => {
  if (frame === 0) frame = requestAnimationFrame(tick);
});
frame = requestAnimationFrame(tick);
