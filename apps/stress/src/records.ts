import { once } from 'node:events';
import type { Writable } from 'node:stream';
import { finished } from 'node:stream/promises';

/** Bytes the cap marker takes at most, kept free under the cap. */
const MARKER_ROOM = Buffer.byteLength(`${JSON.stringify({ capped: Number.MAX_SAFE_INTEGER })}\n`);

export interface Recorder {
  /** Writes `rec` as one JSON line, or when capped, a marker naming frame `f` if it fits. */
  write(rec: unknown, f?: number): void;
  /** Resolves once the stream has written enough of what it holds to take more. */
  drain(): Promise<void>;
  /** Ends the stream; resolves once it is flushed. */
  end(): Promise<void>;
}

/** Writes records to `out` until they would pass `cap` bytes, marker included; then calls `onCap` once. */
export function createRecorder(out: Writable, cap: number, onCap?: () => void): Recorder {
  let bytes = 0;
  let capped = false;
  const stop = new AbortController();
  const completion = finished(out, { cleanup: true, readable: false });
  const stopped = () => stop.abort();
  void completion.then(stopped, stopped);
  return {
    write(rec, f = 0) {
      if (capped) return;
      const json = JSON.stringify(rec);
      if (json === undefined) throw new TypeError('record must serialize to JSON');
      const line = `${json}\n`;
      const size = Buffer.byteLength(line);
      if (bytes + size + MARKER_ROOM > cap) {
        capped = true;
        const marker = `${JSON.stringify({ capped: f })}\n`;
        if (bytes + Buffer.byteLength(marker) <= cap) out.write(marker);
        onCap?.();
        return;
      }
      bytes += size;
      out.write(line);
    },
    async drain() {
      if (stop.signal.aborted || out.destroyed || out.writableEnded) {
        await completion;
      } else if (out.writableNeedDrain) {
        try {
          await once(out, 'drain', { signal: stop.signal });
        } catch (error) {
          if (!stop.signal.aborted) throw error;
          await completion;
        }
      }
    },
    async end() {
      if (!out.writableEnded && !out.destroyed) out.end();
      await completion;
    },
  };
}
