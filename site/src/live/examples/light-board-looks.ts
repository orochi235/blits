import { type Handle, type Mix, type Patch, patch, type VoiceSpec } from '@msb235/blits/gpu';

export interface BoardLook<I, O> {
  name: string;
  gel?: Patch<I, O>;
  spots: Patch<I, O>[];
  blackout?: boolean;
}

export const FADE = 900;
export const HOLD = 4000;
/**
 * The most spots a look has. Spot n of every look plays one role, which takes one layer however many
 * looks are fading at once.
 */
export const SPOT_LAYERS = 3;

interface Taken<I, O> {
  look: number;
  start?: number;
  at: number;
  voices: Handle<I>[];
  /** What each of `voices` was cued with, less when and how it comes and goes. */
  specs: Part<I, O>[];
}
type Part<I, O> = Pick<VoiceSpec<I, O>, 'role'> & { patch: Patch<I, O> };

export function playLooks<I, O>(
  mix: Mix<I, O>,
  looks: readonly BoardLook<I, O>[],
  subjects: readonly I[],
  dark: Patch<I, O>,
) {
  // The transport's history retains cue handles for as long as it can restore them.
  const of = new WeakMap<Handle<I>, Taken<I, O>>();
  const current = () => {
    const voices = mix.voices();
    const ordered = new Set<Taken<I, O>>();
    for (const voice of voices) {
      const look = of.get(voice);
      if (look !== undefined) ordered.add(look);
    }
    return { voices: new Set(voices), looks: [...ordered] };
  };
  const period = looks.length * HOLD;
  // An unlit look still has a voice the board can identify when reading or seeking.
  const cueOnly = patch<I, O>(0, () => ({}), { writes: [] });
  /**
   * How far up a look of the running show is, `since` ms after its first turn began. Each look's
   * turn comes round every `period`: it fades in, and overlaps the next for FADE.
   */
  const envelope = (since: number) => {
    if (since < 0) return 0;
    if (looks.length === 1) return Math.min(1, since / FADE);
    const t = since % period;
    return Math.max(0, Math.min(1, t / FADE, (HOLD + FADE - t) / FADE));
  };
  const take = (i: number, delay?: number) => {
    const at = mix.now;
    const start = delay === undefined ? undefined : at + delay;
    const look = looks[i] as BoardLook<I, O>;
    // A look's parts stand in for the last look's, so each shares a role with its like.
    const specs: Part<I, O>[] = look.spots.map((patch, n) => ({ patch, role: `spot-${n}` }));
    if (look.gel !== undefined) specs.push({ patch: look.gel, role: 'gel' });
    if (look.blackout) specs.push({ patch: dark, role: 'master' });
    if (specs.length === 0) specs.push({ patch: cueOnly });
    // Voices of the running show remain cued across all of it.
    const weight = (_subject: I, { elapsed }: { elapsed: number }) =>
      envelope(elapsed - (delay ?? 0));
    const voices = specs.map((spec, n) =>
      mix.cue({
        ...spec,
        subjects,
        loop: start !== undefined || n < look.spots.length,
        fade: { in: start === undefined ? FADE : 0, out: FADE },
        ...(start === undefined ? {} : { weight }),
      }),
    );
    const taken = { look: i, start, at, voices, specs };
    for (const voice of voices) of.set(voice, taken);
  };
  const phaseOf = (start: number) => (mix.now - start) % period;
  const lit = (show: ReturnType<typeof current>) =>
    show.looks.findLast(
      (t) =>
        (t.start === undefined || (mix.now >= t.start && phaseOf(t.start) < HOLD)) &&
        t.voices.some((v) => show.voices.has(v) && (v.state === 'live' || v.state === 'frozen')),
    )?.look ?? -1;
  const running = (show: ReturnType<typeof current>) => show.looks.at(-1)?.start !== undefined;
  const leave = (show: ReturnType<typeof current>) => {
    for (const voice of show.voices) {
      if (voice.state === 'fading') continue;
      const look = of.get(voice);
      const level = look?.start === undefined ? undefined : envelope(mix.now - look.start);
      const seen = voice.state !== 'pending' && look?.at !== mix.now && level !== 0;
      if (seen && look !== undefined && level !== undefined) carry(voice, look, level);
      voice.fade(seen && level === undefined ? undefined : { over: 0 });
    }
  };
  /**
   * Fades out a voice of the running show from `level`, by a copy that takes over where it stands.
   * The show's envelope reads the voice's own clock, so holding that would stop its sweep too.
   */
  const carry = (voice: Handle<I>, look: Taken<I, O>, level: number) => {
    const spec = look.specs[look.voices.indexOf(voice)] as Part<I, O>;
    const copy = mix.cue({
      ...spec,
      subjects,
      loop: true,
      seek: voice.elapsed,
      weight: level,
      fade: { in: 0, out: FADE },
    });
    of.set(copy, { look: look.look, at: mix.now, voices: [copy], specs: [spec] });
    copy.fade();
  };
  return {
    select(i: number) {
      const show = current();
      leave(show);
      take(i);
    },
    run() {
      const show = current();
      if (looks.length === 0 || running(show)) return;
      const from = lit(show);
      leave(show);
      for (let offset = 0; offset < looks.length; offset++)
        take((from + 1 + offset) % looks.length, offset * HOLD);
    },
    read() {
      const show = current();
      return { selected: lit(show), running: running(show) };
    },
  };
}
