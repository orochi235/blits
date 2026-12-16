# One notice for a changed clock, one stamp for a kept result

**Status: approved by Mike, 2026-12-15.**

For whoever plans and builds this in `src/engine`. Answers: what a voice's clock change must tell the rest
of the engine, how a kept result says it is current, and what a callback that throws may leave behind.

## The problem

Two kinds of mistake keep coming back. In a random 160 engine defects labeled by hand (2026-12-15), 14 were a
kept result that nobody told of a change, and 9 were a result or a change published before the work behind it
had succeeded: 14% together, ±5 points. Nearly all are fixed, each where it was found.

**Who hears of a change depends on where it was made.** At least nine places move a voice's clock and tell others,
each with its own list: `changed` (`mix/hosts.ts`), `startAt` and the floor change (`time/place.ts`), the refit, its
waiting loop and `unbegin` (`time/spans.ts`), `unfit` (`time/span-clock.ts`), `wakeVoice` (`transport/doze.ts`), and
`turn` and `ahead` (`mix/move.ts`). Comparing four of them:

| | `changed` | `startAt` | refit | `unfit` |
|---|---|---|---|---|
| New mix frame | yes | no | yes | yes |
| Works out subjects' origins again | yes | yes | yes | yes |
| ...and its descendants' | yes | no | no | yes |
| Mark index: descendants | yes | yes | yes | **no** |
| Descendants' scores | no | no | yes | no |
| Lanes filled again | yes | through `schedule` | yes | yes |

Some gaps may be right. Nothing records which.

**A stamp is written in whatever order its author chose.** `markBounds` (`lanes/off.ts`) does it safely: it
clears `boundsAt`, guards against being entered again, does the work, then stamps. Other caches each have
their own version of that, or had to be fixed into one.

## Goals

- A clock change is announced by one function. The places that can't use it say why.
- A kept result becomes current only after its work returns, and a callback can't see it half made.
- After a callback throws, the next read gives what it would have if the callback had never thrown.

## Non-goals

- Undoing a host callback's own side effects.
- Deferring events until a change is whole, as windease plans. blits already refuses a change made inside a
  read (`docs/decisions.md`, 2026-12-08), and reentrancy is 5% of its defects against 9% of windease's.
- Finding dependencies automatically. Tracking reads costs work on every probe.

## Approaches

| Approach | For | Against |
|---|---|---|
| **A. One notice function, one small stamp class (recommended)** | Removes the choice from each call site. No cost to a read beyond the number compare there now | Someone must still call it. A review can check for one name |
| B. Revision counters on every voice field, compared on read | Nothing to call | A read compares many counters per voice, per subject |
| C. Keep the patterns, write them down | Free | It is what the comments do now |

## Design

### 1. `retimed`

New `src/engine/voice/retimed.ts`:

```ts
export function retimed<I, O>(mix: Mixer<I, O>, voice: Voice<I, O>): void;
```

It begins a new mix frame, works out origins again for the voice and its descendants, tells the mark index and the
scores of both, records the controls (`noted`), and has the lanes fill again. A voice that hasn't started is not an
exception: its records can hold an origin still ahead, which a new start moves.

`noted` stays for a change that isn't a clock's, such as a fade or a weight. Two places are exempt, and say so where
they are: `ahead`, which suspends clocks for a moment and rewrites its own log entries after, and `wakeVoice`, which
edits entries in place. Recording controls there would add history. They call `retold`, the same function without
`noted`.

`markIx.clockMoved` is then called only from this file, and a test that searches the source holds that. `reorigin` is
also called by `begin`, where no clock moves, so it isn't held to the same rule.

Settling the table comes first. For each gap, the builder writes a test that shows a stale read, or a line
saying why there can't be one. A gap that shows a stale read is a bug fixed by this change and noted in the
changelog.

### 2. `Stamp`

New `src/engine/stamp.ts`:

```ts
/** Says whether a kept result is current for `key`. Set only once the work behind it has returned. */
export class Stamp {
  private at = Number.NaN;
  private busy = false;
  is(key: number): boolean { return this.at === key; }
  /** Starts the work: not current from here. False where it is already under way, further up the stack. */
  begin(): boolean;
  /** The work returned. */
  done(key: number): void;
  /** The work threw. */
  failed(): void;
  clear(): void;
}
```

There is no `run(key, fn)`: a closure per call allocates on paths measured in bytes a frame. The caller writes
`begin`, `try`, `done`, and `failed` in the `catch`.

A `key` is one number. A result that depends on several counters gets an epoch, as `restsKey`
(`mix/signals/rests.ts`) does: one number that moves when any of them has.

Moves onto it: the lanes' `filledVersion` and `boundsAt`, and a bound's finder result (`markedIn`). The rest stay as they
are, since they hold more than current or not: `qualifiedVersion` also says whether a stale result can be repaired,
`pulledVersion` allows partial reuse, the mark index keeps a dirty list, the score indexes and `around` compare what they
read, `HeldPoses` has no work that can fail, and per-subject stamps live in typed arrays. They follow the same order:
work first, stamp after.

### 3. Calls that change the mix

The same rule for `cue`, `blend`, `arc`, `span` and handle writes: **ask the host everything first, then change
the mix.** `trialFit` (`time/span-plan.ts`) already does it for a span's fit. The builder lists every host
callback each call reaches, and moves any that runs after the first write to before it. One that can't move
gets an undo, and a test that throws from it.

## Testing

Two new fuzz operations in `test/hardening/fuzz`. Searching it today found no callback that throws and none
that reads the mix.

- **A callback that throws once.** The nth call to a patch, easing, target, stagger, weight signal, `reduce` or
  finder throws. From a read, the host catches it and reads again; from `cue` or a handle write, it makes the call again.
  From there every pose must equal a run where nothing threw. `step` is left out: it changes its state in place, and
  copying state before every step to undo that isn't worth its cost.
- **A read inside a callback.** A patch probes another subject, its own, or a projection, and ignores the
  answer. Every pose must equal a run where it doesn't.

Both run with lanes on and off. Land them first: they say which parts of this design are worth most.

## Building it

1. The two fuzz operations. Fix or pin what they find.
2. Settle the table; `retimed`.
3. `Stamp`, lanes first, benched on `tweens^`, `keys`, `glowb^`, `mixed` and `churn^` with `bench/ab.sh`.
4. Host callbacks before writes.

Steps are independent after the first. `Stamp` fields sit on objects read every probe, so if the extra load
shows, keep the plain number field and the `begin`/`done` order without the class.
