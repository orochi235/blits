import { input, kit, lag, mix, patch, sum } from '@msb235/blits';
import { demo } from '../demo';

interface Card {
  el: HTMLElement;
  hit: HTMLElement;
}
interface CardPose {
  lift: number;
  glow: number;
}

const CARD = kit<CardPose>({ lift: sum(), glow: sum() });

// Duration 0 holds for good; the voice's weight does all the moving.
const raised = patch<Card, CardPose>(0, () => ({ lift: 1, glow: 1 }), { writes: ['lift', 'glow'] });

export default demo((d) => {
  const { root } = d;
  const row = document.createElement('div');
  row.className = 'cards';
  root.append(row);
  const cards: Card[] = ['Channel', 'Patch', 'Voice', 'Mix'].map((name) => {
    const hit = document.createElement('div');
    hit.className = 'card-hit';
    const el = document.createElement('div');
    el.className = 'card';
    el.textContent = name;
    hit.append(el);
    row.append(hit);
    return { el, hit };
  });

  let hovered: Card | undefined;
  const over = input<Card>((card) => (card === hovered ? 1 : 0));
  d.on(row, 'pointerover', (e) => {
    hovered = cards.find((c) => c.hit === e.target);
    over.touch();
  });
  d.on(row, 'pointerleave', () => {
    hovered = undefined;
    over.touch();
  });

  // Quick to rise, slow to settle: lag eases each card's weight toward the pointer's 0 or 1.
  // `floor` ends the settle within a hundredth; below that, a card left at a sub-pixel offset
  // and shadow shimmers at its edges for seconds.
  const m = mix<Card, CardPose>(CARD, d.options('glow'));
  d.closes(m);
  m.cue({ patch: raised, weight: lag(over, { riseMs: 80, fallMs: 350, floor: 0.01 }) });

  const pose = { lift: 0, glow: 0 };
  d.frame(m, (now) => {
    m.sync(now);
    for (const card of cards) {
      m.probe(card, pose);
      card.el.style.transform = `translateY(${-8 * pose.lift}px)`;
      card.el.style.setProperty('--glow', String(pose.glow));
    }
  });
});
