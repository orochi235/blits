import type { MotionOwner } from '../../../values/motion/laws/stretch.js';
import { historyPatch } from '../../../values/motion/motion.js';
import type { Motions } from '../../../values/motion/motions.js';
import type { Mixer } from '../../mix/mixer.js';
import { readingEach } from '../../mix/refuse.js';
import { rewire } from '../../time/owner.js';
import { Transport } from '../../time/transport/transport.js';
import { motionOwner, PlayedMotions } from '../../voice/stagger/strays.js';
import type { Voice } from '../../voice/voice.js';
import { captureTouches } from '../host-touches.js';
import {
  begunEarly,
  cuedEarly,
  doneEarly,
  noteBegun,
  noteCue,
  noteDone,
  shareClock,
} from '../seek/cut.js';
import { Leavings } from '../seek/leavings.js';
import { pageForRead, restore, whileRestoring } from '../unpage.js';
import { copyMix, recordOf } from './copy.js';
import { projectAll } from './project.js';

type Member = Mixer<unknown, unknown>;

/** Reads a prepared archive without installing its records on the watched transport. */
export function inspectPage(mix: Member, subject: unknown, at: number): { pose: unknown } | null {
  return inspectPreparedPage(mix, at, (past, originals) => ({
    pose: projectAll(past, at, undefined, originals).of(mix).probe(subject),
  }));
}

/** Uses a prepared archive on a detached transport for the duration of an inspection. */
export function inspectPreparedPage<T>(
  mix: Member,
  at: number,
  inspect: (past: Transport, originals: ReadonlyMap<Member, Member>) => T,
): T | null {
  const live = mix.transport;
  const loaded = pageForRead(live, at);
  const pager = live.pager;
  if (loaded === null || pager === null) return null;
  const history = live.history as NonNullable<Transport['history']>;
  const motions = new Map<Motions<unknown>, Motions<unknown>>();
  const past = new Transport({ ...history, tape: undefined }, true);
  if (past.pager !== null && live.pager !== null) past.pager.poses = live.pager.poses;
  shareClock(past, live);
  past.born = live.born;
  past.floor = live.floor;
  past.now = live.now;
  past.grids = live.grids?.copy() ?? null;
  past.u = live.u;
  past.offset = live.offset;
  past.seq = live.seq;
  past.nextId = live.nextId;
  past.pacedSeq = live.pacedSeq;
  past.pace = live.pace?.until(Infinity) ?? null;
  past.announced = live.announced.slice();
  past.frames.set(live.frames.all().map((frame) => ({ ...frame })));

  const owners = new Map<string, Set<number>>();
  for (const record of loaded.records) {
    if (
      record.voice === undefined ||
      (record.stream !== 'released' &&
        record.stream !== 'stretch' &&
        record.stream !== 'stretch-version')
    )
      continue;
    let ids = owners.get(record.mix);
    if (ids === undefined) {
      ids = new Set();
      owners.set(record.mix, ids);
    }
    ids.add(record.voice);
  }
  const originals = new Map<Member, Member>();
  const members = [...live.members, ...live.dropped.map((d) => d.mix)];
  // A page names the voice that archived the motion, which can play on other voices too.
  for (const m of members) {
    const ids = owners.get(m.name ?? '');
    if (ids === undefined) continue;
    for (const voices of [m.cued, m.gone])
      for (const { id, motion } of voices)
        if (ids.has(id) && motion !== undefined && !motions.has(motion))
          motions.set(motion, motion.copyForHistory());
  }
  // Callbacks that restore page data and sample the pose may read the live mixes.
  return readingEach(members, () => {
    const claims = new Map<MotionOwner, MotionOwner>();
    for (const m of members) {
      const source = historySource(m, past, motions);
      originals.set(m, source);
      if (m.owner !== null) {
        source.owner = motionOwner(new WeakRef(source));
        claims.set(m.owner, source.owner);
      }
    }
    for (const motion of motions.values())
      if (motion.owner !== null) motion.owner = claims.get(motion.owner) ?? motion.owner;
    past.members = live.members.map((m) => originals.get(m) as Member);
    past.dropped = live.dropped.map((d) => ({ ...d, mix: originals.get(d.mix) as Member }));
    whileRestoring(pager, () =>
      restore(past, loaded, {
        owner: (owner) => claims.get(owner) ?? owner,
        copy: (motion) => {
          let copy = motions.get(motion);
          if (copy === undefined) {
            copy = motion.copyForHistory(false);
            if (copy.owner !== null) copy.owner = claims.get(copy.owner) ?? copy.owner;
            motions.set(motion, copy);
          }
          return copy;
        },
      }),
    );
    return inspect(past, originals);
  });
}

function historySource(
  live: Member,
  past: Transport,
  motions: ReadonlyMap<Motions<unknown>, Motions<unknown>>,
): Member {
  const source = copyMix(live, past, live.name ?? '');
  source.playedMotions = new PlayedMotions(source.playing);
  // Paging uses the live identity-to-key map for lookups. Restored voice records are separate.
  source.keys = live.keys;
  source.hostLog = live.hostLog;
  source.hostTouches = new Map(
    [...live.hostTouches].map(([seq, frame]) => [seq, captureTouches(frame)]),
  );
  source.lastPoses = live.lastPoses;
  source.reducedNow = live.reducedNow;
  source.cued = live.cued.map((v) =>
    historyVoice(live, v, v.motion === undefined ? undefined : motions.get(v.motion)),
  );
  source.gone = live.gone.map((v) =>
    historyVoice(live, v, v.motion === undefined ? undefined : motions.get(v.motion)),
  );
  const all = [...source.cued, ...source.gone];
  const owners = all.filter((v) => v.holding !== null);
  if (owners.length > 0) source.owners = owners;
  rewire(all);
  return source;
}

function historyVoice(
  live: Member,
  voice: Voice<unknown, unknown>,
  motion: Motions<unknown> | undefined,
): Voice<unknown, unknown> {
  const copy = voice.copy((subject) => {
    const held = recordOf(live, voice, subject);
    return held === undefined ? undefined : { ...held };
  });
  copy.log = voice.log;
  copy.metRead = voice.metRead;
  copy.staggers = voice.staggers;
  const left = voice.left?.all() ?? [];
  copy.left = Leavings.from(
    left.map((e) => ({ ...e, held: e.held === null ? null : { ...e.held } })),
  );
  noteCue(copy, cuedEarly(voice));
  noteDone(copy, doneEarly(voice));
  noteBegun(copy, begunEarly(voice));
  if (motion !== undefined)
    Object.assign(copy, { motion, patch: historyPatch(voice.patch, motion) });
  return copy;
}
