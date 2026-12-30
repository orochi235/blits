import type { DataEdge, EdgeStyle, LayoutDirection } from '@weasel-js/diagram';
import { edgeStyleOf, inputPortId } from './style';
import type { FlowEdge } from './types';

/** Where a flow edge leaves and meets its nodes: what a node acts on runs along the flow's axis, in
 *  at the near side and out at the far one; a parameter comes in across it. */
const AXIS: Record<LayoutDirection, { out: string; in: string; param: string }> = {
  down: { out: 's', in: 'n', param: 'w' },
  up: { out: 'n', in: 's', param: 'w' },
  right: { out: 'e', in: 'w', param: 'n' },
  left: { out: 'w', in: 'e', param: 'n' },
};
const portsOf = (direction: LayoutDirection, e: FlowEdge, boxes: ReadonlySet<string>) => {
  const a = AXIS[direction];
  const toPort =
    e.param && boxes.has(e.to)
      ? 'n'
      : e.port !== undefined
        ? inputPortId(e.port)
        : e.param
          ? a.param
          : e.timing
            ? undefined
            : a.in;
  return {
    ...(e.timing ? {} : { fromPort: a.out }),
    ...(toPort === undefined ? {} : { toPort }),
  };
};

function edgePrefix(ids: readonly string[]): string {
  let prefix = 'edge:';
  while (ids.some((id) => id.startsWith(prefix))) prefix = `edge:${prefix}`;
  return prefix;
}

/** The scene's edges for a flow's, and each one's style, found by the edge's own id. */
export function edgesOf(
  edges: readonly FlowEdge[],
  direction: LayoutDirection,
  participantIds: readonly string[] = [],
  boxes: ReadonlySet<string> = new Set(),
) {
  const prefix = edgePrefix(participantIds);
  const idOf = (edge: FlowEdge) => prefix + edge.id.replaceAll('%', '%25').replaceAll('/', '%2F');
  const byId = new Map(edges.map((e) => [idOf(e), e]));
  return {
    specs: edges.map(
      (e): DataEdge => ({
        id: idOf(e),
        from: e.from,
        to: e.to,
        ...portsOf(direction, e, boxes),
        ...(e.label ? { label: e.label } : {}),
      }),
    ),
    styleOf: (e: DataEdge): EdgeStyle => edgeStyleOf((e.id && byId.get(e.id)) || {}),
  };
}
