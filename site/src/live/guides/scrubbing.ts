import { kit, mix, patch, sum } from '@msb235/blits';
import { demo } from '../demo';
import { frameTime, hasFuture } from '../loop';
import { timeline, unrecorded } from '../play';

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
  // How far it has played, which the slider still reaches after a seek back.
  let latest = m.now;
  const locked = unrecorded(m);
  // Each hop is a call on the mix, so the tape records it and a seek forward plays it again.
  for (const dot of dots)
    d.on(dot.el, 'click', () => {
      if (locked()) return;
      // One hop at a time: a second's lift adds to the first's, and would carry the dot off the stage.
      const tag = `hop ${dot.subject.index}`;
      if (m.voices(tag).length > 0) return;
      m.cue({ patch: hop, subjects: [dot.subject], tags: [tag] });
      // Cued after a seek back, it replaces what was played after.
      if (!hasFuture(m)) latest = m.now;
    });

  const slider = timeline(d, m, scrubber);
  const pose: DotPose = { y: 0 };
  const paint = () => {
    latest = Math.max(latest, m.now);
    scrubber.min = String(m.horizon);
    scrubber.max = String(latest);
    scrubber.value = String(m.now);
    scrubber.disabled = slider.locked() || m.horizon >= latest;
    const ahead = m.project(m.now + AHEAD);
    const off = locked();
    for (const dot of dots) {
      dot.el.disabled = off;
      m.probe(dot.subject, pose);
      dot.el.style.transform = `translateY(${pose.y}px)`;
      ahead.probe(dot.subject, pose);
      dot.ghost.style.transform = `translateY(${pose.y}px)`;
    }
    const behind = (latest - m.now) / 1000;
    time.textContent = behind > 0.005 ? `${behind.toFixed(2)} s back` : 'live';
  };

  // While the slider is held the mix isn't synced, so what lies ahead stays on the tape.
  d.frame(
    m,
    (now) => {
      if (!slider.held) m.sync(now);
    },
    paint,
  );
});
