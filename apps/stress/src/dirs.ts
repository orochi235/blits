import { readdirSync, rmSync, statSync } from 'node:fs';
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

/** Removes `name`'s runs under `root` past the newest few, leaving any still in flight. */
export function prune(root: string, name: string): void {
  const mine = new RegExp(`^\\d{4}-\\d\\d-\\d\\d-\\d{6}-${name}(-s[\\d.e+-]+(-off)?)?-\\d+$`);
  const now = Date.now();
  const dirs = readdirSync(root)
    .filter((d) => mine.test(d))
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

/** `<stamp>-<name>-s<size>[-off]-<seed>`: concurrent variants of one scenario land apart. */
export function dirName(o: RunName, started: Date): string {
  return `${stamp(started)}-${o.name}-s${o.size}${o.lanes === false ? '-off' : ''}-${o.seed}`;
}

function stamp(now: Date): string {
  const p = (n: number) => String(n).padStart(2, '0');
  const day = `${now.getFullYear()}-${p(now.getMonth() + 1)}-${p(now.getDate())}`;
  return `${day}-${p(now.getHours())}${p(now.getMinutes())}${p(now.getSeconds())}`;
}
