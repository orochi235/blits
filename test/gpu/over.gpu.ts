import type { GpuDevice } from '../../src/gpu/webgpu.js';
import { OVER_WGSL } from '../../src/gpu/wgsl/over.js';
import * as blits from '../../src/index.js';
import { type Channel, color, oklab, toHex } from '../../src/index.js';
import { labOf, linearByte } from '../../src/values/color/oklab.js';
import { STACKED } from '../../src/values/color/stack-blends.js';
import { close, readBack, rows, test } from './harness.js';

const N = 400;
/** A seeded random number, so a failure repeats. */
let seed = 1;
const rand = () => {
  seed = (seed * 16807) % 2147483647;
  return seed / 2147483647;
};
const hex = () => Math.floor(rand() * 0xffffff);

/** A contribution of a random color at a random coverage, the shape patches give a color channel. */
function contribution(): number[] {
  const [L = 0, a = 0, b = 0] = oklab(hex());
  const cov = rand() < 0.2 ? 1 + rand() : rand();
  return [L * cov, a * cov, b * cov, cov];
}

/** `count` voices folded into the channel's rest, each at a random weight. */
function pose(ch: Channel<number[]>, count: number): number[] {
  let p = [...(ch.rest as number[])];
  for (let k = 0; k < count; k++) {
    const fold = ch.fold as unknown as (into: number[], v: number[], w: number) => number[];
    p = fold(p, contribution(), rand());
  }
  return p;
}

/** Lays each pose over its base on the GPU with OVER_WGSL; compares the bytes with toHex. */
async function agree(device: GpuDevice, ch: Channel<number[]>, body: string): Promise<void> {
  const width = (ch.rest as number[]).length;
  const poses = Array.from({ length: N }, () => pose(ch, 1 + Math.floor(rand() * 5)));
  const unders = Array.from({ length: N }, hex);
  const data = new Float32Array(N * width);
  poses.forEach((p, i) => {
    data.set(p, i * width);
  });
  const base = new Float32Array(N * 4);
  unders.forEach((u, i) => {
    base.set([(u >> 16) / 255, ((u >> 8) & 0xff) / 255, (u & 0xff) / 255, 0], i * 4);
  });
  const code = `${OVER_WGSL}
@group(0) @binding(0) var<storage, read> poses: array<f32>;
@group(0) @binding(1) var<storage, read> unders: array<vec4f>;
@group(0) @binding(2) var<storage, read_write> outs: array<vec4f>;
@compute @workgroup_size(64) fn main(@builtin(global_invocation_id) id: vec3u) {
  let i = id.x;
  if (i >= ${N}u) { return; }
  let o = i * ${width}u;
  let under = blits_decode(unders[i].xyz);
  ${body}
  outs[i] = vec4f(blits_encode(shown), 0.0);
}`;
  const mk = (bytes: number, usage: number) => device.createBuffer({ size: bytes, usage });
  const a = mk(data.byteLength, 0x80 | 0x08);
  const b = mk(base.byteLength, 0x80 | 0x08);
  const c = mk(N * 16, 0x80 | 0x04);
  device.queue.writeBuffer(a, 0, data);
  device.queue.writeBuffer(b, 0, base);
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
  pass.dispatchWorkgroups(Math.ceil(N / 64));
  pass.end();
  device.queue.submit([enc.finish()]);
  const got = await readBack(device, c, 0, N * 16);
  poses.forEach((p, i) => {
    const want = toHex(p, unders[i]);
    const bytes = [want >> 16, (want >> 8) & 0xff, want & 0xff];
    for (let k = 0; k < 3; k++) {
      const g = Math.round((got[i * 4 + k] as number) * 255);
      if (Math.abs(g - (bytes[k] as number)) > 1)
        throw new Error(
          `pose ${i} [${p.map((v) => v.toFixed(4))}] over #${unders[i]?.toString(16)}: GPU byte ${k} ${g}, toHex ${bytes[k]}`,
        );
    }
  });
}

test('blits_over_color matches toHex for color()', (d) =>
  agree(
    d,
    color(),
    'let shown = blits_over_color(vec4f(poses[o], poses[o + 1u], poses[o + 2u], poses[o + 3u]), under);',
  ));

for (const name of ['multiply', 'screen', 'add', 'lighten', 'darken'])
  test(`blits_over_free matches toHex for ${name}`, (d) =>
    agree(
      d,
      color(
        (
          (blits as unknown as Record<string, () => Channel<number>>)[name] as () => Channel<number>
        )(),
      ),
      'let shown = blits_over_free(vec4f(poses[o], poses[o + 1u], poses[o + 2u], poses[o + 3u]), under);',
    ));

const ORDERED = [
  'overlay',
  'softLight',
  'hardLight',
  'difference',
  'colorDodge',
  'colorBurn',
  'exclusion',
  'subtract',
  'divide',
  'linearBurn',
  'vividLight',
  'linearLight',
  'pinLight',
  'hardMix',
  'hue',
  'saturation',
  'colorMode',
  'luminosity',
  'darkerColor',
  'lighterColor',
];
for (const name of ORDERED)
  test(`blits_lay matches toHex for ${name}`, (d) =>
    agree(
      d,
      color(
        (
          (blits as unknown as Record<string, () => Channel<number>>)[name] as () => Channel<number>
        )(),
      ),
      `var shown = under;
  let n = u32(poses[o + 1u]);
  for (var k = 0u; k < n; k++) {
    let at = o + 2u + 4u * k;
    shown = blits_lay(poses[o], shown, vec4f(poses[at], poses[at + 1u], poses[at + 2u], poses[at + 3u]));
  }
  shown = blits_clip(shown);`,
    ));

test('hard mix gives white for every pair that adds up to 1 before packing', async (device) => {
  const pairs = [0.1, 0.2, 0.3, 0.4, 0.45, 1 / 3, 0.017, 1e-3, 1e-9]
    .flatMap((x) => [
      [x, 1 - x],
      [1 - x, x],
    ])
    .concat([
      [0.5, 0.5 - 2 ** -20],
      [0.1, 0.8999],
    ]);
  const got = await rows(device, {
    lib: OVER_WGSL,
    inputs: pairs,
    out: 1,
    call: 'outs[o] = blits_axis(-19.0, ins[b], ins[b + 1u]);',
  });
  pairs.forEach(([b = 0, s = 0], i) => {
    close(got[i] as number, b + s >= 1 ? 1 : 0, `${s} over ${b}`);
  });
});

test('hard mix keeps its binary threshold and luminosity preserves the blue gamut reentry', async (device) => {
  const code = `${OVER_WGSL}
@group(0) @binding(0) var<storage, read_write> out: array<f32>;
@compute @workgroup_size(1) fn main() {
  let near = bitcast<f32>(0x3effffffu);
  let below = bitcast<f32>(0x3efffffdu);
  out[0] = blits_axis(-19.0, 0.5, below);
  out[1] = blits_axis(-19.0, below, 0.5);
  out[2] = min(blits_axis(-19.0, 0.5, near), blits_axis(-19.0, near, 0.5));
  let white = blits_lab(vec3f(1.0));
  let layer = blits_clip(blits_linear(white.x, white.y, white.z));
  let mixed = blits_lay(-19.0, vec3f(0.0), vec4f(layer, 1.0));
  out[3] = min(mixed.x, min(mixed.y, mixed.z));
  let gray = blits_decode(vec3f(80.0 / 255.0));
  let blue = blits_encode(blits_lay(-23.0, vec3f(0.0, 0.0, 1.0), vec4f(gray, 1.0)));
  out[4] = round(blue.x * 255.0);
  out[5] = round(blue.y * 255.0);
  out[6] = round(blue.z * 255.0);
}`;
  const buffer = device.createBuffer({ size: 28, usage: 0x80 | 0x04 });
  const pipeline = await device.createComputePipelineAsync({
    layout: 'auto',
    compute: { module: device.createShaderModule({ code }), entryPoint: 'main' },
  });
  const group = device.createBindGroup({
    layout: pipeline.getBindGroupLayout(0),
    entries: [{ binding: 0, resource: { buffer } }],
  });
  const encoder = device.createCommandEncoder();
  const pass = encoder.beginComputePass();
  pass.setPipeline(pipeline);
  pass.setBindGroup(0, group);
  pass.dispatchWorkgroups(1);
  pass.end();
  device.queue.submit([encoder.finish()]);
  const got = await readBack(device, buffer, 0, 28);
  for (const [i, want] of [0, 0, 1, 1, 0, 0, 240].entries())
    close(got[i] as number, want, `case ${i}`);
  buffer.destroy();
});

const FULL = [0xff0000, 0x00ff00, 0x0000ff, 0xffff00, 0x00ffff, 0xff00ff];
const axes = (rgb: number) => [16, 8, 0].map((s) => ((rgb >> s) & 0xff) / 255);

test('a color keeps its full axes for the blend laid over it next', async (device) => {
  for (const { mode, first } of [
    { mode: 'colorMode', first: 'blits_lay(-22.0, c, vec4f(c, 1.0))' },
    { mode: 'luminosity', first: 'blits_lay(-23.0, c, vec4f(c, 1.0))' },
    { mode: 'color', first: 'blits_over_color(vec4f(blits_lab(c), 1.0), vec3f(0.0))' },
    { mode: 'color, at half', first: 'blits_over_color(vec4f(blits_lab(c) * 0.5, 0.5), c)' },
  ]) {
    const got = await rows(device, {
      lib: OVER_WGSL,
      inputs: FULL.map(axes),
      out: 3,
      call: `let c = vec3f(ins[b], ins[b + 1u], ins[b + 2u]);
        let r = blits_lay(-19.0, ${first}, vec4f(0.0, 0.0, 0.0, 1.0));
        outs[o] = r.x; outs[o + 1u] = r.y; outs[o + 2u] = r.z;`,
    });
    FULL.flatMap(axes).forEach((want, i) => {
      close(got[i] as number, want, `${mode} ${(FULL[Math.floor(i / 3)] as number).toString(16)}`);
    });
  }
});

test('black and white take no chroma for the blend laid over them next', async (device) => {
  const white = 'vec4f(1.0)';
  const black = 'vec4f(0.0, 0.0, 0.0, 1.0)';
  for (const [want, code] of [
    [0, `blits_lay(-10.0, blits_lay(-22.0, vec3f(0.0), vec4f(c, 1.0)), ${white})`],
    [0, `blits_lay(-10.0, blits_lay(-23.0, c, ${black}), ${white})`],
    [1, `blits_lay(-11.0, blits_lay(-22.0, vec3f(1.0), vec4f(c, 1.0)), ${black})`],
  ] as const) {
    const got = await rows(device, {
      lib: OVER_WGSL,
      inputs: FULL.map(axes),
      out: 3,
      call: `let c = vec3f(ins[b], ins[b + 1u], ins[b + 2u]);
        let r = ${code};
        outs[o] = r.x; outs[o + 1u] = r.y; outs[o + 2u] = r.z;`,
    });
    for (const [i, v] of Array.from(got).entries()) close(v, want, `${code} axis ${i}`);
  }
});

test('whole-color extrema compare the lightness of packed colors', async (device) => {
  const rgb = (hex: number): [number, number, number] =>
    [16, 8, 0].map((shift) => Math.fround(linearByte((hex >> shift) & 255))) as [
      number,
      number,
      number,
    ];
  const purple = rgb(0x7008fc);
  const teal = rgb(0x0a776c);
  const black = rgb(0);
  const gray = rgb(0x808080);
  const red = rgb(0xae2159);
  const green = rgb(0x486d56);
  const pairs = [
    [purple, teal],
    [teal, purple],
    [red, green],
    [green, red],
    [purple, purple],
    [black, black],
    [black, gray],
    [gray, black],
  ] as const;
  for (const mode of ['darkerColor', 'lighterColor'] as const) {
    const got = await rows(device, {
      lib: OVER_WGSL,
      inputs: pairs.map(([base, layer]) => [...base, ...layer]),
      out: 3,
      call: `let base = vec3f(ins[b], ins[b + 1u], ins[b + 2u]);
        let layer = vec3f(ins[b + 3u], ins[b + 4u], ins[b + 5u]);
        let color = blits_lay(${STACKED[mode].tag}.0, base, vec4f(layer, 1.0));
        for (var j = 0u; j < 3u; j++) { outs[o + j] = color[j]; }`,
    });
    pairs.forEach(([base, layer], i) => {
      const [b = 0] = labOf(...base);
      const [l = 0] = labOf(...layer);
      const want = (mode === 'darkerColor' ? l < b : l > b) ? layer : base;
      want.forEach((channel, j) => {
        close(got[3 * i + j] as number, channel, `${mode}, pair ${i}, channel ${j}`);
      });
    });
  }
});

test('opaque darker color preserves a positive component through divide', async (device) => {
  const got = await rows(device, {
    lib: OVER_WGSL,
    inputs: [[1, 2.8e-11]],
    out: 1,
    call: `let white = vec3f(ins[b]);
      let dark = vec4f(vec3f(ins[b + 1u]), 1.0);
      let selected = blits_lay(${STACKED.darkerColor.tag}.0, white, dark);
      outs[o] = blits_lay(${STACKED.divide.tag}.0, selected, dark).x;`,
  });
  close(got[0] as number, 1, 'dark gray divided by itself');
});

test('luminosity finds the gamut edge when blue falls short of reentry', async (device) => {
  const base = [0, 0, 0.5] as const;
  const [light = 0] = labOf(...base);
  const gray = (light + 0.00001) ** 3;
  const expected = [...base];
  STACKED.luminosity.whole?.(expected, gray, gray, gray);
  const got = await rows(device, {
    lib: OVER_WGSL,
    inputs: [[...base, gray]],
    out: 3,
    call: `let b0 = vec3f(ins[b], ins[b + 1u], ins[b + 2u]);
      let layer = vec4f(vec3f(ins[b + 3u]), 1.0);
      let result = blits_lay(${STACKED.luminosity.tag}.0, b0, layer);
      for (var a = 0u; a < 3u; a++) { outs[o + a] = result[a]; }`,
  });
  expected.forEach((v, i) => {
    close(got[i] as number, v, `luminosity channel ${i}`);
  });
});
