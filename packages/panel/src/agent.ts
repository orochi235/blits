import { type Finder, type Hold, type Watched, type WatchedFrame, watched } from '@msb235/blits';
import { Circles, type Ring, type Screen } from './circles.js';
import { Ids } from './ids.js';
import { marksOf } from './marks.js';
import { offered } from './offer.js';
import { picking } from './picking.js';
import { pulledPose, readPose } from './pose.js';
import type {
  Command,
  Event,
  HoldInfo,
  MixInfo,
  Sample,
  Source,
  SubjectInfo,
  VoiceInfo,
} from './protocol.js';

/** What the page side of the panel can be told about the app; `offer()` tells it the same from afar. */
export interface AgentOptions {
  /** The subject under a point in client coordinates, for scenes the DOM cannot see into. */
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

/** The circle a voice's bound draws as; none for a finder, whose bound has no shape. */
function ringOf(
  within: { readonly x: number; readonly y?: number; readonly r: number } | Finder | undefined,
): { x: number; y: number; r: number } | undefined {
  return within === undefined || 'find' in within
    ? undefined
    : { x: within.x, y: within.y ?? 0, r: within.r };
}

/** How far back a newly picked subject's plot is filled from history, ms. */
const BACKFILL_MS = 10_000;
const BACKFILL_STEP_MS = 100;

const sameSubject = (a: unknown, b: unknown): boolean => a === b || Object.is(a, b);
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
  const fns = new Set<(event: Event) => void>();
  const ids = new Ids();
  const registry = watched();
  // The picked mix by id, looked up each time: holding its entry would keep it alive.
  let curId: number | null = null;
  let picked: { subject: unknown } | null = null;
  let unwatch: (() => void) | null = null;
  let hold: Hold | null = null;
  /** The highest `seq` of the seeks handled. */
  let sought = 0;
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
      within: { readonly x: number; readonly y?: number; readonly r: number } | Finder | undefined;
    }
  >();
  const circles = new Circles();
  let circling = false;
  let disposed = false;

  const emit = (event: Event) => {
    for (const fn of [...fns])
      fn(
        event.kind === 'voices'
          ? { ...event, voices: event.voices.map((voice) => ({ ...voice, tags: [...voice.tags] })) }
          : event,
      );
  };
  const entries = () => registry.entries();
  const byId = (id: number) => entries().find((e) => e.id === id);
  const current = (): Watched | null => (curId === null ? null : (byId(curId) ?? null));

  const mixInfo = (e: Watched): MixInfo => ({
    id: e.id,
    name: e.name ?? `mix ${e.id}`,
    release: e.release,
    channels: [...e.channels],
    history: e.history === undefined ? null : { ...e.history },
  });
  const sendMixes = () => emit({ kind: 'mixes', mixes: entries().map(mixInfo) });

  const holdInfo = (): HoldInfo => {
    if (hold !== null)
      return { state: 'held', rate: hold.rate, now: hold.now, reach: hold.reach, seek: sought };
    const entry = current();
    const now = entry?.mix.now ?? Number.NaN;
    return { state: entry?.held ? 'elsewhere' : 'free', rate: 1, now, reach: now, seek: sought };
  };
  const sendHold = () => emit({ kind: 'hold', hold: holdInfo() });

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
    const next = new Map<unknown, number>();
    const e = current();
    for (const x of entries()) for (const s of x.subjects()) if (!next.has(s)) next.set(s, x.id);
    if (e !== null) for (const s of e.subjects()) next.set(s, e.id);
    owners = next;
    ids.prune((s) => next.has(s) || (picked !== null && sameSubject(s, picked.subject)));
    if (e === null) return;
    const list = prepared ?? subjectList(e);
    const text = JSON.stringify(list);
    if (text === lastList) return;
    lastList = text;
    emit({ kind: 'subjects', subjects: list });
  };

  const sampleOf = (
    e: Watched,
    frame: WatchedFrame<unknown, unknown>,
    subject: unknown,
  ): Sample | null => {
    let pose: unknown;
    for (const p of frame.probed) if (sameSubject(p.subject, subject)) pose = p.pose;
    pose ??= pulledPose(e, frame.pulled, subject);
    const read = pose === undefined;
    if (read)
      try {
        pose = e.read(subject);
      } catch {
        return null;
      }
    const weights: Record<number, number> = {};
    for (const h of frame.voices)
      try {
        weights[h.id] = h.weightOf(subject);
      } catch {}
    return { now: frame.now, ...readPose(pose, e), weights, read };
  };

  const backfill = (e: Watched, subject: unknown): Sample[] => {
    const h = e.history;
    const now = e.mix.now;
    if (h === undefined || !Number.isFinite(now)) return [];
    const out: Sample[] = [];
    const from = Math.max(e.reach, now - Math.min(BACKFILL_MS, h.ms));
    let prev = Number.NEGATIVE_INFINITY;
    for (let i = 0; i <= BACKFILL_MS / BACKFILL_STEP_MS; i++) {
      const t = from + i * BACKFILL_STEP_MS;
      if (!(t < now)) break;
      if (t === prev) continue;
      prev = t;
      try {
        out.push({ now: t, ...readPose(e.read(subject, t), e), weights: {}, read: true });
      } catch {}
    }
    return out;
  };

  const onFrame = (frame: WatchedFrame<unknown, unknown>) => {
    const e = current();
    if (e === null) return;
    if (picked !== null) {
      const s = sampleOf(e, frame, picked.subject);
      if (s !== null) emit({ kind: 'samples', samples: [s], reset: false });
    }
    if (Date.now() - voicesAt >= VOICES_MS) sendVoices();
    drawCircles();
    sendHold();
  };

  const freeHold = () => {
    // Let go of it first: a hold whose free throws is freed all the same.
    const h = hold;
    hold = null;
    h?.free();
  };

  const pickMix = (id: number | null) => {
    const e = id === null ? undefined : byId(id);
    const prepared = e === undefined ? undefined : subjectList(e);
    if (hold !== null && (e === undefined || !hold.mixes.includes(e.mix))) freeHold();
    unwatch?.();
    unwatch = null;
    curId = e?.id ?? null;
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

  const page = picking(opts, {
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
      emit({ kind: 'arming', on });
    },
    picked: (s, e) => {
      if (curId !== e) pickMix(e);
      sendSubjects();
      pickSubject(ids.of(s));
    },
  });
  const { arm, outline } = page;

  const send = (c: Command) => {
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
            hold = current()?.hold() ?? null;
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
      case 'seek':
        if (c.seq !== undefined && c.seq > sought) sought = c.seq;
        try {
          hold?.seek(c.to);
        } catch {}
        sendHold();
        return;
      case 'arm':
        arm(c.on);
        return;
      case 'circles':
        circle(c.on);
        return;
      case 'outline':
        outline(c.subject === null || !ids.has(c.subject) ? null : { subject: ids.get(c.subject) });
        return;
    }
  };

  /** With nothing picked and one mix on the page, there is nothing to choose: pick it. */
  const pickOnly = () => {
    const [only, ...rest] = entries();
    if (curId === null && only !== undefined && rest.length === 0) pickMix(only.id);
  };

  const offRegistry = registry.on((change) => {
    sendMixes();
    if (change.kind === 'gone' && curId === change.id) pickMix(null);
    try {
      pickOnly();
    } catch {}
  });
  const timer = setInterval(sendSubjects, LIST_MS);
  const dispose = () => {
    if (disposed) return;
    disposed = true;
    clearInterval(timer);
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
    ])
      try {
        clean?.();
      } catch (err) {
        errors.push(err);
      }
    fns.clear();
    owners.clear();
    named.clear();
    ids.prune(() => false);
    picked = null;
    curId = null;
    if (errors.length > 0) throw errors[0];
  };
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
      const sub = (event: Event) => fn(event);
      fns.add(sub);
      try {
        fn({ kind: 'mixes', mixes: entries().map(mixInfo) });
        fn({
          kind: 'picked',
          mix: curId,
          subject: picked === null ? null : ids.of(subject),
        });
        fn({ kind: 'hold', hold: holdInfo() });
        fn({ kind: 'circles', on: circling });
        fn({ kind: 'arming', on: page.armed() });
        const e = current();
        if (e !== null) fn({ kind: 'subjects', subjects: subjectList(e) });
        fn({ kind: 'voices', voices: voices() });
        fn({ kind: 'marks', marks: e === null ? [] : marksOf(e, BACKFILL_MS) });
      } catch (err) {
        fns.delete(sub);
        throw err;
      }
      return () => {
        fns.delete(sub);
      };
    },
    send,
    dispose,
  };
}
