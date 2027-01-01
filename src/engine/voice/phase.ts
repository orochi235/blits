import type { Tape } from '../../types.js';
import type { Transport } from '../time/transport/transport.js';
import { VoiceHandle } from './handle.js';
import type { Voice } from './voice.js';

/**
 * Where a voice is in its life, and every move from one place to another. A voice is `on` from its
 * cue until it leaves, whatever it plays meanwhile. A seek back to before its cue parks it, until
 * the tape cues it again. It is `over` once it has left, and also while it is parked with its cue
 * off the tape's path, as it is then never cued again unless the host picks that path back.
 *
 * `Voice.state` and `Voice.parked` are set to or from `over` and `parked` here alone, and a handle
 * asks `phaseOf` alone. `test/lifecycle.test.ts` holds both.
 */
export type Phase = 'on' | 'parked' | 'over';

type Any = Voice<unknown, unknown>;

export function phaseOf<I, O>(voice: Voice<I, O>): Phase {
  if (voice.parked) return comesBack(voice) ? 'parked' : 'over';
  return voice.state === 'done' ? 'over' : 'on';
}

/** Whether the tape, on the path it is on, will cue a parked voice again. */
function comesBack<I, O>(voice: Voice<I, O>): boolean {
  const h = voice.handle as VoiceHandle<I, O> | null;
  return h !== null && VoiceHandle.cueAhead(h);
}

/** The voice has left the mix. */
export function end<I, O>(voice: Voice<I, O>): void {
  voice.state = 'done';
}

/** A seek went back to before the voice's cue. */
export function park<I, O>(transport: Transport, voice: Voice<I, O>): void {
  voice.park();
  voice.parked = true;
  voice.state = 'pending';
  transport.parked.add(voice as unknown as Any);
}

/** The voice's cue is made, or made again. */
export function unpark<I, O>(transport: Transport, voice: Voice<I, O>): void {
  if (!voice.parked) return;
  voice.parked = false;
  // Over for a while, it starts over with fresh promises, as a voice a seek brings back does.
  voice.reopen(Number.NEGATIVE_INFINITY);
  transport.parked.delete(voice as unknown as Any);
}

/** Settles a parked voice's promises where it is over, and makes fresh ones where it no longer is. */
export function settleParked<I, O>(transport: Transport, voice: Voice<I, O>): boolean {
  if (!voice.parked) return false;
  if (phaseOf(voice) === 'over') {
    transport.parked.delete(voice as unknown as Any);
    voice.lapse();
    return true;
  }
  if (voice.over) {
    voice.reopen(Number.NEGATIVE_INFINITY);
    transport.parked.add(voice as unknown as Any);
  }
  return false;
}

/** The voices a transport's seeks have parked and its tape will cue again. */
export class Parked {
  private readonly voices = new Set<Any>();
  /** The identity of the tape's next call when the list was last gone over. */
  private next: number | undefined = undefined;

  add(voice: Any): void {
    this.voices.add(voice);
  }

  delete(voice: Any): void {
    this.voices.delete(voice);
  }

  /** Settles each voice the tape's path no longer cues, after a seek or a call that changed it. */
  settle(transport: Transport): void {
    let retired = false;
    if (this.voices.size > 0)
      for (const voice of [...this.voices]) if (settleParked(transport, voice)) retired = true;
    if (retired) {
      for (const mix of transport.members) mix.gpuRetired?.();
      for (const { mix } of transport.dropped) mix.gpuRetired?.();
    }
    this.note(transport.tape);
  }

  /** The same, before a sync, where the host may have picked another branch since. */
  look(transport: Transport): void {
    if (this.voices.size > 0 && nextOf(transport.tape) !== this.next) this.settle(transport);
  }

  /** Notes where the tape stands, its own calls having moved it. */
  note(tape: Tape | undefined): void {
    if (this.voices.size > 0) this.next = nextOf(tape);
  }
}

function nextOf(tape: Tape | undefined): number | undefined {
  if (tape === undefined) return undefined;
  const depth = tape.undoDepth();
  return tape.idAt === undefined ? tape.timestampAt(depth) : tape.idAt(depth);
}
