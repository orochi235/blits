import {
  type Finder,
  type Hold,
  type RegistryChange,
  type Watched,
  type WatchedFrame,
  watched,
} from '@msb235/blits';
import { Circles, type Ring, type Screen } from './circles.js';
import { tellEach, throwLater } from './deliver.js';
import { Delivery } from './delivery.js';
import { Ids, isObjectSubject, sameSubject } from './ids.js';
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
import { stepOf } from './step.js';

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

/** The circle `within` is over `axes` numbers a position, read as the engine does; undefined where it is none. */
function ringOf(
  within: Bound | Finder | undefined,
  axes: number | undefined,
): { x: number; y: number; r: number } | undefined {
  if (within === undefined || 'find' in within) return undefined;
  // A mix from a release before `Watched.axes`: the fields its ball has are all there is to go by.
  const flat = axes === undefined ? within.y !== undefined && within.z === undefined : axes === 2;
  return flat ? { x: within.x, y: within.y ?? 0, r: within.r } : undefined;
}

/**
 * The hold the user wants. `pending`: its mix closed with no other mix on its clock to keep it, and
 * it waits for a mix of the same name to come back before the next frame, as an app's rebuild makes
 * it again. `acquiring`: the clock is being held, which can run the app's `onWake`.
 */
type Wanted =
  | { state: 'pending'; name: string; rate: number; cancel(): void }
  | { state: 'acquiring' }
  | { state: 'held'; handle: Hold };

// Only older watchers lack the property. A current watcher without positions has zero axes.
const axesOf = (e: Watched) => ('axes' in e ? (e.axes ?? 0) : undefined);

const knows = (e: Watched, subject: unknown): boolean =>
  e.knows?.(subject) ?? e.subjects().includes(subject);
/** Whether two things to send read alike. */
const same = (a: unknown, b: unknown): boolean => JSON.stringify(a) === JSON.stringify(b);

/** How often a change with no frame to tell of it is looked for, and the voices' weights are sent, ms. */
const POLL_MS = 500;
const VOICES_MS = 250;
const BACKWARD = { backward: true } as const;
/**
 * The page side of the panel: finds the mixes, watches the one picked, holds its clock, and picks
 * and outlines subjects on the page. Speaks only in the protocol's plain data.
 */
export function agent(opts: AgentOptions = {}): Source & { dispose(): void } {
  const delivery = new Delivery();
  let disposed = false;
  const ids = new Ids();
  const registry = watched();
  // The picked mix by id, looked up each time: holding its entry would keep it alive.
  let curId: number | null = null;
  // The picked mix's name, which outlives it, for a hold waiting on a rebuild.
  let curName: string | null = null;
  let picked: { subject: unknown } | null = null;
  const watchedSubject: { picked: { subject: unknown } | null; capture(read: () => void): void } = {
    picked,
    capture: delivery.unit((read: () => void) => read()),
  };
  let plotWeights: Record<number, number> | undefined;
  let unwatch: (() => void) | null = null;
  let wanted: Wanted | null = null;
  let holdFrontier = -Infinity;
  /** The highest `seq` of the seeks handled. */
  let sought = 0;
  let seekAck: NonNullable<HoldInfo['seekAck']> | null = null;
  /** The arm command that armed picking, the latest while it stays armed. */
  let armedBy: { seq?: number; viewer?: string } = {};
  let lastList = '';
  let voicesAt = Number.NEGATIVE_INFINITY;
  let lastMarks = '';
  /** The hold and voices last sent, for the poll to tell a change by; null to send them again. */
  let lastHold: HoldInfo | null = null;
  let lastVoices: VoiceInfo[] | null = null;
  let objectOwners = new WeakMap<object, number>();
  let primitiveOwners = new Map<unknown, number>();
  /** What each voice was cued with, by handle id; a voice's name, tags and track never change. */
  let named = new Map<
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
  /** Whether circles are on and the picked mix has one to draw, as of the last draw. */
  let ringed = false;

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
  /** Whether the `grid` command can set `e`'s grid and no other mix's, with `hold` on its clock. */
  const gridSets = (e: Watched, hold: Hold | null): boolean => {
    if (!('grid' in e.mix)) return false;
    // One from a release before `canSetGrid` does not say whose a free mix's grid is, and is tried.
    if (hold === null) return !e.held && (e.canSetGrid ?? true);
    // A hold's own grid is its transport's, and one from before `setGrid` sets no other.
    return (
      hold.canSetGrid?.(e.mix) ??
      ('grid' in hold &&
        ((hold.setGrid !== undefined && hold.grid === 0) ||
          (hold.mixes.length === 1 && hold.grid === gridOf(e))))
    );
  };
  let mixesSent: MixInfo[] = [];
  const sendMixes = (list = entries()) => {
    mixesSent = list.map(mixInfo);
    emit({ kind: 'mixes', mixes: mixesSent });
  };
  /** Compare live metadata against the last list without serializing a fingerprint each frame. */
  const updateMixes = () => {
    const list = entries();
    if (
      list.length !== mixesSent.length ||
      list.some((entry, index) => {
        const previous = mixesSent[index];
        if (previous?.id !== entry.id || previous.grid !== gridOf(entry)) return true;
        // Tape and registry ownership are set when the transport is made. Only its retained
        // duration can change. Older mixes may expose it only through their watch entry.
        const duration = entry.mix.historyMs ?? entry.history?.ms ?? Number.NaN;
        return !Object.is(duration, previous.history?.ms ?? Number.NaN);
      })
    )
      sendMixes(list);
  };

  const held = (): Hold | null => (wanted?.state === 'held' ? wanted.handle : null);
  const noteFrontier = (now: number) => {
    if (now > holdFrontier) holdFrontier = now;
  };
  const holdInfo = (): HoldInfo => {
    const hold = held();
    const entry = current();
    const grid = entry === null ? 0 : gridOf(entry);
    const mix = entry?.mix;
    const backward =
      mix !== undefined && (mix.rate < 0 || (mix.rate === 0 && (mix.ramping?.to ?? 0) < 0));
    const direction = backward ? BACKWARD : undefined;
    const canPlay = entry?.canPlay;
    const plays = canPlay === undefined ? {} : { canPlay };
    const canSetGrid = entry !== null && gridSets(entry, hold);
    const canHold = entry?.canHold;
    const gridFixed = canSetGrid
      ? undefined
      : canHold === false
        ? 'dropped'
        : hold === null && entry?.held
          ? 'elsewhere'
          : grid > 0 || (hold === null && entry?.canSetGrid === false)
            ? 'transport'
            : 'no grid';
    const controls = {
      canSetGrid,
      ...(canHold === undefined ? {} : { canHold }),
      ...(gridFixed === undefined ? {} : { gridFixed }),
    } satisfies Partial<HoldInfo>;
    if (hold !== null) {
      const now = hold.now;
      noteFrontier(now);
      return {
        state: 'held',
        frontier: holdFrontier,
        rate: hold.rate,
        now,
        grid,
        ...controls,
        shown: entry?.sampled ?? now,
        // A hold from a release before `canStep` leaves the clock's own state to guess by.
        canStep:
          hold.canStep?.(stepOf({ grid })) ??
          (Number.isFinite(now) &&
            (mix === undefined ||
              mix.rate !== 0 ||
              mix.ramping != null ||
              entry?.history?.tape === true)),
        ...direction,
        ...plays,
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
      ...controls,
      shown: entry?.sampled ?? now,
      ...direction,
      ...plays,
      reach: now,
      seek: sought,
      seekAck,
    };
  };
  const sendHold = (
    hold = holdInfo(),
    answer: Extract<Event, { kind: 'hold' }>['answer'] = null,
  ) => {
    updateMixes();
    lastHold = hold;
    emit({ kind: 'hold', hold, answer });
  };

  /** The picked mix's voices, unless a weight callback disposed the agent. */
  const voices = (e = current()): VoiceInfo[] | null => {
    if (e === null) return [];
    // Its own, as a pick of another mix starts a new one.
    const cues = named;
    const axes = axesOf(e);
    const handles = e.mix.voices();
    const live = new Set(handles.map((h) => h.id));
    for (const id of cues.keys()) if (!live.has(id)) cues.delete(id);
    const list = handles.map((h) => {
      let v = cues.get(h.id);
      if (v === undefined) {
        const cued = e.voice(h);
        v = {
          name: cued?.name ?? null,
          tags: [...(cued?.tags ?? [])],
          track: cued?.track ?? null,
          within: cued?.within,
        };
        cues.set(h.id, v);
      } else if (v.within === undefined) {
        // Older copies report the ball of an `around` voice only after they have indices.
        v.within = e.voice(h)?.within;
      }
      let weight = Number.NaN;
      if (picked !== null)
        try {
          weight = plotWeights?.[h.id] ?? h.weightOf(picked.subject);
        } catch {}
      return {
        id: h.id,
        name: v.name,
        tags: [...v.tags],
        track: v.track,
        state: h.state,
        weight,
        bounded: v.within !== undefined,
        circled: ringOf(v.within, axes) !== undefined,
      };
    });
    return disposed ? null : list;
  };
  const sendVoices = (list = voices()) => {
    if (list === null) return;
    voicesAt = Date.now();
    lastVoices = list;
    emit({ kind: 'voices', voices: list });
    // With no circle drawn nothing follows them, and a voice listed here can be the first with one.
    if (circling && !ringed) drawCircles();
    sendMarks();
  };

  const ringsNow = (): Ring[] => {
    const rings: Ring[] = [];
    const e = current();
    if (!circling || e === null) return rings;
    const axes = axesOf(e);
    for (const h of e.mix.voices()) {
      const c = ringOf(named.get(h.id)?.within, axes);
      if (c !== undefined) rings.push({ voice: h.id, ...c });
    }
    return rings;
  };
  /**
   * Draws the picked mix's circles, and follows them while it has any. The app's `screen` can throw,
   * which is no failure of what drew them: it clears them, and is thrown later.
   */
  const drawCircles = () => {
    const rings = ringsNow();
    ringed = rings.length > 0;
    try {
      circles.draw(rings, opts.screen ?? offered().screen);
    } catch (err) {
      circles.clear();
      throwLater(err);
    }
    follow();
  };

  /**
   * The one frame loop, for what is drawn over the page: the page scrolls, lays out and animates
   * with no mix frame or event to tell of it. Runs only while something is drawn or hovered.
   */
  let following: number | undefined;
  const follow = () => {
    const wants = !disposed && (ringed || page.following());
    if (!wants && following !== undefined) {
      cancelAnimationFrame(following);
      following = undefined;
    } else if (wants && following === undefined && typeof requestAnimationFrame === 'function')
      following = requestAnimationFrame(refresh);
  };
  // An outline that throws, as the app's can, stops neither the circles nor the loop.
  const refresh = delivery.unit<number>(() => {
    following = undefined;
    try {
      page.refresh();
    } finally {
      if (ringed) drawCircles();
      follow();
    }
  });
  const circle = (on: boolean, answer: Extract<Command, { kind: 'circles' }>['request']) => {
    circling = on;
    ringed = false;
    // Draws them; turned off, they are cleared after.
    sendVoices();
    emit({ kind: 'circles', on, ...(answer === undefined ? {} : { answer }) });
    if (!on) drawCircles();
  };

  const sendMarks = () => {
    const e = current();
    const list = e === null ? [] : marksOf(e, BACKFILL_MS);
    if (disposed) return;
    const text = JSON.stringify(list);
    if (text === lastMarks) return;
    lastMarks = text;
    emit({ kind: 'marks', marks: list });
  };

  const subjectList = (e: Watched): SubjectInfo[] => {
    const labels = new Map(e.subjects().map((s) => [s, e.label(s)]));
    if (disposed) return [];
    const list: SubjectInfo[] = [];
    for (const s of e.subjects()) {
      const label = labels.get(s);
      if (label !== undefined) list.push({ id: ids.of(s), label });
    }
    return list;
  };

  const revalidateRows = () => {
    try {
      page.revalidateRows();
    } catch (err) {
      throwLater(err);
    }
  };

  /** Sends the subject list where it changed, and notes which mix lists each subject. */
  const sendSubjects = (prepared?: SubjectInfo[]) => {
    if (disposed) return;
    const e = current();
    // With no mix picked, an empty list, as a new subscriber is sent.
    const list = e === null ? [] : (prepared ?? subjectList(e));
    if (disposed) return;
    const objects = new WeakMap<object, number>();
    const primitives = new Map<unknown, number>();
    for (const x of entries())
      for (const s of x.subjects()) {
        if (isObjectSubject(s)) {
          if (x.id === e?.id || !objects.has(s)) objects.set(s, x.id);
        } else if (x.id === e?.id || !primitives.has(s)) primitives.set(s, x.id);
      }
    objectOwners = objects;
    primitiveOwners = primitives;
    ids.prune((s) => primitives.has(s) || (picked !== null && sameSubject(s, picked.subject)));
    const text = JSON.stringify(list);
    if (text === lastList) return;
    lastList = text;
    emit({ kind: 'subjects', subjects: list });
    revalidateRows();
  };

  const onFrame = delivery.unit((frame: WatchedFrame<unknown, unknown>) => {
    checkHold();
    const e = current();
    if (e === null) return;
    const subject = picked;
    if (subject !== null) {
      const s = sampleOf(e, frame, subject.subject);
      if (disposed || picked !== subject) return;
      if (s !== null) {
        plotWeights = s.read && s.readKeys === undefined ? s.weights : undefined;
        emit({ kind: 'samples', samples: [s], reset: false });
      }
    }
    if (Date.now() - voicesAt >= VOICES_MS) sendVoices();
    sendHold();
    drawCircles();
  });

  /**
   * Sends what a frame does but its sample, where it changed: the host may be making no frames, and
   * another panel can take or free the clock with nothing to tell of it.
   */
  const poll = () => {
    tellEach(
      [
        checkHold,
        () => sendSubjects(),
        () => {
          const list = voices();
          if (list === null) return;
          if (same(list, lastVoices)) sendMarks();
          else sendVoices(list);
        },
        () => {
          const hold = holdInfo();
          if (!same(hold, lastHold)) sendHold(hold);
          else updateMixes();
        },
      ],
      (part) => {
        if (!disposed) part();
      },
    );
  };

  /**
   * Frees `handle`, which every release goes through. The engine refuses inside a read of a mix on its
   * clock, as when the app's patch calls the agent, and the clock stays held: it is freed as soon as
   * the read is done, disposed or not. A hold whose free throws for any other reason is freed.
   */
  const release = (handle: Hold) => {
    try {
      handle.free();
    } catch (err) {
      // A zero step is available for any live hold, including clocks with only unlisted mixes.
      if (handle.canStep !== undefined) {
        if (!handle.canStep(0)) throw err;
      } else {
        const { mixes } = handle;
        if (!entries().some((e) => e.held && mixes.includes(e.mix))) throw err;
      }
      queueMicrotask(
        delivery.unit(() => {
          try {
            handle.free();
          } finally {
            if (!disposed) sendHold();
          }
        }),
      );
    }
  };
  /** Lets go of the hold wanted, whether it is held, being taken or waiting on a rebuild. */
  const freeHold = () => {
    // Let go of it first: the app's `onWake` runs as it is freed, and can ask for another.
    const was = wanted;
    wanted = null;
    holdFrontier = -Infinity;
    if (was?.state === 'pending') was.cancel();
    else if (was?.state === 'held') release(was.handle);
  };
  /** The user chose a mix, so a hold waiting on a rebuild must not take the panel back to it. */
  const forgetPending = () => {
    if (wanted?.state === 'pending') freeHold();
  };

  /**
   * Frees a hold whose clock lacks the selected mix, as one switched away from or dropped from its
   * transport does: a hold is kept only while its clock has that mix. Answers whether it freed one.
   */
  const matchHold = (): boolean => {
    const hold = held();
    if (hold === null) return false;
    const e = current();
    // Closed, and the registry has yet to say so: the hold then passes to a mix left on its clock.
    if (e === null && curId !== null) return false;
    if (e !== null && hold.mixes.includes(e.mix)) return false;
    try {
      freeHold();
    } catch (err) {
      throwLater(err);
    }
    return true;
  };
  /** As `matchHold`, for a mix dropped from its transport, which nothing tells of. */
  const checkHold = () => {
    if (matchHold() && !disposed) sendHold();
  };

  const takeHold = (entry: Watched): Hold | null => {
    forgetPending();
    const asked: Wanted = { state: 'acquiring' };
    wanted = asked;
    let handle: Hold | null = null;
    try {
      handle = entry.hold();
    } finally {
      // Released or disposed by the app's `onWake`.
      if (wanted === asked) wanted = null;
      else if (handle !== null) {
        release(handle);
        handle = null;
      }
    }
    if (handle === null) return null;
    wanted = { state: 'held', handle };
    holdFrontier = -Infinity;
    const { mixes } = handle;
    if (curId === null) {
      // With no selection, the hold passes to a mix left on its clock.
      const left = entries().find((e) => mixes.includes(e.mix));
      if (left === undefined) freeHold();
      else
        try {
          pickMix(left.id);
        } catch (err) {
          if (held() === handle) freeHold();
          throw err;
        }
    } else matchHold();
    return held() === handle ? handle : null;
  };

  const pickMix = (id: number | null) => {
    const e = id === null ? undefined : byId(id);
    // Prepare a live target before replacing the current selection.
    if (id !== null && e === undefined) return;
    const labeled = e === undefined ? undefined : subjectList(e);
    if (disposed || (e !== undefined && byId(e.id) === undefined)) return;
    unwatch?.();
    unwatch = null;
    curId = e?.id ?? null;
    curName = e?.name ?? null;
    picked = watchedSubject.picked = null;
    plotWeights = undefined;
    // The circles on screen are the old mix's, until the new one's voices are sent.
    ringed = false;
    lastList = '';
    lastMarks = '';
    named = new Map();
    if (e !== undefined) unwatch = e.watch(onFrame, watchedSubject);
    emit({ kind: 'picked', mix: curId, subject: null });
    emit({ kind: 'samples', samples: [], reset: true });
    // Only now, so what the app does as its clock is let go acts on the new selection.
    const freed = matchHold();
    if (disposed) return;
    try {
      // The app can have changed the subjects as the clock was let go.
      sendSubjects(freed ? undefined : labeled);
    } catch (err) {
      if (!disposed) revalidateRows();
      throw err;
    } finally {
      if (!disposed) {
        sendVoices();
        sendHold();
      }
    }
  };

  /** The subject a command names, boxed since it can be undefined; null for one the picked mix does not know. */
  const subjectOf = (id: number | null): { subject: unknown } | null => {
    const e = current();
    if (e === null || id === null || !ids.has(id)) return null;
    const subject = ids.get(id);
    return knows(e, subject) ? { subject } : null;
  };

  const pickSubject = (id: number | null) => {
    const e = current();
    picked = watchedSubject.picked = subjectOf(id);
    plotWeights = undefined;
    emit({ kind: 'picked', mix: e?.id ?? null, subject: picked === null ? null : id });
    const samples = e !== null && picked !== null ? backfill(e, picked.subject) : [];
    if (disposed) return;
    emit({ kind: 'samples', samples, reset: true });
    sendVoices();
  };

  type ArmRequest = Extract<Command, { kind: 'arm' }>['request'];
  let answeringArm: ArmRequest;
  const arming = (on: boolean, answer?: ArmRequest): Event => ({
    kind: 'arming',
    on,
    ...armedBy,
    ...(answer === undefined ? {} : { answer }),
  });
  const page = picking(opts, {
    unit: (fn) => delivery.unit(fn),
    follow,
    lists: (subject) => {
      const e = current();
      return e !== null && knows(e, subject);
    },
    owner: (subject) => {
      const e = current();
      if (e !== null && knows(e, subject)) return e.id;
      const live = entries();
      const id = isObjectSubject(subject)
        ? objectOwners.get(subject)
        : primitiveOwners.get(subject);
      const listed = live.find((x) => x.id === id);
      if (listed !== undefined && knows(listed, subject)) return listed.id;
      return live.find((x) => knows(x, subject))?.id;
    },
    arming: (on) => {
      // First: the app's `labelOf` runs in the refresh, and can throw or disarm.
      const answer = answeringArm;
      answeringArm = undefined;
      emit(arming(on, answer));
      if (on) sendSubjects();
    },
    picked: (s, e) => {
      if (disposed) return;
      if (curId !== e) {
        forgetPending();
        pickMix(e);
      }
      try {
        sendSubjects();
      } catch (err) {
        // The hit is already known; a failed label refresh is independent of the pick.
        throwLater(err);
      }
      if (disposed || curId !== e) return;
      pickSubject(ids.of(s));
    },
  });
  const { arm, outline } = page;

  const armFor = ({ on, seq, viewer, request }: Extract<Command, { kind: 'arm' }>) => {
    const armed = page.armed();
    // Each viewer counts its own, so `seq` says nothing between two of them.
    const other = viewer !== armedBy.viewer;
    // A named off only ends that viewer's arm.
    if (!on && armed && other && viewer !== undefined) {
      if (request !== undefined) emit(arming(armed, request));
      return;
    }
    const claimed = on && (!armed || other || (seq ?? 0) > (armedBy.seq ?? 0));
    if (claimed) {
      armedBy = {
        ...(seq === undefined ? {} : { seq }),
        ...(viewer === undefined ? {} : { viewer }),
      };
    }
    if (on === armed) {
      if (claimed) page.renewArm();
      if (claimed || request !== undefined) emit(arming(armed, request));
      return;
    }
    answeringArm = request;
    try {
      arm(on);
    } finally {
      answeringArm = undefined;
    }
  };

  const sendCommand = (c: Exclude<Command, { kind: 'arm' }>) => {
    if (disposed) return;
    checkHold();
    if (disposed) return;
    const hold = held();
    switch (c.kind) {
      case 'mix':
        forgetPending();
        pickMix(c.id);
        return;
      case 'subject':
        pickSubject(c.id);
        return;
      case 'hold':
        if (!c.on) freeHold();
        else if (wanted === null || wanted.state === 'pending')
          try {
            const entry = current();
            if (entry !== null) takeHold(entry);
          } catch {}
        sendHold(holdInfo(), c.request);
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
          const e = current();
          if (e !== null && gridSets(e, hold)) {
            // A mix from a release before `setGrid` holds with the transport's grid alone.
            if (hold === null) e.mix.grid = c.grid;
            else if (hold.setGrid !== undefined) hold.setGrid(c.grid, e.mix);
            else if ('grid' in hold) hold.grid = c.grid;
          }
        } catch {}
        sendHold();
        return;
      case 'seek':
        try {
          if (hold !== null) {
            noteFrontier(hold.now);
            hold.seek(c.to);
          }
        } catch {}
        if (c.seq !== undefined && c.seq > sought) sought = c.seq;
        seekAck =
          c.viewer !== undefined && c.seq !== undefined ? { viewer: c.viewer, seq: c.seq } : null;
        sendHold();
        return;
      case 'circles':
        circle(c.on, c.request);
        return;
      case 'outline':
        outline(subjectOf(c.subject), c.viewer);
        return;
    }
  };
  const deferCommand = delivery.defer(sendCommand);
  const sendArm = delivery.unit((c: Extract<Command, { kind: 'arm' }>) => {
    checkHold();
    if (!disposed) armFor(c);
  });
  const send = (c: Command) => {
    if (disposed) return;
    if (c.kind === 'arm') sendArm(c);
    else deferCommand(c);
  };

  /** With nothing picked and one mix on the page, there is nothing to choose: pick it. */
  const pickOnly = () => {
    const [only, ...rest] = entries();
    if (curId === null && only !== undefined && rest.length === 0) pickMix(only.id);
  };

  /** Puts the pending hold `was` on mix `id`, the first of its name to come back. */
  const adopt = (was: Wanted & { state: 'pending' }, id: number) => {
    const e = byId(id);
    if (e === undefined) return;
    if (curId !== id) pickMix(id);
    else {
      // The app may have cued voices after the registry first selected this mix.
      sendSubjects();
      if (!disposed) sendVoices();
    }
    if (wanted !== was || curId !== id) return;
    try {
      const next = takeHold(e);
      if (next !== null) next.rate = was.rate;
    } catch {}
    sendHold();
  };
  /** Swaps the hold on `name`'s mix, which just closed, for one pending until the next frame. */
  const remember = (name: string, handle: Hold) => {
    const expire = () => {
      if (wanted === pending) wanted = null;
    };
    const frame =
      typeof requestAnimationFrame === 'function' ? requestAnimationFrame(expire) : null;
    const timer = frame === null ? setTimeout(expire, 0) : null;
    const pending: Wanted = {
      state: 'pending',
      name,
      rate: handle.rate,
      cancel: () => {
        if (frame !== null) cancelAnimationFrame(frame);
        if (timer !== null) clearTimeout(timer);
      },
    };
    wanted = pending;
    holdFrontier = -Infinity;
    release(handle);
    return pending;
  };

  // A clock's wake can register its replacement before the registry reports the old mix gone.
  let earlyReplacement: { closing: number; id: number } | null = null;
  const queueAdoption = (pending: Wanted & { state: 'pending' }, id: number) => {
    queueMicrotask(
      delivery.unit(() => {
        if (wanted === pending) adopt(pending, id);
      }),
    );
  };
  const registryChanged = delivery.defer((change: RegistryChange) => {
    sendMixes();
    if (disposed) return;
    if (change.kind === 'gone' && curId === change.id) {
      const hold = held();
      const members = hold?.mixes;
      const replacement = members && entries().find((entry) => members.includes(entry.mix));
      const early = earlyReplacement?.closing === change.id ? earlyReplacement.id : undefined;
      earlyReplacement = null;
      if (replacement === undefined && hold !== null && curName !== null) {
        const pending = remember(curName, hold);
        if (early !== undefined && byId(early) !== undefined) queueAdoption(pending, early);
      }
      if (!disposed)
        try {
          pickMix(replacement?.id ?? null);
          if (!disposed && curId === change.id) pickMix(null);
        } catch (err) {
          // The app's `labelOf` can throw, and the closed mix is no longer there to stay on.
          if (!disposed) pickMix(null);
          throw err;
        }
    }
    // Adopted once the app's code that made it has run, so its first frames play unheld.
    const was = wanted;
    if (change.kind === 'add' && was?.state === 'pending' && change.entry.name === was.name) {
      queueAdoption(was, change.entry.id);
    }
    if (!disposed)
      try {
        pickOnly();
      } catch {}
  });
  const offRegistry = registry.on((change) => {
    if (
      change.kind === 'add' &&
      curId !== null &&
      earlyReplacement?.closing !== curId &&
      held() !== null &&
      change.entry.name === curName &&
      byId(curId) === undefined
    ) {
      earlyReplacement = { closing: curId, id: change.entry.id };
    }
    registryChanged(change);
  });
  const timer = setInterval(delivery.unit(poll), POLL_MS);
  const dispose = delivery.unit(() => {
    if (disposed) return;
    disposed = true;
    delivery.drop();
    clearInterval(timer);
    offRegistry();
    const stop = unwatch;
    unwatch = null;
    const errors: unknown[] = [];
    for (const clean of [
      () => arm(false),
      freeHold,
      stop,
      () => outline(null, undefined),
      () => circles.clear(),
      follow,
      () => delivery.end(),
    ])
      try {
        clean?.();
      } catch (err) {
        errors.push(err);
      }
    objectOwners = new WeakMap();
    primitiveOwners.clear();
    named.clear();
    ids.prune(() => false);
    picked = watchedSubject.picked = null;
    plotWeights = undefined;
    curId = null;
    if (errors.length > 0) throw errors[0];
  });
  // Picking the sole mix runs the app's code, its `labelOf` among it: a throw takes back every
  // hook made so far, since no one gets a dispose to call.
  try {
    delivery.unit(pickOnly)();
  } catch (e) {
    dispose();
    throw e;
  }

  return {
    subscribe(fn) {
      if (disposed) return () => {};
      // Its state can be newer than what the others were sent, and go back to that before the next poll.
      lastList = '';
      lastMarks = '';
      lastHold = null;
      lastVoices = null;
      return delivery.subscribe(fn, (first) => {
        first({ kind: 'mixes', mixes: entries().map(mixInfo) });
        first({
          kind: 'picked',
          mix: curId,
          subject: picked === null ? null : ids.of(picked.subject),
        });
        first({ kind: 'hold', hold: holdInfo(), answer: null });
        first({ kind: 'circles', on: circling });
        first(arming(page.armed()));
        const e = current();
        first({
          kind: 'samples',
          samples: e !== null && picked !== null ? backfill(e, picked.subject) : [],
          reset: true,
        });
        first({ kind: 'subjects', subjects: e === null ? [] : subjectList(e) });
        first({ kind: 'voices', voices: voices(e) ?? [] });
        first({ kind: 'marks', marks: e === null ? [] : marksOf(e, BACKFILL_MS) });
      });
    },
    send,
    dispose,
  };
}
