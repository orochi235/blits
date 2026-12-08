import { expect, it, vi } from 'vitest';
import { kit, sum } from '../../../src/engine/fold/channels.js';
import { mix } from '../../../src/engine/mix/mixer.js';
import { patch } from '../../../src/values/motion/patch.js';

it('folds a custom patch that declares a numeric channel key', () => {
  const m = mix<string, { 0: number }>(kit({ 0: sum() }));
  const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
  try {
    m.cue({
      patch: { ...patch<string, { 0: number }>(0, () => ({ 0: 7 }), { writes: [0] }), writes: [0] },
    });
    m.sync(0);
    expect(m.probe('subject')[0]).toBe(7);
    expect(warn).not.toHaveBeenCalled();
  } finally {
    warn.mockRestore();
    m.close();
  }
});
