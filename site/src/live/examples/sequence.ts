import { keys, kit, mix, sum } from '@msb235/blits';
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

  const [a, b, c] = bars as [Bar, Bar, Bar];
  // Three runs of history reach back over the whole of this one, and stop a debugger that plays on
  // past its end from keeping frames without end.
  const m = mix<Bar, BarPose>(BAR, d.options('sequence', {}, 3 * LENGTH));
  d.closes(m);
  m.sync(frameTime());

  // The mix time each run began at, by its first voice, so a seek back finds the run it lands in.
  const openings = new WeakMap<object, number>();
  const opening = () =>
    m.voices().reduce((latest, voice) => openings.get(voice) ?? latest, Number.NaN);
  // Placed on the mix's score: the second starts once the first coasts, holding its last frame,
  // and the third starts 250 ms after the second starts.
  const run = () => {
    m.mute({ over: 0 });
    m.announce('opening');
    const first = m.cue({
      patch: slide,
      subjects: [a],
      name: 'first',
      anchor: { start: { with: 'opening', by: 200 } },
      freeze: 'after',
    });
    openings.set(first, m.now);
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
  };
  run();

  const pose = { x: 0 };
  const paint = () => {
    const from = opening();
    // A whole number, since the slider counts its steps from here and its end is one of them.
    scrub.min = String(Math.ceil(Math.min(Math.max(m.horizon - from, 0), LENGTH)));
    scrub.value = String(m.now - from);
    scrub.disabled = slider.locked();
    for (const bar of bars) {
      m.probe(bar, pose);
      bar.el.style.left = `calc(${pose.x} * (100% - 6rem))`;
    }
  };

  const slider = timeline(d, m, scrub, { from: opening, keys: true });
  // Played, the mix syncs each frame and seeks back to its opening at the end of the run, or runs
  // again from here where a debugger played on until history let the opening go. Held by the slider,
  // it isn't synced, so nothing is recorded over the run.
  const sync = (now: number) => {
    if (slider.held) return;
    m.sync(now);
    const from = opening();
    if (m.now <= from + LENGTH || slider.locked()) return;
    if (from < m.horizon) {
      run();
      return;
    }
    const rate = m.rate;
    m.seek(from);
    m.rate = rate;
  };
  d.frame(m, sync, paint, { sleep: false });
});
