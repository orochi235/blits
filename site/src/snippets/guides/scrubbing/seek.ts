declare const scrubber: HTMLInputElement;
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

const CARD = kit<CardPose>({ y: sum() });
const m = mix<Card, CardPose>(CARD, {
  name: 'cards',
  history: { ms: 10_000, tape: createHistory },
  stepMs: 5,
});
// Synced before the first cue, so a voice cued now starts now and not when the page loaded.
m.sync(performance.now());

// Keep the recorded range while scrubbing. A drag ends on pointer release; keys keep the
// range open until focus leaves the slider.
scrubber.step = 'any';
scrubber.disabled = true;
let keyboardScrub = false;
let pointer: number | null = null;
let paused = false;
// The furthest time played, which the slider still reaches after a seek back. An app that cues after
// a seek back starts a new branch there, and should set this back to `m.now` as it does.
let latest = m.now;
function frame(now: number) {
  if (pointer !== null || keyboardScrub || document.hidden || !document.hasFocus()) {
    paused = true;
  } else {
    if (paused) m.rebase();
    paused = false;
    m.sync(now);
    latest = Math.max(latest, m.now);
    scrubber.min = String(m.horizon);
    scrubber.max = String(latest);
    scrubber.value = String(m.now);
    scrubber.disabled = m.horizon >= latest;
  }
  // Every frame draws, synced or not, so a seek while the slider is held shows on the next one.
  draw();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

scrubber.addEventListener('pointerdown', (event) => {
  if (!event.isPrimary || event.button !== 0) return;
  pointer = event.pointerId;
  paused = true;
});
// A key at the end of the range moves nothing and fires no `input`, so the hold starts on the press.
const SEEKS = /^(Arrow(Left|Right|Up|Down)|Page(Up|Down)|Home|End)$/;
scrubber.addEventListener('keydown', (event) => {
  if (scrubber.disabled || !SEEKS.test(event.key)) return;
  keyboardScrub = true;
  paused = true;
});
scrubber.addEventListener('input', () => {
  if (scrubber.disabled) return;
  keyboardScrub = pointer === null;
  paused = true;
  m.seek(Math.max(m.horizon, Number(scrubber.value)));
});
function resume() {
  pointer = null;
  keyboardScrub = false;
}
function endDrag(event: PointerEvent) {
  if (event.pointerId === pointer) pointer = null;
}
window.addEventListener('pointerup', endDrag);
window.addEventListener('pointercancel', endDrag);
scrubber.addEventListener('lostpointercapture', endDrag);
scrubber.addEventListener('blur', resume);
window.addEventListener('blur', () => {
  paused = true;
  resume();
});
document.addEventListener('visibilitychange', () => {
  if (document.hidden) paused = true;
});
