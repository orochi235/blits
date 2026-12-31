import { execFileSync, spawn } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { closeSync, existsSync, mkdirSync, openSync, readFileSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';

const script = fileURLToPath(import.meta.url);
const root = fileURLToPath(new URL('../', import.meta.url));
const config = fileURLToPath(new URL('./skulkr-delve.config.mjs', import.meta.url));
const first = (...paths) => paths.find((path) => existsSync(path)) ?? paths.at(-1);
const bin =
  process.env.SCOUR_BIN ??
  process.env.SKULKR_BIN ??
  first(join(root, '../scour/bin/scour.mjs'), join(root, '../skulkr/bin/skulkr.mjs'));
const state = join(homedir(), '.local/state');
const runs = join(first(join(state, 'scour/blits'), join(state, 'skulkr/blits')), 'delve-batches');
const [command, id, ...args] = process.argv.slice(2);
const usage =
  'Usage: node scripts/skulkr-delve.mjs start [--parallel N] [--passes N] | status <batch-id> | stop <batch-id>';

function start(parallel, passes) {
  const areas = execFileSync(process.execPath, [bin, 'area', 'ls'], {
    cwd: root,
    encoding: 'utf8',
  })
    .trim()
    .split('\n')
    .filter(Boolean)
    .map((line) => line.split(/\s+/)[0]);
  if (!areas.length) throw new Error('Skulkr reported no audit areas');

  const batchId = randomUUID();
  const dir = join(runs, batchId);
  mkdirSync(dir, { recursive: true });
  const log = join(dir, 'run.log');
  const fd = openSync(log, 'wx');
  try {
    const lanes = Math.min(parallel, areas.length);
    const supervisor = spawn(
      process.execPath,
      [script, 'supervise', batchId, String(lanes), passes ?? '', ...areas],
      {
        cwd: root,
        detached: true,
        stdio: ['ignore', fd, fd],
      },
    );
    supervisor.unref();
  } finally {
    closeSync(fd);
  }
  console.log(
    `Batch ${batchId} queued for ${areas.length} areas, up to ${Math.min(parallel, areas.length)} at once\n${log}`,
  );
}

async function supervise(dir, parallel, passes, areas) {
  const stop = join(dir, 'stop');
  const result = join(dir, 'result.json');
  if (existsSync(stop)) {
    writeFileSync(result, JSON.stringify({ state: 'stopped' }));
    return;
  }

  const passArgs = passes ? ['--by', 'spread', '--passes', passes, '--force'] : ['--by', 'finish'];
  const active = new Set();
  const outcomes = [];
  let nextArea = 0;
  let stopRequested = false;
  const poll = setInterval(() => {
    if (!stopRequested && existsSync(stop)) {
      stopRequested = true;
      for (const child of active) child.kill('SIGTERM');
    }
  }, 250);
  const work = async () => {
    while (!stopRequested && !existsSync(stop) && nextArea < areas.length) {
      const area = areas[nextArea++];
      const child = spawn(
        process.execPath,
        [bin, 'delve', 'run', area, '--now', ...passArgs, '--root', root, '--config', config],
        { cwd: root, stdio: 'inherit' },
      );
      active.add(child);
      const outcome = await new Promise((resolve) => {
        child.once('close', (code, signal) => resolve({ area, code, signal }));
        child.once('error', (error) => console.error(`${area}: ${error.message}`));
      });
      active.delete(child);
      outcomes.push(outcome);
    }
  };
  try {
    await Promise.all(Array.from({ length: parallel }, () => work()));
  } finally {
    clearInterval(poll);
  }
  const failed = outcomes.filter(({ code }) => code !== 0).map(({ area }) => area);
  const stopped = stopRequested || existsSync(stop);
  const state = stopped ? 'stopped' : failed.length ? 'failed' : 'completed';
  console.log(`Batch ${state}. Processed ${outcomes.length} of ${areas.length} areas.`);
  if (failed.length) console.log(`Areas with unsuccessful runs: ${failed.join(', ')}`);
  writeFileSync(result, JSON.stringify({ state, outcomes }));
}

try {
  if (command === 'start') {
    const { values } = parseArgs({
      args: process.argv.slice(3),
      options: { parallel: { type: 'string', default: '1' }, passes: { type: 'string' } },
    });
    for (const value of Object.values(values)) {
      if (!/^\d+$/.test(value) || !Number.isSafeInteger(Number(value)) || Number(value) < 1) {
        throw new Error(usage);
      }
    }
    start(Number(values.parallel), values.passes);
  } else {
    if (!id || !/^[0-9a-f-]{36}$/.test(id)) throw new Error(usage);
    const dir = join(runs, id);
    const log = join(dir, 'run.log');
    if (!existsSync(log)) throw new Error(`Unknown batch ${id}`);
    const result = join(dir, 'result.json');
    const stop = join(dir, 'stop');
    switch (command) {
      case 'supervise':
        await supervise(dir, Number(args[0]), args[1], args.slice(2));
        break;
      case 'status': {
        const state = existsSync(result)
          ? JSON.parse(readFileSync(result, 'utf8')).state
          : existsSync(stop)
            ? 'stop requested'
            : 'running';
        const lines = readFileSync(log, 'utf8').trim().split('\n').slice(-8).join('\n');
        console.log(`Batch ${id} is ${state}\n${log}\n${lines}`);
        break;
      }
      case 'stop':
        if (!existsSync(result)) writeFileSync(stop, '');
        console.log(existsSync(result) ? 'Batch has ended' : 'Batch stop requested');
        break;
      default:
        throw new Error(usage);
    }
  }
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
