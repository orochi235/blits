import { flowOf } from '@pg/blits/flow';
import { PRESETS } from '@pg/blits/presets';
import type { Flow } from './types';

const shared = (id: string) => id === 'pose' || id.startsWith('ch:');

/** Every preset's compiled flow in one graph for judging crowded layouts. */
export function crowdedFlow(): Flow {
  const result: Flow = { nodes: [], edges: [] };
  const nodes = new Set<string>();
  const outputs = new Set<string>();
  for (const { name, comp } of PRESETS) {
    const flow = flowOf(comp);
    const idIn = (id: string) => (shared(id) ? id : `${name}/${id}`);
    for (const node of flow.nodes) {
      const id = idIn(node.id);
      if (nodes.has(id)) continue;
      // The first preset to write a shared channel supplies its node and fold stamp.
      nodes.add(id);
      result.nodes.push({ ...node, id });
    }
    for (const edge of flow.edges) {
      if (edge.from.startsWith('ch:') && edge.to === 'pose') {
        if (outputs.has(edge.from)) continue;
        outputs.add(edge.from);
      }
      result.edges.push({
        ...edge,
        id: `${name}/${edge.id}`,
        from: idIn(edge.from),
        to: idIn(edge.to),
      });
    }
  }
  return result;
}
