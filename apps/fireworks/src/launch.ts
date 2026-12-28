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
   * launching, once: a beat a seek back plays again gets the shell the mix launches again from its
   * tape, and a new one only where a call since cut that launch off. A shell gives its whistle back
   * as its rise ends, before a beat on that frame launches another, and a seek back into its rise
   * borrows one again. A shell over keeps its sparks until history can no longer reach its end, and
   * the next launch lets it go: a drop in a frame would cut off the tape ahead of a seek back.
   */
  tend(): void;
}

interface Flight<W> {
  voices: Cued;
  /** Mix time it was launched at, where a replay of the tape launches it again. */
  at: number;
  /**
   * Whether the mix has reached its launch, which the tape itself says as it makes it again. A bloom
   * that is done says nothing of it: one that played through reads as one cut off the tape does.
   */
  made: boolean;
  whistle: W | undefined;
  /** Whether it rose with a whistle, so a replay of the rise asks for one again. */
  whistled: boolean;
  /** Mix time it was first seen over, since it last played. */
  over: number | undefined;
}

/** A beat's launch: its shell, and the mix time the beat was last sent at. */
interface Beat {
  shell: Shell;
  sent: number;
}

/** The beat a shell was launched on: the pacing voice's id and its pass. */
const beatOf = (voice: number, pass: number) => `${voice}:${pass}`;

export function createLauncher<W>(m: Mix<Shell, Pose>, opts: LaunchOptions<W>): Launcher {
  const { sparks, sound, whistles } = opts;
  const flights = new Map<Shell, Flight<W>>();
  /** What each beat launched last. */
  const beats = new Map<string, Beat>();
  /** Beats played whose shell has yet to go up, by the mix time each was sent at. */
  const owed = new Map<string, number>();
  m.onSeek(({ at, back }) => {
    if (!back) return;
    // The tape ahead makes these launches again, unless something cuts it off.
    for (const f of flights.values()) if (f.at > at) f.made = false;
    // Owed here are the beats played by now whose launch came after, on a later frame. A beat sent
    // after this plays again, if its voice still does.
    const was = new Set(owed.keys());
    owed.clear();
    for (const [key, { shell, sent }] of beats) {
      const f = flights.get(shell);
      if (f === undefined || f.made || sent > at) continue;
      // One cut off the tape before this seek is owed only if it already was.
      if (was.has(key) || f.voices.bloom.state !== 'done') owed.set(key, sent);
    }
  });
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
      if (f.over === undefined || m.now - f.over <= HISTORY_MS) continue;
      sparks.detach(s);
      m.drop(s);
      flights.delete(s);
      for (const [key, b] of beats) if (b.shell === s) beats.delete(key);
    }
  };
  const launch = (s: Shell): Handle<Shell> => {
    // A launch is a host call that cuts off the tape ahead anyway, so the drops go with it.
    expire();
    sparks.attach(s);
    const f: Flight<W> = {
      voices: cue(m, s),
      at: m.now,
      made: true,
      whistle: undefined,
      whistled: false,
      over: undefined,
    };
    // The cues stay outside it: a voice cued in a call has another handle when it is made again.
    m.call('launch', () => {
      f.made = true;
    });
    whistle(s, f);
    f.whistled = f.whistle !== undefined;
    flights.set(s, f);
    return f.voices.bloom;
  };
  const pace = () => {
    m.probe(PACER);
    for (const { voice, event, timestamp } of m.drain<number>(AUTO)) {
      const key = beatOf(voice, event);
      owed.set(key, timestamp);
      // Played again on other frames, it is sent at another time.
      const was = beats.get(key);
      if (was !== undefined) was.sent = timestamp;
    }
    for (const [key, sent] of owed) {
      const was = beats.get(key);
      const f = was && flights.get(was.shell);
      // Still ahead on the tape, which launches it as the mix gets there.
      if (f !== undefined && !f.made && f.voices.bloom.state !== 'done') continue;
      owed.delete(key);
      if (f?.made) continue;
      const s = shell();
      launch(s);
      beats.set(key, { shell: s, sent });
    }
  };
  return {
    launch,
    tend() {
      for (const [s, f] of flights) {
        if (rising(f.voices)) {
          if (f.whistled && f.whistle === undefined) whistle(s, f);
        } else silence(s, f);
        f.over = f.voices.bloom.state === 'done' ? Math.min(f.over ?? m.now, m.now) : undefined;
      }
      pace();
    },
  };
}
