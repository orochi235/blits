import { flowOf } from '@pg/blits/flow';
import { PRESETS } from '@pg/blits/presets';
import { crowdedFlow } from '@pg/widgets/FlowDiagram/crowded';
import { expect, it } from 'vitest';

it('keeps the owner fade preset’s group and ownership links in the crowded flow', () => {
  const preset = PRESETS.find((p) => p.name === 'owner fade');
  const flow = crowdedFlow();
  expect(flow.edges).toContainEqual(
    expect.objectContaining({
      from: 'owner fade/group:band',
      to: 'owner fade/step:group:band:weight',
    }),
  );
  const children = preset?.comp.voices.filter((v) => v.owner === 'band') ?? [];
  expect(children).toHaveLength(3);
  for (const child of children) {
    expect(flow.edges).toContainEqual(
      expect.objectContaining({
        from: 'owner fade/step:group:band:weight',
        to: `owner fade/voice:${child.id}`,
      }),
    );
  }
});

it('keeps the blend preset’s selector wiring in the crowded flow', () => {
  const flow = crowdedFlow();
  for (const id of ['warm', 'green', 'cool']) {
    expect(flow.edges).toContainEqual(
      expect.objectContaining({
        from: 'blend/expr:blend:tone:weight',
        to: `blend/step:voice:${id}:blend`,
        port: 'selector',
      }),
    );
  }
});

it('merges complete preset graphs with unique IDs and valid endpoints', () => {
  const flow = crowdedFlow();
  const nodes = new Set(flow.nodes.map((node) => node.id));
  expect(nodes.size).toBe(flow.nodes.length);
  expect(new Set(flow.edges.map((edge) => edge.id)).size).toBe(flow.edges.length);
  for (const edge of flow.edges) {
    expect(nodes.has(edge.from)).toBe(true);
    expect(nodes.has(edge.to)).toBe(true);
  }
  for (const { name, comp } of PRESETS) {
    for (const voice of comp.voices) expect(nodes.has(`${name}/voice:${voice.id}`)).toBe(true);
    for (const edge of flowOf(comp).edges) {
      if (edge.from.startsWith('ch:') && edge.to === 'pose') continue;
      expect(flow.edges.some((merged) => merged.id === `${name}/${edge.id}`)).toBe(true);
    }
  }
});
