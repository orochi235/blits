import { readFileSync } from 'node:fs';
import { createHistory } from '@weasel-js/history';
import { expect, it } from 'vitest';
import * as blits from '../src/index.js';
import type { HistoryStore, Paged } from '../src/types.js';
// @ts-expect-error: plain JavaScript, so an older build can run it too.
import { decode, play } from './fixtures/store-scene.mjs';

interface Fixture {
  rows: Paged[];
  read: [t: number, ...pose: (number | undefined)[]][];
}

it('reads back a store 2.0.0 wrote, its owner run back over the changes made to what it holds', async () => {
  const { rows, read } = decode(
    readFileSync(new URL('./fixtures/store-2.0.0.json', import.meta.url), 'utf8'),
  ) as Fixture;
  const store: HistoryStore = {
    page() {},
    load: async () => structuredClone(rows),
    cut() {},
  };
  const round = (v: number | undefined) => (v === undefined ? v : Math.round(v * 1e6) / 1e6);
  const was = new Map(read.map(([t, ...pose]) => [t, pose.map(round)]));
  const reads = (probe: { probe(subject: string): unknown }) => {
    const { x, y, z } = probe.probe('a') as Record<string, number | undefined>;
    return [x, y, z].map(round);
  };
  const { m } = play(blits, createHistory, store);
  for (const t of [1500, 890, 800, 760, 740, 600, 420, 390, 280, 250, 210, 100]) {
    await m.prepare(t);
    expect([t, reads(m.project(t))]).toEqual([t, was.get(t)]);
  }
  for (const t of [800, 420, 210]) {
    await m.prepare(t);
    m.seek(t);
    expect([t, reads(m)]).toEqual([t, was.get(t)]);
    // Forward again, over changes its owner ran back behind.
    m.sync(t);
    m.sync(t + 10);
    expect([t + 10, reads(m)]).toEqual([t + 10, was.get(t + 10)]);
  }
});
