declare const scrubber: HTMLInputElement;

// ---
import { kit, mix, sum } from '@msb235/blits';
import { createHistory } from '@weasel-js/history';

interface Card {
  el: HTMLElement;
}
interface CardPose {
  y: number;
}

const CARD = kit<CardPose>({ y: sum() });
const m = mix<Card, CardPose>(CARD, {
  name: 'cards',
  history: { ms: 10_000, tape: createHistory },
  stepMs: 5,
});

// Keep the recorded range while scrubbing. A drag ends on pointer release; keys keep the
// range open until focus leaves the slider.
scrubber.step = 'any';
scrubber.disabled = true;
let held = false;
let pointer: number | null = null;
function frame(now: number) {
  if (!held) {
    m.sync(now);
    scrubber.min = String(m.horizon);
    scrubber.max = String(m.now);
    scrubber.value = String(m.now);
    scrubber.disabled = m.horizon >= m.now;
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

scrubber.addEventListener('pointerdown', (event) => {
  if (event.isPrimary && event.button === 0) pointer = event.pointerId;
});
scrubber.addEventListener('input', () => {
  if (scrubber.disabled) return;
  m.seek(Math.max(m.horizon, Number(scrubber.value)));
  held = true;
  // Draw the new pose here if the animation loop is paused.
});
function resume() {
  pointer = null;
  if (!held) return;
  held = false;
  m.rebase();
}
function endDrag(event: PointerEvent) {
  if (event.pointerId === pointer) resume();
}
window.addEventListener('pointerup', endDrag);
window.addEventListener('pointercancel', endDrag);
scrubber.addEventListener('lostpointercapture', endDrag);
scrubber.addEventListener('blur', resume);
window.addEventListener('blur', resume);
