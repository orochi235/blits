# One Clock List Implementation Plan (step 3)

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.
> Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** One list of the clocks a voice ran on replaces `clocks`, `originPrefix`, `earlier`, and `later`.

**Architecture:** The list only grows: each write adds a stint saying where it applies in the owner's time and when it was
written in mix time. The stint in force is the newest one written by then that covers the owner's time, so running back over a
change picks another stint and edits nothing, and a seek back shortens the list. It is built beside the four fields and checked
against them, then they go one pair at a time.

**Tech Stack:** TypeScript, Vitest, `bench/same.sh`, `bench/ab.sh`, the onto fleet.

**Spec:** `docs/superpowers/specs/2026-12-17-one-time-map-design.md`, step 3. Base commit for every comparison: `7fd6a2f26`.

## Global Constraints

- No change to the public API. A store written before this still loads.
- No array and no closure made per subject in a query. A voice with no list goes straight to `timeWith`.
- Tasks 1, 2, and 4 change no bits. Task 3 may, only where the plain search or a listed scene says today's answer is wrong.
- Trimming keeps its rules and limits (`docs/decisions.md`, 2026-12-16): `MOST` 256, `LIMIT` 4096.
- A step significantly slower in `bench/ab.sh` doesn't land.
- The ruling that a child's write under an owner running back holds is not built here.
- Suites, `same.sh`, and `ab.sh` run on the fleet through `turn.sh`. One test file at a time runs here.

## Review Focus

1. A rate written every frame for minutes, under an owner: the list stays bounded, and old origins stay put.
2. A seek back to a frame where the owner had run back over a change: the voice is on the stint it was on then.
3. Two writes in one frame, or on a paused mix: one mix time and one owner time, and the last one wins.
4. A ramp that turns while a change is still ahead of it: the turn must not hide that change.
5. A store written by 2.0.0 with `earlier` and `later` in its controls: it loads, and seeks back as it did.

---

> **Built otherwise in tasks 1 and 2:** a stint has no `to`; `turned` lists the changes still ahead again after a ramp's turn, so
> `nextBelow` walks what stands from the newest. The controls count is `given`. Reading old controls is `stintsGiven` in
> `src/engine/time/old-clocks.ts`.

### Task 1: The list, beside the four fields

**Files:**
- Create: `src/engine/time/stints.ts`, `test/engine/time/stints.test.ts`
- Modify: `src/engine/voice/voice.ts` (field, `note`, `take`, `copy`), `src/engine/voice/handle.ts`,
  `src/engine/time/spans.ts`, `src/engine/time/place.ts`, `src/engine/mix/move.ts` (`turn`, `wake`, `backwards`),
  `src/engine/time/transport/doze.ts`, `src/engine/mix/hosts.ts` (`prepareClock`), `src/engine/history/census.ts`

**Interfaces, produced:**

```ts
export interface Stint extends Clock {
  /** Where it applies in local time: from here, up to `to` where a turn was made short of a change ahead. */
  readonly from: number;
  readonly to?: number;
  /** Mix time it was written. */
  readonly since: number;
  /** Its place among all the voice's stints, those let go included. */
  readonly n: number;
  readonly rebuilds: number;
  /** Whether a seek put the voice on it. */
  readonly sought: boolean;
  /** Set by trimming alone: where it stopped applying, and the elapsed time past which it no longer answers. */
  readonly until?: number;
  readonly cut?: number;
  readonly skipped: boolean;
  readonly rateWritten: boolean;
  readonly pendingSeek: boolean;
  readonly pendingKeep: boolean;
}
/** The voice's clock as fields hold it, taken before a write. */
export function standing(voice): Standing;
/** Adds the clock a voice was just put on, and `was` first where it has no list. */
export function entered(voice, was: Standing, from: number, now: number, sought: boolean, to?: number): void;
/** The stint in force at local time `t`, of those written by mix time `by`. */
export function inForce(stints: readonly Stint[], t: number, by?: number): Stint;
/** The list when it held `count` stints. */
export function stintsAt(stints: Stint[], count: number): Stint[] | null;
```

The voice gains `stints: Stint[] | null` and `stint: number`, the `n` it runs on. `Controls` gains `stints` (the count) and
`stint`. The first stint applies from `-Infinity`.

- [x] **Step 1:** Test `inForce` on lists made by hand: the newest covering `t` wins; a write behind two others hides both; a
  stint with `to` doesn't hide the change past it; `by` leaves out later writes; before the first, the first answers; of two
  with one `from`, the last wins.
- [x] **Step 2:** Run `npx vitest run test/engine/time/stints.test.ts`. Expected: FAIL, no such module.
- [x] **Step 3:** Write `stints.ts`, and run it again. Expected: PASS.
- [x] **Step 4:** Call `entered` at every write: a handle's rate, ramp, and seek; a fit's skip and rate; a turn, with `to` the
  next standing change. Where a clock is set outright (`startAt`, a fit placing a waiting child), the list goes to null.
  A wake moves the last stint's `anchorNow`, `from`, and `since`.
- [x] **Step 5:** In `test/hardening/crossings.test.ts`, after every frame of each chain, check for every voice that the
  stint in force at its owner's time has the anchor, rate, and ramp its fields have; and the same after a seek back to each of
  ten frames. Run it. Expected: PASS.
- [x] **Step 6:** Commit.

### Task 2: `earlier` and `later` go

**Files:**
- Modify: `src/engine/time/span-clock.ts`, `origin.ts` (`clockAt`), `map.ts`, `spans.ts`, `src/engine/marks/course.ts`,
  `src/engine/mix/{hosts,move}.ts`, `src/engine/voice/{voice,handle}.ts`, `src/engine/voice/gone/revive.ts`,
  `test/span.test.ts`, `test/stress-findings.test.ts`, `test/engine/time/owner.test.ts`, `test/hardening/fuzz/chains.ts`

**Interfaces:**
- Consumes: `inForce`, `standing`, `entered`.
- Produces: `unfit` moves a child to `inForce` at its owner's time and keeps its name and signature; `standingOn(voice,
  visit)` visits the stints that stand, in order of `from`; `fromEarlier(stored): Stint[]` in `revive.ts` reads old controls.

- [x] **Step 1:** Save a store from 2.0.0 as `test/fixtures/store-2.0.0.json`: an owner run back over a child's rate write, then
  forward, with history. Test that it loads and reads the same poses at five earlier times. Expected: PASS, today.
- [x] **Step 2:** Move each reader, then delete both fields, `Earlier`, `replacing`, and `take` in `span-clock.ts`.
  A stored entry with no mix time gets `since: -Infinity`, so its order alone decides.
- [x] **Step 3:** Run the files above one at a time, and the store test. Expected: PASS.
- [x] **Step 4:** Send `same-all.sh` (base `7fd6a2f26`) and the gate to the fleet. Expected: no bits differ, every stage 0.
- [x] **Step 5:** Commit.

### Task 3: One search

> **Built otherwise:** the search is `search` in `map.ts`, with no `visit`. It keeps the first or last crossing, and
> narrows a window of mix times as it climbs the owners. `rebuiltAt`, a logged field, starts the `rebuilt` scope.
> `endReached` replaced `keptEnd`.

**Files:**
- Modify: `src/engine/time/map.ts`, `test/hardening/{crossings,back}.test.ts`, `docs/TODO.md`, `CHANGELOG.md`

**Interfaces:**
- Produces: `crossings(voice, elapsed, scope, visit)`, as the spec has it, with `stints: 'all' | 'rebuilt'`. A crossing on a
  stint counts where that stint is `inForce` at that mix time, which is the one test for every scope.

- [x] **Step 1:** Write `crossings` over the list, and run it in `crossings.test.ts` beside each query, counting its own wrong
  answers against the log. Expected: fewer than the query's in every row of `KNOWN`, and none in a chain the query gets right.
- [x] **Step 2:** Move `crossing`, then `lastRunBack`, `originOf`, and `keptEnd`, a commit each. `datedOn(stint, elapsed)`
  keeps the answer for a clock entered already past the time. Delete `crossed`, `backFrom`, `enteredAt`, `ranOn`,
  `found`, and the bisection as their last callers go.
- [x] **Step 3:** After each, take the seeds and counts it fixes off the lists, with a changelog line for what a host sees.
  Send `same-all.sh`: for each scene that differs, replay it against the plain log. Expected: the new answer is the
  log's. Any that isn't is a bug in this step.
- [x] **Step 4:** Look again at `back` seeds 1696, 3784, and 1031, which a crossing dated before its clock was written causes.
  Expected: off the list. If not, record why in `docs/TODO.md`.

### Task 4: `clocks` and `originPrefix` go

> **Built otherwise:** a stint has no `until` or `cut`. A run of stints let go of becomes one straight stint, so the list has
> no gaps. Old stores are read by `stintsGiven` and `stintsLeft` in `src/engine/time/old-clocks.ts`, not in `revive.ts`.

**Files:**
- Modify: `src/engine/time/{origin,trim,map,stints,span-clock}.ts`, `src/engine/marks/{course,marks,timing}.ts`,
  `src/engine/time/transport/{book,book-items}.ts`, `src/engine/voice/voice.ts`, `src/engine/voice/gone/revive.ts`,
  `src/engine/history/census.ts`, `test/engine/time/{origin,trim}.test.ts`, `test/hardening/trim.test.ts`

**Interfaces:**
- Produces: `trimmed(voice, stints, count): Stint[]`, its rules unchanged; `fromPast(clocks, originPrefix, log): Stint[]` in
  `revive.ts`, dating each from the control written as it was left.

- [x] **Step 1:** Test Review Focus 1: an owned voice with its rate written every frame for 20,000 frames keeps under
  `3 * MOST` stints, and its first subject's origin doesn't move. Expected: PASS today, and after.
- [x] **Step 2:** Move the readers and trimming to the list. Delete `Past`, `leave`, `listed`, `leftBack`, `pastAt`,
  `leftCount`, `fresh`, `landed`, `leftAt`, and `soughtAt`.
- [x] **Step 3:** Add to `test/owners.test.ts`: only `stints.ts`, `trim.ts`, and `revive.ts` build a stint. Check that it fails
  with one built in `handle.ts`.
- [x] **Step 4:** Gate and `same-all.sh` on the fleet, against task 3's last commit. Expected: no bits differ. Commit.

### Task 5: What it cost, and landing

- [x] **Step 1:** `bench/ab.sh 7fd6a2f26 <head>` on the fleet, on the rows that start voices, step them, and play them under
  owners, and one that writes a rate every frame. Expected: none significantly slower. Record it in `bench/README.md`.
- [x] **Step 2:** One fresh reviewer reads the whole branch. Fix what holds.
- [x] **Step 3:** Update `docs/TODO.md` (close the entry, file step 4), the spec's status, and `HANDOFF.md`. Merge `main` in, gate
  that commit, and fast-forward.
