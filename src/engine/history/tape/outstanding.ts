import type { Mixer } from '../../mix/mixer.js';
import type { RoleKey } from '../../mix/signals/blend.js';
import type { BandMark, Subject } from '../../subject/subject.js';
import type { Transport } from '../../time/transport/transport.js';
import { Store } from '../seek/store.js';

/** What a drop asks of a projection. */
export interface Settling {
  /** Has it answer for a subject of a mix now, and keep to that answer. */
  settle(mix: Mixer<unknown, unknown>, subject: unknown): void;
}

/** The projections of a transport made since its last sync or cue, which ends what was made before. */
export interface Outstanding {
  readonly seq: number;
  readonly nextId: number;
  /** Held weakly, each kept by the projection it is for. */
  readonly made: WeakRef<Settling>[];
  sweep: number;
  bands: Bands | null;
}

type Roles = ReadonlyMap<RoleKey, Uint8Array>;
interface VoiceBand {
  bands: Uint8Array | null;
  bandLog: BandMark[] | undefined;
}
type Versions<T> = { through: number; value: T }[];

type Bands = {
  number: number;
  voices: WeakMap<Subject<unknown>, Versions<VoiceBand>>;
  roles: WeakMap<object, Store<unknown, Versions<Roles | null>>>;
};

function batch(transport: Transport): Outstanding {
  const { seq, nextId } = transport;
  let now = transport.outstanding;
  if (now === null || now.seq !== seq || now.nextId !== nextId) {
    now = { seq, nextId, made: [], sweep: 0, bands: null };
    transport.outstanding = now;
  }
  return now;
}

export interface BandView {
  voice(held: Subject<unknown>): VoiceBand | undefined;
  role<I, O>(mix: Mixer<I, O>, subject: I): Roles | null | undefined;
}

/** The batch owns the old bands while its projections are valid. */
export function bandView(transport: Transport): BandView {
  const now = batch(transport);
  now.bands ??= { number: 0, voices: new WeakMap(), roles: new WeakMap() };
  const bands = now.bands;
  const number = ++bands.number;
  const ref = new WeakRef(now);
  return {
    voice(held) {
      const versions = ref.deref()?.bands?.voices.get(held);
      return versions?.find((v) => v.through >= number)?.value;
    },
    role(mix, subject) {
      const versions = ref.deref()?.bands?.roles.get(mix)?.get(subject);
      const old = versions?.find((v) => v.through >= number);
      return old === undefined ? mix.chains.get(subject)?.roles : old.value;
    },
  };
}

function writing<I, O>(mix: Mixer<I, O>): Bands | null {
  if (mix.projecting) return null;
  const t = mix.transport;
  const now = t.outstanding;
  return now !== null && now.seq === t.seq && now.nextId === t.nextId ? now.bands : null;
}

/** Keeps the prior band once for all projections made since this record last changed. */
export function beforeVoiceBand<I, O>(mix: Mixer<I, O>, held: Subject<unknown>): void {
  const bands = writing(mix);
  if (bands === null) return;
  let versions = bands.voices.get(held);
  if (versions === undefined) {
    versions = [];
    bands.voices.set(held, versions);
  }
  if (versions.at(-1)?.through !== bands.number) {
    const last = held.bandLog?.at(-1);
    versions.push({
      through: bands.number,
      value: {
        bands: held.bands?.slice() ?? null,
        bandLog: last === undefined ? undefined : [{ ...last }],
      },
    });
  }
}

/** Role bands follow a subject when its chain gains a new head. */
export function beforeRoleBand<I, O>(mix: Mixer<I, O>, subject: I, roles: Roles | null): void {
  const bands = writing(mix);
  if (bands === null) return;
  let subjects = bands.roles.get(mix);
  if (subjects === undefined) {
    subjects = new Store();
    bands.roles.set(mix, subjects);
  }
  let versions = subjects.get(subject);
  if (versions === undefined) {
    versions = [];
    subjects.set(subject, versions);
  }
  if (versions.at(-1)?.through !== bands.number) {
    let value: Map<RoleKey, Uint8Array> | null = null;
    if (roles !== null) {
      value = new Map();
      for (const [name, on] of roles) value.set(name, on.slice());
    }
    versions.push({ through: bands.number, value });
  }
}

/** Keeps a projection just made on `transport` where a drop can find it. */
export function outstand(transport: Transport, settling: Settling): void {
  const now = batch(transport);
  const { made } = now;
  // Check a bounded number of entries per insertion, even when many projections are still held.
  for (let checked = 0; checked < 4 && made.length > 0; checked++) {
    if (now.sweep >= made.length) now.sweep = 0;
    const ref = made[now.sweep] as WeakRef<Settling>;
    if (ref.deref() === undefined) {
      const last = made.pop() as WeakRef<Settling>;
      if (now.sweep < made.length) made[now.sweep] = last;
    } else now.sweep++;
  }
  made.push(new WeakRef(settling));
}

/**
 * Has every projection still valid answer for `subject` before `mix` lets go of it. A projection reads
 * a subject from the live mix when first asked about it, so one asked only after a drop would meet it
 * afresh.
 */
export function settleOutstanding<I, O>(mix: Mixer<I, O>, subject: I): void {
  const { transport } = mix;
  const { outstanding } = transport;
  if (outstanding === null) return;
  if (outstanding.seq !== transport.seq || outstanding.nextId !== transport.nextId) {
    transport.outstanding = null;
    return;
  }
  for (const ref of outstanding.made.slice())
    ref.deref()?.settle(mix as unknown as Mixer<unknown, unknown>, subject);
}
