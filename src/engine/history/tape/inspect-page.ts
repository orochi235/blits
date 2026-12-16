import { historyPatch, motionOf } from '../../../values/motion/motion.js';
import { clone } from '../../mix/debug/clone.js';
import { Mixer } from '../../mix/mixer.js';
import { rewire } from '../../time/owner.js';
import { Transport } from '../../time/transport/transport.js';
import type { Voice } from '../../voice/voice.js';
import { begunEarly, cuedEarly, doneEarly, noteBegun, noteCue, noteDone } from '../seek/cut.js';
import { Leavings } from '../seek/leavings.js';
import { Filled } from '../seek/store.js';
import { pageForRead, restore } from '../unpage.js';
import { recordOf, standIn } from './copy.js';
import { projectAll } from './project.js';

type Member = Mixer<unknown, unknown>;

/** Reads a prepared archive without installing its records on the watched transport. */
export function inspectPage(mix: Member, subject: unknown, at: number): { pose: unknown } | null {
  const live = mix.transport;
  const loaded = pageForRead(live, at);
  if (loaded === null) return null;
  const history = live.history as NonNullable<Transport['history']>;
  const revive = history.revive;
  const past = new Transport(
    {
      ...history,
      tape: undefined,
      ...(revive === undefined
        ? {}
        : {
            revive: (descriptor: Parameters<typeof revive>[0]) => {
              const spec = revive(descriptor);
              const motion = motionOf(spec.patch);
              return motion === undefined
                ? spec
                : { ...spec, patch: historyPatch(spec.patch, motion.copyForHistory(false)) };
            },
          }),
    },
    true,
  );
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

  const motions = new Map<string, Set<number>>();
  for (const record of loaded.records) {
    if (record.voice === undefined || (record.stream !== 'released' && record.stream !== 'stretch'))
      continue;
    let ids = motions.get(record.mix);
    if (ids === undefined) {
      ids = new Set();
      motions.set(record.mix, ids);
    }
    ids.add(record.voice);
  }
  const originals = new Map<Member, Member>();
  const members = [...live.members, ...live.dropped.map((d) => d.mix)];
  // Callbacks that restore page data and sample the pose may read the live mixes.
  for (const m of members) m.readDepth++;
  try {
    for (const m of members) originals.set(m, historySource(m, past, motions.get(m.name ?? '')));
    past.members = live.members.map((m) => originals.get(m) as Member);
    past.dropped = live.dropped.map((d) => ({ ...d, mix: originals.get(d.mix) as Member }));
    restore(past, { ...loaded, records: clone(loaded.records) });
    const source = originals.get(mix) as Member;
    return { pose: projectAll(past, at, undefined, originals).of(source).probe(subject) };
  } finally {
    for (const m of members) m.endRead();
  }
}

function historySource(
  live: Member,
  past: Transport,
  motions: ReadonlySet<number> | undefined,
): Member {
  const source = new Mixer(
    live.kit,
    {
      ...live.opts,
      name: live.name ?? '',
      history: undefined,
      transport: past,
      lanes: false,
      grid: undefined,
    },
    null,
  );
  standIn(live, source);
  // Paging uses the live identity-to-key map for lookups. Restored voice records are separate.
  source.keys = live.keys;
  source.hostLog = live.hostLog;
  source.hostTouches = new Map(
    [...live.hostTouches].map(([seq, frame]) => [
      seq,
      {
        ...frame,
        pages: frame.pages === null ? null : new Map(frame.pages),
        subjects: new Filled((subject) => frame.subjects.get(subject)),
      },
    ]),
  );
  source.lastPoses = live.lastPoses;
  source.reducedNow = live.reducedNow;
  source.cued = live.cued.map((v) => historyVoice(live, v, motions?.has(v.id) === true));
  source.gone = live.gone.map((v) => historyVoice(live, v, motions?.has(v.id) === true));
  if (live.owners !== null) {
    const all = [...source.cued, ...source.gone];
    source.owners = all.filter((v) => v.holding !== null);
    rewire(all);
  }
  return source;
}

function historyVoice(
  live: Member,
  voice: Voice<unknown, unknown>,
  isolateMotion: boolean,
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
  if (isolateMotion && voice.motion !== undefined) {
    const motion = voice.motion.copyForHistory();
    Object.assign(copy, { motion, patch: historyPatch(voice.patch, motion) });
  }
  return copy;
}
