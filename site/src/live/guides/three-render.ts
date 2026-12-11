import type { Mix, Vec } from '@msb235/blits';
import { toHex } from '@msb235/blits';
import type {
  BoxGeometry,
  IcosahedronGeometry,
  InstancedMesh,
  Mesh,
  MeshStandardMaterial,
  PerspectiveCamera,
  Scene,
  WebGLRenderer,
} from 'three';
import { createFit } from './three-fit';

const BASE = 0x8899aa;

// Meshes as subjects: a part is a mesh, where it rests, and its place in the row.
export interface Part {
  mesh: Mesh<IcosahedronGeometry | BoxGeometry, MeshStandardMaterial>;
  home: Vec<3>;
  index: number;
}

export interface Pose {
  offset: Vec<3>;
  size: number;
  tint: number[];
}

// Instances as subjects: the indices of an InstancedMesh, read with pull.
export interface Spin {
  turn: Vec<4>;
}

export interface Dot {
  offset: Vec<3>;
  size: number;
}

interface View {
  renderer: WebGLRenderer;
  scene: Scene;
  camera: PerspectiveCamera;
  meshes: Mix<Part, Pose>;
  rotation: Mix<Part, Spin>;
  dots: Mix<number, Dot>;
  parts: readonly Part[];
  field: InstancedMesh;
  instances: readonly number[];
  grid(i: number): { x: number; z: number };
  height: number;
}

export function drawThree({
  renderer,
  scene,
  camera,
  meshes,
  rotation,
  dots,
  parts,
  field,
  instances,
  grid,
  height,
}: View): () => void {
  const canvas = renderer.domElement;
  const fit = createFit(renderer, camera, height);
  const pose: Pose = { offset: [0, 0, 0], size: 1, tint: [0, 0, 0, 0] };
  const spin: Spin = { turn: [0, 0, 0, 1] };
  const offset = new Float64Array(instances.length * 3);
  const size = new Float64Array(instances.length);
  const drawn = new Set(instances);

  return () => {
    if (!(canvas.clientWidth > 0)) return;
    for (const part of parts) {
      meshes.probe(part, pose);
      const [x, y, z] = pose.offset;
      part.mesh.position.set(part.home[0] + x, part.home[1] + y, part.home[2] + z);
      rotation.probe(part, spin);
      const [qx, qy, qz, qw] = spin.turn;
      part.mesh.quaternion.set(qx, qy, qz, qw);
      part.mesh.scale.setScalar(pose.size);
      part.mesh.material.color.setHex(toHex(pose.tint, BASE));
    }

    dots.pull(instances, { offset, size });
    const out = field.instanceMatrix.array;
    for (let slot = 0; slot < field.count; slot++) {
      if (drawn.has(slot)) continue;
      const offset = 16 * slot;
      out.fill(0, offset, offset + 16);
      out[offset + 15] = 1;
    }
    for (const [row, i] of instances.entries()) {
      const { x, z } = grid(i);
      const s = size[row] ?? 1;
      const o = i * 16;
      out.fill(0, o, o + 16);
      out[o] = out[o + 5] = out[o + 10] = s;
      out[o + 12] = x + (offset[row * 3] ?? 0);
      out[o + 13] = offset[row * 3 + 1] ?? 0;
      out[o + 14] = z + (offset[row * 3 + 2] ?? 0);
      out[o + 15] = 1;
    }
    field.instanceMatrix.needsUpdate = true;
    // The wave moves the instances, so the bounds a pick tests first move with them.
    field.computeBoundingSphere();

    fit(canvas.clientWidth, devicePixelRatio);
    renderer.render(scene, camera);
  };
}
