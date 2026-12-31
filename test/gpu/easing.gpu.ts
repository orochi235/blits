import { EASING_WGSL } from '../../src/gpu/wgsl/easing.js';
import type { Easing } from '../../src/index.js';
import {
  CURVES,
  type Curve,
  curve,
  curveData,
  named,
} from '../../src/values/motion/easing/easing.js';
import { penner } from '../../src/values/motion/easing/penner.js';
import { close, closeNear, nudge, readBack, rows, test } from './harness.js';

const US = [
  ...Array.from({ length: 1025 }, (_, i) => i / 1024),
  // The edges of `steps(22)`, some of whose products with 22 round below the step.
  ...Array.from({ length: 23 }, (_, i) => i / 22),
  // Just short of 5/11, whose product with 11 rounds up to the step.
  0.45454543828964233,
  0,
  1,
  -0.1,
  1.1,
  1e-8,
  1e-7,
].map(Math.fround);

type Case = { name: string; easing: Easing; branchy: boolean };
const CASES: Case[] = [
  // Every easing with a name, read from the CPU's tables. Penner's have both kinds of fit.
  ...[...Object.keys(named), ...Object.keys(penner)].map((name) => ({
    name,
    easing: name as Easing,
    branchy: Object.hasOwn(penner, name),
  })),
  {
    name: 'bezier(0.3, -0.5, 0.7, 1.6)',
    easing: { bezier: [0.3, -0.5, 0.7, 1.6] },
    branchy: false,
  },
  { name: 'bezier(0, 0.9, 0.2, 1)', easing: { bezier: [0, 0.9, 0.2, 1] }, branchy: false },
  { name: 'bezier(0, 1, 0, 1)', easing: { bezier: [0, 1, 0, 1] }, branchy: false },
  ...[1, 4, 7, 11, 22].flatMap((n) =>
    (['start', 'end'] as const).map((jump) => ({
      name: `steps(${n}, ${jump})`,
      easing: { steps: n, jump } as Easing,
      branchy: true,
    })),
  ),
  { name: 'steps(3, none)', easing: { steps: 3, jump: 'none' }, branchy: true },
  { name: 'steps(3, both)', easing: { steps: 3, jump: 'both' }, branchy: true },
  { name: 'linear(0, 0.25, 1)', easing: { linear: [0, 0.25, 1] }, branchy: false },
  {
    name: 'linear(0, 0.5 60%, 0.25 40%, 1)',
    easing: { linear: [0, [0.5, 0.6], [0.25, 0.4], 1] },
    branchy: true,
  },
  {
    name: 'linear(0 20%, 1 80%)',
    easing: {
      linear: [
        [0, 0.2],
        [1, 0.8],
      ],
    },
    branchy: false,
  },
  {
    name: 'linear(0 25%, 0.5 25%, 1)',
    easing: { linear: [[0, 0.25], [0.5, 0.25], 1] },
    branchy: true,
  },
];

test('blits_ease matches the TS curves', async (device) => {
  const curves: Curve[] = CASES.map((c) => curve(c.easing));
  // A linear curve's points follow its head, so each case starts where the one before ended.
  const starts: number[] = [];
  const flat: number[] = [];
  for (const c of curves) {
    starts.push(flat.length);
    flat.push(...(curveData(c) as readonly number[]));
  }
  const kinds = new Set(starts.map((at) => flat[at]));
  for (const [kind, at] of Object.entries(CURVES))
    if (!kinds.has(at)) throw new Error(`no ${kind} curve is compared`);
  const values = Float32Array.from(flat);
  const us = new Float32Array(US);
  const total = CASES.length * US.length;
  const code = `${
    /* wgsl */ `
@group(0) @binding(0) var<storage, read> values: array<f32>;
@group(0) @binding(1) var<storage, read> us: array<f32>;
@group(0) @binding(2) var<storage, read_write> outs: array<f32>;
`
  }${EASING_WGSL}
var<private> starts: array<u32, ${starts.length}> = array<u32, ${starts.length}>(${starts.map((s) => `${s}u`).join(', ')});
@compute @workgroup_size(64) fn main(@builtin(global_invocation_id) id: vec3u) {
  let i = id.x;
  if (i >= ${total}u) { return; }
  let k = i / ${US.length}u;
  outs[i] = blits_ease(starts[k], us[i % ${US.length}u]);
}`;
  const mk = (bytes: number, usage: number) => device.createBuffer({ size: bytes, usage });
  const a = mk(values.byteLength, 0x80 | 0x08);
  const b = mk(us.byteLength, 0x80 | 0x08);
  const c = mk(total * 4, 0x80 | 0x04);
  device.queue.writeBuffer(a, 0, values);
  device.queue.writeBuffer(b, 0, us);
  const pipeline = await device.createComputePipelineAsync({
    layout: 'auto',
    compute: { module: device.createShaderModule({ code }), entryPoint: 'main' },
  });
  const group = device.createBindGroup({
    layout: pipeline.getBindGroupLayout(0),
    entries: [a, b, c].map((buffer, binding) => ({ binding, resource: { buffer } })),
  });
  const enc = device.createCommandEncoder();
  const pass = enc.beginComputePass();
  pass.setPipeline(pipeline);
  pass.setBindGroup(0, group);
  pass.dispatchWorkgroups(Math.ceil(total / 64));
  pass.end();
  device.queue.submit([enc.finish()]);
  const got = await readBack(device, c, 0, total * 4);
  CASES.forEach((cs, k) => {
    const cpu = curves[k] as Curve;
    US.forEach((u, j) => {
      const g = got[k * US.length + j] as number;
      const what = `${cs.name} at u=${u}`;
      if (cs.branchy) closeNear(g, cpu, u, what);
      else close(g, cpu(u), what);
    });
  });
});

/** Curves whose x stands still, or nearly, at `at`, where a rounded sum of large terms would lose u. */
const FLAT: { bezier: readonly [number, number, number, number]; at: number }[] = [
  { bezier: [1, 1 / 3, 0, 2 / 3], at: 0.5 },
  { bezier: [1, 0, 0, 1], at: 0.5 },
  { bezier: [1, -1, 0, 2], at: 0.5 },
  { bezier: [1 - 2 ** -14, 1 / 3, 2 ** -16, 2 / 3], at: 0.5 },
  { bezier: [0, 1, 0, 1], at: 0 },
  { bezier: [2 ** -12, 0.5, 0, 1], at: 0 },
  { bezier: [1, 0, 1, 0], at: 1 },
  { bezier: [1, 0, 1 - 2 ** -12, 0.5], at: 1 },
];

test('a bezier flat somewhere is solved to the f32 progress it is given', async (device) => {
  const inputs = FLAT.flatMap(({ bezier, at }) =>
    [-1, 1].flatMap((way) => {
      const us: number[] = [];
      for (let k = 1; k < 2 ** 23; k = Math.ceil(k * 1.7)) {
        const u = Math.fround(at + way * k * 2 ** -25);
        if (u > 0 && u < 1) us.push(u);
      }
      return us.map((u) => [...bezier.map(Math.fround), u]);
    }),
  );
  inputs.push([1, 1 / 3, 0, 2 / 3, nudge(0.5, -1)].map(Math.fround));
  const got = await rows(device, {
    lib: EASING_WGSL,
    values: inputs.flatMap((v) => [CURVES.bezier, ...v.slice(0, 4)]),
    inputs,
    out: 1,
    call: 'outs[o] = blits_bezier(5u * i, ins[b + 4u], 0.0, 0u);',
  });
  inputs.forEach(([x1 = 0, y1 = 0, x2 = 0, y2 = 0, u = 0], i) => {
    closeNear(
      got[i] as number,
      curve({ bezier: [x1, y1, x2, y2] }),
      u,
      `bezier(${[x1, y1, x2, y2]}) at u=${u}`,
    );
  });
});
