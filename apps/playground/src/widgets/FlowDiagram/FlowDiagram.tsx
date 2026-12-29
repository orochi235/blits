import { registerCanvasFont } from '@weasel-js/core';
import {
  DiagramView,
  type DiagramViewProps,
  diagramScene,
  isBodyEnd,
  type LayoutDirection,
  type NodeMove,
  registerOutline,
  roundRectOutline,
} from '@weasel-js/diagram';
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { edgesOf } from './edges';
import { foldOutlineFor, registerFoldOutlines } from './foldOutlines';
import { labelsOf, withBoxPortLabels } from './portLabels';
import { boxRowsOf, boxStyleOf, nodePorts, portColorOf, rowsOf, styleOf } from './style';
import type { Flow, FlowBox, FlowEnd, FlowNode, FlowPortTone } from './types';

// diagramScene sets text in sans-serif and title bars in Oswald; text paints blank in a family
// that isn't registered.
const releases = [
  registerCanvasFont('sans-serif'),
  registerCanvasFont('Oswald'),
  registerOutline('card', roundRectOutline(5)),
  ...registerFoldOutlines(registerOutline),
];
import.meta.hot?.dispose(() => {
  for (const release of releases) release();
});

export interface FlowDiagramProps {
  flow: Flow;
  width: number;
  height: number;
  direction?: LayoutDirection;
  minScale?: number;
  selected?: string | null;
  onSelect?: (id: string | null) => void;
  /** Where nodes were dragged to, by id: each stays there, out of the layout's hands. */
  positions?: ReadonlyMap<string, { x: number; y: number }>;
  /** Set to let nodes be dragged; hears each node a drag moved, by its top-left. */
  onMove?: (moves: readonly NodeMove[]) => void;
  /** Set to let a port be dragged onto another; hears the two, in the order dragged. */
  onConnect?: (from: FlowEnd, to: FlowEnd) => void;
  /** Which pairs of ports `onConnect` may hear. Default: any two distinct ports. */
  canConnect?: (from: FlowEnd, to: FlowEnd) => boolean;
  /** The tone each port of a node is drawn in, by port ID; null hides it. Default: all
   *  four, in the flow's tone. */
  portTone?: (node: string, port: string) => FlowPortTone | null;
  /** The name drawn beside each port of a node, by port ID; null draws none. Default: none. */
  portLabel?: (node: string, port: string) => string | null;
  /** Keep every node where it last stood when `flow` changes, laying out only new ones. Folding or
   *  opening a card lays them all out again, less those in `positions`. */
  hold?: boolean;
}

/** Read the actual faces. FontFaceSet.check can report a fallback ready while Oswald loads. */
const oswald = (fonts: FontFaceSet | undefined) =>
  Array.from(fonts ?? []).filter((face) => face.family === 'Oswald');

/** Waits for the diagram's baked text, without blocking the surrounding editor. */
export function FlowDiagram(props: FlowDiagramProps) {
  const fonts = typeof document === 'undefined' ? undefined : document.fonts;
  const [ready, setReady] = useState(() =>
    oswald(fonts).every((face) => face.status === 'loaded' || face.status === 'error'),
  );
  useEffect(() => {
    if (ready || fonts === undefined) return;
    let mounted = true;
    const finish = () => {
      if (mounted) setReady(true);
    };
    // A failed load leaves the canvas's fallback font available.
    void Promise.allSettled(oswald(fonts).map((face) => face.load())).then(finish);
    return () => {
      mounted = false;
    };
  }, [fonts, ready]);
  return ready ? (
    <DrawnFlowDiagram {...props} />
  ) : (
    <div aria-busy="true" style={{ width: props.width, height: props.height }} />
  );
}

function DrawnFlowDiagram({
  flow,
  width,
  height,
  direction = 'down',
  minScale = 0.75,
  selected,
  onSelect,
  positions,
  onMove,
  onConnect,
  canConnect,
  portTone,
  portLabel,
  hold = false,
}: FlowDiagramProps) {
  const stood = useRef<{
    direction: LayoutDirection;
    pins: ReadonlyMap<string, { x: number; y: number }> | undefined;
    at: ReadonlyMap<string, { x: number; y: number }>;
    collapsed: ReadonlySet<string>;
  } | null>(null);
  const [collapsed, setCollapsed] = useState<ReadonlySet<string>>(new Set());
  useLayoutEffect(() => {
    setCollapsed((was) => {
      if (was.size === 0) return was;
      const present = new Set(flow.nodes.map((node) => node.id));
      const next = new Set([...was].filter((id) => present.has(id)));
      return next.size === was.size ? was : next;
    });
  }, [flow.nodes]);
  const toggle = useCallback(
    (id: string) =>
      setCollapsed((was) => {
        const next = new Set(was);
        if (!next.delete(id)) next.add(id);
        return next;
      }),
    [],
  );
  const layout = useMemo(() => {
    const byId = new Map(flow.nodes.map((n) => [n.id, n]));
    const boxes = new Map((flow.boxes ?? []).map((b) => [b.id, b]));
    const last = stood.current;
    const released = Boolean(last?.pins?.size) && !positions?.size;
    // A node that left and came back is new, so only one drawn both times can have been folded.
    const refolded =
      last !== null &&
      flow.nodes.some((n) => last.at.has(n.id) && last.collapsed.has(n.id) !== collapsed.has(n.id));
    const previous =
      hold && last?.direction === direction && !released && !refolded ? last.at : undefined;
    let retained: Map<string, { x: number; y: number }> | undefined;
    if (previous && last?.pins && last.pins !== positions) {
      for (const id of last.pins.keys()) {
        if (positions?.has(id)) continue;
        retained ??= new Map(previous);
        retained.delete(id);
      }
    }
    const held = retained ?? previous;
    const edges = edgesOf(
      flow.edges,
      direction,
      [...byId.keys(), ...boxes.keys()],
      new Set(boxes.keys()),
    );
    const built = diagramScene(
      {
        nodes: flow.nodes.map((n) => {
          const at = positions?.get(n.id) ?? held?.get(n.id);
          const labels = portLabel && labelsOf(n.id, portLabel);
          const folded = collapsed.has(n.id);
          const ports = nodePorts(n, direction, folded);
          const outline = n.kind === 'channel' && !folded ? foldOutlineFor(n.stamp) : undefined;
          return {
            id: n.id,
            ...(outline ? { outline } : {}),
            rows: rowsOf(n, ports === undefined),
            ...(ports ? { ports } : {}),
            ...(labels ? { portLabels: labels } : {}),
            ...(at ? { at, pinned: true } : {}),
            ...(folded ? { collapsed: true } : {}),
          };
        }),
        edges: edges.specs,
        clusters: [...boxes.values()].map((b) => ({
          id: b.id,
          label: b.label,
          rows: boxRowsOf(b),
          members: b.members,
        })),
      },
      {
        outline: 'card',
        layoutOptions: { direction, order: 'barycenter', nodeGap: 40, rankGap: 56 },
        nodeStyle: (d) => styleOf(byId.get(d.id) as FlowNode),
        clusterStyle: (c) => boxStyleOf(boxes.get(c.id) as FlowBox),
        edgeStyle: edges.styleOf,
      },
    );
    const at = new Map(
      built.flatMap((x) => (x.id && byId.has(x.id) ? [[x.id, { x: x.pose.x, y: x.pose.y }]] : [])),
    );
    return { specs: portLabel ? withBoxPortLabels(built, portLabel) : built, at };
  }, [flow, direction, positions, hold, portLabel, collapsed]);
  useLayoutEffect(() => {
    stood.current = { direction, pins: positions, at: layout.at, collapsed };
  }, [direction, positions, layout, collapsed]);
  const latest = useRef(canConnect);
  useLayoutEffect(() => {
    latest.current = canConnect;
  }, [canConnect]);
  const allows = useCallback<NonNullable<DiagramViewProps['canConnect']>>(
    (a, b) =>
      !isBodyEnd(a) &&
      !isBodyEnd(b) &&
      (latest.current?.({ node: a.nodeId, port: a.id }, { node: b.nodeId, port: b.id }) ??
        (a.nodeId !== b.nodeId || a.id !== b.id)),
    [],
  );
  const portOptions = useMemo<DiagramViewProps['portOptions']>(() => {
    const tone = (p: { nodeId: string; id: string }) =>
      portTone ? portTone(p.nodeId, p.id) : 'flow';
    return {
      shape: 'circle',
      sizePx: 9,
      hitRadiusPx: 10,
      showsPort: (p) => tone(p) !== null,
      fill: (p) => ({ paint: { color: portColorOf(tone(p) ?? 'flow') } }),
    };
  }, [portTone]);
  return (
    <DiagramView
      specs={layout.specs}
      width={width}
      height={height}
      minScale={minScale}
      anchor="start"
      selection={selected}
      onSelectionChange={onSelect}
      {...(onMove ? { onMove } : {})}
      {...(onConnect
        ? {
            onConnect: (e) =>
              onConnect(
                { node: e.from, port: e.fromPort ?? '' },
                { node: e.to, port: e.toPort ?? '' },
              ),
            canConnect: allows,
            portOptions,
          }
        : {})}
      {...(!onConnect && portTone ? { ports: 'show' as const, portOptions } : {})}
      onHeaderClick={toggle}
      enableKeybindings={false}
    />
  );
}
