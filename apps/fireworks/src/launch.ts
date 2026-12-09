import type { Handle, Mix } from '@msb235/blits';
import {
  AUTO,
  type Cued,
  cue,
  HISTORY_MS,
  PACER,
  type Pose,
  rising,
  type Shell,
  shell,
} from './show';

/** What a launch hands a shell to: the sparks, the sound, and the pool its whistle comes from. */
export interface LaunchOptions<W> {
  sparks: { attach(s: Shell): void; detach(s: Shell): void };
  sound: { attach(s: Shell, whistle: W): void; detach(s: Shell): void };
  whistles: { borrow(): W | undefined; giveBack(whistle: W): void };
}

export interface Launcher {
  /** Cues a shell and attaches it; the handle is the bloom's. */
  launch(s: Shell): Handle<Shell>;
  /**
   * Call each frame after the mix syncs. It launches a shell for each beat of the voice that keeps
   * launching, once: a beat a seek back plays again gets the shell the mix cues again from its
   * tape, and a new one only where a call since cut that cue off. A shell gives its whistle back
   * as its rise ends, and a seek back into its rise borrows one again. A shell over keeps its sparks
   * until history can no longer reach its end, and the next launch lets it go: a drop in a frame
   * would cut off the tape ahead of a seek back.
   */
  tend(): void;
}

interface Flight<W> {
  voices: Cued;
  /** Mix time it was launched at, where a replay of the tape cues it again. */
  at: number;
  whistle: W | undefined;
  /** Whether it rose with a whistle, so a replay of the rise asks for one again. */
  whistled: boolean;
  /** Mix time it was first seen over, since it last played. */
  over: number | undefined;
  /** Over for longer than history reaches, so the next launch lets it go. */
  expired: boolean;
}

/** The beat a shell was launched on: the pacing voice's id and its pass. */
const beatOf = (voice: number, pass: number) => `${voice}:${pass}`;

export function createLauncher<W>(m: Mix<Shell, Pose>, opts: LaunchOptions<W>): Launcher {
  const { sparks, sound, whistles } = opts;
  const flights = new Map<Shell, Flight<W>>();
  /** The shell each beat launched. */
  const beats = new Map<string, Shell>();
  /** Beats played again whose shell the tape has not cued again yet. */
  const owed = new Set<string>();
  const whistle = (s: Shell, f: Flight<W>) => {
    f.whistle = whistles.borrow();
    if (f.whistle !== undefined) sound.attach(s, f.whistle);
  };
  const silence = (s: Shell, f: Flight<W>) => {
    if (f.whistle === undefined) return;
    sound.detach(s);
    whistles.giveBack(f.whistle);
    f.whistle = undefined;
  };
  /** Lets go of every shell over for longer than history reaches. */
  const expire = () => {
    for (const [s, f] of flights) {
      if (!f.expired) continue;
      sparks.detach(s);
      m.drop(s);
      flights.delete(s);
      for (const [key, b] of beats) if (b === s) beats.delete(key);
    }
  };
  const launch = (s: Shell): Handle<Shell> => {
    // A launch is a host call that cuts off the tape ahead anyway, so the drops go with it.
    expire();
    sparks.attach(s);
    const f: Flight<W> = {
      voices: cue(m, s),
      at: m.now,
      whistle: undefined,
      whistled: false,
      over: undefined,
      expired: false,
    };
    whistle(s, f);
    f.whistled = f.whistle !== undefined;
    flights.set(s, f);
    return f.voices.bloom;
  };
  const pace = () => {
    m.probe(PACER);
    for (const { voice, event } of m.drain<number>(AUTO)) owed.add(beatOf(voice, event));
    let voices: Handle<Shell>[] | undefined;
    for (const key of owed) {
      const was = beats.get(key);
      const f = was === undefined ? undefined : flights.get(was);
      // The tape cues it again in the frame that reaches the mix time it was launched at.
      if (f !== undefined && f.voices.bloom.state !== 'done' && m.now < f.at) continue;
      owed.delete(key);
      voices ??= m.voices();
      if (f !== undefined && voices.includes(f.voices.bloom)) continue;
      const s = shell();
      launch(s);
      beats.set(key, s);
    }
  };
  return {
    launch,
    tend() {
      pace();
      for (const [s, f] of flights) {
        if (rising(f.voices)) {
          if (f.whistled && f.whistle === undefined) whistle(s, f);
        } else silence(s, f);
        if (f.voices.bloom.state !== 'done') {
          f.over = undefined;
          f.expired = false;
          continue;
        }
        f.over = Math.min(f.over ?? m.now, m.now);
        f.expired = m.now - f.over > HISTORY_MS;
      }
    },
  };
}
