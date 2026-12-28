// @vitest-environment happy-dom
import { watched } from '@msb235/blits';
import { mount } from '@msb235/blits-panel';
import { act } from 'react';
import { expect, it, vi } from 'vitest';
import { setHeld } from '../loop';
import { fakeClock } from '../test-clock';
import debugging from './debugging';

it('repaints its lamps, voice rows and idle button on a paused seek, then removes its rig', () => {
  const undo = fakeClock();
  const root = document.body.appendChild(document.createElement('div'));
  const neighbor = root.appendChild(document.createElement('p'));
  const stop = debugging(root);
  try {
    vi.advanceTimersByTime(600);
    const entry = watched()
      .entries()
      .find((e) => e.name === 'debugging: lamps');
    if (entry === undefined) throw new Error('missing mix');
    const time = entry.mix.now;
    const lamp = root.querySelector<HTMLElement>('.debug-lamp');
    const initial = lamp?.style.getPropertyValue('--y');
    const idle = [...root.querySelectorAll('button')].find((b) => b.textContent === 'Stop idle');
    const read = root.querySelector('.debug-read');
    vi.advanceTimersByTime(16);
    idle?.click();
    vi.advanceTimersByTime(500);
    expect(lamp?.style.getPropertyValue('--y')).not.toBe(initial);
    expect(idle?.textContent).toBe('Start idle');
    expect(read?.textContent).toContain('fading');
    setHeld(root, true);
    const hold = entry.hold();
    try {
      hold.seek(time);
      expect(lamp?.style.getPropertyValue('--y')).toBe(initial);
      expect(idle?.textContent).toBe('Stop idle');
      expect(read?.textContent).not.toContain('fading');
    } finally {
      hold.free();
    }
    stop();
    expect([...root.children]).toEqual([neighbor]);
  } finally {
    stop();
    root.remove();
    undo();
  }
});

/** The guide 600 ms in, with its mix's entry, its buttons, and its readout. */
function guide() {
  const undo = fakeClock();
  const root = document.body.appendChild(document.createElement('div'));
  const stop = debugging(root);
  vi.advanceTimersByTime(600);
  const entry = watched()
    .entries()
    .find((e) => e.name === 'debugging: lamps');
  const read = root.querySelector<HTMLElement>('.debug-read');
  const [hop, idle, panel] = root.querySelectorAll<HTMLButtonElement>('.rig-row button');
  if (!entry || !read || !hop || !idle || !panel) throw new Error('debugging guide did not start');
  const finish = () => {
    stop();
    root.remove();
    undo();
  };
  return { root, mix: entry.mix, entry, read, hop, idle, panel, finish };
}

it('turns Hop and Stop idle off while a debugger holds the mix behind a recorded call', () => {
  const { mix, entry, hop, idle, finish } = guide();
  try {
    const before = mix.now;
    vi.advanceTimersByTime(100);
    idle.click();
    vi.advanceTimersByTime(1500);
    const hold = entry.hold();
    hold.seek(before);
    expect([hop.disabled, idle.disabled]).toEqual([true, true]);
    hop.dispatchEvent(new Event('click'));
    idle.dispatchEvent(new Event('click'));
    expect(mix.voices().map((h) => h.state)).toEqual(['live', 'live']);
    hold.free();
    vi.advanceTimersByTime(32);
    expect([hop.disabled, idle.disabled]).toEqual([false, false]);
    hop.click();
    expect(mix.voices()).toHaveLength(3);
  } finally {
    finish();
  }
});

it('keeps a Hop pressed while a debugger holds the mix at its live end', () => {
  const { mix, entry, hop, finish } = guide();
  try {
    const before = mix.now - 200;
    const hold = entry.hold();
    vi.advanceTimersByTime(32);
    const live = mix.now;
    expect(hop.disabled).toBe(false);
    hop.click();
    expect(mix.voices()).toHaveLength(3);
    hold.seek(before);
    expect(mix.voices()).toHaveLength(2);
    hold.seek(live);
    expect(mix.voices()).toHaveLength(3);
    hold.free();
  } finally {
    finish();
  }
});

it('keeps the selected lamp in the stage when hops overlap', () => {
  const { root, mix, hop, finish } = guide();
  try {
    const lamp = root.querySelector<HTMLElement>('.debug-lamp[aria-pressed="true"]');
    if (!lamp) throw new Error('missing selected lamp');
    for (let i = 0; i < 4; i++) hop.click();
    vi.advanceTimersByTime(750);
    expect(mix.voices('hop')).toHaveLength(4);
    expect(Number.parseFloat(lamp.style.getPropertyValue('--y'))).toBe(-34);
  } finally {
    finish();
  }
});

it('keeps the newest Hop in the last voice row, and sums up those in the middle', () => {
  const { read, hop, finish } = guide();
  const rows = () => (read.textContent ?? '').split('\n');
  try {
    const count = rows().length;
    for (let i = 0; i < 4; i++) {
      hop.click();
      vi.advanceTimersByTime(50);
    }
    expect(rows()).toHaveLength(count);
    expect(rows()[4]).toBe('    and 2 more');
    expect(rows()[5]).toMatch(/^ *6 hop +hop +pending /);
  } finally {
    finish();
  }
});

it('keeps a selection in a readout row while other rows change', () => {
  const { read, hop, finish } = guide();
  try {
    vi.advanceTimersByTime(1000);
    const nodes = [...read.childNodes];
    const row = nodes[1] as Text;
    const text = row.data;
    const selection = document.getSelection();
    selection?.setBaseAndExtent(row, 0, row, 5);
    const before = read.textContent;
    vi.advanceTimersByTime(16);
    expect(read.textContent).toBe(before);
    expect(selection?.toString()).toBe(text.slice(0, 5));
    hop.click();
    vi.advanceTimersByTime(32);
    expect(read.textContent).not.toBe(before);
    expect([...read.childNodes]).toEqual(nodes);
    expect(selection?.toString()).toBe(text.slice(0, 5));
  } finally {
    document.getSelection()?.removeAllRanges();
    finish();
  }
});

it('says the panel is on while it is mounted, and offers it again after', async () => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  const { panel, finish } = guide();
  let unmount = () => {};
  try {
    expect([panel.disabled, panel.textContent]).toEqual([false, 'Open the debug panel']);
    await act(async () => {
      unmount = mount();
    });
    expect([panel.disabled, panel.textContent]).toEqual([true, 'The debug panel is on']);
    await act(async () => unmount());
    expect([panel.disabled, panel.textContent]).toEqual([false, 'Open the debug panel']);
  } finally {
    await act(async () => unmount());
    finish();
    vi.unstubAllGlobals();
  }
});
