# One time map per voice

**Status: approved by Mike, 2026-12-17.** The plan for steps 1 and 2 is
`docs/superpowers/plans/2026-12-17-one-time-map.md`, and for step 3
`docs/superpowers/plans/2026-12-17-one-clock-list.md`. All four steps are built.

For whoever plans and builds this in `src/engine/time`. Answers: what replaces the separate ways the engine turns
an elapsed time back into a mix time, what order to build it in, and what would stop it landing.

## The problem

A voice's clock says what it reads at a mix time. Much of the engine asks the reverse: when did this subject
start, when did the voice reach its end, when does this mark fall. With a rate change, a ramp through 0, a seek,
or an owner running back, that question has several answers, and the caller has to say which it wants.

Today each caller's answer has its own walk up the owners:

| Walk | Asks for | Clocks it looks at |
|---|---|---|
| `origin`, `localOrigin`, `readingIn` | the first crossing since the records were rebuilt | `originPrefix`, `clocks`, the current one |
| `forwardOrigin` | the same, where an even number of clocks run back | the same, walked again |
| `crossing` | the last crossing one way within a window | `later`, current, `earlier` if owned, else `clocks`, `originPrefix` |
| `ownedRunBack` | the last backward crossing, by bisection where `crossing` finds none | as `crossing` |
| `pastRunBack`, `ranBackOn` | the last backward crossing, for a voice with no owner | `clocks` since the last seek, the current one |
| `keptEnd` | where a frozen end was reached, jumps included | `clocks`, `originPrefix` |
| `mixTime` | the next crossing by the controls now | the current one |

`heading` is one more walk, for direction alone. Ten modules outside `clock.ts` call its inverses (`timeWith`,
`backWith`, `crossingWith`) directly.

The read of 2026-12-17 put 83 defects on this. All but one of the 70 engine defects a narrower filter finds are
fixed, each in the walk where it was seen: `mixTime` alone was fixed for a remap plateau, then for a plateau on a
ramp, then for a plateau under a reversed owner.

It isn't all fixed. Of 4,000 random scenes, 13 replay differently after a seek back and 9 read differently under
`project` (`docs/TODO.md`, with the seeds). Two of them, 1696 and 3784, trace to a likely fault in `ownedRunBack`; most
of the rest aren't traced, and may have causes outside this code.

**Why there are so many walks.** A voice keeps its other clocks in two forms that answer different questions:

- `earlier` and `later` are what **stands**: which clock the voice runs on at each owner time. A rate write after
  the owner has run back throws `later` away, though the voice did run on it.
- `clocks` and `originPrefix` are what **ran**, in order. They are kept in owner time, so once an owner seeks or
  turns they can't say when. `soughtAt`, `leftAt`, `landed`, and `cut` were added one at a time to say it.

Neither form is enough alone, so each walk picks one and patches over what it lacks.

## Goals

- One list of clocks per voice, each entry saying where it applies and when it was in force.
- One query gives every crossing of an elapsed time, in mix-time order, through every owner. Callers pick from it.
- A test fails when a module outside the map inverts a clock or a remap itself.

## Non-goals

- Any change to what a frame, seek, or projection shows. `bench/same.sh` must agree to the bit.
- The forward read. `elapsedAt` and the fields lanes read (`anchorNow`, `rate`, `ramp`) stay as they are.
- The public API. A store written before this must still load.

## Approaches

| Approach | For | Against |
|---|---|---|
| **A. One list, stamped with when each clock was in force (recommended)** | Holds both what stands and what ran, so one walk serves every caller | Replaces four fields that stores, trimming, and the census all know |
| B. One query over today's fields | Much smaller. Ends the six walks | Leaves the two forms, and the marks patched onto them, behind one door |
| C. Record each voice's path in mix time | Crossings need no owner walk | Every change to an owner adds an entry to every descendant |

B is the first half of A, and lands on its own. If A's second half fails its benchmark, B is what stays.

## Design

### The map

```ts
/** A clock a voice ran on, or will. */
interface Stint extends Clock {
  /** Where it applies, in the voice's local time: its owner's clock, or mix time with no owner. */
  readonly from: number;
  readonly to: number;
  /** When it was in force, in mix time. `till` is Infinity while it stands. */
  readonly since: number;
  readonly till: number;
  /** The voice's `rebuilds` then: a rebuilt record counts only its own stints. */
  readonly rebuilds: number;
  /** What put the voice on it: its cue, a rate change, a seek, or its owner's seek. */
  readonly by: 'cue' | 'rate' | 'seek' | 'owner';
  /** The frame's `seq` at `since` and at `till`: a paused mix plays many frames at one mix time. */
  readonly sinceSeq: number;
  readonly tillSeq: number;
}
```

- **What stands** is the stints whose `till` is Infinity, and replaces `earlier` and `later`.
- **What ran** is all of them, and replaces `clocks` and `originPrefix`. `leftAt` and `soughtAt` become `till`.
- The current clock stays in the voice's own fields, where lanes read it. A voice never retimed has no list.
- Trimming keeps its rules and limits (`docs/decisions.md`, 2026-12-16). A trimmed stint still stores `cut`, because the
  neighbor that would give it is gone.

**Changed in planning step 3** (2026-12-17): `till`, `tillSeq`, and `sinceSeq` aren't stored. The list only grows, and the stint
in force is the newest one written by then that covers the owner's time. So a write edits no older stint, an owner running
back only picks another, and a seek back shortens the list to its count then. `to` is stored only for a ramp's turn made
short of a change ahead. The plan is `docs/superpowers/plans/2026-12-17-one-clock-list.md`.

`Stint`, because `marks/course.ts` already has a `Leg`: a straight or curved piece of a clock's course.

### The query

`src/engine/time/map.ts` is the only module that inverts:

```ts
/** Visits each time `voice` reads `elapsed`, in mix-time order, or latest first. Stops when `visit` returns true. */
function crossings(voice, elapsed, scope: Scope, visit: (at: number, way: 1 | -1 | 0, jumped: boolean) => boolean): void;

interface Scope {
  /** Mix times to look between. */
  readonly after: number;
  readonly by: number;
  /** Every stint, or only those since the records were rebuilt. */
  readonly stints: 'all' | 'rebuilt';
  readonly latestFirst: boolean;
}
```

It splits each stint where its ramp turns, so each piece runs one way. It inverts the piece with today's
`crossingWith`, and passes the result up as a question to the owner. Three things the walks handle separately
become part of the answer:

- **Direction** is the product of the pieces' ways, so two reversals need no case of their own.
- **A remap plateau** gives the edge that product reaches first.
- **A jump** past `elapsed`, by a seek or a stepped remap, is a crossing at the jump, with `jumped` set. This
  replaces the bisection in `ownedRunBack`.

**The walks don't share a scope today**, so step 2 has to carry each one's own, and only step 3 can merge them:

- `origin` skips clocks by `rebuilds`, by `cut`, and by the span its owners' seeks leave; `forwardOrigin` skips by the
  first two alone.
- `crossing`, for an owned voice, reads `later`, the current clock, and `earlier`, never `clocks`. With `historical` it
  takes every rebuild's.
- `leave` doesn't record a clock it judges no origin can be found on, so `clocks` is not all that ran.

Merging the lists in step 3 can add crossings no walk sees today. That is where to expect the bits to differ.

**`nextReach` is not "the first crossing after now".** `mixTime` runs a forward clock back before its anchor, and
`place.ts`, `fade.ts`, and `departed.ts` call it with past times. It keeps that. `endReached` keeps answering NaN where there
is no end, and the others Infinity, since `endFor` tells the two apart.

One answer is not a crossing. A clock entered by a seek already past `elapsed` is dated where that clock would
have read it, before the seek. That stays a function of its own, `datedOn(stint, elapsed)`, named for what it does.

The walks become picks, a few lines each, in `map.ts`: `firstReached`, `lastReached`, `lastRunBack`, `endReached`,
and `nextReach`. `heading` reads the pieces' ways at `now`.

### What keeps it this way

`test/owners.test.ts` gains a rule: only `clock.ts`, `map.ts`, and `remap.ts` may name `timeWith`, `backWith`,
`crossingWith`, or `ownTimeFor`. `time/transport/` was let off it until step 4 landed.

## Testing

- **Against a plain search.** A hardening test builds random chains up to three owners deep, with rates of either
  sign and 0, ramps through 0, remaps with plateaus and steps, and seeks with and without `keep`. It logs what
  each clock read while the mix played, finds crossings in that log by scanning, and compares. It knows nothing of stints.
- **Against the scenes that fail now.** The 22 seeds move from the batch folder into `test/hardening/` in step 1, listed as
  known failures. The list is exact: a seed that starts failing fails the test, and so does one that stops, so each fix
  takes its seed off the list.
- **Against today.** While a walk is being replaced, the same scenes run the old one and the new pick side by side.
- **Bits.** `bench/same.sh` against the starting commit, plain and with `SAME_OWNS`, `SAME_SEEK`, `SAME_WAIT`, and
  `SAME_RATE`, each alone and all together.
- **A wrong answer found on the way is kept in the port,** then fixed in a commit of its own with a test and a
  changelog line. Otherwise nobody can tell a fix from a slip.

The 22 scenes are the one place a result may differ from today's. Through step 2 they stay expected failures, since a step
that only moves code shouldn't fix them by accident: one that passes is looked at before it comes off the list. From then
on each is fixed in a commit of its own, as any other wrong answer is.

## Speed

Origins are asked for when a subject is first met, and a frozen stateful voice's end while it steps. So:

- A voice with no owner and no list goes straight to `timeWith`, as now.
- The query makes no array, and no closure per subject.
- Run `bench/ab.sh` after steps 2 and 3, on the rows that start voices, step them, and play them under owners. A step that
  is significantly slower doesn't land.

## Building it

Each step lands alone.

1. The plain search and its random chains, run against today's walks, and the 22 failing scenes as a test. Anything the
   search finds is filed.
2. `map.ts` over today's four fields. Move the callers one walk at a time, deleting each walk as its last caller goes,
   then add the rule to `test/owners.test.ts`. This is approach B.
3. The one list in place of the four fields: `leave`, `replacing`, `unfit`, trimming, the census, and reading older
   stores.
4. `Pace` and `drive` in `time/transport/`, whose log of host-time clocks is the same list with no owner.

   **Changed in building it** (2026-12-18): the inverses moved to `map.ts`, but `Pace` keeps a list of its own. Of a
   stint's fields it needs only the clock and its frame, and it lets clocks go by how far back history or a listed
   mark reads, where a voice joins its oldest. Its log never runs back where history is kept, since a drive does that.

The TODO entry closes after step 3. Step 4 covers a smaller cluster of the same fault, about ten defects by the filter.
