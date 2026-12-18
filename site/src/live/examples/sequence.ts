import { keys, kit, mix, sum, watched } from '@msb235/blits';
import { demo } from '../demo';
import { frameTime } from '../loop';
import { timeline } from '../play';

interface Bar {
  el: HTMLElement;
}
interface BarPose {
  x: number;
}

const BAR = kit<BarPose>({ x: sum() });
const LENGTH = 3200;

const slide = keys<Bar, BarPose>(
  700,
  [
    { at: 0, delta: { x: 0 } },
    { at: 1, delta: { x: 1 }, ease: 'ease-in-out' },
  ],
  {},
);

export default demo((d) => {
  const { root } = d;
  const lanes = document.createElement('div');
  lanes.className = 'lanes';
  root.append(lanes);
  const bars: Bar[] = ['first', 'second', 'third'].map((name) => {
    const lane = document.createElement('div');
    lane.className = 'lane';
    const el = document.createElement('div');
    el.className = 'bar';
    el.textContent = name;
    lane.append(el);
    lanes.append(lane);
    return { el };
  });
  const scrub = document.createElement('input');
  scrub.type = 'range';
  scrub.min = '0';
  scrub.max = String(LENGTH);
  scrub.value = '0';
  scrub.ariaLabel = 'Time';
  root.append(scrub);
  d.stops(() => {
    lanes.remove();
    scrub.remove();
  });

  // Placed on the mix's score: the second starts once the first coasts, holding its last frame,
  // and the third starts 250 ms after the second starts.
  const [a, b, c] = bars as [Bar, Bar, Bar];
  // History keeps the whole run, however long a debugger plays on past its end, so the slider can
  // seek anywhere in it.
  const m = mix<Bar, BarPose>(BAR, d.options('sequence', {}, Number.POSITIVE_INFINITY));
  d.closes(m);
  m.sync(frameTime());
  const opening = m.now;
  m.cue({ patch: slide, subjects: [a], name: 'first', start: m.timestamp + 200, freeze: 'after' });
  m.cue({
    patch: slide,
    subjects: [b],
    name: 'second',
    anchor: { start: { of: 'first', mark: 'coast', by: 300 } },
    freeze: 'after',
  });
  m.cue({
    patch: slide,
    subjects: [c],
    name: 'third',
    anchor: { start: { with: 'second', by: 250 } },
    freeze: 'after',
  });

  const pose = { x: 0 };
  const paint = () => {
    scrub.value = String(m.now - opening);
    for (const bar of bars) {
      m.probe(bar, pose);
      bar.el.style.left = `calc(${pose.x} * (100% - 6rem))`;
    }
  };

  const slider = timeline(d, m, scrub, { from: opening, keys: true });
  const debug = watched()
    .entries()
    .find((entry) => Object.is(entry.mix, m));
  // Played, the mix syncs each frame and seeks back to its opening at the end of the run. Held by
  // the slider, it isn't synced, so nothing is recorded over the run.
  const sync = (now: number) => {
    if (slider.held) return;
    m.sync(now);
    if (m.now <= opening + LENGTH || debug?.held) return;
    const rate = m.rate;
    m.seek(opening);
    m.rate = rate;
  };
  d.frame(m, sync, paint, { sleep: false });
});
