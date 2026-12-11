import { color, kit, mix, mul, oklab, patch, quat, sum, transport, vec } from '@msb235/blits';
import { offer } from '@msb235/blits-panel';
import {
  AmbientLight,
  Box3,
  BoxGeometry,
  DirectionalLight,
  IcosahedronGeometry,
  InstancedMesh,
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
import { frameTime, hasFuture } from '../loop';
import { redraws } from './redraw';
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

  // Glow while the pointer is over a part: cue on enter, fade on leave.
  const ray = new Raycaster();
  const at = new Vector2();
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
    return ray.intersectObjects([...parts.map((p) => p.mesh), field], false)[0];
  };
  const partOf = (hit: ReturnType<typeof under>) => parts.find((p) => p.mesh === hit?.object);

  const glows = 'hover glow';
  const tag = (part: Part) => `glow ${part.index}`;
  // Where the pointer rests, so a part moving under it can light.
  let pointer: { x: number; y: number } | undefined;
  let focused = document.hasFocus();
  d.stops(
    m.onSeek(() => {
      canvas.classList.remove('three-over');
    }),
  );
  const hover = (edit = !hasFuture(show)) => {
    const part =
      !focused || pointer === undefined ? undefined : partOf(under(pointer.x, pointer.y));
    canvas.classList.toggle('three-over', part !== undefined);
    if (!edit) return;
    const keep = part === undefined ? undefined : m.voices(tag(part))[0];
    for (const voice of m.voices(glows))
      if (voice !== keep && voice.state !== 'fading') voice.fade();
    if (part === undefined) return;
    if (keep?.state === 'fading') keep.rise({ over: 200 });
    else if (keep === undefined)
      m.cue({
        patch: glow,
        subjects: [part],
        fade: { in: 200, out: 400 },
        name: 'glow',
        tags: [glows, tag(part)],
      });
  };
  const point = (ev: PointerEvent) => {
    if (!focused) return;
    pointer = { x: ev.clientX, y: ev.clientY };
    hover();
  };
  const leave = () => {
    pointer = undefined;
    hover(false);
    if (focused && m.voices(glows).some((v) => v.state !== 'fading'))
      m.call('leave hovered mesh', () => {
        for (const v of m.voices(glows)) if (v.state !== 'fading') v.fade();
      });
  };
  d.on(canvas, 'pointermove', point);
  d.on(canvas, 'pointerleave', leave);
  // Focus settles the scene, while the pointer alone controls hover glows.
  d.on(window, 'blur', () => {
    focused = false;
    pointer = undefined;
    hover();
  });
  d.on(window, 'focus', () => {
    focused = true;
    if (pointer !== undefined && document.elementFromPoint(pointer.x, pointer.y) !== canvas)
      pointer = undefined;
    hover();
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
  const redraw = redraws(show, () => {
    draw();
    // Render updates the projection and world matrices, including when the stage is held.
    hover(false);
  });
  d.stops(redraw.stop);
  const resize = new ResizeObserver(redraw.request);
  resize.observe(canvas);
  d.stops(() => resize.disconnect());
  d.stops(watchPixelRatio(redraw.request));
  d.frame(
    show,
    (now) => {
      show.sync(now);
      redraw.draw(now);
    },
    { settle: [m, f] },
  );
});
