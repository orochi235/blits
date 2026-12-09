## Dropping a score lane into a blend can strand existing anchors
- where: apps/playground/src/blits/score.ts:234 (applyEdit)
- scenario: Put voice A and its follower in an owner, and put a blend in another owner. Drag A's score label onto a blend member. The blend sync copies that member's owner onto A. The follower's unchanged sibling-only anchor can no longer find A and stays pending. The group move in groupEdits.ts checks losesAnchor for this same consequence, while the score drop accepts it.
- evidence: read
- severity: medium
- size: line
- cause: missing anchor-loss check after blend synchronization
- confidence: sure

## The score discards the seek that a span fits and plays
- where: apps/playground/src/blits/score.ts:81 (clipsOf)
- scenario: Give a child one 400 ms pass and a 200 ms seek inside a queue span. The span fits the 200 ms remaining and places the next child 200 ms later. The first clip is drawn starting at phase zero with a full pass, then clipped by its compiled end, so it depicts the first half of the pass instead of the last. Resizing that lane also writes visible passes directly to loop because edited bypasses its seek-aware mapping for fitted clips.
- evidence: read
- severity: medium
- size: function
- cause: fitted-clip layout and editing treat an authored seek as absent
- confidence: sure

## A score drop can make a working blend fail to cue
- where: apps/playground/src/blits/score.ts:234 (applyEdit)
- scenario: Make a valid blend of short keys voices in a together span, then drag an ungrouped spring lane onto a member. Syncing the blend copies the span owner onto the spring. The edit passes the existing shared-field and anchor checks, but cueGroups refuses the spring as an endless span child and leaves every member of the previously working blend uncued.
- evidence: read
- severity: medium
- size: function
- cause: regroup validates blend options without validating the destination span
- confidence: sure

## A running next anchor loses its lit edge once its selected mark has passed
- where: apps/playground/src/blits/timingLive.ts:220 (lit, picked)
- scenario: End a sustained voice on the next tagged beat at 1000 ms with a 200 ms fade. Blits fixes the end as the fade begins at 800 ms and stops resolving that anchor. At 1001 ms Timing asks from the current frame again, discards the selected beat, and leaves the end edge dark even though the voice ended on it.
- evidence: read
- severity: medium
- size: design
- cause: live query selection is recomputed after the engine locks the placement
- confidence: sure

## Timing ignores new live announcements when choosing an anchor source
- where: apps/playground/src/blits/timingBuilder.ts:104 (Builder.source)
- scenario: Author a beat at 1500 ms and make a voice start with beat. Use the Events panel's announce now control to announce beat at 500 ms. Blits' default last resolver sees the newer announcement and starts the voice at 500 ms. The Timing edge remains attached to the authored 1500 ms node and stays dark at the actual start. A query node has the same omission because its announcement candidates also come exclusively from the authored array.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/timingBuilder.ts, apps/playground/src/blits/timingLive.ts
- size: design
- cause: static announcement candidates are never updated from the running mix
- confidence: sure

## Timing measures offsets on a ramping group using a single instantaneous rate
- where: apps/playground/src/blits/timingLive.ts:49 (liveOf, shift)
- scenario: Ramp an owner's rate from 1 to 3 over 1000 ms using the Live controls. A child has an all anchor with a member waiting 400 owner ms after a sibling's mark at host 500 ms. At host 680 the owner has advanced only about 392 ms since the mark. Timing divides 400 by the current rate of 2.36 and lights the incoming member as if it answered at about 669 ms.
- evidence: read
- severity: medium
- size: design
- cause: owner clock offsets use a constant rate across a nonconstant interval
- confidence: likely

## A join can display an answer from a source outside the owner's open clock
- where: apps/playground/src/blits/timingLive.ts:141 (lit, answerAt)
- scenario: A group opens at 1000 ms and a child uses an all start anchor waiting for the start of a named-scored voice in another group at 100 ms. The engine disallows extending the owner clock for a pre-opening start requested with an explicit score, so the child has no start answer. Timing lights the member edge at 100 ms and treats the join as answered because it uses the raw source timestamp.
- evidence: read
- severity: low
- size: design
- cause: live edge answers skip owner-clock availability rules
- confidence: sure

## An instant spill lights a queue turn the span bypassed
- where: apps/playground/src/blits/timingLive.ts:256 (lit, met)
- scenario: Put a required 400 ms voice before a weak 400 ms voice in a 400 ms queue span with instant spill. The weak voice jumps at the opening and does not wait for the required voice's out at 400 ms. Timing marks the queue edge met immediately from the skipped child's start, making the bypass look like a fulfilled dependency.
- evidence: read
- severity: low
- fix: apps/playground/src/blits/timing.ts, apps/playground/src/blits/timingLive.ts
- size: design
- cause: live span turns only inspect the destination start timestamp
- confidence: sure

## Files read

apps/playground/src/blits/groups.ts
apps/playground/src/blits/markNode.ts
apps/playground/src/blits/score.ts
apps/playground/src/blits/timing.ts
apps/playground/src/blits/timingBuilder.ts
apps/playground/src/blits/timingLive.ts

<!-- done: 8 findings, files read: 6 -->
