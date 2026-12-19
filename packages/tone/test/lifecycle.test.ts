import { kit, mix, patch } from '@msb235/blits';
import { holdsEnded, membersOf } from '../../../test/ended.js';
import { channels, drive, Tone } from './audio.js';

type Pose = { detune: number; volume: number; gain: number };
const K = kit<Pose>(channels);
const src = (file: string) => new URL(`../src/${file}.ts`, import.meta.url);
const louder = patch<unknown, Pose>(0, () => ({ volume: 1 }), { writes: ['volume'] });

Tone.setContext(new Tone.OfflineContext(1, 0.1, 48000));
const driver = () => {
  const m = mix<unknown, Pose>(K);
  const d = drive<unknown, Pose>(m, { kit: K, clock: () => 0 });
  m.sync(0);
  return d;
};

holdsEnded('a dropped sound', {
  members: () => membersOf(src('sound'), 'Sound'),
  make: () => {
    const sound = driver().wire(new Tone.Oscillator());
    sound.drop();
    return sound;
  },
  refuses: { cue: (s) => s.cue({ patch: louder }) },
  quiet: { drop: (s) => s.drop() },
  // A copy is a sound of its own, on the driver still playing.
  answers: { node: (s) => s.node, copy: (s) => s.copy() },
});

const subject = {};
holdsEnded('a cancelled driver', {
  members: () => membersOf(src('drive'), 'Driver'),
  make: () => {
    const d = driver();
    d.wire(new Tone.Oscillator());
    d.cancel();
    return d;
  },
  refuses: {
    wire: (d) => d.wire(new Tone.Oscillator()),
    synth: (d) => d.synth(),
    polySynth: (d) => d.polySynth(),
    oscillator: (d) => d.oscillator(),
    noise: (d) => d.noise(),
    attach: (d) => d.attach(subject, { volume: new Tone.Oscillator().volume }),
  },
  // A frame loop and a teardown run on.
  quiet: {
    write: (d) => d.write(),
    detach: (d) => d.detach(subject),
    cancel: (d) => d.cancel(),
  },
});

holdsEnded('a sound whose driver is cancelled', {
  members: () => membersOf(src('sound'), 'Sound'),
  make: () => {
    const d = driver();
    const sound = d.wire(new Tone.Oscillator());
    d.cancel();
    return sound;
  },
  refuses: { copy: (s) => s.copy() },
  quiet: { drop: (s) => s.drop() },
  // Its voices play on in the mix, which the host may be drawing from too.
  answers: { node: (s) => s.node, cue: (s) => s.cue({ patch: louder }) },
});
