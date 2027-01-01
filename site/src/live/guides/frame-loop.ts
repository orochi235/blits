import { kit, mix, patch, sum, ticker } from '@msb235/blits';
import { SETTLE } from '../../explainers/kit/settle-ms';
import { demo } from '../demo';
import { frameTime, isHeld, watchHeld } from '../loop';
import { unrecorded } from '../play';
import { fadeToRest, type Settling } from '../settle';

interface Bar {
  el: HTMLElement;
}
interface BarPose {
  x: number;
}

const BAR = kit<BarPose>({ x: sum() });
/** One trip across the lane and back, in ms. */
const TRIP = 4000;
/** How long Hide stands in for a hidden tab, in ms. */
const AWAY = 1500;

const trip = patch<Bar, BarPose>(TRIP, (phase) => ({ x: Math.sin(Math.PI * phase) }), {
  writes: ['x'],
});

function button(label: string): HTMLButtonElement {
  const b = document.createElement('button');
  b.type = 'button';
  b.textContent = label;
  return b;
}

export default demo((d) => {
  const { root } = d;
  const lanes = document.createElement('div');
  lanes.className = 'lanes';
  const lane = document.createElement('div');
  lane.className = 'lane';
  const el = document.createElement('div');
  el.className = 'bar';
  el.textContent = 'trip';
  lane.append(el);
  lanes.append(lane);
  const bar: Bar = { el };

  const cue = button('Cue a trip');
  const hide = button(`Hide ${AWAY / 1000} s`);
  const actions = document.createElement('div');
  actions.className = 'rig-row';
  const read = document.createElement('p');
  read.className = 'rig-read';
  actions.append(cue, hide, read);

  const back = document.createElement('div');
  back.className = 'rig-row';
  const tag = document.createElement('span');
  tag.className = 'rig-label';
  tag.textContent = 'On return';
  const catchUp = button('Catch up');
  const pickUp = button('Pick up');
  back.append(tag, catchUp, pickUp);

  const rig = document.createElement('div');
  rig.className = 'rig';
  rig.append(actions, back);
  root.append(lanes, rig);
  d.stops(() => {
    lanes.remove();
    rig.remove();
  });

  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const m = mix<Bar, BarPose>(BAR, d.options('frame-loop', { reduce: () => reduced.matches }));
  d.closes(m);
  const frames = ticker();
  // The settle turning the mix's gain down or back up, whether it is turning down, and whether
  // this frame ended its ramp.
  let rest: Settling | undefined;
  let resting = false;
  let ended = false;
  let count = 0;
  let state: 'awake' | 'asleep' | 'hidden' | 'paused' = 'awake';
  let hiding = 0;
  let away = !document.hasFocus();
  // The page's Pause button.
  let held = isHeld(root);
  let rebase = true;
  let catchingUp = false;

  const playing = () => !away && !held && hiding === 0;
  const running = () => resting || playing();
  const idle = () => m.inert;

  let syncing = false;
  frames.add({
    sync(t) {
      syncing = true;
      try {
        ended = rest?.at(t) === true;
        m.sync(t);
        catchingUp = false;
      } finally {
        syncing = false;
      }
    },
    get inert() {
      return idle();
    },
    onWake: (fn) =>
      m.onWake(() => {
        if (running()) fn();
      }),
  });

  const locked = unrecorded(m);
  const canCue = () => playing() && !locked() && m.voices('trip').length === 0;
  const show = () => {
    read.textContent = `${state.padEnd(6)}  frames ${String(count).padStart(6)}`;
    cue.disabled = !canCue();
    hide.disabled = hiding !== 0;
    catchUp.disabled = pickUp.disabled = hiding !== 0;
    catchUp.ariaPressed = String(!rebase);
    pickUp.ariaPressed = String(rebase);
  };

  const pose = { x: 0 };
  const paint = () => {
    m.probe(bar, pose);
    el.style.left = `calc(${pose.x} * (100% - 6rem))`;
  };
  // The ticker is the loop here, so what `loop` does for a paused demo is done by hand.
  d.stops(
    m.onSeek(() => {
      paint();
      show();
    }),
  );
  frames.after(() => {
    count++;
    paint();
    state = away || held ? 'paused' : idle() ? 'asleep' : 'awake';
    show();
    if (!ended) return;
    ended = false;
    if (resting) {
      resting = false;
      frames.stop();
    } else rest = undefined;
  });
  const unwake = m.onWake(() => {
    if (syncing) return;
    if (!playing()) return paint();
    state = 'awake';
    show();
  });

  const cueTrip = () => m.cue({ patch: trip, subjects: [bar], name: 'trip', tags: ['trip'] });
  d.on(cue, 'click', () => {
    if (canCue()) cueTrip();
  });
  d.on(hide, 'click', () => {
    frames.stop();
    state = 'hidden';
    catchingUp = !rebase && !away && !held;
    hiding = window.setTimeout(() => {
      hiding = 0;
      if (!away && !held) {
        if (rebase) m.rebase();
        frames.wake();
      } else {
        state = 'paused';
        if (away && !held) settleNow();
      }
      show();
    }, AWAY);
    show();
  });
  d.on(catchUp, 'click', () => {
    rebase = false;
    show();
  });
  d.on(pickUp, 'click', () => {
    rebase = true;
    show();
  });

  const stopped = () => {
    frames.stop();
    if (hiding === 0) state = 'paused';
    if (catchingUp) {
      catchingUp = false;
      m.sync(frameTime());
      paint();
    }
    show();
  };
  let started = false;
  const start = () => {
    if (started) return;
    started = true;
    m.sync(frameTime());
    cueTrip();
  };
  const going = () => {
    if (away || held) return;
    rest?.rise(frameTime());
    if (rest !== undefined && (idle() || reduced.matches)) {
      rest.clear();
      rest = undefined;
      paint();
    }
    if (!started) start();
    m.rebase();
    if (hiding === 0) frames.wake();
    else if (!rebase) {
      m.sync(frameTime());
      catchingUp = true;
    }
  };
  const fall = (now: number) => {
    if (rest === undefined) rest = fadeToRest(() => [m], now);
    else rest.fall(now);
  };
  const settleNow = () => {
    const now = frameTime();
    fall(now);
    syncing = true;
    try {
      rest?.at(now + SETTLE);
    } finally {
      syncing = false;
    }
    paint();
  };
  const blur = () => {
    if (away) return;
    away = true;
    if (held) return;
    if (hiding !== 0 || idle() || reduced.matches) {
      if (hiding === 0) settleNow();
      stopped();
    } else {
      resting = true;
      fall(frameTime());
      frames.wake();
    }
  };
  const focus = () => {
    if (!away) return;
    away = false;
    if (resting && !held) {
      // The browser may have suspended the pending settle frame during blur.
      resting = false;
      m.rebase();
      rest?.rise(frameTime());
      frames.wake();
    } else going();
  };
  const hold = (now: boolean) => {
    const was = held;
    held = now;
    if (held && resting) {
      resting = false;
      stopped();
    } else if (held && !was && !away) stopped();
    else if (!held && was) going();
  };
  d.on(window, 'blur', blur);
  d.on(window, 'focus', focus);
  d.stops(watchHeld(root, hold));

  if (away || held) {
    // Adding the mix asked for a frame; paused, it waits for none.
    frames.stop();
    state = 'paused';
  } else start();
  show();

  d.stops(() => {
    window.clearTimeout(hiding);
    unwake();
    frames.close();
  });
});
