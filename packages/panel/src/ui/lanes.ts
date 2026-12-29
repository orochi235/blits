import type { MarkInfo, VoiceInfo } from '../protocol.js';
import { AHEAD_CAP_MS, AHEAD_MS, WINDOW_MS } from '../store.js';

/** One voice's stretch of the plan. */
export interface Span {
  voice: number;
  label: string;
  marks: MarkInfo[];
  /**
   * Its start, or -Infinity where that lies before what was listed. A voice canceled before it
   * began, or set to be, has its end here too: it never plays.
   */
  from: number;
  /** Its end, or Infinity where none is known: it loops for good, or ends past the cap. */
  to: number;
}

/** One row of the plan: a track's voices, or a voice with no track on its own. */
export interface Lane {
  /** Unique among the lanes: `track:` and the track's name, or `voice:` and the id of a voice with none. */
  key: string;
  label: string;
  spans: Span[];
  /** Where its earliest voice starts. */
  from: number;
}

const playing = new Set(['live', 'frozen', 'fading']);

/**
 * The plan by track, earliest start first: a lane for each track, holding its voices, and one for
 * each voice with none, from what the marks list and the voices playing on without one; and the
 * marks the host announced.
 */
export function lanesOf(
  marks: readonly MarkInfo[],
  voices: readonly VoiceInfo[],
): { lanes: Lane[]; announced: MarkInfo[] } {
  const known = new Map(voices.map((v) => [v.id, v]));
  const byVoice = new Map<number, { span: Span; track: string | null }>();
  const span = (id: number, name: string | null, track: string | null) => {
    let s = byVoice.get(id);
    if (s === undefined) {
      const v = known.get(id);
      s = {
        span: {
          voice: id,
          label: v?.name ?? name ?? `#${id}`,
          marks: [],
          from: Number.NEGATIVE_INFINITY,
          to: Number.POSITIVE_INFINITY,
        },
        track: v?.track ?? track,
      };
      byVoice.set(id, s);
    }
    return s.span;
  };
  const announced: MarkInfo[] = [];
  for (const m of marks) {
    if (m.voice === null) {
      announced.push(m);
      continue;
    }
    const s = span(m.voice, m.name, m.track);
    s.marks.push(m);
    if (m.mark === 'start') s.from = m.at;
    if (m.mark === 'end') s.to = m.at;
    if (m.unplayed) s.from = s.to = m.at;
  }
  for (const v of voices) if (playing.has(v.state)) span(v.id, v.name, v.track);

  const byKey = new Map<string, Lane>();
  for (const { span: s, track } of byVoice.values()) {
    const key = track === null ? `voice:${s.voice}` : `track:${track}`;
    let lane = byKey.get(key);
    if (lane === undefined) {
      lane = { key, label: track ?? s.label, spans: [], from: s.from };
      byKey.set(key, lane);
    }
    lane.spans.push(s);
    lane.from = Math.min(lane.from, s.from);
  }
  const lanes = [...byKey.values()];
  for (const l of lanes) l.spans.sort((a, b) => a.from - b.from || a.voice - b.voice);
  lanes.sort((a, b) => a.from - b.from || (a.spans[0]?.voice ?? 0) - (b.spans[0]?.voice ?? 0));
  return { lanes, announced };
}

/** A bar occupies a row only where its clipped interval has positive width. */
export function hasBar(span: Span, lo: number, hi: number): boolean {
  return Math.min(span.to, hi) > Math.max(span.from, lo);
}

/** The spans with bars or marks in [lo, hi], grouped by lane. */
export function lanesIn(lanes: readonly Lane[], [lo, hi]: readonly [number, number]): Lane[] {
  return lanes
    .flatMap((lane) => {
      let from = Number.POSITIVE_INFINITY;
      const spans = lane.spans.filter((span) => {
        if (hasBar(span, lo, hi)) {
          from = Math.min(from, Math.max(lo, span.from));
          return true;
        }
        let firstMark = Number.POSITIVE_INFINITY;
        for (const mark of span.marks)
          if (mark.at >= lo && mark.at <= hi) firstMark = Math.min(firstMark, mark.at);
        from = Math.min(from, firstMark);
        return firstMark !== Number.POSITIVE_INFINITY;
      });
      // Bars retain their start order, and LaneRow orders the visible ticks by time.
      return spans.length === 0 ? [] : [{ ...lane, spans, from }];
    })
    .sort((a, b) => a.from - b.from || (a.spans[0]?.voice ?? 0) - (b.spans[0]?.voice ?? 0));
}

/**
 * The span the plan and plots share: back to the first sample, or to the earliest mark within the
 * plots' window where that is earlier, and ahead `AHEAD_MS`, stretched to the furthest mark up to
 * `AHEAD_CAP_MS`. On a mix running back, the marks before the first sample are those to come.
 */
export function axisOf(
  head: number,
  times: readonly number[],
  marks: readonly MarkInfo[],
  now = head,
  backward = false,
): [number, number] {
  const first = times[0];
  const last = times[times.length - 1];
  const clock = Number.isFinite(now) ? now : head;
  if (!Number.isFinite(clock)) return [first ?? 0, Math.max((first ?? 0) + 1, last ?? 1)];
  const shown = Number.isFinite(head) ? head : clock;
  let earliest = backward ? clock - AHEAD_MS : (first ?? clock - AHEAD_MS);
  let furthest = clock + AHEAD_MS;
  for (const m of marks) {
    if (m.at < earliest) earliest = m.at;
    if (m.at > furthest) furthest = m.at;
  }
  const from = Math.min(first ?? shown, shown, Math.max(clock - WINDOW_MS, earliest));
  const to = Math.max(Math.min(furthest, clock + AHEAD_CAP_MS), last ?? shown, shown);
  return [from, Math.max(from + 1, to)];
}

/** The time still ahead of the raw clock, clipped to the displayed axis. */
export function aheadOf(
  [min, max]: readonly [number, number],
  clock: number,
  backward = false,
): readonly [number, number] | null {
  if (!Number.isFinite(clock)) return null;
  const at = Math.min(max, Math.max(min, clock));
  return backward ? [min, at] : [at, max];
}
