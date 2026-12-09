import { spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, it } from 'vitest';

const stress = (...args: string[]) =>
  spawnSync(process.execPath, ['apps/stress/scripts/stress.mjs', ...args], { encoding: 'utf8' });

it('accepts printed dash-prefixed paths, rejects empty paths, and reports run failures', () => {
  const root = mkdtempSync('-captures-');
  try {
    const run = stress('idle', '--frames', '1', '--root', root);
    expect(run.status).toBe(0);
    const capture = run.stdout.trim();
    expect(capture.startsWith('-captures-')).toBe(true);
    const digest = stress('digest', capture);
    expect(digest.status).toBe(0);
    expect(digest.stdout).toContain('records');
    expect(stress('digest', '').status).toBe(2);

    const blocked = join(root, 'blocked');
    writeFileSync(blocked, 'not a directory');
    const failed = stress('idle', '--frames', '1', '--root', blocked);
    expect(failed.status).toBe(1);
    expect(failed.stderr).toContain('stress run:');
    expect(failed.stderr).toContain(blocked);
    expect(failed.stderr).not.toContain('at mkdirSync');
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
}, 20_000);
