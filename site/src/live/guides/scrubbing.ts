import { kit, mix, patch, sum } from '@msb235/blits';
import { demo } from '../demo';
import { frameTime } from '../loop';
import { redraws } from './redraw';

interface Dot {
  index: number;
}
interface DotPose {
  y: number;
}

const DOT = kit<DotPose>({ y: sum() });
const COUNT = 7;
/** How far back the mix remembers, and so how far the scrubber reaches, in ms. */
const MEMORY = 10_000;
/** How far ahead the ghosts read, in ms. */
const AHEAD = 500;

const bob = patch<Dot, DotPose>(
  2400,
  (phase, d) => ({ y: 14 * Math.sin(2 * Math.PI * phase + d.index * 0.8) }),
  { writes: ['y'] },
);
const hop = patch<Dot, DotPose>(600, (phase) => ({ y: -46 * Math.sin(Math.PI * phase) }), {
  writes: ['y'],
});

export default demo((d) => {
  const { root } = d;
  const wrap = document.createElement('div');
  wrap.className = 'scrub-demo';
  const row = document.createElement('div');
  row.className = 'scrub-dots';
  const dots = Array.from({ length: COUNT }, (_, index) => {
    const column = document.createElement('div');
    column.className = 'scrub-column';
    const ghost = document.createElement('div');
    ghost.className = 'scrub-ghost';
    const el = document.createElement('button');
    el.type = 'button';
    el.className = 'scrub-dot';
    el.ariaLabel = `Hop dot ${index + 1}`;
    column.append(ghost, el);
    row.append(column);
    return { subject: { index } as Dot, el, ghost };
  });
  const scrubber = document.createElement('input');
  scrubber.type = 'range';
  scrubber.disabled = true;
  scrubber.step = 'any';
  scrubber.ariaLabel = 'Mix time';
  const time = document.createElement('span');
  time.className = 'scrub-time';
  const controls = document.createElement('div');
  controls.className = 'rig-row scrub-controls';
  controls.append(scrubber, time);
  wrap.append(row, controls);
  root.append(wrap);
  d.stops(() => wrap.remove());

  const m = mix<Dot, DotPose>(DOT, d.options('scrubbing', {}, MEMORY));
  d.closes(m);
  m.sync(frameTime());
  m.cue({ patch: bob, loop: true });
  // Each hop is a call on the mix, so the tape records it and a seek forward plays it again.
  for (const dot of dots)
    d.on(dot.el, 'click', () => m.cue({ patch: hop, subjects: [dot.subject] }));

  let latest = m.now;
  let held = false;
  let pointer: number | null = null;
  const pose: DotPose = { y: 0 };
  const draw = () => {
    scrubber.min = String(m.horizon);
    scrubber.max = String(latest);
    scrubber.value = String(m.now);
    scrubber.disabled = m.horizon >= latest;
    const ahead = m.project(m.now + AHEAD);
    for (const dot of dots) {
      m.probe(dot.subject, pose);
      dot.el.style.transform = `translateY(${pose.y}px)`;
      ahead.probe(dot.subject, pose);
      dot.ghost.style.transform = `translateY(${pose.y}px)`;
    }
    const behind = (latest - m.now) / 1000;
    time.textContent = behind > 0.005 ? `${behind.toFixed(2)} s back` : 'live';
  };

  const release = () => {
    pointer = null;
    if (!held) return;
    held = false;
    latest = m.now;
    m.rebase();
    draw();
  };
  const releasePointer = (e: PointerEvent) => {
    if (e.pointerId === pointer) release();
  };
  d.on(scrubber, 'pointerdown', (e) => {
    if (!e.isPrimary || e.button !== 0) return;
    pointer = e.pointerId;
    held = true;
  });
  d.on(scrubber, 'input', () => {
    held = true;
    m.seek(Math.max(m.horizon, Number(scrubber.value)));
    draw();
  });
  // A keyboard or assistive-technology edit keeps the recorded range until focus leaves the slider.
  d.on(scrubber, 'blur', release);
  d.on(window, 'blur', release);
  d.on(window, 'pointerup', releasePointer);
  d.on(window, 'pointercancel', releasePointer);
  d.on(scrubber, 'lostpointercapture', releasePointer);

  const redraw = redraws(m, draw);
  d.stops(redraw.stop);
  draw();
  d.frame(
    m,
    (now) => {
      if (held) return;
      m.sync(now);
      latest = m.now;
      redraw.draw(now);
    },
    { settle: false, seekRedraw: false },
  );
});
