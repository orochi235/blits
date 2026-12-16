# Rewind by declaration

**Status: approved by Mike, 2026-12-15.**

For whoever plans and builds this in `src/engine/history`. Answers: how every piece of engine state says
what a rewind, a read back, a read ahead and paging do to it; what replaces lookups by mix time; what
order to build it in; and what it hands the unbuilt `history: { seek: 'replay' }`.

## The problem

A seek back puts a mix back by hand. `back()` (`src/engine/history/seek/seek.ts`) resets about 30 fields of
the mix, `restoreVoice` about 25 of a voice, `Voice.park` about 50, and `Voice.copy` spreads every field
into a projection's copy and then names the ones that must not be shared. A mix, a voice and a transport
made with history hold 156, 139 and 51 own fields (counted 2026-12-15). A new field has to be added to the
right subset of those four lists, and nothing says when one is missed.

Of 160 engine defects drawn at random from skulkr's registry and labeled by hand (2026-12-15), 30 were state
that a seek, replay, projection or page left out or put back wrong, and 8 confused frames that share a mix
time: 24% together, ±7 points. Nearly all are fixed. This is mostly about the next field, but see "Two bugs first".

Frames that share a mix time are the second half. A paused mix plays many. `Cut` (`seek/cut.ts`) names a
frame by `seq`, but some lookups still go by mix time first: `restedBy` in `history.ts`, `doubt.ts`, the replay
reads in `fold/weigh.ts`, and the `mix.sent` filter in `back()`, whose entries carried no `seq` (fixed with the second bug). (`elapsedThen` in
`history.ts` does too, but nothing calls it; delete it.)
Pruning by mix time also never advances while paused, which `prunePaused` patches log by log.

## Goals

- Adding a field to `Mixer`, `Voice` or `Transport` without saying what a rewind does to it fails a test.
- One list type holds everything recorded per frame, so cutting, reading, shedding and paging are written once.
- History is looked up by frame. Mix time becomes a frame once, in `Frames.at`.
- A voice's copied state can be put into the live voice, which `seek: 'replay'` needs and nothing does today.

## Non-goals

- Any change to what a seek, projection or replay shows, past the two bugs below. `bench/same.sh` must agree to the bit.
- Building `seek: 'replay'`.
- The public API, and the format of paged records: a store written before this must still load.

## Approaches

| Approach | For | Against |
|---|---|---|
| **A. Declare each field, share one log (recommended)** | Catches the omission itself. Lands in small steps, the first of which changes no behavior | The lists of what to do still exist, now checked |
| B. Immutable state: each frame keeps a root, a seek swaps roots | No omissions possible | Every write in the frame path allocates. The engine's speed rests on mutating in place |
| C. Keep only checkpoints and replay calls forward | Smallest state to restore | Already designed as the opt-in `seek: 'replay'`, and it refuses patches with `step` and motions, so it can't be the only path |

## Two bugs first

The design check reproduced both with throwaway scripts (2026-12-15). Each needs a failing test and a fix of its own,
landed before the rest, since the refactor would otherwise have to preserve them.

- **Controls out of order within a frame.** A strict read searches a voice's log for the last entry made before the
  frame was read, which assumes early entries come first. `begin` (`voice/records/held.ts`) notes its entry as early
  even after a read: writing a child's weight after a probe and then seeking its owner logged one frame's entries as
  late, early, late. The search can then land on the wrong one. Fixed: `begin` notes its entry as late there, and
  `begunSeq` carries the same, since a strict read took the start as early too.
- **Events sent twice.** With `stepMs: 10` and frames at 100 and 200, a seek back to 155 without draining keeps the
  undrained events up to 155, and playing on sends some of them again. The fix must decide which side gives way: what
  the queue keeps, or what `resent` holds back. Fixed on the queue's side: `sentIn` holds the frame each event was
  sent in, beside `sent`.

## Design

### 1. The census

A new `src/engine/history/census.ts` classes every own field of the three classes, as types and data:

```ts
export type Fate =
  | 'fixed'    // set at construction, never written: spec, kit, passes
  | 'logged'   // recorded per frame: voice controls, places, stagger answers
  | 'derived'  // worked out from the rest: lanes, chains, markIx, due. Dropped, then rebuilt
  | 'scratch'  // means nothing between calls: scratch, linkHeld, sending
  | 'host'     // outlives a seek by design: gained, handle, listeners, gpu hooks
  | 'clock'    // set outright by the seek, or by a parked voice's cue: now, u, seq, cuedAt
  | 'count';   // only moves on, so a stamp from before the seek never matches: version, seeks, frame

export interface Field { back: Fate; copy: 'share' | 'own' | 'blank'; stale?: true }
export const voiceFields: Readonly<Record<string, Field>> = { /* … */ };
```

A type can't check these: `keyof Voice` includes methods and getters and leaves out private fields. A test does,
comparing the tables with `Object.keys` of live instances made with and without history, lanes and a store, both
ways. Every field is set in the constructor or an initializer, so the keys are all there. A second test checks
behavior: after a seek back, each `logged` field stands as it did at the end of that frame, each `derived` field is
new, empty or worked out again, and each `host` field is the same value.

Built 2026-12-15, with two changes the code asked for. Some fields keep what a later frame wrote, since nothing
reads them before they are written again (`decidedAt`, `seat`, `offLane`); those are marked `stale`, and step 5 can
drop them with the rest. And a `scratch` field is often a buffer that keeps its last contents, so the test clears
every `scratch` field between calls, and every `stale` one after a seek, and checks the mix plays the same.

The census found two fields no list reset. `floorSeen`, what a span child's `earliest` last answered, is fixed.
`keeping`, whether a voice has used `setting.keep`, is open: clearing it on a seek back is wrong too, since a seek
forward that reads nothing never sets it again (`docs/TODO.md`).

`copy` says what a projection's copy takes: the same reference, a copy of its own, or blank. The same test
makes a projection, writes through the copy, and checks nothing marked `own` changed on the live voice.

The tables are declarations that tests read. The frame path never reads them.

### 2. `FrameLog`

```ts
export interface Entry { at: number; seq: number; sync?: boolean }

export class FrameLog<T extends Entry> {
  push(entry: T): void;
  /** The last entry inside `cut`. */
  within(cut: Cut): T | undefined;
  /** Lets go of what was made after frame `seq`, newest first, giving each to `each`. */
  back(seq: number, each?: (entry: T) => void): void;
  /** Lets go of what no kept frame reads, giving each to `page` first. */
  shed(frames: Frames, page?: (gone: readonly T[]) => void): void;
}
```

`shed` takes the frames, not a mix time, so a paused mix sheds as its frames do and `prunePaused` goes. `page`
runs before anything is let go, so a store that throws loses nothing.

It searches by `seq`, then by `sync` within a frame. The design check found every list in `seq` order, but not always
in `sync` order (above), so the tests assert both before the search relies on them.

Moves onto it: voice controls, record copies (`Subject.snaps`), recorded inputs, `hostLog` and `leaps`. These keep
their own structures and take the same `Cut`: `Staggers` and `Places`, whose entries have more states than made and
unmade; `hostTouches`, a map by frame; `metRead` and band changes, which have no mix time; rests, pairs that span two
frames and are paged that way; and announced marks, which expire by when they fall, not by when they were made. A motion's
stretches stay looked up by voice time, which is what they are keyed by.

### 3. Rewind as phases

`back()` becomes a fixed sequence. Each step calls the modules that own state, and the order is the design:

1. **Cut the logs.** Every `logged` owner: `back(seq)`.
2. **Restore voices.** Partition into parked, kept and gone; put back controls and records.
3. **Drop what is derived.** One `dropDerived(mix)`, beside the fields it drops.
4. **Relink.** Owners, blends, counts, motions' owners, pins.
5. **Schedule and move.** The due queue, then `move` to `t`.

`park` and `restoreVoice` share one `blankDerived(voice)` for the fields both clear. Modules stay plain
functions and classes with a `back` method, as `Places`, `Staggers`, `Holding` and `DepartedIndex` already
are. There is no registry object to walk at runtime.

### 4. `adopt`

`adopt(live, kept)` puts a voice's `logged` and `clock` state from a kept copy into the live voice with that id, blanks
the `derived` fields and leaves `host` alone. The census says which is which.

`kept` is a self-contained copy, not a projection's: a projection's records read through the live ones, and its cut
leaves out changes made after the frame was read, which a seek back includes. So this step also makes
`keep(mix, seq)`: every cued voice with records of its own, the parked set, and the mix's and transport's `logged`
and `clock` fields. `adoptAll(mix, kept)` parks voices the copy doesn't have, adopts the rest, puts back the mix's
state, and runs phases 3 to 5.

It is tested against a seek back to the same frame: from there on, both must give the same poses. `seek: 'replay'`
then adds only what is its own: moving the kept copy forward, and playing the calls.

## Building it

Each step lands alone, with `npm run check`, `test:general`, `test:hardening` and `bench/same.sh` clean.

1. **The two bugs.**
2. **The census and its tests.** No behavior changes. A field whose class is unclear is a question to answer
   here, and may turn out to be a bug.
3. **`FrameLog`,** one log at a time, voice controls first. Assert order in tests as each moves.
4. **Frame lookups.** Move the by-time reads listed above. Each gets a test that pauses, changes something, and
   reads an earlier paused frame.
5. **Phases.**
6. **`keep` and `adopt`.** Then update the `seek: 'replay'` TODO entry to build on it.

Steps 3 to 5 touch measured paths. Bench on the fleet with `AB_EACH=1 bench/ab.sh` over `seek` 1,000×3 and
10,000×3, `back` 1,000×3, `redo` at 8 and 32 voices, `churn^` and `tweens^`, in time and kB a frame. Comments in
`history.ts` and `project.ts` record where an object or a boxed number per record cost megabytes a frame, so
`Cut`'s fields may need passing separately in `within`. A step slower than run-to-run spread is reworked or
dropped. Steps 1 and 2 stand on their own.

## Testing beyond the suite

The replay fuzzer already pauses mixes and repeats timestamps. Add to it: changes made in separate frames at
one mix time, then a seek to each of those frames by number, with and without a store.

## Left to the builder

File layout under `history/`, names of internal helpers, and the order logs move in after voice controls.
