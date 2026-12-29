import type { FadeOptions, MuteOptions } from '../../types.js';
import { rampTime } from '../time/clock.js';
import type { DrivePoint } from '../time/transport/drive.js';

/** A fade as the engine makes it: which of the three it is, told once where the host asked for it. */
export type Fade<I> = (
  | { readonly kind: 'voice'; readonly over?: number; readonly at?: number }
  | { readonly kind: 'rest'; readonly over?: number; readonly deadline?: number }
  | { readonly kind: 'subject'; readonly subject: I; readonly over?: number }
) & { onDrive?: DrivePoint | null };

/**
 * Reads which fade `opts` asks for, and refuses options of two of them. An option left undefined is
 * one left out, but for `subject`: a lookup that found nobody would fade everybody, so it throws.
 * The only place a fade's options are told apart.
 */
function readFade<I>(opts: FadeOptions<I> | MuteOptions | undefined): Fade<I> {
  if (opts === undefined) return { kind: 'voice' };
  const { over, at, deadline } = opts;
  const subject = opts.subject as I | undefined;
  if (subject === undefined && 'subject' in opts)
    throw new Error("blits: a fade's subject is undefined; leave subject out to fade whole voices");
  if (subject !== undefined && (at !== undefined || deadline !== undefined))
    throw new Error('blits: a subject fade takes neither at nor deadline');
  if (deadline !== undefined && at !== 'rest')
    throw new Error("blits: a fade deadline requires at: 'rest'");
  if (over !== undefined) rampTime(over);
  if (subject !== undefined) return { kind: 'subject', subject, over };
  if (at === 'rest') return { kind: 'rest', over, deadline };
  if (at !== undefined && !(typeof at === 'number' && !Number.isNaN(at)))
    throw new RangeError(`blits: a fade's at is a mix time or 'rest', not ${String(at)}`);
  return { kind: 'voice', over, at };
}

/** What `Handle.fade` was asked for. */
export function handleFade<I>(opts: FadeOptions<I> | undefined): Fade<I> {
  const fade = readFade<I>(opts);
  if (fade.kind === 'rest' && fade.over !== undefined)
    throw new Error('blits: a rest fade takes no over');
  return fade;
}

/** What `Mix.mute` was asked for, which fades whole voices alone. */
export function muteFade(opts: MuteOptions | undefined): Exclude<Fade<never>, { kind: 'subject' }> {
  const fade = readFade<never>(opts);
  if (fade.kind === 'subject')
    throw new Error("blits: mute fades whole voices, so it takes no subject; use a handle's fade");
  return fade;
}
