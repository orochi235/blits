import R2 from '@dimforge/rapier2d-compat';
import { kit, patch } from '@msb235/blits';
import { holdsEnded, membersOf } from '../../../test/ended.js';
import { channels2, type Pose2, physics } from '../src/index.js';

await R2.init();

const file = new URL('../src/physics.ts', import.meta.url);
const moved = patch<object, Pose2>(0, () => ({ position: [1, 0] }), { writes: ['position'] });
const pushed = patch<object, Pose2>(0, () => ({ force: [1, 0] }), { writes: ['force'] });
const setup = () => {
  const sim = physics<Pose2>(kit<Pose2>(channels2), { rapier: R2, name: 'ended' });
  const ball = sim.body(R2.RigidBodyDesc.dynamic(), R2.ColliderDesc.ball(0.5));
  sim.sync(0);
  return { sim, ball };
};

holdsEnded('a closed physics', {
  members: () => membersOf(file, 'Physics'),
  make: () => {
    const { sim } = setup();
    sim.close();
    return sim;
  },
  refuses: { body: (s) => s.body(R2.RigidBodyDesc.dynamic()) },
  // A frame loop and a teardown run on, over a mix that still plays.
  quiet: {
    sync: (s) => s.sync(20),
    step: (s) => s.step(),
    world: (s) => s.world(),
    close: (s) => s.close(),
  },
  answers: { mix: (s) => s.mix, role: (s) => s.role },
});

holdsEnded('a body whose physics is closed', {
  members: () => membersOf(file, 'Body'),
  make: () => {
    const { sim, ball } = setup();
    sim.close();
    return ball;
  },
  // The world is what a push reaches, and it is gone.
  refuses: { impulse: (b) => b.impulse([1, 0]), drive: (b) => b.drive({ patch: pushed }) },
  quiet: { drop: (b) => b.drop() },
  // A voice on its pose plays in the mix, which closing leaves readable.
  answers: {
    key: (b) => b.key,
    controls: (b) => b.controls,
    simulated: (b) => b.simulated,
    cue: (b) => b.cue({ patch: moved }),
  },
});

holdsEnded('a dropped body', {
  members: () => membersOf(file, 'Body'),
  make: () => {
    const { sim, ball } = setup();
    ball.drop();
    sim.sync(20);
    return ball;
  },
  // A seek back before the drop puts the body back, so its calls are taken as a voice's are.
  quiet: {
    drop: (b) => b.drop(),
    impulse: (b) => b.impulse([1, 0]),
    drive: (b) => b.drive({ patch: pushed }),
    cue: (b) => b.cue({ patch: moved }),
  },
  answers: { key: (b) => b.key, controls: (b) => b.controls, simulated: (b) => b.simulated },
});
