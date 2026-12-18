# One Time Map Implementation Plan (steps 1 and 2)

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.
> Steps use checkbox (`- [x]`) syntax for tracking.

**Goal:** One module, `src/engine/time/map.ts`, holds every inverse of a voice's clock, checked against a search that
knows nothing of how clocks are kept.

**Architecture:** First two hardening tests: a plain search over logged readings, and the 22 fuzz scenes that fail today.
Then each walk becomes a pick over one generator of crossings, one walk at a time, over the four fields as they stand.

**Tech Stack:** TypeScript, Vitest, `bench/same.sh`, `bench/ab.sh`, the onto fleet.

**Spec:** `docs/superpowers/specs/2026-12-17-one-time-map-design.md`. This plan covers its steps 1 and 2 (approach B).
Step 3 gets its own plan once step 2's speed is known, because that result decides whether step 3 is built.

## Global Constraints

- No change to what a frame, seek, or projection shows: `bench/same.sh` agrees to the bit with the starting commit,
  plain and with `SAME_OWNS`, `SAME_SEEK`, `SAME_WAIT`, and `SAME_RATE`, each alone and all together.
- No change to the public API. A store written before this still loads.
- No array and no closure made per subject in the query. A voice with no owner and no past clocks goes straight to
  `timeWith`.
- A step significantly slower in `bench/ab.sh` doesn't land.
- A wrong answer found on the way is kept in the port, then fixed in its own commit with a test and a changelog line.
- Suites, `same.sh`, and `ab.sh` run on the fleet. One test file at a time runs here.

## Review Focus

1. An owner paused at exactly the time asked about: many mix times read it. Each pick keeps the one today's walk gives.
2. A remap plateau under a reversed owner: the edge met first depends on the product of every direction above.
3. A seek that jumps the time asked about, both with `keep` and without: no clock ever read it.
4. A clock that never reads it: `endReached` answers NaN and the others Infinity, and `endFor` tells them apart.
5. A time before a forward clock's anchor: `nextReach` still extrapolates back, for `place.ts`, `fade.ts`, and
   `departed.ts`.

Tasks 1 and 3 hold the tests for these; task 3 has one named test for each.

---

### Task 1: The plain search

**Files:**
- Create: `test/hardening/fuzz/chains.ts`, `test/hardening/crossings.test.ts`

**Interfaces:**
- Produces: `chain(seed: number): Chain`, random calls on up to three owners and one voice, with `log: Log`, what the voice read
  before and after each frame's calls, and `lost`, what happened in it that today's walks lose sight of; `crossings(log, e, way):
  Crossed[]`, each `{ lo, hi, jumped }`, found by scanning the log alone.

- [x] **Step 1:** Write the log and the scan. Rates are from -2, -1, -0.5, 0, 0.5, 1, and 2; ramps go through 0; remaps have
  plateaus and steps; seeks come with and without `keep`. Frames are 1 ms apart.
- [x] **Step 2:** Test the scan on a log made by hand: one forward crossing, one backward, one jump, one plateau, none.
- [x] **Step 3:** Compare, for each chain and each of several `e`: `crossing(v, e, -Infinity, now, ±1, true)` with
  `lastCrossing`; `ownedRunBack` with the last backward crossing in its window; and `mixTime`/`timeAt` with the first crossing
  once the chain plays on untouched. An answer passes within one frame of the bracket. `e` within a frame's travel of a turn is
  skipped, as the log can't see a crossing there and back.
- [x] **Step 4:** Run `BLITS_HARDENING=1 npx vitest run test/hardening/crossings.test.ts`. Expected: PASS, with what disagrees
  today recorded exactly. About a fifth of chains do, too many to list, so a chain where something a walk is known to lose
  happened is counted by what it was, and any other is listed by seed.
- [x] **Step 5:** File each distinct disagreement in `docs/TODO.md`, with its seed, and commit.

### Task 2: The scenes that fail today

**Files:**
- Create: `test/hardening/fuzz/back.ts` (from `repros-4/fuzz.mjs`: `plan`, `play`, and the `back` and `project` checks),
  `test/hardening/back.test.ts`
- Modify: `docs/TODO.md` (the entry points at the test)

**Interfaces:**
- Produces: `check(seed: number, kind: 'back' | 'project'): string | null`, the reason a scene fails.

- [x] **Step 1:** Write the test: over seeds 1 to 4,000 (`BLITS_BACK_SEEDS` sweeps wider), the failing seeds equal these lists.

```ts
const KNOWN = {
  back: [82, 93, 166, 248, 879, 985, 1031, 1243, 1696, 1790, 3148, 3524, 3784],
  project: [166, 248, 394, 608, 2410, 2971, 3165, 3328, 3597],
};
```

- [x] **Step 2:** Run it on the fleet. Expected: PASS. A scene the engine refuses ("a span places the voices it holds") is not a
  failure.
- [x] **Step 3:** Take seed 82 out of the list and run: expected FAIL, naming 82. Put it back, and commit.

### Task 3: `map.ts`, one walk at a time

**Files:**
- Create: `src/engine/time/map.ts`, `test/time-map.test.ts`
- Modify: `src/engine/time/origin.ts`, `end-clock.ts`, `owner.ts`, `trim.ts`, `span-plan.ts`, `place.ts`,
  `src/engine/voice/voice.ts`, `src/engine/marks/{course,marks,arcs,timing}.ts`, `src/engine/mix/turn-exit.ts`,
  `src/engine/time/transport/book.ts`, `src/engine/fold/contribution.ts`

**Interfaces:**
- Produces, each taking the voice first and answering as the walk it replaces does. Names that already say what they answer stay:
  `mixTime`, `nextReach` (`timeAt`, `reaches`), `crossing` (with `forwardOrigin`, one search for both), `lastRunBack`
  (`ownedRunBack`, `pastRunBack`, `ranBackOn`), `originOf`, `firstUnder`, and `endReached` (`endFor`, `keptEnd`, `endOrigin`).
  `startedAt` and its cache move to `started.ts`.

- [x] **Step 1:** Write the five Review Focus tests in `test/time-map.test.ts` through the public API, and run them against
  today's walks. Expected: PASS; they record today's answers.
- [x] **Step 2:** For each pick, in the order above: add it, compare it with the old walk inside `crossings.test.ts`, move the
  callers, delete the walk, run the two test files, and commit. Five commits.
- [x] **Step 3:** After each commit, send `bench/same.sh` and the gate to the fleet. Expected: no bits differ, and every stage
  exits 0.

### Task 4: The rule, and the cost

**Files:**
- Modify: `test/owners.test.ts`, `bench/README.md`, `CHANGELOG.md`, `docs/TODO.md`, `HANDOFF.md`

- [x] **Step 1:** Add the test "only the time map inverts a clock": the modules under `src/` that name `timeWith`, `backWith`,
  `crossingWith`, or `ownTimeFor` are exactly `clock.ts`, `map.ts`, `remap.ts` (where `ownTimeFor` is defined), and those in
  `time/transport/`. Check that it fails with a call put in `place.ts`.
- [x] **Step 2:** Run `bench/ab.sh` on the fleet against the starting commit, on the rows that start voices, step them, and play
  them under owners. Expected: none significantly slower. Record it in `bench/README.md`.
- [x] **Step 3:** Review the whole branch with a fresh reviewer, fix what holds, merge `main` in, gate, and fast-forward.
