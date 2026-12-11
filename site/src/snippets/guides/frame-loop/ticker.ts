declare const cards: Card[];

// ---
import { kit, mix, sum, ticker } from '@msb235/blits';
import { createHistory } from '@weasel-js/history';

interface Card {
  el: HTMLElement;
}
interface CardPose {
  y: number;
}

const CARD = kit<CardPose>({ y: sum() });

const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const m = mix<Card, CardPose>(CARD, {
  name: 'cards',
  reduce: () => reduced.matches,
  history: { ms: 10_000, tape: createHistory },
});

const loop = ticker();
m.sync(loop.now());
const remove = loop.add(m);

const pose = m.pose();
loop.after(() => {
  for (const card of cards) {
    m.probe(card, pose);
    card.el.style.transform = `translateY(${pose.y}px)`;
  }
});

const shown = () => document.hidden || m.rebase();
document.addEventListener('visibilitychange', shown);

// For the host to call when it unmounts.
export function stop() {
  document.removeEventListener('visibilitychange', shown);
  remove();
  loop.stop();
  m.close();
}
