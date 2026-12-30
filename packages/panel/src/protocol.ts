/**
 * What crosses between the page, where the mixes are, and the panel, which shows them: plain data
 * that survives `structuredClone`, so the two halves can sit in one page or either side of a
 * message channel. Mixes, subjects and voices cross as numbers.
 */

export interface MixInfo {
  id: number;
  name: string;
  release: string;
  channels: string[];
  /** What history the mix keeps; null for none. */
  history: { ms: number; tape: boolean; added: boolean } | null;
  /** The grid its sampling time rounds onto, ms; 0 for none. Older agents omit this. */
  grid?: number;
}

export interface SubjectInfo {
  id: number;
  label: string;
}

export interface VoiceInfo {
  id: number;
  name: string | null;
  tags: string[];
  /** The track it plays on; null for none. */
  track: string | null;
  state: string;
  /** Its weight on the picked subject, NaN with none picked. */
  weight: number;
  /** Whether it is bounded, by `within` or an `around` weight. */
  bounded: boolean;
  /**
   * Whether its bound is a circle the page can draw: a ball over two axes, not a finder. Left out by an agent
   * older than this field, for which `bounded` stands in.
   */
  circled?: boolean;
}

/**
 * The picked subject in one frame: each numeric part of its pose by a flat key (`x`,
 * `position[1]`, `at.rotate`), each color channel as CSS colors, and each voice's weight on it by
 * voice id.
 */
export interface Sample {
  now: number;
  values: Record<string, number>;
  /** By channel: the color it shows, then an ordered blend mode's layers, bottom first. */
  colors?: Record<string, string[]>;
  weights: Record<number, number>;
  /** The host did not read the subject this frame, or not every channel of it, so the panel read the rest. */
  read: boolean;
  /**
   * With `read`, the keys of `values` and `colors` the panel read, where the host pulled the others.
   * Left out where the panel read them all, and by older agents: then `read` speaks for every key.
   */
  readKeys?: string[];
}

/**
 * A mark the plan knows, as `mix.marks` lists it: a voice's start, in, coast, out or end, one it
 * placed inside itself, or one the host announced.
 */
export interface MarkInfo {
  /** On the mix clock, the plots' axis. */
  at: number;
  /** Which of a voice's marks; null for an announced one. */
  mark: string | null;
  /** The voice's id; null for an announced mark. */
  voice: number | null;
  name: string | null;
  tags: string[];
  /** Its voice's track; null for none, or for an announced mark. */
  track: string | null;
  /**
   * Its voice was canceled before it began, or is set to be, so it never plays. Left out otherwise,
   * and by older agents.
   */
  unplayed?: true;
}

export interface HoldInfo {
  /** The mix clock runs backward. Older agents omit this. */
  backward?: true;
  /** `elsewhere`: something other than this panel holds the clock. */
  state: 'free' | 'held' | 'elsewhere';
  rate: number;
  now: number;
  /** The earliest time a seek reaches; `now` where the mix cannot go back. */
  reach: number;
  /** Furthest time visited during this hold, including across mixes on its clock. */
  frontier?: number;
  /**
   * The highest `seq` of the seeks handled so far, whichever viewer sent them. It says a seek was
   * answered only where one viewer sends them all, and only from an agent that omits `seekAck`;
   * read `seekAck` for whose seek was answered.
   */
  seek?: number;
  /** The picked mix's grid, ms; 0 for none. Older agents omit this. */
  grid?: number;
  /**
   * Whether the `grid` command sets the picked mix's grid. False where the mix has none to set, or the
   * write would reach other mixes, as one to a grid they share does. Older agents omit this.
   */
  canSetGrid?: boolean;
  /** Why the grid command is unavailable. Older agents omit this. */
  gridFixed?: 'dropped' | 'elsewhere' | 'transport' | 'no grid';
  /** Whether this mix can be held when its clock is free. Older agents omit this. */
  canHold?: boolean;
  /** The time the picked mix samples at: `now` rounded down onto its grid. Older agents omit this. */
  shown?: number;
  /** Whether a held clock can move on by what the step button sends. Older agents omit this. */
  canStep?: boolean;
  /**
   * Whether the picked mix's own clock moves as frames go by, held at a rate above 0 or free. False for
   * one stopped at rate 0. Older agents omit this, and so does one whose mix is from an older blits.
   */
  canPlay?: boolean;
  /**
   * The seek answered last, by the `viewer` and `seq` it was sent with. Null where none has been, or
   * the last named no viewer. Older agents omit this.
   */
  seekAck?: { viewer: string; seq: number } | null;
}

export type Event =
  | { kind: 'mixes'; mixes: MixInfo[] }
  | { kind: 'picked'; mix: number | null; subject: number | null }
  | { kind: 'subjects'; subjects: SubjectInfo[] }
  | { kind: 'voices'; voices: VoiceInfo[] }
  /** `reset`: forget what was kept, as a new pick or a new mix does, before these. */
  | { kind: 'samples'; samples: Sample[]; reset: boolean }
  | { kind: 'hold'; hold: HoldInfo; answer?: ToggleRequest | null }
  /** Every mark from as far back as the plots reach to `AHEAD_CAP_MS` ahead, earliest first. */
  | { kind: 'marks'; marks: MarkInfo[] }
  /**
   * `viewer` and `seq`: those of the `arm` which armed picking, once disarmed too, so its sender knows
   * it. Sent again where another viewer arms picking that is armed already.
   * The optional `answer` names the toggle handled, even when picking stayed as it was.
   */
  | { kind: 'arming'; on: boolean; seq?: number; viewer?: string; answer?: ToggleRequest }
  /** Whether the page draws each bounded voice's circle. Older agents omit `answer`. */
  | { kind: 'circles'; on: boolean; answer?: ToggleRequest }
  /**
   * The connection to the page was renewed, and the state as it stands follows: a command still
   * unanswered may never have arrived. A `wireSource` sends it on `refresh`, to each subscriber that
   * has heard anything; an agent in the panel's own page never does.
   */
  | { kind: 'renewed' };

/** Identifies a toggle command independently of the owner of the page's pick arm. */
export interface ToggleRequest {
  viewer: string;
  seq: number;
}

export type Command =
  | { kind: 'mix'; id: number | null }
  | { kind: 'subject'; id: number | null }
  | { kind: 'hold'; on: boolean; request?: ToggleRequest }
  | { kind: 'rate'; rate: number }
  | { kind: 'step'; ms: number }
  /** Sets the picked mix's grid, ms; 0 turns it off. Does nothing where `canSetGrid` is false. */
  | { kind: 'grid'; grid: number }
  /** `seq` numbers the seek, and `viewer` lets its sender recognize the acknowledgment. */
  | { kind: 'seek'; to: number; seq?: number; viewer?: string }
  /**
   * `seq` numbers the arm among those of its `viewer`. The `arming` events that follow from it carry
   * both. One that turns picking off and names a viewer does nothing where another's arm stands; one
   * that names none always turns it off.
   */
  | { kind: 'arm'; on: boolean; seq?: number; viewer?: string; request?: ToggleRequest }
  | { kind: 'circles'; on: boolean; request?: ToggleRequest }
  /**
   * Outlines a subject on the page. Each panel uses a distinct viewer key per pointer; the newest
   * remaining hover shows. A null ends the named key's hover, or all hovers if unnamed.
   */
  | { kind: 'outline'; subject: number | null; viewer?: string };

/** One side of the seam: events come up from the page, commands go down to it. */
export interface Source {
  /** The optional second argument says whether the event belongs to the opening snapshot. */
  subscribe(fn: (event: Event, opening?: boolean) => void): () => void;
  send(command: Command): void;
}
