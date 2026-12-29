import { mkdtempSync, rmSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { protect } from '@stress/dirs';
import { expect, test, vi } from 'vitest';

vi.mock('node:worker_threads', async (original) => {
  const { Worker } = await original<typeof import('node:worker_threads')>();
  return {
    Worker: class extends Worker {
      constructor(file: string, options: import('node:worker_threads').WorkerOptions) {
        super(file, { ...options, workerData: { ...options.workerData, interval: 10 } });
      }
    },
  };
});

test('the active marker is refreshed while the runner is blocked', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'stress-heartbeat-'));
  const marker = join(dir, '.active');
  let release: (() => void) | undefined;
  try {
    release = protect(dir);
    const initial = statSync(marker).mtimeMs;
    await vi.waitFor(() => expect(statSync(marker).mtimeMs).toBeGreaterThan(initial));
    const before = statSync(marker).mtimeMs;
    Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 100);
    expect(statSync(marker).mtimeMs).toBeGreaterThan(before);
  } finally {
    release?.();
    rmSync(dir, { recursive: true, force: true });
  }
});
