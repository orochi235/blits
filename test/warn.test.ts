import { afterEach, describe, expect, it, vi } from 'vitest';
import { errorOnce, warnOnce } from '../src/warn.js';

describe('warnOnce and errorOnce', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('reports an error about an object a warning already named', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const error = vi.spyOn(console, 'error').mockImplementation(() => {});
    const about = {};
    warnOnce(about, 'first', 'a');
    warnOnce(about, 'again', 'a');
    errorOnce(about, 'broke');
    errorOnce(about, 'broke again');
    expect(warn.mock.calls).toEqual([['blits: first']]);
    expect(error.mock.calls).toEqual([['blits: broke']]);
  });

  it('warns of a second problem with one object', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const about = {};
    warnOnce(about, 'ends early', 'end');
    warnOnce(about, 'cut off', 'weight');
    expect(warn.mock.calls).toEqual([['blits: ends early'], ['blits: cut off']]);
  });
});
