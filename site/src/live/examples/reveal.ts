import { keys, kit, max, mix, sum } from '@msb235/blits';
import { demo } from '../demo';
import { frameTime } from '../loop';

interface Letter {
  el: HTMLElement;
  index: number;
}
interface LetterPose {
  rise: number;
  show: number;
}

const LETTER = kit<LetterPose>({ rise: sum(), show: max() });

const RISE = 600;
const HOLD = 1000;
const FADE = 500;
const GAP = 2200;
const PERIOD = RISE + HOLD + FADE + GAP;

const reveal = keys<Letter, LetterPose>(
  PERIOD,
  [
    { at: 0, delta: { rise: 18, show: 0 } },
    { at: RISE / PERIOD, delta: { rise: 0, show: 1 }, ease: 'ease-out' },
    { at: (RISE + HOLD) / PERIOD, delta: { rise: 0, show: 1 } },
    { at: (RISE + HOLD + FADE) / PERIOD, delta: { rise: 0, show: 0 } },
    { at: 1, delta: { rise: 18, show: 0 } },
  ],
  {},
);

export default demo((d) => {
  const { root } = d;
  const line = document.createElement('p');
  line.className = 'reveal';
  root.append(line);
  d.stops(() => line.remove());
  const letters: Letter[] = [];
  let index = 0;
  for (const word of 'Concurrent effects, mixed.'.split(' ')) {
    if (index > 0) {
      line.append(' ');
      index++;
    }
    const group = document.createElement('span');
    group.className = 'reveal-word';
    for (const ch of word) {
      const el = document.createElement('span');
      el.className = 'reveal-letter';
      el.textContent = ch;
      el.style.opacity = '0';
      group.append(el);
      letters.push({ el, index: index++ });
    }
    line.append(group);
  }

  const m = mix<Letter, LetterPose>(LETTER, d.options('reveal'));
  d.closes(m);
  // Start the first pass when the demo opens.
  m.sync(frameTime());
  m.cue({
    patch: reveal,
    subjects: letters,
    name: 'reveal',
    stagger: (letter) => letter.index * 40,
    loop: true,
  });

  const pose = { rise: 0, show: 0 };
  const paint = () => {
    for (const letter of letters) {
      m.probe(letter, pose);
      letter.el.style.opacity = String(pose.show);
      letter.el.style.transform = `translateY(${pose.rise}px)`;
    }
  };
  d.stops(m.onSeek(paint));
  d.frame(m, (now) => {
    m.sync(now);
    paint();
  });
});
