/**
 * What a rewind does to each field of a mix, a voice and a transport, and what a projection's copy
 * takes of it. Nothing in the engine reads these tables: test/engine/history/census.test.ts holds
 * the classes to them, so a field added to `Mixer`, `Voice` or `Transport` fails there until it is
 * named here.
 */

/** What a seek back does to a field. */
export type Fate =
  /** Set as it is made or cued, and the same from then on; what it refers to may say more. */
  | 'fixed'
  /** Recorded per frame, and put back as it stood at the end of the frame sought. */
  | 'logged'
  /** Worked out from the rest: dropped, then rebuilt. */
  | 'derived'
  /** Means nothing between calls. */
  | 'scratch'
  /** Outlives a seek by design. */
  | 'host'
  /** Set outright by the seek, or by the cue a parked voice is cued again with. */
  | 'clock'
  /** Only moves on, so nothing stamped with it before a seek reads as current after. */
  | 'count';

/** What a projection's copy starts with. */
export type Copy =
  /** The same value or reference. */
  | 'share'
  /** One of its own. */
  | 'own'
  /** What a new mix, voice or transport has. */
  | 'blank'
  /**
   * What `Places.backTo` answers for the frame read: the indices as they were then, or the live ones
   * themselves where nothing was placed or dropped after it.
   */
  | 'view'
  /** The host's answer, asked again as the copy is made. */
  | 'resample';

/** What a copy takes by the way it is read, where that says. */
export interface CopyBy {
  readonly ahead: Copy;
  /** Read back through history. */
  readonly back: Copy;
  /** Read back with no history, from how the mix stands: as `back` where left out. */
  readonly standing?: Copy;
}

export interface Field {
  readonly back: Fate;
  readonly copy: Copy | CopyBy;
  /** A seek leaves what a later frame wrote, which nothing reads before it is written again. */
  readonly stale?: true;
}

/** Every own field of a `Voice`. */
export const voiceFields: Readonly<Record<string, Field>> = {
  id: { back: 'fixed', copy: 'share' },
  spec: { back: 'fixed', copy: 'share' },
  patch: { back: 'fixed', copy: 'share' },
  fade: { back: 'fixed', copy: 'share' },
  start: { back: 'logged', copy: 'share' },
  owner: { back: 'fixed', copy: 'own' },
  state: { back: 'logged', copy: 'share' },
  rate: { back: 'logged', copy: 'share' },
  rateWritten: { back: 'logged', copy: 'share' },
  weight: { back: 'logged', copy: 'share' },
  anchorNow: { back: 'logged', copy: 'share' },
  anchorElapsed: { back: 'logged', copy: 'share' },
  openingElapsed: { back: 'logged', copy: 'share' },
  ramp: { back: 'logged', copy: 'share' },
  out: { back: 'logged', copy: 'share' },
  back: { back: 'logged', copy: 'share' },
  stalls: { back: 'logged', copy: 'share' },
  // A seek wraps the store in `Restored`, which puts each record back as it is first read.
  subjects: { back: 'logged', copy: 'own' },
  named: { back: 'fixed', copy: 'share' },
  // Its place in an index a seek makes anew.
  slots: { back: 'fixed', copy: 'share' },
  axes: { back: 'fixed', copy: 'share' },
  built: { back: 'fixed', copy: 'share' },
  lerps: { back: 'fixed', copy: 'share' },
  lerpCalls: { back: 'fixed', copy: 'share' },
  meanWrites: { back: 'fixed', copy: 'share' },
  intos: { back: 'fixed', copy: 'share' },
  rotations: { back: 'fixed', copy: 'share' },
  scratch: { back: 'scratch', copy: 'blank' },
  holder: { back: 'scratch', copy: 'blank' },
  laned: { back: 'derived', copy: 'blank' },
  // What lanes last decided, which `describe` reports until they decide again.
  offLane: { back: 'derived', copy: 'share', stale: true },
  laneDecision: { back: 'host', copy: 'share' },
  // Read only under the lanes it names, which a seek replaces.
  seat: { back: 'derived', copy: 'blank', stale: true },
  seeks: { back: 'count', copy: 'share' },
  cueSeeks: { back: 'clock', copy: 'share' },
  // Read only by a projection of a mix with no history.
  written: { back: 'host', copy: 'share' },
  touches: { back: 'count', copy: 'share' },
  seekJumps: { back: 'clock', copy: 'share' },
  rebuilds: { back: 'logged', copy: 'share' },
  clockRebuilds: { back: 'logged', copy: 'share' },
  rebuiltAt: { back: 'logged', copy: 'share' },
  pendingSeek: { back: 'logged', copy: 'share' },
  pendingKeep: { back: 'logged', copy: 'share' },
  clockSince: { back: 'logged', copy: 'share' },
  lastWay: { back: 'logged', copy: 'share' },
  skipped: { back: 'logged', copy: 'share' },
  cueBoundary: { back: 'fixed', copy: 'share' },
  muted: { back: 'fixed', copy: 'share' },
  returnFrom: { back: 'derived', copy: 'blank' },
  returnsAt: { back: 'derived', copy: 'blank' },
  floorSeen: { back: 'logged', copy: 'share' },
  floorSeenAt: { back: 'logged', copy: 'share' },
  // Stays set by a seek to before its patch first called `setting.keep`, which is a bug: docs/TODO.md.
  keeping: { back: 'host', copy: 'share' },
  // The same whenever it is worked out.
  callsLane: { back: 'derived', copy: 'share', stale: true },
  parts: { back: 'logged', copy: 'own' },
  parted: { back: 'logged', copy: 'own' },
  // A voice that had already gone by the frame sought keeps later entries: a seek further back
  // still finds the records in them.
  left: { back: 'logged', copy: 'share' },
  ease: { back: 'fixed', copy: 'share' },
  fadeInMoving: { back: 'fixed', copy: 'share' },
  passes: { back: 'fixed', copy: 'share' },
  duration: { back: 'fixed', copy: 'share' },
  remap: { back: 'fixed', copy: 'share' },
  span: { back: 'fixed', copy: 'share' },
  motion: { back: 'fixed', copy: 'share' },
  // Set on a projection's copy alone.
  motionLoan: { back: 'fixed', copy: 'share' },
  beginless: { back: 'logged', copy: 'share' },
  opensBack: { back: 'logged', copy: 'share' },
  freezesBefore: { back: 'fixed', copy: 'share' },
  freezesAfter: { back: 'fixed', copy: 'share' },
  opened: { back: 'clock', copy: 'share' },
  bendsClock: { back: 'scratch', copy: 'blank' },
  waitedShown: { back: 'clock', copy: 'share' },
  startFloor: { back: 'logged', copy: 'share' },
  // A patch is warned of once.
  unchecked: { back: 'host', copy: 'share' },
  // A voice history let go of takes a new one where the tape cues it again.
  ref: { back: 'clock', copy: 'own' },
  dueToken: { back: 'count', copy: 'share' },
  dueEntries: { back: 'derived', copy: 'blank' },
  markToken: { back: 'count', copy: 'share' },
  // The mark index rebuilds over it, as `marksIn` holds an epoch before.
  markCount: { back: 'derived', copy: 'share', stale: true },
  markDirty: { back: 'derived', copy: 'share', stale: true },
  marksIn: { back: 'derived', copy: 'share', stale: true },
  early: { back: 'derived', copy: 'blank' },
  met: { back: 'logged', copy: 'blank' },
  metRead: { back: 'logged', copy: 'blank' },
  leaps: { back: 'logged', copy: 'blank' },
  stints: { back: 'logged', copy: 'own' },
  stint: { back: 'logged', copy: 'share' },
  settingMade: { back: 'scratch', copy: 'own' },
  settingHost: { back: 'fixed', copy: 'share' },
  settingSend: { back: 'fixed', copy: 'own' },
  seen: { back: 'derived', copy: 'share' },
  // Compared only between a read ahead's copies; a parked voice starts over.
  made: { back: 'count', copy: 'share' },
  // The staggers met end the voice on replay too, read or not.
  latest: { back: 'host', copy: 'share' },
  soonest: { back: 'host', copy: 'share' },
  // Those met by the end of its cue frame, which a replay places it by.
  boundsHistory: { back: 'host', copy: 'share' },
  fitBounds: { back: 'logged', copy: 'share' },
  fitLimit: { back: 'logged', copy: 'share' },
  restedCount: { back: 'derived', copy: 'share' },
  followersMoving: { back: 'scratch', copy: 'blank' },
  followersRebuilt: { back: 'scratch', copy: 'blank' },
  restEpoch: { back: 'scratch', copy: 'share' },
  restedRecords: { back: 'derived', copy: 'blank' },
  parked: { back: 'clock', copy: 'share' },
  cuedAt: { back: 'clock', copy: 'share' },
  cuedOnDrive: { back: 'fixed', copy: 'share' },
  cueOwnerTime: { back: 'clock', copy: 'share' },
  cuedAfter: { back: 'clock', copy: 'share' },
  joinedPlaying: { back: 'clock', copy: 'share' },
  cuedSeq: { back: 'clock', copy: 'share' },
  cuedDrop: { back: 'clock', copy: 'share' },
  begunSeq: { back: 'clock', copy: 'share' },
  doneAt: { back: 'clock', copy: 'share' },
  doneReading: { back: 'clock', copy: 'share' },
  doneSeq: { back: 'clock', copy: 'share' },
  doneDrop: { back: 'clock', copy: 'share' },
  // Read only where `doneAt` is finite, and set with it.
  decidedAt: { back: 'clock', copy: 'share', stale: true },
  leftOn: { back: 'clock', copy: 'share', stale: true },
  log: { back: 'logged', copy: 'blank' },
  // The controls its cue left it with; a wake moves their start to where the sleep ended.
  first: { back: 'fixed', copy: 'own' },
  outAt: { back: 'logged', copy: 'share' },
  outOver: { back: 'logged', copy: 'share' },
  outSet: { back: 'logged', copy: 'share' },
  outOnDrive: { back: 'logged', copy: 'share' },
  // The host time its start was given at, which a seek pins it to again.
  pinned: { back: 'host', copy: 'share' },
  hostStart: { back: 'fixed', copy: 'share' },
  hostOut: { back: 'fixed', copy: 'share' },
  offset: { back: 'fixed', copy: 'share' },
  // A sleep ends once: the cue made in it starts where the sleep ended, as `first` says.
  waking: { back: 'host', copy: 'share' },
  sleep: { back: 'host', copy: 'share' },
  dozed: { back: 'logged', copy: 'share' },
  releaseOnWake: { back: 'logged', copy: 'share' },
  dozedAt: { back: 'logged', copy: 'share' },
  dozedSeq: { back: 'logged', copy: 'share' },
  dozedStints: { back: 'logged', copy: 'share' },
  dozedRebuilds: { back: 'logged', copy: 'share' },
  placing: { back: 'clock', copy: 'share' },
  answers: { back: 'logged', copy: 'own' },
  sources: { back: 'logged', copy: 'own' },
  laid: { back: 'logged', copy: 'share' },
  // Each holds the `gone` list it read, which a seek replaces.
  folds: { back: 'derived', copy: 'share', stale: true },
  keepOn: { back: 'scratch', copy: 'blank' },
  // Nothing in the engine reaches it: each call opens a record first, or refuses `keep`. A seek
  // would leave it.
  ownKept: { back: 'host', copy: 'blank' },
  blend: { back: 'fixed', copy: 'own' },
  spares: { back: 'derived', copy: 'share' },
  asked: { back: 'host', copy: 'own' },
  // Its answers after the frame sought stay, marked to be given again.
  staggers: { back: 'logged', copy: 'blank' },
  unreached: { back: 'derived', copy: 'blank' },
  // Only without history, as a voice under it keeps a record for each subject it does not reach.
  unreachedBits: { back: 'derived', copy: 'blank' },
  // Only without history, as are `shared` to `deltas`: a voice under it shares no record.
  sharing: { back: 'derived', copy: 'own' },
  // An index's positions are the host's, and not recorded.
  bound: { back: 'host', copy: 'own' },
  shared: { back: 'derived', copy: 'share' },
  everyone: { back: 'derived', copy: 'own' },
  sighted: { back: 'derived', copy: 'blank' },
  weights: { back: 'derived', copy: 'blank' },
  stamps: { back: 'derived', copy: 'blank' },
  deltas: { back: 'derived', copy: 'blank' },
  handle: { back: 'host', copy: 'share' },
  // Keys of records let go since stay; paging finds nothing under them.
  keyed: { back: 'derived', copy: 'share', stale: true },
  holding: { back: 'logged', copy: 'own' },
  ownerMark: { back: 'count', copy: 'blank' },
  fitting: { back: 'logged', copy: 'own' },
  arc: { back: 'fixed', copy: 'share' },
  hold: { back: 'logged', copy: 'share' },
  stopsAt: { back: 'logged', copy: 'share' },
  stopChanges: { back: 'logged', copy: 'share' },
  released: { back: 'logged', copy: 'share' },
  stilled: { back: 'logged', copy: 'share' },
  part: { back: 'fixed', copy: 'share' },
  finished: { back: 'logged', copy: 'share' },
  donePending: { back: 'scratch', copy: 'share' },
  playedPending: { back: 'scratch', copy: 'share' },
  playedAs: { back: 'logged', copy: 'share' },
  // Read only where `playedAs` is set, and set with it.
  playedAt: { back: 'clock', copy: 'share', stale: true },
  playedSeq: { back: 'clock', copy: 'share', stale: true },
  // A promise the host holds, opened again where it settled after the frame sought.
  donePromise: { back: 'logged', copy: 'share' },
  doneSettle: { back: 'logged', copy: 'share' },
  playedPromise: { back: 'logged', copy: 'share' },
  playedSettle: { back: 'logged', copy: 'share' },
  quiet: { back: 'fixed', copy: 'own' },
};

/** Every own field of a `Mixer`. */
export const mixFields: Readonly<Record<string, Field>> = {
  kit: { back: 'fixed', copy: 'share' },
  opts: { back: 'fixed', copy: 'own' },
  lanesOf: { back: 'fixed', copy: 'blank' },
  cued: { back: 'logged', copy: 'own' },
  gone: { back: 'logged', copy: { ahead: 'own', back: 'blank' } },
  goneIx: { back: 'derived', copy: 'blank' },
  markIx: { back: 'derived', copy: 'blank' },
  scored: { back: 'derived', copy: 'blank' },
  projecting: { back: 'fixed', copy: 'own' },
  holdsQuiet: { back: 'fixed', copy: 'share' },
  backward: { back: 'fixed', copy: 'own' },
  rolesAhead: { back: 'fixed', copy: 'own' },
  stop: { back: 'fixed', copy: 'own' },
  moving: { back: 'scratch', copy: 'blank' },
  arriving: { back: 'scratch', copy: 'blank' },
  looked: { back: 'clock', copy: 'blank' },
  // Counts what played, forward or again.
  played: { back: 'host', copy: 'blank' },
  playedSteps: { back: 'host', copy: 'blank' },
  balls: { back: 'host', copy: 'blank' },
  ballsAt: { back: 'count', copy: 'blank' },
  hostLog: { back: 'logged', copy: 'blank' },
  // A seek has the host's fields read again.
  hostRead: { back: 'derived', copy: 'blank' },
  hostTouches: { back: 'logged', copy: 'blank' },
  // Set on a projection alone, as are `hostThen`, `backward`, `rolesAhead` and `stop`.
  hostFor: { back: 'fixed', copy: 'own' },
  fieldRevision: { back: 'count', copy: 'blank' },
  hostThen: { back: 'fixed', copy: 'own' },
  sampleOrder: { back: 'count', copy: 'share' },
  // Shared by a read back, masked by a read ahead.
  lastPoses: { back: 'derived', copy: { ahead: 'own', back: 'share' } },
  transport: { back: 'fixed', copy: 'own' },
  slot: { back: 'fixed', copy: 'share' },
  // Its transport, or a copy stopped at a drop, which a seek back to before the drop lets go of.
  clock: { back: 'logged', copy: 'own' },
  name: { back: 'fixed', copy: 'share' },
  frame: { back: 'count', copy: 'own' },
  // Filled again from each pending voice's `pinned`. The controls history kept say where each start
  // was. With no history a read back would copy them, but it refuses a mix whose rate has pinned any.
  pins: { back: 'derived', copy: { ahead: 'own', back: 'blank', standing: 'own' } },
  wantsPose: { back: 'host', copy: 'share' },
  // With `roleTags`, read from the options, which a copy is made with too.
  retargets: { back: 'fixed', copy: 'share' },
  scratch: { back: 'scratch', copy: 'blank' },
  due: { back: 'derived', copy: 'blank' },
  retired: { back: 'derived', copy: 'blank' },
  walkAll: { back: 'fixed', copy: 'blank' },
  // The copies of the owners sought since the last sync, whose children a move ahead has yet to turn.
  leapt: { back: 'derived', copy: { ahead: 'own', back: 'blank' } },
  pulled: { back: 'derived', copy: 'blank' },
  pulling: { back: 'derived', copy: 'blank' },
  pullDepth: { back: 'scratch', copy: 'blank' },
  pulledHeads: { back: 'derived', copy: 'blank' },
  pulledSlots: { back: 'derived', copy: 'blank' },
  pulledVersion: { back: 'derived', copy: 'blank' },
  pulledRelinks: { back: 'derived', copy: 'blank' },
  // What each channel named so far looks like, the same whenever it is asked.
  pullColumns: { back: 'host', copy: 'blank' },
  pullTrail: { back: 'derived', copy: 'blank' },
  pullAt: { back: 'derived', copy: 'blank' },
  prevPullAt: { back: 'derived', copy: 'blank' },
  probes: { back: 'derived', copy: 'blank' },
  poseHost: { back: 'fixed', copy: 'share' },
  relinks: { back: 'count', copy: 'blank' },
  // The host's answer as last asked, which is not recorded.
  // A seek or read back asks again. A read ahead takes the last answer.
  // Which frame a change of it is dated from.
  movedTo: { back: 'clock', copy: 'share' },
  moveOwed: { back: 'clock', copy: 'share' },
  reducedFrames: { back: 'logged', copy: 'own' },
  reducedNow: { back: 'clock', copy: { ahead: 'share', back: 'resample' } },
  // A host call since the last sync wakes the next frame, which a read ahead plays and one back does not.
  stirred: { back: 'clock', copy: { ahead: 'share', back: 'blank' } },
  gained: { back: 'host', copy: 'share' },
  gpuBack: { back: 'host', copy: 'blank' },
  gpuAnswered: { back: 'host', copy: 'blank' },
  reorigined: { back: 'host', copy: 'blank' },
  unheld: { back: 'host', copy: 'blank' },
  gpuSample: { back: 'host', copy: 'blank' },
  closing: { back: 'host', copy: 'blank' },
  delayed: { back: 'host', copy: 'blank' },
  gpuRetired: { back: 'host', copy: 'blank' },
  unseen: { back: 'host', copy: 'blank' },
  folds: { back: 'host', copy: 'blank' },
  foldDelay: { back: 'host', copy: 'blank' },
  unmet: { back: 'host', copy: 'blank' },
  keepsInputs: { back: 'fixed', copy: 'blank' },
  forgot: { back: 'host', copy: 'blank' },
  asleep: { back: 'host', copy: 'blank' },
  inputs: { back: 'host', copy: 'blank' },
  self: { back: 'host', copy: 'blank' },
  // A seek can schedule a wake here. A leftover true flag with nothing waiting is harmless.
  waking: { back: 'clock', copy: { ahead: 'share', back: 'blank' } },
  // A change woken since the frame sought keeps the time its wake gave it.
  dozed: { back: 'logged', copy: 'blank' },
  woke: { back: 'host', copy: 'blank' },
  stirs: { back: 'count', copy: 'blank' },
  cpuMeetings: { back: 'count', copy: 'blank' },
  syncing: { back: 'scratch', copy: 'blank' },
  unshown: { back: 'derived', copy: 'blank' },
  stirFns: { back: 'host', copy: 'blank' },
  unwoken: { back: 'scratch', copy: 'blank' },
  seekFns: { back: 'host', copy: 'blank' },
  // Kept where lanes number the subjects, and linked afresh, as `version` and `relinks` moved.
  chains: { back: 'derived', copy: 'blank' },
  // Weak keys remain available for a seek that restores their records.
  unnumbered: { back: 'host', copy: 'blank' },
  chained: { back: 'derived', copy: 'blank' },
  // How far a sweep has got. A seek asks for one, for the chains it keeps only for their numbers.
  idleSweep: { back: 'scratch', copy: 'blank' },
  linking: { back: 'scratch', copy: 'blank' },
  linkHeld: { back: 'scratch', copy: 'blank' },
  linkVoices: { back: 'scratch', copy: 'blank' },
  linkTop: { back: 'scratch', copy: 'blank' },
  linkSpare: { back: 'scratch', copy: 'blank' },
  linkLent: { back: 'scratch', copy: 'blank' },
  version: { back: 'count', copy: 'own' },
  // `back` undoes `place` and `drop`; what `plot` gave always reads as it is now. A read ahead
  // shares them, as does a read back with no history, which only reaches what stands unchanged.
  places: { back: 'logged', copy: { ahead: 'share', back: 'view', standing: 'share' } },
  placeRevision: { back: 'count', copy: 'blank' },
  primed: { back: 'scratch', copy: 'blank' },
  steps: { back: 'derived', copy: 'own' },
  named: { back: 'derived', copy: 'own' },
  parters: { back: 'derived', copy: 'blank' },
  departed: { back: 'logged', copy: { ahead: 'own', back: 'blank' } },
  // Journals with anything kept; one a seek emptied leaves at the next prune.
  staggerJournals: { back: 'host', copy: 'blank' },
  playedMotions: { back: 'host', copy: 'share' },
  // Weak, and only ever says where a drop has to look.
  strays: { back: 'host', copy: 'blank' },
  playedBy: { back: 'fixed', copy: 'own' },
  releasedMotions: { back: 'host', copy: 'blank' },
  playing: { back: 'derived', copy: 'blank' },
  // Never cleared, so never wrong.
  anyCalls: { back: 'host', copy: 'blank' },
  naming: { back: 'derived', copy: 'own' },
  general: { back: 'derived', copy: 'own' },
  sharers: { back: 'derived', copy: 'blank' },
  unshared: { back: 'derived', copy: 'blank' },
  unmoved: { back: 'host', copy: 'share' },
  detours: { back: 'derived', copy: 'own' },
  roleVoices: { back: 'derived', copy: 'own' },
  roleTags: { back: 'fixed', copy: 'share' },
  // Made with the first motion cued, and good for every one after.
  owner: { back: 'host', copy: 'blank' },
  anchored: { back: 'derived', copy: 'own' },
  // With `sentIn`, what a later frame sent goes, since playing it sends it again.
  sent: { back: 'logged', copy: 'blank' },
  sending: { back: 'scratch', copy: 'blank' },
  send: { back: 'fixed', copy: 'blank' },
  sentIn: { back: 'logged', copy: 'blank' },
  resends: { back: 'scratch', copy: 'blank' },
  stepScope: { back: 'scratch', copy: 'blank' },
  nextStepScope: { back: 'scratch', copy: 'blank' },
  stepSends: { back: 'scratch', copy: 'blank' },
  sentTo: { back: 'clock', copy: 'blank' },
  resent: { back: 'clock', copy: 'blank' },
  frameResent: { back: 'clock', copy: 'blank' },
  redone: { back: 'clock', copy: 'blank' },
  // By record, cut as each record is put back.
  sends: { back: 'logged', copy: 'blank' },
  stepBatches: { back: 'logged', copy: 'blank' },
  heldTo: { back: 'clock', copy: 'blank' },
  w: { back: 'scratch', copy: 'blank' },
  names: { back: 'fixed', copy: 'blank' },
  channels: { back: 'fixed', copy: 'blank' },
  bounded: { back: 'fixed', copy: 'blank' },
  lerpsInto: { back: 'fixed', copy: 'blank' },
  roleStoredWidths: { back: 'fixed', copy: 'blank' },
  roleTravels: { back: 'fixed', copy: 'blank' },
  reuses: { back: 'fixed', copy: 'blank' },
  arrayNames: { back: 'fixed', copy: 'blank' },
  arrayRests: { back: 'fixed', copy: 'blank' },
  exclusive: { back: 'fixed', copy: 'blank' },
  scalars: { back: 'fixed', copy: 'blank' },
  coverages: { back: 'fixed', copy: 'blank' },
  turns: { back: 'fixed', copy: 'blank' },
  roleByMember: { back: 'fixed', copy: 'blank' },
  roleScratch: { back: 'scratch', copy: 'blank' },
  roleDepth: { back: 'scratch', copy: 'blank' },
  slotOf: { back: 'fixed', copy: 'blank' },
  recent: { back: 'host', copy: 'blank' },
  lanes: { back: 'derived', copy: 'blank' },
  share: { back: 'fixed', copy: 'share' },
  handles: { back: 'host', copy: 'blank' },
  bookers: { back: 'host', copy: 'blank' },
  unbooked: { back: 'derived', copy: 'blank' },
  owners: { back: 'derived', copy: 'own' },
  ownerMarks: { back: 'count', copy: 'blank' },
  owesFit: { back: 'derived', copy: 'share' },
  staggerFits: { back: 'derived', copy: 'own' },
  endFits: { back: 'derived', copy: 'own' },
  pausedSample: { back: 'scratch', copy: 'own' },
  keys: { back: 'host', copy: 'blank' },
  outs: { back: 'host', copy: 'blank' },
  pose: { back: 'fixed', copy: 'blank' },
  grids: { back: 'logged', copy: 'own' },
  returnGrids: { back: 'logged', copy: 'blank' },
  // With `sampledIs` and `sampledRev`, each mix's own cache, for one clock time and grid revision,
  // which a cut grid moves. A copy fills its own as it is first read.
  sampledFor: { back: 'derived', copy: 'own', stale: true },
  sampledIs: { back: 'derived', copy: 'own', stale: true },
  sampledRev: { back: 'derived', copy: 'own', stale: true },
  readDepth: { back: 'scratch', copy: 'blank' },
  aside: { back: 'scratch', copy: 'blank' },
  apart: { back: 'scratch', copy: 'blank' },
  asking: { back: 'scratch', copy: 'blank' },
  reducedHeld: { back: 'scratch', copy: 'blank' },
  reducing: { back: 'scratch', copy: 'blank' },
  folding: { back: 'scratch', copy: 'blank' },
  linkedLaned: { back: 'scratch', copy: 'blank' },
  restStamps: { back: 'derived', copy: 'blank' },
  restsEpoch: { back: 'count', copy: 'blank' },
  restsStamped: { back: 'count', copy: 'blank' },
  // The counts `restsEpoch` last moved for; a seek moves those, so the next read moves it.
  restsFrame: { back: 'count', copy: 'blank' },
  restsVersion: { back: 'count', copy: 'blank' },
  restsRelinks: { back: 'count', copy: 'blank' },
  restsStirs: { back: 'count', copy: 'blank' },
  restScratch: { back: 'scratch', copy: 'blank' },
  // Kept for one epoch of the counts above it, which a seek moves.
  heldPoses: { back: 'derived', copy: 'blank', stale: true },
  watching: { back: 'host', copy: 'blank' },
};

/** Every own field of a `Transport`. */
export const transportFields: Readonly<Record<string, Field>> = {
  history: { back: 'fixed', copy: 'blank' },
  shared: { back: 'fixed', copy: 'own' },
  members: { back: 'logged', copy: 'own' },
  dropped: { back: 'logged', copy: 'blank' },
  dropOrder: { back: 'clock', copy: 'blank' },
  // Remembers the frame cut revision seen by the last pruning pass.
  dropCuts: { back: 'host', copy: 'blank' },
  // A seek puts on it each voice it parks, and the cue that brings one back takes it off.
  parked: { back: 'clock', copy: 'blank' },
  // Set on a dropped mix's stopped clock and shared by projections of it.
  heard: { back: 'fixed', copy: 'share' },
  // The stopped clock's archived announcement filter, when it has a store.
  stored: { back: 'fixed', copy: 'share' },
  slots: { back: 'count', copy: 'own' },
  holders: { back: 'derived', copy: 'blank' },
  wakeFns: { back: 'host', copy: 'blank' },
  waking: { back: 'scratch', copy: 'blank' },
  woken: { back: 'clock', copy: 'blank' },
  now: { back: 'clock', copy: 'own' },
  askingAt: { back: 'scratch', copy: 'blank' },
  seq: { back: 'clock', copy: 'own' },
  // A seek adds the frame it begins.
  frames: { back: 'logged', copy: 'blank' },
  // Remembers the frame cut revision the voices' meetings were last swept at.
  meetingCuts: { back: 'host', copy: 'blank' },
  u: { back: 'clock', copy: 'own' },
  offset: { back: 'clock', copy: 'share' },
  left: { back: 'clock', copy: 'blank' },
  born: { back: 'fixed', copy: 'blank' },
  floor: { back: 'host', copy: 'blank' },
  last: { back: 'host', copy: 'blank' },
  hostLast: { back: 'host', copy: 'blank' },
  // The host's clock still jumps at its next sync.
  rebasing: { back: 'host', copy: 'blank' },
  groupedRebase: { back: 'host', copy: 'blank' },
  replayRebaseGap: { back: 'clock', copy: 'blank' },
  replayRebaseSeq: { back: 'clock', copy: 'blank' },
  taped: { back: 'host', copy: 'blank' },
  tapedFrame: { back: 'host', copy: 'blank' },
  grids: { back: 'logged', copy: 'own' },
  gridsHeld: { back: 'clock', copy: 'blank' },
  pace: { back: 'logged', copy: 'own' },
  debug: { back: 'host', copy: 'blank' },
  visit: { back: 'count', copy: 'blank' },
  heldStill: { back: 'host', copy: 'blank' },
  forgotTo: { back: 'host', copy: 'blank' },
  // Read only by a projection of a mix with no history.
  settled: { back: 'host', copy: 'blank' },
  edits: { back: 'count', copy: 'blank' },
  pacedSeq: { back: 'logged', copy: 'blank' },
  // On a read ahead's own transport, as is `aheadRuns`.
  ahead: { back: 'fixed', copy: 'blank' },
  aheadRuns: { back: 'fixed', copy: 'blank' },
  // A drive runs on from where the seek landed.
  drive: { back: 'clock', copy: 'blank' },
  driving: { back: 'scratch', copy: 'blank' },
  // Kept for later drops while the registry's seq and nextId still match.
  outstanding: { back: 'derived', copy: 'blank', stale: true },
  traceStaggers: { back: 'scratch', copy: 'blank' },
  replaying: { back: 'scratch', copy: 'blank' },
  replayJoins: { back: 'scratch', copy: 'blank' },
  skippedPlayback: { back: 'scratch', copy: 'blank' },
  countedPlayback: { back: 'scratch', copy: 'blank' },
  announced: { back: 'logged', copy: 'own' },
  nextId: { back: 'count', copy: 'share' },
  idsTo: { back: 'scratch', copy: 'blank' },
  idsTop: { back: 'scratch', copy: 'blank' },
  // Moved to the frame's depth; its calls ahead stay to be made again.
  tape: { back: 'fixed', copy: 'blank' },
  pager: { back: 'fixed', copy: 'blank' },
  jumps: { back: 'fixed', copy: 'blank' },
  // Taken by each mix as it is made, whose options a copy shares.
  catchUp: { back: 'fixed', copy: 'blank' },
  // How long history is kept from now on is the host's to say, wherever its clock stands.
  lengthMs: { back: 'host', copy: 'blank' },
  // Set on a read's own transport alone, to the live one's `frames`.
  past: { back: 'fixed', copy: 'own' },
  seekFns: { back: 'host', copy: 'blank' },
  seeks: { back: 'count', copy: 'blank' },
  hushed: { back: 'scratch', copy: 'blank' },
  wakePending: { back: 'scratch', copy: 'blank' },
  syncing: { back: 'scratch', copy: 'blank' },
  syncedFrom: { back: 'scratch', copy: 'blank' },
  hosting: { back: 'scratch', copy: 'blank' },
  booking: { back: 'scratch', copy: 'blank' },
  // Made before the seek, so none waits after it.
  dozedRamp: { back: 'clock', copy: 'blank' },
  seekEffects: { back: 'scratch', copy: 'blank' },
  lag: { back: 'clock', copy: 'blank' },
  ticked: { back: 'clock', copy: 'blank' },
  pausedReplay: { back: 'scratch', copy: 'blank' },
  // Set on a read ahead's own transport alone, where the mix has a tape.
  branch: { back: 'fixed', copy: { ahead: 'own', back: 'blank' } },
  projectedCall: { back: 'fixed', copy: 'own' },
  // Of every call on the tape, those ahead included.
  stamps: { back: 'host', copy: 'blank' },
};
