import type { Mixer } from '../../mix/mixer.js';
import { matchesPlace, type PlacementOp, placementCall } from '../seek/places.js';
import { calling, stampEntry } from './tape.js';

type PlacementLog = { entries: WeakRef<PlacementOp>[]; sweep: number };
const logs = new WeakMap<object, PlacementLog>();

/** A plot replaces placement operations currently on the made side of the tape. */
export function replacePlacements<I, O>(mix: Mixer<I, O>): void {
  const log = logs.get(mix);
  const { transport } = mix;
  const { tape } = transport;
  if (log === undefined || tape === undefined) return;
  const group = calling.get(transport);
  const depth = tape.undoDepth();
  log.entries = log.entries.filter((ref) => {
    const op = ref.deref();
    if (op === undefined || op.superseded === true) return false;
    const made = op.owner.made;
    if (made?.evicted) return false;
    if (made === undefined) {
      if (group === op.owner) op.superseded = true;
      return op.superseded !== true;
    }
    const index = tape.depthAt(made.k) - 1;
    if (index >= 0 && index < depth && stampEntry(transport, tape, index) === made) {
      op.superseded = true;
      return false;
    }
    return true;
  });
  log.sweep = Math.max(64, log.entries.length * 2);
}

export function rememberPlacement(mix: object, drop: PlacementOp): void {
  let log = logs.get(mix);
  if (log === undefined) {
    log = { entries: [], sweep: 64 };
    logs.set(mix, log);
  }
  if (log.entries.length >= log.sweep) {
    log.entries = log.entries.filter((ref) => {
      const entry = ref.deref();
      return entry !== undefined && entry.superseded !== true && !entry.owner.made?.evicted;
    });
    log.sweep = Math.max(64, log.entries.length * 2);
  }
  log.entries.push(new WeakRef(drop));
}

/** The original occurrence on replay, or a new entry while running the live host call. */
export function placementOp<I, O>(
  mix: Mixer<I, O>,
  kind: PlacementOp['kind'],
  subject?: I,
): PlacementOp | undefined {
  const group = calling.get(mix.transport);
  if (group === undefined || mix.transport.tape === undefined) return undefined;
  const i = group.placeCursor ?? 0;
  group.placeCursor = i + 1;
  if (mix.replaying) {
    const op = group.placements?.[i];
    if (
      op?.kind === kind &&
      op.slot === mix.slot &&
      (kind === 'plot' || matchesPlace(op.call, mix.slot, subject))
    )
      return op;
    return undefined;
  }
  const op: PlacementOp =
    kind === 'plot'
      ? { kind, slot: mix.slot, owner: group }
      : { kind, slot: mix.slot, owner: group, call: placementCall(mix.slot, subject, group) };
  group.placements ??= [];
  group.placements[i] = op;
  rememberPlacement(mix, op);
  return op;
}
