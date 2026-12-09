import { keys, kit, mix, sum } from '@msb235/blits';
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
  let keyboard = false;
  const release = () => {
    if (!held) return;
    held = false;
    m.rebase();
  };
  d.on(scrub, 'pointerdown', (e) => {
    if (e.button !== 0 || pointer !== null) return;
    keyboard = false;
    pointer = e.pointerId;
    held = true;
  });
  const end = (e: PointerEvent) => {
    if (e.pointerId !== pointer) return;
    pointer = null;
    release();
  };
  d.on(window, 'pointerup', end);
  d.on(window, 'pointercancel', end);
  const blur = () => {
    pointer = null;
    keyboard = false;
    release();
  };
  d.on(window, 'blur', blur);
  d.on(scrub, 'blur', blur);
  d.on(scrub, 'keydown', (e) => {
    if (
      [
        'ArrowLeft',
        'ArrowRight',
        'ArrowUp',
        'ArrowDown',
        'PageUp',
        'PageDown',
        'Home',
        'End',
      ].includes(e.key)
    )
      keyboard = true;
  });
  d.on(scrub, 'input', () => {
    held = true;
    m.seek(Math.max(opening + Number(scrub.value), m.horizon));
  });
  d.on(scrub, 'change', () => {
    if (pointer === null && !keyboard) release();
  });

  // A seek back asked this pass, which a debugger holding the clock keeps waiting.
  let asked = false;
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
        if (m.now <= opening + LENGTH) asked = false;
        else if (m.horizon > opening) {
          // A debugger played the run on past where its history reaches back to 0: cue it again.
          unseek();
          m.close();
          m = run(now);
          opening = m.now;
          unseek = m.onSeek(draw);
          asked = false;
        } else if (!asked) {
          asked = true;
          m.seek(opening);
        }
      }
      draw();
    },
    { settle: false, sleep: false },
  );
});
