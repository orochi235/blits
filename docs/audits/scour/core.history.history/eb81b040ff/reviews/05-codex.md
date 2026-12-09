## A failed store write permanently drops host, input, and band history
- where: src/engine/history/history.ts:113 (older)
- scenario: With a history store and changing recorded host fields, input weights, or bands, let a third sample move the history window past the second. If the store throws before saving the outgoing sample, the recording function has already removed it with `older`. Recover the store, sync again, and prepare the old time. The lost sample can never be retried, so the historical read lacks data it should recover. Frame and control paging preserve their outgoing entries when the same callback throws.
- evidence: read
- severity: medium
- size: function
- cause: destructive splice before store acknowledgment
- confidence: sure

## Pruning paused controls removes the value shown by the oldest retained frame
- where: src/engine/history/history.ts:129 (prunePaused)
- scenario: Pause a mix and change a visible voice's weight in successive paused frames after probing each frame. Once frame trimming makes a frame with only a late control write the oldest retained paused frame, make one more control change to trigger pruning. Project that oldest frame by number. Its strict cut excludes the late write, but pruning has removed the preceding paused value that the live probe showed. The projection falls back to an older value or to the late write itself.
- evidence: read
- severity: medium
- size: function
- cause: pruning seeds from the final state of the oldest frame without preserving its pre-read state
- confidence: sure

## Recording host fields breaks references shared across declared reads
- where: src/engine/history/history.ts:290 (recordHost)
- scenario: Give a patch two declared host reads, `active` and `selected`, both pointing to the same object, and have it return 1 when those fields match by identity. The live probe returns 1, but projecting that recorded frame returns 0 because each field got its own clone. A later change from shared references to two equal-looking objects can also be missed by change detection.
- evidence: read
- severity: medium
- size: function
- cause: cloning each field as a separate object graph
- confidence: sure

## Repeated syncs discard recent frame numbers while host time is unchanged
- where: src/engine/history/frames.ts:45 (Frames.push)
- scenario: Reuse one animation timestamp while importing or previewing edits, syncing between handle writes to capture each edit in its own frame. Save the frame number of the first preview, then make another 32 previews with that same timestamp. The saved frame is discarded, and a numbered project or seek throws even though zero host milliseconds have elapsed in the documented retention window. The test for repeated syncs exercises the same eviction with identical clocks but does not distinguish the host edits those frames can contain.
- evidence: read
- severity: low
- size: design
- cause: repeated timestamp eviction ignores frame contents and host-time age
- confidence: sure

## Resuming after a pause can strand expired frames in the retained history
- where: src/engine/history/frames.ts:37 (Frames.push)
- scenario: With a 100 ms history window, pause at mix time 100 and sync at host time 120, 140, and 160. Resume at rate 1 and next sync at 240, advancing mix time to 180. The pause frames at host times 120 and earlier are now past their host-time limit, but the changed mix time starts a new run before examining the old one. A numbered read can still access those expired frames until mix-time pruning catches them. The same escape occurs when fewer than 32 frames become eligible during a pause and playback resumes before the next batch.
- evidence: read
- severity: low
- size: function
- cause: held-frame age checks run only while appending to the same mix time
- confidence: sure

## Preparing a paused mix time can miss a paged frame with a conforming store
- where: src/engine/history/paging.ts:228 (prepare)
- scenario: Pause at mix time 100 for three distinct numbered frames and then resume. Let ordinary mix-time paging archive all three. Implement `load(t)` as documented by returning the latest record at or before t for each stream key, plus later records. Calling `prepare(100)` loads only the last archived frame from time 100. `project({ frame })` and `seek({ frame })` for either earlier archived frame then fail, although their documented preparation step was followed. The in-repo memory store returns everything, so it does not exercise this contract.
- evidence: read
- severity: medium
- fix: src/types/history.ts, src/engine/history/unpage.ts
- size: design
- cause: mix-time loading chooses a single baseline for multiple frame cuts
- confidence: sure

## A minimal store load can replace a paged frame's pre-read control with its late write
- where: src/engine/history/paging.ts:122 (pageValue)
- scenario: Set a voice's weight to 0.25 in one frame, probe the next frame, then set the weight to 0.75 after that probe. Advance and change the weight again so both earlier control entries page out. A store following the documented latest-at-or-before load contract can return only the 0.75 write for that frame. Preparing and projecting the frame excludes that late write from its strict cut, but the previous 0.25 value was not loaded, so controlsAt falls back to 0.75 and the frame reads differently from what it showed.
- evidence: read
- severity: medium
- fix: src/types/history.ts, src/engine/history/unpage.ts
- size: design
- cause: a paged late-only control has no pre-read baseline in the documented load shape
- confidence: sure

## Archived object subjects come back as primitive keys after collection
- where: src/engine/history/paging.ts:81 (Keys.subject)
- scenario: Use an object-only mix with `keyOf: part => part.id`, a store, and no tape. Probe an object with ID `"a"` on a voice with no explicit subject list, then drop it. After its leaving record pages out, release the last reference and let it be collected. Prepare and project a time before the drop. Reloading the leaving record puts the string `"a"` into the live voice's leaving history as a subject. The key registry's stated behavior is to skip records for subjects the host has let go.
- evidence: read
- severity: low
- fix: src/engine/history/unpage.ts, src/engine/voice/gone/revive.ts
- size: design
- cause: decoding conflates an expired object key with a primitive subject
- confidence: sure

## Files read

src/engine/history/frames.ts
src/engine/history/history.ts
src/engine/history/paging.ts
src/engine/history/sorted.ts
src/engine/history/then.ts

<!-- done: 8 findings, files read: 5 -->
