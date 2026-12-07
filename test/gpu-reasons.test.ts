import { expect, it, vi } from 'vitest';
import type { Voice } from '../src/engine/voice/voice.js';
import { Reasons } from '../src/gpu/reasons.js';

it('warns once for each distinct CPU fallback reason for a voice', () => {
  const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
  try {
    const voice = { spec: {}, patch: { writes: ['x'] } } as unknown as Voice<unknown, unknown>;
    const reasons = new Reasons();
    reasons.note([{ voice, why: 'first reason' }]);
    reasons.note([{ voice, why: 'second reason' }]);
    reasons.note([{ voice, why: 'first reason' }]);
    expect(warn.mock.calls.map(([message]) => message)).toEqual([
      'blits: x: first reason, so the gpu engine leaves it on the CPU',
      'blits: x: second reason, so the gpu engine leaves it on the CPU',
    ]);
  } finally {
    warn.mockRestore();
  }
});
