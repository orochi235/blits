# One time map per voice

**Status: proposed, 2026-12-17. Needs Mike's approval.**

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
| `keptEnd` | where a frozen end was reached, jumps included | `clocks`, `originPrefix` |
| `mixTime` | the next crossing by the controls now | the current one |

`heading` is a seventh walk, for direction alone. Ten modules outside `clock.ts` call its inverses (`timeWith`,
`backWith`, `crossingWith`) directly.

The read of 2026-12-17 put 83 defects on this. All but one of the 70 engine defects a narrower filter finds are
fixed, each in the walk where it was seen: `mixTime` alone was fixed for a remap plateau, then for a plateau on a
ramp, then for a plateau under a reversed owner. So little here is known to be broken. The case is the next one.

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
interface Leg extends Clock {
  /** Where it applies, in the voice's local time: its owner's clock, or mix time with no owner. */
  readonly from: number;
  readonly to: number;
  /** When it was in force, in mix time. `till` is Infinity while it stands. */
  readonly since: number;
  readonly till: number;
  /** The voice's `rebuilds` then: a rebuilt record counts only its own legs. */
  readonly rebuilds: number;
  /** What put the voice on it: its cue, a rate change, a seek, or its owner's seek. */
  readonly by: 'cue' | 'rate' | 'seek' | 'owner';
}
```

- **What stands** is the legs whose `till` is Infinity, and replaces `earlier` and `later`.
- **What ran** is all of them, and replaces `clocks` and `originPrefix`. `leftAt` and `soughtAt` become `till`.
- `since` and `till` carry the frame's `seq` beside the mix time, since a paused mix plays many frames at one time.
- The current clock stays in the voice's own fields, where lanes read it. A voice never retimed has no list.
- Trimming keeps its rules and limits (`docs/decisions.md`, 2026-12-16). A trimmed leg still stores `cut`, because the
  neighbor that would give it is gone.

### The query

`src/engine/time/map.ts` is the only module that inverts:

```ts
/** Visits each time `voice` reads `elapsed`, in mix-time order, or latest first. Stops when `visit` returns true. */
function crossings(voice, elapsed, scope: Scope, visit: (at: number, way: 1 | -1 | 0, jumped: boolean) => boolean): void;

interface Scope {
  /** Mix times to look between. */
  readonly after: number;
  readonly by: number;
  /** Every leg, or only those since the records were rebuilt. */
  readonly legs: 'all' | 'rebuilt';
  readonly latestFirst: boolean;
}
```

It splits each leg where its ramp turns, so each piece runs one way. It inverts the piece with today's
`crossingWith`, and passes the result up as a question to the owner. Three things the walks handle separately
become part of the answer:

- **Direction** is the product of the pieces' ways, so two reversals need no case of their own.
- **A remap plateau** gives the edge that product reaches first.
- **A jump** past `elapsed`, by a seek or a stepped remap, is a crossing at the jump, with `jumped` set. This
  replaces the bisection in `ownedRunBack`.

One answer is not a crossing. A clock entered by a seek already past `elapsed` is dated where that clock would
have read it, before the seek. That stays a function of its own, `datedOn(leg, elapsed)`, named for what it does.

The walks become picks, a few lines each, in `map.ts`: `firstReached`, `lastReached`, `lastRunBack`, `endReached`,
and `nextReach`. `heading` reads the pieces' ways at `now`.

### What keeps it this way

`test/owners.test.ts` gains a rule: only `clock.ts`, `map.ts`, and `time/transport/` may name `timeWith`, `backWith`,
`crossingWith`, or `ownTimeFor`. Once step 4 lands, `time/transport/` comes off that list.

## Testing

- **Against a plain search.** A hardening test builds random chains up to three owners deep, with rates of either
  sign and 0, ramps through 0, remaps with plateaus and steps, and seeks with and without `keep`. It logs what
  each clock read while the mix played, finds crossings in that log by scanning, and compares. It knows nothing of legs.
- **Against today.** While a walk is being replaced, the same scenes run the old one and the new pick side by side.
- **Bits.** `bench/same.sh` against the starting commit, plain and with `SAME_OWNS`, `SAME_SEEK`, `SAME_WAIT`, and
  `SAME_RATE`, each alone and all together.
- **A wrong answer found on the way is kept in the port,** then fixed in a commit of its own with a test and a
  changelog line. Otherwise nobody can tell a fix from a slip.

## Speed

Origins are asked for when a subject is first met, and a frozen stateful voice's end while it steps. So:

- A voice with no owner and no list goes straight to `timeWith`, as now.
- The query makes no array, and no closure per subject.
- Run `bench/ab.sh` after steps 2 and 3, on the rows that start voices, step them, and play them under owners. A step that
  is significantly slower doesn't land.

## Building it

Each step lands alone.

1. The plain search and its random chains, run against today's walks. Anything it finds is filed.
2. `map.ts` over today's four fields. Move the callers one walk at a time, deleting each walk as its last caller goes,
   then add the rule to `test/owners.test.ts`. This is approach B.
3. The one list in place of the four fields: `leave`, `replacing`, `unfit`, trimming, the census, and reading older
   stores.
4. `Pace` and `drive` in `time/transport/`, whose log of host-time clocks is the same list with no owner.

The TODO entry closes after step 3. Step 4 covers a smaller cluster of the same fault, about ten defects by the filter.
