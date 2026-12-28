import { kit, mix, mul, patch, sum, type Transport, type Vec, vec } from '@msb235/blits';

// The parts of three's InstancedMesh this uses: a 4×4 column-major matrix per instance.
export interface InstancedMesh {
  count: number;
  instanceMatrix: {
    array: { [i: number]: number; fill(value: number, start?: number, end?: number): unknown };
    needsUpdate: boolean;
  };
  computeBoundingSphere(): void;
}

interface Pose {
  offset: Vec<3>;
  size: number;
}

const DOT = kit<Pose>({ offset: vec(3, sum()), size: mul() });

export function makeField(
  show: Transport,
  field: InstancedMesh,
  grid: (i: number) => { x: number; z: number },
) {
  const f = mix<number, Pose>(DOT, { name: 'field', transport: show });
  // A ripple across the grid, a thirtieth of a pass later per unit. The patch asks `grid` as it
  // draws, so the wave follows a field laid out again. A mix keeps the first `stagger` a voice gives
  // each subject, and would keep the old layout with it. At rate 0 the clock stands still and the mix
  // reuses what it read, so there the host calls `mix.touch()` once it has laid the field out again.
  const wave = patch<number, Pose>(
    1800,
    (phase, i) => {
      const { x, z } = grid(i);
      return { offset: [0, 0.3 * Math.sin(2 * Math.PI * (phase - (x + z) / 30)), 0] };
    },
    { writes: ['offset'] },
  );
  f.cue({ patch: wave, loop: true });

  // The subjects are instance indices. Numbers are their own keys.
  let instances: number[] = [];
  // One column per channel: three numbers per instance for offset, one for size.
  let offset = new Float64Array(0);
  let size = new Float64Array(0);

  // Called from the meshes' `paint`, after each `show.sync` and each seek: one loop draws both.
  function draw() {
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

  return { mix: f, draw };
}
