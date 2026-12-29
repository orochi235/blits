import { execFileSync } from 'node:child_process';
import {
  createWriteStream,
  mkdirSync,
  readFileSync,
  renameSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { cpus, hostname, loadavg } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { claim, protect, prune, type RunName } from '@stress/dirs';
import { parse, USAGE, windowFault } from '@stress/flags';
import { isKnown } from '@stress/known';
import { type PlayOptions, play } from '@stress/play';
import { createRecorder } from '@stress/records';
import { defaultFrames, playable, scenarios, sizeFault } from '@stress/registry';
import type { Finding, Scenario } from '@stress/scenario';

export interface RunOptions extends RunName, PlayOptions {
  /** Directory runs land in; default `apps/stress/runs`. */
  root?: string;
}

const CAP_BYTES = 50 * 1024 * 1024;
const DEFAULT_ROOT = fileURLToPath(new URL('../runs', import.meta.url));
const REPO = fileURLToPath(new URL('../../../', import.meta.url));

function git(...args: string[]): string | null {
  try {
    return execFileSync('git', args, {
      cwd: REPO,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
    });
  } catch {
    return null;
  }
}

export async function run(o: RunOptions): Promise<string> {
  const entry = scenarios[o.name];
  if (!entry) throw new Error(`no scenario "${o.name}"; have ${Object.keys(scenarios).join(', ')}`);
  const fault = sizeFault(entry, o.size);
  if (fault !== null) throw new RangeError(fault);
  if (!playable(o.frames))
    throw new Error(`frames must be a positive safe integer, not ${o.frames}`);
  if (o.window !== undefined) {
    const window = windowFault(o.window);
    if (window !== null) throw new RangeError(window);
  }
  const rev = git('rev-parse', 'HEAD')?.trim() ?? null;
  const dirty = (git('status', '--porcelain')?.trim().length ?? 0) > 0;
  const root = o.root ?? DEFAULT_ROOT;
  mkdirSync(root, { recursive: true });
  const started = new Date();
  const dir = claim(root, o, started);

  let unprotect: () => void;
  try {
    unprotect = protect(dir);
  } catch (error) {
    rmSync(dir, { recursive: true, force: true });
    throw error;
  }
  try {
    prune(root, o.name);
    return await capture(o, dir, entry, started, rev, dirty);
  } finally {
    unprotect();
  }
}

async function capture(
  o: RunOptions,
  dir: string,
  entry: NonNullable<(typeof scenarios)[string]>,
  started: Date,
  rev: string | null,
  dirty: boolean,
): Promise<string> {
  const records = createRecorder(createWriteStream(join(dir, 'frames.jsonl')), CAP_BYTES, () => {
    if (!o.quiet) console.error('records passed 50 MB; no more written, the run goes on');
  });
  const lanes = o.lanes ?? true;
  let s: Scenario | undefined;
  let failure: { error: unknown } | undefined;
  let findings: Finding[] = [];
  try {
    records.write({
      header: {
        name: o.name,
        size: o.size,
        frames: o.frames,
        seed: o.seed,
        lanes,
        window: o.window ?? null,
        host: hostname(),
        cpus: cpus().length,
        load: loadavg(),
        node: process.version,
        rev,
        dirty,
        started: started.toISOString(),
      },
    });
    s = entry.make({ seed: o.seed, size: o.size, lanes, frames: o.frames });
    await play(s, o, records, dir);
    findings = await s.check();
  } catch (error) {
    failure = { error };
  }
  try {
    s?.close();
  } catch (error) {
    failure ??= { error };
  }
  try {
    await records.end();
  } catch (error) {
    failure ??= { error };
  }
  if (failure) throw failure.error;
  const findingsPath = join(dir, 'findings.json');
  const temp = `${findingsPath}.tmp`;
  writeFileSync(temp, `${JSON.stringify(findings, null, 2)}\n`);
  renameSync(temp, findingsPath);
  if (!o.quiet) {
    for (const x of findings) {
      const label = x.kind === 'fail' && isKnown(x.key) ? `known (${x.key})` : x.kind;
      console.error(`${label}${x.at === undefined ? '' : ` @${x.at}`}: ${x.what}`);
    }
  }
  return dir;
}

export async function main(argv: string[]): Promise<number> {
  const [name, ...rest] = argv;
  if (!name || name.startsWith('--')) {
    console.error(`${USAGE}\nscenarios: ${Object.keys(scenarios).join(', ')}`);
    return 2;
  }
  const entry = scenarios[name];
  if (!entry) {
    console.error(`no scenario "${name}"; have ${Object.keys(scenarios).join(', ')}`);
    return 2;
  }
  const flags = parse(rest);
  if (typeof flags === 'string') {
    console.error(`${flags}\n${USAGE}`);
    return 2;
  }
  const size = flags.size ?? entry.size;
  const fault = sizeFault(entry, size);
  if (fault !== null) {
    console.error(`--size ${size}: ${fault}`);
    return 2;
  }
  const frames = flags.frames ?? defaultFrames(entry, size);
  if (!playable(frames)) {
    console.error(`--size ${size} makes ${frames} frames, not a count a run can play`);
    return 2;
  }
  const dir = await run({
    name,
    size,
    frames,
    seed: flags.seed ?? 1,
    window: flags.window ?? entry.window,
    lanes: flags.lanes,
    root: flags.root,
  });
  console.log(dir);
  const found = JSON.parse(readFileSync(join(dir, 'findings.json'), 'utf8')) as Finding[];
  return found.some((x) => x.kind === 'fail' && !isKnown(x.key)) ? 1 : 0;
}
