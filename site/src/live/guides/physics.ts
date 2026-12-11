import RAPIER from '@dimforge/rapier2d-compat';
import { kit, lag, level, patch, share } from '@msb235/blits';
import { channels2, type Pose2, physics } from '@msb235/blits-rapier';
import { demo } from '../demo';
import { frameTime } from '../loop';
import { spotsFor } from './physics-spots';
import { redraws } from './redraw';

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

// A place in a tidy row, upright.
const rest = (at: [number, number]) =>
  patch<object, Pose2>(0, () => ({ position: at, rotation: 0 }), {
    writes: ['position', 'rotation'],
  });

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
      // 0 leaves the boxes to physics, 1 puts them in their places; `lag` eases each box between.
      const tidied = level<object>(0);
      const toward = lag(tidied, { riseMs: 150, fallMs: 150 });
      const sim = physics(kit<Pose2>(channels2), {
        rapier: RAPIER,
        name: 'physics',
        // Kept so the debug panel can seek back through the last ten seconds, with what the tidy
        // level read, so a read back crossfades as it did then.
        history: { ...d.history(), every: 250, inputs: true },
        weight: share(toward, 0, 2),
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

      // Each box's tidy place plays in the simulation's role, so the two crossfade by weight.
      const spots = spotsFor(width, boxes.length, SIZE, FLOOR);
      boxes.forEach((box, i) => {
        box.cue({
          patch: rest(spots[i] as [number, number]),
          role: sim.role,
          weight: share(toward, 1, 2),
        });
      });
      // Keep the command on the tape, even while the authored weight is still changing.
      const target = patch<object, Pose2>(0, () => ({}), { writes: [] });
      const tidy = () => sim.mix.voices('tidy-target').find((h) => h.state !== 'fading');
      const syncTidy = () => tidied.set(tidy() ? 1 : 0);
      d.stops(sim.mix.onSeek(syncTidy));
      sim.sync(frameTime());
      button.disabled = false;
      canvas.tabIndex = 0;
      canvas.ariaDisabled = null;
      d.on(button, 'click', () => {
        const on = tidy();
        if (on) on.fade({ over: 0 });
        else sim.mix.cue({ patch: target, subjects: [], tags: ['tidy-target'], name: 'tidy' });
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

      const pose = sim.mix.pose();
      const redraw = redraws(sim.mix, () => {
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
        const label = tidy() ? 'Let go' : 'Tidy';
        if (button.textContent !== label) button.textContent = label;
      });
      const resize = new ResizeObserver(redraw.request);
      resize.observe(canvas);
      d.stops(() => resize.disconnect());
      d.stops(redraw.stop);
      redraw.request();
      d.frame(
        sim.mix,
        (now) => {
          syncTidy();
          sim.sync(now);
          redraw.draw(now);
        },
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
