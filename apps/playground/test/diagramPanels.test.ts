// @vitest-environment happy-dom
import { BothPanel } from '@pg/app/BothPanel';
import { DeskPanel } from '@pg/app/DeskPanel';
import { FlowPanel } from '@pg/app/FlowPanel';
import { TimingPanel } from '@pg/app/TimingPanel';
import { compile } from '@pg/blits/compile';
import { Player } from '@pg/blits/player';
import type { FlowDiagramProps } from '@pg/widgets/FlowDiagram/FlowDiagram';
import { act, createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { expect, test, vi } from 'vitest';
import { comp, subjects, voice } from './helpers';

const { draw } = vi.hoisted(() => ({
  draw: vi.fn<(props: Pick<FlowDiagramProps, 'selected' | 'onSelect'>) => void>(),
}));
vi.mock('@pg/app/useSize', () => ({ useSize: () => [{ width: 400, height: 300 }, () => {}] }));
vi.mock('@pg/widgets/FlowDiagram', () => ({
  FlowDiagram: (props: FlowDiagramProps) => {
    draw(props);
    return null;
  },
}));
vi.mock('@pg/widgets/MixerDesk', () => ({
  MixerDesk: (props: Pick<FlowDiagramProps, 'selected' | 'onSelect'>) => {
    draw(props);
    return null;
  },
}));

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

test.each([
  ['Flow', FlowPanel, 'voice:'],
  ['Timing', TimingPanel, 'voice:'],
  ['Both', BothPanel, 'voice:'],
  ['Desk', DeskPanel, ''],
] as const)('%s highlights an empty ID and can clear shared selection', (_name, Panel, nodeId) => {
  const composition = comp([
    voice({
      id: '',
      name: 'empty ID',
      patch: { kind: 'keys', period: 100, stops: [{ at: 0, delta: { opacity: 1 } }] },
    }),
  ]);
  const player = new Player(() => compile(composition, subjects), subjects);
  const onVoice = vi.fn();
  const root = createRoot(document.createElement('div'));
  const props = {
    comp: composition,
    opened: 0,
    positions: new Map(),
    onPlace: vi.fn(),
    player,
    faulted: new Set<string>(),
    selected: '',
    onVoice,
    onComp: vi.fn(),
  };
  try {
    act(() => root.render(createElement(Panel, props)));
    const shown = draw.mock.lastCall?.[0];
    expect(shown?.selected).toBe(nodeId);
    act(() => shown?.onSelect?.(nodeId));
    expect(onVoice).toHaveBeenLastCalledWith('');
    act(() => shown?.onSelect?.(null));
    expect(onVoice).toHaveBeenLastCalledWith(null);
  } finally {
    act(() => root.unmount());
    player.list(false);
  }
});
