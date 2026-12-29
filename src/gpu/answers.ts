import { Store } from '../engine/history/seek/store.js';
import type { Mixer } from '../engine/mix/mixer.js';
import { askIn } from '../engine/mix/refuse.js';
import type { Named } from '../engine/subject/named.js';
import { headOf } from '../engine/voice/records/chain.js';
import { unreached } from '../engine/voice/records/unreached.js';
import { type Asked, withPreviewAnswers } from '../engine/voice/stagger/asked.js';
import { delayAheadUnmet, staggerKept, staggerMet } from '../engine/voice/stagger/delay.js';
import { journalOf } from '../engine/voice/stagger/ledger.js';
import type { Voice } from '../engine/voice/voice.js';

/** A voice's `stagger` and `target` answers for the registered subjects, in registration order. */
export interface Answer {
  /** Each registered subject's delay, registration order; null where the voice does not stagger. Never written: it may be the voice's `Named.ordered`. */
  readonly delays: Float64Array | null;
  /** One bit per registered subject, set where reached; null where every one is reached. */
  readonly reach: Uint32Array | null;
  /** Whether every delay of a reached subject is a finite number. */
  readonly finite: boolean;
}

/** Past this many milliseconds, a float cannot represent every whole millisecond. */
export const MAX_DELAY_SPREAD = 2 ** 24;

const windows = new WeakMap<Answer, { min: number; max: number }>();

// WGSL division may err by 2.5 ULP. Below 2^22, that and the rounding of the
// clock's high part fit within the kernel's one-pass correction.
export const RELATIVE_PASS_LIMIT = 2 ** 22;

/** The smallest and largest delay of reached subjects. */
export function delayWindow(answer: Answer): { min: number; max: number } {
  const had = windows.get(answer);
  if (had !== undefined) return had;
  const { delays, reach, finite } = answer;
  let min = Number.POSITIVE_INFINITY;
  let max = Number.NEGATIVE_INFINITY;
  if (finite && delays !== null)
    for (let row = 0; row < delays.length; row++) {
      if (!reached(reach, row)) continue;
      const delay = delays[row] as number;
      min = Math.min(min, delay);
      max = Math.max(max, delay);
    }
  const made = min <= max ? { min, max } : { min: 0, max: 0 };
  windows.set(answer, made);
  return made;
}

/** Keep small offsets as they are, and count large ones from a pass near the first delay. */
export function delayAnchorOf(answer: Answer, duration: number): number {
  const { min, max } = delayWindow(answer);
  const reach = Math.max(Math.abs(min), Math.abs(max));
  if (
    reach <= MAX_DELAY_SPREAD &&
    (!(duration > 0 && Number.isFinite(duration)) || reach / duration < RELATIVE_PASS_LIMIT)
  )
    return 0;
  const pass =
    duration > 0 && Number.isFinite(duration) ? Math.floor(min / duration) * duration : min;
  return Number.isFinite(pass) && max - pass <= MAX_DELAY_SPREAD ? pass : min;
}

/**
 * Whether a voice's delays or reach can differ by subject: it staggers, has a `target`, or names its
 * subjects. One that does none of these reaches every subject at delay 0, with nothing to ask.
 */
export function varies(voice: Voice<unknown, unknown>): boolean {
  const { stagger, target } = voice.spec;
  return stagger !== undefined || target !== undefined || voice.named !== null;
}

/** The oldest frame a seek can go back to: any, where a store keeps those memory lets go of. */
export function oldestFrame<I>(mix: Mixer<I, unknown>): number {
  const t = mix.transport;
  if (t.history === undefined) return mix.seq;
  return t.pager === null ? (t.frames.first?.seq ?? mix.seq) : 0;
}

/** One answer's lifetime, ending at the first frame where it no longer stood. */
interface DatedAnswer {
  readonly delay: number | null;
  readonly from: number;
  to: number;
}

interface AnswerHistory<I> {
  readonly runs: Map<I, DatedAnswer[]>;
  untilSweep: number;
}

/** One voice's answers, for the subjects it was asked about since its cue. */
interface Known<I> {
  readonly by: Store<I, number | null>;
  readonly cuedSeq: number;
  backs: number;
  readonly history: AnswerHistory<I> | null;
}

/** What a hook reads through, let go of when the side's hooks lapse, wherever their voices are. */
interface Life<I> {
  answers: Answers<I> | null;
}

/**
 * The gpu side's table of `stagger` and `target` answers: each asked once per voice per subject,
 * and handed to the voice's `asked` so the CPU takes them rather than asking again.
 */
export class Answers<I> {
  private list: readonly I[] = [];
  private at = new Map<I, number>();
  private repeats = new Map<I, number[]>();
  private provisional = new WeakMap<Voice<I, unknown>, number[]>();
  private made = new WeakMap<Voice<I, unknown>, Answer>();
  private candidate = new WeakMap<
    Voice<I, unknown>,
    { answer: Answer; checked: number; frame: number }
  >();
  private checking = 0;
  /** Callbacks asked for answers so far, any of which can have met any subject. */
  private asks = 0;
  private readonly installed = new WeakMap<Voice<I, unknown>, Asked<I>>();
  /** Per named list, or the list of the group filing it, whether it is `list` in order. */
  private inOrders = new WeakMap<readonly unknown[], boolean>();
  /** The answers of each voice over no named list. */
  private readonly known = new WeakMap<Voice<I, unknown>, Known<I>>();
  /** Seeks back the mix has made. */
  private backs = 0;
  /** Ended by `detach`, which can reach only the voices in the mix, and not one a seek parked. */
  private life: Life<I> = { answers: this };

  constructor(private readonly mix: Mixer<I, unknown>) {}

  /**
   * Indexes `list`; each voice's arrays are made again at its next `of`, asking only subjects it
   * has never answered for that voice.
   */
  register(list: readonly I[]): void {
    this.list = list;
    // Installed hooks read the current registration and keep no superseded row arrays.
    const at = new Map<I, number>();
    const repeats = new Map<I, number[]>();
    list.forEach((s, i) => {
      const first = at.get(s);
      if (first === undefined) at.set(s, i);
      else {
        const rows = repeats.get(s);
        if (rows === undefined) repeats.set(s, [first, i]);
        else rows.push(i);
      }
    });
    this.at = at;
    this.repeats = repeats;
    this.made = new WeakMap();
    this.candidate = new WeakMap();
    this.provisional = new WeakMap();
    this.inOrders = new WeakMap();
    for (const voice of [...this.mix.cued, ...this.mix.gone]) {
      if (!this.installed.has(voice)) continue;
      const known = this.known.get(voice);
      if (!list.some((subject) => known?.by.has(subject))) this.unhook(voice);
    }
  }

  /**
   * A seek back: each voice's arrays are made again at its next `of`, its delays taken as the
   * voice's kept answers give them where it stood, so a replay asks nothing the live mix did not.
   * One parked is in neither list, and its answers lapse with its cue. A subject dropped since
   * `frame` has the answer again that stood then.
   */
  back(frame: number): void {
    this.backs++;
    for (const voice of [...this.mix.cued, ...this.mix.gone]) {
      const known = this.knownOf(voice, this.backs - 1);
      if (known === undefined) continue;
      known.backs = this.backs;
      if (known.history === null) continue;
      for (const [subject, run] of known.history.runs) {
        while ((run.at(-1)?.from ?? -Infinity) > frame) run.pop();
        const last = run.at(-1);
        if (last === undefined || last.to <= frame) {
          known.by.delete(subject);
          if (last === undefined) known.history.runs.delete(subject);
        } else {
          last.to = Infinity;
          known.by.set(subject, last.delay);
        }
      }
      if (this.list.some((subject) => known.by.has(subject))) this.hook(voice);
    }
    this.made = new WeakMap();
    this.candidate = new WeakMap();
    this.provisional = new WeakMap();
  }

  /** The answers `voice` was given since its cue, which stood through every seek by `backs`. */
  private knownOf(voice: Voice<I, unknown>, backs = this.backs): Known<I> | undefined {
    const known = this.known.get(voice);
    return known?.backs === backs && known.cuedSeq === voice.cuedSeq ? known : undefined;
  }

  /** Forgets `voice`'s answer for `subject`, so its next `of` asks for it afresh. */
  forget(voice: Voice<I, unknown>, subject: I): void {
    const known = this.knownOf(voice);
    if (known !== undefined) this.write(known, subject, undefined);
    this.made.delete(voice);
    this.candidate.delete(voice);
    this.provisional.delete(voice);
  }

  /** Writes a meeting or ends it, keeping all answers a seek can still reach. */
  private write(known: Known<I>, subject: I, delay: number | null | undefined): void {
    if (Object.is(known.by.get(subject), delay)) return;
    if (delay === undefined) known.by.delete(subject);
    else known.by.set(subject, delay);
    const history = known.history;
    if (history === null) return;
    const { seq } = this.mix;
    const { runs } = history;
    let run = runs.get(subject);
    if (run === undefined) {
      run = [];
      runs.set(subject, run);
    }
    const last = run.at(-1);
    if (last?.to === Infinity) {
      if (last.from === seq) run.pop();
      else last.to = seq;
    }
    if (delay !== undefined) run.push({ delay, from: seq, to: Infinity });
    if (run.length === 0) runs.delete(subject);
    if (--history.untilSweep > 0) return;
    const first = oldestFrame(this.mix);
    const { frames } = this.mix.transport;
    let retained = 0;
    for (const [key, entries] of runs) {
      const kept = entries.filter(
        (e) =>
          e.to === Infinity || (e.to > first && frames.landsBetween(Math.max(first, e.from), e.to)),
      );
      if (kept.length === 0) runs.delete(key);
      else {
        runs.set(key, kept);
        retained += kept.length;
      }
    }
    history.untilSweep = Math.max(64, retained);
  }

  private unhook(voice: Voice<I, unknown>): void {
    if (voice.asked === this.installed.get(voice)) voice.asked = null;
    this.installed.delete(voice);
  }

  /** Ends every CPU hook this side owns, when a seek goes back or its device can no longer fold. */
  detach(): void {
    this.life.answers = null;
    this.life = { answers: this };
    for (const v of this.mix.cued) this.unhook(v);
    for (const v of this.mix.gone) this.unhook(v);
  }

  /** A CPU probe can have met a subject between fold attempts, even within one frame. */
  checkCandidates(): void {
    this.checking++;
  }

  /** Looks up answers without making the voice meet the subjects. */
  of(voice: Voice<I, unknown>): Answer {
    const made = this.made.get(voice);
    if (made !== undefined) return made;
    // A stagger callback can replace the registration while making this answer.
    const candidates = this.candidate;
    const checked = this.checking;
    const frame = this.mix.frame;
    const previous = candidates.get(voice);
    const candidate = previous?.frame === frame ? previous : undefined;
    if (candidate !== undefined && candidate.checked === checked) return candidate.answer;
    const answer = this.answer(voice, candidate?.answer);
    candidates.set(voice, { answer, checked, frame });
    return answer;
  }

  /** Gives a diagnostic projection the same answers without making a live meeting. */
  preview<T>(voices: readonly Voice<I, unknown>[], read: () => T): T {
    const by = new Map<object, Asked<unknown>>();
    for (const v of voices) {
      if (v.named !== null || !varies(v as Voice<unknown, unknown>)) continue;
      by.set(v, askedOf(this.at, this.of(v)) as Asked<unknown>);
    }
    return withPreviewAnswers(by, read);
  }

  /** Invalidates the rows superseded by CPU meetings during this fold. */
  reconcile(voices: readonly Voice<I, unknown>[]): boolean {
    let changed = false;
    for (const voice of voices) {
      if (voice.named !== null || !varies(voice as Voice<unknown, unknown>)) continue;
      const answer = this.made.get(voice) ?? this.candidate.get(voice)?.answer;
      if (answer === undefined) continue;
      for (let row = 0; row < this.list.length; row++) {
        const met = this.metAs(voice, this.list[row] as I);
        if (met === undefined) continue;
        const given = reached(answer.reach, row) ? (answer.delays?.[row] ?? 0) : null;
        if (met === given || (Number.isNaN(met) && Number.isNaN(given))) continue;
        this.made.delete(voice);
        this.candidate.set(voice, { answer, checked: -1, frame: this.mix.frame });
        changed = true;
        break;
      }
    }
    return changed;
  }

  /** Saves the answers and installs the CPU hook only once the GPU has actually folded. */
  install(voice: Voice<I, unknown>): void {
    if (this.made.has(voice)) return;
    const answer = this.of(voice);
    this.made.set(voice, answer);
    this.candidate.delete(voice);
    this.provisional.delete(voice);
    if (voice.named !== null || !varies(voice as Voice<unknown, unknown>)) return;
    const known: Known<I> = this.knownOf(voice) ?? {
      by: new Store(),
      cuedSeq: voice.cuedSeq,
      backs: this.backs,
      history:
        this.mix.transport.history === undefined ? null : { runs: new Map(), untilSweep: 64 },
    };
    this.known.set(voice, known);
    let stood = true;
    for (let i = 0; i < this.list.length; i++) {
      const s = this.list[i] as I;
      const given = reached(answer.reach, i) ? (answer.delays?.[i] ?? 0) : null;
      // A callback asked for another voice, or for a weight, can have met the subject since.
      const met = this.metAs(voice, s);
      const delay = met === undefined ? given : met;
      if (delay !== given && !(Number.isNaN(delay) && Number.isNaN(given))) stood = false;
      if (
        delay !== null &&
        met === undefined &&
        answer.delays !== null &&
        known.by.get(s) === undefined
      )
        staggerMet(this.mix, voice, s, staggerKept(this.mix, voice, s) ?? delay);
      this.write(known, s, delay);
    }
    // Answered again for the next fold, by the meetings that stand.
    if (!stood) this.made.delete(voice);
    this.hook(voice);
  }

  private hook(voice: Voice<I, unknown>): void {
    const life = this.life;
    const read = (subject: I) => {
      const { answers } = life;
      return answers?.at.has(subject) ? answers.known.get(voice)?.by.get(subject) : undefined;
    };
    const hook: Asked<I> = {
      delay: (subject) =>
        voice.spec.stagger === undefined ? undefined : (read(subject) ?? undefined),
      reaches(subject) {
        const value = read(subject);
        return value === undefined ? undefined : value !== null;
      },
    };
    this.installed.set(voice, hook);
    voice.asked = hook;
  }

  /**
   * Whether `named` is the registered list, subject for subject: asked once for all the voices the
   * mix's index files in one group, which name the same list.
   */
  private inOrder(voice: Voice<I, unknown>, named: readonly I[]): boolean {
    const key = voice.group?.list ?? named;
    let known = this.inOrders.get(key);
    if (known === undefined) {
      known = inOrder(this.list, named);
      this.inOrders.set(key, known);
    }
    return known;
  }

  /** A registered subject's place in the list. */
  index(subject: I): number | undefined {
    return this.at.get(subject);
  }

  rowsOf(subject: I): readonly number[] {
    const row = this.at.get(subject);
    return row === undefined ? [] : (this.repeats.get(subject) ?? [row]);
  }

  /** The delay of an existing row at a seek, without asking the host. */
  keptDelay(voice: Voice<I, unknown>, row: number): number | undefined {
    const subject = this.list[row] as I;
    if (voice.named !== null)
      return voice.named.has(subject) ? (voice.named.delayOf(subject) ?? 0) : undefined;
    const met = this.metAs(voice, subject);
    if (met !== undefined) return met ?? undefined;
    const known = this.knownOf(voice)?.by.get(subject);
    if (known === null) return undefined;
    return voice.staggers?.next(subject) ?? known;
  }

  private answer(voice: Voice<I, unknown>, candidate?: Answer): Answer {
    const list = this.list;
    const n = list.length;
    const { named } = voice;
    if (named !== null && this.inOrder(voice, named.list)) return whole(named);
    const delays = voice.spec.stagger !== undefined ? new Float64Array(n) : null;
    const bits = new Uint32Array((n + 31) >>> 5);
    const put = (i: number, delay: number | null) => {
      const bit = 1 << (i & 31);
      if (delay === null) bits[i >>> 5] = (bits[i >>> 5] as number) & ~bit;
      else bits[i >>> 5] = (bits[i >>> 5] as number) | bit;
      if (delays !== null) delays[i] = delay ?? 0;
    };
    const known = this.knownOf(voice);
    if (named === null) journalOf(this.mix, voice);
    let provisional = this.provisional.get(voice);
    if (
      provisional === undefined &&
      voice.spec.stagger !== undefined &&
      this.mix.transport.history !== undefined
    ) {
      provisional = [];
      this.provisional.set(voice, provisional);
    }
    const asks = this.asks;
    for (let i = 0; i < n; i++) {
      const s = list[i] as I;
      let delay: number | null;
      if (named !== null) delay = named.has(s) ? (named.delayOf(s) ?? 0) : null;
      else {
        const before =
          candidate === undefined
            ? undefined
            : reached(candidate.reach, i)
              ? (candidate.delays?.[i] ?? 0)
              : null;
        delay = this.unnamed(voice, s, known?.by.get(s), before, provisional, i);
      }
      put(i, delay);
    }
    // A callback for a later subject can have met an earlier one.
    if (this.asks !== asks)
      for (let i = 0; i < n; i++) {
        const met = this.metAs(voice, list[i] as I);
        if (met !== undefined) put(i, met);
      }
    let all = true;
    let finite = true;
    for (let i = 0; i < n; i++) {
      if (!reached(bits, i)) all = false;
      else if (delays !== null && !Number.isFinite(delays[i])) finite = false;
    }
    return { delays, reach: all ? null : bits, finite };
  }

  /**
   * What a record the voice holds for the subject says of it, its delay where reached, else null:
   * undefined where none stands. One left by a parting says nothing of the next meeting.
   */
  private metAs(voice: Voice<I, unknown>, s: I): number | null | undefined {
    const parted = voice.parted?.has(s) === true;
    const held = voice.subjects.get(s);
    if (held?.metSeq === Infinity) return undefined;
    if (held?.reaches) return held.delay;
    if (parted) return undefined;
    return held !== undefined || unreached(voice, headOf(this.mix, s)?.slot ?? -1)
      ? null
      : undefined;
  }

  /**
   * A meeting the CPU made decides, before the answer kept or pending here, and those before the
   * host is asked again. A read inside a callback can make one, so each is followed by a look.
   */
  private unnamed(
    voice: Voice<I, unknown>,
    s: I,
    had: number | null | undefined,
    candidate: number | null | undefined,
    provisional: number[] | undefined,
    row: number,
  ): number | null {
    let met = this.metAs(voice, s);
    if (met !== undefined) return met;
    if (had !== undefined) return had;
    if (candidate !== undefined) return candidate;
    const { target, stagger } = voice.spec;
    if (target !== undefined) {
      this.asks++;
      const reaches = askIn(this.mix, target, s);
      met = this.metAs(voice, s);
      if (met !== undefined) return met;
      if (reaches === false) return null;
    }
    if (stagger === undefined) return 0;
    const kept = voice.staggers?.next(s) ?? provisional?.[row];
    if (kept !== undefined) return kept;
    this.asks++;
    const delay = delayAheadUnmet(this.mix, voice, s);
    met = this.metAs(voice, s);
    if (met !== undefined) return met;
    if (provisional !== undefined) provisional[row] = delay;
    return delay;
  }
}

/** Whether `named` is `list`, subject for subject, as a host naming every subject it registered has it. */
function inOrder<I>(list: readonly I[], named: readonly I[]): boolean {
  const n = list.length;
  if (named.length !== n) return false;
  for (let i = 0; i < n; i++) if (list[i] !== named[i]) return false;
  return true;
}

/** The answer of a voice naming every registered subject in order, delayed by `ordered`. */
function whole(named: Named<unknown>): Answer {
  const { ordered, finite } = named;
  return { delays: ordered, reach: null, finite };
}

const reached = (reach: Uint32Array | null, i: number): boolean =>
  reach === null || (((reach[i >>> 5] as number) >>> (i & 31)) & 1) === 1;

/** The hook reading `answer` through `at`, the index its arrays were made by. */
function askedOf<I>(at: Map<I, number>, answer: Answer): Asked<I> {
  const { delays, reach } = answer;
  return {
    delay(subject) {
      const i = at.get(subject);
      return delays === null || i === undefined || !reached(reach, i) ? undefined : delays[i];
    },
    reaches(subject) {
      const i = at.get(subject);
      return i === undefined ? undefined : reached(reach, i);
    },
  };
}
