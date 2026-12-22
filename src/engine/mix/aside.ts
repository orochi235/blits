import type { Mixer } from './mixer.js';

/**
 * Begins a callback's read of `subject`, or of one of `subjects`, and answers whether it is an aside:
 * one that sees the mix, or the subject, half made, so nothing later may leave from what it read. That
 * is a read made in a move, or in a host call that is asking its callbacks, or of a subject whose own
 * read is under way further up the stack. Any other is as good as the host's. `leave` ends it.
 */
export function enter<I, O>(mix: Mixer<I, O>, subject: I): boolean {
  const asking = mix.asking;
  asking.push(mix.sending.subject);
  if (mix.moving || mix.apart || asking.includes(subject)) return true;
  if (mix.linking.length === 0) return false;
  const head = mix.chains.get(subject);
  return head !== undefined && mix.linking.includes(head);
}

/** Ends the read `enter` began. */
export function leave<I, O>(mix: Mixer<I, O>): void {
  mix.asking.pop();
}

/** Keeps the calling read's settings and send context across a nested read. */
export function saveRead<I, O>(mix: Mixer<I, O>): (() => void) | undefined {
  if (mix.readDepth === 0) return undefined;
  const settings = mix.cued.map((voice) => voice.setting.save());
  const { voice, subject } = mix.sending;
  const { heldTo, resends, stepScope } = mix;
  mix.heldTo = mix.sentTo;
  mix.resends = 0;
  mix.stepScope = 0;
  return () => {
    for (const restore of settings) restore();
    mix.sending.voice = voice;
    mix.sending.subject = subject;
    mix.heldTo = heldTo;
    mix.resends = resends;
    mix.stepScope = stepScope;
  };
}
