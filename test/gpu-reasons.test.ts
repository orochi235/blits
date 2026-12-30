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

it('reports and warns only about affected channels for a partial fallback', () => {
  const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
  try {
    const voice = {
      spec: { name: 'turn' },
      patch: { writes: ['heading', 'opacity'] },
    } as unknown as Voice<unknown, unknown>;
    const reasons = new Reasons();
    reasons.note([{ voice, channels: ['heading'], why: 'mean direction' }]);
    expect(reasons.list).toEqual([{ voice: 'turn', channels: ['heading'], why: 'mean direction' }]);
    expect(warn).toHaveBeenCalledWith(
      'blits: heading: mean direction, so the gpu engine leaves it on the CPU',
    );
  } finally {
    warn.mockRestore();
  }
});

it('warns separately for distinct channel sets and once for permutations', () => {
  const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
  try {
    const voice = { spec: {} } as Voice<unknown, unknown>;
    const reasons = new Reasons();
    const note = (channels: string[]) => reasons.note([{ voice, channels, why: 'CPU only' }]);
    note(['x', 'a,b']);
    note(['x', 'a', 'b']);
    expect(warn).toHaveBeenCalledTimes(2);
    note(['a', 'b', 'x']);
    expect(warn).toHaveBeenCalledTimes(2);
    expect(reasons.list[0]?.channels).toEqual(['a', 'b', 'x']);
  } finally {
    warn.mockRestore();
  }
});

it('publishes fallback reasons in production without retaining warning identities', () => {
  vi.stubEnv('NODE_ENV', 'production');
  try {
    const voice = { spec: {} } as Voice<unknown, unknown>;
    const reasons = new Reasons();
    reasons.note([{ voice, channels: ['x'], why: 'CPU only' }]);
    reasons.all(['y'], 'whole fold');
    expect(reasons.list).toHaveLength(2);
    expect((reasons as unknown as { told: Set<string> }).told.size).toBe(0);
  } finally {
    vi.unstubAllEnvs();
  }
});

it('warns only when the fold publishes its fallback reasons', () => {
  const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
  try {
    const reasons = new Reasons();
    const voice = { spec: {}, patch: { writes: ['x'] } } as unknown as Voice<unknown, unknown>;
    reasons.begin();
    reasons.note([{ voice, why: 'CPU voice' }]);
    reasons.finish(false);
    reasons.begin();
    reasons.all(['x'], 'abandoned registration');
    reasons.clear();
    reasons.note([{ voice, why: 'CPU voice' }]);
    expect(warn).not.toHaveBeenCalled();
    reasons.finish(true);
    expect(warn.mock.calls).toEqual([
      ['blits: x: CPU voice, so the gpu engine leaves it on the CPU'],
    ]);
  } finally {
    warn.mockRestore();
  }
});
