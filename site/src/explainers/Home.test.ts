import type { ReactElement } from 'react';
import { expect, it } from 'vitest';
import Home from './Home';
import { CYCLE, followLogo, SHADE, TURNS } from './hues';
import type { ExplainerProps } from './kit/Explainer';

type Swatch = { i: number };
type Config = Record<string, boolean>;

const { props } = Home() as ReactElement<ExplainerProps<Swatch, object, Config>>;
const config = { pulse: true, wave: true, tint: true };
/** The Tint voice's spec, as one reading of the scene's voices has it. */
const tintOf = (scene: ReturnType<typeof props.scene>) => {
  const spec = scene.voices(config).find((v) => v.name === 'Tint')?.spec;
  if (spec === undefined) throw new Error('Home has no Tint voice');
  return spec;
};

it('sweeps every one of the hue changes across the swatches', () => {
  const scene = props.scene(config);
  const { patch } = tintOf(scene);
  const swatches = scene.subjects(config);
  TURNS.forEach((_, change) => {
    let most = 0;
    for (let t = 0; t < SHADE; t += 50) {
      const phase = (change * SHADE + t) / CYCLE;
      const colors = swatches.map((s) => JSON.stringify(patch.at(phase, s, {} as never)));
      most = Math.max(most, new Set(colors).size);
    }
    expect(most, `change ${change}`).toBeGreaterThan(2);
  });
});

it('starts Tint at one place in the pass for the player and the preview of its tracks', () => {
  let at = 1000;
  const unfollow = followLogo(() => at);
  try {
    const scene = props.scene(config);
    const first = tintOf(scene).seek;
    at = 9000;
    expect(first).toBe(1000);
    expect(tintOf(scene).seek).toBe(first);
  } finally {
    unfollow();
  }
});
