import type { Event, HoldInfo, MarkInfo, MixInfo, SubjectInfo, VoiceInfo } from '../protocol.js';

/** What the panel knows of the page, from its source's events. */
export interface State {
  mixes: MixInfo[];
  mix: number | null;
  subject: number | null;
  subjects: SubjectInfo[];
  voices: VoiceInfo[];
  marks: MarkInfo[];
  hold: HoldInfo;
  /** The latest time the held clock has reached, which a seek forward can return to. */
  frontier: number;
  arming: boolean;
  circles: boolean;
  /** Bumped as samples arrive, so the plots draw again. */
  drawn: number;
}

export const initial: State = {
  mixes: [],
  mix: null,
  subject: null,
  subjects: [],
  voices: [],
  marks: [],
  hold: { state: 'free', rate: 1, now: Number.NaN, reach: Number.NaN },
  frontier: Number.NEGATIVE_INFINITY,
  arming: false,
  circles: false,
  drawn: 0,
};

/** `forget`: what came from a source the panel no longer shows. */
export type Action =
  | Exclude<Event, { kind: 'hold' }>
  | { kind: 'hold'; hold: HoldInfo; frontier: number }
  | { kind: 'drawn' }
  | { kind: 'forget' };

export function reduce(s: State, a: Action): State {
  switch (a.kind) {
    case 'mixes':
      return { ...s, mixes: a.mixes };
    case 'picked':
      return a.mix === s.mix
        ? {
            ...s,
            subject: a.subject,
            voices:
              a.subject === s.subject
                ? s.voices
                : s.voices.map((voice) => ({ ...voice, weight: Number.NaN })),
          }
        : {
            ...s,
            mix: a.mix,
            subject: a.subject,
            subjects: [],
            voices: [],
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
    case 'circles':
      return { ...s, circles: a.on };
    case 'drawn':
      return { ...s, drawn: s.drawn + 1 };
    case 'forget':
      return { ...initial, drawn: s.drawn + 1 };
    default:
      // An agent newer than this panel may send kinds it does not know.
      return s;
  }
}
