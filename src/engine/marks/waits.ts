import type { Handle, MarkName, Turn, Wait, Waits } from '../../types.js';
import { asPlaced } from '../history/tape/placed.js';
import type { Mixer } from '../mix/mixer.js';
import type { Target } from '../time/anchor.js';
import { firstUnder, mixTime } from '../time/map.js';
import { nowSoFar } from '../time/now.js';
import { endLengthOf, readsAt } from '../time/place.js';
import { type Answer, type Heard, member, resolve, type Source } from '../time/resolve.js';
import { hostSetOut } from '../voice/fade.js';
import type { Voice } from '../voice/voice.js';
import { markOf } from './marks.js';
import { reachOf, stampOf } from './stamp.js';
import { voiceIn } from './timing.js';

/** The sides of a placement, and the path `resolve` keeps each by. */
const SIDES = [
  ['start', 'start'],
  ['in', 'start'],
  ['out', 'out'],
  ['end', 'out'],
] as const;

/** `mix.waits`: see `Mix.waits`. */
export function waitsOf<I, O>(mix: Mixer<I, O>, handle: Handle<I>): Waits {
  const voice = voiceIn(mix, handle, 'waits');
  // Sent back to before its cue, it has yet to ask for anything.
  if (voice.parked) return {};
  mix.readDepth++;
  try {
    const on = asPlaced(mix, voice);
    return new Asking(mix, on.mix, on.voice).waits();
  } finally {
    mix.endRead();
  }
}

/** Whose mark an answer is: a voice's, an announcement's, or neither. */
interface Of {
  readonly voice?: number | undefined;
  readonly announced?: Heard | undefined;
}

/** One voice asked, as the next sync will place it, its answers dated by the `live` mix's clock. */
class Asking<I, O> {
  private readonly reach;

  constructor(
    private readonly live: Mixer<I, O>,
    private readonly mix: Mixer<I, O>,
    private readonly voice: Voice<I, O>,
  ) {
    this.reach = reachOf(live);
  }

  waits(): Waits {
    const { voice } = this;
    const { anchor, earliest } = voice.spec;
    const out: { -readonly [K in keyof Waits]: Waits[K] } = {};
    const begun = voice.state !== 'pending';
    for (const [side, path] of SIDES) {
      const a = anchor?.[side];
      if (a === undefined || typeof a === 'number') continue;
      // A show's own end stands in for its length, and a fade the host set takes an anchor's place.
      if (path === 'out' && (hostSetOut(voice) || endLengthOf(anchor) !== undefined)) continue;
      const settled = path === 'start' ? begun : voice.state === 'fading' || voice.state === 'done';
      out[side] = settled ? this.settled(a, path, side) : this.open(a, path, undefined, resolve);
    }
    if (voice.owner?.fitting != null && earliest !== undefined && typeof earliest !== 'number')
      out.earliest = begun
        ? this.settled(earliest, 'earliest')
        : this.open(earliest, 'earliest', Number.NEGATIVE_INFINITY, resolve);
    const turn = this.turn();
    if (turn !== undefined) out.turn = turn;
    return out;
  }

  /** What `a` answers now, asked as a sync asks it but keeping nothing. */
  private open(
    a: Target,
    path: string,
    before: number | undefined,
    ask: typeof resolve | typeof member,
  ): Wait {
    const { mix, voice } = this;
    const answer: Answer = ask(mix, a, voice, before, path, false);
    // With nothing left to follow, what it followed last still places it.
    const kept = answer.time === null ? voice.sources?.get(path) : undefined;
    if (kept !== undefined)
      return this.said(a, this.dateOf(kept), kept, (m, p) => this.open(m, p, before, member), path);
    const { source, heard } = answer;
    // One already passed can be gone from the mix, while its name is kept with what it answered.
    const found =
      heard === true
        ? (mix.announced.find((x) => x.order === source) ?? voice.sources?.get(path)?.announced)
        : undefined;
    const of: Of = heard === true ? { announced: found } : { voice: source };
    const at = answer.time == null ? undefined : answer.at;
    return this.said(a, at, of, (m, p) => this.open(m, p, before, member), path);
  }

  /** What `a` answered as it placed the voice, `side` naming the mark it set where it stands alone. */
  private settled(a: Target, path: string, side?: MarkName): Wait {
    const { mix, voice } = this;
    const kept = voice.sources?.get(path);
    const placed = path === 'out' ? voice.outAt : voice.start;
    // A store written before a voice kept its sources still has where they put it.
    const at =
      kept !== undefined
        ? this.dateOf(kept, true)
        : side !== undefined && voice.sources === null && placed < Number.POSITIVE_INFINITY
          ? markOf(mix, voice, side)
          : undefined;
    return this.said(a, at, kept ?? {}, (m, p) => this.settled(m, p), path, 'never');
  }

  private said(
    a: Target,
    at: number | undefined,
    of: Of,
    ask: (m: Target, path: string) => Wait,
    path: string,
    unknown: 'waiting' | 'never' = 'waiting',
  ): Wait {
    const host = this.stamp(at);
    const joins = a.form === 'all' || a.form === 'any';
    const { voice, announced } = of;
    return {
      form: a.form,
      state: host === undefined ? unknown : 'known',
      at: host,
      voice,
      announced: announced && {
        name: announced.name,
        score: announced.score,
        tags: announced.tags,
      },
      members: joins ? a.members.map((m, i) => ask(m, `${path}.${i}`)) : [],
    };
  }

  /** The mix time a kept answer came at: once `settled`, by the clocks its owner ran on to it, whatever it does since. */
  private dateOf({ time, floor }: Source, settled = false): number | undefined {
    const { owner } = this.voice;
    if (owner === null) return time;
    if (!Number.isFinite(time)) return floor;
    const at = settled ? firstUnder(owner, time) : readsAt(owner, time, nowSoFar(this.mix));
    return floor !== undefined && floor > at ? floor : at;
  }

  private turn(): Turn | undefined {
    const { laid, owner } = this.voice;
    if (laid === null || owner === null) return undefined;
    const at = Number.isNaN(laid.at)
      ? undefined
      : this.voice.state === 'pending'
        ? mixTime(owner, laid.at)
        : firstUnder(owner, laid.at);
    return { voice: laid.after, at: this.stamp(at), jumped: laid.jumped };
  }

  /** Host time at mix time `at`; undefined where the clocks as they run never come to it. */
  private stamp(at: number | undefined): number | undefined {
    if (at === undefined || !Number.isFinite(at)) return undefined;
    const host = stampOf(this.live, at, this.reach, this.voice.cuedOnDrive);
    return Number.isFinite(host) ? host : undefined;
  }
}
