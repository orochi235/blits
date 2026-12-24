// @vitest-environment happy-dom
import { ms } from '@pg/app/ms';
import { ReadBack } from '@pg/app/ReadBack';
import { compile } from '@pg/blits/compile';
import { FRAME } from '@pg/blits/frame';
import { Player } from '@pg/blits/player';
import { act, createElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, expect, it } from 'vitest';
import { comp, play, subjects, voice } from './helpers';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
let root: Root | undefined;
afterEach(() => {
  act(() => root?.unmount());
  root = undefined;
  document.body.innerHTML = '';
});

const c = comp([voice({ id: 'a', patch: { kind: 'keys', period: 1000, stops: [] } })]);

/** The panel over a player at mix time `t`, and its project-back slider. */
function shown(t: number) {
  const player = new Player(() => compile(c, subjects), subjects);
  player.pick(0);
  if (t > 0) play(player, t);
  const host = document.body.appendChild(document.createElement('div'));
  root = createRoot(host);
  const render = () => act(() => root?.render(createElement(ReadBack, { player })));
  render();
  const range = host.querySelector<HTMLInputElement>('input[type=range]');
  if (!range) throw new Error('missing project back slider');
  const drag = (to: number) =>
    act(() => {
      range.dispatchEvent(new PointerEvent('pointerdown', { pointerId: 1, bubbles: true }));
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set?.call(
        range,
        String(to),
      );
      range.dispatchEvent(new Event('input', { bubbles: true }));
    });
  const cancel = () =>
    act(() => {
      window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    });
  const readout = () => host.querySelector<HTMLInputElement>('input[role=spinbutton]')?.value;
  /** Lets the slider go at `to`. */
  const pick = (to: number) => {
    drag(to);
    act(() => range.dispatchEvent(new Event('change', { bubbles: true })));
    act(() => range.dispatchEvent(new PointerEvent('pointerup', { pointerId: 1, bubbles: true })));
  };
  /** The mix time the reading shows, or undefined where history refused it. */
  const readAt = () => host.querySelectorAll('th')[1]?.textContent;
  return { player, range, drag, pick, cancel, readout, readAt, render };
}

it('offers to project back only as far as the mix has played', () => {
  const { range } = shown(0);
  expect(Number(range.max)).toBe(0);
  expect(range.disabled || range.getAttribute('aria-disabled') === 'true').toBe(true);
});

it('puts back the chosen reach when a drag is canceled, though the mix has not played that far', () => {
  const { player, drag, cancel, readout, render } = shown(12 * FRAME);
  drag(3 * FRAME);
  cancel();
  act(() => play(player, 1000));
  render();
  expect(Number(readout())).toBeCloseTo(500, 0);
});

it('offers to project back only as far as history reaches, and reads its oldest moment', () => {
  const { player, range, pick, readAt } = shown(5000);
  const { mix } = player.built;
  expect(mix.horizon).toBeGreaterThan(0);
  expect(Number(range.max)).toBeCloseTo(mix.now - mix.horizon, 6);
  pick(Number(range.max));
  expect(readAt()).toBe(`at ${ms(mix.horizon)} ms`);
});

it('offers no more than history holds just after a seek back', () => {
  const { player, range, pick, readAt, render } = shown(5000);
  const { mix, transport } = player.built;
  act(() => transport.seek(mix.horizon + 100));
  render();
  expect(Number(range.max)).toBeCloseTo(mix.now - mix.horizon, 6);
  pick(Number(range.max));
  expect(readAt()).toBe(`at ${ms(mix.horizon)} ms`);
});
