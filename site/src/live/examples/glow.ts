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
  d.stops(() => row.remove());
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

  const hovered = new Map<number, Card>();
  const over = input<Card>((card) => {
    for (const hit of hovered.values()) if (hit === card) return 1;
    return 0;
  });
  const cardAt = (target: EventTarget | null) =>
    target instanceof Node ? cards.find((c) => c.hit.contains(target)) : undefined;
  const point = (pointerId: number, card?: Card) => {
    if (hovered.get(pointerId) === card) return;
    if (card === undefined) hovered.delete(pointerId);
    else hovered.set(pointerId, card);
    over.touch();
  };
  d.on(row, 'pointerover', (e) => point(e.pointerId, cardAt(e.target)));
  d.on(row, 'pointerout', (e) => point(e.pointerId, cardAt(e.relatedTarget)));
  d.on(row, 'pointerleave', (e) => point(e.pointerId));
  d.on(row, 'pointerdown', (e) => {
    if (e.pointerType === 'touch') point(e.pointerId, cardAt(e.target));
  });
  d.on(row, 'pointermove', (e) => {
    // A captured touch still reports to its original hit element.
    if (e.pointerType === 'touch')
      point(e.pointerId, cardAt(document.elementFromPoint(e.clientX, e.clientY)));
  });
  d.on(row, 'pointercancel', (e) => point(e.pointerId));
  d.on(row, 'lostpointercapture', (e) => {
    if (e.pointerType === 'touch') point(e.pointerId);
  });
  d.on(row, 'pointerup', (e) => {
    if (e.pointerType === 'touch') point(e.pointerId);
  });

  // Quick to rise, slow to settle: lag eases each card's weight toward the pointer's 0 or 1.
  // `floor` ends the settle within a hundredth; below that, a card left at a sub-pixel offset
  // and shadow shimmers at its edges for seconds.
  const m = mix<Card, CardPose>(
    CARD,
    d.options('glow', { history: { ...d.history(), inputs: true } }),
  );
  d.closes(m);
  m.cue({ patch: raised, weight: lag(over, { riseMs: 80, fallMs: 350, floor: 0.01, from: 0 }) });

  const pose = { lift: 0, glow: 0 };
  const paint = () => {
    for (const card of cards) {
      m.probe(card, pose);
      card.el.style.transform = `translateY(${-8 * pose.lift}px)`;
      card.el.style.setProperty('--glow', String(pose.glow));
    }
  };
  d.stops(m.onSeek(paint));
  d.frame(m, (now) => {
    m.sync(now);
    paint();
  });
});
