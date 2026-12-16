# The engine says when a voice shows

**Status: approved by Mike, 2026-12-15:** "build timetable now and keep it unless it benchmarks significantly slower".
The name is a working one.

For whoever plans and builds this in the engine's marks and the playground's score. Answers: what the engine
reports about a voice's passes, entry and exit, and which playground code goes once it does.

## The problem

The playground's score draws when each voice shows. The engine knows, but only says where the five marks
fall, so `apps/playground/src/blits/clip.ts` works out the rest again from the spec: direction, passes left, a
seek outside the passes, stagger, freezes inherited from a group, and owners that run backward or stand still.
It is a second copy of `Voice.shownAt`, `endsAt`, `holdsFirstAt` and the owner clock.

It is also where the playground's bugs have been. skulkr recorded 294 undismissed defects in the files that
model the engine, 83 of them in `clip.ts`, the most of any file in the repo. The registry still lists 12 of
those as open, but replaying all 12 on 2026-12-15 found each already fixed. So nothing here is broken today.
The case is that each new timing feature has to be written twice, and the second copy has been wrong often.

## Goals

- The score draws a voice's passes, entry, exit, stagger spread and freezes from what the engine reports.
- `clip.ts` keeps only drawing, editing, and a plain block for a voice that failed to compile.
- Any host can ask the same question, as an editor or a scheduler would.

## Non-goals

- Changing how the score looks or edits.
- The flow and timing views. Their defects are mostly about what can be wired to what.
- Voices whose times can't be known ahead, such as a fade at rest. They read as open.

## Approaches

| Approach | For | Against |
|---|---|---|
| **A. `mix.timetable(handle)` (recommended)** | One answer from the code that plays it. Useful outside the playground | New public API to name and keep |
| B. Read it off `mix.trace` | No new API | A trace gives poses, not passes, and reads an owned, anchored or weighted voice on a grid |
| C. Add it to `describe()` | One call | An outline is a list of what was cued, kept cheap and free of timings on purpose (`docs/schema.html`, "Describing a mix") |
| D. Share the clock functions and leave the model in the playground | Smallest | Keeps two models |

## Design

```ts
interface Mix<I, O, H> {
  /** When `voice` plays and shows, as its clock, its owners' and its anchors stand now, as `marks` would say. */
  timetable(voice: Handle<I>, opts?: TimetableOptions<I>): Timetable<I>;
}

interface TimetableOptions<I> {
  /** Work out each of these subjects' times. Default: those the voice names, else none. */
  subjects?: readonly I[];
  /** Answer as if it played this many passes. A span holding it is not fitted again. */
  loop?: number | true;
}

/** Host timestamps, as `marks` gives; Infinity where open. */
interface Stretch { readonly from: number; readonly to: number }

interface Timetable<I> {
  /** `waiting`: an anchor has no time yet. `never`: placed, but nothing shows. */
  readonly state: 'waiting' | 'never' | 'shows';
  /** Its span's fit jumped it to its end. */
  readonly skipped: boolean;
  /** Its clock's ms per host ms through every owner; negative running back, 0 held. */
  readonly rate: number;
  /** Host ms a pass lasts; undefined with no passes, or where a ramp or remap bends it. */
  readonly pass: number | undefined;
  /** All its passes, first subject's entry to last one's end, as if nothing cut them. Undefined while waiting. */
  readonly plays: Stretch | undefined;
  /** The part of `plays` its owners, anchors and fade leave. Undefined unless `state` is `shows`. */
  readonly shows: Stretch | undefined;
  /** Its own clock's reading at `plays.from`, before any stagger. */
  readonly elapsed: number;
  /** The freeze that applies, and the one its owners would give it without its own. */
  readonly freeze: Freeze | undefined;
  readonly ownersFreeze: Freeze | undefined;
  /** Each subject asked for that the voice reaches: its delay and its own passes. */
  readonly subjects: readonly (Stretch & { readonly subject: I; readonly delay: number })[];
}
```

Calls made here:

- **Two stretches.** Editing needs `plays`: a drag under a reversed owner and the right edge's snap points work on
  the uncut passes. Drawing needs `shows`. A skipped voice is drawn at its natural length, so `never` still
  carries `plays`, `pass` and `rate`.
- **A subject's stretch is its passes, not all the time it is on screen.** A subject past its passes holds its last
  frame until the voice's last subject ends (`VoiceSpec.stagger`), and a freeze holds it longer.
- **An owner, span or arc** has no passes or subjects: `pass` is undefined, `plays` is when its clock runs its
  children, and `shows` is that cut by its own owners.
- **`stagger` and `target` are asked as `trace` asks them,** through `delayAhead`, so asking never changes what the mix
  later gets. It counts as a read, so a callback that changes the mix throws.
- **`loop` is for editors,** which would otherwise compile once per snap point.
- **It throws for another mix's handle,** and answers for a voice that has left while `marks` still would.

It lives in `src/engine/marks/timetable.ts` and calls the voice's own clock methods. `timetable` is a working
name; the owner picks the real one.

## The playground

The clip is built from a timetable, the voice's marks and its handle. These go: `playOf`, `passWindow`,
`staggeredWindow`, `entryOf`, `heldReading`, `assignWindow`, `replay` and `groupHatchOf`. `enteredAt`,
`passesLeft`, `windowStopsOf` and `stopsOf` become short reads of a timetable, since `applyEdit` uses them. Hit ticks
come from `elapsed` and `rate`. Group headers take their extent from the owner's timetable.

Two cases have no timetable:

- **A voice that failed to compile** has no handle, though the rest of the mix exists. It is drawn at its authored
  start, one pass long, with its error, and can still be moved. That is a new, small `authoredClip`.
- **A score drawn with no build** goes away. The app always passes one; the tests that don't will compile first.
  `backward.test.ts` tests `playOf` directly and moves to the engine's tests.

## Testing

- **Against play.** A hardening test builds random voices: seeks in and out of their passes, rates of either sign and
  0, loops, staggers, targets, nested owners and spans, with no freeze. Sampling `project(t)` on a grid, no subject
  may show before its `from` or after the voice's `shows.to`, and each must show just inside its own stretch where
  `shows` covers it. Freezes get tests of their own.
- **The 12 scenarios** the registry calls open become playground tests.
- **Existing score tests keep their assertions,** with a build added where they had none. Any that changes is named.

## Building it

1. `timetable` and its hardening test.
2. The playground's clips, then its headers.
3. The site's reference entry, and a changelog line. It is a minor release.

Before merging, bench building and redrawing the playground's score against the code it replaces, and the engine's
own scenarios for a cost to mixes that never ask. Significantly slower on either, and it doesn't merge.
