import { flowOf } from '@pg/blits/flow';
import { PRESETS } from '@pg/blits/presets';
import { crowdedComposition } from '@pg/widgets/FlowDiagram/crowded';
import { expect, it } from 'vitest';

it('keeps the owner fade preset’s group and ownership links in the crowded flow', () => {
  const preset = PRESETS.find((p) => p.name === 'owner fade');
  const flow = flowOf(crowdedComposition());
  expect(flow.nodes.some((node) => node.id === 'group:owner fade/band')).toBe(true);
  const children = preset?.comp.voices.filter((v) => v.owner === 'band') ?? [];
  expect(children).toHaveLength(3);
  for (const child of children) {
    expect(flow.edges).toContainEqual(
      expect.objectContaining({
        from: 'group:owner fade/band',
        to: `voice:owner fade/${child.id}`,
      }),
    );
  }
});

it('keeps the blend preset’s weight wiring in the crowded flow', () => {
  const comp = crowdedComposition();
  expect(comp.blends).toHaveProperty('blend/tone');
  const flow = flowOf(comp);
  for (const id of ['warm', 'green', 'cool']) {
    expect(flow.edges).toContainEqual(
      expect.objectContaining({
        from: expect.stringContaining('blend/tone'),
        to: `voice:blend/${id}`,
      }),
    );
  }
});
