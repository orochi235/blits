import type { Taken } from '@msb235/blits';
import type { Target } from '@msb235/blits-tone';
import * as Tone from 'tone';
import { panOf, type Shell, type Sound, sizeOf } from './show';

/** One oscillator a rising shell borrows: its pitch and its level are what the mix drives. */
export interface Whistle {
  freq: Target;
  gain: Target;
}

export interface Sounds {
  /**
   * Plays a shell's bang or crackle at `time`, seconds on the audio clock. Its `cancel` silences
   * the hit, for the Tone driver to book it again where the mix moved it.
   */
  play(sound: Sound, shell: Shell, time: number): Taken;
  /** A whistle nobody is using, or undefined when every one is in the air. */
  borrow(): Whistle | undefined;
  /** Takes a whistle back, fading it out from whatever level its shell left it at. */
  giveBack(whistle: Whistle): void;
}

const WHISTLES = 6;

/** How long a whistle given back takes to fall silent, in seconds. */
const FADE_S = 0.02;

/** A source refuses a start at or before its last, so each plays no earlier than just after it. */
function inOrder(): (time: number) => number {
  let last = 0;
  return (time) => {
    last = Math.max(time, last + 0.002);
    return last;
  };
}

/** How long after its last sound a burst still rings, in seconds, before another shell may take it. */
const RING_S = 0.8;

/** One shell's bang and crackles, through a panner of their own so another shell can't move them. */
interface Burst {
  owner: Shell | undefined;
  /** When on the audio clock its last sound is over. */
  until: number;
  pan: Tone.Panner;
  /** Each plays its sound at or just after `time`, and returns what silences it again. */
  bang(time: number, size: number): Taken;
  crackle(time: number): Taken;
  dispose(): void;
}

function createBurst(out: Tone.ToneAudioNode): Burst {
  const pan = new Tone.Panner(0).connect(out);
  const low = new Tone.Filter(700, 'lowpass').connect(pan);
  const high = new Tone.Filter(3500, 'highpass').connect(pan);
  const rumble = new Tone.NoiseSynth({
    noise: { type: 'brown' },
    envelope: { attack: 0.002, decay: 0.7, sustain: 0 },
  }).connect(low);
  const thump = new Tone.MembraneSynth({
    pitchDecay: 0.09,
    octaves: 5,
    envelope: { attack: 0.001, decay: 0.6, sustain: 0 },
  }).connect(pan);
  const crackle = new Tone.NoiseSynth({
    noise: { type: 'white' },
    envelope: { attack: 0.001, decay: 0.035, sustain: 0 },
  }).connect(high);
  const bangAt = inOrder();
  const crackleAt = inOrder();
  let gone = false;
  /**
   * Silences what `synths` play from `at` on. Tone keeps a source's start once booked, so a burst
   * takes no start before it again: the shell lets go of the burst, and its hit booked again takes
   * another. The driver moves every hit of a bloom it books ahead together, so none of the shell's
   * later hits here plays on.
   */
  const taken = (at: number, synths: readonly { envelope: Tone.Envelope }[]): Taken => ({
    cancel() {
      if (gone) return;
      for (const synth of synths) synth.envelope.cancel(at);
      burst.owner = undefined;
    },
  });
  const burst: Burst = {
    owner: undefined,
    until: 0,
    pan,
    bang(time, size) {
      const at = bangAt(time);
      burst.until = Math.max(burst.until, at + RING_S);
      rumble.triggerAttackRelease(0.6, at, size);
      thump.triggerAttackRelease('C1', 0.5, at, 0.9);
      return taken(at, [rumble, thump]);
    },
    crackle(time) {
      const at = crackleAt(time);
      burst.until = Math.max(burst.until, at + RING_S);
      crackle.triggerAttackRelease(0.03, at, 0.25);
      return taken(at, [crackle]);
    },
    dispose() {
      gone = true;
      for (const node of [rumble, thump, crackle, low, high, pan]) node.dispose();
    },
  };
  return burst;
}

/** Builds the instruments. Call it from a click, after `Tone.start()`. */
export function createSounds(): Sounds {
  // Hits that land together sum past full scale, so the limiter holds the output under it.
  const master = new Tone.Gain(0.8).connect(new Tone.Limiter(-1).toDestination());

  // As many as there are shells sounding at once, and no more than the whistles once a volley ends.
  const bursts: Burst[] = [];
  const burstFor = (shell: Shell, at: number): Burst => {
    const held = bursts.find((b) => b.owner === shell);
    if (held) return held;
    let burst = bursts.find((b) => b.until <= at);
    if (!burst) {
      burst = createBurst(master);
      bursts.push(burst);
    }
    // `at` can be ahead of the clock, and disposing silences a burst now, so its ring has to be over now.
    const now = Tone.immediate();
    for (let i = bursts.length - 1; i >= 0 && bursts.length > WHISTLES; i--) {
      const idle = bursts[i] as Burst;
      if (idle === burst || idle.until > now) continue;
      idle.dispose();
      bursts.splice(i, 1);
    }
    burst.owner = shell;
    burst.pan.pan.setValueAtTime(panOf(shell), at);
    return burst;
  };

  const idle: Whistle[] = Array.from({ length: WHISTLES }, () => {
    const amp = new Tone.Gain(0).connect(master);
    const osc = new Tone.Oscillator(700, 'sine').connect(amp).start();
    return { freq: osc.frequency, gain: amp.gain };
  });

  return {
    play(sound, shell, time) {
      const burst = burstFor(shell, time);
      return sound === 'bang'
        ? burst.bang(time, Math.min(1, 0.5 + sizeOf(shell) / 2))
        : burst.crackle(time);
    },
    borrow: () => idle.pop(),
    giveBack: (whistle) => {
      // The driver's detach holds the level its shell left; a whistle given back mid-rise would
      // sound on.
      const now = Tone.immediate();
      whistle.gain.cancelAndHoldAtTime(now);
      whistle.gain.linearRampToValueAtTime(0, now + FADE_S);
      idle.push(whistle);
    },
  };
}
