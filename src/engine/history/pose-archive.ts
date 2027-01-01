import type { Paged } from '../../types.js';
import { cloneApart, copyArchive, plainObject } from '../mix/debug/clone.js';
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
  symbols?: [target: object, key: object, value: unknown][];
}

const session = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;
let scope = 0;
const missing = Symbol('archive pose reference no longer held');

function put(out: object, key: PropertyKey, value: unknown): void {
  Object.defineProperty(out, key, { value, writable: true, enumerable: true, configurable: true });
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
    const reference = (value: unknown) => {
      const prior = tokens.get(value);
      if (prior !== undefined) return prior;
      const token = {};
      tokens.set(value, token);
      values.push(value);
      refs.push([token, ++this.next]);
      return token;
    };
    const symbols: NonNullable<ArchivedPose['symbols']> = [];
    const encoded = copyArchive(channels, {
      reference,
      symbol: (target, key, value) => symbols.push([target, reference(key), value]),
    });
    // The encoding already owns its containers. A store may clone it again, including the tokens.
    for (const [i, [token]] of refs.entries()) this.pending.set(token, values[i]);
    return {
      channels: encoded,
      scope: this.scope,
      refs,
      ...(symbols.length === 0 ? {} : { symbols }),
    };
  }

  unpack(pose: ArchivedPose): Channels {
    const copy = cloneApart(pose);
    const refs = new Map<unknown, unknown>();
    for (const [token, id] of copy.refs) {
      const value = copy.scope === this.scope && this.held.has(id) ? this.held.get(id) : missing;
      refs.set(token, value);
    }
    const symbols = new Map<object, [object, unknown][]>();
    for (const [target, key, value] of copy.symbols ?? []) {
      let entries = symbols.get(target);
      if (entries === undefined) {
        entries = [];
        symbols.set(target, entries);
      }
      entries.push([key, value]);
    }
    const seen = new Map<object, unknown>();
    const added: object[] = [];
    function read(value: unknown): unknown {
      if (refs.has(value)) {
        const out = refs.get(value);
        if (out === missing) throw missing;
        return out;
      }
      if (value === null || typeof value !== 'object') return value;
      if (seen.has(value)) return seen.get(value);
      if (value instanceof Map) {
        const out = new Map();
        remember(value, out);
        for (const [key, item] of value) out.set(read(key), read(item));
        return out;
      }
      if (value instanceof Set) {
        const out = new Set();
        remember(value, out);
        for (const item of value) out.add(read(item));
        return out;
      }
      if (!Array.isArray(value) && !plainObject(value)) return value;
      const out = Array.isArray(value) ? new Array(value.length) : {};
      remember(value, out);
      for (const [key, item] of Object.entries(value)) put(out, key, read(item));
      for (const [key, item] of symbols.get(value) ?? []) put(out, read(key) as symbol, read(item));
      return out;
    }

    function remember(value: object, out: unknown): void {
      added.push(value);
      seen.set(value, out);
    }
    function attempt(value: unknown): unknown {
      const mark = added.length;
      try {
        return read(value);
      } catch (error) {
        if (error !== missing) throw error;
        while (added.length > mark) seen.delete(added.pop() as object);
        return missing;
      }
    }

    const channels: Channels = {};
    for (const field of ['sample', 'base', 'slope'] as const) {
      const channel = copy.channels[field];
      if (channel === undefined) continue;
      const out = attempt(channel);
      if (out !== missing) channels[field] = out as Channels[typeof field];
      else if (field !== 'sample' && !refs.has(channel)) {
        const partial: Record<string, unknown> = {};
        for (const [key, item] of Object.entries(channel)) {
          const value = attempt(item);
          if (value !== missing) put(partial, key, value);
        }
        for (const [token, item] of symbols.get(channel) ?? []) {
          const key = attempt(token);
          if (key === missing) continue;
          const value = attempt(item);
          if (value !== missing) put(partial, key as symbol, value);
        }
        channels[field] = partial;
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
