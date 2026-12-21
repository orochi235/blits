import RAPIER from '@dimforge/rapier2d-compat';
import { keys, kit, patch } from '@msb235/blits';
import { channels2, type Pose2, physics } from '@msb235/blits-rapier';
import { demo } from '../demo';
import { frameTime } from '../loop';
import { spotsFor } from './physics-spots';

const HEIGHT = 260;
const SCALE = 40; // pixels per meter
const SIZE = 0.3; // half a box's side, meters
const CEILING = 6.5;
const FLOOR = 0.05; // half the floor's thickness, meters, which is where its top is

// A push to the right that swells and dies away over a second.
const gust = patch<object, Pose2>(
  1000,
  (phase) => ({ force: [Math.sin(phase * Math.PI) * 6, 2] }),
  {
    writes: ['force'],
  },
);

// A move from where a box is to its place in a tidy row, upright.
const settle = ({ position, rotation }: Pose2, to: [number, number]) =>
  keys<object, Pose2>(450, [
    { at: 0, delta: { position, rotation } },
    { at: 1, delta: { position: to, rotation: 0 }, ease: 'ease-out' },
  ]);

export default demo((d) => {
  const { root } = d;
  const canvas = document.createElement('canvas');
  canvas.className = 'physics';
  canvas.setAttribute('role', 'button');
  canvas.ariaLabel = 'Send a gust';
  canvas.ariaDisabled = 'true';
  const button = document.createElement('button');
  button.className = 'physics-tidy';
  button.type = 'button';
  button.textContent = 'Tidy';
  // Nothing to tidy until Rapier has loaded.
  button.disabled = true;
  root.append(canvas, button);
  const ctx = canvas.getContext('2d');
  let gone = false;
  d.stops(() => {
    gone = true;
    canvas.remove();
    button.remove();
  });

  if (ctx === null) {
    button.textContent = 'Physics could not load';
    return;
  }

  void RAPIER.init()
    .then(() => {
      if (gone) return;
      const width = Math.max(3, canvas.clientWidth / SCALE);
      const sim = physics(kit<Pose2>(channels2), {
        rapier: RAPIER,
        name: 'physics',
        // Kept so the debug panel can seek back through the last ten seconds.
        history: { ...d.history(), every: 250 },
      });
      d.closes(sim);
      sim.body(RAPIER.RigidBodyDesc.fixed(), RAPIER.ColliderDesc.cuboid(width, FLOOR));
      sim.body(
        RAPIER.RigidBodyDesc.fixed().setTranslation(-0.05, CEILING / 2),
        RAPIER.ColliderDesc.cuboid(0.05, CEILING / 2),
      );
      sim.body(
        RAPIER.RigidBodyDesc.fixed().setTranslation(width + 0.05, CEILING / 2),
        RAPIER.ColliderDesc.cuboid(0.05, CEILING / 2),
      );
      sim.body(
        RAPIER.RigidBodyDesc.fixed().setTranslation(width / 2, CEILING + FLOOR),
        RAPIER.ColliderDesc.cuboid(width / 2, FLOOR),
      );
      // Leave each rotated square the room its circumscribed circle needs.
      const starts = spotsFor(width, 12, SIZE * Math.SQRT2, 2.7);
      const boxes = starts.map(([x, y], i) =>
        sim.body(
          RAPIER.RigidBodyDesc.dynamic()
            .setTranslation(x, y)
            .setRotation(i * 0.4),
          RAPIER.ColliderDesc.cuboid(SIZE, SIZE),
        ),
      );

      // Each box's tidy move plays in the simulation's role, with the simulation at weight 0, so
      // physics takes the box back from where the move left it. The tape records both.
      const spots = spotsFor(width, boxes.length, SIZE, FLOOR);
      const pose = sim.mix.pose();
      const tidying = () => sim.mix.voices('tidy').filter((h) => h.state !== 'fading');
      const tidy = () => {
        boxes.forEach((box, i) => {
          box.cue({
            patch: settle(sim.mix.probe(box, pose), spots[i] as [number, number]),
            role: sim.role,
            loop: false,
            freeze: 'after',
            name: 'tidy',
            tags: ['tidy'],
          });
          box.simulated.weight = 0;
        });
      };
      const letGo = () => {
        for (const move of tidying()) move.fade({ over: 0 });
        for (const box of boxes) box.simulated.weight = 1;
      };
      sim.sync(frameTime());
      button.disabled = false;
      canvas.tabIndex = 0;
      canvas.ariaDisabled = null;
      d.on(button, 'click', () => {
        if (tidying().length > 0) letGo();
        else tidy();
      });
      const push = () => {
        if (sim.mix.voices('gust').length > 0) return;
        for (const box of boxes) box.drive({ patch: gust, loop: false, tags: ['gust'] });
      };
      d.on(canvas, 'click', push);
      d.on(canvas, 'keydown', (e) => {
        if (e.key !== 'Enter' && e.key !== ' ') return;
        e.preventDefault();
        if (e.key === 'Enter' && !e.repeat) push();
      });
      d.on(canvas, 'keyup', (e) => {
        if (e.key !== ' ') return;
        e.preventDefault();
        push();
      });

      const paint = () => {
        canvas.width = canvas.clientWidth * devicePixelRatio;
        canvas.height = HEIGHT * devicePixelRatio;
        ctx.scale(devicePixelRatio, devicePixelRatio);
        ctx.fillStyle = getComputedStyle(root).color;
        // Fit narrower canvases, and center the same world at its original scale when widened.
        const px = Math.min(SCALE, canvas.clientWidth / width);
        const left = (canvas.clientWidth - width * px) / 2;
        ctx.fillRect(left, HEIGHT - FLOOR * px, width * px, 2);
        for (const box of boxes) {
          sim.mix.probe(box, pose);
          ctx.save();
          ctx.translate(left + pose.position[0] * px, HEIGHT - pose.position[1] * px);
          ctx.rotate(-pose.rotation);
          ctx.fillRect(-SIZE * px, -SIZE * px, 2 * SIZE * px, 2 * SIZE * px);
          ctx.restore();
        }
        const label = tidying().length > 0 ? 'Let go' : 'Tidy';
        if (button.textContent !== label) button.textContent = label;
      };
      const resize = new ResizeObserver(d.repaint);
      resize.observe(canvas);
      d.stops(() => resize.disconnect());
      d.frame(
        sim.mix,
        (now) => sim.sync(now),
        paint,
        // A settle's gain would weaken the pushes the world integrates, and change where it ends up.
        { sleep: false, settle: false },
      );
    })
    .catch((err: unknown) => {
      if (gone) return;
      console.error(err);
      button.textContent = 'Physics could not load';
    });
});
