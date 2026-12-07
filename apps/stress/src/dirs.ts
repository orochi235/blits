import { mkdirSync, readdirSync, rmSync, statSync, utimesSync } from 'node:fs';
import { join } from 'node:path';

/** What a run directory is named for. */
export interface RunName {
  name: string;
  size: number;
  seed: number;
  lanes?: boolean;
}

const KEEP = 5;
/** A directory touched this recently may belong to a run still going, so prune leaves it. */
const IN_FLIGHT_MS = 10 * 60_000;

/**
 * Marks a run directory as still in flight, so prune leaves it. Appending to a file inside never
 * moves the directory's own mtime, which is all prune reads.
 */
export function touch(dir: string): void {
  const now = new Date();
  utimesSync(dir, now, now);
}

/** Removes `name`'s runs under `root` past the newest few, leaving any still in flight. */
export function prune(root: string, name: string): void {
  const mine = new RegExp(
    `^\\d{4}-\\d\\d-\\d\\d-\\d{6}-${name}(-s[\\d.e+-]+(-off)?)?-\\d+(~\\d+)?$`,
  );
  const now = Date.now();
  const dirs = readdirSync(root, { withFileTypes: true })
    .filter((entry) => entry.isDirectory() && mine.test(entry.name))
    .map((entry) => entry.name)
    .flatMap((d) => {
      // Another run's prune may remove it between the listing and here.
      const t = statSync(join(root, d), { throwIfNoEntry: false })?.mtimeMs;
      return t === undefined ? [] : [{ d, t }];
    })
    .sort((a, b) => b.t - a.t);
  for (const { d, t } of dirs.slice(KEEP - 1)) {
    if (now - t < IN_FLIGHT_MS) continue;
    rmSync(join(root, d), { recursive: true, force: true });
  }
}

/**
 * Creates `o`'s run directory under `root` and returns its path. A run that would share another's
 * name, started the same second, takes `~2`, `~3`, and so on after it.
 */
export function claim(root: string, o: RunName, started: Date): string {
  const base = join(root, dirName(o, started));
  for (let n = 1; ; n++) {
    const dir = n === 1 ? base : `${base}~${n}`;
    try {
      mkdirSync(dir);
      return dir;
    } catch (e) {
      if ((e as NodeJS.ErrnoException).code !== 'EEXIST') throw e;
    }
  }
}

/** `<stamp>-<name>-s<size>[-off]-<seed>`: concurrent variants of one scenario land apart. */
export function dirName(o: RunName, started: Date): string {
  return `${stamp(started)}-${o.name}-s${o.size}${o.lanes === false ? '-off' : ''}-${o.seed}`;
}

function stamp(now: Date): string {
  const p = (n: number) => String(n).padStart(2, '0');
  const day = `${now.getFullYear()}-${p(now.getMonth() + 1)}-${p(now.getDate())}`;
  return `${day}-${p(now.getHours())}${p(now.getMinutes())}${p(now.getSeconds())}`;
}
