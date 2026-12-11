declare const card: Card;
declare function drawGhost(card: Card, pose: CardPose): void;

// ---
import { kit, mix, patch, sum } from '@msb235/blits';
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

m.sync(performance.now());
m.cue({
  patch: patch(1000, (phase) => ({ y: -60 * phase }), { writes: ['y'] }),
  subjects: [card],
});

// Where the card will be half a second from now, with nothing in the mix moved.
const ahead = m.project(m.now + 500);
drawGhost(card, ahead.probe(card));

// How sure that is, per channel: 'exact', 'stepped', or 'held'.
if (ahead.assess(card).y === 'held') card.el.classList.add('unsure');
