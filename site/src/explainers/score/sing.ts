import type { BookedHit, Marked, Mix } from '@msb235/blits';
import {
  type AudioEngine,
  createAudioEngine,
  createDelayEffect,
  createReverbEffect,
  impulseResponse,
} from '@weasel-js/audio';
import type { Attached } from '../kit/scene';
import { type Singers, sing, type Voice } from './instrument';
import { type Note, OUT, type Pose, type Syllable } from './song';

export type { Singers } from './instrument';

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
 * stops what is sounding and books nothing.
 */
export function choir(m: Mix<Syllable, Pose>, singers: Singers): Attached {
  const e = engine();
  if (e.state() !== 'running') void e.unlock().catch(() => undefined);
  const bus = e.bus('choir');
  bus.mute(true);
  const sounding = new Map<number, Set<Voice>>();
  const cuts = new Set<() => void>();
  let booker: ReturnType<typeof m.book> | undefined;
  let closed = false;

  const stopAt = (id: number, when: number) => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const cancel = () => {
      clearTimeout(timer);
      cuts.delete(cancel);
    };
    const stop = () => {
      const left = when - e.now();
      if (left > 1) {
        timer = setTimeout(stop, Math.ceil(left));
        return;
      }
      cancel();
      for (const v of [...(sounding.get(id) ?? [])]) v.stop(OUT);
    };
    cuts.add(cancel);
    stop();
    return { cancel };
  };

  const hush = () => {
    bus.mute(true);
    bus.inserts.clear();
    booker?.cancel();
    booker = undefined;
    for (const cancel of cuts) cancel();
    for (const group of sounding.values()) for (const v of [...group]) v.stop(60);
    sounding.clear();
  };

  return {
    moving(on) {
      if (closed) return;
      if (!on) hush();
      else if (!booker && e.state() === 'running') {
        const resumedAt = m.timestamp;
        bus.inserts.add(createDelayEffect(e.context, { time: 420, feedback: 0.25, mix: 0.18 }));
        impulse ??= impulseResponse(e.context, 6, { decayDb: 60 });
        bus.inserts.add(createReverbEffect(e.context, { impulse, mix: 0.65 }));
        bus.mute(false);
        booker = m.book<Note>({
          clock: () => e.now(),
          ahead: 150,
          late: 30,
          take(item: Marked | BookedHit<Note, Syllable>, when: number) {
            if (!('hit' in item))
              return item.mark === 'out' && item.voice !== undefined
                ? stopAt(item.voice, when)
                : undefined;
            if (item.timestamp <= resumedAt) return undefined;
            const id = item.voice;
            const rate = m.rate * (m.voices().find((voice) => voice.id === id)?.rate ?? 1);
            if (!(rate > 0)) return undefined;
            const group = sounding.get(id) ?? new Set<Voice>();
            const quiet = () => {
              if (sounding.get(id) === group) sounding.delete(id);
            };
            const notes = sing(
              e,
              { ...item.event, ms: item.event.ms / rate },
              when,
              group,
              singers,
              quiet,
            );
            if (group.size > 0) sounding.set(id, group);
            else quiet();
            return {
              cancel: () => {
                for (const v of notes) v.stop(30);
              },
            };
          },
        });
      }
    },
    close() {
      closed = true;
      hush();
    },
  };
}
