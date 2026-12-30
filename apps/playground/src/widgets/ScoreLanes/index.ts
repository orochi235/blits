export interface Clip {
  id: string;
  lane: number;
  label: string;
  hue: number;
  start: number; // ms
  /** Where its clock starts under its owner, before any subject delay. */
  entry?: number;
  pass: number; // ms one pass lasts; 0 = no passes
  passes: number; // Infinity = open-ended
  fadeFrom?: number; // score ms where the first subject starts fading in
  fadeIn: number;
  fadeOut: number;
  fadePeak?: Header['fadePeak'];
  spread: number; // ms from first to last subject's start; 0 = none
  spreadAt?: number; // ms after start where the first subject starts; default 0
  freezeBefore: boolean;
  freezeAfter: boolean;
  hatch?: Hatch;
  backward?: true; // its clock runs back, so the score shows its freeze's edges the other way around
  inheritedHatch?: boolean;
  /** Motion clips cannot freeze outside their passes. */
  canHatch?: false;
  /** The hatch a member would inherit after clearing its own. */
  groupHatch?: Hatch;
  pending?: boolean;
  /** No subject has a visible pass, even if the engine has placed the voice's authored marks. */
  empty?: boolean;
  /** Its target takes no subject, so nothing holds its pose: no hatch is drawn, whatever its freeze. */
  unmatched?: boolean;
  group?: string;
  locked?: boolean; // start is set elsewhere (anchored): body drag disabled
  depth?: number; // headers above it; the label indents per step
  factor?: number; // its rate over its own, shown after the label when not 1
  skipped?: boolean; // jumped to its end: an outline at its natural length
  cut?: Cut;
  /** Each owner’s fade, before the clip is cut to the earliest end. */
  ownerFades?: readonly Pick<Cut, 'at' | 'fade'>[];
  ends?: Pick<Cut, 'at' | 'fade'>; // where its own anchor ends it, and the fade out there, whatever cuts it sooner
  into?: number; // ms of its first pass already behind its start; default 0
  lead?: number; // ms after its start before its first pass, while blits hides it; default 0
  tickPasses?: number; // authored passes on the clock that books hits
  tickFrom?: number; // opening of the clock that books hits, in score ms
  tickStart?: number; // phase zero for hit ticks, in ms relative to the visible start
  ticks?: readonly number[]; // ms into each pass where a notch sits
  stopEnds?: readonly number[]; // pass end for each stop where its own entry sets the edge
  stops?: readonly number[]; // the passes its end snaps to, ascending; default every whole number
  inner?: readonly ScoreMark[]; // named times inside it, ms on the score
  marks?: BuiltIn; // where blits put its in, coast and out
}

/** Where something other than its passes ends a clip, with the fade out there: a group above it, or
 *  an anchor on its own end. */
export interface Cut {
  at: number; // ms
  fade: number;
  /** Set where moving the clip moves the cut too, up to `until`, the ms a group's own end holds it at. */
  moves?: {
    until: number; // Infinity = nothing holds it
    grows?: true; // more passes push it later too: a group that ends with its last member
    passesUntil?: number; // when more passes meet a different limit than moving
  };
}

/** A voice's or group's own marks between its start and end, ms on the score; unfixed is absent. */
export type BuiltIn = Partial<Record<'start' | 'in' | 'coast' | 'out' | 'end', number>>;

/** A lane heading the clips and headers below it that sit deeper, up to the next that does not. */
export interface Header {
  id: string;
  lane: number;
  depth: number;
  label: string;
  hue: number;
  start: number; // ms
  entry?: number; // earliest time its clock can reach
  end: number; // ms; Infinity = open-ended
  /** The fade-outs a member inherits from this header and its ancestors. */
  memberFades?: Clip['ownerFades'];
  ownerFades?: Clip['ownerFades'];
  fadeFrom?: number; // actual opening for the incoming fade
  fadeEnd?: number; // own fade end, before any enclosing cut
  endsWithMembers?: true; // its end is its last member's, so an edit there moves it
  heldAt?: number; // with endsWithMembers, the latest its own set end lets its members move it
  fadeIn?: number;
  /** A fade-out that began while the incoming weight was still rising. */
  fadePeak?: { at: number; weight: number };
  fadeOut?: number;
  budget?: number; // ms on the score where its budget ends
  over?: number; // ms past the budget
  fell?: boolean;
  folded?: boolean;
  pending?: boolean;
  ticks?: number[]; // ms on the score, a notch on its bar at each
  inner?: readonly ScoreMark[]; // named times inside it, ms on the score
  marks?: BuiltIn; // where blits put its in, coast and out
}
/** A named time, drawn down every lane. */
export interface ScoreMark {
  at: number; // ms
  label: string;
}
export type Edge = 'start' | 'end';
export interface Link {
  from: { clip: string; edge: Edge; mark?: string };
  /**
   * `mark` names one of the clip's `inner` marks, or its in, coast or out, which the link meets in
   * place of the edge where the clip knows its time.
   */
  to: { clip: string; edge: Edge; mark?: string };
  /** One of several the `from` edge waits on: every one of them (`all`), or one (`any`). */
  join?: 'all' | 'any';
}
/** A score drag joins two edges. Named marks and joins belong to display links. */
export interface EdgeLink {
  from: { clip: string; edge: Edge; mark?: never };
  to: { clip: string; edge: Edge; mark?: never };
  join?: never;
}
export type Hatch = 'before' | 'after' | 'both' | null;
/** A lane's run sampled evenly from 0 to the score's duration, drawn over the lane. */
export interface Track {
  /** When each sample was taken, ms into a run `length` ms long; every list below is at these. */
  at: number[];
  length: number;
  weights: number[]; // 0..1
  channel?: string; // drawn as a line over the weight, from `values`
  values?: number[];
  colors?: string[]; // CSS, for a voice that moves only a color: the band is that color over time
}
export type ClipEdit =
  | { clip: string; kind: 'move'; start: number }
  | { clip: string; kind: 'fadeIn' | 'fadeOut'; ms: number }
  | { clip: string; kind: 'passes'; passes: number }
  | { clip: string; kind: 'link'; link: EdgeLink }
  | { clip: string; kind: 'hatch'; hatch: Hatch }
  | { clip: string; kind: 'group'; with: string | null }; // null leaves its group
/** What an edit can change of a score. */
export type ScoreRows = Pick<ScoreLanesProps, 'clips' | 'links' | 'headers'>;
export interface ScoreLanesProps {
  /** The composition a non-scrub gesture edits. */
  revision?: object;
  clips: readonly Clip[];
  links: readonly Link[];
  duration: number;
  playhead: number;
  selected: string | null;
  onSelect(id: string | null): void;
  onEdit(edit: ClipEdit): void;
  /** The rows as they would be were `edit` made, which a drag shows until its release makes it. */
  previewEdit(edit: ClipEdit): ScoreRows;
  onScrub(t: number): void;
  /** Changes when a pointer begins or ends a score scrub. */
  onScrubbing?(active: boolean): void;
  headers?: readonly Header[];
  marks?: readonly ScoreMark[];
  onFold?(id: string, folded: boolean): void;
  /** By clip or header id. */
  tracks?: ReadonlyMap<string, Track>;
  /** Closed, the lanes shrink to thin strips that scrub; default open. */
  open?: boolean;
  laneHeight?: number; // default 36
  labelWidth?: number; // default 140
}

export { hatchOf } from './drag';
export { MAX_PASSES } from './geometry';
export { linkKey, markAt } from './link';
export { ScoreLanes } from './ScoreLanes';
