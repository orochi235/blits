declare const meshes: Mesh[];
declare const scene: object;
declare const camera: object;
declare const renderer: { render(scene: object, camera: object): void };
declare const field: Parameters<typeof makeField>[1];
// The host raycasts from its current pointer against the last rendered scene.
declare function meshUnderPointer(): Mesh | undefined;
declare const grid: Parameters<typeof makeField>[2];

// ---
import {
  color,
  input,
  kit,
  mix,
  mul,
  oklab,
  patch,
  quat,
  slew,
  sum,
  toHex,
  transport,
  type Vec,
  vec,
} from '@msb235/blits';
import { createHistory } from '@weasel-js/history';
import { makeField } from './instanced';

// The parts of three's Mesh this uses, so the site needn't depend on three.
interface Mesh {
  position: { set(x: number, y: number, z: number): unknown };
  quaternion: { set(x: number, y: number, z: number, w: number): unknown };
  scale: { setScalar(s: number): unknown };
  material: Material;
}
interface Material {
  color: { setHex(hex: number): unknown };
  clone(): Material;
  dispose(): void;
}

// The subject: a mesh, where it rests, and its place in the row.
interface Part {
  mesh: Mesh;
  home: Vec<3>;
  index: number;
  material: Material;
  original: Material;
}

interface Pose {
  offset: Vec<3>;
  turn: Vec<4>;
  size: number;
  tint: number[];
}

const PART = kit<Pose>({
  offset: vec(3, sum()), // offsets add, axis by axis
  turn: quat(), // rotations compose, in the order their voices were cued
  size: mul(),
  tint: color(), // OKLab, averaged by weight
});

const bob = patch<Part, Pose>(
  2000,
  (phase) => ({ offset: [0, 0.2 * Math.sin(2 * Math.PI * phase), 0] }),
  { writes: ['offset'] },
);

const spin = patch<Part, Pose>(
  4000,
  (phase) => ({ turn: [0, Math.sin(Math.PI * phase), 0, Math.cos(Math.PI * phase)] }),
  { writes: ['turn'] },
);

const warm = oklab(0xff8a3d);
const glow = patch<Part, Pose>(0, () => ({ tint: warm }), { writes: ['tint'] });

// The tint is written to the material, so each part takes its own: one the meshes shared would
// show whichever part wrote last.
const parts: Part[] = meshes.map((mesh, index) => {
  const original = mesh.material;
  const material = original.clone();
  mesh.material = material;
  return { mesh, home: [index * 1.5, 0, 0], index, material, original };
});

// One clock for this mix and the field's in the next listing, which the debug panel can pause
// and seek as one.
export const show = transport({ history: { ms: 10_000, tape: createHistory } });

const m = mix<Part, Pose>(PART, { name: 'meshes', transport: show });
// Synced before the first cue, so the stagger plays out from now and not from when the page loaded.
show.sync(performance.now());
export const instances = makeField(show, field, grid);
m.cue({ patch: bob, loop: true, stagger: (part) => part.index * 150 });
m.cue({ patch: spin, loop: true });

// A raycast supplies the weight for every part until the next draw or pointer change.
const picked = { dirty: true, mesh: undefined as Mesh | undefined };
const pointed = input<Part>((part) => {
  if (picked.dirty) {
    picked.mesh = meshUnderPointer();
    picked.dirty = false;
  }
  return picked.mesh === part.mesh ? 1 : 0;
});
m.cue({ patch: glow, weight: slew(pointed, { riseMs: 200, fallMs: 400, from: 0 }) });

// Call after the host changes its pointer, including on leave or a change of focus.
export function pointerChanged() {
  if (stopped) return;
  picked.dirty = true;
  pointed.touch();
}

// One pose object for every part: probe writes its arrays in place, so copy them out at once.
const pose: Pose = { offset: [0, 0, 0], turn: [0, 0, 0, 1], size: 1, tint: [0, 0, 0, 0] };

let stopped = false;
function paint() {
  for (const part of parts) {
    m.probe(part, pose);
    const [x, y, z] = pose.offset;
    part.mesh.position.set(part.home[0] + x, part.home[1] + y, part.home[2] + z);
    const [qx, qy, qz, qw] = pose.turn;
    part.mesh.quaternion.set(qx, qy, qz, qw);
    part.mesh.scale.setScalar(pose.size);
    part.material.color.setHex(toHex(pose.tint, 0x8899aa));
  }
  instances.draw();
  renderer.render(scene, camera);
  picked.dirty = true;
}
function frame(now: number) {
  show.sync(now);
  paint();
  if (!stopped) id = requestAnimationFrame(frame);
}
let id = requestAnimationFrame(frame);
// A seek shows at once, even while no frame runs.
const unseek = show.onSeek(paint);

// Hidden, the page gets no frames. Rebased as it shows again, the scene picks up where it stopped.
const shown = () => document.hidden || show.rebase();
document.addEventListener('visibilitychange', shown);

// For the host to call before it disposes the scene: no frame draws the parts or the field again.
export function stop() {
  if (stopped) return;
  stopped = true;
  cancelAnimationFrame(id);
  unseek();
  document.removeEventListener('visibilitychange', shown);
  show.drop(m);
  show.drop(instances.mix);
  m.close();
  instances.mix.close();
  for (const part of parts) {
    if (part.mesh.material === part.material) part.mesh.material = part.original;
    part.material.dispose();
  }
}
