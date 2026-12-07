interface Card {
  el: HTMLElement;
}
interface CardPose {
  y: number;
}
declare const cards: Card[];

// ---
import { kit, mix, sum, ticker } from '@msb235/blits';

const CARD = kit<CardPose>({ y: sum() });

const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const m = mix<Card, CardPose>(CARD, { name: 'cards', reduce: () => reduced.matches });

const loop = ticker();
loop.add(m);

const pose = m.pose();
loop.after(() => {
  for (const card of cards) {
    m.probe(card, pose);
    card.el.style.transform = `translateY(${pose.y}px)`;
  }
});

document.addEventListener('visibilitychange', () => document.hidden || m.rebase());
