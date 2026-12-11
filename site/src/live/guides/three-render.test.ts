import { color, kit, mix, mul, patch, quat, sum, vec } from '@msb235/blits';
import {
  BoxGeometry,
  InstancedMesh,
  MeshStandardMaterial,
  PerspectiveCamera,
  Scene,
  type WebGLRenderer,
} from 'three';
import { expect, it, vi } from 'vitest';
import { type Dot, drawThree, type Part, type Pose, type Spin } from './three-render';

it.each([[3], [3, 1]])('writes packed pose rows to their instance IDs (%j)', (...instances) => {
  const field = new InstancedMesh(new BoxGeometry(), new MeshStandardMaterial(), 4);
  const dots = mix<number, Dot>(kit<Dot>({ offset: vec(3, sum()), size: mul() }), {
    name: 'field',
  });
  const meshes = mix<Part, Pose>(kit<Pose>({ offset: vec(3, sum()), size: mul(), tint: color() }), {
    name: 'meshes',
  });
  const rotation = mix<Part, Spin>(kit({ turn: quat() }), { name: 'rotation' });
  const renderer = {
    domElement: { clientWidth: 300 },
    setPixelRatio() {},
    setSize() {},
    render() {},
  } as unknown as WebGLRenderer;
  vi.stubGlobal('devicePixelRatio', 1);
  try {
    dots.sync(0);
    dots.cue({
      patch: patch<number, Dot>(0, (_p, i) => ({ offset: [i * 10, i, -i], size: i + 1 }), {
        writes: ['offset', 'size'],
      }),
    });
    drawThree({
      renderer,
      scene: new Scene(),
      camera: new PerspectiveCamera(),
      parts: [],
      meshes,
      rotation,
      dots,
      field,
      instances,
      grid: (i) => ({ x: i, z: i * 2 }),
      height: 360,
    })();
    for (const i of instances) {
      const matrix = field.instanceMatrix.array.slice(i * 16, (i + 1) * 16);
      expect(matrix[0]).toBe(i + 1);
      expect(Array.from(matrix.slice(12, 15))).toEqual([i * 11, i, i]);
    }
  } finally {
    vi.unstubAllGlobals();
    dots.close();
    meshes.close();
    rotation.close();
    field.geometry.dispose();
    field.material.dispose();
    field.dispose();
  }
});
