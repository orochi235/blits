import type { SignalFlow } from '@pg/blits/flow';
import type { Flow } from '@pg/widgets/FlowDiagram/types';

/** What the diagram draws, which is every field of a flow, so equal keys mean the same picture. */
export function flowKey(flow: Flow & Partial<Pick<SignalFlow, 'rests'>>): string {
  return JSON.stringify([flow.nodes, flow.edges, flow.boxes ?? [], [...(flow.rests ?? [])]]);
}
