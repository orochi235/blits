import { kit, type Mix, mix, patch, sum, ticker, transport } from '@msb235/blits';
import { demo } from '../demo';
import { type Clock, frameTime } from '../loop';
import { heldBy } from '../play';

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
  // The raw and gridded lanes share a clock. The capped lane is synced less often, so it has its own.
  const show = transport({ history: d.history() });
  const raw = lane('raw', 'raw', mix(BAR, d.options('grid-raw', { transport: show })));
  const capped = lane('fps', `fps ${FPS}`, mix(BAR, d.options('grid-fps')));
  const gridded = lane(
    'grid',
    `grid ${FPS}/s`,
    mix(BAR, d.options('grid-grid', { transport: show, grid: 1000 / FPS })),
  );
  const all = [raw, capped, gridded];
  const clocks = [show, capped.mix];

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
  for (const c of clocks) c.sync(start);
  for (const l of all) l.mix.cue({ patch: sweep, subjects: [l.bar], loop: true, name: 'sweep' });
  let cappedTicked = false;
  frames.add(capped.mix);
  frames.after(() => {
    cappedTicked = true;
  });
  d.stops(() => frames.close());

  const rawHeld = heldBy(raw.mix);
  const cappedHeld = heldBy(capped.mix);
  const locked = () => rawHeld() || cappedHeld();
  const catchUp = () => {
    if (locked()) return;
    if (capped.mix.timestamp < show.timestamp) capped.mix.sync(show.timestamp);
  };
  const showLock = () => {
    const off = locked();
    if (rate.disabled !== off) rate.disabled = off;
  };
  const clockFor = (
    clock: Clock,
    rebase = clock.rebase.bind(clock),
    onSeek = clock.onSeek.bind(clock),
  ): Clock => ({
    sync: clock.sync.bind(clock),
    rebase,
    get timestamp() {
      return clock.timestamp;
    },
    get inert() {
      return clock.inert;
    },
    onWake: (notify) =>
      clock.onWake(() => {
        showLock();
        notify();
      }),
    onSeek,
  });
  let cappedSeek = false;
  let cappedRebase = false;
  const cappedClock = clockFor(
    capped.mix,
    () => {
      catchUp();
      capped.mix.rebase();
      cappedRebase = true;
    },
    (notify) =>
      capped.mix.onSeek((sought) => {
        cappedSeek = true;
        notify(sought);
      }),
  );
  const applyRate = () => {
    if (locked()) return;
    const next = Number(rate.value);
    if (clocks.every((clock) => clock.rate === next)) return;
    catchUp();
    for (const clock of clocks) if (clock.rate !== next) clock.rate = next;
  };
  d.on(rate, 'input', applyRate);
  d.on(rate, 'click', applyRate);
  d.on(rate, 'keyup', ({ key }) => {
    if (
      [
        'Home',
        'End',
        'PageUp',
        'PageDown',
        'ArrowUp',
        'ArrowDown',
        'ArrowLeft',
        'ArrowRight',
      ].includes(key)
    )
      applyRate();
  });

  const pose = { x: 0 };
  const draw = (lane: Lane, now?: number) => {
    lane.mix.probe(lane.bar, pose);
    if (now !== undefined && pose.x !== lane.shown) lane.changes.push(now);
    lane.shown = pose.x;
    lane.bar.el.style.left = `calc(${pose.x} * (100% - 6rem))`;
  };
  let playback: number | undefined;
  const paint = () => {
    const now = playback;
    playback = undefined;
    for (const lane of all) {
      if (
        lane !== capped ||
        Number.isNaN(lane.shown) ||
        cappedSeek ||
        (now !== undefined && cappedTicked) ||
        (capped.mix.gain === 0 && lane.shown !== 0)
      )
        draw(lane, now);
      if (now !== undefined) while ((lane.changes[0] ?? now) <= now - WINDOW) lane.changes.shift();
    }
    cappedSeek = false;
    showLock();
    // The panel seeks one clock at a time, so their rates can differ.
    const rates = [...new Set(clocks.map((c) => c.rate))];
    rate.value = String(rates[0]);
    shown.textContent = rates.map((r) => `${r.toFixed(2)}×`).join(' ');
    read.textContent = `new poses a second  ${all
      .map((l) => `${l.name} ${String(l.changes.length).padStart(2)}`)
      .join('   ')}`;
  };

  // At rate 0 frames keep coming until every pose counted is a `WINDOW` old, so the readout ends at 0.
  const sleep = () => all.every((l) => l.changes.length === 0);
  d.frame(
    [cappedClock, clockFor(show)],
    (now) => {
      show.sync(now);
      const tick = queued;
      queued = null;
      cappedTicked = false;
      const rebased = cappedRebase;
      cappedRebase = false;
      tick?.(now);
      if (rebased && !cappedTicked) capped.mix.sync(now);
      playback = now;
    },
    paint,
    { sleep, settle: all.map((l) => l.mix) },
  );
});
