import type { Paged } from '../../types.js';
import { builtIn, cloneApart, plainObject } from '../mix/debug/clone.js';
import type { PackedRecord } from './pack.js';
import { lifeData, pagedLives, pageKey } from './page-records.js';

type Channels = {
  sample?: Record<string, unknown> | undefined;
  base?: Record<string, unknown> | undefined;
  slope?: Record<string, unknown> | undefined;
};

export interface ArchivedPose {
  channels: Channels;
  scope: string;
  refs: [placeholder: object, id: number][];
}

const session = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;
let scope = 0;
const missing = Symbol('archive pose reference no longer held');

/** Copies containers so references can be replaced inside cycles as well as at channel roots. */
function graph(
  value: unknown,
  replace: (value: unknown) => unknown,
  seen: Map<object, unknown>,
): unknown {
  const replacement = replace(value);
  if (!Object.is(replacement, value)) return replacement;
  if (value === null || typeof value !== 'object') return value;
  if (seen.has(value)) return seen.get(value);
  const visit = (item: unknown) => graph(item, replace, seen);
  if (value instanceof Map) {
    const out = new Map();
    seen.set(value, out);
    for (const [key, item] of Map.prototype.entries.call(value)) out.set(visit(key), visit(item));
    return out;
  }
  if (value instanceof Set) {
    const out = new Set();
    seen.set(value, out);
    for (const item of Set.prototype.values.call(value)) out.add(visit(item));
    return out;
  }
  if (!Array.isArray(value) && !plainObject(value)) return value;
  const out = Array.isArray(value) ? new Array(value.length) : {};
  seen.set(value, out);
  for (const [key, item] of Object.entries(value))
    Object.defineProperty(out, key, {
      value: visit(item),
      writable: true,
      enumerable: true,
      configurable: true,
    });
  return out;
}

export class ArchivePoses {
  private readonly scope = `${session}:${++scope}`;
  private next = 0;
  private readonly pending = new WeakMap<object, unknown>();
  private readonly held = new Map<number, unknown>();
  private readonly rows = new Map<string, { seq: number; ids: Set<number> }>();

  pack(channels: Channels): ArchivedPose {
    const refs: ArchivedPose['refs'] = [];
    const tokens = new Map<unknown, object>();
    const values: unknown[] = [];
    const replace = (value: unknown) => {
      const referenced =
        typeof value === 'function' ||
        typeof value === 'symbol' ||
        (value !== null &&
          typeof value === 'object' &&
          !Array.isArray(value) &&
          !plainObject(value) &&
          !builtIn(value));
      if (!referenced) return value;
      const prior = tokens.get(value);
      if (prior !== undefined) return prior;
      const token = {};
      tokens.set(value, token);
      values.push(value);
      refs.push([token, ++this.next]);
      return token;
    };
    const encoded = graph(channels, replace, new Map()) as Channels;
    const packed = cloneApart({ channels: encoded, scope: this.scope, refs });
    for (const [i, [token]] of packed.refs.entries()) this.pending.set(token, values[i]);
    return packed;
  }

  unpack(pose: ArchivedPose): Channels {
    const copy = cloneApart(pose);
    const refs = new Map<unknown, unknown>();
    for (const [token, id] of copy.refs) {
      const value = copy.scope === this.scope && this.held.has(id) ? this.held.get(id) : missing;
      refs.set(token, value);
    }
    const channels = copy.channels;
    const seen = new Map<object, unknown>();
    let lost = false;
    const read = (value: unknown) => {
      if (!refs.has(value)) return value;
      const resolved = refs.get(value);
      lost ||= resolved === missing;
      return resolved;
    };
    for (const field of ['sample', 'base', 'slope'] as const) {
      const channel = channels[field];
      if (channel === undefined) continue;
      const out: Record<string, unknown> = {};
      for (const [name, value] of Object.entries(channel)) {
        lost = false;
        const resolved = graph(value, read, seen);
        if (lost) {
          // A shared subtree that contains a missing reference must also be checked at other roots.
          seen.clear();
          if (field === 'sample') {
            delete channels.sample;
            break;
          }
        } else
          Object.defineProperty(out, name, {
            value: resolved,
            writable: true,
            enumerable: true,
            configurable: true,
          });
        channels[field] = out;
      }
    }
    return channels;
  }

  paged(row: Paged): void {
    let ids: Set<number> | undefined;
    if (row.stream === 'snap') ids = this.remember(lifeData(row).data as PackedRecord, ids);
    else if (row.stream === 'left') {
      for (const entry of pagedLives(row))
        ids = this.remember((lifeData(entry).data as [PackedRecord | null])[0], ids);
    } else if (row.stream === 'voice') {
      const voice = row.data as {
        records: [unknown, PackedRecord][];
        left: [unknown, number, number, PackedRecord | null][];
      };
      for (const [, record] of voice.records) ids = this.remember(record, ids);
      for (const [, , , record] of voice.left) ids = this.remember(record, ids);
    } else return;

    if (ids === undefined && this.rows.size === 0) return;
    const key = pageKey(row);
    const previous = this.rows.get(key);
    if (previous !== undefined)
      for (const id of previous.ids) if (!ids?.has(id)) this.held.delete(id);
    if (ids === undefined) this.rows.delete(key);
    else this.rows.set(key, { seq: row.seq, ids });
  }

  private remember(
    record: PackedRecord | null,
    ids: Set<number> | undefined,
  ): Set<number> | undefined {
    if (record === null) return ids;
    if (record.pose?.scope === this.scope)
      for (const [token, id] of record.pose.refs) {
        if (this.pending.has(token)) {
          this.held.set(id, this.pending.get(token));
          this.pending.delete(token);
        } else if (!this.held.has(id)) continue;
        ids ??= new Set();
        ids.add(id);
      }
    for (const snap of record.snaps ?? []) ids = this.remember(snap[2], ids);
    return ids;
  }

  cut(seq: number): void {
    for (const [key, entry] of this.rows) {
      if (entry.seq <= seq) continue;
      for (const id of entry.ids) this.held.delete(id);
      this.rows.delete(key);
    }
  }
}
