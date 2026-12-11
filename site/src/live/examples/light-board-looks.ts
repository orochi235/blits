import { type Handle, type Mix, type Patch, patch, type VoiceSpec } from '@msb235/blits/gpu';

export interface BoardLook<I, O> {
  name: string;
  gel?: Patch<I, O>;
  spots: Patch<I, O>[];
  blackout?: boolean;
}

export const FADE = 900;
export const HOLD = 4000;
export const SPOT_LAYERS = 6;

interface Taken<I> {
  look: number;
  start?: number;
  at: number;
  spots: Handle<I>[];
  voices: Handle<I>[];
}

export function playLooks<I, O>(
  mix: Mix<I, O>,
  looks: readonly BoardLook<I, O>[],
  subjects: readonly I[],
  dark: Patch<I, O>,
) {
  // The transport's history retains cue handles for as long as it can restore them.
  const of = new WeakMap<Handle<I>, Taken<I>>();
  const current = () => {
    const voices = mix.voices();
    const ordered = new Set<Taken<I>>();
    for (const voice of voices) {
      const look = of.get(voice);
      if (look !== undefined) ordered.add(look);
    }
    return { voices: new Set(voices), looks: [...ordered] };
  };
  const period = looks.length * HOLD;
  // An unlit look still has a voice the board can identify when reading or seeking.
  const cueOnly = patch<I, O>(0, () => ({}), { writes: [] });
  const take = (i: number, delay?: number) => {
    const at = mix.now;
    const start = delay === undefined ? undefined : at + delay;
    const look = looks[i] as BoardLook<I, O>;
    const specs: VoiceSpec<I, O>[] = look.spots.map((patch) => ({ patch, loop: true }));
    if (look.gel !== undefined) specs.push({ patch: look.gel, role: 'gel' });
    if (look.blackout) specs.push({ patch: dark });
    if (specs.length === 0) specs.push({ patch: cueOnly });
    // Each looking window has the same periodic clock. Incoming looks fade in, and the
    // previous looks overlap them for FADE. Voices remain cued across the whole show.
    const phase = (elapsed: number) => elapsed % period;
    const weight = (_subject: I, { elapsed }: { elapsed: number }) => {
      const shifted = elapsed - (delay ?? 0);
      if (shifted < 0) return 0;
      if (looks.length === 1) return Math.min(1, shifted / FADE);
      const t = phase(shifted);
      return Math.max(0, Math.min(1, t / FADE, (HOLD + FADE - t) / FADE));
    };
    const voices = specs.map((spec) =>
      mix.cue({
        ...spec,
        subjects,
        fade: { in: start === undefined ? FADE : 0, out: FADE },
        ...(start === undefined ? {} : { weight, loop: true }),
      }),
    );
    const taken = {
      look: i,
      start,
      at,
      voices,
      spots: voices.slice(0, look.spots.length),
    };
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
      // Voices outside the current crossfade reserve no spot layers when switching to manual.
      const silent =
        look?.start !== undefined && (mix.now <= look.start || phaseOf(look.start) >= HOLD + FADE);
      const instant = voice.state === 'pending' || look?.at === mix.now || silent;
      // Hold the automatic envelope at its current level while the mix fades it out.
      if (!instant && look?.start !== undefined) voice.rate = 0;
      voice.fade(instant ? { over: 0 } : undefined);
    }
  };
  const room = (show: ReturnType<typeof current>, i: number) => {
    let open = SPOT_LAYERS;
    for (const look of show.looks)
      open -= look.spots.filter((spot) => show.voices.has(spot) && spot.state !== 'done').length;
    const needed = looks[i]?.spots.length ?? 0;
    for (const look of show.looks) {
      for (const spot of look.spots) {
        if (open >= needed) return;
        if (!show.voices.has(spot) || spot.state === 'done') continue;
        if (spot.state === 'fading') spot.rise({ over: 0 });
        spot.fade({ over: 0 });
        open++;
      }
    }
  };
  return {
    select(i: number) {
      const show = current();
      leave(show);
      room(show, i);
      take(i);
    },
    run() {
      const show = current();
      if (looks.length === 0 || running(show)) return;
      const from = lit(show);
      leave(show);
      room(show, (from + 1) % looks.length);
      for (let offset = 0; offset < looks.length; offset++)
        take((from + 1 + offset) % looks.length, offset * HOLD);
    },
    read() {
      const show = current();
      return { selected: lit(show), running: running(show) };
    },
  };
}
