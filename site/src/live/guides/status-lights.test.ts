// @vitest-environment happy-dom
import { watched } from '@msb235/blits';
import { onlineManager } from '@tanstack/react-query';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fakeClock } from '../test-clock';
import run from './status-lights';

let root: HTMLElement;
let stop = () => {};
let undo = () => {};

beforeEach(() => {
  undo = fakeClock();
  root = document.body.appendChild(document.createElement('div'));
});

afterEach(() => {
  stop();
  stop = () => {};
  onlineManager.setOnline(true);
  root.remove();
  undo();
});

const button = (label: string) =>
  Array.from(root.querySelectorAll('button')).find((b) => b.textContent === label);

describe('the status lights guide', () => {
  it('follows connectivity at mount and through changes without undoing an unrelated change', () => {
    onlineManager.setOnline(false);
    stop = run(root);
    expect(button('Offline')?.ariaPressed).toBe('true');
    onlineManager.setOnline(true);
    expect(button('Offline')?.ariaPressed).toBe('false');
    stop();
    expect(onlineManager.isOnline()).toBe(true);
  });

  it('restores the browser state after using the offline override', () => {
    vi.spyOn(Navigator.prototype, 'onLine', 'get').mockReturnValue(false);
    stop = run(root);
    button('Offline')?.click();
    button('Offline')?.click();
    expect(button('Offline')?.ariaPressed).toBe('false');
    stop();
    expect(onlineManager.isOnline()).toBe(false);
  });

  it('completes a reply after seeking back before its request', async () => {
    stop = run(root);
    await vi.advanceTimersByTimeAsync(4000);
    const row = root.querySelectorAll('.status-row')[1];
    expect(row?.querySelector('.status-state')?.textContent).toBe('success, idle');
    const mix = watched()
      .entries()
      .find((entry) => entry.name === 'status lights')?.mix;
    if (!mix) throw new Error('status lights mix is missing');
    const before = mix.now;
    await vi.advanceTimersByTimeAsync(100);
    row?.querySelector('button')?.click();
    expect(row?.querySelector('.status-state')?.textContent).toBe('success, fetching');
    mix.seek(before);
    await vi.advanceTimersByTimeAsync(1000);
    expect(row?.querySelector('.status-state')?.textContent).toBe('success, idle');
  });
});
