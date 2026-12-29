import { voicesAfterPick } from '../pick-voices.js';
import type {
  Event,
  HoldInfo,
  MarkInfo,
  MixInfo,
  Source,
  SubjectInfo,
  VoiceInfo,
} from '../protocol.js';
import { type Arm, unarmed } from './arm.js';

export interface Connection {
  readonly source: Source;
}

/** What the panel knows of the page, from its source's events. */
export interface State {
  connection: Connection | null;
  mixes: MixInfo[];
  mix: number | null;
  subject: number | null;
  subjects: SubjectInfo[];
  voices: VoiceInfo[];
  marks: MarkInfo[];
  hold: HoldInfo;
  /** The latest time the held clock has reached, which a seek forward can return to. */
  frontier: number;
  /** Whether picking is armed, by the page's word. */
  arming: boolean;
  /** What the panels of this source asked of picking, which can be ahead of `arming`. */
  arm: Arm;
  circles: boolean;
  /** Bumped as samples arrive, so the plots draw again. */
  drawn: number;
}

export const initial: State = {
  connection: null,
  mixes: [],
  mix: null,
  subject: null,
  subjects: [],
  voices: [],
  marks: [],
  hold: { state: 'free', rate: 1, now: Number.NaN, reach: Number.NaN },
  frontier: Number.NEGATIVE_INFINITY,
  arming: false,
  arm: unarmed,
  circles: false,
  drawn: 0,
};

/** `forget`: all that came from a page the panel no longer shows. `arm` is the source's own, which is kept. */
export type Action =
  | Exclude<Event, { kind: 'hold' }>
  | { kind: 'hold'; hold: HoldInfo; frontier: number }
  | { kind: 'arm'; arm: Arm }
  | { kind: 'drawn' }
  | { kind: 'forget'; arm: Arm; connection: Connection };

export function reduce(s: State, a: Action): State {
  switch (a.kind) {
    case 'mixes':
      return { ...s, mixes: a.mixes };
    case 'picked':
      return a.mix === s.mix
        ? {
            ...s,
            subject: a.subject,
            voices: voicesAfterPick(s.voices, s, a),
          }
        : {
            ...s,
            mix: a.mix,
            subject: a.subject,
            subjects: [],
            voices: voicesAfterPick(s.voices, s, a),
            marks: [],
            hold: initial.hold,
            frontier: initial.frontier,
          };
    case 'subjects':
      return { ...s, subjects: a.subjects };
    case 'voices':
      return { ...s, voices: a.voices };
    case 'marks':
      return { ...s, marks: a.marks };
    case 'hold':
      return { ...s, hold: a.hold, frontier: a.frontier };
    case 'arming':
      return { ...s, arming: a.on };
    case 'arm':
      return { ...s, arm: a.arm };
    case 'circles':
      return { ...s, circles: a.on };
    case 'drawn':
      return { ...s, drawn: s.drawn + 1 };
    case 'forget':
      return { ...initial, connection: a.connection, arm: a.arm, drawn: s.drawn + 1 };
    default:
      // An agent newer than this panel may send kinds it does not know.
      return s;
  }
}
