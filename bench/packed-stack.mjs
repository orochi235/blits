// Run after building each revision with npm run build, using the same bench script for both.
import { performance } from 'node:perf_hooks';
import { color, difference, kit, mix, oklab, sum, tween, vec } from '../dist/index.js';

const frames = Number(process.env.FRAMES ?? 1000);
const subjects = Array.from({ length: Number(process.env.SUBJECTS ?? 1000) }, (_, id) => ({ id }));
const member = color(difference({ layers: 2 }));
const layer = (rgb) => member.scale(oklab(rgb), 1);
const start = member.merge(layer(0), layer(0xffffff));
const end = member.merge(layer(0xffffff), layer(0xffffff));
const scene = kit({ value: vec([member, sum()]) });
const warmup = 200;

for (const lanes of [false, true]) {
  for (const held of [false, true]) {
    const m = mix(scene, { lanes });
    m.cue({
      patch: tween('value', {
        from: [...start, 0],
        to: [...(held ? start : end), 1],
        ease: 'linear',
        ms: (warmup + frames) * 16,
      }),
      subjects,
    });
    const frame = (i) => {
      m.sync(i * 16);
      for (const subject of subjects) m.probe(subject);
    };
    for (let i = 0; i < warmup; i++) frame(i);
    const before = performance.now();
    for (let i = warmup; i < warmup + frames; i++) frame(i);
    const ms = (performance.now() - before) / frames;
    console.log(`lanes=${lanes} held=${held} ${ms.toFixed(3)} ms/frame`);
  }
}
