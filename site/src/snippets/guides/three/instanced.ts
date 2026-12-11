import type { Transport } from '@msb235/blits';

// The parts of three's InstancedMesh this uses: a 4×4 column-major matrix per instance.
interface InstancedMesh {
  count: number;
  instanceMatrix: { array: Float32Array; needsUpdate: boolean };
  computeBoundingSphere(): void;
}
declare const field: InstancedMesh;
declare const grid: (i: number) => { x: number; z: number };
// The transport the previous listing makes.
declare const show: Transport;

// ---
import { kit, mix, mul, patch, sum, type Vec, vec } from '@msb235/blits';

interface Pose {
  offset: Vec<3>;
  size: number;
}

const DOT = kit<Pose>({ offset: vec(3, sum()), size: mul() });

const wave = patch<number, Pose>(
  1800,
  (phase) => ({ offset: [0, 0.3 * Math.sin(2 * Math.PI * phase), 0] }),
  { writes: ['offset'] },
);

const f = mix<number, Pose>(DOT, { name: 'field', transport: show });
f.cue({ patch: wave, loop: true, stagger: (i) => (grid(i).x + grid(i).z) * 60 });

// The subjects are instance indices. Numbers are their own keys.
let instances: number[] = [];
// One column per channel: three numbers per instance for offset, one for size.
let offset = new Float64Array(0);
let size = new Float64Array(0);

// Called from the meshes' frame once `show.sync` has run: one loop syncs and draws both.
export function drawField() {
  // Built again only when the field's count changes, as when it shows more of its capacity.
  if (instances.length !== field.count) {
    instances = Array.from({ length: field.count }, (_, i) => i);
    offset = new Float64Array(field.count * 3);
    size = new Float64Array(field.count);
  }
  // The same array, in the same order, every frame: the mix skips looking subjects up again.
  f.pull(instances, { offset, size });
  const out = field.instanceMatrix.array;
  for (const i of instances) {
    const { x, z } = grid(i);
    const s = size[i] ?? 1;
    const o = i * 16;
    out.fill(0, o, o + 16);
    out[o] = out[o + 5] = out[o + 10] = s;
    out[o + 12] = x + (offset[i * 3] ?? 0);
    out[o + 13] = offset[i * 3 + 1] ?? 0;
    out[o + 14] = z + (offset[i * 3 + 2] ?? 0);
    out[o + 15] = 1;
  }
  field.instanceMatrix.needsUpdate = true;
  // three culls by bounds it worked out once; the wave moves instances past them.
  field.computeBoundingSphere();
}

// Called from the meshes' `stop()`: the field's mix closes with theirs.
export function stopField() {
  f.close();
}
