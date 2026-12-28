// @vitest-environment happy-dom
import { LiveMix } from '@pg/app/LiveMix';
import { LivePanel } from '@pg/app/LivePanel';
import { MixPanel } from '@pg/app/MixPanel';
import type { Player } from '@pg/blits/player';
import { act, createElement, type ReactNode, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { expect, it, vi } from 'vitest';
import { comp, group } from './helpers';

const rendered = vi.hoisted(() => ({
  panel:
    vi.fn<
      (props: {
        config: Record<string, unknown>;
        schema: { sections: unknown[]; group: Record<string, unknown> };
        setConfig(path: string, value: unknown): void;
      }) => void
    >(),
  field: vi.fn<(props: { onChange(value: number): void; onClear(): void }) => void>(),
}));
vi.mock('@weasel-js/labkit', async (load) => ({
  ...(await load<object>()),
  ControlPanel: (props: Parameters<typeof rendered.panel>[0]) => {
    rendered.panel(props);
    return null;
  },
}));
vi.mock('@weasel-js/ui', async (load) => ({
  ...(await load<object>()),
  PropertyField: (props: Parameters<typeof rendered.field>[0]) => {
    rendered.field(props);
    return null;
  },
}));

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

function mount(element: ReactNode) {
  const node = document.body.appendChild(document.createElement('div'));
  const root = createRoot(node);
  const render = (element: ReactNode) => act(() => root.render(element));
  render(element);
  return {
    render,
    close: () => {
      act(() => root.unmount());
      node.remove();
    },
  };
}

const panel = () => {
  const props = rendered.panel.mock.lastCall?.[0];
  if (!props) throw new Error('missing controls');
  return props;
};

it('restores configured timing values after toggling each mode and bounds new fixed steps', () => {
  function Scene() {
    const [c, set] = useState({ ...comp([]), mix: { stepMs: 10, maxDt: 25 } });
    return createElement(MixPanel, { comp: c, onChange: (next) => set(next as typeof c) });
  }
  const ui = mount(createElement(Scene));
  const change = (key: string, value: unknown) => act(() => panel().setConfig(key, value));
  try {
    change('step', false);
    change('capped', false);
    expect(panel().config).toMatchObject({ step: false, stepMs: 10, capped: false, maxDt: 25 });
    change('step', true);
    change('capped', true);
    expect(panel().config).toMatchObject({ step: true, stepMs: 10, capped: true, maxDt: 25 });
    change('stepMs', 0.000000001);
    expect(panel().config.stepMs).toBe(10);
    change('stepMs', 0.5);
    expect(panel().config.stepMs).toBe(0.5);
  } finally {
    ui.close();
  }
});

it('keeps a fixed rate section while the owner’s readout changes and allows negative targets', () => {
  const c = comp([], [group({ id: 'owner' })]);
  const handle = { rate: 1 };
  const player = { handleOf: () => handle } as unknown as Player;
  const scene = () =>
    createElement(LivePanel, { comp: c, player, id: 'owner', subject: undefined, onActed() {} });
  const ui = mount(scene());
  try {
    const sections = panel().schema.sections;
    expect(panel().schema.group).toMatchObject({
      children: {
        rate: { children: { to: { min: -1000 } } },
        ramp: { children: { to: { min: -1000 } } },
      },
    });
    handle.rate = -0.25;
    ui.render(scene());
    expect(panel().schema.sections).toEqual(sections);
    expect(panel().schema.group).toMatchObject({
      children: { currentRate: { name: 'now -0.25' } },
    });
  } finally {
    ui.close();
  }
});

it('keeps a typed zero for the mute and clears it only when the field is blank', () => {
  const onOver = vi.fn();
  const ui = mount(createElement(LiveMix, { onOver, onMute() {}, over: undefined }));
  try {
    const field = rendered.field.mock.lastCall?.[0];
    if (!field) throw new Error('missing over field');
    act(() => field.onChange(0));
    expect(onOver).toHaveBeenLastCalledWith(0);
    act(() => field.onClear());
    expect(onOver).toHaveBeenLastCalledWith(undefined);
  } finally {
    ui.close();
  }
});
