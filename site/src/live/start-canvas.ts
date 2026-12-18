import { input, kit, mix, patch, sum } from '@msb235/blits';
import { createHistory } from '@weasel-js/history';
import { demo } from './demo';
import { frameTime } from './loop';
import { COLS, type Dot, field, ROWS } from './start/field';

interface DotPose {
  lift: number;
  size: number;
}

const DOT = kit<DotPose>({ lift: sum(), size: sum() });

const ripple = patch<Dot, DotPose>(1600, (phase) => ({ lift: Math.sin(phase * 2 * Math.PI) }), {
  writes: ['lift'],
});

// Duration 0: no passes, so it holds until faded.
const swell = patch<Dot, DotPose>(0, () => ({ size: 1 }), { writes: ['size'] });

export default demo((d) => {
  const stage = field(d.root);
  d.stops(stage.stop);

  // A signal is a 0..1 number from outside the clock. This one is how near the pointer is.
  const near = input<Dot>((dot) => {
    const cells = Math.hypot((dot.x - stage.pointer.x) * COLS, (dot.y - stage.pointer.y) * ROWS);
    return Math.max(0, 1 - cells / 4);
  });
  stage.onPointer(() => near.touch());

  const m = mix<Dot, DotPose>(DOT, {
    name: 'get started: canvas',
    history: { ms: 10_000, tape: createHistory },
  });
  d.closes(m);
  // Synced to now first, so the ripple starts from the middle on the first frame drawn.
  m.sync(frameTime());
  // One voice reaches all 480 dots, each delayed by its distance from the middle.
  m.cue({ patch: ripple, loop: true, stagger: (dot) => dot.r * 1200 });
  // A voice's weight can be a signal, read per subject: the swell is as strong as the pointer is near.
  m.cue({ patch: swell, weight: near });

  const pose = m.pose();
  const paint = () => {
    stage.clear();
    for (const dot of stage.dots) {
      m.probe(dot, pose);
      stage.dot(
        dot,
        pose.lift * 5,
        2 + pose.lift + pose.size * 5,
        0.6 + 0.3 * pose.lift + 0.1 * pose.size,
      );
    }
  };
  // Once a frame: tell the mix the time, then read each dot's pose and draw it.
  d.frame(m, (now) => m.sync(now), paint);
});
