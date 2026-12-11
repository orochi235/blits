import { kit, type Mix, mix, patch, sum, ticker } from '@msb235/blits';
import { demo } from '../demo';
import { frameTime } from '../loop';

interface Bar {
  el: HTMLElement;
}
interface BarPose {
  x: number;
}

const BAR = kit<BarPose>({ x: sum() });
/** One trip across the lane and back, in ms. */
const TRIP = 3000;
/** The poses a second the capped and gridded lanes show at rate 1. */
const FPS = 12;
/** The window the poses-a-second readout counts over, in ms. */
const WINDOW = 1000;

const sweep = patch<Bar, BarPose>(
  TRIP,
  (phase) => ({ x: (1 - Math.cos(2 * Math.PI * phase)) / 2 }),
  {
    writes: ['x'],
  },
);

interface Lane {
  name: string;
  bar: Bar;
  mix: Mix<Bar, BarPose>;
  /** The x last drawn, and the frame times it changed at within the last `WINDOW`. */
  shown: number;
  changes: number[];
}

export default demo((d) => {
  const { root } = d;
  const lanes = document.createElement('div');
  lanes.className = 'lanes';
  const read = document.createElement('p');
  read.className = 'rig-read';

  const lane = (name: string, text: string, m: Mix<Bar, BarPose>): Lane => {
    const track = document.createElement('div');
    track.className = 'lane';
    const el = document.createElement('div');
    el.className = 'bar';
    el.textContent = text;
    track.append(el);
    lanes.append(track);
    d.closes(m);
    return { name, bar: { el }, mix: m, shown: Number.NaN, changes: [] };
  };
  const raw = lane('raw', 'raw', mix(BAR, d.options('grid-raw')));
  const capped = lane('fps', `fps ${FPS}`, mix(BAR, d.options('grid-fps')));
  const gridded = lane(
    'grid',
    `grid ${FPS}/s`,
    mix(BAR, d.options('grid-grid', { grid: 1000 / FPS })),
  );
  const all = [raw, capped, gridded];

  const rate = document.createElement('input');
  rate.type = 'range';
  rate.min = '0';
  rate.max = '2';
  rate.step = '0.05';
  rate.value = '1';
  rate.ariaLabel = 'Rate';
  const tag = document.createElement('span');
  tag.className = 'rig-label';
  tag.textContent = 'Rate';
  const shown = document.createElement('span');
  shown.className = 'rig-read grid-rate';
  const slider = document.createElement('label');
  slider.className = 'rig-row';
  slider.append(tag, rate, shown);

  const rig = document.createElement('div');
  rig.className = 'rig';
  rig.append(slider, read);
  root.append(lanes, rig);
  d.stops(() => {
    lanes.remove();
    rig.remove();
  });

  // The capped lane's ticker draws its frames from the demo's own loop, so pausing, focus and
  // settling stay with `loop`; it skips any that come sooner than 1/12 s after the last.
  let queued: ((t: number) => void) | null = null;
  const frames = ticker({
    fps: FPS,
    raf: (cb) => {
      queued = cb;
      return 0;
    },
    caf: () => {
      queued = null;
    },
  });
  const start = frameTime();
  for (const l of all) {
    l.mix.sync(start);
    l.mix.cue({ patch: sweep, subjects: [l.bar], loop: true, name: 'sweep' });
  }
  const unadd = frames.add(capped.mix);
  d.stops(() => {
    unadd();
    frames.stop();
  });

  const showRate = () => {
    shown.textContent = `${Number(rate.value).toFixed(2)}×`;
  };
  d.on(rate, 'input', () => {
    for (const l of all) l.mix.rate = Number(rate.value);
    showRate();
  });
  showRate();

  const pose = { x: 0 };
  const draw = (now: number) => {
    for (const l of all) {
      l.mix.probe(l.bar, pose);
      if (pose.x !== l.shown) {
        l.shown = pose.x;
        l.changes.push(now);
      }
      while ((l.changes[0] ?? now) <= now - WINDOW) l.changes.shift();
      l.bar.el.style.left = `calc(${pose.x} * (100% - 6rem))`;
    }
    read.textContent = `new poses a second  ${all
      .map((l) => `${l.name} ${String(l.changes.length).padStart(2)}`)
      .join('   ')}`;
  };

  d.frame(
    {
      rebase: () => {
        for (const l of all) l.mix.rebase();
      },
    },
    (now) => {
      raw.mix.sync(now);
      gridded.mix.sync(now);
      const tick = queued;
      queued = null;
      tick?.(now);
      draw(now);
    },
    { settle: all.map((l) => l.mix) },
  );
});
