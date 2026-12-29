import {
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  utimesSync,
  writeFileSync,
} from 'node:fs';
import { syncBuiltinESMExports } from 'node:module';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { digest } from '@stress/digest';
import { claim, protect, prune } from '@stress/dirs';
import { MAX_WINDOW, parse } from '@stress/flags';
import { scenarios } from '@stress/registry';
import { main, run } from '@stress/run';
import { afterEach, expect, test, vi } from 'vitest';

const dirs: string[] = [];
afterEach(() => {
  for (const d of dirs.splice(0)) rmSync(d, { recursive: true, force: true });
});
const scratch = () => {
  const d = mkdtempSync(join(tmpdir(), 'stress-'));
  dirs.push(d);
  return d;
};

test('writes a header, one record per frame, and findings', async () => {
  const root = scratch();
  const out = await run({ name: 'idle', size: 1, frames: 30, seed: 1, root, quiet: true });
  const lines = readFileSync(join(out, 'frames.jsonl'), 'utf8').trim().split('\n');
  expect(JSON.parse(lines[0] as string).header.name).toBe('idle');
  expect(lines).toHaveLength(31);
  expect(JSON.parse(readFileSync(join(out, 'findings.json'), 'utf8'))).toEqual([]);
});

test('windows aggregate frames', async () => {
  const root = scratch();
  const out = await run({
    name: 'idle',
    size: 1,
    frames: 30,
    seed: 1,
    root,
    window: 10,
    quiet: true,
  });
  const lines = readFileSync(join(out, 'frames.jsonl'), 'utf8').trim().split('\n');
  expect(lines).toHaveLength(4);
  expect(JSON.parse(lines[1] as string)).toMatchObject({ from: 0, to: 9 });
});

test.each([false, true])(
  'services the capture before the first window ends (blocked path: %s)',
  async (blocked) => {
    const root = scratch();
    const frames = 100_000;
    let stepped = 0;
    let header = '';
    scenarios.live = {
      size: 1,
      frames,
      blurb: '',
      make: () => {
        const [dir] = readdirSync(root);
        const path = join(root, dir as string, 'frames.jsonl');
        if (blocked) mkdirSync(path);
        return {
          name: 'live',
          frameMs: 1,
          width: 0,
          step(f) {
            stepped++;
            if (!blocked && f === frames - 2) {
              try {
                header = readFileSync(path, 'utf8');
              } catch (error) {
                if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error;
              }
            }
          },
          read() {},
          stats: () => ({}),
          check: () => [],
          close() {},
        };
      },
    };
    try {
      const runCapture = run({
        name: 'live',
        size: 1,
        frames,
        seed: 1,
        root,
        window: frames,
        quiet: true,
      });
      if (blocked) {
        await expect(runCapture).rejects.toMatchObject({ code: 'EISDIR' });
        expect(stepped).toBeLessThan(frames);
      } else {
        await runCapture;
        expect(JSON.parse(header).header.name).toBe('live');
      }
    } finally {
      delete scenarios.live;
    }
  },
);

test('keeps the newest five runs of a scenario, and any still in flight', async () => {
  const root = scratch();
  const dirs: string[] = [];
  for (let s = 1; s <= 7; s++) {
    dirs.push(await run({ name: 'idle', size: 1, frames: 2, seed: s, root, quiet: true }));
  }
  const idle = () => readdirSync(root).filter((d) => d.includes('-idle-'));
  expect(idle()).toHaveLength(7);
  const old = Date.now() / 1000 - 3600;
  dirs.forEach((d, k) => {
    utimesSync(d, old + k, old + k);
  });
  await run({ name: 'idle', size: 1, frames: 2, seed: 8, root, quiet: true });
  expect(idle()).toHaveLength(5);
});

test('pruning leaves regular files with run-shaped names alone', () => {
  const root = scratch();
  const file = join(root, '2026-12-01-000000-idle-s1-1');
  writeFileSync(file, 'keep');
  const old = Date.now() / 1000 - 3600;
  utimesSync(file, old, old);
  for (let i = 2; i <= 7; i++) {
    const run = join(root, `2026-12-01-000000-idle-s1-${i}`);
    mkdirSync(run);
    utimesSync(run, old + i, old + i);
  }
  prune(root, 'idle');
  expect(readFileSync(file, 'utf8')).toBe('keep');
  expect(readdirSync(root)).toHaveLength(6);
});

const expiredRuns = (root: string, count: number) => {
  const old = Date.now() / 1000 - 3600;
  return Array.from({ length: count }, (_, i) => {
    const dir = join(root, `2026-12-01-000000-idle-s1-${i}`);
    mkdirSync(dir);
    utimesSync(dir, old + i, old + i);
    return dir;
  });
};

test('prunes stale foreign markers and keeps fresh ones', () => {
  const root = scratch();
  const [stale, fresh] = expiredRuns(root, 7) as [string, string, ...string[]];
  for (const dir of [stale, fresh]) {
    const marker = join(dir, '.active');
    writeFileSync(marker, JSON.stringify({ host: 'another-host.example', pid: 1 }));
    const old = Date.now() / 1000 - 3600;
    utimesSync(dir, old, old);
    if (dir === stale) utimesSync(marker, old, old);
  }
  prune(root, 'idle');
  expect(readdirSync(root)).toHaveLength(6);
  expect(readdirSync(root)).not.toContain(stale.split('/').at(-1));
  expect(readdirSync(root)).toContain(fresh.split('/').at(-1));
});

test('a failed claim leaves all five previous captures', async () => {
  const root = scratch();
  expiredRuns(root, 5);
  const before = readdirSync(root);
  const fs = await import('node:fs');
  const mkdir = fs.default.mkdirSync;
  const spy = vi.spyOn(fs.default, 'mkdirSync').mockImplementation((path, options) => {
    if (options === undefined) throw Object.assign(new Error('no space'), { code: 'ENOSPC' });
    return mkdir(path, options);
  });
  syncBuiltinESMExports();
  try {
    await expect(
      run({ name: 'idle', size: 1, frames: 1, seed: 7, root, quiet: true }),
    ).rejects.toThrow('no space');
    expect(readdirSync(root)).toEqual(before);
  } finally {
    spy.mockRestore();
    syncBuiltinESMExports();
  }
});

test('pruning counts both runs when two starts claim before pruning', () => {
  const root = scratch();
  expiredRuns(root, 4);
  const options = { name: 'idle', size: 1, seed: 9 };
  const now = new Date();
  const dirs = [claim(root, options, now), claim(root, options, now)];
  const release = dirs.map(protect);
  try {
    prune(root, options.name);
    prune(root, options.name);
    expect(readdirSync(root)).toHaveLength(5);
  } finally {
    for (const unprotect of release) unprotect();
  }
});

test('names a run by size and lanes, so variants run at once land apart', async () => {
  const root = scratch();
  const on = await run({ name: 'timeline', size: 0.1, frames: 2, seed: 3, root, quiet: true });
  const off = await run({
    name: 'timeline',
    size: 0.1,
    frames: 2,
    seed: 3,
    root,
    lanes: false,
    quiet: true,
  });
  expect(on).toMatch(/-timeline-s0\.1-3$/);
  expect(off).toMatch(/-timeline-s0\.1-off-3$/);
});

test('gives runs of one name started in one second directories of their own', async () => {
  const root = scratch();
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date(2026, 0, 1, 12));
  try {
    const o = { name: 'idle', size: 1, seed: 1, root, quiet: true };
    const [a, b] = await Promise.all([run({ ...o, frames: 2 }), run({ ...o, frames: 3 })]);
    expect(a).not.toBe(b);
    expect(b).toMatch(/-idle-s1-1~2$/);
    const records = (d: string) => readFileSync(join(d, 'frames.jsonl'), 'utf8').trim().split('\n');
    expect(records(a)).toHaveLength(3);
    expect(records(b as string)).toHaveLength(4);
  } finally {
    vi.useRealTimers();
  }
});

test('refuses flags it does not know or cannot read', async () => {
  expect(parse(['--frames', '30', '--seed', '0', '--lanes', 'off'])).toEqual({
    frames: 30,
    seed: 0,
    lanes: false,
  });
  for (const bad of [
    ['--frame', '30'],
    ['--frames=30'],
    ['--frames'],
    ['--frames', '--seed', '1'],
    ['--frames', 'NaN'],
    ['--size', 'Infinity'],
    ['--seed', '-1'],
    ['--lanes', 'no'],
  ]) {
    expect(typeof parse(bad)).toBe('string');
  }
  const err = console.error;
  console.error = () => {};
  try {
    expect(await main(['idle', '--seed', 'NaN'])).toBe(2);
  } finally {
    console.error = err;
  }
});

test.each(['feed', 'deck', 'cues'])(
  'refuses a %s size beyond its limit before claiming a run directory',
  async (name) => {
    const root = scratch();
    await expect(run({ name, size: 1e20, frames: 1, seed: 1, root, quiet: true })).rejects.toThrow(
      'size must be at most',
    );
    const error = vi.spyOn(console, 'error').mockImplementation(() => {});
    try {
      expect(await main([name, '--size', '1e20', '--frames', '1', '--root', root])).toBe(2);
      expect(readdirSync(root)).toEqual([]);
    } finally {
      error.mockRestore();
    }
  },
);

test('finds no scenario named for an object property', async () => {
  const err = console.error;
  console.error = () => {};
  try {
    expect(await main(['constructor'])).toBe(2);
  } finally {
    console.error = err;
  }
  await expect(
    run({ name: 'toString', size: 1, frames: 1, seed: 1, root: scratch(), quiet: true }),
  ).rejects.toThrow(/no scenario/);
});

test('keeps the step error and flushes the records even if cleanup also throws', async () => {
  const root = scratch();
  let closed = 0;
  scenarios.throws = {
    size: 1,
    frames: 10,
    blurb: '',
    make: () => ({
      name: 'throws',
      frameMs: 16,
      width: 0,
      step(f) {
        if (f === 3) throw new Error('step 3');
      },
      read() {},
      stats: () => ({}),
      check: () => [],
      close() {
        closed++;
        throw new Error('close failed too');
      },
    }),
  };
  try {
    await expect(
      run({ name: 'throws', size: 1, frames: 10, seed: 1, root, quiet: true }),
    ).rejects.toThrow('step 3');
  } finally {
    delete scenarios.throws;
  }
  expect(closed).toBe(1);
  const [dir] = readdirSync(root);
  const lines = readFileSync(join(root, dir as string, 'frames.jsonl'), 'utf8')
    .trim()
    .split('\n');
  expect(lines).toHaveLength(4);
  expect(readdirSync(join(root, dir as string))).not.toContain('findings.json');
  expect(digest(join(root, dir as string))).toContain('incomplete capture');
});

test('distinguishes missing and invalid capture headers from a header-only run', () => {
  const root = scratch();
  const path = join(root, 'frames.jsonl');
  for (const text of ['', '{"f":0}', 'truncated']) {
    writeFileSync(path, text);
    expect(() => digest(root)).toThrow(/capture header/);
  }
  writeFileSync(path, '{"header":{"name":"idle","frames":10}}\n');
  expect(digest(root)).toMatch(/records\s+0/);
  expect(digest(root)).toContain('incomplete capture');
});

test('digests windows as the maxima and quantiles of window figures', async () => {
  const root = scratch();
  const out = await run({
    name: 'idle',
    size: 1,
    frames: 30,
    seed: 1,
    root,
    window: 10,
    quiet: true,
  });
  const text = digest(out);
  expect(text).not.toContain('incomplete capture');
  expect(text).toMatch(/step max, max of windows/);
  expect(text).toMatch(/step p50, median of windows/);
});

test('averages the two middle windows in the timing medians', () => {
  const root = scratch();
  writeFileSync(
    join(root, 'frames.jsonl'),
    [
      '{"header":{"name":"idle","frames":2}}',
      '{"from":0,"to":0,"stepP50":9,"readP50":8}',
      '{"from":1,"to":1,"stepP50":1,"readP50":4}',
    ].join('\n'),
  );
  const text = digest(root);
  expect(text).toMatch(/step p50, median of windows +5\.000/);
  expect(text).toMatch(/read p50, median of windows +6\.000/);
});

test('keeps a scenario’s window stats apart from the runner’s own fields', async () => {
  const root = scratch();
  scenarios.counts = {
    size: 1,
    frames: 4,
    blurb: '',
    make: () => ({
      name: 'counts',
      frameMs: 16,
      width: 0,
      step() {},
      read() {},
      stats: () => ({ f: 7, heap: 0 }),
      check: () => [],
      close() {},
    }),
  };
  try {
    const out = await run({
      name: 'counts',
      size: 1,
      frames: 4,
      seed: 1,
      root,
      window: 2,
      quiet: true,
    });
    expect(digest(out)).toMatch(/step p50, median of windows/);
    const rec = JSON.parse(
      readFileSync(join(out, 'frames.jsonl'), 'utf8').split('\n')[1] as string,
    );
    expect(rec.heap).toBeGreaterThan(0);
    expect(rec.stats).toEqual({ f: 7, heap: 0 });
  } finally {
    delete scenarios.counts;
  }
});

test('verifies each frame after reading it and before checking the run', async () => {
  const order: string[] = [];
  scenarios.verifyOrder = {
    size: 1,
    frames: 2,
    blurb: 'verify order',
    make: () => ({
      name: 'verifyOrder',
      frameMs: 1,
      width: 1,
      step: (f) => {
        order.push(`step ${f}`);
      },
      read: () => {
        order.push('read');
      },
      verify: (f) => {
        order.push(`verify ${f}`);
      },
      stats: () => ({}),
      check: () => {
        order.push('check');
        return [];
      },
      close: () => {},
    }),
  };
  try {
    await run({ name: 'verifyOrder', size: 1, frames: 2, seed: 1, root: scratch(), quiet: true });
    expect(order).toEqual(['step 0', 'read', 'verify 0', 'step 1', 'read', 'verify 1', 'check']);
  } finally {
    delete scenarios.verifyOrder;
  }
});

test('rejects oversized aggregation windows before claiming a run directory', async () => {
  const root = scratch();
  await expect(
    run({ name: 'idle', size: 1, frames: 1, seed: 1, root, window: MAX_WINDOW + 1 }),
  ).rejects.toThrow(`--window must be a whole number from 1 to ${MAX_WINDOW}`);
  expect(readdirSync(root)).toEqual([]);
});

test('keeps complete timing rows when the final timing or findings write is interrupted', () => {
  const root = scratch();
  const head = '{"header":{"name":"idle","frames":2}}';
  const first = '{"f":0,"step":13,"read":4}';
  const second = '{"f":1,"step":9,"read":1}';
  writeFileSync(join(root, 'frames.jsonl'), [head, first, '{"f":'].join('\n'));
  expect(digest(root)).toContain('incomplete capture: 1 of 2');
  expect(digest(root)).toContain('13.000');
  writeFileSync(join(root, 'frames.jsonl'), [head, first, second, ''].join('\n'));
  writeFileSync(join(root, 'findings.json'), '[{');
  expect(digest(root)).toContain('incomplete capture: 2 of 2');
});

test.each([2, 0.5])('idle rejects size %s before claiming a capture', async (size) => {
  const root = scratch();
  await expect(run({ name: 'idle', size, frames: 1, seed: 1, root, quiet: true })).rejects.toThrow(
    'size must be 1',
  );
  expect(readdirSync(root)).toEqual([]);
});
