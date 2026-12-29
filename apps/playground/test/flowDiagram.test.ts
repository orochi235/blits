// @vitest-environment happy-dom
import { FlowDiagram, type FlowDiagramProps } from '@pg/widgets/FlowDiagram/FlowDiagram';
import { Controls } from '@pg/widgets/FlowDiagram/FlowDiagram.stories';
import { registerFoldOutlines } from '@pg/widgets/FlowDiagram/foldOutlines';
import { portColorOf } from '@pg/widgets/FlowDiagram/style';
import {
  type DiagramViewProps,
  diagramNodeOf,
  type OutlineDef,
  type Port,
} from '@weasel-js/diagram';
import { act, createElement, Suspense, startTransition, useLayoutEffect } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const { shown, rendered } = vi.hoisted(() => ({ shown: vi.fn(), rendered: vi.fn() }));
vi.mock('@weasel-js/diagram', async (load) => ({
  ...(await load<typeof import('@weasel-js/diagram')>()),
  DiagramView(props: DiagramViewProps) {
    rendered(props);
    useLayoutEffect(() => {
      shown(props);
    }, [props]);
    return null;
  },
}));

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const flow: FlowDiagramProps['flow'] = {
  nodes: [
    { id: 'a', kind: 'step', label: 'weight', inputs: ['amount'] },
    { id: 'b', kind: 'voice', label: 'voice' },
  ],
  edges: [{ id: 'through', from: 'a', to: 'b' }],
};
const dimensions = { width: 400, height: 300 };
const port = (nodeId: string): Port => ({ nodeId, id: 'n', point: { x: 0, y: 0 }, normal: null });
const props = () => shown.mock.lastCall?.[0] as DiagramViewProps;
const node = (id: string) => {
  const spec = props().specs.find((spec) => id === spec.id);
  if (!spec) throw new Error(`missing node ${id}`);
  return { ...spec, id };
};

let root: Root;
beforeEach(() => {
  shown.mockClear();
  rendered.mockClear();
  root = createRoot(document.createElement('div'));
});
afterEach(async () => {
  await act(async () => root.unmount());
});
const show = (more: Partial<FlowDiagramProps> = {}) =>
  act(async () => root.render(createElement(FlowDiagram, { flow, ...dimensions, ...more })));

describe('the flow diagram', () => {
  it('forgets a node’s collapse state when its ID disappears', async () => {
    await show();
    const height = node('a').pose.height;
    await act(async () => props().onHeaderClick?.('a'));
    expect(node('a').pose.height).toBeLessThan(height);
    expect(diagramNodeOf(node('a'))?.ports?.map((port) => port.id)).toContain('input:amount');

    await show({ flow: { nodes: [{ id: 'b', kind: 'voice', label: 'voice' }], edges: [] } });
    await show();
    expect(node('a').pose.height).toBe(height);
  });

  it('uses a fresh axis when hold stays on across direction changes', async () => {
    await show({ hold: true });
    expect(node('b').pose.y).toBeGreaterThan(node('a').pose.y);
    await show({ hold: true, direction: 'right' });
    expect(node('b').pose.x).toBeGreaterThan(node('a').pose.x);
    expect(node('b').pose.y).toBe(node('a').pose.y);
  });

  it('lays nodes out again when explicit pins are cleared under hold', async () => {
    await show({ hold: true, positions: new Map([['a', { x: 400, y: 500 }]]) });
    expect(node('a').pose).toMatchObject({ x: 400, y: 500 });
    await show({ hold: true, positions: new Map() });
    expect(node('a').pose).not.toMatchObject({ x: 400, y: 500 });
    expect(diagramNodeOf(node('a'))?.pinned).not.toBe(true);
  });

  describe('with hold on', () => {
    const fold = (id: string) => act(async () => props().onHeaderClick?.(id));
    const place = (id: string) => ({ x: node(id).pose.x, y: node(id).pose.y });

    it('keeps held places when one of two explicit pins is removed', async () => {
      const chain: FlowDiagramProps['flow'] = {
        nodes: [...flow.nodes, { id: 'c', kind: 'voice', label: 'last' }],
        edges: [...flow.edges, { id: 'on', from: 'b', to: 'c' }],
      };
      const pins = new Map([
        ['a', { x: 400, y: 500 }],
        ['c', { x: 400, y: 1500 }],
      ]);
      await show({ hold: true, flow: chain, positions: pins });
      const held = place('b');
      const extended: FlowDiagramProps['flow'] = {
        nodes: [{ id: 'd', kind: 'voice', label: 'first' }, ...chain.nodes],
        edges: [{ id: 'before', from: 'd', to: 'a' }, ...chain.edges],
      };
      await show({ hold: true, flow: extended, positions: new Map([['c', { x: 400, y: 1500 }]]) });
      expect(place('b')).toEqual(held);
      expect(place('c')).toEqual({ x: 400, y: 1500 });
      expect(diagramNodeOf(node('a'))?.pinned).not.toBe(true);
    });

    it('makes room for a card as it opens, and keeps the new places through a later flow', async () => {
      await show({ hold: true });
      const open = place('b');
      await fold('a');
      const folded = place('b');
      expect(folded.y).toBeLessThan(open.y);
      // The flow is redrawn between the two clicks, as a stamp redraws it.
      await show({ hold: true, flow: { ...flow } });
      expect(place('b')).toEqual(folded);
      await fold('a');
      expect(place('b')).toEqual(open);
      await show({ hold: true, flow: { ...flow, nodes: [...flow.nodes].reverse() } });
      expect(place('b')).toEqual(open);
    });

    it('leaves a dragged node where it was put as a card folds', async () => {
      const positions = new Map([['b', { x: 400, y: 500 }]]);
      await show({ hold: true, positions });
      await fold('a');
      expect(place('b')).toEqual({ x: 400, y: 500 });
    });

    it('moves nothing when a folded node is taken out', async () => {
      const chain: FlowDiagramProps['flow'] = {
        nodes: [...flow.nodes, { id: 'c', kind: 'voice', label: 'last' }],
        edges: [...flow.edges, { id: 'on', from: 'b', to: 'c' }],
      };
      await show({ hold: true, flow: chain });
      await fold('a');
      const [b, c] = [place('b'), place('c')];
      await show({
        hold: true,
        flow: { nodes: chain.nodes.slice(1), edges: chain.edges.slice(1) },
      });
      expect([place('b'), place('c')]).toEqual([b, c]);
    });
  });

  it('rejects distinct objects for the same endpoint and still accepts different ports', async () => {
    await show({ onConnect: vi.fn() });
    expect(props().canConnect?.(port('a'), port('a'))).toBe(false);
    expect(props().canConnect?.(port('a'), port('b'))).toBe(true);
  });

  it('rebuilds paint options when the tone changes and honors hidden ports in read-only mode', async () => {
    const fillAt = () => {
      const fill = props().portOptions?.fill;
      return typeof fill === 'function' ? fill(port('a')) : undefined;
    };
    await show({ portTone: () => 'flow' });
    expect(props().ports).toBe('show');
    const options = props().portOptions;
    expect(fillAt()).toEqual({ paint: { color: portColorOf('flow') } });
    await show({ portTone: (id) => (id === 'a' ? 'timing' : null) });
    expect(props().portOptions).not.toBe(options);
    expect(fillAt()).toEqual({ paint: { color: portColorOf('timing') } });
    expect(props().portOptions?.showsPort?.(port('b'))).toBe(false);
    expect(props().onConnect).toBeUndefined();
  });

  it('attaches a labelled port mark to a group box', async () => {
    await show({
      flow: { ...flow, boxes: [{ id: 'group', label: 'owner', members: ['a'] }] },
      portLabel: (node, port) => (node === 'group' && port === 'w' ? 'start' : null),
    });
    const label = props().specs.find((spec) => spec.data?.text === 'start');
    expect(label).toMatchObject({ pickable: false, dependsOn: ['group'] });
    expect(label?.pose.x).toBeLessThan(node('group').pose.x);
    expect(label?.pose.width).toBeGreaterThan(0);
  });

  it('keeps positions and connection rules from the committed diagram during a suspended render', async () => {
    const never = new Promise<never>(() => undefined);
    const canConnect = () => true;
    const render = (suspended: boolean, more: Partial<FlowDiagramProps>) => {
      function Gate() {
        if (suspended) throw never;
        return null;
      }
      root.render(
        createElement(
          Suspense,
          { fallback: null },
          createElement(FlowDiagram, {
            flow,
            ...dimensions,
            onConnect: vi.fn(),
            canConnect,
            ...more,
          }),
          createElement(Gate),
        ),
      );
    };
    await act(async () => render(false, {}));
    const committed = node('a').pose;
    const lastShown = props();
    rendered.mockClear();
    await act(async () =>
      startTransition(() =>
        render(true, {
          positions: new Map([['a', { x: 400, y: 500 }]]),
          canConnect: () => false,
        }),
      ),
    );
    expect(rendered).toHaveBeenCalled();
    expect(props()).toBe(lastShown);
    expect(lastShown.canConnect?.(port('a'), port('b'))).toBe(true);
    await act(async () => render(false, { hold: true }));
    expect(node('a').pose).toMatchObject({ x: committed.x, y: committed.y });
  });
});

it.each(['sum', 'mul', 'min', 'max'])('shows both cutoffs of the bounded %s fold', (rule) => {
  const outlines = new Map<string, OutlineDef>();
  registerFoldOutlines((name, outline) => {
    outlines.set(name, outline);
    return () => outlines.delete(name);
  });
  const outline = outlines.get(`blits:${rule}:bounded`);
  const bounds = { x: 0, y: 0, width: 100, height: 100 };
  const shape = outline?.path(bounds);
  const detail = outline?.detail?.(bounds);
  if (shape?.kind !== 'polygon' || detail?.kind !== 'polygon')
    throw new Error('Missing fold outline');
  const atEdge = (coords: Float32Array, x: number) =>
    [...coords].flatMap((value, i) => (i % 2 === 0 && value === x ? [coords[i + 1]] : []));
  const output = atEdge(detail.coords, 100);
  const limits = atEdge(shape.coords, 100);
  expect(limits).toHaveLength(2);
  for (const cutoff of limits) {
    expect(output.filter((y) => y === cutoff).length).toBeGreaterThanOrEqual(2);
    if (rule !== 'sum') expect(atEdge(shape.coords, 0)).not.toContain(cutoff);
  }
});

it('clears a picked node that leaves the Controls graph without restoring it later', async () => {
  const Story = Controls.render;
  const args = Controls.args;
  if (
    !Story ||
    !args?.preset ||
    !args.view ||
    !args.direction ||
    !args.width ||
    !args.height ||
    args.minScale === undefined ||
    args.hold === undefined
  )
    throw new Error('Missing Controls story');
  const { preset, view, direction, width, height, minScale, hold } = args;
  const showPreset = (name: string) =>
    act(async () => {
      root.render(
        Story({ preset: name, view, direction, width, height, minScale, hold }, {} as never),
      );
    });
  await showPreset(preset);
  await act(async () => props().onSelectionChange?.('voice:warm', ['voice:warm']));
  expect(props().selection).toBe('voice:warm');
  await showPreset('stagger wave');
  expect(props().selection).toBeNull();
  await showPreset(preset);
  expect(props().selection).toBeNull();
});
