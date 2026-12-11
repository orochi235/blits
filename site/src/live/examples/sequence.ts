import { keys, kit, mix, sum, watched } from '@msb235/blits';
import { demo } from '../demo';
import { frameTime } from '../loop';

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
  const run = (now: number) => {
    // History reaches back over the whole run, so the slider can seek anywhere in it.
    const made = mix<Bar, BarPose>(BAR, d.options('sequence', {}, LENGTH + 1000));
    made.sync(now);
    made.cue({ patch: slide, subjects: [a], name: 'first', start: now + 200, freeze: 'after' });
    made.cue({
      patch: slide,
      subjects: [b],
      name: 'second',
      anchor: { start: { of: 'first', mark: 'coast', by: 300 } },
      freeze: 'after',
    });
    made.cue({
      patch: slide,
      subjects: [c],
      name: 'third',
      anchor: { start: { with: 'second', by: 250 } },
      freeze: 'after',
    });
    return made;
  };
  let m = run(frameTime());
  let opening = m.now;
  const pose = { x: 0 };
  const draw = () => {
    scrub.value = String(m.now - opening);
    for (const bar of bars) {
      m.probe(bar, pose);
      bar.el.style.left = `calc(${pose.x} * (100% - 6rem))`;
    }
  };
  let unseek = m.onSeek(draw);
  d.stops(() => {
    unseek();
    m.close();
  });

  // Played, the mix syncs each frame and seeks back to 0 at the end of the run. Held, it isn't
  // synced, so nothing is recorded over the run, and the slider seeks it anywhere in it.
  let held = false;
  let pointer: number | null = null;
  const keysDown = new Set<string>();
  const seekKeys = new Set([
    'ArrowLeft',
    'ArrowRight',
    'ArrowUp',
    'ArrowDown',
    'PageUp',
    'PageDown',
    'Home',
    'End',
  ]);
  const release = () => {
    if (!held) return;
    held = false;
    m.rebase();
  };
  d.on(scrub, 'pointerdown', (e) => {
    if (e.button !== 0 || pointer !== null) return;
    pointer = e.pointerId;
    held = true;
  });
  const end = (e: PointerEvent) => {
    if (e.pointerId !== pointer) return;
    pointer = null;
    if (keysDown.size === 0) release();
  };
  d.on(window, 'pointerup', end);
  d.on(window, 'pointercancel', end);
  d.on(scrub, 'lostpointercapture', end);
  const blur = () => {
    pointer = null;
    keysDown.clear();
    release();
  };
  d.on(window, 'blur', blur);
  d.on(scrub, 'blur', blur);
  d.on(scrub, 'keydown', (e) => {
    if (seekKeys.has(e.key)) keysDown.add(e.key);
  });
  d.on(window, 'keyup', (e) => {
    if (keysDown.delete(e.key) && keysDown.size === 0 && pointer === null) release();
  });
  d.on(scrub, 'input', () => {
    held = true;
    m.seek(Math.max(opening + Number(scrub.value), m.horizon));
  });
  d.on(scrub, 'change', () => {
    if (pointer === null && keysDown.size === 0) release();
  });

  const clock = {
    rebase: () => m.rebase(),
    get timestamp() {
      return m.timestamp;
    },
  };
  d.frame(
    clock,
    (now) => {
      if (!held) {
        m.sync(now);
        if (
          m.now > opening + LENGTH &&
          !watched()
            .entries()
            .some((entry) => entry.mix === m && entry.held)
        ) {
          const rate = m.rate;
          if (m.horizon > opening) {
            // History may have expired while the debugger played beyond the end of the run.
            unseek();
            m.close();
            m = run(now);
            opening = m.now;
            unseek = m.onSeek(draw);
          } else m.seek(opening);
          m.rate = rate;
        }
      }
      draw();
    },
    { sleep: false, settle: () => [m] },
  );
});
