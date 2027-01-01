import type { Mixer } from '../engine/mix/mixer.js';
import { roleKey } from '../engine/mix/signals/blend.js';
import { reading, readLive } from '../engine/mix/signals/reading.js';
import type { Voice } from '../engine/voice/voice.js';
import { Answers } from './answers.js';
import { overBinding, overKernel, overTable } from './bounds.js';
import { Buffers } from './buffers.js';
import { Col, ROW } from './columns.js';
import { codesOf, eligibility, idle, unstageable, within } from './eligible.js';
import { Hosted, hostable } from './hosted.js';
import { MAX_ROLES } from './kernel.js';
import { type Choice, Kernels, runnersOf } from './kernels.js';
import { Met } from './met.js';
import { Mirrors } from './mirrors.js';
import { prepare, roomOf } from './prepare.js';
import { type GpuRead, Readback } from './readback.js';
import { Reads } from './reads.js';
import { type GpuReason, Reasons } from './reasons.js';
import { Regions } from './region.js';
import { gpuDescriptor } from './shader-patch.js';
import { StackWarnings } from './stack-warnings.js';
import { ROLE_PLACEHOLDER } from './stand-in.js';
import { submit } from './submit.js';
import { Timings } from './timings.js';
import { Twins, takesOf } from './twins.js';
import { type GpuBuffer, type GpuDevice, storageLimit } from './webgpu.js';
import type { ChannelCode } from './wgsl/channels.js';

/**
 * Where a channel's folded values sit in the GPU side's output buffer: each subject's `axes`
 * numbers, `stride` bytes apart, from byte `offset`.
 *
 * @category gpu
 */
export interface GpuChannel {
  readonly buffer: GpuBuffer;
  readonly offset: number;
  readonly stride: number;
  readonly axes: number;
}

const superseded = Symbol('GPU registration replaced during a callback');

/**
 * The GPU half of a mix the `gpu` engine made: folds the channels its voices write into a buffer,
 * once a frame, for the subjects the host registered.
 *
 * @category gpu
 */
export class GpuSide<I> {
  private list: readonly I[] = [];
  private fieldsOf: (subject: I) => Record<string, number> = () => ({});
  private off = false;
  private folding = false;
  /** Set where a callback closed the side inside a fold, to whether its buffers are destroyed. */
  private closing: boolean | null = null;
  /** The mix's frame, change count and input count the last fold was for: good until one moves. */
  private frame = Number.NaN;
  private stirs = Number.NaN;
  private inputs = Number.NaN;
  private outputs = new Map<string, GpuChannel>();
  /** Whether the mix stood still in the frame the last fold was for. */
  private rested = false;
  private readonly kernels: Kernels;
  private readonly hosted: Hosted<I>;
  private unhostable = new WeakSet<Voice<I, unknown>>();
  private readonly twins = new Twins();
  private readonly stackWarnings = new StackWarnings();
  private readonly regions = new Regions();
  private readonly mirrors = new Mirrors();
  private answers: Answers<I>;
  private readonly timings = new Timings();
  private readonly reads = new Reads<I>();
  private readonly met: Met<I>;
  private readonly buffers: Buffers;
  /** Set where the values buffer may not hold what `regions` does, so all of it is written next. */
  private stale = true;
  /** Set where the last fold waited on a kernel compiling or failed, which no mirror's change moves. */
  private waiting = false;
  private readonly why = new Reasons();
  private readonly readback: Readback<I>;
  /** Stops `reads` following the mix's seeks. */
  private readonly unfollow: () => void;

  constructor(
    private readonly mix: Mixer<I, unknown>,
    private readonly device: GpuDevice,
  ) {
    const checkRegistration = (list: readonly I[]) => {
      if (this.folding && (this.off || list !== this.list)) throw superseded;
    };
    this.answers = new Answers(mix, checkRegistration);
    this.hosted = new Hosted(checkRegistration);
    // A fold made while a kernel compiled may have shown less; the next read folds again.
    this.kernels = new Kernels(device, () => {
      this.frame = Number.NaN;
    });
    this.met = new Met(
      mix,
      () => this.answers,
      (row) => this.reads.drop(this.list[row] as I, row, mix),
      (voice, row) => this.reads.sample(voice, row),
    );
    this.buffers = new Buffers(device, (list) => this.off || list !== this.list);
    this.readback = new Readback(device);
    const back = (at: number, seq: number) => {
      this.readback.forget();
      this.answers.detach();
      this.answers.back(seq);
      this.met.back(seq);
      this.reads.back(mix, at, seq, this.answers);
    };
    mix.gpuBack = back;
    const answered = (voice: Voice<I, unknown>, subject: I) => this.answers.has(voice, subject);
    mix.gpuAnswered = answered;
    const delayed = (voice: Voice<I, unknown>) => {
      const named = voice.named;
      if (named?.ordered == null || !named.finite || this.list.length !== named.size) return;
      if (unstageable(mix, voice, codesOf(mix), this.reads.refused) !== null) return;
      if (this.list.every((subject, i) => named.list[i] === subject))
        this.timings.stage(device, voice);
    };
    mix.delayed = delayed;
    const retired = (voice?: Voice<I, unknown>) =>
      this.timings.retire(voice as Voice<unknown, unknown> | undefined);
    mix.gpuRetired = retired;
    // For a motion the GPU alone folds, the CPU has met no subject, so it cannot tell a staggered or
    // owned one has yet to move.
    const unseen = (v: Voice<I, unknown>) =>
      v.state !== 'done' &&
      (v.owner !== null ||
        v.holding !== null ||
        (v.motion !== undefined && v.spec.stagger !== undefined));
    mix.unseen = unseen;
    const folds = () => this.list;
    mix.folds = folds;
    mix.foldDelay = this.met.delay;
    this.unfollow = () => {
      if (mix.gpuBack === back) mix.gpuBack = null;
      if (mix.gpuAnswered === answered) mix.gpuAnswered = null;
      if (mix.delayed === delayed) mix.delayed = null;
      if (mix.gpuRetired === retired) mix.gpuRetired = null;
      if (mix.unseen === unseen) mix.unseen = null;
      if (mix.folds === folds) mix.folds = null;
      if (mix.foldDelay === this.met.delay) mix.foldDelay = null;
    };
    this.watchLoss();
  }

  private watchLoss(): void {
    const ref = new WeakRef(this);
    void this.device.lost.then(() => ref.deref()?.lost());
  }

  private lost(): void {
    if (this.off) return;
    this.end(false);
    this.kernels.ready = Promise.reject(new Error('blits: the GPU device was lost'));
    this.kernels.ready.catch(() => {});
  }

  /** Destroys the GPU buffers and lets go of the patches and the mix; the side folds nothing after. */
  close(): void {
    if (!this.off) this.end(true);
  }

  /**
   * Folds nothing from here on. A fold under way still unwinds through code that writes to what
   * `release` clears, so that waits until the fold is out.
   */
  private end(destroy: boolean): void {
    this.off = true;
    if (this.folding) this.closing = destroy;
    else this.release(destroy);
  }

  /** Lets go of every mirror's watch, buffer and the mix's hooks. */
  private release(destroy: boolean): void {
    this.readback.close(destroy);
    this.twins.close(destroy);
    this.stackWarnings.close(destroy);
    this.buffers.close(destroy);
    this.kernels.clear();
    this.outputs.clear();
    this.mirrors.relist(this.list, []);
    this.list = [];
    this.fieldsOf = () => ({});
    this.clearFold();
    this.answers.detach();
    this.answers = new Answers(this.mix);
    this.timings.close(destroy);
    this.reads.clear();
    this.unfollow();
    this.met.close();
    this.why.clear();
  }

  /** Resolves once the kernel for the current voices has compiled; rejects if it failed. */
  get ready(): Promise<void> {
    return this.kernels.ready;
  }

  /**
   * The subjects the GPU folds, in the order their values sit in each channel's buffer, and the
   * numbers each shader patch reads from one, by field name (`() => ({})` where none reads any).
   * Call again when the list changes.
   */
  subjects(list: readonly I[], fieldsOf: (subject: I) => Record<string, number>): void {
    if (this.off) return;
    const was = this.list;
    this.list = Object.freeze(list.slice());
    if (this.list.length === 0) this.kernels.unselect();
    this.unhostable = new WeakSet();
    this.buffers.forgetSubjects();
    this.reads.relist(was, this.list);
    this.fieldsOf = fieldsOf;
    this.frame = Number.NaN;
    this.mirrors.relist(was, this.list);
    this.clearFold();
    this.answers.register(this.list);
    this.met.relist(was, this.list);
    this.timings.clear();
    this.readback.forget(true);
    this.why.clear();
  }

  /**
   * The buffer holding a channel's folded values this frame, or null where the GPU does not fold
   * it: a voice writing it cannot run there, or the device is gone. While a kernel for a runner
   * met for the first time compiles, the last kernel keeps folding, a shader patch it lacks folded
   * from its `at` on the CPU; a channel another new runner writes is null until the kernel is
   * ready. The first call after a sync dispatches the frame's fold, unless the mix stood still at
   * the last fold and still does, whose values it then gives again.
   */
  channel(name: string): GpuChannel | null {
    if (this.off || this.folding) return null;
    const resume = reading.copies !== null && !this.mix.projecting ? readLive() : null;
    try {
      if (!this.standing()) this.refresh();
      return this.outputs.get(name) ?? null;
    } finally {
      resume?.();
    }
  }

  /**
   * Resolves with a channel's values for the registered subjects, copied back from the GPU, from
   * the previous frame, so the frame being folded never waits on it. A sync, a seek, or a control
   * change, drop or touch starts a frame; with several folds in one, the last counts. With no new
   * frame since, the same `GpuRead` again. Only where no fold from the previous frame can be
   * copied does it wait on the current fold: after `subjects()`, after a frame that folded nothing,
   * after a backward seek, or at a channel's first read once this frame has folded. Reading a
   * channel keeps requesting copies through control changes until the next sync. Where the GPU falls behind, a frame's copy is skipped and the read gives an
   * older one, its `timestamp` saying which. A read with no copy waits for staging, even across
   * `subjects()`. If another fold overwrites the output first, it reads that fold's values and
   * list, or resolves null if that fold has no output for the channel. Resolves `null`, never rejecting, wherever `channel(name)` is
   * null, and for reads still waiting at `close()` or device loss, though on a real loss a map that
   * settles with zeros first may not. When `into` fits, `values` uses its storage. An `into`
   * longer than the result returns an exact-length view on the same buffer. Keep passing the
   * original `into` to retain its spare capacity if the result grows again.
   */
  read(name: string, into?: Float32Array): Promise<GpuRead<I> | null> {
    if (this.off || this.folding) return Promise.resolve(null);
    const resume = reading.copies !== null && !this.mix.projecting ? readLive() : null;
    try {
      // Copy this channel at the turn if the last fold had it. Only keep asking for it if
      // the refresh still folds it.
      if (this.outputs.has(name)) this.readback.want(name);
      this.refresh();
      if (!this.outputs.has(name)) return Promise.resolve(null);
      this.readback.want(name);
      return this.readback.read(name, this.mix.frame, into);
    } catch {
      return Promise.resolve(null);
    } finally {
      resume?.();
    }
  }

  /**
   * Why the last fold left channels on the CPU. Kernel reasons have no voice. Empty where
   * everything folds, and after `subjects()`, `close()` or device loss. Frozen; asking folds nothing.
   */
  reasons(): readonly GpuReason[] {
    return this.why.list;
  }

  /**
   * Whether the last fold's values still stand, frames after it: the mix stood still then and does
   * now, and nothing it folded was changed since. A `read` folds regardless, as it answers by frame.
   */
  private standing(): boolean {
    return (
      this.rested &&
      !this.waiting &&
      !Number.isNaN(this.frame) &&
      this.mix.stirs === this.stirs &&
      reading.inputs === this.inputs &&
      !this.mirrors.stirred &&
      this.mix.restful(false)
    );
  }

  /** Folds again if anything the last fold read has moved. */
  private refresh(): void {
    if (
      this.folding ||
      (this.mix.frame === this.frame &&
        this.mix.stirs === this.stirs &&
        reading.inputs === this.inputs &&
        (this.waiting || !this.mirrors.stirred))
    )
      return;
    this.frame = this.mix.frame;
    this.stirs = this.mix.stirs;
    this.inputs = reading.inputs;
    this.outputs = new Map();
    this.mix.readDepth++;
    this.folding = true;
    try {
      this.readback.turn(this.mix.frame, this.mix.seq);
      this.waiting = false;
      this.answers.checkCandidates();
      this.why.begin();
      for (let rebuilds = 0; ; rebuilds++) {
        const { retry, cause } = this.attempt();
        if (retry === undefined) break;
        if (rebuilds === 7)
          throw new Error(
            `blits: ${retry === 'relist' ? 'GPU subjects' : 'CPU meetings'} kept changing during the ${retry === 'relist' ? '' : 'GPU '}fold`,
            { cause },
          );
        this.frame = this.mix.frame;
        this.clearFold();
        this.why.finish(false);
        this.why.begin();
      }
      this.why.finish(!this.off);
    } catch (error) {
      this.why.finish(false);
      this.readback.fail();
      this.frame = Number.NaN;
      this.stale = true;
      throw error;
    } finally {
      this.folding = false;
      if (this.closing !== null) {
        this.release(this.closing);
        this.closing = null;
      }
      this.mix.endRead();
    }
    if (this.off) return;
    if (this.outputs.size === 0) {
      this.readback.forget();
      this.clearFold();
      this.timings.unplace();
    }
    this.rested = this.mix.restful(false);
  }

  /** Folds once, for the registration standing at its start; one a callback replaces is retried. */
  private attempt(): { retry?: 'relist' | 'meetings' | undefined; cause?: unknown } {
    const list = this.list;
    try {
      return { retry: this.dispatch(this.mix.cpuMeetings) };
    } catch (cause) {
      if (this.off) return {};
      if (list !== this.list) return { retry: 'relist', cause };
      throw cause;
    } finally {
      // Callbacks after the replacement can have recorded starts for a subject it let go.
      if (this.off || list !== this.list) this.mirrors.relist(list, this.off ? [] : this.list);
    }
  }

  /** Releases the last fold's rows and packed value owners. */
  private clearFold(): void {
    this.mirrors.clear();
    this.hosted.clearRows();
    this.regions.clear();
    this.stale = true;
  }

  private dispatch(meetingRevision: number, repacked = false): 'relist' | 'meetings' | undefined {
    if (this.off) return;
    const mix = this.mix;
    const list = this.list;
    const n = list.length;
    if (n === 0) return;
    const e = eligibility(mix, this.answers, this.reads.refused);
    // Host callbacks can close the side or replace the registration a fold is for.
    if (this.off) return;
    if (list !== this.list) return 'relist';
    const codes = codesOf(mix);
    const limit = storageLimit(this.device);
    if (limit < 16) {
      this.kernels.unselect();
      this.why.all([...mix.names], 'the device cannot allocate the GPU fold buffers');
      return;
    }
    within(e, (v) => roomOf(v, codes, n, this.answers), limit);
    const read = this.reads.read(mix, e.voices as Voice<I, unknown>[], list, this.answers);
    if (this.off) return;
    if (list !== this.list) return 'relist';
    if (!read) return this.dispatch(meetingRevision, repacked);
    this.why.note(e.reasons);
    if (e.channels.size === 0) {
      this.kernels.unselect();
      return;
    }
    const runners = runnersOf(e.voices as Voice<I, unknown>[], codes);
    const channels = new Map<string, ChannelCode>();
    for (const name of mix.names)
      if (e.channels.has(name)) channels.set(name, codes.get(name) as ChannelCode);
    const over = overBinding(channels, runners.layout, n, limit);
    const selection = this.kernels.choose(
      e.voices as Voice<I, unknown>[],
      runners,
      channels,
      codes,
      (v) => !this.unhostable.has(v) && hostable(v, this.answers),
      over === null,
    );
    let picked:
      | {
          choice: Choice<I>;
          prepared: Extract<ReturnType<typeof prepare<I>>, { table: unknown }>;
        }
      | undefined;
    let tableRefusal: string | null = null;
    for (const choice of selection.choices) {
      const bindingRefusal = overKernel(choice.kernel, n, limit);
      if (bindingRefusal !== null) {
        if (choice.gives === null) {
          this.why.all(
            [...channels.keys()],
            `${bindingRefusal}, so every channel stays on the CPU`,
          );
          return;
        }
        continue;
      }
      const { voices } = choice;
      const roles = voices.length > MAX_ROLES ? new Set(voices.map(roleKey)) : null;
      roles?.delete(undefined);
      const refused =
        roles !== null && roles.size > MAX_ROLES
          ? `the gpu engine folds at most ${MAX_ROLES} roles a frame, so in a frame with more every channel stays on the CPU`
          : overTable(Math.max(1, voices.length) * ROW * 4, limit);
      if (refused !== null) {
        tableRefusal ??= refused;
        continue;
      }
      const prepared = prepare({
        mix,
        voices,
        runners: choice.runners,
        index: choice.index,
        codes,
        list,
        answers: this.answers,
        mirrors: this.mirrors,
        timings: this.timings,
        reads: this.reads,
        regions: this.regions,
        limit,
        hosted: this.hosted,
        hosting: choice.hosting,
      });
      if (this.off) return;
      if (list !== this.list) return 'relist';
      if (prepared === 'unfit') {
        if (!repacked) return this.dispatch(meetingRevision, true);
        tableRefusal ??= 'the motion rows do not match their GPU runners';
        continue;
      }
      if (prepared === 'unhosted') continue;
      if ('refused' in prepared) {
        for (const v of prepared.refused) this.unhostable.add(v);
        return this.dispatch(meetingRevision, repacked);
      }
      picked = { choice, prepared };
      break;
    }
    if (picked === undefined) {
      if (over !== null) {
        this.why.all([...channels.keys()], `${over}, so every channel stays on the CPU`);
        return;
      }
      if (tableRefusal !== null) {
        this.stale = true;
        this.why.all([...channels.keys()], tableRefusal);
        return;
      }
      this.waiting = true;
      this.why.unavailable(
        [...channels.keys()],
        selection.status === 'failed'
          ? 'the GPU kernel did not compile'
          : 'the GPU kernel is compiling and no stand-in can fold these channels',
      );
      return;
    }
    const {
      choice: c,
      prepared: { table, place, weighs },
    } = picked;
    const { voices, gives } = c;
    const k = c.kernel;
    const sample =
      gives === null
        ? this.twins.before(
            mix,
            list,
            c.runners,
            k.outputs,
            (i, picks) => {
              const voice = voices[i];
              const weigh = weighs[i];
              const runner = c.runners[i];
              if (
                voice === undefined ||
                weigh === undefined ||
                runner === undefined ||
                table.rows[i * ROW + Col.SHADER] !== c.index.get(runner.key)
              )
                return null;
              return takesOf(
                mix,
                voice,
                picks,
                weigh,
                this.answers,
                this.reads.preciseOf(voice),
                table.rows[i * ROW + Col.CLOCK] as number,
                -(table.rows[i * ROW + Col.START] as number),
              );
            },
            () => this.answers.preview(voices, () => mix.project(mix.now)),
            voices,
          )
        : null;
    if (this.off) return;
    if (list !== this.list) return 'relist';
    const silent = mix.cued.filter(
      (v) =>
        v.holding === null &&
        v.linked &&
        idle(v, this.answers) &&
        (v.patch.writes as readonly string[]).some((name) => (gives ?? channels).has(name)),
    );
    for (const v of silent) {
      this.answers.of(v);
      if (gpuDescriptor(v.patch) !== undefined) this.reads.stage(mix, v, list, this.answers);
      if (this.off) return;
      if (list !== this.list) return 'relist';
    }
    this.buffers.subjects(list, this.fieldsOf, k.fields, mix.fieldRevision);
    if (this.off) return;
    if (list !== this.list) return 'relist';
    const placed = place();
    if (this.off) return;
    if (list !== this.list) return 'relist';
    const folded = voices.filter((_, i) => c.runners[i] !== ROLE_PLACEHOLDER);
    const met = silent.length === 0 ? folded : [...folded, ...silent];
    if (mix.cpuMeetings !== meetingRevision && this.answers.reconcile(met)) return 'meetings';
    const out = submit(
      {
        device: this.device,
        buffers: this.buffers,
        kernel: k,
        pipeline: c.pipeline,
        list,
        table,
        regions: this.regions,
        placed,
        stale: this.stale,
        mirrors: this.mirrors,
        timings: this.timings,
        reads: this.reads,
        hosted: this.hosted,
        stackWarnings: this.stackWarnings,
      },
      this.outputs,
    );
    if (gives !== null) {
      const missing = [...channels.keys()].filter((name) => !gives.has(name));
      for (const name of this.outputs.keys()) if (!gives.has(name)) this.outputs.delete(name);
      if (missing.length > 0)
        this.why.unavailable(
          missing,
          over ??
            (selection.status === 'failed'
              ? 'the GPU kernel did not compile and no stand-in can fold these channels'
              : 'the GPU kernel is compiling and no stand-in can fold these channels'),
        );
    }
    const { frame, seq, now, timestamp } = mix;
    this.readback.fold({ out, outputs: this.outputs, frame, seq, now, timestamp, list });
    this.reads.commit(met, mix, this.answers);
    for (const voice of met) this.answers.install(voice);
    this.met.mark(met);
    this.stale = false;
    this.twins.after(this.device, k, out, sample);
    this.stackWarnings.after(this.device, k, n, out);
  }
}
