// @vitest-environment happy-dom
import { patch, watched } from '@msb235/blits';
import {
  type Camera,
  type Mesh,
  MeshStandardMaterial,
  Raycaster,
  type Scene,
  Vector3,
} from 'three';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { fakeClock } from '../test-clock';
import run from './three';

vi.mock('three', async (load) => ({
  ...(await load<typeof import('three')>()),
  WebGLRenderer: class {
    constructor(readonly options: { canvas: HTMLCanvasElement }) {}
    get domElement() {
      return this.options.canvas;
    }
    setSize() {}
    setPixelRatio() {}
    render(scene: Scene, camera: Camera) {
      scene.updateMatrixWorld();
      camera.updateMatrixWorld();
    }
    dispose() {}
    forceContextLoss() {}
  },
}));

let undo: () => void;
let stop: () => void;
let root: HTMLElement;
let canvas: HTMLCanvasElement;
const BASE = 0x8899aa;
let hit: Mesh | undefined;
let sees: (mesh: Mesh) => boolean;
const move = () =>
  canvas.dispatchEvent(new PointerEvent('pointermove', { clientX: 40, clientY: 40 }));
const advance = (ms: number) => vi.advanceTimersByTime(ms);

beforeEach(() => {
  undo = fakeClock();
  hit = undefined;
  sees = () => true;
  vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(400);
  vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue(
    new DOMRect(0, 0, 400, 360),
  );
  vi.spyOn(Raycaster.prototype, 'intersectObjects').mockImplementation((objects, _, hits = []) => {
    const first = objects[0] as Mesh;
    hit = first;
    if (sees(first)) hits.push({ object: first, distance: 1, point: new Vector3() });
    return hits;
  });
  root = document.body.appendChild(document.createElement('div'));
  stop = run(root);
  canvas = root.querySelector('canvas') as HTMLCanvasElement;
  vi.spyOn(document, 'elementFromPoint').mockReturnValue(canvas);
  advance(160);
});

afterEach(() => {
  stop();
  root.remove();
  undo();
});

const color = () => {
  if (!(hit?.material instanceof MeshStandardMaterial)) throw new Error('missing picked mesh');
  return hit.material.color.getHex();
};

it('clears glow when a bobbing mesh moves away from a still pointer', () => {
  sees = (mesh) => (mesh.matrixWorld.elements[13] ?? 0) > 1.05;
  move();
  advance(240);
  expect(color()).not.toBe(BASE);
  advance(1050);
  expect(color()).toBe(BASE);
});

it('restores glow under a stationary pointer on focus and clears it on a blurred leave', () => {
  move();
  advance(300);
  expect(color()).not.toBe(BASE);
  window.dispatchEvent(new Event('blur'));
  advance(500);
  window.dispatchEvent(new Event('focus'));
  advance(600);
  expect(color()).not.toBe(BASE);
  window.dispatchEvent(new Event('blur'));
  canvas.dispatchEvent(new PointerEvent('pointerleave'));
  window.dispatchEvent(new Event('focus'));
  advance(600);
  expect(color()).toBe(BASE);
});

it('keeps the recorded future when the live pointer leaves after a rewind', () => {
  move();
  advance(300);
  const entry = watched()
    .entries()
    .find((candidate) => candidate.name === 'meshes');
  if (!entry) throw new Error('missing meshes mix');
  const before = entry.mix.now;
  advance(200);
  entry.mix.cue({ patch: patch(0, () => ({}), { writes: [] }) });
  advance(100);
  const hold = entry.hold();
  hold.seek(before);
  hold.free();
  const tape = entry.mix.tape;
  const depth = tape?.depthAt(Infinity);
  expect(depth).toBeGreaterThan(tape?.undoDepth() ?? 0);
  canvas.dispatchEvent(new PointerEvent('pointerleave'));
  expect(tape?.depthAt(Infinity)).toBe(depth);
});
