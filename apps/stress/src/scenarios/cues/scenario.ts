import {
  type Handle,
  keys,
  kit,
  type Level,
  level,
  max,
  mix,
  patch,
  sum,
  type VoiceSpec,
} from '@msb235/blits';
import type { Finding, Make, Scenario } from '@stress/scenario';
import { createHistory as tape } from '@weasel-js/history';
import { model } from './model';
import { BACK_MS, type Cue, FRAME_MS, GROUPS, groupOf, recent, type Show, show } from './script';
import { draw } from './view';

interface Fixture {
  i: number;
}
interface Pose {
  level: number;
  hue: number;
}

const STAGE = kit<Pose>({ level: max(), hue: sum() });
const TOLERANCE = 1e-6;

/** One cue on stage: a voice per distinct level, all under one name. */
interface Playing {
  index: number;
  handles: Handle<Fixture>[];
  followed?: boolean;
}

export const MAX_CUES_SIZE = 10;

export const cues: Make = ({ seed, size, lanes }) => {
  if (!Number.isFinite(size) || size <= 0 || size > MAX_CUES_SIZE)
    throw new RangeError(`cues size must be positive and at most ${MAX_CUES_SIZE}`);
  return cueDesk(show(seed, size), lanes);
};

export function cueDesk(sheet: Show, lanes?: boolean): Scenario {
  const n = sheet.fixtures;
  const count = sheet.cues.length;
  const fixtures: Fixture[] = Array.from({ length: n }, (_, i) => ({ i }));
  const m = mix<Fixture, Pose>(STAGE, { name: 'cues', lanes, history: { ms: 60_000, tape } });
  const columns = { level: new Float64Array(n), hue: new Float64Array(n) };
  const reference = model(sheet);
  const found: Finding[] = [];
  const failed = new Set<number>();
  const faders: Level<Fixture>[] = [];
  for (let g = 0; g < GROUPS; g++) {
    const fader = level<Fixture>(0);
    faders.push(fader);
    const preset = sheet.presets[g] as Float64Array;
    m.cue({
      patch: patch<Fixture, Pose>(1000, (_p, x) => ({ level: preset[x.i] as number }), {
        writes: ['level'],
      }),
      subjects: fixtures.filter((x) => groupOf(x.i) === g),
      loop: true,
      weight: fader,
      name: `fader${g}`,
    });
  }
  let running: Handle<Fixture>[] = [];
  let chain: Playing[] = [];
  let current = -1;
  let gos = 0;
  let backs = 0;
  /** GOs pressed while a fade still ran, and follows that went by themselves. */
  let mid = 0;
  let follows = 0;

  /** Cues `cue` as one voice per distinct level among its fixtures. */
  function place(
    cue: Cue,
    name: string,
    how: (level: number, hue: number) => VoiceSpec<Fixture, Pose>,
  ) {
    const by = new Map<number, Fixture[]>();
    for (const x of fixtures) {
      const l = cue.levels[x.i] as number;
      const at = by.get(l);
      if (at) at.push(x);
      else by.set(l, [x]);
    }
    const handles: Handle<Fixture>[] = [];
    for (const [l, subjects] of by) {
      const h = m.cue({ ...how(l, cue.hue), subjects, loop: false, freeze: 'after', name });
      handles.push(h);
      running.push(h);
    }
    return handles;
  }

  /** The cue the stack last started: the latest in the chain that is no longer waiting. */
  function live(): number {
    for (let j = chain.length - 1; j > 0; j--) {
      const p = chain[j] as Playing;
      if (p.handles[0]?.state !== 'pending') return p.index;
    }
    return chain[0]?.index ?? current;
  }

  function go(): void {
    gos++;
    current = live();
    if (running.some((h) => h.state === 'live' || h.state === 'fading')) mid++;
    for (const h of running) {
      if (h.state === 'fading') h.weight = 0;
      else if (h.state !== 'done') h.fade({ over: 0 });
    }
    running = [];
    const k = (current + 1) % count;
    const names: string[] = [];
    const ks: number[] = [];
    for (let j = k; ; j = (j + 1) % count) {
      names.push(`go${gos}q${j}`);
      ks.push(j);
      const next = (j + 1) % count;
      if (next === k || (sheet.cues[next] as Cue).follow === undefined) break;
    }
    chain = ks.map((j, a) => {
      const cue = sheet.cues[j] as Cue;
      const handles = place(cue, names[a] as string, (l, hue) => ({
        patch: keys<Fixture, Pose>(cue.fadeMs, [{ at: 1, delta: { level: l, hue } }], {
          ease: 'linear',
        }),
        from: 'current',
        anchor: {
          ...(a > 0
            ? { start: { of: names[a - 1] as string, mark: 'coast', by: cue.follow as number } }
            : {}),
          ...(a < ks.length - 1 ? { out: { of: names[a + 1] as string, mark: 'start' } } : {}),
        },
      }));
      return { index: j, handles };
    });
    current = k;
  }

  function back(): void {
    current = live();
    if (current <= 0) return;
    backs++;
    for (const h of running) {
      if (h.state === 'pending') h.fade({ over: 0 });
      else if (h.state === 'live' || h.state === 'frozen') h.fade({ over: BACK_MS });
    }
    running = running.filter((h) => h.state !== 'done');
    current--;
    const cue = sheet.cues[current] as Cue;
    const name = `back${backs}q${current}`;
    const handles = place(cue, name, (l, hue) => ({
      patch: keys<Fixture, Pose>(BACK_MS, [
        { at: 0, delta: { level: l, hue } },
        { at: 1, delta: { level: l, hue } },
      ]),
      fade: { in: BACK_MS },
    }));
    chain = [{ index: current, handles }];
  }

  /** The desk sends every frame, as DMX goes out, so what a fade reads it left from is the same however the page draws. */
  function step(f: number): void {
    for (const op of sheet.at(f)) {
      if (op.kind === 'fader') faders[op.group]?.set(op.to);
      else if (op.kind === 'back') back();
      else go();
    }
    m.sync(f * FRAME_MS);
    m.pull(fixtures, columns);
    for (let j = chain.length - 1; j > 0; j--) {
      const p = chain[j] as Playing;
      if (p.followed) break;
      if (p.handles[0]?.state === 'pending') continue;
      p.followed = true;
      follows++;
    }
    if (f % 600 === 0) running = running.filter((h) => h.state !== 'done');
  }

  function readInto(out: Float64Array): void {
    out.set(columns.level, 0);
    out.set(columns.hue, n);
  }

  const at = (k: number) => `fixture ${k % n} ${k < n ? 'level' : 'hue'}`;

  const near = (v: number, want: number) =>
    Math.abs(v - want) <= TOLERANCE * Math.max(1, Math.abs(want));

  /** Compares the frame before either the desk or the reference moves on. */
  function verify(f: number): void {
    reference.step(f);
    for (let k = 0; k < n * 2; k++) {
      if (failed.has(k)) continue;
      const v = (k < n ? columns.level[k] : columns.hue[k - n]) as number;
      const want = (k < n ? reference.level[k] : reference.hue[k - n]) as number;
      if (near(v, want)) continue;
      failed.add(k);
      found.push({
        kind: 'fail',
        at: f,
        what: `frame ${f}, ${at(k)}: blits ${v}, model ${want}; recent: ${recent(sheet, f).join('; ')}`,
      });
    }
  }

  const scenario: Scenario = {
    name: 'cues',
    frameMs: FRAME_MS,
    width: n * 2,
    step,
    read: readInto,
    stats: () => ({ voices: m.voices().length, cue: live(), gos, backs, mid, follows }),
    verify,
    check: () => found.slice(),
    draw: (ctx, w, h) => draw(ctx, w, h, columns.level, columns.hue),
    close: () => m.close(),
  };
  return scenario;
}
