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
  transport,
  vec,
} from '@msb235/blits';
import { offer } from '@msb235/blits-panel';
import {
  AmbientLight,
  Box3,
  BoxGeometry,
  DirectionalLight,
  IcosahedronGeometry,
  InstancedMesh,
  type Intersection,
  Matrix4,
  Mesh,
  MeshStandardMaterial,
  PerspectiveCamera,
  Raycaster,
  Scene,
  Vector2,
  Vector3,
  WebGLRenderer,
} from 'three';
import { demo } from '../demo';
import { frameTime } from '../loop';
import { watchPixelRatio } from './three-fit';
import { type Dot, drawThree, type Part, type Pose, type Spin } from './three-render';

const HEIGHT = 360;
let pickingOwner: symbol | undefined;

const PART = kit<Pose>({
  offset: vec(3, sum()),
  size: mul(),
  tint: color(),
});

const ROTATION = kit<Spin>({ turn: quat() });

const bob = patch<Part, Pose>(
  2000,
  (phase) => ({ offset: [0, 0.2 * Math.sin(2 * Math.PI * phase), 0] }),
  { writes: ['offset'] },
);

const spin = patch<Part, Spin>(
  4000,
  (phase) => ({ turn: [0, Math.sin(Math.PI * phase), 0, Math.cos(Math.PI * phase)] }),
  { writes: ['turn'] },
);

const warm = oklab(0xff8a3d);
const glow = patch<Part, Pose>(0, () => ({ tint: warm }), { writes: ['tint'] });

const DOT = kit<Dot>({ offset: vec(3, sum()), size: mul() });

const wave = patch<number, Dot>(
  1800,
  (phase) => ({ offset: [0, 0.3 * Math.sin(2 * Math.PI * phase), 0] }),
  { writes: ['offset'] },
);

const COLS = 28;
const ROWS = 10;
const GAP = 0.36;
const grid = (i: number) => ({ x: (i % COLS) * GAP, z: Math.floor(i / COLS) * GAP });

export default demo((d) => {
  const { root } = d;
  const canvas = document.createElement('canvas');
  canvas.className = 'three-scene';
  // Made before the canvas goes in, so a browser that refuses WebGL leaves nothing behind.
  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true });
  root.append(canvas);
  const scene = new Scene();
  const camera = new PerspectiveCamera(40, 2, 0.1, 50);
  camera.position.set(0, 2.8, 6.2);
  camera.lookAt(0, 0.2, 0);
  const sun = new DirectionalLight(0xffffff, 2.4);
  sun.position.set(3, 6, 4);
  scene.add(new AmbientLight(0xffffff, 0.9), sun);

  const shapes = [new IcosahedronGeometry(0.5, 0), new BoxGeometry(0.75, 0.75, 0.75)];
  const parts: Part[] = Array.from({ length: 6 }, (_, index) => {
    const geometry = shapes[index % 2] as IcosahedronGeometry | BoxGeometry;
    const mesh = new Mesh(geometry, new MeshStandardMaterial({ flatShading: true }));
    scene.add(mesh);
    return { mesh, home: [(index - 2.5) * 1.5, 1, 1.2], index };
  });

  const dotGeometry = new BoxGeometry(0.22, 0.22, 0.22);
  const dotMaterial = new MeshStandardMaterial({ color: 0x5f8fb8 });
  const field = new InstancedMesh(dotGeometry, dotMaterial, COLS * ROWS);
  field.position.set((-(COLS - 1) * GAP) / 2, -0.7, -(ROWS - 1) * GAP + 0.4);
  scene.add(field);
  d.stops(() => {
    for (const g of [...shapes, dotGeometry]) g.dispose();
    for (const p of parts) p.mesh.material.dispose();
    dotMaterial.dispose();
    field.dispose();
    renderer.dispose();
    renderer.forceContextLoss();
    canvas.remove();
  });

  // Both mixes keep time on one transport, which the debug panel can pause and seek.
  const show = transport({ history: { ...d.history(), every: 250 } });

  const m = mix<Part, Pose>(PART, d.options('meshes', { transport: show }));
  // Settle the bob and field without crossfading a full rotation through the shorter arc.
  const rotation = mix<Part, Spin>(ROTATION, d.options('mesh spin', { transport: show }));
  const instances = Array.from({ length: field.count }, (_, i) => i);
  const f = mix<number, Dot>(DOT, d.options('field', { transport: show }));
  d.closes(m, rotation, f);
  show.sync(frameTime());
  m.cue({ patch: bob, loop: true, stagger: (part) => part.index * 150, name: 'bob' });
  rotation.cue({ patch: spin, loop: true, name: 'spin' });
  f.cue({ patch: wave, loop: true, stagger: (i) => (grid(i).x + grid(i).z) * 60, name: 'wave' });

  // One hit test supplies all part weights for the last drawn scene.
  const ray = new Raycaster();
  const at = new Vector2();
  const pickable = [...parts.map((p) => p.mesh), field];
  const hits: Intersection[] = [];
  const under = (x: number, y: number) => {
    const box = canvas.getBoundingClientRect();
    if (
      box.width <= 0 ||
      box.height <= 0 ||
      x < box.left ||
      x > box.right ||
      y < box.top ||
      y > box.bottom
    )
      return undefined;
    at.set(((x - box.left) / box.width) * 2 - 1, -((y - box.top) / box.height) * 2 + 1);
    ray.setFromCamera(at, camera);
    hits.length = 0;
    return ray.intersectObjects(pickable, false, hits)[0];
  };
  const partOf = (hit: ReturnType<typeof under>) => parts.find((p) => p.mesh === hit?.object);

  let pointer: { x: number; y: number } | undefined;
  let focused = document.hasFocus();
  const pick = { dirty: true, part: undefined as Part | undefined };
  const hovered = input<Part>((part) => {
    if (pick.dirty) {
      pick.part =
        focused && pointer !== undefined ? partOf(under(pointer.x, pointer.y)) : undefined;
      pick.dirty = false;
    }
    return part === pick.part ? 1 : 0;
  });
  m.cue({
    patch: glow,
    name: 'glow',
    weight: slew(hovered, { riseMs: 200, fallMs: 400, from: 0 }),
  });
  const pointerChanged = () => {
    pick.dirty = true;
    hovered.touch();
  };
  d.on(canvas, 'pointermove', (ev) => {
    pointer = { x: ev.clientX, y: ev.clientY };
    pointerChanged();
  });
  d.on(canvas, 'pointerleave', () => {
    pointer = undefined;
    pointerChanged();
  });
  d.on(window, 'blur', () => {
    focused = false;
    pointerChanged();
  });
  d.on(window, 'focus', () => {
    focused = true;
    if (pointer !== undefined && document.elementFromPoint(pointer.x, pointer.y) !== canvas)
      pointer = undefined;
    pointerChanged();
  });

  // Lets the debug panel's pick find a part, or an instance by its index, under the pointer.
  const matrix = new Matrix4();
  const corner = new Vector3();
  const screenBox = (box: Box3) => {
    const rect = canvas.getBoundingClientRect();
    let [left, top, right, bottom] = [Infinity, Infinity, -Infinity, -Infinity];
    for (let c = 0; c < 8; c++) {
      corner
        .set(
          c & 1 ? box.max.x : box.min.x,
          c & 2 ? box.max.y : box.min.y,
          c & 4 ? box.max.z : box.min.z,
        )
        .project(camera);
      const x = rect.left + ((corner.x + 1) / 2) * rect.width;
      const y = rect.top + ((1 - corner.y) / 2) * rect.height;
      [left, top, right, bottom] = [
        Math.min(left, x),
        Math.min(top, y),
        Math.max(right, x),
        Math.max(bottom, y),
      ];
    }
    return new DOMRect(left, top, right - left, bottom - top);
  };
  const owner = Symbol();
  pickingOwner = owner;
  offer({
    pick: (x, y) => {
      const hit = under(x, y);
      return hit?.object === field ? hit.instanceId : partOf(hit);
    },
    outline: (subject) => {
      if (typeof subject === 'number') {
        field.getMatrixAt(subject, matrix);
        dotGeometry.computeBoundingBox();
        const box = (dotGeometry.boundingBox as Box3).clone().applyMatrix4(matrix);
        return screenBox(box.applyMatrix4(field.matrixWorld));
      }
      const part = parts.find((p) => p === subject);
      return part === undefined ? undefined : screenBox(new Box3().setFromObject(part.mesh));
    },
  });
  d.stops(() => {
    if (pickingOwner !== owner) return;
    pickingOwner = undefined;
    offer({});
  });

  const draw = drawThree({
    renderer,
    scene,
    camera,
    meshes: m,
    rotation,
    dots: f,
    parts,
    field,
    instances,
    grid,
    height: HEIGHT,
  });
  const resize = new ResizeObserver(d.repaint);
  resize.observe(canvas);
  d.stops(() => resize.disconnect());
  d.stops(watchPixelRatio(d.repaint));
  d.frame(
    show,
    (now) => show.sync(now),
    () => {
      draw();
      pick.dirty = true;
    },
    { settle: [m, f] },
  );
});
