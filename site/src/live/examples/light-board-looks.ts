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
  n: number;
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
  let top = -1;
  // A dark look still marks its place in the recorded show and can anchor the next look.
  const cueOnly = patch<I, O>(0, () => ({}), { writes: [] });
  const take = (i: number, n = -1, anchor?: VoiceSpec<I, O>['anchor']) => {
    const look = looks[i] as BoardLook<I, O>;
    const specs: VoiceSpec<I, O>[] = look.spots.map((patch) => ({ patch, loop: true }));
    if (look.gel !== undefined) specs.push({ patch: look.gel, role: 'gel' });
    if (look.blackout) specs.push({ patch: dark });
    if (specs.length === 0) specs.push({ patch: cueOnly });
    const voices = specs.map((spec, k) =>
      mix.cue({
        ...spec,
        subjects,
        fade: { in: FADE, out: FADE },
        ...(anchor === undefined ? {} : { anchor }),
        ...(k === 0 && n >= 0 ? { name: `show ${n}` } : {}),
      }),
    );
    const taken = { look: i, n, at: mix.now, voices, spots: voices.slice(0, look.spots.length) };
    for (const voice of voices) of.set(voice, taken);
    top = Math.max(top, n);
  };
  const next = (prev?: Taken<I>, from = prev?.look ?? -1) => {
    const n = (prev?.n ?? top) + 1;
    take((from + 1) % looks.length, n, {
      out: { with: `show ${n + 1}` },
      ...(prev === undefined ? {} : { start: { with: `show ${prev.n}`, by: HOLD } }),
    });
  };
  const lit = (show: ReturnType<typeof current>) =>
    show.looks.findLast((t) =>
      t.voices.some((v) => show.voices.has(v) && (v.state === 'live' || v.state === 'frozen')),
    )?.look ?? -1;
  const running = (show: ReturnType<typeof current>) => (show.looks.at(-1)?.n ?? 0) >= 0;
  const pending = (show: ReturnType<typeof current>, look: Taken<I>) =>
    look.voices.some((v) => show.voices.has(v) && v.state === 'pending');
  const leave = (show: ReturnType<typeof current>) => {
    for (const voice of show.voices) {
      if (voice.state === 'fading') continue;
      // A look replaced at its cue time has not had time to fade in.
      const instant = voice.state === 'pending' || of.get(voice)?.at === mix.now;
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
      if (running(show)) return;
      const from = lit(show);
      leave(show);
      room(show, (from + 1) % looks.length);
      next(undefined, from);
    },
    read() {
      let show = current();
      if (looks.length === 0) return { selected: -1, running: false };
      while (running(show) && show.looks.filter((look) => pending(show, look)).length < 2) {
        next(show.looks.at(-1));
        show = current();
      }
      return { selected: lit(show), running: running(show) };
    },
  };
}
