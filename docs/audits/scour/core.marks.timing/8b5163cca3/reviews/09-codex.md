## Releasing an arc leaves marks cached past its new end for nested voices
- where: src/engine/marks/marked.ts:77 (MarkIndex.touch)
- scenario: Cue an open arc, give it a nested owner with `mix.owns({ owner: arc })`, and cue a 1000 ms voice under that owner. Sync at 0 and 100, and query marks to warm the index. Release the arc at 100 with no blend lead and a 100 ms exit. The leaf's end should move from 1000 to 200 because the arc limits it through the intervening owner. The release touches the arc, but this path soils only its direct children, so the indexed query still dates the leaf's end at 1000.
- evidence: read
- severity: medium
- fix: src/engine/marks/arcs.ts
- size: function
- cause: arc hold invalidation stops at immediate children
- confidence: sure

## An owner's own scheduled fade cuts its reported uncut playing stretch
- where: src/engine/marks/timing.ts:240 (work)
- scenario: An owner starting at 0 holds a 400 ms child. Schedule the owner's fade at 100 over 50 ms and ask for its timing before the fade begins. Both `plays.to` and `shows.to` come back as 150. The timing contract says `plays` is the stretch before fade cuts, so the owner's `plays.to` should be 400 while `shows.to` is 150. The `true` passed to `markOf` bypasses limits imposed by ancestors but leaves the queried owner's own fade in its end mark.
- evidence: read
- severity: medium
- fix: src/engine/marks/marks.ts
- size: function
- cause: owner playing stretch uses a fade-limited end mark
- confidence: sure

## A reverse transport drive gives a pending child a start the clock cannot reach
- where: src/engine/marks/timing.ts:95 (work)
- scenario: On a mix with history and a tape, start an owner at 0 with a child scheduled for owner time 300. Sync through 100 and set the mix rate to -1. Query the pending child's timing while the drive is running back. `paceAt` sees the negative drive rate, but `hostOf` converts 300 against the original forward pace and yields a finite start and visible stretch. The owner cannot get to 300 while that drive runs back and then holds at its floor, so the child should be waiting.
- evidence: read
- severity: medium
- size: function
- cause: timing dates future mix times on the pre-drive pace
- confidence: sure

## Default timing extends an unnamed voice's shown stretch past a departed subject's fade
- where: src/engine/marks/timing.ts:244 (work)
- scenario: Cue a 400 ms voice without a subject list, stagger subjects 0 and 1 by 0 and 200 ms, and probe both during playback. At 250 ms fade subject 1 out over 50 ms. The default timing still reports `shows.to` as 600 because it takes the aggregate delay bounds without consulting the subject fade. Subject 0's passes end at 400 and subject 1 stops showing at 300, so the default stretch over the subjects the voice met should end at 400. Passing `{ subjects: [0, 1] }` gives that result already.
- evidence: read
- severity: medium
- size: function
- cause: unnamed default timing bypasses per-subject cuts
- confidence: sure

## Timing reports other subjects' passes when every requested subject is excluded
- where: src/engine/marks/timing.ts:244 (work)
- scenario: Cue a 400 ms voice targeting subject 1 only, then ask `timing(handle, { subjects: [0] })`. The result correctly has state `never` and no subject rows, but its `plays` still stretches over the voice's 400 ms pass. The timing options say `plays` covers the requested subjects alone. It should be a zero-length stretch at the known start when none of them reaches the voice.
- evidence: read
- severity: medium
- size: line
- cause: an empty filtered subject list uses whole-voice delay bounds
- confidence: sure

## Files read

src/engine/marks/marked.ts
src/engine/marks/timing.ts

<!-- done: 5 findings, files read: 2 -->
