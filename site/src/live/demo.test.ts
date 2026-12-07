// @vitest-environment happy-dom
import { describe, expect, it, vi } from 'vitest';
import { demo } from './demo';

describe('a live demo whose setup throws', () => {
  it('undoes what it registered, says why, and still hands back a stop', () => {
    const quiet = vi.spyOn(console, 'error').mockImplementation(() => {});
    const root = document.createElement('div');
    const undone: string[] = [];
    const run = demo((d) => {
      root.append(document.createElement('canvas'));
      d.stops(() => undone.push('canvas'));
      throw new Error('no WebGL');
    });
    const stop = run(root);
    expect(undone).toEqual(['canvas']);
    expect(root.querySelector('canvas')).toBeNull();
    expect(root.textContent).toContain('no WebGL');
    stop();
    expect(undone).toEqual(['canvas']);
    quiet.mockRestore();
  });
});
