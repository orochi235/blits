## A hold reports that it can step before the first sync when asked for zero milliseconds
- where: src/types/watch.ts:342 (Hold.canStep)
- scenario: Hold a newly created mix before its first sync and ask `canStep?.(0)`. It returns true because zero is accepted as a no-op before the unsynced guard. The declaration says callers get false before the first sync, so a debugger using that answer to check readiness gets the wrong signal.
- evidence: read
- severity: low
- fix: —
- size: line
- cause: the readiness contract omits the zero-step exception
- confidence: sure

## A query restricted to subjects the voice never reaches still reports passes for other subjects
- where: src/types/timing.ts:11 (TimingOptions.subjects)
- scenario: Cue a 400 ms voice naming subject 1 and query `timing(handle, { subjects: [2] })`. The query correctly reports no subject timings and no showing, but `plays` is the interval for the voice's own subjects. The explicit subject filter is documented to constrain `plays` and `elapsed` too.
- evidence: read
- severity: medium
- fix: src/engine/marks/timing.ts
- size: function
- cause: an explicitly empty match falls through to the aggregate pass calculation
- confidence: sure

## A store following the load contract drops frames required for stateful catch-up
- where: src/types/history.ts:59 (HistoryStore.load)
- scenario: Use the variable-step stateful patch and uneven frame sequence from the late-subject case in `test/catchup.test.ts`, with `catchUp: 'frames'`, a store, and a short memory window. Keep the target subject unread and continue syncing until the frames through mix time 160 have paged out. Prepare 160 and project the subject there. The documented filter keeps the frame at 160 and later ones, omitting the intervening frames before 160. The projection has no saved state for that subject and cannot replay those steps, so it does not give the pose the same late read gave with those frames retained.
- evidence: read
- severity: medium
- fix: —
- size: design
- cause: the archive query treats a frame sequence as a latest-value stream
- confidence: sure

## Watched pose types promise symbol fields that the snapshot drops
- where: src/types/watch.ts:221 (Cloned)
- scenario: Use a channel value like the plain record `{ x: 1, [tag]: 2 }` in `test/engine/mix/debug/clone.test.ts`. A watcher can read its cloned symbol field as a number, but the frame goes through `copyPose`, which drops that field and returns undefined. The declaration and the repository's copy decision both promise the field.
- evidence: read
- severity: low
- fix: src/engine/mix/debug/clone.ts, test/engine/mix/debug/clone.test.ts
- size: line
- cause: the watcher uses a copy mode that omits symbol keys
- confidence: sure

## Watched pose copies can change when the host writes shared bytes
- where: src/types/watch.ts:206 (Probed.pose)
- scenario: Put a shared-buffer-backed view like the nested bytes in `test/engine/mix/debug/clone.test.ts` in a probed pose. Change the bytes through the pose returned to the host before the next sync delivers the frame. The delivered snapshot reads the changed bytes, although the declaration promises a copy that later writes to the pose do not reach.
- evidence: read
- severity: low
- fix: —
- size: line
- cause: debugger snapshots retain shared backing memory
- confidence: sure

## Files read

src/types/history.ts
src/types/timing.ts
src/types/transport.ts
src/types/watch.ts

<!-- done: 5 findings, files read: 4 -->
