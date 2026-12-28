import type { BookedHit, Handle, Marked, Mix } from '@msb235/blits';
import {
  type AudioEngine,
  createAudioEngine,
  createDelayEffect,
  createReverbEffect,
  impulseResponse,
} from '@weasel-js/audio';
import type { Attached, VoiceDef } from '../kit/scene';
import { type Singers, sing, type Voice } from './instrument';
import { type Note, OUT, type Pose, RING, type Syllable } from './song';

export type { Singers } from './instrument';

/** Within this of a time in ms, a hit is at it. */
const AT = 1e-6;

let shared: AudioEngine | null = null;
let impulse: AudioBuffer | undefined;

/** One engine for the page, its bus run through a long echo and a cathedral of reverb. */
function engine(): AudioEngine {
  if (shared) return shared;
  const e = createAudioEngine({ buses: ['choir'] });
  e.bus('choir').setGain(0.8);
  shared = e;
  return e;
}

/** Where a viewer's choice of sound on or off is kept. */
const SOUND_KEY = 'blits-score-sound';

/** Whether the viewer last left sound on. */
export function soundWanted(): boolean {
  try {
    return localStorage.getItem(SOUND_KEY) === 'on';
  } catch {
    return false;
  }
}

/**
 * Watches the checkbox labeled `label`: it keeps the viewer's choice, and makes the engine inside
 * the click that turns sound on. A browser starts an `AudioContext` only within a user gesture, and
 * the explainer builds its player after the click, outside it. Sound left on from a last visit
 * starts at the first click or key on the page instead.
 */
export function primeOn(label: string): void {
  if (typeof document === 'undefined') return;
  const unlock = (wanted: boolean) => {
    if (!wanted) return;
    const e = engine();
    if (e.state() !== 'running') void e.unlock().catch(() => undefined);
  };
  document.addEventListener(
    'click',
    (event) => {
      const box = event.target;
      if (box instanceof HTMLInputElement && box.getAttribute('aria-label') === label) {
        try {
          localStorage.setItem(SOUND_KEY, box.checked ? 'on' : 'off');
        } catch {}
        unlock(box.checked);
      } else unlock(soundWanted());
    },
    { capture: true },
  );
  document.addEventListener('keydown', () => unlock(soundWanted()), { capture: true });
}

/**
 * Sings the mix's hits: `mix.book` hands each syllable over ahead of time, on the audio clock, and
 * takes back any whose time moves. Only while the player plays on in time; a scrub or a step back
 * stops what is sounding and books nothing. Playing on again takes up what each voice still holds
 * there. `handles` and `voices` are the mix's voices and what they were cued from, by index.
 */
export function choir(
  m: Mix<Syllable, Pose>,
  singers: Singers,
  handles: readonly Handle[],
  voices: readonly VoiceDef<Syllable, Pose>[],
): Attached {
  const e = engine();
  if (e.state() !== 'running') void e.unlock().catch(() => undefined);
  const bus = e.bus('choir');
  bus.mute(true);
  const sounding = new Map<number, Set<Voice>>();
  /** Where a note's own release was set to begin, at launch: its voice's fade, as host time. */
  const released = new WeakMap<Voice, number>();
  let bookers: ReturnType<typeof m.book>[] = [];
  let closed = false;

  /** The rate a voice's clock runs at in audio time, both its own and the mix's. */
  const rateOf = (id: number) => m.rate * (m.voices().find((voice) => voice.id === id)?.rate ?? 1);

  /**
   * Sounds a voice's note at `when` on the audio clock, `into` ms after its onset at host time
   * `onset`. Where the voice starts to fade before the note is over, the note is launched to fade
   * with it. `again` takes up a note the voice already holds.
   */
  const launch = (
    id: number,
    note: Note,
    onset: number,
    when: number,
    into: number,
    rate: number,
    again = false,
  ) => {
    const group = sounding.get(id) ?? new Set<Voice>();
    const quiet = () => {
      if (sounding.get(id) === group) sounding.delete(id);
    };
    const ms = note.ms / rate;
    const release = OUT / rate;
    const out = m
      .marks(onset - release, onset + ms + 1)
      .find((k) => k.mark === 'out' && k.voice === id)?.timestamp;
    const cut = out === undefined ? undefined : Math.max(0, out - onset - into);
    const notes = sing(
      e,
      { ...note, ms },
      { when, into, again, cut, release },
      group,
      singers,
      quiet,
    );
    if (out !== undefined) for (const v of notes) released.set(v, out);
    if (group.size > 0) sounding.set(id, group);
    else quiet();
    return notes;
  };

  /** Takes up the note each voice holds where the mix stands, for what is left of it. */
  const resume = () => {
    const from = m.timestamp;
    handles.forEach((h, i) => {
      const rate = m.rate * h.rate;
      if (h.state !== 'live' || !(rate > 0)) return;
      const at = h.elapsed;
      for (const hit of voices[i]?.spec.hits ?? []) {
        const note = hit.event as Note;
        const into = Math.max(0, at - hit.at) / rate;
        if (hit.at <= at + AT && at < hit.at + note.ms)
          launch(h.id, note, from - into, e.now(), into, rate, true);
      }
    });
  };

  const takeHit = (item: BookedHit<Note, Syllable>, when: number, lateBy: number) => {
    const rate = rateOf(item.voice);
    if (!(rate > 0)) return undefined;
    const notes = launch(item.voice, item.event, item.timestamp, when, lateBy, rate);
    return {
      cancel: () => {
        for (const v of notes) v.stop(30);
      },
    };
  };

  /** Fades what a voice has sounding as the mix reaches its fade, but for a note already on its way down. */
  const takeOut = (item: Marked) => {
    const group = item.voice === undefined ? undefined : sounding.get(item.voice);
    if (item.voice === undefined || group === undefined) return;
    const rate = rateOf(item.voice);
    for (const v of [...group])
      if (!(Math.abs((released.get(v) ?? Number.NaN) - item.timestamp) <= 1))
        v.stop(rate > 0 ? OUT / rate : OUT);
  };

  const hush = () => {
    if (bookers.length === 0) return;
    bus.mute(true);
    bus.inserts.clear();
    for (const booker of bookers) booker.cancel();
    bookers = [];
    for (const group of sounding.values()) for (const v of [...group]) v.stop(60);
    sounding.clear();
  };

  return {
    moving(on) {
      if (closed) return;
      if (!on) hush();
      else if (bookers.length === 0 && e.state() === 'running') {
        const resumedAt = m.timestamp;
        bus.inserts.add(createDelayEffect(e.context, { time: 420, feedback: 0.25, mix: 0.18 }));
        impulse ??= impulseResponse(e.context, RING / 1000, { decayDb: 60 });
        bus.inserts.add(createReverbEffect(e.context, { impulse, mix: 0.65 }));
        bus.mute(false);
        resume();
        const clock = () => e.now();
        bookers = [
          m.book<Note>({
            clock,
            ahead: 150,
            late: 30,
            take: (item, when, lateBy) =>
              'hit' in item && !(item.timestamp <= resumedAt + AT)
                ? takeHit(item, when, lateBy)
                : undefined,
          }),
          // A fade that comes after a note was launched, however late it is seen.
          m.book<Note>({
            clock,
            ahead: 0,
            late: Number.POSITIVE_INFINITY,
            take(item) {
              if (!('hit' in item) && item.mark === 'out') takeOut(item);
            },
          }),
        ];
      }
    },
    close() {
      closed = true;
      hush();
    },
  };
}
