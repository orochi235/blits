import { readFileSync } from 'node:fs';
import { join } from 'node:path';

type Rec = Record<string, number>;

function quantile(xs: number[], q: number): number {
  const s = [...xs].sort((a, b) => a - b);
  return s[Math.min(s.length - 1, Math.floor(q * s.length))] ?? 0;
}

function median(xs: number[]): number {
  xs.sort((a, b) => a - b);
  const lo = xs[Math.floor((xs.length - 1) / 2)] ?? 0;
  const hi = xs[Math.floor(xs.length / 2)] ?? 0;
  return lo + (hi - lo) / 2;
}

function most(xs: readonly number[]): number {
  let m = Number.NEGATIVE_INFINITY;
  for (const x of xs) if (x > m) m = x;
  return xs.length === 0 ? 0 : m;
}

const col = (label: string, v: number) => `${label.padEnd(28)}${v.toFixed(3).padStart(10)}`;

function framesIn(line: string): number {
  if (line === '') throw new Error('frames.jsonl is missing its capture header');
  let head: { name?: unknown; frames?: unknown } | undefined;
  try {
    head = (JSON.parse(line) as { header?: typeof head } | null)?.header;
  } catch {
    throw new Error('frames.jsonl starts with an invalid capture header');
  }
  if (
    typeof head?.name !== 'string' ||
    head.name === '' ||
    typeof head.frames !== 'number' ||
    !Number.isSafeInteger(head.frames) ||
    head.frames < 1
  )
    throw new Error('frames.jsonl starts with an invalid capture header');
  return head.frames;
}

function finished(dir: string): boolean {
  try {
    return Array.isArray(JSON.parse(readFileSync(join(dir, 'findings.json'), 'utf8')));
  } catch {
    return false;
  }
}

export function digest(dir: string): string {
  const lines = readFileSync(join(dir, 'frames.jsonl'), 'utf8').split('\n');
  const frames = framesIn(lines[0] ?? '');
  const tail = lines.pop();
  const all = lines.slice(1).map((l) => JSON.parse(l) as Rec);
  let partial = false;
  if (lines.length > 0 && tail?.trim()) {
    try {
      all.push(JSON.parse(tail) as Rec);
    } catch {
      partial = true;
    }
  }
  const recs = all.filter((r) => !('capped' in r));
  const out: string[] = [`${'records'.padEnd(28)}${String(recs.length).padStart(10)}`];
  const cap = all.find((r) => 'capped' in r);
  if (cap) out.push(`${'capped at frame'.padEnd(28)}${String(cap.capped).padStart(10)}`);
  const last = recs.at(-1);
  const recorded = (last?.to ?? last?.f ?? -1) + 1;
  if (partial || (!cap && recorded !== frames) || !finished(dir))
    out.push(`incomplete capture: ${recorded} of ${frames} frames recorded`);
  const first = recs[0];
  const of = (k: string) => recs.map((r) => r[k] as number);
  if (first && !('from' in first)) {
    const step = of('step');
    const read = of('read');
    out.push(col('step p50', quantile(step, 0.5)), col('step p90', quantile(step, 0.9)));
    out.push(col('step p99', quantile(step, 0.99)), col('step max', most(step)));
    out.push(col('read p50', quantile(read, 0.5)), col('read max', most(read)));
  } else if (first) {
    out.push(col('step p50, median of windows', median(of('stepP50'))));
    out.push(col('step p99, p99 of windows', quantile(of('stepP99'), 0.99)));
    out.push(col('step max, max of windows', most(of('stepMax'))));
    out.push(col('read p50, median of windows', median(of('readP50'))));
    out.push(col('read max, max of windows', most(of('readMax'))));
    out.push(col('heap first (MB)', (first.heap as number) / 1048576));
    out.push(col('heap last (MB)', ((recs[recs.length - 1] as Rec).heap as number) / 1048576));
  }
  return out.join('\n');
}
