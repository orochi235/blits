import { kit, mix, patch, sum, ticker } from '@msb235/blits';
import { demo } from '../demo';
import { frameTime, hasFuture, isHeld, watchHeld } from '../loop';
import { fadeToRest, type Settling } from '../settle';
import { redraws } from './redraw';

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
  // The settle that faded the trip as the window lost focus, and whether it is still under way.
  let rest: Settling | undefined;
  let resting = false;
  let count = 0;
  let state: 'awake' | 'asleep' | 'hidden' | 'paused' = 'awake';
  let hiding = 0;
  let hiddenSince: number | undefined;
  let hiddenPlayed = 0;
  let away = !document.hasFocus();
  // The page's Pause button.
  let held = isHeld(root);
  let rebase = true;

  const playing = () => !away && !held && hiding === 0;
  const running = () => resting || playing();
  const idle = () => m.inert && !hasFuture(m);

  // A frame that would carry the settle past its end, as one after a stall does, stops unsynced.
  const remove = frames.add({
    sync(t) {
      if (resting && rest?.ends(t)) {
        resting = false;
        frames.stop();
      } else m.sync(t);
    },
    get inert() {
      return idle();
    },
    onWake: (fn) =>
      m.onWake(() => {
        if (running()) fn();
      }),
  });

  const show = () => {
    read.textContent = `${state.padEnd(6)}  frames ${String(count).padStart(6)}`;
    cue.disabled = state === 'awake' || state === 'paused' || hiding !== 0;
    hide.disabled = hiding !== 0;
    catchUp.ariaPressed = String(!rebase);
    pickUp.ariaPressed = String(rebase);
  };

  const pose = { x: 0 };
  const paint = () => {
    m.probe(bar, pose);
    el.style.left = `calc(${pose.x} * (100% - 6rem))`;
  };
  const redraw = redraws(m, paint);
  d.stops(redraw.stop);
  const unafter = frames.after((t) => {
    count++;
    redraw.draw(t);
    state = away || held ? 'paused' : idle() ? 'asleep' : 'awake';
    show();
    if (resting && rest?.over(t)) {
      resting = false;
      frames.stop();
    }
  });
  const unwake = m.onWake(() => {
    if (!playing()) return;
    state = 'awake';
    show();
  });

  d.on(cue, 'click', () => m.cue({ patch: trip, subjects: [bar], name: 'trip' }));
  const endHiddenPlay = () => {
    if (hiddenSince === undefined) return;
    hiddenPlayed += Math.max(0, frameTime() - hiddenSince);
    hiddenSince = undefined;
  };
  // Sync only the intervals played while hidden, then let the next normal frame rebase.
  const catchHidden = () => {
    if (rebase || hiddenPlayed === 0) return;
    const elapsed = hiddenPlayed;
    hiddenPlayed = 0;
    m.sync(m.timestamp + elapsed);
    paint();
  };
  d.on(hide, 'click', () => {
    hiddenPlayed = 0;
    hiddenSince = playing() ? frameTime() : undefined;
    frames.stop();
    state = 'hidden';
    hiding = window.setTimeout(() => {
      endHiddenPlay();
      catchHidden();
      hiding = 0;
      m.rebase();
      if (!away && !held) frames.wake();
      else state = 'paused';
      show();
    }, AWAY);
    show();
  });
  d.on(catchUp, 'click', () => {
    rebase = false;
    catchHidden();
    show();
  });
  d.on(pickUp, 'click', () => {
    rebase = true;
    show();
  });

  const stopped = () => {
    frames.stop();
    if (hiding === 0) state = 'paused';
    else {
      endHiddenPlay();
      catchHidden();
    }
    show();
  };
  let started = false;
  const start = () => {
    if (started) return;
    started = true;
    m.sync(frameTime());
    m.cue({ patch: trip, subjects: [bar], name: 'trip' });
  };
  const going = () => {
    if (away || held) return;
    rest?.rise();
    rest = undefined;
    if (!started) start();
    if (hiding !== 0) hiddenSince = frameTime();
    else {
      m.rebase();
      frames.wake();
    }
  };
  // Losing focus while it plays, it first settles the trip to rest, as `loop` does.
  const blur = () => {
    if (away) return;
    away = true;
    if (held) return;
    if (hiding !== 0 || idle() || reduced.matches || hasFuture(m)) stopped();
    else {
      resting = true;
      rest = fadeToRest(() => [m], frameTime());
      frames.wake();
    }
  };
  const focus = () => {
    if (!away) return;
    away = false;
    if (resting && !held) {
      // Still settling, so frames still come: the trip rises from where the fade has it.
      resting = false;
      rest?.rise();
      rest = undefined;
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
    unafter();
    remove();
    frames.stop();
  });
});
