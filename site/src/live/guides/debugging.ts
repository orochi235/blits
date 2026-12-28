import { kit, mix, patch, sum, watched } from '@msb235/blits';
import { demo } from '../demo';
import { frameTime } from '../loop';
import { unrecorded } from '../play';

interface Pose {
  y: number;
  glow: number;
}

// Allow one full hop plus the idle bob while keeping overlapping hops inside the stage.
const LAMP = kit<Pose>({ y: sum({ bounds: [-34, 6] }), glow: sum() });
const NAMES = ['A', 'B', 'C', 'D'];
/** Voice rows the readout holds room for. */
const ROWS = 5;

const bob = patch<HTMLElement, Pose>(1800, (phase) => ({ y: 6 * Math.sin(2 * Math.PI * phase) }), {
  writes: ['y'],
});
const pulse = patch<HTMLElement, Pose>(
  1200,
  (phase) => ({ glow: 0.5 - 0.5 * Math.cos(2 * Math.PI * phase) }),
  { writes: ['glow'] },
);
const hop = patch<HTMLElement, Pose>(700, (phase) => ({ y: -28 * Math.sin(Math.PI * phase) }), {
  writes: ['y'],
});

const pad = (s: string, n: number) => s.padEnd(n);

export default demo((d) => {
  const { root } = d;
  const wrap = document.createElement('div');
  wrap.className = 'rig';
  const stage = document.createElement('div');
  stage.className = 'debug-lamps';
  const lamps: HTMLElement[] = NAMES.map((name) => {
    const el = document.createElement('button');
    el.type = 'button';
    el.className = 'debug-lamp';
    el.dataset.name = name;
    el.textContent = name;
    stage.append(el);
    return el;
  });
  const controls = document.createElement('div');
  controls.className = 'rig-row';
  const button = (text: string) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = text;
    controls.append(b);
    return b;
  };
  const hopButton = button('Hop');
  const idleButton = button('Stop idle');
  const panelButton = button('Open the debug panel');
  const read = document.createElement('p');
  read.className = 'rig-read debug-read';
  read.tabIndex = 0;
  // A text node for each line, so one that changes leaves a selection in the others standing.
  const lines = Array.from({ length: ROWS + 2 }, () =>
    read.appendChild(document.createTextNode('')),
  );
  const write = (i: number, text: string) => {
    const line = lines[i] as Text;
    const data = i < lines.length - 1 ? `${text}\n` : text;
    if (line.data !== data) line.data = data;
  };
  wrap.append(stage, controls, read);
  root.append(wrap);
  d.stops(() => wrap.remove());

  const m = mix<HTMLElement, Pose>(
    LAMP,
    d.options('debugging: lamps', {
      labelOf: (el: HTMLElement) => `lamp ${el.dataset.name}`,
      history: { ...d.history(), every: 250 },
    }),
  );
  d.closes(m);
  // Synced once before the first cues, or idle's fade in is over by the first frame.
  m.sync(frameTime());

  // `watched()` is what the panel reads, and it knows each voice's name and tags.
  const entry = watched()
    .entries()
    .find((e) => e.mix === m);
  const idle = () => {
    m.cue({
      patch: bob,
      subjects: lamps,
      loop: true,
      stagger: (el) => lamps.indexOf(el) * 150,
      fade: { in: 800 },
      name: 'bob',
      tags: ['idle'],
    });
    m.cue({
      patch: pulse,
      subjects: [lamps[0] as HTMLElement, lamps[2] as HTMLElement],
      loop: true,
      fade: { in: 800 },
      name: 'pulse',
      tags: ['idle', 'glow'],
    });
  };
  idle();

  let picked = lamps[1] as HTMLElement;
  const pick = (el: HTMLElement) => {
    picked = el;
    for (const l of lamps) l.setAttribute('aria-pressed', String(l === el));
  };
  for (const el of lamps) d.on(el, 'click', () => pick(el));
  pick(picked);

  const locked = unrecorded(m);
  // Starts 400 ms from now, so it is listed as pending first.
  d.on(hopButton, 'click', () => {
    if (locked()) return;
    m.cue({
      patch: hop,
      subjects: [picked],
      start: m.timestamp + 400,
      name: 'hop',
      tags: ['hop'],
    });
  });
  // Whether it idles is read from the mix, which a seek back puts as it was.
  const idling = () => m.voices('idle').some((h) => h.state !== 'fading');
  const showIdle = () => {
    const text = idling() ? 'Stop idle' : 'Start idle';
    if (idleButton.textContent !== text) idleButton.textContent = text;
  };
  d.on(idleButton, 'click', () => {
    if (locked()) return;
    if (!idling()) idle();
    else for (const h of m.voices('idle')) if (h.state !== 'fading') h.fade({ over: 1200 });
  });

  // The site mounts the panel at page load for `?panel`, before any mix is made, so it can scrub.
  // Its overlays carry the attribute too, with a name in it.
  const panelOn = () => document.querySelector('[data-blits-panel=""]') !== null;
  const showPanel = () => {
    const on = panelOn();
    panelButton.disabled = on;
    panelButton.textContent = on ? 'The debug panel is on' : 'Open the debug panel';
  };
  d.on(panelButton, 'click', () => {
    if (panelOn()) return showPanel();
    const url = new URL(location.href);
    url.searchParams.set('panel', 'on');
    location.assign(url);
  });
  showPanel();
  const panelCheck = new MutationObserver(showPanel);
  // `mount` puts the panel beside the body.
  panelCheck.observe(document.documentElement, { childList: true });
  d.stops(() => panelCheck.disconnect());

  const pose = m.pose();
  const paint = () => {
    showIdle();
    hopButton.disabled = idleButton.disabled = locked();
    for (const el of lamps) {
      m.probe(el, pose);
      el.style.setProperty('--y', `${pose.y.toFixed(2)}px`);
      el.style.setProperty('--glow', Math.min(1, pose.glow).toFixed(3));
    }
    const label = `lamp ${picked.dataset.name}`;
    write(
      0,
      `${pad(' id', 4)}${pad('voice', 7)}${pad('tags', 10)}${pad('state', 9)}weightOf(${label})`,
    );
    const voices = m.voices();
    // Past the rows there are, the middle is summed up and the newest voice keeps the last row.
    const left = voices.length > ROWS ? voices.length - (ROWS - 1) : 0;
    for (let i = 0; i < ROWS; i++) {
      if (left > 0 && i === ROWS - 2) {
        write(i + 1, `    and ${left} more`);
        continue;
      }
      const h = left > 0 && i === ROWS - 1 ? voices[voices.length - 1] : voices[i];
      if (h === undefined) {
        write(i + 1, '');
        continue;
      }
      const v = entry?.voice(h);
      write(
        i + 1,
        `${String(h.id).padStart(3)} ${pad(v?.name ?? '?', 7)}${pad(v?.tags.join(',') ?? '', 10)}${pad(h.state, 9)}${h.weightOf(picked).toFixed(2).padStart(4)}`,
      );
    }
    write(
      ROWS + 1,
      `m.atRest(${label})  ${pad(String(m.atRest(picked)), 5)}   m.inert  ${m.inert}`,
    );
  };
  d.frame(m, (now) => m.sync(now), paint);
});
