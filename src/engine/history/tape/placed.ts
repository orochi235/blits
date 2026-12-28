import type { Mixer } from '../../mix/mixer.js';
import { readingEach } from '../../mix/refuse.js';
import { misplaced, place, repin } from '../../time/place.js';
import { heldNeedsFrame } from '../../time/transport/drive.js';
import { heldHost } from '../../time/transport/drive-host.js';
import type { Transport } from '../../time/transport/transport.js';
import type { Voice } from '../../voice/voice.js';
import { restage } from './ahead.js';
import { copyAhead, copyMix } from './copy.js';

/** A voice in a mix: the live ones, or a copy of each. */
export interface Placed<I, O> {
  readonly mix: Mixer<I, O>;
  readonly voice: Voice<I, O>;
}

/**
 * `voice` as the next sync will have placed it, in a copy of its mix, no time having passed: every
 * mix on the transport put on its pins and anchors as a sync puts them, since an anchor can name a
 * voice in any of them. The live mix is left as it is, and is the answer itself where no voice moves.
 */
export function asPlaced<I, O>(mix: Mixer<I, O>, voice: Voice<I, O>): Placed<I, O> {
  const { transport } = mix;
  const live = { mix, voice };
  if (mix.dropped || voice.state === 'done') return live;
  const copies = placedCopies(transport);
  const c = copies?.get(mix as unknown as Mixer<unknown, unknown>);
  const copy = c?.cued.find((v) => v.id === voice.id);
  return copy === undefined ? live : ({ mix: c, voice: copy } as unknown as Placed<I, O>);
}

type Copies = Map<Mixer<unknown, unknown>, Mixer<unknown, unknown>>;

/** By transport, what `placedCopies` last answered and what the mixes stood at then. */
const kept = new WeakMap<
  Transport,
  { readonly stood: readonly unknown[]; readonly copies: WeakRef<Copies> | null }
>();

/** Everything a sync's placing reads that can change between two frames, by what counts each change. */
function standing(transport: Transport): unknown[] {
  const out: unknown[] = [transport.now, transport.u, transport.nextId, transport.pace];
  const { drive } = transport;
  if (drive !== null) out.push(drive.clock, drive.wall, drive.u);
  for (const m of transport.members) out.push(m, m.frame, m.stirs, m.markIx.moves, m.reduced);
  return out;
}

/**
 * Copies of a transport's mixes, placed as the next sync will place them; null where it moves nothing.
 * Kept until something changes, so asking of every voice in a mix places it once. Held weakly, as the
 * copies hold every voice.
 */
function placedCopies(transport: Transport): Copies | null {
  const stood = standing(transport);
  const had = kept.get(transport);
  if (had?.stood.length === stood.length && had.stood.every((x, i) => Object.is(x, stood[i]))) {
    const copies = had.copies === null ? null : had.copies.deref();
    if (copies !== undefined) return copies;
  }
  const { drive } = transport;
  const host = drive === null ? Number.NaN : heldHost(drive);
  const moves = Number.isNaN(host) || heldNeedsFrame(transport, host);
  const copies = moves && transport.members.some((m) => misplaced(m)) ? placed(transport) : null;
  kept.set(transport, { stood, copies: copies === null ? null : new WeakRef(copies) });
  return copies;
}

function placed(transport: Transport): Copies {
  const { on, copies } = standingCopies(transport);
  for (const c of on.members) if (c.pins !== null) repin(c);
  for (const c of on.members) if (c.anchored > 0) place(c);
  return copies;
}

/** Copies of a transport's mixes as they stand, on a transport of their own. */
export function standingCopies(transport: Transport): { on: Transport; copies: Copies } {
  const on = restage(transport);
  if (transport.drive !== null) on.drive = { ...transport.drive };
  const copies: Copies = new Map();
  // Copying a record runs its patch's `clone`, a read of the live mixes like any other of its callbacks.
  readingEach(transport.members, () => {
    for (const m of transport.members) {
      const c = copyMix(m, on);
      copyAhead(m, c);
      takeLeft(m, c);
      copies.set(m, c);
    }
  });
  return { on, copies };
}

/** Gives a copy the voices that have left its mix, which an anchor can still name, held by its copies of their owners. */
function takeLeft<I, O>(mix: Mixer<I, O>, c: Mixer<I, O>): void {
  const byId = new Map(c.cued.map((v) => [v.id, v]));
  for (const list of [mix.gone, mix.cued])
    for (const v of list) {
      if (v.state !== 'done') continue;
      const owner = v.owner === null ? undefined : byId.get(v.owner.id);
      c.gone.push(owner === undefined ? v : Object.create(v, { owner: { value: owner } }));
    }
  for (const d of mix.departed.all) {
    const clock = d.clock === null ? undefined : byId.get(d.clock.id);
    c.departed.all.add(clock === undefined ? d : { ...d, clock: clock as Voice<unknown, unknown> });
  }
  c.departed.nextFrom = mix.departed.nextFrom;
}
