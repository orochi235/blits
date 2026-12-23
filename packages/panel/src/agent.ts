import { type Finder, type Hold, type Watched, type WatchedFrame, watched } from '@msb235/blits';
import { Circles, type Ring, type Screen } from './circles.js';
import { Delivery } from './delivery.js';
import { Ids, sameSubject } from './ids.js';
import { marksOf } from './marks.js';
import { offered } from './offer.js';
import { picking } from './picking.js';
import type {
  Command,
  Event,
  HoldInfo,
  MixInfo,
  Source,
  SubjectInfo,
  VoiceInfo,
} from './protocol.js';

import { BACKFILL_MS, backfill, sampleOf } from './samples.js';

/** What the page side of the panel can be told about the app; `offer()` tells it the same from afar. */
export interface AgentOptions {
  /**
   * The subject under a point in client coordinates, for scenes the DOM cannot see into.
   * Return undefined for a miss. Pick a subject whose value is undefined from the subject list.
   */
  pick?: (x: number, y: number) => unknown;
  /** Where a subject is on screen, in client coordinates; a DOM element's own box otherwise. */
  outline?: (subject: unknown) => DOMRect | undefined;
  /**
   * Where a point in the positions the mix was given (`mix.plot`) is on screen, in client
   * coordinates, for drawing a bounded voice's circle; the same numbers otherwise.
   */
  screen?: Screen;
  /** The panel's own element: picking on the page passes over it. */
  ignore?: Element;
}

type Bound = { readonly x: number; readonly y?: number; readonly z?: number; readonly r: number };

function ringOf(
  within: Bound | Finder | undefined,
): { x: number; y: number; r: number } | undefined {
  if (within === undefined || 'find' in within || within.y === undefined || within.z !== undefined)
    return undefined;
  return { x: within.x, y: within.y, r: within.r };
}

const knows = (e: Watched, subject: unknown): boolean =>
  e.knows?.(subject) ?? e.subjects().includes(subject);
/** How often the subject list and the voices' weights are sent, ms. */
const LIST_MS = 500;
const VOICES_MS = 250;
/**
 * The page side of the panel: finds the mixes, watches the one picked, holds its clock, and picks
 * and outlines subjects on the page. Speaks only in the protocol's plain data.
 */
export function agent(opts: AgentOptions = {}): Source & { dispose(): void } {
  const delivery = new Delivery();
  const ids = new Ids();
  const registry = watched();
  // The picked mix by id, looked up each time: holding its entry would keep it alive.
  let curId: number | null = null;
  // The picked mix's name, which outlives it, for a hold waiting on a rebuild.
  let curName: string | null = null;
  let picked: { subject: unknown } | null = null;
  let unwatch: (() => void) | null = null;
  let hold: Hold | null = null;
  let holdFrontier = -Infinity;
  /**
   * A hold whose mix closed with no other mix on its clock to keep it, waiting for a mix of the
   * same name to come back before the next frame, as an app's rebuild makes it again.
   */
  let rehold: { name: string; rate: number; cancel(): void } | null = null;
  /** The highest `seq` of the seeks handled. */
  let sought = 0;
  let seekAck: NonNullable<HoldInfo['seekAck']> | null = null;
  /** The `seq` of the arm command that armed picking, the latest while it stays armed. */
  let armSeq: number | undefined;
  let lastList = '';
  let voicesAt = Number.NEGATIVE_INFINITY;
  let lastMarks = '';
  let owners = new Map<unknown, number>();
  /** What each voice was cued with, by handle id; a voice's name, tags and track never change. */
  const named = new Map<
    number,
    {
      name: string | null;
      tags: string[];
      track: string | null;
      within: Bound | Finder | undefined;
    }
  >();
  const circles = new Circles();
  let circling = false;
  let disposed = false;

  // Every way in here is a `delivery.unit`: what it emits waits for the change to be whole.
  const emit = (event: Event) => delivery.emit(event);
  const entries = () => registry.entries();
  const byId = (id: number) => entries().find((e) => e.id === id);
  const current = (): Watched | null => (curId === null ? null : (byId(curId) ?? null));

  const mixInfo = (e: Watched): MixInfo => ({
    id: e.id,
    name: e.name ?? `mix ${e.id}`,
    release: e.release,
    channels: [...e.channels],
    history: e.history === undefined ? null : { ...e.history },
    grid: gridOf(e),
  });
  // A mix from a release before grids reads none.
  const gridOf = (e: Watched): number => (e.mix as { grid?: number }).grid ?? 0;
  /** The grid each listed mix was last sent with, so a change resends the list. */
  let gridsSent = '';
  const sendMixes = () => {
    const mixes = entries().map(mixInfo);
    gridsSent = JSON.stringify(mixes.map((m) => m.grid));
    emit({ kind: 'mixes', mixes });
  };

  const holdInfo = (): HoldInfo => {
    const entry = current();
    const grid = entry === null ? 0 : gridOf(entry);
    if (hold !== null) {
      const mix = entry?.mix;
      const now = hold.now;
      if (now > holdFrontier) holdFrontier = now;
      return {
        state: 'held',
        frontier: holdFrontier,
        rate: hold.rate,
        now,
        grid,
        shown: entry?.sampled ?? now,
        canStep:
          Number.isFinite(now) &&
          (mix === undefined ||
            mix.rate !== 0 ||
            mix.ramping != null ||
            entry?.history?.tape === true),
        reach: hold.reach,
        seek: sought,
        seekAck,
      };
    }
    const now = entry?.mix.now ?? Number.NaN;
    return {
      state: entry?.held ? 'elsewhere' : 'free',
      rate: 1,
      now,
      grid,
      shown: entry?.sampled ?? now,
      reach: now,
      seek: sought,
      seekAck,
    };
  };
  const sendHold = () => {
    if (JSON.stringify(entries().map(gridOf)) !== gridsSent) sendMixes();
    emit({ kind: 'hold', hold: holdInfo() });
  };

  const voices = (): VoiceInfo[] => {
    const e = current();
    if (e === null) return [];
    const handles = e.mix.voices();
    const live = new Set(handles.map((h) => h.id));
    for (const id of named.keys()) if (!live.has(id)) named.delete(id);
    return handles.map((h) => {
      let v = named.get(h.id);
      if (v === undefined) {
        const cued = e.voice(h);
        v = {
          name: cued?.name ?? null,
          tags: [...(cued?.tags ?? [])],
          track: cued?.track ?? null,
          within: cued?.within,
        };
        named.set(h.id, v);
      } else if (v.within === undefined) {
        // An `around` voice cued before `plot` is bounded once the mix has indices.
        v.within = e.voice(h)?.within;
      }
      let weight = Number.NaN;
      if (picked !== null)
        try {
          weight = h.weightOf(picked.subject);
        } catch {}
      return {
        id: h.id,
        name: v.name,
        tags: [...v.tags],
        track: v.track,
        state: h.state,
        weight,
        bounded: v.within !== undefined,
        circled: ringOf(v.within) !== undefined,
      };
    });
  };
  const sendVoices = () => {
    voicesAt = Date.now();
    emit({ kind: 'voices', voices: voices() });
    sendMarks();
  };

  const drawCircles = () => {
    const e = current();
    if (!circling || e === null) return circles.clear();
    const rings: Ring[] = [];
    for (const h of e.mix.voices()) {
      const c = ringOf(named.get(h.id)?.within);
      if (c !== undefined) rings.push({ voice: h.id, ...c });
    }
    circles.draw(rings, opts.screen ?? offered().screen);
  };
  const circle = (on: boolean) => {
    circling = on;
    sendVoices();
    drawCircles();
    emit({ kind: 'circles', on });
  };

  const sendMarks = () => {
    const e = current();
    const list = e === null ? [] : marksOf(e, BACKFILL_MS);
    const text = JSON.stringify(list);
    if (text === lastMarks) return;
    lastMarks = text;
    emit({ kind: 'marks', marks: list });
  };

  const subjectList = (e: Watched): SubjectInfo[] =>
    e.subjects().map((s) => ({ id: ids.of(s), label: e.label(s) }));

  /** Sends the subject list where it changed, and notes which mix lists each subject. */
  const sendSubjects = (prepared?: SubjectInfo[]) => {
    if (disposed) return;
    const next = new Map<unknown, number>();
    const e = current();
    for (const x of entries()) for (const s of x.subjects()) if (!next.has(s)) next.set(s, x.id);
    if (e !== null) for (const s of e.subjects()) next.set(s, e.id);
    owners = next;
    ids.prune((s) => next.has(s) || (picked !== null && sameSubject(s, picked.subject)));
    // With no mix picked, an empty list, as a new subscriber is sent.
    const list = e === null ? [] : (prepared ?? subjectList(e));
    // The app's `labelOf` can dispose.
    if (disposed) return;
    const text = JSON.stringify(list);
    if (text === lastList) return;
    lastList = text;
    emit({ kind: 'subjects', subjects: list });
  };

  const onFrame = delivery.unit((frame: WatchedFrame<unknown, unknown>) => {
    const e = current();
    if (e === null) return;
    if (picked !== null) {
      const s = sampleOf(e, frame, picked.subject);
      if (s !== null) emit({ kind: 'samples', samples: [s], reset: false });
    }
    if (Date.now() - voicesAt >= VOICES_MS) sendVoices();
    drawCircles();
    sendHold();
  });

  const freeHold = () => {
    // Let go of it first: a hold whose free throws is freed all the same.
    const h = hold;
    hold = null;
    holdFrontier = -Infinity;
    h?.free();
  };

  const takeHold = (entry: Watched): Hold | null => {
    const next = entry.hold();
    if (disposed || curId !== entry.id || hold !== null) {
      next.free();
      return null;
    }
    hold = next;
    holdFrontier = -Infinity;
    return next;
  };

  const pickMix = (id: number | null) => {
    const e = id === null ? undefined : byId(id);
    const prepared = e === undefined ? undefined : subjectList(e);
    if (hold !== null && (e === undefined || !hold.mixes.includes(e.mix))) freeHold();
    unwatch?.();
    unwatch = null;
    curId = e?.id ?? null;
    curName = e?.name ?? null;
    picked = null;
    lastList = '';
    lastMarks = '';
    named.clear();
    if (e !== undefined) unwatch = e.watch(onFrame);
    emit({ kind: 'picked', mix: curId, subject: null });
    emit({ kind: 'samples', samples: [], reset: true });
    sendSubjects(prepared);
    sendVoices();
    drawCircles();
    sendHold();
  };

  const pickSubject = (id: number | null) => {
    const e = current();
    const candidate = id === null || !ids.has(id) ? null : { subject: ids.get(id) };
    picked = e !== null && candidate !== null && knows(e, candidate.subject) ? candidate : null;
    emit({ kind: 'picked', mix: e?.id ?? null, subject: picked === null ? null : id });
    emit({
      kind: 'samples',
      samples: e !== null && picked !== null ? backfill(e, picked.subject) : [],
      reset: true,
    });
    sendVoices();
  };

  const arming = (on: boolean): Event =>
    armSeq === undefined ? { kind: 'arming', on } : { kind: 'arming', on, seq: armSeq };
  const page = picking(opts, {
    unit: (fn) => delivery.unit(fn),
    owner: (subject) => {
      const e = current();
      if (e !== null && knows(e, subject)) return e.id;
      const live = entries();
      const listed = live.find((x) => x.id === owners.get(subject));
      if (listed !== undefined && knows(listed, subject)) return listed.id;
      return live.find((x) => knows(x, subject))?.id;
    },
    arming: (on) => {
      if (on) sendSubjects();
      emit(arming(on));
    },
    picked: (s, e) => {
      if (curId !== e) pickMix(e);
      sendSubjects();
      if (disposed) return;
      pickSubject(ids.of(s));
    },
  });
  const { arm, outline } = page;

  const send = delivery.unit((c: Command) => {
    if (disposed) return;
    switch (c.kind) {
      case 'mix':
        pickMix(c.id);
        return;
      case 'subject':
        pickSubject(c.id);
        return;
      case 'hold':
        if (!c.on) freeHold();
        else if (hold === null)
          try {
            const entry = current();
            if (entry !== null) takeHold(entry);
          } catch {}
        sendHold();
        return;
      case 'rate':
        try {
          if (hold !== null) hold.rate = c.rate;
        } catch {}
        sendHold();
        return;
      case 'step':
        try {
          hold?.step(c.ms);
        } catch {}
        sendHold();
        return;
      case 'grid':
        try {
          const m = current()?.mix;
          // A mix from a release before `setGrid` holds with the transport's grid alone.
          if (hold !== null && 'setGrid' in hold) hold.setGrid(c.grid, m);
          else if (hold !== null) (hold as Hold).grid = c.grid;
          else if (m !== undefined && 'grid' in m) m.grid = c.grid;
        } catch {}
        sendHold();
        return;
      case 'seek':
        try {
          hold?.seek(c.to);
        } catch {}
        if (c.seq !== undefined && c.seq > sought) sought = c.seq;
        seekAck =
          c.viewer !== undefined && c.seq !== undefined ? { viewer: c.viewer, seq: c.seq } : null;
        sendHold();
        return;
      case 'arm':
        if (c.on && (!page.armed() || (c.seq ?? 0) > (armSeq ?? 0))) armSeq = c.seq;
        arm(c.on);
        return;
      case 'circles':
        circle(c.on);
        return;
      case 'outline':
        outline(c.subject === null || !ids.has(c.subject) ? null : { subject: ids.get(c.subject) });
        return;
    }
  });

  /** With nothing picked and one mix on the page, there is nothing to choose: pick it. */
  const pickOnly = () => {
    const [only, ...rest] = entries();
    if (curId === null && only !== undefined && rest.length === 0) pickMix(only.id);
  };

  /** Puts the hold `rehold` remembers on mix `id`, the first of its name to come back. */
  const adopt = delivery.unit((id: number) => {
    const was = rehold;
    const e = byId(id);
    if (was === null || e === undefined || disposed) return;
    was.cancel();
    rehold = null;
    pickMix(id);
    if (disposed || curId !== id) return;
    try {
      const next = takeHold(e);
      if (next !== null) next.rate = was.rate;
    } catch {}
    sendHold();
  });
  /** Remembers the hold on `name`'s mix, which just closed, until the next frame. */
  const remember = (name: string, rate: number) => {
    rehold?.cancel();
    const frame =
      typeof requestAnimationFrame === 'function'
        ? requestAnimationFrame(() => {
            rehold = null;
          })
        : null;
    const timer =
      frame === null
        ? setTimeout(() => {
            rehold = null;
          }, 0)
        : null;
    rehold = {
      name,
      rate,
      cancel: () => {
        if (frame !== null) cancelAnimationFrame(frame);
        if (timer !== null) clearTimeout(timer);
      },
    };
  };

  const offRegistry = registry.on(
    delivery.unit((change) => {
      sendMixes();
      if (disposed) return;
      if (change.kind === 'gone' && curId === change.id) {
        const members = hold?.mixes;
        const replacement = members && entries().find((entry) => members.includes(entry.mix));
        if (replacement === undefined && hold !== null && curName !== null)
          remember(curName, hold.rate);
        pickMix(replacement?.id ?? null);
      }
      // Adopted once the app's code that made it has run, so its first frames play unheld.
      if (change.kind === 'add' && rehold !== null && change.entry.name === rehold.name) {
        const { id } = change.entry;
        const waiting = rehold;
        queueMicrotask(() => {
          if (rehold === waiting) adopt(id);
        });
      }
      if (!disposed)
        try {
          pickOnly();
        } catch {}
    }),
  );
  const timer = setInterval(
    delivery.unit(() => sendSubjects()),
    LIST_MS,
  );
  const dispose = delivery.unit(() => {
    if (disposed) return;
    disposed = true;
    delivery.drop();
    clearInterval(timer);
    rehold?.cancel();
    rehold = null;
    offRegistry();
    const stop = unwatch;
    unwatch = null;
    const errors: unknown[] = [];
    for (const clean of [
      () => arm(false),
      freeHold,
      stop,
      () => outline(null),
      () => circles.clear(),
      () => delivery.end(),
    ])
      try {
        clean?.();
      } catch (err) {
        errors.push(err);
      }
    owners.clear();
    named.clear();
    ids.prune(() => false);
    picked = null;
    curId = null;
    if (errors.length > 0) throw errors[0];
  });
  // Picking the sole mix runs the app's code, its `labelOf` among it: a throw takes back every
  // hook made so far, since no one gets a dispose to call.
  try {
    pickOnly();
  } catch (e) {
    dispose();
    throw e;
  }

  return {
    subscribe(fn) {
      if (disposed) return () => {};
      return delivery.subscribe(fn, (first) => {
        first({ kind: 'mixes', mixes: entries().map(mixInfo) });
        first({
          kind: 'picked',
          mix: curId,
          subject: picked === null ? null : ids.of(picked.subject),
        });
        first({ kind: 'hold', hold: holdInfo() });
        first({ kind: 'circles', on: circling });
        first(arming(page.armed()));
        const e = current();
        first({
          kind: 'samples',
          samples: e !== null && picked !== null ? backfill(e, picked.subject) : [],
          reset: true,
        });
        first({ kind: 'subjects', subjects: e === null ? [] : subjectList(e) });
        first({ kind: 'voices', voices: voices() });
        first({ kind: 'marks', marks: e === null ? [] : marksOf(e, BACKFILL_MS) });
      });
    },
    send,
    dispose,
  };
}
