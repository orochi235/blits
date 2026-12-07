import { f } from '@weasel-js/labkit';
import { Explainer } from './kit/Explainer';
import type { Scene } from './kit/scene';
import { choir, primeOn, type Singers, soundWanted } from './score/sing';
import {
  cutEnd,
  K,
  KEYS,
  type Key,
  MODES,
  type Mode,
  type Pose,
  SUBJECTS,
  type Syllable,
  songMs,
  voices,
} from './score/song';
import { stage } from './score/stage';

/** The voice the cut fades. */
const CUT = 'line 2';

const SOUND = 'Sound';
primeOn(SOUND);

const CUT_STEP = 50;
const lastCut = (c: Pick<Config, 'tempo' | 'lag'>) =>
  Math.ceil(cutEnd(c) / CUT_STEP) * CUT_STEP - CUT_STEP;

const controls = (end: number) => f.schema({
  sound: f.boolean(soundWanted()).label(SOUND),
  tempo: f.number(160).range(140, 200).step(5).label('Tempo, beats a minute'),
  lag: f.number(0).range(0, 1).step(0.25).label('Chorus answers late by, beats'),
  key: f.enum<Key>('D', [...KEYS]).label('Key'),
  mode: f.enum<Mode>('dorian', Object.keys(MODES) as Mode[]).label('Mode'),
  chords: f.boolean(true).label('Chords'),
  singers: f.enum<Singers>('dogs', ['dogs', 'choir']).label('Chorus sung by'),
  cut: f
    .number(Number.POSITIVE_INFINITY)
    .range(0, end)
    .step(CUT_STEP)
    .suffix('ms')
    .endless('never')
    .label('Cut line 2 at'),
});
type Config = ReturnType<ReturnType<typeof controls>['defaults']>;
const config = controls(lastCut({ tempo: 160, lag: 0 }));

function scene(c: Config): Scene<Syllable, Pose, Config> {
  return {
    kit: K,
    subjects: () => SUBJECTS,
    voices: () => voices(c),
    attach: (m) => (c.sound ? choir(m, c.singers) : { close() {} }),
    events: () => {
      if (!Number.isFinite(c.cut)) return [];
      const cut = voices(c).flatMap((v, i) => (v.name === CUT || v.name === 'chords 2' ? [i] : []));
      return [{
        at: c.cut,
        afterSync: true,
        run: (_m, handles) => {
          for (const i of cut) handles[i]?.fade();
        },
      }];
    },
  };
}

export default function Score() {
  return (
    <Explainer
      scene={scene}
      schema={config}
      schemaFor={(c) => controls(lastCut(c))}
      normalize={(c) => (c.cut === Infinity ? c : { ...c, cut: Math.min(c.cut, lastCut(c)) })}
      duration={songMs}
      aspect={0.36}
      caption={
        <>
          The lead sings a line and the chorus answers it, a ball bouncing over each, over the
          chords. Each line is one voice, from its <code>start</code> to its <code>end</code>, and
          the tracks below give each part one row. Each answer hangs from its line's{' '}
          <code>end</code>, each line from the answer before it, and each run of chords starts{' '}
          <code>with</code> what it plays under. Cut line 2 short and it fades out there with{' '}
          <code>fade()</code>, Its backing chord fades with it, and the answer and everything after come in early.
        </>
      }
      draw={(ctx, frame, size, ink, c) => {
        stage(ctx, { x: 12, y: 8, w: size.w - 24, h: size.h - 16 }, ink, frame, c);
      }}
    />
  );
}
