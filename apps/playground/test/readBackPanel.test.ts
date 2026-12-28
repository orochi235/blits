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
  const readoutInput = () => host.querySelector<HTMLInputElement>('input[role=spinbutton]');
  /** The furthest back the control offers, ms. */
  const reach = () => Number(readoutInput()?.getAttribute('aria-valuemax'));
  /** Drags the thumb to `to` ms, or to the last place short of it that the browser's range can stop at. */
  const drag = (to: number) =>
    act(() => {
      range.dispatchEvent(new PointerEvent('pointerdown', { pointerId: 1, bubbles: true }));
      const [min, max, step] = [Number(range.min), Number(range.max), Number(range.step)];
      const at = min + (to / reach()) * (max - min);
      const stop = range.step === 'any' ? at : min + Math.floor((at - min) / step + 1e-9) * step;
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set?.call(
        range,
        String(stop),
      );
      range.dispatchEvent(new Event('input', { bubbles: true }));
    });
  const cancel = () =>
    act(() => {
      window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    });
  const readout = () => readoutInput()?.value;
  /** Lets the slider go at `to`. */
  const pick = (to: number) => {
    drag(to);
    act(() => range.dispatchEvent(new Event('change', { bubbles: true })));
    act(() => range.dispatchEvent(new PointerEvent('pointerup', { pointerId: 1, bubbles: true })));
  };
  /** The mix time the reading shows, or undefined where history refused it. */
  const readAt = () => host.querySelectorAll('th')[1]?.textContent;
  return { player, range, reach, drag, pick, cancel, readout, readAt, render };
}

it('offers to project back only as far as the mix has played', () => {
  const { range, reach } = shown(0);
  expect(reach()).toBe(0);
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
  const { player, reach, pick, readAt } = shown(5000);
  const { mix } = player.built;
  expect(mix.horizon).toBeGreaterThan(0);
  expect(reach()).toBeCloseTo(mix.now - mix.horizon, 6);
  pick(reach());
  expect(readAt()).toBe(`at ${ms(mix.horizon)} ms`);
});

it('offers no more than history holds just after a seek back', () => {
  const { player, reach, pick, readAt, render } = shown(5000);
  const { mix, transport } = player.built;
  act(() => transport.seek(mix.horizon + 100));
  render();
  expect(reach()).toBeCloseTo(mix.now - mix.horizon, 6);
  pick(reach());
  expect(readAt()).toBe(`at ${ms(mix.horizon)} ms`);
});

it('reaches the oldest moment from a time between frames, and steps by frames short of it', () => {
  const { player, reach, pick, readAt, render } = shown(100);
  act(() => player.sync(player.host + 7));
  render();
  const { now } = player.built.mix;
  expect(reach()).toBeCloseTo(now, 6);
  pick(reach());
  expect(readAt()).toBe(`at ${ms(0)} ms`);
  pick(2.2 * FRAME);
  expect(readAt()).toBe(`at ${ms(now - 2 * FRAME)} ms`);
});
