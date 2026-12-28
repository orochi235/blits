// @vitest-environment happy-dom
import { kit, mix, sum, transport, watched } from '@msb235/blits';
import { describe, expect, it } from 'vitest';
import { playPause, scrubbed } from './play';

const on: Parameters<typeof playPause>[0]['on'] = (target, type, fn) =>
  target.addEventListener(type, fn as EventListener);

describe('a demo play button', () => {
  it('plays on at the speed the clock had before it paused', () => {
    const clock = { rate: 0.5 };
    const button = document.createElement('button');
    playPause({ on }, clock, button);
    button.click();
    expect(clock.rate).toBe(0);
    button.click();
    expect(clock.rate).toBe(0.5);
  });
});

it('restores the last running speed after an external pause', () => {
  const clock = { rate: 1 };
  const button = document.createElement('button');
  const label = playPause({ on }, clock, button);
  clock.rate = 2;
  label();
  clock.rate = 0;
  label();
  button.click();
  expect(clock.rate).toBe(2);
});

describe('a demo slider', () => {
  const rig = (rate: number) => {
    const clock = { rate };
    const button = document.createElement('button');
    const slider = document.createElement('input');
    slider.type = 'range';
    slider.max = '6000';
    const sweep = {
      elapsed: 0,
      seek(ms: number) {
        sweep.elapsed = ms;
      },
    };
    const at = scrubbed({ on }, clock, button, slider, 6000, () => [sweep]);
    return { clock, button, slider, at };
  };

  it('stays at its end when dragged there', () => {
    const { slider, at } = rig(1);
    slider.value = '6000';
    slider.dispatchEvent(new Event('input'));
    expect(at()).toBe(6000);
  });

  it('plays on at the speed the clock had before a drag paused it', () => {
    const { clock, button, slider } = rig(2);
    slider.value = '100';
    slider.dispatchEvent(new Event('input'));
    expect(clock.rate).toBe(0);
    button.click();
    expect(clock.rate).toBe(2);
  });
});

it('keeps a debugger-selected fractional speed after scrubbing and pressing Play', () => {
  const clock = { rate: 1 };
  const button = document.createElement('button');
  const slider = document.createElement('input');
  const label = scrubbed({ on }, clock, button, slider, 100, () => []);
  clock.rate = 0.5;
  label();
  slider.dispatchEvent(new Event('input'));
  expect(clock.rate).toBe(0);
  button.click();
  expect(clock.rate).toBe(0.5);
});

it('turns a play button and its slider off while a debugger holds a mix that joined later', () => {
  const clock = transport();
  clock.sync(0);
  const button = document.createElement('button');
  const slider = document.createElement('input');
  const paint = scrubbed({ on }, clock, button, slider, 100, () => []);
  const m = mix(kit({ x: sum() }), { transport: clock });
  const hold = watched()
    .entries()
    .find((entry) => Object.is(entry.mix, m))
    ?.hold();
  paint();
  expect([button.disabled, slider.disabled]).toEqual([true, true]);
  button.dispatchEvent(new Event('click'));
  slider.dispatchEvent(new Event('input'));
  hold?.free();
  paint();
  expect([button.disabled, slider.disabled]).toEqual([false, false]);
  expect(clock.rate).toBe(1);
  m.close();
});
