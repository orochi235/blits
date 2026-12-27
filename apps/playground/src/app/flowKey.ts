import type { Flow } from '@pg/widgets/FlowDiagram/types';

/** What the diagram draws, which is every field of a flow, so equal keys mean the same picture. */
export function flowKey(flow: Flow): string {
  return JSON.stringify([flow.nodes, flow.edges, flow.boxes ?? []]);
}
